// My profile: the flavour wheel, the coffee that fits it, their gear and the coffee log.
// The taste rules are in taste.js. Signing in and saving are in account.js.
{
  const T = Taste;
  const { nameOf, coffee, clamp, words, low, cap, moved, taste, reach, capsFor, caps, homeTaste, heldBack, upgradeFor, tasteName, bestFit, whyFit } = T;
  const { opened, waysOn, clearDevice, save, toast, signOut, deleteAccount, profileCard, teaserInto, goLink } = Account;
  const $ = (id) => document.getElementById(id);
  const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  // Deleting sits inside account settings, so nobody does it by accident. It's still theirs to do, without asking us.
  const settings = (what, act, stop) => `<div class="acct__more" id="acctMore" hidden><p>${stop}</p><button type="button" data-act="askdelete">Delete my ${what}</button></div>
          <div class="acct__sure" id="sure" role="alert" hidden><p><b>Delete ${act === 'delete' ? 'your account, wheel, ratings and notes' : 'your wheel, ratings and notes from this device'}?</b> This can't be undone.</p>
            <div><button type="button" data-act="keep">Keep it</button><button type="button" data-act="${act}">Yes, delete it</button></div></div>`;
  const SETTINGS = '<button type="button" data-act="settings" aria-expanded="false" aria-controls="acctMore">Account settings</button>';
  const STOP = 'To stop emails and keep your profile, write to <a href="mailto:hello@brewlio.com.au">hello@brewlio.com.au</a>.';
  const MINE = settings('account', 'delete', STOP);
  const MINE_DEVICE = settings('profile', 'cleardevice', `Deleting doesn't stop emails. For that, write to <a href="mailto:hello@brewlio.com.au">hello@brewlio.com.au</a>.`);

  /* ---------- My profile: the wheel, the coffee log and their account ---------- */
  const RATES = [['loved', 'Loved it'], ['fine', 'It was fine'], ['no', 'Not for me']];
  const logView = $('logView');
  let logWheel, picked = '';

  function drawProfile() {
    picked = '';
    gearOpen = false;
    logView.classList.toggle('log--out', !opened());
    if (!opened()) { drawSignedOut(); return; }
    logView.innerHTML = `
      <div class="log__taste">
        <p class="mono log__label">MY PROFILE</p>
        <h1 class="display" id="log-title" tabindex="-1"></h1>
        <p class="log__hint">Your taste can change any time. Tap the wheel, closer to the edge the more you like it.</p>
        <div id="logWheel"></div>
        <div class="clear"><p>Tap the same ring again to clear it.</p><button type="button" id="clearAll">Clear all</button></div>
        <div class="finer" id="finer" aria-live="polite"></div>
      </div>
      <div class="log__rest">
        <section class="fit" id="fit" aria-live="polite"></section>
        <section class="mygear" id="gear" aria-labelledby="gear-h"></section>
        <section class="tried" aria-labelledby="tried-title">
          <h2 class="display" id="tried-title" tabindex="-1">My coffee log</h2>
          <p>Every rating moves your wheel.</p>
          <div id="entries"></div>
          <label class="add" for="add">Add one you've had before
            <select id="add"></select>
          </label>
        </section>
        <section class="acct" aria-labelledby="acct-title">
          ${T.st.member ? `<h2 id="acct-title">Saved to your account</h2>
          <p>Signed in${T.st.email ? ` as ${esc(T.st.email)}` : ''}. Your profile, ratings and notes are private.</p>
          <div><a href="quiz.html?match=mine">See my match</a><button type="button" data-act="signout">Sign out</button>${SETTINGS}</div>
          ${MINE}` : `<h2 id="acct-title">Saved on this device</h2>
          <p>Signed up as ${esc(T.st.email)}. Your wheel, ratings and notes stay in this browser. Some browsers clear them if you don't visit for a week.</p>
          <div><a href="quiz.html?match=mine">See my match</a><button type="button" data-act="every" data-account hidden>Save to every device</button>${SETTINGS}</div>
          ${MINE_DEVICE}`}
        </section>
      </div>`;
    showAccount();
    logWheel = makeWheel($('logWheel'), { hint: 'Tap', onChange: setLevel });
    drawTaste();
    drawGear();
    drawEntries();
  }

  // Anything that needs an account waits until there's a way to sign in.
  const showAccount = () => waysOn().then((on) => logView.querySelectorAll('[data-account]').forEach((el) => { el.hidden = !on.apps.length && !on.link; }));

  // The profile tab for someone who hasn't signed up: their own preview if they have a match, or an example.
  function drawSignedOut() {
    const { user, email, base } = T.st;
    // Signed in but never said yes to emails, so there's nothing saved yet.
    const foot = user
      ? `<div class="acct"><p>You're signed in${email ? ` as ${esc(email)}` : ''}, but nothing is saved yet. ${base ? 'Save your profile to finish.' : 'Find your match to finish.'}</p>
          <div><button type="button" data-act="signout">Sign out</button>${SETTINGS}</div>${settings('account', 'delete', 'Deleting removes your sign-in and your email address.')}</div>`
      : '<p class="log__signin" data-account hidden>Already have a profile? <button type="button" data-act="signin">Sign in</button></p>';
    if (base) {
      logView.innerHTML = `<section class="notify unlock" id="tabTeaser" aria-labelledby="log-title"></section><div><a class="log__link" href="quiz.html?match=mine">Back to my match</a>${foot}</div>`;
      teaserInto($('tabTeaser'), 'log-title', 'h1');
      showAccount();
      return;
    }
    logView.innerHTML = `<div class="log__pitch"><h1 class="display" id="log-title" tabindex="-1">Get your personal taste profile</h1>
        <p>Made from your gear, your answers and every coffee you rate. Find your match, then sign up free. Signing up saves your profile.</p>${goLink('quiz.html', 'Get my taste profile')}${foot}</div>
      <div class="taste__card" id="tabCard"></div>`;
    profileCard($('tabCard'), false, 'h2');
    showAccount();
  }

  function drawTaste() {
    $('log-title').textContent = tasteName(homeTaste());
    logWheel.set(taste(), caps());
    $('clearAll').disabled = !Object.values(taste()).some(Boolean) && !T.st.picks.length;
    if (picked) logWheel.select(picked);
    drawFiner();
    const c = bestFit();
    const box = $('fit');
    if (box.dataset.id !== c.id) { box.classList.remove('is-new'); void box.offsetWidth; if (box.dataset.id) box.classList.add('is-new'); }
    box.dataset.id = c.id;
    box.innerHTML = `<div class="fit__body"><p class="mono tag">FITS YOU RIGHT NOW</p>
        <h2 class="display">${c.name}</h2>
        <p>${c.notes}</p>
        <p class="fit__why">${whyFit(c)} About ${money(c.price)} for ${c.size}.</p></div>
      <a class="bag__cta" href="${roasterLink(c)}" target="_blank" rel="noopener noreferrer" data-coffee="${c.id}"><span>See it at ${c.roaster}</span>${GO_ICON}</a>`;
  }

  function drawFiner() {
    const f = FLAVOURS.find((x) => x.id === picked);
    const box = $('finer');
    const held = heldBack();
    if (!f) {
      box.innerHTML = held.length
        ? `<p class="key"><i></i><span><b>${cap(words(low(held)))}</b> ${held.length > 1 ? 'are' : 'is'} held back by your setup. Tap ${held.length > 1 ? 'one' : 'it'} to see why.</span></p>`
        : `<p>${Object.values(taste()).some(Boolean) ? 'Pick a flavour to get more specific.' : 'Your wheel is clear. Tap what you like to start again.'}</p>`;
      return;
    }
    const n = taste()[f.id];
    const r = reach(T.st.answers, f.id);
    box.innerHTML = `<div class="finer__top"><b>${f.name}</b>
        <span>${n ? `<button type="button" class="finer__clear" data-clear aria-label="Clear ${f.name.toLowerCase()}">Clear</button>` : ''}<button type="button" data-step="-1" aria-label="Less ${f.name.toLowerCase()}" ${n === 0 ? 'disabled' : ''}>&minus;</button>
        <button type="button" data-step="1" aria-label="More ${f.name.toLowerCase()}" ${n === 3 ? 'disabled' : ''}>+</button></span></div>
      ${n > caps()[f.id] ? unlockBox(f, r) : ''}
      <p>Any you love most?</p>
      <div class="finer__chips">${f.finer.map((x) => `<button type="button" data-pick="${x}" aria-pressed="${T.st.picks.includes(x)}">${x}</button>`).join('')}</div>`;
  }

  // Why a flavour stops short, and the one thing that would open it up.
  function unlockBox(f, r) {
    const name = f.name.toLowerCase();
    if (r.why === 'milk') {
      return `<div class="held"><p class="mono tag">MILK HIDES THIS</p>
        <p>Only ${r.fits} of the ${r.total} ${name} bags still come through in milk.</p>
        <p><b>To open it up:</b> drink it black, even just some days.</p>
        <button type="button" class="held__go" data-act="black">I drink it black too</button></div>`;
    }
    const up = upgradeFor(T.st.answers, f.id);
    return `<div class="held"><p class="mono tag">YOUR GEAR ISN'T THERE YET</p>
      <p>Your setup suits ${r.gear} of the ${r.total} ${name} bags. The rest are lighter roasts, which need ${setupOf(T.st.answers).espresso ? 'a finer, steadier grind' : 'a more even grind'}.</p>
      ${up ? `<p><b>To open it up:</b> ${up.text.charAt(0).toLowerCase() + up.text.slice(1)}. That takes you to ${up.opens} of ${up.total}.</p>` : ''}
      <button type="button" class="held__go" data-act="upgraded">I've upgraded my gear</button>
      <a class="held__link" href="cheat-sheet.html#grinders">Compare grinders</a></div>`;
  }

  /* ---------- My gear ---------- */
  let gearOpen = false;
  const BREWERS = [['espresso', 'Espresso machine'], ['manual', 'Pour-over or AeroPress'], ['batch', 'Filter machine'], ['body', 'Plunger or moka pot']];
  const grinderValue = (a) => a.grinder_id ? `id:${a.grinder_id}` : ['electric', 'hand'].includes(a.grinder) ? `${a.grinder}:${a.level || 'unsure'}` : a.grinder || 'ground';
  function drawGear() {
    const a = T.st.answers;
    const box = $('gear');
    if (!gearOpen) {
      box.innerHTML = `<div class="mygear__top"><div><h2 id="gear-h">My gear</h2><p>${setupLine(a, setupOf(a))}</p></div><button type="button" data-act="editgear">Change</button></div>`;
      return;
    }
    const opt = (v, t, now) => `<option value="${v}" ${v === now ? 'selected' : ''}>${t}</option>`;
    const g = grinderValue(a);
    const use = a.brew === 'espresso' ? 'espresso' : 'filter';
    const levels = (type) => [...LEVELS.map((l) => opt(`${type}:${l.id}`, `${l.name}, like the ${LEVEL_EXAMPLES[use][type][l.id].split(', ')[0]}`, g)), ...(use === 'espresso' ? [opt(`${type}:filter`, 'Made for filter', g)] : []), opt(`${type}:unsure`, 'Not sure', g)].join('');
    box.innerHTML = `<h2 id="gear-h" tabindex="-1">My gear</h2>
      <form id="gearForm">
        <label for="gBrew">How you brew<select id="gBrew">${BREWERS.map(([v, t]) => opt(v, t, a.brew)).join('')}</select></label>
        ${a.brew === 'espresso' ? `<label for="gMachine">Your machine<select id="gMachine">${opt('', 'Not listed', a.machine || '')}${MACHINES.map((m) => opt(m.id, m.name, a.machine)).join('')}</select></label>` : ''}
        <label for="gGrind">Your grinder<select id="gGrind">
          ${a.grinder_id ? opt(g, findGrinder(a.grinder_id).name, g) : ''}
          ${opt('ground', 'None, I buy it ground', g)}${a.brew === 'espresso' ? opt('builtin', 'Built into my machine', g) : ''}${opt('blade', 'Blade grinder', g)}
          <optgroup label="Electric">${levels('electric')}</optgroup><optgroup label="Hand">${levels('hand')}</optgroup></select></label>
        <button type="submit" class="held__go">Save my gear</button>
      </form>`;
  }
  function setGear(next, text) {
    const before = capsFor(T.st.answers);
    const was = setupOf(T.st.answers), is = setupOf(next);
    T.st.wasEase = was.style === is.style && was.ease > is.ease ? was.ease : 0;
    T.st.answers = next;
    save();
    const after = capsFor(next);
    const opened = FLAVOURS.map((f) => f.id).filter((f) => after[f] > before[f]);
    const closed = FLAVOURS.map((f) => f.id).filter((f) => after[f] < before[f]);
    drawTaste();
    drawGear();
    logWheel.select(picked);
    toast(opened.length ? `${cap(words(low(opened)))} opened up.` : closed.length ? `${cap(words(low(closed)))} ${closed.length > 1 ? 'are' : 'is'} harder on that setup.` : text || 'Saved. Your wheel stays as it is.');
  }
  function saveGear() {
    const a = { ...T.st.answers };
    a.brew = $('gBrew').value;
    const machine = $('gMachine')?.value;
    if (a.brew === 'espresso' && machine) a.machine = machine; else delete a.machine;
    const [kind, rest] = $('gGrind').value.split(':');
    delete a.grinder_id; delete a.level; delete a.mismatch;
    if (kind === 'id') { a.grinder_id = rest; a.grinder = findGrinder(rest).type; }
    else { a.grinder = kind; if (rest) a.level = rest; }
    if (a.grinder === 'builtin' && a.brew !== 'espresso') a.grinder = 'ground';
    const wrong = isMismatch(a);
    if (wrong) a.mismatch = 'ground'; // that grinder can't do espresso, so assume the roaster grinds it
    gearOpen = false;
    setGear(a, wrong ? "That grinder can't do espresso, so we'll pick bags to buy ground." : '');
    $('gear').querySelector('button').focus({ preventScroll: true });
  }

  function setLevel(id, n) {
    if (n > taste()[id]) T.st.lead = id; else if (T.st.lead === id && n < 2) T.st.lead = '';
    T.st.base[id] = n - moved()[id]; // so the wheel lands exactly where they tapped
    if (n === 0) T.st.picks = T.st.picks.filter((p) => !FLAVOURS.find((f) => f.id === id).finer.includes(p));
    picked = id;
    save();
    drawTaste();
  }

  // Clearing always comes with an undo, so nobody loses a profile to a stray tap.
  function withUndo(change, text, focusOn) {
    const { answers, wasEase, base, lead, picks, log } = T.st;
    const before = JSON.stringify({ answers, wasEase, base, lead, picks, log });
    change();
    save();
    drawTaste();
    drawEntries();
    const target = focusOn && $(focusOn);
    if (target) target.focus({ preventScroll: true });
    toast(text, () => {
      Object.assign(T.st, JSON.parse(before));
      save();
      drawTaste();
      drawEntries();
      logWheel.select(picked);
      toast('Put back.');
    });
  }
  const clearAll = () => withUndo(() => {
    const m = moved();
    FLAVOURS.forEach((f) => { T.st.base[f.id] = -m[f.id]; }); // zero, whatever their ratings had added
    T.st.picks = [];
    T.st.lead = '';
    picked = '';
    logWheel.select('');
  }, 'Wheel cleared. Your coffees are still here.', 'log-title');
  const removeCoffee = (id) => withUndo(() => { T.st.log = T.st.log.filter((e) => e.id !== id); }, `${coffee(id)?.name || 'Coffee'} removed.`, 'tried-title');

  function drawEntries() {
    $('entries').innerHTML = T.st.log.map((e) => {
      const c = coffee(e.id) || { name: 'A coffee we no longer list', roaster: 'Your rating and note are still here', notes: 'They just can\'t move your wheel' };
      return `<article class="entry" data-id="${e.id}" aria-label="${esc(c.name)}">
        <div class="entry__head"><div><h3 class="display">${c.name}</h3><p>${c.roaster}. ${c.notes}.</p></div>
          <label class="entry__bought"><input type="checkbox" id="bought-${e.id}" data-bought ${e.bought ? 'checked' : ''}>Bought it</label></div>
        <div class="entry__rates" role="group" aria-label="How was it?">${RATES.map(([id, t]) => `<button type="button" data-rate="${id}" aria-pressed="${e.rating === id}">${t}</button>`).join('')}</div>
        <textarea id="note-${e.id}" data-note rows="1" maxlength="1000" aria-label="Your note on ${esc(c.name)}" placeholder="Add a note, only you see it">${esc(e.note)}</textarea>
        <button type="button" class="entry__remove" data-remove aria-label="Remove ${esc(c.name)}">Remove</button>
      </article>`;
    }).join('') || '<p>No coffees yet. Add one below.</p>';
    const left = COFFEES.filter((c) => !T.st.log.some((e) => e.id === c.id));
    const roasters = [...new Set(left.map((c) => c.roaster))].sort();
    $('add').innerHTML = `<option value="">Choose a coffee</option>${roasters.map((r) => `<optgroup label="${r}">${left.filter((c) => c.roaster === r).map((c) => `<option value="${c.id}">${c.name}${c.brews.includes('espresso') ? '' : ', filter'}</option>`).join('')}</optgroup>`).join('')}`;
  }

  function rate(id, rating) {
    const e = T.st.log.find((x) => x.id === id);
    const before = taste();
    e.rating = e.rating === rating ? '' : rating;
    save();
    const after = taste();
    const up = FLAVOURS.filter((f) => after[f.id] > before[f.id]).map((f) => f.id);
    const down = FLAVOURS.filter((f) => after[f.id] < before[f.id]).map((f) => f.id);
    drawTaste();
    drawEntries();
    $('entries').querySelector(`[data-id="${id}"] [data-rate="${rating}"]`).focus({ preventScroll: true });
    const said = [up.length && `${words(low(up))} went up`, down.length && `${words(low(down))} went down`].filter(Boolean).join(', ');
    toast(said ? said.charAt(0).toUpperCase() + said.slice(1) + ' on your wheel.' : 'Saved. Your wheel stays as it is.');
  }

  logView.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'clearAll') clearAll();
    else if ('remove' in b.dataset) removeCoffee(b.closest('.entry').dataset.id);
    else if ('clear' in b.dataset) { const id = picked; withUndo(() => setLevel(id, 0), `${nameOf[id]} cleared.`); logView.querySelector('[data-step="1"]').focus({ preventScroll: true }); }
    else if (b.dataset.step) {
      setLevel(picked, clamp(taste()[picked] + Number(b.dataset.step)));
      (logView.querySelector(`[data-step="${b.dataset.step}"]:not([disabled])`) || logView.querySelector('[data-step]:not([disabled])')).focus({ preventScroll: true });
    } else if (b.dataset.pick) {
      const p = b.dataset.pick;
      T.st.picks = T.st.picks.includes(p) ? T.st.picks.filter((x) => x !== p) : [...T.st.picks, p];
      if (T.st.picks.includes(p)) T.st.lead = picked;
      save();
      if (taste()[picked] === 0) setLevel(picked, 2); else drawTaste();
      logView.querySelector(`[data-pick="${p}"]`).focus({ preventScroll: true });
    } else if (b.dataset.rate) rate(b.closest('.entry').dataset.id, b.dataset.rate);
  });
  logView.addEventListener('input', (e) => {
    const box = e.target.closest('.entry');
    if (!box) return;
    const entry = T.st.log.find((x) => x.id === box.dataset.id);
    if ('note' in e.target.dataset) entry.note = e.target.value;
    if ('bought' in e.target.dataset) entry.bought = e.target.checked;
    save();
  });
  logView.addEventListener('submit', (e) => { e.preventDefault(); if (e.target.id === 'gearForm') saveGear(); });
  logView.addEventListener('change', (e) => {
    // The machine and grinder choices depend on how they brew.
    if (e.target.id === 'gBrew') {
      const keep = T.st.answers;
      const brew = e.target.value;
      T.st.answers = { ...keep, brew, ...(keep.grinder === 'builtin' && brew !== 'espresso' ? { grinder: 'ground' } : {}) };
      drawGear();
      T.st.answers = keep;
      $('gBrew').focus();
      return;
    }
    if (e.target.id !== 'add' || !e.target.value) return;
    const id = e.target.value;
    T.st.log.push({ id, rating: '', note: '', bought: false });
    save();
    drawTaste();
    drawEntries();
    $('entries').querySelector(`[data-id="${id}"] [data-rate]`).focus();
  });

  /* ---------- Buttons only this page has ---------- */
  Object.assign(Account.acts, {
    signout: () => signOut().catch(oops),
    editgear: () => { gearOpen = true; drawGear(); $('gear-h').focus({ preventScroll: true }); },
    upgraded: () => { gearOpen = true; drawGear(); $('gear').scrollIntoView({ block: 'center' }); $('gGrind').focus({ preventScroll: true }); },
    black: () => setGear({ ...T.st.answers, milk: 'sometimes' }),
    settings: (button) => {
      const open = $('acctMore').hidden;
      $('acctMore').hidden = !open;
      $('sure').hidden = true;
      button.setAttribute('aria-expanded', open);
    },
    askdelete: () => { $('sure').hidden = false; $('sure').querySelector('button').focus(); },
    keep: () => { $('sure').hidden = true; logView.querySelector('[data-act="askdelete"]').focus(); },
    cleardevice: clearDevice,
    delete: (b) => { b.disabled = true; deleteAccount().catch((err) => { b.disabled = false; oops(err); }); },
    saved: () => { drawProfile(); toast('Your profile is saved.'); }
  });
  function oops(err) {
    console.warn(err);
    toast('Something went wrong. Try again in a moment.');
  }

  logView.addEventListener('click', (e) => { const c = e.target.closest('[data-coffee]'); if (c) Account.step(c.dataset.coffee, 'roaster_click'); });

  /* ---------- Opening the page ---------- */
  const shown = () => JSON.stringify([T.st.member, T.st.user, T.st.answers, T.st.base, T.st.picks, T.st.log]);
  function askToOpen(token) {
    logView.classList.add('log--out');
    logView.innerHTML = `<div class="log__pitch"><h1 class="display" id="log-title" tabindex="-1">Your profile is ready</h1>
        <p>Tap to sign in and open it on this device.</p><button type="button" class="unlock__go" id="openIt"><span>Open my profile</span>${GO_ICON}</button></div>`;
    $('openIt').addEventListener('click', async () => {
      logView.innerHTML = '<p class="log__wait" role="status">Opening your profile.</p>';
      try {
        const db = await Account.connect();
        const { error } = await db.auth.verifyOtp({ token_hash: token, type: 'email' });
        if (error) throw error;
        await arrive();
      } catch (err) {
        console.warn(err);
        drawProfile();
        toast('That link has expired or been used. Get a new one.');
      }
    });
  }
  // Just signed in: open their profile, or finish what's missing.
  async function arrive() {
    await Account.settle();
    drawProfile();
    $('log-title').focus({ preventScroll: true });
    if (T.st.member) toast('Signed in. Your profile is saved.');
    else if (T.st.base) Account.acts.ask();
  }
  async function open() {
    Account.readLink();
    const back = new URLSearchParams(location.search);
    const code = back.get('code');
    const token = back.get('token_hash');
    const failed = back.has('error') || /error=/.test(location.hash);
    if (code || failed || token) history.replaceState(null, '', location.pathname);
    if (failed) { drawProfile(); toast("That sign-in didn't finish. Try again."); return; }
    // Some email apps open links to check them, and each link works once. So it waits for a tap.
    if (token) { askToOpen(token); return; }
    if (!code) {
      drawProfile();
      if (!T.st.user) return; // nobody's signed in here, so there's nothing to fetch
    } else logView.innerHTML = '<p class="log__wait" role="status">Opening your profile.</p>';
    const before = shown();
    try {
      if (code) {
        const db = await Account.connect();
        const { error } = await db.auth.exchangeCodeForSession(code);
        if (error) throw error;
        await arrive();
        return;
      }
      await Account.settle();
      if (shown() !== before) drawProfile();
    } catch (err) {
      if (code) drawProfile();
      oops(err);
    }
  }
  open();
}
