// Loads uBlock Origin's filtering engines (npm @gorhill/ubo-core) with a
// WORKING public suffix list, and refuses to continue if it is not working.
//
// Why: @gorhill/ubo-core 0.1.30 ships its public suffix list as
// build/publicsuffixlist.json, serialised as a plain JSON object instead of a
// Uint32Array, so publicSuffixList.fromSelfie() rejects it and pslInit()
// silently carries on with an EMPTY list (checked 2026-12-07). With an empty
// list every request to a different hostname of the same site (for example
// www.google.com -> accounts.google.com) is treated as third-party, which
// makes $third-party filters and 3p dynamic rules give wrong answers.
// Real uBlock downloads the current list from publicsuffix.org, so we load
// the current list from data/public_suffix_list.dat instead.
import { readFileSync } from 'node:fs';
import { StaticNetFilteringEngine, pslInit } from '@gorhill/ubo-core';
import DynamicHostRuleFiltering from '@gorhill/ubo-core/js/dynamic-net-filtering.js';
import DynamicSwitchRuleFiltering from '@gorhill/ubo-core/js/hnswitches.js';
import publicSuffixList from '@gorhill/ubo-core/lib/publicsuffixlist/publicsuffixlist.js';

const PSL_PATH = new URL('./data/public_suffix_list.dat', import.meta.url);

export async function loadEngine({ filters = '', dynamicRules = '', switches = '' } = {}) {
  const snfe = await StaticNetFilteringEngine.create();
  const pslText = readFileSync(PSL_PATH, 'utf8');
  pslInit(pslText);
  // Self-test: these must hold with any real public suffix list.
  const checks = [
    ['www.youtube.com', 'youtube.com'],
    ['mail.google.com', 'google.com'],
    ['a.b.example.co.uk', 'example.co.uk'],
    ['someone.github.io', 'someone.github.io'],
  ];
  for (const [hostname, expected] of checks) {
    const got = publicSuffixList.getDomain(hostname);
    if (got !== expected) {
      throw new Error(`Public suffix list not working: getDomain(${hostname}) = "${got}", expected "${expected}"`);
    }
  }
  const pslVersion = (/^\/\/ VERSION: (.+)$/m.exec(pslText) || [])[1] || 'unknown';
  await snfe.useLists([{ name: 'user-filters', raw: filters }]);
  const fw = new DynamicHostRuleFiltering();
  fw.fromString(dynamicRules);
  const sw = new DynamicSwitchRuleFiltering();
  sw.fromString(switches);
  return { snfe, fw, sw, publicSuffixList, pslVersion };
}
