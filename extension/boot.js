// © 2026 Sadroddin Aghaei. All rights reserved.
// Runs before first paint (non-module) so the saved theme is applied without flashing.
(function () {
  try {
    var t = localStorage.getItem('theme') || 'dark';
    if (t === 'auto') t = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    document.documentElement.dataset.theme = t;
  } catch (e) { document.documentElement.dataset.theme = 'dark'; }
})();
