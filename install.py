#!/usr/bin/env python3
# © 2026 Sadroddin Aghaei. All rights reserved.
"""SAVpn installer: downloads Xray-core and registers the native messaging host
for Chrome / Edge / Chromium / Brave.   Usage: python install.py [--uninstall] [--no-xray] [--ext-id <store-extension-id>]"""
import io, json, os, platform, re, stat, sys, urllib.request, zipfile

DEV_ID = "aejbfpmdppnlfmemlccjdjnnblihnnej"   # fixed ID of the dev build (build.py --dev)

def ext_ids():
    """Dev ID + store IDs. Store IDs come from --ext-id <id> (repeatable) or store_ids.txt (one per line)."""
    ids = [DEV_ID]
    a = sys.argv
    ids += [a[i + 1] for i, x in enumerate(a) if x == "--ext-id" and i + 1 < len(a)]
    f = os.path.join(os.path.dirname(os.path.abspath(__file__)), "store_ids.txt")
    if os.path.isfile(f):
        ids += [l.split("#")[0].strip() for l in open(f, encoding="utf-8")]
    out = []
    for i in ids:
        if re.fullmatch(r"[a-p]{32}", i or "") and i not in out: out.append(i)
    return out
HOST = "com.savpn.host"
BASE = os.path.dirname(os.path.abspath(__file__))
HOST_DIR = os.path.join(BASE, "host")
IS_WIN = os.name == "nt"
SYS = platform.system()

def xray_asset():
    m = platform.machine().lower()
    arm = m in ("arm64", "aarch64")
    if IS_WIN: return "Xray-windows-arm64-v8a.zip" if arm else "Xray-windows-64.zip"
    if SYS == "Darwin": return "Xray-macos-arm64-v8a.zip" if arm else "Xray-macos-64.zip"
    return "Xray-linux-arm64-v8a.zip" if arm else "Xray-linux-64.zip"

def download_xray():
    dst = os.path.join(HOST_DIR, "xray")
    exe = os.path.join(dst, "xray.exe" if IS_WIN else "xray")
    if os.path.isfile(exe):
        print("xray already present:", exe); return
    url = f"https://github.com/XTLS/Xray-core/releases/latest/download/{xray_asset()}"
    print("downloading", url)
    data = urllib.request.urlopen(url, timeout=120).read()
    os.makedirs(dst, exist_ok=True)
    zipfile.ZipFile(io.BytesIO(data)).extractall(dst)
    if not IS_WIN: os.chmod(exe, os.stat(exe).st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
    print("xray installed:", exe)

def launcher():
    py, host = sys.executable, os.path.join(HOST_DIR, "savpn_host.py")
    if IS_WIN:
        p = os.path.join(HOST_DIR, "savpn_host.bat")
        open(p, "w").write(f'@echo off\r\n"{py}" "{host}"\r\n')
    else:
        p = os.path.join(HOST_DIR, "savpn_host.sh")
        open(p, "w").write(f'#!/bin/sh\nexec "{py}" "{host}"\n')
        os.chmod(p, 0o755)
    return p

def manifest(path):
    return {"name": HOST, "description": "SAVpn native host (Xray launcher)", "path": path,
            "type": "stdio", "allowed_origins": [f"chrome-extension://{i}/" for i in ext_ids()]}

def unix_dirs():
    h = os.path.expanduser("~")
    if SYS == "Darwin":
        b = os.path.join(h, "Library", "Application Support")
        rel = ["Google/Chrome", "Microsoft Edge", "Chromium", "BraveSoftware/Brave-Browser"]
    else:
        b = os.path.join(h, ".config")
        rel = ["google-chrome", "microsoft-edge", "chromium", "BraveSoftware/Brave-Browser"]
    return [os.path.join(b, r, "NativeMessagingHosts") for r in rel]

WIN_KEYS = [r"Software\Google\Chrome\NativeMessagingHosts", r"Software\Microsoft\Edge\NativeMessagingHosts",
            r"Software\Chromium\NativeMessagingHosts", r"Software\BraveSoftware\Brave-Browser\NativeMessagingHosts"]

def register(path):
    mpath = os.path.join(HOST_DIR, HOST + ".json")
    json.dump(manifest(path), open(mpath, "w"), indent=2)
    if IS_WIN:
        import winreg
        for k in WIN_KEYS:
            with winreg.CreateKey(winreg.HKEY_CURRENT_USER, k + "\\" + HOST) as key:
                winreg.SetValueEx(key, "", 0, winreg.REG_SZ, mpath)
    else:
        for d in unix_dirs():
            os.makedirs(d, exist_ok=True)
            json.dump(manifest(path), open(os.path.join(d, HOST + ".json"), "w"), indent=2)
    print("native host registered")

def unregister():
    if IS_WIN:
        import winreg
        for k in WIN_KEYS:
            try: winreg.DeleteKey(winreg.HKEY_CURRENT_USER, k + "\\" + HOST)
            except OSError: pass
    else:
        for d in unix_dirs():
            try: os.remove(os.path.join(d, HOST + ".json"))
            except OSError: pass
    print("native host unregistered")

if __name__ == "__main__":
    if "--uninstall" in sys.argv: unregister(); sys.exit()
    if "--no-xray" not in sys.argv: download_xray()
    register(launcher())
    print("\nDone. Now load the 'extension' folder in chrome://extensions (Developer mode -> Load unpacked).")
