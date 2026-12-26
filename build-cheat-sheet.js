// Writes the grinder and machine lists into cheat-sheet.html from gear.js.
// Run it after editing gear.js: node build-cheat-sheet.js [path to cheat-sheet.html]
const fs = require('fs');
const path = require('path');
const { LEVELS, GRINDERS, MACHINES } = require('./gear.js');

const file = process.argv[2] || path.join(__dirname, 'cheat-sheet.html');
const find = (x) => `${x.name} ${x.also || ''} ${x.type || ''}`.normalize('NFD').replace(/[\u0300-\u036f']/g, '').toLowerCase().trim();
const bars = (n) => `<svg class="level__bars" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.25" aria-hidden="true">${[0, 1, 2, 3].map(i => `<rect x="${3 + i * 4.7}" y="${15 - i * 3.6}" width="3.2" height="${5 + i * 3.6}" fill="${i < n ? 'currentColor' : 'none'}"/>`).join('')}</svg>`;
const row = (attrs, x) => `          <button type="button" class="gear" ${attrs} data-find="${find(x)}" aria-pressed="false"><span class="gear__text"><span class="gear__name">${x.name}</span><span class="gear__best">Best for ${x.best}</span></span><span class="gear__box" aria-hidden="true"></span></button>`;
const grinder = (g) => row(`data-grinder="${g.id}" data-use="${g.use}"`, g);
const machine = (m) => row(`data-machine="${m.id}"${m.builtin ? ' data-builtin' : ''}`, m);

const levels = (list, make) => LEVELS.map((l, i) => {
  const rows = list.filter(x => x.level === l.id);
  return `        <details class="level">
          <summary>${bars(i + 1)}<span class="level__name">${l.name}</span><span class="level__count">${rows.length}</span></summary>
${rows.map(make).join('\n')}
        </details>`;
}).join('\n');

const blocks = {
  grinders: levels(GRINDERS, grinder),
  machines: levels(MACHINES, machine)
};

let html = fs.readFileSync(file, 'utf8');
for (const [name, body] of Object.entries(blocks)) {
  const re = new RegExp(`(<!-- ${name} from gear.js -->\\n)[\\s\\S]*?(        <!-- end ${name} -->)`);
  if (!re.test(html)) throw new Error(`No ${name} markers in ${file}`);
  html = html.replace(re, (_, a, b) => `${a}${body}\n${b}`);
}
fs.writeFileSync(file, html);
console.log(`${GRINDERS.length} grinders and ${MACHINES.length} machines written`);
