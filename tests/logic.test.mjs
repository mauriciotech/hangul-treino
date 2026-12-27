import test from 'node:test';
import assert from 'node:assert/strict';
import { JAMO, WORDS, SAME_SOUND } from '../app/data.js';
import { today, addDays, review, parseBackup, pickOrder, emptyState } from '../app/srs.js';
import { compose, decompose, buildQuestion } from '../app/exercises.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

test('19 consoantes e 21 vogais, sem repetição', () => {
  assert.equal(JAMO.filter((j) => j.type === 'c').length, 19);
  assert.equal(JAMO.filter((j) => j.type === 'v').length, 21);
  assert.equal(new Set(JAMO.map((j) => j.char)).size, 40);
});

test('intervalos 1,2,4,8,16', () => {
  let item;
  let day = '2026-01-01';
  for (const gap of [1, 2, 4, 8, 16, 16]) {
    item = review(item, true, day);
    assert.equal(item.due, addDays(day, gap));
    day = item.due;
  }
  assert.equal(item.box, 5);
});

test('errado hoje reaparece amanhã, mesmo acertando depois', () => {
  let item = review({ box: 4, due: '2026-03-10' }, false, '2026-03-10');
  assert.deepEqual([item.box, item.due], [1, '2026-03-11']);
  item = review(item, true, '2026-03-10');
  assert.deepEqual([item.box, item.due], [1, '2026-03-11']);
});

test('acerto adiantado não promove', () => {
  const item = { box: 2, due: '2026-03-20' };
  assert.deepEqual(review(item, true, '2026-03-10'), item);
});

test('o dia é o local, não UTC', () => {
  assert.equal(today(new Date(2026, 0, 2, 0, 30)), '2026-01-02');
  assert.equal(today(new Date(2026, 0, 2, 23, 30)), '2026-01-02');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('backup inválido é recusado', () => {
  for (const bad of ['', 'x', '[]', '{}', '{"v":1,"items":{"ㄱ":{"box":9,"due":"x"}},"days":[]}', '{"v":1,"items":[],"days":[]}']) {
    assert.throws(() => parseBackup(bad), bad);
  }
  const good = { v: 1, items: { ㄱ: { box: 1, due: '2026-01-02' } }, days: ['2026-01-01'] };
  assert.deepEqual(parseBackup(JSON.stringify(good)), good);
  assert.deepEqual(parseBackup(JSON.stringify(emptyState())), emptyState());
});

test('ordem: vencidos fracos, depois novos, depois o resto', () => {
  const items = { a: { box: 3, due: '2026-01-01' }, b: { box: 1, due: '2026-01-01' }, c: { box: 2, due: '2026-02-01' } };
  assert.deepEqual(pickOrder(['a', 'b', 'c', 'd'], items, '2026-01-05', seeded(1)), ['b', 'a', 'd', 'c']);
});

test('compor e decompor sílabas', () => {
  assert.equal(compose('ㅎ', 'ㅏ', 'ㄴ'), '한');
  assert.equal(compose('ㅇ', 'ㅘ'), '와');
  assert.deepEqual(decompose('한'), ['ㅎ', 'ㅏ', 'ㄴ']);
});

test('sons iguais nunca são cobrados só por áudio; opções válidas', () => {
  const twins = SAME_SOUND.flat();
  const rand = seeded(7);
  for (let i = 0; i < 200; i++) {
    for (const { char } of JAMO) {
      const q = buildQuestion(char, rand, true);
      if (q.kind === 'ouvir') assert.ok(!twins.includes(char), char);
      assert.equal(new Set(q.options).size, 4, `${char} ${q.kind} ${q.options}`);
      assert.ok(q.options.includes(q.answer));
    }
  }
});

test('sem voz coreana não há questão de áudio', () => {
  const rand = seeded(3);
  for (let i = 0; i < 50; i++) assert.notEqual(buildQuestion('ㄱ', rand, false).kind, 'ouvir');
});

test('palavras: Hangul, RR e português', () => {
  assert.ok(WORDS.length >= 100, String(WORDS.length));
  assert.equal(new Set(WORDS.map((w) => w.ko)).size, WORDS.length);
  for (const w of WORDS) {
    assert.match(w.ko, /^[가-힣]+$/);
    assert.match(w.rr, /^[a-z]+$/);
    assert.ok(w.pt);
  }
});

test('nenhuma alternativa errada também estaria certa (g/k e k, d/t e t, b/p e p)', () => {
  const pairs = [['ㄱ', 'ㅋ'], ['ㄷ', 'ㅌ'], ['ㅂ', 'ㅍ']];
  const rand = seeded(11);
  for (let i = 0; i < 300; i++) {
    for (const [soft, hard] of pairs) {
      const a = buildQuestion(hard, rand, false);
      if (a.kind === 'achar') assert.ok(!a.options.includes(soft), `achar ${hard}`);
      const b = buildQuestion(soft, rand, false);
      const hardRr = { ㅋ: 'k', ㅌ: 't', ㅍ: 'p' }[hard];
      if (b.kind === 'ler') assert.ok(!b.options.includes(hardRr), `ler ${soft}`);
    }
  }
});
