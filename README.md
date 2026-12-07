# uBlock Origin settings: Firefox desktop, hard mode

A complete uBlock Origin configuration kept as text files, with the evidence behind each choice, and a generated backup file that restores it on a new computer in a few minutes.

- **Browser:** Firefox on desktop (written for Fedora Silverblue; nothing in the config is specific to it).
- **Mode:** uBlock's [hard mode](https://github.com/gorhill/uBlock/wiki/Blocking-mode:-hard-mode): every third-party request is blocked by default, and JavaScript, remote fonts and CSP reports are off by default. Sites you use are opened up one by one, as narrowly as possible.
- **Checked against uBlock itself:** every rule and filter is run through uBlock Origin's own filtering engine by `scripts/check.mjs`.

This repository started as a fork of [celenity's uBlock Origin guide](https://codeberg.org/celenity/ublock-origin-settings). The configuration here differs from that guide in several places; each difference is explained in [`docs/decisions.md`](docs/decisions.md).

## What is in this repository

| Path | Content |
|---|---|
| [`backup/my-ublock-backup.txt`](backup/my-ublock-backup.txt) | **The file to restore in uBlock Origin.** Generated; do not edit by hand. |
| [`config/my-rules.txt`](config/my-rules.txt) | Switches and dynamic rules ("My rules" pane), with comments |
| [`config/my-filters.txt`](config/my-filters.txt) | Static filters ("My filters" pane) |
| [`config/filter-lists.txt`](config/filter-lists.txt) | The 30 enabled filter lists (plus "My filters") |
| [`config/trusted-sites.txt`](config/trusted-sites.txt) | Trusted sites (only uBlock's two stock entries) |
| [`config/settings.json`](config/settings.json) | Settings; all advanced settings are at their default |
| [`scripts/`](scripts/) | `build.mjs` generates the backup, `check.mjs` tests it |
| [`personal.example/`](personal.example/) | Template for private rules that must not be published |
| [`docs/`](docs/README.md) | Research, audit of the previous config, decisions, sources |

## Set up a new computer

1. **Install uBlock Origin** from [addons.mozilla.org](https://addons.mozilla.org/firefox/addon/ublock-origin/), and allow it in private windows (`about:addons` > uBlock Origin > "Run in Private Windows": Allow).
2. **Get the backup file.**
   - Without private rules: download [`backup/my-ublock-backup.txt`](backup/my-ublock-backup.txt).
   - With private rules: clone this repository, put your `personal/` folder back in it (see [Private rules](#private-rules)), then build:

     ```bash
     cd scripts && npm install && cd .. && node scripts/build.mjs
     ```

     The file to restore is then `personal/my-ublock-backup.local.txt`. On Fedora Silverblue, run this inside a toolbox that has Node.js (`toolbox enter`, then `sudo dnf install nodejs`).
3. **Restore it.** uBlock Origin icon > the gears icon (dashboard) > *Settings* > **Restore from file...** > choose the file > confirm. uBlock restarts and downloads every filter list again; give it a minute.
4. **Check it.** Follow [`docs/audit/post-restore-check.md`](docs/audit/post-restore-check.md).

Restoring replaces everything in uBlock: settings, lists, filters, rules and trusted sites.

### Optional: let Firefox install uBlock Origin by itself

A Firefox policy file can install the extension and allow it in private windows on every profile of the machine. Fedora's packaged (RPM) Firefox reads `/etc/firefox/policies/policies.json`, which is writable on Silverblue:

```json
{
  "policies": {
    "ExtensionSettings": {
      "uBlock0@raymondhill.net": {
        "installation_mode": "normal_installed",
        "install_url": "https://addons.mozilla.org/firefox/downloads/latest/uBlock0@raymondhill.net/latest.xpi",
        "private_browsing": true
      }
    }
  }
}
```

This file only installs the extension; the configuration still comes from "Restore from file". Do not put the configuration itself in a policy: uBlock re-applies policy settings at every start, which would undo rules saved from the popup, and the only policy key that can carry hard-mode rules is deprecated ([decision N4](docs/decisions.md)). The policy file was written from Firefox's and uBlock's source code and documentation; it has not been run in a browser. Check which Firefox you have with `rpm -q firefox` (a Flatpak Firefox does not read `/etc/firefox`).

## What the configuration does

| Area | Setting | Why |
|---|---|---|
| Default for every site | Third-party requests blocked; JavaScript, remote fonts and CSP reports off | Hard mode |
| uBlock's own activity | Stock trusted entries and stock `behind-the-scene` rules | List updates work without opening list hosts to every website (D1) |
| Sites with JavaScript on | claude.ai, Notion, Netflix (`www`), 13 named Google hostnames, YouTube, GitHub, JetBrains | Each with only the third-party hosts it needs (D4, D5, N1) |
| Google | JavaScript per hostname, never all of `google.com` | `sites.google.com`, `script.google.com` and user-content hosts stay off (N1) |
| Punycode domains (`xn--`) | Blocked, with uBlock's warning page | Lookalike domain names (D6) |
| Trackers and social widgets | Own `$important` filters for a few well-known ones, Datadog included | Still blocked where a list makes an exception (D7, D8) |
| Advanced settings | All default | uBlock's own lists keep their trusted filters (D2, D9) |
| Filter lists | uBlock's defaults plus annoyance lists and 10 imported lists | Measured overlap and maintainers' guidance in D10 |

What uBlock Origin cannot protect against is listed in [`docs/research/05-threat-model.md`](docs/research/05-threat-model.md).

## When a site is broken

In hard mode a site you have not opened up yet often looks broken. That is expected. To fix one site:

1. Click the uBlock Origin icon on that site.
2. **Page is blank or does nothing:** it probably needs JavaScript. Click the `</>` switch so it is no longer crossed out, then reload.
3. **Still broken:** in the list of hostnames, find the ones the site needs (usually the site's own CDN, named after it). Move the pointer over that row's cell in the **right-hand** column (rules for this site only): it shows a grey half and a red half. Click the **grey** half. Grey means `noop`: stop blocking by rule and let the filter lists decide. Reload. Do not use the left-hand column, which applies to every site.
4. A hostname shown in **blue** is the real host behind an alias; grey that one if the alias alone is not enough.
5. When the site works, click the **padlock** to keep the changes. Without it they are lost when the browser restarts.

For a CAPTCHA, on a site you trust: JavaScript on, then grey `challenges.cloudflare.com` (Cloudflare Turnstile), or `www.google.com` and `www.gstatic.com` (reCAPTCHA), or `hcaptcha.com` (hCaptcha) ([decision D3](docs/decisions.md)).

To see what is being blocked, open the logger (the list icon in the popup): blocked requests are red.

## Keep this repository current

Rules saved with the padlock live only in that browser. To carry them here:

1. uBlock dashboard > *My rules*: the left column lists the permanent rules. Copy each new line into [`config/my-rules.txt`](config/my-rules.txt), or into `personal/my-rules.txt` if the site is private. Do the same for *My filters*.
2. Rebuild and test:

   ```bash
   node scripts/build.mjs
   ```

   ```bash
   node scripts/check.mjs
   ```

3. Commit `config/` and `backup/` together.

`check.mjs` verifies that the backup matches `config/`, that it has the shape uBlock's restore code expects, that uBlock's parser accepts every rule, and that about 150 concrete requests are blocked or allowed as the decisions say (`scripts/check-cases.json`). With `--online` it also checks that every imported list still answers. When you change a rule on purpose, change its expectation in `check-cases.json` too.

### Private rules

Hostnames you do not want in a public repository (work tools, your router, your bank) go in `personal/`, which git ignores; see [`personal.example/`](personal.example/README.md). `check.mjs` fails if a name from `personal/` appears in a file git tracks. To run that test before every commit:

```bash
git config core.hooksPath .githooks
```

`personal/` exists only on your machine: keep a copy somewhere safe, since a new clone will not have it.

## Firefox settings that complement this

These are outside uBlock, so outside this configuration. The numbers refer to [arkenfox's `user.js`](https://github.com/arkenfox/user.js), which documents each one.

| Setting | Where | arkenfox |
|---|---|---|
| HTTPS-Only mode in all windows | Settings > Privacy & Security | 1244 |
| Enhanced Tracking Protection: Strict | Settings > Privacy & Security | 2701 |
| Show Punycode for international domain names | `about:config`: `network.IDN_show_punycode` = `true` | 2619 |
| With a VPN or proxy: keep WebRTC inside it | `about:config`: `media.peerconnection.ice.proxy_only_if_behind_proxy` and `media.peerconnection.ice.default_address_only` = `true` | 2002, 2003 |
| Netflix and other DRM video | Settings > General > "Play DRM-controlled content" | |

uBlock's own "Prevent WebRTC from leaking local IP addresses" checkbox has no effect on Firefox desktop. DNS-level blocking and VPNs are discussed in [`docs/research/06-dns-vpn.md`](docs/research/06-dns-vpn.md).

## Limits of the verification

- The engine tests show what the rules do with a given request. They cannot show which hosts a live website really contacts. The host lists for Google sign-in, Netflix, Google and YouTube come from vendor documentation where it exists and from community lists otherwise; they are confirmed in a real browser with [`docs/audit/post-restore-check.md`](docs/audit/post-restore-check.md).
- The test engine is the npm package published by uBlock's author (`@gorhill/ubo-core` 0.1.30), not the extension itself. Cosmetic filters, scriptlets, redirects and the CNAME check are not tested.

## Credits and licence

Forked from [celenity/ublock-origin-settings](https://codeberg.org/celenity/ublock-origin-settings), whose guide and list selection were the starting point. Licensed under the GNU General Public License v3.0, like the original; see [`LICENSE`](LICENSE). The public suffix list in `scripts/data/` is under the MPL-2.0 (header kept in the file).
