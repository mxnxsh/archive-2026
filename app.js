/* 2026 Archive — renders the year from data.json.
   All numbers come from the GitHub contribution graph and the GitHub REST API.
   Nothing is typed in by hand except the month notes, which describe real events. */

const MONTH_NOTES = {
  '2026-01': 'Zero public contributions. I was employed and working the whole month; it just never landed on GitHub.',
  '2026-02': 'One contribution, and one repository: a small event site built in an evening.',
  '2026-03': 'One repository, super-dry, started on the 28th. One contribution in the month.',
  '2026-04': 'One contribution. This is the quietest stretch of the year.',
  '2026-05': 'Twenty-eight contributions. The year switches on here and never really switches off again.',
  '2026-06': 'Eight. A slow month in the middle of a fast year.',
  '2026-07': 'Fifty, the joint-best month of the year.',
  '2026-08': 'Fifty again. Two good months back to back, which I would not have predicted from the spring.',
  '2026-09': 'Twenty-three, and PulseGuard starts on the 27th.',
  '2026-10': 'Forty-eight, including the busiest single day: 27 contributions on the 25th.',
  '2026-11': 'Forty-four, and the PulseGuard dashboard begins on the 25th.',
  '2026-12': 'Thirty-two, three new repositories in four weeks, and my last month at Valuenable.'
};

const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

const fmtDay = iso => {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

const level = n => (n === 0 ? 0 : n <= 3 ? 1 : n <= 8 ? 2 : n <= 15 ? 3 : 4);

function renderStats(t) {
  const row = document.getElementById('statrow');
  const stats = [
    [t.contributions, 'contributions'],
    [t.activeDays + '/' + t.daysInYear, 'active days'],
    [t.reposCreated, 'repositories started'],
    [t.commitsInOwnRepos, 'commits in my own repos'],
    [t.longestStreak, 'longest streak (days)'],
    [t.maxDay.count, 'busiest day, ' + new Date(t.maxDay.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })]
  ];
  stats.forEach(([v, label]) => {
    const s = el('div', 'stat');
    s.appendChild(el('b', null, String(v)));
    s.appendChild(el('span', null, label));
    row.appendChild(s);
  });
  document.getElementById('lede').textContent =
    'This is every public contribution GitHub recorded for me in 2026, and the nine repositories I started. It is the whole year, including the four months where almost nothing happened.';
}

function renderHeatmap(days) {
  const grid = document.getElementById('heatmap');
  const readout = document.getElementById('readout');
  const keys = Object.keys(days).sort();
  // pad the first column so rows line up with weekdays (Monday first)
  const firstDow = (new Date(keys[0] + 'T00:00:00').getDay() + 6) % 7;
  for (let i = 0; i < firstDow; i++) {
    const pad = el('i');
    pad.style.visibility = 'hidden';
    grid.appendChild(pad);
  }
  keys.forEach(iso => {
    const n = days[iso];
    const c = el('button', 'cell');
    c.type = 'button';
    c.dataset.l = level(n);
    c.dataset.date = iso;
    c.setAttribute('aria-label', fmtDay(iso) + ': ' + n + (n === 1 ? ' contribution' : ' contributions'));
    c.title = fmtDay(iso) + ' — ' + n;
    const show = () => {
      readout.innerHTML = '';
      readout.appendChild(el('b', null, fmtDay(iso)));
      readout.appendChild(document.createTextNode(' · ' + n + (n === 1 ? ' contribution' : ' contributions')));
    };
    c.addEventListener('mouseenter', show);
    c.addEventListener('focus', show);
    grid.appendChild(c);
  });
  // month labels above the grid
  const labels = document.getElementById('monthlabels');
  const seen = new Set();
  keys.forEach((iso, i) => {
    const m = iso.slice(0, 7);
    if (seen.has(m)) return;
    seen.add(m);
    const col = Math.floor((i + firstDow) / 7) + 1;
    const s = el('span', null, new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { month: 'short' }));
    s.style.gridColumn = String(col);
    labels.appendChild(s);
  });
}

function renderMonths(months, projects) {
  const wrap = document.getElementById('months');
  const panel = document.getElementById('monthpanel');
  const max = Math.max(...months.map(m => m.total), 1);

  const show = m => {
    wrap.querySelectorAll('.mbar').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.month === m.month)));
    panel.innerHTML = '';
    const h = el('h3');
    h.appendChild(document.createTextNode(m.label + ' — '));
    h.appendChild(el('em', null, m.total + (m.total === 1 ? ' contribution' : ' contributions')));
    panel.appendChild(h);
    panel.appendChild(el('p', null, MONTH_NOTES[m.month] || ''));
    const started = projects.filter(p => p.created.slice(0, 7) === m.month);
    if (started.length) {
      const line = el('div');
      started.forEach(p => line.appendChild(el('span', 'pill', 'started ' + p.name)));
      panel.appendChild(line);
    }
  };

  months.forEach(m => {
    const b = el('button', 'mbar');
    b.type = 'button';
    b.dataset.month = m.month;
    b.setAttribute('aria-pressed', 'false');
    b.setAttribute('aria-label', m.label + ': ' + m.total + ' contributions');
    b.appendChild(el('span', 'v', String(m.total)));
    const bar = el('span', 'bar');
    bar.style.height = Math.max(2, (m.total / max) * 100) + '%';
    b.appendChild(bar);
    b.appendChild(el('span', 'lbl', m.short));
    b.addEventListener('click', () => show(m));
    wrap.appendChild(b);
  });
  show(months.reduce((a, b) => (b.total > a.total ? b : a)));
}

function renderStack(projects) {
  const list = document.getElementById('stack');
  projects.forEach(p => {
    const li = el('li', 'proj');
    const when = el('div', 'when');
    const d = new Date(p.created + 'T00:00:00');
    when.appendChild(el('b', null, d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })));
    when.appendChild(document.createTextNode(String(d.getFullYear())));
    li.appendChild(when);

    const body = el('div');
    const h = el('h3');
    const a = el('a', null, p.name);
    a.href = p.url;
    a.rel = 'noopener';
    h.appendChild(a);
    body.appendChild(h);
    if (p.description && p.description.toLowerCase() !== p.name.toLowerCase()) body.appendChild(el('p', null, p.description));
    if (p.note) body.appendChild(el('p', null, p.note));

    const tags = el('div', 'tags');
    tags.appendChild(el('span', 'lang', p.language));
    tags.appendChild(el('span', null, p.commits + (p.commits === 1 ? ' commit' : ' commits') + ' on main'));
    if (p.stars) tags.appendChild(el('span', null, p.stars + ' ★'));
    body.appendChild(tags);

    li.appendChild(body);
    list.appendChild(li);
  });
}

function renderWeekday(weekday) {
  const wrap = document.getElementById('weekday');
  const max = Math.max(...weekday.map(w => w.count), 1);
  const peak = weekday.reduce((a, b) => (b.count > a.count ? b : a));
  weekday.forEach(w => {
    const row = el('div', 'wd' + (w.day === peak.day ? ' peak' : ''));
    row.appendChild(el('span', 'd', w.day));
    const track = el('span', 'track');
    const fill = el('span', 'fill');
    fill.style.width = Math.max(1, (w.count / max) * 100) + '%';
    track.appendChild(fill);
    row.appendChild(track);
    row.appendChild(el('span', 'n', String(w.count)));
    wrap.appendChild(row);
  });
  const p = el('p', 'sub');
  p.style.marginTop = '.9rem';
  p.textContent = peak.day + ' holds ' + peak.count + ' of the year, the most of any weekday. Thursday holds the least.';
  wrap.appendChild(p);
}

function renderLangs(projects) {
  const wrap = document.getElementById('langs');
  const counts = {};
  projects.forEach(p => { counts[p.language] = (counts[p.language] || 0) + 1; });
  const total = projects.length;
  Object.entries(counts).sort((a, b) => b[1] - a[1]).forEach(([lang, n]) => {
    const lg = el('div', 'lg');
    const row = el('div', 'row');
    row.appendChild(el('span', null, lang));
    row.appendChild(el('span', 'muted', n + ' of ' + total));
    lg.appendChild(row);
    const bar = el('div', 'bar');
    const i = el('i');
    i.style.width = (n / total) * 100 + '%';
    bar.appendChild(i);
    lg.appendChild(bar);
    wrap.appendChild(lg);
  });
  const p = el('p', 'sub');
  p.style.marginTop = '.9rem';
  p.textContent = 'Every repository also carries CSS, HTML, Dockerfiles and shell scripts. JavaScript is still where I am fastest, which is exactly why TypeScript is on the 2027 list.';
  wrap.appendChild(p);
}

function renderShelf(posts) {
  const wrap = document.getElementById('shelf');
  if (!posts.length) {
    const p = el('p', 'empty', 'Nothing published yet. This post will be the first since 2020.');
    wrap.appendChild(p);
    return;
  }
  posts.forEach(post => {
    const a = el('a', 'item');
    a.href = post.url;
    a.rel = 'noopener';
    a.appendChild(el('span', 't', post.title));
    const d = new Date(post.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    a.appendChild(el('span', 'm', d + ' · ' + (post.tags.length ? '#' + post.tags.join(' #') : '') + ' · ' + post.reactions + ' reactions'));
    wrap.appendChild(a);
  });
}

fetch('data.json')
  .then(r => r.json())
  .then(data => {
    renderStats(data.totals);
    renderHeatmap(data.days);
    renderMonths(data.months, data.projects);
    renderStack(data.projects);
    renderWeekday(data.weekday);
    renderLangs(data.projects);
    renderShelf(data.posts);
    document.getElementById('sources').textContent =
      'Sources: GitHub contribution graph for @' + data.meta.handle + ' (1 Jan – 31 Dec ' + data.meta.year + '), GitHub REST API for repositories and commits, DEV Community API for posts. Generated ' + data.meta.generated + '.';
  })
  .catch(err => {
    document.getElementById('lede').textContent = 'Could not load data.json: ' + err.message;
  });
