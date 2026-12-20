# Third-party notices

SAVpn itself is © 2026 Sadroddin Aghaei (all rights reserved, see `LICENSE`).
The following third-party components are **not** covered by that notice:

| Component | Use | License |
|---|---|---|
| [Xray-core](https://github.com/XTLS/Xray-core) | Proxy engine. **Not bundled** — `install.py` downloads the official release from GitHub on the user's machine. | MPL-2.0 |
| [Vazirmatn](https://github.com/rastikerdar/vazirmatn) font (`extension/fonts/`) | UI font, bundled. | SIL Open Font License 1.1 (`extension/fonts/OFL.txt`) |
| IP geolocation APIs: ipwho.is, ipapi.co, get.geojs.io | Queried at runtime (through the VPN) only when GPS spoofing is set to *Auto*, to learn the server's location. Not bundled. | Their own terms of service |

"Chrome", "Edge", "Brave" and "Chromium" are trademarks of their respective owners.
