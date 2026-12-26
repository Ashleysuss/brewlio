// The grinders and espresso machines on the cheat sheet, and what the quiz needs to know about them.
// Edit this, then run `node build-cheat-sheet.js` to update cheat-sheet.html.

// The same four levels for grinders, machines and the quiz.
const LEVELS = [
  { id: 'basic', name: 'An honest start' },
  { id: 'starter', name: 'Gets the job done' },
  { id: 'keen', name: 'Properly good' },
  { id: 'serious', name: 'No going back' }
];

// use: what it's made for (espresso, filter or both).
// espresso: 'yes', 'no', 'addon' (needs an extra part) or 'dual' (only with a dual wall basket).
// ease: the lightest espresso roast that's still easy on it (0 light, 1 medium-light, 2 medium).
// also: other things people type when they look for it.
// dark: how it copes with dark roasts, when that's worth saying.
const GRINDERS = [
  { id: 'smart-grinder-pro', also: 'sage bcg820', level: 'starter', name: 'Breville Smart Grinder Pro', type: 'electric', use: 'both', espresso: 'yes', ease: 2, dark: 'Clean often', good: 'Everyday espresso, then filter on the weekend' },
  { id: 'dose-control-pro', also: 'sage bcg600', level: 'starter', name: 'Breville Dose Control Pro', type: 'electric', use: 'filter', espresso: 'yes', ease: 2, dark: 'Clean often', good: 'Filter and plunger. Espresso now and then' },
  { id: 'encore', level: 'starter', name: 'Baratza Encore', type: 'electric', use: 'filter', espresso: 'no', good: 'Pour-over, filter machines and plunger' },
  { id: 'encore-esp', level: 'starter', name: 'Baratza Encore ESP', type: 'electric', use: 'both', espresso: 'yes', ease: 2, good: 'Medium to dark espresso, and filter' },
  { id: 'dedica-grinder', level: 'basic', name: "De'Longhi Dedica grinder", type: 'electric', use: 'filter', espresso: 'dual', ease: 2, good: 'Filter and plunger. For espresso, only with a dual wall basket, the forgiving kind' },
  { id: 'sunbeam-grindfresh', also: 'em0440', level: 'basic', name: 'Sunbeam GrindFresh', type: 'electric', use: 'filter', espresso: 'dual', ease: 2, good: 'Filter and plunger. For espresso, only with a dual wall basket, the forgiving kind' },
  { id: 'fellow-opus', level: 'starter', name: 'Fellow Opus', type: 'electric', use: 'both', espresso: 'yes', ease: 2, good: 'A bit of everything' },
  { id: 'timemore-c2-c3', level: 'starter', name: 'Timemore C2 or C3', type: 'hand', use: 'filter', espresso: 'no', good: 'Pour-over and AeroPress on a budget' },
  { id: 'timemore-c3-esp', level: 'starter', name: 'Timemore C3 ESP', type: 'hand', use: 'both', espresso: 'yes', ease: 2, good: 'Espresso on a budget, and filter' },
  { id: 'q-air', level: 'starter', name: '1Zpresso Q Air', type: 'hand', use: 'filter', espresso: 'no', good: 'Pour-over, and throwing in a bag' },
  { id: 'hario-skerton', level: 'basic', name: 'Hario Skerton Pro', type: 'hand', use: 'filter', espresso: 'no', good: 'Plunger and everyday pour-over' },
  { id: 'encore-esp-pro', level: 'keen', name: 'Baratza Encore ESP Pro', type: 'electric', use: 'both', espresso: 'yes', ease: 1, good: 'Espresso first, with filter covered too' },
  { id: 'df54', also: 'turin', level: 'keen', name: 'DF54', type: 'electric', use: 'both', espresso: 'yes', ease: 1, good: 'Espresso, and better pour-over than you\'d expect' },
  { id: 'eureka-mignon', also: 'specialita', level: 'keen', name: 'Eureka Mignon', type: 'electric', use: 'espresso', espresso: 'yes', ease: 1, good: 'Espresso, every day. Fiddly to switch to filter' },
  { id: 'varia-vs3', level: 'keen', name: 'Varia VS3', type: 'electric', use: 'both', espresso: 'yes', ease: 1, good: 'Medium roast espresso, and filter' },
  { id: 'baratza-sette', level: 'keen', name: 'Baratza Sette 270', type: 'electric', use: 'espresso', espresso: 'yes', ease: 1, good: "Fast espresso. Loud, so don't wake the baby" },
  { id: 'lagom-casa', level: 'keen', name: 'Option-O Lagom Casa', type: 'electric', use: 'both', espresso: 'yes', ease: 1, good: 'Espresso and filter from one small grinder. It takes its time' },
  { id: 'fellow-ode', also: 'gen2', level: 'keen', name: 'Fellow Ode Gen 2', type: 'electric', use: 'filter', espresso: 'no', good: 'Pour-over and filter machines' },
  { id: 'kingrinder-k6', level: 'keen', name: 'Kingrinder K6', type: 'hand', use: 'both', espresso: 'yes', ease: 1, good: 'Pour-over first, espresso second' },
  { id: 'j-ultra', level: 'keen', name: '1Zpresso J-Ultra', type: 'hand', use: 'espresso', espresso: 'yes', ease: 1, good: 'Espresso by hand. Slow to switch to filter' },
  { id: 'zp6', level: 'keen', name: '1Zpresso ZP6', type: 'hand', use: 'filter', espresso: 'no', dark: 'Not ideal', good: 'Light roast pour-over, and nothing else' },
  { id: 'niche-zero', level: 'serious', name: 'Niche Zero', type: 'electric', use: 'both', espresso: 'yes', ease: 0, dark: 'Best', good: 'Medium to dark espresso, and full-bodied filter' },
  { id: 'df64', also: 'turin g-iota', level: 'serious', name: 'DF64', type: 'electric', use: 'espresso', espresso: 'yes', ease: 0, good: 'Espresso, light roasts included' },
  { id: 'df83', level: 'serious', name: 'DF83', type: 'electric', use: 'espresso', espresso: 'yes', ease: 0, good: 'Fuller, richer espresso' },
  { id: 'timemore-064s', also: '64s', level: 'serious', name: 'Timemore Sculptor 064S', type: 'electric', use: 'both', espresso: 'yes', ease: 0, good: 'Espresso and filter, in the smaller size' },
  { id: 'timemore-078s', also: '78s', level: 'serious', name: 'Timemore Sculptor 078S', type: 'electric', use: 'both', espresso: 'yes', ease: 0, good: 'Espresso first. Rounder, fuller filter' },
  { id: 'timemore-078', also: '78', level: 'serious', name: 'Timemore Sculptor 078', type: 'electric', use: 'filter', espresso: 'no', good: "Very clear filter. The one without the S can't do espresso" },
  { id: 'mazzer-philos', level: 'serious', name: 'Mazzer Philos', type: 'electric', use: 'both', espresso: 'yes', ease: 0, good: 'Either one. You choose the burrs, clear or rich' },
  { id: 'k-ultra', level: 'serious', name: '1Zpresso K-Ultra', type: 'hand', use: 'both', espresso: 'yes', ease: 1, good: 'Pour-over, espresso and plunger, all by hand' },
  { id: 'comandante', also: 'mk4 nitro', level: 'serious', name: 'Comandante C40', type: 'hand', use: 'filter', espresso: 'addon', ease: 1, good: 'Pour-over. Espresso with its Red Clix add-on' }
];

// builtin: has its own grinder. burr: the lightest espresso roast that grinder finds easy.
// ease: the lightest roast that's easy on the machine itself.
// basket: 'dual' if it only comes with dual wall baskets, 'both' if it comes with those as well.
// temp: true if you can change the brewing temperature, false if you can't. Left out when we aren't sure.
const MACHINES = [
  { id: 'breville-bambino', also: 'sage bes450', level: 'starter', name: 'Breville Bambino', basket: 'both', ease: 2, good: 'Medium roasts and milk drinks', away: 'coffee bought ground' },
  { id: 'breville-bambino-plus', also: 'sage bes500', level: 'starter', name: 'Breville Bambino Plus', ease: 1, good: 'Milk drinks. It steams the milk for you', away: 'lighter roasts, with a good grinder' },
  { id: 'delonghi-dedica', also: 'arte ec685 ec885', level: 'basic', name: "De'Longhi Dedica", basket: 'dual', ease: 2, good: 'Coffee bought ground', away: 'fresh beans, once you buy a single wall basket' },
  { id: 'smeg-ecf', also: 'ecf01', level: 'basic', name: 'Smeg ECF02', basket: 'dual', ease: 2, good: 'Coffee bought ground', away: 'milk drinks, one at a time' },
  { id: 'sunbeam-mini-barista', also: 'em4300', level: 'basic', name: 'Sunbeam Mini Barista', basket: 'dual', ease: 2, good: 'Coffee bought ground', away: 'fresh beans, once you buy a single wall basket' },
  { id: 'sunbeam-compact-barista', also: 'emm2900', level: 'basic', name: 'Sunbeam Compact Barista', basket: 'dual', ease: 2, good: 'Coffee bought ground, in a tiny kitchen', away: 'beans you grind yourself' },
  { id: 'sunbeam-barista-max', also: 'em5300', level: 'basic', name: 'Sunbeam Barista Max', builtin: true, burr: 2, ease: 2, good: 'Medium roasts', away: 'milk drinks, if you can wait for the steam' },
  { id: 'delonghi-specialista-arte', level: 'starter', name: "De'Longhi La Specialista Arte", builtin: true, burr: 2, ease: 2, temp: true, good: 'Medium roasts', away: 'medium-light, but not much lighter' },
  { id: 'ninja-luxe-cafe', also: 'es601', level: 'starter', name: 'Ninja Luxe Café', builtin: true, burr: 2, ease: 2, temp: true, good: 'Medium to dark roasts, and hands-free milk', away: 'filter-style coffee and cold brew' },
  { id: 'breville-barista-express', also: 'sage bes870', level: 'starter', name: 'Breville Barista Express', builtin: true, burr: 2, ease: 1, good: 'Medium roasts and learning the ropes', away: 'medium-light roasts' },
  { id: 'breville-express-impress', also: 'sage bes876', level: 'starter', name: 'Breville Barista Express Impress', builtin: true, burr: 2, ease: 1, good: 'Medium roasts, with help on the tamping', away: 'medium-light roasts' },
  { id: 'breville-barista-pro', also: 'sage bes878', level: 'keen', name: 'Breville Barista Pro', builtin: true, burr: 2, ease: 1, temp: true, good: 'Medium roasts, in a hurry', away: 'medium-light roasts' },
  { id: 'breville-barista-touch', also: 'sage bes880', level: 'keen', name: 'Breville Barista Touch', builtin: true, burr: 2, ease: 1, good: 'Milk drinks. It steams the milk for you', away: 'medium-light roasts' },
  { id: 'breville-touch-impress', also: 'sage bes881', level: 'keen', name: 'Breville Barista Touch Impress', builtin: true, burr: 2, ease: 1, good: 'Milk drinks, with the tamping and steaming done', away: 'medium-light roasts' },
  { id: 'breville-oracle-jet', also: 'sage bes985', level: 'keen', name: 'Breville Oracle Jet', builtin: true, burr: 1, ease: 1, good: 'Medium roasts, with the hard bits done', away: 'lighter roasts' },
  { id: 'sunbeam-cafe-duo', also: 'emm7200', level: 'starter', name: 'Sunbeam Café Series Duo', basket: 'both', ease: 1, good: 'Milk drinks. It pours and steams at once', away: 'coffee bought ground' },
  { id: 'delonghi-specialista-touch', level: 'starter', name: "De'Longhi La Specialista Touch", builtin: true, burr: 2, ease: 1, temp: true, good: 'Medium roasts, with a screen to guide you', away: 'medium-light roasts' },
  { id: 'delonghi-specialista-maestro', level: 'keen', name: "De'Longhi La Specialista Maestro", builtin: true, burr: 2, ease: 1, temp: true, good: 'Milk drinks and medium roasts', away: 'medium-light roasts' },
  { id: 'gaggia-classic', also: 'pro evo e24', level: 'keen', name: 'Gaggia Classic', ease: 1, temp: false, good: 'Medium and dark roasts', away: 'light roasts, with practice' },
  { id: 'rancilio-silvia', level: 'keen', name: 'Rancilio Silvia', ease: 1, temp: false, good: 'Medium and dark roasts, with strong steam', away: 'light roasts, with practice' },
  { id: 'lelit-anna', also: 'pl41', level: 'keen', name: 'Lelit Anna', ease: 1, temp: true, good: 'Black coffee, with a steady temperature', away: 'one milk drink at a time' },
  { id: 'breville-dual-boiler', also: 'sage bes920', level: 'serious', name: 'Breville Dual Boiler', ease: 0, temp: true, good: 'Every roast, black or with milk', away: 'flat whites for the whole table' },
  { id: 'breville-oracle', also: 'sage bes995', level: 'serious', name: 'Breville Oracle Dual Boiler', builtin: true, burr: 1, ease: 0, temp: true, good: 'Most roasts, with the hard bits done', away: 'light roasts' },
  { id: 'rancilio-silvia-pro', level: 'serious', name: 'Rancilio Silvia Pro X', ease: 0, temp: true, good: 'Every roast, and lots of milk', away: 'flat whites for the whole table' },
  { id: 'lelit-mara-x', also: 'marax', level: 'serious', name: 'Lelit Mara X', ease: 1, good: 'Milk drinks, medium and dark roasts', away: 'light roasts' },
  { id: 'lelit-bianca', level: 'serious', name: 'Lelit Bianca', ease: 0, temp: true, good: 'Light roasts, and people who like to tinker', away: 'milk for a crowd' },
  { id: 'rocket-appartamento', level: 'serious', name: 'Rocket Appartamento', ease: 1, good: 'Milk drinks, medium and dark roasts', away: 'light roasts, with practice' },
  { id: 'ecm-synchronika', level: 'serious', name: 'ECM Synchronika', ease: 0, temp: true, good: 'Every roast, black or with milk', away: 'milk for a crowd' },
  { id: 'linea-micra', level: 'serious', name: 'La Marzocco Linea Micra', ease: 0, temp: true, good: 'Every roast, a cup or two at a time', away: 'a few milk drinks in a row' },
  { id: 'linea-mini', level: 'serious', name: 'La Marzocco Linea Mini', ease: 0, temp: true, good: 'Every roast, and lots of milk', away: 'a house full of guests' }
];

const findGrinder = (id) => GRINDERS.find(g => g.id === id) || null;
const findMachine = (id) => MACHINES.find(m => m.id === id) || null;

if (typeof module !== 'undefined') module.exports = { LEVELS, GRINDERS, MACHINES, findGrinder, findMachine };
