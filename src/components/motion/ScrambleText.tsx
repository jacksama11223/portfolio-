import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/cn';

const SCRAMBLE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789%#/<>';

interface ScrambleTextProps {
  text: string;
  className?: string;
  durationMs?: number;
}

/**
 * Zero-CLS interactive ScrambleText effect triggered cleanly on hover/focus.
 * Keeps character count identical to source text so CTAs, links & numerals never jitter.
 */
export function ScrambleText({
  text,
  className,
  durationMs = 300,
}: ScrambleTextProps) {
  const [display, setDisplay] = useState(text);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    setDisplay(text);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [text]);

  const triggerScramble = () => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const start = performance.now();
    const chars = Array.from(text);

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const lockedCount = Math.floor(progress * chars.length);

      const next = chars
        .map((ch, idx) => {
          if (ch === ' ' || ch === '·' || ch === '/' || ch === '%' || idx < lockedCount) {
            return ch;
          }
          return SCRAMBLE_GLYPHS[Math.floor(Math.random() * SCRAMBLE_GLYPHS.length)];
        })
        .join('');

      setDisplay(next);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setDisplay(text);
      }
    };

    rafRef.current = requestAnimationFrame(step);
  };

  return (
    <span
      data-scramble="true"
      onMouseEnter={triggerScramble}
      onFocus={triggerScramble}
      className={cn('inline-block', className)}
    >
      {display}
    </span>
  );
}
