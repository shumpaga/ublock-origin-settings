# Check after restoring the backup

To do once in a real Firefox after "Restore from file". The engine tests prove what the rules do; only a browser shows which hosts the live sites really ask for. Each check takes about a minute.

How to look: on the tab being tested, click the uBlock Origin icon, then the logger icon (a small list). Reload the page. **Red lines are blocked requests.** If something needed is red, fix it as in the README ("When a site is broken"), then copy the new rule into `config/my-rules.txt`.

## 0. The restore itself

| # | Check | Expected |
|---|---|---|
| 0.1 | Dashboard > *Filter lists* | 30 lists ticked plus "My filters"; none marked out of date or failed after "Update now" |
| 0.2 | Dashboard > *Settings* | "I am an advanced user" ticked |
| 0.3 | Dashboard > *Trusted sites* | `chrome-extension-scheme` and `moz-extension-scheme` |
| 0.4 | Popup on any site not listed in the config | Global column: "3rd-party", "3rd-party scripts", "3rd-party frames" are red; the `</>` switch is crossed out |
| 0.5 | `about:addons` > uBlock Origin | "Run in Private Windows": Allow |

If "Restore from file" answers that the data is invalid, the file is not the generated backup, or it was edited by hand.

## 1. Sites

| # | Do this | Expected | If not |
|---|---|---|---|
| 1 | claude.ai login page, signed out | The "Continue with Google" button is drawn | A red Google host: add `claude.ai <host> * noop`. If `ssl.gstatic.com` never appears in the logger, its two rules per site can be deleted |
| 2 | Notion login page | Google sign-in offered and working | Same as 1, with `notion.so` or `notion.com`. If Notion redirects the whole tab to Google instead of embedding a button, the six Notion sign-in lines can be deleted |
| 3 | Click the Google button, choose the account | Signed in | If the popup hangs, open the logger for the popup tab. Firefox's cookie isolation can disable Google's one-tap prompt whatever uBlock does |
| 4 | Netflix: play a title for a minute | Plays | Red `nflx…` hosts: add `www.netflix.com <host> * noop`. Hosts among the five that never appear can be deleted |
| 5 | Netflix shows a DRM error | | Firefox Settings > General > "Play DRM-controlled content"; `about:addons` > Plugins > Widevine enabled. Not a uBlock matter |
| 6 | Netflix and Google pages: icons | Icons, not words like `arrow_back` | Add `no-remote-fonts: <hostname> false` |
| 7 | Sign out of Google and in again; open Search, Maps, Gmail, Drive, Docs, Calendar, Meet, Photos, Contacts once | Each works | A page that stays blank: note the hostname in the address bar and add `no-scripting: <hostname> false` |
| 8 | Google sign-in stalls, or YouTube stays signed out | | Add `accounts.google.com accounts.youtube.com * noop` |
| 9 | Each Google app, logger open; Meet: join a test call | No needed host is red | Add `google.com <host> * noop` |
| 10 | YouTube, signed in: play a video | Plays, no "confirm you're not a bot" | Look for red `google.com` or `googleapis.com` lines and add `youtube.com <host> * noop` |
| 11 | GitHub, JetBrains, and your private sites | Work as before | See README |

Known and expected in the logger:

- `googlevideo.com/generate_204` is blocked on YouTube by the BadBlock list (a connectivity ping; decision N2).
- `accounts.google.com/gsi/log` is blocked (sign-in logging).
- Datadog's own website is blocked on purpose (decision D7).
- `www.google.com/complete` is blocked by the BadBlock list: no suggestions while typing in Google Search. Search itself works.

## 2. The machine (Fedora Silverblue)

| Check | Why |
|---|---|
| `rpm -q firefox` | Says whether Firefox is the packaged one. Only that one reads `/etc/firefox/policies/policies.json` |
| `about:profiles` | Shows the profile folder actually in use |
| `about:policies` | If you installed the optional policy file: it must be listed as active, with no error |

## Results

Write the date and what you had to change here, so the next restore starts from a config that is known to work.

| Date | Firefox / uBlock version | Changes needed |
|---|---|---|
| | | |
