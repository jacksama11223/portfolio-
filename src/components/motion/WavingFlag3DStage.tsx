import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { createVietnamFlagTexture } from '../../lib/earthTextures';

export interface FlagShaderState {
  /** 0 = hoist-to-fly wind sweep at start (100% hand-drawn sketch), 1 = 100% real 3D satin silk */
  morph: number;
  /** 0 = nearly flat matching sketched flag geometry, 1 = billowing hero breeze */
  breeze: number;
  /** 0..1 soft warm golden glow igniting the center star before dissolving */
  starGlow: number;
  /** 0..1 overall handoff opacity from live zoomed SVG flag into the matching dual-texture 3D mesh */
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

function buildStarPoints(cx: number, cy: number, outerR: number): Array<[number, number]> {
  const innerR = outerR * (Math.sin((18 * Math.PI) / 180) / Math.sin((54 * Math.PI) / 180));
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const angle = (-90 + i * 36) * (Math.PI / 180);
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push([cx + r * Math.cos(angle), cy + r * Math.sin(angle)]);
  }
  return pts;
}

/**
 * Generates a CanvasTexture replicating the exact hand-drawn pencil Vietnam flag
 * beside JACK DEV (#C93326 red fill, diagonal #8C1D15 red pencil hatching, #F2C94C star,
 * charcoal #1F2421 hand-drawn outline) so the hoist-to-fly wind-wave morph starts pixel-true.
 */
function createSketchFlagTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 1. Hand-drawn red watercolor/pencil base fill matching SVG flag
    ctx.fillStyle = '#C93326';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle tonal paper mottling so it feels drawn on textured sage paper
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, 'rgba(255, 240, 210, 0.08)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
    grad.addColorStop(1, 'rgba(42, 14, 10, 0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 2. Diagonal red pencil hatching (#8C1D15) echoing SVG red-pencil-hatch
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 29, 21, 0.36)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let x = -canvas.height; x < canvas.width + canvas.height; x += 18) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x + canvas.height * 0.45, canvas.height);
    }
    ctx.stroke();
    ctx.restore();

    // Subtle cross-stroke graphite grain
    ctx.save();
    ctx.strokeStyle = 'rgba(28, 36, 30, 0.09)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = -canvas.height; x < canvas.width + canvas.height; x += 28) {
      ctx.moveTo(x + canvas.height * 0.3, 0);
      ctx.lineTo(x - canvas.height * 0.15, canvas.height);
    }
    ctx.stroke();
    ctx.restore();

    // 3. Hand-drawn golden 5-pointed star (#F2C94C) with muted ink contour (#4B3B0A)
    const starPts = buildStarPoints(canvas.width / 2, canvas.height / 2, 148);
    ctx.beginPath();
    starPts.forEach(([x, y], i) => {
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = '#F2C94C';
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#4B3B0A';
    ctx.stroke();

    // 4. Charcoal pencil outer frame matching SVG flag contour (#1F2421)
    ctx.lineWidth = 12;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1F2421';
    ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAniso, 4);
  texture.needsUpdate = true;
  return texture;
}

const FLAG_VERTEX_SHADER = `
  uniform float uTime;
  uniform float uMorph;
  uniform float uBreeze;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vCrease;
  varying float vWaveFront;

  float flagWaveHeight(vec2 uv, float t, float morph, float breeze) {
    // Hoist-to-fly morph front bends smoothly like a breeze gust blowing across the page
    float waveFront = morph * 1.32 - 0.16 + sin(uv.y * 5.0 - t * 2.8) * 0.065;
    float transformedMask = 1.0 - smoothstep(waveFront - 0.18, waveFront + 0.14, uv.x);

    // Subtle localized ripple crest right where the wind converts paper sketch into silk
    float crestDelta = (uv.x - waveFront) * 6.5;
    float surge = exp(-crestDelta * crestDelta) * sin(morph * 3.14159) * 0.19;

    // Gentle hand-drawn organic curl even before full breeze awakens (matches SVG waving silhouette!)
    float sketchCurl = sin(uv.x * 6.28318) * 0.075 * (1.0 - transformedMask);

    // Rich multi-harmonic cloth waves awaken behind the moving sweep frontier
    float edgeWeight = 0.24 + 0.76 * uv.x;
    float silkPrimary = sin(uv.x * 7.2 - t * 3.3 + uv.y * 1.15) * 0.22;
    float silkSecondary = sin(uv.x * 13.0 - t * 5.0 - uv.y * 2.3) * 0.08;
    float silkFlutter = sin(uv.y * 9.0 + t * 3.9 + uv.x * 3.6) * 0.036;
    float silkWave = (silkPrimary + silkSecondary + silkFlutter) * edgeWeight * mix(0.28, 1.0, breeze) * transformedMask;

    return sketchCurl + surge + silkWave;
  }

  void main() {
    vUv = uv;
    float waveFront = uMorph * 1.32 - 0.16 + sin(uv.y * 5.0 - uTime * 2.8) * 0.065;
    vWaveFront = waveFront;

    float h = flagWaveHeight(uv, uTime, uMorph, uBreeze);

    // Finite-difference surface tangent & bitangent for smooth realistic satin shading
    float eps = 0.015;
    float hx = flagWaveHeight(uv + vec2(eps, 0.0), uTime, uMorph, uBreeze);
    float hy = flagWaveHeight(uv + vec2(0.0, eps), uTime, uMorph, uBreeze);

    vec3 pos = position;
    pos.z += h;
    // Slight organic Y arch on sketch matching the SVG bezier wave, relaxing into free billowing cloth
    float archStrength = mix(1.0, 0.0, clamp(uMorph * 1.1, 0.0, 1.0));
    pos.y += sin(uv.x * 6.28318) * 0.13 * archStrength;
    pos.x -= abs(h) * 0.065 * uv.x * uBreeze;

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
  uniform sampler2D uSketchMap;
  uniform sampler2D uSilkMap;
  uniform float uMorph;
  uniform float uOpacity;
  uniform float uStarGlow;
  uniform float uDissolve;
  uniform float uBreeze;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewPos;
  varying float vCrease;
  varying float vWaveFront;

  void main() {
    vec4 sketchTex = texture2D(uSketchMap, vUv);
    vec4 silkTex = texture2D(uSilkMap, vUv);

    // Smooth hoist-to-fly wind transition: 1.0 = transformed 3D silk, 0.0 = hand-drawn pencil sketch
    float isSilk = 1.0 - smoothstep(vWaveFront - 0.16, vWaveFront + 0.10, vUv.x);

    vec3 N = normalize(gl_FrontFacing ? vNormalView : -vNormalView);
    vec3 V = normalize(vViewPos);
    vec3 L = normalize(vec3(0.42, 0.56, 0.72));
    vec3 H = normalize(L + V);

    float diff = max(dot(N, L), 0.0);
    float spec = pow(max(dot(N, H), 0.0), 26.0) * 0.36;
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0) * 0.3;

    // Flat paper lighting for sketch side; rich dynamic satin fold lighting for silk side
    float foldShade = clamp(0.86 + vCrease * 0.62, 0.66, 1.2);
    vec3 litSilk = silkTex.rgb * (0.72 + diff * 0.42) * foldShade;
    litSilk += vec3(1.0, 0.93, 0.78) * spec * mix(0.4, 1.0, uBreeze);
    litSilk += vec3(1.0, 0.82, 0.42) * fresnel;

    vec3 litSketch = sketchTex.rgb * 0.97;
    vec3 col = mix(litSketch, litSilk, isSilk);

    // Luminous warm wind-crest shimmer sweeping along the exact morph frontier
    float frontierDist = (vUv.x - vWaveFront) * 10.5;
    float frontierGlow = exp(-frontierDist * frontierDist) * sin(uMorph * 3.14159) * 0.44;
    col += vec3(1.0, 0.91, 0.56) * frontierGlow;

    // Soft golden warmth centered over the 5-pointed star before dissolving
    float distStar = length((vUv - vec2(0.5, 0.5)) * vec2(1.42, 1.0));
    float halo = exp(-distStar * 3.6) * (0.35 + 0.1 * sin(uTime * 5.2));
    col += vec3(1.0, 0.88, 0.38) * (halo * uStarGlow * 1.15);

    // Soft center-out feathered radial dissolve (zero hard edge, GPU-friendly without atan)
    float edgeRipple = 0.028 * sin((vUv.x - 0.5) * 14.0 + uTime * 2.1) * cos((vUv.y - 0.5) * 12.0) * uDissolve;
    float radius = mix(-0.36, 1.28, uDissolve);
    float feather = 0.34;
    float dissolveMask = smoothstep(radius - feather, radius + feather, distStar + edgeRipple);

    float edgeDelta = (distStar - radius) * 4.6;
    float edgeGlow = exp(-edgeDelta * edgeDelta) * sin(uDissolve * 3.14159) * 0.38;
    col += vec3(1.0, 0.9, 0.56) * edgeGlow;

    float alpha = mix(sketchTex.a, silkTex.a, isSilk) * uOpacity * dissolveMask;
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), alpha);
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
    let silkTexture: THREE.CanvasTexture | null = null;
    let sketchTexture: THREE.CanvasTexture | null = null;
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
      // Matches the exact 78% centered footprint of the zoomed hand-drawn flag inside an aspect-[3/2] box
      camera.position.set(0, 0, 5.36);

      const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
      silkTexture = createVietnamFlagTexture(maxAniso);
      sketchTexture = createSketchFlagTexture(maxAniso);

      const segX = isSoftwareGl ? 22 : 60;
      const segY = isSoftwareGl ? 14 : 38;
      geometry = new THREE.PlaneGeometry(3.6, 2.4, segX, segY);

      material = new THREE.ShaderMaterial({
        uniforms: {
          uSketchMap: { value: sketchTexture },
          uSilkMap: { value: silkTexture },
          uTime: { value: 0 },
          uMorph: { value: 0 },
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
        material.uniforms.uMorph.value = st.morph;
        material.uniforms.uBreeze.value = st.breeze;
        material.uniforms.uStarGlow.value = st.starGlow;
        material.uniforms.uOpacity.value = st.opacity;
        material.uniforms.uDissolve.value = st.dissolve;

        // Subtle 3D perspective tilt matching zoom-flag handoff, then breathing with breeze
        const handoffTiltY = (1 - st.morph) * -0.14;
        const handoffTiltX = (1 - st.morph) * 0.08;
        flagMesh.rotation.y = handoffTiltY + Math.sin(elapsed * 1.4) * 0.085 * st.breeze;
        flagMesh.rotation.x = handoffTiltX + Math.cos(elapsed * 1.05) * 0.03 * st.breeze;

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
        silkTexture?.dispose();
        sketchTexture?.dispose();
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
      silkTexture?.dispose();
      sketchTexture?.dispose();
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
        <svg viewBox="0 0 300 200" className="h-[78%] w-[78%]">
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
      data-flag-engine="webgl-glsl-dual-morph"
      className="h-full w-full"
    />
  );
}
