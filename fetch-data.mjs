#!/usr/bin/env node
/* Rebuilds data.json from public APIs. No dependencies, no token.
   Usage: node fetch-data.mjs [githubUser] [devUser] */

import { writeFile } from 'node:fs/promises';

const GH_USER = process.argv[2] || 'mxnxsh';
const DEV_USER = process.argv[3] || 'mxnxsh';
const YEAR = 2026;
const UA = { 'User-Agent': '2026-archive/1.0', Accept: 'application/vnd.github+json' };

const getJSON = async (url, headers = UA) => {
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 1. Contribution calendar. The public profile HTML carries one cell per day
      with a data-date and a tooltip holding the count. */
async function contributions() {
  const url = `https://github.com/users/${GH_USER}/contributions?from=${YEAR}-01-01&to=${YEAR}-12-31`;
  const html = await (await fetch(url, { headers: { 'User-Agent': UA['User-Agent'] } })).text();
  const ids = {};
  for (const td of html.match(/<td\b[^>]*>/g) || []) {
    const id = /id="([^"]+)"/.exec(td);
    const date = /data-date="(\d{4}-\d\d-\d\d)"/.exec(td);
    if (id && date) ids[id[1]] = date[1];
  }
  const tips = {};
  for (const m of html.matchAll(/<tool-tip[^>]*for="([^"]*)"[^>]*>(.*?)<\/tool-tip>/gs)) {
    tips[m[1]] = m[2].replace(/<[^>]+>/g, '').trim();
  }
  const days = {};
  for (const [id, date] of Object.entries(ids)) {
    const text = tips[id] || '';
    const m = /^(\d+|No) contributions?/.exec(text);
    days[date] = m ? (m[1] === 'No' ? 0 : Number(m[1])) : 0;
  }
  return days;
}

/* 2. Repositories created this year, with their 2026 commit count. */
async function projects() {
  const repos = await getJSON(`https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=created`);
  const mine = repos
    .filter(r => !r.fork && r.created_at.startsWith(String(YEAR)))
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  const out = [];
  for (const r of mine) {
    let commits = 0;
    try {
      const list = await getJSON(`https://api.github.com/repos/${r.full_name}/commits?since=${YEAR}-01-01T00:00:00Z&until=${YEAR}-12-31T23:59:59Z&per_page=100`);
      commits = Array.isArray(list) ? list.length : 0;
    } catch { /* empty repository */ }
    await sleep(200);
    out.push({
      name: r.name,
      url: r.html_url,
      created: r.created_at.slice(0, 10),
      pushed: r.pushed_at.slice(0, 10),
      language: r.language || 'Other',
      commits,
      description: (r.description || '').trim(),
      note: '',
      stars: r.stargazers_count,
      size_kb: r.size,
      topics: r.topics || []
    });
  }
  return out;
}

async function posts() {
  try {
    const arts = await getJSON(`https://dev.to/api/articles?username=${DEV_USER}&per_page=30`,
      { 'User-Agent': UA['User-Agent'] });
    return arts.map(a => ({
      title: a.title, date: a.published_at.slice(0, 10), url: a.url,
      tags: a.tag_list || [], reactions: a.public_reactions_count
    }));
  } catch {
    return [];
  }
}

const days = await contributions();
const projectsList = await projects();
const postList = await posts();

const keys = Object.keys(days).sort();
const active = keys.filter(d => days[d] > 0);
const total = keys.reduce((s, d) => s + days[d], 0);
const maxDay = keys.reduce((a, d) => (days[d] > days[a] ? d : a), keys[0]);

let longest = 0, run = 0;
for (const d of keys) { run = days[d] > 0 ? run + 1 : 0; longest = Math.max(longest, run); }

const LABELS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const months = LABELS.map((label, i) => {
  const key = `${YEAR}-${String(i + 1).padStart(2, '0')}`;
  return { month: key, label, short: label.slice(0, 3), total: keys.filter(d => d.startsWith(key)).reduce((s, d) => s + days[d], 0) };
});

const wd = {};
for (const d of keys) if (days[d]) {
  const name = new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
  wd[name] = (wd[name] || 0) + days[d];
}
const weekday = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day => ({ day, count: wd[day] || 0 }));

const data = {
  meta: {
    year: YEAR, handle: GH_USER, name: 'Manish Choudhary',
    generated: new Date().toISOString().slice(0, 10),
    sources: [
      `GitHub contribution graph for ${GH_USER}, 1 Jan to 31 Dec ${YEAR}`,
      'GitHub REST API: repositories, commit counts, languages',
      'DEV Community API: published posts'
    ]
  },
  totals: {
    contributions: total, activeDays: active.length, daysInYear: keys.length,
    longestStreak: longest, maxDay: { date: maxDay, count: days[maxDay] },
    firstActive: active[0], lastActive: active[active.length - 1],
    reposCreated: projectsList.length,
    commitsInOwnRepos: projectsList.reduce((s, p) => s + p.commits, 0),
    languages: new Set(projectsList.map(p => p.language)).size,
    posts: postList.length
  },
  days, months, weekday, projects: projectsList, posts: postList
};

await writeFile(new URL('./data.json', import.meta.url), JSON.stringify(data, null, 1));
console.log(`wrote data.json: ${total} contributions, ${active.length} active days, ${projectsList.length} repos`);
