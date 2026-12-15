import { OrbitControls, Text } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { damp3 } from 'maath/easing';
import { type ComponentRef, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import CustomShaderMaterial from 'three-custom-shader-material/vanilla';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import ThreeGlobe from 'three-globe';
import simplexNoise3d from 'glsl-noise/simplex/3d.glsl?raw';
import { EARTH_TEXTURE_URLS, GLOBE_ARCS, GLOBE_HUBS } from '../../data/globeHubs';
import { audioEngine } from '../../lib/audioEngine';
import { createVietnamFlagTexture, GLOBE_RADIUS, latLonToVec3 } from '../../lib/earthTextures';
import { isFastScrollingNow, scrollBridge } from '../../lib/scrollBridge';
import type { GlobeHub } from '../../types/portfolio';

interface VietnamGlobeSceneProps {
  isSoftwareGl: boolean;
  isMobile?: boolean;
  cameraPreset: number;
  zoomDistance: number;
  autoRotate: boolean;
  focusHubSignal: number;
  activeHubId: string;
  onSelectHub: (hub: GlobeHub) => void;
  onLowFpsDetected: () => void;
}

const _targetCamPos = new THREE.Vector3(0, 50, 295);
const _targetSunPos = new THREE.Vector3(240, 140, 210);

export function VietnamGlobeScene({
  isSoftwareGl,
  isMobile = false,
  cameraPreset,
  zoomDistance,
  autoRotate,
  focusHubSignal,
  activeHubId,
  onSelectHub,
  onLowFpsDetected,
}: VietnamGlobeSceneProps) {
  const { gl, scene, camera, invalidate } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const globeHostRef = useRef<THREE.Group>(null);
  const earthTiltGroupRef = useRef<THREE.Group>(null);
  const cloudsRef = useRef<THREE.Mesh>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const flyingRef = useRef(false);
  const lowFpsStreakRef = useRef(0);
  const lowFpsTriggeredRef = useRef(false);

  // Studio PBR reflection environment with pure transparent background (skip heavy PMREM bake on mobile)
  useEffect(() => {
    gl.setClearColor(0x000000, 0);
    scene.background = null;
    if (isMobile || isSoftwareGl) {
      scene.environment = null;
      return;
    }
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    return () => {
      scene.environment = null;
      envTex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, isMobile, isSoftwareGl]);


  // 1. Initialize vasturiano/three-globe with real NASA Earth day, topology bump & water specular maps
  const globeInstance = useMemo(() => {
    const globe = new ThreeGlobe({ animateIn: false })
      .globeImageUrl(EARTH_TEXTURE_URLS.day)
      .bumpImageUrl(EARTH_TEXTURE_URLS.topology)
      .showAtmosphere(false)
      .pointsData(GLOBE_HUBS)
      .pointLat('lat')
      .pointLng('lng')
      .pointColor((obj) => ((obj as GlobeHub).isOrigin ? '#eab308' : '#22d3ee'))
      .pointAltitude((obj) => ((obj as GlobeHub).isOrigin ? 0.08 : 0.055))
      .pointRadius((obj) => ((obj as GlobeHub).isOrigin ? 1.05 : 0.75))
      .arcsData(GLOBE_ARCS)
      .arcStartLat('startLat')
      .arcStartLng('startLng')
      .arcEndLat('endLat')
      .arcEndLng('endLng')
      .arcColor('color')
      .arcAltitude(0.24)
      .arcStroke(0.68)
      .arcDashLength(0.45)
      .arcDashGap(0.24)
      .arcDashAnimateTime(2600)
      .ringsData(GLOBE_HUBS.filter((h) => h.isOrigin))
      .ringLat('lat')
      .ringLng('lng')
      .ringColor(() => (t: number) => `rgba(34, 211, 238, ${Math.max(0, 1 - t)})`)
      .ringMaxRadius(7.5)
      .ringPropagationSpeed(2.2)
      .ringRepeatPeriod(1500);

    return globe;
  }, []);

  // Configure water specular sheen so oceans glint while land stays naturally matte
  useEffect(() => {
    const host = globeHostRef.current;
    if (host) {
      host.add(globeInstance);
    }

    const aniso = isMobile || isSoftwareGl ? 1 : gl.capabilities.getMaxAnisotropy();
    const loader = new THREE.TextureLoader();
    const waterTex = loader.load(EARTH_TEXTURE_URLS.water, (tex) => {
      tex.anisotropy = aniso;
      const mat = globeInstance.globeMaterial() as THREE.MeshPhongMaterial;
      mat.specularMap = tex;
      mat.specular = new THREE.Color('#7dd3fc');
      mat.shininess = 24;
      mat.bumpScale = 3.2;
      mat.needsUpdate = true;
    });

    const mat = globeInstance.globeMaterial() as THREE.MeshPhongMaterial;
    mat.bumpScale = 3.2;

    return () => {
      if (host) host.remove(globeInstance);
      waterTex.dispose();
    };
  }, [globeInstance, gl, isMobile, isSoftwareGl]);

  // 2. Load Cloud Map (1.008x layer) & Flag Canvas Texture
  const { cloudsTex, flagTex } = useMemo(() => {
    const aniso = isMobile || isSoftwareGl ? 1 : gl.capabilities.getMaxAnisotropy();
    const loader = new THREE.TextureLoader();
    const cTex = loader.load(EARTH_TEXTURE_URLS.clouds);
    cTex.colorSpace = THREE.SRGBColorSpace;
    cTex.anisotropy = aniso;
    const fTex = createVietnamFlagTexture(aniso);
    return { cloudsTex: cTex, flagTex: fTex };
  }, [gl, isMobile, isSoftwareGl]);

  useEffect(() => {
    return () => {
      cloudsTex.dispose();
      flagTex.dispose();
    };
  }, [cloudsTex, flagTex]);

  // 3. Layer 3 (1.03x) Custom Cyan Fresnel Atmosphere Shader (#22d3ee / #38bdf8)
  const atmosphereMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float fresnel = 1.0 - max(0.0, dot(vNormal, viewDir));
          float rim = pow(fresnel, 3.0);
          vec3 cyanHalo = mix(vec3(0.22, 0.74, 0.97), vec3(0.13, 0.83, 0.93), fresnel);
          gl_FragColor = vec4(cyanHalo, rim * 0.85);
        }
      `,
    });
  }, []);

  // Cloth-waving GLSL Vietnam Flag shader
  const flagMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uMap: { value: flagTex },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying float vWave;
        ${simplexNoise3d}
        void main() {
          vUv = uv;
          vec3 pos = position;
          float pin = smoothstep(0.0, 0.85, uv.x);
          float wave = sin(uv.x * 5.8 - uTime * 3.0) * 2.4;
          float noiseWave = snoise(vec3(uv.x * 2.4 - uTime * 1.1, uv.y * 2.0, uTime * 0.45)) * 1.3;
          float dz = (wave + noiseWave) * pin;
          pos.z += dz;
          pos.y += cos(uv.x * 4.0 - uTime * 2.2) * 0.65 * pin;
          vWave = dz * 0.04;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          float foldLight = clamp(1.0 + vWave * 2.8, 0.78, 1.24);
          gl_FragColor = vec4(tex.rgb * foldLight, tex.a);
        }
      `,
    });
  }, [flagTex]);

  // 4. Lighting-aware PBR + GLSL Orbital Meridian using three-custom-shader-material
  const meridianMaterial = useMemo(() => {
    return new CustomShaderMaterial({
      baseMaterial: THREE.MeshPhysicalMaterial,
      color: new THREE.Color('#38bdf8'),
      metalness: 0.78,
      roughness: 0.18,
      clearcoat: 0.9,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        uniform float uTime;
        varying vec2 vRingUv;
        void main() {
          vRingUv = uv;
          float ripple = sin(uv.x * 18.849 + uTime * 2.4) * 0.45;
          csm_Position = position + normal * ripple;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vRingUv;
        void main() {
          float pulse = 0.5 + 0.5 * sin(vRingUv.x * 25.132 - uTime * 3.0);
          vec3 skyCyan = vec3(0.13, 0.83, 0.93);
          vec3 editorialCrimson = vec3(0.75, 0.22, 0.14);
          csm_DiffuseColor.rgb = mix(csm_DiffuseColor.rgb, mix(skyCyan, editorialCrimson, pulse * 0.22), 0.42);
        }
      `,
    });
  }, []);

  useEffect(() => {
    return () => {
      atmosphereMaterial.dispose();
      flagMaterial.dispose();
      meridianMaterial.dispose();
    };
  }, [atmosphereMaterial, flagMaterial, meridianMaterial]);

  // Vietnam Flag Anchor (Central Vietnam: 16.05°N, 108.2°E) aligned with three-globe getCoords
  const { vnSurfacePos, vnQuaternion } = useMemo(() => {
    const coords = globeInstance.getCoords(16.05, 108.2, 0.0);
    const vec = new THREE.Vector3(coords.x, coords.y, coords.z);
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(up, vec.clone().normalize());
    return { vnSurfacePos: vec, vnQuaternion: quat };
  }, [globeInstance]);

  // Clickable Hub Beacon coordinates
  const hubMarkers = useMemo(() => {
    return GLOBE_HUBS.map((hub) => {
      const c = globeInstance.getCoords(hub.lat, hub.lng, 0.01);
      const pos = new THREE.Vector3(c.x, c.y, c.z);
      const quat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        pos.clone().normalize()
      );
      return { hub, pos, quat };
    });
  }, [globeInstance]);

  // Fly camera smoothly to active hub or preset
  useEffect(() => {
    const activeHub = GLOBE_HUBS.find((h) => h.id === activeHubId) || GLOBE_HUBS[0];
    if (focusHubSignal > 0) {
      const v = latLonToVec3(activeHub.lat, activeHub.lng, 1).normalize();
      _targetCamPos.copy(v.multiplyScalar(zoomDistance));
      flyingRef.current = true;
      return;
    }

    if (cameraPreset === 1) {
      const v = latLonToVec3(14.5, 107.8, 1).normalize();
      _targetCamPos.copy(v.multiplyScalar(Math.min(zoomDistance, 235)));
      flyingRef.current = true;
    } else if (cameraPreset === 2) {
      const v = latLonToVec3(25, 68, 1).normalize();
      _targetCamPos.copy(v.multiplyScalar(zoomDistance + 55));
      flyingRef.current = true;
    } else {
      const v = latLonToVec3(16, 105, 1).normalize();
      _targetCamPos.copy(v.multiplyScalar(zoomDistance));
      flyingRef.current = true;
    }
  }, [cameraPreset, focusHubSignal, zoomDistance, activeHubId]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (!isSoftwareGl && !lowFpsTriggeredRef.current && delta > 0 && t > 2.5) {
      const fps = 1 / delta;
      if (fps < 16) {
        lowFpsStreakRef.current += 1;
        if (lowFpsStreakRef.current > 60) {
          lowFpsTriggeredRef.current = true;
          onLowFpsDetected();
        }
      } else {
        lowFpsStreakRef.current = Math.max(0, lowFpsStreakRef.current - 1);
      }
    }

    flagMaterial.uniforms.uTime.value = t;
    meridianMaterial.uniforms.uTime.value = t;

    // Layer 2 clouds drift independently & accelerate slightly with scrollProgress
    if (cloudsRef.current) {
      cloudsRef.current.rotation.y += dt * (0.022 + scrollBridge.progress * 0.035);
    }

    if (pulseRingRef.current) {
      const s = 1 + (Math.sin(t * 3.0) * 0.5 + 0.5) * 0.65;
      pulseRingRef.current.scale.setScalar(s);
    }

    // Mouse + Lenis scroll reactive tilt & damped solar light movement
    if (earthTiltGroupRef.current) {
      const targetRotX = scrollBridge.pointerY * 0.06 + scrollBridge.progress * 0.14;
      const targetRotY = scrollBridge.pointerX * 0.08 + scrollBridge.progress * 0.45;
      earthTiltGroupRef.current.rotation.x = THREE.MathUtils.damp(
        earthTiltGroupRef.current.rotation.x,
        targetRotX,
        4.5,
        dt
      );
      earthTiltGroupRef.current.rotation.y = THREE.MathUtils.damp(
        earthTiltGroupRef.current.rotation.y,
        targetRotY,
        3.8,
        dt
      );
    }

    if (keyLightRef.current) {
      _targetSunPos.set(
        240 - scrollBridge.progress * 180,
        140 + scrollBridge.pointerY * 60,
        210 - scrollBridge.progress * 90
      );
      damp3(keyLightRef.current.position, _targetSunPos, 0.35, dt);
    }

    if (flyingRef.current) {
      damp3(camera.position, _targetCamPos, 0.28, dt);
      if (camera.position.distanceTo(_targetCamPos) < 1.2) {
        flyingRef.current = false;
      }
    }

    controlsRef.current?.update();
  });

  const handleHubPick = (hub: GlobeHub) => {
    audioEngine.playClick();
    flyingRef.current = false;
    const targetDir = latLonToVec3(hub.lat, hub.lng, 1).normalize();
    const diveTarget = targetDir.multiplyScalar(195);
    gsap.to(camera.position, {
      x: diveTarget.x,
      y: diveTarget.y,
      z: diveTarget.z,
      duration: 0.72,
      ease: 'power3.inOut',
      onComplete: () => {
        onSelectHub(hub);
      },
    });
  };

  return (
    <>
      {/* Studio Sunlight & Coastal Ocean Rim Lighting */}
      <directionalLight
        ref={keyLightRef}
        position={[240, 140, 210]}
        intensity={2.45}
        color="#fffbeb"
      />
      <hemisphereLight args={['#e0f2fe', '#0c4a6e', 1.15]} />
      <directionalLight position={[-220, -90, -180]} intensity={1.1} color="#22d3ee" />

      {/* Drag to spin 360 freely; zoom disabled on wheel so Lenis smooth page scroll stays fluid */}
      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableZoom={false}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.055}
        autoRotate={!isSoftwareGl && autoRotate}
        autoRotateSpeed={0.5}
        rotateSpeed={0.75}
        onStart={() => {
          flyingRef.current = false;
        }}
      />

      <group ref={earthTiltGroupRef}>
        {/* Layer 1 (1.0x): ThreeGlobe Surface (Earth Day Albedo + Topology Bump + Water Specular + Arcs + Points + Rings) */}
        <group ref={globeHostRef} />

        {/* Layer 2 (1.008x): Independently Drifting Semi-Transparent Satellite Cloud Shell */}
        <mesh ref={cloudsRef}>
          <sphereGeometry
            args={[GLOBE_RADIUS * 1.008, isMobile || isSoftwareGl ? 32 : 56, isMobile || isSoftwareGl ? 32 : 56]}
          />
          <meshStandardMaterial
            map={cloudsTex}
            transparent
            opacity={0.44}
            depthWrite={false}
            roughness={0.92}
          />
        </mesh>

        {/* Layer 3 (1.03x): Custom Cyan Rayleigh Fresnel Atmosphere Halo (#22d3ee / #38bdf8) */}
        <mesh material={atmosphereMaterial}>
          <sphereGeometry
            args={[GLOBE_RADIUS * 1.03, isMobile || isSoftwareGl ? 32 : 56, isMobile || isSoftwareGl ? 32 : 56]}
          />
        </mesh>

        {/* Lighting-aware PBR + GLSL Orbital Meridian (three-custom-shader-material) */}
        <mesh rotation={[Math.PI / 2.25, 0.22, 0]} material={meridianMaterial}>
          <torusGeometry args={[GLOBE_RADIUS * 1.16, 0.48, 12, isMobile || isSoftwareGl ? 48 : 96]} />
        </mesh>

        {/* GLSL Cloth-Waving Vietnam Flag anchored cleanly to Central Vietnam */}
        <group position={vnSurfacePos} quaternion={vnQuaternion}>
          <mesh
            position={[0, 16, 0]}
            onClick={(e) => {
              e.stopPropagation();
              handleHubPick(GLOBE_HUBS[0]);
            }}
            onPointerOver={() => {
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              document.body.style.cursor = 'auto';
            }}
          >
            <cylinderGeometry args={[12, 12, 34, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>

          <mesh>
            <sphereGeometry args={[2.2, 16, 16]} />
            <meshStandardMaterial
              color="#eab308"
              emissive="#eab308"
              emissiveIntensity={1.6}
            />
          </mesh>
          <mesh ref={pulseRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]}>
            <ringGeometry args={[3.2, 4.8, 28]} />
            <meshBasicMaterial color="#facc15" side={THREE.DoubleSide} transparent opacity={0.85} />
          </mesh>

          <mesh position={[0, 15, 0]}>
            <cylinderGeometry args={[0.7, 0.9, 30, 12]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.92} roughness={0.18} />
          </mesh>
          <mesh position={[0, 30.8, 0]}>
            <sphereGeometry args={[1.5, 12, 12]} />
            <meshStandardMaterial color="#eab308" metalness={0.95} roughness={0.15} />
          </mesh>

          <mesh position={[14.5, 22.5, 0]} material={flagMaterial}>
            <planeGeometry args={[29, 19.3, 28, 18]} />
          </mesh>
        </group>

        {/* Interactive Clickable 3D Hub Beacons (Nha Trang, TP.HCM, Singapore, EU, US) */}
        {hubMarkers.map(({ hub, pos, quat }) => {
          const isSelected = hub.id === activeHubId;
          return (
            <group key={hub.id} position={pos} quaternion={quat}>
              <mesh
                position={[0, 4, 0]}
                onClick={(e) => {
                  e.stopPropagation();
                  handleHubPick(hub);
                }}
                onPointerOver={() => {
                  document.body.style.cursor = 'pointer';
                }}
                onPointerOut={() => {
                  document.body.style.cursor = 'auto';
                }}
              >
                <sphereGeometry args={[7, 12, 12]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} />
              </mesh>

              <mesh position={[0, 2.2, 0]}>
                <sphereGeometry args={[isSelected ? 2.4 : 1.7, 16, 16]} />
                <meshStandardMaterial
                  color={hub.isOrigin ? '#eab308' : '#22d3ee'}
                  emissive={hub.isOrigin ? '#eab308' : '#0ea5e9'}
                  emissiveIntensity={isSelected ? 2.2 : 1.3}
                />
              </mesh>

              <Text
                position={[0, 6.2, 0]}
                fontSize={isSelected ? 4.8 : 3.6}
                color={isSelected ? '#facc15' : '#ffffff'}
                outlineWidth={0.55}
                outlineColor="#0A2540"
                anchorX="center"
                anchorY="bottom"
              >
                {hub.city}
              </Text>
            </group>
          );
        })}
      </group>
    </>
  );
}
