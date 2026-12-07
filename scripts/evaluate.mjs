// Decides what uBlock Origin does with one request, in the same order as
// uBlock's PageStore.filterRequest() (src/js/pagestore.js):
//   1. trusted site  2. no-csp-reports (request hostname)  3. no-remote-fonts
//   (page hostname)  4. no-scripting (page hostname, EVERY script request,
//   first- or third-party)  5. dynamic rules  6. static filters, only if
//   dynamic says nothing (0) or noop (3).
// A top-level page load (main_frame) is judged by static filters only: dynamic
// block rules do not apply to it (src/js/traffic.js, root-frame path).
// Not modelled: dynamic URL rules (this config has none), the CNAME second
// pass (evaluate the CNAME target as its own request instead), redirects,
// cosmetic and scriptlet filters.
const DYN = ['-', 'block', 'allow', 'noop'];
const STA = ['no match', 'BLOCK', 'allow (exception)'];
const host = u => new URL(u).hostname;

// Trusted sites ("whitelist" in a backup). Only hostname directives are
// modelled: one matches the page hostname itself or any subdomain of it
// (src/js/trusted-sites.js). uBlock's own context on Firefox has the page
// hostname '<uuid>.moz-extension-scheme', which the stock directive
// 'moz-extension-scheme' matches (src/js/tab.js, src/js/background.js).
export function parseTrusted(lines) {
  const trusted = (lines || []).map(s => s.trim()).filter(s => s !== '' && !s.startsWith('#'));
  for (const d of trusted) {
    if (/[/:*]/.test(d)) { throw new Error(`trusted-site directive not modelled: ${d}`); }
  }
  return trusted;
}

// Returns { verdict: 'unfiltered' | 'block' | 'allow', text } for the full
// pipeline, and staticMatch() for the static filters alone (0, 1 or 2).
export function makeEvaluator({ snfe, fw, sw, trusted }) {
  const trustedBy = hn => trusted.find(d => hn === d || hn.endsWith('.' + d));
  function staticMatch(pageURL, url, type) {
    const r = snfe.matchRequest({ originURL: pageURL, url, type });
    return { r, text: `static: ${STA[r]}${r ? ' [' + snfe.toLogData().raw + ']' : ''}` };
  }
  function evaluate(pageURL, url, type) {
    const src = host(pageURL), des = host(url);
    const t = trustedBy(src);
    if (t !== undefined) { return { verdict: 'unfiltered', text: `NOT FILTERED (trusted site [${t}])` }; }
    if (type === 'main_frame') {
      const s = staticMatch(pageURL, url, type);
      return { verdict: s.r === 1 ? 'block' : 'allow', text: `${s.r === 1 ? 'BLOCKED' : 'ALLOWED'}  (page load; ${s.text})` };
    }
    const bySwitch = () => ({ verdict: 'block', text: `BLOCKED by switch  [${sw.toLogData().raw}]` });
    if (type === 'csp_report' && sw.evaluateZ('no-csp-reports', des)) { return bySwitch(); }
    if (type === 'font' && sw.evaluateZ('no-remote-fonts', src) !== false) { return bySwitch(); }
    if (type === 'script' && sw.evaluateZ('no-scripting', src) !== false) {
      const b = bySwitch(); b.text += '  (JavaScript is off on this site)'; return b;
    }
    const d = fw.evaluateCellZY(src, des, type);
    const dyn = d === 0 ? 'dynamic: no rule' : `dynamic: ${DYN[d]} [${fw.toLogData().raw}]`;
    if (d === 1) return { verdict: 'block', text: `BLOCKED  (${dyn})` };
    if (d === 2) return { verdict: 'allow', text: `ALLOWED  (${dyn})` };
    const s = staticMatch(pageURL, url, type);
    return { verdict: s.r === 1 ? 'block' : 'allow', text: `${s.r === 1 ? 'BLOCKED' : 'ALLOWED'}  (${dyn}; ${s.text})` };
  }
  return { evaluate, staticMatch, javascriptOff: hn => sw.evaluateZ('no-scripting', hn) !== false };
}
