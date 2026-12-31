import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCompletionReward,
  COMBO_WINDOW_MS,
  createInitialDopamineState,
  getComboMultiplier,
} from './dopamine';

test('getComboMultiplier scales cleanly at 2x and 4x streak completions', () => {
  assert.equal(getComboMultiplier(1), 1.0);
  assert.equal(getComboMultiplier(2), 1.5);
  assert.equal(getComboMultiplier(3), 1.5);
  assert.equal(getComboMultiplier(4), 2.0);
});

test('applyCompletionReward triggers Critical Hit and double XP on CRÍTICA tasks', () => {
  const now = new Date('2026-12-31T16:00:00.000Z');
  const initial = {
    ...createInitialDopamineState(),
    xpToday: 0,
    totalXp: 0,
    streakDays: 3,
    lastCompletionDate: '2026-12-30',
    lastCompletionTimestamp: null,
    comboCount: 0,
  };

  const { nextState, reward } = applyCompletionReward(initial, 'CRÍTICA', now, 0.9);
  assert.equal(reward.isCriticalHit, true);
  assert.equal(reward.earnedXp, 100); // 50 base * 1.0 combo * 2 crit
  assert.equal(nextState.streakDays, 4); // yesterday -> today increments streak
  assert.equal(nextState.comboCount, 1);
  assert.ok(reward.jarvisQuote && reward.jarvisQuote.length > 10);
});

test('applyCompletionReward stacks combo multiplier inside 10 min window and triggers 20% variable reward', () => {
  const baseTime = new Date('2026-12-31T16:00:00.000Z');
  const initial = {
    ...createInitialDopamineState(),
    xpToday: 20,
    totalXp: 20,
    lastCompletionDate: '2026-12-31',
    lastCompletionTimestamp: baseTime.getTime() - (COMBO_WINDOW_MS - 10000),
    comboCount: 1,
  };

  // randomValue 0.1 < 0.2 triggers variable reward Critical Hit
  const { nextState, reward } = applyCompletionReward(initial, 'NORMAL', baseTime, 0.1);
  assert.equal(reward.newComboCount, 2);
  assert.equal(reward.multiplier, 1.5);
  assert.equal(reward.isCriticalHit, true);
  assert.equal(reward.earnedXp, 60); // 20 * 1.5 * 2
  assert.equal(nextState.xpToday, 80);
});
