# Edge Add-ons listing (copy/paste)

**Name:** SAVpn
**Category:** Productivity (or "Developer Tools")
**Short description (≤132):** Route browser traffic through your own Xray configs & subscriptions, with per-site Direct/VPN lists.

## Description — English
SAVpn is a proxy manager for your browser, powered by Xray-core. Add your own vless / vmess / trojan / shadowsocks links or a subscription URL, pick a config, and send your browser's traffic through it.

⚠ SAVpn does not provide any server or VPN service. You need your own configs. It also needs a small free helper on your computer (Python 3.8+ and Xray-core) because browsers cannot run Xray themselves — setup guide: https://github.com/sadroddin-aghaei/SAVpn#readme

Features
• Subscription (base64/plain) and link import, auto-update
• One-click connect, real latency test, "connect to fastest"
• Multiple routing lists (Direct / VPN), each toggled separately; templates; JSON import/export
• Per-site Default / Direct / VPN switch from the popup
• Browser-only traffic (not the whole system)
• Themes: Dark, OLED, Light, Auto — RTL Persian UI
• No telemetry; all data stays on your device

## توضیحات — فارسی
SAVpn مدیریت پروکسی مرورگر با موتور Xray است. کانفیگ‌های خودتان (vless / vmess / trojan / ss) یا لینک سابسکریپشن را اضافه کنید، یکی را انتخاب و وصل شوید؛ فقط ترافیک مرورگر از آن عبور می‌کند.

⚠ SAVpn سرور یا سرویس VPN ارائه نمی‌دهد و کانفیگ را خودتان باید داشته باشید. برای اجرای Xray به یک هلپر کوچک روی کامپیوتر (Python 3.8+ و Xray-core) نیاز است؛ راهنمای نصب در GitHub پروژه.

امکانات: ورود سابسکریپشن و بروزرسانی خودکار · اتصال یک‌کلیکی و تست واقعی تأخیر · چند لیست مستقیم/VPN با فعال‌سازی جداگانه · کنترل سه‌حالتهٔ سایت فعلی · تم تیره/OLED/روشن · بدون تلمتری.

## Search terms (≤7)
xray, proxy, v2ray, vless, subscription, routing, PAC

## Privacy policy URL
https://github.com/sadroddin-aghaei/SAVpn/blob/main/PRIVACY.md

## Website / Support URL
https://github.com/sadroddin-aghaei/SAVpn  (Issues tab)

## Assets
- Logo 300×300: store/logo-300.png
- Screenshots 1280×800: store/screenshots/*.png (max 6)
- Small promo tile 440×280: store/promo-440x280.png (optional)

## Notes for certification (paste in the "Notes for certification" box)
SAVpn is a proxy manager that lets the user route browser traffic through THEIR OWN Xray (v2ray) server configs. It provides no servers and collects no data.
- `proxy`: sets a PAC script pointing to a local SOCKS5 port (127.0.0.1) opened by Xray on the user's computer.
- `nativeMessaging`: connects to the user-installed helper `com.savpn.host` which starts/stops the locally installed Xray-core and runs latency tests. The helper is open source in the repository and is installed by the user running `python install.py` (it downloads Xray-core from github.com/XTLS/Xray-core releases). The extension itself downloads and executes no code.
- `activeTab`: read the current site's domain when the popup is opened. `alarms`: optional periodic subscription refresh. Host access is *optional* and requested per subscription URL.
- No analytics, no remote code, no data sent to the developer.
To test: install the helper (README → Install), open the options page, paste a vless/trojan/vmess link or subscription URL, press Connect. Test config for reviewers: <PROVIDE A TEMPORARY TEST CONFIG OR SUBSCRIPTION LINK>
