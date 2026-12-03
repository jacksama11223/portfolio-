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
        { yPercent: 110, opacity: 0, rotateX: -28 },
        {
          yPercent: 0,
          opacity: 1,
          rotateX: 0,
          duration: 0.78,
          stagger: 0.014,
          ease: 'power4.out',
          clearProps: 'transform',
          ...(immediate
            ? {}
            : {
                scrollTrigger: {
                  trigger: el,
                  start: 'top 90%',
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
