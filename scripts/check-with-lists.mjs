// Usage: node scripts/check-with-lists.mjs <list file> [<list file> ...]
// Optional. Runs the expectations of check-cases.json again with real filter
// lists loaded next to this config, and prints every result that differs.
// The lists are not part of this repo: pass local copies of the enabled ones.
// A difference means a list blocks (or allows) something this config's own
// rules do not; docs/audit/new-config-check.md records the known ones.
import { readFileSync } from 'node:fs';
import { loadEngine } from './load-engine.mjs';
import { makeEvaluator, parseTrusted } from './evaluate.mjs';
import { buildBackup } from './build.mjs';
const files = process.argv.slice(2);
const b = buildBackup();
const e = await loadEngine();
console.log('lists loaded:', files.length);
await e.snfe.useLists([{ name: 'user-filters', raw: b.userFilters.join('\n') }, ...files.map(f => ({ name: f, raw: readFileSync(f, 'utf8') }))]);
e.fw.fromString(b.dynamicFilteringString); e.sw.fromString(b.hostnameSwitchesString);
const ev = makeEvaluator({ ...e, trusted: parseTrusted(b.whitelist) });
const cases = JSON.parse(readFileSync(new URL('./check-cases.json', import.meta.url)));
for (const c of cases.requests) { const r = ev.evaluate(c.page, c.url, c.type); if (r.verdict !== c.expect) console.log(`DIFF [${c.d}] ${c.why}: expected ${c.expect}: ${r.text}`); }
for (const c of cases.static) { const r = ev.staticMatch(c.page, c.url, c.type); if (r.r !== c.expect) console.log(`DIFF static [${c.d}] ${c.why}: expected ${c.expect}: ${r.text}`); }
