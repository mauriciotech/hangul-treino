import { JAMO, WORDS, SAME_SOUND } from './data.js';
import { today, review, finishDay, emptyState, parseBackup, pickOrder, shuffle } from './srs.js';
import { buildQuestion, info, syllableOf } from './exercises.js';
import { STROKES } from './strokes.js';
import { judge } from './recognize.js';
import { mountain } from './mountain.js';
import { loadProfiles, storageKey, select, rename } from './profiles.js';

const PROFILES_KEY = 'hangul.profiles';
const PHASES = [
  { name: 'Revisão', seconds: 5 * 60, kind: 'revisao' },
  { name: 'Caracteres', seconds: 8 * 60, kind: 'caracteres' },
  { name: 'Leitura', seconds: 7 * 60, kind: 'leitura' },
];
const WRITING_ONLY = [{ name: 'Escrita', seconds: 10 * 60, kind: 'escrita' }];
const WRITING_SHARE = 1 / 3; // no bloco Caracteres e na revisão
const wordById = Object.fromEntries(WORDS.map((w) => [`w:${w.ko}`, w]));
const jamoIds = JAMO.map((j) => j.char);
const wordIds = Object.keys(wordById);
const app = document.querySelector('#app');

let notice = '';
let profiles = loadProfiles(localStorage.getItem(PROFILES_KEY));
let state = load();
let session = null;
let keys = {};
let atHome = false;

const profileName = () => profiles.names[profiles.current];

function load() {
  const key = storageKey(profiles.current);
  const raw = localStorage.getItem(key);
  if (!raw) return emptyState();
  try {
    return parseBackup(raw);
  } catch {
    localStorage.setItem(`${key}.corrupt-${Date.now()}`, raw);
    notice = 'O progresso salvo estava corrompido. Guardei uma cópia e comecei do zero.';
    return emptyState();
  }
}

function save() {
  try {
    localStorage.setItem(storageKey(profiles.current), JSON.stringify(state));
  } catch {
    notice = 'Não foi possível salvar o progresso neste aparelho. Exporte um backup.';
  }
}

// ---------- áudio ----------
const synth = window.speechSynthesis;
const koVoice = () => {
  const voices = synth?.getVoices().filter((v) => v.lang.replace('_', '-').startsWith('ko')) ?? [];
  return voices.find((v) => v.name.startsWith('Yuna')) ?? voices[0];
};
function speak(text) {
  const voice = koVoice();
  if (!voice) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  Object.assign(u, { voice, lang: voice.lang, rate: 0.8 });
  synth.speak(u);
}

// ---------- DOM ----------
function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  node.append(...children.filter((c) => c != null && c !== false));
  return node;
}
const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
function show(...nodes) {
  app.replaceChildren(...[notice && el('p', { className: 'notice', textContent: notice }), ...nodes].filter(Boolean));
}

// ---------- perfis ----------
function saveProfiles(next) {
  profiles = next;
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    notice = 'Não foi possível salvar o perfil neste aparelho.';
  }
}

function switchProfile(i) {
  notice = '';
  saveProfiles(select(profiles, i));
  state = load();
  home();
}

// Troca a barra de perfis por um campo de nome (nem todo navegador tem prompt()).
function renameProfile() {
  const input = el('input', { type: 'text', value: profileName(), maxLength: 20, ariaLabel: 'Nome do perfil' });
  const form = el('form', { className: 'row profiles' },
    input,
    el('button', { type: 'submit', textContent: 'Salvar' }),
    button('Cancelar', home, 'link'),
  );
  form.onsubmit = (e) => {
    e.preventDefault();
    const next = rename(profiles, profiles.current, input.value);
    notice = next ? '' : 'Nome vazio ou já usado em outro perfil.';
    if (next) saveProfiles(next);
    home();
  };
  keys = {};
  document.querySelector('.profiles').replaceWith(form);
  input.select();
}

function profileBar() {
  return el('div', { className: 'row profiles' },
    ...profiles.names.map((name, i) => {
      const b = button(name, () => switchProfile(i), i === profiles.current ? 'active' : '');
      b.ariaPressed = String(i === profiles.current);
      return b;
    }),
    button('Renomear', renameProfile, 'link'),
  );
}

// ---------- início ----------
function home() {
  flush();
  session = null;
  atHome = true;
  const day = today();
  const due = Object.values(state.items).filter((i) => i.due <= day).length;
  const grid = (type) =>
    el('div', { className: 'grid' }, ...JAMO.filter((j) => j.type === type).map((j) => {
      const b = button('', (e) => {
        speak(syllableOf(j.char));
        if (e.detail) e.currentTarget.blur(); // clique de mouse: Enter volta a começar a sessão
      }, state.items[j.char] ? `b${state.items[j.char].box}` : '');
      b.title = j.som;
      b.append(j.char, el('small', { textContent: j.rr }));
      return b;
    }));
  const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: importFile });
  const start = button('Começar a sessão de hoje (Enter)', () => startSession(), 'primary');
  const writing = button('Treinar só escrita (10 min)', () => startSession(WRITING_ONLY), 'wide');
  keys = { Enter: () => startSession(), ' ': () => startSession() };
  show(
    el('h1', { textContent: 'Treino de Hangul' }),
    profileBar(),
    mountain(state.days, state.scores, day),
    el('p', { textContent: `Itens para revisar hoje: ${due}${state.days.includes(day) ? ' · Hoje já foi ✓' : ''}` }),
    !koVoice() && el('p', { className: 'notice', textContent: 'Sem voz coreana neste aparelho: o app segue só com texto. No Mac: Ajustes → Acessibilidade → Conteúdo Falado → Voz do sistema → Gerenciar vozes → Coreano (Yuna).' }),
    start,
    writing,
    el('h2', { textContent: 'Consoantes (19)' }), grid('c'),
    el('h2', { textContent: 'Vogais (21)' }), grid('v'),
    el('p', { textContent: 'Clique para ouvir. A cor mostra a fixação: vermelho (fraco) até verde (forte).' }),
    el('h2', { textContent: 'Backup' }),
    el('div', { className: 'row' }, button('Exportar progresso', exportFile), button('Importar progresso', () => file.click()), file),
  );
}

function exportFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
  el('a', { href: url, download: `hangul-progresso-${profileName()}-${today()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importFile(event) {
  const file = event.target.files[0];
  event.target.value = ''; // permite escolher o mesmo arquivo de novo
  if (!file) return;
  try {
    const next = parseBackup(await file.text());
    if (!confirm(`Substituir o progresso de ${profileName()} (${state.days.length} dias) pelo do arquivo (${next.days.length} dias)?`)) return;
    state = next;
    notice = '';
    save();
  } catch {
    notice = 'Arquivo inválido. Seu progresso atual não mudou.';
  }
  home();
}

// ---------- sessão ----------
function startSession(phases = PHASES) {
  atHome = false;
  session = { phases, phase: -1, left: 0, queue: [], answered: 0, right: 0, current: null };
  nextPhase();
}

// A nota da escrita só é gravada ao sair da questão, para permitir corrigir o corretor.
function flush() {
  const pending = session?.pending;
  if (!pending) return;
  session.pending = null;
  grade(pending.id, pending.correct);
}

function nextPhase() {
  flush();
  const p = ++session.phase;
  if (p >= session.phases.length) return finish();
  session.left = session.phases[p].seconds;
  session.queue = fill(session.phases[p].kind);
  nextQuestion();
}

function fill(kind) {
  const day = today();
  if (kind === 'revisao') {
    const due = [...jamoIds, ...wordIds].filter((id) => state.items[id]?.due <= day);
    return pickOrder(due, state.items, day);
  }
  return pickOrder(kind === 'leitura' ? wordIds : jamoIds, state.items, day);
}

function nextQuestion() {
  if (!session) return;
  flush();
  if (session.left <= 0) return nextPhase();
  if (!session.queue.length) {
    const { kind } = session.phases[session.phase];
    if (kind === 'revisao') return nextPhase();
    session.queue = shuffle(fill(kind));
  }
  const id = session.queue.shift();
  session.current = id;
  if (wordById[id]) askWord(id);
  else if (session.phases[session.phase].kind === 'escrita' || Math.random() < WRITING_SHARE) askWriting(id);
  else askJamo(id);
}

function grade(id, correct) {
  state.items[id] = review(state.items[id], correct, today());
  session.answered++;
  if (correct) session.right++;
  else session.queue.splice(3, 0, id); // volta daqui a pouco
  save();
}

function header() {
  const { phase, left } = session;
  return el('div', { className: 'bar' },
    el('strong', { textContent: `${phase + 1}/${session.phases.length} ${session.phases[phase].name}` }),
    el('span', { id: 'clock', textContent: clock(left) }),
    el('span', {}, button('Pular bloco', nextPhase, 'link'), ' · ', button('Sair', home, 'link')),
  );
}
const clock = (s) => `${Math.floor(Math.max(s, 0) / 60)}:${String(Math.max(s, 0) % 60).padStart(2, '0')}`;

function askJamo(id) {
  const q = buildQuestion(id, Math.random, Boolean(koVoice()));
  const after = el('div');
  let done = false;
  const buttons = q.options.map((option, i) => button(option, () => answer(i)));
  const answer = (i) => {
    if (done) return;
    done = true;
    const correct = q.options[i] === q.answer;
    grade(id, correct);
    buttons.forEach((b, n) => {
      b.disabled = true;
      if (q.options[n] === q.answer) b.className = 'right';
      else if (n === i) b.className = 'wrong';
    });
    const j = info(id);
    const say = q.speak ?? (q.kind === 'batchim' ? q.prompt : q.kind === 'silaba' ? q.answer : syllableOf(id));
    speak(say);
    const next = button('Continuar (espaço)', nextQuestion, 'primary');
    const detail = q.kind === 'batchim' ? `${j.char} no final da sílaba soa "${q.answer}"` : `${j.char} (${j.rr}): ${j.som}`;
    after.append(el('p', { textContent: `${correct ? '✓ Certo' : '✗ Era ' + q.answer} — ${detail}` }), next);
    keys = { Enter: nextQuestion, ' ': nextQuestion, p: () => speak(say) };
  };
  keys = { 1: () => answer(0), 2: () => answer(1), 3: () => answer(2), 4: () => answer(3) };
  if (q.speak) keys.p = () => speak(q.speak);
  show(
    header(),
    el('div', { className: 'card' },
      el('p', { className: 'label', textContent: q.label }),
      el('div', { className: 'prompt', textContent: q.prompt }),
      q.speak && button('Ouvir de novo (P)', () => speak(q.speak)),
    ),
    el('div', { className: 'options' }, ...buttons),
    after,
  );
  if (q.speak) speak(q.speak);
}

function drawingPad(strokes, locked) {
  const size = 300;
  const canvas = el('canvas', { className: 'pad' });
  const ratio = window.devicePixelRatio || 1;
  canvas.width = canvas.height = size * ratio;
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  Object.assign(ctx, { lineWidth: 9, lineCap: 'round', lineJoin: 'round', strokeStyle: '#1D2A63' });
  const redraw = () => {
    ctx.clearRect(0, 0, size, size);
    for (const stroke of strokes) {
      ctx.beginPath();
      ctx.moveTo(...stroke[0]);
      for (const p of stroke) ctx.lineTo(...p);
      ctx.stroke();
    }
  };
  const point = (e) => {
    const box = canvas.getBoundingClientRect();
    return [((e.clientX - box.left) * size) / box.width, ((e.clientY - box.top) * size) / box.height];
  };
  let drawing = null;
  canvas.onpointerdown = (e) => {
    if (locked() || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    strokes.push((drawing = [point(e)]));
    redraw();
  };
  canvas.onpointermove = (e) => {
    if (!drawing || locked()) return;
    drawing.push(point(e));
    redraw();
  };
  canvas.onpointerup = canvas.onpointercancel = () => (drawing = null);
  return { canvas, redraw };
}

// Modelo do caractere com o número de cada traço no ponto onde ele começa.
function strokeGuide(char) {
  const NS = 'http://www.w3.org/2000/svg';
  const node = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, value] of Object.entries(attrs)) n.setAttribute(k, value);
    return n;
  };
  const svg = node('svg', { viewBox: '-0.1 -0.1 1.2 1.2', class: 'guide', role: 'img', 'aria-label': `Ordem dos traços de ${char}` });
  STROKES[char].forEach((stroke, i) => {
    svg.append(node('polyline', { points: stroke.map((p) => p.join(',')).join(' ') }));
    const [x, y] = stroke[0];
    svg.append(node('circle', { cx: x, cy: y, r: 0.055 }));
    const label = node('text', { x, y: y + 0.026 });
    label.textContent = i + 1;
    svg.append(label);
  });
  return svg;
}

function askWriting(id) {
  const j = info(id);
  const kind = j.type === 'c' ? 'consoante' : 'vogal';
  const audible = Boolean(koVoice());
  // Sons iguais (ㅐ/ㅔ…) ou aparelho sem voz: só o áudio não diz o que desenhar.
  const showNow = !audible || SAME_SOUND.some((g) => g.includes(id));
  const strokes = [];
  let done = false;
  const pad = drawingPad(strokes, () => done);
  const hint = el('p', { className: 'hint' });
  const after = el('div');
  const play = () => speak(syllableOf(id));
  const showHint = () => (hint.textContent = `${j.rr} — ${j.som}`);
  const undo = () => {
    if (done) return;
    strokes.pop();
    pad.redraw();
  };
  const clear = () => {
    if (done) return;
    strokes.length = 0;
    pad.redraw();
  };
  const verdict = (correct, looksLike) => {
    const seen = !correct && looksLike && looksLike !== id ? ` Seu desenho parece ${looksLike}.` : '';
    after.replaceChildren(
      el('p', { textContent: `${correct ? '✓ Certo' : '✗ Era ' + id}${correct ? ' — ' + id : ''} (${j.rr}).${seen}` }),
      strokeGuide(id),
      el('div', { className: 'row' },
        !correct && button('1 · Meu desenho está certo', accept),
        button('Continuar (espaço)', nextQuestion),
      ),
    );
    keys = { Enter: nextQuestion, ' ': nextQuestion, p: play, ...(correct ? {} : { 1: accept }) };
  };
  const accept = () => {
    session.pending = { id, correct: true };
    verdict(true);
  };
  const check = () => {
    if (done || !strokes.length) return;
    done = true;
    const result = judge(strokes, id);
    session.pending = { id, correct: result.correct };
    controls.remove();
    showHint();
    play();
    verdict(result.correct, result.looksLike);
  };
  const controls = el('div', { className: 'row' },
    button('Dica (D)', showHint),
    button('Desfazer (⌫)', undo),
    button('Limpar', clear),
    button('Conferir (espaço)', check),
  );
  keys = { Enter: check, ' ': check, d: showHint, p: play, Backspace: undo };
  show(
    header(),
    el('div', { className: 'card' },
      el('p', { className: 'label', textContent: `Desenhe a ${kind} que você ouvir` }),
      audible && button('Ouvir (P)', play),
      hint,
      pad.canvas,
      controls,
      after,
    ),
  );
  if (showNow) showHint();
  play();
}

function askWord(id) {
  const word = wordById[id];
  const after = el('div');
  let revealed = false;
  let done = false;
  const mark = (correct) => {
    if (done) return;
    done = true;
    grade(id, correct);
    nextQuestion();
  };
  const reveal = () => {
    if (revealed) return;
    revealed = true;
    revealButton.remove();
    speak(word.ko);
    after.append(
      el('p', { textContent: `${word.rr} — ${word.pt}` }),
      el('div', { className: 'row' },
        button('1 · Acertei', () => mark(true)),
        button('2 · Errei', () => mark(false)),
        button('Ouvir (P)', () => speak(word.ko)),
      ),
    );
    keys = { 1: () => mark(true), 2: () => mark(false), p: () => speak(word.ko) };
  };
  const revealButton = button('Revelar (espaço)', reveal, 'primary');
  keys = { Enter: reveal, ' ': reveal };
  show(
    header(),
    el('div', { className: 'card' },
      el('p', { className: 'label', textContent: 'Leia em voz alta, depois revele' }),
      el('div', { className: 'prompt', lang: 'ko', textContent: word.ko }),
      after,
    ),
    revealButton,
  );
}

function finish() {
  flush();
  const { answered, right } = session;
  const day = today();
  finishDay(state, day, right, answered);
  save();
  session = null;
  atHome = false;
  keys = { Enter: home, ' ': home };
  show(
    el('h1', { textContent: `Sessão concluída — ${profileName()}` }),
    el('p', { textContent: `${right} acertos em ${answered} respostas. Dias treinados: ${state.days.length}.` }),
    answered > 0 && el('p', { textContent: `Nota desta sessão: ${Math.round((100 * right) / answered)} de 100 (mínimo 0).` }),
    button('Voltar ao início', home, 'primary'),
  );
}

// O relógio só corre com a aba visível.
setInterval(() => {
  if (!session || document.hidden || session.left <= 0) return;
  session.left--;
  const node = document.querySelector('#clock');
  if (node) node.textContent = clock(session.left);
}, 1000);

document.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target instanceof HTMLInputElement) return; // digitando um nome
  const action = keys[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (!action) return;
  // Enter ou espaço num botão focado com Tab continua fazendo o papel dele.
  if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.matches('button.link, .row button, .grid button')) return;
  e.preventDefault();
  action();
});

synth?.addEventListener('voiceschanged', () => atHome && home());
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
home();
