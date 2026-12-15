import { useEffect, useRef } from 'react';

export function StudioCursor() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let tx = mx;
    let ty = my;
    let rafId = 0;
    let currentLabel = '';

    const setCursorLabel = (nextLabel: string) => {
      if (nextLabel === currentLabel) return;
      currentLabel = nextLabel;
      const ring = ringRef.current;
      const span = labelRef.current;
      if (!ring || !span) return;
      span.textContent = nextLabel;
      if (nextLabel) {
        ring.className =
          'fixed left-0 top-0 -ml-12 -mt-12 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#025891] bg-[#025891]/12 transition-[width,height,margin,background-color,border-color] duration-200';
      } else {
        ring.className =
          'fixed left-0 top-0 -ml-5 -mt-5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#061A2E]/35 bg-transparent transition-[width,height,margin,background-color,border-color] duration-200';
      }
    };

    const tick = () => {
      const prevRx = rx;
      const prevRy = ry;
      rx += (mx - rx) * 0.2;
      ry += (my - ry) * 0.2;
      tx += (rx - tx) * 0.14;
      ty += (ry - ty) * 0.14;

      const vx = rx - prevRx;
      const vy = ry - prevRy;
      const speed = Math.min(Math.hypot(vx, vy), 32);
      const angle = Math.atan2(vy, vx) * (180 / Math.PI);
      const stretch = 1 + speed * 0.025;
      const squash = 1 / Math.sqrt(stretch);

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }
      if (trailRef.current) {
        trailRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${1 + speed * 0.04})`;
        trailRef.current.style.opacity = String(Math.min(0.45, 0.12 + speed * 0.015));
      }
      if (ringRef.current) {
        const stretchTransform =
          !currentLabel && speed > 1.2
            ? `rotate(${angle.toFixed(1)}deg) scale(${stretch.toFixed(2)}, ${squash.toFixed(2)})`
            : '';
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) ${stretchTransform}`;
      }

      if (
        Math.abs(mx - rx) > 0.15 ||
        Math.abs(my - ry) > 0.15 ||
        Math.abs(rx - tx) > 0.15 ||
        Math.abs(ry - ty) > 0.15
      ) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        if (ringRef.current) {
          ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
        }
        rafId = 0;
      }
    };

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;

      if (wrapRef.current && wrapRef.current.style.opacity !== '1') {
        wrapRef.current.style.opacity = '1';
      }

      const target = (e.target as HTMLElement | null)?.closest('[data-cursor]');
      setCursorLabel(target?.getAttribute('data-cursor') || '');

      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onLeave = () => {
      if (wrapRef.current) {
        wrapRef.current.style.opacity = '0';
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      data-testid="studio-fluid-cursor"
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="pointer-events-none fixed inset-0 z-[70] hidden transition-opacity duration-150 md:block"
    >
      {/* Fluid trailing droplet synced to pointer velocity via ref only */}
      <div
        ref={trailRef}
        className="fixed left-0 top-0 -ml-3.5 -mt-3.5 h-7 w-7 rounded-full bg-[#991E0D]/16"
      />
      <div
        ref={dotRef}
        className="fixed left-0 top-0 -ml-1 -mt-1 h-2.5 w-2.5 rounded-full bg-[#025891]"
      />
      <div
        ref={ringRef}
        className="fixed left-0 top-0 -ml-5 -mt-5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#061A2E]/35 bg-transparent transition-[width,height,margin,background-color,border-color] duration-200"
      >
        <span
          ref={labelRef}
          className="px-2 text-center font-mono-tech text-[11px] font-bold tracking-wider text-[#061A2E]"
        />
      </div>
    </div>
  );
}
