// Corrige o desenho comparando a forma com os 40 modelos. Ignora ordem, sentido e divisão dos traços.
import { STROKES } from './strokes.js';

const STEP = 0.025;
const ANGLE_WEIGHT = 0.2;
const LIMIT = 0.17; // distância máxima para aceitar
const MARGIN = 1.1; // folga em relação ao modelo mais próximo

function cloud(strokes) {
  const all = strokes.flat();
  if (!all.length) return [];
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const w = Math.max(...xs) - x0;
  const ht = Math.max(...ys) - y0;
  const big = Math.max(w, ht);
  if (!big) return [];
  // Formas largas ou altas demais (ㅡ, ㅣ) mantêm a proporção; as outras preenchem o quadrado.
  const stretch = Math.min(w, ht) / big > 0.18;
  const kx = stretch ? w : big;
  const ky = stretch ? ht : big;
  const norm = ([x, y]) => [(x - x0 - w / 2) / kx, (y - y0 - ht / 2) / ky];

  const points = [];
  for (const stroke of strokes) {
    const p = stroke.map(norm);
    // Reamostra a passos fixos para o tremor não distorcer o ângulo.
    const even = [p[0]];
    let carry = 0;
    for (let i = 1; i < p.length; i++) {
      const [ax, ay] = p[i - 1];
      const len = Math.hypot(p[i][0] - ax, p[i][1] - ay);
      for (let d = STEP * 2 - carry; d <= len; d += STEP * 2) even.push([ax + ((p[i][0] - ax) * d) / len, ay + ((p[i][1] - ay) * d) / len]);
      carry = (carry + len) % (STEP * 2);
    }
    even.push(p[p.length - 1]);
    for (let i = 1; i < even.length; i++) {
      const [ax, ay] = even[i - 1];
      const [bx, by] = even[i];
      const len = Math.hypot(bx - ax, by - ay);
      if (!len) continue;
      const angle = Math.atan2(by - ay, bx - ax);
      const n = Math.max(1, Math.round(len / STEP));
      for (let k = 0; k < n; k++) points.push([ax + ((bx - ax) * (k + 0.5)) / n, ay + ((by - ay) * (k + 0.5)) / n, angle]);
    }
  }
  return points;
}

function oneWay(a, b) {
  const d = a.map(([x, y, t]) => {
    let best = Infinity;
    for (const [u, w, s] of b) {
      let turn = Math.abs(t - s) % Math.PI;
      if (turn > Math.PI / 2) turn = Math.PI - turn;
      const dist = Math.hypot(x - u, y - w) + ANGLE_WEIGHT * (turn / (Math.PI / 2));
      if (dist < best) best = dist;
    }
    return best;
  });
  d.sort((p, q) => q - p);
  const mean = (l) => l.reduce((s, x) => s + x, 0) / l.length;
  // A média dos piores pontos pega um tracinho faltando ou sobrando.
  return (mean(d) + mean(d.slice(0, Math.ceil(d.length * 0.08)))) / 2;
}

const MODELS = Object.entries(STROKES).map(([char, s]) => [char, cloud(s)]);

export function judge(strokes, char) {
  const drawn = cloud(strokes);
  if (drawn.length < 8) return { correct: false, looksLike: null };
  const scores = MODELS.map(([c, m]) => [c, (oneWay(drawn, m) + oneWay(m, drawn)) / 2]).sort((a, b) => a[1] - b[1]);
  const [looksLike, best] = scores[0];
  const score = scores.find(([c]) => c === char)[1];
  const correct = score <= LIMIT && score <= best * MARGIN;
  return { correct, looksLike: best <= LIMIT ? looksLike : null };
}
