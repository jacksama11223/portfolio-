import { Curtains, Plane } from 'curtainsjs';
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { scrollBridge } from '../../lib/scrollBridge';
import { usePortfolioStore } from '../../store/usePortfolioStore';

const VERTEX_SHADER = `
  precision mediump float;
  attribute vec3 aVertexPosition;
  attribute vec2 aTextureCoord;
  uniform mat4 uMVMatrix;
  uniform mat4 uPMatrix;
  uniform mat4 uTextureMatrix;
  uniform float uVelocity;
  uniform float uTime;
  varying vec3 vVertexPosition;
  varying vec2 vTextureCoord;

  void main() {
    vec3 pos = aVertexPosition;
    float waveFactor = clamp(uVelocity * 0.032, -0.22, 0.22);
    float curve = sin(pos.x * 2.2 + uTime * 2.4) * 0.045 * waveFactor;
    pos.z += curve + cos(pos.y * 2.8) * abs(waveFactor) * 0.08;
    pos.y += sin(pos.x * 1.57) * waveFactor * 0.09;

    gl_Position = uPMatrix * uMVMatrix * vec4(pos, 1.0);
    vTextureCoord = (uTextureMatrix * vec4(aTextureCoord, 0.0, 1.0)).xy;
    vVertexPosition = pos;
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec3 vVertexPosition;
  varying vec2 vTextureCoord;
  uniform sampler2D uSampler;
  uniform float uVelocity;
  uniform float uHover;
  uniform float uTime;
  uniform vec2 uMouse;

  void main() {
    vec2 uv = vTextureCoord;
    float dist = distance(uv, uMouse);
    float ripple = sin(dist * 16.0 - uTime * 4.2) * exp(-dist * 3.8) * uHover * 0.016;
    float scrollShift = clamp(abs(uVelocity) * 0.0005, 0.0, 0.008) + uHover * 0.003;

    vec2 distorted = uv + vec2(ripple, ripple * 0.6);
    float r = texture2D(uSampler, distorted + vec2(scrollShift, 0.0)).r;
    float g = texture2D(uSampler, distorted).g;
    float b = texture2D(uSampler, distorted - vec2(scrollShift, 0.0)).b;

    gl_FragColor = vec4(r, g, b, 1.0);
  }
`;

interface CurtainsCtxValue {
  curtains: any | null;
  enabled: boolean;
}

const CurtainsCtx = createContext<CurtainsCtxValue>({ curtains: null, enabled: false });

export function CurtainsWaveProvider({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [curtains, setCurtains] = useState<any | null>(null);
  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);

  useEffect(() => {
    const isLite =
      performanceMode === 'lite' ||
      (performanceMode === 'auto' && detectedLowFps) ||
      window.innerWidth < 768 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const host = containerRef.current;
    if (isLite || !host) {
      setCurtains(null);
      return;
    }

    let instance: any = null;
    let cancelled = false;
    try {
      instance = new Curtains({
        container: host,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
        failIfMajorPerformanceCaveat: false,
        watchScroll: false,
        autoRender: true,
      });

      instance.onError(() => {
        if (!cancelled) setCurtains(null);
      });

      instance.onRender(() => {
        instance?.updateScrollValues?.(0, window.scrollY);
      });

      setCurtains(instance);
    } catch {
      setCurtains(null);
    }

    return () => {
      cancelled = true;
      try {
        instance?.dispose();
      } catch {
        // ignore dispose errors on context loss
      }
      if (host) {
        while (host.firstChild) {
          host.removeChild(host.firstChild);
        }
      }
      setCurtains(null);
    };
  }, [performanceMode, detectedLowFps]);

  return (
    <CurtainsCtx.Provider value={{ curtains, enabled: Boolean(curtains) }}>
      <div className="relative">
        <div
          ref={containerRef}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[15]"
        />
        {children}
      </div>
    </CurtainsCtx.Provider>
  );
}

interface CurtainsWaveImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function CurtainsWaveImage({ src, alt, className = '' }: CurtainsWaveImageProps) {
  const { curtains, enabled } = useContext(CurtainsCtx);
  const planeElRef = useRef<HTMLDivElement>(null);
  const hoverTargetRef = useRef(0);
  const mouseRef = useRef<[number, number]>([0.5, 0.5]);
  const [planeReady, setPlaneReady] = useState(false);

  useEffect(() => {
    const el = planeElRef.current;
    if (!curtains || !enabled || !el) {
      setPlaneReady(false);
      return;
    }

    let plane: any = null;
    let unmounted = false;
    let smoothVelocity = 0;
    let smoothHover = 0;

    try {
      plane = new Plane(curtains, el, {
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        widthSegments: 16,
        heightSegments: 16,
        uniforms: {
          time: { name: 'uTime', type: '1f', value: 0 },
          velocity: { name: 'uVelocity', type: '1f', value: 0 },
          hover: { name: 'uHover', type: '1f', value: 0 },
          mouse: { name: 'uMouse', type: '2f', value: [0.5, 0.5] },
        },
      });

      plane
        .onReady(() => {
          if (!unmounted) setPlaneReady(true);
        })
        .onError(() => {
          if (!unmounted) setPlaneReady(false);
        })
        .onRender(() => {
          smoothVelocity += (scrollBridge.velocity - smoothVelocity) * 0.14;
          smoothHover += (hoverTargetRef.current - smoothHover) * 0.12;
          plane.uniforms.time.value += 0.016;
          plane.uniforms.velocity.value = smoothVelocity;
          plane.uniforms.hover.value = smoothHover;
          plane.uniforms.mouse.value = mouseRef.current;
        });
    } catch {
      setPlaneReady(false);
    }

    return () => {
      unmounted = true;
      try {
        plane?.remove();
      } catch {
        // ignore cleanup error
      }
      setPlaneReady(false);
    };
  }, [curtains, enabled, src]);

  return (
    <div
      ref={planeElRef}
      onMouseEnter={() => {
        hoverTargetRef.current = 1;
      }}
      onMouseLeave={() => {
        hoverTargetRef.current = 0;
      }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current = [
          (e.clientX - rect.left) / rect.width,
          1 - (e.clientY - rect.top) / rect.height,
        ];
      }}
      className={`relative overflow-hidden ${className}`}
    >
      <img
        src={src}
        alt={alt}
        crossOrigin="anonymous"
        data-sampler="uSampler"
        referrerPolicy="no-referrer"
        className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
          planeReady ? 'opacity-0' : 'opacity-100'
        }`}
      />
    </div>
  );
}
