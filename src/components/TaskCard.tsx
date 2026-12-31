import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Crosshair, Pencil, Trash2 } from 'lucide-react';
import { Task } from '../types/todo';
import { formatDueLabel, isTaskOverdue } from '../utils/taskLogic';

interface TaskCardProps {
  task: Task;
  isHighlighted?: boolean;
  onToggleComplete: (taskId: string, rect?: DOMRect) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onFocusTask: (task: Task) => void;
}

const BURST_PARTICLES = Array.from({ length: 10 }, (_, i) => {
  const angle = (Math.PI * 2 * i) / 10 + (i % 2 === 0 ? 0.12 : -0.1);
  const dist = i % 2 === 0 ? 30 : 20;
  return {
    id: i,
    tx: Math.round(Math.cos(angle) * dist),
    ty: Math.round(Math.sin(angle) * dist),
    isWhite: i % 3 === 0,
    size: i % 2 === 0 ? 4 : 3,
  };
});

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  isHighlighted = false,
  onToggleComplete,
  onEdit,
  onDelete,
  onFocusTask,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [bursting, setBursting] = useState(false);
  const [flashing, setFlashing] = useState(false);

  const overdue = isTaskOverdue(task);
  const isCriticalActive = task.priority === 'CRÍTICA' && !task.completed;
  const dueLabel = formatDueLabel(task.dueAt);

  const handleCheck = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    if (!task.completed) {
      setBursting(true);
      setFlashing(true);
      window.setTimeout(() => setBursting(false), 520);
      window.setTimeout(() => setFlashing(false), 560);
    }
    onToggleComplete(task.id, rect);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: task.completed ? 0.48 : 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0, overflow: 'hidden', transition: { duration: 0.22 } }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      data-testid="task-card"
      data-priority={task.priority}
      data-completed={task.completed ? 'true' : 'false'}
      onClick={() => {
        if (task.description) setExpanded((v) => !v);
      }}
      className={`group relative rounded-lg border bg-[rgba(15,15,15,0.75)] backdrop-blur-md px-4 py-3 transition-all duration-150 ${
        task.description ? 'cursor-pointer' : ''
      } ${flashing ? 'task-flash' : ''} ${
        isHighlighted
          ? 'border-[rgba(255,0,43,0.65)] shadow-[0_0_24px_rgba(255,0,43,0.14)]'
          : isCriticalActive
            ? 'border-[rgba(220,20,60,0.32)] hover:border-[rgba(255,0,43,0.65)]'
            : 'border-[rgba(255,255,255,0.06)] hover:border-[rgba(220,20,60,0.45)]'
      }`}
    >
      <div className="flex items-center gap-3.5">
        {/* Checkbox + Particle Burst */}
        <div className="relative flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={handleCheck}
            aria-label={
              task.completed
                ? `Reabrir "${task.title}"`
                : `Concluir "${task.title}"`
            }
            aria-pressed={task.completed}
            className={`relative z-10 flex h-4.5 w-4.5 items-center justify-center rounded-[5px] border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF002B] cursor-pointer ${
              task.completed
                ? 'border-[#FF002B] bg-[#B91C1C] text-[#FFFFFF]'
                : isCriticalActive
                  ? 'border-[#FF002B]/80 hover:bg-[#FF002B]/20 text-transparent'
                  : 'border-[rgba(255,255,255,0.24)] hover:border-[#FF002B] text-transparent'
            }`}
          >
            <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
          </button>

          {bursting && (
            <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center" aria-hidden="true">
              {BURST_PARTICLES.map((p) => (
                <motion.span
                  key={p.id}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{ x: p.tx, y: p.ty, scale: 0.1, opacity: 0 }}
                  transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    width: p.size,
                    height: p.size,
                    backgroundColor: p.isWhite ? '#FFFFFF' : '#FF002B',
                  }}
                  className="absolute rounded-full"
                />
              ))}
            </div>
          )}
        </div>

        {/* Title & Right-aligned clean metadata */}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <h3 className="relative inline-block max-w-full text-[14px] font-medium leading-snug tracking-[-0.015em] text-[#FFFFFF] sm:truncate">
            <span className={task.completed ? 'text-[#71717A]' : ''}>{task.title}</span>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute left-0 top-1/2 h-[1.5px] w-full origin-left bg-[#FF002B] transition-transform duration-250 ease-out ${
                task.completed ? 'scale-x-100' : 'scale-x-0'
              }`}
            />
          </h3>

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 sm:flex-nowrap sm:shrink-0 font-mono text-[11px] uppercase tracking-[0.04em]">
            {/* Minimalist Priority Badge */}
            <span
              className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
                task.completed
                  ? 'border-[rgba(255,255,255,0.06)] text-[#52525B]'
                  : task.priority === 'CRÍTICA'
                    ? 'critical-badge-pulse border-[#FF002B]/70 bg-[#FF002B]/10 text-[#FF002B]'
                    : task.priority === 'ALTA'
                      ? 'border-[#B91C1C]/60 bg-[#B91C1C]/10 text-[#F87171]'
                      : 'border-[rgba(255,255,255,0.08)] text-[#71717A]'
              }`}
            >
              {task.priority}
            </span>

            {/* Mono Category Tag */}
            <span className="text-[#71717A]">{task.category}</span>

            {/* Due Timestamp */}
            <span
              className={`tabular-nums whitespace-nowrap ${
                overdue ? 'text-[#FF002B] font-medium' : 'text-[#71717A]'
              }`}
            >
              {overdue ? `ATRASADA` : dueLabel}
            </span>

            {/* Hover Action Controls */}
            <div
              className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity"
              onClick={(e) => e.stopPropagation()}
            >
              {!task.completed && (
                <button
                  type="button"
                  onClick={() => onFocusTask(task)}
                  aria-label={`Modo Foco em "${task.title}"`}
                  title="Modo Foco"
                  className="flex h-6 w-6 items-center justify-center rounded text-[#71717A] transition-colors hover:bg-[rgba(255,0,43,0.14)] hover:text-[#FF002B] cursor-pointer"
                >
                  <Crosshair className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onEdit(task)}
                aria-label={`Editar "${task.title}"`}
                title="Editar"
                className="flex h-6 w-6 items-center justify-center rounded text-[#71717A] transition-colors hover:bg-[rgba(255,255,255,0.08)] hover:text-[#FFFFFF] cursor-pointer"
              >
                <Pencil className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(task.id)}
                aria-label={`Excluir "${task.title}"`}
                title="Excluir"
                className="flex h-6 w-6 items-center justify-center rounded text-[#71717A] transition-colors hover:bg-[rgba(255,0,43,0.14)] hover:text-[#FF002B] cursor-pointer"
              >
                <Trash2 className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable description (hidden by default for clean Linear look) */}
      {expanded && task.description && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="mt-2.5 overflow-hidden border-t border-[rgba(255,255,255,0.05)] pt-2.5 pl-8 text-[13px] leading-relaxed text-[#A1A1AA]"
        >
          {task.description}
          <span className="ml-2 font-mono text-[10px] uppercase text-[#52525B]">
            {dueLabel}
          </span>
        </motion.div>
      )}
    </motion.article>
  );
};
