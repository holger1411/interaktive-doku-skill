#!/usr/bin/env node
// Finds freely usable archive images for a historical topic and records their licences.
//
// Route: Wikipedia article -> Wikidata item -> main image (P18) and Commons category (P373)
//        -> every file in that category and in the article -> licence metadata from Commons.
//
// Search:
//   node find-images.mjs --titles "German battleship Scharnhorst|Erich Bey|Battle of the North Cape" \
//        [--wiki en] [--out images.json] [--min 1000] [--limit 200]
//   Prints one line per file and writes the full list as JSON. Each file gets a class:
//     free        public domain or CC0: no conditions (still name the source)
//     credit      CC BY: usable with the credit line
//     sharealike  CC BY-SA: usable with credit; changed versions must carry the same licence
//     no          anything else, or no licence data: do not use
//   Files marked `modern` are the uploader's own recent photographs (places, memorials, museum objects).
//   and warnings that a person or the agent must look at before using the file.
//
// Download the chosen ones (never all):
//   node find-images.mjs --get images.json --pick "File:A.jpg|File:B.jpg" --dir public/archive [--width 1920]
//   Saves scaled copies and writes credits.json next to them. Do not hotlink Commons from the app.
//
// Check before every release (files are deleted from Commons when a licence claim turns out wrong):
//   node find-images.mjs --check public/archive
//   Every image in the folder needs an entry in credits.json; every entry is looked up again.
//   Exit code 1 if a file has no entry, was deleted, or its licence changed.
//
// The licence shown by Commons is a claim made by an uploader. The warnings point at the cases
// where that claim is weak. Read references/archive-images.md before using anything.
import fs from 'node:fs';
import path from 'node:path';

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
// Wikimedia asks scripts to identify themselves. Set IMAGE_RESEARCH_CONTACT (a project URL or an address) if you get HTTP 429 often.
const UA = 'interactive-documentary-image-research/1.0' + (process.env.IMAGE_RESEARCH_CONTACT ? ` (${process.env.IMAGE_RESEARCH_CONTACT})` : ' (research script)');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function api(host, params) {
  const u = `https://${host}/w/api.php?` + new URLSearchParams({ format: 'json', formatversion: '2', ...params });
  for (let i = 0; ; i++) { const r = await fetch(u, { headers: { 'User-Agent': UA } }); if (r.ok) { await sleep(120); return r.json(); } if (i > 4) throw new Error(`${host}: HTTP ${r.status}`); await sleep(Math.min(60, +r.headers.get('retry-after') || 3 * (i + 1)) * 1000); }
}
const strip = s => String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, ' ').trim();
const ICON = /^File:(Flag of|Naval ensign|Commons-logo|Symbol |Question book|P vip|OOjs|Arrow |Wiki|Edit-|Ambox|Canadian Red Ensign|War Ensign|Red pog|Blue pog|Increase|Decrease|Steady|Crystal|Nuvola|Padlock|Portal-|Folder |Text document|Speaker|Loudspeaker|Gnome-|Emblem-|Disambig|Stub)/i;

if (arg('check')) await check(); else if (arg('get')) await download(); else await search();

async function search() {
  const titles = (arg('titles', '') || '').split('|').map(s => s.trim()).filter(Boolean), wiki = arg('wiki', 'en'), out = arg('out', 'images.json'), min = +arg('min', 1000), limit = +arg('limit', 200);
  if (!titles.length) { console.error('--titles "Article one|Article two" is required'); process.exit(2); }
  const want = new Map(); // file title -> { from: [..], main: bool }
  const add = (t, from, main) => { if (!t.startsWith('File:')) t = 'File:' + t; if (ICON.test(t) || /\.(ogg|oga|ogv|webm|mid|pdf|djvu)$/i.test(t)) return; const e = want.get(t) || { from: new Set(), main: false }; e.from.add(from); e.main ||= !!main; want.set(t, e); };
  const pages = [];
  for (const title of titles) {
    const d = await api(`${wiki}.wikipedia.org`, { action: 'query', titles: title, redirects: '1', prop: 'pageprops|images', ppprop: 'wikibase_item', imlimit: 'max' }), p = d.query?.pages?.[0];
    if (!p || p.missing) { console.log(`! no article "${title}" on ${wiki}.wikipedia.org`); continue; }
    for (const im of p.images || []) add(im.title.replace(/^[^:]+:/, 'File:'), p.title);
    if (p.pageprops?.wikibase_item) pages.push(p);
  }
  const ent = pages.length ? (await api('www.wikidata.org', { action: 'wbgetentities', ids: pages.map(p => p.pageprops.wikibase_item).join('|'), props: 'claims' })).entities || {} : {};
  for (const p of pages) {
    const q = p.pageprops.wikibase_item, c = ent[q]?.claims || {}, val = k => (c[k] || []).map(x => x.mainsnak?.datavalue?.value).filter(Boolean);
    for (const f of val('P18')) add(f, p.title, true);
    for (const cat of val('P373')) { let cont = {}; let n = 0;
      do { const r = await api('commons.wikimedia.org', { action: 'query', list: 'categorymembers', cmtitle: 'Category:' + cat, cmtype: 'file', cmlimit: 'max', ...cont }); for (const m of r.query?.categorymembers || []) if (n++ < limit) add(m.title, `${p.title} (Commons category "${cat}")`); cont = r.continue || null; } while (cont && n < limit);
    }
    console.log(`${p.title}: ${q}, ${[...want.values()].filter(e => [...e.from].some(f => f.startsWith(p.title))).length} files`);
  }
  const all = [...want.keys()], files = [];
  for (let i = 0; i < all.length; i += 25) {
    const batch = all.slice(i, i + 25), info = new Map(); let cont = {};
    do { const r = await api('commons.wikimedia.org', { action: 'query', titles: batch.join('|'), prop: 'imageinfo|categories', iiprop: 'extmetadata|url|size|mime', iiurlwidth: '640', cllimit: 'max', ...cont });
      for (const p of r.query?.pages || []) { const e = info.get(p.title) || { cats: [] }; if (p.missing && !p.imageinfo) e.missing = true; if (p.imageinfo) e.ii = p.imageinfo[0]; for (const c of p.categories || []) e.cats.push(c.title.replace(/^Category:/, '')); info.set(p.title, e); }
      cont = r.continue || null; } while (cont);
    for (const t of batch) files.push(classify(t, info.get(t) || { missing: true, cats: [] }, want.get(t), min));
    await sleep(200);
  }
  const order = { free: 0, credit: 1, sharealike: 2, no: 3 };
  files.sort((a, b) => order[a.class] - order[b.class] || a.warnings.length - b.warnings.length || b.long - a.long);
  fs.writeFileSync(out, JSON.stringify(files, null, 1));
  for (const f of files) console.log(`${f.class.padEnd(10)} ${f.title.slice(5, 70).padEnd(66)} ${String(f.licence).slice(0, 16).padEnd(16)} ${String(f.width || '?').padStart(5)}x${String(f.height || '?').padEnd(5)} ${f.date.slice(0, 16).padEnd(16)} ${f.warnings.join(', ')}`);
  const n = k => files.filter(f => f.class === k).length;
  console.log(`\n${files.length} files: ${n('free')} free, ${n('credit')} credit, ${n('sharealike')} share-alike, ${n('no')} not usable. ${files.filter(f => f.class !== 'no' && !f.warnings.length).length} without a warning. Written to ${out}.`);
}

function classify(title, e, w, min) {
  const m = e.ii?.extmetadata || {}, v = k => strip(m[k]?.value), lic = v('License').toLowerCase(), short = v('LicenseShortName'), credit = v('Credit'), artist = v('Artist').replace(/(Unknown(?: author)?)\s*\1/i, '$1'), cats = e.cats || [], warn = [];
  const f = { title, page: e.ii?.descriptionurl || '', thumb: e.ii?.thumburl || '', url: e.ii?.url || '', width: e.ii?.width, height: e.ii?.height, long: Math.max(e.ii?.width || 0, e.ii?.height || 0), mime: e.ii?.mime || '', licence: short, licenceUrl: v('LicenseUrl'), date: v('DateTimeOriginal').replace(/\s*date QS:.*$/, '').replace(/^Taken on /, ''), artist, source: credit.slice(0, 300), description: v('ImageDescription').slice(0, 400), restrictions: v('Restrictions'), from: [...(w?.from || [])], main: !!w?.main, class: 'no', basis: [], warnings: warn };
  if (e.missing || !e.ii) { warn.push('not on Commons (a file kept only on Wikipedia is usually non-free)'); return f; }
  if (!lic && !short) { warn.push('no licence data: open the file page'); return f; }
  if (/^(pd|cc0|cc-zero|cc-pd)/.test(lic) || /^(public domain|cc0|no restrictions|pdm)/i.test(short)) f.class = 'free';
  else if (/^cc-by-sa/.test(lic)) f.class = 'sharealike';
  else if (/^cc-by/.test(lic) && !/-n[cd]/.test(lic)) f.class = 'credit';
  else { warn.push(`licence "${short || lic}" is not on the list`); return f; }
  // Why the file is said to be free: the licence templates leave categories behind
  f.basis = cats.filter(c => /^(PD|CC-PD|Public domain)/i.test(c) || /Imperial War Museum|Bundesarchiv|National Archives|Naval History|Library of Congress|NARA|Deutsche Fotothek|Nationaal Archief|Australian War Memorial/i.test(c)).slice(0, 8);
  const inst = /Imperial War Museum|Bundesarchiv|National Archives|NARA|Naval History|history\.navy\.mil|Library of Congress|loc\.gov|Fotothek|Nationaal Archief|Australian War Memorial|National Museum|NASA|Smithsonian|Europeana/i.test(credit + ' ' + cats.join(' '));
  const own = /own work/i.test(credit) || cats.some(c => /Self-published work/i.test(c)), year = +(/\b(1[5-9]\d\d|20\d\d)\b/.exec(f.date)?.[1] || 0);
  f.modern = own && year >= 1970; // the uploader's photograph of a place, wreck, memorial or museum object
  if (own && !year) warn.push('uploader\'s own work without a date: look at it; not credible for a period photograph');
  else if (own && year < 1970) warn.push(`claimed as the uploader's own work but dated ${year}: not credible`);
  else if (own && /\b(1[5-8]\d\d|19[0-5]\d)\b/.test(title)) warn.push('own work, but the title names an old year: look whether it is a scan of a period photograph');
  else if (own) {}
  else if (f.class === 'free' && !inst) warn.push('public domain without a named archive: read the reason on the file page');
  if (cats.some(c => /PD-1996|PD-US-expired|PD-US-no[ _]notice|PD-US-not[ _]renewed|PD-1923|Not-PD-US|PD-US-unpublished/i.test(c))) warn.push('public domain in the United States only, or not there: check the country you publish in');
  if (f.restrictions) warn.push(`restriction: ${f.restrictions}`);
  if (f.mime !== 'image/svg+xml' && f.long && f.long < min) warn.push(`small (${f.long} px)`);
  // Credit line: the wording an archive demands wins
  const iwm = /photograph ([A-Z]{1,4} ?\d+[A-Z]?) comes from the collections of the Imperial War Museums/i.exec(credit), attr = v('Attribution');
  f.credit = attr || (iwm ? `${artist || 'Official photographer'} / Imperial War Museums (${iwm[1]})` : `${artist || 'Unknown'}${inst ? '' : ' / Wikimedia Commons'}`) + (f.class === 'free' ? ', public domain' : `, ${short}`);
  return f;
}

async function download() {
  const list = JSON.parse(fs.readFileSync(arg('get'))), pick = (arg('pick', '') || '').split('|').map(s => s.trim()).filter(Boolean), dir = arg('dir', 'archive'), width = +arg('width', 1920);
  if (!pick.length) { console.error('--pick "File:A.jpg|File:B.jpg" is required: download only what the film will show'); process.exit(2); }
  fs.mkdirSync(dir, { recursive: true }); const cf = path.join(dir, 'credits.json'), credits = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf)) : [];
  for (const t of pick) {
    const f = list.find(x => x.title === t || x.title === 'File:' + t); if (!f) { console.log('! not in the list:', t); continue; }
    if (f.class === 'no') { console.log('! not usable, skipped:', t); continue; }
    const r = await api('commons.wikimedia.org', { action: 'query', titles: f.title, prop: 'imageinfo', iiprop: 'url', iiurlwidth: String(Math.min(width, f.width || width)) }), ii = r.query?.pages?.[0]?.imageinfo?.[0], src = ii?.thumburl || ii?.url;
    const res = await fetch(src, { headers: { 'User-Agent': UA } }); if (!res.ok) { console.log('! download failed', res.status, t); continue; }
    const ext = (path.extname(new URL(src).pathname) || '.jpg').toLowerCase(), name = f.title.slice(5).replace(/\.[^.]+$/, '').normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).toLowerCase() + ext;
    fs.writeFileSync(path.join(dir, name), Buffer.from(await res.arrayBuffer()));
    const entry = { file: name, title: f.title, page: f.page, credit: f.credit, licence: f.licence, licenceUrl: f.licenceUrl, class: f.class, date: f.date, description: f.description, warnings: f.warnings, changes: '' };
    const i = credits.findIndex(c => c.title === f.title); if (i < 0) credits.push(entry); else credits[i] = entry;
    console.log(`${name}  (${f.class}; ${f.credit})${f.warnings.length ? '  WARNINGS: ' + f.warnings.join(', ') : ''}`); await sleep(400);
  }
  fs.writeFileSync(cf, JSON.stringify(credits, null, 1)); console.log(`credits written to ${cf}`);
}

async function check() {
  const dir = arg('check'), cf = path.join(dir, 'credits.json'), credits = fs.existsSync(cf) ? JSON.parse(fs.readFileSync(cf)) : [], images = fs.readdirSync(dir).filter(f => /\.(jpe?g|png|webp|gif|svg)$/i.test(f)); let bad = 0;
  for (const f of images) if (!credits.some(c => c.file === f)) { bad++; console.log(`NO CREDIT   ${f}: not in credits.json`); }
  for (const c of credits) {
    if (!images.includes(c.file)) { console.log(`unused      ${c.file}: in credits.json, file missing`); continue; }
    if (!c.title) { console.log(`manual      ${c.file}: no Commons title, check by hand (${c.page || 'no page'})`); continue; }
    const r = await api('commons.wikimedia.org', { action: 'query', titles: c.title, prop: 'imageinfo', iiprop: 'extmetadata' }), p = r.query?.pages?.[0], now = strip(p?.imageinfo?.[0]?.extmetadata?.LicenseShortName?.value);
    if (!p || p.missing || !p.imageinfo) { bad++; console.log(`DELETED     ${c.file}: ${c.title} is no longer on Commons`); }
    else if (now !== c.licence) { bad++; console.log(`CHANGED     ${c.file}: licence was "${c.licence}", is "${now}"`); }
    else console.log(`ok          ${c.file}: ${c.licence}; ${c.credit}`);
  }
  console.log(bad ? `\n${bad} problem(s)` : `\n${credits.length} image(s) checked, no problem`); process.exit(bad ? 1 : 0);
}
