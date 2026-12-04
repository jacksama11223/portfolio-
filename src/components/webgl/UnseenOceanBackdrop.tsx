import Particles, { ParticlesProvider } from '@tsparticles/react';
import { loadSlim } from '@tsparticles/slim';
import simplexNoise3d from 'glsl-noise/simplex/3d.glsl?raw';
import { Mesh, Program, Renderer, Triangle } from 'ogl';
import { useEffect, useMemo, useRef, useState } from 'react';
import { scrollBridge } from '../../lib/scrollBridge';
import { usePortfolioStore } from '../../store/usePortfolioStore';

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

  vec2 mouseNorm = vec2(uMouse.x * 0.5 * aspect, uMouse.y * 0.5);
  float mouseDist = length(p - mouseNorm);
  float mouseRipple = sin(mouseDist * 12.0 - uTime * 2.6) * exp(-mouseDist * 2.1) * 0.065;

  float scrollPhase = uScroll * 4.4;
  float warp = snoise(vec3(p * 1.45 + vec2(uTime * 0.06, scrollPhase * 0.4), uTime * 0.16));
  float flow = snoise(vec3(p * 2.5 + vec2(warp * 0.65, -scrollPhase * 0.52) + mouseRipple, uTime * 0.24));
  float swell = 0.5 + 0.5 * sin(p.y * 5.2 + warp * 2.8 - scrollPhase * 1.4 + uTime * 0.75);
  float caustic = pow(clamp(0.5 + 0.5 * sin(flow * 4.8 + p.x * 2.4 - scrollPhase + mouseRipple * 9.0), 0.0, 1.0), 2.1);

  vec3 canvasBase   = vec3(0.865, 0.949, 0.996);
  vec3 oceanMist    = vec3(0.660, 0.875, 0.988);
  vec3 ceruleanSilk = vec3(0.180, 0.710, 0.968);
  vec3 deepWave     = vec3(0.008, 0.518, 0.780);

  float waveBand = smoothstep(-0.35, 0.75, warp * 0.72 + flow * 0.52);
  vec3 col = mix(canvasBase, oceanMist, waveBand * 0.88);
  col = mix(col, ceruleanSilk, clamp(swell * 0.24 + caustic * (0.42 + min(abs(uVelocity) * 0.035, 0.22)), 0.0, 0.72));
  col = mix(col, deepWave, smoothstep(0.55, 0.95, caustic) * 0.30);

  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.016;
  col += grain;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const initParticlesEngine = async (engine: Parameters<typeof loadSlim>[0]) => {
  await loadSlim(engine);
};

export function UnseenOceanBackdrop() {
  const glHostRef = useRef<HTMLDivElement>(null);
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
        dpr: softwareGl ? 0.3 : isCompact ? 0.65 : 0.8,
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
    let isDocVisible = true;

    const tick = (now: number) => {
      if (disposed) return;
      if (!isDocVisible) {
        rafId = 0;
        return;
      }
      mx += (scrollBridge.pointerX - mx) * 0.06;
      my += (scrollBridge.pointerY - my) * 0.06;
      scrollS += (scrollBridge.progress - scrollS) * 0.08;
      velS += (scrollBridge.velocity - velS) * 0.1;

      program.uniforms.uTime.value = now * 0.001;
      program.uniforms.uScroll.value = scrollS;
      program.uniforms.uVelocity.value = velS;
      program.uniforms.uMouse.value = [mx, my];

      renderer.render({ scene: mesh });
      if (softwareGl) {
        rafId = window.setTimeout(() => {
          if (!disposed && isDocVisible) tick(performance.now());
        }, 180);
      } else {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);

    const onVisibilityChange = () => {
      isDocVisible = typeof document !== 'undefined' ? !document.hidden : true;
      if (isDocVisible && !rafId && !disposed) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      disposed = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(rafId);
      }
      document.removeEventListener('visibilitychange', onVisibilityChange);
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
        number: { value: mobileViewport ? 18 : 36, density: { enable: true } },
        color: { value: ['#0284c7', '#0ea5e9', '#38bdf8', '#ffffff'] },
        opacity: { value: { min: 0.38, max: 0.85 } },
        size: { value: { min: 2.0, max: 4.6 } },
        move: {
          enable: true,
          speed: 1.0,
          direction: 'top-right' as const,
          outModes: { default: 'out' as const },
        },
        links: {
          enable: true,
          distance: 145,
          color: '#0ea5e9',
          opacity: 0.32,
          width: 1.1,
        },
      },
      interactivity: {
        events: {
          onHover: { enable: !mobileViewport, mode: 'grab' },
        },
        modes: {
          grab: { distance: 160, links: { opacity: 0.5 } },
        },
      },
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#DFF2FE]"
      style={{
        contain: 'strict',
        backgroundImage:
          'radial-gradient(circle at 78% 18%, rgba(56, 189, 248, 0.45), transparent 52%), radial-gradient(circle at 15% 76%, rgba(2, 132, 199, 0.28), transparent 58%), radial-gradient(circle at 50% 45%, rgba(125, 211, 252, 0.32), transparent 65%)',
      }}
    >
      {!isLite && <div ref={glHostRef} className="absolute inset-0 h-full w-full" />}
      {!isLite && (
        <ParticlesProvider init={initParticlesEngine}>
          <Particles
            id="unseen-ocean-particles"
            options={particleOptions}
            className="absolute inset-0 h-full w-full"
          />
        </ParticlesProvider>
      )}
    </div>
  );
}
