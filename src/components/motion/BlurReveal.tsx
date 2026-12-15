import type { ReactNode } from 'react';
import { useInView } from 'react-intersection-observer';
import { cn } from '../../lib/cn';

interface BlurRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  immediate?: boolean;
  testId?: string;
}

/**
 * Compositor-only scroll reveal wrapper (transform + opacity, zero CSS blur filter repaints).
 */
export function BlurReveal({
  children,
  className,
  delayMs = 0,
  immediate = false,
  testId,
}: BlurRevealProps) {
  const { ref, inView } = useInView({
    triggerOnce: true,
    threshold: 0.12,
    rootMargin: '0px 0px -30px 0px',
    skip: immediate,
  });

  const revealed = immediate || inView;

  return (
    <div
      ref={ref}
      data-blur-reveal="true"
      data-revealed={revealed ? 'true' : 'false'}
      data-testid={testId}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn(
        'transition-[opacity,transform] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
        revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4',
        className
      )}
    >
      {children}
    </div>
  );
}
