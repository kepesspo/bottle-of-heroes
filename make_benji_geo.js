// „Benji kedvence" földrajzi szomszédság a nehezítéshez (v10.501). Futtatás egy ideiglenes mappában:
//   npm i world-atlas@2 world-countries@5 topojson-client@3 d3-geo@3
//   cp make_benji_geo.js benji_countries.txt <ide> && node make_benji_geo.js > benji_geo.txt
// Kimenet soronként: ISO|szélesség|hosszúság|szárazföldi szomszédok (ISO, vesszővel)
// Forrás: Natural Earth (közkincs) a world-atlas csomagon át — a szomszédság a közös
// határvonalakból (topojson.neighbors), a középpont a LEGNAGYOBB sokszögből (az
// anyaország, nem a tengerentúli területek). A world-countries (ODbL) csak a kódok
// párosításához kell, adatot nem viszünk át.
const fs = require('fs');
const path = require('path');
const topojson = require('topojson-client');
(async () => {
const d3 = await import('d3-geo');
const topo = require('world-atlas/countries-10m.json');
const wc = require('world-countries');
const rows = fs.readFileSync(path.join(__dirname, 'benji_countries.txt'), 'utf8').trim().split('\n').map(l => l.split('|'));
const ours = new Set(rows.map(r => r[0]));
const byNum = {}; wc.forEach(c => { if (c.ccn3) byNum[c.ccn3] = c.cca2; });
const MERGE = { 'Somaliland': 'SO', 'Kosovo': 'XK', 'N. Cyprus': 'CY', 'Cyprus U.N. Buffer Zone': 'CY' };
const geoms = topo.objects.countries.geometries;
const isoOf = geoms.map(g => g.id ? byNum[g.id] : MERGE[g.properties.name]);
const nb = topojson.neighbors(geoms);
const adj = {};
geoms.forEach((g, i) => {
  const a = isoOf[i]; if (!a || !ours.has(a)) return;
  adj[a] = adj[a] || new Set();
  nb[i].forEach(j => { const b = isoOf[j]; if (b && b !== a && ours.has(b)) adj[a].add(b); });
});
const fc = topojson.feature(topo, topo.objects.countries);
const cen = {};
fc.features.forEach((f, i) => {
  const iso = isoOf[i]; if (!iso || !ours.has(iso)) return;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [];
  polys.forEach(p => {
    const g = { type:'Polygon', coordinates:p }; const a = d3.geoArea(g);
    if (!cen[iso] || a > cen[iso].a) cen[iso] = { a, c: d3.geoCentroid(g) };
  });
});
// Tengerentúli területen át adódó „szomszéd" (Franciaország–Brazília a Francia
// Guyanán át) nem közeli ország: 6000 km-nél távolabbi középpontú párt eldobunk.
const R = Math.PI / 180;
const dist = (x, y) => 6371 * Math.acos(Math.min(1, Math.sin(x[1]*R)*Math.sin(y[1]*R) + Math.cos(x[1]*R)*Math.cos(y[1]*R)*Math.cos((x[0]-y[0])*R)));
Object.keys(adj).forEach(a => adj[a].forEach(b => { if (cen[a] && cen[b] && dist(cen[a].c, cen[b].c) > 6000) adj[a].delete(b); }));
const out = []; const miss = [];
for (const [iso] of rows) {
  if (!cen[iso]) { miss.push(iso); continue; }
  const [lon, lat] = cen[iso].c;
  out.push([iso, lat.toFixed(1), lon.toFixed(1), [...(adj[iso] || [])].sort().join(',')].join('|'));
}
if (miss.length) console.error('NINCS GEOMETRIA:', miss.join(' '));
process.stdout.write(out.join('\n') + '\n');
})();
