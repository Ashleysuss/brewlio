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
// best: finishes the line "Best for ..." on the cheat sheet.
// also: other things people type when they look for it.
// dark: how it copes with dark roasts, when that's worth saying.
const GRINDERS = [
  { id: 'dedica-grinder', level: 'basic', name: "De'Longhi Dedica grinder", type: 'electric', use: 'filter', espresso: 'dual', ease: 2, best: 'filter and moka pot' },
  { id: 'sunbeam-grindfresh', also: 'em0440', level: 'basic', name: 'Sunbeam GrindFresh', type: 'electric', use: 'filter', espresso: 'dual', ease: 2, best: 'filter and plunger' },
  { id: 'hario-skerton', level: 'basic', name: 'Hario Skerton Pro', type: 'hand', use: 'filter', espresso: 'no', best: 'plunger and simple pour-over' },
  { id: 'smart-grinder-pro', also: 'sage bcg820', level: 'starter', name: 'Breville Smart Grinder Pro', type: 'electric', use: 'both', espresso: 'yes', ease: 2, dark: 'Clean often', best: 'both espresso and filter' },
  { id: 'dose-control-pro', also: 'sage bcg600', level: 'starter', name: 'Breville Dose Control Pro', type: 'electric', use: 'both', espresso: 'yes', ease: 2, dark: 'Clean often', best: 'filter, plus some espresso' },
  { id: 'encore', level: 'starter', name: 'Baratza Encore', type: 'electric', use: 'filter', espresso: 'no', best: 'everyday filter' },
  { id: 'encore-esp', level: 'starter', name: 'Baratza Encore ESP', type: 'electric', use: 'both', espresso: 'yes', ease: 2, best: 'a first espresso setup' },
  { id: 'fellow-opus', level: 'starter', name: 'Fellow Opus', type: 'electric', use: 'both', espresso: 'yes', ease: 2, best: 'filter, plus the odd espresso' },
  { id: 'timemore-c2-c3', level: 'starter', name: 'Timemore C2 or C3', type: 'hand', use: 'filter', espresso: 'no', best: 'medium roast filter on a budget' },
  { id: 'timemore-c3-esp', level: 'starter', name: 'Timemore C3 ESP', type: 'hand', use: 'both', espresso: 'yes', ease: 2, best: 'espresso on a budget' },
  { id: 'q-air', level: 'starter', name: '1Zpresso Q Air', type: 'hand', use: 'filter', espresso: 'no', best: 'filter when you travel' },
  { id: 'encore-esp-pro', level: 'keen', name: 'Baratza Encore ESP Pro', type: 'electric', use: 'both', espresso: 'yes', ease: 1, best: 'easy, everyday espresso' },
  { id: 'df54', also: 'turin', level: 'keen', name: 'DF54', type: 'electric', use: 'both', espresso: 'yes', ease: 1, best: 'espresso with milk' },
  { id: 'df64', also: 'turin g-iota', level: 'keen', name: 'DF64', type: 'electric', use: 'espresso', espresso: 'yes', ease: 0, best: 'espresso, if you like to tinker' },
  { id: 'timemore-064s', also: '64s', level: 'keen', name: 'Timemore Sculptor 064S', type: 'electric', use: 'both', espresso: 'yes', ease: 0, best: 'one grinder for everything' },
  { id: 'eureka-mignon', also: 'specialita', level: 'keen', name: 'Eureka Mignon', type: 'electric', use: 'espresso', espresso: 'yes', ease: 1, best: 'quiet, everyday espresso' },
  { id: 'varia-vs3', level: 'keen', name: 'Varia VS3', type: 'electric', use: 'both', espresso: 'yes', ease: 1, best: 'learning espresso' },
  { id: 'baratza-sette', level: 'keen', name: 'Baratza Sette 270', type: 'electric', use: 'espresso', espresso: 'yes', ease: 1, best: 'fast, everyday espresso' },
  { id: 'lagom-casa', level: 'keen', name: 'Option-O Lagom Casa', type: 'electric', use: 'both', espresso: 'yes', ease: 1, best: 'bright filter, plus espresso' },
  { id: 'fellow-ode', also: 'gen2', level: 'keen', name: 'Fellow Ode Gen 2', type: 'electric', use: 'filter', espresso: 'no', best: 'clean, clear filter' },
  { id: 'kingrinder-k6', level: 'keen', name: 'Kingrinder K6', type: 'hand', use: 'both', espresso: 'yes', ease: 1, best: 'filter and espresso on a budget' },
  { id: 'niche-zero', level: 'serious', name: 'Niche Zero', type: 'electric', use: 'both', espresso: 'yes', ease: 0, dark: 'Best', best: 'medium to dark espresso' },
  { id: 'df83', level: 'serious', name: 'DF83', type: 'electric', use: 'espresso', espresso: 'yes', ease: 0, best: 'rich espresso with milk' },
  { id: 'timemore-078s', also: '78s', level: 'serious', name: 'Timemore Sculptor 078S', type: 'electric', use: 'both', espresso: 'yes', ease: 0, best: 'medium roast espresso' },
  { id: 'timemore-078', also: '78', level: 'serious', name: 'Timemore Sculptor 078', type: 'electric', use: 'filter', espresso: 'no', best: 'very clear filter' },
  { id: 'mazzer-philos', level: 'serious', name: 'Mazzer Philos', type: 'electric', use: 'both', espresso: 'yes', ease: 0, best: 'espresso or light roast filter' },
  { id: 'zp6', level: 'serious', name: '1Zpresso ZP6', type: 'hand', use: 'filter', espresso: 'no', dark: 'Not ideal', best: 'light roast filter' },
  { id: 'j-ultra', level: 'serious', name: '1Zpresso J-Ultra', type: 'hand', use: 'espresso', espresso: 'yes', ease: 0, best: 'thick, sweet espresso' },
  { id: 'k-ultra', level: 'serious', name: '1Zpresso K-Ultra', type: 'hand', use: 'both', espresso: 'yes', ease: 1, best: 'bright filter, plus espresso' },
  { id: 'comandante', also: 'mk4 nitro', level: 'serious', name: 'Comandante C40', type: 'hand', use: 'filter', espresso: 'addon', ease: 1, best: 'sweet, round filter' }
];

// builtin: has its own grinder. burr: the lightest espresso roast that grinder finds easy.
// ease: the lightest roast that's easy on the machine itself.
// basket: 'dual' if it only comes with dual wall baskets, 'both' if it comes with those as well.
// temp: true if you can change the brewing temperature, false if you can't. Left out when we aren't sure.
const MACHINES = [
  { id: 'delonghi-dedica', also: 'arte ec685 ec885', level: 'basic', name: "De'Longhi Dedica", basket: 'dual', ease: 2, best: 'ready-ground coffee, to start' },
  { id: 'smeg-ecf', also: 'ecf01', level: 'basic', name: 'Smeg ECF02', basket: 'dual', ease: 2, best: 'ready-ground coffee, in style' },
  { id: 'sunbeam-mini-barista', also: 'em4300', level: 'basic', name: 'Sunbeam Mini Barista', basket: 'dual', ease: 2, best: 'easy, ready-ground coffee' },
  { id: 'sunbeam-compact-barista', also: 'emm2900', level: 'basic', name: 'Sunbeam Compact Barista', basket: 'dual', ease: 2, best: 'ready-ground, in tiny kitchens' },
  { id: 'breville-bambino', also: 'sage bes450', level: 'starter', name: 'Breville Bambino', basket: 'both', ease: 2, best: 'quick milk drinks' },
  { id: 'breville-bambino-plus', also: 'sage bes500', level: 'starter', name: 'Breville Bambino Plus', ease: 1, best: 'hands-free milk drinks' },
  { id: 'breville-barista-express', also: 'sage bes870', level: 'starter', name: 'Breville Barista Express', builtin: true, burr: 2, ease: 1, best: 'learning on medium roasts' },
  { id: 'breville-express-impress', also: 'sage bes876', level: 'starter', name: 'Breville Barista Express Impress', builtin: true, burr: 2, ease: 1, best: 'learning, with help tamping' },
  { id: 'breville-barista-pro', also: 'sage bes878', level: 'starter', name: 'Breville Barista Pro', builtin: true, burr: 2, ease: 1, temp: true, best: 'fast, medium roast espresso' },
  { id: 'breville-barista-touch', also: 'sage bes880', level: 'starter', name: 'Breville Barista Touch', builtin: true, burr: 2, ease: 1, best: 'milk drinks from a touchscreen' },
  { id: 'breville-touch-impress', also: 'sage bes881', level: 'starter', name: 'Breville Barista Touch Impress', builtin: true, burr: 2, ease: 1, best: 'milk drinks, almost hands-free' },
  { id: 'delonghi-specialista-arte', level: 'starter', name: "De'Longhi La Specialista Arte", builtin: true, burr: 2, ease: 2, temp: true, best: 'medium roasts, all in one' },
  { id: 'delonghi-specialista-touch', level: 'starter', name: "De'Longhi La Specialista Touch", builtin: true, burr: 2, ease: 1, temp: true, best: 'guided medium roast espresso' },
  { id: 'delonghi-specialista-maestro', level: 'starter', name: "De'Longhi La Specialista Maestro", builtin: true, burr: 2, ease: 1, temp: true, best: 'medium roasts and milk drinks' },
  { id: 'ninja-luxe-cafe', also: 'es601', level: 'starter', name: 'Ninja Luxe Café', builtin: true, burr: 2, ease: 2, temp: true, best: 'dark roasts, hands-free milk' },
  { id: 'sunbeam-barista-max', also: 'em5300', level: 'starter', name: 'Sunbeam Barista Max', builtin: true, burr: 2, ease: 2, best: 'an all-in-one on a budget' },
  { id: 'sunbeam-cafe-duo', also: 'emm7200', level: 'starter', name: 'Sunbeam Café Series Duo', basket: 'both', ease: 1, best: 'milk drinks, one after another' },
  { id: 'gaggia-classic', also: 'pro evo e24', level: 'keen', name: 'Gaggia Classic', ease: 1, temp: false, best: 'medium to dark espresso' },
  { id: 'lelit-anna', also: 'pl41', level: 'keen', name: 'Lelit Anna', ease: 1, temp: true, best: 'black espresso in a small space' },
  { id: 'rancilio-silvia', level: 'keen', name: 'Rancilio Silvia', ease: 1, temp: false, best: 'dark roasts and milk drinks' },
  { id: 'breville-oracle-jet', also: 'sage bes985', level: 'keen', name: 'Breville Oracle Jet', builtin: true, burr: 1, ease: 1, best: 'café drinks, made easy' },
  { id: 'lelit-mara-x', also: 'marax', level: 'keen', name: 'Lelit Mara X', ease: 1, best: 'milk drinks, one after another' },
  { id: 'rocket-appartamento', level: 'keen', name: 'Rocket Appartamento', ease: 1, best: 'daily milk drinks' },
  { id: 'breville-dual-boiler', also: 'sage bes920', level: 'serious', name: 'Breville Dual Boiler', ease: 0, temp: true, best: 'any roast, black or with milk' },
  { id: 'breville-oracle', also: 'sage bes995', level: 'serious', name: 'Breville Oracle Dual Boiler', builtin: true, burr: 1, ease: 0, temp: true, best: 'hands-free drinks for a family' },
  { id: 'rancilio-silvia-pro', level: 'serious', name: 'Rancilio Silvia Pro X', ease: 0, temp: true, best: 'light roast espresso' },
  { id: 'lelit-bianca', level: 'serious', name: 'Lelit Bianca', ease: 0, temp: true, best: 'light roasts and tinkering' },
  { id: 'ecm-synchronika', level: 'serious', name: 'ECM Synchronika', ease: 0, temp: true, best: 'any roast, black or with milk' },
  { id: 'linea-micra', level: 'serious', name: 'La Marzocco Linea Micra', ease: 0, temp: true, best: 'any roast, on a busy morning' },
  { id: 'linea-mini', level: 'serious', name: 'La Marzocco Linea Mini', ease: 0, temp: true, best: 'milk drinks for a crowd' }
];

// Well-known grinders at each level, for anyone who can't find theirs.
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

const findGrinder = (id) => GRINDERS.find(g => g.id === id) || null;
const findMachine = (id) => MACHINES.find(m => m.id === id) || null;

if (typeof module !== 'undefined') module.exports = { LEVELS, LEVEL_EXAMPLES, GRINDERS, MACHINES, findGrinder, findMachine };
