// The "first dibs" box on the home page. It saves to the same list as the box on the result page.
const SUPABASE_URL = "https://opledkjivawysybvbqxe.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_FxH-YkKnC8mZD8R0hSgXEg_mgrR20K_";
const SUPABASE_JS = "vendor/supabase.js?v=2.119.2"; // our own copy, so nobody else can change it
const SIGNED_UP_KEY = "brewlio_signedUp"; // shared with quiz.js, so nobody is asked twice
const SESSION_KEY = "brewlio_sid"; // shared with quiz.js, so a sign-up can be matched to that visitor's answers

const form = document.getElementById('interestForm');
const title = document.getElementById('interest-title');
const text = document.getElementById('interestText');
const input = document.getElementById('interest-email');
const button = document.getElementById('interestBtn');
const statusLine = document.getElementById('interestStatus');

// Private browsing can block storage. The form should still work without it.
const store = {
  get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }
};

function sessionId() {
  let id = store.get(SESSION_KEY);
  if (!id) {
    id = crypto.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2));
    store.set(SESSION_KEY, id);
  }
  return id;
}

function showSignedUp() {
  title.textContent = "You're on the list";
  text.textContent = "If we make one that suits you, you'll be the first to know. Until then, let's find you a good one.";
  form.hidden = true;
  document.getElementById('interestNext').hidden = false;
}

// Only fetch the database library once someone starts typing, so the home page stays quick.
let client = null;
function connect() {
  client = client || new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SUPABASE_JS;
    script.onload = () => resolve(window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY));
    script.onerror = () => { client = null; script.remove(); reject(new Error('library did not load')); };
    document.head.appendChild(script);
  });
  return client;
}
input.addEventListener('focus', () => { connect().catch(() => {}); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (button.disabled) return;
  const email = input.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    statusLine.textContent = "That email doesn't look right. Check it and try again.";
    input.setAttribute('aria-invalid', 'true');
    return;
  }
  input.removeAttribute('aria-invalid');
  button.disabled = true;
  button.textContent = 'Saving…';
  try {
    const db = await connect();
    const { error } = await db.from('email_signups').insert({
      email,
      session_id: sessionId(),
      source: 'home',
      consent_text: `${title.textContent.trim()} | ${text.textContent.trim()}`,
      wants_monthly: false
    });
    if (error && error.code !== '23505') throw error; // 23505: already on the list, which is fine
    store.set(SIGNED_UP_KEY, 'home');
    showSignedUp();
    window.brewlioAskMore?.(document.getElementById('interest'));
    title.setAttribute('tabindex', '-1');
    title.style.outline = 'none';
    title.focus({ preventScroll: true });
  } catch (err) {
    console.warn('Sign-up failed:', err);
    statusLine.textContent = 'Something went wrong. Try again in a moment.';
  } finally {
    button.disabled = false;
    button.textContent = 'Count me in';
  }
});

if (store.get(SIGNED_UP_KEY)) showSignedUp();
