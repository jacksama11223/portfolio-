import type { ReactNode } from 'react';
import { useInView } from 'react-intersection-observer';
import { cn } from '../../lib/cn';

interface BlurRevealProps {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  immediate?: boolean;
  aos?: boolean;
  testId?: string;
}

/**
 * Unified Blur-to-Clear scroll reveal wrapper combining react-intersection-observer
 * (triggerOnce: true), AOS data-aos="blur-up" attribute hooks, and clsx + tailwind-merge.
 * Starts at opacity: 0, filter: blur(6px), translateY(16px) and settles cleanly in 640ms.
 */
export function BlurReveal({
  children,
  className,
  delayMs = 0,
  immediate = false,
  aos = false,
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
      {...(aos ? { 'data-aos': 'blur-up', 'data-aos-delay': String(delayMs) } : {})}
      style={delayMs > 0 ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={cn(
        'transition-[opacity,filter,transform] duration-[640ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
        revealed
          ? 'opacity-100 blur-0 translate-y-0'
          : 'opacity-0 blur-[6px] translate-y-4',
        className
      )}
    >
      {children}
    </div>
  );
}
