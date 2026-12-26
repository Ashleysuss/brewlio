// Search box, use buttons and picking your gear.
(() => {
  const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const use = document.getElementById('pick');
  let want = 'all';

  const setUse = (value) => {
    want = value;
    use.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.pick === value)));
  };

  function filter(section, box) {
    const typed = plain(box.value);
    if (typed && section.id === 'grinders') setUse('all');
    let total = 0;
    section.querySelectorAll('.level').forEach(level => {
      const items = [...level.querySelectorAll('.gear')];
      items.forEach(i => {
        const name = plain(i.dataset.find);
        const found = !typed || typed.split(' ').every(w => name.includes(w)) || name.replace(/ /g, '').includes(typed.replace(/ /g, ''));
        const fits = !i.dataset.use || want === 'all' || i.dataset.use === want || (want !== 'both' && i.dataset.use === 'both');
        i.hidden = !(found && fits);
      });
      const n = items.filter(i => !i.hidden).length;
      total += n;
      level.querySelector('.level__count').textContent = n;
      level.hidden = n === 0;
      if (typed) level.open = true;
      else if (box.dataset.was) level.open = false;
    });
    section.querySelector('.find__none').hidden = total > 0;
    box.dataset.was = typed;
  }

  const boxes = [...document.querySelectorAll('.find')];
  boxes.forEach(box => {
    box.hidden = false;
    const section = document.getElementById(box.dataset.for);
    box.addEventListener('input', () => filter(section, box));
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter') box.blur(); });
  });
  use.hidden = false;
  use.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    boxes[0].value = '';
    setUse(btn.dataset.pick);
    filter(document.getElementById('grinders'), boxes[0]);
  });

  // One grinder and one machine, then off to the quiz.
  const bar = document.getElementById('myGear');
  const text = document.getElementById('myGearText');
  const link = document.getElementById('myGearLink');
  const mine = { machine: null, grinder: null };
  const mark = (el, on) => el.setAttribute('aria-pressed', String(on));
  document.querySelector('.guide').addEventListener('click', (e) => {
    const el = e.target.closest('.gear');
    if (!el) return;
    const kind = el.dataset.machine ? 'machine' : 'grinder';
    const old = mine[kind];
    if (old) mark(old, false);
    mine[kind] = old === el ? null : el;
    if (mine[kind]) mark(el, true);
    const { machine, grinder } = mine;
    const names = [machine, grinder].filter(Boolean).map(x => x.querySelector('.gear__name').textContent).join(' + ');
    const missing = machine && !grinder && !('builtin' in machine.dataset) ? ' Add your grinder, or just go.'
      : grinder && !machine && grinder.dataset.use !== 'filter' ? ' Add your machine, or just go.' : '';
    bar.classList.toggle('is-on', Boolean(names));
    text.textContent = names ? names + '.' + missing : '';
    const q = new URLSearchParams();
    if (machine) q.set('machine', machine.dataset.machine);
    if (grinder) q.set('grinder', grinder.dataset.grinder);
    link.href = 'quiz.html' + (names ? '?' + q : '');
  });
})();
