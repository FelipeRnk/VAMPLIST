import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { FloatingXpEvent } from '../types/todo';

interface CriticalHitToastProps {
  events: FloatingXpEvent[];
  criticalBanner: string | null;
}

export const CriticalHitToast: React.FC<CriticalHitToastProps> = ({
  events,
  criticalBanner,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-live="polite">
      {/* Floating +XP pops near checkbox origin */}
      <AnimatePresence>
        {events.map((ev) => (
          <motion.div
            key={ev.id}
            initial={{
              opacity: 1,
              y: 0,
              scale: ev.isCriticalHit ? 1.15 : 0.96,
            }}
            animate={{
              opacity: 0,
              y: -48,
              scale: 1,
            }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            style={{
              left: ev.x ? `${ev.x}px` : '50%',
              top: ev.y ? `${ev.y - 12}px` : '18%',
            }}
            className={`fixed -translate-x-1/2 font-mono text-xs font-bold tracking-[0.06em] whitespace-nowrap ${
              ev.isCriticalHit
                ? 'text-[#FF002B] drop-shadow-[0_0_14px_rgba(255,0,43,0.9)]'
                : 'text-[#FFFFFF] drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]'
            }`}
          >
            {ev.label}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Variable Reward CRITICAL HIT / FLUXO MÁXIMO Banner */}
      <AnimatePresence>
        {criticalBanner && (
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            data-testid="critical-hit-banner"
            className="fixed top-16 left-1/2 -translate-x-1/2 rounded-full border border-[#FF002B]/80 bg-[rgba(10,2,4,0.92)] px-4 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FF002B] shadow-[0_0_32px_rgba(255,0,43,0.4)] backdrop-blur-md whitespace-nowrap"
          >
            {criticalBanner}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
