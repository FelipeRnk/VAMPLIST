import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Plus, Search } from 'lucide-react';
import { Category, Priority, Task, TaskFilter } from '../types/todo';
import { CATEGORIES, PRIORITIES, ProgressStats } from '../utils/taskLogic';
import { TaskCard } from './TaskCard';

interface TaskListSectionProps {
  tasks: Task[];
  stats: ProgressStats;
  activeFilter: TaskFilter;
  highlightedTaskIds: string[];
  onFilterChange: (filter: TaskFilter) => void;
  onQuickAdd: (raw: string, defaultPriority: Priority, defaultCategory: Category) => void;
  onToggleComplete: (taskId: string, rect?: DOMRect) => void;
  onEdit: (task: Task) => void;
  onDelete: (taskId: string) => void;
  onFocusTask: (task: Task) => void;
  onOpenSearch: () => void;
}

const FILTER_TABS: Array<{ id: TaskFilter; label: string }> = [
  { id: 'todas', label: 'Todas' },
  { id: 'hoje', label: 'Hoje' },
  { id: 'criticas', label: 'Críticas' },
  { id: 'concluidas', label: 'Concluídas' },
];

export const TaskListSection: React.FC<TaskListSectionProps> = ({
  tasks,
  stats,
  activeFilter,
  highlightedTaskIds,
  onFilterChange,
  onQuickAdd,
  onToggleComplete,
  onEdit,
  onDelete,
  onFocusTask,
  onOpenSearch,
}) => {
  const [draft, setDraft] = useState('');
  const [priority, setPriority] = useState<Priority>('NORMAL');
  const [category, setCategory] = useState<Category>('PROJ');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onQuickAdd(draft, priority, category);
    setDraft('');
  };

  return (
    <section
      aria-label="Lista de tarefas"
      className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden"
    >
      {/* Top Toolbar: Minimal Filters + Cmd/Ctrl+K Search trigger */}
      <div className="shrink-0 px-4 pt-5 pb-4 sm:px-8 sm:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.025em] text-[#FFFFFF]">
              Execução
            </h1>
            <p className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[#71717A] tabular-nums">
              {stats.pending} {stats.pending === 1 ? 'PENDENTE' : 'PENDENTES'}
              {stats.overdue > 0 && (
                <>
                  {' '}·{' '}
                  <span className="text-[#FF002B]">
                    {stats.overdue} {stats.overdue === 1 ? 'ATRASADA' : 'ATRASADAS'}
                  </span>
                </>
              )}
              {stats.criticalPending > 0 && (
                <>
                  {' '}·{' '}
                  <span className="text-[#F87171]">
                    {stats.criticalPending} {stats.criticalPending === 1 ? 'CRÍTICA' : 'CRÍTICAS'}
                  </span>
                </>
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Abrir busca instantânea (Ctrl+K)"
            className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,255,255,0.08)] bg-[rgba(15,15,15,0.7)] px-3 py-1.5 font-mono text-[11px] text-[#71717A] transition-colors hover:border-[rgba(220,20,60,0.45)] hover:text-[#FFFFFF] cursor-pointer"
          >
            <Search className="h-3 w-3" strokeWidth={1.5} aria-hidden="true" />
            <span>Buscar</span>
            <kbd className="hidden sm:inline rounded border border-[rgba(255,255,255,0.1)] px-1 text-[9px] text-[#52525B]">
              ⌘K
            </kbd>
          </button>
        </div>

        {/* Raycast/Linear Quick Command Input */}
        <form
          onSubmit={handleSubmit}
          className="mt-5 flex flex-col gap-2 rounded-lg border border-[rgba(255,255,255,0.08)] bg-[rgba(15,15,15,0.75)] px-3.5 py-2.5 backdrop-blur-md transition-all focus-within:border-[rgba(255,0,43,0.55)] focus-within:shadow-[0_0_24px_rgba(255,0,43,0.08)] sm:flex-row sm:items-center"
        >
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <Plus className="h-4 w-4 shrink-0 text-[#FF002B]" strokeWidth={1.75} aria-hidden="true" />
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Nova tarefa... (Enter cria · use !critica #proj hoje 18h)"
              aria-label="Criar nova tarefa rapidamente"
              className="min-w-0 flex-1 bg-transparent text-[14px] text-[#FFFFFF] placeholder-[#52525B] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              aria-label="Prioridade padrão"
              className="rounded border border-[rgba(255,255,255,0.08)] bg-[#0A0A0A] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[#A1A1AA] focus:border-[#FF002B] focus:outline-none cursor-pointer"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p} className="bg-[#0A0A0A]">
                  {p}
                </option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
              aria-label="Categoria padrão"
              className="rounded border border-[rgba(255,255,255,0.08)] bg-[#0A0A0A] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[#A1A1AA] focus:border-[#FF002B] focus:outline-none cursor-pointer"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c} className="bg-[#0A0A0A]">
                  {c}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={!draft.trim()}
              className="rounded border border-[#FF002B]/70 bg-[#B91C1C] px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#FFFFFF] transition-colors hover:bg-[#FF002B] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              Enter
            </button>
          </div>
        </form>

        {/* Minimalist Pill Filters */}
        <div
          role="tablist"
          aria-label="Filtrar tarefas"
          className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          {FILTER_TABS.map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => onFilterChange(tab.id)}
                className={`whitespace-nowrap shrink-0 rounded-full px-3 py-1 font-mono text-[11px] uppercase tracking-[0.06em] transition-all cursor-pointer ${
                  active
                    ? 'border border-[rgba(255,0,43,0.65)] bg-[rgba(255,0,43,0.12)] text-[#FFFFFF]'
                    : 'border border-[rgba(255,255,255,0.06)] bg-transparent text-[#71717A] hover:border-[rgba(255,255,255,0.18)] hover:text-[#FFFFFF]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Task Feed inside 100vh desktop pane */}
      <div
        className="flex-1 space-y-2 overflow-y-auto px-4 pb-24 sm:px-8 lg:pb-8"
        data-testid="task-list"
      >
        <AnimatePresence mode="popLayout">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              isHighlighted={highlightedTaskIds.includes(task.id)}
              onToggleComplete={onToggleComplete}
              onEdit={onEdit}
              onDelete={onDelete}
              onFocusTask={onFocusTask}
            />
          ))}
        </AnimatePresence>

        {tasks.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[rgba(255,255,255,0.08)] bg-[rgba(15,15,15,0.35)] px-6 py-16 text-center">
            <p className="text-sm font-medium text-[#E4E4E7]">
              Fila limpa neste filtro
            </p>
            <p className="mt-1 font-mono text-[11px] text-[#71717A]">
              Digite acima e pressione Enter para registrar a próxima execução.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};
