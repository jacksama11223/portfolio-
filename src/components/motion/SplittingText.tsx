import { useEffect, useRef } from 'react';
import { useInView } from 'react-intersection-observer';
import Splitting from 'splitting';
import { cn } from '../../lib/cn';

interface SplittingTextProps {
  text: string;
  className?: string;
  immediate?: boolean;
}

/**
 * Splitting.js word-by-word blur-to-clear reveal for section subtitles and Hero copy.
 * Only executes Splitting DOM decoration and transition when scrolled into viewport.
 */
export function SplittingText({
  text,
  className,
  immediate = false,
}: SplittingTextProps) {
  const targetRef = useRef<HTMLParagraphElement>(null);
  const { ref: inViewRef, inView } = useInView({
    triggerOnce: true,
    threshold: 0.15,
    skip: immediate,
  });

  const revealed = immediate || inView;

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    el.textContent = text;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    try {
      Splitting({ target: el, by: 'words' });
    } catch {
      el.textContent = text;
    }
  }, [text]);

  return (
    <p
      ref={(node) => {
        targetRef.current = node;
        inViewRef(node);
      }}
      data-splitting-subtitle="true"
      data-revealed={revealed ? 'true' : 'false'}
      className={cn('splitting-subtitle', className)}
    >
      {text}
    </p>
  );
}
