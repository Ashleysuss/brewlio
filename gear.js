// The grinders and espresso machines on the cheat sheet, and what the quiz needs to know about them.
// Edit this, then run `node build-cheat-sheet.js` to update cheat-sheet.html.

// The same four levels for grinders, machines and the quiz.
// Grinders go by how good they are at their main job, not price or how many jobs they do.
// Machines: basic ones only take dual wall baskets. Then standard baskets, then a bigger café-style
// machine, then separate boilers for coffee and steam.
const LEVELS = [
  { id: 'basic', name: 'An honest start' },
  { id: 'starter', name: 'Gets the job done' },
  { id: 'keen', name: 'Properly good' },
  { id: 'serious', name: 'No going back' }
];

// use: what it's made for (espresso, filter or both).
// espresso: 'yes', 'no', 'addon' (needs an extra part) or 'dual' (only with a dual wall basket).
// ease: the lightest espresso roast that's still easy on it (0 light, 1 medium-light, 2 medium).
// best: its best use, shown on the cheat sheet.
// also: other things people type when they look for it.
// dark: how it copes with dark roasts, when that's worth saying.
const GRINDERS = [
  { id: 'dedica-grinder', level: 'basic', name: "De'Longhi Dedica grinder", type: 'electric', use: 'filter', espresso: 'dual', ease: 2, best: 'Filter' },
  { id: 'sunbeam-grindfresh', also: 'em0440', level: 'basic', name: 'Sunbeam GrindFresh', type: 'electric', use: 'filter', espresso: 'dual', ease: 2, best: 'Filter' },
  { id: 'hario-skerton', level: 'basic', name: 'Hario Skerton Pro', type: 'hand', use: 'filter', espresso: 'no', best: 'Filter' },
  { id: 'smart-grinder-pro', also: 'sage bcg820', level: 'starter', name: 'Breville Smart Grinder Pro', type: 'electric', use: 'both', espresso: 'yes', ease: 2, dark: 'Clean often', best: 'Espresso and filter' },
  { id: 'dose-control-pro', also: 'sage bcg600', level: 'starter', name: 'Breville Dose Control Pro', type: 'electric', use: 'both', espresso: 'yes', ease: 2, dark: 'Clean often', best: 'Espresso and filter' },
  { id: 'encore', level: 'starter', name: 'Baratza Encore', type: 'electric', use: 'filter', espresso: 'no', best: 'Filter' },
  { id: 'encore-esp', level: 'starter', name: 'Baratza Encore ESP', type: 'electric', use: 'both', espresso: 'yes', ease: 2, best: 'Espresso and filter' },
  { id: 'fellow-opus', level: 'starter', name: 'Fellow Opus', type: 'electric', use: 'both', espresso: 'yes', ease: 2, best: 'Filter' },
  { id: 'timemore-c2-c3', level: 'starter', name: 'Timemore C2 or C3', type: 'hand', use: 'filter', espresso: 'no', best: 'Filter' },
  { id: 'timemore-c3-esp', level: 'starter', name: 'Timemore C3 ESP', type: 'hand', use: 'both', espresso: 'yes', ease: 2, best: 'Espresso' },
  { id: 'q-air', level: 'starter', name: '1Zpresso Q Air', type: 'hand', use: 'filter', espresso: 'no', best: 'Filter' },
  { id: 'encore-esp-pro', level: 'keen', name: 'Baratza Encore ESP Pro', type: 'electric', use: 'both', espresso: 'yes', ease: 1, best: 'Espresso' },
  { id: 'df54', also: 'turin', level: 'keen', name: 'DF54', type: 'electric', use: 'both', espresso: 'yes', ease: 1, best: 'Espresso' },
  { id: 'df64', also: 'turin g-iota', level: 'keen', name: 'DF64', type: 'electric', use: 'espresso', espresso: 'yes', ease: 0, best: 'Espresso' },
  { id: 'timemore-064s', also: '64s', level: 'keen', name: 'Timemore Sculptor 064S', type: 'electric', use: 'both', espresso: 'yes', ease: 0, best: 'Espresso and filter' },
  { id: 'eureka-mignon', also: 'specialita', level: 'keen', name: 'Eureka Mignon', type: 'electric', use: 'espresso', espresso: 'yes', ease: 1, best: 'Espresso' },
  { id: 'varia-vs3', level: 'keen', name: 'Varia VS3', type: 'electric', use: 'both', espresso: 'yes', ease: 1, best: 'Espresso' },
  { id: 'baratza-sette', level: 'keen', name: 'Baratza Sette 270', type: 'electric', use: 'espresso', espresso: 'yes', ease: 1, best: 'Espresso' },
  { id: 'lagom-casa', level: 'keen', name: 'Option-O Lagom Casa', type: 'electric', use: 'both', espresso: 'yes', ease: 1, best: 'Espresso and filter' },
  { id: 'fellow-ode', also: 'gen2', level: 'keen', name: 'Fellow Ode Gen 2', type: 'electric', use: 'filter', espresso: 'no', best: 'Filter' },
  { id: 'kingrinder-k6', level: 'keen', name: 'Kingrinder K6', type: 'hand', use: 'both', espresso: 'yes', ease: 1, best: 'Espresso and filter' },
  { id: 'niche-zero', level: 'serious', name: 'Niche Zero', type: 'electric', use: 'both', espresso: 'yes', ease: 0, dark: 'Best', best: 'Medium to dark roast espresso' },
  { id: 'df83', level: 'serious', name: 'DF83', type: 'electric', use: 'espresso', espresso: 'yes', ease: 0, best: 'Espresso with milk' },
  { id: 'timemore-078s', also: '78s', level: 'serious', name: 'Timemore Sculptor 078S', type: 'electric', use: 'both', espresso: 'yes', ease: 0, best: 'Espresso' },
  { id: 'timemore-078', also: '78', level: 'serious', name: 'Timemore Sculptor 078', type: 'electric', use: 'filter', espresso: 'no', best: 'Filter' },
  { id: 'mazzer-philos', level: 'serious', name: 'Mazzer Philos', type: 'electric', use: 'both', espresso: 'yes', ease: 0, best: 'Espresso and filter' },
  { id: 'zp6', level: 'serious', name: '1Zpresso ZP6', type: 'hand', use: 'filter', espresso: 'no', dark: 'Not ideal', best: 'Light roast filter' },
  { id: 'j-ultra', level: 'serious', name: '1Zpresso J-Ultra', type: 'hand', use: 'espresso', espresso: 'yes', ease: 0, best: 'Espresso' },
  { id: 'k-ultra', level: 'serious', name: '1Zpresso K-Ultra', type: 'hand', use: 'both', espresso: 'yes', ease: 1, best: 'Espresso and filter' },
  { id: 'comandante', also: 'mk4 nitro', level: 'serious', name: 'Comandante C40', type: 'hand', use: 'filter', espresso: 'addon', ease: 1, best: 'Filter' }
];

// builtin: has its own grinder. burr: the lightest espresso roast that grinder finds easy.
// ease: the lightest roast that's easy on the machine itself.
// basket: 'dual' if it only comes with dual wall baskets, 'both' if it comes with those as well.
// temp: true if you can change the brewing temperature, false if you can't. Left out when we aren't sure.
const MACHINES = [
  { id: 'delonghi-dedica', also: 'arte ec685 ec885', level: 'basic', name: "De'Longhi Dedica", basket: 'dual', ease: 2, best: 'Ready-ground coffee' },
  { id: 'smeg-ecf', also: 'ecf01', level: 'basic', name: 'Smeg ECF02', basket: 'dual', ease: 2, best: 'Ready-ground coffee' },
  { id: 'sunbeam-mini-barista', also: 'em4300', level: 'basic', name: 'Sunbeam Mini Barista', basket: 'dual', ease: 2, best: 'Ready-ground coffee' },
  { id: 'sunbeam-compact-barista', also: 'emm2900', level: 'basic', name: 'Sunbeam Compact Barista', basket: 'dual', ease: 2, best: 'Ready-ground coffee' },
  { id: 'breville-bambino', also: 'sage bes450', level: 'starter', name: 'Breville Bambino', basket: 'both', ease: 2, best: 'Milk drinks' },
  { id: 'breville-bambino-plus', also: 'sage bes500', level: 'starter', name: 'Breville Bambino Plus', ease: 1, best: 'Milk drinks' },
  { id: 'breville-barista-express', also: 'sage bes870', level: 'starter', name: 'Breville Barista Express', builtin: true, burr: 2, ease: 1, best: 'Espresso' },
  { id: 'breville-express-impress', also: 'sage bes876', level: 'starter', name: 'Breville Barista Express Impress', builtin: true, burr: 2, ease: 1, best: 'Espresso' },
  { id: 'breville-barista-pro', also: 'sage bes878', level: 'starter', name: 'Breville Barista Pro', builtin: true, burr: 2, ease: 1, temp: true, best: 'Espresso' },
  { id: 'breville-barista-touch', also: 'sage bes880', level: 'starter', name: 'Breville Barista Touch', builtin: true, burr: 2, ease: 1, best: 'Milk drinks' },
  { id: 'breville-touch-impress', also: 'sage bes881', level: 'starter', name: 'Breville Barista Touch Impress', builtin: true, burr: 2, ease: 1, best: 'Milk drinks' },
  { id: 'delonghi-specialista-arte', level: 'starter', name: "De'Longhi La Specialista Arte", builtin: true, burr: 2, ease: 2, temp: true, best: 'Espresso' },
  { id: 'delonghi-specialista-touch', level: 'starter', name: "De'Longhi La Specialista Touch", builtin: true, burr: 2, ease: 1, temp: true, best: 'Espresso' },
  { id: 'delonghi-specialista-maestro', level: 'starter', name: "De'Longhi La Specialista Maestro", builtin: true, burr: 2, ease: 1, temp: true, best: 'Espresso and milk drinks' },
  { id: 'ninja-luxe-cafe', also: 'es601', level: 'starter', name: 'Ninja Luxe Café', builtin: true, burr: 2, ease: 2, temp: true, best: 'Milk drinks' },
  { id: 'sunbeam-barista-max', also: 'em5300', level: 'starter', name: 'Sunbeam Barista Max', builtin: true, burr: 2, ease: 2, best: 'Espresso' },
  { id: 'sunbeam-cafe-duo', also: 'emm7200', level: 'starter', name: 'Sunbeam Café Series Duo', basket: 'both', ease: 1, best: 'Milk drinks' },
  { id: 'gaggia-classic', also: 'pro evo e24', level: 'keen', name: 'Gaggia Classic', ease: 1, temp: false, best: 'Espresso' },
  { id: 'lelit-anna', also: 'pl41', level: 'keen', name: 'Lelit Anna', ease: 1, temp: true, best: 'Espresso' },
  { id: 'rancilio-silvia', level: 'keen', name: 'Rancilio Silvia', ease: 1, temp: false, best: 'Espresso and milk drinks' },
  { id: 'breville-oracle-jet', also: 'sage bes985', level: 'keen', name: 'Breville Oracle Jet', builtin: true, burr: 1, ease: 1, best: 'Espresso and milk drinks' },
  { id: 'lelit-mara-x', also: 'marax', level: 'keen', name: 'Lelit Mara X', ease: 1, best: 'Milk drinks' },
  { id: 'rocket-appartamento', level: 'keen', name: 'Rocket Appartamento', ease: 1, best: 'Milk drinks' },
  { id: 'breville-dual-boiler', also: 'sage bes920', level: 'serious', name: 'Breville Dual Boiler', ease: 0, temp: true, best: 'Espresso and milk drinks' },
  { id: 'breville-oracle', also: 'sage bes995', level: 'serious', name: 'Breville Oracle Dual Boiler', builtin: true, burr: 1, ease: 0, temp: true, best: 'Milk drinks' },
  { id: 'rancilio-silvia-pro', level: 'serious', name: 'Rancilio Silvia Pro X', ease: 0, temp: true, best: 'Light roast espresso' },
  { id: 'lelit-bianca', level: 'serious', name: 'Lelit Bianca', ease: 0, temp: true, best: 'Light roast espresso' },
  { id: 'ecm-synchronika', level: 'serious', name: 'ECM Synchronika', ease: 0, temp: true, best: 'Espresso and milk drinks' },
  { id: 'linea-micra', level: 'serious', name: 'La Marzocco Linea Micra', ease: 0, temp: true, best: 'Espresso and milk drinks' },
  { id: 'linea-mini', level: 'serious', name: 'La Marzocco Linea Mini', ease: 0, temp: true, best: 'Milk drinks' }
];

const findGrinder = (id) => GRINDERS.find(g => g.id === id) || null;
const findMachine = (id) => MACHINES.find(m => m.id === id) || null;

if (typeof module !== 'undefined') module.exports = { LEVELS, GRINDERS, MACHINES, findGrinder, findMachine };
