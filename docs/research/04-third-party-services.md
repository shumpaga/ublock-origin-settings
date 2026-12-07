# 04. What third-party services load

Source IDs are defined in [`../sources.md`](../sources.md). Only vendor documentation is used here. Where a vendor publishes a Content Security Policy (CSP) allow-list, that list is the vendor's own statement of the hosts and paths the service needs.

## Cloudflare Turnstile

CF-CLIENT: the widget is loaded with

```
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script>
```

> Load api.js from the exact URL for your widget's region. Proxying or caching this file will cause Turnstile to fail when future updates are released.

CF-CSP: required CSP values are

```
script-src: https://challenges.cloudflare.com
frame-src:  https://challenges.cloudflare.com
```

> If you are using Turnstile in pre-clearance mode, Turnstile sets the cf_clearance cookie by doing a fetch request to a special endpoint in /cdn-cgi/ of your domain.

So Turnstile needs **scripts and frames from `challenges.cloudflare.com`**; Cloudflare does not publish a narrower path list. A second host exists for China: `challenges.cloudflare-cn.com`.

## Google reCAPTCHA

RECAPTCHA, CSP answer:

```
script-src https://www.google.com/recaptcha/, https://www.gstatic.com/recaptcha/
frame-src  https://www.google.com/recaptcha/, https://recaptcha.google.com/recaptcha/
```

> please use "www.recaptcha.net" in your code in circumstances when "www.google.com" is not accessible.

So reCAPTCHA needs scripts from `www.google.com/recaptcha/` and `www.gstatic.com/recaptcha/`, frames from `www.google.com/recaptcha/` and `recaptcha.google.com/recaptcha/`, and some sites use `www.recaptcha.net` instead of `www.google.com`.

## hCaptcha

HCAPTCHA: loader is `https://js.hcaptcha.com/1/api.js`. CSP:

> script-src should include https://hcaptcha.com, https://*.hcaptcha.com
> frame-src should include https://hcaptcha.com, https://*.hcaptcha.com
> style-src should include https://hcaptcha.com, https://*.hcaptcha.com
> connect-src should include https://hcaptcha.com, https://*.hcaptcha.com

> Please do not hard-code specific subdomains, like newassets.hcaptcha.com, into your CSP: asset subdomains used may vary over time or by region.

## Sign in with Google (Google Identity Services)

GSI: loader is `https://accounts.google.com/gsi/client`. CSP:

- `connect-src`: `https://accounts.google.com/gsi/`
- `frame-src`: `https://accounts.google.com/gsi/`
- `script-src`: `https://accounts.google.com/gsi/client`
- `style-src`: `https://accounts.google.com/gsi/style`

## What UPSTREAM now does for CAPTCHAs

The current UPSTREAM README's "My rules" contains, in addition to what the fork has:

```
* hcaptcha.com * noop
* recaptcha.net * noop
```

alongside `* challenges.cloudflare.com * noop`, `* www.google.com * noop`, `* www.gstatic.com * noop`.

## Not researched (no vendor documentation found or read)

YouTube, Netflix, Notion, claude.ai, GitHub, Apple sign-in. For these there is no published host list that was read; the only reliable method is uBlock's logger on the live site. Rules for these sites are therefore judged in the audit by what they do, not by whether they are sufficient.
