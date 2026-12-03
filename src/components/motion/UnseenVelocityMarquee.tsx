import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef } from 'react';
import { usePortfolioStore } from '../../store/usePortfolioStore';

gsap.registerPlugin(Observer, ScrollTrigger);

interface UnseenVelocityMarqueeProps {
  items: string[];
  accent?: boolean;
  reverseDefault?: boolean;
}

export function UnseenVelocityMarquee({
  items,
  accent = false,
  reverseDefault = false,
}: UnseenVelocityMarqueeProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const performanceMode = usePortfolioStore((s) => s.performanceMode);

  useEffect(() => {
    const track = trackRef.current;
    const wrap = wrapRef.current;
    if (!track || !wrap) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const baseDirection = reverseDefault ? 1 : -1;
    let direction = baseDirection;
    let velocityBoost = 1;

    const ctx = gsap.context(() => {
      const loopAnim = gsap.to(track, {
        xPercent: -50,
        repeat: -1,
        duration: 24,
        ease: 'none',
      });
      loopAnim.timeScale(direction);

      const obs = Observer.create({
        target: window,
        type: 'wheel,touch,scroll',
        onChangeY(self) {
          if (self.deltaY === 0) return;
          direction = self.deltaY > 0 ? baseDirection : -baseDirection;
          const speed = Math.min(Math.abs(self.velocityY) * 0.0022, 3.8);
          velocityBoost = 1 + speed;
          gsap.to(loopAnim, {
            timeScale: direction * velocityBoost,
            duration: 0.28,
            overwrite: true,
            onComplete: () => {
              gsap.to(loopAnim, {
                timeScale: direction,
                duration: 0.9,
                ease: 'power2.out',
              });
            },
          });
        },
      });

      ScrollTrigger.create({
        trigger: wrap,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate(self) {
          const vel = Math.min(Math.abs(self.getVelocity()) / 950, 2.5);
          if (vel > 0.15) {
            loopAnim.timeScale(direction * (1 + vel));
          }
        },
      });

      return () => {
        obs.kill();
      };
    }, wrap);

    return () => ctx.revert();
  }, [reverseDefault, performanceMode]);

  const repeated = [...items, ...items, ...items, ...items];

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="relative z-10 w-full overflow-hidden py-6 sm:py-8 select-none"
    >
      <div
        ref={trackRef}
        className="flex w-max items-center whitespace-nowrap will-change-transform"
      >
        {repeated.map((label, idx) => (
          <div key={`${label}-${idx}`} className="flex items-center">
            <span
              className={`font-display text-5xl font-bold tracking-tight sm:text-7xl lg:text-8xl ${
                idx % 2 === 0
                  ? accent
                    ? 'text-[#0284C7]/90'
                    : 'text-[#0A2540]'
                  : 'font-editorial italic font-semibold text-[#0284C7]/45'
              }`}
            >
              {label}
            </span>
            <span className="mx-6 font-mono-tech text-2xl font-bold text-[#22D3EE] sm:mx-10 sm:text-3xl">
              ✦
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
