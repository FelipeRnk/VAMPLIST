import { useEffect, useMemo, useState } from 'react';
import { CheckSquare, Sparkles } from 'lucide-react';
import {
  Category,
  ChatMessage,
  DopamineState,
  FloatingXpEvent,
  JarvisAction,
  JarvisApiResponse,
  Priority,
  Task,
  TaskFilter,
} from './types/todo';
import {
  computeProgressStats,
  filterTasks,
  parseQuickTaskInput,
} from './utils/taskLogic';
import { applyCompletionReward } from './utils/dopamine';
import { playCompletionSound, triggerHapticFeedback } from './utils/audio';
import { generateProactiveBriefing, runLocalJarvis } from './utils/jarvisEngine';
import {
  loadChatHistory,
  loadDopamineState,
  loadTasks,
  saveChatHistory,
  saveDopamineState,
  saveTasks,
} from './utils/storage';
import { HeaderBar } from './components/HeaderBar';
import { TaskListSection } from './components/TaskListSection';
import { JarvisPanel } from './components/JarvisPanel';
import { TaskFormPayload, TaskModal } from './components/TaskModal';
import { FocusModeOverlay } from './components/FocusModeOverlay';
import { CommandSearchModal } from './components/CommandSearchModal';
import { CriticalHitToast } from './components/CriticalHitToast';

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [dopamine, setDopamine] = useState<DopamineState>(() => loadDopamineState());
  const [activeFilter, setActiveFilter] = useState<TaskFilter>('todas');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [focusTask, setFocusTask] = useState<Task | null>(null);
  const [highlightedTaskIds, setHighlightedTaskIds] = useState<string[]>([]);
  const [mobileTab, setMobileTab] = useState<'tasks' | 'jarvis'>('tasks');
  const [isJarvisThinking, setIsJarvisThinking] = useState(false);
  const [engineMode, setEngineMode] = useState<'gemini' | 'local'>('local');
  const [xpEvents, setXpEvents] = useState<FloatingXpEvent[]>([]);
  const [criticalBanner, setCriticalBanner] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const stored = loadChatHistory();
    if (stored.length > 0) return stored;
    const initialTasks = loadTasks();
    const briefing = generateProactiveBriefing(initialTasks);
    return [
      {
        id: 'initial-briefing',
        role: 'assistant',
        content: briefing.reply,
        createdAt: new Date().toISOString(),
        matchedTaskIds: briefing.matchedTaskIds,
        engine: 'local',
      },
    ];
  });

  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  useEffect(() => {
    saveDopamineState(dopamine);
  }, [dopamine]);

  useEffect(() => {
    saveChatHistory(messages);
  }, [messages]);

  // Global Cmd/Ctrl + K instant search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (highlightedTaskIds.length === 0) return;
    const t = window.setTimeout(() => setHighlightedTaskIds([]), 3200);
    return () => window.clearTimeout(t);
  }, [highlightedTaskIds]);

  const filteredTasks = useMemo(
    () => filterTasks(tasks, activeFilter, ''),
    [tasks, activeFilter]
  );

  const searchResults = useMemo(
    () => filterTasks(tasks, 'todas', searchQuery),
    [tasks, searchQuery]
  );

  const stats = useMemo(() => computeProgressStats(tasks), [tasks]);

  const spawnDopamineFeedback = (
    priority: Priority,
    rect?: DOMRect
  ) => {
    const { nextState, reward } = applyCompletionReward(dopamine, priority);
    setDopamine(nextState);

    if (dopamine.soundEnabled) {
      playCompletionSound(reward.isCriticalHit);
    }
    triggerHapticFeedback();

    const evId = createId('xp');
    const label = reward.isCriticalHit
      ? `CRITICAL HIT +${reward.earnedXp} XP`
      : reward.multiplier > 1
        ? `+${reward.earnedXp} XP (x${reward.multiplier.toFixed(1)})`
        : `+${reward.earnedXp} XP`;

    setXpEvents((prev) => [
      ...prev,
      {
        id: evId,
        label,
        isCriticalHit: reward.isCriticalHit,
        x: rect ? rect.left + rect.width / 2 : window.innerWidth * 0.35,
        y: rect ? rect.top : 120,
      },
    ]);
    window.setTimeout(() => {
      setXpEvents((prev) => prev.filter((item) => item.id !== evId));
    }, 1050);

    if (reward.isCriticalHit) {
      setCriticalBanner(`CRITICAL HIT · +${reward.earnedXp} XP · FLUXO MÁXIMO`);
      window.setTimeout(() => setCriticalBanner(null), 2600);

      if (reward.jarvisQuote) {
        setMessages((prev) => [
          ...prev,
          {
            id: createId('crit'),
            role: 'assistant',
            content: reward.jarvisQuote!,
            createdAt: new Date().toISOString(),
            isCriticalQuote: true,
            engine: engineMode,
          },
        ]);
      }
    }
  };

  const handleToggleComplete = (taskId: string, rect?: DOMRect) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target) return;
    const nowIso = new Date().toISOString();
    const willComplete = !target.completed;

    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              completed: willComplete,
              completedAt: willComplete ? nowIso : undefined,
              updatedAt: nowIso,
            }
          : t
      )
    );

    if (willComplete) {
      spawnDopamineFeedback(target.priority, rect);
    }
  };

  const handleQuickAdd = (
    raw: string,
    defaultPriority: Priority,
    defaultCategory: Category
  ) => {
    const parsed = parseQuickTaskInput(raw, defaultPriority, defaultCategory);
    if (!parsed.title) return;
    const nowIso = new Date().toISOString();
    const newTask: Task = {
      id: createId('task'),
      title: parsed.title,
      priority: parsed.priority,
      category: parsed.category,
      dueAt: parsed.dueAt,
      completed: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setTasks((prev) => [newTask, ...prev]);
    setHighlightedTaskIds([newTask.id]);
    if (activeFilter === 'concluidas') {
      setActiveFilter('todas');
    }
  };

  const handleSaveTask = (payload: TaskFormPayload, taskId?: string) => {
    if (!taskId) return;
    const nowIso = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              title: payload.title,
              description: payload.description || undefined,
              priority: payload.priority,
              category: payload.category,
              dueAt: payload.dueAt,
              updatedAt: nowIso,
            }
          : t
      )
    );
    setHighlightedTaskIds([taskId]);
  };

  const handleDeleteTask = (taskId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  };

  const applyJarvisActions = (actions: JarvisAction[]): string[] => {
    const labels: string[] = [];
    const nowIso = new Date().toISOString();

    for (const action of actions) {
      if (action.type === 'add_task') {
        const created: Task = {
          id: createId('task'),
          title: action.title,
          description: action.description,
          priority: action.priority ?? 'NORMAL',
          category: action.category ?? 'PESSOAL',
          dueAt: action.dueAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          completed: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        setTasks((prev) => [created, ...prev]);
        setHighlightedTaskIds([created.id]);
        labels.push(`Criada: ${created.title}`);
      } else if (action.type === 'complete_task') {
        const target = tasks.find((t) => t.id === action.taskId);
        if (target && !target.completed) {
          handleToggleComplete(target.id);
          labels.push(`Concluída: ${target.title}`);
        }
      } else if (action.type === 'reopen_task') {
        const target = tasks.find((t) => t.id === action.taskId);
        if (target && target.completed) {
          setTasks((prev) =>
            prev.map((t) =>
              t.id === action.taskId
                ? { ...t, completed: false, completedAt: undefined, updatedAt: nowIso }
                : t
            )
          );
          labels.push(`Reaberta: ${target.title}`);
        }
      } else if (action.type === 'delete_task') {
        const target = tasks.find((t) => t.id === action.taskId);
        if (target) {
          setTasks((prev) => prev.filter((t) => t.id !== action.taskId));
          labels.push(`Removida: ${target.title}`);
        }
      } else if (action.type === 'filter_tasks') {
        setActiveFilter(action.filter);
      }
    }

    return labels;
  };

  const handleSendJarvisMessage = async (text: string) => {
    const userMsg: ChatMessage = {
      id: createId('msg'),
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsJarvisThinking(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch('/api/jarvis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          tasks,
          history: messages.slice(-8).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (response.ok && contentType.includes('application/json')) {
        const data = (await response.json()) as JarvisApiResponse;
        if (data.mode === 'gemini' && data.reply) {
          setEngineMode('gemini');
          const executed = applyJarvisActions(data.actions ?? []);
          if (data.matchedTaskIds && data.matchedTaskIds.length > 0) {
            setHighlightedTaskIds(data.matchedTaskIds);
          }
          setMessages((prev) => [
            ...prev,
            {
              id: createId('msg'),
              role: 'assistant',
              content: data.reply ?? '',
              createdAt: new Date().toISOString(),
              matchedTaskIds: data.matchedTaskIds ?? [],
              executedActions: executed,
              engine: 'gemini',
            },
          ]);
          return;
        }
        if (data.mode === 'local') {
          setEngineMode('local');
        }
      }
    } catch {
      setEngineMode('local');
    } finally {
      window.clearTimeout(timeoutId);
      setIsJarvisThinking(false);
    }

    const localResult = runLocalJarvis(text, tasks);
    const executed = applyJarvisActions(localResult.actions);
    if (localResult.matchedTaskIds.length > 0) {
      setHighlightedTaskIds(localResult.matchedTaskIds);
    }
    setMessages((prev) => [
      ...prev,
      {
        id: createId('msg'),
        role: 'assistant',
        content: localResult.reply,
        createdAt: new Date().toISOString(),
        matchedTaskIds: localResult.matchedTaskIds,
        executedActions: executed,
        engine: 'local',
      },
    ]);
  };

  const handleClearChat = () => {
    const briefing = generateProactiveBriefing(tasks);
    setMessages([
      {
        id: createId('briefing'),
        role: 'assistant',
        content: briefing.reply,
        createdAt: new Date().toISOString(),
        matchedTaskIds: briefing.matchedTaskIds,
        engine: engineMode,
      },
    ]);
  };

  const handleHighlightFromChat = (ids: string[]) => {
    setHighlightedTaskIds(ids);
    setActiveFilter('todas');
    setMobileTab('tasks');
  };

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#000000] text-[#FFFFFF]">
      {/* Subtle Opium noise overlay & ambient top-left crimson glow */}
      <div className="vamp-noise pointer-events-none fixed inset-0 z-0 opacity-[0.14]" aria-hidden="true" />
      <div
        className="pointer-events-none fixed -top-32 left-[12%] z-0 h-[360px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(185,28,28,0.12)_0%,transparent_70%)]"
        aria-hidden="true"
      />

      <HeaderBar
        dopamine={dopamine}
        isJarvisThinking={isJarvisThinking}
        onToggleSound={() =>
          setDopamine((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))
        }
      />

      {/* Full-height 100vh Desktop 65% / 35% Split */}
      <main className="relative z-10 flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <div
          className={`min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden lg:flex lg:basis-[65%] ${
            mobileTab === 'tasks' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <TaskListSection
            tasks={filteredTasks}
            stats={stats}
            activeFilter={activeFilter}
            highlightedTaskIds={highlightedTaskIds}
            onFilterChange={setActiveFilter}
            onQuickAdd={handleQuickAdd}
            onToggleComplete={handleToggleComplete}
            onEdit={(task) => setEditingTask(task)}
            onDelete={handleDeleteTask}
            onFocusTask={(task) => setFocusTask(task)}
            onOpenSearch={() => setSearchOpen(true)}
          />
        </div>

        <div
          className={`min-h-0 min-w-0 w-full flex-1 flex-col overflow-hidden lg:flex lg:basis-[35%] ${
            mobileTab === 'jarvis' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <JarvisPanel
            messages={messages}
            tasks={tasks}
            isThinking={isJarvisThinking}
            engineMode={engineMode}
            onSendMessage={handleSendJarvisMessage}
            onToggleTaskComplete={handleToggleComplete}
            onHighlightTasks={handleHighlightFromChat}
            onClearHistory={handleClearChat}
          />
        </div>
      </main>

      {/* Mobile Minimal Bottom Navigation */}
      <nav
        aria-label="Navegação principal mobile"
        className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-2 border-t border-[rgba(255,255,255,0.08)] bg-[rgba(3,3,3,0.92)] backdrop-blur-lg lg:hidden"
      >
        <button
          type="button"
          onClick={() => setMobileTab('tasks')}
          aria-current={mobileTab === 'tasks' ? 'page' : undefined}
          className={`flex items-center justify-center gap-2 py-3.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer ${
            mobileTab === 'tasks' ? 'text-[#FFFFFF]' : 'text-[#71717A]'
          }`}
        >
          <CheckSquare
            className={`h-4 w-4 ${mobileTab === 'tasks' ? 'text-[#FF002B]' : ''}`}
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>Tarefas</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('jarvis')}
          aria-current={mobileTab === 'jarvis' ? 'page' : undefined}
          className={`flex items-center justify-center gap-2 py-3.5 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors cursor-pointer ${
            mobileTab === 'jarvis' ? 'text-[#FFFFFF]' : 'text-[#71717A]'
          }`}
        >
          <Sparkles
            className={`h-4 w-4 ${mobileTab === 'jarvis' ? 'text-[#FF002B]' : ''}`}
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <span>Jarvis</span>
        </button>
      </nav>

      {/* Overlays & Modals */}
      <CriticalHitToast events={xpEvents} criticalBanner={criticalBanner} />

      <TaskModal
        isOpen={Boolean(editingTask)}
        editingTask={editingTask}
        onClose={() => setEditingTask(null)}
        onSave={handleSaveTask}
      />

      <FocusModeOverlay
        task={focusTask}
        onClose={() => setFocusTask(null)}
        onComplete={(taskId) => handleToggleComplete(taskId)}
      />

      <CommandSearchModal
        isOpen={searchOpen}
        query={searchQuery}
        results={searchResults}
        onQueryChange={setSearchQuery}
        onClose={() => {
          setSearchOpen(false);
          setSearchQuery('');
        }}
        onSelectTask={(task) => {
          setActiveFilter('todas');
          setHighlightedTaskIds([task.id]);
          setMobileTab('tasks');
        }}
      />
    </div>
  );
}
