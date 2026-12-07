// © 2026 Sadroddin Aghaei. All rights reserved.
import { parseLink, parseMany } from './lib/parse.js';
import { load, save } from './lib/store.js';
import { toEntry, updateSub, updateAll, ensureOrigin } from './lib/subs.js';
import { normalize, route } from './lib/pac.js';
import { icon, LOGO } from './lib/icons.js';
import { h, errText, toast, ago, initTheme, setTheme, THEMES } from './lib/ui.js';
import { sha } from './lib/store.js';

const $ = (id) => document.getElementById(id);
const send = (m) => chrome.runtime.sendMessage(m);
let st, s = { connected: false }, testing = new Set(), filter = '';
const tagCache = new Map();

document.querySelectorAll('[data-i]').forEach((e) => (e.innerHTML = icon(e.dataset.i)));
$('logo').innerHTML = LOGO;

// ---------- navigation ----------
function showPage() {
  const pg = (location.hash || '#configs').slice(1);
  const id = document.getElementById('pg-' + pg) ? pg : 'configs';
  document.querySelectorAll('section.pg').forEach((e) => e.classList.toggle('on', e.id === 'pg-' + id));
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('on', a.dataset.pg === id));
}
document.querySelectorAll('#nav a').forEach((a) => (a.onclick = () => (location.hash = a.dataset.pg)));
window.addEventListener('hashchange', showPage);

// ---------- configs ----------
function tags(c) {
  if (tagCache.has(c.id)) return tagCache.get(c.id);
  let t = [];
  try {
    const ss = parseLink(c.link).outbound.streamSettings;
    if (ss) { t = [ss.network]; if (ss.security) t.push(ss.security); } else t = ['tcp'];
  } catch {}
  tagCache.set(c.id, t); return t;
}
const pingChip = (id) => {
  if (testing.has(id)) return h('span', { class: 'chip', textContent: '…' });
  const p = st.pings[id];
  if (!p) return h('span', { class: 'mut', textContent: '—' });
  if (p.ms < 0) return h('span', { class: 'chip bad', textContent: 'ناموفق', title: p.err || '' });
  return h('span', { class: 'chip ' + (p.ms < 400 ? 'ok' : p.ms < 1000 ? 'warn' : 'bad'), textContent: '\u200E' + p.ms + ' ms' });
};

function renderConfigs() {
  $('nCfg').textContent = st.configs.length; $('nSub').textContent = st.subs.length;
  const q = filter.trim().toLowerCase();
  let list = st.configs.filter((c) => !q || (c.name + c.server + c.protocol).toLowerCase().includes(q));
  list = list.sort((a, b) => { // working configs first, by ping
    const pa = st.pings[a.id], pb = st.pings[b.id];
    const ra = pa ? (pa.ms < 0 ? 2e9 : pa.ms) : 1e9, rb = pb ? (pb.ms < 0 ? 2e9 : pb.ms) : 1e9;
    return ra - rb;
  });
  const box = $('cfgs'); box.replaceChildren();
  if (!st.configs.length) {
    box.append(h('div', { class: 'empty' }, h('b', { textContent: 'هنوز کانفیگی اضافه نشده' }), 'از دکمهٔ «افزودن» لینک کانفیگ بدهید یا در تب «سابسکریپشن‌ها» لینک اشتراک اضافه کنید.'));
    return;
  }
  for (const c of list) {
    const active = s.connected && s.configId === c.id;
    box.append(h('div', { class: 'row' + (active ? ' active' : '') },
      h('span', { class: 'badge', dataset: { p: c.protocol }, textContent: c.protocol }),
      h('div', { class: 'nm' }, h('b', { textContent: c.name, title: c.name }),
        h('span', {}, `${c.server}:${c.port}`, ...tags(c).map((t) => h('span', { class: 'tag', textContent: t })))),
      h('div', { class: 'pingc' }, pingChip(c.id)),
      h('button', { class: 'btn sm icon', title: 'تست واقعی', html: icon('activity'), onclick: () => testOne(c.id) }),
      h('button', { class: 'btn sm ' + (active ? 'danger' : 'pri'), textContent: active ? 'قطع' : 'اتصال', onclick: () => toggle(c) }),
      h('button', { class: 'btn sm icon ghost danger', title: 'حذف', html: icon('trash'), onclick: async () => { const x = await load(); await save({ configs: x.configs.filter((q) => q.id !== c.id) }); await reload(); } })));
  }
}

async function toggle(c) {
  const r = s.connected && s.configId === c.id ? await send({ type: 'disconnect' }) : (await save({ selected: c.id }), await send({ type: 'connect', id: c.id }));
  if (!r.ok) toast(errText({ message: r.error }).split('\n')[0], 'bad');
  await reload();
}
let rq; const rerender = () => (rq ||= requestAnimationFrame(() => { rq = 0; renderConfigs(); }));
async function testOne(id) {
  testing.add(id); rerender();
  const r = await send({ type: 'realtest', id });
  testing.delete(id); st = await load(); rerender();
  if (!r.ok && /not found|هلپر/i.test(r.error)) toast(errText({ message: r.error }), 'bad');
}
$('pingAll').onclick = async () => {
  $('pingAll').disabled = true;
  await Promise.all(st.configs.map((c) => testOne(c.id)));
  $('pingAll').disabled = false;
  const ok = Object.values(st.pings).filter((p) => p.ms >= 0).length;
  toast(`${ok} کانفیگ سالم از ${st.configs.length}`, ok ? 'ok' : 'bad');
};
$('q').oninput = (e) => { filter = e.target.value; renderConfigs(); };
$('toggleAdd').onclick = () => { const b = $('addBox'); b.style.display = b.style.display === 'none' ? '' : 'none'; };
$('addManual').onclick = async () => {
  const list = parseMany($('manual').value);
  if (!list.length) return toast('کانفیگ معتبری پیدا نشد', 'bad');
  const entries = await Promise.all(list.map((p) => toEntry(p, null)));
  const x = await load(); const map = new Map(x.configs.map((c) => [c.id, c]));
  entries.forEach((e) => map.set(e.id, e));
  await save({ configs: [...map.values()] });
  $('manual').value = ''; $('addBox').style.display = 'none'; toast(`${list.length} کانفیگ اضافه شد`, 'ok'); await reload();
};

// ---------- subscriptions ----------
function renderSubs() {
  const box = $('subs'); box.replaceChildren();
  if (!st.subs.length) { box.append(h('div', { class: 'empty' }, h('b', { textContent: 'سابسکریپشنی وجود ندارد' }), 'لینک اشتراک سرویس خود را بالا وارد کنید.')); return; }
  for (const sub of st.subs) {
    box.append(h('div', { class: 'row' },
      h('span', { class: 'ico chip pri', html: icon('link') }),
      h('div', { class: 'nm' }, h('b', { textContent: sub.name || new URL(sub.url).hostname }),
        h('span', {}, h('span', { textContent: sub.url.length > 56 ? sub.url.slice(0, 56) + '…' : sub.url }))),
      h('span', { class: 'chip', textContent: (sub.count ?? 0) + ' کانفیگ' }),
      h('span', { class: 'mut small', textContent: 'بروزرسانی: ' + ago(sub.updated) }),
      h('button', { class: 'btn sm icon', title: 'بروزرسانی', html: icon('refresh'), onclick: async (e) => {
        const btn = e.currentTarget; btn.disabled = true;
        try { await ensureOrigin(sub.url); toast((await updateSub(sub)) + ' کانفیگ دریافت شد', 'ok'); } catch (er) { toast(errText(er), 'bad'); }
        await reload(); } }),
      h('button', { class: 'btn sm icon ghost danger', title: 'حذف سابسکریپشن و کانفیگ‌هایش', html: icon('trash'), onclick: async () => {
        const x = await load(); await save({ subs: x.subs.filter((q) => q.id !== sub.id), configs: x.configs.filter((c) => c.subId !== sub.id) }); await reload(); } })));
  }
}
$('addSub').onclick = async () => {
  const url = $('subUrl').value.trim();
  if (!/^https?:\/\//i.test(url)) return toast('لینک نامعتبر است', 'bad');
  $('addSub').disabled = true;
  try { if (!(await ensureOrigin(url))) { $('addSub').disabled = false; return toast('برای دریافت سابسکریپشن، اجازهٔ دسترسی به این آدرس لازم است', 'bad'); } }
  catch { $('addSub').disabled = false; return toast('لینک نامعتبر است', 'bad'); }
  const sub = { id: await sha(url), url, name: $('subName').value.trim() };
  const x = await load();
  if (!x.subs.some((q) => q.id === sub.id)) await save({ subs: [...x.subs, sub] });
  try { toast((await updateSub(sub)) + ' کانفیگ استخراج شد', 'ok'); $('subUrl').value = $('subName').value = ''; }
  catch (e) { toast(errText(e), 'bad'); }
  $('addSub').disabled = false; await reload();
};
$('updAll').onclick = async () => { $('updAll').disabled = true; const n = await updateAll(); toast(`${n} سابسکریپشن بروز شد`, n ? 'ok' : 'bad'); $('updAll').disabled = false; await reload(); };

// ---------- routing (multiple lists) ----------
import { uid, PRESETS } from './lib/lists.js';
const open = new Set();
async function mutate(fn) {
  const x = await load();
  await save({ lists: fn(x.lists.map((l) => ({ ...l }))) });
  send({ type: 'reapply' }); st = await load();
}
const countOf = (l) => normalize(l.domains).length;

function listCard(l) {
  const isOpen = open.has(l.id);
  const dim = l.type === 'vpn' && st.mode === 'all';
  const card = h('div', { class: 'lcard' + (l.enabled ? '' : ' off') + (dim ? ' dim' : '') });
  const chipC = h('span', { class: 'chip', textContent: countOf(l) + ' دامنه' });
  card.append(h('div', { class: 'lhd' },
    h('label', { class: 'tgl', title: 'فعال / غیرفعال' }, h('input', { type: 'checkbox', checked: l.enabled, onchange: async (e) => { await mutate((a) => a.map((x) => (x.id === l.id ? { ...x, enabled: e.target.checked } : x))); renderLists(); } }), h('span')),
    h('input', { class: 'lname', value: l.name, title: 'نام لیست', onchange: (e) => mutate((a) => a.map((x) => (x.id === l.id ? { ...x, name: e.target.value.trim() || l.name } : x))) }),
    chipC,
    h('button', { class: 'btn sm icon ghost', title: 'ویرایش دامنه‌ها', html: icon('chevron'), style: isOpen ? 'transform:rotate(180deg)' : '', onclick: () => { isOpen ? open.delete(l.id) : open.add(l.id); renderLists(); } }),
    h('button', { class: 'btn sm icon ghost', title: 'کپی لیست', html: icon('copy'), onclick: async () => { await mutate((a) => [...a, { ...l, id: uid(), name: l.name + ' (کپی)' }]); renderLists(); } }),
    h('button', { class: 'btn sm icon ghost danger', title: 'حذف لیست', html: icon('trash'), onclick: async () => { if (!confirm(`لیست «${l.name}» حذف شود؟`)) return; await mutate((a) => a.filter((x) => x.id !== l.id)); renderLists(); } })));
  if (isOpen) {
    let t;
    const ta = h('textarea', { class: 'input code', rows: 8, spellcheck: false, value: l.domains, placeholder: 'example.com\n*.example.org\n# توضیح',
      oninput: () => { chipC.textContent = normalize(ta.value).length + ' دامنه'; clearTimeout(t); t = setTimeout(() => mutate((a) => a.map((x) => (x.id === l.id ? { ...x, domains: ta.value } : x))).then(testRoute), 400); } });
    card.append(h('div', { class: 'lbody' }, ta));
  }
  return card;
}
function renderLists() {
  for (const [type, id] of [['vpn', 'listsVpn'], ['direct', 'listsDirect']]) {
    const box = $(id); box.replaceChildren();
    const arr = st.lists.filter((l) => l.type === type);
    if (!arr.length) box.append(h('div', { class: 'empty' }, 'لیستی وجود ندارد. از دکمه‌های بالا یا «قالب‌های آماده» یکی بسازید.'));
    arr.forEach((l) => box.append(listCard(l)));
  }
  const n = st.lists.filter((l) => l.type === 'vpn' && l.enabled).length;
  $('vpnNote').textContent = st.mode === 'only' ? `${n} لیست فعال` : 'در حالت «همه از VPN» اثری ندارند';
  $('vpnNote').className = 'chip ' + (st.mode === 'only' ? 'ok' : 'warn');
  testRoute();
}
function renderRouting() {
  document.querySelectorAll('#modes .mode').forEach((b) => b.classList.toggle('on', b.dataset.mode === st.mode));
  renderLists();
}
document.querySelectorAll('#modes .mode').forEach((b) => (b.onclick = async () => { await save({ mode: b.dataset.mode }); send({ type: 'reapply' }); await reload(); }));
const newList = (type) => async () => {
  const id = uid(); open.add(id);
  await mutate((a) => [...a, { id, name: (type === 'vpn' ? 'لیست VPN ' : 'لیست مستقیم ') + (a.filter((x) => x.type === type).length + 1), type, enabled: true, domains: '' }]);
  renderLists();
};
$('newVpn').onclick = newList('vpn'); $('newDirect').onclick = newList('direct');
$('presetBtn').onclick = () => {
  const box = $('presets'); box.style.display = box.style.display === 'none' ? '' : 'none';
  const c = $('presetChips'); c.replaceChildren();
  for (const p of PRESETS) c.append(h('button', { class: 'lchip ' + p.type + ' on', title: p.domains.split('\n').slice(0, 6).join('، ') + ' …', onclick: async () => {
    if (st.lists.some((l) => l.name === p.name)) return toast('این قالب قبلاً اضافه شده', 'bad');
    await mutate((a) => [...a, { id: uid(), name: p.name, type: p.type, enabled: true, domains: p.domains }]); renderLists(); toast('«' + p.name + '» اضافه شد', 'ok'); } }, h('i'), `${p.name} (${p.type === 'vpn' ? 'VPN' : 'مستقیم'})`));
};
$('exportL').onclick = () => {
  const blob = new Blob([JSON.stringify({ app: 'SAVpn', version: 1, lists: st.lists }, null, 2)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: 'savpn-lists.json' }); document.body.append(a); a.click(); a.remove();
};
$('importL').onclick = () => $('importFile').click();
$('importFile').onchange = async (e) => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const j = JSON.parse(await f.text());
    const ok = (j.lists || []).filter((l) => l && (l.type === 'vpn' || l.type === 'direct') && typeof l.domains === 'string');
    if (!ok.length) throw new Error('فایل معتبر نیست');
    await mutate((a) => [...a, ...ok.map((l) => ({ id: uid(), name: String(l.name || 'لیست واردشده').slice(0, 60), type: l.type, enabled: l.enabled !== false, domains: l.domains }))]);
    renderLists(); toast(ok.length + ' لیست وارد شد', 'ok');
  } catch (er) { toast('ورود ناموفق: ' + er.message, 'bad'); }
};
function testRoute() {
  let v = $('testHost').value.trim(); const c = $('testRes');
  if (!v) { c.className = 'chip'; c.textContent = '—'; return; }
  try { v = new URL(/^[a-z]+:\/\//i.test(v) ? v : 'http://' + v).hostname; } catch {}
  const r = route(v, st); c.className = 'chip ' + (r === 'VPN' ? 'ok' : 'pri'); c.textContent = r === 'VPN' ? 'از VPN می‌رود' : 'مستقیم باز می‌شود';
}
$('testHost').oninput = testRoute;

// ---------- settings ----------
function renderSettings() {
  $('socksPort').value = st.socksPort; $('autoUpdate').value = String(st.autoUpdate); $('testUrl').value = st.testUrl;
  const box = $('themes'); box.replaceChildren();
  for (const t of THEMES) box.append(h('button', { class: st.theme === t.id ? 'on' : '', onclick: async () => { await setTheme(t.id); await reload(); } },
    h('div', { class: 'sw', dataset: { t: t.id } }, h('i'), h('i'), h('i')), h('span', { textContent: t.label })));
}
$('socksPort').onchange = async () => { const p = +$('socksPort').value; if (p >= 1024 && p <= 65535) { await save({ socksPort: p }); toast('ذخیره شد', 'ok'); } };
$('autoUpdate').onchange = async () => { await save({ autoUpdate: +$('autoUpdate').value }); send({ type: 'schedule' }); toast('ذخیره شد', 'ok'); };
$('testUrl').onchange = async () => { const v = $('testUrl').value.trim(); if (v && !/^http:\/\//i.test(v)) return toast('فقط آدرس http پشتیبانی می‌شود', 'bad'); await save({ testUrl: v }); toast('ذخیره شد', 'ok'); };

// ---------- live status ----------
function renderLive() {
  $('liveDot').className = 'dot' + (s.connected ? ' on' : '');
  const c = st.configs.find((x) => x.id === s.configId);
  $('liveTxt').textContent = s.connected ? 'متصل · ' + (c ? c.name : '') : 'قطع';
  $('liveTxt').style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
}
async function reload() {
  [st, s] = await Promise.all([load(), send({ type: 'status' })]);
  renderConfigs(); renderSubs(); renderRouting(); renderSettings(); renderLive();
}
(async () => {
  await initTheme(); showPage(); await reload();
  let last = '';
  setInterval(async () => {
    s = await send({ type: 'status' });
    const k = s.connected + ':' + s.configId; renderLive();
    if (k !== last) { last = k; st = await load(); renderConfigs(); }
  }, 2000);
})();
