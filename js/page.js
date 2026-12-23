import * as M from './moteur.js'; import { creerCiel, reglages } from './ciel.js';
const $ = (s, r = document) => r.querySelector(s), NS = 'http://www.w3.org/2000/svg';
const lit = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, ecrit = (k, x) => { try { localStorage.setItem(k, JSON.stringify(x)); } catch { /* stockage refusé */ } };
let en = (lit('langue') ?? (navigator.language.startsWith('fr') ? 'fr' : 'en')) === 'en', far = lit('unite') === 'F', bouge = lit('anime') ?? !matchMedia('(prefers-reduced-motion:reduce)').matches;
const DEPART = [{ nom: 'Nantes', lieu: 'Pays de la Loire, France', lat: 47.22, lon: -1.55 }, { nom: 'Paris', lieu: 'Île-de-France, France', lat: 48.85, lon: 2.35 }, { nom: 'Marseille', lieu: 'Provence-Alpes-Côte d\'Azur, France', lat: 43.3, lon: 5.38 }];
let V = M.villes(lit('villes')) ?? DEPART, choix = V.find((x) => M.cle(x) === lit('choix')) ?? V[0]; const D = new Map(), brut = lit('mesures') ?? {}; let ciel = null, pas = 0, vieux = false;
const v = (fr, e) => (en ? e : fr.replace(/ ([:;?!»%])/g, '\u00a0$1')), n = (p) => p[en ? 1 : 0], deg = (c) => `${M.degres(c, far)}°`;
function h(nom, attrs, ...enfants) { const e = document.createElement(nom); for (const [k, x] of Object.entries(attrs ?? {})) { if (x === false || x == null) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), x); else e.setAttribute(k, x === true ? '' : x); } e.append(...enfants.flat(3).filter((x) => x != null && x !== false)); return e; }
function s(nom, attrs, ...enfants) { const e = document.createElementNS(NS, nom); for (const [k, x] of Object.entries(attrs)) e.setAttribute(k, x); e.append(...enfants); return e; }

/* ---- Les pictogrammes, dessinés d'un trait ---- */
const NU = 'M7 18.500h10a4 4 0 0 0 .6-7.950A5.500 5.500 0 0 0 7 9.700a4.420 4.420 0 0 0 0 8.800Z', NH = 'M7 14.500h10a3.800 3.800 0 0 0 .6-7.550A5.300 5.300 0 0 0 7.200 6 4.260 4.260 0 0 0 7 14.500Z';
const SO = 'M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9ZM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400', LU = 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10Z';
const I = { soleil: [['or', SO]], lune: [['', LU]], peu: [['or', 'M8.200 9.800a3.600 3.600 0 1 1 6.400-3M9.800 1.500v1.300M4 4l.95.95M2 9.300h1.300M15.600 4l-.95.95'], ['', 'M8 20h9a3.600 3.600 0 0 0 .5-7.160A5 5 0 0 0 7.800 12 4 4 0 0 0 8 20Z']], peuNuit: [['', 'M13.200 7.600A4.600 4.600 0 0 1 8.600 2.500a4.700 4.700 0 0 0-3 7.700'], ['', 'M8 20h9a3.600 3.600 0 0 0 .5-7.160A5 5 0 0 0 7.800 12 4 4 0 0 0 8 20Z']], couvert: [['', NU]], brouillard: [['', 'M4 8h13M7 12h14M3 16h12M9 20h9']], bruine: [['', NH], ['eau', 'M9 18v1.500M14 18v1.500']], pluie: [['', NH], ['eau', 'M8 17.500 7 21M12.500 17.500l-1 3.500M17 17.500 16 21']], neige: [['', NH], ['eau', 'M8 18.500h.01M12 20.500h.01M16 18.500h.01M10 21.500h.01']], orage: [['', NH], ['or', 'M12.500 15.500 10 19h3.500L11.500 22.500']], croix: [['', 'M6.500 6.500l11 11M17.500 6.500l-11 11']], liste: [['', 'M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01']], position: [['', 'M20.500 3.500 3.500 10.700l7.300 2.500 2.500 7.300z']] };
function icone(nom, texte) { const e = s('svg', { viewBox: '0 0 24 24', class: 'ic', ...(texte ? { role: 'img', 'aria-label': texte } : { 'aria-hidden': 'true' }) }); for (const [c, d] of I[nom]) e.append(s('path', { d, class: c })); return e; }
const picto = (g, nuit) => (g === 'clair' ? (nuit ? 'lune' : 'soleil') : g === 'peu' && nuit ? 'peuNuit' : g);

/* ---- Aller chercher les mesures ---- */
const prendre = async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(9000), credentials: 'omit' }); if (!r.ok) throw new Error(r.status); return r.json(); };
for (const x of V) { const b = brut[M.cle(x)]; try { if (b) D.set(M.cle(x), { ...M.lire(b.j), air: b.air ?? null, vieux: true }); } catch { delete brut[M.cle(x)]; } }
async function charger(x) {
  const k = M.cle(x), [j, a] = await Promise.all([prendre(M.adresse(x)), prendre(M.adresseAir(x)).catch(() => null)]), q = a?.current?.european_aqi, air = typeof q === 'number' && q >= 0 && q < 1500 ? Math.round(q) : null;
  D.set(k, { ...M.lire(j), air }); brut[k] = { j, air }; const garde = new Set(V.map(M.cle)); for (const c of Object.keys(brut)) if (!garde.has(c)) delete brut[c]; ecrit('mesures', brut);
}
let demande = 0;
async function rafraichir() { const moi = ++demande, l = [choix, ...V.filter((x) => x !== choix)], r = await Promise.allSettled(l.map((x) => charger(x).then(() => { if (moi === demande && x === choix) { pas = 0; peindre(); } }))); if (moi !== demande) return; vieux = r[0].status === 'rejected'; cote(); if (vieux) peindre(); }

/* ---- Le ciel de l'heure choisie ---- */
const moment = (d) => { const i = d.i0 + pas, ts = pas ? d.h.t[i] : Math.max(d.quand, Math.min(Date.now() / 1000, d.h.t[d.i0 + 1])); return pas ? { ts, i, temp: d.h.temp[i], g: M.genre(d.h.code[i]), nuages: d.h.nuages[i], mm: d.h.pluie[i] } : { ts, i, temp: d.la.temp, g: M.genre(d.la.code), nuages: d.la.nuages, mm: d.la.pluie }; };
function peindreCiel(d) { const m = moment(d), sol = M.soleil(choix.lat, choix.lon, m.ts); ciel?.montrer(reglages(sol, m.g, m.nuages, m.mm, d.la.vent, d.h.vue[m.i])); document.body.dataset.heure = sol.haut > 8 ? 'jour' : sol.haut > -8 ? 'aube' : 'nuit'; }
const nuit = (x, ts) => M.soleil(x.lat, x.lon, ts).haut < -0.8;

/* ---- La journée à faire glisser ---- */
function journee(d) {
  const L = 960, H = 150, T = d.h.temp.slice(d.i0, d.i0 + 25), bas = Math.min(...T), haut = Math.max(...T), X = (i) => (i / 24) * L, Y = (t) => 112 - ((t - bas) / Math.max(haut - bas, 4)) * 78;
  const P = T.map((t, i) => [X(i), Y(t)]), pente = (i) => { const u = P[i]?.[1] - P[i - 1]?.[1], w = P[i + 1]?.[1] - P[i]?.[1]; return u * w > 0 ? (2 * u * w) / (u + w) : 0; }, courbe = P.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = P[i - 1], e = (x - a) / 3; return `C${a + e} ${b + pente(i - 1) / 3} ${x - e} ${y - pente(i) / 3} ${x} ${y}`; }).join('');
  const mm = d.h.pluie.slice(d.i0, d.i0 + 25), svg = s('svg', { viewBox: `0 0 ${L} ${H}`, preserveAspectRatio: 'none', class: 'courbe', 'aria-hidden': 'true' }, s('path', { d: `${courbe}V${H}H0Z`, class: 'aire' }), ...mm.map((x, i) => (x >= 0.1 ? s('rect', { x: X(i) - 13, width: 26, y: H - Math.min(60, 8 + x * 14), height: Math.min(60, 8 + x * 14), rx: 4, class: 'goutte' }) : '')), s('path', { d: courbe, class: 'trait' }));
  const curseur = h('i', { class: 'curseur', 'aria-hidden': 'true' }), point = h('i', { class: 'point', 'aria-hidden': 'true' }), g = h('input', { type: 'range', id: 'heure', min: 0, max: 24, step: 1, 'aria-label': v('Heure à regarder', 'Hour to look at') });
  const suivre = () => { const x = (pas / 24) * 100; for (const e of [curseur, point]) e.style.setProperty('--x', `${x}%`); point.style.setProperty('--y', `${(P[pas][1] / H) * 100}%`); const m = moment(d); g.setAttribute('aria-valuetext', `${pas ? M.heure(m.ts, d, en) : v('Maintenant', 'Now')}, ${deg(m.temp)}, ${n(M.GENRES[m.g])}`); };
  g.value = pas; g.addEventListener('input', () => { pas = +g.value; suivre(); tete(d); peindreCiel(d); }); suivre();
  const reperes = h('ol', { class: 'heures' }, [0, 3, 6, 9, 12, 15, 18, 21, 24].map((i) => { const k = d.i0 + i, ge = i ? M.genre(d.h.code[k]) : M.genre(d.la.code); return h('li', {}, h('span', {}, i ? M.heure(d.h.t[k], d, en) : v('Là', 'Now')), icone(picto(ge, nuit(choix, d.h.t[k])), n(M.GENRES[ge])), h('b', {}, deg(i ? d.h.temp[k] : d.la.temp))); }));
  return h('section', { class: 'verre large', 'aria-labelledby': 't-jour' }, h('h2', { id: 't-jour' }, v('Faites glisser la journée', 'Slide through the day')), h('div', { class: 'glisse' }, svg, curseur, point, g), reperes);
}
function tete(d) {
  const m = moment(d); $('#t-ville').textContent = choix.nom; $('#temp').textContent = deg(m.temp); $('#etat').textContent = n(M.GENRES[m.g]);
  $('#quand').textContent = pas ? `${M.local(m.ts, d).getUTCDate() !== M.local(d.h.t[d.i0], d).getUTCDate() ? v('Demain', 'Tomorrow') : v('Aujourd\'hui', 'Today')}, ${M.heure(m.ts, d, en)}` : `${v('Maintenant', 'Now')}, ${M.heureMin(Date.now() / 1000, d, en)}`;
  $('#retour').hidden = !pas; $('#phrase').hidden = !!pas;
}

/* ---- Les dix jours ---- */
const jourNom = (ts, d, i) => (i ? new Intl.DateTimeFormat(en ? 'en-GB' : 'fr-FR', { weekday: 'long', timeZone: 'UTC' }).format(M.local(ts, d)).replace(/^./, (c) => c.toUpperCase()) : v('Aujourd\'hui', 'Today'));
function dixJours(d) {
  const bas = Math.min(...d.j.bas), haut = Math.max(...d.j.haut), e = Math.max(haut - bas, 1), teinte = (t) => (t < 0 ? '#9fd0ff' : t < 8 ? '#8be0e8' : t < 16 ? '#a5e58f' : t < 24 ? '#ffd75e' : t < 31 ? '#ffa94d' : '#ff7b6b');
  return h('section', { class: 'verre dix', 'aria-labelledby': 't-dix' }, h('h2', { id: 't-dix' }, v(`Les ${d.j.t.length} prochains jours`, `The next ${d.j.t.length} days`)), h('ol', {}, d.j.t.map((ts, i) => {
    const g = M.genreJour(d.j.code[i], d.j.mm[i]), b = h('span', { class: 'barre', 'aria-hidden': 'true' }, h('i')); const f = b.firstChild.style; f.setProperty('left', `${((d.j.bas[i] - bas) / e) * 100}%`); f.setProperty('right', `${((haut - d.j.haut[i]) / e) * 100}%`); f.setProperty('background', `linear-gradient(90deg,${teinte(d.j.bas[i])},${teinte(d.j.haut[i])})`);
    return h('li', {}, h('b', {}, jourNom(ts, d, i)), h('span', { class: 'pic' }, icone(picto(g, false), n(M.GENRES[g])), !['clair', 'peu', 'couvert', 'brouillard'].includes(g) && d.j.risque[i] >= 20 && h('small', {}, v(`${d.j.risque[i]} %`, `${d.j.risque[i]}%`))), h('span', { class: 'min' }, h('span', { class: 'lu' }, v('de ', 'from ')), deg(d.j.bas[i])), b, h('span', { class: 'max' }, h('span', { class: 'lu' }, v('à ', 'to ')), deg(d.j.haut[i]))); })));
}

/* ---- Les huit mesures, chacune avec une phrase utile ---- */
function jauge(x, fond) { const p = Math.max(0, Math.min(1, x)), e = h('span', { class: `jauge ${fond}`, 'aria-hidden': 'true' }, h('i')); e.firstChild.style.setProperty('left', `${p * 100}%`); return e; }
function tuile(titre, valeur, mot, dessin) { return h('section', { class: 'verre tuile' }, h('h2', {}, titre), h('p', { class: 'val' }, valeur), dessin, h('p', { class: 'mot' }, mot)); }
function boussole(d) { const e = s('svg', { viewBox: '0 0 100 100', class: 'dessin', 'aria-hidden': 'true' }); for (let i = 0; i < 48; i++) e.append(s('path', { d: 'M50 5v5', transform: `rotate(${i * 7.5} 50 50)`, class: i % 12 ? 'fin' : 'net' })); e.append(s('path', { d: 'M50 84V20M50 15l-7 12h14z', transform: `rotate(${d.la.dir + 180} 50 50)`, class: 'aiguille' })); return e; }
function arc(d) { const lever = d.j.lever[0], coucher = d.j.coucher[0], p = (Date.now() / 1000 - lever) / Math.max(1, coucher - lever), e = s('svg', { viewBox: '0 0 120 60', class: 'dessin arc', 'aria-hidden': 'true' }, s('path', { d: 'M10 50A50 44 0 0 1 110 50', class: 'fin' }), s('path', { d: 'M2 50h116', class: 'net' })); if (p >= 0 && p <= 1) { const a = Math.PI * (1 - p); e.append(s('circle', { cx: 60 + 50 * Math.cos(a), cy: 50 - 44 * Math.sin(a), r: 6, class: 'astre' })); } return e; }
function mesures(d) {
  const i = d.i0, a = d.la, passe = Date.now() / 1000 > d.j.coucher[0], k = passe && d.j.lever[1] ? 1 : 0, polaire = !d.j.lever[k] || !d.j.coucher[0] || d.j.lever[k] === d.j.coucher[k], km = d.h.vue[i] / 1000;
  return [tuile(v('Vent', 'Wind'), [`${Math.round(a.vent)} `, h('small', {}, 'km/h')], `${n(M.vent(a.vent))}. ${v(`Il vient ${/^[aeio]/.test(M.direction(a.dir)[0]) ? 'de l\'' : 'du '}${M.direction(a.dir)[0]}, rafales à ${Math.round(a.rafales)}.`, `From the ${M.direction(a.dir)[1]}, gusts of ${Math.round(a.rafales)}.`)}`, boussole(d)),
    polaire ? tuile(v('Soleil', 'Sun'), '', v('Il ne se lève ou ne se couche pas aujourd\'hui.', 'It does not rise or set today.'), arc(d)) : tuile(passe ? v('Lever du soleil', 'Sunrise') : v('Coucher du soleil', 'Sunset'), M.heureMin(passe ? d.j.lever[k] : d.j.coucher[0], d, en), passe ? v(`Il s'est couché à ${M.heureMin(d.j.coucher[0], d, en)}.`, `It set at ${M.heureMin(d.j.coucher[0], d, en)}.`) : v(`Lever à ${M.heureMin(d.j.lever[0], d, en)}.`, `Sunrise at ${M.heureMin(d.j.lever[0], d, en)}.`), arc(d)),
    tuile(v('Ressenti', 'Feels like'), deg(a.ressenti), `${n(M.ressenti(a.temp, a.ressenti, a.vent, a.humide))}.`), tuile(v('Indice UV du jour', 'UV index today'), String(Math.round(d.j.uv[0])), `${n(M.uv(d.j.uv[0]))}.`, jauge(d.j.uv[0] / 11, 'uv')),
    d.air === null ? null : tuile(v('Qualité de l\'air', 'Air quality'), n(M.air(d.air)), v(`Indice européen ${d.air}. Plus il est bas, mieux c'est.`, `European index ${d.air}. Lower is better.`), jauge(d.air / 100, 'air')),
    tuile(v('Humidité', 'Humidity'), v(`${Math.round(a.humide)} %`, `${Math.round(a.humide)}%`), `${n(M.humidite(d.h.rosee[i]))}. ${v(`La rosée se forme à ${deg(d.h.rosee[i])}.`, `Dew forms at ${deg(d.h.rosee[i])}.`)}`), tuile(v('Visibilité', 'Visibility'), [`${km < 10 ? km.toLocaleString(en ? 'en-GB' : 'fr-FR', { maximumFractionDigits: 1 }) : Math.round(km)} `, h('small', {}, 'km')], `${n(M.visibilite(d.h.vue[i]))}.`),
    tuile(v('Pression', 'Pressure'), [`${Math.round(a.pression)} `, h('small', {}, 'hPa')], `${n(M.pression(d.h.pression[Math.max(0, i - 3)], d.h.pression[i]))}.`)];
}

function peindre() {
  const d = D.get(M.cle(choix)), vue = $('#vue'); document.title = `${choix.nom}, Éclaircie`;
  if (!d) { vue.replaceChildren(h('div', { class: 'tete' }, h('h1', {}, choix.nom), h('p', { class: 'phrase' }, vieux ? v('La météo ne répond pas. Vérifiez votre connexion.', 'The weather service is not answering. Check your connection.') : v('Lecture du ciel…', 'Reading the sky…')), vieux && h('button', { type: 'button', onclick: () => { vieux = false; peindre(); rafraichir(); } }, v('Réessayer', 'Try again')))); document.documentElement.dataset.pret = vieux ? '1' : ''; return; }
  vue.replaceChildren(h('header', { class: 'tete' }, h('h1', { id: 't-ville' }), h('p', { id: 'temp' }), h('p', { id: 'etat' }), h('p', { class: 'ligne-quand' }, h('span', { id: 'quand' }), h('button', { id: 'retour', type: 'button', hidden: true, onclick: () => { pas = 0; const g = $('#heure'); g.value = 0; g.dispatchEvent(new Event('input')); g.focus({ preventScroll: true }); } }, v('Revenir à maintenant', 'Back to now'))), h('p', { id: 'phrase', class: 'phrase' }, M.phrase(d, en, far).replace(/(\d) h/g, '$1\u00a0h')), (d.vieux || vieux) && h('p', { class: 'vieux' }, v(`Mesures de ${M.heureMin(d.quand, d, en)}, en attendant la connexion.`, `Readings from ${M.heureMin(d.quand, d, en)}, waiting for a connection.`))),
    journee(d), h('div', { class: 'grille' }, dixJours(d), h('div', { class: 'tuiles' }, mesures(d))),
    h('footer', {}, h('p', {}, v('Mesures : ', 'Data: '), h('a', { href: 'https://open-meteo.com/', target: '_blank', rel: 'noopener noreferrer' }, 'Open-Meteo.com'), v(', licence CC BY 4.0.', ', CC BY 4.0 licence.')), h('p', {}, h('a', { href: 'https://github.com/abderemaneattoumani/eclaircie', target: '_blank', rel: 'noopener noreferrer' }, v('Lire le code', 'Read the code')), h('a', { href: 'https://abderemaneattoumani.vercel.app/' }, 'Abdérémane Attoumani'))));
  tete(d); peindreCiel(d); document.documentElement.dataset.pret = '1';
}

/* ---- Les villes ---- */
const petit = matchMedia('(max-width:899px)');
const volet = (o) => { document.body.classList.toggle('volet', o); $('#vue').inert = o && petit.matches; $('#cote').inert = !o && petit.matches; $('#ouvrir').setAttribute('aria-expanded', String(o)); if (petit.matches) (o ? $('#q') : $('#ouvrir')).focus({ preventScroll: true }); };
function choisir(x) { if (!V.some((y) => M.cle(y) === M.cle(x))) V = [...(x.ici ? V.filter((y) => !y.ici) : V), x].slice(-12); choix = V.find((y) => M.cle(y) === M.cle(x)); pas = 0; vieux = false; ecrit('villes', V); ecrit('choix', M.cle(choix)); $('#q').value = ''; $('#resultats').hidden = true; $('#villes').hidden = false; $('#avis').textContent = ''; cote(); peindre(); if (petit.matches) volet(false); scrollTo(0, 0); $('#dit').textContent = choix.nom; if (!D.get(M.cle(choix)) || D.get(M.cle(choix)).vieux) rafraichir(); }
function cote() {
  $('#villes').replaceChildren(...V.map((x) => { const d = D.get(M.cle(x)), g = d && M.genre(d.la.code); return h('li', {}, h('button', { type: 'button', class: 'ligne ville', 'aria-current': x === choix ? 'true' : null, onclick: () => choisir(x) }, h('span', { class: 'nom' }, h('b', {}, x.ici ? v('Ma position', 'My location') : x.nom), h('span', {}, d ? n(M.GENRES[g]) : x.lieu)), d && icone(picto(g, nuit(x, Date.now() / 1000))), d && h('span', { class: 't' }, deg(d.la.temp))), V.length > 1 && h('button', { type: 'button', class: 'rond oter', 'aria-label': v(`Retirer ${x.nom}`, `Remove ${x.nom}`), onclick: () => { V = V.filter((y) => y !== x); ecrit('villes', V); if (choix === x) { [choix] = V; ecrit('choix', M.cle(choix)); pas = 0; peindre(); } cote(); ($('.oter') ?? $('#q')).focus(); } }, icone('croix'))); }));
}
let attente = 0, tour = 0;
async function chercher() {
  const q = $('#q').value.trim(), moi = ++tour, R = $('#resultats'); if (q.length < 2) { R.hidden = true; $('#villes').hidden = false; $('#avis').textContent = ''; return; }
  try { const l = M.trouvees(await prendre(M.adresseNom(q, en))); if (moi !== tour) return; R.replaceChildren(...l.map((x) => h('li', {}, h('button', { type: 'button', class: 'ligne', onclick: () => choisir(x) }, h('span', { class: 'nom' }, h('b', {}, x.nom), h('span', {}, x.lieu)))))); R.hidden = !l.length; $('#villes').hidden = !!l.length; $('#avis').textContent = l.length ? '' : v('Aucune ville de ce nom.', 'No place by that name.'); }
  catch { if (moi === tour) $('#avis').textContent = v('Recherche impossible sans connexion.', 'Search needs a connection.'); }
}
function langue() {
  document.documentElement.lang = en ? 'en' : 'fr'; const q = $('#q'); q.placeholder = v('Chercher une ville', 'Search for a city'); q.setAttribute('aria-label', q.placeholder); $('#ici').replaceChildren(icone('position'), v('Utiliser ma position', 'Use my location')); $('#cote').setAttribute('aria-label', v('Villes', 'Cities')); $('#fermer').replaceChildren(icone('croix')); $('#fermer').setAttribute('aria-label', v('Fermer', 'Close'));
  $('#ouvrir').replaceChildren(icone('liste'), v('Villes', 'Cities')); $('#unite').textContent = far ? v('Passer en °C', 'Use °C') : v('Passer en °F', 'Use °F'); $('#langue').textContent = en ? 'Français' : 'English'; $('#langue').lang = en ? 'fr' : 'en'; $('#anime').textContent = bouge ? v('Figer le ciel', 'Freeze the sky') : v('Animer le ciel', 'Animate the sky'); cote(); peindre();
}

if (window.top !== window.self) document.body.textContent = '';
else {
  ciel = creerCiel($('#ciel'), bouge); if (!ciel) $('#ciel').hidden = true;
  $('#q').addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(chercher, 260); }); $('#chercher').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(attente); const b = $('#resultats button'); if (b && !$('#resultats').hidden) b.click(); else chercher(); });
  $('#ici').addEventListener('click', () => { $('#avis').textContent = v('Recherche de votre position…', 'Finding your location…'); navigator.geolocation.getCurrentPosition((p) => choisir(M.ville({ nom: v('Ma position', 'My location'), lieu: '', lat: p.coords.latitude, lon: p.coords.longitude, ici: true })), () => { $('#avis').textContent = v('Position refusée. Cherchez votre ville par son nom.', 'Location refused. Search for your city by name.'); }, { timeout: 9000, maximumAge: 6e5 }); });
  $('#unite').addEventListener('click', () => { far = !far; ecrit('unite', far ? 'F' : 'C'); langue(); }); $('#langue').addEventListener('click', () => { en = !en; ecrit('langue', en ? 'en' : 'fr'); langue(); }); $('#anime').addEventListener('click', () => { bouge = !bouge; ecrit('anime', bouge); ciel?.animer(bouge); langue(); });
  $('#ouvrir').addEventListener('click', () => volet(true)); $('#fermer').addEventListener('click', () => volet(false)); addEventListener('keydown', (e) => { if (e.key === 'Escape' && petit.matches && document.body.classList.contains('volet')) volet(false); });
  const forme = () => { document.body.classList.remove('volet'); $('#vue').inert = false; $('#cote').inert = petit.matches; }; petit.addEventListener('change', forme); forme(); langue(); rafraichir(); setInterval(() => { if (!document.hidden && !pas) rafraichir(); }, 9e5); addEventListener('online', rafraichir);
  if ('serviceWorker' in navigator && isSecureContext) { const r = window.trustedTypes?.createPolicy('horsligne', { createScriptURL: () => 'sw.js' }); navigator.serviceWorker.register(r ? r.createScriptURL('') : 'sw.js').catch(() => {}); }
}
