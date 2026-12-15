import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { Observer } from 'gsap/Observer';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useRef } from 'react';
import MarqueePkg from 'react-fast-marquee';
import { cn } from '../../lib/cn';
import { scrollBridge } from '../../lib/scrollBridge';
import { usePortfolioStore } from '../../store/usePortfolioStore';

const Marquee = ((MarqueePkg as unknown as { default?: typeof MarqueePkg }).default ??
  MarqueePkg) as typeof MarqueePkg;

gsap.registerPlugin(Observer, ScrollTrigger, useGSAP);

interface UnseenVelocityMarqueeProps {
  items: string[];
  accent?: boolean;
  reverseDefault?: boolean;
}

/**
 * Combines react-fast-marquee smooth infinite track with GSAP Observer + ScrollTrigger.
 * Caches Web Animation handles and updates playbackRate purely on compositor with zero React re-renders.
 */
export function UnseenVelocityMarquee({
  items,
  accent = false,
  reverseDefault = false,
}: UnseenVelocityMarqueeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const performanceMode = usePortfolioStore((s) => s.performanceMode);

  useGSAP(
    () => {
      const wrap = wrapRef.current;
      if (!wrap) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

      let cachedAnims: Animation[] = [];
      let lastRate = 1;
      let settleTimer = 0;

      const collectAnims = () => {
        if (cachedAnims.length > 0) return cachedAnims;
        const tracks = wrap.querySelectorAll<HTMLElement>('.rfm-marquee');
        const found: Animation[] = [];
        tracks.forEach((track) => {
          track.getAnimations?.().forEach((anim) => found.push(anim));
        });
        cachedAnims = found;
        return cachedAnims;
      };

      const applyPlaybackRate = (rate: number) => {
        if (scrollBridge.modalPaused) return;
        const clamped = Math.max(0.8, Math.min(2.4, rate));
        if (Math.abs(clamped - lastRate) < 0.05) return;
        lastRate = clamped;
        const anims = collectAnims();
        for (let i = 0; i < anims.length; i++) {
          try {
            anims[i].updatePlaybackRate(clamped);
          } catch {
            // fallback safely
          }
        }
      };

      const scheduleSettle = () => {
        if (settleTimer) window.clearTimeout(settleTimer);
        settleTimer = window.setTimeout(() => {
          settleTimer = 0;
          applyPlaybackRate(1);
        }, 160);
      };

      const obs = Observer.create({
        target: window,
        type: 'wheel,touch',
        onChangeY(self) {
          if (scrollBridge.modalPaused || self.deltaY === 0) return;
          const targetRate = Math.min(2.3, 1 + Math.abs(self.velocityY) * 0.0011);
          applyPlaybackRate(targetRate);
          scheduleSettle();
        },
      });

      const st = ScrollTrigger.create({
        trigger: wrap,
        start: 'top bottom',
        end: 'bottom top',
        onUpdate(self) {
          if (scrollBridge.modalPaused) return;
          const boost = Math.min(1.3, Math.abs(self.getVelocity()) / 1300);
          if (boost > 0.14) {
            applyPlaybackRate(1 + boost);
            scheduleSettle();
          }
        },
      });

      return () => {
        if (settleTimer) window.clearTimeout(settleTimer);
        obs.kill();
        st.kill();
      };
    },
    { scope: wrapRef, dependencies: [reverseDefault, performanceMode] }
  );

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      data-testid="fast-marquee-strip"
      className="relative z-10 w-full overflow-hidden py-3.5 select-none sm:py-8"
    >
      <Marquee
        autoFill
        direction={reverseDefault ? 'right' : 'left'}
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
                    ? 'text-[#024B7D]'
                    : 'text-[#061A2E]'
                  : 'font-editorial-variable italic font-semibold text-[#025891]/65'
              )}
            >
              {label}
            </span>
            <span className="mx-3.5 font-mono-tech text-lg font-bold text-[#991E0D] sm:mx-10 sm:text-3xl">
              ✦
            </span>
          </div>
        ))}
      </Marquee>
    </div>
  );
}
