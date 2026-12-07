# Documentation

The evidence behind the configuration in `config/` (Firefox desktop, hard mode).

| File | Content | State |
|---|---|---|
| [`sources.md`](sources.md) | Every source cited, with the exact version read | done |
| [`research/01-ubo-reference.md`](research/01-ubo-reference.md) | How uBlock decides: order of evaluation, rule precedence, trust, backup format | done |
| [`research/02-advanced-settings.md`](research/02-advanced-settings.md) | Advanced settings: defaults, documentation, the six that differ | done |
| [`research/03-filter-lists.md`](research/03-filter-lists.md) | The 33 enabled lists, measured overlap, licences | done |
| [`research/04-third-party-services.md`](research/04-third-party-services.md) | What CAPTCHAs and Google sign-in need, from vendor docs | partial (no vendor docs for YouTube, Netflix, Notion, claude.ai, GitHub) |
| [`research/05-threat-model.md`](research/05-threat-model.md) | What security sources recommend, what uBlock does not cover, Firefox on Fedora Silverblue, setup by policy; re-verified in depth (§9) | done |
| [`research/06-dns-vpn.md`](research/06-dns-vpn.md) | DNS-level blocking and the VPN: what each adds to uBlock | done (some vendor pages read only through search summaries) |
| [`research/07-per-site-rules.md`](research/07-per-site-rules.md) | Narrowest rules for Google sign-in, Netflix, Google and YouTube, with a browser checklist | done; 10 checks to run after restore |
| [`research/08-datadog-and-list-combination.md`](research/08-datadog-and-list-combination.md) | Datadog's hosts and tested filters; HaGeZi and oisd: maintainers' guidance, measured coverage and cost | done |
| [`audit/current-config-audit.md`](audit/current-config-audit.md) | What each line of the previous config did, with evidence; the former browser checks resolved | done |
| [`audit/engine-output-2026-12-07.txt`](audit/engine-output-2026-12-07.txt) | Raw output of the engine test on the previous config | done |
| [`audit/engine-output-new-config.txt`](audit/engine-output-new-config.txt) | The same engine test run on the generated backup | done |
| [`audit/post-restore-check.md`](audit/post-restore-check.md) | Checks to run in a real Firefox after restoring | to be run by the owner |
| [`decisions.md`](decisions.md) | Choices to make, red-team reviewed, with a recommended verdict each | decided 2026-12-07 |

To re-run the engine test on a backup exported from uBlock (Settings, "Back up to file"):

```bash
cd scripts && npm install && node audit-backup.mjs /path/to/my-ublock-backup.txt
```

The engine is loaded by `scripts/load-engine.mjs`, which loads the public suffix list from `scripts/data/public_suffix_list.dat` and stops if that list is not working. Reason: the list bundled in `@gorhill/ubo-core` 0.1.30 is silently rejected, and without a list uBlock's engine treats other subdomains of the same site (for example `www.google.com` to `accounts.google.com`) as third-party. Custom test scripts should use `loadEngine()` too.

`scripts/check.mjs` tests the generated backup against the decisions; `scripts/check-with-lists.mjs` repeats those tests with local copies of filter lists loaded.
