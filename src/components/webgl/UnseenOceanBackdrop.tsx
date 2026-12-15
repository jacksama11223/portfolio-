import Particles, { ParticlesProvider } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import simplexNoise3d from 'glsl-noise/simplex/3d.glsl?raw';
import { Mesh, Program, Renderer, Triangle } from 'ogl';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  isFastScrollingNow,
  scrollBridge,
  shaderConfig,
  subscribeGpuPauseChange,
} from '../../lib/scrollBridge';
import { usePortfolioStore } from '../../store/usePortfolioStore';

type ParticlesContainer = {
  pause: () => void;
  play: () => void;
};

const VERTEX_SHADER = `
attribute vec2 uv;
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;
uniform float uTime;
uniform float uScroll;
uniform float uVelocity;
uniform float uWaveSpeed;
uniform float uRippleStrength;
uniform float uGrainAlpha;
uniform vec2 uMouse;
uniform vec2 uResolution;
varying vec2 vUv;

${simplexNoise3d}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 st = vUv;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  vec2 p = vec2((st.x - 0.5) * aspect, st.y - 0.5);
  float t = uTime * uWaveSpeed;

  vec2 mouseNorm = vec2(uMouse.x * 0.5 * aspect, uMouse.y * 0.5);
  float mouseDist = length(p - mouseNorm);
  float mouseRipple = sin(mouseDist * 12.0 - t * 2.6) * exp(-mouseDist * 2.1) * 0.068 * uRippleStrength;

  float scrollPhase = uScroll * 4.4;
  float warp = snoise(vec3(p * 1.45 + vec2(t * 0.06, scrollPhase * 0.4), t * 0.16));
  float flow = snoise(vec3(p * 2.5 + vec2(warp * 0.65, -scrollPhase * 0.52) + mouseRipple, t * 0.24));
  float swell = 0.5 + 0.5 * sin(p.y * 5.2 + warp * 2.8 - scrollPhase * 1.4 + t * 0.75);
  float caustic = pow(clamp(0.5 + 0.5 * sin(flow * 4.8 + p.x * 2.4 - scrollPhase + mouseRipple * 9.0), 0.0, 1.0), 2.1);

  /* Deepened Ocean-Blue + subtle warm Editorial shimmer, keeping high luminance for WCAG AAA dark ink */
  vec3 canvasBase   = vec3(0.845, 0.935, 0.992);
  vec3 oceanMist    = vec3(0.625, 0.855, 0.980);
  vec3 ceruleanSilk = vec3(0.160, 0.680, 0.945);
  vec3 deepWave     = vec3(0.012, 0.440, 0.720);

  float waveBand = smoothstep(-0.35, 0.75, warp * 0.72 + flow * 0.52);
  vec3 col = mix(canvasBase, oceanMist, waveBand * 0.88);
  col = mix(col, ceruleanSilk, clamp(swell * 0.24 + caustic * (0.42 + min(abs(uVelocity) * 0.035, 0.22)), 0.0, 0.70));
  col = mix(col, deepWave, smoothstep(0.58, 0.95, caustic) * 0.28);

  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 60.0) - 0.5) * uGrainAlpha;
  col += grain;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const initParticlesEngine = async (engine: Parameters<typeof loadSlim>[0]) => {
  await loadSlim(engine);
};

export function UnseenOceanBackdrop() {
  const glHostRef = useRef<HTMLDivElement>(null);
  const particlesContainerRef = useRef<ParticlesContainer | undefined>(undefined);
  const performanceMode = usePortfolioStore((s) => s.performanceMode);
  const detectedLowFps = usePortfolioStore((s) => s.detectedLowFps);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isLite =
    reducedMotion ||
    performanceMode === 'lite' ||
    (performanceMode === 'auto' && detectedLowFps);

  const handleParticlesLoaded = useCallback(async (container?: ParticlesContainer) => {
    particlesContainerRef.current = container;
    if (container && scrollBridge.modalPaused) {
      container.pause();
    }
  }, []);

  useEffect(() => {
    if (isLite) return;
    const syncParticlesPause = () => {
      const container = particlesContainerRef.current;
      if (!container) return;
      if (scrollBridge.modalPaused || document.hidden) {
        container.pause();
      } else {
        container.play();
      }
    };
    const unsubPause = subscribeGpuPauseChange(syncParticlesPause);
    return () => {
      unsubPause();
    };
  }, [isLite]);

  useEffect(() => {
    if (isLite) return;
    const host = glHostRef.current;
    if (!host) return;

    let renderer: Renderer;
    let rafId = 0;
    let disposed = false;

    let softwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const pgl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (pgl) {
        const ext = pgl.getExtension('WEBGL_debug_renderer_info');
        const gpu = String(pgl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : pgl.RENDERER));
        softwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        pgl.getExtension('WEBGL_lose_context')?.loseContext();
      }
    } catch {
      softwareGl = false;
    }

    const isCompact = window.innerWidth < 1024;
    try {
      renderer = new Renderer({
        dpr: softwareGl ? 0.22 : isCompact ? 0.45 : 0.55,
        alpha: false,
      });
    } catch {
      return;
    }

    const gl = renderer.gl;
    gl.canvas.style.width = '100%';
    gl.canvas.style.height = '100%';
    gl.canvas.style.display = 'block';
    host.appendChild(gl.canvas);

    const geometry = new Triangle(gl);
    const program = new Program(gl, {
      vertex: VERTEX_SHADER,
      fragment: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uVelocity: { value: 0 },
        uWaveSpeed: { value: shaderConfig.waveSpeed },
        uRippleStrength: { value: shaderConfig.rippleStrength },
        uGrainAlpha: { value: shaderConfig.grainAlpha },
        uMouse: { value: [0, 0] },
        uResolution: { value: [window.innerWidth, window.innerHeight] },
      },
    });
    const mesh = new Mesh(gl, { geometry, program });

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h);
      program.uniforms.uResolution.value = [w, h];
    };
    resize();
    window.addEventListener('resize', resize);

    let mx = 0;
    let my = 0;
    let scrollS = 0;
    let velS = 0;
    let isDocVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let lastRenderAt = 0;
    const baseFrameMs = softwareGl ? 220 : 33;

    const scheduleNext = () => {
      if (disposed || !isDocVisible || scrollBridge.modalPaused) {
        rafId = 0;
        return;
      }
      if (softwareGl) {
        rafId = window.setTimeout(() => {
          if (!disposed) tick(performance.now());
        }, baseFrameMs);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const tick = (now: number) => {
      if (disposed) return;
      if (!isDocVisible || scrollBridge.modalPaused) {
        rafId = 0;
        return;
      }

      // Pace shader updates to ~30fps and ease GPU cadence during high-velocity scroll bursts
      const fastScrolling = isFastScrollingNow(3.5);
      const minInterval = fastScrolling
        ? softwareGl
          ? 340
          : Math.max(baseFrameMs, 66)
        : baseFrameMs;

      if (now - lastRenderAt >= minInterval || lastRenderAt === 0) {
        lastRenderAt = now;
        mx += (scrollBridge.pointerX - mx) * 0.08;
        my += (scrollBridge.pointerY - my) * 0.08;
        scrollS += (scrollBridge.progress - scrollS) * 0.1;
        velS += (scrollBridge.velocity - velS) * 0.12;

        program.uniforms.uTime.value = now * 0.001;
        program.uniforms.uScroll.value = scrollS;
        program.uniforms.uVelocity.value = velS;
        program.uniforms.uWaveSpeed.value = shaderConfig.waveSpeed;
        program.uniforms.uRippleStrength.value = shaderConfig.rippleStrength;
        program.uniforms.uGrainAlpha.value = shaderConfig.grainAlpha;
        program.uniforms.uMouse.value = [mx, my];

        renderer.render({ scene: mesh });
      }

      scheduleNext();
    };

    tick(performance.now());

    const onVisibilityOrPause = () => {
      isDocVisible = typeof document !== 'undefined' ? !document.hidden : true;
      const pContainer = particlesContainerRef.current;
      if (pContainer) {
        if (!isDocVisible || scrollBridge.modalPaused) {
          pContainer.pause();
        } else {
          pContainer.play();
        }
      }
      if (isDocVisible && !scrollBridge.modalPaused && !rafId && !disposed) {
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityOrPause);
    const unsubPause = subscribeGpuPauseChange(onVisibilityOrPause);

    return () => {
      disposed = true;
      unsubPause();
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(rafId);
      }
      document.removeEventListener('visibilitychange', onVisibilityOrPause);
      window.removeEventListener('resize', resize);
      if (gl.canvas.parentNode === host) {
        host.removeChild(gl.canvas);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [isLite]);

  const particleOptions = useMemo(() => {
    const mobileViewport = typeof window !== 'undefined' && window.innerWidth < 768;
    return {
      fullScreen: { enable: false },
      fpsLimit: mobileViewport ? 24 : 30,
      detectRetina: false,
      particles: {
        number: { value: mobileViewport ? 10 : 20, density: { enable: true } },
        color: { value: ['#025891', '#0284c7', '#38bdf8', '#ffffff'] },
        opacity: { value: { min: 0.3, max: 0.72 } },
        size: { value: { min: 1.8, max: 4.0 } },
        move: {
          enable: true,
          speed: 0.85,
          direction: 'top-right' as const,
          outModes: { default: 'out' as const },
        },
        links: {
          enable: !mobileViewport,
          distance: 130,
          color: '#0284c7',
          opacity: 0.22,
          width: 1.0,
        },
      },
      interactivity: {
        events: {
          onHover: { enable: !mobileViewport, mode: 'grab' },
        },
        modes: {
          grab: { distance: 150, links: { opacity: 0.4 } },
        },
      },
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#E8F3FC]"
      style={{
        contain: 'strict',
        backgroundImage:
          'radial-gradient(circle at 78% 18%, rgba(56, 189, 248, 0.42), transparent 52%), radial-gradient(circle at 15% 76%, rgba(2, 88, 145, 0.26), transparent 58%), radial-gradient(circle at 50% 45%, rgba(125, 211, 252, 0.30), transparent 65%)',
      }}
    >
      {!isLite && <div ref={glHostRef} className="absolute inset-0 h-full w-full" />}
      {!isLite && (
        <ParticlesProvider init={initParticlesEngine}>
          <Particles
            id="unseen-ocean-particles"
            options={particleOptions}
            particlesLoaded={handleParticlesLoaded}
            className="absolute inset-0 h-full w-full"
          />
        </ParticlesProvider>
      )}
      {/* Lightweight alpha-composited procedural grain texture (no full-screen mix-blend pass) */}
      <div
        data-testid="studio-film-grain"
        className="studio-film-grain pointer-events-none absolute inset-0 h-full w-full"
      />
    </div>
  );
}
