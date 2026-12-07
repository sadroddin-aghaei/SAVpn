// © 2026 Sadroddin Aghaei. All rights reserved.
import { parseSubscription } from './parse.js';
import { load, save, sha } from './store.js';

export const toEntry = async (p, subId) => ({
  id: await sha(p.link), subId: subId || null, name: p.name, protocol: p.protocol, server: p.server, port: p.port, link: p.link,
});

// Host access is optional: we only ask for the origin of a subscription URL the user adds.
export async function ensureOrigin(url) {
  const pattern = new URL(url).origin + '/*';
  if (await chrome.permissions.contains({ origins: [pattern] })) return true;
  return chrome.permissions.request({ origins: [pattern] }); // must be called from a user gesture
}

export async function updateSub(sub) {
  const r = await fetch(sub.url, { cache: 'no-store' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const list = parseSubscription(await r.text());
  if (!list.length) throw new Error('هیچ کانفیگ معتبری در سابسکریپشن پیدا نشد');
  const entries = await Promise.all(list.map((p) => toEntry(p, sub.id)));
  const st = await load();
  const ids = new Set(entries.map((e) => e.id));
  const keep = st.configs.filter((c) => c.subId !== sub.id && !ids.has(c.id));
  const subs = st.subs.map((s) => (s.id === sub.id ? { ...s, updated: Date.now(), count: entries.length } : s));
  await save({ configs: [...keep, ...entries], subs });
  return entries.length;
}

export async function updateAll() {
  const { subs } = await load();
  let ok = 0;
  for (const s of subs) { try { await updateSub(s); ok++; } catch {} }
  return ok;
}
