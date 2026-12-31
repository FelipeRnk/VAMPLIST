import { Category, Priority, Task, TaskFilter } from '../types/todo';

export const PRIORITIES: Priority[] = ['CRÍTICA', 'ALTA', 'NORMAL'];

export const CATEGORIES: Category[] = ['PROJ', 'CORPO', 'FOCO', 'PESSOAL'];

export const PRIORITY_WEIGHT: Record<Priority, number> = {
  'CRÍTICA': 3,
  ALTA: 2,
  NORMAL: 1,
};

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function normalizeLegacyCategory(cat: string): Category {
  const n = normalizeText(cat);
  if (n === 'proj' || n === 'projetos' || n === 'projeto' || n === 'trabalho') {
    return 'PROJ';
  }
  if (n === 'corpo' || n === 'saude' || n === 'treino' || n === 'academia') {
    return 'CORPO';
  }
  if (n === 'foco' || n === 'rotina' || n === 'estudo') {
    return 'FOCO';
  }
  return 'PESSOAL';
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function isTaskOverdue(task: Task, now: Date = new Date()): boolean {
  if (task.completed) return false;
  const due = new Date(task.dueAt);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < now.getTime();
}

export function isTaskDueSoon(
  task: Task,
  hoursWindow = 6,
  now: Date = new Date()
): boolean {
  if (task.completed) return false;
  const due = new Date(task.dueAt);
  if (Number.isNaN(due.getTime())) return false;
  const diffMs = due.getTime() - now.getTime();
  return diffMs >= 0 && diffMs <= hoursWindow * 60 * 60 * 1000;
}

export function isTaskDueToday(task: Task, now: Date = new Date()): boolean {
  const due = new Date(task.dueAt);
  if (Number.isNaN(due.getTime())) return false;
  return isSameDay(due, now);
}

export function filterTasks(
  tasks: Task[],
  filter: TaskFilter,
  query: string,
  now: Date = new Date()
): Task[] {
  const q = normalizeText(query);

  const filtered = tasks.filter((task) => {
    if (filter === 'concluidas' && !task.completed) return false;
    if (filter === 'todas' && false) return false;
    if (filter === 'criticas' && (task.priority !== 'CRÍTICA' || task.completed)) {
      return false;
    }
    if (filter === 'hoje' && !isTaskDueToday(task, now)) return false;

    if (q) {
      const haystack = normalizeText(
        `${task.title} ${task.description ?? ''} ${task.category} ${task.priority}`
      );
      return haystack.includes(q);
    }

    return true;
  });

  return sortTasks(filtered, now);
}

export function sortTasks(tasks: Task[], now: Date = new Date()): Task[] {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    if (!a.completed && !b.completed) {
      const aOverdue = isTaskOverdue(a, now) ? 1 : 0;
      const bOverdue = isTaskOverdue(b, now) ? 1 : 0;
      if (aOverdue !== bOverdue) return bOverdue - aOverdue;

      const prioDiff = PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      if (prioDiff !== 0) return prioDiff;
    }

    const aTime = new Date(a.dueAt).getTime();
    const bTime = new Date(b.dueAt).getTime();
    if (!Number.isNaN(aTime) && !Number.isNaN(bTime) && aTime !== bTime) {
      return aTime - bTime;
    }

    return b.createdAt.localeCompare(a.createdAt);
  });
}

export interface ProgressStats {
  todayTotal: number;
  todayCompleted: number;
  todayPercent: number;
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  criticalPending: number;
}

export function computeProgressStats(
  tasks: Task[],
  now: Date = new Date()
): ProgressStats {
  const todayTasks = tasks.filter((t) => isTaskDueToday(t, now));
  const todayCompleted = todayTasks.filter((t) => t.completed).length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = tasks.length - completed;
  const overdue = tasks.filter((t) => isTaskOverdue(t, now)).length;
  const criticalPending = tasks.filter(
    (t) => !t.completed && t.priority === 'CRÍTICA'
  ).length;

  const todayPercent =
    todayTasks.length > 0
      ? Math.round((todayCompleted / todayTasks.length) * 100)
      : tasks.length > 0
        ? Math.round((completed / tasks.length) * 100)
        : 0;

  return {
    todayTotal: todayTasks.length,
    todayCompleted,
    todayPercent,
    total: tasks.length,
    completed,
    pending,
    overdue,
    criticalPending,
  };
}

export function toLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDueLabel(isoString: string, now: Date = new Date()): string {
  const due = new Date(isoString);
  if (Number.isNaN(due.getTime())) return 'SEM PRAZO';

  const pad = (n: number) => String(n).padStart(2, '0');
  const timeStr = `${pad(due.getHours())}:${pad(due.getMinutes())}`;

  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (isSameDay(due, now)) return `HOJE ${timeStr}`;
  if (isSameDay(due, tomorrow)) return `AMANHÃ ${timeStr}`;
  if (isSameDay(due, yesterday)) return `ONTEM ${timeStr}`;

  return `${pad(due.getDate())}/${pad(due.getMonth() + 1)} ${timeStr}`;
}

/**
 * Supports quick inline syntax in Raycast/Linear command input:
 * e.g. "Fechar deck !critica #proj hoje 18h"
 */
export function parseQuickTaskInput(
  raw: string,
  defaultPriority: Priority,
  defaultCategory: Category,
  now: Date = new Date()
): { title: string; priority: Priority; category: Category; dueAt: string } {
  let text = raw.trim();
  let priority = defaultPriority;
  let category = defaultCategory;
  const due = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  due.setMinutes(0, 0, 0);

  if (/\s!(?:cr[ií]tica|critico|urgente)\b/i.test(text) || /^!(?:cr[ií]tica|critico|urgente)\s+/i.test(text)) {
    priority = 'CRÍTICA';
    text = text.replace(/!(?:cr[ií]tica|critico|urgente)\b/gi, '').trim();
  } else if (/\s!alta\b/i.test(text) || /^!alta\s+/i.test(text)) {
    priority = 'ALTA';
    text = text.replace(/!alta\b/gi, '').trim();
  } else if (/\s!normal\b/i.test(text) || /^!normal\s+/i.test(text)) {
    priority = 'NORMAL';
    text = text.replace(/!normal\b/gi, '').trim();
  }

  const tagMatch = text.match(/#(proj|projeto|projetos|corpo|saude|foco|pessoal)\b/i);
  if (tagMatch) {
    category = normalizeLegacyCategory(tagMatch[1]);
    text = text.replace(tagMatch[0], '').trim();
  }

  const normalized = normalizeText(text);
  const timeMatch = normalized.match(/(?:(?:as|a)\s+)?\b(\d{1,2})(?::(\d{2})|h(\d{2})?)\b/);
  const hour = timeMatch ? Math.min(23, Number(timeMatch[1])) : 19;
  const minute = timeMatch?.[2]
    ? Math.min(59, Number(timeMatch[2]))
    : timeMatch?.[3]
      ? Math.min(59, Number(timeMatch[3]))
      : 0;

  if (/\bamanha\b/.test(normalized)) {
    due.setDate(now.getDate() + 1);
    due.setHours(hour, minute, 0, 0);
  } else if (/\bhoje\b/.test(normalized) || timeMatch) {
    due.setFullYear(now.getFullYear(), now.getMonth(), now.getDate());
    due.setHours(hour, minute, 0, 0);
    if (due.getTime() < now.getTime()) {
      due.setTime(now.getTime() + 90 * 60 * 1000);
    }
  }

  const cleanedTitle = text
    .replace(/\s+(?:hoje|amanh[ãa])(?:\s+(?:[àa]s\s+)?\d{1,2}(?::\d{2}|h\d{0,2}))?\b/gi, '')
    .replace(/\s+(?:[àa]s\s+)?\d{1,2}(?::\d{2}|h\d{0,2})\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return {
    title: cleanedTitle || text.replace(/\s{2,}/g, ' ').trim(),
    priority,
    category,
    dueAt: due.toISOString(),
  };
}

export function createSeedTasks(now: Date = new Date()): Task[] {
  const offsetHours = (h: number) => new Date(now.getTime() + h * 60 * 60 * 1000).toISOString();
  const offsetDays = (days: number, hour = 19) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  };

  return [
    {
      id: 'vamp-seed-1',
      title: 'Fechar arquitetura e deploy da entrega crítica',
      description: 'Validar build final, revisar endpoints de produção e disparar apresentação ao cliente antes do corte.',
      priority: 'CRÍTICA',
      category: 'PROJ',
      dueAt: offsetHours(2),
      completed: false,
      createdAt: offsetDays(-1, 10),
      updatedAt: offsetDays(-1, 10),
    },
    {
      id: 'vamp-seed-2',
      title: 'Revisar backlog do produto e cortar ruído',
      description: 'Remover pendências de baixo impacto e travar as 3 entregas essenciais da semana.',
      priority: 'ALTA',
      category: 'FOCO',
      dueAt: offsetHours(-2),
      completed: false,
      createdAt: offsetDays(-2, 14),
      updatedAt: offsetDays(-2, 14),
    },
    {
      id: 'vamp-seed-3',
      title: 'Treino de costas e condicionamento na academia',
      description: 'Sessão pesada de puxada + remada curvada + 15 min de zona 4.',
      priority: 'ALTA',
      category: 'CORPO',
      dueAt: offsetHours(5),
      completed: false,
      createdAt: offsetDays(-1, 8),
      updatedAt: offsetDays(-1, 8),
    },
    {
      id: 'vamp-seed-4',
      title: 'Pagar conta de internet e revisar assinaturas',
      description: 'Conferir débito automático e cancelar ferramentas não usadas.',
      priority: 'NORMAL',
      category: 'PESSOAL',
      dueAt: offsetDays(1, 18),
      completed: false,
      createdAt: offsetDays(-1, 20),
      updatedAt: offsetDays(-1, 20),
    },
  ];
}
