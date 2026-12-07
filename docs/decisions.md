# Decisions

Status: **DECIDED** on 2026-12-07. The owner approved every verdict below as written. The configuration in `config/` implements them; `scripts/check.mjs` tests them. Section "What was built" at the end lists the points settled while building.

Already decided (2026-12-07): Firefox desktop; hard mode; this public repo holds generic content only (private hostnames stay out).

Evidence links: "A §n" is [`audit/current-config-audit.md`](audit/current-config-audit.md), "R1" to "R8" are the files in [`research/`](research/). [E] engine test, [E+L] engine test with uBlock's own lists loaded, [S] source code or documentation.

## How this file was reviewed (2026-12-07)

The first recommendations were challenged in a red-team pass. For each item: a **strict position** (the strictest choice that still reduces a real risk), a **challenge** (factual errors, incoherence, strictness that protects nothing, breakage you could not diagnose), and a **verdict**. The verdicts were recommendations until the owner approved them. Two earlier recommendations turned out to be wrong and are marked.

## Summary

| # | Topic | Verdict (approved) | Needs an answer from you |
|---|---|---|---|
| D1 | uBlock's own exemptions | Restore the stock exemptions, remove the 14 global `noop` lines | no |
| D2 | `trustedListPrefixes` | Back to the default `ublock-` | no |
| D3 | CAPTCHAs | Per-site rules only; replace the global `www.gstatic.com` rule by a Google-only one; remove the CAPTCHA filters | no |
| D4 | Lines with no effect | Delete them; working Google sign-in rules for claude.ai and Notion instead (R7 §1) | answered |
| D5 | Netflix | JavaScript on for `www.netflix.com`, five content domains instead of "all third parties" (R7 §2) | answered |
| D6 | IDN (`xn--`) filters | Replace with two hostname-only filters | no |
| D7 | Datadog filters | Explicit host set plus two relay patterns (R8); Datadog's own site blocked too (owner's choice) | optional: do you use Datadog's own site? |
| D8 | Social and sign-in filters | Social: upstream's corrected forms, `$important` everywhere. Sign-in block filters: remove (hard mode already blocks them) | no |
| D9 | Five advanced settings | Back to default | no |
| D10 | Filter lists | Keep the big lists; remove "BadBlock – Unsafe" and "Block third party fonts" (plus 4 replacement filters) | no |
| D11 | Private rules | Git-ignored `personal/` overlay plus a commit guard | no |
| N1 | JavaScript switch scope | Google: JavaScript on for 13 named hostnames, not all of `google.com` (R7 §3) | answered |
| N2 | `@@||googlevideo.com^$domain=youtube.com` | Delete | no |
| N3 | Firefox settings outside uBlock | Pointers only, in the README | no |
| N4 | How a new machine is set up | "Restore from file"; optional install-only policy | no |

Answers from the owner (2026-12-07):

- **Q1.** Sign-in button on claude.ai or Notion: **yes, Google** (not Apple).
- **Q2.** Netflix in this Firefox: **yes**.
- **Q3.** Google services used: **all of them**.

The rule sets that follow from these answers are in [`research/07-per-site-rules.md`](research/07-per-site-rules.md) (R7).

**Second review (2026-12-07).** An independent fact-check of this file found five problems, corrected below and marked "Corrected": D3 (would have broken Google pages), D4 (one rule was not enough for Google sign-in), D2 (wrong filter cited), D10 (the fonts list is not fully redundant), N2 (one more cancelled filter). It confirmed D1, D2's conclusion, D6, the list findings and N1.

---

## D1. uBlock's own exemptions (list downloads)

**Evidence.** On Firefox, uBlock's list downloads come from its own extension context, source `<uuid>.moz-extension-scheme`, not `behind-the-scene` (R1 §5, A §2.2). They are filtered because advanced mode is on and the trusted-site list is empty; the stock trusted entry `moz-extension-scheme` would exempt them. The 14 global `noop` lines are what lets them through today, and two downloads are blocked anyway: the public suffix list, and BadBlock, through its CNAME target. The same 14 lines also let every website load scripts from `cdn.jsdelivr.net`, `raw.githubusercontent.com` and `gitlab.com` when JavaScript is on there, and images or XHR from them everywhere. [E] [S]

**Earlier recommendation (partly wrong).** Restore the seven `behind-the-scene` rules and the trusted entries, remove the 14 lines. The conclusion holds, but for a different reason: only the trusted entry covers list downloads; the seven rules do not. [E]

**Strict position.** Remove the 14 lines. Exempt uBlock's own context with the narrowest tool: `moz-extension-scheme <host> * noop` per list host (scoped to uBlock's context only; no website is affected), and do not restore the `behind-the-scene` rules, which only relax filtering.

**Challenge.** Per-host rules must follow every change of download host (uBlock picks its CDNs at random, BadBlock's CNAME target is on yet another domain), and a missed host fails silently. Filtering uBlock's own downloads protects nothing: these are the lists you chose, fetched by the extension you already trust. The trusted entry is stock and documented; the wiki warns: "You should not remove these predefined trusted site directives, unless you know _exactly_ the consequences of doing so." The seven `behind-the-scene` rules affect only rare requests whose source is unknown (none identified on Firefox); keeping them stock costs nothing measurable.

**Verdict.** Restore the stock state for uBlock's own activity: trusted sites `chrome-extension-scheme` and `moz-extension-scheme`; the seven `behind-the-scene * ... noop` rules and `no-large-media: behind-the-scene false`. Remove all 14 global `noop` lines, `cloudflare.net` included. Engine: every list download is then not filtered, and the scripts from those hosts are blocked on websites again. [E]

Side effect to expect: in hard mode, Firefox's uBlock re-checks requests under their CNAME target. A site whose own subdomain points to a CDN on another domain (for example `*.cdn.cloudflare.net`) can then break; the popup shows such hosts in blue, and a per-site `noop` for that host fixes it. [S] R1 §5

## D2. `trustedListPrefixes`

**Evidence.** Current `-` (trust no list); default `ublock-` (trust uBlock's own lists). With `-`, uBlock rejects its own filters that require trust (R2, A §4), among them the YouTube ad defence (on Firefox: the `replace=` filters in uAssets `filters/filters.txt`; corrected) and the ClickFix defence (`prevent-clipboard-write`, `requiresTrust: true` in SRC), plus 218 `urlskip=` filters in the Privacy list. The forked guide has since dropped `-`.

**Earlier recommendation.** `ublock-`.

**Strict position.** Keep `-`. List updates come straight from GitHub or a CDN, without the extension-store review that extension updates go through. Trust lets a list rewrite page content and server responses; refusing it keeps a compromised list repository from doing so.

**Challenge.** `-` removes less of the risk than it seems: an untrusted list can still remove `integrity` attributes from scripts (`remove-attr` does not require trust), add exception filters, and cancel your own filters with `$badfilter`. Engine: `||doubleclick.net^$important` in "My filters" stops blocking once any list contains `||doubleclick.net^$important,badfilter`. [E] What `-` certainly removes is protection, including a security one (ClickFix). The control that limits list risk is how many lists you subscribe to (D10).

**Verdict.** `ublock-` (default).

## D3. CAPTCHAs in hard mode

**Evidence.** A CAPTCHA needs JavaScript. On a site where JavaScript is off, every CAPTCHA script is blocked by `no-scripting` before any rule is read, so no global rule can make a CAPTCHA work there (A §2.3). On a site where JavaScript is on, the CAPTCHA host needs its scripts and frames allowed. Today only site P has such a rule, and it works with the help of two static exceptions.

**Earlier recommendation (wrong).** Allow the CAPTCHA hosts globally, narrowed by static filters. That would have done nothing on JavaScript-off sites and opened the vendors' hosts on every JavaScript-on site.

**Strict position.** No global CAPTCHA rule. Remove `* www.gstatic.com * noop`: its only CAPTCHA effect is on JavaScript-on sites, and on every other site it lets images, XHR and frames from `www.gstatic.com` through. When a CAPTCHA appears on a site you trust, enable JavaScript there and add one rule for the vendor's host (R4): `<site> challenges.cloudflare.com * noop` (Turnstile), `<site> www.google.com * noop` and `<site> www.gstatic.com * noop` (reCAPTCHA), `<site> hcaptcha.com * noop` (hCaptcha). Keep the static filters that narrow those hosts to the CAPTCHA paths.

**Challenge.** The narrowing filters only act where you already added a per-site rule, so they protect little; they already broke the loader URL Cloudflare documents as required (A §3.4) and need a site-specific exception to work, i.e. two edits instead of one whenever a vendor changes a path.

**Verdict.** Per-site rules only. Remove `* www.gstatic.com * noop` and the CAPTCHA filters (`||challenges.cloudflare.com^$third-party`, `||www.google.com^$third-party,subdocument`, `||www.gstatic.com^$third-party,script` and their four exceptions). Engine: site P's Turnstile (loader, frame, script, XHR) keeps working without them. [E]

**Corrected.** The global line is also what lets Google's own pages load `www.gstatic.com` today. Removing it alone blocks scripts, styles and images from that host on Gmail, Search, Docs and the account pages. [E] It must be replaced by a Google-only rule: `google.com gstatic.com * noop` (R7 §3), which also makes `@@||www.gstatic.com^$script,domain=google.com` and the two narrower `google.com *.gstatic.com` rules unnecessary.

## D4. Lines that currently have no effect

**Evidence.** Font exceptions (4 lines) never reached because `no-remote-fonts` is checked first; `no-remote-fonts: claude.ai true` and `google.com true` repeat the global line; Google sign-in exceptions on claude.ai (2) and Google/Apple exceptions on Notion (2) cannot make the sign-in button load; the 3 `s-cdn.anthropic.com` lines are never reached on claude.ai, which works without that script; `claude.ai * 3p* block` (3) repeat the global rules (A §1, §2.4, §3.3, §3.5, §3.6). [E]

**Strict position.** Delete them all: a line that does nothing makes the config claim protections or permissions it does not have.

**Challenge.** Deleting is wrong where the intent was to allow something you use (Q1: Google sign-in on claude.ai and Notion).

**Corrected.** `claude.ai accounts.google.com * noop` alone is not enough: the request then reaches the static filter `||accounts.google.com^$third-party`, which blocks the button frame, the XHR and the stylesheet; the existing exceptions cover only the script. [E] Either a broad exception per site or no block filter at all is needed (see D8).

**Verdict.** Delete all the ineffective lines, including the Apple ones (not used). For Google sign-in use the rules in R7 §1: per site, `<site> accounts.google.com * noop` and `<site> ssl.gstatic.com * noop`, for claude.ai, notion.so and notion.com. The second host is not from Google's documentation; it is on the post-restore checklist.

## D5. Netflix

**Evidence.** Three `noop` rules allow every third party on www.netflix.com, but JavaScript is off there, so Netflix cannot run (A §1). [E]

**Strict position.** Netflix is used (Q2), but "every third party allowed" is wider than needed.

**Verdict.** `no-scripting: www.netflix.com false`, and replace the three rules by one `noop` per Netflix content domain: `nflxext.com`, `nflxvideo.net`, `nflxso.net`, `nflximg.net`, `nflximg.com` (R7 §2). Netflix publishes no such list; these come from a community list, so they are on the post-restore checklist. Firefox must also have "Play DRM-controlled content" enabled.

## D6. IDN (`xn--`) filters

**Evidence.** The current filters block internationalised domains, but also any request whose path or query contains `xn--`; the `frame` in the second line is redundant (A §3.1). [E]

**Strict position.** Keep blocking internationalised domains, as hostname-only filters:

```
||xn--
||xn--$doc,popup
```

Engine: these block pages, popups, frames, scripts and images on every `xn--` hostname, including IDN top-level domains, and nothing else. The page block shows uBlock's warning page, from which you can still proceed. [E]

**Challenge.** Blocking every IDN also blocks legitimate accented domains. For a reader of mostly ASCII-domain sites that cost is low, and the warning page leaves the choice to you.

**What it adds over Firefox (R5 §9, IDN).** By default Firefox already shows the classic all-Cyrillic lookalike as Punycode, but still displays in Unicode: a Latin label with an accented lookalike letter, a Cyrillic lookalike under `.ru`, `.ua` and five other TLDs, a Cyrillic label with one letter outside its lookalike set, and Greek or Armenian lookalikes. The filters block all of these.

**Verdict.** The two lines above. Firefox's own complement, outside uBlock: `network.IDN_show_punycode = true` (ARKENFOX-USERJS 2619, "use Punycode in Internationalized Domain Names to eliminate possible spoofing").

## D7. Datadog

**Evidence.** `||datadoghq.com^` and `||datadoghq.eu^` do not match the browser intake or SDK hosts, which are separate domains (A §3.2). [E]

**Corrected after an in-depth pass (R8 Part 1).** The nine lines proposed earlier blocked only 35 of 44 real-shaped SDK URLs in the engine. Three further findings:

- The two current filters have no `$third-party`, so they also block Datadog's own website (`app.datadoghq.com`, `docs.datadoghq.com`) as pages. [E]
- Most Datadog hosts are already in the enabled lists. What custom lines add is `$important`, which overrides EasyPrivacy's exceptions that allow Datadog on about a dozen sites, plus hosts no list has.
- A site relaying Datadog through its own domain with the SDK's `proxy` string option always produces `?ddforward=` in the URL, which a pattern filter blocks on any host. A relay written as a function, or an SDK bundled into the site's own script, cannot be identified by network filtering; only JavaScript being off stops those.

**Verdict.** The explicit set in R8 Part 1 §C, variant 1 (12 host lines with `$third-party` on the three Datadog domains, the two relay patterns, and the optional staging/legacy lines): 44 of 44 blocked, the two unrelated-host controls not blocked. [E] Open point for the owner: `$third-party` lets you open Datadog's own site; if you never use it, the lines can stay without it. Note that BadBlock's own `||datadoghq.com^` blocks that site as a page regardless.

## D8. Social and sign-in filters

**Evidence.** Upstream rewrote these filters after the fork (A §3.2, §3.3); `||twitter.com^` and `||x.com^` lack the `$important` the other social filters have.

**Verdict.** Social filters: adopt upstream's current forms and add `$important` to the Twitter/X lines for consistency.

Sign-in block filters (`||accounts.google.com^$third-party`, `||appleid.apple.com^$third-party`, `||appleid.cdn-apple.com^$third-party` and their exceptions): **remove**. In hard mode a third-party request to those hosts is already blocked on every site by the dynamic rules; the static filters only act on sites where you added a `noop` for that very host, which is where you want sign-in to work (D4). One consequence to accept: on Notion, which has `3p noop`, Apple's sign-in XHR and stylesheet are no longer blocked by your own filter (its script and frame still are). Exact lines to be engine-tested when the config is built.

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

New evidence: "Block third party fonts" (yokoffing) contains generic exceptions such as `@@/icon`, `@@/icons` and `@@/font-awesome`. Engine: with this list loaded, a tracker blocked by another list is **allowed** as soon as its URL contains `/icon`. [E]

**Corrected.** The list is not fully covered by `no-remote-fonts: * true`: the switch blocks font files only, while the list also blocks font-service stylesheets and XHR. That matters only on sites where third parties are relaxed (Notion today); on hard-mode sites there is no difference. [E]

HaGeZi's own FAQ supports the combination in use (HAGEZI): "Whenever you can, pair your main list with the Threat Intelligence Feeds (TIF) list", and "combine TIF with the Dynamic DNS list…, the Most Abused TLDs list". It gives no advice about oisd, which it uses as one of its sources. BadBlock's address is fine (the subscribed copy is identical to the author's repository), but the list has had no update since 4 October 2026.

**Strict position.** Fewer lists, fewer parties: drop anything redundant or that weakens other lists.

**Challenge.** Dropping one of the three big lists would lose a third or more of its entries; they are not redundant with each other.

**In-depth pass (R8 Part 2).** HaGeZi's cheat sheet names the owner's exact combination for browsers and low-memory devices ("Ultimate Mini + TIF Mini"), rates Ultimate's breakage risk "High", and says nothing about oisd. oisd's own FAQ says to keep a browser blocker's default lists alongside it. Measured: the two minis cover 64.5% of oisd big; even the full HaGeZi ULTIMATE + full TIF cover only 78.6%, so **oisd is not made redundant by HaGeZi**, in either size. With every other enabled list loaded, 44,856 oisd hosts (21%) are blocked by nothing else, mostly phishing and malware pages on shared hosting (an upper bound: uBlock's CNAME check on Firefox may catch some). In uBlock's engine, oisd big costs about 1 MB and 0.3 s of compile time; switching ULTIMATE mini to the full ULTIMATE costs about the same and adds 122,663 entries; the full TIF costs about 16 MB more and doubles compile time.

**Optional upgrade, for the owner to choose:** replace HaGeZi ULTIMATE mini by the full ULTIMATE (same memory order, more coverage; HaGeZi states the breakage risk already comes with the mini). Not included in the verdict below unless chosen.

**Verdict.** Remove "BadBlock – Unsafe" and "Block third party fonts". Keep the rest. To keep what the fonts list did on relaxed sites, add to "My filters": `||fonts.googleapis.com^$3p`, `||fonts.gstatic.com^$3p`, `||typekit.net^$3p`, `||fonts.net^$3p` (to be engine-tested against the Google rules of R7 when the config is built).

## D11. Where private rules live

**Verdict.** A git-ignored `personal/` overlay, merged into the generated backup locally and never committed, plus a check that refuses a commit containing any hostname listed in `personal/`. With D9's default comment template, uBlock no longer writes page URLs into "My filters".

---

## N1. Scope of the JavaScript switches (new)

**Evidence.** A switch covers the hostname and all its subdomains: `no-scripting: google.com false` turns JavaScript on for `sites.google.com` and `script.google.com`, where anyone can publish pages, as well as for Gmail. uBlock's own lists carry a ClickFix defence written for `sites.google.com`. Site W's rule covers every customer subdomain of a multi-tenant service, including ones anyone can create (A §1). [E]

**Strict position.** Enable JavaScript per hostname you actually use (`mail.google.com`, `accounts.google.com`, and so on), never for a whole multi-tenant domain; site W's rule names your own tenant (in `personal/`).

**Challenge.** Google pages load scripts across several Google hostnames; but `no-scripting` is judged by the tab's hostname, for script requests and for frames inside the page alike (SRC `src/js/pagestore.js` `filterScripting`, `src/js/traffic.js` `injectCSP`), so enabling it for `mail.google.com` covers everything Gmail itself loads. Missing a hostname shows up as a page without JavaScript, which is easy to notice and fix.

**Verdict.** As the strict position. For Google (Q3: all services), R7 §3 option A: JavaScript on for 13 named hostnames (Search and Maps, account and sign-in pages, Gmail, Drive, Docs, Calendar, Meet, Photos, Contacts, three sign-in helper hosts) and four Google-only `noop` rules; `sites.google.com`, `script.google.com`, `groups.google.com` and Google's user-content hosts stay off. A missing hostname shows as an obviously dead page; expect to add two or three in the first week. The fallback, if that is a nuisance, is option B (all of `google.com` on, with `sites.`, `script.` and `usercontent.google.com` switched off explicitly; a more specific switch overrides its parent [E]), which is weaker because it is a deny list. For YouTube, replace `youtube.com google.com * noop` by `youtube.com accounts.google.com * noop` and `youtube.com www.google.com * noop` (R7 §3; on the checklist). `youtube.com`, `github.com`, `notion.so`, `notion.com`, `jetbrains.com` and `claude.ai` subdomains all belong to their operator; narrowing them buys little.

## N2. `@@||googlevideo.com^$domain=youtube.com` (new)

**Evidence.** With uBlock's Ads list loaded, this exception cancels two of uBlock's YouTube video-ad network filters; normal video requests are not blocked by the lists with or without it (A §3.7). It is not from the forked guide. [E+L]

**Corrected.** With all the enabled lists loaded, the exception also cancels BadBlock's `||googlevideo.com/generate_204` (a connectivity ping). Video requests (`videoplayback`) are allowed with or without the exception. [E+L]

**Verdict.** Delete. Expect the `generate_204` ping to show as blocked in the logger afterwards.

## N3. Firefox settings that complement this config (new)

Outside uBlock, so outside this repo's config, listed in the README as pointers only (ARKENFOX-USERJS): HTTPS-Only mode (1244), Enhanced Tracking Protection strict (2701), Punycode display (2619), WebRTC behind a proxy or VPN (2002, 2003). uBlock's own "Prevent WebRTC from leaking local IP addresses" has no effect on Firefox desktop (R6 §3.1).

## N4. How a new machine is set up (new)

**Evidence** (R5 §5, §6). Firefox enterprise policy can install uBlock and configure it (`policies.json` in `/etc/firefox/policies/`, writable on Silverblue). Filter lists, "My filters", trusted sites, settings and advanced settings have supported policy keys. Dynamic rules and switches, i.e. hard mode and the JavaScript switches, can only be set through the `adminSettings` key, which the uBlock wiki lists under "Deprecated approach -- avoid if you can". And policy is not a one-time import: uBlock re-applies it at every start, so a rule saved from the popup would be replaced at the next restart.

**Strict position.** Policy, so the config cannot drift.

**Challenge.** Hard mode needs frequent small rule additions from the popup; with policy each one would also have to be written into a root-owned file or be lost on restart. The only key that carries the rules is deprecated.

**In-depth pass (R5 §9).** Confirmed in the 1.77.4 code: no supported policy key can set dynamic rules or switches; every policy key is re-applied at every start, so changes made in the UI are lost for each key the policy contains; an empty `toOverwrite.filters` erases "My filters"; a changed policy takes two starts to apply. A policy containing only `ExtensionSettings` (install uBlock, allow it in private windows) puts no uBlock key in managed storage and does not conflict with "Restore from file".

**Verdict.** "Restore from file" with the backup this repo generates, optionally preceded by an install-only policy (`/etc/firefox/policies/policies.json`, read by Fedora's RPM Firefox). The generated backup must carry a `version` string, or the restore fails; restoring wipes cached lists, so all lists are downloaded again.

---

## What was built (2026-12-07)

The two optional choices, as chosen by the owner (2026-12-07):

- **D7:** Datadog is blocked completely, its own website included: no `$third-party` on the three Datadog domains, plus a `$doc` line for each so that the pages themselves show uBlock's warning page. This replaces the `$third-party` form in the D7 verdict.
- **D10:** HaGeZi ULTIMATE in its full version (`ultimate.txt`) instead of the mini. HaGeZi rates this list's breakage risk "High" (R8 Part 2); a site broken by it shows the blocked host in the logger with the list's name.

Points settled by engine tests while building the config:

| Item | Result |
|---|---|
| D4, Google sign-in | **New finding.** The BadBlock list contains `||accounts.google.com/gsi/`, which blocks the sign-in button's script, frame, XHR and stylesheet on every site, after the `noop` rules hand the request to the lists. "My filters" therefore has `@@||accounts.google.com/gsi/$domain=claude.ai|notion.so|notion.com|accounts.google.com`, and `||accounts.google.com/gsi/log$important` so that the logging endpoint EasyPrivacy blocks stays blocked there. [E+L] |
| D8, Twitter/X | `||twitter.com^$important,third-party,domain=~x.com` and `||x.com^$important,third-party,domain=~twitter.com`: each blocks on other sites and does not apply between the two domains. [E] |
| D10, font filters | The two Google Fonts lines carry `domain=~google.com|~youtube.com`, because `fonts.gstatic.com` also serves icon images on those sites. Icon images load on Gmail and YouTube; the Google Fonts stylesheet is blocked on Notion. [E] |
| D7, Datadog's own site | Blocked as a page and for every request, by "My filters" alone. [E] |
| Google Search suggestions | Not a rule of this config: the BadBlock list has `||www.google.com/complete$important`, which blocks the suggestions shown while typing. Search itself works. Because of `$important`, only `||www.google.com/complete$important,badfilter` in "My filters" would cancel it. Left blocked. [E+L] |
| D3, site P's Turnstile | Loader, frame and XHR allowed by the one per-site rule, with no static exception. [E], private test cases |
| D1, D5, D6, N1, N2 | As decided; expectations in `scripts/check-cases.json`. [E] |

With the enabled lists loaded as well (local copies; AdGuard's two lists were not available), `scripts/check-with-lists.mjs` reports one difference from the expectations, caused by BadBlock and listed above: the Google sign-in paths on sites without the exception.

Not verifiable without a browser: which hosts the live sites request. See [`audit/post-restore-check.md`](audit/post-restore-check.md).
