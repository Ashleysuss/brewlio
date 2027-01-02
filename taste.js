// Taste profiles: where someone's flavour wheel starts, how ratings move it, what their gear allows and which coffee to try next.
// There's no page code here, so the rules can be tested alone. Saving and signing in are in account.js.
const Taste = (() => {
  const nameOf = Object.fromEntries(FLAVOURS.map((f) => [f.id, f.name]));
  const coffee = (id) => COFFEES.find((c) => c.id === id);
  // answers: the last finished set. base: the wheel before ratings. lead: the flavour they turned up last. picks: finer flavours, newest last.
  // log: coffees they've tried. wasEase: how dark their last setup needed to go, set when they upgrade.
  // user: their account, once signed in. member: their profile is saved there. agreed: the email wording they ticked. synced: what the database has.
  // device: they signed up with an email, so their full profile is open and kept in this browser only.
  const blank = () => ({ user: '', email: '', member: false, device: false, agreed: '', later: false, synced: null, answers: null, wasEase: 0, base: null, lead: '', picks: [], log: [] });
  let st = blank();

  let matched = {};
  const match = () => { const k = JSON.stringify(st.answers); if (matched.k !== k) matched = { k, r: matchCoffee(st.answers) }; return matched.r; };

  /* ---------- Taste ---------- */
  const clamp = (n) => Math.max(0, Math.min(3, n));
  const words = (list) => list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`;
  const low = (ids) => ids.map((id) => nameOf[id].toLowerCase());

  // Where the wheel starts, from their answers.
  const START = {
    fruity: { citrus: 2, berries: 3, ripe: 3, dried: 1, chocolate: 0, nuts: 0, caramel: 1, floral: 1 },
    clean: { citrus: 2, berries: 1, ripe: 2, dried: 0, chocolate: 0, nuts: 0, caramel: 1, floral: 3 },
    chocolate: { citrus: 0, berries: 1, ripe: 0, dried: 1, chocolate: 3, nuts: 3, caramel: 2, floral: 0 },
    balanced: { citrus: 1, berries: 1, ripe: 2, dried: 1, chocolate: 2, nuts: 1, caramel: 3, floral: 1 },
    bold: { citrus: 0, berries: 0, ripe: 0, dried: 2, chocolate: 3, nuts: 2, caramel: 2, floral: 0 }
  };
  function startWheel(a, main) {
    const w = { ...(START[a.flavour] || START.balanced) };
    if (a.tang === 'love') w.citrus = clamp(w.citrus + 1);
    if (a.tang === 'no') w.citrus = 0;
    // The profile has to agree with the bag they were matched with: nothing in it is a "skip",
    // and at least one of its flavours is something they like.
    const inBag = flavoursIn(main);
    const least = inBag.some((f) => w[f] >= 2) ? 1 : 2;
    inBag.forEach((f) => { w[f] = Math.max(w[f], least); });
    return w;
  }
  const MOVES = { loved: 1, fine: 0, no: -1 };
  function moved() {
    const m = Object.fromEntries(FLAVOURS.map((f) => [f.id, 0]));
    st.log.forEach((e) => { if (MOVES[e.rating] && coffee(e.id)) flavoursIn(coffee(e.id)).forEach((f) => { m[f] += MOVES[e.rating]; }); });
    return m;
  }
  const taste = () => { const m = moved(); return Object.fromEntries(FLAVOURS.map((f) => [f.id, clamp((st.base?.[f.id] || 0) + m[f.id])])); };

  /* ---------- Gear rules ---------- */
  // Taste is theirs to change. How far each flavour fills depends on how many of its bags suit their setup:
  // nearly all opens every ring, under 3 in 4 stops at "Like it", under 4 in 10 stops at "It's okay".
  function reach(a, id) {
    const s = setupOf(a);
    const all = COFFEES.filter((c) => c.brews.includes(s.style) && flavoursIn(c).includes(id));
    const gear = all.filter((c) => c.level >= s.ease);
    const fits = gear.filter((c) => RULES.milk(c, a, s));
    const cap = (n) => n / all.length >= 0.75 ? 3 : n / all.length >= 0.4 ? 2 : 1;
    return { total: all.length, gear: gear.length, fits: fits.length, cap: cap(fits.length), why: cap(gear.length) < 3 ? 'gear' : cap(fits.length) < 3 ? 'milk' : '' };
  }
  // A flavour in the bag we matched them with is always within reach.
  function capsFor(a) {
    const inBag = flavoursIn(matchCoffee(a).main);
    return Object.fromEntries(FLAVOURS.map((f) => [f.id, Math.max(reach(a, f.id).cap, inBag.includes(f.id) ? 2 : 1)]));
  }
  let capped = {};
  const caps = () => { const k = JSON.stringify(st.answers); if (capped.k !== k) capped = { k, c: capsFor(st.answers) }; return capped.c; };
  // What they can taste at home today: what they want, as far as their gear goes.
  const homeTaste = () => { const t = taste(), c = caps(); return Object.fromEntries(FLAVOURS.map((f) => [f.id, Math.min(t[f.id], c[f.id])])); };
  const heldBack = () => { const t = taste(), c = caps(); return FLAVOURS.map((f) => f.id).filter((f) => t[f] > c[f]); };

  // The smallest upgrade that opens a flavour up, tried against the same rules as the match.
  const GRIND = {
    espresso: { electric: { starter: 'Breville Smart Grinder Pro', keen: 'DF54 or Eureka Mignon', serious: 'Niche Zero or DF83' }, hand: { starter: 'Timemore C3 ESP', keen: 'Kingrinder K6', serious: '1Zpresso J-Ultra' } },
    filter: { electric: { starter: 'Baratza Encore', keen: 'Fellow Ode Gen 2', serious: 'Timemore Sculptor 078' }, hand: { starter: 'Timemore C2 or C3', keen: 'Kingrinder K6', serious: '1Zpresso ZP6' } }
  };
  function upgradeFor(a, id) {
    const s = setupOf(a), was = reach(a, id).gear;
    const type = a.grinder === 'hand' ? 'hand' : 'electric';
    const grinders = ['starter', 'keen', 'serious'].map((level) => ({ grinder: type, level }));
    const clean = ({ grinder_id, mismatch, ...rest }) => rest;
    const best = (list) => { const r = list.map((x) => ({ x, n: reach(x.a, id) })).filter((y) => y.n.gear > was); return r.find((y) => y.n.gear / y.n.total >= 0.75) || r.sort((p, q) => q.n.gear - p.n.gear)[0]; };
    const names = (level) => GRIND[s.espresso ? 'espresso' : 'filter'][type][level];
    let hit = best(grinders.map((g) => ({ a: { ...clean(a), ...g }, text: `${a.grinder === 'builtin' ? 'A separate grinder' : 'A grinder'} like the ${names(g.level)}`, kind: 'grinder' })));
    if (!hit && s.espresso && a.machine) {
      const { machine, ...rest } = clean(a);
      hit = best([{ a: { ...rest, ...(a.grinder === 'builtin' ? { grinder: 'electric', level: 'keen' } : {}) }, text: 'A machine that lets you set the temperature', kind: 'machine' }])
        || best(grinders.map((g) => ({ a: { ...rest, ...g }, text: `A machine that lets you set the temperature, and a grinder like the ${names(g.level)}`, kind: 'machine' })));
    }
    return hit && { ...hit.x, opens: hit.n.gear, total: hit.n.total };
  }

  // A name for the shape of the wheel: its strongest side, then the next.
  function tasteName(t) {
    const sides = { fruit: t.berries + t.ripe, bright: t.citrus + t.floral, sweet: t.caramel + t.nuts, dark: t.chocolate + t.dried };
    const [a, b] = Object.entries(sides).sort((x, y) => y[1] - x[1]);
    if (!a[1]) return 'Wide open';
    if (b[1] === 0) return { fruit: 'All about the fruit', bright: 'Light and bright', sweet: 'Sweet and easy', dark: 'Dark and deep' }[a[0]];
    return {
      fruit: { bright: t.caramel + t.chocolate < 3 ? 'Bright, not sweet' : 'Bright and juicy', sweet: 'Ripe and sweet', dark: 'Fruit with depth' },
      bright: { fruit: 'Light and lively', sweet: 'Light and gentle', dark: 'Bright with an edge' },
      sweet: { fruit: 'Sweet and easy', bright: 'Sweet with a spark', dark: 'Sweet, not sharp' },
      dark: { sweet: 'Rich and mellow', fruit: 'Rich with a twist', bright: 'Big with an edge' }
    }[a[0]][b[0]];
  }

  // What to say in any shop, from the coffee they matched with.
  function askFor() {
    const { main: c, setup } = match();
    const process = { washed: ', washed', natural: ', natural', honey: ', honey process', anaerobic: ', anaerobic' }[c.process] || '';
    return `${LEVEL_WORDS[c.level]} roast${process}, for ${{ espresso: 'espresso', filter: 'filter', body: 'plunger or moka pot' }[setup.style]}`;
  }
  const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const ranked = (t) => FLAVOURS.map((f) => f.id).sort((a, b) => t[b] - t[a]);
  const liked = (t) => ranked(t).filter((f) => t[f] >= 2).slice(0, 3);
  // The lines under the wheel: what to go for, skip and ask for, and one coffee to try.
  function tips(t, ask, next) {
    const skip = ranked(t).filter((f) => t[f] === 0 && !flavoursIn(next).includes(f)).slice(0, 2);
    const row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
    return `<dl class="tips">${row('Go for', liked(t).length ? cap(words(low(liked(t)))) : 'Anything you like the sound of')}
      ${skip.length ? row('Skip', cap(words(low(skip)))) : ''}
      ${row('Ask for', ask)}${row('Try next', `<b>${next.name}</b>, ${next.roaster}`)}</dl>`;
  }
  const myTips = (t) => tips(t, askFor(), bestFit());
  // Before they sign up: their favourite flavour is real, the rest is covered.

  // One coffee that fits the wheel as it is now, and still suits their gear and milk.
  const tastesOf = (c, word) => new RegExp(`\\b${word}(?!dew|suckle| blossom)`, 'i').test(c.notes);
  const lastPick = () => { const p = st.picks.at(-1); return p && (!st.lead || FLAVOURS.find((f) => f.id === st.lead).finer.includes(p)) ? p : ''; };
  function bestFit() {
    const a = st.answers, r = match(), s = r.setup, t = homeTaste();
    // Never one they've logged, or one that's already on their results page.
    const seen = [r.main, ...r.others.map((o) => o.coffee)].map((c) => c.id).concat(st.log.map((e) => e.id));
    const last = lastPick();
    const score = (c) => {
      const f = flavoursIn(c);
      const like = f.reduce((sum, id) => sum + (t[id] ? t[id] - 1 : -2), 0) / Math.max(1, f.length);
      const finer = st.picks.filter((p) => tastesOf(c, p)).length + (last && tastesOf(c, last) ? 2 : 0);
      return like * 5 + finer * 4 - Math.abs(c.tang - TANG[a.tang || 'unsure']) * 0.3 + c.milk * ({ always: 1, sometimes: 0.3 }[a.milk] || 0);
    };
    const pool = COFFEES.filter((c) => c.brews.includes(s.style) && !seen.includes(c.id) && passes(c, a, s, ['gear', 'notOily']))
      .sort((x, y) => score(y) - score(x));
    const changed = Boolean(st.lead) || st.log.some((e) => MOVES[e.rating]);
    // Firm first, then let go of one rule at a time, least important last to go.
    const rules = [
      (c) => passes(c, a, s, ['someMilk']),
      (c) => a.funk === 'wild' || passes(c, a, s, ['notWild']),
      (c) => st.lead === 'citrus' || passes(c, a, s, ['tang']),
      // What they just turned up, so the wheel always does something.
      (c) => !st.lead || flavoursIn(c).includes(st.lead),
      // After an upgrade, a bag their old gear couldn't do.
      (c) => st.wasEase <= s.ease || c.level < st.wasEase,
      (c) => changed || passes(c, a, s, ['taste', 'notDark']),
      (c) => !flavoursIn(c).some((f) => t[f] === 0)
    ];
    for (let n = rules.length; n >= 0; n--) {
      const hit = pool.find((c) => rules.slice(0, n).every((ok) => ok(c)));
      if (hit) return hit;
    }
    return r.main;
  }
  function whyFit(c) {
    const t = homeTaste();
    if (!Object.values(taste()).some(Boolean)) return 'Picked from your answers, until you fill in your wheel.';
    const finer = st.picks.filter((p) => tastesOf(c, p)).map((p) => p.toLowerCase());
    if (finer.length) return `You picked ${words(finer.reverse().slice(0, 2))}.`;
    if (st.wasEase > match().setup.ease && c.level < st.wasEase) return 'Your old setup couldn\'t do this one.';
    const last = lastPick();
    if (last) return `Nothing with ${last.toLowerCase()} fits you right now, so this is the closest.`;
    const big = flavoursIn(c).filter((f) => t[f] >= 2).sort((a, b) => (b === st.lead) - (a === st.lead) || t[b] - t[a]).slice(0, 2);
    return big.length ? `You like ${words(low(big))}.` : 'The closest to your wheel that suits your gear.';
  }

  // A profile built from nothing but their answers.
  function begin(answers) {
    const { main } = matchCoffee(answers);
    return { answers: { ...answers }, wasEase: 0, base: startWheel(answers, main), lead: '', picks: [], log: [{ id: main.id, rating: '', note: '', bought: false }] };
  }

  return {
    get st() { return st; }, set st(next) { st = next; },
    blank, begin, nameOf, coffee, match, clamp, words, low, cap, START, startWheel, MOVES, moved, taste, reach, capsFor, caps, homeTaste, heldBack,
    upgradeFor, tasteName, askFor, ranked, liked, tips, myTips, bestFit, whyFit
  };
})();
