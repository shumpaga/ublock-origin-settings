# 08. Datadog filters, and combining HaGeZi with oisd

Questions (2026-12-07): which hosts does Datadog's browser SDK contact, and which filters cover them without over-blocking? Is the combination HaGeZi ULTIMATE mini + TIF mini + DynDNS + Most Abused TLDs + oisd big sound, and would HaGeZi's full lists make oisd redundant?

Second, in-depth pass; it replaces the quick answers given earlier. Sources read directly (see `../sources.md`): DATADOG-SDK `30cd7b7` (v7.19.0) plus tags v1.0.0 to v6.33.0; HAGEZI `f9bf898` and its wiki; OISD (`sjhgvr/oisd` `d56d75e` and the pages of oisd.nl); UASSETS `dc4ed93`. Engine tests use `scripts/load-engine.mjs`. "The owner's lists" below are the lists enabled in the audited backup.

## PART 1 — Datadog

### A) Errors and gaps in the previous claim ("nine explicit `||host^$important` filters cover the SDK")

1. **Not complete.** The owner's two lines plus the nine block 35 of my 44 real-shaped SDK URLs. The nine misses:
   - `api.ddog-gov.com` and `api.us2.ddog-gov.com` (Live Debugger probe delivery; `ddog-gov.com` itself was never added).
   - Any `site` value outside the eight typed ones. `site` is a free string validated only by `/(datadog|ddog|datad0g|dd0g)/`.
   - Staging hosts, and the CloudFront host that SDK v5 used for remote configuration.
2. **The justification was wrong.** Most of the nine hosts are already in the owner's lists. What the custom lines actually add:
   - `$important` beats EasyPrivacy's exception filters, which currently allow Datadog on about a dozen sites (grubhub.com, sncf-connect.com, espn.com and others).
   - `browser-intake-us2-ddog-gov.com` is in none of the lists.
3. **"No hostname filter catches the proxy" is true but incomplete.** When `proxy` is a string, the SDK always emits `?ddforward=`, which a URL-pattern filter blocks on any host. No enabled list has such a filter.
4. **Not flagged: the current two lines block Datadog's own website.** `||datadoghq.com^$important` has no `$third-party`, so it strict-blocks `app.datadoghq.com` and `docs.datadoghq.com` as pages and blocks their first-party requests (engine output in C).
5. Subdomain variants (`sdk-configuration.`, `quota.`, `pci.`, `rum.`, `logs.`, `session-replay.`, `trace.`) are covered by the nine, because `||` matches at any label boundary. That part of the claim holds.

### B) Verified facts (file:line at 30cd7b7 unless a tag is given)

**Site list** — `packages/js-core/src/transport/intakeSites.ts:2-11`: type `Site` = `'datadoghq.com' | 'us3.datadoghq.com' | 'us5.datadoghq.com' | 'datadoghq.eu' | 'ddog-gov.com' | 'us2.ddog-gov.com' | 'ap1.datadoghq.com' | 'ap2.datadoghq.com' | (string & {})`. Line 14: `INTAKE_SITE_STAGING: Site = 'datad0g.com'`.

**Site validation** — `packages/js-core/src/entries/configuration.ts:361` `const DATADOG_SITE_REGEX = /(datadog|ddog|datad0g|dd0g)/`; `:404-405` `case 'site': if (typeof value !== 'string' || !DATADOG_SITE_REGEX.test(value))`. Any string containing one of those words is accepted. The repo itself uses `prtest00.datadoghq.com` (`scripts/deploy/lib/testHelpers.ts:105`), and HaGeZi lists `browser-intake-uk1-datadoghq.com`.

**Host builder** — `packages/js-core/src/transport/endpointBuilder.ts:157-164`:
```
const domainParts = site.split('.')
const extension = domainParts.pop()
let domain = `browser-intake-${domainParts.join('-')}.${extension!}`
if (subdomain) { domain = `${subdomain}.${domain}` }
return `https://${domain}${pathAndParameters}`
```
- Path: `:85` `` path: `/api/v2/${trackType}` ``.
- Tracks: `:10` `'logs' | 'rum' | 'replay' | 'profile' | 'exposures' | 'flagevaluation' | 'debugger'`.
- Query string (`:178-184`): `ddsource=…&dd-api-key=…&dd-evp-origin-version=…&dd-evp-origin=browser&dd-request-id=…`.
- Dual shipping always targets US1 (`:111` `site: INTAKE_SITE_US1`).

**Every network call site in the SDK** (grep for `fetch(`, `sendBeacon(`, XHR, WebSocket):

| Purpose | Code | Host |
|---|---|---|
| Intake batches: rum, logs, replay, profile, debugger, telemetry | `packages/browser-core/src/transport/httpRequest.ts:162` (sendBeacon), `:191` (fetch) | `browser-intake-<site>` |
| Remote configuration | `packages/browser-rum-core/src/domain/configuration/remoteConfiguration.ts:352-356` (`subdomain: 'sdk-configuration'`), fetched at `:317` | `sdk-configuration.browser-intake-<site>` |
| Profiling quota | `packages/browser-rum/src/domain/profiling/quotaCheck.ts:34-40` (`path: '/api/v2/profiling/quota'`, `subdomain: 'quota'`), fetched at `:53` | `quota.browser-intake-<site>` |
| Live Debugger probe delivery | `packages/browser-debugger/src/domain/deliveryApi.ts:41` `` return `https://api.${site}${DELIVERY_API_PATH}` ``, fetched at `:107` | `api.<site>` |

- Telemetry uses the same `rum` endpoint: `packages/browser-core/src/domain/telemetry/telemetry.ts:223`.
- Session replay: `packages/browser-rum/src/boot/datadogRecorder.ts:54,62`. Profiles: `packages/browser-rum-core/src/transport/formDataTransport.ts:38`. Logs: `packages/browser-logs/src/transport/startLogsBatch.ts:16`.
- Deflate worker: `packages/browser-rum/src/domain/deflate/deflateWorker.ts:48` `new Worker(configuration.workerUrl || URL.createObjectURL(new Blob([...])))`. It is a blob or a same-origin URL, so no Datadog host.
- PCI intake no longer exists in v7. CHANGELOG.md:694 "Remove usePciIntake option (#4335)"; `:691` "remove internalAnalyticsSubdomain and INTAKE_SITE_FED_STAGING (#4354)".

**CDN and script origins**
- README.md:38-43: `https://www.datadoghq-browser-agent.com/{us1,us3,us5,eu1,ap1}/v7/datadog-{logs,rum,rum-slim}.js`, and US1-FED `…/datadog-rum-v7.js`.
- Lazy chunks (`packages/browser-rum/src/boot/lazyLoadRecorder.ts:18`, `lazyLoadProfiler.ts:18`) load from wherever the bundle is hosted.
- `packages/browser-core/src/domain/telemetry/telemetry.ts:50-53` `ALLOWED_FRAME_URLS` lists `https://www.datadoghq-browser-agent.com`, `https://www.datad0g-browser-agent.com`, `https://d3uc069fcn7uxw.cloudfront.net`, `https://d20xtzwzcl0ceb.cloudfront.net`. At this commit these are script origins used to filter telemetry errors, not hosts the SDK posts to.
- `scripts/deploy/upload-source-maps.ts:68-76` says canary builds "load the SDK from CloudFront URLs" (`d20xtzwzcl0ceb.cloudfront.net`).

**Complete host set at 30cd7b7, per `site`**

| site | intake (plus `sdk-configuration.` and `quota.` subdomains) | debugger delivery |
|---|---|---|
| datadoghq.com (default) | browser-intake-datadoghq.com | api.datadoghq.com |
| us3.datadoghq.com | browser-intake-us3-datadoghq.com | api.us3.datadoghq.com |
| us5.datadoghq.com | browser-intake-us5-datadoghq.com | api.us5.datadoghq.com |
| ap1.datadoghq.com | browser-intake-ap1-datadoghq.com | api.ap1.datadoghq.com |
| ap2.datadoghq.com | browser-intake-ap2-datadoghq.com | api.ap2.datadoghq.com |
| datadoghq.eu | browser-intake-datadoghq.eu | api.datadoghq.eu |
| ddog-gov.com | browser-intake-ddog-gov.com | api.ddog-gov.com |
| us2.ddog-gov.com | browser-intake-us2-ddog-gov.com | api.us2.ddog-gov.com |
| datad0g.com (staging) | browser-intake-datad0g.com | api.datad0g.com |
| any other accepted string `x.y.tld` | browser-intake-x-y.tld | api.x.y.tld |

Plus the script hosts: `www.datadoghq-browser-agent.com`; staging `www.datad0g-browser-agent.com`; canary `d20xtzwzcl0ceb.cloudfront.net` and `d3uc069fcn7uxw.cloudfront.net`.

**Older major versions** (read with `git show <tag>:<file>`)
- **v1.0.0** `packages/core/src/configuration.ts:112-115`: `` `https://${type}-http-intake.logs.${domain}/v1/input/${conf.clientToken}?ddsource=…` `` with type `browser|rum` and domain `datadoghq.com|datadoghq.eu` (or `datad0g.*`). Hosts: `browser-http-intake.logs.datadoghq.{com,eu}`, `rum-http-intake.logs.datadoghq.{com,eu}`. CDN: `https://www.datadoghq-browser-agent.com/datadog-rum-us.js`.
- **v1.26.3** `packages/core/src/domain/configuration.ts:108-119, 245-253`: classic `browser-`, `rum-`, `public-trace-http-intake.logs.<site>`; alternate `logs.`, `rum.`, `trace.browser-intake-<site>`. Proxy: `:237-238` `proxyHost` with `ddhost=<datadogHost>&`.
- **v2.18.0** `packages/core/src/domain/transportConfiguration.ts:5-19, 136-150`: same, plus `session-replay.browser-intake-<site>`.
- **v3.11.0** `packages/core/src/domain/configuration/endpointBuilder.ts:7-18, 82-92`: classic `browser-` and `rum-http-intake.logs.<site>` for US and EU only; otherwise `{logs,rum,session-replay}.browser-intake-<site>`; proxy `` `https://${proxyHost}${path}?ddhost=${host}&…` `` (`:68`).
- **v4.50.1** endpointBuilder.ts:
  - `:83-84`: `{logs,rum,session-replay}.browser-intake-<site>`; ap1 has no subdomain.
  - `:77-78`: `<internalAnalyticsSubdomain>.datadoghq.com`.
  - `:55-67`: proxy `?ddforward=`; legacy `proxyUrl` puts the full intake URL in `ddforward`.
- **v5.35.1** and **v6.33.0**:
  - `browser-intake-<site>`.
  - `PCI_INTAKE_HOST_US1 = 'pci.browser-intake-datadoghq.com'` (intakeSites.ts).
  - `http-intake.logs.dd0g-gov.com` (endpointBuilder.ts:72-74).
  - v5 remote config: `REMOTE_CONFIGURATION_URL = 'https://d3uc069fcn7uxw.cloudfront.net/configuration'` (packages/rum-core/src/domain/configuration/remoteConfiguration.ts:5).
  - v6 remote config: `https://sdk-configuration.${buildEndpointHost('rum', configuration)}/…` (same file, `:313`).

**The `proxy` option and what cannot be blocked by hostname** — `packages/browser-core/src/domain/configuration/configuration.ts:123-129`: "Optional proxy URL, for example: https://www.proxy.com/path." `proxy?: string | ProxyFn`. `endpointBuilder.ts:30`: `type ProxyFn = (options: { path: string; parameters: string; subdomain?: string }) => string`. `endpointBuilder.ts:145-155`:
```
if (typeof proxy === 'string') {
  let url = `${normalizeUrl(proxy)}?ddforward=${encodeURIComponent(pathAndParameters)}`
  if (subdomain) { url += `&ddforwardSubdomain=${subdomain}` }
  return url
}
if (typeof proxy === 'function') { return proxy({ path, parameters, subdomain }) }
```
Also `remoteConfigurationProxy` (remoteConfiguration.ts:348-349) and the debugger `proxy` (deliveryApi.ts:37-40) replace the host entirely.

Stated plainly:
- **String proxy:** the host is the site's own, so no hostname filter works. The URL always contains `?ddforward=` (v4 to v7) or `ddhost=` (v1 to v3), so a pattern filter blocks it (tested).
- **Function proxy:** the site chooses the whole URL. If it keeps the SDK's query string, `?ddsource=…&dd-api-key=` is blockable. If it moves everything into the path or body, nothing in uBlock's network filtering can identify the request.
- **Self-hosted or npm-bundled SDK:** no CDN request at all; the script is part of the site's own bundle.
- **CNAME uncloaking does not help** (my reasoning, not from the code): the proxy is an HTTP forwarder on the site's domain, not a DNS alias.
- Only turning JavaScript off for the site (the owner's default `no-scripting: * true`) or cosmetic/scriptlet work per site stops these cases.

**What the owner's lists already block** (grep plus engine; line numbers from today's copies)
- EasyPrivacy (`uassets/thirdparties/easylist/easyprivacy.txt`):
  - `:11387` `||browser-intake-datadoghq.com^`
  - `:4473` `||browser-intake-datadoghq.eu^$third-party`
  - `:4701` `||datadoghq-browser-agent.com^$third-party`
  - `:4702` `||datadoghq.eu^$third-party`
  - `:12530` `||logs.datadoghq.com^$third-party`
  - `:16272` `||datadoghq.com/api/v2/rum`
  - generic `/logs?ddsource=` (`:1570`), `/replay?ddsource=` (`:2077`), `/rum?ddsource=` (`:2141`)
- EasyPrivacy **exceptions**:
  - `:56527` `@@||browser-intake-datadoghq.com^$xmlhttprequest,domain=grubhub.com|mightyape.co.nz`
  - `:56528` `@@||browser-intake-datadoghq.eu^$xmlhttprequest,domain=sncf-connect.com`
  - `:56603` `@@||datadoghq-browser-agent.com^$script,domain=bbcgoodfood.com|cdn.spatialbuzz.com|dashboard.getdriven.app|espn.com|goindigo.in|hungryroot.com|usa.experian.com|wirecutterstore.nytimes.co…`
  - `:57228` `@@||datadoghq-browser-agent.com/*/datadog-logs.js$domain=crosset.onward.co.jp`
- HaGeZi ultimate.mini.txt: `:71218-71226` browser-intake-{ap1,ap2,(us1),eu,online,ddog-gov,uk1,us3,us5}; `:80118` `||datadoghq-browser-agent.com^`; `:14805-14822` various `*.datadoghq.com/.eu`. No us2-ddog-gov.
- oisd-big.txt: `:34488-34491` (browser-http-intake.logs.datadoghq.com, browser-intake-datadoghq.com, .eu, ddog-gov.com); `:88997`; `:90169`.
- BadBlock (badblock.txt): `:213` and `:11056` `||datadoghq.com^`; `:10494-10496` us1, us3, us5 intake; `:11055` `||datadoghq-browser-agent.com^`; `:8839` `/datadog-rum.js$script`.
- Peter Lowe (uAssets serverlist `:1148-1149, 2824-2825, 2896`): four classic hosts and `session-replay.browser-intake-datadoghq.com`.
- In none of them: `browser-intake-us2-ddog-gov.com`, `ddog-gov.com` API hosts, the two CloudFront hosts, `datad0g*`, `ddforward`, `ddhost`.

### C) Recommended filters and engine output

Engine: `scripts/load-engine.mjs`, one process per run, 44 "must block" URLs, 11 proxy/relay URLs, 15 controls, 3 EasyPrivacy-exception sites. Requests originate from `https://shop.example/` unless stated. For `main_frame` rows I emulate uBlock's strict blocking by also matching type `no_type`.

**Decision to make first: is blocking Datadog's own website intended?** With today's two lines:
```
BLOCK ctl: datadoghq.com as page   main_frame     https://app.datadoghq.com/dashboard/lists          <= [strict-block via no_type] ||datadoghq.com^$important
BLOCK ctl: docs page               main_frame     https://docs.datadoghq.com/real_user_monitoring/   <= [strict-block via no_type] ||datadoghq.com^$important
BLOCK ctl: datadoghq.com 1p xhr    xmlhttprequest https://app.datadoghq.com/api/v1/dashboard         <= ||datadoghq.com^$important
BLOCK ctl: datadoghq.com 1p static script         https://static.datadoghq.com/static/c/1/chunk.js   <= ||datadoghq.com^$important
BLOCK ctl: datadoghq.eu page       main_frame     https://app.datadoghq.eu/                          <= [strict-block via no_type] ||datadoghq.eu^$important
```
- I recommend adding `$third-party`. Tracking on other sites is still blocked; the Datadog app and docs open.
- If the owner never uses Datadog and wants it dead everywhere, keep the lines as they are; it is a choice, not a bug.
- If BadBlock is enabled, its own untyped `||datadoghq.com^` (badblock.txt:213) still strict-blocks `datadoghq.com` pages even after this change. Using Datadog would then also need something like `@@||datadoghq.com^$document` plus a first-party exception.

**Recommended set, variant 1 (explicit hosts; nothing can over-match):**
```
! Datadog browser SDK — hosts from DataDog/browser-sdk 30cd7b7 (v7.19.0) and tags v1.0.0–v6.33.0
||datadoghq.com^$important,third-party
||datadoghq.eu^$important,third-party
||ddog-gov.com^$important,third-party
||datadoghq-browser-agent.com^$important
||browser-intake-datadoghq.com^$important
||browser-intake-us3-datadoghq.com^$important
||browser-intake-us5-datadoghq.com^$important
||browser-intake-ap1-datadoghq.com^$important
||browser-intake-ap2-datadoghq.com^$important
||browser-intake-datadoghq.eu^$important
||browser-intake-ddog-gov.com^$important
||browser-intake-us2-ddog-gov.com^$important
! relays through a site's own domain (SDK "proxy" option)
?ddforward=$important
?ddsource=*&dd-api-key=$important
! optional: legacy proxyHost (SDK v1–v3), Datadog staging/canary, v5 remote configuration
?ddhost=$important
||browser-intake-datad0g.com^$important
||datad0g-browser-agent.com^$important
||dd0g-gov.com^$important
||d3uc069fcn7uxw.cloudfront.net^$important
||d20xtzwzcl0ceb.cloudfront.net^$important
```
**Variant 2:** replace the eight `||browser-intake-…` lines and `||browser-intake-datad0g.com^` with one regex, which also catches regions Datadog adds later:
```
/^https?:\/\/(?:[^\/?#]+\.)?browser-intake-(?:[a-z0-9]+-)?(?:datadoghq|ddog-gov|datad0g)\.(?:com|eu)[\/:]/$important
```

**Engine results (blocked / total):**

| Filter set | must block (44) | proxy/relay (11) | controls (15) | EasyPrivacy-exception sites (3) |
|---|---|---|---|---|
| A: owner today (2 lines) | 7 | 0 | 6 (incl. 3 Datadog pages, 2 first-party requests) | 0 |
| B: previous claim (2 + nine) | 35 | 0 | 4 | not run with this group; the nine are `$important`, so expected 3 |
| Variant 1, all 20 lines | 44 | 8 | 2 | 3 |
| Variant 1, first 12 lines only | 37 | 0 | 2 | 3 |
| Variant 2, all lines | 44 | 8 | 2 | 3 |
| `||browser-intake-$important` alone | 26 (all 26 browser-intake rows) | 0 | 3 | 2 |
| Regex alone | 26 (the same 26) | 0 | 1 | 2 |
| Owner's lists only, no custom filters | 38 | 3 | 7 | 0 (all three `ALLOW(exc)`) |
| EasyPrivacy alone | 35 | 2 | 1 | 0 |
| Variant 2 + all owner lists | 44 | 9 | 7 | 3 |

- The two controls blocked by variants 1 and 2 are intended: Datadog's own RUM sent from `app.datadoghq.com`, and a third-party image from `imgix.datadoghq.com`.
- The seven blocked controls in the two "with lists" rows come from BadBlock's untyped `||datadoghq.com^` (four Datadog first-party rows), intake blocked on Datadog's own app, the third-party image, and HaGeZi's relay entry.

Rows B misses: `browser-intake-datad0g.com`, `…-prtest00-datadoghq.com`, `…-uk1-datadoghq.com`, `api.ddog-gov.com`, `api.us2.ddog-gov.com`, `www.datad0g-browser-agent.com`, `d20xtzwzcl0ceb.cloudfront.net`, `d3uc069fcn7uxw.cloudfront.net/configuration/…`, `http-intake.logs.dd0g-gov.com`.

Rows the owner's lists miss without custom filters: `sdk-configuration.browser-intake-us2-ddog-gov.com`, both `api.*ddog-gov.com`, the staging CDN, both CloudFront hosts.

Selected output lines for the recommended set:
```
BLOCK v7 us2-fed                    https://browser-intake-us2-ddog-gov.com/api/v2/rum?…                     <= ||browser-intake-us2-ddog-gov.com^$important
BLOCK v7 remote config us1          https://sdk-configuration.browser-intake-datadoghq.com/v1/abc123.json    <= ||browser-intake-datadoghq.com^$important
BLOCK v7 profiling quota us3        https://quota.browser-intake-us3-datadoghq.com/api/v2/profiling/quota?…  <= ||browser-intake-us3-datadoghq.com^$important
BLOCK v7 debugger delivery us2-fed  https://api.us2.ddog-gov.com/api/ui/debugger/probe-delivery              <= ||ddog-gov.com^$3p,important
BLOCK v5/v6 PCI logs                https://pci.browser-intake-datadoghq.com/api/v2/logs?…                   <= ||browser-intake-datadoghq.com^$important
BLOCK v4 replay sub us3             https://session-replay.browser-intake-us3-datadoghq.com/api/v2/replay?…  <= ||browser-intake-us3-datadoghq.com^$important
BLOCK v1-2 classic trace            https://public-trace-http-intake.logs.datadoghq.com/v1/input/…           <= ||datadoghq.com^$3p,important
BLOCK v7 free-string site prtest00  https://browser-intake-prtest00-datadoghq.com/api/v2/rum?…               <= ?ddsource=*&dd-api-key=$important   (variant 1; the regex in variant 2)
BLOCK proxy string (v4-v7) 1p       https://shop.example/dd-proxy?ddforward=%2Fapi%2Fv2%2Frum%3F…            <= ?ddforward=$important
BLOCK proxyHost (v1-v3) 1p          https://dd.shop.example/v1/input/pubabc?ddhost=rum-http-intake…          <= ?ddhost=$important
BLOCK proxy fn keeps path+params    https://shop.example/foo/api/v2/profile?ddsource=browser&dd-api-key=…    <= ?ddsource=*&dd-api-key=$important
-     proxy fn opaque (POST body)   https://shop.example/t
-     npm-bundled SDK (no CDN)      https://shop.example/assets/app.3f2a.js
-     self-hosted bundle name       https://shop.example/js/datadog-rum.js      (BadBlock's /datadog-rum.js$script blocks this when that list is on)
-     ctl: datadoghq.com as page    main_frame https://app.datadoghq.com/dashboard/lists
-     ctl: docs page                main_frame https://docs.datadoghq.com/real_user_monitoring/
-     ctl: datadoghq.com 1p xhr     https://app.datadoghq.com/api/v1/dashboard
-     ctl: path contains browser-intake-   https://cdn.example.net/browser-intake-form.js
-     ctl: query contains intake host      https://example.net/r?u=https://browser-intake-datadoghq.com/
-     ctl: unrelated host ending    https://notbrowser-intake-datadoghq.com/x
-     ctl: lookalike label mid      https://my-browser-intake-datadoghq.com/x
-     ctl: other cloudfront         https://d111111abcdef8.cloudfront.net/app.js
BLOCK EP exception: grubhub.com -> us1 intake   <= ||browser-intake-datadoghq.com^$important
BLOCK EP exception: espn.com -> CDN script      <= ||datadoghq-browser-agent.com^$important
```

**Wildcard alternatives and over-match risk**
- `||browser-intake-*^$important`: uBlock normalises it to `||browser-intake-` (the log shows `||browser-intake-$important`).
  - It blocks every intake host including future regions.
  - It also blocks any hostname with a label starting `browser-intake-`: my control `https://browser-intake-forms.example.org/submit` was blocked, as was the relay `browser-intake-datadoghq.eu.intern.schreinereistumpf.de`.
  - It does not match paths or query strings.
  - Risk is low but not zero.
- The regex: blocks the same 26 intake rows and none of the unrelated controls. It will not catch a new registrable domain such as HaGeZi's `browser-intake-datadoghq.online`, nor relay hosts.
- Neither covers `datadoghq-browser-agent.com`, `api.<site>`, CloudFront or proxies; those lines are still needed.

### D) Unverified (Part 1)
- Datadog's public docs (the proxy guide, the CSP page) were not fetched. Statements about proxy behaviour come from SDK code only.
- Tracks `exposures` and `flagevaluation` are declared (endpointBuilder.ts:10) but no code in this repo sends them; the feature-flag SDK lives elsewhere and its hosts were not checked.
- I sampled one tag per major line end (plus v1.0.0). Hosts used only in intermediate releases could be missed. All hosts I did find fall under `datadoghq.com`, `datadoghq.eu` or `browser-intake-*`.
- Whether the `?dd…` pattern filters cause breakage on real sites was not tested on live pages.
- Whether BadBlock is enabled in the owner's profile: the README lists it as optional; I included it in the "owner's lists" baseline.


## PART 2 — HaGeZi and list combination

### A) Errors and gaps in the previous claim

1. **The three quotes are real and in FAQ.md** (lines 83, 90, 134 at f9bf898). FAQ.md exists. The summary was selective:
   - The "Security focus" sentence (FAQ.md:90) also names Badware Hoster and NRD or DGA, not only DynDNS and Most Abused TLDs.
   - It omitted HaGeZi's rating of Ultimate: "Very experienced users with an admin available | High. Deliberately blocks some popular trackers" (FAQ.md:72).
   - It omitted the caveat that matters most for a browser-only setup: the Multi lists are CNAME-optimised for DNS filters. HaGeZi singles out uBlock Origin on Firefox as an exception (FAQ.md:461).
2. **"It gives no advice about oisd" is correct.** oisd appears only in sources.md:359-360, nowhere in README, FAQ, CHEATSHEET or the wiki.
3. **"Which it uses as one of its sources" needs qualifying.** HaGeZi says a source "is an input to the build, not something that gets pulled in whole" (FAQ.md:358), and aggregators "count as an additional signal" (FAQ.md:371). There is no per-tier mapping, so "oisd big is a source of Ultimate" cannot be confirmed from the sources file. The data says it is far from contained: Ultimate full covers 47.5% of oisd big.
4. **Not checked before: the reverse direction.** oisd's included-lists page (594 list URLs) contains no HaGeZi list, and oisd's FAQ says it excludes any list that is "a combination of other blocklists".
5. The earlier measured statement in decisions.md (each list has 35–55% unique hosts) is consistent with my numbers.

### B) Verified facts

**Which HaGeZi lists to combine, and what not to combine (FAQ.md, f9bf898)**
- `:83` "**Whenever you can, pair your main list with the [Threat Intelligence Feeds (TIF)] list.**"; `:85` "**Too big for your tool?** Use the smaller medium or mini version instead."
- `:90` "**Security focus:** combine TIF with the Dynamic DNS list…, the Badware Hoster list…, the Most Abused TLDs list (blocks entire top-level domains with bad reputations, like `.top`, `.shop`, or `.gdn`), and either the NRD lists (broad) or the DGA lists (narrower, less noise). Never both at once".
- `:132` "Yes for the add-on lists, no for the main tiers." `:134` "**Pick exactly one Multi tier.**"
- `:136` "Full, medium, and mini versions are alternatives: use Pro *or* Pro Mini, TIF *or* TIF Medium *or* TIF Mini… Running the full list next to its own mini version is pure overhead".
- `:138` advises against mixing a tier with another tier's Mini: "you get nearly all of Pro's breakage risk with only part of its extra protection".
- CHEATSHEET.md:35 "Pro/Pro++/Ultimate-level protection, low-RAM device | … Ultimate Mini + TIF Mini"; `:33` "Maximum privacy and aggressive blocking | Ultimate + TIF"; `:40` "Threat hunting / reduced attack surface | TIF + Dynamic DNS + Badware Hoster + Most Abused TLDs + NRD".

The owner's combination (Ultimate mini + TIF mini + DynDNS + Most Abused TLDs) matches these rows.

**Mini, medium, full**
- FAQ.md:203: Ultimate Mini is "a cut of that exact tier only, limited to domains that also appear on the Umbrella, Cloudflare, Tranco, Chrome, BuiltWith, Majestic, DomCop, or NetAPI Top 1M/10M lists… Fake shrinks the most".
- `:204`: "TIF Mini is a cut of **TIF Medium**, not the full TIF list directly… like every TIF variant they carry the full Fake list. That's why pairing a Multi Mini with TIF Mini brings Fake coverage back."
- `:208`: "Light and the Multi Minis only take parent domains from their own full tier, so they never block anything their full tier doesn't."
- Entry counts, README.md:90-92: Ultimate 263,493 (Mini 140,830); TIF 833,206 (Medium 243,531; Mini 134,760). They match the files in dl/.

**Are the owner's four URLs the variants HaGeZi recommends for uBlock Origin?**
- Adblock format is the uBlock format: FAQ.md:156 and README.md:104 "Adblock | Pi-hole, AdGuard, AdGuard Home, eBlocker, uBlock Origin, Brave (aggressive mode only)…".
- `adblock/spam-tlds-ublock.txt` is the uBlock-specific variant: README.md:398 "uBlock Origin | …/adblock/spam-tlds-ublock.txt | For uBlock Origin and Adblock Plus"; FAQ.md:169 explains why this list has per-tool variants. The file header says `! Syntax: uBlock`; rules are `||tld^$doc,domain=~…` (434 TLD rules), so it blocks page navigations only.
- The `-ublock` suffix exists only for that list. Ultimate, TIF and DynDNS have a single `adblock/` variant each, which is what the owner uses.
- Mini variants for browsers:
  - File titles: "HaGeZi's Multi ULTIMATE mini (best for browser/mobile ad blockers)" and "HaGeZi's Threat Intelligence Feeds - mini version (best for browser/mobile ad blockers)"; tif.medium.txt carries the same label.
  - README.md:274 heading: "Threat Intelligence Feeds, medium version (best for browser/mobile ad blockers)".
  - README.md:233: Ultimate mini is "For DNS or browser blockers on limited hardware."
- The gitlab.com/hagezi/mirror URL is official: README.md:800 "gitlab.com/hagezi/mirror | Repository mirror | Once a day, in sync with GitHub (11:00 a.m. UTC)". The files say `! Expires: 8 hours`, but that mirror changes once a day.

**Using these DNS-style lists inside uBlock**
- FAQ.md:189: "**Browser content blockers don't follow CNAMEs.** The Multi tiers and their Mini variants are CNAME-optimized for DNS-level blocking, so some domains are only covered through the blocked target they point to. Most browser extensions can't see that link".
- FAQ.md:461: "There are two exceptions: uBlock Origin on Firefox, which can resolve CNAMEs through an API only Firefox offers, and Brave's built-in blocker… If you use the lists in a content blocker, pair it with a network-wide DNS filter whenever you can".
- FAQ.md:456: the optimisation removes "roughly 20,000 domains in Normal, 100,000 in Pro, and 300,000 in Ultimate".
- README.md:610: "If you use the Multi lists in a content blocker, run a DNS filter alongside it whenever you can."
- README.md:612: "Check out Yokoffing's Recommended Filters for uBlock Origin… for good content blocker filter lists."

**Size and performance statements.** None is specific to uBlock.
- README.md:266-267: "This list is huge and can eat up a lot of memory depending on your ad blocker. If that's an issue, grab the medium or mini version instead. It's too big for the iOS AdGuard mobile app, and AdGuard Home needs at least 2 GB RAM." (TIF full)
- README.md:279: TIF Medium, "AdGuard Home needs at least 1 GB RAM".
- FAQ.md:45: "If your tool struggles with big lists, take its medium or mini version instead."

**Ultimate's breakage level**
- FAQ.md:72 (quoted above); FAQ.md:75-78 documented side effects (Meta/Facebook, Windows/Xbox, location and IP lookups → "extra CAPTCHAs, wrong regional settings").
- README.md:209: "Only use this if you know what you're doing, and make sure someone can unblock things when needed."
- Known-issues file: `share/ultimate-known-issues.txt`.

**oisd in HaGeZi's docs**
- sources.md:359-360 under "### Other" (`:337`, "Sources that cover several categories at once"): `https://raw.githubusercontent.com/sjhgvr/oisd/main/oisd_big.txt (GPL-3.0)` and `…/oisd_small.txt (GPL-3.0)`.
- sources.md:5: "**None of them is copied over one to one.** … Being listed here means a source informs the build, not that its contents show up in a list."
- FAQ.md:371: "Broad third-party compilations that have already merged multiple sources are used as well. They count as an additional signal".
- FAQ.md:394: "Showing up in an external source isn't enough for inclusion."
- No statement anywhere about stacking HaGeZi with oisd or other aggregators. The only "don't stack" rules concern HaGeZi's own tiers and variants.

**oisd's own guidance** (repo README is one line, "Info: https://oisd.nl"; quotes from oisd.nl fetched today)
- Home: "You shouldn't find any false positives! In fact, I dare you to report any ;)"; "Where most other blocklists go for the 'block ads/trackers and when something breaks it's up to the user to figure out what to whitelist'-approach .. This list prioritizes functionality over blocking."
- FAQ "What is the difference between the big and small lists?": "The big list (oisd big) blocks: Ads, (Mobile) App Ads, Phishing, Malvertising, Malware, Spyware, Ransomware, CryptoJacking ... Telemetry/Analytics/Tracking (Where not needed for proper functionality). The small list (oisd small) is a smaller, less comprehensive variant of the big list, which focuses mainly on Ads, (Mobile) App Ads".
- Setup page: "Note: Since oisd big is a superset of oisd small, using both is unnecessary." My check: 64,757 of 64,757 small entries are covered by big.
- FAQ "Should I leave the default lists enabled?": "When using this list in browser add-on blockers (eg. uBlock Origin, Safari Filters); Yes definitely, as this is not meant to be a replacement for it's default lists."
- FAQ "Do you have any other recommendations…": "This is a domain blocklist, designed to be used in a network wide DNS based ad-blocker… a browser add-on ad-blocker (Eg. uBlock Origin or the AdGuard Browser extension) is recommended."
- FAQ "Why is list X not included?": "It's a combination of other blocklists, or … it contains too many false positives, or it contains one (or more) domains that blocks something that should never be blocked".
- FAQ "Will you open source the project?": "I combine lists, remove domains that do not resolve, remove false positives, and the remainder is the list."
- oisd says nothing about combining with HaGeZi or any other third-party aggregator.
- Header of today's file: `! Entries: 214106`, `! Expires: 1 hours`, "Block. Don't break." The owner's dl/oisd-big.txt is byte-identical to `abp_big.txt` at d56d75e.

### C) Data

All eight files contain only plain `||host^` lines. "Covered" means the same host or a parent domain is present in the other list.

**How much of oisd big (214,106 entries) is covered by HaGeZi**

| Compared with | exact | via parent | covered | not covered |
|---|---|---|---|---|
| Ultimate mini | 53,324 | 8,806 | 62,130 (29.0%) | 151,976 (71.0%) |
| TIF mini | 81,876 | 3,856 | 85,732 (40.0%) | 128,374 (60.0%) |
| **Ultimate mini + TIF mini (owner today)** | 127,518 | 10,497 | **138,015 (64.5%)** | **76,091 (35.5%)** |
| + DynDNS | 127,562 | 11,212 | 138,774 (64.8%) | 75,332 (35.2%) |
| + DynDNS + Most Abused TLDs (page navigations only) | | | 152,783 (71.4%) | 61,323 (28.6%) |
| Ultimate full | 91,615 | 10,058 | 101,673 (47.5%) | 112,433 (52.5%) |
| Ultimate full + TIF mini | 156,731 | 11,472 | 168,203 (78.6%) | 45,903 (21.4%) |
| Ultimate full + TIF medium | | | 168,204 (78.6%) | 45,902 (21.4%) |
| **Ultimate full + TIF full** | 156,728 | 11,478 | **168,206 (78.6%)** | **45,900 (21.4%)** |
| + DynDNS + Most Abused TLDs | | | 172,490 (80.6%) | 41,616 (19.4%) |

- **Switching to the full lists does not make oisd redundant.** 45,900 oisd entries (21.4%) stay uncovered.
- All of the gain comes from Ultimate full. TIF full adds 3 hosts of oisd coverage over TIF mini.
- The uncovered remainder is dominated by abuse on shared hosting. Top suffixes: web.app 1,958; firebaseapp.com 1,722; r2.dev 1,135; pages.dev 1,029; weebly.com 902; vercel.app 730; blogspot.com 425. These are pages you navigate to, not third-party trackers.
- Reverse direction: oisd big covers 37.9% of Ultimate mini, 34.8% of Ultimate full, 60.8% of TIF mini, 9.9% of TIF full.
- Sanity: Ultimate mini ⊂ Ultimate full (140,829 of 140,830); TIF mini ⊂ TIF medium (all but 1); TIF medium ⊂ TIF full (all but 9).

**Same question through the engine, with the owner's other lists loaded**

Base set: uBlock filters (ads, badware, privacy, quick fixes, unbreak, annoyances, LAN), EasyList, EasyPrivacy, URLhaus, Peter Lowe, Dan Pollock, BadBlock, BadBlock Unsafe, Dandelion anti-malware, FMHY, yokoffing ×2, HaGeZi DynDNS and Most Abused TLDs. AdGuard lists were not available locally. Each oisd host was tested as a third-party script and as a page navigation.

| Configuration (no oisd) | oisd hosts still blocked | not blocked |
|---|---|---|
| base only | 90,668 (42.3%) | 123,438 (57.7%) |
| base + Ultimate mini + TIF mini | 169,250 (79.0%) | **44,856 (21.0%)** |
| base + Ultimate full + TIF mini | 176,878 (82.6%) | 37,228 (17.4%) |
| base + Ultimate full + TIF medium | 176,879 (82.6%) | 37,227 (17.4%) |
| base + Ultimate full + TIF full | 176,880 (82.6%) | 37,226 (17.4%) |

**Cost** (Node build of uBlock's engine, same base set; a relative guide, not Firefox memory)

| Configuration | unique HaGeZi + oisd hosts | download | compile time | engine buffers | serialized engine |
|---|---|---|---|---|---|
| Ultimate mini + TIF mini | 261,919 | 6.0 MB | 2.7 s | 38 MB | 29.6 MB |
| **today:** + oisd big | 348,507 | 10.8 MB | 3.0 s | 39 MB | 31.1 MB |
| Ultimate full + TIF mini | not measured | not measured | 3.0 s | 39 MB | 31.2 MB |
| Ultimate full + TIF medium | 464,893 | 11.1 MB | 2.9 s | 42 MB | 33.9 MB |
| Ultimate full + TIF full | 1,051,789 | 23.4 MB | 6.3 s | 55 MB | 48.7 MB |
| Ultimate full + TIF full + oisd big | 1,109,167 | 28.3 MB | 8.3 s | 57 MB | 50.0 MB |
| base only | — | — | 1.8 s | 32 MB | 23.9 MB |

oisd big costs about 1 MB of engine buffers and 0.3 s of compile time on top of today's setup. TIF full costs about 16 MB and 3 s.

### Options for the owner

1. **Keep as is (Ultimate mini + TIF mini + DynDNS + Most Abused TLDs + oisd big).**
   - This is HaGeZi's own "low-RAM / browser" combination (CHEATSHEET.md:35, FAQ.md:90).
   - oisd adds 76,091 hosts the two minis lack; 44,856 of them are blocked by nothing else the owner has.
   - Neither maintainer advises against the pairing.
   - oisd's stance is zero breakage, so it adds little false-positive risk next to Ultimate, which HaGeZi rates "High".
2. **Drop oisd.**
   - Saves about 4.8 MB of download and roughly 1 MB of engine memory.
   - Loses blocking for 44,856 oisd hosts (21.0%), mostly phishing or malware pages on shared hosting.
   - In hard mode, third-party requests are already blocked by dynamic rules, so page-navigation protection is where host lists still matter. That is exactly the category lost here.
3. **Switch Ultimate mini to Ultimate full, keep TIF mini, keep oisd.**
   - Costs the same engine size as today (39 MB, 31.2 MB serialized) and about 2.8 MB more download.
   - Adds 122,663 Ultimate entries, including the long tail and most of the Fake list that Mini drops (FAQ.md:203).
   - HaGeZi says the long tail "rarely causes trouble" and that the breakage risk already comes from the Mini (FAQ.md:138).
   - oisd is still not redundant afterwards: 37,228 hosts would go unblocked without it.
4. **Switch to full Ultimate + full TIF.**
   - About 1.05 million hosts, 23.4 MB download, roughly +16 MB engine memory and double the compile time.
   - HaGeZi itself warns TIF full "is huge and can eat up a lot of memory" (README.md:266).
   - It still leaves 37,226 oisd hosts unblocked, so it does not replace oisd.
   - TIF full does add about 700,000 threat domains that neither TIF mini nor oisd has.

My reading: option 1 is defensible as documented. Option 3 is the cheapest real improvement. "Drop oisd because HaGeZi already uses it as a source" is not supported by the data.

### D) Unverified (Part 2)
- Real Firefox memory and startup figures; my numbers come from the Node engine.
- **CNAME effect.** Ultimate drops about 300,000 domains whose CNAME target it already blocks. uBlock on Firefox uncloaks CNAMEs, so some oisd hosts I count as "not covered" may be blocked in practice. Measuring that needs DNS resolution of about 45,000 hosts, which I did not do. The 21% figure is therefore an upper bound on Firefox.
- Whether oisd entries that HaGeZi leaves out are deliberate exclusions by HaGeZi (false positives in its view) or simply unrated. HaGeZi publishes no per-source accounting.
- "No HaGeZi list among oisd's sources" rests on `https://oisd.nl/includedlists/big/0` (594 list URLs, zero matches for "hagezi"). I assumed page "0" is the all-on-one-page view for big; the pager reads "1 2 3 4 all-on-one-page".
- uBlock Origin's own guidance on large host lists was not looked up in this pass.
- AdGuard Mobile Ads and AdGuard URL Tracking (enabled per the owner's README) were not in the engine base set, so "blocked by nothing else" may be slightly overstated.
