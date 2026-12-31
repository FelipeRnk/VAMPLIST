import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Trash2 } from 'lucide-react';
import { ChatMessage, Task } from '../types/todo';
import { formatDueLabel, isTaskOverdue } from '../utils/taskLogic';

interface JarvisPanelProps {
  messages: ChatMessage[];
  tasks: Task[];
  isThinking: boolean;
  engineMode: 'gemini' | 'local';
  onSendMessage: (text: string) => void;
  onToggleTaskComplete: (taskId: string, rect?: DOMRect) => void;
  onHighlightTasks: (taskIds: string[]) => void;
  onClearHistory: () => void;
}

const QUICK_CHIPS = ['Prioridade agora', 'Resumo do dia', 'Atrasadas'];

export const JarvisPanel: React.FC<JarvisPanelProps> = ({
  messages,
  tasks,
  isThinking,
  engineMode,
  onSendMessage,
  onToggleTaskComplete,
  onHighlightTasks,
  onClearHistory,
}) => {
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isThinking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;
    onSendMessage(trimmed);
    setInput('');
  };

  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  return (
    <aside
      aria-label="Assistente pessoal Jarvis"
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[rgba(10,10,10,0.72)] backdrop-blur-xl lg:border-l lg:border-[rgba(255,255,255,0.06)]"
    >
      {/* Subtle radial crimson glow behind Jarvis orb */}
      <div
        className={`pointer-events-none absolute -top-12 right-1/2 h-48 w-48 translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,0,43,0.16)_0%,transparent_72%)] transition-opacity duration-300 ${
          isThinking ? 'opacity-100' : 'opacity-60'
        }`}
        aria-hidden="true"
      />

      {/* Minimal Header with Animated Wave/Particle Orb */}
      <div className="relative z-10 flex shrink-0 items-center justify-between gap-3 border-b border-[rgba(255,255,255,0.06)] px-5 py-3.5">
        <div className="flex items-center gap-3 min-w-0">
          {/* Minimalist Red Wave Orb */}
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center">
            <span
              className={`absolute inset-0 rounded-full border border-dashed border-[#FF002B]/55 ${
                isThinking ? 'orb-ring-spin-fast border-[#FF002B]' : 'orb-ring-spin'
              }`}
              aria-hidden="true"
            />
            <span
              className={`h-3.5 w-3.5 rounded-full bg-[radial-gradient(circle,#FFFFFF_0%,#FF002B_45%,#7F1D1D_100%)] transition-transform duration-300 ${
                isThinking
                  ? 'scale-125 shadow-[0_0_20px_rgba(255,0,43,0.95)]'
                  : 'shadow-[0_0_12px_rgba(255,0,43,0.65)]'
              }`}
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0">
            <h2 className="truncate text-[13px] font-semibold tracking-[-0.01em] text-[#FFFFFF]">
              Jarvis
            </h2>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#71717A]">
              {isThinking
                ? 'PROCESSANDO...'
                : engineMode === 'gemini'
                  ? 'GEMINI LIVE'
                  : 'MOTOR LOCAL'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClearHistory}
          aria-label="Limpar conversa do Jarvis"
          title="Limpar conversa"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[#71717A] transition-colors hover:bg-[rgba(255,255,255,0.06)] hover:text-[#FFFFFF] cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {/* Chat Messages */}
      <div
        className="relative z-10 flex-1 space-y-4 overflow-y-auto px-5 py-4"
        data-testid="jarvis-messages"
        aria-live="polite"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          const matchedTasks = (msg.matchedTaskIds ?? [])
            .map((id) => taskMap.get(id))
            .filter((t): t is Task => Boolean(t));

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[92%] rounded-lg border px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line ${
                  isUser
                    ? 'border-[rgba(220,20,60,0.45)] bg-[rgba(185,28,28,0.16)] text-[#FFFFFF]'
                    : msg.isCriticalQuote
                      ? 'border-[#FF002B]/70 bg-[rgba(255,0,43,0.1)] text-[#FFFFFF] shadow-[0_0_24px_rgba(255,0,43,0.12)]'
                      : 'border-[rgba(255,255,255,0.06)] bg-[rgba(18,18,18,0.85)] text-[#E4E4E7]'
                }`}
              >
                {msg.isCriticalQuote && (
                  <div className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#FF002B]">
                    CRITICAL HIT · FLUXO MÁXIMO
                  </div>
                )}
                {msg.content}

                {msg.executedActions && msg.executedActions.length > 0 && (
                  <div className="mt-2 border-t border-[rgba(255,255,255,0.08)] pt-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[#FF002B]">
                    {msg.executedActions.join(' · ')}
                  </div>
                )}
              </div>

              {/* Clickable mini-cards inside chat */}
              {!isUser && matchedTasks.length > 0 && (
                <div className="mt-2 w-full max-w-[94%] space-y-1.5">
                  {matchedTasks.map((task) => {
                    const overdue = isTaskOverdue(task);
                    return (
                      <div
                        key={task.id}
                        className="flex items-center justify-between gap-2.5 rounded-lg border border-[rgba(255,255,255,0.06)] bg-[rgba(12,12,12,0.9)] px-3 py-2 transition-colors hover:border-[rgba(220,20,60,0.45)]"
                      >
                        <button
                          type="button"
                          onClick={() => onHighlightTasks([task.id])}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <p
                            className={`truncate text-[12px] font-medium ${
                              task.completed
                                ? 'line-through decoration-[#FF002B] text-[#71717A]'
                                : 'text-[#FFFFFF]'
                            }`}
                          >
                            {task.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.05em] text-[#71717A] tabular-nums">
                            <span
                              className={
                                task.priority === 'CRÍTICA' && !task.completed
                                  ? 'text-[#FF002B]'
                                  : ''
                              }
                            >
                              {task.priority}
                            </span>{' '}
                            · {task.category} ·{' '}
                            <span className={overdue ? 'text-[#FF002B]' : ''}>
                              {overdue ? 'ATRASADA' : formatDueLabel(task.dueAt)}
                            </span>
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            onToggleTaskComplete(task.id, rect);
                          }}
                          aria-label={
                            task.completed
                              ? `Reabrir "${task.title}" pelo chat`
                              : `Concluir "${task.title}" pelo chat`
                          }
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] border transition-colors cursor-pointer ${
                            task.completed
                              ? 'border-[#FF002B] bg-[#B91C1C] text-[#FFFFFF]'
                              : 'border-[rgba(255,255,255,0.22)] text-transparent hover:border-[#FF002B]'
                          }`}
                        >
                          <Check className="h-3 w-3 stroke-[2.5]" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {isThinking && (
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[#71717A]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF002B] animate-ping" aria-hidden="true" />
            <span>Analisando...</span>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick Chips + Input (extra bottom padding on mobile for bottom nav) */}
      <div className="relative z-10 shrink-0 border-t border-[rgba(255,255,255,0.06)] bg-[rgba(5,5,5,0.85)] px-4 pt-3 pb-20 lg:pb-4">
        <div className="mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              disabled={isThinking}
              onClick={() => onSendMessage(chip)}
              className="whitespace-nowrap shrink-0 rounded-full border border-[rgba(255,255,255,0.08)] bg-[rgba(18,18,18,0.8)] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.06em] text-[#A1A1AA] transition-colors hover:border-[rgba(255,0,43,0.5)] hover:text-[#FFFFFF] disabled:opacity-40 cursor-pointer"
            >
              {chip}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isThinking}
            placeholder="Pergunte ou comande o Jarvis..."
            aria-label="Mensagem para Jarvis"
            className="min-w-0 flex-1 rounded-lg border border-[rgba(255,255,255,0.08)] bg-[rgba(15,15,15,0.9)] px-3.5 py-2 text-[13px] text-[#FFFFFF] placeholder-[#52525B] transition-colors focus:border-[rgba(255,0,43,0.55)] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!input.trim() || isThinking}
            aria-label="Enviar mensagem"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#FF002B]/70 bg-[#B91C1C] text-[#FFFFFF] transition-colors hover:bg-[#FF002B] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowUp className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          </button>
        </form>
      </div>
    </aside>
  );
};
