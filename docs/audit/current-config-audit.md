# Audit of the current config (backup of 2026-12-07, uBlock Origin 1.77.4)

This file only **observes**. It changes nothing; choices are in [`../decisions.md`](../decisions.md).

How each observation was obtained:

- **[E]** Engine test: the backup's rules, switches and filters loaded unchanged into uBlock's own engine (`scripts/audit-backup.mjs`, package `@gorhill/ubo-core` 0.1.30, with a working public suffix list, see `scripts/load-engine.mjs`). Full output: [`engine-output-2026-12-07.txt`](engine-output-2026-12-07.txt). The requests tested are in `scripts/audit-cases.json`.
- **[E+L]** Engine test with uBlock's own filter lists loaded as well (uAssets commit `dc4ed93`).
- **[S]** Read in uBlock's source (SRC, or the 1.77.4 release where stated) or wiki; reference given as a section of [`../research/01-ubo-reference.md`](../research/01-ubo-reference.md) ("R1 §n").

Three private hostnames in the backup are not named in this public file: **site P** (a payment service), **site W** (a work tool on a multi-tenant service) and **the router** (a dynamic-DNS name).

Unless marked [E+L], the engine test does not load the filter lists, only "My rules", the switches and "My filters". "ALLOWED" then means "not blocked by your own rules and filters"; a filter list may still block it.

**Corrections made on 2026-12-07.** (1) An earlier version ignored the `no-scripting` switch; on every site where JavaScript is off, every script request is blocked by that switch before any rule is read. (2) An earlier version assumed uBlock's list downloads are "behind-the-scene" requests; on Firefox they are not (section 2.2). (3) The browser checks listed in an earlier section 7 have been resolved from source code and engine tests (section 7).

## 1. Switches

| Line | What it does | Evidence |
|---|---|---|
| `no-csp-reports: * true` | Blocks CSP reports everywhere. Same as uBlock's built-in default on Firefox. | [S] R1 §5 |
| `no-remote-fonts: * true` | Blocks remote fonts on every site. | [E] |
| `no-scripting: * true` | JavaScript off by default on every site, first-party scripts included. | [E] |
| `no-scripting: <site> false` for claude.ai, google.com, notion.com, notion.so, youtube.com, github.com, jetbrains.com, site P, site W, the router | JavaScript on for these hostnames **and every subdomain of them**. | [E] |
| `no-remote-fonts: claude.ai true`, `no-remote-fonts: google.com true` | Same value as the global line, so they add nothing by themselves. | [E] |
| `no-remote-fonts: site P false` | Remote fonts allowed on site P. | [S] R1 §1 |

Observations:

- **Scope of the JavaScript switches.** A switch applies to the named hostname and all its subdomains. `no-scripting: google.com false` therefore turns JavaScript on for `sites.google.com`, `script.google.com`, `groups.google.com` and `docs.google.com` as well as Gmail; the first two host pages that anyone can publish. [E] uBlock's own lists carry a ClickFix protection written specifically for `sites.google.com` (uAssets `filters/filters-general.txt`, a `sites.google.com##+js(prevent-clipboard-write, ...)` filter).
- **Site W** sits on a multi-tenant service whose customers each get a subdomain. The switch and the dynamic rule are written for the service's parent domain, so they apply to every customer's subdomain, including ones anyone can create. [E]
- `www.netflix.com` has three `noop` rules (section 2) but no `no-scripting: ... false` line, so JavaScript is off there: every Netflix script, first-party ones included, is blocked. [E]
- The built-in default `no-large-media: behind-the-scene false` is absent from the backup. [S] R1 §5

## 2. Dynamic rules ("My rules")

### 2.1 Global blocks

`* * 3p block`, `* * 3p-script block`, `* * 3p-frame block`: hard mode as the wiki defines it. On an arbitrary site a third-party script, frame and image are each blocked. [E] [S] R1 §4

### 2.2 The 14 global `noop` lines for file-hosting domains

`adtidy.org`, `celenity.dev`, `cloudflare.net`, `curbengh.github.io`, `fanboy.co.nz`, `githubusercontent.com`, `gitlab.com`, `jsdelivr.net`, `malware-filter.gitlab.io`, `oisd.nl`, `someonewhocares.org`, `ublockorigin.github.io`, `ublockorigin.pages.dev`, `yoyo.org`. They are not in the forked guide's README.

**What they do for uBlock's own list downloads.** [S] (1.77.4 release and SRC; detail in R1 §5)

- Every list download is made by uBlock itself (`src/js/assets.js`). Firefox shows an extension its own requests, with no tab and with the extension's page as document. uBlock turns that into the source hostname `<uuid>.moz-extension-scheme` (`src/js/tab.js`), **not** `behind-the-scene`.
- These requests are filtered only because "I am an advanced user" is on (`src/js/traffic.js`), and nothing exempts them because the trusted-site list is empty (section 6). A stock install trusts `moz-extension-scheme`, which exempts them from all filtering.
- So in this config, `* * 3p block` applies to list downloads, and the 14 lines are what let them through. 13 of the 14 match hosts that lists are downloaded from. [E] section "uBlock's own list downloads".
- Two downloads are blocked anyway: the public suffix list (`publicsuffix.org`, no `noop` line covers it) and, as seen from the research environment's DNS, BadBlock, whose host is a CNAME for a host on another domain. Firefox re-checks a request under its CNAME target (`platform/firefox/vapi-background-ext.js`), and that target is blocked by `* * 3p block`. [E] [S]
- `cloudflare.net` matches no list host. It only matters when a CNAME target is under `cloudflare.net`, for example a site's own subdomain served through Cloudflare's CNAME setup. [E] [S]
- The seven stock `behind-the-scene ... noop` rules, also absent, would **not** change any of this: they key on the source `behind-the-scene`, which list downloads do not have. [E] [S]

**What they do on websites.** The lines are global (`*` as source), so they apply on every website. [E]

| Request on an arbitrary site | JavaScript off there | JavaScript on there |
|---|---|---|
| Script from `cdn.jsdelivr.net`, `raw.githubusercontent.com`, `gitlab.com` | blocked by `no-scripting` | **allowed** (`noop`, no static filter) |
| Script from an unlisted CDN (control) | blocked by `no-scripting` | blocked by `* * 3p-script block` |
| Image or XHR from `cdn.jsdelivr.net` or `gitlab.com` | **allowed** | **allowed** |
| Image from an unlisted host (control) | blocked by `* * 3p block` | blocked by `* * 3p block` |

### 2.3 CAPTCHAs

`* www.gstatic.com * noop` is the only global CAPTCHA-related rule. It is also what lets Google's own pages load `www.gstatic.com`: there is no `google.com www.gstatic.com` rule. [E] The forked guide also lists `* challenges.cloudflare.com * noop` and `* www.google.com * noop`; the backup does not have them.

On a site where JavaScript is off (every site not in section 1), every CAPTCHA script is blocked by `no-scripting` before any rule is read, and CAPTCHA frames by `* * 3p-frame block`. No global rule could make a CAPTCHA work there. [E]

On a site where JavaScript is on but which has no CAPTCHA rule (tested on www.jetbrains.com) [E]:

| Request | Result | Decided by |
|---|---|---|
| Turnstile loader `challenges.cloudflare.com/turnstile/v0/api.js` | blocked | `* * 3p-script block` |
| Turnstile frame | blocked | `* * 3p-frame block` |
| reCAPTCHA loader `www.google.com/recaptcha/api.js` | blocked | `* * 3p-script block` |
| reCAPTCHA frame | blocked | `* * 3p-frame block` |
| reCAPTCHA script on `www.gstatic.com/recaptcha/` | allowed | `noop`, then static exception |
| hCaptcha loader `js.hcaptcha.com/1/api.js` | blocked | `* * 3p-script block` |

So no CAPTCHA can load on a site without its own rule. Only site P has one (`site P  challenges.cloudflare.com * noop`).

### 2.4 Per-site rules

| Rules | What they do | Evidence |
|---|---|---|
| `claude.ai * 3p block`, `3p-script block`, `3p-frame block` | Same as the global blocks, restated for claude.ai. No effect of their own while the global lines exist. | [E] |
| `claude.ai assets-proxy.anthropic.com * noop` | Requests to that host on claude.ai pass (fonts excepted, see 3.5). | [E] |
| `www.netflix.com * 3p noop`, `3p-script noop`, `3p-frame noop` | Third parties allowed on www.netflix.com, but scripts are blocked there anyway by `no-scripting` (section 1). | [E] |
| `notion.com * 3p noop`, `notion.so * 3p noop` | Third-party images, styles, XHR allowed. Third-party **scripts and frames stay blocked** by the global `3p-script` / `3p-frame` lines. | [E] [S] R1 §3 |
| `youtube.com` → `ggpht.com`, `googlevideo.com`, `ytimg.com`, `google.com`, `gstatic.com` | Each allowed on YouTube, including every `*.google.com` host. | [E] |
| `github.com` → `githubassets.com`, `githubusercontent.com` | Each allowed on GitHub. | [E] |
| `google.com` → `googleusercontent.com`, `fonts.gstatic.com`, `ssl.gstatic.com` | Each allowed on Google pages (fonts excepted, see 3.5). | [E] |
| site W → `googleapis.com`; site P → `db-ip.com`, `ip2c.org`, `challenges.cloudflare.com` | Each allowed on that site. | [S] R1 §2 |

## 3. Static filters ("My filters")

The file as exported is plain uBlock syntax. The Markdown-link fragments seen in the chat paste are **not** in the backup; they were a paste artefact.

### 3.1 `xn--*` and `xn--*$doc,popup,frame`

- Pages, popups, frames, scripts and images on internationalised domains (`xn--` labels, including IDN top-level domains) are blocked. [E]
- A request whose **query string** or **path** contains `xn--` is blocked too: the filter matches the text anywhere in the URL, not only in the hostname. [E]
- `frame` in the second line repeats what the first line already blocks. [E]

### 3.2 Tracker and social filters

`||doubleclick.net^$important`, `||google-analytics.com^$important`, `||facebook.com^$important,third-party`, `||facebook.net^...`, `||linkedin.com^...`, `||instagram.com^...`, `||tiktok.com^...`, `||gravatar.com^...`, `||twitter.com^$third-party`, `||x.com^$third-party`, `||datadoghq.com^$important`, `||datadoghq.eu^$important`.

- On a site in hard mode these requests are already blocked by the dynamic rules before static filters are consulted. [E] The static filters decide only where dynamic rules say `noop`.
- `||datadoghq.com^` does **not** match `browser-intake-datadoghq.com` or `www.datadoghq-browser-agent.com` (different registrable domains). [E] Some enabled lists already contain browser-intake hosts (for example `||browser-intake-ap1-datadoghq.com^`).
- `||twitter.com^$third-party` and `||x.com^$third-party` lack the `$important` the other social filters have. UPSTREAM has since changed the first to `||twitter.com^$third-party,domain=~x.com`.

### 3.3 Google and Apple sign-in block

`||accounts.google.com^$third-party` with exceptions for youtube.com, chromium.org, gstatic.com, googleusercontent.com, notion.com, notion.so, and `/gsi/` on claude.ai; `||appleid.apple.com^$third-party`, `||appleid.cdn-apple.com^$third-party` with their exceptions.

- On **claude.ai**, every Google Identity Services request (library script, button frame, One Tap frame, status XHR, stylesheet) is blocked by the claude.ai dynamic rules before the exceptions are read. [E]
- On **Notion**, the Google library script and button frame are blocked by `* * 3p-script block` / `* * 3p-frame block`; only the XHR and stylesheet pass (through `notion.so * 3p noop` and the exception). The sign-in button cannot appear. The Apple JS SDK script is blocked the same way. [E]
- So these exceptions have no useful effect today: `@@||accounts.google.com^$domain=notion.com|notion.so`, `@@||appleid.apple.com^$domain=notion.com|notion.so`, `@@||accounts.google.com/gsi/*$script,domain=claude.ai`, `@@||accounts.google.com/gsi/client$script,domain=claude.ai`.
- A sign-in that sends the whole tab to Google or Apple (a redirect) is a page navigation, which these rules do not block. Which flow each site uses was not checked.

### 3.4 CAPTCHA filters

`||challenges.cloudflare.com^$third-party` + `@@||challenges.cloudflare.com/cdn-cgi/challenge-platform/$third-party,script,frame`; `||www.google.com^$third-party,subdocument` + `@@||www.google.com/recaptcha/...`; `||www.gstatic.com^$third-party,script` + `@@||www.gstatic.com/recaptcha/...`; `@@||challenges.cloudflare.com/turnstile/$script,domain=site P`.

- These only come into play where a dynamic `noop` lets the request reach static filtering (2.3).
- The Turnstile loader `/turnstile/v0/api.js` is blocked by `||challenges.cloudflare.com^$third-party`; only `/cdn-cgi/challenge-platform/` is excepted. The extra exception for site P covers the loader there. Cloudflare documents the loader URL as required (research 04). [E]

### 3.5 Font exceptions

`@@||fonts.gstatic.com^$font,domain=mail.google.com`, `@@||fonts.gstatic.com^$font,domain=google.com`, `@@||assets-proxy.anthropic.com^$font,domain=claude.ai`, `@@||fonts.gstatic.com/s/i/$domain=youtube.com`.

- A Google font on mail.google.com, a claude.ai font from assets-proxy and a font under `fonts.gstatic.com/s/i/` on YouTube are all **blocked by the `no-remote-fonts` switch**, which is evaluated before static filters. [E] [S] R1 §1
- So these exceptions have no effect on fonts. The YouTube one also matches images under that path, which pass anyway through `youtube.com gstatic.com * noop`. [E]

### 3.6 Anthropic script filters

`||s-cdn.anthropic.com^$third-party,script`, `@@||s-cdn.anthropic.com/s.js$third-party,script`, `@@||s-cdn.anthropic.com/s.js$script`.

- On claude.ai, `s-cdn.anthropic.com/s.js` is **blocked** by `claude.ai * 3p-script block`; the exceptions are not reached. [E] claude.ai is in daily use with this config, so it works without that script.
- The two exception lines overlap (the second is a superset of the first).

### 3.7 Others

| Filter | What it does | Evidence |
|---|---|---|
| `@@||googlevideo.com^$domain=youtube.com` | **Cancels uBlock's own YouTube video-ad filters**: with uBlock's Ads list loaded, `||googlevideo.com/initplayback?source=youtube&*c=TVHTML5&*oad=$xhr,domain=youtube.com` and `*_ad_$media,domain=youtube.com,3p` block their test requests; adding this exception allows both. With all enabled lists loaded it also cancels BadBlock's `||googlevideo.com/generate_204`. Normal video requests (`videoplayback`) are allowed with or without it. Not from the forked guide. | [E+L] |
| `@@||www.gstatic.com^$script,domain=google.com` | Allows www.gstatic.com scripts on Google pages. Effective. | [E] |
| `||ssl.gstatic.com/inputtools/` | Blocks Google input tools even though `google.com ssl.gstatic.com * noop` exists. Effective. | [E] |
| `www.reddit.com###redesign-beta-optin-btn`, `old.reddit.com###...` | Cosmetic filters; not testable in the network engine. UPSTREAM has removed them. | [S] |

## 4. Advanced settings

Six differ from the defaults; see [`../research/02-advanced-settings.md`](../research/02-advanced-settings.md) for the count of uBlock's own filters that `trustedListPrefixes: -` rejects. Two examples [S]:

- YouTube: on Firefox, uBlock's Ads list removes ad data from YouTube's responses with `replace=` filters (uAssets `filters/filters.txt`, lines 25-30, the `!#else` branch of `!#if !cap_html_filtering`; the `trusted-replace-xhr-response` lines above them are for other browsers). `replace=` requires trust (SRC `src/js/static-filtering-parser.js`).
- ClickFix (pages that trick you into pasting a malicious command into a terminal): uBlock's `filters-general.txt` defends against it with the `prevent-clipboard-write` scriptlet, generically and specifically for `sites.google.com`. That scriptlet is marked `requiresTrust: true` (SRC `src/js/resources/prevent-clipboard-write.js`), so `-` rejects it.

## 5. Filter lists

33 lists enabled; see [`../research/03-filter-lists.md`](../research/03-filter-lists.md).

## 6. Trusted sites

Empty (`"whitelist": []`), and really empty: a backup contains the live trusted-site list verbatim, defaults included, and restoring `[]` keeps it empty. The defaults (`chrome-extension-scheme`, `moz-extension-scheme`) come back only on a fresh install or after "Reset to default settings". [S] (1.77.4 `src/js/messaging.js` `backupUserData` / `restoreUserData`, `src/js/start.js`)

The Trusted sites pane shows the missing defaults as commented lines (`# moz-extension-scheme`); those are display only. [S] (`src/js/whitelist.js`)

On Firefox, `chrome-extension-scheme` matches nothing. `moz-extension-scheme` matches every uBlock page and background request, and exempts them from all filtering. [S] The wiki: "You should not remove these predefined trusted site directives, unless you know _exactly_ the consequences of doing so."

## 7. The browser checks, resolved without a browser

| # | Question | Answer | How |
|---|---|---|---|
| 1 | Do list downloads go through the dynamic rules? | Yes, in this config. | [S] section 2.2 |
| 2 | Is the Trusted sites list really empty? | Yes. | [S] section 6 |
| 3 | Do updates depend on the 14 `noop` lines? | Yes: without them (and without the `moz-extension-scheme` trusted entry) every list host is blocked by `* * 3p block`. Two downloads are blocked even with them. | [E] [S] section 2.2 |
| 4 | Google sign-in on claude.ai and Notion | The embedded Google button cannot load on either site; the exceptions have no useful effect. | [E] section 3.3 |
| 5 | Fonts on Gmail | Blocked by `no-remote-fonts`; the exceptions are not reached. | [E] section 3.5 |
| 6 | Netflix | Cannot run: JavaScript is off on www.netflix.com. | [E] section 1 |
| 7 | YouTube ads and `trustedListPrefixes` | `-` rejects uBlock's trust-requiring YouTube filters (`replace=`), and the `googlevideo.com` exception cancels two of uBlock's YouTube network ad filters. Whether ads actually show also depends on YouTube's own changes; not observed. | [E+L] [S] sections 3.7 and 4 |

What remains are questions only the owner can answer (which sites and sign-in methods are used); they are asked in [`../decisions.md`](../decisions.md).
