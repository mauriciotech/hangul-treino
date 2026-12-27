import { JAMO, SAME_SOUND, CONFUSABLE } from './data.js';
import { shuffle } from './srs.js';

const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];

export const compose = (cho, jung, jong = '') =>
  String.fromCharCode(0xac00 + (CHO.indexOf(cho) * 21 + JUNG.indexOf(jung)) * 28 + JONG.indexOf(jong));

export function decompose(syl) {
  const n = syl.charCodeAt(0) - 0xac00;
  return [CHO[Math.floor(n / 588)], JUNG[Math.floor((n % 588) / 28)], JONG[n % 28]];
}

// Som de cada consoante quando é final (batchim).
export const FINAL_SOUND = {
  ㄱ: 'k', ㅋ: 'k', ㄲ: 'k', ㄴ: 'n', ㄷ: 't', ㅅ: 't', ㅆ: 't', ㅈ: 't', ㅊ: 't', ㅌ: 't', ㅎ: 't',
  ㄹ: 'l', ㅁ: 'm', ㅂ: 'p', ㅍ: 'p', ㅇ: 'ng',
};

const byChar = Object.fromEntries(JAMO.map((j) => [j.char, j]));
export const info = (char) => byChar[char];
export const syllableOf = (char) => (byChar[char].type === 'v' ? compose('ㅇ', char) : compose(char, 'ㅏ'));
const twins = (char) => SAME_SOUND.find((g) => g.includes(char)) ?? [char];
const pick = (list, rand) => list[Math.floor(rand() * list.length)];

// Resposta + 3 erradas diferentes, priorizando as parecidas.
function choices(answer, near, all, rand) {
  const out = new Set([answer]);
  for (const x of [...shuffle(near, rand), ...shuffle(all, rand)]) {
    if (out.size === 4) break;
    out.add(x);
  }
  return shuffle([...out], rand);
}

const nearOf = (char) => [...new Set(CONFUSABLE.filter((g) => g.includes(char)).flat())].filter((c) => c !== char);
const sameType = (char) => JAMO.filter((j) => j.type === byChar[char].type && j.char !== char).map((j) => j.char);

// ㄱ (g/k), ㄷ (d/t) e ㅂ (b/p) também soam k, t, p: não podem ser alternativa "errada".
const OVERLAP = { ㅋ: 'ㄱ', ㅌ: 'ㄷ', ㅍ: 'ㅂ' };

export function buildQuestion(char, rand = Math.random, canSpeak = false) {
  const j = byChar[char];
  const near = nearOf(char);
  const all = sameType(char);
  const kinds = ['ler', 'achar', j.type === 'v' ? (j.parts ? 'montar' : 'silaba') : 'silaba'];
  if (canSpeak && twins(char).length === 1) kinds.push('ouvir');
  if (j.type === 'c' && FINAL_SOUND[char]) kinds.push('batchim');
  const kind = pick(kinds, rand);

  if (kind === 'ler') {
    const overlaps = j.rr.includes('/') ? j.rr.split('/') : [];
    const rrs = (list) => list.map((c) => byChar[c].rr).filter((r) => !overlaps.includes(r));
    return {
      kind, label: 'Que som é este?', prompt: char, answer: j.rr,
      options: choices(j.rr, rrs(near), rrs(all), rand),
    };
  }
  if (kind === 'achar') {
    const clean = (list) => list.filter((c) => c !== OVERLAP[char]);
    return { kind, label: 'Qual caractere tem este som?', prompt: j.rr, answer: char, options: choices(char, clean(near), clean(all), rand) };
  }
  if (kind === 'ouvir') {
    // Alternativas que soam igual entre si não entram juntas.
    const distinct = (list) => list.filter((c) => twins(c).length === 1);
    return {
      kind, label: 'Ouça (P repete). Qual é o caractere?', prompt: '🔊', speak: syllableOf(char), answer: char,
      options: choices(char, distinct(near), distinct(all), rand),
    };
  }
  if (kind === 'montar') {
    return {
      kind, label: 'Monte a vogal composta', prompt: j.parts.join(' + '), answer: char,
      options: choices(char, near, all, rand),
    };
  }
  if (kind === 'batchim') {
    const sound = FINAL_SOUND[char];
    return {
      kind, label: 'Como soa a consoante final?', prompt: compose('ㅇ', 'ㅏ', char), answer: sound,
      options: choices(sound, [], ['k', 'n', 't', 'l', 'm', 'p', 'ng'], rand),
    };
  }
  // silaba: consoante + vogal (às vezes com final)
  const cho = j.type === 'c' ? char : pick(['ㄱ', 'ㄴ', 'ㅁ', 'ㅅ', 'ㅎ'], rand);
  const jung = j.type === 'v' ? char : pick(['ㅏ', 'ㅗ', 'ㅜ', 'ㅣ'], rand);
  const jong = rand() < 0.4 ? pick(['ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ'], rand) : '';
  const build = (c) => (j.type === 'c' ? compose(c, jung, jong) : compose(cho, c, jong));
  const answer = build(char);
  // ㄸ, ㅃ e ㅉ existem como inicial; todas as vogais e iniciais compõem sílaba válida.
  return {
    kind, label: 'Monte a sílaba', prompt: [cho, jung, jong].filter(Boolean).join(' + '), answer,
    options: choices(answer, near.map(build), all.map(build), rand),
  };
}
