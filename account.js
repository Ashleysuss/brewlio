// Signing up, signing in and saving taste profiles. The home page, the result page and My profile all use it.
// The taste rules are in taste.js. Signing up with an email opens someone's profile and keeps it in this browser.
// Signing in with Google saves it to an account in Supabase, so it's on every device. Google only shows once it's switched on there.
const Account = (() => {
  const DB_URL = 'https://opledkjivawysybvbqxe.supabase.co';
  const DB_KEY = 'sb_publishable_FxH-YkKnC8mZD8R0hSgXEg_mgrR20K_';
  const DB_JS = 'vendor/supabase.js?v=2.119.2'; // our own copy, so nobody else can change it
  const KEY = 'brewlio_profile';
  const NOTICE = 'brewlio_notice'; // a message for the next page
  const $ = (id) => document.getElementById(id);
  const LOCK = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="square" aria-hidden="true"><path d="M5 11h14v9H5zM8 11V7a4 4 0 0 1 8 0v4"/></svg>';

  // Private browsing can block storage. The page should still work without it.
  const box = (name) => ({
    get(key) { try { return window[name].getItem(key); } catch (e) { return null; } },
    set(key, value) { try { window[name].setItem(key, value); } catch (e) {} },
    remove(key) { try { window[name].removeItem(key); } catch (e) {} }
  });
  const local = box('localStorage');
  const tab = box('sessionStorage');

  try { Taste.st = { ...Taste.blank(), ...JSON.parse(local.get(KEY)) }; } catch (e) {}
  // Whether their full profile is open.
  const opened = () => Taste.st.member || Taste.st.device;
  const keep = () => local.set(KEY, JSON.stringify(Taste.st));

  /* ---------- The database ---------- */
  let client = null;
  function connect() {
    client = client || new Promise((resolve, reject) => {
      const make = () => resolve(window.supabase.createClient(DB_URL, DB_KEY, {
        auth: { flowType: 'pkce', storageKey: 'brewlio-auth', detectSessionInUrl: false },
        // Lets a save finish even if they close the page straight after.
        global: { fetch: (url, options) => fetch(url, { ...options, keepalive: true }) }
      }));
      if (window.supabase?.createClient) { make(); return; }
      const script = document.createElement('script');
      script.src = DB_JS;
      script.onload = make;
      script.onerror = () => { client = null; script.remove(); reject(new Error('library did not load')); };
      document.head.appendChild(script);
    });
    return client;
  }
  const ok = ({ data, error }) => { if (error) throw error; return data; };

  const fields = (s) => ({ answers: s.answers, wheel: s.base, picks: s.picks, lead: s.lead, was_ease: s.wasEase });
  const entry = (e) => ({ rating: e.rating || null, bought: Boolean(e.bought), note: (e.note || '').slice(0, 1000) });
  const snapshot = (s) => JSON.parse(JSON.stringify({ ...fields(s), log: Object.fromEntries(s.log.map((e) => [e.id, entry(e)])) }));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  async function fetchSaved(db, user) {
    const [row] = ok(await db.from('profiles').select('answers, wheel, picks, lead, was_ease').eq('user_id', user));
    if (!row) return null;
    const log = ok(await db.from('coffee_log').select('coffee_id, rating, bought, note').eq('user_id', user).order('created_at').order('coffee_id'));
    return { answers: row.answers, base: row.wheel, picks: row.picks, lead: row.lead, wasEase: row.was_ease, log: log.map((e) => ({ id: e.coffee_id, rating: e.rating || '', bought: e.bought, note: e.note })) };
  }

  // Sends only what changed since the last save, so two devices don't undo each other.
  let running = null;
  let timer = null;
  let troubled = false;
  async function send() {
    const st = Taste.st;
    if (!st.member) return;
    const db = await connect();
    const was = st.synced || { log: {} };
    const now = snapshot(st);
    const changed = Object.fromEntries(Object.keys(fields(st)).filter((k) => !same(was[k], now[k])).map((k) => [k, now[k]]));
    if (Object.keys(changed).length) ok(await db.from('profiles').update(changed).eq('user_id', st.user));
    const log = db.from.bind(db, 'coffee_log');
    const gone = Object.keys(was.log).filter((id) => !now.log[id]);
    if (gone.length) ok(await log().delete().eq('user_id', st.user).in('coffee_id', gone));
    for (const [id, e] of Object.entries(now.log)) {
      if (!was.log[id]) {
        const { error } = await log().insert({ user_id: st.user, coffee_id: id, ...e });
        if (error?.code === '23505') ok(await log().update(e).eq('user_id', st.user).eq('coffee_id', id)); // already added on another device
        else if (error) throw error;
      } else if (!same(was.log[id], e)) ok(await log().update(e).eq('user_id', st.user).eq('coffee_id', id));
    }
    if (Taste.st.user === st.user) { Taste.st.synced = now; keep(); }
  }
  async function sync() {
    clearTimeout(timer);
    timer = null;
    while (running) await running.catch(() => {});
    running = send();
    try {
      await running;
      troubled = false;
    } catch (err) {
      console.warn('Save failed:', err);
      if (!troubled) toast("That didn't save. We'll try again.");
      troubled = true;
      clearTimeout(timer);
      timer = setTimeout(sync, 15000);
      throw err;
    } finally {
      running = null;
    }
  }
  const pending = () => Taste.st.member && !same(Taste.st.synced, snapshot(Taste.st));
  function save() {
    keep();
    if (!Taste.st.member) return;
    clearTimeout(timer);
    timer = setTimeout(() => { sync().catch(() => {}); }, 700);
  }
  // Changes that didn't make it before the last page closed.
  if (pending()) setTimeout(() => sync().catch(() => {}), 0);
  addEventListener('pagehide', () => { if (timer && pending()) sync().catch(() => {}); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer && pending()) sync().catch(() => {}); });

  async function createProfile() {
    const st = Taste.st;
    const db = await connect();
    ok(await db.from('profiles').insert({ user_id: st.user, ...fields(st), agreed_to: st.agreed }));
    Object.assign(st, { member: true, synced: { ...snapshot(st), log: {} } });
    keep();
    step('saved');
    await sync().catch(() => {}); // the coffee log tries again by itself
  }

  // After Google sends them back, and each time they open My profile: lines up this browser with their account.
  async function settle() {
    const db = await connect();
    const { session } = ok(await db.auth.getSession());
    const st = Taste.st;
    if (!session) {
      // Signed out somewhere else, or their sign-in ran out.
      if (st.user) { Taste.st = Taste.blank(); keep(); }
      return;
    }
    const user = session.user.id;
    const who = { user, email: session.user.email || '' };
    if (st.member && st.user === user && pending()) await sync();
    const saved = await fetchSaved(db, user);
    const mine = st.user && st.user !== user ? Taste.blank() : st; // someone else used this browser
    if (saved) {
      const newMatch = !mine.member && mine.base;
      Taste.st = { ...Taste.blank(), ...who, ...saved, member: true };
      Taste.st.synced = snapshot(Taste.st);
      if (newMatch) {
        // They answered the questions before signing in, so bring that match with them.
        Taste.st.answers = mine.answers;
        mine.log.forEach((e) => { if (!Taste.st.log.some((x) => x.id === e.id)) Taste.st.log.push(e); });
        keep();
        await sync();
      }
      keep();
      return;
    }
    // Signed in, with nothing saved yet.
    Taste.st = { ...(mine.member ? Taste.blank() : mine), ...who, member: false, synced: null };
    keep();
    if (Taste.st.base && Taste.st.agreed) await createProfile();
  }

  async function signOut(text = 'Signed out. Your profile is still saved.') {
    const db = await connect();
    if (pending()) await sync();
    await db.auth.signOut({ scope: 'local' });
    Taste.st = Taste.blank();
    local.remove(KEY);
    tab.set(NOTICE, text);
    location.href = 'index.html';
  }
  async function deleteAccount() {
    const db = await connect();
    clearTimeout(timer);
    ok(await db.rpc('delete_my_account'));
    Taste.st.member = false;
    await signOut('Deleted. Your profile is gone.');
  }

  // Whether Google sign-in is switched on in Supabase. If we can't tell, leave it out.
  let googleOn;
  const googleReady = () => googleOn = googleOn || fetch(`${DB_URL}/auth/v1/settings`, { headers: { apikey: DB_KEY } })
    .then((r) => r.json()).then((s) => s.external?.google === true).catch(() => false);

  /* ---------- Counting, with nothing that says who they are ---------- */
  function step(value, type = 'answer') {
    const id = local.get('brewlio_sid') || 'no-storage';
    fetch(`${DB_URL}/rest/v1/quiz_events`, {
      method: 'POST',
      keepalive: true,
      headers: { apikey: DB_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ submission_id: tab.get('brewlio_runId') || id, session_id: id, page: location.pathname, derived: { event_type: type, question: 'profile', ...(value ? { value } : {}) } })
    }).catch(() => {});
  }

  /* ---------- A short message at the bottom of the screen ---------- */
  let toastBox;
  let toastTimer;
  function toast(text, undo) {
    if (!toastBox) return;
    toastBox.textContent = text;
    if (undo) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = 'Undo';
      b.addEventListener('click', undo);
      toastBox.append(b);
    }
    toastBox.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastBox.hidden = true; }, undo ? 8000 : 4000);
  }

  /* ---------- Sign up and sign in ---------- */
  // Google won't let people sign in from inside another app, and that's where most social visitors are.
  const APP = [[/Instagram/i, 'Instagram'], [/musical_ly|TikTok|BytedanceWebview/i, 'TikTok'], [/FBAN|FBAV|FB_IAB/i, 'Facebook'], [/Snapchat/i, 'Snapchat'], [/; wv\)/i, 'this app']].find(([test]) => test.test(navigator.userAgent))?.[1];
  const CARRY = ['brew', 'machine', 'grinder', 'grinder_id', 'level', 'mismatch', 'milk', 'flavour', 'tang', 'funk', 'problem'];
  // A link that rebuilds their match in another browser.
  const myLink = () => {
    const a = Taste.st.member ? null : Taste.st.answers;
    return `${location.origin}/profile.html${a ? `#mine=${CARRY.filter((k) => a[k]).map((k) => `${k}.${a[k]}`).join('~')}` : ''}`;
  };
  const CHOICES = { brew: ['espresso', 'manual', 'batch', 'body'], grinder: ['ground', 'builtin', 'electric', 'hand', 'blade'], level: ['basic', 'starter', 'keen', 'serious', 'filter', 'unsure'], mismatch: ['filter', 'ground'], milk: ['black', 'sometimes', 'always'], flavour: ['chocolate', 'fruity', 'clean', 'balanced', 'bold'], tang: ['love', 'little', 'no', 'unsure'], funk: ['classic', 'fruity', 'wild', 'any'], problem: ['sour', 'bitter', 'weak', 'different', 'bored'] };
  function readLink() {
    const text = location.hash.match(/^#mine=([a-z0-9_.~-]{1,600})$/)?.[1];
    if (!text) return;
    history.replaceState(null, '', location.pathname);
    if (Taste.st.user) return;
    const a = {};
    text.split('~').forEach((part) => {
      const [k, v] = part.split('.');
      if (CHOICES[k]?.includes(v) || (k === 'grinder_id' && findGrinder(v)) || (k === 'machine' && findMachine(v))) a[k] = v;
    });
    if (!a.brew && !a.grinder_id) return;
    Taste.st = { ...Taste.blank(), ...Taste.begin(a) };
    keep();
  }

  let sheet, tell;
  let mode = 'new'; // new: signing up. back: signing in again. finish: signed in, but hasn't said yes to emails.
  function build() {
    toastBox = document.createElement('div');
    toastBox.className = 'toast';
    toastBox.setAttribute('role', 'status');
    toastBox.hidden = true;
    sheet = document.createElement('dialog');
    sheet.className = 'sheet';
    sheet.setAttribute('aria-labelledby', 'signin-title');
    sheet.innerHTML = `<h2 class="display" id="signin-title" tabindex="-1"></h2>
      <p class="sheet__lead" id="sheetLead"></p>
      <div id="tellBox">
        <label class="sheet__tick" for="tell"><input type="checkbox" id="tell" aria-describedby="tellError"><span id="tellText">Yes, send me emails from Brewlio. I can unsubscribe anytime.</span></label>
        <p class="sheet__error" id="tellError" role="alert" hidden>Tick this to sign up.</p>
      </div>
      <div class="sheet__ways">
        <button type="button" class="sheet__main" data-act="google">Continue with Google</button>
        <button type="button" class="sheet__main" data-act="finish">Save my profile</button>
        <form class="sheet__email" id="emailForm" novalidate>
          <label for="emailIn">Your email</label>
          <input type="email" id="emailIn" autocomplete="email" placeholder="you@example.com" aria-describedby="emailError">
          <p class="sheet__error sheet__error--flat" id="emailError" role="alert" hidden>That email doesn't look right. Check it and try again.</p>
          <button type="submit" class="sheet__main" id="emailSend">Save my profile</button>
        </form>
        <div class="sheet__app" id="sheetApp">
          <p>You're inside ${APP || 'an app'}. To keep your profile in Safari or Chrome instead, copy this link and sign up there. <span id="appMatch">Your match comes with you.</span></p>
          <button type="button" class="sheet__second" data-act="copylink">Copy my link</button>
          <input type="text" id="linkOut" aria-label="Your link" readonly hidden>
        </div>
      </div>
      <p class="sheet__error sheet__error--flat" id="signinError" role="alert" hidden></p>
      <div class="sheet__foot"><a href="privacy.html">Privacy</a><button type="button" data-act="close">Not now</button></div>`;
    document.body.append(sheet, toastBox);
    tell = $('tell');
    $('emailForm').addEventListener('submit', (e) => { e.preventDefault(); emailSignUp(); });
    tell.addEventListener('change', () => { if (tell.checked) { $('tellError').hidden = true; tell.removeAttribute('aria-invalid'); } });
  }

  function openSheet(how) {
    mode = Taste.st.user && !Taste.st.member ? 'finish' : how;
    const away = Boolean(APP) && mode !== 'finish';
    $('signin-title').textContent = { new: 'Save your taste profile', back: 'Welcome back', finish: 'One last thing' }[mode];
    $('sheetLead').textContent = {
      new: 'Signing up opens the full profile and keeps it on this device. It gets better with every coffee you rate.',
      back: 'Sign in with Google, and your profile is right where you left it.',
      finish: "You're signed in. Tick the box and your taste profile is saved."
    }[mode];
    $('tellBox').hidden = mode === 'back'; // they already said yes when they signed up
    $('tellError').hidden = true;
    tell.checked = false;
    tell.removeAttribute('aria-invalid');
    $('signinError').hidden = true;
    $('emailForm').hidden = mode !== 'new';
    $('emailError').hidden = true;
    const google = sheet.querySelector('[data-act="google"]');
    google.hidden = true;
    if (mode !== 'finish' && !away) googleReady().then((on) => {
      google.hidden = !on;
      if (on && mode === 'new') $('sheetLead').textContent = 'Signing up opens the full profile. Google keeps it on every device, email keeps it on this one.';
    });
    sheet.querySelector('[data-act="finish"]').hidden = mode !== 'finish';
    $('sheetApp').hidden = !away || mode === 'back';
    $('appMatch').hidden = mode === 'back' || !Taste.st.answers;
    Taste.st.agreed = '';
    keep();
    sheet.showModal();
    $('signin-title').focus();
    step({ new: 'open', back: 'sign_in', finish: 'finish' }[mode] + (away ? '_in_app' : ''));
  }
  // Opting in to emails is part of signing up, so the tick is required.
  function optedIn() {
    if (mode === 'back' || Taste.st.device) return true;
    if (tell.checked) { Taste.st.agreed = $('tellText').textContent.trim(); keep(); return true; }
    $('tellError').hidden = false;
    tell.setAttribute('aria-invalid', 'true');
    tell.focus();
    return false;
  }
  // Keeps their email and their yes, then opens the profile in this browser. There's no account, so nothing to sign in to.
  function emailSignUp() {
    if (!optedIn()) return;
    const input = $('emailIn');
    const email = input.value.trim();
    const fine = /^[a-z0-9_][a-z0-9._%+'&/=?^{|}~!#$*-]*@[a-z0-9.-]+\.[a-z]{2,}$/i.test(email) && email.length <= 254;
    $('emailError').hidden = fine;
    input.toggleAttribute('aria-invalid', !fine);
    if (!fine) { input.focus(); return; }
    step('email');
    busy($('emailSend'), async () => {
      const st = Taste.st;
      const { main, style } = Taste.match();
      const id = local.get('brewlio_sid') || 'no-storage';
      const r = await fetch(`${DB_URL}/rest/v1/email_signups`, {
        method: 'POST',
        headers: { apikey: DB_KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ email, session_id: id, submission_id: tab.get('brewlio_runId') || id, source: 'quiz_result', style: style.name, coffee: main.id, answers: st.answers, consent_text: st.agreed, wants_monthly: false })
      });
      if (!r.ok && r.status !== 409) throw new Error(r.status); // 409: already on the list, which is fine
      Object.assign(st, { device: true, email });
      keep();
      step('saved_email');
      sheet.close();
      if (acts.saved) acts.saved(); else location.href = 'profile.html';
    });
  }
  async function busy(button, job) {
    const was = button.textContent;
    button.disabled = true;
    button.textContent = 'One moment';
    $('signinError').hidden = true;
    try {
      await job();
    } catch (err) {
      console.warn('Sign-in failed:', err);
      $('signinError').textContent = 'Something went wrong. Try again in a moment.';
      $('signinError').hidden = false;
      if (!sheet.open) toast('Something went wrong. Try again in a moment.');
    } finally {
      button.disabled = false;
      button.textContent = was;
    }
  }

  const acts = {
    ask: () => openSheet('new'),
    signin: () => openSheet('back'),
    later: () => { Taste.st.later = true; keep(); step('later'); drawPanel(); $('unlock-title').focus({ preventScroll: true }); },
    close: () => sheet.close(),
    google: (button) => {
      if (!optedIn()) return;
      step('google');
      busy(button, async () => {
        const db = await connect();
        ok(await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${location.origin}/profile.html` } }));
        await new Promise((r) => setTimeout(r, 6000)); // the page is on its way to Google
      });
    },
    finish: (button) => {
      if (!optedIn()) return;
      busy(button, async () => {
        await createProfile();
        sheet.close();
        if (acts.saved) acts.saved(); else location.href = 'profile.html';
      });
    },
    copylink: async () => {
      const out = $('linkOut');
      out.value = myLink();
      out.hidden = false;
      let copied = false;
      try { await navigator.clipboard.writeText(out.value); copied = true; } catch (e) { out.focus(); out.select(); try { copied = document.execCommand('copy'); } catch (err) {} }
      sheet.querySelector('[data-act="copylink"]').textContent = copied ? 'Copied. Now open your browser.' : 'Press and hold the link to copy it';
      step('copy_link');
    }
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (b && acts[b.dataset.act]) { e.preventDefault(); acts[b.dataset.act](b); }
  });

  /* ---------- Drawing a profile ---------- */
  const { nameOf, cap, ranked, liked, tips, myTips, tasteName, homeTaste, taste, caps, heldBack, askFor, bestFit, coffee, START } = Taste;
  const goButton = (act, text) => `<button type="button" class="unlock__go" data-act="${act}"><span>${text}</span>${GO_ICON}</button>`;
  const goLink = (href, text) => `<a class="unlock__go" href="${href}"><span>${text}</span>${GO_ICON}</a>`;

  // Before they sign up: their favourite flavour is real, the rest is covered.
  const covered = (w) => `<span class="covered covered--${w}"></span>`;
  const teaser = (t, top) => `<dl class="tips">
      <div><dt>Go for</dt><dd>${cap(nameOf[top].toLowerCase())}${liked(t).length > 1 ? `, ${covered('s')}` : ''}</dd></div>
      ${ranked(t).some((f) => t[f] === 0) ? `<div><dt>Skip</dt><dd>${covered('m')}</dd></div>` : ''}
      <div><dt>Ask for</dt><dd>${covered('xl')}</dd></div>
      <div><dt>Try next</dt><dd>${covered('l')}</dd></div></dl><p class="visually-hidden">The rest opens when you sign up.</p>`;
  function teaserInto(el, id, heading, canWait) {
    const t = homeTaste(), top = ranked(t)[0];
    el.innerHTML = `<div class="notify__copy">
        <${heading} class="display" id="${id}" tabindex="-1">Your personal taste profile</${heading}>
        <p class="notify__text">You're big on <b>${nameOf[top].toLowerCase()}</b>. Sign up to save your profile and see the rest.</p>
        <div class="teaser__wheel"></div>
      </div>
      <div class="notify__form">
        ${teaser(t, top)}
        ${goButton('ask', 'Save and see my profile')}
        <div class="unlock__foot"><span>Free. Saved for next time.</span>${canWait ? '<button type="button" data-act="later">Not now</button>' : ''}</div>
      </div>`;
    makeWheel(el.querySelector('.teaser__wheel'), { locked: LOCK }).set({ [top]: t[top] });
  }

  const EXAMPLES = [
    [START.fruity, 'Light roast, washed, for filter', 'industry-kagumoini'],
    [START.chocolate, 'Medium-dark roast, for espresso', 'code-black-ex-wife'],
    [START.clean, 'Light roast, washed, for filter', 'market-lane-lomaverde'],
    [START.bold, 'Medium-dark roast, for espresso', 'padre-troublemaker']
  ].filter(([, , id]) => coffee(id));
  let exampleTimer;
  // A profile card. Examples take turns; a member sees their own.
  function profileCard(el, mine, heading = 'h3') {
    clearInterval(exampleTimer);
    el.innerHTML = `<p class="mono tag">${mine ? 'MADE FOR YOU' : 'EXAMPLE PROFILE'}</p><${heading} class="display taste__name"></${heading}><div></div><div></div>`;
    const [, name, wheelBox, tipsBox] = el.children;
    const wheel = makeWheel(wheelBox, {});
    const put = (t, ask, c) => { wheel.set(t); name.textContent = tasteName(t); tipsBox.innerHTML = tips(t, ask, c); };
    el.style.minHeight = '';
    if (mine) { put(homeTaste(), askFor(), bestFit()); wheel.set(taste(), caps()); return; }
    const example = (i) => put(EXAMPLES[i][0], EXAMPLES[i][1], coffee(EXAMPLES[i][2]));
    // Hold the tallest example's height, so the page doesn't jump as they change.
    el.style.minHeight = `${Math.max(...EXAMPLES.map((_, i) => { example(i); return el.offsetHeight; }))}px`;
    let i = 0;
    example(0);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) exampleTimer = setInterval(() => { i = (i + 1) % EXAMPLES.length; example(i); }, 3600);
  }

  /* ---------- The panel under their match ---------- */
  const panel = $('unlock');
  function drawPanel() {
    const st = Taste.st;
    panel.classList.toggle('unlock--slim', st.later && !opened());
    if (opened()) {
      panel.innerHTML = `<div class="notify__copy">
          <p class="mono tag">SAVED TO MY PROFILE</p>
          <h2 class="display" id="unlock-title" tabindex="-1">${tasteName(homeTaste())}</h2>
          <div id="panelWheel"></div>
          ${heldBack().length ? `<p class="notify__text">Striped means you'd like it, but your gear isn't there yet.</p>` : ''}
        </div>
        <div class="notify__form">${myTips(homeTaste())}${goLink('profile.html', 'Open my profile')}</div>`;
      makeWheel($('panelWheel'), {}).set(taste(), caps());
    } else if (st.later) {
      panel.innerHTML = `<div class="notify__copy"><h2 class="display" id="unlock-title" tabindex="-1">Your taste profile isn't saved yet</h2></div>
        <div class="notify__form">${goButton('ask', 'Save and see my profile')}</div>`;
    } else teaserInto(panel, 'unlock-title', 'h2', true);
  }

  // Called with each finished match. Members keep their wheel, ratings and notes when they answer again.
  function matched(answers, restored) {
    const st = Taste.st;
    if (!restored || !st.base) {
      const next = Taste.begin(answers);
      if (opened()) {
        st.answers = next.answers;
        if (!st.log.some((e) => e.id === next.log[0].id)) st.log.push(next.log[0]);
      } else Taste.st = { ...st, ...next, later: false };
      save();
    }
    drawPanel();
  }
  // Counts the panel as seen once per visit, so we can tell "missed it" from "not interested".
  if (panel && 'IntersectionObserver' in window) {
    const seen = new IntersectionObserver((entries) => {
      if (opened() || !panel.childElementCount || !entries.some((e) => e.isIntersecting)) return;
      seen.disconnect();
      step('', 'view_question');
    }, { threshold: 0.4 });
    seen.observe(panel);
  }

  build();
  const notice = tab.get(NOTICE);
  if (notice) { tab.remove(NOTICE); toast(notice); }

  // For people with no account: wipes what this browser holds.
  function clearDevice() {
    Taste.st = Taste.blank();
    local.remove(KEY);
    tab.set(NOTICE, 'Deleted from this device.');
    location.href = 'index.html';
  }

  return { acts, opened, googleReady, clearDevice, connect, settle, save, keep, signOut, deleteAccount, step, toast, readLink, matched, profileCard, teaserInto, goLink };
})();
