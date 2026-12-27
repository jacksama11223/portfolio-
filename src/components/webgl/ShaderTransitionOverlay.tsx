import { AnimatePresence, motion } from 'motion/react';
import { useMemo } from 'react';

export interface TransitionOverlayProps {
  active: boolean;
  label?: string;
  subtitle?: string;
  imageUrl?: string;
  accentLabel?: string;
}

export function ShaderTransitionOverlay({
  active,
  label,
  subtitle,
  imageUrl,
  accentLabel,
}: TransitionOverlayProps) {
  const chars = useMemo(() => (label ? Array.from(label) : []), [label]);

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          data-testid="page-transition-overlay"
          initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
          animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: 0.46, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none fixed inset-0 z-[80] flex flex-col items-center justify-center overflow-hidden bg-[#061A2E] text-white"
        >
          {/* Optional full-bleed studio preview image with smooth scale settle */}
          {imageUrl && (
            <>
              <motion.img
                src={imageUrl}
                alt={label || 'Transition preview'}
                referrerPolicy="no-referrer"
                initial={{ scale: 1.09, opacity: 0.25 }}
                animate={{ scale: 1.0, opacity: 0.72 }}
                exit={{ scale: 1.04, opacity: 0.3 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[#024B7D]/32 mix-blend-screen"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#061A2E]/94 via-[#042E52]/56 to-[#061A2E]/74"
              />
            </>
          )}

          {/* Subtle ocean glow fallback when no imageUrl is supplied (e.g. project cards) */}
          {!imageUrl && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#061A2E] via-[#024B7D] to-[#025891]"
            />
          )}

          <div className="relative z-10 flex flex-col items-center px-6 text-center">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.32, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="font-mono-tech text-xs font-semibold tracking-[0.22em] text-[#BAE6FD]/85"
            >
              {accentLabel || 'JACKDEV STUDIO'}
            </motion.div>

            {label && (
              <div
                aria-label={label}
                className="mt-3 flex flex-wrap items-baseline justify-center font-display text-[clamp(2.4rem,6vw,4.75rem)] font-bold leading-[1.04] tracking-tight text-white"
              >
                {chars.map((ch, idx) => (
                  <span key={`${ch}-${idx}`} className="inline-block overflow-hidden py-0.5">
                    <motion.span
                      aria-hidden="true"
                      initial={{ y: '115%', opacity: 0 }}
                      animate={{ y: '0%', opacity: 1 }}
                      transition={{
                        duration: 0.42,
                        delay: 0.1 + idx * 0.028,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="inline-block whitespace-pre"
                    >
                      {ch}
                    </motion.span>
                  </span>
                ))}
              </div>
            )}

            {subtitle && (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="mt-2.5 text-sm font-medium text-[#E2E8F0]/80 sm:text-base"
              >
                {subtitle}
              </motion.p>
            )}

            {/* Razor-thin 1px studio loading progress line */}
            <div className="mt-7 h-px w-48 overflow-hidden bg-white/18 sm:w-64">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full origin-left bg-[#F8FAFC]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
