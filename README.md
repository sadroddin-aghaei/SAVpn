 <div dir="rtl" align="right">

# SAVpn

**افزونهٔ کروم / اج / بریو با موتور Xray — ترافیک مرورگر را از کانفیگ‌های v2ray عبور بدهید**

Chrome · Edge · Brave extension powered by Xray-core

vless · vmess · trojan · shadowsocks &nbsp;|&nbsp; Reality · WS · gRPC · XHTTP · HTTPUpgrade

<div align="center">
<img src="docs/screenshots/popup-oled.png" width="270" alt="SAVpn popup (OLED)"> &nbsp; <img src="docs/screenshots/popup-light.png" width="270" alt="SAVpn popup (light)">
</div>

---

## ✨ امکانات

- **ورود کانفیگ و سابسکریپشن:** لینک اشتراک (base64 یا متن ساده) یا لینک‌های `vless://` `vmess://` `trojan://` `ss://`؛ کانفیگ‌ها خودکار استخراج می‌شوند و بروزرسانی خودکار دارند.
- **اتصال با یک کلیک** و عبور ترافیکِ مرورگر از کانفیگ انتخابی (فقط ترافیک مرورگر، نه کل سیستم).
- **تست واقعی تأخیر:** برای هر کانفیگ یک Xray موقت اجرا می‌شود و درخواست واقعی می‌فرستد؛ دکمهٔ ⚡ = «تست همه و اتصال به سریع‌ترین».
- **مسیریابی با چند لیست مستقیم و VPN:**
  - حالت «همه از VPN» (به‌جز لیست‌های مستقیم) یا «فقط لیست VPN».
  - هر تعداد لیست با نام دلخواه بسازید و **هر لیست را جداگانه فعال/غیرفعال** کنید.
  - قالب‌های آماده (گوگل/یوتیوب، تلگرام، شبکه‌های اجتماعی، هوش مصنوعی، توسعه‌دهندگان، سایت‌های ایرانی…)، ورودی/خروجی JSON.
  - کنترل سه‌حالته برای سایت فعلی (پیش‌فرض / مستقیم / VPN) از داخل پاپ‌آپ.
- **جعل موقعیت GPS (جدید در 1.3):** مکان جغرافیایی مرورگر (`navigator.geolocation`) با مکان **سرورِ کانفیگ متصل** یکی می‌شود (خودکار از روی IP خروجی) یا مختصات دلخواه بدهید. بدون پرسیدن مجوز، با نوسان طبیعی چند متری؛ تا مشخص نشدن مکان سرور، مکان واقعی هرگز فاش نمی‌شود.
- **جلوگیری از نشت WebRTC (جدید در 1.3):** هنگام اتصال، سیاست `disable_non_proxied_udp` مرورگر اعمال می‌شود تا IP واقعی و IP شبکهٔ محلی از طریق STUN/ICE نشت نکند؛ حالت «مسدودسازی کامل» هم هست. با قطع اتصال، تنظیم قبلی مرورگر برمی‌گردد. دکمهٔ «تست نشت WebRTC» داخل تنظیمات.
- **بررسی خودکار بعد از اتصال** و نمایش علت (لاگ xray) اگر ترافیک رد نشد.
- **تم‌ها:** تیره، **OLED** (مشکی خالص)، روشن، خودکار؛ فونت وزیرمتن؛ رابط فارسی راست‌چین.
- بدون تلمتری؛ همهٔ اطلاعات فقط روی دستگاه شما ذخیره می‌شود.

## 🖼 تصاویر

| کانفیگ‌ها | مسیریابی و لیست‌ها |
|---|---|
| <img src="docs/screenshots/configs.png"> | <img src="docs/screenshots/routing.png"> |

<details>
<summary>تنظیمات و تم‌ها</summary>
<br>
<img src="docs/screenshots/settings.png">
</details>

## 🧩 چطور کار می‌کند

افزونه‌های مرورگر نمی‌توانند خودِ Xray را اجرا کنند؛ بنابراین دو بخش داریم:

```text
مرورگر ── PAC ──► SOCKS5 127.0.0.1:10808 ──► Xray ──► سرور شما
  ▲                                             ▲
  │  Native Messaging (JSON روی stdin/stdout)   │
  └────────► extension/  ◄──────► host/savpn_host.py (اجرا/توقف Xray)
```

- `extension/` — افزونهٔ Manifest V3 (رابط، پارس لینک‌ها، ساخت PAC برای لیست‌ها)
- `host/savpn_host.py` — هلپر Native Messaging که Xray را اجرا می‌کند و تست تأخیر می‌گیرد
- `install.py` — دانلود Xray و ثبت هلپر برای Chrome/Edge/Brave/Chromium (ویندوز/مک/لینوکس)

## 🚀 نصب

پیش‌نیاز: **Python 3.8+** (و اینترنت برای دانلود Xray).

```bash
git clone https://github.com/<USERNAME>/SAVpn.git
cd SAVpn
python install.py
```

سپس در مرورگر:

1. `chrome://extensions` (یا `edge://extensions`) را باز کنید و **Developer mode** را روشن کنید.
2. **Load unpacked** را بزنید و پوشهٔ **`extension`** را انتخاب کنید.
3. روی آیکن SAVpn کلیک کنید ← ⚙ ← یک سابسکریپشن یا کانفیگ اضافه کنید ← اتصال.

> شناسهٔ افزونه ثابت است (`aejbfpmdppnlfmemlccjdjnnblihnnej`)، پس هلپر خودکار مجاز می‌شود و نیازی به تنظیم دستی نیست.

> بعد از نصب، پوشهٔ پروژه را جابه‌جا نکنید؛ اگر کردید دوباره `python install.py` بزنید.

> حذف: `python install.py --uninstall`

## 🧭 مسیریابی (لیست‌ها)

| حالت | رفتار |
|---|---|
| **همه از VPN** | همهٔ سایت‌ها از VPN، به‌جز دامنه‌های **لیست‌های مستقیمِ فعال** |
| **فقط لیست VPN** | فقط دامنه‌های **لیست‌های VPNِ فعال** از VPN؛ بقیه مستقیم |

- لیست‌های مستقیم همیشه اولویت دارند. هر خط یک دامنه؛ زیردامنه‌ها خودکار شامل می‌شوند؛ `*.example.*` و توضیح با `#` پشتیبانی می‌شود.
- شبکهٔ محلی (`localhost`، `192.168.x.x` …) همیشه مستقیم است.

## 🕵️ حریم خصوصی: GPS و WebRTC

- **GPS خودکار:** بعد از اتصال، یک درخواست از مسیر VPN به ipwho.is (در صورت خطا ipapi.co / get.geojs.io) فرستاده می‌شود؛ آن سرویس فقط IP سرور VPN را می‌بیند و مختصات سرور را برمی‌گرداند. فقط در همین حالت این سه دامنه همیشه از VPN می‌روند. حالت «دستی» و «خاموش» هیچ درخواستی نمی‌فرستند.
- **محدودیت‌ها:** فقط `navigator.geolocation` تغییر می‌کند؛ منطقهٔ زمانی، زبان و ساعت سیستم همان می‌مانند و سایت‌های سخت‌گیر می‌توانند ناهماهنگی را ببینند. جعل در فریم‌ها و صفحات `http/https` انجام می‌شود (نه صفحات داخلی مرورگر مثل `chrome://`).
- **WebRTC:** تنظیم مرورگر برای کل پروفایل اعمال می‌شود، نه فقط یک تب. اگر افزونهٔ دیگری WebRTC را کنترل کند، SAVpn هشدار می‌دهد و باید آن افزونه غیرفعال شود.
- نیازمند Chrome/Edge 111 یا بالاتر.

## 🛠 رفع اشکال

| مشکل | راه‌حل |
|---|---|
| «هلپر SAVpn نصب نیست» | `python install.py` را اجرا کنید و افزونه را reload کنید. |
| پورت 10808 اشغال است (مثلاً v2rayN) | خودکار پورت آزاد انتخاب می‌شود؛ یا در تنظیمات پورت را عوض کنید. |
| «ترافیک عبور نمی‌کند» | سرور/کانفیگ مشکل دارد؛ متن خطا (لاگ Xray) زیر دکمهٔ اتصال نمایش داده می‌شود. «تست واقعی» کانفیگ‌ها را امتحان کنید. |
| کانفیگ با `allowInsecure` | پشتیبانی می‌شود (Xray 26+ این گزینه را حذف کرده؛ هلپر به‌جایش گواهی را pin می‌کند). |

## ✅ تست‌شده

لینوکس + Xray 26 + Chromium: vless (ws، ws+tls، grpc، xhttp، httpupgrade، reality+vision)، vmess، trojan+tls، shadowsocks — از مسیر افزونه ← هلپر ← Xray ← مقصد؛ همچنین لیست‌های مسیریابی، فعال/غیرفعال‌سازی، پورت اشغال و پاک‌شدن پروکسی بعد از قطع.

ویندوز/مک روی ماشین نویسنده اجرا نشده؛ گزارش مشکل (Issue) استقبال می‌شود.

## 📦 انتشار نسخه

با زدن تگ (`git tag v1.3.0 && git push origin v1.3.0`) workflow گیت‌هاب یک فایل zip آمادهٔ نصب در بخش Releases می‌سازد.

راهنمای کامل آپلود: [`docs/GITHUB_GUIDE.md`](docs/GITHUB_GUIDE.md)

## ⚖️ حقوق

**© 2026 Sadroddin Aghaei — کلیهٔ حقوق محفوظ است.** (All rights reserved.)

کپی، تغییر، بازنشر یا فروش بدون اجازهٔ کتبی نویسنده مجاز نیست؛ جزئیات در [`LICENSE`](LICENSE).

مؤلفه‌های ثالث (Xray-core، فونت وزیرمتن) مجوز خودشان را دارند: [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

---

### English summary

SAVpn is a Chrome/Edge/Brave extension that routes **browser traffic** through your vless/vmess/trojan/shadowsocks configs using [Xray-core](https://github.com/XTLS/Xray-core). Import configs or subscription links, test real delay, connect in one click, and control routing with **multiple named VPN/direct lists that can be enabled or disabled individually**. New in 1.3: **GPS (geolocation) spoofing** that follows the connected server's location (or a manual position) and **WebRTC leak protection** applied while connected. Dark / OLED / Light themes. Xray runs through a small Python native-messaging host (`python install.py` downloads Xray and registers it). No telemetry.

Copyright © 2026 Sadroddin Aghaei. All rights reserved.

</div>
