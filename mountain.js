// Montanha no topo: um degrau por dia treinado, com a melhor nota do dia.
import { climb, STEPS_PER_MOUNTAIN } from './srs.js';

const NS = 'http://www.w3.org/2000/svg';
const [X0, Y0, W, H, BASE] = [50, 262, 33, 13, 300];

function node(tag, attrs, text) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  return n;
}

function climber(x, y) {
  const g = node('g', { class: 'climber', transform: `translate(${x} ${y})` });
  g.append(
    node('circle', { cx: 0, cy: -27, r: 5.5 }),
    node('path', { d: 'M0 -21 L-1 -11 L-7 0 M-1 -11 L5 -6 L5 0 M0 -18 L8 -14 M0 -18 L-6 -12' }),
    node('path', { d: 'M-2 -20 L-8 -18 L-7 -12 L-2 -12 Z', class: 'pack' }),
  );
  return g;
}

// Barra 0–100 com a nota de hoje (ou a mais recente).
function gauge(scores, day) {
  const last = scores[day] !== undefined ? day : Object.keys(scores).sort().pop();
  const score = scores[last];
  const label =
    last === undefined ? 'Nota: ainda sem nota'
    : `${last === day ? 'Nota de hoje' : `Última nota (${last.slice(8)}/${last.slice(5, 7)})`}: ${score} de 100`;
  const g = node('g', {});
  g.append(
    node('text', { x: 12, y: 68, class: 'sub' }, label),
    node('rect', { x: 12, y: 76, width: 200, height: 10, rx: 5, class: 'track' }),
    node('rect', { x: 12, y: 76, width: 2 * (score ?? 0), height: 10, rx: 5, class: 'fill' }),
    node('text', { x: 12, y: 99, class: 'scale' }, '0'),
    node('text', { x: 212, y: 99, class: 'scale end' }, '100'),
    node('text', { x: 12, y: 114, class: 'scale' }, 'Nota = % de acertos da melhor sessão do dia'),
  );
  return g;
}

export function mountain(days, scores = {}, day) {
  const { mountain: number, steps, streak } = climb(days, day);
  const top = Y0 - STEPS_PER_MOUNTAIN * H;
  const summit = X0 + STEPS_PER_MOUNTAIN * W;
  let path = `M0 ${BASE} L0 ${Y0} L${X0} ${Y0}`;
  for (let i = 1; i <= STEPS_PER_MOUNTAIN; i++) path += ` V${Y0 - i * H} H${X0 + i * W}`;
  path += ` L${summit + 40} ${top} L640 ${BASE} Z`;

  const svg = node('svg', {
    viewBox: '0 0 640 300', class: 'mountain', role: 'img',
    'aria-label': `Montanha ${number}: ${steps.length} de ${STEPS_PER_MOUNTAIN} degraus. Sequência de ${streak} dias.`,
  });
  svg.append(node('path', { d: path, class: 'rock' }));
  // Bandeira no cume
  svg.append(node('path', { d: `M${summit + 20} ${top} v-42`, class: 'pole' }), node('path', { d: `M${summit + 20} ${top - 42} l26 8 l-26 8 Z`, class: 'flag' }));

  steps.forEach((d, i) => {
    const x = X0 + i * W;
    const y = Y0 - (i + 1) * H;
    const date = `${d.slice(8)}/${d.slice(5, 7)}`;
    const g = node('g', {});
    g.append(
      node('title', {}, `${date}: ${scores[d] === undefined ? 'sem nota' : `nota ${scores[d]}`}`),
      node('rect', { x: x + 1, y, width: W - 2, height: 4, class: 'done' }),
      node('text', { x: x + W / 2, y: y + 17, class: 'score' }, scores[d] ?? '–'),
      node('text', { x: x + W / 2, y: y + 28, class: 'date' }, date),
    );
    svg.append(g);
  });

  const n = steps.length;
  svg.append(climber(n ? X0 + (n - 0.5) * W : X0 / 2, Y0 - n * H));
  svg.append(
    node('text', { x: 12, y: 24, class: 'title' }, `Montanha ${number} · degrau ${n} de ${STEPS_PER_MOUNTAIN}`),
    node('text', { x: 12, y: 44, class: 'sub' }, `Sequência: ${streak} ${streak === 1 ? 'dia' : 'dias'} · Total: ${days.length}`),
  );
  svg.append(gauge(scores, day));
  return svg;
}
