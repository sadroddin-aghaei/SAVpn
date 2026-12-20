// © 2026 Sadroddin Aghaei. All rights reserved.
// Routing: which sites go through the local Xray SOCKS proxy and which go DIRECT.
export function normLine(l) {
  return l.replace(/#.*/, '').trim().toLowerCase()
    .replace(/^[a-z]+:\/\//, '').replace(/^domain:/, '').replace(/[\/:].*$/, '').replace(/^\*\./, '').replace(/^\./, '');
}
export const normalize = (text) => (text || '').split(/\r?\n/).map(normLine).filter(Boolean);

// helpers used by the popup to edit lists line by line
export const listHas = (text, host) => normalize(text).includes(host);
export const listRemove = (text, host) => (text || '').split(/\r?\n/).filter((l) => normLine(l) !== host).join('\n');
export const listAdd = (text, host) => (listHas(text, host) ? text : ((text || '').replace(/\s*$/, '') + '\n' + host + '\n').replace(/^\n/, ''));

const PRIVATE = /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2[0-9]|3[01])\.)/;
function matchList(host, list) {
  for (const d of list) {
    if (d.includes('*') || d.includes('?')) {
      const re = new RegExp('^' + d.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
      if (re.test(host)) return true;
    } else if (host === d || host.endsWith('.' + d)) return true;
  }
  return false;
}
// IP-geolocation services: always proxied while geoMode = auto, so they report the EXIT ip, not the real one
export const GEO_HOSTS = ['ipwho.is', 'ipapi.co', 'get.geojs.io'];

// mirrors the PAC below; used by the UI to show where a site goes
export function route(host, { mode, proxyList, bypassList, geoMode }) {
  host = (host || '').toLowerCase();
  if (!host.includes('.') || PRIVATE.test(host)) return 'DIRECT';
  if (geoMode === 'auto' && GEO_HOSTS.includes(host)) return 'VPN';
  if (matchList(host, normalize(bypassList))) return 'DIRECT';
  if (mode === 'only') return matchList(host, normalize(proxyList)) ? 'VPN' : 'DIRECT';
  return 'VPN';
}

// mode "all":  everything via proxy, except bypassList (direct)
// mode "only": only proxyList via proxy, everything else direct (bypassList still wins)
export function buildPac({ mode, proxyList, bypassList, socksPort, geoMode }) {
  const P = `SOCKS5 127.0.0.1:${socksPort}; SOCKS 127.0.0.1:${socksPort}`;
  return `function FindProxyForURL(url, host) {
  host = host.toLowerCase();
  var P = ${JSON.stringify(P)}, D = "DIRECT";
  var bypass = ${JSON.stringify(normalize(bypassList))};
  var only = ${JSON.stringify(normalize(proxyList))};
  var mode = ${JSON.stringify(mode)};
  var geo = ${JSON.stringify(geoMode === 'auto' ? GEO_HOSTS : [])};
  function m(list) {
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (d.indexOf("*") >= 0 || d.indexOf("?") >= 0) { if (shExpMatch(host, d)) return true; }
      else if (host === d || (host.length > d.length && host.substr(host.length - d.length - 1) === "." + d)) return true;
    }
    return false;
  }
  if (isPlainHostName(host) || host === "localhost" || /^(127\\.|10\\.|192\\.168\\.|169\\.254\\.|172\\.(1[6-9]|2[0-9]|3[01])\\.)/.test(host)) return D;
  for (var g = 0; g < geo.length; g++) if (host === geo[g]) return P;
  if (m(bypass)) return D;
  if (mode === "only") return m(only) ? P : D;
  return P;
}`;
}
