import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeProgressStats,
  createSeedTasks,
  filterTasks,
  isTaskOverdue,
  parseQuickTaskInput,
} from './taskLogic';

const FIXED_NOW = new Date('2026-12-31T15:00:00.000Z');

test('createSeedTasks returns 4 realistic tasks with critical and overdue items', () => {
  const tasks = createSeedTasks(FIXED_NOW);
  assert.equal(tasks.length, 4);
  assert.equal(tasks.some((t) => t.priority === 'CRÍTICA' && !t.completed), true);
  assert.equal(tasks.some((t) => isTaskOverdue(t, FIXED_NOW)), true);
});

test('filterTasks handles todas, hoje, criticas, concluidas, and search', () => {
  const tasks = createSeedTasks(FIXED_NOW);
  assert.equal(filterTasks(tasks, 'criticas', '', FIXED_NOW).length, 1);
  assert.equal(filterTasks(tasks, 'concluidas', '', FIXED_NOW).length, 0);
  assert.equal(filterTasks(tasks, 'todas', 'academia', FIXED_NOW).length, 1);
  assert.equal(filterTasks(tasks, 'todas', 'corpo', FIXED_NOW).length, 1);
});

test('parseQuickTaskInput extracts inline priority, mono tag, and time', () => {
  const parsed = parseQuickTaskInput(
    'Fechar deck #proj !critica hoje 18h',
    'NORMAL',
    'PESSOAL',
    FIXED_NOW
  );
  assert.equal(parsed.priority, 'CRÍTICA');
  assert.equal(parsed.category, 'PROJ');
  assert.equal(parsed.title, 'Fechar deck');
  assert.equal(new Date(parsed.dueAt).getHours(), 18);
});

test('computeProgressStats tracks pending, overdue, and critical counts accurately', () => {
  const tasks = createSeedTasks(FIXED_NOW);
  const stats = computeProgressStats(tasks, FIXED_NOW);
  assert.equal(stats.total, 4);
  assert.equal(stats.pending, 4);
  assert.equal(stats.overdue, 1);
  assert.equal(stats.criticalPending, 1);
});
