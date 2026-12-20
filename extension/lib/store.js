// © 2026 Sadroddin Aghaei. All rights reserved.
import { migrate, effective } from './lists.js';

export const DEFAULTS = {
  lists: null, // [{id,name,type:'vpn'|'direct',enabled,domains}] - see lib/lists.js
  configs: [], subs: [], selected: null, pings: {},
  mode: 'all', proxyList: '',
  bypassList: '# سایت‌های ایرانی مستقیم باز شوند\nir\n',
  socksPort: 10808, testUrl: '', autoUpdate: 6, theme: 'dark',
  geoMode: 'off',            // 'off' | 'auto' (match the connected server's location) | 'manual'
  geoManual: { lat: null, lon: null, label: '' }, geoAlways: false,
  webrtc: 'auto',            // 'off' | 'auto' (no leaks while connected) | 'block' (disable WebRTC while connected)
};
// proxyList / bypassList in the returned object are DERIVED from the enabled lists (legacy keys only used for migration)
export async function load() {
  const st = await chrome.storage.local.get(DEFAULTS);
  if (!Array.isArray(st.lists)) { st.lists = migrate(st); await chrome.storage.local.set({ lists: st.lists }); }
  return { ...st, proxyList: effective(st.lists, 'vpn'), bypassList: effective(st.lists, 'direct') };
}
export const save = (o) => chrome.storage.local.set(o);
export const sha = async (s) => {
  const b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join('');
};
