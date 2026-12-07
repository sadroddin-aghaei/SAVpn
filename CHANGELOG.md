# Changelog

## 1.2.1 — store-ready
- Removed the blanket `<all_urls>` host permission. Subscription URLs are now fetched with an **optional** permission requested only for that URL's origin; the current site is read through `activeTab`.
- Removed the fixed `key` from the shipped manifest (stores assign their own ID). `build.py` makes the store zip; `build.py --dev` keeps the fixed dev ID.
- `install.py` accepts store extension IDs (`--ext-id` or `store_ids.txt`) so the native helper trusts the store build.
- Added PRIVACY.md and store listing assets.

## 1.2.0
- **Multiple routing lists:** create any number of named VPN lists and direct lists, enable/disable each one independently, rename, duplicate, delete.
- Ready-made list templates (Google/YouTube, Telegram, social, AI tools, developers, Iranian sites, LAN).
- Import / export lists (JSON). List chips + per-site Default/Direct/VPN control in the popup.

## 1.1.1
- Auto-pick a free SOCKS port when the configured one is in use (e.g. by v2rayN); kill orphaned xray from a previous run.

## 1.1.0
- Fix: Xray 26 removed `allowInsecure` — configs using it failed to start. The host now pins the server certificate instead.
- Real-delay test (temporary Xray per config), "connect to fastest", automatic post-connect verification with diagnostics.
- New UI, themes: Dark / OLED / Light / Auto, bundled Vazirmatn font, auto-update of subscriptions.

## 1.0.0
- First version: subscription + vless/vmess/trojan/ss parsing, Xray via native messaging, PAC routing, black/white list.
