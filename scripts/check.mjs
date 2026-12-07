// Usage: node scripts/check.mjs            all checks
//        node scripts/check.mjs --guard    only the private-name guard (used by .githooks/pre-commit)
//        node scripts/check.mjs --online   also check that every list URL answers
//
// 1. Guard: no private name from personal/ appears in a file git tracks.
// 2. backup/my-ublock-backup.txt is exactly what config/ builds, and has the
//    shape uBlock's restore code expects (src/js/messaging.js).
// 3. Every rule and switch is accepted by uBlock's own parser.
// 4. scripts/check-cases.json: concrete requests run through uBlock's engine
//    (@gorhill/ubo-core) must be blocked or allowed as each decision says.
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { buildBackup, serialize, ROOT } from './build.mjs';

const args = new Set(process.argv.slice(2));
let failures = 0;
const fail = msg => { failures += 1; console.log(`FAIL  ${msg}`); };
const ok = msg => console.log(`ok    ${msg}`);
const hasPersonal = existsSync(join(ROOT, 'personal'));

// --- 1. Guard ---------------------------------------------------------------
function guard() {
  if (!hasPersonal) { return ok('guard: no personal/ folder, nothing to protect'); }
  const names = new Set();
  const read = f => existsSync(join(ROOT, 'personal', f)) ? readFileSync(join(ROOT, 'personal', f), 'utf8') : '';
  const clean = t => t.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  for (const l of clean(read('private-names.txt'))) { names.add(l); }
  for (const l of clean(read('my-rules.txt'))) {
    const p = l.split(/\s+/);
    const site = /^[a-z-]+:$/.test(p[0]) ? p[1] : p[0];
    if (site && site !== '*') { names.add(site); }
  }
  if (names.size === 0) { return ok('guard: personal/ names no site'); }
  const grepArgs = ['grep', '--cached', '-n', '-i', '-I', '-F'];
  for (const n of names) { grepArgs.push('-e', n); }
  let hits = '';
  try { hits = execFileSync('git', grepArgs, { cwd: ROOT, encoding: 'utf8' }); }
  catch (e) { if (e.status !== 1) { throw e; } }   // status 1 = no match
  if (hits) { fail(`guard: a private name appears in files staged or tracked by git:\n${hits}`); }
  else { ok(`guard: ${names.size} private names, none in git's index`); }
}
guard();
if (args.has('--guard')) { process.exit(failures ? 1 : 0); }

// --- 2. The backup file -------------------------------------------------------
const backup = buildBackup();
const onDisk = existsSync(join(ROOT, 'backup', 'my-ublock-backup.txt'))
  ? readFileSync(join(ROOT, 'backup', 'my-ublock-backup.txt'), 'utf8') : '';
if (onDisk === serialize(backup)) { ok('backup/my-ublock-backup.txt matches config/'); }
else { fail('backup/my-ublock-backup.txt is out of date: run node scripts/build.mjs'); }

function checkShape(b, name) {
  const want = {
    timeStamp: v => Number.isInteger(v),
    version: v => typeof v === 'string' && /^\d+\.\d+\.\d+/.test(v),   // restore throws without it
    userSettings: v => v && typeof v === 'object' && v.advancedUserEnabled === true && Array.isArray(v.importedLists),
    selectedFilterLists: v => Array.isArray(v) && v.includes('user-filters'),
    hiddenSettings: v => v && typeof v === 'object' && !Array.isArray(v),
    whitelist: v => Array.isArray(v),
    dynamicFilteringString: v => typeof v === 'string',
    urlFilteringString: v => typeof v === 'string',
    hostnameSwitchesString: v => typeof v === 'string',
    userFilters: v => Array.isArray(v) && v.every(l => typeof l === 'string'),
  };
  const bad = Object.keys(want).filter(k => !want[k](b[k]));
  const extra = Object.keys(b).filter(k => !(k in want));
  if (bad.length || extra.length) { fail(`${name}: wrong or missing keys [${bad}] unexpected keys [${extra}]`); }
  else { ok(`${name}: has the keys and types uBlock's restore expects`); }
  for (const u of b.userSettings.importedLists) {
    if (!b.selectedFilterLists.includes(u)) { fail(`${name}: imported list not selected: ${u}`); }
  }
  for (const d of ['chrome-extension-scheme', 'moz-extension-scheme']) {
    if (!b.whitelist.includes(d)) { fail(`${name}: stock trusted entry missing: ${d}`); }
  }
  if (Object.keys(b.hiddenSettings).length) { fail(`${name}: advanced settings are not all default (D9)`); }
}
checkShape(backup, 'public backup');

// --- 3 and 4. Engine ----------------------------------------------------------
const { loadEngine } = await import('./load-engine.mjs');
const { makeEvaluator, parseTrusted } = await import('./evaluate.mjs');
const engine = await loadEngine();   // one engine per process; reloaded per backup below
console.log(`engine: @gorhill/ubo-core, public suffix list ${engine.pslVersion}`);

async function checkBackup(b, name, cases) {
  await engine.snfe.useLists([{ name: 'user-filters', raw: b.userFilters.join('\n') }]);
  engine.fw.reset(); engine.fw.fromString(b.dynamicFilteringString);
  engine.sw.reset(); engine.sw.fromString(b.hostnameSwitchesString);
  const norm = s => new Set(s.split('\n').map(l => l.trim().replace(/\s+/g, ' ')).filter(Boolean));
  const kept = new Set([...norm(engine.fw.toString()), ...norm(engine.sw.toString())]);
  const given = [...norm(b.dynamicFilteringString), ...norm(b.hostnameSwitchesString)];
  const dropped = given.filter(l => !kept.has(l));
  if (dropped.length) { fail(`${name}: lines uBlock's parser rejects:\n  ${dropped.join('\n  ')}`); }
  else { ok(`${name}: all ${given.length} rules and switches accepted by uBlock's parser`); }

  const ev = makeEvaluator({ ...engine, trusted: parseTrusted(b.whitelist) });
  let n = 0;
  for (const h of cases.javascript?.on || []) { n += 1; if (ev.javascriptOff(h)) { fail(`${name}: JavaScript should be ON for ${h}`); } }
  for (const h of cases.javascript?.off || []) { n += 1; if (!ev.javascriptOff(h)) { fail(`${name}: JavaScript should be OFF for ${h}`); } }
  for (const c of cases.requests || []) {
    n += 1;
    const r = ev.evaluate(c.page, c.url, c.type);
    if (r.verdict !== c.expect) { fail(`${name} [${c.d || '-'}] ${c.why}: expected ${c.expect}, got ${r.text}\n      ${c.type} ${c.url} on ${c.page}`); }
  }
  for (const c of cases.static || []) {
    n += 1;
    const r = ev.staticMatch(c.page, c.url, c.type);
    if (r.r !== c.expect) { fail(`${name} [${c.d || '-'}] ${c.why}: expected static result ${c.expect}, got ${r.text}\n      ${c.type} ${c.url} on ${c.page}`); }
  }
  if (cases.withListLines) {
    await engine.snfe.useLists([
      { name: 'user-filters', raw: b.userFilters.join('\n') },
      { name: 'list-lines', raw: cases.withListLines.lines.join('\n') },
    ]);
    for (const c of cases.withListLines.static) {
      n += 1;
      const r = ev.staticMatch(c.page, c.url, c.type);
      if (r.r !== c.expect) { fail(`${name} [${c.d || '-'}] ${c.why}: expected static result ${c.expect}, got ${r.text}\n      ${c.type} ${c.url} on ${c.page}`); }
    }
  }
  ok(`${name}: ${n} engine expectations checked`);
}
const cases = JSON.parse(readFileSync(join(ROOT, 'scripts', 'check-cases.json'), 'utf8'));
await checkBackup(backup, 'public backup', cases);

if (hasPersonal) {
  const local = buildBackup({ personal: true });
  checkShape(local, 'local backup');
  const pc = join(ROOT, 'personal', 'check-cases.json');
  const mine = existsSync(pc) ? JSON.parse(readFileSync(pc, 'utf8')) : [];
  // The private overlay must not change any public expectation.
  await checkBackup(local, 'local backup', { ...cases, requests: cases.requests.concat(mine) });
}

// --- Optional: list URLs --------------------------------------------------------
if (args.has('--online')) {
  for (const u of backup.userSettings.importedLists) {
    try {
      const r = await fetch(u, { redirect: 'follow' });
      const t = await r.text();
      if (r.ok && t.length > 1000) { ok(`online: ${u} (${t.length} bytes)`); }
      else { fail(`online: ${u} answered ${r.status}, ${t.length} bytes`); }
    } catch (e) { fail(`online: ${u}: ${e.cause?.code || e.message}`); }
  }
}

console.log(failures ? `\n${failures} check(s) FAILED` : '\nAll checks passed');
process.exit(failures ? 1 : 0);
