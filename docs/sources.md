# Sources

Everything in `docs/` cites one of the sources below. Read on 2026-12-07.

## Primary: uBlock Origin itself

| ID | What | Where | Version read |
|---|---|---|---|
| SRC | uBlock Origin source code | https://github.com/gorhill/uBlock | commit `97914bd8228b50095c90e3b244d76c8bf86f3278` (2026-12-06), `dist/version` 1.77.5.8 |
| WIKI | Official uBlock Origin wiki | https://github.com/gorhill/uBlock/wiki | wiki commit `ddb461b39f3ee5eb31d6e502790fd9a5a35e9ee2` (2026-10-04) |
| UASSETS | uBlock Origin's own filter lists | https://github.com/uBlockOrigin/uAssets | commit `dc4ed9357fc4eab32df038bc23a354a771f1c107` (2026-12-06) |
| ENGINE | uBlock's filtering engine as an npm package, published by the uBlock author | https://www.npmjs.com/package/@gorhill/ubo-core | 0.1.30 |

| PSL | Public Suffix List used by the engine tests (`scripts/data/public_suffix_list.dat`, copied from uAssets `thirdparties/publicsuffix.org/list/effective_tld_names.dat`; licence MPL-2.0, header kept) | https://publicsuffix.org/list/ | `VERSION: 2026-12-05_15-43-10_UTC`, `COMMIT: e371ced15b1b762f8665f8c7e966cf57f8eb9819`, sha256 `d38736a1...45a3da2` |

Permalink form for SRC: `https://github.com/gorhill/uBlock/blob/97914bd8228b50095c90e3b244d76c8bf86f3278/<path>`.

## Third-party service documentation

| ID | What | URL |
|---|---|---|
| CF-CSP | Cloudflare Turnstile, Content Security Policy | https://developers.cloudflare.com/turnstile/reference/content-security-policy/ |
| CF-CLIENT | Cloudflare Turnstile, client-side rendering | https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/ |
| RECAPTCHA | Google reCAPTCHA FAQ | https://developers.google.com/recaptcha/docs/faq |
| HCAPTCHA | hCaptcha developer guide | https://docs.hcaptcha.com/ |
| GSI | Google Identity Services setup (CSP section) | https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid |

## Security and privacy guidance

| ID | What | URL / version |
|---|---|---|
| ARKENFOX | Arkenfox wiki, 4.1 Extensions | https://github.com/arkenfox/user.js/wiki/4.1-Extensions (wiki commit `164f93110116be0e491021d6e7e3e09d047c13bd`, 2026-11-14) |
| ARKENFOX-USERJS | Arkenfox `user.js` (Firefox preferences, with comments) | https://github.com/arkenfox/user.js/blob/06914fb7d2d4904f078995005b65745ec9861bfc/user.js (commit `06914fb`, 2026-10-31) |
| PG | Privacy Guides, Browser Extensions | https://www.privacyguides.org/en/browser-extensions/ |
| PG-SRC | Privacy Guides website source: `docs/basics/vpn-overview.md`, `docs/advanced/dns-overview.md`, `docs/dns.md`, `docs/vpn.md` | https://github.com/privacyguides/privacyguides.org (commit `9f16d45a054dbe72183633e78ab29b2855f4d1a2`, 2026-11-25) |
| MDN-PROXY | MDN, WebExtensions `proxy` API | https://github.com/mdn/content/blob/1529219f77173c07df568b8aa55caab4ae1f3cce/files/en-us/mozilla/add-ons/webextensions/api/proxy/index.md (commit `1529219`, 2026-12-05) |

### Read only through search-engine summaries ([search])

These pages could not be opened from the research environment. Facts taken from them are marked [search] where used.

| What | URL |
|---|---|
| Dashlane support, Hotspot Shield VPN | https://support.dashlane.com/hc/articles/360001158385 |
| Hotspot Shield, VPN for Linux | https://www.hotspotshield.com/vpn/vpn-for-linux/ |
| CDT, complaint to the FTC on Hotspot Shield VPN (7 August 2017) | https://cdt.org/insights/cdts-complaint-to-the-ftc-on-hotspot-shield-vpn/ |
| Mozilla support, DNS over HTTPS protection levels | https://support.mozilla.org/kb/dns-over-https |
| Fedora docs, Silverblue getting started (package layering) | https://docs.fedoraproject.org/en-US/fedora-silverblue/getting-started/ |

## The project this repo was forked from

| ID | What | URL |
|---|---|---|
| UPSTREAM | celenity/ublock-origin-settings (Codeberg is its primary home) | https://codeberg.org/celenity/ublock-origin-settings (latest commit `cc16c2c`, 2025-10-09) |
| PHOENIX | Phoenix content-blocking page (same author) | https://codeberg.org/celenity/Phoenix/wiki/features-content-blocking (last updated 2026-11-13) |

## Not read yet

Mozilla support and policy documentation, Fedora documentation, EFF, and ANSSI were planned in `05-threat-model.md` but have not been read. Nothing in this repo relies on them yet.
