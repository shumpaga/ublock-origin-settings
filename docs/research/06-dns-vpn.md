# 06. DNS-level blocking and VPN

Question (2026-12-07): this setup has no DNS-level blocking, and a VPN comes with the owner's password-manager subscription (Dashlane, which uses Hotspot Shield). Should DNS-level blocking be added, and does the VPN help?

Source IDs are defined in [`../sources.md`](../sources.md). **PG-SRC** quotes are copied from Privacy Guides' own source files at a fixed commit. Sources marked **[search]** could not be opened from the research environment (the sites refuse automated access or are outside its network allowlist); what is stated from them comes from search-engine summaries and is less certain than the rest.

## 1. What each layer does

| Layer | What it sees | What it can block | What it covers |
|---|---|---|---|
| uBlock Origin in Firefox | Full URL, the page that made the request, request type | Anything its filters and rules match; in hard mode, all third-party requests unless allowed | Firefox only |
| DNS-level blocking | Hostnames being looked up | Whole hostnames on its lists; no paths, no knowledge of which site asked | Every program using that resolver; every device on the network if run on the router |
| VPN | Not a filter | Nothing by itself | Hides traffic from the local network and the internet provider; hides your IP address from websites |

PG-SRC `docs/basics/vpn-overview.md` §"Should I use a VPN?": "**Yes**, almost certainly. The advantages of a VPN include: 1. Hiding your traffic from **only** your Internet Service Provider. 1. Hiding your IP from third-party websites and services, preventing IP based tracking. 1. Allowing you to bypass geo-restrictions on certain content." Same section: "VPN providers can also see and modify your traffic the same way your ISP could, so there is still a level of trust you are placing in them. And there is no way to verify a VPN provider's "no logging" policies in any way."

## 2. Does DNS-level blocking add anything for Firefox here?

Very little, for three reasons that can be checked:

1. **uBlock already runs hostname lists.** Peter Lowe, Dan Pollock, the four HaGeZi lists, oisd big and BadBlock are DNS-style lists ([`03-filter-lists.md`](03-filter-lists.md)). Inside uBlock they are applied to each request with the page context, which a DNS resolver does not have.
2. **uBlock in Firefox already checks CNAME aliases.** `cnameUncloakEnabled` defaults to `true` (SRC `src/js/background.js:109`); Firefox resolves the hostname and uBlock re-checks the request against the alias's real target (SRC `platform/firefox/vapi-background-ext.js`, `onAfterDNSResolution`). Seeing the alias was historically the main advantage of DNS blockers over browser blockers.
3. **Hard mode blocks every third-party request by default.** A DNS blocker cannot express "block this host except when site X asks", because it never sees which site asked.

What DNS-level blocking covers that uBlock cannot: programs other than Firefox (other browsers, Flatpak apps, system services), and other devices if it runs on the router. That is outside the scope of this repository, which configures uBlock.

**Consequence for decision D10.** The forked guide recommends HaGeZi Most Abused TLDs and oisd big only "if you don't have a DNS content blocking solution in place" (README of UPSTREAM, quoted in `03-filter-lists.md`). There is none, so by the guide's own rule both lists stay enabled.

## 3. The VPN

### 3.1 What it changes for uBlock

Nothing in this uBlock configuration depends on a VPN. Two interactions were found in the source:

1. **A VPN browser extension switches off CNAME checking for the traffic it carries.** uBlock skips its own DNS lookup, and so the CNAME check, when a request goes through a proxy that resolves DNS itself or through an HTTP(S) proxy (SRC `platform/firefox/vapi-background-ext.js:44-45` `skipDNS`, used at line 195). An extension routes Firefox's traffic through Firefox's proxy mechanism (MDN-PROXY: "Use the proxy API to proxy web requests."), so a VPN that exists only as a browser extension is such a proxy. A VPN app installed on the system is not a Firefox proxy, so it leaves the CNAME check working. The wiki still documents an advanced setting `cnameUncloakProxied` for this (WIKI `Advanced-settings.md`), but that setting no longer exists in the source (no match for `cnameUncloakProxied` anywhere in SRC); the behaviour is now fixed in code.
2. **uBlock's "Prevent WebRTC from leaking local IP addresses" does nothing on Firefox desktop.** The setting is applied only when `canLeakLocalIPAddresses` is true, which is the case only for Firefox on Android (SRC `platform/common/vapi-background.js:182-184` and `230-237`). Which network address WebRTC uses behind a VPN is therefore a Firefox setting, not a uBlock one. ARKENFOX-USERJS sets `media.peerconnection.ice.proxy_only_if_behind_proxy` (2002, "force WebRTC inside the proxy") and `media.peerconnection.ice.default_address_only` (2003, "force a single network interface for ICE candidates generation") to `true`.

### 3.2 The VPN that comes with Dashlane

- **Provider [search].** Dashlane support: Dashlane "partners with Hotspot Shield to provide Hotspot Shield Premium VPN service and technical support"; included with paid Premium and with the manager account of Friends & Family, not with free trials.
- **Linux client [search].** Hotspot Shield's Linux page describes a command-line client with packages for Ubuntu, Debian, CentOS and Fedora (`.rpm`). Its headline protocol is Hydra, which third-party reviews describe as proprietary and closed-source. WireGuard support on the Linux client was not confirmed.
- **History [search].** On 7 August 2017 the Center for Democracy & Technology filed a complaint with the US FTC about the free version of Hotspot Shield (then sold by AnchorFree), alleging undisclosed data sharing and redirection of traffic to partner sites. The company denied it. No FTC action was found.
- **Independent recommendation.** Privacy Guides recommends three VPN providers: Proton VPN, IVPN and Mullvad (PG-SRC `docs/vpn.md`). Hotspot Shield is not among them. Two of its minimum criteria: "Support for strong protocols such as WireGuard" and "If VPN clients are provided, they should be open source". Whether Hotspot Shield meets each criterion was not checked one by one.
- **Fedora Silverblue [search].** Fedora's documentation installs RPM packages on Silverblue by "package layering" (`rpm-ostree install`, then a reboot) and advises using it sparingly. A VPN client shipped as an RPM must be layered this way.

## 4. DNS and VPN together

- PG-SRC `docs/basics/vpn-overview.md` §"Should I use encrypted DNS with a VPN?": "Unless your VPN provider hosts the encrypted DNS servers themselves, **probably not**. Using DOH/DOT (or any other form of encrypted DNS) with third-party servers will simply add more entities to trust."
- PG-SRC `docs/advanced/dns-overview.md` §"Encrypted DNS Limitations": "If you're using a VPN, you should use your VPN's DNS servers. When using a VPN, you are already trusting them with all your network activity."
- PG-SRC `docs/dns.md`: filtering DNS providers "offer basic DNS-level blocking of malware or trackers depending on the server you choose, but if you want to be able to see and customize what is blocked, you should use a dedicated DNS filtering product instead."
- The forked guide gives the opposite default: "Use a private, secure, & reputable DNS provider of your choice", recommending NextDNS or Quad9 (UPSTREAM README, "Additional recommendations"). It does not discuss VPNs.
- Firefox can use its own encrypted DNS independently of the system (ARKENFOX-USERJS 0710, `network.trr.mode`, left commented out by arkenfox). Mozilla's documentation [search] says the "Max Protection" level always uses secure DNS and shows a warning instead of falling back.

## 5. Conclusions

Facts:
- For Firefox, DNS-level blocking would repeat what uBlock already does here, with less context.
- The VPN does a different job from uBlock (network privacy, IP address), and blocks nothing.
- If a VPN is used with Firefox, a system-wide VPN app keeps uBlock's CNAME check; a VPN browser extension switches it off for the traffic it carries.
- uBlock's WebRTC checkbox has no effect on Firefox desktop.
- Adding a third-party encrypted DNS on top of a VPN adds a party to trust (Privacy Guides).

Recommendation (opinion, for the owner to decide):
1. Do not add DNS-level blocking for Firefox's sake. Add it only to protect other programs or other devices, as a separate project.
2. The VPN is worth using where the network is untrusted (public Wi-Fi, hotel, work guest network), and to hide your IP address from websites. Using it means trusting Hotspot Shield instead of your internet provider; it is not one of Privacy Guides' recommended providers.
3. Use the system VPN app rather than a VPN browser extension, and do not stack a third-party encrypted DNS on top of it.

## Not known

- How Hotspot Shield's Linux client handles DNS (its own resolver, leak protection) and whether it has a kill switch on Linux.
- Whether Firefox's own encrypted DNS, if enabled, bypasses the VPN's DNS on Fedora.
