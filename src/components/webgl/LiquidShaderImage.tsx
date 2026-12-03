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
  gl_Position = vec4(position, 0, 1);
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
  float ripple = sin(dist * 18.0 - uTime * 4.5) * exp(-dist * 3.5) * uHover * 0.022;
  vec2 distortedUv = uv + vec2(ripple, ripple * 0.65);

  float shift = uHover * 0.0045;
  float r = texture2D(tMap, distortedUv + vec2(shift, 0.0)).r;
  float g = texture2D(tMap, distortedUv).g;
  float b = texture2D(tMap, distortedUv - vec2(shift, 0.0)).b;

  gl_FragColor = vec4(r, g, b, 1.0);
}
`;

export function LiquidShaderImage({ src, alt, className = '' }: LiquidShaderImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hoverTargetRef = useRef(0);
  const mouseRef = useRef<[number, number]>([0.5, 0.5]);
  const [fallbackMode, setFallbackMode] = useState(false);

  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);

  useEffect(() => {
    const isLite =
      performanceMode === 'lite' ||
      (performanceMode === 'auto' && detectedLowFps) ||
      window.innerWidth < 768 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (isLite) {
      setFallbackMode(true);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let renderer: Renderer;
    let rafId = 0;
    let disposed = false;

    try {
      renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio, 1.5), alpha: false });
    } catch {
      setFallbackMode(true);
      return;
    }

    const gl = renderer.gl;
    gl.canvas.style.width = '100%';
    gl.canvas.style.height = '100%';
    gl.canvas.style.display = 'block';
    container.appendChild(gl.canvas);

    const texture = new Texture(gl, { generateMipmaps: true });
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!disposed) texture.image = img;
    };
    img.onerror = () => setFallbackMode(true);
    img.src = src;

    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: VERTEX,
      fragment: FRAGMENT,
      uniforms: {
        tMap: { value: texture },
        uTime: { value: 0 },
        uHover: { value: 0 },
        uMouse: { value: [0.5, 0.5] },
      },
    });
    const mesh = new Mesh(gl, { geometry, program });

    const resize = () => {
      if (!container) return;
      renderer.setSize(container.clientWidth || 400, container.clientHeight || 300);
    };
    resize();
    window.addEventListener('resize', resize);

    let hoverCurrent = 0;
    const renderLoop = (time: number) => {
      if (disposed) return;
      const scrollBoost = Math.min(Math.abs(scrollBridge.velocity) * 0.012, 0.38);
      const targetHover = Math.max(hoverTargetRef.current, scrollBoost);
      hoverCurrent += (targetHover - hoverCurrent) * 0.12;
      program.uniforms.uTime.value = time * 0.001;
      program.uniforms.uHover.value = hoverCurrent;
      program.uniforms.uMouse.value = mouseRef.current;
      renderer.render({ scene: mesh });
      rafId = window.requestAnimationFrame(renderLoop);
    };
    rafId = window.requestAnimationFrame(renderLoop);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (gl.canvas.parentNode === container) {
        container.removeChild(gl.canvas);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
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
      className={`relative overflow-hidden bg-[#E0F2FE] ${className}`}
    >
      {/* Keep semantic img behind/fallback so layout never collapses */}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 ${
          fallbackMode ? 'opacity-100' : 'pointer-events-none opacity-0 absolute inset-0'
        }`}
      />
    </div>
  );
}
