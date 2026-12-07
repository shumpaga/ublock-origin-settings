# 02. Advanced settings

Source IDs are defined in [`../sources.md`](../sources.md). Defaults come from SRC `src/js/background.js` (`hiddenSettingsDefault`), which is what the extension really uses; the wiki is quoted for the purpose.

## Result

Of the 47 advanced settings in the exported config, **41 equal the source default**. Six differ. The backup file confirms it: uBlock only writes non-default values, and `hiddenSettings` contains exactly these six.

| Setting | Source default | Current value | Origin of the current value |
|---|---|---|---|
| `trustedListPrefixes` | `ublock-` | `-` | Forked guide (since removed upstream, see below) |
| `disableWebAssembly` | `false` | `true` | Forked guide |
| `filterAuthorMode` | `false` | `true` | Forked guide |
| `autoCommentFilterTemplate` | `{{date}} {{origin}}` | `{{url}}` | Forked guide |
| `autoUpdateDelayAfterLaunch` | `37` | `10` | Forked guide |
| `updateAssetBypassBrowserCache` | `false` | `true` | Forked guide |

Note: the wiki still documents `autoUpdateDelayAfterLaunch` as "Default: `105` secs"; the source says `37`. The source wins.

## What the documentation says about each of the six

### `trustedListPrefixes`

WIKI `Advanced-settings` (read through a web fetch; sentences as reported):

> Space-separated list of tokens specifying which lists are considered trustworthy.

> `ublock-`: trust only uBO lists, exclude everything else including content of _My filters_ (default value)

> `-`: trust no list, essentially disabling all filters requiring trust

> The matching is made with `String.startsWith()`, hence why `ublock-` matches all uBO's own filter lists.

What "filters requiring trust" covers is in [`01-ubo-reference.md` section 6](01-ubo-reference.md): `trusted-*` scriptlets, `$replace`, `$uritransform`, `$urlskip`.

How much of uBlock's own lists that is, counted in UASSETS at the commit in `sources.md` (`grep -c` per file):

| uBlock list file | `trusted-*` scriptlets | `replace=` | `uritransform=` | `urlskip=` | Total filters |
|---|---|---|---|---|---|
| filters.txt + filters-2020..2026 + filters-general (uBlock filters, Ads) | 280 | 57 | 10 | 20 | 22489 |
| privacy.txt (Privacy) | 23 | 3 | 9 | 218 | 1804 |
| quick-fixes.txt (Quick fixes) | 87 | 22 | 4 | 0 | 366 |
| unbreak.txt (Unbreak) | 13 | 2 | 0 | 0 | 2573 |
| badware.txt (Badware risks) | 1 | 0 | 0 | 0 | 4892 |
| annoyances-others.txt (Annoyances) | 70 | 9 | 5 | 4 | 3514 |
| annoyances-cookies.txt (Cookie notices, not enabled here) | 2024 | 0 | 0 | 0 | 2411 |

Examples that are currently rejected, from UASSETS:

```
www.youtube.com##+js(trusted-replace-xhr-response, /"adPlacements.*?("adSlots"|"adBreakHeartbeatParams")/gms, $1, /\/player(?:\?.+)?$/)
www.youtube.com##+js(trusted-rpfr, '"adPlacements"', '"no_ads"', player?)
```

Upstream changed its mind: the fork's README says `trustedListPrefixes -> -`; the current UPSTREAM README no longer contains that line (diff of the two files, 2026-12-07).

### `disableWebAssembly`

WIKI: "Default: `false`. ... For development purposes only. If set to `true`, turns off WebAssembly optimizations in uBO code."

It concerns uBlock's own internal code, not WebAssembly on web pages.

### `filterAuthorMode`

WIKI: "Default: `false`." When `true`: the context menu shows "View source code...", and "the ability to point-and-click to create _allow_ rules from the popup panel", which is "disabled by default" since 1.28.0, is restored.

### `autoCommentFilterTemplate`

WIKI: "Template used to create comments in My filters when a new filter is created by Element Picker or from The Logger." `{{url}}` "will be replaced by the full URL of the page for which a filter is created in Element Picker."

Relevance here: comments end up in "My filters", which this repo publishes.

### `autoUpdateDelayAfterLaunch`

WIKI: "The number of seconds to wait after launch before an auto-update session is started."

### `updateAssetBypassBrowserCache`

WIKI: "If set to `true`, uBO will ensure the browser cache is bypassed when manually fetching a remote resource more often than every hour. This is for the convenience of filter list maintainers who may want to test the latest version of their lists".

## General warning from the wiki

> There is no warranty those settings or any combination of them will work, they may change or be removed at any time. If some customizations in there are found to interfere negatively, it's for the user to address.

## Ordinary settings ("Settings" pane)

SRC `userSettingsDefault`: `prefetchingDisabled: true`, `hyperlinkAuditingDisabled: true`, `cnameUncloakEnabled: true`, `parseAllABPHideFilters: true`, `ignoreGenericCosmeticFilters: false`, `autoUpdate: true`, `userFiltersTrusted: false`, `suspendUntilListsAreLoaded: vAPI.Net.canSuspend()`. The backup contains none of these keys, so all are at their defaults. The only non-default ordinary settings are `advancedUserEnabled: true`, the imported lists, and two popup-layout values.
