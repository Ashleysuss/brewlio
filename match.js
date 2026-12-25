// Brewlio matching: turns six answers into one coffee, plus two alternatives.
// The coffees are in coffees.js. There's no page code here, so the rules can be tested alone.

/* ---------- Grinders ---------- */
// espresso: 'yes', 'no', or 'addon' when it needs an extra part to do it well.
// ease: the lightest espresso roast that's still easy on it (0 light, 1 medium-light, 2 medium).

const GRINDERS = [
  { id: 'smart-grinder-pro', name: 'Breville Smart Grinder Pro', type: 'electric', espresso: 'yes', ease: 2 },
  { id: 'dose-control-pro', name: 'Breville Dose Control Pro', type: 'electric', espresso: 'yes', ease: 2 },
  { id: 'encore', name: 'Baratza Encore', type: 'electric', espresso: 'no' },
  { id: 'encore-esp', name: 'Baratza Encore ESP', type: 'electric', espresso: 'yes', ease: 2 },
  { id: 'dedica-grinder', name: "De'Longhi Dedica grinder", type: 'electric', espresso: 'yes', ease: 2 },
  { id: 'fellow-opus', name: 'Fellow Opus', type: 'electric', espresso: 'yes', ease: 2 },
  { id: 'df54', name: 'DF54', type: 'electric', espresso: 'yes', ease: 1 },
  { id: 'eureka-mignon', name: 'Eureka Mignon', type: 'electric', espresso: 'yes', ease: 1 },
  { id: 'varia-vs3', name: 'Varia VS3', type: 'electric', espresso: 'yes', ease: 1 },
  { id: 'df64', name: 'DF64', type: 'electric', espresso: 'yes', ease: 0 },
  { id: 'niche-zero', name: 'Niche Zero', type: 'electric', espresso: 'yes', ease: 0 },
  { id: 'fellow-ode', name: 'Fellow Ode Gen 2', type: 'electric', espresso: 'no' },
  { id: 'timemore-c2-c3', name: 'Timemore C2 or C3', type: 'hand', espresso: 'no' },
  { id: 'timemore-c3-esp', name: 'Timemore C3 ESP', type: 'hand', espresso: 'yes', ease: 2 },
  { id: 'q-air', name: '1Zpresso Q Air', type: 'hand', espresso: 'no' },
  { id: 'zp6', name: '1Zpresso ZP6', type: 'hand', espresso: 'no' },
  { id: 'j-ultra', name: '1Zpresso J-Ultra', type: 'hand', espresso: 'yes', ease: 1 },
  { id: 'k-ultra', name: '1Zpresso K-Ultra', type: 'hand', espresso: 'yes', ease: 1 },
  { id: 'kingrinder-k6', name: 'Kingrinder K6', type: 'hand', espresso: 'yes', ease: 1 },
  { id: 'comandante', name: 'Comandante C40', type: 'hand', espresso: 'addon', ease: 1 }
];

const findGrinder = (id) => GRINDERS.find(g => g.id === id) || null;

// Espresso on a grinder that can't go fine enough. The quiz stops and says so.
function isMismatch(a) {
  const g = findGrinder(a.model);
  return a.brew === 'espresso' && Boolean(g) && g.espresso === 'no';
}

function setupOf(a) {
  const grinder = findGrinder(a.model);
  const swapped = isMismatch(a) && a.mismatch === 'filter';
  const style = swapped ? 'filter' : ({ espresso: 'espresso', body: 'body' }[a.brew] || 'filter');
  const espresso = style === 'espresso';
  const ground = !a.grinder || a.grinder === 'ground' || (espresso && (a.grinder === 'blade' || isMismatch(a)));
  let ease = 0;
  if (espresso) ease = (!ground && grinder) ? grinder.ease : 2;
  else if (a.grinder === 'blade') ease = 1;
  return { style, espresso, ground, grinder, ease, swapped, unsure: espresso && a.model === 'unsure', type: a.grinder };
}

/* ---------- Scoring ---------- */

const TANG = { love: 3, little: 2, unsure: 1.5, no: 0 };

function scoreCoffee(c, a, s) {
  const taste = a.flavour ? c.taste[a.flavour] : c.taste.balanced;
  const tang = Math.abs(c.tang - TANG[a.tang || 'unsure']);
  const milk = c.milk * ({ always: 1.5, sometimes: 0.5 }[a.milk] || 0);
  return taste * 4 - tang * 1.5 + milk + problemNudge(c, a.problem);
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
  const main = best('gear', 'notDark', 'milk', 'tang', 'taste')[0]
    || best('gear', 'notDark', 'someMilk', 'tang', 'taste')[0]
    || best('gear', 'notDark', 'milk', 'tang')[0]
    || best('gear')[0];

  const others = [];
  const add = (list, how) => {
    const left = list.filter(c => c !== main && !others.some(o => o.coffee === c));
    if (others.length < 2 && left.length) {
      const seen = [main, ...others.map(o => o.coffee)].map(c => c.roaster);
      const pick = left.slice(0, 3).find(c => !seen.includes(c.roaster)) || left[0];
      others.push({ coffee: pick, how: how || howDifferent(pick, main) });
    }
  };
  // They wanted light, their grinder prefers medium, but they can still try: show the one they described.
  if (s.espresso && !s.ground && s.ease >= 2 && wantsLight(a) && a.milk !== 'always') {
    add(ranked.filter(c => c.level < s.ease && passes(c, a, s, ['tang', 'taste'])), 'What you asked for, but harder work');
  }
  // Then the next best that follow the same rules. One good alternative beats two padded ones.
  const good = best('gear', 'notDark', 'someMilk', 'tang', 'taste');
  add(good);
  add(good);
  if (!others.length) add(best('gear', 'notDark', 'someMilk', 'taste'));
  if (!others.length) add(best('gear', 'notDark', 'someMilk'));
  return { setup: s, main, why: whyFor(main, a, s), others };
}

/* ---------- Words ---------- */

const FLAVOUR_WORDS = { chocolate: 'chocolate and nuts', fruity: 'juicy fruit', clean: 'something clean and tea-like', balanced: 'something balanced', bold: 'something rich and heavy' };

// Three sentences or so: their taste, what their gear or milk changes, then their coffee now.
function whyFor(c, a, s) {
  const out = [];
  const fit = a.flavour ? c.taste[a.flavour] : 0;
  if (!a.flavour) out.push("You skipped the taste question, so here's an easy all-rounder.");
  else if (fit >= 3) out.push(`You wanted ${FLAVOUR_WORDS[a.flavour]}, and that's what this is.`);
  else if (fit === 2) out.push(`You wanted ${FLAVOUR_WORDS[a.flavour]}. This is the closest match for your setup.`);
  else out.push(`You wanted ${FLAVOUR_WORDS[a.flavour]}. That's a tough ask for your setup, so this is as close as we'd trust.`);

  const milky = a.milk === 'always';
  const grindFor = `Ask ${c.roaster} to grind it for ${s.espresso ? 'espresso' : a.brew === 'body' ? 'your plunger or moka pot' : 'filter'}.`;
  if (s.unsure) out.push('First, check your grinder is made for espresso.');
  else if (s.swapped) out.push(`Your ${s.grinder.name} is made for filter, so this suits it.`);
  else if (s.ground && s.espresso && wantsLight(a) && fit >= 2) out.push(`You can't adjust coffee that's already ground, so we've gone a little darker. ${grindFor}`);
  else if (s.ground) out.push(grindFor);
  else if (s.ease >= 1 && wantsLight(a) && !milky && (s.espresso ? s.ease >= 2 : true)) out.push(s.espresso ? 'Very light espresso is hard to get right on your grinder, so this one sits a little darker.' : 'Very light coffee needs an even grind, so this one sits a little darker.');
  if (s.style === 'filter' && c.roast.startsWith('Espresso,')) out.push("It's an espresso roast, but it makes a big, heavy filter too.");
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
  mixed: ['Washed and natural', 'A blend of both. Clean, with some extra sweetness.'],
  unknown: ['Not fully listed', "The roaster doesn't say for every bean in the blend."]
};

const BREW_TITLES = { sour: 'Fixing the sourness', bitter: 'Fixing the bitterness', weak: 'Fixing the weakness', different: 'Getting the same cup twice' };
const brewTitle = (a) => BREW_TITLES[a.problem] || 'How to brew it';

function brewTip(c, a, s) {
  let start = 'Start with 15 g of coffee to 250 g of hot water.';
  if (s.espresso) start = `Start with 18 g in and ${c.level <= 1 ? '45 g out. Go by taste, not the clock.' : '36 g out, in 25 to 30 seconds.'}`;
  else if (a.brew === 'body') start = "Plunger: 30 g to 500 g of water, for 4 minutes. Moka pot: fill the basket level and don't press it down.";
  else if (a.brew === 'batch') start = 'Start with 60 g of coffee per litre of water.';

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
  const brew = s.espresso ? 'Espresso' : s.style === 'body' ? 'Plunger or moka' : 'Filter';
  return ['For you: ' + brew, grinder, milk].filter(Boolean).join(' · ').toUpperCase();
}

if (typeof module !== 'undefined') module.exports = { matchCoffee, isMismatch, GRINDERS, brewTip, brewTitle, recap, PROCESS };
