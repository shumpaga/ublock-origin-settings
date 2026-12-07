# 03. Filter lists

Source IDs are defined in [`../sources.md`](../sources.md). All facts observed 2026-12-07.

The exported config enables 33 lists: "My filters", 20 lists that ship with uBlock, and 12 imported by URL.

## A. Lists that ship with uBlock (20 enabled)

From SRC `assets/assets.json`. "Default" means a stock uBlock install enables it.

| Key in backup | Title in uBlock | Default? |
|---|---|---|
| `ublock-filters` | uBlock filters – Ads | yes |
| `ublock-badware` | uBlock filters – Badware risks | yes |
| `ublock-privacy` | uBlock filters – Privacy | yes |
| `ublock-quick-fixes` | uBlock filters – Quick fixes | yes |
| `ublock-unbreak` | uBlock filters – Unbreak | yes |
| `easylist` | EasyList | yes |
| `easyprivacy` | EasyPrivacy | yes |
| `urlhaus-1` | Online Malicious URL Blocklist | yes |
| `plowe-0` | Peter Lowe's Ad and tracking server list | yes |
| `adguard-mobile` | AdGuard – Mobile Ads | no |
| `adguard-spyware-url` | AdGuard/uBO – URL Tracking Protection | no |
| `block-lan` | Block Outsider Intrusion into LAN | no |
| `dpollock-0` | Dan Pollock's hosts file | no |
| `fanboy-cookiemonster` | EasyList – Cookie Notices | no |
| `fanboy-social` | EasyList – Social Widgets | no |
| `easylist-chat` | EasyList – Chat Widgets | no |
| `easylist-newsletters` | EasyList – Newsletter Notices | no |
| `easylist-notifications` | EasyList – Notifications | no |
| `easylist-annoyances` | EasyList – Other Annoyances | no |
| `ublock-annoyances` | uBlock filters – Annoyances | no |

All nine stock-default lists are enabled. Shipped but not enabled, for reference: `curben-phishing` (Phishing URL Blocklist), `ublock-cookies-easylist` (uBlock filters – Cookie Notices), `adguard-generic` (AdGuard – Ads).

External guidance on built-in lists: ARKENFOX recommends "Enable `AdGuard URL Tracking Protection`" (enabled here) and "Setup your blocking mode".

## B. Lists imported by URL (12 enabled)

Header fields are quoted from the downloaded files. "Rules" is the count of non-comment lines.

| List | URL host | Version / last modified in file | Rules | Scriptlet (`+js`) lines | Cosmetic lines |
|---|---|---|---|---|---|
| Actually Legitimate URL Shortener Tool (DandelionSprout) | gitlab.com | `01December2026v4` | 3136 | 4 | 4 |
| Block third party fonts (yokoffing) | raw.githubusercontent.com | `7 September 2026` | 95 | 0 | 0 |
| click2load filters (yokoffing) | raw.githubusercontent.com | `30 May 2026` | 64 | 0 | 0 |
| Dandelion Sprout's Anti-Malware List | gitlab.com | `27November2026v1` | 14018 | 0 | 556 |
| HaGeZi DynDNS | gitlab.com | `06 Dec 2026 23:15 UTC` | 1946 | 0 | 0 |
| HaGeZi Threat Intelligence Feeds, mini | gitlab.com | `06 Dec 2026 22:54 UTC` | 134760 | 0 | 0 |
| HaGeZi Multi ULTIMATE mini | gitlab.com | `06 Dec 2026 23:08 UTC` | 140830 | 0 | 0 |
| HaGeZi Most Abused TLDs | gitlab.com | `04 Dec 2026 22:05 UTC` | 446 | 0 | 0 |
| FMHY Unsafe sites, Basic | raw.githubusercontent.com | `09 Oct 2026 07:49 UTC` | 318 | 0 | 8 |
| BadBlock – Unsafe (celenity) | badblock.celenity.dev | `04June2026v1` | 701 | not counted | not counted |
| BadBlock (celenity) | badblock.celenity.dev | `04October2026v1` | 16473 | not counted | not counted |
| oisd big | big.oisd.nl | `2026-12-07T02:08:30+0000` | 214110 | not counted | not counted |

All 12 URLs returned HTTP 200.

### Observations

- **BadBlock is the least recently updated.** "Unsafe" is dated 4 June 2026 and "BadBlock" 4 October 2026, while both declare `Expires: 1 hour`. The author's own Phoenix project (PHOENIX, updated 2026-11-13) now loads these lists from `gitlab.com/celenityy/BadBlock/-/raw/pages/abp/...`, not from `badblock.celenity.dev`. Whether the two locations serve the same file was not compared.
- **The forked guide recommends two of these lists only conditionally.** README: "if you don't have a DNS content blocking solution in place ..., you could also use" HaGeZi Most Abused TLDs and OISD Big. Both are enabled here.
- **Three large multi-purpose lists are stacked**: HaGeZi ULTIMATE mini (140830), HaGeZi TIF mini (134760), oisd big (214110), plus BadBlock (16473). Overlap, measured on 2026-12-07 copies, counting only plain `||hostname^` entries and treating an entry as covered when the same hostname or a parent domain is in another list:

  | List | Hostname entries | Also blocked by the other four lists | Blocked by this list only |
  |---|---|---|---|
  | oisd big | 214,106 | 65.2% | 34.8% |
  | HaGeZi ULTIMATE mini | 140,830 | 44.9% | 55.1% |
  | HaGeZi TIF mini | 134,760 | 65.3% | 34.7% |
  | BadBlock | 14,148 | 31.9% | 68.1% |
  | BadBlock – Unsafe | 656 | 100% | 0% |

  Each large list still contributes a third or more of entries that no other list here has. **BadBlock – Unsafe adds nothing while BadBlock is enabled:** all 656 of its hostname entries are also in BadBlock alone.
- **BadBlock probably does not update today.** As seen from the research environment's DNS, `badblock.celenity.dev` is a CNAME for a host on another registrable domain. Firefox's uBlock re-checks a request under its CNAME target, and in this config that target is blocked by `* * 3p block` (see `../audit/current-config-audit.md` §2.2). Not observed in a browser; it depends on the DNS answer the browser gets.
- **HaGeZi Most Abused TLDs blocks whole top-level domains.** HaGeZi DynDNS blocks dynamic-DNS providers. The domain of the router's dynamic-DNS provider was searched for in the HaGeZi DynDNS, TIF, ULTIMATE and Most Abused TLDs files and not found, so those four lists do not block the router today.
- Phoenix's current default selection differs from this config in two visible ways: it enables **BadBlock+** rather than BadBlock, and it leaves **HaGeZi Most Abused TLDs** and the HaGeZi **TIF** lists unchecked by default.

## C. What an imported list is able to do

An imported list is not trusted (see `01-ubo-reference.md` section 6 and `02-advanced-settings.md`), so it cannot use `trusted-*` scriptlets, `$replace`, `$uritransform` or `$urlskip`. It can still block or allow requests, hide page elements, and use ordinary scriptlets.

PG on the general risk: uBlock Origin Lite "does not require broad 'read/modify data' permissions to function, which lowers the risk of Passive Attacks on your browser if a malicious rule is added to a filter list." By implication each added list in full uBlock Origin is a party you trust.

uBlock ships a guard against a list author switching uBlock off: WIKI `Static-filter-syntax` on why lists cannot disable uBlock for a site, "to be sure that users explicitly disable uBO themselves ..., not having some external filter list decide for them."

## D. Licences and maintainers' own guidance

| List | Licence | Where stated |
|---|---|---|
| HaGeZi (DynDNS, TIF mini, ULTIMATE mini, Most Abused TLDs) | GPL-3.0 | list header `! License:`; HAGEZI README |
| oisd big | GPL-3.0 | list header; `LICENSE` in `sjhgvr/oisd` (commit `d56d75e`) |
| DandelionSprout (Anti-Malware, Legitimate URL Shortener) | "Dandelicence" v1.4 (the author's own permissive licence) | repo `LICENSE.md` (commit `fee7526`) |
| FMHY Unsafe sites | GPL-3.0 | list header (repo commit `689fbc8`) |
| BadBlock | GPL-3.0-or-later | README "Licensing" |

HAGEZI `FAQ.md`: "**Whenever you can, pair your main list with the Threat Intelligence Feeds (TIF) list.**… Normal, Pro, Pro++, and Ultimate already carry some as part of their normal build, but never the full feed, so adding TIF still closes gaps."; "**Pick exactly one Multi tier.**"; "combine TIF with the Dynamic DNS list…, the Most Abused TLDs list". Mini variants keep "only its domains that appear on the Top 1M/10M lists". No recommendation about oisd; oisd big appears in HaGeZi's `sources.md` as one of its sources.

BadBlock (BADBLOCK): the files at `badblock.celenity.dev` are byte-identical to the author's repository (`pages` branch, commit `ab58b46`, version `04October2026v1`); the repository itself has had no commit since 4 October 2026. "BadBlock+" is BadBlock plus an annoyances section.

## Not done yet

- Known-breakage history per list.
