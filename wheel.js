// The Brewlio flavour wheel: eight flavours, three rings. One ring is "it's okay", three is "love it".
const FLAVOURS = [
  { id: 'citrus', name: 'Citrus', finer: ['Lemon', 'Lime', 'Orange', 'Cumquat'], match: /citrus|lemon|lime|orange(?! blossom)|cumquat|passionfruit|acidity/ },
  { id: 'berries', name: 'Berries', finer: ['Blackberry', 'Blueberry', 'Raspberry', 'Cherry'], match: /berr|blackcurrant|cherry|forest fruits/ },
  { id: 'ripe', name: 'Ripe fruit', finer: ['Peach', 'Plum', 'Mango', 'Apple'], match: /peach|plum|mango|apple|nectarine|stone ?fruit|melon|honeydew|guava|grape(?!fruit)|tropical|rambutan|lollies|juicy/ },
  { id: 'dried', name: 'Dried fruit', finer: ['Raisin', 'Prune', 'Date', 'Fig'], match: /raisin|prune|date|fig|dried|quince/ },
  { id: 'chocolate', name: 'Chocolate', finer: ['Milk chocolate', 'Dark chocolate', 'Cocoa'], match: /choc|cocoa|fudge|ganache/ },
  { id: 'nuts', name: 'Nuts', finer: ['Hazelnut', 'Almond', 'Macadamia', 'Peanut butter'], match: /nut|almond|macadamia|praline/ },
  { id: 'caramel', name: 'Caramel', finer: ['Caramel', 'Toffee', 'Honey', 'Vanilla'], match: /caramel|toffee|honey(?!dew|suckle)|vanilla|panela|sugar|marshmallow|butterscotch|smooth|easy|sweet$/ },
  { id: 'floral', name: 'Floral', finer: ['Jasmine', 'Black tea', 'Orange blossom', 'Bergamot'], match: /jasmine|tea\b|tea-like|blossom|bergamot|floral|honeysuckle|herbs/ }
];
const LEVELS_LIKED = ['Not for me', "It's okay", 'Like it', 'Love it'];
const flavoursIn = (c) => FLAVOURS.filter((f) => f.match.test(c.notes.toLowerCase())).map((f) => f.id);

let wheelCount = 0;

// Rings past what their gear can do are striped: orange if they want it, grey if not.
// opts: onChange(id, level) makes it tappable; locked shows a padlock in the middle; hint is the middle text before a tap.
function makeWheel(el, opts) {
  const uid = `w${++wheelCount}`;
  const C = 180, HUB = 46, EDGE = 145, OUT = 177, STEP = (EDGE - HUB) / 3, HALF = 22.5;
  const at = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return `${(C + r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`; };
  const cell = (r0, r1, a0, a1) => `M${at(r0, a0)}L${at(r1, a0)}A${r1} ${r1} 0 0 1 ${at(r1, a1)}L${at(r0, a1)}A${r0} ${r0} 0 0 0 ${at(r0, a0)}Z`;
  const live = Boolean(opts.onChange);
  el.classList.add('wheel');
  el.innerHTML = `<svg viewBox="0 0 360 360" ${live ? 'role="group" aria-label="Flavour wheel"' : 'role="img"'}>
    <defs>${[['goal', 'wheel__goal'], ['off', 'wheel__off']].map(([k, c]) => `<pattern id="${uid}-${k}" class="${c}" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9"/><path d="M0 2.25H9" stroke-width="4.5"/></pattern>`).join('')}</defs>
    ${FLAVOURS.map((f, i) => {
      const mid = i * 45, a0 = mid - HALF, a1 = mid + HALF;
      const under = mid > 100 && mid < 260;
      const r = under ? 166.5 : 155.5;
      const line = under ? `M${at(r, a1)}A${r} ${r} 0 0 0 ${at(r, a0)}` : `M${at(r, a0)}A${r} ${r} 0 0 1 ${at(r, a1)}`;
      return `<g class="wedge" data-f="${f.id}" ${live ? `role="slider" tabindex="0" aria-label="${f.name}" aria-valuemin="0" aria-valuemax="3"` : ''}>
        ${[1, 2, 3].map((n) => `<path class="wedge__cell" data-n="${n}" d="${cell(HUB + (n - 1) * STEP, HUB + n * STEP, a0, a1)}"/>`).join('')}
        <path class="wedge__band" d="${cell(EDGE, OUT, a0, a1)}"/>
        <path id="${uid}-${f.id}" d="${line}" fill="none"/>
        <text aria-hidden="true"><textPath href="#${uid}-${f.id}" startOffset="50%" text-anchor="middle">${f.name}</textPath></text>
      </g>`;
    }).join('')}
  </svg><div class="wheel__hub" aria-hidden="true">${opts.locked || `<span>${opts.hint || ''}</span>`}</div>`;
  const svg = el.querySelector('svg');
  const hub = el.querySelector('.wheel__hub span');
  const wedges = Object.fromEntries([...el.querySelectorAll('.wedge')].map((g) => [g.dataset.f, g]));
  let now = {};
  const api = {
    set(levels, caps = {}) {
      FLAVOURS.forEach((f) => {
        const n = levels[f.id] || 0;
        const g = wedges[f.id];
        if (now[f.id] !== undefined && now[f.id] !== n) { g.classList.remove('is-moved'); void g.getBBox(); g.classList.add('is-moved'); }
        const cap = caps[f.id] ?? 3;
        g.querySelectorAll('.wedge__cell').forEach((p) => {
          const k = Number(p.dataset.n);
          p.classList.toggle('on', k <= n && k <= cap);
          p.style.fill = k <= cap ? '' : `url(#${uid}-${k <= n ? 'goal' : 'off'})`;
        });
        if (live) { g.setAttribute('aria-valuenow', n); g.setAttribute('aria-valuetext', LEVELS_LIKED[n] + (n > cap ? ', needs better gear' : '')); }
        now[f.id] = n;
      });
      if (!live) svg.setAttribute('aria-label', opts.locked ? 'Your flavour wheel, locked' : `Your flavour wheel. ${FLAVOURS.map((f) => `${f.name}: ${LEVELS_LIKED[now[f.id]]}${now[f.id] > (caps[f.id] ?? 3) ? ', needs better gear' : ''}`).join('. ')}`);
    },
    select(id) {
      Object.entries(wedges).forEach(([k, g]) => g.classList.toggle('is-picked', k === id));
      if (hub && !id) hub.textContent = opts.hint || '';
      if (hub && id) hub.textContent = LEVELS_LIKED[now[id]];
    }
  };
  if (live) {
    svg.addEventListener('click', (e) => {
      const g = e.target.closest('.wedge');
      if (!g) return;
      const id = g.dataset.f;
      const ring = Number(e.target.dataset.n);
      // A ring sets that level, and the same ring again clears it. The name steps up one.
      opts.onChange(id, ring ? (now[id] === ring ? 0 : ring) : (now[id] + 1) % 4);
    });
    svg.addEventListener('keydown', (e) => {
      const g = e.target.closest('.wedge');
      const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (!g || !step) return;
      e.preventDefault();
      opts.onChange(g.dataset.f, Math.max(0, Math.min(3, now[g.dataset.f] + step)));
    });
  }
  return api;
}
