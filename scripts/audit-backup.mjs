// Usage: node audit-backup.mjs <path-to-uBlock-backup.txt>
// Loads the backup's "My filters", "My rules" and switches UNCHANGED into
// uBlock Origin's own engine (npm @gorhill/ubo-core) and prints what happens
// to a set of concrete requests. It decides nothing; it only observes.
import { readFileSync } from 'node:fs';
import { loadEngine } from './load-engine.mjs';
import { makeEvaluator, parseTrusted } from './evaluate.mjs';

const backup = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const userFilters = Array.isArray(backup.userFilters) ? backup.userFilters.join('\n') : backup.userFilters;

// load-engine.mjs explains why the public suffix list is loaded explicitly.
const { snfe, fw, sw, pslVersion } = await loadEngine({
  filters: userFilters,
  dynamicRules: backup.dynamicFilteringString,
  switches: backup.hostnameSwitchesString,
});
console.log(`Engine: @gorhill/ubo-core, public suffix list ${pslVersion} (self-test passed)`);

const trusted = parseTrusted(backup.whitelist || backup.netWhitelist);
console.log(`Trusted sites: ${trusted.length ? trusted.join(', ') : '(none)'}`);
const ev = makeEvaluator({ snfe, fw, sw, trusted });
const evaluate = (page, url, type) => ev.evaluate(page, url, type).text;

const cases = JSON.parse(readFileSync(new URL('./audit-cases.json', import.meta.url), 'utf8'));
for (const group of cases) {
  console.log(`\n## ${group.title}`);
  for (const [label, page, url, type] of group.requests) {
    console.log(`- ${label}\n    ${type}  ${url}\n    on page ${page}\n    => ${evaluate(page, url, type)}`);
  }
}
console.log('\n## Scripting switch (no-scripting) per site');
for (const h of ['example.com', 'claude.ai', 'www.google.com', 'www.notion.so', 'www.youtube.com', 'github.com', 'www.netflix.com']) {
  console.log(`- ${h}: JavaScript ${sw.evaluateZ('no-scripting', h) ? 'DISABLED' : 'enabled'}`);
}
