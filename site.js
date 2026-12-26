// Small jobs shared by the pages.

// Keeps the copyright year current.
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();

// Carry UTM params onto quiz links so paid/social traffic keeps attribution.
(function carryUTMsToQuizLinks() {
  const current = new URL(window.location.href);
  const hasUtm = Array.from(current.searchParams.keys()).some(k => /^utm_/i.test(k));
  if (!hasUtm) return;

  function mergeUtmParams(intoUrl) {
    current.searchParams.forEach((val, key) => {
      if (!/^utm_/i.test(key)) return;
      if (!intoUrl.searchParams.get(key)) intoUrl.searchParams.set(key, val);
    });
  }

  document.querySelectorAll('a[href]').forEach(a => {
    const raw = a.getAttribute('href');
    if (!raw || raw.startsWith('#') || /^(mailto:|tel:)/i.test(raw)) return;

    let target;
    try {
      target = new URL(raw, window.location.origin);
    } catch (e) {
      return;
    }
    if (!/\/?quiz\.html$/i.test(target.pathname)) return;

    mergeUtmParams(target);
    a.setAttribute('href', target.pathname + (target.search || '') + (target.hash || ''));
  });
})();
