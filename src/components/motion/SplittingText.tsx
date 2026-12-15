import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useRef, useState } from 'react';
import { cn } from '../../lib/cn';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

interface SplittingTextProps {
  text: string;
  className?: string;
  immediate?: boolean;
}

/**
 * GSAP SplitText word & line-masked reveal awaiting document.fonts.ready.
 * Animates strictly on compositor properties (transform + opacity) inside gsap.matchMedia().
 */
export function SplittingText({
  text,
  className,
  immediate = false,
}: SplittingTextProps) {
  const targetRef = useRef<HTMLParagraphElement>(null);
  const [revealed, setRevealed] = useState(immediate);

  useGSAP(
    () => {
      const el = targetRef.current;
      if (!el) return;

      el.textContent = text;
      let cancelled = false;
      let splitInstance: SplitText | null = null;
      let tween: gsap.core.Tween | null = null;
      const mm = gsap.matchMedia();

      const setup = async () => {
        try {
          await document.fonts.ready;
        } catch {
          // continue safely
        }
        if (cancelled || !el.isConnected) return;

        mm.add(
          {
            reduced: '(prefers-reduced-motion: reduce)',
            normal: '(prefers-reduced-motion: no-preference)',
          },
          (context) => {
            if (context.conditions?.reduced) {
              el.textContent = text;
              setRevealed(true);
              return;
            }

            el.textContent = text;
            splitInstance = SplitText.create(el, {
              type: 'lines,words',
              mask: 'lines',
              linesClass: 'split-line',
              wordsClass: 'word inline-block',
            });

            const words = splitInstance.words || [];
            if (!words.length) {
              setRevealed(true);
              return;
            }

            tween = gsap.fromTo(
              words,
              {
                yPercent: 90,
                opacity: 0,
                willChange: 'transform, opacity',
              },
              {
                yPercent: 0,
                opacity: 1,
                duration: 0.54,
                stagger: 0.016,
                ease: 'power3.out',
                force3D: true,
                clearProps: 'transform,willChange',
                onStart: () => setRevealed(true),
                ...(immediate
                  ? {}
                  : {
                      scrollTrigger: {
                        trigger: el,
                        start: 'top 92%',
                        once: true,
                      },
                    }),
              }
            );
          }
        );
      };

      setup();

      return () => {
        cancelled = true;
        tween?.kill();
        splitInstance?.revert();
        mm.revert();
      };
    },
    { scope: targetRef, dependencies: [text, immediate] }
  );

  return (
    <p
      ref={targetRef}
      data-splitting-subtitle="true"
      data-revealed={revealed ? 'true' : 'false'}
      className={cn('splitting-subtitle', className)}
    >
      {text}
    </p>
  );
}
