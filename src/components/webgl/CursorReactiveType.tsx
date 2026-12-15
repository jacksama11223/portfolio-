import { useFBO } from '@react-three/drei';
import { Canvas, createPortal, useFrame, useThree } from '@react-three/fiber';
import { Component, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  scrollBridge,
  shaderConfig,
  subscribeGpuPauseChange,
} from '../../lib/scrollBridge';
import { usePortfolioStore } from '../../store/usePortfolioStore';

interface CursorReactiveTypeProps {
  text: string;
  accentWord?: string;
  onReadyChange?: (ready: boolean) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

class FboTypeBoundary extends Component<
  { fallback: ReactNode; children: ReactNode; onError?: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError?.();
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const VERTEX_SHADER = `
uniform float uTime;
uniform float uVelocity;
uniform float uHover;
uniform float uRippleStrength;
uniform vec2 uMouse;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = position;
  float slant = clamp(uVelocity * 0.0085, -0.14, 0.14);
  pos.x += (uv.y - 0.5) * slant * 24.0;

  float d = distance(uv, uMouse);
  float wave = sin(d * 18.0 - uTime * 4.5) * exp(-d * 3.5) * uHover * uRippleStrength;
  pos.z += wave * 6.0;
  pos.y += wave * 1.8;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;
uniform sampler2D uTexture;
uniform float uTime;
uniform float uHover;
uniform float uVelocity;
uniform float uRippleStrength;
uniform float uRgbShift;
uniform float uGrainAlpha;
uniform vec2 uMouse;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 uv = vUv;
  float dist = distance(uv, uMouse);
  float ripple = sin(dist * 20.0 - uTime * 5.0) * exp(-dist * 4.2) * (0.0075 * uHover + min(abs(uVelocity) * 0.0005, 0.006)) * uRippleStrength;
  vec2 distorted = clamp(uv + vec2(ripple, ripple * 0.45), 0.001, 0.999);

  float shift = (0.0028 * uHover + min(abs(uVelocity) * 0.00025, 0.004)) * uRgbShift;
  vec4 rSample = texture2D(uTexture, clamp(distorted + vec2(shift, 0.0), 0.001, 0.999));
  vec4 gSample = texture2D(uTexture, distorted);
  vec4 bSample = texture2D(uTexture, clamp(distorted - vec2(shift, 0.0), 0.001, 0.999));

  float alpha = max(gSample.a, max(rSample.a, bSample.a));
  if (alpha < 0.02) discard;

  vec3 col = vec3(rSample.r, gSample.g, bSample.b);
  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 60.0) - 0.5) * uGrainAlpha * 0.7;
  col = clamp(col + grain, 0.0, 1.0);

  gl_FragColor = vec4(col, alpha);
}
`;

function drawCrispHeadlineTexture(
  text: string,
  accentWord: string | undefined,
  widthPx: number,
  heightPx: number
): THREE.CanvasTexture {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(256, Math.round(widthPx * dpr));
  canvas.height = Math.max(120, Math.round(heightPx * dpr));
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, widthPx, heightPx);

    const fontSize = Math.max(32, Math.min(92, Math.round(widthPx * 0.142)));
    const lineHeight = fontSize * 1.02;
    ctx.font = `700 ${fontSize}px "Outfit", -apple-system, BlinkMacSystemFont, sans-serif`;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';

    const words = text.split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';
    const maxW = Math.max(180, widthPx - 8);

    for (const w of words) {
      const candidate = currentLine ? `${currentLine} ${w}` : w;
      if (ctx.measureText(candidate).width > maxW && currentLine) {
        lines.push(currentLine);
        currentLine = w;
      } else {
        currentLine = candidate;
      }
    }
    if (currentLine) lines.push(currentLine);

    const accentLower = accentWord?.toLowerCase();
    lines.forEach((line, lineIdx) => {
      const y = lineIdx * lineHeight;
      let cursorX = 0;
      const lineTokens = line.split(/(\s+)/);
      for (const tok of lineTokens) {
        const isAccent =
          Boolean(accentLower) &&
          tok.trim().toLowerCase().replace(/[.,!?]/g, '') === accentLower;

        if (isAccent) {
          ctx.font = `italic 700 ${Math.round(fontSize * 1.02)}px "Fraunces", Georgia, serif`;
          ctx.fillStyle = '#991E0D';
        } else {
          ctx.font = `700 ${fontSize}px "Outfit", -apple-system, BlinkMacSystemFont, sans-serif`;
          ctx.fillStyle = '#061A2E';
        }
        ctx.fillText(tok, cursorX, y);
        cursorX += ctx.measureText(tok).width;
      }
    });
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

interface FboPlaneProps {
  text: string;
  accentWord?: string;
  widthPx: number;
  heightPx: number;
  wrapRef: React.RefObject<HTMLDivElement | null>;
  hoverTargetRef: React.MutableRefObject<number>;
  mouseUvRef: React.MutableRefObject<[number, number]>;
  invalidateRef: React.MutableRefObject<(() => void) | null>;
  inView: boolean;
  modalPaused: boolean;
  onReady: () => void;
}

function FboTextStage({
  text,
  accentWord,
  widthPx,
  heightPx,
  wrapRef,
  hoverTargetRef,
  mouseUvRef,
  invalidateRef,
  inView,
  modalPaused,
  onReady,
}: FboPlaneProps) {
  const { gl, size, viewport, invalidate } = useThree();
  const fboWidth = Math.max(256, Math.round(size.width));
  const fboHeight = Math.max(120, Math.round(size.height));
  const fbo = useFBO(fboWidth, fboHeight, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
  });

  const offscreenScene = useMemo(() => new THREE.Scene(), []);
  const offscreenCamera = useMemo(() => {
    const cam = new THREE.OrthographicCamera(
      -viewport.width / 2,
      viewport.width / 2,
      viewport.height / 2,
      -viewport.height / 2,
      0.1,
      100
    );
    cam.position.set(0, 0, 10);
    return cam;
  }, [viewport.width, viewport.height]);

  useEffect(() => {
    offscreenCamera.left = -viewport.width / 2;
    offscreenCamera.right = viewport.width / 2;
    offscreenCamera.top = viewport.height / 2;
    offscreenCamera.bottom = -viewport.height / 2;
    offscreenCamera.updateProjectionMatrix();
  }, [offscreenCamera, viewport.width, viewport.height]);

  const [textTex, setTextTex] = useState<THREE.CanvasTexture | null>(null);
  const readySignaledRef = useRef(false);
  const fboDirtyRef = useRef(true);

  useEffect(() => {
    let active = true;
    const build = async () => {
      try {
        await document.fonts.ready;
      } catch {
        // ignore if fonts api unavailable
      }
      if (!active) return;
      const tex = drawCrispHeadlineTexture(text, accentWord, widthPx, heightPx);
      fboDirtyRef.current = true;
      setTextTex((prev) => {
        prev?.dispose();
        return tex;
      });
    };
    build();
    return () => {
      active = false;
    };
  }, [text, accentWord, widthPx, heightPx]);

  useEffect(() => {
    fboDirtyRef.current = true;
    if (inView && !modalPaused) invalidate();
  }, [textTex, viewport.width, viewport.height, invalidate, inView, modalPaused]);

  useEffect(() => {
    invalidateRef.current = () => {
      if (inView && !modalPaused) invalidate();
    };
    return () => {
      invalidateRef.current = null;
    };
  }, [invalidateRef, invalidate, inView, modalPaused]);

  // Wake demand-mode shader briefly on real scroll velocity while Hero is visible
  useEffect(() => {
    if (!inView || modalPaused) return;
    const onScroll = () => {
      if (Math.abs(scrollBridge.velocity) > 0.12 && window.scrollY < 760) {
        invalidate();
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [inView, modalPaused, invalidate]);

  useEffect(() => {
    return () => {
      textTex?.dispose();
    };
  }, [textTex]);

  const shaderUniforms = useMemo(
    () => ({
      uTexture: { value: fbo.texture },
      uTime: { value: 0 },
      uHover: { value: 0 },
      uVelocity: { value: 0 },
      uRippleStrength: { value: shaderConfig.rippleStrength },
      uRgbShift: { value: shaderConfig.rgbShift },
      uGrainAlpha: { value: shaderConfig.grainAlpha },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
    }),
    [fbo.texture]
  );

  const smoothHoverRef = useRef(0);
  const smoothVelRef = useRef(0);
  const lastActiveStateRef = useRef<'active' | 'idle' | ''>('');

  useFrame((state) => {
    if (!textTex || modalPaused) return;

    if (fboDirtyRef.current) {
      const prevTarget = gl.getRenderTarget();
      gl.setRenderTarget(fbo);
      gl.setClearColor(0x000000, 0);
      gl.clear();
      gl.render(offscreenScene, offscreenCamera);
      gl.setRenderTarget(prevTarget);
      fboDirtyRef.current = false;
    }

    if (!readySignaledRef.current && !fboDirtyRef.current) {
      readySignaledRef.current = true;
      onReady();
    }

    smoothHoverRef.current += (hoverTargetRef.current - smoothHoverRef.current) * 0.14;
    smoothVelRef.current += (scrollBridge.velocity - smoothVelRef.current) * 0.12;

    const needsMoreFrames =
      hoverTargetRef.current > 0.01 ||
      smoothHoverRef.current > 0.005 ||
      Math.abs(scrollBridge.velocity) > 0.08 ||
      Math.abs(smoothVelRef.current) > 0.03;

    if (!needsMoreFrames) {
      smoothHoverRef.current = 0;
      smoothVelRef.current = 0;
    }

    const nextActiveState: 'active' | 'idle' = needsMoreFrames ? 'active' : 'idle';
    if (lastActiveStateRef.current !== nextActiveState) {
      lastActiveStateRef.current = nextActiveState;
      if (wrapRef.current) {
        wrapRef.current.dataset.fboActive = nextActiveState;
      }
    }

    shaderUniforms.uTexture.value = fbo.texture;
    shaderUniforms.uTime.value = state.clock.getElapsedTime();
    shaderUniforms.uHover.value = smoothHoverRef.current;
    shaderUniforms.uVelocity.value = smoothVelRef.current;
    shaderUniforms.uRippleStrength.value = shaderConfig.rippleStrength;
    shaderUniforms.uRgbShift.value = shaderConfig.rgbShift;
    shaderUniforms.uGrainAlpha.value = shaderConfig.grainAlpha;
    shaderUniforms.uMouse.value.set(mouseUvRef.current[0], mouseUvRef.current[1]);

    if (needsMoreFrames && inView && !modalPaused) {
      state.invalidate();
    }
  });

  return (
    <>
      {textTex &&
        createPortal(
          <mesh>
            <planeGeometry args={[viewport.width, viewport.height]} />
            <meshBasicMaterial map={textTex} transparent toneMapped={false} />
          </mesh>,
          offscreenScene
        )}

      <mesh>
        <planeGeometry args={[viewport.width, viewport.height, 24, 16]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          uniforms={shaderUniforms}
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
        />
      </mesh>
    </>
  );
}

export function CursorReactiveType({
  text,
  accentWord,
  onReadyChange,
}: CursorReactiveTypeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const hoverTargetRef = useRef(0);
  const mouseUvRef = useRef<[number, number]>([0.5, 0.5]);
  const invalidateRef = useRef<(() => void) | null>(null);
  const [size, setSize] = useState({ width: 560, height: 220 });
  const [inView, setInView] = useState(true);
  const [modalPaused, setModalPaused] = useState(() => scrollBridge.modalPaused);
  const [disabled, setDisabled] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);

  useEffect(() => {
    setModalPaused(scrollBridge.modalPaused);
    return subscribeGpuPauseChange(() => {
      setModalPaused(scrollBridge.modalPaused);
      if (!scrollBridge.modalPaused) {
        invalidateRef.current?.();
      }
    });
  }, []);

  useEffect(() => {
    const evaluate = () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const isMobileViewport = window.innerWidth < 768;
      const isLite =
        reduced ||
        isMobileViewport ||
        performanceMode === 'lite' ||
        (performanceMode === 'auto' && detectedLowFps);

      let webglAvailable = false;
      try {
        const c = document.createElement('canvas');
        const gl = c.getContext('webgl2') || c.getContext('webgl');
        webglAvailable = Boolean(gl);
        gl?.getExtension('WEBGL_lose_context')?.loseContext();
      } catch {
        webglAvailable = false;
      }

      const shouldDisable = isLite || !webglAvailable;
      setDisabled(shouldDisable);
      if (shouldDisable) {
        onReadyChange?.(false);
      }
    };

    evaluate();
    window.addEventListener('resize', evaluate);
    return () => window.removeEventListener('resize', evaluate);
  }, [performanceMode, detectedLowFps, onReadyChange]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || disabled) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };
    updateSize();

    const ro = new ResizeObserver(updateSize);
    ro.observe(el);

    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    io.observe(el);

    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [disabled]);

  if (disabled) return null;

  return (
    <div
      ref={wrapRef}
      data-testid="hero-fbo-canvas"
      data-fbo-active="idle"
      aria-hidden="true"
      onMouseEnter={() => {
        hoverTargetRef.current = 1;
        invalidateRef.current?.();
      }}
      onMouseLeave={() => {
        hoverTargetRef.current = 0;
        invalidateRef.current?.();
      }}
      onMouseMove={(e) => {
        hoverTargetRef.current = 1;
        const rect = e.currentTarget.getBoundingClientRect();
        mouseUvRef.current = [
          (e.clientX - rect.left) / Math.max(rect.width, 1),
          1 - (e.clientY - rect.top) / Math.max(rect.height, 1),
        ];
        invalidateRef.current?.();
      }}
      className="absolute inset-0 z-10 h-full w-full"
    >
      <FboTypeBoundary
        fallback={null}
        onError={() => {
          setDisabled(true);
          onReadyChange?.(false);
        }}
      >
        <Canvas
          orthographic
          frameloop={inView && !modalPaused ? 'demand' : 'never'}
          dpr={isSoftwareGl ? 0.5 : [1, 1.35]}
          camera={{ zoom: 1, position: [0, 0, 10] }}
          style={{ background: 'transparent', width: '100%', height: '100%', touchAction: 'pan-y' }}
          gl={{
            alpha: true,
            premultipliedAlpha: false,
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
          }}
          onCreated={({ gl }) => {
            gl.setClearColor(0x000000, 0);
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setDisabled(true);
              onReadyChange?.(false);
            });
          }}
        >
          <FboTextStage
            text={text}
            accentWord={accentWord}
            widthPx={size.width}
            heightPx={size.height}
            wrapRef={wrapRef}
            hoverTargetRef={hoverTargetRef}
            mouseUvRef={mouseUvRef}
            invalidateRef={invalidateRef}
            inView={inView}
            modalPaused={modalPaused}
            onReady={() => onReadyChange?.(true)}
          />
        </Canvas>
      </FboTypeBoundary>
    </div>
  );
}
