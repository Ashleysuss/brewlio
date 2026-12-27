// Brewlio quiz: seven questions, one per screen, then one coffee and two alternatives.
// The matching rules are in match.js, the coffees in coffees.js and the grinders and machines in gear.js.

const SUPABASE_URL = "https://opledkjivawysybvbqxe.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_FxH-YkKnC8mZD8R0hSgXEg_mgrR20K_";

let sb = null;
try {
  const ok =
    typeof SUPABASE_URL === "string" && SUPABASE_URL.startsWith("http") && SUPABASE_URL.includes("supabase.co") &&
    typeof SUPABASE_ANON_KEY === "string" && SUPABASE_ANON_KEY.length > 10;
  if (ok && window.supabase?.createClient) sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} catch (err) {
  console.warn("Supabase init failed:", err);
}

const sessionId = (() => {
  const key = "brewlio_sid";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2));
    localStorage.setItem(key, id);
  }
  return id;
})();

const nowMs = () => Date.now();
const runIdKey = "brewlio_runId";
const startKey = "brewlio_quizStartMs";
const answersKey = "brewlio_answers";
const doneKey = "brewlio_done";
const signedUpKey = "brewlio_signedUp";

let runId = sessionStorage.getItem(runIdKey);
if (!runId) {
  runId = crypto.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2));
  sessionStorage.setItem(runIdKey, runId);
}

let quizStartMs = Number(sessionStorage.getItem(startKey));
if (!quizStartMs || Number.isNaN(quizStartMs)) {
  quizStartMs = nowMs();
  sessionStorage.setItem(startKey, String(quizStartMs));
}

// The database columns keep their original values, so old and new results can be compared.
// The new detail (grinder type and level, picked gear, tang) goes in the answers and derived JSON.
const LEGACY_GRINDER = { ground: 'pre-ground', blade: 'blade', builtin: 'burr-entry', electric: 'burr-good', hand: 'burr-good' };
const LEGACY_ROAST = ['light', 'light', 'medium', 'medium-dark', 'dark'];

async function logFunnelEvent(eventType, data, overrides) {
  data = data || {};
  overrides = overrides || {};
  if (!sb) return;
  try {
    const duration = overrides.duration_ms || Math.max(0, nowMs() - quizStartMs);
    const payload = {
      submission_id: runId,
      session_id: sessionId,
      page: location.pathname,
      quiz_version: "v6-current-look",
      duration_ms: duration,
      brew: answers.brew || null,
      grinder: LEGACY_GRINDER[answers.grinder] || null,
      machine: null,
      milk: answers.milk || null,
      flavour: answers.flavour || null,
      roast_pref: null,
      skill: null,
      pain: null,
      match_roast: overrides.match_roast || null,
      match_style: overrides.match_style || null,
      match_origins: overrides.match_origins || null,
      answers: overrides.answers || (eventType === 'answer' ? { [data.question || 'unknown']: data.value || null } : null),
      derived: Object.assign({ event_type: eventType }, data)
    };
    const result = await sb.from("quiz_events").insert(payload);
    if (result.error) console.warn("Supabase funnel error:", result.error);
  } catch (err) {
    console.warn("Funnel log failed:", err);
  }
}

/* ---------- Answer icons (inline SVG, same line style as the homepage tiles) ---------- */

const svgIcon = (body) => `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="square" aria-hidden="true">${body}</svg>`;

// Ascending bars for tiered answers (grinder, machine): the first `level` of `total` bars are filled.
function tierIcon(level, total) {
  const slot = 18 / total;
  const bars = Array.from({ length: total }, (_, i) => {
    const h = 5 + (i + 1) * (13 / total);
    return `<rect x="${(3 + i * slot).toFixed(1)}" y="${(20 - h).toFixed(1)}" width="${(slot - 1.5).toFixed(1)}" height="${h.toFixed(1)}" fill="${i < level ? 'currentColor' : 'none'}"/>`;
  }).join('');
  return `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true">${bars}</svg>`;
}

const CUP = '<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/>';

const ICONS = {
  espresso: svgIcon('<path d="M4 10h12v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-4z"/><path d="M16 11.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5c-.8 1 .8 2 0 3"/><path d="M12 3.5c-.8 1 .8 2 0 3"/>'),
  manual: svgIcon('<path d="M4 5h16l-6 7h-4z"/><path d="M12 12v2"/><path d="M7 21h10l-1.2-7H8.2z"/>'),
  batch: svgIcon('<rect x="4" y="3" width="16" height="5"/><path d="M10 8v2.5h4V8"/><path d="M6.5 13h11l-1.2 8H7.7z"/>'),
  body: svgIcon('<rect x="5" y="8" width="11" height="13"/><path d="M10.5 3v10"/><path d="M7.5 3h6"/><path d="M16 11h2.5v6H16"/>'),
  other: svgIcon('<circle cx="12" cy="12" r="9"/><path d="M8 12h.01M12 12h.01M16 12h.01" stroke-width="2.6" stroke-linecap="round"/>'),
  black: svgIcon('<path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="currentColor"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16"/>'),
  sometimes: svgIcon('<path d="M4 13.5h12v.5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" fill="currentColor" stroke="none"/>' + CUP),
  always: svgIcon(CUP + '<path d="M10 12.2c-.9-.9-2.4-.2-2 .9.4 1 2 2.1 2 2.1s1.6-1.1 2-2.1c.4-1.1-1.1-1.8-2-.9z"/>'),
  fruity: svgIcon('<circle cx="8" cy="16" r="4"/><circle cx="16.5" cy="15.5" r="3.5"/><path d="M8 12c.5-4 2.5-7 6-9"/><path d="M16.5 12c0-3.5-1-6.5-2.5-9"/>'),
  clean: svgIcon('<path d="M5 19C5 10 10 5 19 4c0 9-5 15-14 15z"/><path d="M5 19l8-8"/>'),
  chocolate: svgIcon('<rect x="5" y="3" width="14" height="18"/><path d="M5 9h14"/><path d="M5 15h14"/><path d="M12 3v18"/>'),
  balanced: svgIcon('<path d="M12 4v16"/><path d="M7 20h10"/><path d="M4 7h16"/><path d="M6 7l-3 6h6z"/><path d="M18 7l-3 6h6z"/>'),
  bold: svgIcon('<path d="M12 3c-3.5 5-6 8.5-6 11.5a6 6 0 0 0 12 0C18 11.5 15.5 8 12 3z" fill="currentColor"/>'),
  builtin: svgIcon('<rect x="4" y="3" width="16" height="18"/><path d="M8 3v4h8V3"/><path d="M4 11h16"/><path d="M12 11v4"/>'),
  electric: svgIcon('<path d="M8 3h8l-1 6H9z"/><rect x="7" y="9" width="10" height="12"/><path d="M12 13v.01" stroke-width="2.6" stroke-linecap="round"/>'),
  hand: svgIcon('<rect x="8" y="7" width="8" height="14"/><path d="M12 7V4h7"/><path d="M19 4v2"/><path d="M8 14h8"/>'),
  bag: svgIcon('<path d="M7 3h10l1.5 4v14h-13V7z"/><path d="M5.5 7h13"/><rect x="9" y="11" width="6" height="5"/>'),
  blade: svgIcon('<path d="M7 3h10v10H7z"/><path d="M5 21v-5l2-3h10l2 3v5z"/><path d="M9 10l6-2"/>'),
  notSure: svgIcon('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7"/><path d="M12 17h.01" stroke-width="2.6" stroke-linecap="round"/>')
};

/* ---------- Question data ---------- */
// sub: a follow-up that shares its parent's number. It's only asked when it changes the answer.

const LEVEL_EXAMPLES = {
  espresso: {
    electric: { basic: "Sunbeam GrindFresh, De'Longhi Dedica", starter: 'Breville Smart Grinder Pro, Encore ESP', keen: 'DF54, DF64, Eureka Mignon', serious: 'Niche Zero, Timemore 078S, Mazzer Philos', filter: 'Baratza Encore, Fellow Ode, Timemore 078' },
    hand: { basic: 'Hario Skerton or Mini', starter: 'Timemore C3 ESP', keen: 'Kingrinder K6', serious: '1Zpresso J-Ultra or K-Ultra', filter: 'Timemore C2 or C3, 1Zpresso ZP6' }
  },
  filter: {
    electric: { basic: "Sunbeam GrindFresh, De'Longhi Dedica", starter: 'Baratza Encore, Fellow Opus', keen: 'Fellow Ode, Lagom Casa', serious: 'Timemore 078, Mazzer Philos' },
    hand: { basic: 'Hario Skerton or Mini', starter: 'Timemore C2 or C3, 1Zpresso Q Air', keen: 'Kingrinder K6', serious: '1Zpresso ZP6, Comandante C40' }
  }
};

const QUESTIONS = [
  {
    id: 'brew',
    when: (a) => !a.machine,
    legend: 'How do you mostly brew?',
    help: "Pods and automatic machines aren't covered yet.",
    options: [
      { value: 'espresso', title: 'Espresso machine', sub: 'You put the ground coffee in yourself', icon: ICONS.espresso },
      { value: 'manual', title: 'Pour-over or AeroPress', sub: 'V60, Chemex and similar', icon: ICONS.manual },
      { value: 'batch', title: 'Filter machine', sub: 'Moccamaster and similar', icon: ICONS.batch },
      { value: 'body', title: 'Plunger or moka pot', sub: 'The ones in every share house', icon: ICONS.body }
    ]
  },
  {
    id: 'grinder',
    when: (a) => !a.grinder_id && !findMachine(a.machine)?.builtin,
    legend: 'What type of grinder?',
    help: '',
    options: (a) => [
      { value: 'ground', title: 'None, I buy it ground', sub: 'Plenty of people do', icon: ICONS.bag },
      a.brew === 'espresso' && !a.machine && { value: 'builtin', title: 'Built into my machine', sub: 'Like the Barista Express', icon: ICONS.builtin },
      { value: 'electric', title: 'Electric grinder', sub: 'It sits on the bench', icon: ICONS.electric },
      { value: 'hand', title: 'Hand grinder', sub: 'You do the work', icon: ICONS.hand },
      { value: 'blade', title: 'Blade grinder', sub: 'Looks like a tiny blender', icon: ICONS.blade }
    ].filter(Boolean)
  },
  {
    id: 'level',
    sub: true,
    when: (a) => (a.grinder === 'electric' || a.grinder === 'hand') && !a.grinder_id,
    legend: 'How good is it?',
    help: 'The names are examples. Pick whichever sounds closest.',
    skipValue: 'unsure',
    options: (a) => {
      const eg = LEVEL_EXAMPLES[a.brew === 'espresso' ? 'espresso' : 'filter'][a.grinder];
      return [
        ...LEVELS.map((l, i) => ({ value: l.id, title: l.name, sub: eg[l.id], icon: tierIcon(i + 1, 4) })),
        a.brew === 'espresso' && { value: 'filter', title: 'Made for filter', sub: eg.filter, icon: ICONS.manual },
        { value: 'unsure', title: 'Not sure', sub: "We'll play it safe", icon: ICONS.notSure }
      ].filter(Boolean);
    }
  },
  {
    id: 'mismatch',
    sub: true,
    when: isMismatch,
    legend: 'That one is for filter',
    help: (a) => {
      const g = findGrinder(a.grinder_id);
      const m = findMachine(a.machine);
      if (g && g.espresso === 'dual') return `The ${g.name} is often too coarse for a ${m.name}. What would you like?`;
      if (a.level === 'basic' && a.grinder === 'electric') return `Basic grinders are often too coarse for a ${m.name}. What would you like?`;
      if (a.level === 'basic') return 'Basic hand grinders are too uneven for espresso. What would you like?';
      return `${g ? `The ${g.name}` : 'It'} isn't made for espresso. What would you like?`;
    },
    skipValue: 'ground',
    options: [
      { value: 'filter', title: 'A filter coffee for it', sub: 'Play to its strengths', icon: ICONS.manual },
      { value: 'ground', title: 'Espresso beans, ground for me', sub: 'The roaster does it for you', icon: ICONS.espresso }
    ]
  },
  {
    id: 'milk',
    legend: 'How do you take it?',
    help: '',
    options: [
      { value: 'black', title: 'Always black', sub: 'No milk', icon: ICONS.black },
      { value: 'sometimes', title: 'Sometimes with milk', sub: 'Depends on the morning', icon: ICONS.sometimes },
      { value: 'always', title: 'Always with milk', sub: 'Flat white, every time', icon: ICONS.always }
    ]
  },
  {
    id: 'flavour',
    legend: 'What do you want to taste?',
    help: '',
    options: [
      { value: 'chocolate', title: 'Chocolate & nuts', sub: 'Caramel, cocoa, comfort', icon: ICONS.chocolate },
      { value: 'fruity', title: 'Juicy fruit', sub: 'Berries, peach, citrus', icon: ICONS.fruity },
      { value: 'clean', title: 'Clean & tea-like', sub: 'Light, floral, delicate', icon: ICONS.clean },
      { value: 'balanced', title: 'Balanced', sub: 'Nothing too loud', icon: ICONS.balanced },
      { value: 'bold', title: 'Rich & heavy', sub: 'Dark roast, big body', icon: ICONS.bold }
    ]
  },
  {
    id: 'tang',
    legend: 'Do you like tangy coffee?',
    help: 'Tang is a ripe orange. Sour is a shot gone wrong.',
    skipValue: 'unsure',
    options: [
      { value: 'love', title: 'Love it', sub: 'The brighter the better', icon: tierIcon(3, 3) },
      { value: 'little', title: 'A little', sub: 'Enough to keep it lively', icon: tierIcon(2, 3) },
      { value: 'no', title: 'Not for me', sub: 'Smooth and mellow, thanks', icon: tierIcon(1, 3) },
      { value: 'unsure', title: 'Not sure', sub: "We'll play it safe", icon: ICONS.notSure }
    ]
  },
  {
    id: 'funk',
    legend: 'How wild can it get?',
    help: 'This is about how the beans are fermented.',
    skipValue: 'any',
    options: [
      { value: 'classic', title: 'Keep it classic', sub: 'Washed. Clean and clear', icon: tierIcon(1, 3) },
      { value: 'fruity', title: 'A bit fruity', sub: 'Natural or honey. Sweet and jammy', icon: tierIcon(2, 3) },
      { value: 'wild', title: 'Go wild', sub: 'No-air tanks, or real fruit thrown in', icon: tierIcon(3, 3) },
      { value: 'any', title: 'No idea, you choose', sub: "We'll go by your taste", icon: ICONS.notSure }
    ]
  },
  {
    id: 'problem',
    legend: "What's wrong with yours now?",
    help: 'Be honest. It changes what we pick, and how we tell you to brew it.',
    options: [
      { value: 'sour', title: 'Too sour', sub: 'It makes you wince', icon: ICONS.fruity },
      { value: 'bitter', title: 'Too bitter', sub: 'Like burnt toast', icon: ICONS.bold },
      { value: 'weak', title: 'Too weak', sub: 'Barely there', icon: ICONS.sometimes },
      { value: 'different', title: 'Never the same twice', sub: 'Great on Monday, grim on Tuesday', icon: ICONS.balanced },
      { value: 'bored', title: 'Nothing, I want something new', sub: 'Good reason', icon: ICONS.clean }
    ]
  }
];

const optionsFor = (q) => typeof q.options === 'function' ? q.options(answers) : q.options;

// A short label for an answer, for the chips and the summary card.
function labelFor(id, value) {
  const q = QUESTIONS.find(x => x.id === id);
  const opt = q && optionsFor(q).find(o => o.value === value);
  return opt ? opt.title : '';
}

/* ---------- State ---------- */

function readStoredAnswers() {
  try {
    const raw = sessionStorage.getItem(answersKey);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

let answers = readStoredAnswers();

function persistAnswers() {
  sessionStorage.setItem(answersKey, JSON.stringify(answers));
}

// The homepage links here with ?brew= already answered. The cheat sheet sends ?grinder= and ?machine=.
const linked = new URLSearchParams(location.search);
const linkedBrew = linked.get('brew');
const linkedGrinder = findGrinder(linked.get('grinder'));
const linkedMachine = findMachine(linked.get('machine'));
if (linkedGrinder || linkedMachine || QUESTIONS[0].options.some(o => o.value === linkedBrew)) {
  answers = {};
  if (linkedMachine) {
    answers.machine = linkedMachine.id;
    answers.brew = 'espresso';
    if (linkedMachine.builtin) answers.grinder = 'builtin';
  } else if (!linkedGrinder) answers.brew = linkedBrew;
  if (linkedGrinder) {
    answers.grinder_id = linkedGrinder.id;
    answers.grinder = linkedGrinder.type;
  }
  persistAnswers();
  history.replaceState(null, '', location.pathname);
}

// The gear they picked on the cheat sheet, if they did.
const pickedGear = () => [findMachine(answers.machine), findGrinder(answers.grinder_id)].filter(Boolean).map(g => g.name);

let activeQuestions = [];
let currentIndex = 0;
let hasRenderedOnce = false;

function rebuildActiveQuestions() {
  activeQuestions = QUESTIONS.filter(q => !q.when || q.when(answers));
}

function firstUnansweredIndex() {
  for (let i = 0; i < activeQuestions.length; i++) {
    if (!answers[activeQuestions[i].id]) return i;
  }
  return activeQuestions.length - 1;
}

// Follow-ups share their parent's number.
const stepTotal = () => activeQuestions.filter(q => !q.sub).length;
const stepNumber = (idx) => Math.max(1, activeQuestions.slice(0, idx + 1).filter(q => !q.sub).length);

/* ---------- DOM refs ---------- */

const quizHeader = document.getElementById('quizHeader');
const resultHeader = document.getElementById('resultHeader');
const quizView = document.getElementById('quizView');
const resultView = document.getElementById('resultView');

const backBtn = document.getElementById('backBtn');
const prevLink = document.getElementById('prevLink');
const quizCount = document.getElementById('quizCount');
const quizProgress = document.getElementById('quizProgress');
const quizChips = document.getElementById('quizChips');
const quizTitle = document.getElementById('quizTitle');
const quizHelp = document.getElementById('quizHelp');
const quizOptions = document.getElementById('quizOptions');
const skipBtn = document.getElementById('skipBtn');
const quizEl = document.querySelector('.quiz');
const quizNum = document.getElementById('quizNum');
const quizNudge = document.getElementById('quizNudge');
const buildStatus = document.getElementById('buildStatus');
const buildSetup = document.getElementById('buildSetup');
const buildMilk = document.getElementById('buildMilk');
const buildTaste = document.getElementById('buildTaste');

/* ---------- Rendering the active question ---------- */

function renderProgress() {
  const total = stepTotal();
  const step = stepNumber(currentIndex);
  quizProgress.style.setProperty('--steps', total);
  quizProgress.setAttribute('aria-label', `Question ${step} of ${total}`);
  // Keep the segments between renders so the fill can animate.
  if (quizProgress.children.length !== total) {
    quizProgress.innerHTML = '<li class="progress__seg"></li>'.repeat(total);
  }
  Array.from(quizProgress.children).forEach((seg, i) => seg.classList.toggle('is-done', i < step));
}

function nudgeFor(step, total) {
  if (step === total) return 'LAST ONE. YOUR COFFEE IS NEXT.';
  if (step === Math.ceil(total / 2)) return "HALFWAY. YOUR STYLE'S TAKING SHAPE.";
  return '';
}

function setBuildValue(el, value) {
  const next = value || '—';
  if (el.textContent === next) return;
  el.textContent = next;
  el.classList.toggle('is-empty', !value);
  const row = el.parentElement;
  row.classList.remove('is-new');
  if (value) {
    void row.offsetWidth; // restart the highlight animation
    row.classList.add('is-new');
  }
}

// The "your style so far" card beside the question; fills in as answers come in.
function renderBuild() {
  const picked = pickedGear();
  const setup = [
    !answers.machine && answers.brew && labelFor('brew', answers.brew),
    ...picked,
    !answers.grinder_id && answers.grinder && labelFor('grinder', answers.grinder)
  ].filter(Boolean).join(' · ');
  setBuildValue(buildSetup, setup);
  setBuildValue(buildMilk, answers.milk ? labelFor('milk', answers.milk) : '');
  setBuildValue(buildTaste, answers.flavour ? labelFor('flavour', answers.flavour) : '');
  const answered = activeQuestions.filter(q => !q.sub && answers[q.id]).length;
  buildStatus.textContent = `${answered} / ${stepTotal()}`;
}

/* ---------- Fitting to the screen (phones, including large-text settings) ---------- */
// Samsung Internet (and Android's font size setting) enlarge text without widening the
// page, so fixed sizes can't guarantee a fit. These measure the real layout and adapt.

// Shrink a display headline until its longest word fits on one line.
function fitText(el, minSize) {
  el.style.fontSize = '';
  let size = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth + 1 && size > (minSize || 18)) {
    size -= 2;
    el.style.fontSize = `${size}px`;
  }
}

// On phones, keep every answer and "Skip" on screen: step down until the foot fits.
const TIGHT_STEPS = ['is-tight', 'is-tighter'];
const quizFoot = document.querySelector('.quiz__foot');

function fitQuizToScreen() {
  if (quizView.hidden) return;
  quizEl.classList.remove(...TIGHT_STEPS);
  fitText(quizTitle, 22);
  if (window.matchMedia('(min-width: 960px)').matches) return;
  for (const step of TIGHT_STEPS) {
    if (quizFoot.getBoundingClientRect().bottom + window.scrollY <= window.innerHeight) return;
    quizEl.classList.add(step);
    fitText(quizTitle, 22);
  }
}

let fitTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(fitTimer);
  fitTimer = setTimeout(() => {
    fitQuizToScreen();
    if (!resultView.hidden) {
      fitText(styleTitle, 32);
      fitText(document.getElementById('bag-title'), 28);
    }
  }, 150);
});
// Web fonts change text size once loaded, so measure again then.
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitQuizToScreen);

function playEnter() {
  quizEl.classList.remove('is-entering');
  void quizEl.offsetWidth; // restart the enter animation
  quizEl.classList.add('is-entering');
}

function renderChips() {
  const chips = [];
  for (let i = 0; i < currentIndex; i++) {
    const q = activeQuestions[i];
    const value = answers[q.id];
    if (!value) continue;
    if (value === 'other' || value === 'unsure') continue;
    const label = labelFor(q.id, value);
    chips.push(`<p class="chip mono"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${label.toUpperCase()}</p>`);
  }
  quizChips.innerHTML = chips.join('');
}

function renderOptions(q) {
  quizOptions.setAttribute('role', 'radiogroup');
  quizOptions.innerHTML = optionsFor(q).map((opt) => {
    const checked = answers[q.id] === opt.value;
    return `<label class="option">
      <input type="radio" name="${q.id}" value="${opt.value}"${checked ? ' checked' : ''}>
      ${opt.icon ? `<span class="option__icon" aria-hidden="true">${opt.icon}</span>` : ''}
      <span class="option__text"><span class="option__title">${opt.title}</span>${opt.sub ? `<span class="option__sub">${opt.sub}</span>` : ''}</span>
      <span class="option__box" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="square"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
    </label>`;
  }).join('');
}

function render(idx, opts) {
  opts = opts || {};
  currentIndex = idx;
  const q = activeQuestions[idx];

  quizCount.textContent = `Q.${String(stepNumber(idx)).padStart(2, '0')} / ${String(stepTotal()).padStart(2, '0')}`;
  quizNum.textContent = String(stepNumber(idx)).padStart(2, '0');
  renderProgress();
  renderChips();
  renderBuild();

  const showPrev = idx > 0;
  prevLink.style.display = showPrev ? '' : 'none';

  const picked = pickedGear();
  const nudge = idx === 0 && picked.length ? `FOR YOUR ${picked.join(' + ').toUpperCase()}` : q.sub ? '' : nudgeFor(stepNumber(idx), stepTotal());
  quizNudge.textContent = nudge;
  quizNudge.hidden = !nudge;

  quizTitle.textContent = q.legend;
  const helpText = typeof q.help === 'function' ? q.help(answers) : q.help;
  quizHelp.textContent = helpText || '';
  quizHelp.hidden = !helpText;
  renderOptions(q);
  playEnter();
  fitQuizToScreen();

  if (hasRenderedOnce && !opts.skipFocus) {
    // Start each question at the top (on phones the last tap may have been scrolled down),
    // then move focus for screen readers without letting it scroll the page again.
    window.scrollTo(0, 0);
    quizTitle.focus({ preventScroll: true });
  }
  hasRenderedOnce = true;

  logFunnelEvent('view_question', { question_index: idx, total_questions: activeQuestions.length });
}

/* ---------- Navigation ---------- */

let advanceTimer = null;

function scheduleAdvance() {
  if (advanceTimer) clearTimeout(advanceTimer);
  advanceTimer = setTimeout(() => {
    advanceTimer = null;
    goNext();
  }, 260);
}

function goNext() {
  logFunnelEvent('nav_next', { from_index: currentIndex, to_index: currentIndex + 1, total_questions: activeQuestions.length });
  if (currentIndex >= activeQuestions.length - 1) {
    finishQuiz();
  } else {
    render(currentIndex + 1);
  }
}

// Back to where they came from: the cheat sheet if they picked their gear there.
const homeLink = () => pickedGear().length ? 'cheat-sheet.html' : 'index.html';

function goPrev() {
  if (currentIndex <= 0) {
    window.location.href = homeLink();
    return;
  }
  logFunnelEvent('nav_prev', { from_index: currentIndex, to_index: currentIndex - 1, total_questions: activeQuestions.length });
  render(currentIndex - 1);
}

backBtn.addEventListener('click', (e) => {
  e.preventDefault();
  goPrev();
});
prevLink.addEventListener('click', (e) => {
  e.preventDefault();
  goPrev();
});

quizOptions.addEventListener('change', (e) => {
  if (!e.target.matches('input[type="radio"]')) return;
  const q = activeQuestions[currentIndex];
  answers[q.id] = e.target.value;
  persistAnswers();
  logFunnelEvent('answer', { question: q.id, value: e.target.value, question_index: currentIndex, total_questions: activeQuestions.length });
  // An earlier answer can make a later one meaningless, so clear what depended on it.
  if (q.id === 'brew' && answers.brew !== 'espresso' && answers.grinder === 'builtin') delete answers.grinder;
  if (q.id === 'brew' || q.id === 'grinder') delete answers.level;
  if (q.id === 'brew' || q.id === 'grinder' || q.id === 'level') delete answers.mismatch;
  persistAnswers();
  rebuildActiveQuestions();
  renderBuild();
});

quizOptions.addEventListener('click', (e) => {
  // Only advance on an actual activation (mouse click, tap, Enter/Space) — not on
  // arrow-key navigation between radios, which changes selection without a click event.
  if (e.target && e.target.matches && e.target.matches('input[type="radio"]')) {
    scheduleAdvance();
  }
});

skipBtn.addEventListener('click', () => {
  const q = activeQuestions[currentIndex];
  if (q.skipValue) {
    answers[q.id] = q.skipValue;
    persistAnswers();
    rebuildActiveQuestions();
  }
  goNext();
});

/* ---------- Result view ---------- */

let lastResult = null;

// Turn this on only once an email service is sending the matches. Until then the box
// asks if they'd like our own beans, so we never promise an email we can't send.
const MATCH_EMAILS_ON = false;

const styleTitle = document.getElementById('styleTitle');
const styleDesc = document.getElementById('styleDesc');
const styleAdjusted = document.getElementById('styleAdjusted');
const specSetup = document.getElementById('specSetup');
const fitsList = document.getElementById('fitsList');
const bestMatch = document.getElementById('bestMatch');
const matchesList = document.getElementById('matchesList');
const matchesTitle = document.getElementById('matches-title');
const fermentList = document.getElementById('fermentList');
const conflictsSection = document.getElementById('conflictsSection');
const conflictsList = document.getElementById('conflictsList');
const conflictsCount = document.getElementById('conflictsCount');
const brewHeading = document.getElementById('brew-title');
const brewTips = document.getElementById('brewTips');
const shareBtn = document.getElementById('shareBtn');
const shareStatus = document.getElementById('shareStatus');
const notifyBox = document.getElementById('notify');
const notifyTitle = document.getElementById('notify-title');
const notifyText = document.getElementById('notifyText');
const notifyAsk = document.getElementById('notifyAsk');
const notifyInterest = document.getElementById('notifyInterest');
const notifyForm = document.getElementById('notifyForm');
const notifyStatus = document.getElementById('notifyStatus');
const notifyMonthly = document.getElementById('notifyMonthly');
const retakeLink = document.getElementById('retakeLink');

const GO_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>';

const money = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

const originOf = (c) => /^Not /.test(c.from) ? 'Not listed' : c.from;
const FIT_LABELS = { gear: 'Gear', milk: 'Milk', taste: 'Taste', ferment: 'Fermentation', now: 'Right now' };

function renderFits(fits) {
  fitsList.innerHTML = fits.map(f => `<div class="why__row"><dt>${FIT_LABELS[f.id]}</dt><dd>${f.text}</dd></div>`).join('');
}

// The best match is drawn as the bag itself.
function renderBag(c) {
  const ferment = fermentOf(c);
  bestMatch.innerHTML = `
    <article class="bag" aria-labelledby="bag-title">
      <div class="bag__fold" aria-hidden="true"></div>
      <div class="bag__body">
        <p class="bag__source mono"><span>${c.roaster}</span><span>${c.town || 'Melbourne'}</span></p>
        <div class="bag__main">
          <p class="mono tag">BEST MATCH</p>
          <h2 class="display bag__name" id="bag-title">${c.name}</h2>
          <p class="bag__notes">${c.notes}</p>
        </div>
        <dl class="bag__spec">
          <div class="bag__ferment"><dt>FERMENTATION</dt><dd>${ferment.name}<span>${ferment.text}</span></dd></div>
          <div><dt>ROAST</dt><dd>${LEVEL_WORDS[c.level]}</dd></div>
          <div><dt>PRICE</dt><dd>About ${money(c.price)}<span>for ${c.size}</span></dd></div>
          <div class="bag__from"><dt>FROM</dt><dd>${originOf(c)}</dd></div>
        </dl>
        <a class="bag__cta" href="${roasterLink(c)}" target="_blank" rel="noopener noreferrer" data-coffee="${c.id}" data-match="0">See it at ${c.roaster}${GO_ICON}</a>
      </div>
    </article>`;
}

function renderOthers(others) {
  matchesTitle.textContent = others.length === 1 ? 'One more on the shelf' : 'Two more on the shelf';
  matchesList.innerHTML = others.map(({ coffee: c, how }, i) => {
    const ferment = fermentOf(c);
    return `
    <article class="pack" aria-labelledby="pack-title-${i}">
      <div class="pack__body">
        <p class="pack__how">${how}</p>
        <h3 class="display pack__name" id="pack-title-${i}">${c.name}</h3>
        <p class="pack__notes">${c.notes}</p>
        <p class="pack__ferment"><b>${ferment.name}.</b> ${ferment.text}</p>
        <p class="pack__facts">${LEVEL_WORDS[c.level]} roast. About ${money(c.price)} for ${c.size}.</p>
      </div>
      <a class="pack__cta" href="${roasterLink(c)}" target="_blank" rel="noopener noreferrer" data-coffee="${c.id}" data-match="${i + 1}">See it at ${c.roaster}${GO_ICON}</a>
    </article>`;
  }).join('');
}

// One line for each kind of fermentation in their three coffees, blends split into their parts.
function renderFerments(coffees) {
  const partsOf = (c) => {
    const note = c.processNote || '';
    if (c.process === 'mixed') return ['washed', ...(!note || /natural/.test(note) ? ['natural'] : []), ...(/tanks/.test(note) ? ['anaerobic'] : [])];
    if (c.process === 'anaerobic' && /rest is natural/.test(note)) return ['anaerobic', 'natural'];
    return c.process === 'unknown' ? [] : [c.process];
  };
  const kinds = [...new Set(coffees.flatMap(partsOf))];
  fermentList.innerHTML = kinds.map(k => `<div><dt>${PROCESS[k][0]}</dt><dd>${PROCESS[k][1]}</dd></div>`).join('');
  fermentList.closest('details').hidden = kinds.length === 0;
}

function renderTradeOffs(list) {
  conflictsSection.hidden = list.length === 0;
  conflictsCount.textContent = list.length;
  conflictsList.innerHTML = list.map(t => `
    <li class="conflict">
      <p class="conflict__vs mono">
        <span class="conflict__side">${t.a[0]}<b>${t.a[1]}</b></span>
        <span class="conflict__x" aria-hidden="true">≠</span>
        <span class="conflict__side">${t.b[0]}<b>${t.b[1]}</b></span>
      </p>
      <div class="conflict__body">
        <h3 class="conflict__title">${t.title}</h3>
        <p class="conflict__text">${t.text}</p>
      </div>
      <p class="conflict__fix"><span class="mono">TO UNLOCK IT</span>${t.fix}</p>
    </li>`).join('');
}

resultView.addEventListener('click', (e) => {
  const link = e.target.closest('[data-coffee]');
  if (link) logFunnelEvent('roaster_click', { coffee: link.dataset.coffee, main: link.dataset.match === '0' });
});

// Tags the link, so roasters can see in their own stats that Brewlio sent someone.
function roasterLink(c) {
  const url = new URL(c.url);
  url.searchParams.set('utm_source', 'brewlio');
  url.searchParams.set('utm_medium', 'referral');
  return url.href.replace(/&/g, '&amp;');
}

function givenAnswers() {
  const given = {};
  [...QUESTIONS.map(q => q.id), 'grinder_id', 'machine'].forEach(id => { if (answers[id]) given[id] = answers[id]; });
  return given;
}

function finishQuiz(restored) {
  const result = matchCoffee(answers);
  const c = result.main;
  lastResult = result;

  styleTitle.textContent = result.style.name;
  styleDesc.textContent = result.style.line;
  styleAdjusted.hidden = !result.adjusted;
  specSetup.textContent = setupLine(answers, result.setup);

  renderFits(result.fits);
  renderBag(c);
  renderOthers(result.others);
  renderFerments([c, ...result.others.map(o => o.coffee)]);
  renderTradeOffs(result.tradeOffs);
  brewHeading.textContent = brewTitle(answers);
  brewTips.textContent = brewTip(c, answers, result.setup);

  if (isSignedUp()) showSignedUp();
  else if (!MATCH_EMAILS_ON) askInterest();
  shareStatus.textContent = '';
  shareBtn.dataset.shareUrl = `${location.origin}${location.pathname}?utm_source=share`;
  shareBtn.dataset.shareText = `My coffee style is ${result.style.name}. Brewlio matched me with ${c.name} by ${c.roaster}. What would you get?`;

  quizHeader.hidden = true;
  quizView.hidden = true;
  resultHeader.hidden = false;
  resultView.hidden = false;
  fitText(styleTitle, 32);
  fitText(document.getElementById('bag-title'), 28);
  styleTitle.setAttribute('tabindex', '-1');
  styleTitle.focus({ preventScroll: true });
  window.scrollTo(0, 0);

  // Coming back to a result isn't a new one, so don't count it twice.
  if (restored) return;
  sessionStorage.setItem(doneKey, runId);

  const given = givenAnswers();
  logFunnelEvent('complete', {
    coffee: c.id,
    others: result.others.map(o => o.coffee.id),
    style: result.style.name,
    answers_v8: given
  }, {
    duration_ms: Math.max(0, nowMs() - quizStartMs),
    match_roast: LEGACY_ROAST[c.level],
    match_style: answers.flavour || 'balanced',
    match_origins: c.from,
    answers: given
  });
}

let shareStatusTimer = null;
function setShareStatus(msg) {
  if (shareStatusTimer) clearTimeout(shareStatusTimer);
  shareStatus.textContent = msg;
  if (msg) shareStatusTimer = setTimeout(() => { shareStatus.textContent = ''; }, 8000);
}

// navigator.clipboard needs a secure context (https, or localhost) — falls back to
// the older execCommand approach so copying still works over plain http or file://.
async function copyToClipboard(text) {
  if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {}
  }
  try {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.top = '-1000px';
    document.body.appendChild(temp);
    temp.select();
    temp.setSelectionRange(0, temp.value.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(temp);
    return ok;
  } catch (e) {
    return false;
  }
}

shareBtn.addEventListener('click', async () => {
  const url = shareBtn.dataset.shareUrl;
  const text = shareBtn.dataset.shareText;

  if (navigator.share) {
    try {
      await navigator.share({ title: 'My Brewlio match', text, url });
      logFunnelEvent('share', { platform: 'native' });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return; // user closed the share sheet
      // otherwise fall through to the copy-link fallback below
    }
  }

  const copied = await copyToClipboard(url);
  if (copied) {
    setShareStatus('Link copied.');
    logFunnelEvent('share', { platform: 'copy_link' });
  } else {
    setShareStatus(`Couldn't copy automatically — here's your link: ${url}`);
    logFunnelEvent('share', { platform: 'copy_failed' });
  }
});

/* ---------- Would they like our own beans? One tap, then the email. ---------- */

const EMAIL_PROMISE = 'ONE EMAIL IF WE MAKE THEM.';
let interest = null;

// What they said they like, such as "chocolatey espresso with milk".
function theirTaste() {
  const flavour = { chocolate: 'chocolatey', fruity: 'fruity', clean: 'clean', balanced: 'balanced', bold: 'rich' }[answers.flavour];
  const pot = { espresso: 'espresso', manual: 'filter coffee', batch: 'filter coffee', body: 'plunger or moka coffee' }[answers.brew] || 'coffee';
  return [flavour, answers.milk === 'black' && 'black', pot, answers.milk === 'always' && 'with milk'].filter(Boolean).join(' ');
}

function askInterest() {
  interest = null;
  // Only says "great" when there's nothing under Trade-offs.
  notifyTitle.textContent = lastResult.tradeOffs.length ? 'This is your best match' : "You've got a great match";
  notifyText.innerHTML = `We're looking into our own roasts too, for people who like <b>${theirTaste()}</b>.`;
  notifyAsk.hidden = false;
  notifyInterest.hidden = false;
  notifyForm.hidden = true;
  document.getElementById('notifyTick').hidden = true;
}

const EMAIL_ASK = {
  yes: ['Great to hear', "Leave your email and we'll let you know if it happens. You'd get first pick.", 'Keep me posted'],
  later: ['No rush', "If you'd like a heads-up if it happens, leave your email. If not, enjoy your match.", 'Let me know']
};

notifyInterest.addEventListener('click', (e) => {
  const choice = e.target.closest('[data-interest]')?.dataset.interest;
  if (!choice) return;
  interest = choice;
  logFunnelEvent('answer', { question: 'own_beans', value: interest });
  const [title, text, button] = EMAIL_ASK[choice];
  notifyTitle.textContent = title;
  notifyText.textContent = text;
  document.getElementById('notifyBtn').textContent = button;
  notifyStatus.textContent = EMAIL_PROMISE;
  notifyAsk.hidden = true;
  notifyInterest.hidden = true;
  notifyForm.hidden = false;
  notifyTitle.setAttribute('tabindex', '-1');
  notifyTitle.style.outline = 'none';
  notifyTitle.focus({ preventScroll: true });
});

// Counts the box as seen once per result, so we can tell "missed it" from "not interested".
if (!MATCH_EMAILS_ON && 'IntersectionObserver' in window) {
  let seenRun = null;
  new IntersectionObserver((entries) => {
    if (!entries.some(e => e.isIntersecting) || seenRun === runId || notifyInterest.hidden) return;
    seenRun = runId;
    logFunnelEvent('view_question', { question: 'own_beans' });
  }, { threshold: 0.5 }).observe(notifyBox);
}

// Once they've signed up, the form goes away, so nobody can send it twice.
// A new match can be emailed each time, but the waitlist only needs them once.
function isSignedUp() {
  const saved = localStorage.getItem(signedUpKey);
  return MATCH_EMAILS_ON ? saved === runId : Boolean(saved);
}

function showSignedUp() {
  document.getElementById('notify-title').textContent = MATCH_EMAILS_ON ? "It's on its way" : "You're on the list";
  document.getElementById('notifyText').textContent = MATCH_EMAILS_ON ? 'Check your inbox for your match.' : "If we make one that suits you, you'll be the first to know.";
  notifyAsk.hidden = true;
  notifyInterest.hidden = true;
  notifyForm.hidden = true;
}

// Exactly what they agreed to, saved with their email.
function consentText() {
  const lines = ['notify-title', 'notifyText'].map(id => document.getElementById(id).textContent.trim());
  if (interest) {
    lines.unshift("We're looking into our own roasts too");
    lines.push(EMAIL_PROMISE);
  }
  if (notifyMonthly.checked) lines.push(document.getElementById('notifyTick').textContent.trim());
  return lines.join(' | ');
}

notifyForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('notify-email');
  const email = input.value.trim();
  logFunnelEvent('email_submit', interest ? { interest } : {});

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    notifyStatus.textContent = "That email doesn't look right. Check it and try again.";
    input.setAttribute('aria-invalid', 'true');
    logFunnelEvent('email_fail', { reason: 'invalid_email' });
    return;
  }
  input.removeAttribute('aria-invalid');

  const btn = notifyForm.querySelector('button[type="submit"]');
  const original = btn.textContent;
  btn.disabled = true;
  btn.textContent = 'Saving…';

  try {
    if (!sb) throw new Error('no backend configured');
    const result = await sb.from('email_signups').insert({
      email,
      session_id: sessionId,
      submission_id: runId,
      source: 'quiz_result',
      style: lastResult.style.name,
      coffee: lastResult.main.id,
      answers: givenAnswers(),
      consent_text: consentText(),
      wants_monthly: notifyMonthly.checked
    });
    // 23505 means this email is already saved, which is good news, not an error.
    const already = result.error?.code === '23505';
    if (result.error && !already) throw result.error;
    localStorage.setItem(signedUpKey, runId);
    showSignedUp();
    window.brewlioAskMore?.(document.getElementById('notify'));
    const title = document.getElementById('notify-title');
    title.setAttribute('tabindex', '-1');
    title.style.outline = 'none';
    title.focus({ preventScroll: true });
    logFunnelEvent(already ? 'email_exists' : 'email_success', {});
  } catch (err) {
    console.warn('Email signup failed:', err);
    notifyStatus.textContent = 'Something went wrong. Try again in a moment.';
    logFunnelEvent('email_fail', { reason: 'insert_failed' });
  } finally {
    btn.disabled = false;
    btn.textContent = original;
  }
});

retakeLink.addEventListener('click', () => {
  sessionStorage.removeItem(answersKey);
  sessionStorage.removeItem(doneKey);
  sessionStorage.removeItem(runIdKey);
  sessionStorage.removeItem(startKey);
});

/* ---------- Init ---------- */

// Back button or refresh after finishing: show their result again, not the last question.
const cameBack = ['back_forward', 'reload'].includes(performance.getEntriesByType('navigation')[0]?.type)
  && sessionStorage.getItem(doneKey) === runId;

rebuildActiveQuestions();
if (cameBack) {
  finishQuiz(true);
} else {
  sessionStorage.removeItem(doneKey);
  currentIndex = firstUnansweredIndex();
  render(currentIndex, { skipFocus: true });
  logFunnelEvent('start', { question_index: currentIndex, total_questions: activeQuestions.length });
}
