# Decisions

> **Correction in progress (2026-12-07).** The engine test used for this file ignored the `no-scripting` switch. On every site where JavaScript is off, all script requests (first- and third-party) are blocked by that switch before any dynamic rule is read, so statements here about scripts on such sites are wrong. Corrected results: [`engine-output-2026-12-07.txt`](audit/engine-output-2026-12-07.txt). This file will be rewritten once the verification now running is complete.

Status of every decision: **OPEN** until the owner of this config chooses. Nothing in the config is changed before a decision is recorded here. Evidence links point to the audit (`audit/current-config-audit.md`, "A §n") and the research files ("R1" to "R5").

Decisions already taken (2026-12-07): Firefox desktop; hard mode; this public repo holds generic content only (private hostnames stay out).

Recommendations below are an opinion based on the cited evidence, and are marked as such.

---

## D1. uBlock's own exemptions (list downloads) — OPEN, needs a browser check first

**Evidence.** Stock uBlock ships seven `behind-the-scene ... noop` rules and trusts `moz-extension-scheme`; this config has neither (A §2.2, A §6, R1 §5). It has 14 global `noop` lines instead, 13 of which match list-download hosts; those lines also let any website load third-party scripts from `cdn.jsdelivr.net`, `raw.githubusercontent.com`, `gitlab.com` and the others (A §2.2, engine-tested).

**Options.**
- a. Keep as is.
- b. Restore the stock exemptions (the seven `behind-the-scene` rules, `no-large-media: behind-the-scene false`, and the default trusted-site directives) and remove the 14 global `noop` lines.
- c. Restore the stock exemptions and keep the 14 lines.

**Recommendation (opinion):** b, but only after browser checks 1 to 3 in A §7 confirm that list updates still work without the 14 lines. b returns to what the uBlock author ships and closes the hole on every website.

## D2. `trustedListPrefixes` — OPEN

**Evidence.** Current `-`; default `ublock-`. The wiki: "`-`: trust no list, essentially disabling all filters requiring trust". 280 trusted scriptlets and 57 `replace=` filters in uBlock's Ads list, 218 `urlskip=` in its Privacy list, 87 trusted scriptlets in Quick fixes are rejected today, YouTube ad filters among them. The forked guide's author has since removed this setting from the guide (R2).

**Options.** a. Keep `-` (trust nobody, lose those filters). b. Default `ublock-` (trust only uBlock's own lists).

**Recommendation (opinion):** b. uBlock's lists come from the same people as the extension, which already has full access to every page; refusing their trusted filters removes protection without removing a party you depend on.

## D3. CAPTCHAs in hard mode — OPEN

**Evidence.** Today no CAPTCHA loads on a site without its own rule (A §2.3). Vendors document what is needed (R4). The forked guide intended global `noop` for `challenges.cloudflare.com`, `www.google.com`, `www.gstatic.com`, and upstream has added `hcaptcha.com` and `recaptcha.net`; the static filters meant to narrow them leave the documented Turnstile loader blocked (A §3.4).

**Options.**
- a. Keep: unblock per site when a CAPTCHA appears (strictest; this is what happens today).
- b. Allow CAPTCHA hosts globally, narrowed by static filters to the documented paths (Turnstile, reCAPTCHA, hCaptcha).
- c. b for Turnstile and reCAPTCHA only.

**Recommendation (opinion):** b. Every site can then reach these hosts, but only the CAPTCHA paths; the gain is not having to diagnose a silent failure on login and payment pages.

## D4. Rules and filters that currently have no effect — OPEN

**Evidence.** Font exceptions defeated by `no-remote-fonts: claude.ai true` / `google.com true` (A §3.5). Google/Apple sign-in exceptions for claude.ai and notion defeated by dynamic blocks (A §3.3). `s-cdn.anthropic.com/s.js` exceptions defeated on claude.ai (A §3.6). `notion.* * 3p noop` does not reach scripts or frames (A §2.4). `claude.ai * 3p* block` duplicates the global rules (A §2.4).

**Per item, choose:** make it work (the intent was to allow), or delete it (the intent is to block). This needs your answer to browser checks 4 and 5 in A §7 and what you want on each site:

| Item | Make it work | Delete |
|---|---|---|
| Fonts on Google and claude.ai | set the two switches to `false` | remove the 3 exceptions |
| Google sign-in on claude.ai | add `claude.ai accounts.google.com * noop` | remove the 2 `/gsi/` exceptions |
| Google/Apple sign-in on Notion | add per-site `noop` for those hosts | remove the 2 exceptions |
| `s.js` on claude.ai | add `claude.ai s-cdn.anthropic.com * noop` | remove the 3 lines |
| Notion scripts/frames | add `3p-script` / `3p-frame noop`, or specific hosts | leave |

**Recommendation (opinion):** none until you say what you use; these are preferences, not correctness.

## D5. Netflix — OPEN

**Evidence.** All third parties allowed on www.netflix.com, but JavaScript is disabled there (A §1).

**Options.** a. Add `no-scripting: www.netflix.com false`. b. Remove the three Netflix rules. c. Keep.

## D6. IDN (`xn--`) filters — OPEN

**Evidence.** They block every internationalised domain and also any URL containing `xn--` in its path or query (A §3.1). Firefox's native homograph protection has not been researched yet (R5, open question 3).

**Options.** a. Keep. b. Restrict to the hostname and to page navigations. c. Remove and rely on Firefox.

**Recommendation (opinion):** decide after R5 question 3 is researched; b is the likely outcome.

## D7. Datadog — OPEN

**Evidence.** The two filters do not match `browser-intake-datadoghq.com` or `datadoghq-browser-agent.com` (A §3.2). In hard mode those hosts are blocked anyway on sites without a `noop`.

**Options.** a. Keep. b. Add the missing hosts. c. Remove the filters and rely on hard mode plus lists.

## D8. Twitter/X and Google sign-in filters — OPEN

**Evidence.** Upstream rewrote these filters (`domain=~x.com`, and negated-domain forms for Google/Apple) after the fork (A §3.2; diff of the fork README against UPSTREAM, 2026-12-07).

**Options.** a. Keep the fork's versions. b. Adopt upstream's current versions. c. Drop the social block list and rely on hard mode.

## D9. Other advanced settings — OPEN

`disableWebAssembly true`, `filterAuthorMode true`, `autoCommentFilterTemplate {{url}}`, `autoUpdateDelayAfterLaunch 10`, `updateAssetBypassBrowserCache true` (R2).

**Recommendation (opinion):** return all five to default. The wiki describes two as developer or maintainer conveniences, `{{url}}` writes full page URLs into a file this repo publishes, and none is documented as a protection.

## D10. Filter lists — OPEN

**Evidence.** R3: BadBlock files dated June and October 2026 and Phoenix now loads them from another address; three very large multi-purpose lists stacked; two lists the guide recommended only for people without DNS blocking.

**Needs from you:** do you use DNS-level blocking (NextDNS, Pi-hole, AdGuard Home)? Overlap between the large lists has not been measured yet; a recommendation follows that measurement.

## D11. Where private rules live — OPEN

The backup contains three private hostnames. Proposal: a git-ignored `personal/` overlay merged into the generated backup locally, never committed. Alternative: leave them out and re-create by hand.
