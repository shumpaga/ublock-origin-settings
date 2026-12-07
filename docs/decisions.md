# Decisions

Status: every item is **OPEN** until the owner of this config chooses. Nothing in the config changes before a decision is recorded here.

Already decided (2026-12-07): Firefox desktop; hard mode; this public repo holds generic content only (private hostnames stay out).

Evidence links: "A §n" is [`audit/current-config-audit.md`](audit/current-config-audit.md), "R1" to "R6" are the files in [`research/`](research/). [E] engine test, [E+L] engine test with uBlock's own lists loaded, [S] source code or documentation.

## How this file was reviewed (2026-12-07)

The first recommendations were challenged in a red-team pass. For each item: a **strict position** (the strictest choice that still reduces a real risk), a **challenge** (factual errors, incoherence, strictness that protects nothing, breakage you could not diagnose), and a **verdict**. The verdict is a recommendation, not a decision. Two earlier recommendations turned out to be wrong and are marked.

## Summary

| # | Topic | Verdict (recommendation) | Needs an answer from you |
|---|---|---|---|
| D1 | uBlock's own exemptions | Restore the stock exemptions, remove the 14 global `noop` lines | no |
| D2 | `trustedListPrefixes` | Back to the default `ublock-` | no |
| D3 | CAPTCHAs | Per-site rules only; remove the global `www.gstatic.com` rule and the CAPTCHA filters | no |
| D4 | Lines with no effect | Delete them, unless you want what they were meant to allow | Q1 |
| D5 | Netflix | Delete the 3 rules, or make Netflix actually work | Q2 |
| D6 | IDN (`xn--`) filters | Replace with two hostname-only filters | no |
| D7 | Datadog filters | Add the missing intake hosts | no |
| D8 | Social and sign-in filters | Adopt upstream's corrected forms; `$important` everywhere | no |
| D9 | Five advanced settings | Back to default | no |
| D10 | Filter lists | Keep the big lists; remove "BadBlock – Unsafe" and "Block third party fonts" | no |
| D11 | Private rules | Git-ignored `personal/` overlay plus a commit guard | no |
| N1 | JavaScript switch scope | Enable JavaScript per hostname you use, not per whole domain | Q3 |
| N2 | `@@||googlevideo.com^$domain=youtube.com` | Delete | no |
| N3 | Firefox settings outside uBlock | Pointers only, in the README | no |

Questions for you (yes/no or a short list):

- **Q1.** Do you use "Continue with Google" or "Continue with Apple" (the button embedded in the page) on claude.ai or Notion?
- **Q2.** Do you watch Netflix in this Firefox?
- **Q3.** Which Google services do you use in this Firefox (for example Gmail, Search, Drive/Docs, Maps, Google sign-in on other sites)?

---

## D1. uBlock's own exemptions (list downloads)

**Evidence.** On Firefox, uBlock's list downloads come from its own extension context, source `<uuid>.moz-extension-scheme`, not `behind-the-scene` (R1 §5, A §2.2). They are filtered because advanced mode is on and the trusted-site list is empty; the stock trusted entry `moz-extension-scheme` would exempt them. The 14 global `noop` lines are what lets them through today, and two downloads are blocked anyway: the public suffix list, and BadBlock, through its CNAME target. The same 14 lines also let every website load scripts from `cdn.jsdelivr.net`, `raw.githubusercontent.com` and `gitlab.com` when JavaScript is on there, and images or XHR from them everywhere. [E] [S]

**Earlier recommendation (partly wrong).** Restore the seven `behind-the-scene` rules and the trusted entries, remove the 14 lines. The conclusion holds, but for a different reason: only the trusted entry covers list downloads; the seven rules do not. [E]

**Strict position.** Remove the 14 lines. Exempt uBlock's own context with the narrowest tool: `moz-extension-scheme <host> * noop` per list host (scoped to uBlock's context only; no website is affected), and do not restore the `behind-the-scene` rules, which only relax filtering.

**Challenge.** Per-host rules must follow every change of download host (uBlock picks its CDNs at random, BadBlock's CNAME target is on yet another domain), and a missed host fails silently. Filtering uBlock's own downloads protects nothing: these are the lists you chose, fetched by the extension you already trust. The trusted entry is stock and documented; the wiki warns: "You should not remove these predefined trusted site directives, unless you know _exactly_ the consequences of doing so." The seven `behind-the-scene` rules affect only rare requests whose source is unknown (none identified on Firefox); keeping them stock costs nothing measurable.

**Verdict.** Restore the stock state for uBlock's own activity: trusted sites `chrome-extension-scheme` and `moz-extension-scheme`; the seven `behind-the-scene * ... noop` rules and `no-large-media: behind-the-scene false`. Remove all 14 global `noop` lines, `cloudflare.net` included. Engine: every list download is then not filtered, and the scripts from those hosts are blocked on websites again. [E]

Side effect to expect: in hard mode, Firefox's uBlock re-checks requests under their CNAME target. A site whose own subdomain points to a CDN on another domain (for example `*.cdn.cloudflare.net`) can then break; the popup shows such hosts in blue, and a per-site `noop` for that host fixes it. [S] R1 §5

## D2. `trustedListPrefixes`

**Evidence.** Current `-` (trust no list); default `ublock-` (trust uBlock's own lists). With `-`, uBlock rejects its own filters that require trust (R2, A §4), among them the YouTube ad defence (`trusted-replace-xhr-response`) and the ClickFix defence (`prevent-clipboard-write`, `requiresTrust: true` in SRC), plus 218 `urlskip=` filters in the Privacy list. The forked guide has since dropped `-`.

**Earlier recommendation.** `ublock-`.

**Strict position.** Keep `-`. List updates come straight from GitHub or a CDN, without the extension-store review that extension updates go through. Trust lets a list rewrite page content and server responses; refusing it keeps a compromised list repository from doing so.

**Challenge.** `-` removes less of the risk than it seems: an untrusted list can still remove `integrity` attributes from scripts (`remove-attr` does not require trust), add exception filters, and cancel your own filters with `$badfilter`. Engine: `||doubleclick.net^$important` in "My filters" stops blocking once any list contains `||doubleclick.net^$important,badfilter`. [E] What `-` certainly removes is protection, including a security one (ClickFix). The control that limits list risk is how many lists you subscribe to (D10).

**Verdict.** `ublock-` (default).

## D3. CAPTCHAs in hard mode

**Evidence.** A CAPTCHA needs JavaScript. On a site where JavaScript is off, every CAPTCHA script is blocked by `no-scripting` before any rule is read, so no global rule can make a CAPTCHA work there (A §2.3). On a site where JavaScript is on, the CAPTCHA host needs its scripts and frames allowed. Today only site P has such a rule, and it works with the help of two static exceptions.

**Earlier recommendation (wrong).** Allow the CAPTCHA hosts globally, narrowed by static filters. That would have done nothing on JavaScript-off sites and opened the vendors' hosts on every JavaScript-on site.

**Strict position.** No global CAPTCHA rule. Remove `* www.gstatic.com * noop`: its only CAPTCHA effect is on JavaScript-on sites, and on every other site it lets images, XHR and frames from `www.gstatic.com` through. When a CAPTCHA appears on a site you trust, enable JavaScript there and add one rule for the vendor's host (R4): `<site> challenges.cloudflare.com * noop` (Turnstile), `<site> www.google.com * noop` and `<site> www.gstatic.com * noop` (reCAPTCHA), `<site> hcaptcha.com * noop` (hCaptcha). Keep the static filters that narrow those hosts to the CAPTCHA paths.

**Challenge.** The narrowing filters only act where you already added a per-site rule, so they protect little; they already broke the loader URL Cloudflare documents as required (A §3.4) and need a site-specific exception to work, i.e. two edits instead of one whenever a vendor changes a path.

**Verdict.** Per-site rules only. Remove `* www.gstatic.com * noop` and the CAPTCHA filters (`||challenges.cloudflare.com^$third-party`, `||www.google.com^$third-party,subdocument`, `||www.gstatic.com^$third-party,script` and their four exceptions). The site P rule keeps working without them; to be confirmed with the engine when the config is built.

## D4. Lines that currently have no effect

**Evidence.** Font exceptions (4 lines) never reached because `no-remote-fonts` is checked first; `no-remote-fonts: claude.ai true` and `google.com true` repeat the global line; Google sign-in exceptions on claude.ai (2) and Google/Apple exceptions on Notion (2) cannot make the sign-in button load; the 3 `s-cdn.anthropic.com` lines are never reached on claude.ai, which works without that script; `claude.ai * 3p* block` (3) repeat the global rules (A §1, §2.4, §3.3, §3.5, §3.6). [E]

**Strict position.** Delete them all: a line that does nothing makes the config claim protections or permissions it does not have.

**Challenge.** Deleting is wrong where the intent was to allow something you use. Fix those instead: for the embedded Google button on claude.ai, `claude.ai accounts.google.com * noop` (a rule for a specific host beats the `3p-script` and `3p-frame` blocks).

**Verdict.** Delete all, except the sign-in items you answer "yes" to in **Q1**, which get a working per-site rule instead.

## D5. Netflix

**Evidence.** Three `noop` rules allow every third party on www.netflix.com, but JavaScript is off there, so Netflix cannot run (A §1). [E]

**Verdict.** If **Q2** is no: delete the three rules. If yes: add `no-scripting: www.netflix.com false` and keep them; Firefox must also have DRM content enabled.

## D6. IDN (`xn--`) filters

**Evidence.** The current filters block internationalised domains, but also any request whose path or query contains `xn--`; the `frame` in the second line is redundant (A §3.1). [E]

**Strict position.** Keep blocking internationalised domains, as hostname-only filters:

```
||xn--
||xn--$doc,popup
```

Engine: these block pages, popups, frames, scripts and images on every `xn--` hostname, including IDN top-level domains, and nothing else. The page block shows uBlock's warning page, from which you can still proceed. [E]

**Challenge.** Blocking every IDN also blocks legitimate accented domains. For a reader of mostly ASCII-domain sites that cost is low, and the warning page leaves the choice to you.

**Verdict.** The two lines above. Firefox's own complement, outside uBlock: `network.IDN_show_punycode = true` (ARKENFOX-USERJS 2619, "use Punycode in Internationalized Domain Names to eliminate possible spoofing").

## D7. Datadog

**Evidence.** `||datadoghq.com^` and `||datadoghq.eu^` do not match the browser intake or SDK hosts, which are separate domains (A §3.2). [E]

**Verdict.** Add `||browser-intake-datadoghq.com^$important`, `||browser-intake-datadoghq.eu^$important` and `||datadoghq-browser-agent.com^$important`. The host names are to be confirmed against Datadog's documentation when the config is built. In hard mode these hosts are already blocked except on sites with a third-party `noop` (Notion today).

## D8. Social and sign-in filters

**Evidence.** Upstream rewrote these filters after the fork (A §3.2, §3.3); `||twitter.com^` and `||x.com^` lack the `$important` the other social filters have.

**Verdict.** Adopt upstream's current forms, add `$important` to the Twitter/X lines for consistency, and keep only the sign-in exceptions that Q1 makes necessary. Exact lines to be engine-tested when the config is built.

## D9. Five advanced settings

**Evidence** (WIKI `Advanced-settings`, R2):

- `disableWebAssembly true`: "For development purposes only. If set to `true`, turns off WebAssembly optimizations in uBO code." It does not disable WebAssembly in web pages; it only slows uBlock.
- `filterAuthorMode true`: brings back point-and-click **allow** rules in the popup; a dynamic `allow` overrides every static filter.
- `updateAssetBypassBrowserCache true`: "for the convenience of filter list maintainers".
- `autoCommentFilterTemplate {{url}}`: writes full page URLs into "My filters", a file this repo publishes.
- `autoUpdateDelayAfterLaunch 10`: harmless.

**Strict position and challenge.** None of the five is a protection; two make things less strict (allow rules) or less private (URLs in comments).

**Verdict.** All five back to default.

## D10. Filter lists

**Evidence** (R3): there is no DNS-level blocking (R6), so by the forked guide's own rule HaGeZi Most Abused TLDs and oisd big stay. Measured overlap: oisd big, HaGeZi ULTIMATE mini and HaGeZi TIF mini each block 35–55% of hostnames that none of the others block; BadBlock – Unsafe is entirely contained in BadBlock (656 of 656). Every imported list can add exceptions and cancel your own `$important` filters with `$badfilter`, so each list is a party you trust. [E]

New evidence: "Block third party fonts" (yokoffing) contains generic exceptions such as `@@/icon`, `@@/icons` and `@@/font-awesome`. Engine: with this list loaded, a tracker blocked by another list is **allowed** as soon as its URL contains `/icon`. Its purpose, blocking third-party fonts, is already covered by `no-remote-fonts: * true`, which blocks every remote font. [E]

**Strict position.** Fewer lists, fewer parties: drop anything redundant or that weakens other lists.

**Challenge.** Dropping one of the three big lists would lose a third or more of its entries; they are not redundant with each other.

**Verdict.** Remove "BadBlock – Unsafe" and "Block third party fonts". Keep the rest. When the config is built, check whether BadBlock's author now serves a newer file from the address Phoenix uses.

## D11. Where private rules live

**Verdict.** A git-ignored `personal/` overlay, merged into the generated backup locally and never committed, plus a check that refuses a commit containing any hostname listed in `personal/`. With D9's default comment template, uBlock no longer writes page URLs into "My filters".

---

## N1. Scope of the JavaScript switches (new)

**Evidence.** A switch covers the hostname and all its subdomains: `no-scripting: google.com false` turns JavaScript on for `sites.google.com` and `script.google.com`, where anyone can publish pages, as well as for Gmail. uBlock's own lists carry a ClickFix defence written for `sites.google.com`. Site W's rule covers every customer subdomain of a multi-tenant service, including ones anyone can create (A §1). [E]

**Strict position.** Enable JavaScript per hostname you actually use (`mail.google.com`, `accounts.google.com`, and so on), never for a whole multi-tenant domain; site W's rule names your own tenant (in `personal/`).

**Challenge.** Google pages load scripts across several Google hostnames; but `no-scripting` is judged by the tab's hostname, for script requests and for frames inside the page alike (SRC `src/js/pagestore.js` `filterScripting`, `src/js/traffic.js` `injectCSP`), so enabling it for `mail.google.com` covers everything Gmail itself loads. Missing a hostname shows up as a page without JavaScript, which is easy to notice and fix.

**Verdict.** As the strict position, with the list from **Q3**. `youtube.com`, `github.com`, `notion.so`, `notion.com`, `jetbrains.com` and `claude.ai` subdomains all belong to their operator; narrowing them buys little and is optional.

## N2. `@@||googlevideo.com^$domain=youtube.com` (new)

**Evidence.** With uBlock's Ads list loaded, this exception cancels two of uBlock's YouTube video-ad network filters; normal video requests are not blocked by the lists with or without it (A §3.7). It is not from the forked guide. [E+L]

**Verdict.** Delete.

## N3. Firefox settings that complement this config (new)

Outside uBlock, so outside this repo's config, listed in the README as pointers only (ARKENFOX-USERJS): HTTPS-Only mode (1244), Enhanced Tracking Protection strict (2701), Punycode display (2619), WebRTC behind a proxy or VPN (2002, 2003). uBlock's own "Prevent WebRTC from leaking local IP addresses" has no effect on Firefox desktop (R6 §3.1).
