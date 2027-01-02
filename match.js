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
  // The wild coffee nearest their taste can get lost in milk. If so, pick a wild one that doesn't.
  const lostInMilk = best(...safe, 'someMilk', 'tang', 'taste', 'funk')[0];
  const main = best(...safe, 'milk', 'tang', 'taste', 'funk')[0]
    || (lostInMilk && a.funk === 'wild' && best(...safe, 'milk', 'tang', 'funk')[0])
    || lostInMilk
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
  return {
    setup: s, main, others,
    style: styleFor(main, a, s),
    fits: fitsFor(main, a, s, others.map(o => o.coffee)),
    tradeOffs: tradeOffsFor(main, a, s),
    adjusted: isDarker(main, a, s)
  };
}

/* ---------- Words ---------- */

const FLAVOUR_WORDS = { chocolate: 'chocolate and nuts', fruity: 'juicy fruit', clean: 'something clean and tea-like', balanced: 'something balanced', bold: 'something rich and heavy' };

// "Why it fits you": their gear, their milk, their taste, then their coffee now.
function fitsFor(c, a, s, others) {
  return [
    ['gear', 'Your gear', gearLine(c, a, s)],
    ['milk', 'Your milk', milkLine(c, a)],
    ['taste', 'Your taste', tasteLine(c, a)],
    ['ferment', 'Fermentation', fermentLine(c, a, others)],
    ['now', 'Your coffee now', aboutNow(c, a.problem)]
  ].filter(f => f[2]).map(([id, title, text]) => ({ id, title, text }));
}

const gearName = (s) => s.limit === 'machine' && s.machine ? s.machine.name : s.grinder ? s.grinder.name : 'grinder';
const isDarker = (c, a, s) => wantsLight(a) && (s.espresso ? s.ease >= 2 : s.ease >= 1 && !s.ground);

function gearLine(c, a, s) {
  const ask = `Ask ${c.roaster} to grind it for ${s.espresso ? 'espresso' : a.brew === 'body' ? 'your plunger or moka pot' : 'filter'}.`;
  if (s.unsure) return 'First, check your grinder is made for espresso.';
  if (s.swapped) return `Your ${s.grinder ? s.grinder.name : 'grinder'} is made for filter, so this suits it.`;
  if (s.dual) return `Use a dual wall basket, the forgiving kind, because ${s.grinder ? `the ${s.grinder.name}` : 'your grinder'} can be too coarse for others.`;
  if (s.ground) return isDarker(c, a, s) ? `You can't adjust coffee that's already ground, so we've gone a little darker. ${ask}` : ask;
  if (isDarker(c, a, s)) {
    if (s.espresso) return `Very light espresso is hard to get right on your ${gearName(s)}, so this one sits a little darker.`;
    return s.type === 'hand' && a.level !== 'unsure' ? 'Very light beans are hard work on a basic hand grinder, so this one sits a little darker.' : 'Very light coffee needs an even grind, so this one sits a little darker.';
  }
  if (c.level >= 3) {
    const dark = s.grinder ? s.grinder.dark : '';
    if (s.type === 'builtin' && s.espresso) return 'Built-in grinders can clog on oily beans, so brush yours out often.';
    if (dark === 'Clean often') return `Your ${s.grinder.name} can clog on oily beans, so brush it out often.`;
    if (dark === 'Not ideal') return `Your ${s.grinder.name} is better at lighter coffee, but this will still work.`;
  }
  const kind = c.level <= 1 ? 'a lighter roast like this' : c.level === 2 ? 'a medium roast like this' : 'a darker roast like this';
  return `Your ${gearName(s)} can handle ${kind}.`;
}

function milkLine(c, a) {
  if (a.milk === 'always') return c.milk >= 3 ? 'It holds its own in milk.' : c.milk >= 2 ? 'It still comes through in milk.' : 'Milk will hide some of it, so try one black.';
  if (a.milk === 'sometimes') return c.milk >= 2 ? 'It works black or with milk.' : "It's better black, but fine with a little milk.";
  return a.milk === 'black' ? 'It tastes good on its own, no milk needed.' : '';
}

function tasteLine(c, a) {
  if (!a.flavour) return "You skipped the taste question, so here's an easy all-rounder.";
  const fit = c.taste[a.flavour];
  const wildWon = a.funk === 'wild' && funkOf(c) === 2 && fit < 3;
  if (wildWon) return `You wanted ${FLAVOUR_WORDS[a.flavour]}, and you said go wild. Wild won, so expect the fermentation to lead.`;
  return `You wanted ${FLAVOUR_WORDS[a.flavour]}${fit >= 3 ? ", and that's what this is." : fit === 2 ? '. This is the closest match for your setup.' : ". That's a tough ask for your setup, so this is as close as we'd trust."}`;
}

// Why this fermentation suits what they said about going wild. What the process does is on the coffee itself.
function fermentLine(c, a, others) {
  const f = funkOf(c);
  if (a.funk === 'wild') return f === 2 ? "You said go wild, and this is where the wild comes from." : 'Nothing wild suits your setup and taste, so this is the closest sensible one.';
  if (a.funk === 'fruity') {
    if (c.process === 'natural') return "You wanted a bit fruity, and that's what a natural does best.";
    if (c.process === 'honey') return "You wanted a bit fruity. Honey gets you there, with a cleaner finish.";
    if (c.process === 'mixed') return f === 1 ? 'You wanted a bit fruity, and part of this blend is fermented for that.' : 'Part of the blend is natural, so you get some of that fruity sweetness.';
    return others.some(o => funkOf(o) === 1) ? "You wanted a bit fruity. This isn't a natural or honey coffee, but there's one below." : 'You wanted a bit fruity, but this one fits everything else better.';
  }
  if (a.funk === 'classic') {
    if (f === 1) return "You like it classic. This isn't all washed, but it's the best fit for everything else you told us.";
    if (c.process === 'washed') return 'You like it classic, and washed is as classic as it gets.';
    return c.process === 'mixed' ? 'You like it classic, and this blend keeps the fruit in the background.' : 'You like it classic, and nothing in this blend is wild.';
  }
  return {
    washed: 'You left it to us. Washed keeps things clean and clear.',
    natural: 'You left it to us. Natural adds some easy fruit.',
    honey: 'You left it to us. Honey adds sweetness without getting weird.',
    mixed: 'You left it to us. A mix gives you clean and sweet in one bag.'
  }[c.process] || "You left it to us, so we've kept it classic.";
}

// What the bag's fermentation is called, and what it does. A coffee's own note beats the general one.
function fermentOf(c) {
  const tanks = c.process === 'mixed' && /tanks/.test(c.processNote || '');
  return { name: tanks ? 'Mixed, part anaerobic' : PROCESS[c.process][0], text: c.processNote || PROCESS[c.process][1] };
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

/* ---------- Their style: a name for what they'll be drinking ---------- */

const LEVEL_WORDS = ['Light', 'Medium-light', 'Medium', 'Medium-dark', 'Dark'];

// Named after the coffee their setup can actually make, not only the flavour they picked.
function styleFor(c, a, s) {
  const light = c.level <= 1;
  const dark = c.level >= 3;
  if (funkOf(c) === 2) return { name: 'Wild & funky', line: 'Big, boozy fruit from a wilder fermentation.' };
  if (a.flavour === 'fruity') {
    return light ? { name: 'Juicy fruit', line: 'Bright cups with clear, ripe fruit.' }
      : { name: 'Sweet & fruity', line: 'Fruit-forward and sweet, without the sharp edge.' };
  }
  if (a.flavour === 'clean') {
    return light ? { name: 'Clean & tea-like', line: 'Light, clear and delicate.' }
      : { name: 'Clean & sweet', line: 'Clear and easy-going, with a bit more sweetness.' };
  }
  if (a.flavour === 'chocolate') return { name: 'Choc, nut & caramel', line: dark ? 'Rich, sweet and comforting.' : 'Sweet and comforting, without the roasty bite.' };
  if (a.flavour === 'bold') return { name: 'Rich & heavy', line: dark ? 'Big body, low tang and plenty of roast.' : 'Fuller and sweeter, without going burnt.' };
  return { name: 'Balanced & sweet', line: 'Sweet, steady and hard to get wrong.' };
}

/* ---------- Trade-offs: where their taste and setup clash ---------- */
// a and b are the two things that clash. fix is what would unlock the first one.

function tradeOffsFor(c, a, s) {
  const out = [];
  const likes = ['YOU LIKE', { fruity: 'Juicy fruit', clean: 'Clean & tea-like' }[a.flavour]];
  const grinder = ['YOUR GRINDER', s.grinder ? s.grinder.name : { ground: 'Bought ground', blade: 'Blade', builtin: 'Built in', hand: 'Hand', electric: 'Electric' }[s.type] || 'Bought ground'];
  const espresso = ['YOU BREW', 'Espresso'];
  if (s.espresso && s.ground) {
    if (s.type === 'blade') out.push({ a: espresso, b: grinder, title: "Blade grinders can't do espresso", text: 'Buy it ground for espresso until you upgrade.', fix: 'A burr grinder made for espresso.' });
    else if (s.type === 'ground' || !s.type) out.push({ a: espresso, b: grinder, title: 'Ready-ground struggles as espresso', text: "It goes stale fast, and you can't adjust it. Buy small bags.", fix: 'A burr grinder made for espresso.' });
    else out.push({ a: espresso, b: grinder, title: 'That grinder is better at filter', text: 'Buy your espresso beans ground, and keep the grinder for filter.', fix: 'A grinder made for espresso.' });
  } else if (isDarker(c, a, s) && a.level !== 'unsure') {
    if (!s.espresso) out.push({ a: likes, b: grinder, title: 'Very light coffee needs an even grind', text: "So we've gone a little darker.", fix: 'A better grinder. The cheat sheet has them sorted by level.' });
    else if (s.limit === 'machine') out.push({ a: likes, b: ['YOUR MACHINE', s.machine.name], title: 'Light espresso needs steadier gear', text: "So we've gone a little darker.", fix: s.machine.builtin ? 'A separate grinder that goes finer.' : 'A machine that lets you set the temperature.' });
    else out.push({ a: likes, b: grinder, title: 'Light espresso needs a better grinder', text: "So we've gone a little darker.", fix: `A more precise grinder, like a ${s.type === 'hand' ? 'Kingrinder K6 or 1Zpresso J-Ultra' : 'DF64 or Niche Zero'}.` });
  }
  if (a.milk === 'always' && wantsLight(a)) out.push({ a: likes, b: ['YOU DRINK', 'Always with milk'], title: 'Milk drowns delicate coffee', text: c.milk >= 2 ? "So we've picked one that still comes through." : 'So this one will get a little lost.', fix: 'Keep a lighter bag for black cups.' });
  if (a.flavour === 'clean' && s.style === 'body') out.push({ a: likes, b: ['YOU BREW', 'Plunger or moka pot'], title: 'Plungers and moka pots add body', text: 'Expect a heavier cup than filter.', fix: 'A paper filter, like a pour-over or AeroPress.' });
  return out;
}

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

// Their setup in a few words, for the style card.
function setupLine(a, s) {
  const grinder = s.grinder ? s.grinder.name : { ground: 'Bought ground', builtin: 'Built-in grinder', electric: 'Electric grinder', hand: 'Hand grinder', blade: 'Blade grinder' }[a.grinder];
  const brew = s.machine ? s.machine.name : { espresso: 'Espresso', body: 'Plunger or moka' }[s.style] || 'Filter';
  return [brew, grinder].filter(Boolean).join(' · ');
}

/* ---------- Showing a coffee on the page ---------- */

const GO_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="square" aria-hidden="true"><path d="M5 12h14"/><path d="M13 6l6 6-6 6"/></svg>';

const money = (n) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;

// Tags the link, so roasters can see in their own stats that Brewlio sent someone.
function roasterLink(c) {
  const url = new URL(c.url);
  url.searchParams.set('utm_source', 'brewlio');
  url.searchParams.set('utm_medium', 'referral');
  return url.href.replace(/&/g, '&amp;');
}

if (typeof module !== 'undefined') module.exports = { matchCoffee, isMismatch, setupOf, brewTip, brewTitle, setupLine, PROCESS, fermentOf, LEVEL_WORDS };
