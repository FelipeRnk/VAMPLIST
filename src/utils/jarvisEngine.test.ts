import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedTasks } from './taskLogic';
import { generateProactiveBriefing, runLocalJarvis } from './jarvisEngine';

const FIXED_NOW = new Date('2026-12-31T15:00:00.000Z');

test('runLocalJarvis finds CORPO task when asked about academia', () => {
  const tasks = createSeedTasks(FIXED_NOW);
  const res = runLocalJarvis('e aquela tarefa de academia?', tasks, FIXED_NOW);
  assert.ok(res.matchedTaskIds.includes('vamp-seed-3'));
});

test('runLocalJarvis finds overdue task accurately', () => {
  const tasks = createSeedTasks(FIXED_NOW);
  const res = runLocalJarvis('o que tá atrasado?', tasks, FIXED_NOW);
  assert.ok(res.matchedTaskIds.includes('vamp-seed-2'));
});

test('runLocalJarvis parses natural add command for training today at 19h high priority', () => {
  const tasks = createSeedTasks(FIXED_NOW);
  const res = runLocalJarvis(
    'adiciona treinar costas hoje às 19h como alta',
    tasks,
    FIXED_NOW
  );
  assert.equal(res.actions.length, 1);
  const action = res.actions[0];
  assert.equal(action.type, 'add_task');
  if (action.type === 'add_task') {
    assert.match(action.title, /treinar costas/i);
    assert.equal(action.priority, 'ALTA');
    assert.equal(action.category, 'CORPO');
  }
});

test('runLocalJarvis parses natural complete command for pagar conta', () => {
  const tasks = createSeedTasks(FIXED_NOW);
  const res = runLocalJarvis('conclui pagar conta', tasks, FIXED_NOW);
  assert.deepEqual(res.actions[0], { type: 'complete_task', taskId: 'vamp-seed-4' });
});

test('generateProactiveBriefing highlights critical task first', () => {
  const tasks = createSeedTasks(FIXED_NOW);
  const briefing = generateProactiveBriefing(tasks, FIXED_NOW);
  assert.match(briefing.reply, /Fechar arquitetura e deploy da entrega crítica/);
});
