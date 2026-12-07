# 07. Per-site rule sets (Google sign-in, Netflix, Google, YouTube)

Question (2026-12-07): the owner uses the embedded "Continue with Google" on claude.ai and Notion, watches Netflix, and uses all Google services. What are the narrowest rules that make these work in hard mode with JavaScript off by default?

Every line below was run through uBlock's engine (`scripts/load-engine.mjs`, 107 concrete requests, with the base rules alone and the old rules as controls). **The engine shows what the rules do; it cannot show which hosts the live sites really request.** No browser was available, so host lists marked [MEM] or [LIST] are to be confirmed with the checklist at the end.

Evidence tags: **[E]** engine result, **[SRC]** uBlock source, **[DOC]** vendor documentation quoted in `docs/research/04-third-party-services.md`, **[LIST]** local or cloned list, **[SEARCH]** seen only as a web-search summary, **[MEM]** my memory, unverified.

## Facts that shape all three rule sets

| Fact | Evidence |
|---|---|
| A rule with a named destination beats `* * 3p-script block` / `3p-frame block`. | [E] |
| A named-destination rule must have type `*`; a typed one is dropped by the parser. | [E] |
| A source such as `notion.so` or `google.com` also covers its subdomains. | [E] `www.notion.so`, `app.notion.com`, `mail.google.com` cases |
| Requests inside an embedded frame are judged with the tab's hostname as source, for dynamic rules and for `no-scripting`. | [SRC] `src/js/pagestore.js` `filterRequest` and `filterScripting` use `fctxt.getTabHostname()` |
| `noop` hands the request to the static lists. | [E] with lists loaded: `||accounts.google.com/gsi/log`, `||logs.netflix.com^`, `||google.*/pagead/lvz?` block despite the noop |
| Dynamic `block` rules do not block popups or whole-tab navigations. | [SRC] `src/js/tab.js` popup section ("block rules are ignored"); root-frame path in `src/js/traffic.js` uses static filters only |
| A more specific switch overrides its parent. | [E] `sites.google.com: JS OFF [no-scripting: sites.google.com true]` |

## 1. Google sign-in on claude.ai and Notion

```
no-scripting: claude.ai false
no-scripting: notion.so false
no-scripting: notion.com false

claude.ai accounts.google.com * noop
claude.ai ssl.gstatic.com * noop
notion.so accounts.google.com * noop
notion.so ssl.gstatic.com * noop
notion.com accounts.google.com * noop
notion.com ssl.gstatic.com * noop
```

| Line | Reason | Source |
|---|---|---|
| `no-scripting: <site> false` | The button is drawn by JavaScript. Already in the current config per the audit. | [E] |
| `<site> accounts.google.com * noop` | Loads the script `/gsi/client`, frames `/gsi/button` and `/gsi/iframe/select`, XHR `/gsi/status`, stylesheet `/gsi/style`. | [DOC] Google Identity Services CSP list; [E] |
| `<site> ssl.gstatic.com * noop` | The button frame's own script and stylesheet come from `ssl.gstatic.com/_/gsi/_/`. They are judged as `claude.ai -> ssl.gstatic.com`, so the `accounts.google.com` rule does not cover them. | Host: **[MEM]**. Mechanism: [SRC]. Rule effect: [E] |

Not added on purpose:
- `lh3.googleusercontent.com` (avatar on the personalised button) is cosmetic only. [MEM]
- No static filter is needed; the old `@@||accounts.google.com...` exceptions can go (decision D4).

Popup and redirect flow:
- The popup or redirect to `accounts.google.com` is not blocked by the base rules [SRC]; EasyList also has `@@||accounts.google.com^$popup` [LIST].
- In the popup the tab is `accounts.google.com`, so it needs JavaScript on there plus `gstatic.com` and `googleusercontent.com`. Section 3 provides all three. [E]
- Without section 3, add `no-scripting: accounts.google.com false` and `accounts.google.com gstatic.com * noop`.

Controls that stay blocked [E]:
- `/gsi/client` and `/gsi/button` on `example.com`.
- `www.gstatic.com`, reCAPTCHA, the Apple sign-in SDK, Tag Manager and Segment on claude.ai / Notion.
- `/gsi/log` (by EasyPrivacy).

## 2. Netflix

Replace the three `www.netflix.com * 3p… noop` rules with:

```
no-scripting: www.netflix.com false

www.netflix.com nflxext.com * noop
www.netflix.com nflxvideo.net * noop
www.netflix.com nflxso.net * noop
www.netflix.com nflximg.net * noop
www.netflix.com nflximg.com * noop
```

| Line | Reason | Source |
|---|---|---|
| `no-scripting: www.netflix.com false` | The player is JavaScript. | [E] |
| `nflxext.com` | Site scripts and styles (`assets.`, `codex.nflxext.com`). | [LIST] v2fly; hostnames [MEM]; repo audit case "Netflix CDN script" |
| `nflxvideo.net` | Video and audio segments (`ipv4-…1.oca.nflxvideo.net`). | [LIST] v2fly; EasyPrivacy lines 37298-37299 show this hostname shape; [SEARCH] Cisco Umbrella, Netify |
| `nflxso.net` | Artwork, subtitle and audio assets. | [LIST] v2fly; [SEARCH] |
| `nflximg.net`, `nflximg.com` | Images; `nflximg.com` is the older name, delete if never seen. | [LIST] v2fly; [SEARCH] Cisco Umbrella |

- **Named source:** `v2fly/domain-list-community`, file `data/netflix`, commit `3b638b5` (2026-12-05). No Netflix-published list was found.
- **Left blocked [E]:** `netflix.net` (EasyPrivacy targets `beaconimages.netflix.net`), `nflxsearch.net`, `fast.com`, reCAPTCHA, Tag Manager, CloudFront.
- **`netflix.com` vs `www.netflix.com`:** `www.netflix.com` suffices; `netflix.com` and `help.netflix.com` then keep JavaScript off [E]. Typing `netflix.com` still works if the redirect to `www.` is an HTTP redirect [MEM].
- **First-party requests** (licence calls, `push.prod.netflix.com` websocket) need no rule. [E]
- **DRM, outside uBlock:** Firefox Settings > General > "Play DRM-controlled content" on, and Widevine enabled in `about:addons` > Plugins.
- **Fonts:** Netflix fonts from `assets.nflxext.com` stay blocked [E]. If icons look wrong, add `no-remote-fonts: www.netflix.com false`.

## 3. Google

### Recommended: option A, JavaScript per hostname

```
no-scripting: www.google.com false
no-scripting: accounts.google.com false
no-scripting: myaccount.google.com false
no-scripting: mail.google.com false
no-scripting: drive.google.com false
no-scripting: docs.google.com false
no-scripting: calendar.google.com false
no-scripting: meet.google.com false
no-scripting: photos.google.com false
no-scripting: contacts.google.com false
no-scripting: maps.google.com false
no-scripting: gds.google.com false
no-scripting: consent.google.com false

google.com gstatic.com * noop
google.com googleusercontent.com * noop
google.com googleapis.com * noop
google.com ggpht.com * noop
```

Switches:
- `www.google.com` covers Search and Maps (`www.google.com/maps`).
- `docs.google.com` covers Docs, Sheets, Slides and Forms; it also shows documents written by others, with Google's code.
- `mail.google.com` covers Gmail including its Chat and Meet panels (frames, judged as the tab).
- `maps.`, `gds.`, `consent.google.com` are a redirect host, post-sign-in prompts and the consent page; likely needed [MEM], remove any the logger never shows.

Left without JavaScript [E]: `sites.google.com`, `script.google.com`, `*.usercontent.google.com`, `*.googleusercontent.com` pages, `storage.googleapis.com`, `groups.google.com`, `colab.research.google.com`, bare `google.com`, `www.google.de`.

| Dynamic rule | Reason | Source |
|---|---|---|
| `google.com gstatic.com * noop` | App code and images (`www.`, `ssl.`, `maps.`, `encrypted-tbn0.`). | [SEARCH] Google "Firewall and proxy settings" (support.google.com/a/answer/16244319); repo audit |
| `google.com googleusercontent.com * noop` | Avatars, Gmail image proxy and attachments, Drive previews, Photos. | [SEARCH] same page lists `*.googleusercontent.com` |
| `google.com googleapis.com * noop` | API calls and map tiles. | [MEM]; domain in [LIST] v2fly `data/google` |
| `google.com ggpht.com * noop` | Street View and Maps photos; drop if never seen. | [MEM] |

Why source `google.com` rather than 13 sources: 13 x 4 would be 52 identical-purpose lines. The protection is the switch; on a JavaScript-off Google page these rules only let images, styles and frames from Google hosts load. `sites.google.com` scripts stay blocked by the switch even with the noop [E].

Requests to other `*.google.com` hosts (`ogs.`, `clients6.`, `accounts.`, `*.usercontent.google.com`) are first-party and need no rule [E].

Not included, add only if missed:
- `google.com youtube.com * noop` and `google.com ytimg.com * noop` for embedded videos in Search or Slides (blocked today [E]).
- `accounts.google.com accounts.youtube.com * noop`, a connection-check frame during sign-in (blocked today [E]; need is [MEM]).
- `no-remote-fonts: <host> false`: Google fonts stay blocked [E]; some pages may show words like `arrow_back` instead of icons [MEM].

### Where the per-hostname list gets hard
- It does not grow with use of the core apps, and a missing line shows as an obviously dead page.
- It is weak at the edges of sign-in and account flows, where Google bounces through hosts you never type. Expect two or three additions in the first week.
- It becomes a nuisance if the set of services keeps widening (Translate, News, Keep, Gemini, Play, Takeout, Support, Cloud console).

### Option B, whole domain with overrides

```
no-scripting: google.com false
no-scripting: sites.google.com true
no-scripting: script.google.com true
no-scripting: usercontent.google.com true
```

- Verified [E]: the overrides win, and `drive.usercontent.google.com` is covered by the `usercontent.google.com` line.
- Cost: it is a deny list. `groups.google.com`, `colab.research.google.com` and `translate.google.com` are ON under B and OFF under A [E], and Google can add a user-content host without notice.

**Verdict: option A.** It matches decision N1 and fails visibly rather than silently. Take B only if adding a hostname now and then is unacceptable.

### YouTube: replace `youtube.com google.com * noop`

```
youtube.com accounts.google.com * noop
youtube.com www.google.com * noop
```

| Line | Reason | Source |
|---|---|---|
| `youtube.com accounts.google.com * noop` | Signed-in state: cookie-rotation frame, account list. | Repo audit case "YouTube account frame"; [MEM] |
| `youtube.com www.google.com * noop` | Anti-bot script `www.google.com/js/th/…` that playback depends on, and reCAPTCHA. | **[MEM]** |

Closed by the new pair, open under the old rule [E]: `play.google.com/log`, `ogs.google.com` frames, scripts from `docs.google.com`, frames from `sites.google.com` and `script.google.com`. `www.google.com/pagead/` stays blocked by the lists [E].

## Not verifiable without a browser

Use uBlock's logger on the tab; red lines are blocked requests.

| # | Open question | One-minute check |
|---|---|---|
| 1 | Is `ssl.gstatic.com` what the Google button frame loads, and the only host? | claude.ai login page, logged out: the button must render. Any red Google host needs `claude.ai <host> * noop`. If `ssl.gstatic.com` never appears, delete that rule. |
| 2 | Does Notion embed the button or redirect the tab, and on which hostname? | If login works with the Notion `accounts.google.com` lines removed, all six Notion lines can go. |
| 3 | Does sign-in complete in Firefox? Cookie isolation may disable One Tap regardless of uBlock. | Click the button, pick the account. If the popup hangs, check the logger for the popup tab. |
| 4 | Are the five Netflix domains complete? | Play a title for a minute. Red `nflx*` lines mean a missing rule; never-seen destinations can be deleted. |
| 5 | Does Netflix play at all? | A DRM error means Widevine is off in Firefox, not uBlock. |
| 6 | Do Netflix or Google pages need their fonts? | Missing icons or words like `arrow_back`: add `no-remote-fonts: <host> false`. |
| 7 | Which extra Google hostnames appear as top-level pages? | Sign out and in, open each app once. A dead page: add that hostname's `no-scripting` line. |
| 8 | Does Google sign-in need the `accounts.youtube.com` frame? | If sign-in stalls or YouTube stays signed out, add `accounts.google.com accounts.youtube.com * noop`. |
| 9 | Do the Google apps need a third-party host outside the four? | Open each once and look for red lines. Meet: join a test call. |
| 10 | Is the YouTube pair enough? | Play a video signed in. If it stops or asks you to confirm you are not a bot, look for red `google.com` or `googleapis.com` lines. |
