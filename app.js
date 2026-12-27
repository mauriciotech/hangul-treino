import { JAMO, WORDS } from './data.js';
import { today, review, emptyState, parseBackup, pickOrder, shuffle } from './srs.js';
import { buildQuestion, info, syllableOf } from './exercises.js';

const KEY = 'hangul.v1';
const PHASES = [
  { name: 'Revisão', seconds: 5 * 60 },
  { name: 'Caracteres', seconds: 8 * 60 },
  { name: 'Leitura', seconds: 7 * 60 },
];
const wordById = Object.fromEntries(WORDS.map((w) => [`w:${w.ko}`, w]));
const jamoIds = JAMO.map((j) => j.char);
const wordIds = Object.keys(wordById);
const app = document.querySelector('#app');

let notice = '';
let state = load();
let session = null;
let keys = {};
let atHome = false;

function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return emptyState();
  try {
    return parseBackup(raw);
  } catch {
    localStorage.setItem(`${KEY}.corrupt-${Date.now()}`, raw);
    notice = 'O progresso salvo estava corrompido. Guardei uma cópia e comecei do zero.';
    return emptyState();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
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

// ---------- início ----------
function home() {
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
  const start = button('Começar a sessão de hoje (Enter)', startSession, 'primary');
  keys = { Enter: startSession, ' ': startSession };
  show(
    el('h1', { textContent: 'Treino de Hangul' }),
    el('p', { textContent: `Dias treinados: ${state.days.length} · Itens para revisar hoje: ${due}${state.days.includes(day) ? ' · Hoje já foi ✓' : ''}` }),
    !koVoice() && el('p', { className: 'notice', textContent: 'Sem voz coreana neste aparelho: o app segue só com texto. No Mac: Ajustes → Acessibilidade → Conteúdo Falado → Voz do sistema → Gerenciar vozes → Coreano (Yuna).' }),
    start,
    el('h2', { textContent: 'Consoantes (19)' }), grid('c'),
    el('h2', { textContent: 'Vogais (21)' }), grid('v'),
    el('p', { textContent: 'Clique para ouvir. A cor mostra a fixação: vermelho (fraco) até verde (forte).' }),
    el('h2', { textContent: 'Backup' }),
    el('div', { className: 'row' }, button('Exportar progresso', exportFile), button('Importar progresso', () => file.click()), file),
  );
}

function exportFile() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
  el('a', { href: url, download: `hangul-progresso-${today()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importFile(event) {
  const file = event.target.files[0];
  event.target.value = ''; // permite escolher o mesmo arquivo de novo
  if (!file) return;
  try {
    const next = parseBackup(await file.text());
    if (!confirm(`Substituir o progresso atual (${state.days.length} dias) pelo do arquivo (${next.days.length} dias)?`)) return;
    state = next;
    notice = '';
    save();
  } catch {
    notice = 'Arquivo inválido. Seu progresso atual não mudou.';
  }
  home();
}

// ---------- sessão ----------
function startSession() {
  atHome = false;
  session = { phase: -1, left: 0, queue: [], answered: 0, right: 0, current: null };
  nextPhase();
}

function nextPhase() {
  const p = ++session.phase;
  if (p >= PHASES.length) return finish();
  session.left = PHASES[p].seconds;
  session.queue = fill(p);
  nextQuestion();
}

function fill(phase) {
  const day = today();
  if (phase === 0) {
    const due = [...jamoIds, ...wordIds].filter((id) => state.items[id]?.due <= day);
    return pickOrder(due, state.items, day);
  }
  return pickOrder(phase === 1 ? jamoIds : wordIds, state.items, day);
}

function nextQuestion() {
  if (!session) return;
  if (session.left <= 0) return nextPhase();
  if (!session.queue.length) {
    if (session.phase === 0) return nextPhase();
    session.queue = shuffle(fill(session.phase));
  }
  const id = session.queue.shift();
  session.current = id;
  if (wordById[id]) askWord(id);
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
    el('strong', { textContent: `${phase + 1}/3 ${PHASES[phase].name}` }),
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
  const { answered, right } = session;
  const day = today();
  if (answered && !state.days.includes(day)) state.days.push(day);
  save();
  session = null;
  atHome = false;
  keys = { Enter: home, ' ': home };
  show(
    el('h1', { textContent: 'Sessão concluída' }),
    el('p', { textContent: `${right} acertos em ${answered} respostas. Dias treinados: ${state.days.length}.` }),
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
