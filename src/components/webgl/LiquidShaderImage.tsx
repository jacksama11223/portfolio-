import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';
import { useEffect, useRef, useState } from 'react';
import { scrollBridge } from '../../lib/scrollBridge';
import { usePortfolioStore } from '../../store/usePortfolioStore';

interface LiquidShaderImageProps {
  src: string;
  alt: string;
  className?: string;
}

const VERTEX = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT = `
precision highp float;
uniform sampler2D tMap;
uniform float uTime;
uniform float uHover;
uniform vec2 uMouse;
varying vec2 vUv;

void main() {
  vec2 uv = vUv;
  float dist = distance(uv, uMouse);
  float ripple = sin(dist * 18.0 - uTime * 4.6) * exp(-dist * 3.4) * uHover * 0.022;
  float oceanSwell = sin(uv.y * 8.0 + uTime * 2.2) * uHover * 0.005;
  vec2 distortedUv = clamp(uv + vec2(ripple + oceanSwell, ripple * 0.65), 0.002, 0.998);

  float shift = uHover * 0.0042;
  float r = texture2D(tMap, clamp(distortedUv + vec2(shift, 0.0), 0.002, 0.998)).r;
  float g = texture2D(tMap, distortedUv).g;
  float b = texture2D(tMap, clamp(distortedUv - vec2(shift, 0.0), 0.002, 0.998)).b;

  gl_FragColor = vec4(r, g, b, 1.0);
}
`;

export function LiquidShaderImage({ src, alt, className = '' }: LiquidShaderImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hoverTargetRef = useRef(0);
  const mouseRef = useRef<[number, number]>([0.5, 0.5]);
  const [textureReady, setTextureReady] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);

  useEffect(() => {
    setTextureReady(false);
    setImageLoaded(false);
    setImageError(false);

    const isLite =
      performanceMode === 'lite' ||
      (performanceMode === 'auto' && detectedLowFps) ||
      window.innerWidth < 768 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const pgl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (pgl) {
        const ext = pgl.getExtension('WEBGL_debug_renderer_info');
        const gpu = String(pgl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : pgl.RENDERER));
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        pgl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      isSoftwareGl = false;
    }

    if (isLite || isSoftwareGl) return;

    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') return;

    let disposed = false;
    let activeCleanup: (() => void) | null = null;
    let mountTimer = 0;

    const mountWebGL = () => {
      if (disposed || activeCleanup) return;

      let renderer: Renderer;
      let rafId = 0;
      let mountedDisposed = false;
      let textureUploaded = false;

      try {
        renderer = new Renderer({
          dpr: Math.min(window.devicePixelRatio || 1, 1.25),
          alpha: true,
          premultipliedAlpha: false,
        });
      } catch {
        return;
      }

      const gl = renderer.gl;
      gl.clearColor(0, 0, 0, 0);
      gl.canvas.style.position = 'absolute';
      gl.canvas.style.inset = '0';
      gl.canvas.style.width = '100%';
      gl.canvas.style.height = '100%';
      gl.canvas.style.display = 'block';
      gl.canvas.style.pointerEvents = 'none';
      gl.canvas.style.transition = 'opacity 260ms ease';
      gl.canvas.style.opacity = '0';
      container.appendChild(gl.canvas);

      const texture = new Texture(gl, { generateMipmaps: false });
      const geometry = new Triangle(gl);
      const program = new Program(gl, {
        vertex: VERTEX,
        fragment: FRAGMENT,
        transparent: true,
        uniforms: {
          tMap: { value: texture },
          uTime: { value: 0 },
          uHover: { value: 0 },
          uMouse: { value: [0.5, 0.5] },
        },
      });
      const mesh = new Mesh(gl, { geometry, program });

      const resize = () => {
        if (!container || mountedDisposed) return;
        const w = container.clientWidth || 640;
        const h = container.clientHeight || 360;
        renderer.setSize(w, h);
      };
      resize();

      const ro = new ResizeObserver(resize);
      ro.observe(container);

      const texImg = new Image();
      texImg.crossOrigin = 'anonymous';
      texImg.referrerPolicy = 'no-referrer';
      texImg.onload = () => {
        if (mountedDisposed || texImg.naturalWidth === 0) return;
        try {
          texture.image = texImg;
          textureUploaded = true;
          renderer.render({ scene: mesh });
          gl.canvas.style.opacity = '1';
          setTextureReady(true);
        } catch {
          gl.canvas.style.opacity = '0';
          setTextureReady(false);
        }
      };
      texImg.onerror = () => {
        gl.canvas.style.opacity = '0';
        setTextureReady(false);
      };
      texImg.src = src;

      let hoverCurrent = 0;
      const renderLoop = (time: number) => {
        if (mountedDisposed) return;
        if (textureUploaded) {
          const scrollBoost = Math.min(Math.abs(scrollBridge.velocity) * 0.015, 0.42);
          const targetHover = Math.max(hoverTargetRef.current, scrollBoost);
          if (targetHover > 0.002 || hoverCurrent > 0.002) {
            hoverCurrent += (targetHover - hoverCurrent) * 0.12;
            program.uniforms.uTime.value = time * 0.001;
            program.uniforms.uHover.value = hoverCurrent;
            program.uniforms.uMouse.value = mouseRef.current;
            renderer.render({ scene: mesh });
          }
        }
        rafId = window.requestAnimationFrame(renderLoop);
      };
      rafId = window.requestAnimationFrame(renderLoop);

      activeCleanup = () => {
        mountedDisposed = true;
        if (rafId) window.cancelAnimationFrame(rafId);
        ro.disconnect();
        if (gl.canvas.parentNode === container) {
          container.removeChild(gl.canvas);
        }
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        activeCleanup = null;
      };
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!mountTimer && !activeCleanup) {
            mountTimer = window.setTimeout(() => {
              mountTimer = 0;
              mountWebGL();
            }, 60);
          }
        } else {
          if (mountTimer) {
            window.clearTimeout(mountTimer);
            mountTimer = 0;
          }
          if (activeCleanup) {
            activeCleanup();
          }
        }
      },
      { threshold: 0.02, rootMargin: '40px' }
    );
    io.observe(container);

    return () => {
      disposed = true;
      if (mountTimer) window.clearTimeout(mountTimer);
      io.disconnect();
      activeCleanup?.();
    };
  }, [src, performanceMode, detectedLowFps]);

  return (
    <div
      ref={containerRef}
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
      className={`relative overflow-hidden bg-gradient-to-br from-[#DFF2FE] via-[#BAE6FD] to-[#7DD3FC] ${className}`}
    >
      {/* Semantic preview image stays permanently visible (opacity-100) so cards never blank out */}
      {!imageError ? (
        <img
          src={src}
          alt={alt}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setImageLoaded(true)}
          onError={() => setImageError(true)}
          className={`relative z-0 h-full w-full object-cover opacity-100 transition-transform duration-700 group-hover:scale-[1.03] ${
            imageLoaded || textureReady ? '' : 'animate-none'
          }`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center p-6 text-center">
          <span className="font-display text-xl font-bold text-[#0A2540]">{alt}</span>
        </div>
      )}
    </div>
  );
}
