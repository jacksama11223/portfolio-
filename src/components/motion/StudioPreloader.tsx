import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { useCallback, useEffect, useRef, useState } from 'react';
import { setBackgroundGpuPaused, triggerHeroEarthReveal } from '../../lib/scrollBridge';
import { usePortfolioStore } from '../../store/usePortfolioStore';
import { LushFoliageOverlay } from './LushFoliageOverlay';
import { type FlagShaderState, WavingFlag3DStage } from './WavingFlag3DStage';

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

// Waving Vietnam flag positioned right beside JACK DEV
const FLAG_POLE_D = 'M 402 90 L 424 184';
const FLAG_WAVE_D =
  'M 404 92 C 446 72, 478 108, 520 84 L 538 156 C 496 178, 464 144, 422 164 Z';
const FLAG_STAR_D = buildFlagStarPath(471, 125, 22);

// Inner botanical vines wrapping directly around JACK DEV & flagpole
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

type IntroPhase = 'sketch' | 'foliage' | 'retract' | 'zoom-flag' | 'morph-3d' | 'dissolve' | 'skip';

export function StudioPreloader() {
  const locale = usePortfolioStore((s) => s.locale);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [flagMounted, setFlagMounted] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);
  const navySkyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const foliageRef = useRef<HTMLDivElement>(null);
  const dustCanvasRef = useRef<HTMLCanvasElement>(null);
  const cartoonFlagHeroRef = useRef<HTMLDivElement>(null);
  const flag3dWrapRef = useRef<HTMLDivElement>(null);
  const portalRingRef = useRef<HTMLDivElement>(null);
  const portalHaloRef = useRef<HTMLDivElement>(null);
  const pencilRef = useRef<SVGGElement>(null);
  const flagSketchGroupRef = useRef<SVGGElement>(null);
  const flagRedFillRef = useRef<SVGPathElement>(null);
  const flagStarFillRef = useRef<SVGPathElement>(null);
  const flagHatchRef = useRef<SVGPathElement>(null);
  const lettersGroupRef = useRef<SVGGElement>(null);
  const lettersFillGroupRef = useRef<SVGGElement>(null);
  const innerVinesRef = useRef<SVGGElement>(null);
  const signatureRef = useRef<HTMLDivElement>(null);
  const skipHintRef = useRef<HTMLParagraphElement>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const exitTweenRef = useRef<gsap.core.Tween | null>(null);
  const skipTimerRef = useRef<number>(0);
  const isExitingRef = useRef(false);
  const prevOverflowRef = useRef<{ html: string; body: string } | null>(null);
  const particlesRef = useRef<GraphiteParticle[]>([]);
  const pencilTipRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 152,
    y: 106,
    active: false,
  });
  const flagShaderStateRef = useRef<FlagShaderState>({
    breeze: 0,
    starGlow: 0,
    opacity: 0,
    dissolve: 0,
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
    setFlagMounted(false);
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
      scale: 1.03,
      duration: 0.34,
      ease: 'power2.in',
      force3D: true,
      onComplete: finishIntro,
    });
    skipTimerRef.current = window.setTimeout(() => {
      if (isExitingRef.current) {
        finishIntro();
      }
    }, 650);
  }, [visible, finishIntro]);

  // Lightweight Canvas 2D graphite dust trailing the wooden pencil tip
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

    let clearedIdle = false;
    const tick = () => {
      if (disposed) return;

      if (!pencilTipRef.current.active && particlesRef.current.length === 0) {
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
      ctx.globalAlpha = 1;
      particlesRef.current = next;

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      disposed = true;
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

    // Deadman safety switch only (normal playback finishes via timeline onComplete at ~6.2s)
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
        }, 22000);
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
      const navySky = navySkyRef.current;
      const stage = stageRef.current;
      const svg = svgRef.current;
      const foliageDiv = foliageRef.current;
      const cartoonFlagHero = cartoonFlagHeroRef.current;
      const flag3dWrap = flag3dWrapRef.current;
      const portalRing = portalRingRef.current;
      const portalHalo = portalHaloRef.current;
      const pencil = pencilRef.current;
      const flagSketchGroup = flagSketchGroupRef.current;
      const flagRed = flagRedFillRef.current;
      const flagStar = flagStarFillRef.current;
      const flagHatch = flagHatchRef.current;
      const lettersGroup = lettersGroupRef.current;
      const lettersFill = lettersFillGroupRef.current;
      const innerVines = innerVinesRef.current;
      const signature = signatureRef.current;
      const skipHint = skipHintRef.current;

      if (
        !overlay ||
        !navySky ||
        !stage ||
        !svg ||
        !pencil ||
        !flagSketchGroup ||
        !flagRed ||
        !flagStar ||
        !lettersGroup ||
        !lettersFill ||
        !signature ||
        !cartoonFlagHero ||
        !flag3dWrap
      ) {
        finishIntro();
        return;
      }

      isExitingRef.current = false;
      flagShaderStateRef.current = { breeze: 0, starGlow: 0, opacity: 0, dissolve: 0 };

      const jackPaths = Array.from(svg.querySelectorAll<SVGPathElement>('[data-draw-group="jack"]'));
      const devPaths = Array.from(svg.querySelectorAll<SVGPathElement>('[data-draw-group="dev"]'));
      const flagPaths = Array.from(svg.querySelectorAll<SVGPathElement>('[data-draw-group="flag"]'));
      const innerVinePaths = Array.from(svg.querySelectorAll<SVGPathElement>('[data-draw-group="vine"]'));
      const innerLeafEls = Array.from(svg.querySelectorAll<SVGGElement>('[data-leaf="true"]'));

      const cornerClusters = foliageDiv
        ? Array.from(foliageDiv.querySelectorAll<HTMLDivElement>('[data-foliage-layer="corner"]'))
        : [];
      const edgeClusters = foliageDiv
        ? Array.from(foliageDiv.querySelectorAll<HTMLDivElement>('[data-foliage-layer="edge"]'))
        : [];

      // Prepare stroke dashes for central JACK DEV + Vietnam flag + inner vines
      [...jackPaths, ...devPaths, ...flagPaths, ...innerVinePaths].forEach((path) => {
        const len = path.getTotalLength?.() || 180;
        gsap.set(path, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 });
      });

      gsap.set([...cornerClusters, ...edgeClusters], { scale: 0, opacity: 0, force3D: true });
      gsap.set([flagRed, flagStar], { opacity: 0 });
      if (flagHatch) gsap.set(flagHatch, { opacity: 0 });
      gsap.set(lettersFill, { opacity: 0 });
      gsap.set(innerLeafEls, { scale: 0, opacity: 0, transformOrigin: '0% 50%' });
      gsap.set(signature, { opacity: 0, y: 12 });
      gsap.set(navySky, { opacity: 0 });
      gsap.set(cartoonFlagHero, { opacity: 0, x: 0, y: 0, scale: 0.25, force3D: true });
      gsap.set(flag3dWrap, { opacity: 0, scale: 1, force3D: true });
      if (portalRing) gsap.set(portalRing, { opacity: 0, scale: 0.12 });
      if (portalHalo) gsap.set(portalHalo, { opacity: 0, scale: 0.45 });
      if (skipHint) gsap.set(skipHint, { opacity: 0, y: 6 });

      overlay.style.maskImage = 'none';
      overlay.style.webkitMaskImage = 'none';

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

      // --- PHASE 0 (0.00s - 0.16s): Pencil arrives & skip hint ---
      if (skipHint) {
        tl.to(skipHint, { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }, 0.12);
      }
      tl.to(pencil, { opacity: 1, duration: 0.18, ease: 'power2.out' }, 0.08);

      // --- PHASE 1 (0.14s - 1.72s): Pencil draws JACK DEV & Vietnam flag ---
      let cursor = 0.14;
      const jackDurations = [0.12, 0.15, 0.06, 0.12, 0.07, 0.12];
      jackPaths.forEach((p, idx) => {
        const d = jackDurations[idx] ?? 0.09;
        addPencilStroke(p, d, cursor);
        cursor += d + 0.01;
      });
      cursor += 0.025;
      const devDurations = [0.07, 0.12, 0.06, 0.05, 0.05, 0.05, 0.12];
      devPaths.forEach((p, idx) => {
        const d = devDurations[idx] ?? 0.07;
        addPencilStroke(p, d, cursor);
        cursor += d + 0.01;
      });

      let flagCursor = Math.max(cursor + 0.02, 1.18);
      const flagDurations = [0.1, 0.25, 0.18];
      flagPaths.forEach((p, idx) => {
        const d = flagDurations[idx] ?? 0.14;
        addPencilStroke(p, d, flagCursor);
        flagCursor += d + 0.015;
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
        { x: 410, y: 234, rotation: -36, duration: 0.32, ease: 'power3.out' },
        flagCursor
      );

      // --- PHASE 2 (1.50s - 2.15s): Shading fills & handwritten signature ---
      tl.to(lettersFill, { opacity: 0.92, duration: 0.36, ease: 'power2.out' }, 1.48);
      tl.to(flagRed, { opacity: 0.97, duration: 0.34, ease: 'power2.out' }, 1.56);
      tl.to(flagStar, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 1.66);
      if (flagHatch) {
        tl.to(flagHatch, { opacity: 0.35, duration: 0.32, ease: 'power2.out' }, 1.62);
      }
      tl.to(signature, { opacity: 1, y: 0, duration: 0.38, ease: 'power3.out' }, 1.72);

      const setPhaseAttr = (p: IntroPhase) => {
        if (overlayRef.current) overlayRef.current.dataset.phase = p;
      };

      // --- PHASE 3 (1.56s - 2.74s): Lightweight 2-layer foliage covers all 4 corners & edges (portrait mobile included!) ---
      tl.call(() => setPhaseAttr('foliage'), undefined, 1.56);

      innerVinePaths.forEach((path, idx) => {
        tl.to(path, { strokeDashoffset: 0, duration: 0.42, ease: 'power2.out' }, 1.56 + idx * 0.04);
      });
      tl.to(
        innerLeafEls,
        { scale: 1, opacity: 1, duration: 0.3, stagger: 0.015, ease: 'back.out(1.5)' },
        1.72
      );

      tl.to(
        cornerClusters,
        {
          scale: 1.05,
          opacity: 1,
          duration: 0.62,
          stagger: 0.06,
          ease: 'back.out(1.25)',
          force3D: true,
        },
        1.64
      );
      tl.to(
        edgeClusters,
        {
          scale: 1.03,
          opacity: 1,
          duration: 0.56,
          stagger: 0.055,
          ease: 'back.out(1.2)',
          force3D: true,
        },
        1.82
      );

      // Mount lightweight 3D waving flag silently after retract finishes so retract stays silky fast
      tl.call(() => setFlagMounted(true), undefined, 3.55);

      // --- PHASE 4 (2.74s - 3.38s): Foliage retracts; letters, pencil & signature fade out ---
      tl.call(() => setPhaseAttr('retract'), undefined, 2.74);

      tl.to(
        edgeClusters,
        {
          scale: 0,
          opacity: 0,
          duration: 0.42,
          stagger: 0.035,
          ease: 'power2.in',
          force3D: true,
        },
        2.74
      );
      tl.to(
        cornerClusters,
        {
          scale: 0,
          opacity: 0,
          duration: 0.48,
          stagger: 0.04,
          ease: 'power3.in',
          force3D: true,
        },
        2.8
      );
      tl.to(
        innerLeafEls,
        { scale: 0, opacity: 0, duration: 0.26, stagger: { amount: 0.12, from: 'end' }, ease: 'power2.in' },
        2.76
      );
      if (innerVines) {
        tl.to(innerVines, { opacity: 0, duration: 0.28, ease: 'power2.in' }, 2.86);
      }
      tl.to(
        [lettersGroup, lettersFill, pencil, signature],
        { opacity: 0, y: -12, duration: 0.36, ease: 'power2.in' },
        2.88
      );

      // --- PHASE 5 (3.15s - 4.18s): Focus & zoom directly onto the CARTOON Vietnam flag in center ---
      tl.call(
        () => {
          setPhaseAttr('zoom-flag');
          const fromRect = flagSketchGroup.getBoundingClientRect();
          const toRect = cartoonFlagHero.getBoundingClientRect();
          const dx = fromRect.left + fromRect.width / 2 - (toRect.left + toRect.width / 2);
          const dy = fromRect.top + fromRect.height / 2 - (toRect.top + toRect.height / 2);
          const targetFlagW = Math.max(toRect.width * 0.78, 1);
          const startScale = Math.max(0.18, Math.min(1, fromRect.width / targetFlagW));

          gsap.set(cartoonFlagHero, { x: dx, y: dy, scale: startScale, opacity: 1, force3D: true });
          gsap.set(flagSketchGroup, { opacity: 0 });
          gsap.to(cartoonFlagHero, {
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.82,
            ease: 'power3.inOut',
            force3D: true,
          });
        },
        undefined,
        3.15
      );

      // Brief proud breathing hold on the large cartoon flag so viewer clearly reads the zoom
      tl.to(
        cartoonFlagHero,
        { scale: 1.03, duration: 0.28, ease: 'power1.inOut', force3D: true },
        3.97
      );

      // --- PHASE 6 (3.95s - 5.15s): Cartoon flag gradually morphs into real 3D flag; sage-green shifts to deep ocean navy ---
      tl.call(() => setPhaseAttr('morph-3d'), undefined, 4.05);

      // Smooth backdrop transition: sage-green #7F9D79 -> deep ocean navy #061A2E -> #024B7D
      tl.to(navySky, { opacity: 1, duration: 1.15, ease: 'power2.inOut' }, 3.92);
      if (skipHint) {
        tl.to(skipHint, { color: 'rgba(232, 243, 252, 0.85)', duration: 0.5, ease: 'power2.out' }, 4.02);
      }

      // Cross-dissolve right on the exact same centered 3:2 geometry
      tl.set(flag3dWrap, { opacity: 1 }, 4.05);
      tl.to(
        flagShaderStateRef.current,
        { opacity: 1, duration: 0.65, ease: 'power2.inOut' },
        4.08
      );
      tl.to(
        flagShaderStateRef.current,
        { breeze: 1, duration: 0.92, ease: 'power2.out' },
        4.18
      );
      tl.to(
        cartoonFlagHero,
        { opacity: 0, scale: 1, duration: 0.62, ease: 'power2.inOut', force3D: true },
        4.26
      );

      // Soft warm star glow before melting away
      tl.to(
        flagShaderStateRef.current,
        { starGlow: 0.85, duration: 0.44, ease: 'power2.out' },
        4.76
      );
      if (portalHalo) {
        tl.to(portalHalo, { opacity: 0.72, scale: 1.0, duration: 0.42, ease: 'power2.out' }, 4.78);
      }

      // Wake Hero 3D Earth during the final feathered dissolve so the spinning globe greets the user without competing with morph-3d
      tl.call(
        () => {
          setBackgroundGpuPaused('studio-preloader', false);
          triggerHeroEarthReveal();
        },
        undefined,
        5.65
      );

      // --- PHASE 7 (5.05s - 6.20s): 3D flag & ocean backdrop softly dissolve from center outward ---
      tl.call(() => setPhaseAttr('dissolve'), undefined, 5.05);

      if (skipHint) {
        tl.to(skipHint, { opacity: 0, duration: 0.28, ease: 'power2.in' }, 5.0);
      }

      // GLSL radial center-out feathered dissolve directly on the waving 3D cloth
      tl.to(
        flagShaderStateRef.current,
        { dissolve: 1, duration: 1.02, ease: 'power2.inOut' },
        5.05
      );
      // Graceful subtle zoom-out drift as the 3D flag melts softly into space
      tl.to(
        flag3dWrap,
        { scale: 1.08, opacity: 0, duration: 1.08, ease: 'power2.inOut', force3D: true },
        5.12
      );

      // Wide feathered soft radial dissolve on the ocean navy overlay (zero harsh edge!)
      const maxRadius = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight) * 0.74);
      const featherSpan = Math.max(150, Math.round(maxRadius * 0.26));
      const dissolveProxy = { r: -featherSpan };

      tl.to(
        dissolveProxy,
        {
          r: maxRadius + featherSpan,
          duration: 1.12,
          ease: 'power2.inOut',
          onUpdate: () => {
            const inner = Math.max(0, dissolveProxy.r - featherSpan * 0.72);
            const outer = Math.max(1, dissolveProxy.r + featherSpan);
            const maskVal = `radial-gradient(circle at 50% 50%, transparent ${inner.toFixed(1)}px, #000 ${outer.toFixed(1)}px)`;
            overlay.style.webkitMaskImage = maskVal;
            overlay.style.maskImage = maskVal;
          },
        },
        5.08
      );

      if (portalRing) {
        const ringScaleEnd = Math.max(14, maxRadius / 48);
        tl.set(portalRing, { opacity: 0.6, scale: 0.16 }, 5.05);
        tl.to(
          portalRing,
          { scale: ringScaleEnd, opacity: 0, duration: 1.08, ease: 'power2.out', force3D: true },
          5.08
        );
      }
      if (portalHalo) {
        tl.to(portalHalo, { scale: 2.6, opacity: 0, duration: 0.85, ease: 'power2.inOut' }, 5.08);
      }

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
      data-phase="sketch"
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'vi' ? 'Màn hình mở đầu JACK DEV' : 'JACK DEV Intro'}
      onClick={triggerSkip}
      className="fixed inset-0 z-[90] flex cursor-pointer select-none flex-col items-center justify-center overflow-hidden text-[#1B221D] will-change-transform"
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

      {/* Deep ocean navy sky (#061A2E -> #024B7D) crossfading smoothly behind the morphing Vietnam flag */}
      <div
        ref={navySkyRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5] opacity-0"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 74% 64% at 50% 48%, #024B7D 0%, #052544 52%, #061A2E 100%)',
        }}
      />

      {/* Lightweight Canvas 2D Graphite Dust Layer */}
      <canvas
        ref={dustCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />

      {/* Dense multi-layered perimeter & 4-corner botanical overgrowth */}
      <LushFoliageOverlay ref={foliageRef} />

      {/* Main Centered Hand-Drawn Sketch Lockup */}
      <div
        ref={stageRef}
        className="relative z-20 flex w-full max-w-[780px] flex-col items-center px-4 sm:px-8"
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
          <g ref={innerVinesRef} data-testid="preloader-vines">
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
          <g ref={lettersGroupRef}>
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

          {/* 4. Waving Vietnam Flag Right Beside JACK DEV (sketched) */}
          <g ref={flagSketchGroupRef} data-testid="preloader-vn-flag">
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

      {/* Centered Zoomed Cartoon/Illustrated Vietnam Flag (exact 3:2 match with 3D flag plane) */}
      <div
        ref={cartoonFlagHeroRef}
        data-testid="preloader-flag-cartoon-hero"
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 z-[29] flex aspect-[3/2] w-[86vw] max-w-[680px] -translate-x-1/2 -translate-y-1/2 items-center justify-center opacity-0 will-change-transform"
      >
        <svg viewBox="0 0 300 200" className="h-[78%] w-[78%] overflow-visible">
          <defs>
            <pattern
              id="hero-red-pencil-hatch"
              width="7"
              height="7"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-24)"
            >
              <line x1="0" y1="0" x2="0" y2="7" stroke="#8C1D15" strokeWidth="1.2" strokeOpacity="0.28" />
            </pattern>
          </defs>
          <path
            d="M 4 6 C 72 2, 228 10, 296 4 L 296 196 C 228 190, 72 198, 4 194 Z"
            fill="#C93326"
            stroke="#1F2421"
            strokeWidth="3.5"
            strokeLinejoin="round"
          />
          <path d="M 4 6 C 72 2, 228 10, 296 4 L 296 196 C 228 190, 72 198, 4 194 Z" fill="url(#hero-red-pencil-hatch)" />
          <path
            d={buildFlagStarPath(150, 100, 56)}
            fill="#F2C94C"
            stroke="#8C6A10"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Real 3D WebGL Waving Vietnam Flag Stage (exact centered 3:2 match for silky cartoon -> 3D morph) */}
      <div
        ref={flag3dWrapRef}
        className="pointer-events-none fixed left-1/2 top-1/2 z-30 aspect-[3/2] w-[86vw] max-w-[680px] -translate-x-1/2 -translate-y-1/2 opacity-0 will-change-transform"
      >
        {flagMounted && (
          <WavingFlag3DStage active={flagMounted} shaderStateRef={flagShaderStateRef} />
        )}
      </div>

      {/* Soft golden radiance centered directly over the star */}
      <div
        ref={portalHaloRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 z-[34] h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
        style={{
          background:
            'radial-gradient(circle, rgba(255, 214, 68, 0.62) 0%, rgba(255, 196, 20, 0.2) 45%, transparent 74%)',
        }}
      />

      {/* Soft expanding golden mist ring framing the center-out dissolve */}
      <div
        ref={portalRingRef}
        data-testid="preloader-star-portal-ring"
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 top-1/2 z-[35] h-[96px] w-[96px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
        style={{
          background:
            'radial-gradient(circle, transparent 42%, rgba(255, 214, 96, 0.36) 56%, rgba(255, 205, 0, 0.14) 68%, transparent 80%)',
        }}
      />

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
