# v10.502 — Benji kedvence: új kérdéstípus — Pénznem
import io
p = 'app.src.html'
s = io.open(p, encoding='utf-8').read()
cur = io.open('benji_currency.txt', encoding='utf-8').read().strip()
rows = [l.split('|') for l in cur.split('\n')]
assert len(rows) == 197 and all(len(r) == 4 for r in rows)
ids = [l.split('|')[0] for l in io.open('benji_countries.txt', encoding='utf-8').read().strip().split('\n')]
assert [r[0] for r in rows] == ids, 'a pénznem-lista sorrendje/kódjai térnek el az országlistától'

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.501'", "const APP_VERSION = 'v10.502'")

rep("""  { k:'shape', l:'Térképvázlat', e:'🗺️', q:'Melyik ország ez?' },
];""", """  { k:'shape', l:'Térképvázlat', e:'🗺️', q:'Melyik ország ez?' },
  { k:'cur',   l:'Pénznem',      e:'💰', q:'Mi a pénzneme?' },
];
// Pénznem: ISO|valutakód|rövid név (a válasz-gombon)|teljes név (a megfejtésben).
// A rövid név a „család" (dollár, frank, euró…): a válaszlehetőségek ebben KÜLÖNBÖZNEK,
// különben a „kanadai dollár" a nevével kiadná magát.
const BENJI_CUR_RAW = `""" + cur + """`;
const BENJI_CUR = {};
BENJI_CUR_RAW.split('\\n').forEach(l => { const [id, code, b, full] = l.split('|'); if (code !== '-') BENJI_CUR[id] = { code, b, full }; });
const benjiNorm = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
// A pénznem neve kiadja az országot (afgáni, boliviano, leone) → nem kérdezzük.
function benjiCurGiveaway(c) {
  const k = BENJI_CUR[c.id]; if (!k) return true;
  const b = benjiNorm(k.b), n = benjiNorm(c.name);
  return n.slice(0, 4) === b.slice(0, 4) || (b.length >= 4 && n.includes(b));
}""")

rep("""  if (t === 'shape') return BENJI_SHAPE_IDS.has(c.id);
  return true;""", """  if (t === 'shape') return BENJI_SHAPE_IDS.has(c.id);
  if (t === 'cur') return !benjiCurGiveaway(c);
  return true;""")

rep("""types: ['cap','flag','pop','shape'], fame: 2, level: 'mid',""", """types: ['cap','flag','pop','shape','cur'], fame: 2, level: 'mid',""")

# Zavaró válaszok: csak pénznemmel bíró ország, más „családdal", mint a megfejtés és egymás.
rep("""        if (t === 'flag' && ds.some(y => benjiLooksAlike(x.id, y.id))) continue;
        ds.push(x);
      }
      const all = benjiShuffle([c].concat(ds), rnd);
      o = all.map(x => t === 'cap' ? x.cap : x.id);""",
"""        if (t === 'flag' && ds.some(y => benjiLooksAlike(x.id, y.id))) continue;
        if (t === 'cur') {
          const xb = BENJI_CUR[x.id] && BENJI_CUR[x.id].b;
          if (!xb || xb === BENJI_CUR[c.id].b || ds.some(y => BENJI_CUR[y.id].b === xb)) continue;
        }
        ds.push(x);
      }
      const all = benjiShuffle([c].concat(ds), rnd);
      o = all.map(x => t === 'cap' ? x.cap : t === 'cur' ? BENJI_CUR[x.id].b : x.id);""")

rep("""  if (q.t === 'cap') return opt;
  return (BENJI_BY_ID[opt] || {}).name || opt;""", """  if (q.t === 'cap') return opt;
  if (q.t === 'cur') return String(opt).charAt(0).toUpperCase() + String(opt).slice(1);
  return (BENJI_BY_ID[opt] || {}).name || opt;""")

# Megfejtés-kártya
rep("""  else if (q.t === 'pop') line = <React.Fragment>{c.name} lakossága: kb. {strong(benjiFmtPop(c.pop))}</React.Fragment>;""",
"""  else if (q.t === 'pop') line = <React.Fragment>{c.name} lakossága: kb. {strong(benjiFmtPop(c.pop))}</React.Fragment>;
  else if (q.t === 'cur') line = <React.Fragment>{c.name} pénzneme: {strong((BENJI_CUR[c.id] || {}).full)}</React.Fragment>;""")
rep("""    : q.t !== 'cap' && c.cap ? 'Főváros: ' + c.cap : null;""",
"""    : q.t === 'cur' ? 'Kód: ' + ((BENJI_CUR[c.id] || {}).code || '') + (c.cap ? ' · Főváros: ' + c.cap : '')
    : q.t !== 'cap' && c.cap ? 'Főváros: ' + c.cap : null;""")

io.open(p, 'w', encoding='utf-8').write(s)
print('OK')
