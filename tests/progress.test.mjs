import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBackup, emptyState, finishDay, climb, addDays } from '../app/srs.js';

test('guarda a maior nota do dia e conta o dia uma vez', () => {
  const s = emptyState();
  finishDay(s, '2026-12-27', 14, 20);
  finishDay(s, '2026-12-27', 18, 20);
  finishDay(s, '2026-12-27', 10, 20);
  assert.deepEqual(s.days, ['2026-12-27']);
  assert.equal(s.scores['2026-12-27'], 90);
});

test('menos de 10 respostas sobe o degrau mas não dá nota; zero não conta', () => {
  const s = emptyState();
  finishDay(s, '2026-12-27', 0, 0);
  assert.deepEqual(s.days, []);
  finishDay(s, '2026-12-28', 1, 1);
  assert.deepEqual(s.days, ['2026-12-28']);
  assert.equal(s.scores?.['2026-12-28'], undefined);
});

test('subida: 15 degraus por montanha', () => {
  const days = Array.from({ length: 17 }, (_, i) => addDays('2026-01-01', i));
  assert.equal(climb([], '2026-01-01').steps.length, 0);
  assert.deepEqual([climb(days.slice(0, 15), days[14]).mountain, climb(days.slice(0, 15), days[14]).steps.length], [1, 15]);
  assert.deepEqual([climb(days, days[16]).mountain, climb(days, days[16]).steps.length], [2, 2]);
});

test('sequência de dias seguidos', () => {
  const days = ['2026-01-01', '2026-01-03', '2026-01-04'];
  assert.equal(climb(days, '2026-01-04').streak, 2);
  assert.equal(climb(days, '2026-01-05').streak, 2); // ainda dá tempo de treinar hoje
  assert.equal(climb(days, '2026-01-06').streak, 0);
});

test('backup antigo sem notas continua válido; nota inválida é recusada', () => {
  assert.ok(parseBackup('{"v":1,"items":{},"days":["2026-01-01"]}'));
  assert.throws(() => parseBackup('{"v":1,"items":{},"days":[],"scores":{"2026-01-01":"<b>"}}'));
  assert.throws(() => parseBackup('{"v":1,"items":{},"days":[],"scores":[]}'));
});
