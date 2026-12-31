export type Priority = 'CRÍTICA' | 'ALTA' | 'NORMAL';

export type Category = 'PROJ' | 'CORPO' | 'FOCO' | 'PESSOAL';

export type TaskFilter = 'todas' | 'hoje' | 'criticas' | 'concluidas';

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: Priority;
  category: Category;
  dueAt: string;
  completed: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DopamineState {
  xpToday: number;
  dailyGoalXp: number;
  totalXp: number;
  streakDays: number;
  lastCompletionDate: string | null; // YYYY-MM-DD
  lastCompletionTimestamp: number | null; // ms
  comboCount: number;
  soundEnabled: boolean;
}

export interface CompletionReward {
  baseXp: number;
  multiplier: number;
  earnedXp: number;
  isCriticalHit: boolean;
  newComboCount: number;
  newStreakDays: number;
  jarvisQuote?: string;
}

export interface FloatingXpEvent {
  id: string;
  label: string;
  isCriticalHit: boolean;
  x?: number;
  y?: number;
}

export type JarvisAction =
  | {
      type: 'add_task';
      title: string;
      description?: string;
      priority?: Priority;
      category?: Category;
      dueAt?: string;
    }
  | {
      type: 'complete_task';
      taskId: string;
    }
  | {
      type: 'reopen_task';
      taskId: string;
    }
  | {
      type: 'delete_task';
      taskId: string;
    }
  | {
      type: 'filter_tasks';
      filter: TaskFilter;
    };

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  matchedTaskIds?: string[];
  executedActions?: string[];
  engine?: 'gemini' | 'local';
  isCriticalQuote?: boolean;
}

export interface JarvisApiResponse {
  mode: 'gemini' | 'local';
  reason?: string;
  reply?: string;
  matchedTaskIds?: string[];
  actions?: JarvisAction[];
  error?: string;
}
