// © 2026 Sadroddin Aghaei. All rights reserved.
// Parsers for vless:// vmess:// trojan:// ss:// links and subscriptions -> Xray outbound
const dec = new TextDecoder();

export function b64(s) {
  s = s.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  return dec.decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
}
const safeDec = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const qs = (s) => Object.fromEntries(new URLSearchParams(s || ''));

function stream(net, sec, q) {
  net = { h2: 'http', splithttp: 'xhttp' }[net] || net || 'tcp';
  const s = { network: net };
  const host = q.host || '';
  const path = q.path || '/';
  switch (net) {
    case 'ws': s.wsSettings = { path, headers: host ? { Host: host } : {} }; break;
    case 'grpc': s.grpcSettings = { serviceName: q.serviceName || q.path || '', multiMode: q.mode === 'multi' }; break;
    case 'http': s.httpSettings = { path, host: host ? host.split(',') : [] }; break;
    case 'httpupgrade': s.httpupgradeSettings = { path, host }; break;
    case 'xhttp':
      s.xhttpSettings = { path, host, mode: q.mode || 'auto' };
      if (q.extra) { try { s.xhttpSettings.extra = JSON.parse(q.extra); } catch {} }
      break;
    case 'kcp': s.kcpSettings = { header: { type: q.headerType || 'none' }, seed: q.seed || q.path || undefined }; break;
    case 'tcp':
      if (q.headerType === 'http') {
        s.tcpSettings = { header: { type: 'http', request: { path: path.split(','), headers: { Host: host ? host.split(',') : [] } } } };
      }
      break;
  }
  if (sec === 'tls') {
    s.security = 'tls';
    s.tlsSettings = {
      serverName: q.sni || q.peer || q.host || undefined,
      fingerprint: q.fp || undefined,
      alpn: q.alpn ? q.alpn.split(',') : undefined,
      allowInsecure: (q.allowInsecure === '1' || q.allowInsecure === 'true' || q.insecure === '1') || undefined,
    };
  } else if (sec === 'reality') {
    s.security = 'reality';
    s.realitySettings = { serverName: q.sni || '', fingerprint: q.fp || 'chrome', publicKey: q.pbk || '', shortId: q.sid || '', spiderX: q.spx || '' };
  }
  return s;
}

function uriLink(proto, link) {
  const r = /^\w+:\/\/([^@]+)@(\[[^\]]+\]|[^:\/?#]+):(\d+)\/?\??([^#]*)#?(.*)$/.exec(link);
  if (!r) throw new Error('invalid ' + proto + ' link');
  const user = safeDec(r[1]);
  const server = r[2].replace(/^\[|\]$/g, '');
  const port = +r[3];
  const q = qs(r[4]);
  const name = safeDec(r[5]) || `${server}:${port}`;
  let outbound;
  if (proto === 'vless') {
    outbound = {
      protocol: 'vless',
      settings: { vnext: [{ address: server, port, users: [{ id: user, encryption: q.encryption || 'none', flow: q.flow || undefined }] }] },
      streamSettings: stream(q.type, q.security || 'none', q),
    };
  } else {
    outbound = {
      protocol: 'trojan',
      settings: { servers: [{ address: server, port, password: user }] },
      streamSettings: stream(q.type, q.security || 'tls', q),
    };
  }
  return { name, protocol: proto, server, port, outbound };
}

function vmessLink(link) {
  const j = JSON.parse(b64(link.slice(8)));
  const server = j.add, port = +j.port;
  const q = { host: j.host, path: j.path, sni: j.sni, alpn: j.alpn, fp: j.fp, headerType: j.type, mode: j.type === 'multi' ? 'multi' : undefined };
  return {
    name: j.ps || `${server}:${port}`, protocol: 'vmess', server, port,
    outbound: {
      protocol: 'vmess',
      settings: { vnext: [{ address: server, port, users: [{ id: j.id, alterId: +j.aid || 0, security: j.scy || 'auto' }] }] },
      streamSettings: stream(j.net, j.tls === 'tls' ? 'tls' : 'none', q),
    },
  };
}

function ssLink(link) {
  let rest = link.slice(5), name = '';
  const h = rest.indexOf('#');
  if (h >= 0) { name = safeDec(rest.slice(h + 1)); rest = rest.slice(0, h); }
  const qi = rest.indexOf('?');
  if (qi >= 0) rest = rest.slice(0, qi);
  rest = rest.replace(/\/$/, '');
  let userinfo, hostport;
  if (rest.includes('@')) {
    const at = rest.lastIndexOf('@');
    userinfo = rest.slice(0, at); hostport = rest.slice(at + 1);
    userinfo = userinfo.includes(':') ? safeDec(userinfo) : b64(safeDec(userinfo));
  } else {
    const all = b64(rest), at = all.lastIndexOf('@');
    userinfo = all.slice(0, at); hostport = all.slice(at + 1);
  }
  const ci = userinfo.indexOf(':');
  const method = userinfo.slice(0, ci), password = userinfo.slice(ci + 1);
  const hp = /^(\[[^\]]+\]|[^:]+):(\d+)$/.exec(hostport);
  if (!hp) throw new Error('invalid ss link');
  const server = hp[1].replace(/^\[|\]$/g, ''), port = +hp[2];
  return {
    name: name || `${server}:${port}`, protocol: 'ss', server, port,
    outbound: { protocol: 'shadowsocks', settings: { servers: [{ address: server, port, method, password }] } },
  };
}

export function parseLink(raw) {
  const link = raw.trim();
  const m = /^([a-z0-9]+):\/\//i.exec(link);
  if (!m) throw new Error('not a link');
  const proto = m[1].toLowerCase();
  let p;
  if (proto === 'vmess') p = vmessLink(link);
  else if (proto === 'ss') p = ssLink(link);
  else if (proto === 'vless' || proto === 'trojan') p = uriLink(proto, link);
  else throw new Error('unsupported protocol: ' + proto);
  p.outbound.tag = 'proxy';
  p.link = link;
  return p;
}

export function parseMany(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const l = line.trim();
    if (!l) continue;
    try { out.push(parseLink(l)); } catch {}
  }
  return out;
}

export function parseSubscription(text) {
  let t = text.trim();
  if (!/:\/\//.test(t)) { try { t = b64(t); } catch {} }
  return parseMany(t);
}
