// Counts page views and where they came from. No names or cookies.
(function () {
  const URL_BASE = 'https://opledkjivawysybvbqxe.supabase.co/rest/v1/';
  const KEY = 'sb_publishable_FxH-YkKnC8mZD8R0hSgXEg_mgrR20K_';

  function send(table, row) {
    return fetch(URL_BASE + table, {
      method: 'POST',
      keepalive: true,
      headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(row)
    }).then((r) => { if (!r.ok) throw new Error(r.status); });
  }

  // Private browsing can block storage. Everything should still work without it.
  function read(box, key) { try { return window[box].getItem(key); } catch (e) { return null; } }
  function write(box, key, value) { try { window[box].setItem(key, value); } catch (e) {} }

  function sessionId() {
    let id = read('localStorage', 'brewlio_sid'); // shared with quiz.js and account.js
    if (!id) {
      id = crypto.randomUUID?.() || (Date.now().toString(36) + Math.random().toString(36).slice(2));
      write('localStorage', 'brewlio_sid', id);
    }
    return id;
  }

  // Where this visit came from: the tag on the link, or else the site that sent them.
  function source() {
    const params = new URLSearchParams(location.search);
    const clean = (v) => (v || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 60) || null;
    let host = null;
    try {
      const h = new URL(document.referrer).hostname;
      // Coming back from signing in isn't a visit from somewhere else.
      if (h !== location.hostname && !/^accounts\.google\.|\.supabase\.co$/.test(h)) host = clean(h);
    } catch (e) {}
    return { utm_source: clean(params.get('utm_source')), utm_campaign: clean(params.get('utm_campaign')), referrer_host: host };
  }

  // One count per page per tab, so refreshing doesn't add up.
  const page = location.pathname.replace('index.html', '').slice(0, 100) || '/';
  const seen = 'brewlio_seen:' + page;
  if (!read('sessionStorage', seen)) {
    write('sessionStorage', seen, '1');
    send('visits', { session_id: sessionId(), page, ...source() }).catch(() => {});
  }
})();
