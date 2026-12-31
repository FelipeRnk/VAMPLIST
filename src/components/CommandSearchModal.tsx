import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X } from 'lucide-react';
import { Task } from '../types/todo';
import { formatDueLabel } from '../utils/taskLogic';

interface CommandSearchModalProps {
  isOpen: boolean;
  query: string;
  results: Task[];
  onQueryChange: (q: string) => void;
  onClose: () => void;
  onSelectTask: (task: Task) => void;
}

export const CommandSearchModal: React.FC<CommandSearchModalProps> = ({
  isOpen,
  query,
  results,
  onQueryChange,
  onClose,
  onSelectTask,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]"
          role="dialog"
          aria-modal="true"
          aria-label="Busca rápida de tarefas"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-xl border border-[rgba(255,255,255,0.1)] bg-[rgba(12,12,12,0.95)] shadow-[0_32px_80px_rgba(0,0,0,0.9)] backdrop-blur-xl"
          >
            <div className="flex items-center gap-3 border-b border-[rgba(255,255,255,0.06)] px-4 py-3.5">
              <Search className="h-4 w-4 text-[#71717A]" strokeWidth={1.5} aria-hidden="true" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Buscar tarefas por título, categoria ou prioridade..."
                aria-label="Campo de busca instantânea"
                className="flex-1 bg-transparent text-sm text-[#FFFFFF] placeholder-[#52525B] focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar busca"
                className="rounded border border-[rgba(255,255,255,0.08)] px-1.5 py-0.5 font-mono text-[10px] text-[#71717A] hover:text-[#FFFFFF] cursor-pointer"
              >
                <X className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto p-2">
              {results.length === 0 ? (
                <p className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.08em] text-[#52525B]">
                  Nenhum resultado para "{query}"
                </p>
              ) : (
                results.map((task) => (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      onSelectTask(task);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-[rgba(255,0,43,0.1)] cursor-pointer"
                  >
                    <span
                      className={`truncate text-[13px] font-medium ${
                        task.completed ? 'text-[#52525B] line-through' : 'text-[#FFFFFF]'
                      }`}
                    >
                      {task.title}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.05em] text-[#71717A]">
                      {task.priority} · {task.category} · {formatDueLabel(task.dueAt)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
