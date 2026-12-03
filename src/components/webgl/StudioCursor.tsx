import { useEffect, useRef, useState } from 'react';

export function StudioCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string>('');
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let rafId = 0;

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      setVisible(true);

      const target = (e.target as HTMLElement | null)?.closest('[data-cursor]');
      const nextLabel = target?.getAttribute('data-cursor') || '';
      setLabel(nextLabel);
    };

    const onLeave = () => setVisible(false);

    const tick = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  if (!visible) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[70] hidden md:block">
      <div
        ref={dotRef}
        className="fixed left-0 top-0 -ml-1 -mt-1 h-2.5 w-2.5 rounded-full bg-[#0284C7]"
      />
      <div
        ref={ringRef}
        className={`fixed left-0 top-0 flex items-center justify-center rounded-full border-2 transition-[width,height,margin,background-color,border-color] duration-200 ${
          label
            ? '-ml-12 -mt-12 h-24 w-24 border-[#0284C7] bg-[#0284C7]/15'
            : '-ml-5 -mt-5 h-10 w-10 border-[#0A2540]/35 bg-transparent'
        }`}
      >
        {label && (
          <span className="px-2 text-center font-mono-tech text-[11px] font-bold tracking-wider text-[#0A2540]">
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
