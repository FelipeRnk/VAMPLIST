import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Pause, Play, X } from 'lucide-react';
import { Task } from '../types/todo';
import { formatDueLabel } from '../utils/taskLogic';

interface FocusModeOverlayProps {
  task: Task | null;
  onClose: () => void;
  onComplete: (taskId: string) => void;
}

export const FocusModeOverlay: React.FC<FocusModeOverlayProps> = ({
  task,
  onClose,
  onComplete,
}) => {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!task) return;
    setSeconds(0);
    setRunning(true);
  }, [task?.id]);

  useEffect(() => {
    if (!task || !running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [task, running]);

  useEffect(() => {
    if (!task) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [task, onClose]);

  const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');

  return (
    <AnimatePresence>
      {task && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          role="dialog"
          aria-modal="true"
          aria-label="Modo Foco"
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#000000] px-6 text-center"
        >
          {/* Subtle top-center radial crimson glow */}
          <div
            className="pointer-events-none absolute top-0 left-1/2 h-[380px] w-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,0,43,0.12)_0%,transparent_70%)]"
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={onClose}
            aria-label="Sair do Modo Foco"
            className="absolute top-6 right-6 flex items-center gap-1.5 rounded-md border border-[rgba(255,255,255,0.08)] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#71717A] transition-colors hover:border-[rgba(255,255,255,0.2)] hover:text-[#FFFFFF] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            ESC
          </button>

          <div className="relative z-10 flex max-w-2xl flex-col items-center">
            <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#FF002B]">
              MODO FOCO · {task.category} · {task.priority}
            </span>

            <h2 className="mt-5 text-3xl font-semibold leading-tight tracking-[-0.03em] text-[#FFFFFF] sm:text-4xl">
              {task.title}
            </h2>

            {task.description && (
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#71717A]">
                {task.description}
              </p>
            )}

            <div className="mt-12 font-mono text-6xl font-medium tracking-[0.08em] text-[#FFFFFF] tabular-nums sm:text-7xl">
              {mins}:{secs}
            </div>

            <span className="mt-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[#52525B]">
              PRAZO {formatDueLabel(task.dueAt)}
            </span>

            <div className="mt-10 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="inline-flex items-center gap-2 rounded-md border border-[rgba(255,255,255,0.1)] bg-[rgba(15,15,15,0.8)] px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#E4E4E7] transition-colors hover:border-[rgba(255,255,255,0.25)] cursor-pointer"
              >
                {running ? (
                  <>
                    <Pause className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    Pausar
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                    Retomar
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  onComplete(task.id);
                  onClose();
                }}
                className="inline-flex items-center gap-2 rounded-md border border-[#FF002B] bg-[#B91C1C] px-5 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#FFFFFF] shadow-[0_0_24px_rgba(255,0,43,0.35)] transition-all hover:bg-[#FF002B] cursor-pointer"
              >
                <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                Concluir ciclo
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
