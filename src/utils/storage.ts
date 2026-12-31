import { ChatMessage, DopamineState, Task } from '../types/todo';
import { createInitialDopamineState } from './dopamine';
import { createSeedTasks, normalizeLegacyCategory } from './taskLogic';

const TASKS_STORAGE_KEY = 'vamp_os_tasks_v2';
const CHAT_STORAGE_KEY = 'vamp_os_jarvis_v2';
const DOPAMINE_STORAGE_KEY = 'vamp_os_dopamine_v2';

export function loadTasks(): Task[] {
  try {
    const raw = window.localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedTasks();
      saveTasks(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seed = createSeedTasks();
      saveTasks(seed);
      return seed;
    }
    return (parsed as Task[]).map((t) => ({
      ...t,
      category: normalizeLegacyCategory(t.category),
    }));
  } catch {
    return createSeedTasks();
  }
}

export function saveTasks(tasks: Task[]): void {
  try {
    window.localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadChatHistory(): ChatMessage[] {
  try {
    const raw = window.localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveChatHistory(messages: ChatMessage[]): void {
  try {
    window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-40)));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadDopamineState(): DopamineState {
  try {
    const raw = window.localStorage.getItem(DOPAMINE_STORAGE_KEY);
    if (!raw) {
      const init = createInitialDopamineState();
      saveDopamineState(init);
      return init;
    }
    const parsed = JSON.parse(raw) as Partial<DopamineState>;
    return {
      ...createInitialDopamineState(),
      ...parsed,
    };
  } catch {
    return createInitialDopamineState();
  }
}

export function saveDopamineState(state: DopamineState): void {
  try {
    window.localStorage.setItem(DOPAMINE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}
