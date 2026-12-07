// © 2026 Sadroddin Aghaei. All rights reserved.
import { icon } from './icons.js';
import { load, save } from './store.js';

export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'dataset') Object.assign(e.dataset, v);
    else e[k] = v;
  }
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(k);
  return e;
}
export const ic = (name) => h('span', { html: icon(name), style: 'display:inline-flex' });

export function errText(e) {
  const m = e?.message || String(e || '');
  if (/native messaging host not found|forbidden|not found/i.test(m) && !/xray/i.test(m))
    return 'هلپر SAVpn نصب نیست. فایل install.py را اجرا کنید (راهنما در README).';
  return m;
}

let box;
export function toast(text, kind = '') {
  box ||= document.body.appendChild(h('div', { id: 'toasts' }));
  const t = box.appendChild(h('div', { class: 'toast ' + kind, textContent: text }));
  setTimeout(() => t.remove(), 3200);
}

export function ago(ts) {
  if (!ts) return 'هرگز';
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return 'همین الان';
  if (s < 3600) return Math.floor(s / 60) + ' دقیقه پیش';
  if (s < 86400) return Math.floor(s / 3600) + ' ساعت پیش';
  return Math.floor(s / 86400) + ' روز پیش';
}

// ---- themes ----
export const THEMES = [
  { id: 'dark', label: 'تیره', icon: 'moon' },
  { id: 'oled', label: 'OLED', icon: 'oled' },
  { id: 'light', label: 'روشن', icon: 'sun' },
  { id: 'auto', label: 'خودکار', icon: 'auto' },
];
export function applyTheme(t) {
  let r = t;
  if (t === 'auto') r = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  document.documentElement.dataset.theme = r;
  try { localStorage.setItem('theme', t); } catch {}
}
export async function initTheme() { const { theme } = await load(); applyTheme(theme); return theme; }
export async function setTheme(t) { applyTheme(t); await save({ theme: t }); }
export async function cycleTheme() {
  const { theme } = await load();
  const order = ['dark', 'oled', 'light'];
  const next = order[(order.indexOf(theme) + 1) % order.length];
  await setTheme(next); return next;
}
