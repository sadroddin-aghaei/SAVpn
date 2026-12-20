# Changelog

## 1.3.0
- **GPS spoofing:** `navigator.geolocation` (getCurrentPosition / watchPosition / Permissions) returns a fake position. Modes: Off, **Auto** (location of the connected server, looked up through the proxy), Manual (lat/lon or city preset). Fail-closed: while the server location is unknown the real position is never handed out.
- **WebRTC leak protection:** while connected the browser's WebRTC IP policy is set to `disable_non_proxied_udp` (restored on disconnect); optional full block; conflict detection with other extensions; built-in WebRTC leak test.
- Privacy tab in settings + quick controls in the popup. New permission: `privacy`. Requires Chrome/Edge 111+.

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
