// © 2026 Sadroddin Aghaei. All rights reserved.
// Multiple named routing lists. type: 'vpn' (go through proxy) | 'direct' (bypass). Each can be enabled/disabled.
import { listHas, listRemove, listAdd } from './pac.js';

export const uid = () => (crypto.randomUUID ? crypto.randomUUID().slice(0, 8) : Math.random().toString(36).slice(2, 10));

export function migrate(st) {
  return [
    { id: 'direct-main', name: 'لیست مستقیم', type: 'direct', enabled: true, domains: st.bypassList || '' },
    { id: 'vpn-main', name: 'لیست VPN', type: 'vpn', enabled: true, domains: st.proxyList || '' },
  ];
}
export const effective = (lists, type) => lists.filter((l) => l.type === type && l.enabled).map((l) => l.domains).join('\n');

export function siteState(lists, host) {
  const has = (t) => lists.some((l) => l.type === t && l.enabled && listHas(l.domains, host));
  return has('direct') ? 'direct' : has('vpn') ? 'vpn' : 'default';
}
// move a host to default / direct / vpn (removes it from every list first)
export function setSite(lists, host, target) {
  lists = lists.map((l) => ({ ...l, domains: listRemove(l.domains, host) }));
  if (target === 'default') return lists;
  const type = target === 'direct' ? 'direct' : 'vpn';
  let q = lists.find((l) => l.type === type && l.enabled) || lists.find((l) => l.type === type);
  if (!q) { q = { id: uid(), name: type === 'direct' ? 'لیست مستقیم' : 'لیست VPN', type, enabled: true, domains: '' }; lists = [...lists, q]; }
  return lists.map((l) => (l.id === q.id ? { ...l, enabled: true, domains: listAdd(l.domains, host) } : l));
}

export const PRESETS = [
  { name: 'گوگل و یوتیوب', type: 'vpn', domains: 'google.com\ngoogleapis.com\ngstatic.com\nyoutube.com\nytimg.com\ngooglevideo.com\nggpht.com\ngoogleusercontent.com\nyoutu.be' },
  { name: 'تلگرام', type: 'vpn', domains: 'telegram.org\ntelegram.me\nt.me\ntelesco.pe\ncdn-telegram.org\ntdesktop.com' },
  { name: 'شبکه‌های اجتماعی', type: 'vpn', domains: 'instagram.com\ncdninstagram.com\nfacebook.com\nfbcdn.net\ntwitter.com\nx.com\ntwimg.com\nwhatsapp.com\nwhatsapp.net\nreddit.com\nredd.it' },
  { name: 'ابزارهای هوش مصنوعی', type: 'vpn', domains: 'openai.com\nchatgpt.com\noaistatic.com\nanthropic.com\nclaude.ai\ngemini.google.com\nperplexity.ai\nhuggingface.co' },
  { name: 'توسعه‌دهندگان', type: 'vpn', domains: 'github.com\ngithubusercontent.com\ngithub.io\nnpmjs.com\ndocker.com\ndocker.io\nstackoverflow.com\nstackexchange.com' },
  { name: 'سایت‌های ایرانی', type: 'direct', domains: 'ir\nshaparak.ir\nsnapp.ir\ndigikala.com\naparat.com\ndivar.ir\nbalad.ir' },
  { name: 'شبکه محلی و روتر', type: 'direct', domains: 'local\nlan\nrouter.asus.com\ntplinkwifi.net' },
];
