import { Category, JarvisAction, Priority, Task } from '../types/todo';
import {
  formatDueLabel,
  isTaskDueSoon,
  isTaskDueToday,
  isTaskOverdue,
  normalizeText,
  PRIORITY_WEIGHT,
  sortTasks,
} from './taskLogic';

export interface LocalJarvisResult {
  reply: string;
  matchedTaskIds: string[];
  actions: JarvisAction[];
}

const STOP_WORDS = new Set([
  'o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas',
  'de', 'do', 'da', 'dos', 'das', 'no', 'na', 'nos', 'nas',
  'em', 'por', 'para', 'pra', 'pro', 'com', 'sem', 'sobre',
  'e', 'ou', 'que', 'qual', 'quais', 'como', 'onde', 'quando',
  'eu', 'me', 'meu', 'minha', 'meus', 'minhas', 'voce', 'vc',
  'tem', 'tenho', 'esta', 'estao', 'ta', 'tao', 'foi', 'ser',
  'aquela', 'aquele', 'essa', 'esse', 'isso', 'isto', 'aqui',
  'fazer', 'tarefa', 'tarefas', 'lista', 'dia', 'tudo', 'nada',
  'agora', 'hoje', 'amanha', 'ainda', 'ja', 'mais', 'menos',
  'muito', 'muita', 'pouco', 'pode', 'preciso', 'quero', 'marca',
  'marcar', 'conclui', 'concluir', 'finaliza', 'finalizar',
  'feita', 'feito', 'pronta', 'pronto', 'completa', 'completar',
  'adiciona', 'adicionar', 'cria', 'criar', 'nova', 'novo',
  'coloca', 'colocar', 'lembra', 'lembrar', 'mostra', 'mostrar',
  'ver', 'busca', 'buscar', 'procura', 'procurar', 'cade',
]);

const CATEGORY_ALIASES: Record<Category, string[]> = {
  PROJ: ['proj', 'projeto', 'projetos', 'deploy', 'arquitetura', 'entrega', 'codigo', 'api', 'trabalho', 'cliente', 'sistema'],
  CORPO: ['corpo', 'academia', 'treino', 'treinar', 'costas', 'saude', 'cardio', 'corrida', 'medico', 'exercicio'],
  FOCO: ['foco', 'backlog', 'planejamento', 'estudo', 'revisao', 'rotina', 'prioridade', 'meta'],
  PESSOAL: ['pessoal', 'conta', 'pagar', 'internet', 'assinatura', 'fatura', 'banco', 'casa', 'familia'],
};

function tokenize(text: string): string[] {
  return normalizeText(text)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function parsePriorityFromText(raw: string): Priority | undefined {
  const n = normalizeText(raw);
  if (/(critica|critico|urgente|emergencia|maxima|imediato)/.test(n)) return 'CRÍTICA';
  if (/(alta|importante)/.test(n)) return 'ALTA';
  if (/(normal|baixa|comum)/.test(n)) return 'NORMAL';
  return undefined;
}

function parseCategoryFromText(raw: string): Category {
  const n = normalizeText(raw);
  for (const [cat, aliases] of Object.entries(CATEGORY_ALIASES) as Array<[Category, string[]]>) {
    if (aliases.some((alias) => n.includes(alias))) return cat;
  }
  return 'PESSOAL';
}

function parseDueDateFromText(raw: string, now: Date): string {
  const n = normalizeText(raw);
  const target = new Date(now);
  target.setSeconds(0, 0);

  let hour = 19;
  let minute = 0;

  const timeMatch = n.match(/(?:as|a)\s+(\d{1,2})(?::|h)(\d{2})?/);
  if (timeMatch) {
    hour = Math.min(23, Math.max(0, Number(timeMatch[1])));
    minute = timeMatch[2] ? Math.min(59, Math.max(0, Number(timeMatch[2]))) : 0;
  } else if (/(manha|cedo)/.test(n)) {
    hour = 9;
  } else if (/tarde/.test(n)) {
    hour = 15;
  } else if (/noite/.test(n)) {
    hour = 21;
  }

  if (/depois de amanha/.test(n)) {
    target.setDate(target.getDate() + 2);
  } else if (/amanha/.test(n)) {
    target.setDate(target.getDate() + 1);
  } else if (/hoje/.test(n)) {
    target.setHours(hour, minute, 0, 0);
    if (target.getTime() < now.getTime()) {
      target.setTime(now.getTime() + 90 * 60 * 1000);
    }
    return target.toISOString();
  } else {
    target.setDate(target.getDate() + 1);
  }

  target.setHours(hour, minute, 0, 0);
  return target.toISOString();
}

function extractAddTaskTitle(raw: string): string {
  let cleaned = raw
    .replace(
      /^(?:jarvis[,:\s]*)?(?:adiciona|adicionar|add|cria|criar|coloca|colocar|nova\s+tarefa[:\s]*)\s+/i,
      ''
    )
    .trim();

  cleaned = cleaned
    .replace(/\s+(?:como|com\s+prioridade|prioridade)\s+(?:cr[ií]tica|cr[ií]tico|urgente|alta|normal|baixa)\b/gi, '')
    .replace(/\s+(?:para\s+|pra\s+)?(?:depois de amanh[ãa]|amanh[ãa]|hoje)(?:\s+[àa]s\s+\d{1,2}(?::|h)\d{0,2})?\b/gi, '')
    .replace(/\s+[àa]s\s+\d{1,2}(?::|h)\d{0,2}\b/gi, '')
    .replace(/[.!?]+$/, '')
    .trim();

  if (!cleaned) return '';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

export function findMatchingTasks(query: string, tasks: Task[]): Task[] {
  const nQuery = normalizeText(query);
  const tokens = tokenize(query);

  const mentionedCategories = (Object.entries(CATEGORY_ALIASES) as Array<[Category, string[]]>)
    .filter(
      ([cat, aliases]) =>
        nQuery.includes(normalizeText(cat)) ||
        aliases.some((alias) => alias.length >= 4 && nQuery.includes(alias))
    )
    .map(([cat]) => cat);

  if (tokens.length === 0 && mentionedCategories.length === 0) return [];

  return tasks
    .map((task) => {
      let score = 0;
      const titleNorm = normalizeText(task.title);
      const haystack = normalizeText(`${task.title} ${task.description ?? ''} ${task.category}`);
      if (mentionedCategories.includes(task.category)) score += 3;
      for (const token of tokens) {
        if (titleNorm.includes(token)) score += 4;
        else if (haystack.includes(token)) score += 2;
      }
      return { task, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || PRIORITY_WEIGHT[b.task.priority] - PRIORITY_WEIGHT[a.task.priority])
    .map((x) => x.task);
}

export function generateProactiveBriefing(tasks: Task[], now: Date = new Date()): LocalJarvisResult {
  const pending = sortTasks(tasks.filter((t) => !t.completed), now);
  if (pending.length === 0) {
    return {
      reply: 'Fila zerada. Nenhum gargalo ativo no momento.',
      matchedTaskIds: [],
      actions: [],
    };
  }

  const todayPending = pending.filter((t) => isTaskDueToday(t, now));
  const critical = pending.filter((t) => t.priority === 'CRÍTICA');
  const overdue = pending.filter((t) => isTaskOverdue(t, now));
  const dueSoon = pending.filter((t) => isTaskDueSoon(t, 6, now));

  const byPriority = [...pending].sort(
    (a, b) =>
      PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority] ||
      (isTaskOverdue(b, now) ? 1 : 0) - (isTaskOverdue(a, now) ? 1 : 0) ||
      new Date(a.dueAt).getTime() - new Date(b.dueAt).getTime()
  );
  const top = byPriority[0];

  const parts: string[] = [];
  parts.push(
    `${todayPending.length || pending.length} ${
      (todayPending.length || pending.length) === 1 ? 'pendência' : 'pendências'
    } hoje.${overdue.length > 0 ? ` ${overdue.length} atrasada.` : ''}${
      critical.length > 0 ? ` ${critical.length} crítica perto do prazo.` : ''
    }`
  );
  parts.push(
    `Comece por "${top.title}" (${formatDueLabel(top.dueAt, now)}) para destravar o dia.`
  );

  const selected = Array.from(new Set([top, ...critical, ...overdue, ...dueSoon])).slice(0, 3);
  return {
    reply: parts.join(' '),
    matchedTaskIds: selected.map((t) => t.id),
    actions: [],
  };
}

export function runLocalJarvis(
  message: string,
  tasks: Task[],
  now: Date = new Date()
): LocalJarvisResult {
  const trimmed = message.trim();
  const n = normalizeText(trimmed);

  // 1. Add task command
  if (/^(?:jarvis[,:\s]*)?(?:adiciona|adicionar|add|cria|criar|coloca|colocar|nova tarefa)\b/.test(n)) {
    const title = extractAddTaskTitle(trimmed);
    if (title.length >= 2) {
      const priority = parsePriorityFromText(trimmed) ?? 'NORMAL';
      const category = parseCategoryFromText(trimmed);
      const dueAt = parseDueDateFromText(trimmed, now);

      return {
        reply: `Adicionada: "${title}" (${priority} · ${category} · ${formatDueLabel(dueAt, now)}).`,
        matchedTaskIds: [],
        actions: [{ type: 'add_task', title, priority, category, dueAt }],
      };
    }
  }

  // 2. Complete task command
  if (/(marca|marcar|conclui|concluir|finaliza|finalizar|completa|completar|riscar|ja fiz|terminei)/.test(n)) {
    const matches = findMatchingTasks(trimmed, tasks.filter((t) => !t.completed));
    if (matches.length > 0) {
      const target = matches[0];
      return {
        reply: `Concluída: "${target.title}". Menos um gargalo na fila.`,
        matchedTaskIds: [target.id],
        actions: [{ type: 'complete_task', taskId: target.id }],
      };
    }
    return {
      reply: 'Nenhuma pendência correspondente encontrada para concluir.',
      matchedTaskIds: [],
      actions: [],
    };
  }

  // 3. Delete command
  if (/(apaga|apagar|exclui|excluir|remove|remover|deleta|deletar)/.test(n)) {
    const matches = findMatchingTasks(trimmed, tasks);
    if (matches.length > 0) {
      return {
        reply: `Removida: "${matches[0].title}".`,
        matchedTaskIds: [],
        actions: [{ type: 'delete_task', taskId: matches[0].id }],
      };
    }
  }

  // 4. Overdue
  if (/(atrasad|vencid|venceu|expirad)/.test(n)) {
    const overdue = sortTasks(tasks.filter((t) => isTaskOverdue(t, now)), now);
    if (overdue.length === 0) {
      return {
        reply: 'Zero atrasos. Tudo dentro do prazo.',
        matchedTaskIds: [],
        actions: [],
      };
    }
    return {
      reply: `${overdue.length} ${overdue.length === 1 ? 'tarefa atrasada' : 'tarefas atrasadas'}. Resolva agora:`,
      matchedTaskIds: overdue.map((t) => t.id),
      actions: [{ type: 'filter_tasks', filter: 'todas' }],
    };
  }

  // 5. Priority now
  if (/(prioridade|critica|criticas|urgente|focar|comecar|agora)/.test(n)) {
    const pending = sortTasks(tasks.filter((t) => !t.completed), now);
    if (pending.length === 0) {
      return { reply: 'Sem prioridades pendentes.', matchedTaskIds: [], actions: [] };
    }
    const critical = pending.filter((t) => t.priority === 'CRÍTICA');
    const selected = critical.length > 0 ? critical : pending.slice(0, 2);
    return {
      reply: `Prioridade agora: "${selected[0].title}" (${selected[0].priority} · ${formatDueLabel(selected[0].dueAt, now)}).`,
      matchedTaskIds: selected.map((t) => t.id),
      actions: critical.length > 0 ? [{ type: 'filter_tasks', filter: 'criticas' }] : [],
    };
  }

  // 6. Summary / Today
  if (/(resumo|status|briefing|hoje)/.test(n)) {
    return generateProactiveBriefing(tasks, now);
  }

  // 7. Keyword/context search
  const matches = findMatchingTasks(trimmed, tasks);
  if (matches.length > 0) {
    return {
      reply: `${matches.length} ${matches.length === 1 ? 'tarefa encontrada' : 'tarefas encontradas'}. Pode concluir direto abaixo:`,
      matchedTaskIds: matches.slice(0, 4).map((t) => t.id),
      actions: [],
    };
  }

  return {
    reply: 'Sem correspondência na lista. Tente "Prioridade agora", "Atrasadas" ou "adiciona treinar costas hoje às 19h como alta".',
    matchedTaskIds: [],
    actions: [],
  };
}
