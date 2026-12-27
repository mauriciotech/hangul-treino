import test from 'node:test';
import assert from 'node:assert/strict';
import { JAMO } from '../app/data.js';
import { STROKES } from '../app/strokes.js';
import { judge } from '../app/recognize.js';

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

// Imita um desenho à mão no canvas: tamanho e proporção variados, tremor, traços em qualquer ordem e sentido.
function handDrawn(strokes, rand) {
  const sx = 220 * (0.8 + rand() * 0.4);
  const sy = 220 * (0.8 + rand() * 0.4);
  const jit = () => (rand() - 0.5) * 9;
  return strokes
    .map((s) => {
      const out = [];
      for (let i = 1; i < s.length; i++) {
        for (let k = 0; k <= 8; k++) {
          const t = k / 8;
          out.push([30 + sx * (s[i - 1][0] + (s[i][0] - s[i - 1][0]) * t) + jit(), 40 + sy * (s[i - 1][1] + (s[i][1] - s[i - 1][1]) * t) + jit()]);
        }
      }
      return rand() < 0.5 ? out.reverse() : out;
    })
    .sort(() => rand() - 0.5);
}

test('há traços para os 40 caracteres', () => {
  for (const { char } of JAMO) assert.ok(STROKES[char]?.length, char);
});

test('desenho tremido do próprio caractere é aceito', () => {
  const rand = seeded(5);
  const failed = [];
  for (let n = 0; n < 30; n++) {
    for (const { char } of JAMO) {
      const r = judge(handDrawn(STROKES[char], rand), char);
      if (!r.correct) failed.push(`${char}→${r.looksLike}`);
    }
  }
  assert.ok(failed.length <= 12, `${failed.length}/1200: ${[...new Set(failed)].join(' ')}`);
});

test('caractere parecido é recusado', () => {
  const pairs = ['ㅏㅓ', 'ㅏㅑ', 'ㅓㅕ', 'ㅗㅜ', 'ㅗㅛ', 'ㅜㅠ', 'ㅡㅣ', 'ㅐㅔ', 'ㅒㅖ', 'ㅙㅚ', 'ㅙㅞ', 'ㅘㅝ', 'ㅚㅟ', 'ㅟㅢ', 'ㅐㅏ', 'ㄱㄴ', 'ㄱㅋ', 'ㄷㄹ', 'ㄷㅌ', 'ㅁㅂ', 'ㅁㅇ', 'ㅂㅍ', 'ㅅㅈ', 'ㅈㅊ', 'ㅇㅎ', 'ㄱㄲ', 'ㅅㅆ', 'ㅈㅉ', 'ㄷㄸ', 'ㅂㅃ'];
  const rand = seeded(9);
  const accepted = [];
  for (const pair of pairs) {
    for (const [drawn, asked] of [[...pair], [...pair].reverse()]) {
      for (let n = 0; n < 10; n++) {
        if (judge(handDrawn(STROKES[drawn], rand), asked).correct) accepted.push(`${drawn}≠${asked}`);
      }
    }
  }
  assert.ok(accepted.length <= 6, `${accepted.length}/600: ${[...new Set(accepted)].join(' ')}`);
});

test('vazio, ponto e rabisco são recusados', () => {
  assert.equal(judge([], 'ㄱ').correct, false);
  assert.equal(judge([[[5, 5], [6, 6]]], 'ㄱ').correct, false);
  const rand = seeded(2);
  const scribble = [Array.from({ length: 60 }, () => [rand() * 250, rand() * 250])];
  for (const { char } of JAMO) assert.equal(judge(scribble, char).correct, false, char);
});
