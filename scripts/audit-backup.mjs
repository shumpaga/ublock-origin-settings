// Usage: node audit-backup.mjs <path-to-uBlock-backup.txt>
// Loads the backup's "My filters", "My rules" and switches UNCHANGED into
// uBlock Origin's own engine (npm @gorhill/ubo-core) and prints what happens
// to a set of concrete requests. It decides nothing; it only observes.
import { readFileSync } from 'node:fs';
import { loadEngine } from './load-engine.mjs';

const backup = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const userFilters = Array.isArray(backup.userFilters) ? backup.userFilters.join('\n') : backup.userFilters;

// load-engine.mjs explains why the public suffix list is loaded explicitly.
const { snfe, fw, sw, pslVersion } = await loadEngine({
  filters: userFilters,
  dynamicRules: backup.dynamicFilteringString,
  switches: backup.hostnameSwitchesString,
});
console.log(`Engine: @gorhill/ubo-core, public suffix list ${pslVersion} (self-test passed)`);

const DYN = ['-', 'block', 'allow', 'noop'];
const STA = ['no match', 'BLOCK', 'allow (exception)'];
const host = u => new URL(u).hostname;

// Trusted sites ("whitelist" in a backup). Only hostname directives are
// modelled: one matches the page hostname itself or any subdomain of it
// (src/js/trusted-sites.js). uBlock's own context on Firefox has the page
// hostname '<uuid>.moz-extension-scheme', which the stock directive
// 'moz-extension-scheme' matches (src/js/tab.js, src/js/background.js).
const trusted = (backup.whitelist || backup.netWhitelist || [])
  .map(s => s.trim()).filter(s => s !== '' && s.startsWith('#') === false);
for (const d of trusted) {
  if (/[/:*]/.test(d)) { throw new Error(`trusted-site directive not modelled: ${d}`); }
}
const trustedBy = hn => trusted.find(d => hn === d || hn.endsWith('.' + d));
console.log(`Trusted sites: ${trusted.length ? trusted.join(', ') : '(none)'}`);

// Same order as uBlock's PageStore.filterRequest() (src/js/pagestore.js):
//   1. trusted site  2. no-csp-reports (request hostname)  3. no-remote-fonts
//   (page hostname)  4. no-scripting (page hostname, EVERY script request,
//   first- or third-party)  5. dynamic rules  6. static filters, only if
//   dynamic says nothing (0) or noop (3).
// Not modelled: dynamic URL rules (the backup has none), the CNAME second
// pass (evaluate the CNAME target as its own request instead), redirects,
// cosmetic/scriptlet filters.
function evaluate(pageURL, url, type) {
  const src = host(pageURL), des = host(url);
  const t = trustedBy(src);
  if (t !== undefined) { return `NOT FILTERED (trusted site [${t}])`; }
  if (type === 'csp_report' && sw.evaluateZ('no-csp-reports', des)) {
    return `BLOCKED by switch  [${sw.toLogData().raw}]`;
  }
  if (type === 'font' && sw.evaluateZ('no-remote-fonts', src) !== false) {
    return `BLOCKED by switch  [${sw.toLogData().raw}]`;
  }
  if (type === 'script' && sw.evaluateZ('no-scripting', src) !== false) {
    return `BLOCKED by switch  [${sw.toLogData().raw}]  (JavaScript is off on this site)`;
  }
  const d = fw.evaluateCellZY(src, des, type);
  const dyn = d === 0 ? 'dynamic: no rule' : `dynamic: ${DYN[d]} [${fw.toLogData().raw}]`;
  if (d === 1) return `BLOCKED  (${dyn})`;
  if (d === 2) return `ALLOWED  (${dyn})`;
  const s = snfe.matchRequest({ originURL: pageURL, url, type });
  const sta = `static: ${STA[s]}${s ? ' [' + snfe.toLogData().raw + ']' : ''}`;
  return `${s === 1 ? 'BLOCKED' : 'ALLOWED'}  (${dyn}; ${sta})`;
}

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
