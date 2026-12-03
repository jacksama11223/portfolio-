import { motion, AnimatePresence } from 'motion/react';

interface ShaderTransitionOverlayProps {
  active: boolean;
  label?: string;
}

export function ShaderTransitionOverlay({ active, label }: ShaderTransitionOverlayProps) {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ clipPath: 'inset(100% 0% 0% 0%)' }}
          animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
          exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none fixed inset-0 z-[65] flex items-center justify-center bg-[#0284C7]"
        >
          <div className="px-6 text-center">
            <div className="font-mono-tech text-sm font-semibold tracking-widest text-[#BAE6FD]">
              JACKDEV STUDIO
            </div>
            {label && (
              <div className="mt-2 font-display text-3xl font-semibold text-white">
                {label}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
