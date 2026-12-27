// Repetição espaçada (caixas de Leitner). Funções puras.
export const INTERVALS = [1, 2, 4, 8, 16];
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n) => String(n).padStart(2, '0');

export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function addDays(day, n) {
  const [y, m, d] = day.split('-').map(Number);
  return today(new Date(y, m - 1, d + n, 12));
}

export function review(item, correct, day) {
  if (!correct) return { box: 1, due: addDays(day, 1), missed: day };
  // Errou hoje ou ainda não venceu: acertar agora não promove.
  if (item && (item.missed === day || item.due > day)) return item;
  const box = Math.min((item?.box ?? 0) + 1, INTERVALS.length);
  return { box, due: addDays(day, INTERVALS[box - 1]) };
}

export const emptyState = () => ({ v: 1, items: {}, days: [] });

export const STEPS_PER_MOUNTAIN = 15;
const MIN_ANSWERS = 10; // abaixo disso a porcentagem não diz nada

// Registra o fim de uma sessão: conta o dia e guarda a maior nota (% de acertos).
export function finishDay(state, day, right, answered) {
  if (!answered) return;
  if (!state.days.includes(day)) state.days.push(day);
  if (answered < MIN_ANSWERS) return;
  state.scores ??= {};
  state.scores[day] = Math.max(state.scores[day] ?? 0, Math.round((100 * right) / answered));
}

export function climb(days, day) {
  const sorted = [...new Set(days)].sort();
  const done = sorted.length;
  const mountain = Math.max(1, Math.ceil(done / STEPS_PER_MOUNTAIN));
  const trained = new Set(sorted);
  let streak = 0;
  for (let d = trained.has(day) ? day : addDays(day, -1); trained.has(d); d = addDays(d, -1)) streak++;
  return { mountain, steps: sorted.slice((mountain - 1) * STEPS_PER_MOUNTAIN), streak };
}

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

export function parseBackup(text) {
  const s = JSON.parse(text);
  const ok =
    isObject(s) && s.v === 1 && isObject(s.items) &&
    Array.isArray(s.days) && s.days.every((d) => typeof d === 'string' && DAY.test(d)) &&
    (s.scores === undefined ||
      (isObject(s.scores) && Object.entries(s.scores).every(([d, n]) => DAY.test(d) && Number.isInteger(n) && n >= 0 && n <= 100))) &&
    Object.values(s.items).every(
      (i) => isObject(i) && Number.isInteger(i.box) && i.box >= 1 && i.box <= INTERVALS.length && DAY.test(i.due),
    );
  if (!ok) throw new Error('Arquivo de progresso inválido');
  return s;
}

export function shuffle(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Vencidos (mais fracos primeiro), depois novos, depois o resto (mais fracos primeiro).
export function pickOrder(ids, items, day, rand = Math.random) {
  const rank = (id) => (!items[id] ? 1 : items[id].due <= day ? 0 : 2);
  return shuffle(ids, rand).sort((a, b) => rank(a) - rank(b) || (items[a]?.box ?? 0) - (items[b]?.box ?? 0));
}
