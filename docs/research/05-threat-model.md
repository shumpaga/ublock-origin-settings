# 05. What "safest" can mean here

Question (2026-12-07): what do the sources recommend around uBlock Origin in hard mode with JavaScript off by default, what does uBlock not cover, what does Firefox already do, and can this setup be installed on a new Fedora Silverblue machine by policy instead of "Restore from file"?

Source IDs are defined in [`../sources.md`](../sources.md). Quotes are copied from local clones at the commits listed there. Sources marked **[search]** could not be opened from the research environment; what is stated from them comes from search-engine summaries and is less certain than the rest.

## 1. What the sources recommend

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

## 2. What the current config's own design implies

Observed, not recommended by any source read:

- JavaScript is off by default (`no-scripting: * true`) and on for a short list of sites.
- All third-party requests are blocked by default (hard mode), with per-site exceptions.
- Remote fonts are off by default.

## 3. What uBlock does not protect against, and what the sources pair it with

**Fingerprinting.** WIKI `Does-uBO-protect-against-fingerprinting?`:

> uBO blocks some things related to privace/security, but it doesn't aim to be a full replacement of anti-fingerprint tools, most of related issues/discussions/feature requests to implement such functionality have been declined over years, with a headline message: "that it should be handled by separate dedicated tools"

The same page names two exceptions, the scriptlets `spoof-css` and `prevent-canvas`.

**The extension itself is attack surface.** PG-SRC `docs/browser-extensions.md`:

> In general, we recommend keeping your browser extensions to a minimum to decrease your attack surface. They have privileged access within your browser, require you to trust the developer, can make you [stand out](https://en.wikipedia.org/wiki/Device_fingerprint#Browser_fingerprint), and [weaken](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/0ei-UCHNm34/m/lDaXwQhzBAAJ) site isolation.

> Additional filter lists can impact performance and [may increase attack surface](https://portswigger.net/research/ublock-i-exfiltrate-exploiting-ad-blockers-with-css).

ARKENFOX `4.1-Extensions` opens with the same advice ("We recommend keeping extensions to a minimum: they have privileged access within your browser, require you to trust the developer, can make you stand out, and weaken site isolation"; links omitted) and adds: "Web Extensions are detectable, and often uniquely fingerprintable, when they touch the DOM (and sometimes when they don't)".

**IP address.** ARKENFOX `4.1-Extensions`, on in-session cookie cleaners: "They do nothing for IP tracking" (link omitted). Nothing in uBlock hides the IP address (see `06-dns-vpn.md`).

**What they recommend alongside it** (Firefox settings, not uBlock):

| Protection | Source and quote |
|---|---|
| Enhanced Tracking Protection, Strict | PG-SRC `docs/desktop-browsers.md`: "Select **Strict** Enhanced Tracking Protection" and "This protects you by blocking social media trackers, fingerprinting scripts (note that this does not protect you from *all* fingerprinting), cryptominers, cross-site tracking cookies, and some other tracking content. ETP protects against many common threats, but it does not block all tracking avenues because it is designed to have minimal to no impact on site usability." |
| Total Cookie Protection | ARKENFOX-USERJS 2701: "enable ETP Strict Mode [FF86+]", "ETP Strict Mode enables Total Cookie Protection (TCP)", `user_pref("browser.contentblocking.category", "strict");`. Same entry: "Adding site exceptions disables all ETP protections for that site and increases the risk of cross-site state tracking". |
| Fingerprinting protection | ARKENFOX-USERJS, note on `privacy.fingerprintingProtection.pbmode`: "In FF119+, FPP for all modes (7016) is enabled with ETP Strict (2701)". |
| HTTPS-Only Mode | PG-SRC `docs/desktop-browsers.md`: "Select **Enable HTTPS-Only Mode in all windows**". ARKENFOX-USERJS: `user_pref("dom.security.https_only_mode", true); // [FF76+]`. |
| Containers | ARKENFOX `4.1-Extensions`, Multi-Account Containers: "While third parties are already partitioned with Total Cookie Protection (dFPI), leveraging containers can provide additonal benefits" (link omitted). ARKENFOX-USERJS: `user_pref("privacy.userContext.enabled", true);`. |
| Stronger anti-fingerprinting | PG-SRC `docs/desktop-browsers.md`: "Arkenfox only aims to thwart basic or naive tracking scripts through canvas randomization and Firefox's built-in fingerprint resistance configuration settings. It does not aim to make your browser blend in with a large crowd of other Arkenfox users in the same way Mullvad Browser or Tor Browser do, which is the only way to thwart advanced fingerprint tracking scripts." |

First-party tracking (a site tracking you with its own scripts and cookies) was not found discussed in the pages read from these three sources.

## 4. IDN homograph attacks: what Firefox does natively

**Default behaviour.** Firefox decides per label whether to show Unicode or Punycode. FF-SRC `netwerk/dns/nsIDNService.h`, comment on `IsLabelSafe`:

> Determine whether a label is considered safe to display to the user according to the algorithm defined in UTR 39.
> ...
> For the other profiles, returns false for labels containing any of the following:
> Characters in scripts other than the "recommended scripts" and "aspirational scripts" ...
> Illegal combinations of scripts (@see illegalScriptCombo)
> Numbers from more than one different numbering system
> Sequences of the same non-spacing mark

FF-SRC `netwerk/dns/nsIDNService.cpp`, `IsLabelSafe`, has checks the header does not list: a character blocklist (`isOnlySafeChars(aLabel, mIDNBlocklist)`), and "Check if all the cyrillic letters in the label are confusables" (the same for Thai, and a digit-lookalike check).

**The preference.** FF-SRC `modules/libpref/init/StaticPrefList.yaml`:

> # Treat all Unicode labels as confusable/unsafe so that they show up
> # as Punycode in the UI.
> - name: network.IDN_show_punycode
>   type: RelaxedAtomicBool
>   value: false

`IsLabelSafe` starts with `if (StaticPrefs::network_IDN_show_punycode()) { return false; }`. So the default is `false`; set to `true`, every non-ASCII label is displayed as `xn--…`.

**Arkenfox** sets it. ARKENFOX-USERJS 2619:

> use Punycode in Internationalized Domain Names to eliminate possible spoofing
> [SETUP-WEB] Might be undesirable for non-latin alphabet users since legitimate IDN's are also punycoded

`user_pref("network.IDN_show_punycode", true);`

**Consequence for the `xn--` filters.** Both Firefox mechanisms change what is *displayed*; nothing in the code read blocks the request. A uBlock filter on `xn--` hostnames blocks the request. They are different controls and do not replace each other.

## 5. Fedora Silverblue: which Firefox, where the profile is, where policies go

**Which Firefox is preinstalled.** SILVERBLUE-DOCS `modules/ROOT/pages/faq.adoc` (docs repository last changed 2026-01-09):

> Firefox is included in the OS image for now (see https://github.com/fedora-silverblue/issue-tracker/issues/288[issue#288] for progress on moving to Flatpak by default).

> An alternative solution is to install https://flathub.org/apps/details/org.mozilla.firefox[Firefox from Flathub].

So per Fedora's own documentation the preinstalled Firefox is part of the image (RPM), not a Flatpak. [search] No approved Fedora 44 or 45 change moving it to a Flatpak was found; the tracking issue now lives at `gitlab.com/fedora/ostree/sig` issue 3 and is described as archived. Not verified against the package list of the current release.

**Is `/etc` writable.** SILVERBLUE-DOCS `technical-information.adoc`:

> On {variant-name}, the root filesystem (`/`) is mounted read-only.
> The `/usr` directory and everything below it is read-only.

> The `/etc` and `/var` directories are respectively used to store configuration files and runtime state and are thus writable.

**policies.json, RPM Firefox.** POLICY-TEMPLATES `docs/index.md`:

> On Linux, the file goes into `firefox/distribution`, where `firefox` is the installation directory for firefox, which varies by distribution or you can specify system-wide policy by placing the file in `/etc/firefox/policies`.

FF-SRC `toolkit/components/enterprisepolicies/EnterprisePoliciesParent.sys.mjs` looks first for `<SysConfD>/policies/policies.json` when built with system policies; `SysConfD` is `/etc/<app name>` (`xpcom/io/SpecialSystemDirectory.cpp`). The installation directory is under read-only `/usr` on Silverblue, so `/etc/firefox/policies/policies.json` is the usable location.

**policies.json, Flatpak Firefox.** The sandboxed Firefox does not use the host's `/etc/firefox`. FF-SRC `xpcom/io/SpecialSystemDirectory.cpp`: `if (sysConfigDir.IsEmpty() && mozilla::widget::IsRunningUnderFlatpak()) { sysConfigDir.Assign(nsLiteralCString("/app/etc")); }`. FF-SRC `browser/installer/linux/app/flatpak/metadata.in` declares `[Extension ${FLATPAK_NAME}.systemconfig]` with `directory=etc/${FLATPAK_BASENAME}` and `no-autodownload=true`. FLATPAK-DOCS `docs/extension.rst`:

> Now the required policy files for Firefox ``pref`` and ``policies.json`` can be placed in ``/var/lib/flatpak/extension/org.mozilla.firefox.systemconfig/x86_64/stable/defaults/pref`` and ``/var/lib/flatpak/extension/org.mozilla.firefox.systemconfig/x86_64/stable/policies/policies.json`` (or in ``$XDG_DATA_HOME/flatpak/extension/...``) respectively on host.

`/var` is writable on Silverblue (quote above). This describes Mozilla's own Flatpak build; whether Fedora's Flatpak build of Firefox has the same extension point was not checked.

**Profile location.**

| Firefox | Profile directory | Source |
|---|---|---|
| RPM (in the image or layered) | `~/.mozilla/firefox/` if that directory already exists; otherwise `$XDG_CONFIG_HOME/mozilla/firefox/` (default `~/.config/mozilla/firefox/`) | FF-SRC `toolkit/xre/nsXREDirProvider.cpp`, `GetLegacyOrXDGHomePath`: the legacy directory is used when `LegacyHomeExists` or `MOZ_LEGACY_HOME` is `1` (environment or build time); otherwise `GetLegacyOrXDGConfigHome`: "Check if XDG_CONFIG_HOME is here and use it or default to ${aHomeDir}/.config" |
| Flatpak | `~/.var/app/org.mozilla.firefox/.mozilla/firefox/` (legacy), or `~/.var/app/org.mozilla.firefox/config/mozilla/firefox/` by the same rule | FF-SRC `python/mozbuild/mozbuild/repackaging/flatpak.py`: `"--persist=.mozilla"`. FLATPAK-DOCS `docs/sandbox-permissions.rst`: "A ``--persist=.foo`` bind mounts ``~/.foo`` `inside the sandbox` to ``~/.var/app/$FLATPAK_ID/.foo`` on host". FLATPAK-DOCS `docs/conventions.rst`: `XDG_CONFIG_HOME` is `~/.var/app/<app-id>/config` |

FF-SRC is the development tree (164.0a1). Which released Firefox version first used the XDG location, and whether Fedora's RPM is built with `MOZ_LEGACY_HOME`, were not determined. `about:profiles` shows the directory actually in use.

## 6. Can uBlock be installed and configured by policy?

Yes, both. This is an alternative to "Restore from file" on a new machine.

**Installing.** POLICY-TEMPLATES `docs/index.md`, `ExtensionSettings`: `normal_installed`: "Automatically installs the extension but allows it to be disabled by the user." `force_installed`: "Automatically installs the extension and prevents it from being removed by the user." Both require an `install_url`; the page gives `https://addons.mozilla.org/firefox/downloads/latest/ADDON_ID/latest.xpi` and names `uBlock0@raymondhill.net` as an example ID.

**Configuring.** MDN-MANAGED: "For Firefox, you need to create a JSON manifest (native manifest) file in a specific format and location or use the `3rdparty` enterprise policy" (links omitted) and "Items in `managed` storage are set by the domain administrator or other native applications installed on the user's computer and are read-only for the extension." POLICY-TEMPLATES `docs/index.md`, `3rdparty`, uses uBlock as its own example:

```
{
  "policies": {
    "3rdparty": {
      "Extensions": {
        "uBlock0@raymondhill.net": {
          "adminSettings": {
            "selectedFilterLists": [
              "ublock-privacy",
              "ublock-badware",
              "ublock-filters",
              "user-filters"
            ]
          }
        }
      }
    }
  }
}
```

The alternative without `policies.json` is a managed-storage manifest. MDN-NATIVE gives `/usr/lib/mozilla/managed-storage/<name>.json`, `/usr/lib64/mozilla/managed-storage/<name>.json` (both under read-only `/usr` on Silverblue) or per-user `~/.mozilla/managed-storage/<name>.json`.

**What can be set.** The accepted keys are listed in SRC `platform/common/managed_storage.json`; behaviour is from WIKI `Deploying-uBlock-Origin:-configuration` and SRC `src/js/storage.js`.

| Part of this config | Policy key | Notes |
|---|---|---|
| Settings pane (user settings) | `userSettings`: list of `[name, value]` string pairs | WIKI: "Every valid entry gets used to overwrite the corresponding default user setting at launch time." |
| Advanced settings | `advancedSettings`: list of `[name, value]` string pairs | WIKI: "Every valid entry will get used to overwrite the corresponding default advanced setting and become read-only. The user will not be able to change it." |
| Filter lists (stock and imported) | `toOverwrite.filterLists` | WIKI: "each one is a token that identifies a list to enable by default." "For an external list not found in `assets.json`, the token is the URL of the filter list." "Use the token `user-filters` in your list of filter lists to enforce the filters in the _"My filters"_ pane." |
| My filters | `toOverwrite.filters` | WIKI: "an array of strings that represent all the lines making the text to use as the content of the" My filters pane |
| Trusted sites | `toOverwrite.trustedSiteDirectives` (replace) or `toAdd.trustedSiteDirectives` (append) | WIKI, on replace: "All directives will replace the local trusted-site rules, including the built-in ones." |
| Dynamic rules (My rules: firewall rules, URL rules, switches such as `no-scripting`) | Only through `adminSettings`, with the backup-file keys `dynamicFilteringString`, `urlFilteringString`, `hostnameSwitchesString` | SRC `src/js/storage.js:1455-1468` (`restoreAdminSettings`). No `toOverwrite` key exists for them. |

**`adminSettings` caveats.**

- It is deprecated. WIKI `Deploying-uBlock-Origin` puts it under "Deprecated approach -- avoid if you can" and says of the newer keys: "This is the recommended way to pre-configure uBO."
- It is not a one-time import. WIKI: "At launch time, uBO will look for a setting named `adminSettings`, and if it exists, it will parse, extract and overwrite a user's settings with the administrator-assigned ones." SRC `src/js/start.js:301` calls `restoreAdminSettings()` in the start sequence, with no first-run condition. A rule saved from the popup or dashboard is therefore replaced by the policy's version at the next browser start, for every key present in the policy. `toOverwrite` is applied in the same function.
- A backup file cannot be pasted in unchanged. `restoreAdminSettings` reads `userSettings`, `selectedFilterLists`, `whitelist` / `netWhitelist`, the three rule strings and `userFilters`. It does not read `hiddenSettings` (advanced settings need the separate `advancedSettings` key). It accepts `userFilters` only as a string (`typeof data.userFilters === 'string'`, `storage.js:1477`), while "Backup to file" writes an array (`userFilters: userFilters.content.split('\n')`, SRC `src/js/messaging.js:939`).
- MDN-MANAGED: "In Firefox, a browser restart is required to load changes to the JSON manifest or policy into managed storage."

Not tested: no Firefox was run with such a policy.

## 7. "Block Outsider Intrusion into LAN" and the router admin page

UASSETS `filters/lan-block.txt`, header: "Prevents public internet sites from digging into your local LAN files."

Where the `ipaddress` option is supported, the list's main rule is (inside `!#if cap_ipaddress`):

```
*$strict3p,ipaddress=lan,domain=~localhost|~127.0.0.1|~[::1]|~0.0.0.0|~[::]|~local
```

followed, for all browsers, by rules of the form `||<name>^$3p,domain=~localhost|~127.0.0.1|~[::1]|~0.0.0.0|~[::]|~local` for `0.0.0.0`, `[::]`, the suffixes `internal`, `local` and `home.arpa`, and a list of named router and local-service hostnames (for example `fritz.box`, `routerlogin.net`, `pi.hole`), then exceptions for specific sites.

Syntax, from WIKI `Static-filter-syntax`:

- `ipaddress`: "The purpose is to block according to the IP address of a network request." "Firefox-based browsers: full support." The value `lan` matches "IP addresses reserved for private networks" (link omitted).
- `strict3p`: "a network request qualifies as 3rd-party as soon as the context and the request _hostnames_ are different."

So the main rule blocks a request only when the page making it has a different hostname from the request's, and the page is not itself one of the excluded local names. Opening the router's admin page through a public dynamic-DNS hostname:

- The page and its own resources share one hostname, so they are not `strict3p` and the rule does not match them. This holds whether that hostname resolves to the public address or, inside the home network, to a private one.
- A dynamic-DNS hostname is matched by the named rules only if it is, or ends in, one of the listed names.
- The list would block that page's requests to a *different* hostname that resolves to a private address, or to a bare private IP address, because those are `strict3p` and `ipaddress=lan`.

This is reasoned from the filter syntax and was not tested against a router.

## 8. Named guidance on content blocking or disabling JavaScript

All of the following are **[search]**; none of these documents could be opened.

- **CISA**, *Capacity Enhancement Guide: Securing Web Browsers and Defending Against Malvertising* (federal and non-federal versions): lists as actions to standardize and secure web browsers, deploy advertisement blocking software, and isolate browsers from operating systems; also names protective DNS.
- **NSA**, *Blocking Unnecessary Advertising Web Content* (the PDF's URL is dated July 2019; one summary says 2018): recommends blocking potentially malicious internet advertisements and notes that browser extensions can block such content.
- **FBI**, IC3 public service announcement of December 2022, *Cyber Criminals Impersonating Brands Using Search Engine Advertisement Services to Defraud Users*: advises using an ad blocking extension when performing internet searches. Repeated in alert I-042425-PSA (April 2025).
- **ANSSI**: none found. The one ANSSI guide found (*Recommandations pour la mise en œuvre d'un site web : maîtriser les standards de sécurité côté navigateur*, 2021) is addressed to website developers, not to browser users.
- **NIST, EFF, Mozilla**: none found on disabling JavaScript by default or on content blocking as a security control. For EFF this means one search returned nothing, not that no such guidance exists.

No named guidance recommending JavaScript off by default was found. The nearest sourced statement is PG-SRC `docs/desktop-browsers.md`, about a Brave setting: "This option disables JavaScript, which will break a lot of sites. To fix them, you can set exceptions on a per-site basis".

## Not known

- Whether the current Fedora release still ships Firefox as an RPM in the Silverblue image: Fedora's docs say so, but they were last changed in January 2026 and the release's package list was not read.
- Whether Fedora's RPM uses `~/.mozilla` or the XDG directory for a new profile, and from which Firefox version.
- Whether Fedora's own Flatpak build of Firefox reads the `org.mozilla.firefox.systemconfig` extension.
- Whether a policy-based install of this exact config works end to end: not tested.
- The exact wording of the CISA, NSA and FBI documents.
- `support.mozilla.org`, `docs.fedoraproject.org`, `www.eff.org` and `cyber.gouv.fr` were still not reachable; Mozilla and Fedora facts above come from their source repositories instead.

## 9. In-depth re-verification (2026-12-07, second pass)

Every file cited above was reopened by an independent reviewer. No quote was found to be invented; the corrections and additions below take precedence over sections 1 to 8 where they differ. Additional sources: FEDORA-SPEC, AZL-FIREFOX (see `../sources.md`). Line numbers for uBlock refer to the 1.77.4 release unless stated. Nothing here was tested in a running Firefox.

### 9.1 Corrections to sections 1 to 8

**A1. §6, `adminSettings` caveats, second bullet: "A rule saved from the popup or dashboard is therefore replaced by the policy's version at the next browser start".**
Incomplete in a way that matters. uBlock does not read managed storage directly at start-up; it reads a copy cached at the previous start. `platform/common/vapi-background.js:1445-1448` (1.77.4):
> Use a cached version of admin settings, such that there is no blocking call on `storage.managed`. The side effect is that any changes to admin settings will require an extra extension restart to take effect.

Only the first start with no cache reads `storage.managed` directly (lines 1468-1470). So a *changed* policy takes effect at the second start after the change. The note's MDN quote ("a browser restart is required") understates this by one restart.

**A2. §6 table, row "Advanced settings": "become read-only. The user will not be able to change it."** (wiki quote is exact, `Deploying-uBlock-Origin:-configuration.md:35`.)
The code has a bug that weakens this. `src/js/storage.js:284-289` (1.77.4; line 290 at `97914bd`):
for ( const key in hsDefault ) {
    ...
    if ( Object.hasOwn(hsAdmin, name) ) { continue; }
    ...
    this.hiddenSettings[key] = hs[key];
`name` is not defined in that scope (the loop variable is `key`), so the "admin has precedence" guard never fires. A value for the same setting already in the profile's stored `hiddenSettings` (saved before the policy existed) overrides the policy value at load. The dashboard guard does work (`storage.js:333`). On a new empty profile there is no stored value, so the policy wins. Code reading only, not tested.

**A3. §6 table, row "Dynamic rules": "SRC `src/js/storage.js:1455-1468`".**
Correct for `97914bd`. In 1.77.4 it is `storage.js:1471-1484`. Likewise: `storage.js:1477` → `1493`; `start.js:301` → `348`; `messaging.js:939` → `1023`.

**A4. §6, third caveat: "`restoreAdminSettings` reads `userSettings`, `selectedFilterLists`, `whitelist` / `netWhitelist`, the three rule strings and `userFilters`."**
Missing one key: it also reads `assetsBootstrapLocation` (`storage.js:1415-1420`). Missing one type fact: the schema declares `adminSettings` as a string ("A valid JSON string compliant with uBO's backup format"), but the code accepts an object too (`storage.js:1398-1402`), which is why the policy-templates example with an object works.

**A5. §7: "followed, for all browsers, by rules … then exceptions for specific sites."**
The order is wrong and one exception block is missed. Five exceptions sit *inside* the `!#if cap_ipaddress` block right after the main rule (`lan-block.txt:16-24`, e.g. `@@||plex.direct^$domain=app.plex.tv`, `@@||inflightinternet.com^$1p`). The "EXCEPTIONS" section at the end only covers `127.0.0.1` / `localhost`. Also unsaid: the `!#if !cap_ipaddress` block (lines 26-53, regex rules) is the fallback Firefox does not use.

**A6. §7: `lan` matches "IP addresses reserved for private networks".**
Wiki quote is exact (`Static-filter-syntax.md:602`), but the code's set differs. `src/js/static-net-filtering.js:3259-3286` (1.77.4), `isLAN`:
- matches: `0.*`, `10.*`, `127.*`, `169.254.*`, `172.16-31.*`, `192.168.*`, `::`, `::1`, `::ffff:` mapped forms, and `fc00::/7` (`/^f[cd]\w{2}:/`);
- does **not** match IPv6 link-local `fe80::/10` (the non-Firefox regex at `lan-block.txt:35` does) or `100.64.0.0/10`.
So `lan` includes loopback and excludes IPv6 link-local. Confirmed in the engine (section B, §7).

**Not errors, but tighten:**
- §1 quotes "⭐ Setup your blocking mode"; the source line is "⭐ Setup your [blocking mode](…)" (link dropped, as the note does elsewhere). "NoScript: Redundant with uBlock Origin" joins two list lines (`4.1-Extensions.md:62-63`).
- §4 header quote: accurate with the elisions shown. It drops the first paragraph ("For the ASCII-only profile, returns false for all labels containing non-ASCII characters", `nsIDNService.h:50-51`), which describes something that no longer exists in the code (see B §4).
- §5 "`SysConfD` is `/etc/<app name>`": correct (`SpecialSystemDirectory.cpp:188-192`), but an environment override precedes it (lines 179-181) and the Flatpak fallback is `/app/etc` (184-186).

**Checked and exact:** WIKI fingerprinting page (line 1, including the typo "privace"; `spoof-css` line 21, `prevent-canvas` line 22); WIKI hard mode (24-25); WIKI Deploying (lines 12, 18, 20); WIKI configuration page (18, 35, 64, 68, 70, 93); PG `browser-extensions.md` (19, 23, 33, 51); PG `desktop-browsers.md` (179, 181, 210, 237, 305); ARKENFOX-USERJS 2619 (529-536), 2701 (594-601), FPP note (709), 436, 475; ARKENFOX wiki (3, 11-14, 35, 73-76, 78, 94); POLICY-TEMPLATES (line 9, 3rdparty example 184-204, 3667-3669); MDN-MANAGED (9, 15, 42); MDN-NATIVE (432, 446, 460); SILVERBLUE-DOCS (faq 32, 35; technical-information 29-32); FLATPAK-DOCS (extension.rst 536-538, sandbox-permissions 211-212, conventions 377); FF `metadata.in:11-13`; `flatpak.py:107`; `StaticPrefList.yaml:15699-15703`; `nsIDNService.cpp:394-395, 398, 422`.


### 9.2 Additions

#### §4 (IDN)

**There is no "restriction profile" preference any more.** FF-SRC `modules/libpref/init/StaticPrefList.yaml` and `all.js` contain no `network.IDN.restriction_profile`, and `nsIDNService.cpp` contains neither "restriction" nor "whitelist". The header comment still mentions an "ASCII-only profile", but no code implements it. The IDN preferences that exist:

| Preference | Default | Source |
|---|---|---|
| `network.IDN_show_punycode` | `false` | `StaticPrefList.yaml:15699-15703` |
| `network.idn.punycode_cyrillic_confusables` | `true` | `StaticPrefList.yaml:17065-17070`: "When true, if all the cyrillic characters in a label are latin confusables and on a non-cyrillic domain the label will be displayed as punycode." |
| `network.idn.allowed_limited_use_scripts` | `"Bali, Cans, Java, Nko"` | `StaticPrefList.yaml:17058-17062` |

**What is shown as Punycode by default** (`nsIDNService.cpp`, `IsLabelSafe`, lines 392-660):

- a character on the blocklist (398);
- a restricted identifier character (440-453);
- mixed scripts other than Latin+Han+Hiragana+Katakana, Latin+Han+Bopomofo, Latin+Han+Hangul (457-463, table 686-701). Latin+Cyrillic and Latin+Greek fail;
- a label whose Cyrillic letters are *all* in a 28-letter Latin-lookalike set (181-216), unless the TLD is one of `bg by kz pyc ru su ua uz` (86-91) or itself contains Cyrillic (331-335, 347-359); the same for Thai outside `.th` (427-428);
- a label made only of digits and digit lookalikes (418-421);
- `þ` / `ð` outside `.is` / `.fo`, `ə` outside `.az`, `·` outside `.cat` (529-545), and several CJK and combining-mark cases.

Arkenfox's test domain `xn--80ak6aa92e.com` (all-Cyrillic "apple", ARKENFOX-USERJS 2619) falls under the Cyrillic rule and is shown as Punycode by default.

**What is still shown as Unicode by default** (reasoned from the same function; not tested in a browser):

- a single-script **Latin** label with diacritics or other allowed Latin letters, for example an `í` in place of `i`. No check compares a Latin label to an ASCII name;
- an all-Cyrillic lookalike under `.ru`, `.ua`, `.bg`, `.by`, `.kz`, `.su`, `.uz`;
- an all-Cyrillic label with at least one Cyrillic letter outside the lookalike set (331-335: one such letter sets the status to `Ignore`);
- whole-script lookalikes in scripts with no dedicated check (Greek, Armenian, and others): only Cyrillic and Thai have one.

**What the `xn--` block filter adds.** Beyond blocking instead of displaying: it covers the four cases above, which Firefox displays as Unicode by default. `network.IDN_show_punycode = true` also covers them (display only). The cost is the same in both: every legitimate IDN is affected.

#### §5 (Silverblue)

**Is Firefox an RPM in the current image: still not confirmed from a package list.** The manifests live at `gitlab.com/fedora/ostree`, `pagure.io` and `quay.io`, none reachable. The newest manifest readable is a personal fork at Fedora 41 (2024-12-27): `common-packages.yaml:66` lists `- firefox`. Supporting evidence that an RPM Firefox is still maintained for the newest Firefox: FEDORA-SPEC, changelog `* Fri Dec 04 2026 … 162.0-1`. This does not prove the Fedora 45 Silverblue image contains it. Check on the machine: `rpm -q firefox`.

**Profile directory: the XDG move is in released Firefox since 147.** FF-SRC tags: `toolkit/xre/nsXREDirProvider.cpp` at `FIREFOX_146_0_RELEASE` contains neither `MOZ_LEGACY_HOME` nor `XDG_CONFIG_HOME`; at `FIREFOX_147_0_RELEASE` it does. The `release` branch is 162.0.

The legacy test is specific. `nsXREDirProvider.cpp:1377-1429`, `LegacyHomeExists`: "(1) $HOME/.<gAppData->vendor>/<gAppData->appName>", i.e. `~/.mozilla/firefox`. If it exists, or `MOZ_LEGACY_HOME=1` is in the environment (1329-1336), the legacy directory is used (1506-1515). Otherwise `$XDG_CONFIG_HOME` or `~/.config` (1483-1490).

**Fedora does not force the legacy location.**
- `toolkit/moz.configure:4423-4428`: `MOZ_LEGACY_HOME` is defined at build time only when `--with-user-appdir` is given explicitly or starts with a dot; the Linux default is `"mozilla"` (4400-4406).
- FEDORA-SPEC (162.0-1) has no `--with-user-appdir`, no `MOZ_LEGACY_HOME`, no `--disable-system-policies`. AZL-FIREFOX `firefox-mozconfig` (22 lines) has none either.
- AZL-FIREFOX `firefox.sh.in:65-68`: `if [ -d "$HOME/.mozilla" ]; then MOZ_CONFIG_DIR="$HOME/.mozilla" else MOZ_CONFIG_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/mozilla"`.
- FEDORA-SPEC changelog: "147.0.1-5 - Clean up firefox launch script and fix .mozilla location for mzbz#259356 / rhbz#2431665" and "149.0-6 - Fixed rhbz#2449217 - Firefox launch script does not use XDG_CONFIG_HOME for extensions."

So on a new machine with no `~/.mozilla/firefox`, Fedora's RPM Firefox (147 or later) creates the profile under `~/.config/mozilla/firefox/`. If `~/.mozilla/firefox` is copied over from the old machine first, that is used instead.

**`/etc/firefox/policies/policies.json` is read by Fedora's RPM.**
- System policies are on unless disabled: `toolkit/moz.configure:4521-4526`, option `--disable-system-policies`, help "Disable reading policies from Windows registry, macOS's file system attributes, and /etc/firefox". Fedora's spec and mozconfig do not pass it.
- `EnterprisePoliciesParent.sys.mjs:767-774`: on Linux with `MOZ_SYSTEM_POLICIES`, if `<SysConfD>/policies/policies.json` exists it is returned, and the `distribution/policies.json` in the installation directory is then not read at all (776-787 is only reached otherwise). The two files are not merged.
- FEDORA-SPEC: `mkdir -p %{buildroot}/%{_sysconfdir}/%{name}/pref` and `%dir %{_sysconfdir}/%{name}`: the package owns `/etc/firefox`.

**Fedora's own Flatpak of Firefox is built from the same spec** (FEDORA-SPEC has `%if 0%{?flatpak}` branches). Whether its Flatpak manifest declares the `org.mozilla.firefox.systemconfig` extension point is in a different repository (`src.fedoraproject.org/flatpaks/firefox`), not reachable.

**Mozilla's Flatpak sets no `MOZ_LEGACY_HOME`** (`flatpak.py:107-109` passes only `--persist=.mozilla`, `DICPATH` and `MOZ_DBUS_APP_NAME`). By the rule above, a first run with no `~/.var/app/org.mozilla.firefox/.mozilla/firefox` would use `~/.var/app/org.mozilla.firefox/config/mozilla/firefox/`. Reasoned, not tested.

#### §6 (uBlock by policy) — replaces the "What can be set" table and caveats

**Start sequence** (1.77.4 `src/js/start.js:343-389`; same functions at SRC `97914bd`):

1. `restoreAdminSettings()` (348): reads `adminSettings` and `toOverwrite`, writes the result into uBlock's local storage (`storage.js:1486-1488`), and rewrites "My filters" if different (1490-1505).
2. `loadHiddenSettings()` (351): reads `advancedSettings`, `disableDashboard`, `disabledPopupPanelParts`.
3. `toAdd` is read (355) and appended to the trusted sites in memory (155-171).
4. Rules, switches and trusted sites are read from local storage (364-371): this is where step 1's values come into force.
5. `loadSelectedFilterLists()` and `loadUserSettings()` (374-380); the latter applies the `userSettings` key.

No step has a first-run condition. All managed values pass through a one-start-old cache (`platform/common/vapi-background.js:1445-1448`: "any changes to admin settings will require an extra extension restart to take effect"); only the first start, with no cache, reads the policy directly.

| Key (all seven in `platform/common/managed_storage.json`) | What it can set | Applied | Does a change made in the UI survive a restart? | Code |
|---|---|---|---|---|
| `userSettings` (list of `[name, value]` string pairs) | Only names in `userSettingsDefault` (`background.js:103-130`): Settings-pane options, `importedLists`, `externalLists`, `advancedUserEnabled`, … Not the per-site switches: `noScripting`, `noRemoteFonts` etc. are not in that list | every start | No. The policy value replaces both stored value and default: `usUser[name] = usDefault[name] = value` | `storage.js:168-194` |
| `advancedSettings` (same form) | Any advanced setting | every start | Cannot be changed in the dashboard (`storage.js:333`). A value stored before the policy existed can still win at load (bug at `storage.js:286`, `name` instead of `key`) | `storage.js:227-291` |
| `disableDashboard`, `disabledPopupPanelParts` | Hide the dashboard / parts of the popup | every start | n/a | `storage.js:259-276` |
| `toOverwrite.filterLists` | Selected lists; entries that look like URLs also become the imported lists | every start, only if the array is non-empty | No | `storage.js:1436-1450` |
| `toOverwrite.trustedSiteDirectives` | Whole trusted-sites list, and the built-in defaults | every start, only if non-empty | No | `storage.js:1456-1462` |
| `toOverwrite.filters` | Whole "My filters" text | every start, **also if the array is empty** (an empty array erases "My filters") | No | `storage.js:1491-1505` |
| `toAdd.trustedSiteDirectives` | Extra trusted sites, appended | every start, in memory | The user's own entries survive; a policy entry the user removes comes back | `start.js:155-171` |
| `adminSettings` (deprecated; JSON string or object) | `userSettings` (object), `selectedFilterLists`, `whitelist` or `netWhitelist`, `dynamicFilteringString`, `urlFilteringString`, `hostnameSwitchesString`, `userFilters` (string), `assetsBootstrapLocation` | every start, for each key present | No, for each key present; absent keys are left alone | `storage.js:1386-1506` |

Where both exist, `toOverwrite` wins over `adminSettings` for lists, trusted sites and My filters (`if … else if` at 1436-1454, 1456-1469, 1491-1495).

**Dynamic rules and switches: no supported key.** The schema has no property for them; `toOverwrite` has only `filters`, `filterLists`, `trustedSiteDirectives`. The `userSettings` key cannot reach them because the "default behaviour" checkboxes are derived from the switches (`ublock.js:71-75`), not stored as user settings. The only carrier is `adminSettings`, which WIKI `Deploying-uBlock-Origin` (line 18) files under "Deprecated approach -- avoid if you can".

**Turning a "Back up to file" JSON into an `adminSettings` value.** The backup is written at `messaging.js:1008-1024`.

| Backup field | Backup type | `adminSettings` | Change needed |
|---|---|---|---|
| `timeStamp`, `version` | number, string | not read | none (may be deleted) |
| `userSettings` | object, modified settings only; contains `importedLists` (array) and `externalLists` (string) | read as an object (`storage.js:1422-1431`) | none |
| `selectedFilterLists` | array | read as an array (1451-1453) | none |
| `hiddenSettings` | object | **not read** | move each entry to the separate `advancedSettings` key as `["name", "value"]`, value as a string |
| `whitelist` | array | read as an array (1463-1465); `netWhitelist` as a newline string also accepted (1466-1468) | none |
| `dynamicFilteringString`, `urlFilteringString`, `hostnameSwitchesString` | strings | read as strings (1471-1484) | none |
| `userFilters` | **array** of lines (`messaging.js:1023`) | read only if a **string** (`storage.js:1493`); an array is silently ignored | join the lines with `\n` |

**Minimal `policies.json`: install uBlock from AMO, set the lists and trusted sites with supported keys only.** Put it at `/etc/firefox/policies/policies.json` (RPM Firefox).

    {
      "policies": {
        "ExtensionSettings": {
          "uBlock0@raymondhill.net": {
            "installation_mode": "normal_installed",
            "install_url": "https://addons.mozilla.org/firefox/downloads/latest/uBlock0@raymondhill.net/latest.xpi",
            "private_browsing": true
          }
        },
        "3rdparty": {
          "Extensions": {
            "uBlock0@raymondhill.net": {
              "toOverwrite": {
                "filterLists": [
                  "user-filters",
                  "ublock-filters",
                  "ublock-badware",
                  "ublock-privacy",
                  "https://example.org/an-imported-list.txt"
                ],
                "trustedSiteDirectives": [
                  "chrome-extension-scheme",
                  "moz-extension-scheme",
                  "example.com"
                ]
              }
            }
          }
        }
      }
    }

- `filterLists`: paste the backup's `selectedFilterLists` array unchanged; URL entries become the imported lists (`storage.js:1440-1448`).
- `trustedSiteDirectives`: paste the backup's `whitelist` array unchanged. It replaces the built-in entries too (`chrome-extension-scheme`, `moz-extension-scheme`, `background.js:173-176`), so keep them.
- `private_browsing` needs Firefox 136 (POLICY-TEMPLATES `docs/index.md:3677`). `install_url` with the extension ID is the form the page recommends (3669).
- With this file both lists are reset at every start. To add trusted sites without resetting, use `"toAdd": { "trustedSiteDirectives": [...] }` instead.
- Not tested in a browser.

**Installing by policy and configuring by "Restore from file" do not conflict**: a file with only the `ExtensionSettings` block puts no uBlock key in managed storage, so nothing is re-applied at start.

#### §7 (LAN list)

**Checked in the engine** (ENGINE 0.1.30, which does model `ipaddress=`; the IP address has to be set on the filtering context by hand, since the package's `matchRequest({originURL, url, type})` has no IP field). Main rule alone, then the whole list with the `cap_ipaddress` branch selected: same results.

| Page | Request | Request IP | Blocked? |
|---|---|---|---|
| `router.example.org` | same hostname | 192.168.1.1 | no |
| `router.example.org` | `api.router.example.org` (subdomain, same site) | 192.168.1.1 | **yes** |
| `www.example.org` | `lan.example.org` (sibling, same site) | 10.0.0.5 | **yes** |
| `www.example.com` | `myhome.dyndns.org` | 192.168.1.1 | yes |
| `www.example.com` | `myhome.dyndns.org` | public, or not known | no |
| `www.example.com` | `http://192.168.1.1/` (IP in the URL) | taken from the URL | yes |
| `http://192.168.1.1/` | `http://192.168.1.2/` | 192.168.1.2 | **yes** (a page on a LAN IP is not in the excluded list) |
| `localhost` or `nas.local` | `http://192.168.1.2/` | 192.168.1.2 | no (excluded by `domain=~localhost…|~local`) |
| `www.example.com` | any host | 127.0.0.1 | yes (`lan` includes loopback) |
| `www.example.com` | any host | fd12:3456::1 | yes |
| `www.example.com` | any host | fe80::1, or 100.64.0.1 | **no** |
| top-level navigation to `myhome.dyndns.org` | itself | 192.168.1.1 | no |
| `www.example.com` | `http://fritz.box/` | not known | yes, by the named rule `||fritz.box^$3p,…` |

So the router page behind a dynamic-DNS name works as long as page and resources share one hostname; a router UI split over two hostnames, or over two LAN IP addresses, is blocked.

**What it adds to hard mode.** `strict3p` counts a different hostname of the same site as third-party (WIKI `Static-filter-syntax` table, lines 785-788: `www.example.org` → `subdomain.example.org`: `3p` no, `strict3p` yes). Hard mode's `* * 3p block` does not block that request, so a public site reaching a LAN address through its own subdomain is stopped by this list and not by hard mode.

**When the main rule cannot work.** It needs the request's IP address (`static-net-filtering.js:3223-3224`: `if ( ipaddr === '' ) { return false; }`). uBlock resolves hostnames itself on Firefox, but skips that when the request goes through a proxy that does the DNS (`platform/firefox/vapi-background-ext.js:39-40`, `skipDNS`: `proxyInfo.proxyDNS` or a proxy type starting with `h`; line 187), and when the advanced setting `dnsResolveEnabled` is `false` (264-265). Then only the named-hostname rules and IPs written in the URL still match.

#### a new section, "Restoring on a new machine"

**"Restore from file" wipes first.** `messaging.js:1056-1065`: `io.rmrf()`, then `cacheStorage.clear()` and `vAPI.storage.clear()`; then it writes the file's contents and restarts the extension (1119). The backup holds no filter-list contents (fields at `messaging.js:1011-1024`), so every list, including imported ones, is downloaded again. Not tested: how long static filtering is incomplete after the restart.

**What the file must contain to be accepted** (`src/js/settings.js:50-68`): `userSettings` as an object; `whitelist` as an array or `netWhitelist` as a string; `selectedFilterLists` as an array. `version` must be a string: the restore code calls `intFromVersion(userData.version)` (`messaging.js:1046`), which does `s.match(…)` (`vapi-background.js:60-61`) and throws on a missing value. A version at or below 1.31.3.11 gets `no-csp-reports: * true` appended to the switches (1044-1049). `userFilters` may be an array or a string (1111-1113).

**Where uBlock keeps its data.** Settings and rules are in `storage.local`, which Firefox stores in an IndexedDB database named `webExtensions-storage-local` (FF-SRC `toolkit/components/extensions/ExtensionStorageIDB.sys.mjs:27`) inside the profile. Copying the whole profile carries it; the backup file is the supported route.

**Firefox Sync does not carry the configuration automatically.** WIKI `Cloud-storage`: "uBO does not support auto-sync" (line 37); "you must expressly ask uBO to export to/import from cloud storage" (33); "One dashboard pane equals one dedicated cloud storage entry" (39); "please do not use cloud storage to replace uBO's backup feature" (45).


### 9.3 Still unverified, and why

- **Firefox is an RPM in the current (Fedora 44/45) Silverblue image.** No current manifest reachable. Exact failures:
  - `git clone https://src.fedoraproject.org/rpms/firefox.git` → `CONNECT tunnel failed, response 403`
  - `git clone https://pagure.io/workstation-ostree-config.git` → same 403
  - `git clone https://gitlab.com/fedora/ostree/silverblue.git` → same 403
  - `curl https://quay.io/v2/` → no connection (HTTP code 000)
  - `github.com/fedora-silverblue/workstation-ostree-config`, `fedora-silverblue/silverblue`, `fedora-flatpaks/firefox`, `flathub/org.mozilla.firefox` → `could not read Username` (do not exist or are private)
  - GitHub REST/GraphQL for `fedora-silverblue/issue-tracker` issue 288 → 403 "GitHub access to this repository is not enabled for this session"
  - One web search found no Fedora 45 change moving Firefox to a Flatpak, and still describes the tracking issue (`gitlab.com/fedora/ostree/sig` issue 3) as archived. [search] only.
- **Fedora's `firefox.sh.in` and `firefox-mozconfig` at 162.0.** Read only in Azure Linux's copy at 161.0, which is not a pure mirror. The spec itself (162.0-1) was read from the lookaside mirror and agrees.
- **Fedora's Flatpak of Firefox and the `systemconfig` extension point**: manifest repository unreachable (403 above).
- **Per-user managed-storage manifest under XDG**: MDN-NATIVE still gives `~/.mozilla/managed-storage/<name>.json` (line 460). I did not read the code that locates it, so whether a Firefox using `~/.config/mozilla` looks there is unknown.
- **All uBlock policy behaviour, the `storage.js:286` bug, the cache delay, and the `policies.json` example**: code reading only; no Firefox was run.
- **IDN display cases**: reasoned from `IsLabelSafe`; no browser test. I did not check which individual Latin lookalike characters carry "restricted" identifier status.
- **CISA, NSA, FBI texts** stay [search]. WebFetch: `getaddrinfo ENOTFOUND` for `www.ic3.gov`, `www.cisa.gov`, `media.defense.gov`; these hosts have to be allowed in the session's network settings. One search summary gives the FBI bullet as "Use an ad blocking extension when performing internet searches."
- **uBlock's `storage.local` location on disk** (`<profile>/storage/default/moz-extension+++<uuid>/idb/`): I confirmed only the database name; the directory layout is from memory, so I left it out of section B.
