// Brewlio matching: turns seven answers into one coffee, plus two alternatives.
// The coffees are in coffees.js and the grinders and machines are in gear.js. There's no page code here, so the rules can be tested alone.

/* ---------- Their setup ---------- */

if (typeof require !== 'undefined') Object.assign(globalThis, require('./gear.js'));

// The lightest roast that's easy at each grinder level (0 light, 1 medium-light, 2 medium).
// Light beans are hard, so basic grinders leave them uneven, and hand grinders make you work for it.
const LEVEL_EASE = {
  espresso: {
    electric: { basic: 2, starter: 2, keen: 1, serious: 0, unsure: 2 },
    hand: { basic: 2, starter: 2, keen: 1, serious: 1, unsure: 2 }
  },
  filter: { basic: 1, starter: 0, keen: 0, serious: 0, filter: 0, unsure: 1 }
};

// Espresso on a grinder that can't go fine enough. The quiz stops and says so.
// A dual wall basket forgives a rough grind, so some grinders only work with those.
function isMismatch(a) {
  if (a.brew !== 'espresso') return false;
  const g = findGrinder(a.grinder_id);
  const m = findMachine(a.machine);
  if (g) return g.espresso === 'no' || (g.espresso === 'dual' && Boolean(m) && !m.basket);
  if (a.grinder === 'hand') return a.level === 'filter' || a.level === 'basic';
  if (a.grinder === 'electric') return a.level === 'filter' || (a.level === 'basic' && Boolean(m) && !m.basket);
  return false;
}

function setupOf(a) {
  const grinder = findGrinder(a.grinder_id);
  const mismatch = isMismatch(a);
  const swapped = mismatch && a.mismatch === 'filter';
  const style = swapped ? 'filter' : ({ espresso: 'espresso', body: 'body' }[a.brew] || 'filter');
  const espresso = style === 'espresso';
  const machine = espresso ? findMachine(a.machine) : null;
  const type = a.grinder;
  const ground = !type || type === 'ground' || (espresso && (type === 'blade' || mismatch));
  const level = grinder ? grinder.level : a.level;
  const own = type === 'electric' || type === 'hand';
  let ease = 0;
  let limit = 'grinder';
  if (espresso) {
    if (ground) ease = 2;
    else if (type === 'builtin') ease = machine ? machine.burr : 2;
    else ease = grinder ? grinder.ease : (LEVEL_EASE.espresso[type][level] ?? 2);
    if (machine && machine.ease > ease) { ease = machine.ease; limit = 'machine'; }
  } else if (type === 'blade') ease = 1;
  else if (own) ease = LEVEL_EASE.filter[level] ?? 1;
  // Decent hand grinders can do very light filter roasts, but it's a workout, so it takes a better match.
  const workout = !espresso && type === 'hand' && level === 'starter';
  // Basic electric grinders only do espresso with a dual wall basket.
  const dual = espresso && !ground && (grinder ? grinder.espresso === 'dual' : type === 'electric' && level === 'basic');
  if (type === 'builtin' && machine) limit = 'machine';
  return { style, espresso, ground, grinder, machine, ease, limit, swapped, unsure: espresso && a.level === 'unsure', workout, dual, type };
}

/* ---------- Scoring ---------- */

// How wild the fermentation is: 0 classic, 1 fruitier, 2 wild.
const FUNK = { washed: 0, mixed: 0, unknown: 0, natural: 1, honey: 1, anaerobic: 2, coferment: 2 };
// A blend with a little wild coffee in it sets its own funk in coffees.js.
const funkOf = (c) => c.funk ?? FUNK[c.process];

const TANG = { love: 3, little: 2, unsure: 1.5, no: 0 };

function scoreCoffee(c, a, s) {
  const taste = a.flavour ? c.taste[a.flavour] : c.taste.balanced;
  const tang = Math.abs(c.tang - TANG[a.tang || 'unsure']);
  const milk = c.milk * ({ always: 1.5, sometimes: 0.5 }[a.milk] || 0);
  const effort = s.workout && c.level === 0 ? -3 : 0;
  return taste * 4 - tang * 1.5 + milk + effort + problemNudge(c, a.problem) + funkNudge(c, a.funk);
}

function funkNudge(c, funk) {
  const f = funkOf(c);
  if (funk === 'classic') return f === 0 ? 0 : -2.5;
  if (funk === 'fruity') return f === 1 ? 4.5 : c.process === 'mixed' ? 1 : 0;
  return 0;
}

// What's wrong with their coffee now tips a close call. It never outweighs taste.
function problemNudge(c, problem) {
  if (problem === 'sour') return -c.tang;
  if (problem === 'bitter') return -1.5 * Math.max(0, c.level - 2);
  if (problem === 'weak') return c.level * 0.3 + c.milk * 0.15;
  if (problem === 'different') return c.level >= 2 ? 1.5 : 0;
  if (problem === 'bored') return (c.process === 'natural' || c.process === 'washed') ? 1.5 : 0;
  return 0;
}

// Firm rules. A coffee that breaks one is never the main pick, however good it sounds.
const RULES = {
  // Not lighter than their grinder can handle.
  gear: (c, a, s) => c.level >= s.ease,
  // Always with milk: it has to survive the milk.
  milk: (c, a, s) => a.milk !== 'always' || c.milk >= (s.style === 'filter' ? 1 : 2),
  someMilk: (c, a) => a.milk !== 'always' || c.milk >= 1,
  // Fruity or tea-like never means a dark roast.
  notDark: (c, a) => !wantsLight(a) || c.level <= 2,
  // No tang means no tang.
  tang: (c, a) => a.tang !== 'no' || c.tang <= 1.5,
  // Wild fermentation only for people who ask for it, and always for them if one fits.
  funk: (c, a) => (funkOf(c) === 2) === (a.funk === 'wild'),
  notWild: (c, a) => funkOf(c) < 2 || a.funk === 'wild',
  // Very dark, oily beans can clog a built-in grinder.
  notOily: (c, a, s) => s.type !== 'builtin' || !s.espresso || c.level <= 3,
  // At least some of the flavour they asked for.
  taste: (c, a) => !a.flavour || c.taste[a.flavour] >= 1
};
const passes = (c, a, s, names) => names.every(n => RULES[n](c, a, s));

const wantsLight = (a) => a.flavour === 'fruity' || a.flavour === 'clean';

function matchCoffee(a) {
  const s = setupOf(a);
  const ranked = COFFEES.filter(c => c.brews.includes(s.style))
    .map(c => ({ c, score: scoreCoffee(c, a, s) }))
    .sort((x, y) => y.score - x.score || x.c.price - y.c.price)
    .map(r => r.c);
  const best = (...names) => ranked.filter(c => passes(c, a, s, names));
  const safe = ['gear', 'notDark', 'notOily'];
  const main = best(...safe, 'milk', 'tang', 'taste', 'funk')[0]
    || best(...safe, 'someMilk', 'tang', 'taste', 'funk')[0]
    || best(...safe, 'milk', 'tang', 'taste', 'notWild')[0]
    || best(...safe, 'someMilk', 'tang', 'taste', 'notWild')[0]
    || best(...safe, 'milk', 'tang', 'notWild')[0]
    || best('gear', 'notWild')[0];

  const others = [];
  const add = (list, how) => {
    const left = list.filter(c => c !== main && !others.some(o => o.coffee === c));
    if (others.length < 2 && left.length) {
      const seen = [main, ...others.map(o => o.coffee)].map(c => c.roaster);
      const pick = left.slice(0, 3).find(c => !seen.includes(c.roaster)) || left[0];
      const oily = s.type === 'builtin' && s.espresso && pick.level >= 4;
      others.push({ coffee: pick, how: how || (oily ? 'Darker, but brush your grinder out often' : howDifferent(pick, main)) });
    }
  };
  // They wanted light, their grinder prefers medium, but they can still try: show the one they described.
  if (s.espresso && !s.ground && s.ease >= 2 && wantsLight(a) && a.milk !== 'always') {
    add(ranked.filter(c => c.level < s.ease && passes(c, a, s, ['tang', 'taste', 'funk'])), 'What you asked for, but harder work');
  }
  // Then the next best that follow the same rules. One good alternative beats two padded ones.
  const good = best('gear', 'notDark', 'someMilk', 'tang', 'taste', 'notWild');
  if (a.funk === 'wild') add(good.filter(c => funkOf(c) === 2));
  if (a.funk === 'fruity' && funkOf(main) !== 1) add(good.filter(c => funkOf(c) === 1));
  add(good);
  add(good);
  if (!others.length) add(best('gear', 'notDark', 'someMilk', 'taste', 'notWild'));
  if (!others.length) add(best('gear', 'notDark', 'someMilk', 'notWild'));
  return { setup: s, main, why: whyFor(main, a, s, others.map(o => o.coffee)), others };
}

/* ---------- Words ---------- */

const FLAVOUR_WORDS = { chocolate: 'chocolate and nuts', fruity: 'juicy fruit', clean: 'something clean and tea-like', balanced: 'something balanced', bold: 'something rich and heavy' };

// Three sentences or so: their taste, what their gear or milk changes, then their coffee now.
function whyFor(c, a, s, others = []) {
  const out = [];
  const fit = a.flavour ? c.taste[a.flavour] : 0;
  if (!a.flavour) out.push("You skipped the taste question, so here's an easy all-rounder.");
  else if (fit >= 3) out.push(`You wanted ${FLAVOUR_WORDS[a.flavour]}, and that's what this is.`);
  else if (fit === 2) out.push(`You wanted ${FLAVOUR_WORDS[a.flavour]}. This is the closest match for your setup.`);
  else out.push(`You wanted ${FLAVOUR_WORDS[a.flavour]}. That's a tough ask for your setup, so this is as close as we'd trust.`);

  const milky = a.milk === 'always';
  const grindFor = `Ask ${c.roaster} to grind it for ${s.espresso ? 'espresso' : a.brew === 'body' ? 'your plunger or moka pot' : 'filter'}.`;
  if (s.unsure) out.push('First, check your grinder is made for espresso.');
  else if (s.swapped) out.push(`Your ${s.grinder ? s.grinder.name : 'grinder'} is made for filter, so this suits it.`);
  else if (s.dual) out.push(`Use a dual wall basket, the forgiving kind, because ${s.grinder ? `the ${s.grinder.name}` : 'your grinder'} can be too coarse for others.`);
  else if (s.ground && s.espresso && wantsLight(a) && fit >= 2) out.push(`You can't adjust coffee that's already ground, so we've gone a little darker. ${grindFor}`);
  else if (s.ground) out.push(grindFor);
  else if (s.ease >= 1 && wantsLight(a) && !milky && (s.espresso ? s.ease >= 2 : true)) out.push(s.espresso ? `Very light espresso is hard to get right on your ${s.limit === 'machine' ? s.machine.name : s.grinder ? s.grinder.name : 'grinder'}, so this one sits a little darker.` : s.type === 'hand' && a.level !== 'unsure' ? 'Very light beans are hard work on a basic hand grinder, so this one sits a little darker.' : 'Very light coffee needs an even grind, so this one sits a little darker.');
  if (s.style === 'filter' && c.roast.startsWith('Espresso,')) out.push("It's an espresso roast, but it makes a big, heavy filter too.");
  if (a.funk === 'wild' && funkOf(c) < 2) out.push('Nothing wild suits your setup and taste, so this is the closest sensible one.');
  if (a.funk === 'fruity' && c.process === 'mixed') out.push('Part of the blend is natural, so you get some of that fruity sweetness.');
  else if (a.funk === 'fruity' && funkOf(c) !== 1 && others.some(o => funkOf(o) === 1)) out.push("It isn't a natural or honey coffee, but it fits you better. There's one of those below.");
  if (a.funk === 'classic' && funkOf(c) === 1) out.push("It isn't washed, but it's the best fit for everything else you told us.");
  if (c.level >= 3) {
    const dark = s.grinder && !s.ground ? s.grinder.dark : '';
    if (s.type === 'builtin' && s.espresso) out.push('Built-in grinders can clog on oily beans, so brush yours out often.');
    else if (dark === 'Clean often') out.push(`Your ${s.grinder.name} can clog on oily beans, so brush it out often.`);
    else if (dark === 'Best' && a.flavour === 'bold') out.push(`Your ${s.grinder.name} is a great match for dark roasts.`);
    else if (dark === 'Not ideal' && a.flavour === 'bold') out.push(`Your ${s.grinder.name} is better at lighter coffee, but this will still work.`);
  }
  if (milky && wantsLight(a)) out.push(c.milk >= 2 ? 'Milk hides delicate flavours, so we picked one that still comes through.' : 'Milk will hide some of it, so try one black.');

  const now = aboutNow(c, a.problem);
  if (now) out.push(now);
  if (milky && !wantsLight(a) && c.milk >= 3) out.push('It holds its own in milk.');
  return out.slice(0, 3).join(' ');
}

// Speaks to the cup they're drinking today, and only claims what's true of this coffee.
function aboutNow(c, problem) {
  return {
    sour: c.tang <= 1 ? "Yours tastes sour now, so this one's mellow." : "Yours tastes sour now, but that's usually the brewing. The fix is below.",
    bitter: c.level <= 2 ? "Yours tastes bitter now, so we've kept away from dark roasts." : "Yours tastes bitter now, so brew this one gently. The fix is below.",
    weak: c.level >= 3 ? 'Yours tastes weak now, so this one has some weight to it.' : "Yours tastes weak now, but that's usually the brewing. The fix is below.",
    different: c.level >= 2 ? "Yours changes every day, so we've picked one that's easier to repeat." : 'Yours changes every day. The fix is below.',
    bored: "You wanted something new, so there's more to try below."
  }[problem] || '';
}

function howDifferent(c, main) {
  if (funkOf(c) > funkOf(main)) return funkOf(c) === 2 ? 'Wilder' : 'Fruitier';
  if (funkOf(c) < funkOf(main) && funkOf(main) === 2) return 'Same idea, less wild';
  if (c.level < main.level && c.tang > main.tang) return 'Lighter and brighter';
  if (c.tang - main.tang >= 1) return 'Brighter and tangier';
  if (main.tang - c.tang >= 1) return 'Mellower';
  if (c.level > main.level) return 'A little darker';
  if (c.level < main.level) return 'A little lighter';
  return 'Similar taste, different beans';
}

const PROCESS = {
  washed: ['Washed', 'Fermented without the fruit, then rinsed. Tastes cleaner.'],
  natural: ['Natural', 'Dried and fermented inside the whole fruit. Tastes fruitier.'],
  honey: ['Honey', 'Dried with some sticky fruit left on. Sweet, with a clean finish.'],
  anaerobic: ['Anaerobic', 'Sealed in a tank with no air. Boozy, tropical and intense.'],
  coferment: ['Co-ferment', 'Fermented with real fruit. Loud, sweet and not for everyone.'],
  mixed: ['Washed and natural', 'A blend of both. Clean, with some extra sweetness.'],
  unknown: ['Not fully listed', "The roaster doesn't say for every bean in the blend."]
};

const BREW_TITLES = { sour: 'Fixing the sourness', bitter: 'Fixing the bitterness', weak: 'Fixing the weakness', different: 'Getting the same cup twice' };
const brewTitle = (a) => BREW_TITLES[a.problem] || 'Get the water right';

// Water temperature for the roast, then the fix for whatever's wrong. No recipes.
function brewTip(c, a, s) {
  const temp = c.level <= 1 ? 95 : c.level === 2 ? 93 : 90;
  let start = `Use water at about ${temp}°C.${temp === 95 ? ' Just off the boil is fine.' : temp === 90 ? ' Dark roasts turn bitter if it gets too hot.' : ''}`;
  if (s.espresso) {
    const can = s.machine ? s.machine.temp : undefined;
    start = can === true ? `Set your ${s.machine.name} to about ${temp}°C, or as close as it goes.`
      : can === false ? `Aim for about ${temp}°C. You can't set it on a ${s.machine.name}, so give it time to warm up.`
      : `Aim for about ${temp}°C, if your machine lets you set it.`;
    if (s.ground && s.machine && s.machine.basket === 'both') start += ' Use the dual wall basket. It forgives coffee that comes ground.';
  } else if (a.brew === 'batch') start = 'Your filter machine looks after the water temperature.';
  else if (a.brew === 'body') start = `Plunger: water at about ${temp}°C. Moka pot: keep the heat low.`;

  const longer = s.espresso ? 'let more water through' : 'brew it a little longer';
  const fix = {
    sour: s.ground ? `Still sour? Next time, ${longer}.` : `Still sour? Grind a little finer, or ${longer}.`,
    bitter: s.ground ? 'Still bitter? Stop a little sooner.' : 'Still bitter? Grind a little coarser, or stop sooner.',
    weak: s.espresso ? 'Still weak? Stop the shot a little sooner.' : 'Still weak? Use a bit more coffee before you change anything else.',
    different: `Then weigh the coffee and the water every time. ${s.ground ? 'Finish the bag quickly too, because ground coffee fades.' : 'Guessing is usually the culprit.'}`
  }[a.problem] || (s.ground ? 'Sour? Go a little longer. Bitter? Stop sooner.' : 'Sour? Grind finer. Bitter? Grind coarser.');
  return `${start} ${fix}`;
}

// A short recap of their setup, so the result is clearly theirs.
function recap(a, s) {
  const grinder = s.grinder ? s.grinder.name : { ground: 'Bought ground', builtin: 'Built-in grinder', electric: 'Electric grinder', hand: 'Hand grinder', blade: 'Blade grinder' }[a.grinder];
  const milk = { black: 'Black', sometimes: 'Sometimes milk', always: 'Milk' }[a.milk];
  const brew = s.machine ? s.machine.name : s.espresso ? 'Espresso' : s.style === 'body' ? 'Plunger or moka' : 'Filter';
  return ['For you: ' + brew, grinder, milk].filter(Boolean).join(' · ').toUpperCase();
}

if (typeof module !== 'undefined') module.exports = { matchCoffee, isMismatch, setupOf, brewTip, brewTitle, recap, PROCESS };
