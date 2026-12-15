import { Mesh, Program, Renderer, Texture, Triangle } from 'ogl';
import { useEffect, useRef, useState } from 'react';
import {
  scrollBridge,
  shaderConfig,
  subscribeGpuPauseChange,
} from '../../lib/scrollBridge';
import { usePortfolioStore } from '../../store/usePortfolioStore';

export type ProjectShaderMode = 'wave' | 'ascii';

interface LiquidShaderImageProps {
  src: string;
  alt: string;
  className?: string;
  shaderMode?: ProjectShaderMode;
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
uniform float uAsciiMix;
uniform float uAsciiDensity;
uniform float uRippleStrength;
uniform float uRgbShift;
uniform float uWaveSpeed;
uniform vec2 uMouse;
uniform vec2 uResolution;
varying vec2 vUv;

float glyphPattern(float lum, vec2 cellUv) {
  vec2 p = abs(cellUv - 0.5);
  float d = length(cellUv - 0.5);
  /* Quantized procedural typographic glyph masks: dot -> plus -> bracket -> block */
  if (lum < 0.18) {
    return 0.08;
  } else if (lum < 0.36) {
    return step(d, 0.16);
  } else if (lum < 0.56) {
    float cross = max(step(p.x, 0.09) * step(p.y, 0.34), step(p.y, 0.09) * step(p.x, 0.34));
    return cross;
  } else if (lum < 0.78) {
    float ring = step(0.18, d) * step(d, 0.38);
    return max(ring, step(p.x, 0.07) * step(p.y, 0.42));
  }
  return max(step(p.x, 0.36) * step(p.y, 0.36), step(p.x, 0.12) * step(p.y, 0.46));
}

void main() {
  vec2 uv = vUv;
  float t = uTime * uWaveSpeed;
  float dist = distance(uv, uMouse);
  float ripple = sin(dist * 18.0 - t * 4.6) * exp(-dist * 3.4) * uHover * 0.024 * uRippleStrength;
  float oceanSwell = sin(uv.y * 8.0 + t * 2.2) * uHover * 0.0055;
  vec2 distortedUv = clamp(uv + vec2(ripple + oceanSwell, ripple * 0.65), 0.002, 0.998);

  float shift = uHover * 0.0044 * uRgbShift;
  float r = texture2D(tMap, clamp(distortedUv + vec2(shift, 0.0), 0.002, 0.998)).r;
  float g = texture2D(tMap, distortedUv).g;
  float b = texture2D(tMap, clamp(distortedUv - vec2(shift, 0.0), 0.002, 0.998)).b;
  vec3 waveColor = vec3(r, g, b);

  if (uAsciiMix <= 0.01) {
    gl_FragColor = vec4(waveColor, 1.0);
    return;
  }

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 grid = vec2(uAsciiDensity * aspect, uAsciiDensity);
  vec2 cellIdx = floor(distortedUv * grid);
  vec2 cellUv = fract(distortedUv * grid);
  vec2 sampleUv = clamp((cellIdx + 0.5) / grid, 0.002, 0.998);

  vec3 texCell = texture2D(tMap, sampleUv).rgb;
  float lum = dot(texCell, vec3(0.299, 0.587, 0.114));
  float mask = glyphPattern(1.0 - lum * 0.72 + uHover * 0.12, cellUv);

  vec3 bgCell = mix(vec3(0.03, 0.11, 0.20), vec3(0.91, 0.96, 1.0), 0.15);
  vec3 inkCell = mix(vec3(0.13, 0.83, 0.93), texCell * 1.15, 0.55);
  vec3 asciiColor = mix(bgCell, inkCell, mask);

  vec3 finalCol = mix(waveColor, asciiColor, uAsciiMix);
  gl_FragColor = vec4(finalCol, 1.0);
}
`;

export function LiquidShaderImage({
  src,
  alt,
  className = '',
  shaderMode = 'wave',
}: LiquidShaderImageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hoverTargetRef = useRef(0);
  const asciiTargetRef = useRef(shaderMode === 'ascii' ? 1 : 0);
  const mouseRef = useRef<[number, number]>([0.5, 0.5]);
  const wakeLoopRef = useRef<(() => void) | null>(null);
  const [textureReady, setTextureReady] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);

  useEffect(() => {
    asciiTargetRef.current = shaderMode === 'ascii' ? 1 : 0;
    wakeLoopRef.current?.();
  }, [shaderMode]);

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
          uAsciiMix: { value: asciiTargetRef.current },
          uAsciiDensity: { value: shaderConfig.asciiDensity },
          uRippleStrength: { value: shaderConfig.rippleStrength },
          uRgbShift: { value: shaderConfig.rgbShift },
          uWaveSpeed: { value: shaderConfig.waveSpeed },
          uMouse: { value: [0.5, 0.5] },
          uResolution: { value: [container.clientWidth || 640, container.clientHeight || 360] },
        },
      });
      const mesh = new Mesh(gl, { geometry, program });

      const resize = () => {
        if (!container || mountedDisposed) return;
        const w = container.clientWidth || 640;
        const h = container.clientHeight || 360;
        renderer.setSize(w, h);
        program.uniforms.uResolution.value = [w, h];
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
      let asciiCurrent = asciiTargetRef.current;
      const renderLoop = (time: number) => {
        rafId = 0;
        if (mountedDisposed || scrollBridge.modalPaused) return;
        if (!textureUploaded) return;

        const targetHover = hoverTargetRef.current;
        const targetAscii = asciiTargetRef.current;
        const needsUpdate =
          targetHover > 0.002 ||
          hoverCurrent > 0.004 ||
          Math.abs(targetAscii - asciiCurrent) > 0.005;

        if (!needsUpdate) {
          hoverCurrent = 0;
          asciiCurrent = targetAscii;
          return;
        }

        hoverCurrent += (targetHover - hoverCurrent) * 0.14;
        asciiCurrent += (targetAscii - asciiCurrent) * 0.16;
        program.uniforms.uTime.value = time * 0.001;
        program.uniforms.uHover.value = hoverCurrent;
        program.uniforms.uAsciiMix.value = asciiCurrent;
        program.uniforms.uAsciiDensity.value = shaderConfig.asciiDensity;
        program.uniforms.uRippleStrength.value = shaderConfig.rippleStrength;
        program.uniforms.uRgbShift.value = shaderConfig.rgbShift;
        program.uniforms.uWaveSpeed.value = shaderConfig.waveSpeed;
        program.uniforms.uMouse.value = mouseRef.current;
        renderer.render({ scene: mesh });

        rafId = window.requestAnimationFrame(renderLoop);
      };

      const wakeLoop = () => {
        if (mountedDisposed || scrollBridge.modalPaused || rafId) return;
        rafId = window.requestAnimationFrame(renderLoop);
      };
      wakeLoopRef.current = wakeLoop;
      const unsubPause = subscribeGpuPauseChange(() => {
        if (!scrollBridge.modalPaused) wakeLoop();
      });

      activeCleanup = () => {
        mountedDisposed = true;
        wakeLoopRef.current = null;
        unsubPause();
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
      data-shader-mode={shaderMode}
      onMouseEnter={() => {
        hoverTargetRef.current = 1;
        wakeLoopRef.current?.();
      }}
      onMouseLeave={() => {
        hoverTargetRef.current = 0;
        wakeLoopRef.current?.();
      }}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current = [
          (e.clientX - rect.left) / rect.width,
          1 - (e.clientY - rect.top) / rect.height,
        ];
        if (hoverTargetRef.current > 0) wakeLoopRef.current?.();
      }}
      className={`relative overflow-hidden bg-gradient-to-br from-[#D7ECFC] via-[#BAE6FD] to-[#7DD3FC] ${className}`}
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
          <span className="font-display text-xl font-bold text-[#061A2E]">{alt}</span>
        </div>
      )}
    </div>
  );
}
