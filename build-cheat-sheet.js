// Writes the grinder and machine lists into cheat-sheet.html from gear.js.
// Run it after editing gear.js: node build-cheat-sheet.js [path to cheat-sheet.html]
const fs = require('fs');
const path = require('path');
const { LEVELS, GRINDERS, MACHINES } = require('./gear.js');

const file = process.argv[2] || path.join(__dirname, 'cheat-sheet.html');
const USE = { espresso: 'Espresso', filter: 'Filter', both: 'Both' };
const LINES = {
  grinder: { starter: 'A big step up from buying it ground.', keen: 'Where good beans start to show.', serious: "You'll start talking about burrs." },
  machine: { starter: 'Good coffee, not much homework.', keen: 'Learn it and it pays you back.', serious: 'Nobody left to blame but you.' }
};

const grinder = (g) => `          <button type="button" class="gear" data-grinder="${g.id}" data-use="${g.use}" aria-pressed="false"><span class="gear__text"><span class="gear__name">${g.name}</span><span class="gear__note">${g.good}</span></span><span class="gear__use mono">${USE[g.use]}</span><span class="gear__box" aria-hidden="true"></span></button>`;
const machine = (m) => `          <button type="button" class="gear" data-machine="${m.id}"${m.builtin ? ' data-builtin' : ''} aria-pressed="false"><span class="gear__text"><span class="gear__name">${m.name}</span><span class="gear__note">Good for ${m.good[0].toLowerCase() + m.good.slice(1)}</span><span class="gear__note">Gets away with ${m.away}</span></span><span class="gear__box" aria-hidden="true"></span></button>`;

const group = (label, list, row) => list.length ? `          <h3 class="gear__type">${label}</h3>\n${list.map(row).join('\n')}\n` : '';
const levels = (kind, groups) => LEVELS.map(l => {
  const rows = groups(l.id);
  const n = (rows.match(/class="gear"/g) || []).length;
  return `        <details class="level">
          <summary><span class="level__text"><span class="level__name">${l.name}</span><span class="level__line">${LINES[kind][l.id]}</span></span><span class="level__count">${n}</span></summary>
${rows}        </details>`;
}).join('\n');

const blocks = {
  grinders: levels('grinder', id => ['electric', 'hand'].map(t => group(t === 'hand' ? 'Hand' : 'Electric', GRINDERS.filter(g => g.level === id && g.type === t), grinder)).join('')),
  machines: levels('machine', id => group('Needs a grinder', MACHINES.filter(m => m.level === id && !m.builtin), machine) + group('Grinder built in', MACHINES.filter(m => m.level === id && m.builtin), machine))
};

let html = fs.readFileSync(file, 'utf8');
for (const [name, body] of Object.entries(blocks)) {
  const re = new RegExp(`(<!-- ${name} from gear.js -->\\n)[\\s\\S]*?(        <!-- end ${name} -->)`);
  if (!re.test(html)) throw new Error(`No ${name} markers in ${file}`);
  html = html.replace(re, (_, a, b) => `${a}${body}\n${b}`);
}
fs.writeFileSync(file, html);
console.log(`${GRINDERS.length} grinders and ${MACHINES.length} machines written`);
