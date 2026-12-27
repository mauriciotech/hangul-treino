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

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);

export function parseBackup(text) {
  const s = JSON.parse(text);
  const ok =
    isObject(s) && s.v === 1 && isObject(s.items) &&
    Array.isArray(s.days) && s.days.every((d) => typeof d === 'string' && DAY.test(d)) &&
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
