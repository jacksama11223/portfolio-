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
precision highp float;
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
  float mouseRipple = sin(mouseDist * 11.0 - uTime * 2.4) * exp(-mouseDist * 2.3) * 0.045;

  float scrollPhase = uScroll * 3.6;
  float warp = snoise(vec3(p * 1.45 + vec2(0.0, scrollPhase * 0.35), uTime * 0.14));
  float flow = snoise(vec3(p * 2.4 + vec2(warp * 0.55, -scrollPhase * 0.45) + mouseRipple, uTime * 0.22));
  float caustic = pow(clamp(0.5 + 0.5 * sin(flow * 4.5 + p.x * 2.2 - scrollPhase + mouseRipple * 8.0), 0.0, 1.0), 2.4);

  vec3 canvasBase = vec3(0.925, 0.965, 0.992);
  vec3 oceanMist  = vec3(0.790, 0.915, 0.985);
  vec3 ceruleanSilk = vec3(0.220, 0.741, 0.973);
  vec3 deepWave   = vec3(0.008, 0.518, 0.780);

  float waveBand = smoothstep(-0.35, 0.85, warp * 0.65 + flow * 0.45);
  vec3 col = mix(canvasBase, oceanMist, waveBand * 0.75);
  col = mix(col, ceruleanSilk, caustic * (0.20 + min(abs(uVelocity) * 0.025, 0.14)));
  col = mix(col, deepWave, smoothstep(0.68, 0.98, caustic) * 0.16);

  float grain = (hash(gl_FragCoord.xy + fract(uTime) * 100.0) - 0.5) * 0.018;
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

    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio, 1.25),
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

    const tick = (now: number) => {
      if (disposed) return;
      mx += (scrollBridge.pointerX - mx) * 0.06;
      my += (scrollBridge.pointerY - my) * 0.06;
      scrollS += (scrollBridge.progress - scrollS) * 0.08;
      velS += (scrollBridge.velocity - velS) * 0.1;

      program.uniforms.uTime.value = now * 0.001;
      program.uniforms.uScroll.value = scrollS;
      program.uniforms.uVelocity.value = velS;
      program.uniforms.uMouse.value = [mx, my];

      renderer.render({ scene: mesh });
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (gl.canvas.parentNode === host) {
        host.removeChild(gl.canvas);
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [isLite]);

  const particleOptions = useMemo(
    () => ({
      fullScreen: { enable: false },
      fpsLimit: 60,
      detectRetina: true,
      particles: {
        number: { value: 36, density: { enable: true } },
        color: { value: ['#0284c7', '#38bdf8', '#ffffff'] },
        opacity: { value: { min: 0.22, max: 0.65 } },
        size: { value: { min: 1.5, max: 3.6 } },
        move: {
          enable: true,
          speed: 0.75,
          direction: 'top-right' as const,
          outModes: { default: 'out' as const },
        },
        links: {
          enable: true,
          distance: 135,
          color: '#38bdf8',
          opacity: 0.18,
          width: 1,
        },
      },
      interactivity: {
        events: {
          onHover: { enable: true, mode: 'grab' },
        },
        modes: {
          grab: { distance: 150, links: { opacity: 0.35 } },
        },
      },
    }),
    []
  );

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#ECF6FD]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 75% 22%, rgba(56, 189, 248, 0.24), transparent 55%), radial-gradient(circle at 18% 78%, rgba(2, 132, 199, 0.14), transparent 60%)',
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
