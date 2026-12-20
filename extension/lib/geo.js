// © 2026 Sadroddin Aghaei. All rights reserved.
// Exit-IP geolocation (so the spoofed GPS matches the server you are connected to) + manual city presets.
import { GEO_HOSTS } from './pac.js';

// Each provider is queried THROUGH the proxy (the PAC always proxies GEO_HOSTS while geoMode = auto).
const num = (v) => (v === null || v === undefined || v === '' ? NaN : +v);
export const PROVIDERS = [
  { url: 'https://ipwho.is/', parse: (j) => (j.success === false ? null : { ip: j.ip, country: j.country, cc: j.country_code, city: j.city, lat: num(j.latitude), lon: num(j.longitude), tz: j.timezone && j.timezone.id }) },
  { url: 'https://ipapi.co/json/', parse: (j) => (j.error ? null : { ip: j.ip, country: j.country_name, cc: j.country_code, city: j.city, lat: num(j.latitude), lon: num(j.longitude), tz: j.timezone }) },
  { url: 'https://get.geojs.io/v1/ip/geo.json', parse: (j) => ({ ip: j.ip, country: j.country, cc: j.country_code, city: j.city, lat: num(j.latitude), lon: num(j.longitude), tz: j.timezone }) },
];
export const validCoords = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);

export async function lookupExit(fetchFn = fetch, providers = PROVIDERS, timeout = 8000) {
  let last = 'no provider answered';
  for (const p of providers) {
    const ac = new AbortController(); const t = setTimeout(() => ac.abort(), timeout);
    try {
      const r = await fetchFn(p.url, { signal: ac.signal, cache: 'no-store', credentials: 'omit' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const x = p.parse(await r.json());
      if (x && validCoords(x.lat, x.lon)) return x;
      last = 'invalid response from ' + new URL(p.url).hostname;
    } catch (e) { last = (e && e.name === 'AbortError') ? 'timeout' : (e && e.message) || String(e); }
    finally { clearTimeout(t); }
  }
  throw new Error(last);
}

// manual picks: [label, lat, lon]
export const CITIES = [
  ['Frankfurt, DE', 50.1109, 8.6821], ['Amsterdam, NL', 52.3676, 4.9041], ['London, UK', 51.5074, -0.1278],
  ['Paris, FR', 48.8566, 2.3522], ['Zurich, CH', 47.3769, 8.5417], ['Stockholm, SE', 59.3293, 18.0686],
  ['Helsinki, FI', 60.1699, 24.9384], ['Istanbul, TR', 41.0082, 28.9784], ['Dubai, AE', 25.2048, 55.2708],
  ['New York, US', 40.7128, -74.006], ['Los Angeles, US', 34.0522, -118.2437], ['Toronto, CA', 43.6532, -79.3832],
  ['Tokyo, JP', 35.6762, 139.6503], ['Singapore, SG', 1.3521, 103.8198], ['Hong Kong, HK', 22.3193, 114.1694],
  ['Seoul, KR', 37.5665, 126.978], ['Sydney, AU', -33.8688, 151.2093], ['Mumbai, IN', 19.076, 72.8777],
];

// What the page-side scripts should do. mode: 'real' (untouched) | 'spoof' | 'deny' (never leak the real position)
export function computeSpoof(st, connected, exit) {
  const geo = { mode: 'real' };
  if (st.geoMode === 'manual') {
    const m = st.geoManual || {};
    if ((connected || st.geoAlways) && validCoords(+m.lat, +m.lon)) Object.assign(geo, { mode: 'spoof', lat: +m.lat, lon: +m.lon });
  } else if (st.geoMode === 'auto' && connected) {
    if (exit && exit.status === 'ok') Object.assign(geo, { mode: 'spoof', lat: exit.lat, lon: exit.lon });
    else geo.mode = 'deny'; // lookup pending/failed: fail closed instead of leaking the real position
  }
  return { geo, rtc: { block: connected && st.webrtc === 'block' } };
}
export { GEO_HOSTS };
