/* Les règles de la météo, sans aucun affichage : les tests peuvent tout vérifier ici. */
export const GENRES = { clair: ['Ciel dégagé', 'Clear'], peu: ['Quelques nuages', 'Partly cloudy'], couvert: ['Couvert', 'Overcast'], brouillard: ['Brouillard', 'Fog'], bruine: ['Bruine', 'Drizzle'], pluie: ['Pluie', 'Rain'], neige: ['Neige', 'Snow'], orage: ['Orage', 'Thunderstorm'] };
export function genre(code) { return code <= 1 ? 'clair' : code === 2 ? 'peu' : code === 3 ? 'couvert' : code <= 48 ? 'brouillard' : code <= 57 ? 'bruine' : code <= 67 ? 'pluie' : code <= 77 ? 'neige' : code <= 82 ? 'pluie' : code <= 86 ? 'neige' : 'orage'; }
/* Un jour « de bruine » où il ne tombe presque rien est annoncé couvert, pas pluvieux. */
export const genreJour = (code, mm) => (code >= 51 && code < 95 && mm < 0.2 ? 'couvert' : genre(code));

/* ---- Où est le soleil ? Hauteur et direction en degrés, à un quart de degré près ---- */
export function soleil(lat, lon, ts) {
  const r = Math.PI / 180, n = ts / 86400 + 2440587.5 - 2451545, L = (280.46 + 0.9856474 * n) % 360, g = ((357.528 + 0.9856003 * n) % 360) * r, l = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r, e = 23.439 * r;
  const dec = Math.asin(Math.sin(e) * Math.sin(l)), asc = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), h = (((18.697374558 + 24.06570982441908 * n) % 24) * 15 + lon) * r - asc, p = lat * r;
  return { haut: Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(h)) / r, azimut: (Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(p) - Math.tan(dec) * Math.cos(p)) / r + 540) % 360 };
}

/* ---- Mots et unités ---- */
export const degres = (c, f) => Math.round(f ? c * 1.8 + 32 : c) || 0;
const V = [['nord', 'north'], ['nord-est', 'northeast'], ['est', 'east'], ['sud-est', 'southeast'], ['sud', 'south'], ['sud-ouest', 'southwest'], ['ouest', 'west'], ['nord-ouest', 'northwest']];
export const direction = (d) => V[Math.round(d / 45) % 8];
export const vent = (k) => (k < 6 ? ['Presque pas de vent', 'Hardly any wind'] : k < 20 ? ['Petite brise', 'Light breeze'] : k < 39 ? ['Les branches bougent', 'Branches are moving'] : k < 62 ? ['Vent fort, difficile à parapluie', 'Strong wind, hard on umbrellas'] : ['Tempête, restez à l\'abri', 'Gale, stay indoors']);
export const uv = (u) => (u < 3 ? ['Faible, rien à prévoir', 'Low, nothing to do'] : u < 6 ? ['Modéré, crème en plein soleil', 'Moderate, sunscreen in full sun'] : u < 8 ? ['Fort, crème et chapeau', 'High, sunscreen and hat'] : ['Très fort, évitez midi', 'Very high, avoid midday']);
export const air = (a) => (a <= 20 ? ['Très bon', 'Very good'] : a <= 40 ? ['Bon', 'Good'] : a <= 60 ? ['Moyen', 'Fair'] : a <= 80 ? ['Mauvais', 'Poor'] : ['Très mauvais', 'Very poor']);
export const humidite = (rosee) => (rosee < 5 ? ['Air sec', 'Dry air'] : rosee < 13 ? ['Air agréable', 'Comfortable air'] : rosee < 18 ? ['Un peu lourd', 'A little sticky'] : ['Lourd, étouffant', 'Muggy']);
export const visibilite = (m) => (m < 1000 ? ['Brouillard, prudence sur la route', 'Fog, take care on the road'] : m < 5000 ? ['Réduite', 'Reduced'] : m < 15000 ? ['Bonne', 'Good'] : ['On voit très loin', 'You can see very far']);
export const pression = (avant, apres) => (apres - avant > 1 ? ['En hausse, le temps se calme', 'Rising, settling down'] : apres - avant < -1 ? ['En baisse, le temps se gâte', 'Falling, getting worse'] : ['Stable', 'Steady']);
export function ressenti(t, r, vent, humide) { const d = r - t; return Math.abs(d) < 1.5 ? ['Comme la température réelle', 'Same as the real temperature'] : d < 0 ? (vent > 12 ? ['Le vent refroidit', 'The wind makes it colder'] : ['L\'air humide refroidit', 'Damp air makes it colder']) : humide > 60 ? ['L\'humidité réchauffe', 'Humidity makes it warmer'] : ['Le soleil réchauffe', 'The sun makes it warmer']; }

/* ---- Les heures sont celles de la ville, pas celles du visiteur ---- */
export const local = (ts, d) => new Date((ts + d.decalage) * 1000);
export function heure(ts, d, en) { const h = local(ts, d).getUTCHours(); return en ? `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}` : `${h} h`; }
export function heureMin(ts, d, en) { const x = local(ts, d), h = x.getUTCHours(), m = String(x.getUTCMinutes()).padStart(2, '0'); return en ? `${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}` : `${h} h ${m}`; }

/* ---- La phrase du haut : ce qu'on a vraiment besoin de savoir ---- */
const tombe = (d, i) => d.h.pluie[i] >= 0.2 && d.h.risque[i] >= 35;
export function phrase(d, en, f = false) {
  const i0 = d.i0, fin = Math.min(i0 + 24, d.h.t.length - 1), ici = ['bruine', 'pluie', 'neige', 'orage'].includes(genre(d.la.code)) || d.la.pluie > 0; let eau;
  const neige = genre(d.la.code) === 'neige';
  if (ici) { let i = i0 + 1; while (i <= fin && tombe(d, i)) i++; eau = i > fin ? (en ? 'It keeps going until tomorrow.' : 'Cela continue jusqu\'à demain.') : neige ? (en ? `The snow stops around ${heure(d.h.t[i], d, en)}.` : `La neige s'arrête vers ${heure(d.h.t[i], d, en)}.`) : (en ? `The rain stops around ${heure(d.h.t[i], d, en)}.` : `La pluie s'arrête vers ${heure(d.h.t[i], d, en)}.`); }
  else {
    const q = d.quarts.findIndex((x) => x >= 0.1); let i = i0 + 1; while (i <= fin && !tombe(d, i)) i++;
    if (q > 0) eau = en ? `Rain in about ${q * 15} minutes.` : `Pluie dans environ ${q * 15} minutes.`;
    else if (i <= fin) { const n = genre(d.h.code[i]) === 'neige'; eau = en ? `${n ? 'Snow' : 'Rain'} expected around ${heure(d.h.t[i], d, en)}.` : `${n ? 'Neige attendue' : 'Pluie attendue'} vers ${heure(d.h.t[i], d, en)}.`; }
    else eau = en ? 'No rain in the next 24 hours.' : 'Pas de pluie dans les 24 heures.';
  }
  const l = d.h.temp.slice(i0, fin + 1), bas = Math.min(...l), haut = Math.max(...l), froid = d.la.temp - bas >= haut - d.la.temp, x = froid ? bas : haut, k = i0 + l.indexOf(x);
  const t = Math.abs(x - d.la.temp) < 1.5 ? (en ? 'The temperature hardly changes.' : 'La température ne bouge presque pas.') : froid ? (en ? `Down to ${degres(x, f)}° around ${heure(d.h.t[k], d, en)}.` : `Il fera ${degres(x, f)}° vers ${heure(d.h.t[k], d, en)}, au plus froid.`) : (en ? `Up to ${degres(x, f)}° around ${heure(d.h.t[k], d, en)}.` : `Il fera ${degres(x, f)}° vers ${heure(d.h.t[k], d, en)}, au plus chaud.`);
  return `${eau} ${t}`;
}

/* ---- Ce qui arrive du réseau ou du stockage est contrôlé avant d'être affiché ---- */
const nb = (x, a, b) => { if (typeof x !== 'number' || !(x >= a && x <= b)) throw new Error('mesure'); return x; };
const serie = (l, n, a, b, vide) => { if (!Array.isArray(l) || l.length < n) throw new Error('série'); return l.slice(0, 240).map((x) => (x === null && vide !== undefined ? vide : nb(x, a, b))); };
export function lire(j, maintenant = Date.now() / 1000) {
  const c = j.current, h = j.hourly, q = j.daily, T = [0, 5e9], t = serie(h.time, 48, ...T), n = t.length; let i0 = t.findIndex((x) => x > maintenant) - 1; if (i0 < 0) i0 = 0;
  return { decalage: nb(j.utc_offset_seconds, -50400, 50400), quand: nb(c.time, ...T), i0,
    la: { temp: nb(c.temperature_2m, -95, 65), ressenti: nb(c.apparent_temperature, -120, 90), humide: nb(c.relative_humidity_2m, 0, 100), code: nb(c.weather_code, 0, 99), nuages: nb(c.cloud_cover, 0, 100), pluie: nb(c.precipitation, 0, 500), pression: nb(c.pressure_msl, 850, 1100), vent: nb(c.wind_speed_10m, 0, 450), dir: nb(c.wind_direction_10m, 0, 360), rafales: nb(c.wind_gusts_10m, 0, 500) },
    h: { t, temp: serie(h.temperature_2m, n, -95, 65), risque: serie(h.precipitation_probability, n, 0, 100, 0), pluie: serie(h.precipitation, n, 0, 500, 0), code: serie(h.weather_code, n, 0, 99), nuages: serie(h.cloud_cover, n, 0, 100, 50), vue: serie(h.visibility, n, 0, 1e6, 20000), uv: serie(h.uv_index, n, 0, 25, 0), rosee: serie(h.dew_point_2m, n, -110, 45), pression: serie(h.pressure_msl, n, 850, 1100) },
    j: { t: serie(q.time, 7, ...T), code: serie(q.weather_code, 7, 0, 99), haut: serie(q.temperature_2m_max, 7, -95, 65), bas: serie(q.temperature_2m_min, 7, -95, 65), lever: serie(q.sunrise, 7, ...T, 0), coucher: serie(q.sunset, 7, ...T, 0), uv: serie(q.uv_index_max, 7, 0, 25, 0), mm: serie(q.precipitation_sum, 7, 0, 2000, 0), risque: serie(q.precipitation_probability_max, 7, 0, 100, 0) },
    quarts: Array.isArray(j.minutely_15?.precipitation) ? serie(j.minutely_15.precipitation, 1, 0, 500, 0) : [] };
}
const texte = (s) => typeof s === 'string' && s.length > 0 && s.length < 90;
export function ville(x) { return x && texte(x.nom) && typeof x.lieu === 'string' && x.lieu.length < 140 && Math.abs(x.lat) <= 90 && Math.abs(x.lon) <= 180 ? { nom: x.nom, lieu: x.lieu, lat: Math.round(x.lat * 100) / 100, lon: Math.round(x.lon * 100) / 100, ...(x.ici === true && { ici: true }) } : null; }
export function villes(x) { if (!Array.isArray(x)) return null; const l = x.slice(0, 12).map(ville).filter(Boolean); return l.length ? l : null; }
export const cle = (v) => `${v.lat},${v.lon}`;
export const trouvees = (j) => (Array.isArray(j?.results) ? j.results : []).map((r) => ville({ nom: r.name, lieu: [r.admin1, r.country].filter(texte).join(', '), lat: r.latitude, lon: r.longitude })).filter(Boolean);

/* ---- Les adresses : position arrondie au kilomètre, aucune clé ---- */
export const adresse = (v) => `https://api.open-meteo.com/v1/forecast?latitude=${v.lat}&longitude=${v.lon}&timezone=auto&forecast_days=10&timeformat=unixtime&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,precipitation_probability,precipitation,weather_code,cloud_cover,visibility,uv_index,dew_point_2m,pressure_msl&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max&minutely_15=precipitation&forecast_minutely_15=9`;
export const adresseAir = (v) => `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${v.lat}&longitude=${v.lon}&current=european_aqi`;
export const adresseNom = (nom, en) => `https://geocoding-api.open-meteo.com/v1/search?count=6&language=${en ? 'en' : 'fr'}&name=${encodeURIComponent(nom)}`;
