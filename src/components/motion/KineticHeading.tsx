import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEffect, useRef } from 'react';
import SplitType from 'split-type';

gsap.registerPlugin(ScrollTrigger);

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

  useEffect(() => {
    const el = splitTargetRef.current;
    if (!el) return;

    el.textContent = text;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const isMobile = window.innerWidth < 768;

    const split = new SplitType(el, {
      types: 'lines,words,chars',
      lineClass: 'split-line overflow-hidden block',
      wordClass: 'split-word inline-block',
      charClass: 'char inline-block',
    });

    const chars = split.chars || [];
    if (!chars.length) {
      split.revert();
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        chars,
        isMobile
          ? {
              yPercent: 75,
              opacity: 0,
              filter: 'blur(5px)',
              willChange: 'transform, opacity, filter',
            }
          : {
              yPercent: 100,
              opacity: 0,
              rotateX: -24,
              filter: 'blur(6px)',
              willChange: 'transform, opacity, filter',
            },
        {
          yPercent: 0,
          opacity: 1,
          filter: 'blur(0px)',
          ...(isMobile ? {} : { rotateX: 0 }),
          duration: isMobile ? 0.56 : 0.66,
          stagger: isMobile ? 0.008 : 0.013,
          ease: isMobile ? 'power3.out' : 'power4.out',
          force3D: true,
          clearProps: 'transform,filter,willChange',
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
    }, el);

    return () => {
      ctx.revert();
      split.revert();
    };
  }, [text, immediate]);

  const Tag = as;
  return (
    <Tag className={`splitting ${className}`}>
      <span className="sr-only">{text}</span>
      <span ref={splitTargetRef} aria-hidden="true" className="block" />
    </Tag>
  );
}
