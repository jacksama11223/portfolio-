import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef, useState } from 'react';
import MarqueePkg from 'react-fast-marquee';
import { cn } from '../../lib/cn';
import { usePortfolioStore } from '../../store/usePortfolioStore';

const Marquee = ((MarqueePkg as unknown as { default?: typeof MarqueePkg }).default ??
  MarqueePkg) as typeof MarqueePkg;

gsap.registerPlugin(Observer, ScrollTrigger);

interface UnseenVelocityMarqueeProps {
  items: string[];
  accent?: boolean;
  reverseDefault?: boolean;
}

/**
 * Combines react-fast-marquee smooth infinite track with GSAP Observer + ScrollTrigger.
 * Modulates Web Animation playbackRate directly on compositor without React state re-renders.
 */
export function UnseenVelocityMarquee({
  items,
  accent = false,
  reverseDefault = false,
}: UnseenVelocityMarqueeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const performanceMode = usePortfolioStore((s) => s.performanceMode);

  const [direction, setDirection] = useState<'left' | 'right'>(
    reverseDefault ? 'right' : 'left'
  );
  const lastDirectionRef = useRef<'left' | 'right'>(reverseDefault ? 'right' : 'left');

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const baseDirection: 'left' | 'right' = reverseDefault ? 'right' : 'left';
    const oppositeDirection: 'left' | 'right' = reverseDefault ? 'left' : 'right';
    const rateState = { value: 1 };

    const applyPlaybackRate = (rate: number) => {
      const tracks = wrap.querySelectorAll<HTMLElement>('.rfm-marquee');
      tracks.forEach((track) => {
        track.getAnimations?.().forEach((anim) => {
          try {
            anim.updatePlaybackRate(rate);
          } catch {
            // fallback safely on browsers without updatePlaybackRate
          }
        });
      });
    };

    const ctx = gsap.context(() => {
      const obs = Observer.create({
        target: window,
        type: 'wheel,touch,scroll',
        onChangeY(self) {
          if (self.deltaY === 0) return;
          const nextDir = self.deltaY > 0 ? baseDirection : oppositeDirection;
          if (nextDir !== lastDirectionRef.current) {
            lastDirectionRef.current = nextDir;
            setDirection(nextDir);
          }
          const targetRate = Math.min(2.6, 1 + Math.abs(self.velocityY) * 0.0014);
          gsap.to(rateState, {
            value: targetRate,
            duration: 0.25,
            overwrite: true,
            onUpdate: () => applyPlaybackRate(rateState.value),
            onComplete: () => {
              gsap.to(rateState, {
                value: 1,
                duration: 0.85,
                ease: 'power2.out',
                onUpdate: () => applyPlaybackRate(rateState.value),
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
          const boost = Math.min(1.5, Math.abs(self.getVelocity()) / 1200);
          if (boost > 0.12) {
            applyPlaybackRate(1 + boost);
          }
        },
      });

      return () => {
        obs.kill();
      };
    }, wrap);

    return () => ctx.revert();
  }, [reverseDefault, performanceMode]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-testid="fast-marquee-strip"
      className="relative z-10 w-full overflow-hidden py-3.5 select-none sm:py-8"
    >
      <Marquee
        autoFill
        direction={direction}
        speed={48}
        gradient={false}
        pauseOnHover
        className="overflow-hidden"
      >
        {items.map((label, idx) => (
          <div key={`${label}-${idx}`} className="flex items-center">
            <span
              className={cn(
                'font-display text-2xl font-bold tracking-tight sm:text-7xl lg:text-8xl',
                idx % 2 === 0
                  ? accent
                    ? 'text-[#0284C7]/90'
                    : 'text-[#0A2540]'
                  : 'font-editorial italic font-semibold text-[#0284C7]/45'
              )}
            >
              {label}
            </span>
            <span className="mx-3.5 font-mono-tech text-lg font-bold text-[#22D3EE] sm:mx-10 sm:text-3xl">
              ✦
            </span>
          </div>
        ))}
      </Marquee>
    </div>
  );
}
