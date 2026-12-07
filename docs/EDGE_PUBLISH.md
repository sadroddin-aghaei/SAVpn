# Publishing to Microsoft Edge Add-ons — checklist
1. `python build.py` → upload `dist/SAVpn-<version>-store.zip` in Partner Center (Edge program → Create new extension).
2. GitHub username and contact email are already filled in `PRIVACY.md` and `store/LISTING.md`; push the repo so the privacy-policy URL is public.
3. Fill Availability / Properties / Store listings from `store/LISTING.md`; upload `store/logo-300.png` and `store/screenshots/*`.
4. Paste the "Notes for certification" block and add a temporary test config for the reviewers.
5. After the first submission, copy the extension ID Partner Center assigns, add it to `store_ids.txt`, commit, and tell users to re-run `python install.py --no-xray`.
6. Each update: bump `version` in `extension/manifest.json`, update CHANGELOG, rebuild, upload.
