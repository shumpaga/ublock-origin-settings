# Audit of the current config (backup of 2026-12-07, uBlock Origin 1.77.4)

> **Correction in progress (2026-12-07).** The engine test used for this file ignored the `no-scripting` switch. On every site where JavaScript is off, all script requests (first- and third-party) are blocked by that switch before any dynamic rule is read, so statements here about scripts on such sites are wrong. Corrected results: [`engine-output-2026-12-07.txt`](engine-output-2026-12-07.txt). This file will be rewritten once the verification now running is complete.

This file only **observes**. It changes nothing and recommends nothing; choices are in [`../decisions.md`](../decisions.md).

How each observation was obtained:

- **[E]** Engine test: the backup's rules, switches and filters were loaded unchanged into uBlock's own engine (`scripts/audit-backup.mjs`, package `@gorhill/ubo-core` 0.1.30). Full output: [`engine-output-2026-12-07.txt`](engine-output-2026-12-07.txt). The requests tested are in `scripts/audit-cases.json`.
- **[S]** Read in uBlock's source or wiki; reference given as a section of [`../research/01-ubo-reference.md`](../research/01-ubo-reference.md) ("R1 §n").
- **[B]** Can only be confirmed in the real browser. Not yet confirmed.

Three private hostnames in the backup are not named in this public file: **site P** (a payment service), **site W** (a work tool) and **the router** (a dynamic-DNS name).

The engine test does not load the 32 filter lists, only "My rules", the switches and "My filters". "ALLOWED" below therefore means "not blocked by your own rules and filters"; a filter list may still block it.

## 1. Switches

| Line | What it does | Evidence |
|---|---|---|
| `no-csp-reports: * true` | Blocks CSP reports everywhere. This is uBlock's built-in default on Firefox. | [S] R1 §5 |
| `no-remote-fonts: * true` | Blocks remote fonts on every site. | [E] |
| `no-scripting: * true` | JavaScript off by default on every site. | [E] |
| `no-scripting: <site> false` for claude.ai, google.com, notion.com, notion.so, youtube.com, github.com, jetbrains.com, site P, site W, the router | JavaScript on for these sites. | [E] for the public ones |
| `no-remote-fonts: claude.ai true`, `no-remote-fonts: google.com true` | Same value as the global line, so they add nothing by themselves. They do make the font exceptions in section 3 ineffective (see 3.5). | [E] |
| `no-remote-fonts: site P false` | Remote fonts allowed on site P. | [S] R1 §1 |

Observation: `www.netflix.com` has three `noop` rules (section 2) but no `no-scripting: ... false` line, so JavaScript is off there. [E]

Observation: the built-in default line `no-large-media: behind-the-scene false` is absent from the backup. [S] R1 §5

## 2. Dynamic rules ("My rules")

### 2.1 Global blocks

`* * 3p block`, `* * 3p-script block`, `* * 3p-frame block`: hard mode as the wiki defines it. On an arbitrary site a third-party script, frame and image are each blocked. [E] [S] R1 §4

### 2.2 The 14 global `noop` lines for file-hosting domains

`adtidy.org`, `celenity.dev`, `cloudflare.net`, `curbengh.github.io`, `fanboy.co.nz`, `githubusercontent.com`, `gitlab.com`, `jsdelivr.net`, `malware-filter.gitlab.io`, `oisd.nl`, `someonewhocares.org`, `ublockorigin.github.io`, `ublockorigin.pages.dev`, `yoyo.org`.

- These are not in the forked guide's README.
- 13 of the 14 (all except `cloudflare.net`) match hosts that uBlock or the imported lists download from: uBlock's `assets.json` uses `cdn.jsdelivr.net`, `curbengh.github.io`, `filters.adtidy.org`, `malware-filter.gitlab.io`, `pgl.yoyo.org`, `raw.githubusercontent.com`, `secure.fanboy.co.nz`, `someonewhocares.org`, `ublockorigin.github.io`, `ublockorigin.pages.dev`; the imported lists use `gitlab.com`, `raw.githubusercontent.com`, `badblock.celenity.dev`, `big.oisd.nl`. [S]
- uBlock's seven built-in `behind-the-scene ... noop` rules are absent from the backup. Without them, a tabless request to a host that has no `noop` line is blocked by `* * 3p block`; with a `noop` line it passes. [E] (section "Tabless requests") [S] R1 §5
- Because the lines are global (`*` as source), they also apply on every website: a third-party **script** from `cdn.jsdelivr.net`, `raw.githubusercontent.com` or `gitlab.com` is allowed on an arbitrary site, while a script from an unlisted CDN is blocked. [E]
- **[B] Not confirmed:** that uBlock's list downloads really go through this scope in Firefox today, i.e. that these lines are what keeps list updates working. The pattern above is consistent with that explanation but does not prove it.

### 2.3 CAPTCHAs

`* www.gstatic.com * noop` is the only global CAPTCHA-related rule present. The forked guide also lists `* challenges.cloudflare.com * noop` and `* www.google.com * noop`; the backup does not have them.

Result on an ordinary site [E]:

| Request | Result | Decided by |
|---|---|---|
| Turnstile script `challenges.cloudflare.com/turnstile/v0/api.js` | blocked | `* * 3p-script block` |
| Turnstile frame | blocked | `* * 3p-frame block` |
| reCAPTCHA script `www.google.com/recaptcha/api.js` | blocked | `* * 3p-script block` |
| reCAPTCHA frame | blocked | `* * 3p-frame block` |
| reCAPTCHA script on `www.gstatic.com/recaptcha/` | allowed | `noop`, then static exception |
| reCAPTCHA via `www.recaptcha.net` | blocked | `* * 3p-script block` |
| hCaptcha script `js.hcaptcha.com/1/api.js` | blocked | `* * 3p-script block` |

So with the current rules no CAPTCHA can load on a site that has no rule of its own. Only site P has one (`site P  challenges.cloudflare.com * noop`).

### 2.4 Per-site rules

| Rules | What they do | Evidence |
|---|---|---|
| `claude.ai * 3p block`, `3p-script block`, `3p-frame block` | Same as the global blocks, restated for claude.ai. No effect of their own while the global lines exist. | [E] |
| `claude.ai assets-proxy.anthropic.com * noop` | Requests to that host on claude.ai are not blocked (fonts excepted, see 3.5). | [E] |
| `www.netflix.com * 3p noop`, `3p-script noop`, `3p-frame noop` | All third parties allowed on www.netflix.com (medium/easy mode for that site). | [E] |
| `notion.com * 3p noop`, `notion.so * 3p noop` | Third-party images, styles, XHR allowed. Third-party **scripts and frames stay blocked** by the global `3p-script` / `3p-frame` lines. | [E] [S] R1 §3 |
| `youtube.com` → `ggpht.com`, `googlevideo.com`, `ytimg.com`, `google.com`, `gstatic.com` | Each allowed on YouTube. | [E] |
| `github.com` → `githubassets.com`, `githubusercontent.com` | Each allowed on GitHub. | [E] |
| `google.com` → `googleusercontent.com`, `fonts.gstatic.com`, `ssl.gstatic.com` | Each allowed on Google (fonts excepted, see 3.5). | [E] |
| site W → `googleapis.com`; site P → `db-ip.com`, `ip2c.org`, `challenges.cloudflare.com` | Each allowed on that site. | [S] R1 §2 |

## 3. Static filters ("My filters")

The file as exported is plain uBlock syntax. The Markdown-link fragments (`[www.google.com/...](...)`) seen in the chat paste are **not** in the backup; they were a paste artefact.

### 3.1 `xn--*` and `xn--*$doc,popup,frame`

- Opening a legitimate accented domain (`xn--caf-dma.fr`) is blocked. [E]
- A request whose **query string** contains `xn--` is blocked, and so is a first-party image whose **path** contains `xn--`. [E] The filter matches the text anywhere in the URL, not only in the hostname.

### 3.2 Tracker and social filters

`||doubleclick.net^$important`, `||google-analytics.com^$important`, `||facebook.com^$important,third-party`, `||facebook.net^...`, `||linkedin.com^...`, `||instagram.com^...`, `||tiktok.com^...`, `||gravatar.com^...`, `||twitter.com^$third-party`, `||x.com^$third-party`, `||datadoghq.com^$important`, `||datadoghq.eu^$important`.

- On a site in hard mode these requests are already blocked by the dynamic rules before static filters are consulted. [E] The static filters decide only where dynamic rules say `noop` (Netflix, the per-site destinations in 2.4, the 14 hosts in 2.2).
- `||datadoghq.com^` matches `app.datadoghq.com`. It does **not** match `browser-intake-datadoghq.com` or `www.datadoghq-browser-agent.com` (different registrable domains). [E] static-only run
- `||twitter.com^$third-party` blocks `api.twitter.com` when the page is `x.com`. [E] UPSTREAM has since changed this filter to `||twitter.com^$third-party,domain=~x.com`.

### 3.3 Google and Apple sign-in block

`||accounts.google.com^$third-party` with exceptions for youtube.com, chromium.org, gstatic.com, googleusercontent.com, notion.com, notion.so, and `/gsi/` on claude.ai; `||appleid.apple.com^$third-party`, `||appleid.cdn-apple.com^$third-party` with their exceptions.

- Static result alone: Google sign-in script blocked on an ordinary site, allowed on claude.ai and notion.so. [E] static-only run
- Combined with the dynamic rules: on **claude.ai** and **notion.so** the Google sign-in script is nevertheless **blocked**, by `claude.ai * 3p-script block` and `* * 3p-script block` respectively, because a dynamic block is decided before static exceptions are read. [E] [S] R1 §1
- Therefore these exception filters currently have no effect: `@@||accounts.google.com^$domain=notion.com|notion.so`, `@@||appleid.apple.com^$domain=notion.com|notion.so`, `@@||accounts.google.com/gsi/*$script,domain=claude.ai`, `@@||accounts.google.com/gsi/client$script,domain=claude.ai`.
- **[B] Not confirmed:** whether you actually use Google sign-in on those two sites and whether it works. If it works today, something in this analysis is missing and must be found before any change.

### 3.4 CAPTCHA filters

`||challenges.cloudflare.com^$third-party` + `@@||challenges.cloudflare.com/cdn-cgi/challenge-platform/$third-party,script,frame`; `||www.google.com^$third-party,subdocument` + `@@||www.google.com/recaptcha/...`; `||www.gstatic.com^$third-party,script` + `@@||www.gstatic.com/recaptcha/...`; `@@||challenges.cloudflare.com/turnstile/$script,domain=site P`.

- These only come into play where a dynamic `noop` lets the request reach static filtering (2.3).
- Static result alone: the Turnstile loader `/turnstile/v0/api.js` is **blocked** by `||challenges.cloudflare.com^$third-party`; only the `/cdn-cgi/challenge-platform/` path is excepted. [E] static-only run. The extra exception for site P covers the loader there. Cloudflare documents the loader URL as required (research 04).
- `www.recaptcha.net`, `recaptcha.google.com` and `js.hcaptcha.com` are not matched by any static filter (neither blocked nor excepted). [E] static-only run

### 3.5 Font exceptions

`@@||fonts.gstatic.com^$font,domain=mail.google.com`, `@@||fonts.gstatic.com^$font,domain=google.com`, `@@||assets-proxy.anthropic.com^$font,domain=claude.ai`.

- A Google font on mail.google.com and a claude.ai font from assets-proxy are both **blocked by the `no-remote-fonts` switch**. [E] The switch is evaluated before static filters. [S] R1 §1
- So these three exceptions currently have no effect.
- `@@||fonts.gstatic.com/s/i/$domain=youtube.com` concerns images under that path, not fonts; such a request is allowed on YouTube (already by the `youtube.com gstatic.com * noop` rule). [E]

### 3.6 Anthropic script filters

`||s-cdn.anthropic.com^$third-party,script`, `@@||s-cdn.anthropic.com/s.js$third-party,script`, `@@||s-cdn.anthropic.com/s.js$script`.

- On claude.ai, `s-cdn.anthropic.com/s.js` is **blocked** by `claude.ai * 3p-script block`; the exceptions are not reached. [E]
- The two exception lines overlap (the second is a superset of the first).

### 3.7 Others

| Filter | What it does | Evidence |
|---|---|---|
| `@@||www.gstatic.com^$script,domain=google.com` | Allows www.gstatic.com scripts on Google pages. Effective. | [E] |
| `||ssl.gstatic.com/inputtools/` | Blocks Google input tools even though `google.com ssl.gstatic.com * noop` exists. Effective. | [E] |
| `@@||googlevideo.com^$domain=youtube.com` | Exception for video on YouTube; nothing in "My filters" blocks googlevideo.com, so it only matters against filter lists. | [S] |
| `www.reddit.com###redesign-beta-optin-btn`, `old.reddit.com###...` | Cosmetic filters; not testable in the network engine. UPSTREAM has removed them from its guide. | [S] |

## 4. Advanced settings

Six differ from the defaults; see [`../research/02-advanced-settings.md`](../research/02-advanced-settings.md) for values, documentation quotes and the count of uBlock's own filters that `trustedListPrefixes: -` rejects.

## 5. Filter lists

33 lists enabled; see [`../research/03-filter-lists.md`](../research/03-filter-lists.md).

## 6. Trusted sites

Empty (`"whitelist": []`). A stock install is not empty: SRC `src/js/background.js` sets the default trusted-site directives to `chrome-extension-scheme` and `moz-extension-scheme`, i.e. pages and requests of browser extensions (uBlock itself included) are trusted by default. [S]

Together with 2.2: this config lacks **both** stock mechanisms that exempt uBlock's own activity from its rules (the `behind-the-scene` noop rules and the `moz-extension-scheme` trusted directive). **[B] Not confirmed:** which of the two, if any, list downloads depend on in Firefox.

## 7. Things to confirm in the browser [B]

1. Open the uBlock logger, choose the "Tabless" scope, click "Update now" in Filter lists. Are list downloads shown, and which rule is reported for each?
2. Is the Trusted sites pane really empty in the browser (no `moz-extension-scheme` line)?
3. Temporarily remove one of the 14 `noop` lines (for example `* oisd.nl * noop`), force an update of that list. Does it fail?
4. On claude.ai and notion.so: does "Continue with Google" work today? What does the logger show for `accounts.google.com`?
5. On Gmail: are web fonts blocked (logger line `no-remote-fonts: google.com true`)?
6. Netflix: does it play with JavaScript disabled there, or is it used on another profile?
7. YouTube: are video ads appearing? (Relates to `trustedListPrefixes`.)
