import { useEffect, useRef } from 'react';
import { scrollBridge } from '../../lib/scrollBridge';

export interface DomSyncBounds {
  top: number;
  left: number;
  width: number;
  height: number;
  visible: boolean;
}

/**
 * React 19-native self-owned DOM-to-WebGL sync bridge (zero external r3f-scroll-rig peer conflicts).
 * Tracks ResizeObserver, IntersectionObserver, document.fonts.ready, and updates variable-font scroll axes.
 */
export function useDomWebGLSync(
  elementRef: React.RefObject<HTMLElement | null>,
  onSync?: (bounds: DomSyncBounds) => void
) {
  const boundsRef = useRef<DomSyncBounds>({
    top: 0,
    left: 0,
    width: 0,
    height: 0,
    visible: true,
  });

  useEffect(() => {
    const el = elementRef.current;
    if (!el) return;

    let cancelled = false;
    const measure = () => {
      if (cancelled || !el.isConnected) return;
      const rect = el.getBoundingClientRect();
      boundsRef.current = {
        ...boundsRef.current,
        top: rect.top + window.scrollY,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      };
      onSync?.(boundsRef.current);
    };

    const ro = new ResizeObserver(measure);
    ro.observe(el);

    const io = new IntersectionObserver(
      ([entry]) => {
        boundsRef.current.visible = entry.isIntersecting;
        onSync?.(boundsRef.current);
      },
      { threshold: 0.02, rootMargin: '80px' }
    );
    io.observe(el);

    document.fonts?.ready?.then(() => {
      if (!cancelled) measure();
    });

    measure();
    return () => {
      cancelled = true;
      ro.disconnect();
      io.disconnect();
    };
  }, [elementRef, onSync]);

  return boundsRef;
}

/**
 * Preserves stable Fraunces editorial variable axes on documentElement without
 * triggering per-frame scroll-time CSS font-variation layout reflows.
 */
export function DomWebGLSync() {
  useEffect(() => {
    document.documentElement.style.setProperty('--scroll-wght', '620');
    document.documentElement.style.setProperty('--scroll-opsz', '72');
  }, []);

  return null;
}
