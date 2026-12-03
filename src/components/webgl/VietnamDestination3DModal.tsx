import { CameraControls, Float, Sky, Text } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ArrowUpRight, Compass, MapPin, X } from 'lucide-react';
import { type ComponentRef, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import simplexNoise3d from 'glsl-noise/simplex/3d.glsl?raw';
import { GLOBE_HUBS } from '../../data/globeHubs';
import { audioEngine } from '../../lib/audioEngine';
import { createVietnamFlagTexture } from '../../lib/earthTextures';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import type { GlobeHub, PortfolioProject } from '../../types/portfolio';

interface VietnamDestination3DModalProps {
  projects: PortfolioProject[];
}

function VietnamCoastWorld({
  hub,
  project,
  camPreset,
  onInspectProject,
}: {
  hub: GlobeHub;
  project?: PortfolioProject;
  camPreset: number;
  onInspectProject: () => void;
}) {
  const { gl, scene } = useThree();
  const controlsRef = useRef<ComponentRef<typeof CameraControls>>(null);

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    return () => {
      scene.environment = null;
      envTex.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  // Smooth CameraControls fly-in transition on hub or vantage change
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (camPreset === 1) {
      controls.setLookAt(8, 5.2, 11, 0, 3.2, 0, true);
    } else if (camPreset === 2) {
      controls.setLookAt(-14, 3.2, 14, 0, 1.8, 0, true);
    } else {
      controls.setLookAt(19, 10.5, 24, 0, 2.2, 0, true);
    }
  }, [hub.id, camPreset]);

  const flagTex = useMemo(
    () => createVietnamFlagTexture(gl.capabilities.getMaxAnisotropy()),
    [gl]
  );

  useEffect(() => () => flagTex.dispose(), [flagTex]);

  // Animated East Sea GLSL wave ocean shader
  const oceanMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uDeepColor: {
            value: new THREE.Color(hub.isOrigin ? '#0369a1' : '#0284c7'),
          },
          uCrestColor: { value: new THREE.Color('#7dd3fc') },
        },
        vertexShader: `
          uniform float uTime;
          varying float vWave;
          varying vec2 vUv;
          ${simplexNoise3d}
          void main() {
            vUv = uv;
            vec3 pos = position;
            float w = sin(pos.x * 0.45 + uTime * 1.4) * 0.24
                    + cos(pos.y * 0.38 + uTime * 1.1) * 0.18
                    + snoise(vec3(pos.x * 0.14, pos.y * 0.14, uTime * 0.35)) * 0.28;
            pos.z += w;
            vWave = w;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uDeepColor;
          uniform vec3 uCrestColor;
          varying float vWave;
          varying vec2 vUv;
          void main() {
            float foam = smoothstep(0.18, 0.55, vWave);
            float radial = smoothstep(0.0, 0.55, distance(vUv, vec2(0.5)));
            vec3 col = mix(uDeepColor, uCrestColor, foam * 0.65);
            col = mix(col, vec3(0.88, 0.96, 1.0), radial * 0.55);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [hub.isOrigin]
  );

  // Waving GLSL Vietnam Flag shader
  const flagMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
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
            float dz = (sin(uv.x * 5.4 - uTime * 3.1) * 0.24
                     + snoise(vec3(uv.x * 2.2 - uTime, uv.y * 2.0, uTime * 0.4)) * 0.12) * pin;
            pos.z += dz;
            vWave = dz * 2.2;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          varying vec2 vUv;
          varying float vWave;
          void main() {
            vec4 tex = texture2D(uMap, vUv);
            gl_FragColor = vec4(tex.rgb * clamp(1.0 + vWave * 0.45, 0.82, 1.22), tex.a);
          }
        `,
      }),
    [flagTex]
  );

  useEffect(() => {
    return () => {
      oceanMaterial.dispose();
      flagMaterial.dispose();
    };
  }, [oceanMaterial, flagMaterial]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    oceanMaterial.uniforms.uTime.value = t;
    flagMaterial.uniforms.uTime.value = t;
  });

  const isVietnam = hub.id === 'nha-trang' || hub.id === 'tp-hcm';

  return (
    <>
      <fogExp2 attach="fog" args={['#e0f2fe', 0.011]} />
      <Sky sunPosition={[70, 28, -90]} turbidity={2.2} rayleigh={0.75} />
      <directionalLight position={[28, 32, 18]} intensity={2.2} color="#fffbeb" castShadow />
      <hemisphereLight args={['#e0f2fe', '#0c4a6e', 1.1]} />

      <CameraControls
        ref={controlsRef}
        makeDefault
        minDistance={6}
        maxDistance={46}
        maxPolarAngle={Math.PI / 2 - 0.05}
      />

      {/* Animated East Sea Horizon Ocean */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.5, 0]}
        material={oceanMaterial}
      >
        <planeGeometry args={[180, 180, 88, 88]} />
      </mesh>

      {/* Terraced Sandstone Coastal Island & Pier */}
      <group position={[0, -0.2, 0]}>
        <mesh position={[0, 0.35, 0]} receiveShadow>
          <cylinderGeometry args={[9.5, 11.4, 1.1, 32]} />
          <meshStandardMaterial color="#e7d9c4" roughness={0.86} />
        </mesh>
        <mesh position={[0, 1.0, 0]} receiveShadow>
          <cylinderGeometry args={[6.4, 7.6, 0.55, 24]} />
          <meshStandardMaterial color="#3f7d58" roughness={0.9} />
        </mesh>

        {/* Wooden Coastal Promenade Pier stretching over the ocean */}
        <mesh position={[0, 0.25, 9.2]} receiveShadow>
          <boxGeometry args={[2.2, 0.25, 7.8]} />
          <meshStandardMaterial color="#8b5e3c" roughness={0.78} />
        </mesh>

        {/* Procedural Limestone Karst Islands */}
        <mesh position={[-15, 1.2, -14]}>
          <coneGeometry args={[4.2, 6.2, 7]} />
          <meshStandardMaterial color="#3b6e57" roughness={0.92} />
        </mesh>
        <mesh position={[17, 1.0, -18]}>
          <coneGeometry args={[5.5, 5.4, 8]} />
          <meshStandardMaterial color="#457b61" roughness={0.92} />
        </mesh>

        {/* Architectural Landmarks tailored to Vietnam vs Global Hubs */}
        {isVietnam ? (
          <group position={[-2.2, 1.25, -0.8]}>
            <mesh position={[0, 0.5, 0]} castShadow>
              <boxGeometry args={[3.6, 1.0, 2.8]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.35} />
            </mesh>
            <mesh position={[0, 1.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[2.9, 1.2, 4]} />
              <meshStandardMaterial color="#b45309" roughness={0.55} />
            </mesh>
            {hub.id === 'tp-hcm' && (
              <group position={[5.6, 0, -0.5]}>
                <mesh position={[0, 3.6, 0]} castShadow>
                  <cylinderGeometry args={[0.85, 1.2, 7.2, 16]} />
                  <meshStandardMaterial color="#0284c7" metalness={0.82} roughness={0.18} />
                </mesh>
                <mesh position={[0.9, 5.1, 0]}>
                  <boxGeometry args={[1.4, 0.16, 1.0]} />
                  <meshStandardMaterial color="#facc15" metalness={0.9} roughness={0.2} />
                </mesh>
              </group>
            )}
          </group>
        ) : (
          <group position={[-2.0, 1.25, -0.6]}>
            <mesh position={[-1.4, 2.4, 0]} castShadow>
              <boxGeometry args={[1.5, 4.8, 1.5]} />
              <meshStandardMaterial color="#e0f2fe" metalness={0.78} roughness={0.2} />
            </mesh>
            <mesh position={[1.1, 3.3, -0.6]} castShadow>
              <boxGeometry args={[1.6, 6.6, 1.6]} />
              <meshStandardMaterial color="#0284c7" metalness={0.85} roughness={0.16} />
            </mesh>
          </group>
        )}

        {/* Proud Golden-Star Vietnam Flag Monument on Pedestal */}
        <group position={[2.6, 1.25, 1.6]}>
          <mesh position={[0, 0.35, 0]}>
            <cylinderGeometry args={[0.7, 0.95, 0.7, 16]} />
            <meshStandardMaterial color="#ffffff" roughness={0.3} />
          </mesh>
          <mesh position={[0, 3.3, 0]}>
            <cylinderGeometry args={[0.08, 0.1, 5.6, 12]} />
            <meshStandardMaterial color="#f8fafc" metalness={0.92} roughness={0.15} />
          </mesh>
          <mesh position={[0, 6.15, 0]}>
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshStandardMaterial color="#eab308" metalness={0.95} roughness={0.12} />
          </mesh>
          <mesh position={[1.45, 5.1, 0]} material={flagMaterial}>
            <planeGeometry args={[2.8, 1.86, 24, 16]} />
          </mesh>
        </group>

        {/* Floating Troika 3D City Monument Title + Interactive 3D Landmark Plaque */}
        <Float speed={1.5} floatIntensity={0.45}>
          <Text
            position={[0, 7.6, -1]}
            fontSize={1.3}
            color="#0A2540"
            outlineWidth={0.07}
            outlineColor="#ffffff"
            anchorX="center"
            anchorY="middle"
          >
            {hub.city}
          </Text>
          {project && (
            <group
              position={[-3.2, 4.2, 2.2]}
              onClick={(e) => {
                e.stopPropagation();
                onInspectProject();
              }}
            >
              <Text
                position={[0, 0.35, 0]}
                fontSize={0.55}
                color="#0284C7"
                outlineWidth={0.04}
                outlineColor="#ffffff"
                anchorX="center"
                anchorY="middle"
              >
                {`${project.lighthouseScore}/100 Lighthouse`}
              </Text>
            </group>
          )}
        </Float>
      </group>
    </>
  );
}

export function VietnamDestination3DModal({ projects }: VietnamDestination3DModalProps) {
  const locale = usePortfolioStore((s) => s.locale);
  const active3DSceneHubId = usePortfolioStore((s) => s.active3DSceneHubId);
  const setActive3DSceneHubId = usePortfolioStore((s) => s.setActive3DSceneHubId);
  const setActiveGlobeHub = usePortfolioStore((s) => s.setActiveGlobeHub);
  const [camPreset, setCamPreset] = useState(0);

  const hub = GLOBE_HUBS.find((h) => h.id === active3DSceneHubId) || null;
  if (!hub) return null;

  const project = projects.find((p) => p.id === hub.projectId);

  const handleClose = () => {
    audioEngine.playClick();
    setActive3DSceneHubId(null);
  };

  const handleJumpToProject = () => {
    audioEngine.playClick();
    setActiveGlobeHub(hub.id, hub.projectId, hub.testimonialIndex);
    setActive3DSceneHubId(null);
    window.setTimeout(() => {
      const card = document.getElementById(`project-card-${hub.projectId}`);
      (card || document.getElementById('projects'))?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 240);
  };

  return (
    <div className="fixed inset-0 z-[75] flex flex-col bg-[#ECF6FD]">
      {/* Minimal 3D World Top Header */}
      <div className="relative z-10 flex items-center justify-between border-b border-[#0A2540]/12 bg-white/95 px-6 py-4">
        <div className="flex items-center gap-3">
          <MapPin className="h-5 w-5 text-[#DC2626]" />
          <div>
            <h2 className="font-display text-xl font-bold text-[#0A2540] sm:text-2xl">
              {locale === 'vi' ? hub.nameVi : hub.nameEn}
            </h2>
            <p className="font-mono-tech text-xs text-[#335470]">
              {hub.lat.toFixed(2)}°N, {hub.lng.toFixed(2)}°E ·{' '}
              {locale === 'vi' ? hub.summaryVi : hub.summaryEn}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Close 3D World"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#0A2540]/15 bg-[#ECF6FD] px-4 py-2 text-sm font-semibold text-[#0A2540] hover:border-[#0284C7]"
        >
          <X className="h-4 w-4" />
          <span>{locale === 'vi' ? 'Quay lại Địa cầu' : 'Back to Earth'}</span>
        </button>
      </div>

      {/* Interactive 3D Canvas Viewport */}
      <div className="relative min-h-0 flex-1">
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [19, 10.5, 24], fov: 42, near: 0.1, far: 300 }}
          gl={{
            antialias: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            outputColorSpace: THREE.SRGBColorSpace,
          }}
        >
          <Suspense fallback={null}>
            <VietnamCoastWorld
              hub={hub}
              project={project}
              camPreset={camPreset}
              onInspectProject={handleJumpToProject}
            />
          </Suspense>
        </Canvas>

        {/* Clean Floating Project Highlight Card (replaces nested ReactDOM root <Html>) */}
        {project && (
          <div className="absolute left-6 top-6 z-20 w-72 rounded-xl border border-[#0284C7]/30 bg-white/95 p-4 text-[#0A2540] shadow-xl">
            <div className="font-mono-tech text-xs font-semibold text-[#0284C7]">
              {project.lighthouseScore}/100 Lighthouse · {project.fpsTarget} FPS
            </div>
            <div className="mt-1 font-display text-lg font-bold leading-snug">
              {locale === 'vi' ? project.titleVi : project.titleEn}
            </div>
            <button
              type="button"
              onClick={handleJumpToProject}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0284C7] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0369A1]"
            >
              <span>{locale === 'vi' ? 'Xem dự án & đánh giá' : 'View Case & Review'}</span>
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Unified Bottom Camera & Destination Dock inside 3D Scene */}
        <div className="pointer-events-none absolute bottom-5 left-1/2 flex w-full max-w-[92vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-[#0A2540]/15 bg-white/95 p-1.5 shadow-xl">
            <Compass className="ml-2 h-4 w-4 text-[#0284C7]" />
            {[
              locale === 'vi' ? 'Toàn cảnh vịnh' : 'Bay Aerial',
              locale === 'vi' ? 'Cận cảnh Cờ VN' : 'Flag Close-up',
              locale === 'vi' ? 'Cầu cảng biển' : 'Ocean Pier',
            ].map((label, idx) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setCamPreset(idx);
                }}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  camPreset === idx
                    ? 'bg-[#0284C7] text-white font-semibold'
                    : 'text-[#335470] hover:bg-[#ECF6FD]'
                }`}
              >
                {label}
              </button>
            ))}

            <span className="mx-1 h-5 w-px bg-[#0A2540]/12" />

            {GLOBE_HUBS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  audioEngine.playClick();
                  setActive3DSceneHubId(item.id);
                }}
                className={`rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  item.id === hub.id
                    ? 'bg-[#E0F2FE] font-semibold text-[#0284C7]'
                    : 'text-[#335470] hover:text-[#0A2540]'
                }`}
              >
                {item.city.split(',')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
