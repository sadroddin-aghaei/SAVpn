// © 2026 Sadroddin Aghaei. All rights reserved.
import { parseLink } from './lib/parse.js';
import { buildPac } from './lib/pac.js';
import { load, save } from './lib/store.js';
import { updateAll } from './lib/subs.js';
import { lookupExit, computeSpoof } from './lib/geo.js';

const HOST = 'com.savpn.host';
let port = null, nextId = 1;
const pending = new Map();
let state = { connected: false, configId: null, error: null, since: null, verify: null, busy: null, port: null, exit: null, rtc: null };

function badge() {
  chrome.action.setBadgeText({ text: state.connected ? 'ON' : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#16a34a' });
}
const clearProxy = () => chrome.proxy.settings.clear({ scope: 'regular' });

// A (re)started service worker has no live Xray -> never leave a dead proxy / spoof / WebRTC policy behind.
clearProxy(); badge(); schedule(); applyPrivacy();

async function schedule() {
  const { autoUpdate } = await load();
  await chrome.alarms.clear('subs');
  if (autoUpdate > 0) chrome.alarms.create('subs', { periodInMinutes: autoUpdate * 60, delayInMinutes: 5 });
}
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'subs') updateAll(); });

// ---------- privacy: WebRTC policy + GPS spoof ----------
function rtcApi() { return chrome.privacy && chrome.privacy.network && chrome.privacy.network.webRTCIPHandlingPolicy; }
async function applyRtc() {
  const api = rtcApi(); if (!api) return;
  const st = await load();
  try {
    // While a SOCKS proxy is active Chrome cannot send WebRTC UDP through it, so STUN/ICE would otherwise reveal the real
    // public + LAN address. disable_non_proxied_udp only allows WebRTC traffic that goes through the proxy.
    if (state.connected && st.webrtc !== 'off') await api.set({ value: 'disable_non_proxied_udp' });
    else await api.clear({});
  } catch {}
  try { const r = await api.get({}); state.rtc = { value: r.value, level: r.levelOfControl }; } catch { state.rtc = null; }
}
async function publishSpoof() {
  const st = await load();
  await chrome.storage.local.set({ spoof: computeSpoof(st, state.connected, state.exit) });
}
async function lookupGeo() {
  const id = state.configId;
  state.exit = { status: 'pending' };
  await publishSpoof();
  let res;
  try { res = { status: 'ok', ...(await lookupExit()), at: Date.now() }; }
  catch (e) { res = { status: 'fail', error: e.message }; }
  if (state.connected && state.configId === id) { state.exit = res; await publishSpoof(); }
}
async function applyPrivacy() {
  await applyRtc();
  const st = await load();
  if (state.connected && st.geoMode === 'auto' && (!state.exit || state.exit.status === 'fail')) lookupGeo();
  else await publishSpoof();
}

// ---------- native host ----------
function ensurePort() {
  if (port) return;
  port = chrome.runtime.connectNative(HOST);
  port.onMessage.addListener((m) => {
    if (m.id && pending.has(m.id)) {
      const p = pending.get(m.id); clearTimeout(p.t); pending.delete(m.id);
      m.ok === false ? p.rej(new Error(m.error)) : p.res(m);
    } else if (m.event === 'exited') onExit(m.error || 'xray متوقف شد');
  });
  port.onDisconnect.addListener(() => {
    const err = chrome.runtime.lastError?.message;
    port = null;
    for (const p of pending.values()) { clearTimeout(p.t); p.rej(new Error(err || 'ارتباط با هلپر قطع شد')); }
    pending.clear();
    if (state.connected) onExit(err || 'ارتباط با هلپر قطع شد');
  });
}
function call(msg, timeout = 15000) {
  return new Promise((res, rej) => {
    ensurePort();
    const id = nextId++;
    const t = setTimeout(() => { pending.delete(id); rej(new Error('timeout')); }, timeout);
    pending.set(id, { res, rej, t });
    port.postMessage({ ...msg, id });
  });
}

async function onExit(err) {
  await clearProxy();
  state = { connected: false, configId: null, error: err, since: null, verify: null, busy: null, exit: null, rtc: null };
  badge(); applyPrivacy();
}
async function applyProxy() {
  const st = await load();
  await chrome.proxy.settings.set({ scope: 'regular', value: { mode: 'pac_script', pacScript: { data: buildPac({ ...st, socksPort: state.port || st.socksPort }) } } });
}

// serialize ping writes so parallel tests don't overwrite each other
let pingQ = Promise.resolve();
const setPing = (id, v) => (pingQ = pingQ.then(async () => {
  const { pings } = await chrome.storage.local.get({ pings: {} });
  pings[id] = { ...v, t: Date.now() };
  await chrome.storage.local.set({ pings });
}).catch(() => {}));

async function realtest(id) {
  const st = await load();
  const cfg = st.configs.find((c) => c.id === id);
  if (!cfg) throw new Error('کانفیگ پیدا نشد');
  try {
    const r = await call({ cmd: 'realtest', outbound: parseLink(cfg.link).outbound, url: st.testUrl || undefined }, 25000);
    await setPing(id, { ms: r.ms });
    return r.ms;
  } catch (e) {
    await setPing(id, { ms: -1, err: e.message.split('\n')[0].slice(0, 120) });
    throw e;
  }
}

async function verify() {
  if (!state.connected) return;
  state.verify = { status: 'pending' };
  const id = state.configId;
  try {
    const st = await load();
    const r = await call({ cmd: 'proxytest', port: state.port || st.socksPort, url: st.testUrl || undefined }, 20000);
    if (state.configId === id) state.verify = { status: 'ok', ms: r.ms };
  } catch (e) {
    if (state.configId === id && state.connected) state.verify = { status: 'fail', error: e.message };
  }
}

async function connect(configId) {
  const st = await load();
  const cfg = st.configs.find((c) => c.id === configId);
  if (!cfg) throw new Error('کانفیگ پیدا نشد');
  const parsed = parseLink(cfg.link);
  if (state.connected) await disconnect();
  state.error = null;
  let used = st.socksPort;
  try {
    used = (await call({ cmd: 'start', outbound: parsed.outbound, port: st.socksPort }, 25000)).port || used;
  } catch (e) {
    if (port) { port.disconnect(); port = null; }
    throw e;
  }
  state = { connected: true, configId, error: null, since: Date.now(), verify: null, busy: null, port: used, exit: null, rtc: null };
  await applyRtc(); // before any page can open a connection through the new proxy
  await applyProxy();
  badge();
  verify(); // async: result shows up in status
  applyPrivacy(); // WebRTC policy + exit-IP lookup / GPS spoof
}

async function disconnect() {
  await clearProxy();
  try { if (port) await call({ cmd: 'stop' }, 5000); } catch {}
  if (port) { port.disconnect(); port = null; }
  state = { connected: false, configId: null, error: null, since: null, verify: null, busy: null, exit: null, rtc: null };
  badge();
  await applyPrivacy(); // restores the browser's own WebRTC policy and the real geolocation
}

// test configs in parallel (host limits concurrency) and connect to the fastest
async function connectBest() {
  const st = await load();
  const list = st.configs.slice(0, 24);
  if (!list.length) throw new Error('کانفیگی وجود ندارد');
  state.busy = { done: 0, total: list.length };
  const res = await Promise.all(list.map(async (c) => {
    try { return { c, ms: await realtest(c.id) }; } catch { return { c, ms: -1 }; }
    finally { if (state.busy) state.busy.done++; }
  }));
  state.busy = null;
  const ok = res.filter((r) => r.ms >= 0).sort((a, b) => a.ms - b.ms);
  if (!ok.length) throw new Error('هیچ‌کدام از کانفیگ‌ها پاسخ ندادند. اینترنت/سرورها را بررسی کنید.');
  await save({ selected: ok[0].c.id });
  await connect(ok[0].c.id);
  return { name: ok[0].c.name, ms: ok[0].ms };
}

chrome.runtime.onMessage.addListener((msg, _s, send) => {
  (async () => {
    switch (msg.type) {
      case 'status': return { ok: true, ...state };
      case 'connect': await connect(msg.id); return { ok: true };
      case 'disconnect': await disconnect(); return { ok: true };
      case 'reapply': if (state.connected) await applyProxy(); return { ok: true };
      case 'schedule': await schedule(); return { ok: true };
      case 'privacy': if (state.connected) await applyProxy(); await applyPrivacy(); return { ok: true };
      case 'geo-refresh': if (!state.connected) throw new Error('ابتدا به یک کانفیگ وصل شوید'); await lookupGeo(); return { ok: true, exit: state.exit };
      case 'tcping': { const r = await call({ cmd: 'tcping', host: msg.host, port: msg.port }, 8000); return { ok: true, ms: r.ms }; }
      case 'realtest': return { ok: true, ms: await realtest(msg.id) };
      case 'best': return { ok: true, ...(await connectBest()) };
    }
    return { ok: false, error: 'unknown message' };
  })().then(send, (e) => { state.busy = null; send({ ok: false, error: e.message }); });
  return true;
});
