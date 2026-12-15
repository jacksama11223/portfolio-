import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useRef } from 'react';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

interface KineticHeadingProps {
  as?: 'h1' | 'h2' | 'h3';
  text: string;
  className?: string;
  immediate?: boolean;
}

export function KineticHeading({
  as = 'h2',
  text,
  className = '',
  immediate = false,
}: KineticHeadingProps) {
  const splitTargetRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const el = splitTargetRef.current;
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
          // continue safely if FontFaceSet unavailable
        }
        if (cancelled || !el.isConnected) return;

        mm.add(
          {
            reduced: '(prefers-reduced-motion: reduce)',
            mobile: '(max-width: 767px)',
            desktop: '(min-width: 768px)',
          },
          (context) => {
            const { reduced, mobile } = context.conditions || {};
            if (reduced) {
              el.textContent = text;
              return;
            }

            el.textContent = text;
            splitInstance = SplitText.create(el, {
              type: 'lines,words,chars',
              mask: 'lines',
              linesClass: 'split-line',
              wordsClass: 'split-word inline-block',
              charsClass: 'char inline-block',
            });

            const chars = splitInstance.chars || [];
            if (!chars.length) return;

            tween = gsap.fromTo(
              chars,
              {
                yPercent: mobile ? 85 : 110,
                opacity: 0,
                willChange: 'transform, opacity',
              },
              {
                yPercent: 0,
                opacity: 1,
                duration: mobile ? 0.56 : 0.68,
                stagger: mobile ? 0.008 : 0.012,
                ease: mobile ? 'power3.out' : 'power4.out',
                force3D: true,
                clearProps: 'transform,willChange',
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
    { scope: splitTargetRef, dependencies: [text, immediate] }
  );

  const Tag = as;
  return (
    <Tag className={className}>
      <span className="sr-only">{text}</span>
      <span ref={splitTargetRef} aria-hidden="true" className="block" />
    </Tag>
  );
}
