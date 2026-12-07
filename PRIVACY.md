# Privacy Policy — SAVpn
*Last updated: 2026-12-07 · Developer: Sadroddin Aghaei · Contact: sadroddin.aghaei@gmail.com*

**Short version: SAVpn has no servers, no accounts, no analytics and no tracking. Everything stays on your device.**

## What SAVpn stores (locally only)
Using `chrome.storage.local` in your browser: the configs and subscription links you add, your routing lists, the selected config, latency results and settings (theme, port, update interval). This data is never sent to the developer or to any third party. Removing the extension deletes it.

## Network requests the extension makes
- **Subscription links you add:** the extension downloads the URL you entered (to read the configs inside). It asks for permission to that one address only, when you add it.
- **Latency / connection tests:** the local helper sends a small request (by default `http://cp.cloudflare.com/generate_204` or `http://www.gstatic.com/generate_204`, or an address you set) to check that your config works.
- **Your browsing traffic:** when you connect, traffic of sites selected by your routing lists goes to the server in the config *you* chose. SAVpn does not operate any VPN/proxy server and has no access to that traffic. The server operator you choose can see what any proxy operator can see — only use servers you trust.

## Why each permission is needed
| Permission | Purpose |
|---|---|
| `proxy` | Apply the routing (PAC) to your local Xray SOCKS port |
| `nativeMessaging` | Talk to the local helper that runs Xray-core on your computer |
| `storage` | Save your settings and configs locally |
| `alarms` | Optional periodic refresh of your subscriptions |
| `activeTab` | Know the current site's domain when you open the popup (to set Direct/VPN for it) |
| optional host access | Download a subscription URL you add; requested per address |

## Local helper and Xray-core
The optional helper (`host/savpn_host.py`) and `install.py` run on your computer. `install.py` downloads Xray-core from its official GitHub releases (`github.com/XTLS/Xray-core`). The helper only starts/stops Xray, listens on `127.0.0.1`, and writes logs locally. It sends nothing to the developer.

## Data sharing & sale
None. No data is collected, sold, or used for advertising, credit or lending decisions.

## Children
Not directed at children.

## Changes & contact
Changes will be posted in this file in the project repository. Questions: sadroddin.aghaei@gmail.com.
