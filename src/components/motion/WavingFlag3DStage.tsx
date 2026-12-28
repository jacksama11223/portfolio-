import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createVietnamFlagTexture } from '../../lib/earthTextures';

export interface FlagShaderState {
  /** 0 = nearly flat & still (matching zoomed cartoon flag silhouette), 1 = billowing 3D hero breeze */
  breeze: number;
  /** 0..1 soft warm golden glow igniting the center star before dissolving */
  starGlow: number;
  /** 0..1 overall fabric opacity for silky cartoon -> 3D crossfade */
  opacity: number;
  /** 0..1 soft radial center-out dissolve revealing the 3D Earth & full website */
  dissolve: number;
}

interface WavingFlag3DStageProps {
  active: boolean;
  shaderStateRef: React.MutableRefObject<FlagShaderState>;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

const FLAG_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uBreeze;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vCrease;

  float flagWaveHeight(vec2 uv, float t, float breeze) {
    // At breeze = 0 the plane stays nearly flat so the cartoon flag morphs smoothly without jumping
    float amp = mix(0.03, 1.0, breeze);
    float edgeWeight = mix(1.0, 0.28 + 0.72 * uv.x, breeze);
    float primary = sin(uv.x * 7.0 - t * 3.2 + uv.y * 1.1) * 0.22;
    float secondary = sin(uv.x * 12.6 - t * 4.8 - uv.y * 2.4) * 0.08;
    float flutter = sin(uv.y * 9.0 + t * 3.8 + uv.x * 3.8) * 0.038;
    return (primary + secondary + flutter) * edgeWeight * amp;
  }

  void main() {
    vUv = uv;
    float h = flagWaveHeight(uv, uTime, uBreeze);

    // Finite-difference surface tangent & bitangent for smooth realistic silk lighting
    float eps = 0.015;
    float hx = flagWaveHeight(uv + vec2(eps, 0.0), uTime, uBreeze);
    float hy = flagWaveHeight(uv + vec2(0.0, eps), uTime, uBreeze);

    vec3 pos = position;
    pos.z += h;
    pos.x -= abs(h) * 0.07 * uv.x * uBreeze;

    vec3 dx = vec3(eps * 3.6, 0.0, hx - h);
    vec3 dy = vec3(0.0, eps * 2.4, hy - h);
    vec3 objNormal = normalize(cross(dx, dy));

    vNormalView = normalize(normalMatrix * objNormal);
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vCrease = h;

    gl_Position = projectionMatrix * mvPos;
  }
`;

const FLAG_FRAGMENT_SHADER = `
  precision highp float;
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uStarGlow;
  uniform float uDissolve;
  uniform float uBreeze;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vCrease;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    vec3 N = normalize(gl_FrontFacing ? vNormalView : -vNormalView);
    vec3 V = normalize(vViewPos);
    vec3 L = normalize(vec3(0.42, 0.56, 0.72));
    vec3 H = normalize(L + V);

    float diff = max(dot(N, L), 0.0);
    // Satin sheen & golden rim gradually intensify as the flat cartoon flag turns 3D
    float sheenWeight = mix(0.18, 1.0, uBreeze);
    float spec = pow(max(dot(N, H), 0.0), 26.0) * 0.34 * sheenWeight;
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.28 * sheenWeight;

    float ambient = mix(0.92, 0.72, uBreeze);
    float foldShade = clamp(0.88 + vCrease * 0.58, 0.68, 1.18);
    vec3 lit = tex.rgb * (ambient + diff * 0.42 * sheenWeight) * mix(1.0, foldShade, uBreeze);
    lit += vec3(1.0, 0.93, 0.78) * spec;
    lit += vec3(1.0, 0.82, 0.42) * fresnel;

    // Soft golden warmth at the center star right as the dissolve begins
    float distStar = length((vUv - vec2(0.5, 0.5)) * vec2(1.42, 1.0));
    float halo = exp(-distStar * 3.6) * (0.35 + 0.1 * sin(uTime * 5.2));
    lit += vec3(1.0, 0.88, 0.38) * (halo * uStarGlow * 1.15);

    // Soft center-out feathered radial dissolve (zero hard cutoff edge, GPU-friendly without atan)
    float edgeRipple = 0.028 * sin((vUv.x - 0.5) * 14.0 + uTime * 2.1) * cos((vUv.y - 0.5) * 12.0) * uDissolve;
    float radius = mix(-0.36, 1.28, uDissolve);
    float feather = 0.34;
    float dissolveMask = smoothstep(radius - feather, radius + feather, distStar + edgeRipple);

    // Gentle sunlit mist along the dissolving edge
    float edgeDelta = (distStar - radius) * 4.6;
    float edgeGlow = exp(-edgeDelta * edgeDelta) * sin(uDissolve * 3.14159) * 0.38;
    lit += vec3(1.0, 0.9, 0.56) * edgeGlow;

    gl_FragColor = vec4(clamp(lit, 0.0, 1.0), tex.a * uOpacity * dissolveMask);
  }
`;

export function WavingFlag3DStage({ active, shaderStateRef }: WavingFlag3DStageProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    if (!active) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer | null = null;
    let geometry: THREE.PlaneGeometry | null = null;
    let material: THREE.ShaderMaterial | null = null;
    let flagTexture: THREE.CanvasTexture | null = null;
    let frameId = 0;
    let disposed = false;

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        premultipliedAlpha: false,
      });
      renderer.setClearColor(0x000000, 0);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;
      renderer.setPixelRatio(isSoftwareGl ? 0.5 : Math.min(window.devicePixelRatio || 1, 2));

      const width = Math.max(container.clientWidth, 1);
      const height = Math.max(container.clientHeight, 1);
      renderer.setSize(width, height, false);
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);
      // Matches the 78% centered cartoon hero flag footprint inside an aspect-[3/2] box
      camera.position.set(0, 0, 5.36);

      const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
      flagTexture = createVietnamFlagTexture(maxAniso);

      const segX = isSoftwareGl ? 20 : 56;
      const segY = isSoftwareGl ? 14 : 36;
      geometry = new THREE.PlaneGeometry(3.6, 2.4, segX, segY);

      material = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: flagTexture },
          uTime: { value: 0 },
          uBreeze: { value: 0 },
          uStarGlow: { value: 0 },
          uOpacity: { value: 0 },
          uDissolve: { value: 0 },
        },
        vertexShader: FLAG_VERTEX_SHADER,
        fragmentShader: FLAG_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      });

      const flagMesh = new THREE.Mesh(geometry, material);
      scene.add(flagMesh);

      const onResize = () => {
        if (!renderer || !container) return;
        const w = Math.max(container.clientWidth, 1);
        const h = Math.max(container.clientHeight, 1);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      window.addEventListener('resize', onResize);

      const startedAt = performance.now();

      const afterDraw = (cb: () => void) => {
        if (!renderer || disposed) return;
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 65);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 10);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 160);
          }
        };
        frameId = window.setTimeout(poll, 8);
      };

      const renderFrame = () => {
        if (disposed || !renderer || !material) return;
        const st = shaderStateRef.current;

        if (st.opacity <= 0.005 || st.dissolve >= 0.995) {
          if (isSoftwareGl) {
            frameId = window.setTimeout(renderFrame, 60);
          } else {
            frameId = window.requestAnimationFrame(renderFrame);
          }
          return;
        }

        const elapsed = (performance.now() - startedAt) * 0.001;

        material.uniforms.uTime.value = elapsed;
        material.uniforms.uBreeze.value = st.breeze;
        material.uniforms.uStarGlow.value = st.starGlow;
        material.uniforms.uOpacity.value = st.opacity;
        material.uniforms.uDissolve.value = st.dissolve;

        // Subtle aerodynamic tilt awakens strictly alongside uBreeze
        flagMesh.rotation.y = Math.sin(elapsed * 1.4) * 0.085 * st.breeze;
        flagMesh.rotation.x = Math.cos(elapsed * 1.05) * 0.03 * st.breeze;

        renderer.render(scene, camera);

        if (isSoftwareGl) {
          afterDraw(renderFrame);
        } else {
          frameId = window.requestAnimationFrame(renderFrame);
        }
      };

      renderFrame();

      return () => {
        disposed = true;
        window.removeEventListener('resize', onResize);
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        geometry?.dispose();
        material?.dispose();
        flagTexture?.dispose();
        if (renderer) {
          renderer.dispose();
          const canvas = renderer.domElement;
          renderer.forceContextLoss?.();
          if (canvas.parentElement === container) {
            container.removeChild(canvas);
          }
        }
      };
    } catch {
      setFallbackMode(true);
      geometry?.dispose();
      material?.dispose();
      flagTexture?.dispose();
      renderer?.dispose();
      return undefined;
    }
  }, [active, shaderStateRef]);

  if (fallbackMode) {
    return (
      <div
        data-testid="preloader-flag-3d-fallback"
        className="flex h-full w-full items-center justify-center"
      >
        <svg viewBox="0 0 300 200" className="h-[78%] w-[78%] drop-shadow-2xl">
          <defs>
            <linearGradient id="vn-silk-fb" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E11D1D" />
              <stop offset="50%" stopColor="#DA251D" />
              <stop offset="100%" stopColor="#B91C1C" />
            </linearGradient>
          </defs>
          <path d="M 6 12 Q 82 2 150 14 T 294 12 L 294 188 Q 218 198 150 186 T 6 188 Z" fill="url(#vn-silk-fb)" />
          <polygon
            points="150,52 161.2,86.5 197.5,86.5 168.1,107.9 179.3,142.4 150,121 120.7,142.4 131.9,107.9 102.5,86.5 138.8,86.5"
            fill="#FFCD00"
          />
        </svg>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="preloader-flag-3d"
      data-flag-engine="webgl-glsl"
      className="h-full w-full"
    />
  );
}
