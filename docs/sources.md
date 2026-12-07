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

## Firefox, Fedora, Flatpak, and other code read

| ID | What | URL / version |
|---|---|---|
| FF-SRC | Firefox source: `netwerk/dns/nsIDNService.h`, `netwerk/dns/nsIDNService.cpp`, `modules/libpref/init/StaticPrefList.yaml`, `toolkit/xre/nsXREDirProvider.cpp`, `xpcom/io/SpecialSystemDirectory.cpp`, `toolkit/components/enterprisepolicies/EnterprisePoliciesParent.sys.mjs`, `browser/installer/linux/app/flatpak/metadata.in`, `python/mozbuild/mozbuild/repackaging/flatpak.py` | https://github.com/mozilla-firefox/firefox (commit `bc2fd94327402b85e44e1b47866d88fd420b0b05`, 2026-12-06, 164.0a1) |
| POLICY-TEMPLATES | Mozilla Firefox policy templates, `docs/index.md` | https://github.com/mozilla/policy-templates (commit `f8fa8d8d6c74edbde1b7a64662c0965c134601dc`, 2026-11-25) |
| MDN-MANAGED | MDN, WebExtensions `storage.managed` | https://github.com/mdn/content/blob/1529219f77173c07df568b8aa55caab4ae1f3cce/files/en-us/mozilla/add-ons/webextensions/api/storage/managed/index.md |
| MDN-NATIVE | MDN, WebExtensions native manifests | https://github.com/mdn/content/blob/1529219f77173c07df568b8aa55caab4ae1f3cce/files/en-us/mozilla/add-ons/webextensions/native_manifests/index.md |
| SILVERBLUE-DOCS | Fedora Silverblue documentation source: `modules/ROOT/pages/faq.adoc`, `technical-information.adoc` | https://github.com/fedora-silverblue/silverblue-docs (commit `45d3028df12db4bd4d19af7e3bd48deec3229a3e`, 2026-01-09) |
| FLATPAK-DOCS | Flatpak documentation source: `docs/extension.rst`, `docs/sandbox-permissions.rst`, `docs/conventions.rst` | https://github.com/flatpak/flatpak-docs (commit `5a6b0c1df0921e503b75b2f6e4bdf335404c0989`, 2026-12-01) |
| DATADOG-SDK | Datadog browser SDK: `packages/js-core/src/transport/intakeSites.ts`, `endpointBuilder.ts`, `README.md` | https://github.com/DataDog/browser-sdk (commit `30cd7b7ddf529cd2b76ce8b639dc6926124b7b42`, v7.19.0; tags v1.0.0, v1.26.3, v2.18.0, v3.11.0, v4.50.1, v5.35.1, v6.33.0 for older hosts) |
| HAGEZI | HaGeZi DNS blocklists, `README.md`, `FAQ.md`, `sources.md` | https://github.com/hagezi/dns-blocklists (commit `f9bf8980be6fe075526733b9192e8a0bcd3b3800`) |
| BADBLOCK | BadBlock repository, `pages` branch and README | https://codeberg.org/celenity/BadBlock (commit `ab58b46ad48893c916f34f56d7b4f9ac254a0dbb`, 2026-10-04) |
| FEDORA-SPEC | Fedora's Firefox RPM spec, via a mirror of Fedora's spec files, `specs/firefox.spec` (Firefox 162.0-1) | https://github.com/major/fedora-rpm-specs (commit `f1b7811a`, 2026-12-06) |
| AZL-FIREFOX | Azure Linux's copy of Fedora's Firefox packaging (`firefox-mozconfig`, `firefox.sh.in`); not a pure mirror | https://github.com/microsoft/azurelinux, branch `4.0`, `specs/f/firefox/` (commit `db4b116c`, 2026-12-06) |
| OISD | oisd repository and the FAQ, setup and included-lists pages of oisd.nl | https://github.com/sjhgvr/oisd (commit `d56d75e8636c5449b7218c8d3fd7625513f22518`), https://oisd.nl (read 2026-12-07) |
| V2FLY | Community domain list, `data/netflix`, `data/google` (used only as a starting list of hostnames) | https://github.com/v2fly/domain-list-community (commit `3b638b5`, 2026-12-05) |

PG-SRC also covers `docs/desktop-browsers.md` and `docs/browser-extensions.md` (same commit).

### Read only through search-engine summaries ([search])

These pages could not be opened from the research environment. Facts taken from them are marked [search] where used.

| What | URL |
|---|---|
| Dashlane support, Hotspot Shield VPN | https://support.dashlane.com/hc/articles/360001158385 |
| Hotspot Shield, VPN for Linux | https://www.hotspotshield.com/vpn/vpn-for-linux/ |
| CDT, complaint to the FTC on Hotspot Shield VPN (7 August 2017) | https://cdt.org/insights/cdts-complaint-to-the-ftc-on-hotspot-shield-vpn/ |
| Mozilla support, DNS over HTTPS protection levels | https://support.mozilla.org/kb/dns-over-https |
| Fedora docs, Silverblue getting started (package layering) | https://docs.fedoraproject.org/en-US/fedora-silverblue/getting-started/ |
| CISA, Capacity Enhancement Guide: Securing Web Browsers and Defending Against Malvertising | https://www.cisa.gov/sites/default/files/2023-09/CISA%20CEG%20Securing%20Web%20Browsers%20And%20Defending%20Against%20Malvertising.pdf |
| NSA, Blocking Unnecessary Advertising Web Content | https://media.defense.gov/2019/Jul/16/2002158057/-1/-1/0/CSI-BLOCKING-UNNECESSARY-ADVERTISING-WEB-CONTENT.PDF |
| FBI IC3 public service announcements (December 2022, April 2025) | https://www.ic3.gov/PSA/2022/PSA221221 , https://www.ic3.gov/PSA/2025/PSA250424 |
| Fedora ostree SIG, moving the default Firefox to a Flatpak | https://gitlab.com/fedora/ostree/sig/-/issues/3 |
| Google Workspace, firewall and proxy settings (hostnames Google services use) | https://support.google.com/a/answer/16244319 |

## The project this repo was forked from

| ID | What | URL |
|---|---|---|
| UPSTREAM | celenity/ublock-origin-settings (Codeberg is its primary home) | https://codeberg.org/celenity/ublock-origin-settings (latest commit `cc16c2c`, 2025-10-09) |
| PHOENIX | Phoenix content-blocking page (same author) | https://codeberg.org/celenity/Phoenix/wiki/features-content-blocking (last updated 2026-11-13) |

## Not read yet

EFF: nothing relevant found. ANSSI: no guidance for browser users found. `support.mozilla.org`, `docs.fedoraproject.org` and `cyber.gouv.fr` could not be opened; Mozilla and Fedora facts come from their source repositories above.
