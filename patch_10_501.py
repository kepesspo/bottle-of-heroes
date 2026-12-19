# v10.501 — Benji kedvence: Nehezítés (könnyű / közepes / nehéz) — nehéz szinten a megfejtés
# körüli országok a rossz válaszok
import io
p = 'app.src.html'
s = io.open(p, encoding='utf-8').read()
geo = io.open('benji_geo.txt', encoding='utf-8').read().strip()
assert len(geo.split('\n')) == 197

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.500'", "const APP_VERSION = 'v10.501'")

# ── Adat + szintek ──
rep("""const BENJI_FAME = [""", """// Szomszédság a nehezítéshez: ISO|szélesség|hosszúság|szárazföldi szomszédok.
// Forrás: Natural Earth (közkincs), generátor: make_benji_geo.js → benji_geo.txt.
const BENJI_GEO_RAW = `""" + geo + """`;
const BENJI_GEO = {};
BENJI_GEO_RAW.split('\\n').forEach(l => { const [id, la, lo, nb] = l.split('|'); BENJI_GEO[id] = { la: +la, lo: +lo, nb: nb ? nb.split(',') : [] }; });
function benjiDist(a, b) {
  const x = BENJI_GEO[a], y = BENJI_GEO[b]; if (!x || !y) return 1e9;
  const R = Math.PI / 180;
  return 6371 * Math.acos(Math.min(1, Math.sin(x.la * R) * Math.sin(y.la * R) + Math.cos(x.la * R) * Math.cos(y.la * R) * Math.cos((x.lo - y.lo) * R)));
}
// Nehezítés: a ROSSZ válaszok kiválasztása (a kérdezett országokat az Ismertség szűri).
const BENJI_LEVELS = [
  { v:'easy', l:'Könnyű',   h:'A rossz válaszok más földrészről, ismert országokból jönnek' },
  { v:'mid',  l:'Közepes',  h:'A rossz válaszok ugyanarról a földrészről jönnek' },
  { v:'hard', l:'Nehéz',    h:'A rossz válaszok a megfejtés szomszédai és a legközelebbi országok' },
];
const BENJI_FAME = [""")

rep("""const BENJI_DEFAULTS = { regions: ['eu','as','af','am','oc'], types: ['cap','flag','pop','shape'], fame: 2, count: 10, secs: 20, help: true };""",
    """const BENJI_DEFAULTS = { regions: ['eu','as','af','am','oc'], types: ['cap','flag','pop','shape'], fame: 2, level: 'mid', count: 10, secs: 20, help: true };""")
rep("""    fame: [1,2,3,4].includes(c.fame) ? c.fame : BENJI_DEFAULTS.fame,
""", """    fame: [1,2,3,4].includes(c.fame) ? c.fame : BENJI_DEFAULTS.fame,
    level: ['easy','mid','hard'].includes(c.level) ? c.level : BENJI_DEFAULTS.level,
""")

# ── A rossz válaszok sorrendje a szint szerint ──
rep("""      const near = benjiShuffle(others.filter(x => x.reg === c.reg && Math.abs(x.fame - c.fame) <= 1), rnd);
      const rest = benjiShuffle(others.filter(x => !near.includes(x)), rnd);
      const ds = [];
      for (const x of near.concat(rest)) {""",
"""      let order;
      if (cfg.level === 'hard') {
        // A megfejtés körül: előbb a szárazföldi szomszédok (a 6 legközelebbiből sorsolva,
        // hogy ugyanarra az országra ne mindig ugyanaz jöjjön), aztán távolság szerint a
        // legközelebbiek (szigetországnál csak ezek vannak).
        const nb = (BENJI_GEO[c.id] || {}).nb || [];
        const byDist = others.slice().sort((x, y) => benjiDist(c.id, x.id) - benjiDist(c.id, y.id));
        const nbs = byDist.filter(x => nb.includes(x.id)), rest = byDist.filter(x => !nb.includes(x.id));
        order = benjiShuffle(nbs.slice(0, 6), rnd).concat(nbs.slice(6), benjiShuffle(rest.slice(0, 4), rnd), rest.slice(4));
      } else if (cfg.level === 'easy') {
        // Más földrész, ismert országok: könnyen kizárható rossz válaszok.
        const far = benjiShuffle(others.filter(x => x.reg !== c.reg && x.fame <= 2), rnd);
        order = far.concat(benjiShuffle(others.filter(x => !far.includes(x)), rnd));
      } else {
        const near = benjiShuffle(others.filter(x => x.reg === c.reg && Math.abs(x.fame - c.fame) <= 1), rnd);
        order = near.concat(benjiShuffle(others.filter(x => !near.includes(x)), rnd));
      }
      const ds = [];
      for (const x of order) {""")

# ── Beállítás-sor ──
rep("""      <CfgRow label="Ismertség" hint={(BENJI_FAME.find(f => f.v === cfg.fame) || {}).h}""",
"""      <CfgRow label="Nehezítés" hint={(BENJI_LEVELS.find(f => f.v === cfg.level) || {}).h + (cfg.types.includes('pop') ? ' (a népesség-sávokra nem hat)' : '')}
        options={BENJI_LEVELS.map(f => ({ v:f.v, l:f.l }))} value={cfg.level} onPick={v => setConfig(c => ({ ...c, level: v }))} />
      <CfgRow label="Ismertség" hint={(BENJI_FAME.find(f => f.v === cfg.fame) || {}).h}""")

# A lobby összegzője a szintet is kiírja.
rep("{cfg.count} kérdés · {cfg.secs} mp</span>", "{cfg.count} kérdés · {cfg.secs} mp · {(BENJI_LEVELS.find(f => f.v === cfg.level) || {}).l}</span>")

io.open(p, 'w', encoding='utf-8').write(s)
print('OK')
