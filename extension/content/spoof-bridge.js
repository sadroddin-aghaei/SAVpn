// © 2026 Sadroddin Aghaei. All rights reserved.
// ISOLATED world: reads the effective spoof settings (written by the background worker) and hands them to the page-side script.
(() => {
  const EV = '__savpn_cfg';
  const DEF = { geo: { mode: 'real' }, rtc: { block: false } };
  const push = (v) => { try { window.dispatchEvent(new CustomEvent(EV, { detail: JSON.stringify(v || DEF) })); } catch {} };
  try {
    chrome.storage.local.get({ spoof: DEF }).then((r) => push(r.spoof), () => push(DEF));
    chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.spoof) push(c.spoof.newValue); });
  } catch { push(DEF); }
})();
