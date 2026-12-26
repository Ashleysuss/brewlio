// Writes the grinder and machine lists into cheat-sheet.html from gear.js.
// Run it after editing gear.js: node build-cheat-sheet.js [path to cheat-sheet.html]
const fs = require('fs');
const path = require('path');
const { LEVELS, GRINDERS, MACHINES } = require('./gear.js');

const file = process.argv[2] || path.join(__dirname, 'cheat-sheet.html');
const USE = { espresso: 'Espresso', filter: 'Filter', both: 'Both' };
const LINES = {
  grinder: { basic: 'Beats buying it ground.', starter: 'Covers most mornings.', keen: 'Where good beans start to show.', serious: "You'll start talking about burrs." },
  machine: { basic: 'Forgiving, and happy with ground coffee.', starter: 'Good coffee, not much homework.', keen: 'Learn it and it pays you back.', serious: 'Nobody left to blame but you.' }
};

const find = (x) => `${x.name} ${x.also || ''} ${x.type || ''}`.normalize('NFD').replace(/[\u0300-\u036f']/g, '').toLowerCase().trim();
const bars = (n) => `<svg class="level__bars" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.25" aria-hidden="true">${[0, 1, 2, 3].map(i => `<rect x="${3 + i * 4.7}" y="${15 - i * 3.6}" width="3.2" height="${5 + i * 3.6}" fill="${i < n ? 'currentColor' : 'none'}"/>`).join('')}</svg>`;
const item = (attrs, x, tag, notes) => `          <details class="item" ${attrs} data-find="${find(x)}">
            <summary><span class="item__name">${x.name}</span>${tag}</summary>
            <div class="item__body">
${notes.map(n => `              <p>${n}</p>`).join('\n')}
              <button type="button" class="item__pick" aria-pressed="false">This is mine</button>
            </div>
          </details>`;
const grinder = (g) => item(`data-grinder="${g.id}" data-use="${g.use}"`, g, `<span class="item__tag mono">${USE[g.use]}</span>`, [`${g.good}.`]);
const machine = (m) => item(`data-machine="${m.id}"${m.builtin ? ' data-builtin' : ''}`, m, '', [
  `<strong>Good for</strong> ${m.good[0].toLowerCase() + m.good.slice(1)}.`,
  `<strong>Gets away with</strong> ${m.away}.`,
  m.builtin ? 'It has its own grinder.' : m.basket === 'dual' ? 'Use it with ground coffee, or add a grinder.' : "You'll need a grinder, or beans ground by the roaster."
]);

const levels = (kind, list, row) => LEVELS.map((l, i) => {
  const rows = list.filter(x => x.level === l.id);
  return `        <details class="level">
          <summary>${bars(i + 1)}<span class="level__name">${l.name}</span><span class="level__count">${rows.length}</span></summary>
          <p class="level__line">${LINES[kind][l.id]}</p>
${rows.map(row).join('\n')}
        </details>`;
}).join('\n');

const blocks = {
  grinders: levels('grinder', GRINDERS, grinder),
  machines: levels('machine', MACHINES, machine)
};

let html = fs.readFileSync(file, 'utf8');
for (const [name, body] of Object.entries(blocks)) {
  const re = new RegExp(`(<!-- ${name} from gear.js -->\\n)[\\s\\S]*?(        <!-- end ${name} -->)`);
  if (!re.test(html)) throw new Error(`No ${name} markers in ${file}`);
  html = html.replace(re, (_, a, b) => `${a}${body}\n${b}`);
}
fs.writeFileSync(file, html);
console.log(`${GRINDERS.length} grinders and ${MACHINES.length} machines written`);
