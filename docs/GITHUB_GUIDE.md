# آموزش آپلود SAVpn در گیت‌هاب (قدم‌به‌قدم)

این پروژه آمادهٔ آپلود است: `LICENSE` (حق کپی‌رایت Sadroddin Aghaei)، `.gitignore`، `README.md` با تصاویر و workflow انتشار خودکار را دارد.

## ۰) پیش‌نیازها
1. یک حساب در [github.com](https://github.com) بسازید.
2. **Git** را نصب کنید: <https://git-scm.com/downloads> (در ویندوز با گزینه‌های پیش‌فرض).
3. بررسی نصب: در Terminal / PowerShell بنویسید `git --version`.

## ۱) ساخت مخزن (Repository) خالی در گیت‌هاب
1. در گیت‌هاب بالا-راست روی **+** ← **New repository** بزنید.
2. **Repository name:** `SAVpn`
3. **Description:** `Chrome/Edge extension powered by Xray-core — vless/vmess/trojan/ss, subscriptions, per-site routing lists`
4. **Public** (برای نمایش عمومی) یا **Private** (فقط خودتان).
5. ⚠️ **هیچ‌کدام** از گزینه‌های «Add a README file»، «.gitignore» و «license» را تیک نزنید (فایل‌هایش را داریم).
6. **Create repository** را بزنید. صفحه‌ای با آدرس مخزن می‌آید، مثل:
   `https://github.com/USERNAME/SAVpn.git`

## ۲) معرفی خودتان به Git (فقط یک‌بار)
```bash
git config --global user.name "Sadroddin Aghaei"
git config --global user.email "ایمیل-حساب-گیت‌هاب-شما"
```

## ۳) آپلود پروژه
در Terminal وارد پوشهٔ پروژه شوید (همان پوشه‌ای که `README.md` و `extension` در آن است):

```bash
cd مسیر/SAVpn

git init
git add .
git commit -m "feat: SAVpn v1.2.0 - initial release"
git branch -M main
git remote add origin https://github.com/USERNAME/SAVpn.git
git push -u origin main
```
(به‌جای `USERNAME` نام کاربری گیت‌هاب خودتان.)

### احراز هویت (هنگام `git push`)
گیت‌هاب رمز عبور معمولی را قبول نمی‌کند. یکی از دو راه:
- **ساده‌تر:** نصب [GitHub CLI](https://cli.github.com/) و اجرای `gh auth login` (مرورگر باز می‌شود و تأیید می‌کنید)؛ سپس دوباره `git push -u origin main`.
- **Personal Access Token:** گیت‌هاب ← Settings ← Developer settings ← Personal access tokens ← *Fine-grained token* (یا Classic با دسترسی `repo`). هنگام درخواست Password، **توکن** را وارد کنید.

بعد از موفقیت، صفحهٔ مخزن را رفرش کنید؛ README با تصاویر نمایش داده می‌شود.

## ۴) جایگزینی USERNAME در README
نام کاربری (`sadroddin-aghaei`) و ایمیل قبلاً در `README.md`، `PRIVACY.md` و `store/LISTING.md` جایگذاری شده‌اند. سپس:
```bash
git add README.md
git commit -m "docs: set repository URL"
git push
```

## ۵) تنظیمات زیبا و حرفه‌ای مخزن
- بالای صفحهٔ مخزن، کنار **About** روی ⚙ بزنید: Description را بنویسید و **Topics** اضافه کنید:
  `chrome-extension` `xray` `v2ray` `vless` `vmess` `proxy` `manifest-v3`
- (اختیاری) در **Settings ← Social preview** یکی از تصاویر `docs/screenshots` را بگذارید.

## ۶) انتشار نسخه (Release) با فایل zip آماده
**روش خودکار (پیشنهادی):** workflow این پروژه با تگ کار می‌کند.
```bash
git tag v1.2.0
git push origin v1.2.0
```
بعد از ~۱ دقیقه در تب **Actions** اجرای workflow را می‌بینید و در **Releases** فایل `SAVpn-v1.2.0.zip` ظاهر می‌شود.

> اگر خطای دسترسی داد: Settings ← Actions ← General ← Workflow permissions ← **Read and write permissions** ← Save، و دوباره تگ بزنید.

**روش دستی:** Releases ← *Draft a new release* ← یک تگ (مثلاً `v1.2.0`) بسازید ← فایل zip را بکشید و رها کنید ← Publish.

## ۷) آپدیت‌های بعدی
هر بار که کدی را تغییر دادید:
```bash
git add .
git commit -m "توضیح کوتاه تغییر"
git push
```
برای نسخهٔ جدید: `version` را در `extension/manifest.json` و `CHANGELOG.md` بالا ببرید، commit کنید و تگ جدید بزنید (مثلاً `v1.3.0`).

## ۸) روش بدون Terminal (GitHub Desktop)
1. [GitHub Desktop](https://desktop.github.com/) را نصب کنید و وارد حسابتان شوید.
2. **File ← Add local repository** ← پوشهٔ SAVpn ← (اگر پرسید) *create a repository*.
3. پایین-چپ یک پیام commit بنویسید ← **Commit to main** ← **Publish repository** (تیک Private را به دلخواه بگذارید).

## ۹) روش آپلود مستقیم از وب (کم‌اشکال، ولی بدون تاریخچه)
در صفحهٔ مخزنِ خالی روی **uploading an existing file** بزنید و محتویات پوشه را بکشید. ⚠️ پوشه‌های مخفی مثل `.github` را باید جداگانه بکشید و حتماً خودِ **محتویات** پوشه را آپلود کنید نه فقط zip را.

## ۱۰) نکات مهم
- **حق کپی‌رایت:** فایل `LICENSE` یعنی «کلیهٔ حقوق محفوظ است». مخزن Public فقط برای مشاهده است؛ طبق قوانین گیت‌هاب افراد می‌توانند Fork کنند ولی اجازهٔ استفاده/بازنشر ندارند. اگر روزی خواستید متن‌باز شود، LICENSE را با MIT یا GPL عوض کنید.
- **هرگز commit نکنید:** لینک سابسکریپشن شخصی، کانفیگ‌های واقعی، فایل‌های `.pem`/`.key`. (کانفیگ‌ها داخل مرورگر ذخیره می‌شوند نه پوشهٔ پروژه، و `.gitignore` فایل‌های حساس را نادیده می‌گیرد.)
- فایل اجرایی **xray** داخل مخزن نیست و نباید باشد؛ `install.py` آن را از ریپوی رسمی دانلود می‌کند.
- اگر `git push` گفت `remote origin already exists`: `git remote set-url origin https://github.com/USERNAME/SAVpn.git`
- اگر گفت `failed to push ... fetch first` (چون چیزی در مخزن بود): `git pull --rebase origin main` سپس `git push`.
- اگر branch شما `master` است: `git branch -M main` را قبل از push بزنید.
