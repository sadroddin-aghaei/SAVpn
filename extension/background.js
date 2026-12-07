// © 2026 Sadroddin Aghaei. All rights reserved.
import { parseLink } from './lib/parse.js';
import { buildPac } from './lib/pac.js';
import { load, save } from './lib/store.js';
import { updateAll } from './lib/subs.js';

const HOST = 'com.savpn.host';
let port = null, nextId = 1;
const pending = new Map();
let state = { connected: false, configId: null, error: null, since: null, verify: null, busy: null, port: null };

function badge() {
  chrome.action.setBadgeText({ text: state.connected ? 'ON' : '' });
  chrome.action.setBadgeBackgroundColor({ color: '#16a34a' });
}
const clearProxy = () => chrome.proxy.settings.clear({ scope: 'regular' });

// A (re)started service worker has no live Xray -> never leave a dead proxy behind.
clearProxy(); badge(); schedule();

async function schedule() {
  const { autoUpdate } = await load();
  await chrome.alarms.clear('subs');
  if (autoUpdate > 0) chrome.alarms.create('subs', { periodInMinutes: autoUpdate * 60, delayInMinutes: 5 });
}
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'subs') updateAll(); });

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
  state = { connected: false, configId: null, error: err, since: null, verify: null, busy: null };
  badge();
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
  state = { connected: true, configId, error: null, since: Date.now(), verify: null, busy: null, port: used };
  await applyProxy();
  badge();
  verify(); // async: result shows up in status
}

async function disconnect() {
  await clearProxy();
  try { if (port) await call({ cmd: 'stop' }, 5000); } catch {}
  if (port) { port.disconnect(); port = null; }
  state = { connected: false, configId: null, error: null, since: null, verify: null, busy: null };
  badge();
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
      case 'tcping': { const r = await call({ cmd: 'tcping', host: msg.host, port: msg.port }, 8000); return { ok: true, ms: r.ms }; }
      case 'realtest': return { ok: true, ms: await realtest(msg.id) };
      case 'best': return { ok: true, ...(await connectBest()) };
    }
    return { ok: false, error: 'unknown message' };
  })().then(send, (e) => { state.busy = null; send({ ok: false, error: e.message }); });
  return true;
});
