// © 2026 Sadroddin Aghaei. All rights reserved.
import { load, save } from './lib/store.js';
import { icon, LOGO } from './lib/icons.js';
import { h, errText, initTheme, cycleTheme, THEMES } from './lib/ui.js';
import { route } from './lib/pac.js';
import { siteState, setSite } from './lib/lists.js';
import { validCoords } from './lib/geo.js';

const $ = (id) => document.getElementById(id);
const send = (m) => chrome.runtime.sendMessage(m);
let st, s, host = '', local = null, tick;

document.querySelectorAll('[data-i]').forEach((e) => (e.innerHTML = icon(e.dataset.i)));
$('logo').innerHTML = LOGO;
const themeIcon = (t) => ($('theme').innerHTML = icon(THEMES.find((x) => x.id === t)?.icon || 'moon'));

const pingChip = (p) => {
  if (!p) return null;
  if (p.ms < 0) return h('span', { class: 'chip bad', textContent: 'ناموفق', title: p.err || '' });
  return h('span', { class: 'chip ' + (p.ms < 400 ? 'ok' : p.ms < 1000 ? 'warn' : 'bad'), textContent: '\u200E' + p.ms + ' ms' });
};
const fmt = (ms) => { const t = Math.floor(ms / 1000), p = (n) => String(n).padStart(2, '0'); return `${p(Math.floor(t / 3600))}:${p(Math.floor(t / 60) % 60)}:${p(t % 60)}`; };
const cfgName = () => st.configs.find((c) => c.id === (s.configId || $('cfg').value))?.name || '';

function renderStatus() {
  const busy = local || s.busy;
  $('power').dataset.s = busy ? 'busy' : s.connected ? 'on' : 'off';
  $('power').disabled = !st.configs.length;
  const t = $('stTitle');
  t.className = 'st-title' + (s.connected && !busy ? ' on' : '');
  clearInterval(tick);
  if (s.busy) { t.textContent = 'در حال تست کانفیگ‌ها'; $('stSub').textContent = `${s.busy.done} از ${s.busy.total}`; }
  else if (local) { t.textContent = local; $('stSub').textContent = ''; }
  else if (s.connected) {
    t.textContent = 'متصل';
    $('stSub').replaceChildren(h('span', { class: 'timer', textContent: fmt(Date.now() - s.since) }), ' · ' + cfgName());
    tick = setInterval(() => { const e = $('stSub').firstChild; if (e) e.textContent = fmt(Date.now() - s.since); }, 1000);
  } else { t.textContent = 'قطع'; $('stSub').textContent = st.configs.length ? 'آمادهٔ اتصال' : 'ابتدا یک کانفیگ یا سابسکریپشن اضافه کنید'; }

  const v = $('verify'); v.replaceChildren();
  if (s.connected && !busy && s.verify) {
    if (s.verify.status === 'pending') v.append(h('span', { class: 'chip', textContent: 'در حال بررسی مسیر…' }));
    else if (s.verify.status === 'ok') v.append(h('span', { class: 'chip ok', html: icon('check') + ' ترافیک عبور می‌کند · \u200E' + s.verify.ms + ' ms' }));
    else v.append(h('span', { class: 'chip bad', html: icon('alert') + ' ترافیک عبور نمی‌کند' }));
  }
  const err = (s.verify?.status === 'fail' && s.connected) ? s.verify.error : s.error;
  $('err').textContent = err ? errText({ message: err }) : '';
}

function renderConfigs() {
  const sel = $('cfg'); sel.replaceChildren();
  sel.disabled = s.connected || !st.configs.length;
  if (!st.configs.length) sel.append(h('option', { textContent: '— کانفیگی وجود ندارد —' }));
  const cur = s.configId || st.selected;
  for (const c of st.configs) {
    const p = st.pings[c.id];
    sel.append(h('option', { value: c.id, selected: c.id === cur, textContent: `${c.protocol.toUpperCase()} · ${c.name}${p ? (p.ms < 0 ? ' · ✗' : ' · ' + p.ms + 'ms') : ''}` }));
  }
  $('best').disabled = s.connected || !st.configs.length;
  showPing();
}
function showPing() { const p = st.pings[$('cfg').value]; const c = pingChip(p); $('cfgPing').replaceChildren(...(c ? [c] : [])); }

function renderRouting() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('on', b.dataset.mode === st.mode));
  $('modeHint').textContent = st.mode === 'all'
    ? 'همه از VPN؛ به‌جز لیست‌های مستقیم فعال. (لیست‌های VPN در این حالت اثر ندارند)'
    : 'فقط لیست‌های VPN فعال از VPN می‌روند؛ لیست‌های مستقیم همیشه اولویت دارند.';
  const box = $('listChips'); box.replaceChildren();
  for (const l of st.lists) {
    box.append(h('button', {
      class: 'lchip ' + l.type + (l.enabled ? ' on' : '') + (l.type === 'vpn' && st.mode === 'all' ? ' dim' : ''),
      title: (l.type === 'vpn' ? 'لیست VPN' : 'لیست مستقیم') + ' — کلیک برای فعال/غیرفعال',
      onclick: async () => {
        await save({ lists: st.lists.map((x) => (x.id === l.id ? { ...x, enabled: !x.enabled } : x)) });
        send({ type: 'reapply' }); await refresh(false);
      },
    }, h('i'), l.name));
  }
  $('socks').textContent = `SOCKS5 127.0.0.1:${s.port || st.socksPort}`;
  const card = $('siteCard');
  card.style.display = host ? '' : 'none';
  if (!host) return;
  $('fav').textContent = host[0];
  $('siteName').textContent = host;
  const r = route(host, st);
  const c = $('siteRoute'); c.className = 'chip ' + (r === 'VPN' ? 'ok' : ''); c.textContent = r === 'VPN' ? 'از VPN' : 'مستقیم';
  const cur = siteState(st.lists, host);
  document.querySelectorAll('#siteSeg button').forEach((b) => {
    b.className = b.dataset.v === cur ? 'on ' + (b.dataset.v === 'vpn' ? 'ok' : b.dataset.v === 'direct' ? 'pri' : '') : '';
  });
}

function renderPrivacy() {
  document.querySelectorAll('#geoSeg button').forEach((b) => b.classList.toggle('on', b.dataset.g === st.geoMode));
  document.querySelectorAll('#rtcSeg button').forEach((b) => b.classList.toggle('on', b.dataset.r === st.webrtc));
  const hint = $('privHint'); let text = '', cls = '';
  const ex = s.exit, m = st.geoManual || {};
  if (s.connected && s.rtc && s.rtc.level === 'controlled_by_other_extensions' && st.webrtc !== 'off') { text = 'افزونهٔ دیگری WebRTC را کنترل می‌کند؛ محافظت اعمال نشد.'; cls = 'bad'; }
  else if (st.geoMode === 'auto') {
    if (!s.connected) text = 'مکان سرور بعد از اتصال اعمال می‌شود.';
    else if (!ex || ex.status === 'pending') text = 'در حال تشخیص مکان سرور…';
    else if (ex.status === 'fail') { text = 'تشخیص مکان ناموفق؛ مکان واقعی شما مسدود شد.'; cls = 'bad'; }
    else { text = 'GPS: ' + ([ex.city, ex.country].filter(Boolean).join('، ') || 'مکان سرور'); cls = 'ok'; }
  } else if (st.geoMode === 'manual') {
    if (!validCoords(+m.lat, +m.lon)) { text = 'مختصات را در «جزئیات» وارد کنید.'; cls = 'bad'; }
    else if (!s.connected && !st.geoAlways) text = 'مکان دستی بعد از اتصال اعمال می‌شود.';
    else { text = 'GPS: ' + (m.label || `${(+m.lat).toFixed(3)}, ${(+m.lon).toFixed(3)}`); cls = 'ok'; }
  }
  hint.className = 'mut small ' + cls; hint.textContent = text; hint.style.direction = '';
}

async function refresh(full = true) {
  [st, s] = await Promise.all([load(), send({ type: 'status' })]);
  if (full) renderConfigs();
  renderStatus(); renderRouting(); renderPrivacy();
}

$('power').onclick = async () => {
  if (local || s.busy) return;
  const wasOn = s.connected;
  local = wasOn ? 'در حال قطع…' : 'در حال اتصال…'; renderStatus();
  const r = wasOn ? await send({ type: 'disconnect' }) : (await save({ selected: $('cfg').value }), await send({ type: 'connect', id: $('cfg').value }));
  local = null; await refresh();
  if (!r.ok) $('err').textContent = errText({ message: r.error });
};
$('best').onclick = async () => {
  local = 'در حال تست…'; renderStatus();
  const r = await send({ type: 'best' });
  local = null; await refresh();
  if (!r.ok) $('err').textContent = errText({ message: r.error });
};
$('cfg').onchange = () => { save({ selected: $('cfg').value }); st.selected = $('cfg').value; showPing(); };
document.querySelectorAll('#modeSeg button').forEach((b) => (b.onclick = async () => {
  await save({ mode: b.dataset.mode }); send({ type: 'reapply' }); await refresh(false);
}));
document.querySelectorAll('#siteSeg button').forEach((b) => (b.onclick = async () => {
  await save({ lists: setSite(st.lists, host, b.dataset.v) }); send({ type: 'reapply' }); await refresh(false);
}));
const savePriv = async (o) => { await save(o); await send({ type: 'privacy' }); await refresh(false); };
document.querySelectorAll('#geoSeg button').forEach((b) => (b.onclick = async () => {
  await savePriv({ geoMode: b.dataset.g });
  if (b.dataset.g === 'manual' && !validCoords(+(st.geoManual || {}).lat, +(st.geoManual || {}).lon)) chrome.tabs.create({ url: chrome.runtime.getURL('options.html#privacy') });
}));
document.querySelectorAll('#rtcSeg button').forEach((b) => (b.onclick = () => savePriv({ webrtc: b.dataset.r })));
$('privLink').onclick = async (e) => { e.preventDefault(); await chrome.tabs.create({ url: chrome.runtime.getURL('options.html#privacy') }); };
$('theme').onclick = async () => themeIcon(await cycleTheme());
$('settings').onclick = $('optLink').onclick = (e) => { e.preventDefault(); chrome.runtime.openOptionsPage(); };
$('listsLink').onclick = async (e) => { e.preventDefault(); await chrome.tabs.create({ url: chrome.runtime.getURL('options.html#routing') }); };

(async () => {
  themeIcon(await initTheme());
  try {
    const [t] = await chrome.tabs.query({ active: true, currentWindow: true });
    const u = new URL(t.url); if (/^https?:$/.test(u.protocol)) host = u.hostname.replace(/^www\./, '');
  } catch {}
  if (!host) host = new URLSearchParams(location.search).get('host') || '';
  await refresh();
  setInterval(async () => {
    if (document.hidden) return;
    s = await send({ type: 'status' }); renderStatus();
    if (!local && !s.busy) { st = await load(); showPing(); renderPrivacy(); }
  }, 1000);
})();
