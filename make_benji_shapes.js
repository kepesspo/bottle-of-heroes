// „Benji kedvence" körvonal-generátor (v10.498). Futtatás egy ideiglenes mappában:
//   npm i world-atlas@2 world-countries@5 topojson-client@3 d3-geo@3
//   cp make_benji_shapes.js benji_countries.txt <ide> && node make_benji_shapes.js
// → shapes_all.json = az assets/benji_shapes_v1.json (tartalomcserénél ÚJ fájlnév: _v2!).
// Forrás: Natural Earth (közkincs) a world-atlas csomagon át; a world-countries
// (ODbL) csak a kódok párosításához és a terület-szűrőhöz kell, adatot nem viszünk át.
const fs = require('fs');
const topojson = require('topojson-client');
const path = require('path');
(async () => {
const d3 = await import('d3-geo');
const topo = require('world-atlas/countries-10m.json');
const wc = require('world-countries');
const rows = fs.readFileSync(path.join(__dirname, 'benji_countries.txt'), 'utf8').trim().split('\n').map(l => l.split('|'));
const byNum = {};
wc.forEach(c => { if (c.ccn3) byNum[c.ccn3] = c.cca2; });
const fc = topojson.feature(topo, topo.objects.countries);
const geoms = {}; // iso2 -> array of polygons (coords), merged (dissolved) per country
const MERGE = { 'Somaliland': 'SO', 'Kosovo': 'XK', 'N. Cyprus': 'CY', 'Cyprus U.N. Buffer Zone': 'CY' };
const objs = {};
topo.objects.countries.geometries.forEach(g => {
  const iso = g.id ? byNum[g.id] : MERGE[g.properties.name];
  if (!iso) return;
  (objs[iso] = objs[iso] || []).push(g);
});
Object.entries(objs).forEach(([iso, list]) => {
  const m = topojson.merge(topo, list);
  geoms[iso] = m.coordinates;
});
const area = {}; wc.forEach(c => area[c.cca2] = c.area);
const deg = r => r * 180 / Math.PI;

function dp(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let mx = 0, mi = -1;
    const [ax, ay] = pts[a], [bx, by] = pts[b]; const dx = bx - ax, dy = by - ay; const L = Math.hypot(dx, dy) || 1e-9;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / L; if (d > mx) { mx = d; mi = i; } }
    if (mx > tol && mi > 0) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const ringArea = r => { let s = 0; for (let i = 0; i < r.length; i++) { const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % r.length]; s += x1 * y2 - x2 * y1; } return Math.abs(s / 2); };

const TOL = +(process.env.TOL || 0.35);
const NO_OUTLINE = new Set('BS CV FJ KM SB VU KI FM MH TO WS MU SC ST TV PW NR AG KN DM LC VC GD BB MV BH SG MT VA MC SM LI AD'.split(' '));
const out = {}; const report = [];
for (const [iso, name] of rows) {
  const polys = geoms[iso];
  if (!polys) { report.push(iso + ' NO GEOM'); continue; }
  const items = polys.map(p => { const g = { type: 'Polygon', coordinates: p }; return { p, a: d3.geoArea(g), c: d3.geoCentroid(g) }; }).sort((x, y) => y.a - x.a);
  const big = items[0]; const tot = items.reduce((s, x) => s + x.a, 0);
  const rad = deg(Math.sqrt(big.a / Math.PI));
  const maxD = 6 + 2 * rad;
  let kept = items.filter(x => x === big || x.a >= 0.10 * big.a || (x.a >= 0.002 * tot && deg(d3.geoDistance(x.c, big.c)) <= maxD));
  if (iso === 'US') kept = items.filter(x => x.c[0] > -126 && x.c[0] < -66 && x.c[1] > 24 && x.c[1] < 50);
  if (iso === 'FR') kept = items.filter(x => x.c[0] > -6 && x.c[0] < 10 && x.c[1] > 41 && x.c[1] < 52);
  if (iso === 'NZ') kept = items.filter(x => x.c[0] > 165 && x.c[0] < 179);
  if (iso === 'NO') kept = items.filter(x => x.c[1] > 57 && x.c[1] < 72 && x.c[0] > 3 && x.c[0] < 33);
  if (iso === 'CL') kept = items.filter(x => x.c[0] > -80);
  const mp = { type: 'MultiPolygon', coordinates: kept.map(x => x.p) };
  const cen = d3.geoCentroid(mp);
  const proj = d3.geoAzimuthalEqualArea().rotate([-cen[0], -cen[1]]).fitExtent([[4, 4], [96, 96]], mp);
  let d = '';
  let nRings = 0;
  for (const poly of kept) {
    for (const ring of poly.p) {
      let pts = ring.map(pt => proj(pt)).filter(Boolean);
      if (ringArea(pts) < 0.5) continue;
      { let fi = 0, fd = -1; pts.forEach((q, i) => { const dd = Math.hypot(q[0] - pts[0][0], q[1] - pts[0][1]); if (dd > fd) { fd = dd; fi = i; } });
        const h1 = dp(pts.slice(0, fi + 1), TOL), h2 = dp(pts.slice(fi), TOL); pts = h1.concat(h2.slice(1)); }
      if (pts.length < 4) continue;
      const r = pts.slice(0, -1).map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
      d += 'M' + r.map(([x, y]) => x + ' ' + y).join('L') + 'Z';
      nRings++;
    }
  }
  if (!NO_OUTLINE.has(iso) && (area[iso] || 0) >= 2500 && d) out[iso] = d;
  report.push(`${iso} ${name} area=${area[iso]} polys=${items.length} kept=${kept.length} rings=${nRings} share=${(big.a / tot).toFixed(2)} len=${d.length}`);
}
fs.writeFileSync(path.join(__dirname, 'shapes_all.json'), JSON.stringify(out));
fs.writeFileSync(path.join(__dirname, 'shapes_report.txt'), report.join('\n'));
console.log('total bytes', JSON.stringify(out).length);
})();
