# 05. What "safest" can mean here

Source IDs are defined in [`../sources.md`](../sources.md). This file is incomplete: only uBlock's wiki, the Arkenfox wiki and Privacy Guides have been read. Mozilla, Fedora, EFF and ANSSI material has not.

## What the sources recommend

**ARKENFOX `4.1-Extensions`**, for uBlock Origin:

> ⭐ Setup your blocking mode
> ⭐ Enable `AdGuard URL Tracking Protection`
> ⭐ Import Actually Legitimate URL Shortener Tool

All three are in the current config.

Same page, on companion extensions:

> NoScript: Redundant with uBlock Origin

> LocalCDN, Decentraleyes: ... Replacing _some version specific_ scripts on CDNs with local versions is not a comprehensive solution and is a form of enumerating badness. ... CDN extensions don't really improve privacy as far as sharing your IP address is concerned and their usage is fingerprintable

This bears on the forked guide, which recommends LocalCDN and a 65-line block of `noop` rules for it. The exported config contains none of those LocalCDN rules.

**PG `browser-extensions`**:

> Don't install extensions which you don't immediately have a need for, or ones that duplicate the functionality of your browser.

> uBlock Origin is a popular content blocker that could help you block ads, trackers, and fingerprinting scripts.

and, on list trust, the passage quoted in `03-filter-lists.md` section C.

**WIKI `Blocking-mode:-hard-mode`**: hard mode gives "double protection" (default-deny plus lists) at the cost of a "very high likelihood of web pages being broken". Quoted in `01-ubo-reference.md` section 4.

## What the current config's own design implies

Observed, not recommended by any source read so far:

- JavaScript is off by default (`no-scripting: * true`) and on for a short list of sites.
- All third-party requests are blocked by default (hard mode), with per-site exceptions.
- Remote fonts are off by default.

## Open questions this file should answer before it is called complete

1. What does uBlock not protect against (wiki page `Does-uBO-protect-against-fingerprinting?`, not read yet)?
2. Firefox's own protections that overlap with these rules (Total Cookie Protection, Enhanced Tracking Protection strict mode, HTTPS-Only): Mozilla documentation not read.
3. IDN homograph attacks: what Firefox does natively (`network.IDN_show_punycode` and its IDN display algorithm), so the `xn--` filters can be judged against it. Mozilla documentation not read.
4. Fedora Silverblue: where Firefox's profile lives for the Flatpak and for the layered package, and whether enterprise policies (`policies.json`) can pre-install uBlock with this config. Fedora and Mozilla documentation not read.
5. Whether each allowed host in the research environment that could not be used (`support.mozilla.org`, `docs.fedoraproject.org`, `www.eff.org`, `cyber.gouv.fr`) has relevant guidance.
