// Counts page views and where they came from. No names or cookies.
// Also asks the two optional questions after a sign-up.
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
    let id = read('localStorage', 'brewlio_sid'); // shared with quiz.js and signup.js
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
      if (h !== location.hostname) host = clean(h);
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

  const QUESTIONS = [
    { field: 'area', label: 'Where are you?', options: [['melbourne', 'Melbourne'], ['victoria', 'Elsewhere in Victoria'], ['interstate', 'Another state'], ['overseas', 'Outside Australia']] },
    { field: 'bags', label: 'Bags of coffee a month?', options: [['1', 'One'], ['2', 'Two'], ['3+', 'Three or more']] }
  ];

  window.brewlioAskMore = function (section) {
    if (section.querySelector('.more')) return;
    const box = document.createElement('div');
    box.className = 'more';
    box.innerHTML = '<p class="mono more__intro">TWO QUICK ONES. OPTIONAL.</p>';
    QUESTIONS.forEach((q) => {
      const set = document.createElement('fieldset');
      set.className = 'more__set';
      const legend = document.createElement('legend');
      legend.textContent = q.label;
      set.appendChild(legend);
      q.options.forEach(([value, text]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'more__chip';
        button.textContent = text;
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => {
          if (button.getAttribute('aria-pressed') === 'true') return;
          set.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
          send('signup_details', { session_id: sessionId(), [q.field]: value })
            .then(() => { status.textContent = 'Saved. Thanks.'; })
            .catch(() => {
              button.setAttribute('aria-pressed', 'false');
              status.textContent = "That didn't save. Tap it again.";
            });
        });
        set.appendChild(button);
      });
      box.appendChild(set);
    });
    const status = document.createElement('p');
    status.className = 'mono more__status';
    status.setAttribute('role', 'status');
    box.appendChild(status);
    section.appendChild(box);
  };
})();
