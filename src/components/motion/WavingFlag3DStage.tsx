import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createVietnamFlagTexture } from '../../lib/earthTextures';

export interface FlagShaderState {
  /** 0 = pinned tightly to hoist edge (emerging from sketch), 1 = free billowing hero breeze */
  breeze: number;
  /** 0..1 soft warm golden glow igniting the center star before the circular portal opens */
  starGlow: number;
  /** 0..1 overall fabric fade inside shader for silky crossfade */
  opacity: number;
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
  uniform float uHoistPin;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vCrease;

  float flagWaveHeight(vec2 uv, float t, float pin) {
    float weight = mix(pow(uv.x, 0.92), 0.35 + 0.65 * uv.x, 1.0 - pin);
    float primary = sin(uv.x * 7.2 - t * 3.4 + uv.y * 1.15) * 0.24;
    float secondary = sin(uv.x * 13.0 - t * 5.2 - uv.y * 2.6) * 0.085;
    float flutter = sin(uv.y * 9.5 + t * 4.1 + uv.x * 4.0) * 0.04;
    return (primary + secondary + flutter) * weight;
  }

  void main() {
    vUv = uv;
    float h = flagWaveHeight(uv, uTime, uHoistPin);

    // Finite-difference surface tangent & bitangent for smooth realistic silk lighting
    float eps = 0.015;
    float hx = flagWaveHeight(uv + vec2(eps, 0.0), uTime, uHoistPin);
    float hy = flagWaveHeight(uv + vec2(0.0, eps), uTime, uHoistPin);

    vec3 pos = position;
    pos.z += h;
    // Slight wind pull along X so billowing feels elastic
    pos.x -= abs(h) * 0.08 * uv.x;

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
    // Satin silk specular sheen moving softly along billowing ridges
    float spec = pow(max(dot(N, H), 0.0), 28.0) * 0.34;
    // Subtle warm golden rim along curved cloth edges
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.28;

    float ambient = 0.72;
    float foldShade = clamp(0.88 + vCrease * 0.55, 0.68, 1.18);
    vec3 lit = tex.rgb * (ambient + diff * 0.42) * foldShade;
    lit += vec3(1.0, 0.93, 0.78) * spec;
    lit += vec3(1.0, 0.82, 0.42) * fresnel;

    // Soft golden radiant pulse centered on the 5-pointed star (uv 0.5, 0.5) before portal opens
    float distStar = length((vUv - vec2(0.5, 0.5)) * vec2(1.5, 1.0));
    float halo = exp(-distStar * 3.8) * (0.35 + 0.12 * sin(uTime * 6.0));
    vec3 starLight = vec3(1.0, 0.87, 0.34) * (halo * uStarGlow * 1.45);
    lit += starLight;

    // Subtle crisp edge alpha softness on the outer silk margin
    gl_FragColor = vec4(clamp(lit, 0.0, 1.0), tex.a * uOpacity);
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
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(isSoftwareGl ? 0.65 : Math.min(window.devicePixelRatio || 1, 2));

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
      camera.position.set(0, 0, 5.2);

      const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
      flagTexture = createVietnamFlagTexture(maxAniso);

      const segX = isSoftwareGl ? 28 : 56;
      const segY = isSoftwareGl ? 18 : 36;
      geometry = new THREE.PlaneGeometry(3.6, 2.4, segX, segY);

      material = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: flagTexture },
          uTime: { value: 0 },
          uHoistPin: { value: 0.9 },
          uStarGlow: { value: 0 },
          uOpacity: { value: 1 },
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
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 90);
          }
        };
        frameId = window.setTimeout(poll, 8);
      };

      const renderFrame = () => {
        if (disposed || !renderer || !material) return;
        const st = shaderStateRef.current;

        // Avoid burning GPU raster time before the sketched flag morphs into 3D
        if (st.opacity <= 0.005) {
          if (isSoftwareGl) {
            frameId = window.setTimeout(renderFrame, 60);
          } else {
            frameId = window.requestAnimationFrame(renderFrame);
          }
          return;
        }

        const elapsed = (performance.now() - startedAt) * 0.001;

        material.uniforms.uTime.value = elapsed;
        material.uniforms.uHoistPin.value = 0.9 - st.breeze * 0.6;
        material.uniforms.uStarGlow.value = st.starGlow;
        material.uniforms.uOpacity.value = st.opacity;

        // Subtle aerodynamic tilt breathing as flag centers
        flagMesh.rotation.y = Math.sin(elapsed * 1.4) * 0.09;
        flagMesh.rotation.x = Math.cos(elapsed * 1.1) * 0.03;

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
    // Seamless animated SVG cloth-wave fallback if WebGL is disabled
    return (
      <div
        data-testid="preloader-flag-3d-fallback"
        className="flex h-full w-full items-center justify-center"
      >
        <svg viewBox="0 0 300 200" className="h-auto w-full max-w-[360px] drop-shadow-2xl">
          <defs>
            <linearGradient id="vn-silk-fb" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E11D1D" />
              <stop offset="50%" stopColor="#DA251D" />
              <stop offset="100%" stopColor="#B91C1C" />
            </linearGradient>
          </defs>
          <path d="M 10 20 Q 85 4 150 22 T 290 18 L 290 180 Q 215 196 150 178 T 10 182 Z" fill="url(#vn-silk-fb)" />
          <polygon
            points="150,56 160.6,88.6 194.9,88.6 167.2,108.8 177.8,141.4 150,121.2 122.2,141.4 132.8,108.8 105.1,88.6 139.4,88.6"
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
