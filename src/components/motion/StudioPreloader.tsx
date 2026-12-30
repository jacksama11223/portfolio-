import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useCallback, useEffect, useRef, useState } from 'react';
import { setBackgroundGpuPaused, triggerHeroEarthReveal } from '../../lib/scrollBridge';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { LushFoliageOverlay } from './LushFoliageOverlay';

gsap.registerPlugin(useGSAP);

interface GraphiteParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  shade: string;
}

interface SmokeWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  grow: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
}

const FLAG_CORNER_RADIUS_RATIO = 0.1;

function buildFlagStarPath(cx: number, cy: number, outerR: number): string {
  const innerR = outerR * (Math.sin((18 * Math.PI) / 180) / Math.sin((54 * Math.PI) / 180));
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (-90 + i * 36) * (Math.PI / 180);
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return `${pts.join(' ')} Z`;
}

// Hand-drawn center-line stroke paths for "JACK" (upper row) & "DEV" (lower row)
const JACK_STROKES: Array<{ id: string; d: string }> = [
  { id: 'jack-j', d: 'M 152 106 L 160 158 Q 160 176 142 174 Q 126 172 124 156' },
  { id: 'jack-a1', d: 'M 186 168 L 210 92 L 236 162' },
  { id: 'jack-a2', d: 'M 193 142 L 228 139' },
  { id: 'jack-c', d: 'M 298 99 Q 272 88 258 108 Q 248 128 258 150 Q 270 168 302 154' },
  { id: 'jack-k1', d: 'M 326 84 L 330 156' },
  { id: 'jack-k2', d: 'M 372 84 L 330 124 L 378 152' },
];

const DEV_STROKES: Array<{ id: string; d: string }> = [
  { id: 'dev-d1', d: 'M 212 184 L 218 248' },
  { id: 'dev-d2', d: 'M 212 184 Q 266 178 272 212 Q 276 245 218 248' },
  { id: 'dev-e1', d: 'M 298 182 L 304 244' },
  { id: 'dev-e2', d: 'M 298 182 L 340 176' },
  { id: 'dev-e3', d: 'M 300 212 L 334 207' },
  { id: 'dev-e4', d: 'M 304 244 L 346 238' },
  { id: 'dev-v', d: 'M 358 176 L 386 234 L 408 170' },
];

// Waving Vietnam flag right beside JACK DEV with soft 10% rounded corners
const FLAG_POLE_D = 'M 402 90 L 424 184';
const FLAG_WAVE_D =
  'M 412 88 C 448 73, 478 106, 513 88 Q 521 84 523 93 L 535 147 Q 537 156 529 160 C 493 176, 464 146, 429 161 Q 421 164 419 155 L 407 100 Q 405 91 412 88 Z';
const FLAG_STAR_D = buildFlagStarPath(471, 125, 22);

// Inner botanical vines wrapping gently around JACK DEV & flagpole
const VINE_STEMS = [
  'M 136 126 Q 92 108 58 66 Q 46 52 38 40',
  'M 150 176 Q 108 196 74 176 Q 52 162 46 144',
  'M 234 96 Q 246 52 278 36 Q 302 24 316 32',
  'M 380 96 Q 396 54 434 38 Q 454 30 468 38',
  'M 426 174 Q 486 198 548 182 Q 584 172 604 144',
  'M 248 252 Q 214 274 182 260 Q 160 250 156 236',
];

const BOTANICAL_LEAVES: Array<{ x: number; y: number; rot: number; scale: number; fill: string }> = [
  { x: 112, y: 112, rot: -135, scale: 1.1, fill: '#4E7537' },
  { x: 96, y: 100, rot: -45, scale: 1.05, fill: '#5F8743' },
  { x: 82, y: 88, rot: -140, scale: 0.98, fill: '#476A32' },
  { x: 68, y: 74, rot: -52, scale: 0.9, fill: '#6C964B' },
  { x: 54, y: 58, rot: -120, scale: 0.85, fill: '#5A803F' },
  { x: 120, y: 184, rot: 145, scale: 0.98, fill: '#567B3C' },
  { x: 92, y: 186, rot: -130, scale: 0.9, fill: '#6E984D' },
  { x: 64, y: 168, rot: -65, scale: 0.82, fill: '#4D7136' },
  { x: 244, y: 68, rot: -115, scale: 0.9, fill: '#638C45' },
  { x: 264, y: 46, rot: -20, scale: 0.95, fill: '#4E7437' },
  { x: 294, y: 31, rot: 18, scale: 0.84, fill: '#739D50' },
  { x: 396, y: 72, rot: -105, scale: 0.9, fill: '#587E3D' },
  { x: 422, y: 46, rot: -18, scale: 0.98, fill: '#6D964B' },
  { x: 452, y: 35, rot: 14, scale: 0.86, fill: '#4D7136' },
  { x: 466, y: 184, rot: 45, scale: 1.0, fill: '#5D8441' },
  { x: 506, y: 192, rot: -38, scale: 0.95, fill: '#4D7236' },
  { x: 544, y: 184, rot: 35, scale: 0.96, fill: '#6E974C' },
  { x: 576, y: 168, rot: -35, scale: 0.88, fill: '#5A813E' },
  { x: 598, y: 150, rot: -65, scale: 0.8, fill: '#76A153' },
  { x: 222, y: 263, rot: 155, scale: 0.84, fill: '#53773A' },
  { x: 188, y: 262, rot: -135, scale: 0.8, fill: '#699249' },
];

type IntroPhase = 'sketch' | 'foliage' | 'dissolve' | 'skip';

export function StudioPreloader() {
  const locale = usePortfolioStore((s) => s.locale);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const overlayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const foliageRef = useRef<HTMLDivElement>(null);
  const dustCanvasRef = useRef<HTMLCanvasElement>(null);
  const displaceMapRef = useRef<SVGFEDisplacementMapElement>(null);
  const blurFilterRef = useRef<SVGFEGaussianBlurElement>(null);
  const turbulenceRef = useRef<SVGFETurbulenceElement>(null);
  const pencilRef = useRef<SVGGElement>(null);
  const flagRedFillRef = useRef<SVGPathElement>(null);
  const flagStarFillRef = useRef<SVGPathElement>(null);
  const flagHatchRef = useRef<SVGPathElement>(null);
  const lettersFillGroupRef = useRef<SVGGElement>(null);
  const signatureRef = useRef<HTMLDivElement>(null);
  const skipHintRef = useRef<HTMLParagraphElement>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const exitTweenRef = useRef<gsap.core.Tween | null>(null);
  const skipTimerRef = useRef<number>(0);
  const isExitingRef = useRef(false);
  const prevOverflowRef = useRef<{ html: string; body: string } | null>(null);
  const particlesRef = useRef<GraphiteParticle[]>([]);
  const smokeWispsRef = useRef<SmokeWisp[]>([]);
  const emitSmokeRef = useRef<() => void>(() => {});
  const pencilTipRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 152,
    y: 106,
    active: false,
  });

  const unlockEnvironment = useCallback(() => {
    setBackgroundGpuPaused('studio-preloader', false);
    triggerHeroEarthReveal();
    if (typeof document !== 'undefined' && prevOverflowRef.current) {
      document.documentElement.style.overflow = prevOverflowRef.current.html;
      document.body.style.overflow = prevOverflowRef.current.body;
      prevOverflowRef.current = null;
    }
  }, []);

  const finishIntro = useCallback(() => {
    if (skipTimerRef.current) {
      window.clearTimeout(skipTimerRef.current);
      skipTimerRef.current = 0;
    }
    unlockEnvironment();
    setVisible(false);
  }, [unlockEnvironment]);

  const triggerSkip = useCallback(() => {
    if (!visible || isExitingRef.current) return;
    isExitingRef.current = true;
    if (overlayRef.current) overlayRef.current.dataset.phase = 'skip';
    timelineRef.current?.kill();
    exitTweenRef.current?.kill();

    const overlay = overlayRef.current;
    if (!overlay) {
      finishIntro();
      return;
    }

    exitTweenRef.current = gsap.to(overlay, {
      opacity: 0,
      duration: 0.28,
      ease: 'power2.in',
      force3D: true,
      onComplete: finishIntro,
    });
    skipTimerRef.current = window.setTimeout(() => {
      if (isExitingRef.current) {
        finishIntro();
      }
    }, 580);
  }, [visible, finishIntro]);

  // Lightweight Canvas 2D layer: graphite dust while sketching + drifting ink/smoke wisps while dissolving
  useEffect(() => {
    if (!visible) return;
    const canvas = dustCanvasRef.current;
    const svg = svgRef.current;
    if (!canvas || !svg) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let disposed = false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    emitSmokeRef.current = () => {
      const rect = svg.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isCompact = vw < 640;
      const count = isCompact ? 30 : 48;
      // Soft ink charcoal, sage-paper mist, and subtle warm paper ember tones
      const palette = ['#2A332D', '#495C46', '#9AB492', '#C5D4BE', '#E9CF82'];

      const spawned: SmokeWisp[] = [];
      for (let i = 0; i < count; i++) {
        // Mix wisps originating off the central JACK DEV + flag artwork and lightly from edges
        const fromCenter = i < count * 0.72;
        const sx = fromCenter && rect.width > 0
          ? rect.left + Math.random() * rect.width
          : Math.random() * vw;
        const sy = fromCenter && rect.height > 0
          ? rect.top + Math.random() * rect.height
          : Math.random() * vh;
        const isEmber = i % 9 === 0;
        spawned.push({
          x: sx,
          y: sy,
          vx: (Math.random() - 0.42) * (isCompact ? 1.1 : 1.5),
          vy: -(0.7 + Math.random() * (isCompact ? 1.4 : 2.1)),
          size: isEmber ? 2.2 + Math.random() * 2.5 : 10 + Math.random() * 22,
          grow: isEmber ? 0.01 : 0.28 + Math.random() * 0.35,
          alpha: isEmber ? 0.65 : 0.14 + Math.random() * 0.14,
          life: 0,
          maxLife: 48 + Math.random() * 44,
          color: isEmber ? '#E9CF82' : palette[i % (palette.length - 1)],
        });
      }
      smokeWispsRef.current = smokeWispsRef.current.concat(spawned);
      canvas.dataset.smokeCount = String(
        (Number(canvas.dataset.smokeCount || '0') || 0) + spawned.length
      );
    };

    let clearedIdle = false;
    const tick = () => {
      if (disposed) return;

      if (
        !pencilTipRef.current.active &&
        particlesRef.current.length === 0 &&
        smokeWispsRef.current.length === 0
      ) {
        if (!clearedIdle) {
          ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
          clearedIdle = true;
        }
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      clearedIdle = false;
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      if (pencilTipRef.current.active && particlesRef.current.length < 32) {
        const rect = svg.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const sx = rect.left + (pencilTipRef.current.x / 640) * rect.width;
          const sy = rect.top + (pencilTipRef.current.y / 300) * rect.height;
          if (Math.random() < 0.55) {
            particlesRef.current.push({
              x: sx + (Math.random() - 0.5) * 4,
              y: sy + (Math.random() - 0.5) * 4,
              vx: (Math.random() - 0.5) * 0.9,
              vy: 0.35 + Math.random() * 0.9,
              size: 1 + Math.random() * 2,
              alpha: 0.45 + Math.random() * 0.35,
              life: 0,
              maxLife: 32 + Math.random() * 26,
              shade: Math.random() > 0.35 ? '#1F2421' : '#3C463E',
            });
          }
        }
      }

      const next: GraphiteParticle[] = [];
      for (const p of particlesRef.current) {
        p.life += 1;
        if (p.life >= p.maxLife) continue;
        p.x += p.vx;
        p.y += p.vy;
        const fade = 1 - p.life / p.maxLife;
        ctx.globalAlpha = p.alpha * fade;
        ctx.fillStyle = p.shade;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        next.push(p);
      }
      particlesRef.current = next;

      // Render soft organic ink/smoke wisps drifting upward during dissolve
      if (smokeWispsRef.current.length > 0) {
        const nextSmoke: SmokeWisp[] = [];
        for (const w of smokeWispsRef.current) {
          w.life += 1;
          if (w.life >= w.maxLife) continue;
          w.x += w.vx + Math.sin(w.life * 0.08) * 0.35;
          w.y += w.vy;
          w.size += w.grow;
          const t = w.life / w.maxLife;
          // Smooth bell fade: gently appears then vanishes into air
          const env = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
          ctx.globalAlpha = w.alpha * Math.max(0, env);
          ctx.fillStyle = w.color;
          ctx.beginPath();
          ctx.arc(w.x, w.y, w.size, 0, Math.PI * 2);
          ctx.fill();
          nextSmoke.push(w);
        }
        smokeWispsRef.current = nextSmoke;
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      disposed = true;
      emitSmokeRef.current = () => {};
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) return;

    prevOverflowRef.current = {
      html: document.documentElement.style.overflow,
      body: document.body.style.overflow,
    };
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    setBackgroundGpuPaused('studio-preloader', true);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        triggerSkip();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    document.fonts?.ready?.catch(() => {});

    // Deadman safety switch only (normal playback finishes via timeline onComplete at ~4.2s)
    let failSafeId = 0;
    let raf1 = 0;
    let raf2 = 0;
    let disposed = false;

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        if (disposed) return;
        failSafeId = window.setTimeout(() => {
          if (!disposed && !isExitingRef.current) {
            isExitingRef.current = true;
            timelineRef.current?.kill();
            exitTweenRef.current?.kill();
            finishIntro();
          }
        }, 18000);
      });
    });

    return () => {
      disposed = true;
      if (raf1) window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      if (failSafeId) window.clearTimeout(failSafeId);
      if (skipTimerRef.current) {
        window.clearTimeout(skipTimerRef.current);
        skipTimerRef.current = 0;
      }
      window.removeEventListener('keydown', onKeyDown);
      exitTweenRef.current?.kill();
      unlockEnvironment();
    };
  }, [visible, triggerSkip, finishIntro, unlockEnvironment]);

  useGSAP(
    () => {
      if (!visible) return;
      const overlay = overlayRef.current;
      const stage = stageRef.current;
      const svg = svgRef.current;
      const foliageDiv = foliageRef.current;
      const displaceMap = displaceMapRef.current;
      const blurFilter = blurFilterRef.current;
      const turbulence = turbulenceRef.current;
      const pencil = pencilRef.current;
      const flagRed = flagRedFillRef.current;
      const flagStar = flagStarFillRef.current;
      const flagHatch = flagHatchRef.current;
      const lettersFill = lettersFillGroupRef.current;
      const signature = signatureRef.current;
      const skipHint = skipHintRef.current;

      if (!overlay || !stage || !svg || !pencil || !flagRed || !flagStar || !lettersFill || !signature) {
        finishIntro();
        return;
      }

      isExitingRef.current = false;
      smokeWispsRef.current = [];
      if (dustCanvasRef.current) dustCanvasRef.current.dataset.smokeCount = '0';

      const jackPaths = Array.from(svg.querySelectorAll<SVGPathElement>('[data-draw-group="jack"]'));
      const devPaths = Array.from(svg.querySelectorAll<SVGPathElement>('[data-draw-group="dev"]'));
      const flagPaths = Array.from(svg.querySelectorAll<SVGPathElement>('[data-draw-group="flag"]'));
      const innerVinePaths = Array.from(svg.querySelectorAll<SVGPathElement>('[data-draw-group="vine"]'));
      const innerLeafEls = Array.from(svg.querySelectorAll<SVGGElement>('[data-leaf="true"]'));

      const cornerClusters = foliageDiv
        ? Array.from(foliageDiv.querySelectorAll<HTMLDivElement>('[data-foliage-layer="corner"]'))
        : [];

      // Prepare stroke dashes for central JACK DEV + Vietnam flag + inner vines
      [...jackPaths, ...devPaths, ...flagPaths, ...innerVinePaths].forEach((path) => {
        const len = path.getTotalLength?.() || 180;
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 });
      });

      gsap.set(cornerClusters, { scale: 0, opacity: 0, y: 0, x: 0, filter: 'none', force3D: true });
      gsap.set([flagRed, flagStar], { opacity: 0 });
      if (flagHatch) gsap.set(flagHatch, { opacity: 0 });
      gsap.set(lettersFill, { opacity: 0 });
      gsap.set(innerLeafEls, { scale: 0, opacity: 0, transformOrigin: '0% 50%' });
      gsap.set(signature, { opacity: 0, y: 12, filter: 'none' });
      gsap.set(stage, { opacity: 1, y: 0, scale: 1, force3D: true });
      gsap.set(overlay, { opacity: 1 });
      svg.style.filter = 'none';
      overlay.style.webkitMaskImage = 'none';
      overlay.style.maskImage = 'none';
      if (displaceMap) displaceMap.setAttribute('scale', '0');
      if (blurFilter) blurFilter.setAttribute('stdDeviation', '0');
      if (turbulence) turbulence.setAttribute('baseFrequency', '0.02 0.03');
      if (skipHint) gsap.set(skipHint, { opacity: 0, y: 6 });

      const movePencilTo = (x: number, y: number, rotation = -28) => {
        pencilTipRef.current = { x, y, active: true };
        gsap.set(pencil, { x, y, rotation, transformOrigin: '0px 0px', force3D: true });
      };
      gsap.set(pencil, { x: 152, y: 106, rotation: -30, transformOrigin: '0px 0px', opacity: 0 });

      const tl = gsap.timeline({
        paused: true,
        defaults: { overwrite: 'auto' },
        onComplete: finishIntro,
      });
      timelineRef.current = tl;

      let startRaf1 = 0;
      let startRaf2 = 0;
      let cancelled = false;
      startRaf1 = window.requestAnimationFrame(() => {
        startRaf2 = window.requestAnimationFrame(() => {
          if (!cancelled && !isExitingRef.current) {
            tl.play(0);
          }
        });
      });

      const addPencilStroke = (path: SVGPathElement, duration: number, atTime: number) => {
        const len = path.getTotalLength?.() || 100;
        const proxy = { p: 0 };
        tl.to(
          proxy,
          {
            p: 1,
            duration,
            ease: 'power1.inOut',
            onUpdate: () => {
              const dist = proxy.p * len;
              path.style.strokeDashoffset = String(len - dist);
              const pt = path.getPointAtLength(dist);
              const wobble = Math.sin(proxy.p * Math.PI * 3) * 3.5;
              movePencilTo(pt.x, pt.y, -28 + wobble);
            },
          },
          atTime
        );
      };

      const setPhaseAttr = (p: IntroPhase) => {
        if (overlayRef.current) overlayRef.current.dataset.phase = p;
      };

      // --- PHASE 1 (0.00s - 1.62s): Pencil draws JACK DEV & rounded Vietnam flag ---
      if (skipHint) {
        tl.to(skipHint, { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out' }, 0.12);
      }
      tl.to(pencil, { opacity: 1, duration: 0.18, ease: 'power2.out' }, 0.08);

      let cursor = 0.12;
      const jackDurations = [0.1, 0.13, 0.055, 0.1, 0.065, 0.1];
      jackPaths.forEach((p, idx) => {
        const d = jackDurations[idx] ?? 0.085;
        addPencilStroke(p, d, cursor);
        cursor += d + 0.01;
      });
      cursor += 0.02;
      const devDurations = [0.06, 0.1, 0.055, 0.045, 0.045, 0.045, 0.1];
      devPaths.forEach((p, idx) => {
        const d = devDurations[idx] ?? 0.065;
        addPencilStroke(p, d, cursor);
        cursor += d + 0.01;
      });

      let flagCursor = Math.max(cursor + 0.015, 1.08);
      const flagDurations = [0.085, 0.22, 0.16];
      flagPaths.forEach((p, idx) => {
        const d = flagDurations[idx] ?? 0.13;
        addPencilStroke(p, d, flagCursor);
        flagCursor += d + 0.012;
      });

      tl.call(
        () => {
          pencilTipRef.current.active = false;
        },
        undefined,
        flagCursor
      );
      tl.to(
        pencil,
        { x: 410, y: 234, rotation: -36, duration: 0.28, ease: 'power3.out' },
        flagCursor
      );

      // Shading fills & handwritten signature
      tl.to(lettersFill, { opacity: 0.92, duration: 0.34, ease: 'power2.out' }, 1.38);
      tl.to(flagRed, { opacity: 0.98, duration: 0.32, ease: 'power2.out' }, 1.44);
      tl.to(flagStar, { opacity: 1, duration: 0.28, ease: 'power2.out' }, 1.54);
      if (flagHatch) {
        tl.to(flagHatch, { opacity: 0.35, duration: 0.28, ease: 'power2.out' }, 1.5);
      }
      tl.to(signature, { opacity: 1, y: 0, duration: 0.36, ease: 'power3.out' }, 1.56);

      // --- PHASE 2 (1.50s - 2.65s): Sparse 4-corner clusters (28 tiny leaves) & inner vines grow smoothly ---
      tl.call(() => setPhaseAttr('foliage'), undefined, 1.5);

      innerVinePaths.forEach((path, idx) => {
        tl.to(path, { strokeDashoffset: 0, duration: 0.42, ease: 'power2.out' }, 1.5 + idx * 0.04);
      });
      tl.to(
        innerLeafEls,
        { scale: 1, opacity: 1, duration: 0.32, stagger: 0.018, ease: 'back.out(1.4)' },
        1.64
      );
      tl.to(
        cornerClusters,
        {
          scale: 1,
          opacity: 0.92,
          duration: 0.88,
          stagger: 0.08,
          ease: 'power2.out',
          force3D: true,
        },
        1.52
      );

      // --- PHASE 3 (2.65s - 4.20s): Organic ink/smoke paper-erosion dissolve straight into main screen ---
      tl.call(
        () => {
          setPhaseAttr('dissolve');
          // Apply SVG turbulence displacement filter only during dissolve so drawing stays razor-sharp
          svg.style.filter = 'url(#ink-dissolve-filter)';
          emitSmokeRef.current();
        },
        undefined,
        2.65
      );

      if (skipHint) {
        tl.to(skipHint, { opacity: 0, duration: 0.32, ease: 'power2.in' }, 2.65);
      }

      // 1. Animate SVG displacement & soft feather blur (static baseFrequency avoids per-frame noise rebuild for silky FPS)
      const noiseProxy = { disp: 0, blur: 0 };
      tl.to(
        noiseProxy,
        {
          disp: 56,
          blur: 3.4,
          duration: 1.32,
          ease: 'power2.in',
          onUpdate: () => {
            if (displaceMap) displaceMap.setAttribute('scale', noiseProxy.disp.toFixed(2));
            if (blurFilter) blurFilter.setAttribute('stdDeviation', noiseProxy.blur.toFixed(2));
          },
        },
        2.66
      );

      // Gently lift & fade central artwork + signature like ink-smoke drifting upward
      tl.to(
        stage,
        {
          opacity: 0,
          y: -18,
          scale: 1.035,
          duration: 1.18,
          ease: 'power2.inOut',
          force3D: true,
        },
        2.74
      );
      tl.to(
        signature,
        {
          opacity: 0,
          y: -14,
          duration: 0.72,
          ease: 'power2.in',
        },
        2.68
      );

      // 2. Staggered soft organic dissolve on all 4 sparse corner clusters
      cornerClusters.forEach((cluster, idx) => {
        const isTop = idx < 2;
        const isLeft = idx % 2 === 0;
        tl.to(
          cluster,
          {
            opacity: 0,
            scale: 0.9,
            x: isLeft ? -14 : 14,
            y: isTop ? -12 : 12,
            filter: 'blur(4px)',
            duration: 1.02,
            ease: 'power2.inOut',
            force3D: true,
          },
          2.68 + idx * 0.07
        );
      });

      // Wake Hero 3D Earth right as the ink/smoke clouds open up so it shines live beneath
      tl.call(
        () => {
          setBackgroundGpuPaused('studio-preloader', false);
          triggerHeroEarthReveal();
        },
        undefined,
        3.05
      );

      // 3. Organic multi-lobe cloud erosion mask on the sage-green #7F9D79 paper (like burned/evaporating ink paper)
      const paperProxy = { p: 0 };
      const maxDim = Math.max(window.innerWidth, window.innerHeight);
      tl.to(
        paperProxy,
        {
          p: 1,
          duration: 1.48,
          ease: 'power2.inOut',
          onUpdate: () => {
            const p = paperProxy.p;
            // Four staggered organic openings drift from center & upper/lower lobes with wide feathered rims
            const r1 = Math.max(0, (p * 1.38 - 0.02) * maxDim * 0.72);
            const r2 = Math.max(0, (p * 1.24 - 0.14) * maxDim * 0.62);
            const r3 = Math.max(0, (p * 1.28 - 0.18) * maxDim * 0.58);
            const r4 = Math.max(0, (p * 1.18 - 0.24) * maxDim * 0.54);
            const soft = Math.max(90, maxDim * 0.19);
            const mask = [
              `radial-gradient(circle at 48% 46%, transparent ${Math.max(0, r1 - soft).toFixed(1)}px, #000 ${(r1 + soft).toFixed(1)}px)`,
              `radial-gradient(circle at 24% 34%, transparent ${Math.max(0, r2 - soft).toFixed(1)}px, #000 ${(r2 + soft).toFixed(1)}px)`,
              `radial-gradient(circle at 76% 58%, transparent ${Math.max(0, r3 - soft).toFixed(1)}px, #000 ${(r3 + soft).toFixed(1)}px)`,
              `radial-gradient(circle at 60% 24%, transparent ${Math.max(0, r4 - soft).toFixed(1)}px, #000 ${(r4 + soft).toFixed(1)}px)`,
            ].join(', ');
            overlay.style.webkitMaskImage = mask;
            overlay.style.maskImage = mask;
            overlay.style.setProperty('-webkit-mask-composite', 'source-in');
            overlay.style.maskComposite = 'intersect';
          },
        },
        2.72
      );

      // Gentle overall tail opacity fade guarantees complete crisp evaporation with zero lingering rim
      tl.to(overlay, { opacity: 0, duration: 0.58, ease: 'power2.inOut' }, 3.62);

      return () => {
        cancelled = true;
        if (startRaf1) window.cancelAnimationFrame(startRaf1);
        if (startRaf2) window.cancelAnimationFrame(startRaf2);
        tl.kill();
        timelineRef.current = null;
      };
    },
    { scope: overlayRef, dependencies: [visible] }
  );

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      data-testid="studio-preloader"
      data-theme-paper="#7F9D79"
      data-dissolve-engine="gsap-svg-turbulence"
      data-phase="sketch"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'vi' ? 'Màn hình mở đầu JACK DEV' : 'JACK DEV Intro'}
      onClick={triggerSkip}
      className="fixed inset-0 z-[90] flex cursor-pointer select-none flex-col items-center justify-center overflow-hidden text-[#1B221D] will-change-[opacity]"
      style={{
        backgroundColor: '#7F9D79',
        backgroundImage:
          'radial-gradient(ellipse 75% 65% at 46% 42%, #8FAB88 0%, #7F9D79 52%, #64825F 100%)',
      }}
    >
      {/* Cached repeating sage-green paper grain tile */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='matrix' values='0.18 0 0 0 0 0 0.24 0 0 0 0 0 0.16 0 0 0 0 0 0.55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'repeat',
          backgroundSize: '180px 180px',
        }}
      />

      {/* Diagonal window shadow beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(125deg, rgba(28, 42, 26, 0.18) 0%, transparent 24%, transparent 56%, rgba(244, 250, 238, 0.14) 68%, transparent 82%, rgba(24, 38, 22, 0.22) 100%)',
        }}
      />

      {/* Lightweight Canvas 2D layer: graphite dust while sketching + drifting ink/smoke wisps on dissolve */}
      <canvas
        ref={dustCanvasRef}
        data-testid="preloader-smoke-canvas"
        data-smoke-count="0"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 h-full w-full"
      />

      {/* 4 sparse, small delicate corner clusters (28 tiny leaves total) */}
      <LushFoliageOverlay ref={foliageRef} />

      {/* Main Centered Hand-Drawn Sketch Lockup */}
      <div
        ref={stageRef}
        className="relative z-20 flex w-full max-w-[780px] flex-col items-center px-4 will-change-transform sm:px-8"
      >
        <svg
          ref={svgRef}
          viewBox="0 0 640 300"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-label="JACK DEV"
          className="h-auto w-full max-w-[680px] overflow-visible"
        >
          <defs>
            {/* Lightweight SVG organic ink/smoke erosion filter (activated strictly during dissolve phase) */}
            <filter
              id="ink-dissolve-filter"
              x="-25%"
              y="-30%"
              width="150%"
              height="160%"
              colorInterpolationFilters="sRGB"
            >
              <feTurbulence
                ref={turbulenceRef}
                type="fractalNoise"
                baseFrequency="0.02 0.03"
                numOctaves="2"
                seed="7"
                result="noise"
              />
              <feDisplacementMap
                ref={displaceMapRef}
                in="SourceGraphic"
                in2="noise"
                scale="0"
                xChannelSelector="R"
                yChannelSelector="G"
                result="displaced"
              />
              <feGaussianBlur
                ref={blurFilterRef}
                in="displaced"
                stdDeviation="0"
              />
            </filter>
            <pattern
              id="graphite-hatch"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(34)"
            >
              <line x1="0" y1="0" x2="0" y2="7" stroke="#262D27" strokeWidth="1.6" strokeOpacity="0.65" />
              <line x1="3.5" y1="0" x2="3.5" y2="7" stroke="#191F1A" strokeWidth="0.9" strokeOpacity="0.4" />
            </pattern>
            <pattern
              id="red-pencil-hatch"
              width="6"
              height="6"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-24)"
            >
              <line x1="0" y1="0" x2="0" y2="6" stroke="#8C1D15" strokeWidth="1.1" strokeOpacity="0.35" />
            </pattern>
          </defs>

          {/* 1. Inner botanical vines wrapping directly around JACK DEV + flag */}
          <g data-testid="preloader-vines">
            {VINE_STEMS.map((d, idx) => (
              <path
                key={`vine-${idx}`}
                data-draw-group="vine"
                d={d}
                stroke="#2C4A25"
                strokeWidth="2.3"
                strokeLinecap="round"
                fill="none"
              />
            ))}
            {BOTANICAL_LEAVES.map((leaf, idx) => (
              <g
                key={`leaf-${idx}`}
                transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot})`}
              >
                <g data-leaf="true">
                  <path
                    d="M 0 0 Q 10 -8 24 0 Q 10 8 0 0 Z"
                    fill={leaf.fill}
                    stroke="#243D1E"
                    strokeWidth="0.9"
                    transform={`scale(${leaf.scale})`}
                  />
                  <line
                    x1="1"
                    y1="0"
                    x2="18"
                    y2="0"
                    stroke="#243D1E"
                    strokeWidth="0.6"
                    opacity="0.55"
                    transform={`scale(${leaf.scale})`}
                  />
                </g>
              </g>
            ))}
          </g>

          {/* 2. Graphite hatched fill inside JACK DEV letters */}
          <g ref={lettersFillGroupRef} data-testid="preloader-brand-text">
            <text
              x="128"
              y="162"
              fontFamily="'Outfit', sans-serif"
              fontSize="90"
              fontWeight="800"
              letterSpacing="0.04em"
              transform="rotate(-4 240 130)"
              fill="url(#graphite-hatch)"
              stroke="#1C221E"
              strokeWidth="2.4"
              strokeLinejoin="round"
            >
              JACK
            </text>
            <text
              x="208"
              y="240"
              fontFamily="'Outfit', sans-serif"
              fontSize="82"
              fontWeight="800"
              letterSpacing="0.05em"
              transform="rotate(-6 300 212)"
              fill="url(#graphite-hatch)"
              stroke="#1C221E"
              strokeWidth="2.4"
              strokeLinejoin="round"
            >
              DEV
            </text>
          </g>

          {/* 3. Live Pencil Center-Line Strokes */}
          <g>
            {JACK_STROKES.map((s) => (
              <path
                key={s.id}
                data-draw-group="jack"
                d={s.d}
                stroke="#1E241F"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
            {DEV_STROKES.map((s) => (
              <path
                key={s.id}
                data-draw-group="dev"
                d={s.d}
                stroke="#1E241F"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            ))}
          </g>

          {/* 4. Waving Vietnam Flag Right Beside JACK DEV (soft 10% rounded corners) */}
          <g
            data-testid="preloader-vn-flag"
            data-corner-radius={FLAG_CORNER_RADIUS_RATIO.toFixed(2)}
          >
            <path ref={flagRedFillRef} d={FLAG_WAVE_D} fill="#C93326" />
            <path ref={flagHatchRef} d={FLAG_WAVE_D} fill="url(#red-pencil-hatch)" />
            <path ref={flagStarFillRef} d={FLAG_STAR_D} fill="#F2C94C" stroke="#8C6A10" strokeWidth="0.9" />
            <path
              data-draw-group="flag"
              d={FLAG_POLE_D}
              stroke="#2C241E"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <path
              data-draw-group="flag"
              d={FLAG_WAVE_D}
              stroke="#1F2421"
              strokeWidth="2.5"
              strokeLinejoin="round"
              fill="none"
            />
            <path
              data-draw-group="flag"
              d={FLAG_STAR_D}
              stroke="#4B3B0A"
              strokeWidth="1.6"
              strokeLinejoin="round"
              fill="none"
            />
            <circle cx="401" cy="88" r="3.6" fill="#46382E" stroke="#1F2421" strokeWidth="1" />
          </g>

          {/* 5. Animated Wooden Pencil */}
          <g ref={pencilRef} data-testid="preloader-pencil">
            <polygon points="4,8 42,16 194,20 194,2 40,2 10,4" fill="#182616" opacity="0.22" />
            <polygon points="0,0 10,-4.2 10,4.2" fill="#232824" />
            <polygon points="10,-4.2 38,-11.5 38,11.5 10,4.2" fill="#E3BE94" />
            <line x1="12" y1="-2" x2="37" y2="-5.5" stroke="#C59C6D" strokeWidth="1" opacity="0.6" />
            <line x1="12" y1="2.2" x2="37" y2="5.8" stroke="#A67C52" strokeWidth="1" opacity="0.65" />
            <rect x="38" y="-11.5" width="150" height="7.5" fill="#CF9F6F" />
            <rect x="38" y="-4" width="150" height="8" fill="#B88657" />
            <rect x="38" y="4" width="150" height="7.5" fill="#9A6B40" />
            <line x1="38" y1="-11" x2="188" y2="-11" stroke="#ECCAA1" strokeWidth="1" opacity="0.7" />
          </g>
        </svg>

        {/* Handwritten Author Signature */}
        <div
          ref={signatureRef}
          data-testid="preloader-signature"
          className="mt-1 text-center sm:mt-2"
        >
          <p className="font-editorial text-xl italic tracking-tight text-[#1B221D] sm:text-3xl">
            Made by Hoang Dang Quang
          </p>
          <p className="mt-0.5 font-mono-tech text-xs font-semibold tracking-[0.16em] text-[#222B24]/90 sm:text-sm">
            07/10/2004
          </p>
        </div>
      </div>

      {/* Whisper-quiet skip affordance */}
      <p
        ref={skipHintRef}
        className="pointer-events-none absolute bottom-6 left-1/2 z-40 -translate-x-1/2 font-mono-tech text-[11px] font-semibold tracking-wider text-[#1B221D]/75 sm:bottom-8 sm:text-xs"
      >
        {locale === 'vi' ? 'Chạm để bỏ qua' : 'Click to skip'}
      </p>
    </div>
  );
}
