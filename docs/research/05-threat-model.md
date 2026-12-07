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
