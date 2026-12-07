#!/usr/bin/env python3
# © 2026 Sadroddin Aghaei. All rights reserved.
"""Build SAVpn packages.
  python build.py          -> dist/SAVpn-<version>-store.zip   (upload this to Edge Add-ons / Chrome Web Store)
  python build.py --dev    -> also dist/SAVpn-dev/             (adds the fixed dev 'key' so the extension ID stays constant)
"""
import json, os, re, sys, zipfile, shutil
BASE = os.path.dirname(os.path.abspath(__file__)); EXT = os.path.join(BASE, "extension"); DIST = os.path.join(BASE, "dist")
m = json.load(open(os.path.join(EXT, "manifest.json"), encoding="utf-8"))

def check():
    errs = []
    if m.get("manifest_version") != 3: errs.append("manifest_version must be 3")
    if "key" in m: errs.append("remove 'key' from manifest.json before uploading to a store")
    if not re.fullmatch(r"\d+(\.\d+){0,3}", m.get("version", "")): errs.append("bad version")
    if len(m.get("description", "")) > 132: errs.append("description > 132 chars (store limit)")
    for p in set(list(m.get("icons", {}).values()) + list(m.get("action", {}).get("default_icon", {}).values())):
        if not os.path.isfile(os.path.join(EXT, p)): errs.append("missing icon " + p)
    for f in [m["background"]["service_worker"], m["action"]["default_popup"], m.get("options_page", "")]:
        if f and not os.path.isfile(os.path.join(EXT, f)): errs.append("missing file " + f)
    for root, _, files in os.walk(EXT):
        for f in files:
            if f.endswith(".js"):
                t = open(os.path.join(root, f), encoding="utf-8").read()
                if re.search(r"\beval\(|new Function\(|importScripts\(\s*['\"]https?:", t): errs.append("remote/eval code in " + f)
    return errs

errs = check()
if errs: print("\n".join("ERROR: " + e for e in errs)); sys.exit(1)
os.makedirs(DIST, exist_ok=True)
out = os.path.join(DIST, f"SAVpn-{m['version']}-store.zip")
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(EXT):
        for f in sorted(files):
            full = os.path.join(root, f); z.write(full, os.path.relpath(full, EXT).replace(os.sep, "/"))
print("store package:", out, f"({os.path.getsize(out)//1024} KB)")
if "--dev" in sys.argv:
    d = os.path.join(DIST, "SAVpn-dev"); shutil.rmtree(d, ignore_errors=True); shutil.copytree(EXT, d)
    mm = dict(m); mm["key"] = open(os.path.join(BASE, "dev", "dev-key.txt")).read().strip()
    json.dump(mm, open(os.path.join(d, "manifest.json"), "w", encoding="utf-8"), indent=2, ensure_ascii=False)
    print("dev build:", d)
