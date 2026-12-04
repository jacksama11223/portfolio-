import { useEffect, useRef } from 'react';

export function StudioCursor() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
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
          'fixed left-0 top-0 -ml-12 -mt-12 flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#0284C7] bg-[#0284C7]/15 transition-[width,height,margin,background-color,border-color] duration-200';
      } else {
        ring.className =
          'fixed left-0 top-0 -ml-5 -mt-5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#0A2540]/35 bg-transparent transition-[width,height,margin,background-color,border-color] duration-200';
      }
    };

    const tick = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      }

      // Stop RAF automatically when cursor settles to save 100% idle CPU/GPU cycles
      if (Math.abs(mx - rx) > 0.15 || Math.abs(my - ry) > 0.15) {
        rafId = window.requestAnimationFrame(tick);
      } else {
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
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="pointer-events-none fixed inset-0 z-[70] hidden transition-opacity duration-150 md:block"
    >
      <div
        ref={dotRef}
        className="fixed left-0 top-0 -ml-1 -mt-1 h-2.5 w-2.5 rounded-full bg-[#0284C7]"
      />
      <div
        ref={ringRef}
        className="fixed left-0 top-0 -ml-5 -mt-5 flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#0A2540]/35 bg-transparent transition-[width,height,margin,background-color,border-color] duration-200"
      >
        <span
          ref={labelRef}
          className="px-2 text-center font-mono-tech text-[11px] font-bold tracking-wider text-[#0A2540]"
        />
      </div>
    </div>
  );
}
