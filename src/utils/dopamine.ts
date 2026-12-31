import { CompletionReward, DopamineState, Priority } from '../types/todo';

export const COMBO_WINDOW_MS = 10 * 60 * 1000; // 10 min window for rapid completion combos
export const DAILY_GOAL_XP = 150;

export const BASE_XP_BY_PRIORITY: Record<Priority, number> = {
  'CRÍTICA': 50,
  ALTA: 30,
  NORMAL: 20,
};

export const CRITICAL_HIT_QUOTES = [
  'Execução cirúrgica. Você acabou de derrubar o maior gargalo do dia.',
  'Fluxo máximo atingido. Continue avançando sem ruído.',
  'Alvo eliminado com precisão. O momentum agora joga a seu favor.',
  'Impacto duplo confirmado. Menos promessa, mais execução.',
];

export function formatLocalDateKey(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function createInitialDopamineState(): DopamineState {
  return {
    xpToday: 20,
    dailyGoalXp: DAILY_GOAL_XP,
    totalXp: 240,
    streakDays: 3,
    lastCompletionDate: formatLocalDateKey(),
    lastCompletionTimestamp: null,
    comboCount: 0,
    soundEnabled: true,
  };
}

export function getComboMultiplier(comboCount: number): number {
  if (comboCount >= 4) return 2.0;
  if (comboCount >= 2) return 1.5;
  return 1.0;
}

export function computeUpdatedStreak(
  currentStreak: number,
  lastDateKey: string | null,
  now: Date = new Date()
): number {
  const todayKey = formatLocalDateKey(now);
  if (lastDateKey === todayKey) {
    return Math.max(1, currentStreak);
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = formatLocalDateKey(yesterday);

  if (lastDateKey === yesterdayKey) {
    return currentStreak + 1;
  }

  return 1;
}

export interface RewardComputationResult {
  nextState: DopamineState;
  reward: CompletionReward;
}

export function applyCompletionReward(
  prev: DopamineState,
  priority: Priority,
  now: Date = new Date(),
  randomValue: number = Math.random()
): RewardComputationResult {
  const todayKey = formatLocalDateKey(now);
  const isNewDay = prev.lastCompletionDate !== todayKey;
  const baseXpToday = isNewDay ? 0 : prev.xpToday;

  const withinCombo =
    prev.lastCompletionTimestamp !== null &&
    now.getTime() - prev.lastCompletionTimestamp <= COMBO_WINDOW_MS;

  const newComboCount = withinCombo ? prev.comboCount + 1 : 1;
  const multiplier = getComboMultiplier(newComboCount);
  const baseXp = BASE_XP_BY_PRIORITY[priority];

  // Variable reward science: 100% on CRÍTICA, ~20% chance on ALTA/NORMAL
  const isCriticalHit = priority === 'CRÍTICA' || randomValue < 0.2;
  const critBonusFactor = isCriticalHit ? 2 : 1;
  const earnedXp = Math.round(baseXp * multiplier * critBonusFactor);

  const newStreakDays = computeUpdatedStreak(
    prev.streakDays,
    prev.lastCompletionDate,
    now
  );

  const quoteIndex = Math.floor(randomValue * CRITICAL_HIT_QUOTES.length) % CRITICAL_HIT_QUOTES.length;
  const jarvisQuote = isCriticalHit ? CRITICAL_HIT_QUOTES[quoteIndex] : undefined;

  return {
    nextState: {
      ...prev,
      xpToday: baseXpToday + earnedXp,
      totalXp: prev.totalXp + earnedXp,
      streakDays: newStreakDays,
      lastCompletionDate: todayKey,
      lastCompletionTimestamp: now.getTime(),
      comboCount: newComboCount,
    },
    reward: {
      baseXp,
      multiplier,
      earnedXp,
      isCriticalHit,
      newComboCount,
      newStreakDays,
      jarvisQuote,
    },
  };
}
