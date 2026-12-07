# 01. How uBlock Origin actually decides

Source IDs (SRC, WIKI, ...) are defined in [`../sources.md`](../sources.md). Quotes are verbatim.

## 1. Order in which a request is judged

SRC `src/js/pagestore.js`, method `filterRequest(fctxt)`, in this order:

1. Trusted site? If yes, nothing is filtered.
2. `no-csp-reports` switch (CSP report requests only).
3. `no-remote-fonts` switch (font requests only): `if ((fctxt.itype & fc.FONT_ANY) !== 0 && this.filterFont(fctxt) === 1) { return 1; }`
4. `no-scripting` switch (script requests).
5. Dynamic URL rules.
6. Dynamic hostname/type rules ("My rules"), only when advanced user mode is on.
7. Static filters ("My filters" and filter lists), only if step 6 returned nothing or `noop`. The source comment reads: `// Static filtering has lowest precedence.`

Consequences that follow directly from this order:

- A switch that blocks (steps 2 to 4) returns before static filters are consulted. **A static exception filter (`@@...`) cannot override a per-site switch.**
- A dynamic `block` (step 6) returns before static filters are consulted. **A static exception filter cannot override a dynamic `block` rule.**

## 2. What `noop`, `block`, `allow` mean

WIKI `Dynamic-filtering:-rule-syntax`:

> A request can be blocked (`block`), allowed (`allow`), or ignored (`noop`). A `noop` rule will cause matching network requests to be ignored by the dynamic filtering engine, but those ignored network requests will still be subjected to static filtering (filter lists).

> `noop`: exclude network requests from being subjected to dynamic filtering. It cancels dynamic filtering, but it does not cancel static filtering.

WIKI `Dynamic-filtering:-precedence`:

> Dynamic `allow`/`block` rules override static filtering rules.

## 3. Precedence between dynamic rules

WIKI `Dynamic-filtering:-precedence`, table, highest first:

| Precedence rule | Example from the wiki |
|---|---|
| More qualified destination domains take precedence over less qualified ones | `* www.dest.com * block` overrides `* dest.com * noop` |
| Specific destination domains take precedence over specific request types | `* dest.com * noop` overrides `* * 3p-script block` |
| Party-and-content types take precedence over party types | `* * 3p-script block` overrides `* * 3p noop` |
| Party types take precedence over content types | `* * 3p noop` overrides `* * image block` |
| Specific request types take precedence over specific source domains | `* * image block` overrides `source.com * * noop` |
| More qualified source domains take precedence over less qualified ones | `www.source.com * * noop` overrides `source.com * * block` |
| Specific source domains take precedence over universal rules | `source.com * * block` overrides `* * * noop` |

SRC `src/js/dynamic-net-filtering.js`, `evaluateCellZY()` implements it: destination-specific rules first; then, for a third-party request, the `3p-script` (scripts) or `3p-frame` (frames) cell; then the `3p` cell. Each cell lookup (`evaluateCellZ`) walks the source hostname from most specific up to `*` and returns on the first rule found.

Consequence: for a third-party **script**, the `3p-script` cell is looked up across *all* source scopes (site, then `*`) before the `3p` cell is looked at. So `site.com * 3p noop` does not affect third-party scripts or frames while `* * 3p-script block` and `* * 3p-frame block` exist. To relax scripts or frames on one site, the site needs its own `3p-script` / `3p-frame` rule.

WIKI `Dynamic-filtering:-rule-syntax`:

> A rule always automatically propagates to all subdomains of the source hostname and all subdomains of the destination hostname -- unless the rule is overridden by a narrower rule in one of the subdomains.

## 4. Hard mode

WIKI `Blocking-mode:-hard-mode`:

> This mode will block all 3rd parties by default, so it keeps privacy exposure to 3rd parties to a minimum.

> Very high likelihood of web pages being broken: you have to be ready and willing to fix them when this happen. Keep in mind though that as you build your ruleset for the sites you usually visit, you will spend less and less time fixing web pages.

> You no longer depend mostly on 3rd-party filter lists to dictate what is blocked or not. The static filter lists are still used to mop up whatever network requests is not blocked in this mode -- so double protection.

## 5. Tabless requests, and where uBlock's own list downloads really land

WIKI `Behind-the-scene-network-requests`:

> starting with uBO 1.15.20, the `behind-the-scene` scope will no longer be on the _Trusted sites_ list by default, meaning network requests from the behind-the-scene scope will be subject to filtering by default.

> uBO makes _behind-the-scene_ requests to fetch the filter lists when they need to be updated

(The wiki marks the second passage's section as "out of date and in need of revision".)

SRC `src/js/traffic.js`, `onBeforeBehindTheSceneRequest()`: such a request is passed to the normal `filterRequest()` when `µb.userSettings.advancedUserEnabled` is true.

SRC `src/js/background.js`, built-in default rules:

```
const dynamicFilteringDefault = [
    'behind-the-scene * * noop',
    'behind-the-scene * image noop',
    'behind-the-scene * 3p noop',
    'behind-the-scene * inline-script noop',
    'behind-the-scene * 1p-script noop',
    'behind-the-scene * 3p-script noop',
    'behind-the-scene * 3p-frame noop',
];
const hostnameSwitchesDefault = [
    'no-large-media: behind-the-scene false',
];
// plus, on Firefox:  'no-csp-reports: * true'
```

So a stock uBlock install exempts the `behind-the-scene` source from dynamic filtering (static filters still apply).

**On Firefox, uBlock's list downloads do not have the `behind-the-scene` source.** Traced in the 1.77.4 release (the version in the backup) and in SRC; the wiki passage quoted above describes an older design and is marked outdated:

1. Every list or asset download is an `XMLHttpRequest` made by uBlock's background page (1.77.4 `src/js/assets.js`, `assets.fetch`); differential updates are `fetch()` calls from a worker it starts (`src/js/diff-updater.js`).
2. Firefox passes an extension's own requests to that extension's own `webRequest` listeners, with `tabId` -1 and `documentUrl` set to the extension's page (`moz-extension://<uuid>/...`).
3. uBlock derives the source from that `documentUrl` (1.77.4 `src/js/background.js`, tabless branch) and maps the unknown scheme to the fake hostname `<uuid>.moz-extension-scheme` (`src/js/tab.js`: "we map unknown schemes into a fake '{scheme}-scheme' hostname").
4. Tabless requests go to `onBeforeBehindTheSceneRequest()`; one whose origin ends in `-scheme` is filtered only when "I am an advanced user" is on (`src/js/traffic.js`, comment citing uBlock-issues #339).
5. The stock trusted-site directive `moz-extension-scheme` matches that source, and a trusted source is not filtered at all (`src/js/pagestore.js`: `if ( this.isTrusted(fctxt) ) { return 0; }`; `src/js/trusted-sites.js`).
6. If a download is not blocked, Firefox's uBlock resolves the hostname and checks the request again under its CNAME target, with the same source (`platform/firefox/vapi-background-ext.js`, `onAfterDNSResolution`). A CNAME inside the same registrable domain is skipped (`cnameIgnore1stParty`, default `true`).

Consequences:

- The seven `behind-the-scene` rules do not cover list downloads on Firefox; the `moz-extension-scheme` trusted directive does. Engine runs with the source `<uuid>.moz-extension-scheme` confirm both: [`../audit/engine-output-2026-12-07.txt`](../audit/engine-output-2026-12-07.txt), section "uBlock's own list downloads".
- With advanced mode on, hard-mode rules and no trusted directive, list downloads need their own exemption.
- In 1.77.4 the `behind-the-scene` source remains only for tabless requests with no `documentUrl` and as a fallback for tab requests whose page is unknown; no concrete Firefox request of the first kind was identified.
- Requests made before uBlock's `webRequest` listener starts, such as lists fetched at start-up right after a restore (which wipes the cache), are not filtered at all (1.77.4 `src/js/start.js`: lists are loaded before `webRequest.start()`).

## 6. Which filters need a "trusted" list

WIKI `Static-filter-syntax`:

> `$replace` (only from a trusted-source origin), `$uritransform` (only from a trusted-source origin), `$urlskip` (only from a trusted-source origin)

SRC `src/js/static-filtering-parser.js`: `replace`, `urlskip` and `uritransform` options set `AST_ERROR_UNTRUSTED_SOURCE` when `this.options.trustedSource !== true`; redirect resources flagged `requiresTrust` are refused the same way. SRC `src/js/make-scriptlets.js`: `if ( resourceEntry.requiresTrust && details.trustedSource !== true )` rejects the scriptlet; 34 scriptlets in `src/js/resources/` are declared `requiresTrust: true` (the `trusted-*` family).

How a list becomes trusted, SRC `src/js/storage.js` `isTrustedList()`: "My filters" is trusted only if the setting `userFiltersTrusted` is on; any other list is trusted if its key starts with one of the prefixes in the advanced setting `trustedListPrefixes`. See [`02-advanced-settings.md`](02-advanced-settings.md).

## 7. Backup file format

SRC `src/js/settings.js`: a file is accepted by "Restore from file" when it is JSON and has `userSettings` (object), `whitelist` (array) or `netWhitelist` (string), and `selectedFilterLists` (array) or `filterLists` (object). The backup exported from uBlock 1.77.4 contains: `timeStamp`, `version`, `userSettings`, `selectedFilterLists`, `hiddenSettings`, `whitelist`, `dynamicFilteringString`, `urlFilteringString`, `hostnameSwitchesString`, `userFilters`. `userSettings` and `hiddenSettings` hold only the values that differ from the defaults.
