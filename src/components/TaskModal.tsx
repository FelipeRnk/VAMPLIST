import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { Category, Priority, Task } from '../types/todo';
import { CATEGORIES, PRIORITIES, toLocalDateTimeInput } from '../utils/taskLogic';

export interface TaskFormPayload {
  title: string;
  description: string;
  priority: Priority;
  category: Category;
  dueAt: string;
}

interface TaskModalProps {
  isOpen: boolean;
  editingTask: Task | null;
  onClose: () => void;
  onSave: (payload: TaskFormPayload, taskId?: string) => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  editingTask,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('NORMAL');
  const [category, setCategory] = useState<Category>('PROJ');
  const [dueLocal, setDueLocal] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !editingTask) return;
    setTitle(editingTask.title);
    setDescription(editingTask.description ?? '');
    setPriority(editingTask.priority);
    setCategory(editingTask.category);
    setDueLocal(toLocalDateTimeInput(editingTask.dueAt));
    setError('');
  }, [isOpen, editingTask]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Informe o título da tarefa.');
      return;
    }
    const dueDate = dueLocal ? new Date(dueLocal) : new Date(Date.now() + 3 * 60 * 60 * 1000);
    if (Number.isNaN(dueDate.getTime())) {
      setError('Prazo inválido.');
      return;
    }
    onSave(
      {
        title: title.trim(),
        description: description.trim(),
        priority,
        category,
        dueAt: dueDate.toISOString(),
      },
      editingTask?.id
    );
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-task-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-lg rounded-xl border border-[rgba(255,255,255,0.1)] bg-[rgba(12,12,12,0.95)] p-6 shadow-[0_32px_80px_rgba(0,0,0,0.9)] backdrop-blur-xl"
          >
            <div className="flex items-center justify-between border-b border-[rgba(255,255,255,0.06)] pb-3.5">
              <h2
                id="edit-task-title"
                className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#FFFFFF]"
              >
                Editar Tarefa
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar modal"
                className="flex h-7 w-7 items-center justify-center rounded text-[#71717A] hover:bg-[rgba(255,255,255,0.08)] hover:text-[#FFFFFF] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="edit-title"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#71717A]"
                >
                  Título
                </label>
                <input
                  id="edit-title"
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (error) setError('');
                  }}
                  className="w-full rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050505] px-3 py-2 text-sm text-[#FFFFFF] focus:border-[#FF002B] focus:outline-none"
                />
                {error && <p className="mt-1 text-xs text-[#FF002B]">{error}</p>}
              </div>

              <div>
                <label
                  htmlFor="edit-desc"
                  className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#71717A]"
                >
                  Descrição (opcional)
                </label>
                <textarea
                  id="edit-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full resize-none rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050505] px-3 py-2 text-sm text-[#FFFFFF] focus:border-[#FF002B] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                {PRIORITIES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPriority(p)}
                    className={`rounded-md border py-1.5 font-mono text-[11px] font-semibold tracking-[0.06em] transition-all cursor-pointer ${
                      priority === p
                        ? p === 'CRÍTICA'
                          ? 'border-[#FF002B] bg-[#FF002B]/15 text-[#FF002B]'
                          : p === 'ALTA'
                            ? 'border-[#B91C1C] bg-[#B91C1C]/15 text-[#F87171]'
                            : 'border-[rgba(255,255,255,0.28)] bg-[rgba(255,255,255,0.08)] text-[#FFFFFF]'
                        : 'border-[rgba(255,255,255,0.06)] bg-[#050505] text-[#71717A]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="edit-category"
                    className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#71717A]"
                  >
                    Categoria
                  </label>
                  <select
                    id="edit-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                    className="w-full rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050505] px-3 py-2 font-mono text-xs text-[#FFFFFF] focus:border-[#FF002B] focus:outline-none"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c} className="bg-[#0A0A0A]">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-due"
                    className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.12em] text-[#71717A]"
                  >
                    Prazo
                  </label>
                  <input
                    id="edit-due"
                    type="datetime-local"
                    value={dueLocal}
                    onChange={(e) => setDueLocal(e.target.value)}
                    className="w-full rounded-lg border border-[rgba(255,255,255,0.08)] bg-[#050505] px-3 py-2 font-mono text-xs text-[#FFFFFF] focus:border-[#FF002B] focus:outline-none [color-scheme:dark]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[rgba(255,255,255,0.06)] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-[rgba(255,255,255,0.08)] px-4 py-2 font-mono text-[11px] uppercase tracking-[0.06em] text-[#71717A] hover:text-[#FFFFFF] cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg border border-[#FF002B]/75 bg-[#B91C1C] px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[#FFFFFF] hover:bg-[#FF002B] cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
