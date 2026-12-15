import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { usePortfolioStore } from '../../store/usePortfolioStore';

const PRELOADER_SESSION_KEY = 'jackdev_studio_preloaded_v1';

export function StudioPreloader() {
  const locale = usePortfolioStore((s) => s.locale);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return window.sessionStorage.getItem(PRELOADER_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const startedAt = performance.now();
    const minDuration = 420;
    const maxDuration = 850;
    let fontsSettled = false;

    document.fonts?.ready
      ?.then(() => {
        fontsSettled = true;
      })
      .catch(() => {
        fontsSettled = true;
      });

    let rafId = 0;
    const hardTimeout = window.setTimeout(() => {
      if (!active) return;
      setProgress(100);
      try {
        window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
      } catch {
        // ignore storage unavailability
      }
      setVisible(false);
    }, maxDuration + 150);

    const step = () => {
      if (!active) return;
      const elapsed = performance.now() - startedAt;
      const linear = Math.min(1, elapsed / minDuration);
      const target = fontsSettled ? Math.round(linear * 100) : Math.min(92, Math.round(linear * 92));
      setProgress((prev) => (target > prev ? target : prev));

      if ((fontsSettled && elapsed >= minDuration) || elapsed >= maxDuration) {
        setProgress(100);
        try {
          window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
        } catch {
          // ignore storage unavailability
        }
        window.setTimeout(() => {
          if (active) setVisible(false);
        }, 140);
        return;
      }
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      active = false;
      window.clearTimeout(hardTimeout);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [visible]);

  const skipPreloader = () => {
    try {
      window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
    } catch {
      // ignore
    }
    setVisible(false);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          data-testid="studio-preloader"
          initial={{ y: '0%' }}
          animate={{ y: '0%' }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          onClick={skipPreloader}
          className="fixed inset-0 z-[90] flex flex-col justify-between bg-[#061A2E] px-6 py-8 text-white sm:px-12 sm:py-12"
        >
          <div className="flex items-center justify-between font-mono-tech text-xs tracking-widest text-[#7DD3FC]">
            <span>JACKDEV STUDIO · OCEAN EDITORIAL</span>
            <span>{locale === 'vi' ? 'CHẠM ĐỂ BỎ QUA' : 'CLICK TO SKIP'}</span>
          </div>

          <div>
            <div className="font-editorial text-lg italic text-[#BAE6FD] sm:text-2xl">
              {locale === 'vi'
                ? 'Đang cân chỉnh font & WebGL Shaders...'
                : 'Calibrating variable type & WebGL Shaders...'}
            </div>
            <div className="mt-3 font-display text-6xl font-bold tracking-tight text-white sm:text-8xl">
              {String(progress).padStart(3, '0')}%
            </div>
          </div>

          <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full bg-[#38BDF8] transition-[width] duration-75"
              style={{ width: `${progress}%` }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
