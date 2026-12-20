// © 2026 Sadroddin Aghaei. All rights reserved.
// MAIN world (document_start): replaces navigator.geolocation with the configured position and, optionally, blocks WebRTC.
(() => {
  'use strict';
  const EV = '__savpn_cfg';
  let cfg = null; const waiters = [];
  const flush = () => { while (waiters.length) { try { waiters.shift()(); } catch {} } };
  const ready = (fn) => (cfg ? fn() : waiters.push(fn));
  const fallback = setTimeout(() => { cfg = cfg || { geo: { mode: 'real' }, rtc: { block: false } }; flush(); }, 2500);
  window.addEventListener(EV, (e) => {
    try { cfg = JSON.parse(e.detail); } catch { return; }
    clearTimeout(fallback); flush();
  });

  // ---- make our replacements look native ----
  const nativeToString = Function.prototype.toString;
  const fakeSrc = new WeakMap();
  const toStr = { toString() { const s = fakeSrc.get(this); return s !== undefined ? s : nativeToString.call(this); } }.toString;
  fakeSrc.set(toStr, 'function toString() { [native code] }');
  Object.defineProperty(Function.prototype, 'toString', { value: toStr, writable: true, configurable: true });
  const native = (fn, name, len) => {
    Object.defineProperty(fn, 'name', { value: name, configurable: true });
    Object.defineProperty(fn, 'length', { value: len, configurable: true });
    fakeSrc.set(fn, `function ${name}() { [native code] }`);
    return fn;
  };
  const put = (obj, key, value) => Object.defineProperty(obj, key, { value, writable: true, configurable: true, enumerable: true });

  // ---- geolocation ----
  const G = window.Geolocation && window.Geolocation.prototype;
  if (G) {
    const orig = { gcp: G.getCurrentPosition, wp: G.watchPosition, cw: G.clearWatch };
    const rnd = (m) => (Math.random() - 0.5) * 2 * m;
    const M = 1 / 111320; // degrees per metre

    function makePos(g) {
      const acc = Math.round(((g.acc || 25) + Math.random() * 15) * 10) / 10;
      const lat = g.lat + rnd(6 * M), lon = g.lon + rnd(6 * M / Math.max(0.2, Math.cos(g.lat * Math.PI / 180)));
      const coords = Object.create((window.GeolocationCoordinates || {}).prototype || Object.prototype);
      const vals = { latitude: lat, longitude: lon, accuracy: acc, altitude: null, altitudeAccuracy: null, heading: null, speed: null };
      for (const k in vals) Object.defineProperty(coords, k, { value: vals[k], enumerable: true });
      Object.defineProperty(coords, 'toJSON', { value: () => ({ ...vals }) });
      const pos = Object.create((window.GeolocationPosition || {}).prototype || Object.prototype);
      Object.defineProperty(pos, 'coords', { value: coords, enumerable: true });
      Object.defineProperty(pos, 'timestamp', { value: Date.now(), enumerable: true });
      Object.defineProperty(pos, 'toJSON', { value: () => ({ coords: coords.toJSON(), timestamp: pos.timestamp }) });
      return pos;
    }
    function makeErr(code, message) {
      const e = Object.create((window.GeolocationPositionError || {}).prototype || Object.prototype);
      const c = { PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 };
      Object.defineProperty(e, 'code', { value: code, enumerable: true });
      Object.defineProperty(e, 'message', { value: message, enumerable: true });
      for (const k in c) Object.defineProperty(e, k, { value: c[k], enumerable: true });
      return e;
    }
    const need = (n, fname, args) => { if (args.length < 1) throw new TypeError(`Failed to execute '${fname}' on 'Geolocation': 1 argument required, but only 0 present.`); if (typeof args[0] !== 'function') throw new TypeError(`Failed to execute '${fname}' on 'Geolocation': The callback provided as parameter 1 is not a function.`); };
    const deny = (error) => { if (typeof error === 'function') error(makeErr(1, 'User denied Geolocation')); };

    put(G, 'getCurrentPosition', native(function getCurrentPosition(success, error, options) {
      need(1, 'getCurrentPosition', arguments);
      const self = this, args = arguments;
      ready(() => {
        const g = cfg.geo;
        if (g.mode === 'real') return orig.gcp.apply(self, args);
        setTimeout(() => (g.mode === 'spoof' ? success(makePos(g)) : deny(error)), 120 + Math.random() * 380);
      });
    }, 'getCurrentPosition', 1));

    let wid = 0; const watches = new Map();
    put(G, 'watchPosition', native(function watchPosition(success, error, options) {
      need(1, 'watchPosition', arguments);
      const self = this, args = arguments, id = ++wid, w = { real: null, timer: 0 };
      watches.set(id, w);
      ready(() => {
        if (!watches.has(id)) return;
        if (cfg.geo.mode === 'real') { w.real = orig.wp.apply(self, args); return; }
        const tick = () => { const g = cfg.geo; if (g.mode === 'spoof') success(makePos(g)); else if (g.mode === 'deny') { deny(error); clearInterval(w.timer); } };
        setTimeout(() => { if (watches.has(id)) { tick(); w.timer = setInterval(tick, 6000); } }, 150 + Math.random() * 300);
      });
      return id;
    }, 'watchPosition', 1));

    put(G, 'clearWatch', native(function clearWatch(id) {
      const w = watches.get(id);
      if (!w) return orig.cw.apply(this, arguments);
      watches.delete(id); clearInterval(w.timer);
      if (w.real !== null) orig.cw.call(this, w.real);
    }, 'clearWatch', 1));
  }

  // ---- permission status should agree with what we answer ----
  const PQ = window.Permissions && window.Permissions.prototype;
  if (PQ && PQ.query) {
    const oq = PQ.query;
    put(PQ, 'query', native(function query(desc) {
      const p = oq.apply(this, arguments);
      if (!desc || desc.name !== 'geolocation') return p;
      return p.then((st) => new Promise((res) => ready(() => {
        const m = cfg.geo.mode;
        if (m === 'real') return res(st);
        const state = m === 'spoof' ? 'granted' : 'denied';
        res(new Proxy(st, {
          get: (t, k) => (k === 'state' ? state : (() => { const v = Reflect.get(t, k, t); return typeof v === 'function' ? v.bind(t) : v; })()),
          set: (t, k, v) => { t[k] = v; return true; },
        }));
      })));
    }, 'query', 1));
  }

  // ---- WebRTC: optional hard block (the browser-level IP policy is applied by the background worker regardless) ----
  for (const name of ['RTCPeerConnection', 'webkitRTCPeerConnection']) {
    const Orig = window[name];
    if (!Orig) continue;
    const W = native(function (...args) {
      if (!new.target) throw new TypeError(`Failed to construct '${name}': Please use the 'new' operator, this DOM object constructor cannot be called as a function.`);
      if (cfg && cfg.rtc && cfg.rtc.block) throw new DOMException('WebRTC is not available.', 'NotSupportedError');
      return Reflect.construct(Orig, args, new.target === W ? Orig : new.target);
    }, name, 0);
    W.prototype = Orig.prototype;
    Object.setPrototypeOf(W, Orig);
    Object.defineProperty(Orig.prototype, 'constructor', { value: W, writable: true, configurable: true });
    Object.defineProperty(window, name, { value: W, writable: true, configurable: true });
  }
})();
