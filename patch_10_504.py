# v10.504 — Benji kedvence: új kérdéstípus — „Hol készült a kép?" (fotó + fokozatos tippek)
import io, json, os
p = 'app.src.html'
s = io.open(p, encoding='utf-8').read()

# ── Adat: helyszínek (benji_places.txt): ISO|enwiki cikk|helyszín|város|tipp1|tipp2|tipp3|Commons-fájl (opcionális) ──
countries = {l.split('|')[0] for l in io.open('benji_countries.txt', encoding='utf-8').read().strip().split('\n')}
rows = []
for l in io.open('benji_places.txt', encoding='utf-8').read().strip().split('\n'):
    parts = l.split('|'); assert len(parts) == 8, l
    assert parts[0] in countries, parts[0]
    for x in parts: assert '`' not in x
    rows.append(l)
assert len(rows) >= 50, len(rows)
places_raw = '\n'.join(rows).replace('\\', '\\\\')

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.503'", "const APP_VERSION = 'v10.504'")

rep("""  { k:'cur',   l:'Pénznem',      e:'💰', q:'Mi a pénzneme?' },
];""", """  { k:'cur',   l:'Pénznem',      e:'💰', q:'Mi a pénzneme?' },
  { k:'photo', l:'Hol készült?', e:'📷', q:'Melyik országban készült a kép?' },
];
// „Hol készült a kép?": ISO|angol Wikipédia-cikk|helyszín|város/vidék|tipp1|tipp2|tipp3|Commons-fájl.
// ⚠️ A képek JÁTÉK KÖZBEN töltődnek a Wikimediáról (minden eszköz maga kéri le, `origin=*`):
// a megadott Commons-fájl, vagy ha nincs, a cikk képei közül az első SZABAD LICENCŰ JPEG
// fotó — logó, térkép, címer, zászló kimarad. Hiba esetén a tippekből is kitalálható.
const BENJI_PLACES_RAW = `""" + places_raw + """`;
const BENJI_PLACES = BENJI_PLACES_RAW.split('\\n').map(l => { const [c, title, name, city, h1, h2, h3, file] = l.split('|'); return { c, title, name, city, hints: [h1, h2, h3], file: file || '' }; });
const BENJI_PLACES_BY_ISO = {};
BENJI_PLACES.forEach((pl, i) => { (BENJI_PLACES_BY_ISO[pl.c] = BENJI_PLACES_BY_ISO[pl.c] || []).push(i); });
// A tippek a kérdés idejének 25 / 50 / 75%-ánál jönnek elő (előtte csak a kép látszik).
const benjiHintsShown = (frac) => Math.max(0, Math.min(3, Math.floor(frac * 4 + 1e-9)));
const BENJI_FREE_LIC = /^(CC BY(-SA)? [0-9.]+|CC0|Public domain|PD)/i;
const BENJI_NOT_PHOTO = /logo|map|flag|coat|arms|locator|icon|diagram|plan|seal|emblem|symbol|signature|banner|commons-|wikipedia|svg/i;
const _benjiImg = {};   // cikk → Promise<{ src, credit } | null>
async function benjiApi(host, params) {
  const u = 'https://' + host + '/w/api.php?' + new URLSearchParams({ ...params, format:'json', origin:'*' }).toString();
  const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json();
}
function benjiPlaceImage(pl) {
  if (!pl) return Promise.resolve(null);
  if (_benjiImg[pl.title]) return _benjiImg[pl.title];
  const job = (async () => {
    // A megadott Commons-fájl jön először; ha az nem használható (törölték, nem szabad
    // licencű), a cikk képei közül választunk.
    let names = [];
    {
      let d = {};
      try { d = await benjiApi('en.wikipedia.org', { action:'query', titles: pl.title.replace(/_/g, ' '), prop:'pageimages|images', piprop:'name', imlimit:'60', redirects:'1' }); } catch (e) { if (!pl.file) throw e; }
      const pg = Object.values((d.query && d.query.pages) || {})[0] || {};
      const list = [pg.pageimage ? 'File:' + pg.pageimage : null].concat((pg.images || []).map(x => x.title)).filter(Boolean)
        .map(t => t.replace(/^File:/, '').replace(/ /g, '_'))
        .filter((t, i, a) => a.indexOf(t) === i && /\\.jpe?g$/i.test(t) && !BENJI_NOT_PHOTO.test(t));
      // A Wikipédia a cikk képeit ÁBÉCÉRENDBEN adja (nem a cikkbeli sorrendben): ha a fő kép
      // nem használható (logó), azt a fotót választjuk, amelynek a nevében a helyszín neve van.
      const words = benjiNorm(pl.title).split(/[^a-z0-9]+/).filter(w => w.length > 2 && !/^(the|and|of|de|la|del)$/.test(w));
      const score = (n) => { const x = benjiNorm(n); return words.filter(w => x.includes(w)).length; };
      const main = pg.pageimage ? pg.pageimage.replace(/ /g, '_') : null;
      names = list.map((n, i) => ({ n, i, s: n === main ? 99 : score(n) })).sort((x, y) => (y.s - x.s) || (x.i - y.i)).map(x => x.n).slice(0, 6);
    }
    if (pl.file) names = [pl.file].concat(names.filter(n => n !== pl.file)).slice(0, 7);
    if (!names.length) return null;
    const d2 = await benjiApi('commons.wikimedia.org', { action:'query', titles: names.map(n => 'File:' + n).join('|'), prop:'imageinfo', iiprop:'url|size|mime|extmetadata', iiurlwidth:'960' });
    const pages = Object.values((d2.query && d2.query.pages) || {});
    const norm = {}; ((d2.query && d2.query.normalized) || []).forEach(x => { norm[x.to] = x.from; });
    const byName = {}; pages.forEach(pg => { if (pg.imageinfo) byName[(norm[pg.title] || pg.title).replace(/^File:/, '').replace(/ /g, '_')] = pg.imageinfo[0]; });
    for (const n of names) {
      const ii = byName[n]; if (!ii) continue;
      const em = ii.extmetadata || {};
      const lic = ((em.LicenseShortName || {}).value || '').trim();
      if (ii.mime !== 'image/jpeg' || !BENJI_FREE_LIC.test(lic) || (ii.width || 0) < 500) continue;
      const artist = String((em.Artist || {}).value || '').replace(/<[^>]+>/g, '').replace(/\\s+/g, ' ').trim().slice(0, 48);
      return { src: ii.thumburl || ii.url, credit: (artist || 'ismeretlen') + ' · ' + lic };
    }
    return null;
  })().catch(() => { delete _benjiImg[pl.title]; return null; });
  _benjiImg[pl.title] = job;
  return job;
}
// A következő kérdés képét előre feloldjuk és letöltjük.
function benjiPreload(q) {
  if (!q || q.t !== 'photo' || !BENJI_PLACES[q.p]) return;
  benjiPlaceImage(BENJI_PLACES[q.p]).then(r => { if (r) { const im = new Image(); im.src = r.src; } });
}""")

rep("""  if (t === 'cur') return !benjiCurGiveaway(c);
  return true;""", """  if (t === 'cur') return !benjiCurGiveaway(c);
  if (t === 'photo') return !!BENJI_PLACES_BY_ISO[c.id];
  return true;""")

rep("""types: ['cap','flag','pop','shape','cur'], fame: 2,""", """types: ['cap','flag','pop','shape','cur','photo'], fame: 2,""")

# A kérdés a helyszín indexét is viszi (`p`); a válaszok országok (mint a zászlónál).
rep("""    used.add(c.id);
    qs.push(sl ? { t, c: c.id, o, a, sl: 1 } : { t, c: c.id, o, a });""", """    used.add(c.id);
    if (t === 'photo') { const pl = BENJI_PLACES_BY_ISO[c.id]; qs.push({ t, c: c.id, o, a, p: pl[Math.floor(rnd() * pl.length)] }); continue; }
    qs.push(sl ? { t, c: c.id, o, a, sl: 1 } : { t, c: c.id, o, a });""")

# ── A kép + a tippek a kérdés-lapon ──
rep("""function BenjiQuestionCard({ q, big }) {
  const c = BENJI_BY_ID[q.c] || {};
  const tp = BENJI_TYPE[q.t] || {};
  const visual = q.t === 'flag' ? <BenjiFlag id={q.c} h={big ? 150 : 96} />""",
"""function BenjiPhoto({ pl, big }) {
  const [img, setImg] = React.useState(undefined);   // undefined = tölt, null = nincs
  const [bad, setBad] = React.useState(false);
  React.useEffect(() => {
    let live = true; setImg(undefined); setBad(false);
    benjiPlaceImage(pl).then(r => { if (live) setImg(r || null); });
    return () => { live = false; };
  }, [pl.title]);
  const fail = img === null || bad;
  return (
    <div style={{ width:'100%' }}>
      <div data-benji-photobox={img === undefined ? 'loading' : fail ? 'fail' : 'ok'} style={{ width:'100%', height: big ? 300 : 200, borderRadius:14, overflow:'hidden', background:'#1B2230', display:'grid', placeItems:'center' }}>
        {fail ? <span style={{ padding:'0 16px', textAlign:'center', fontFamily:T.font, fontWeight:800, fontSize:14, color:'#fffb' }}>📷 A kép nem töltődött be — a tippekből is kitalálható</span>
          : img ? <img data-benji-photo={pl.title} src={img.src} alt="" onError={() => setBad(true)} style={{ width:'100%', height:'100%', objectFit:'contain', display:'block' }} />
          : <span style={{ fontFamily:T.font, fontWeight:800, fontSize:14, color:'#fff9' }}>📷 Kép betöltése…</span>}
      </div>
      {img && !fail && <div data-benji-credit style={{ fontFamily:T.font, fontSize:10, color:T.inkMute, marginTop:3, textAlign:'right', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>Fotó: {img.credit} · Wikimedia Commons</div>}
    </div>
  );
}
function BenjiHints({ pl, n, big }) {
  return (
    <div data-benji-hints={n} style={{ width:'100%', display:'flex', flexDirection:'column', gap:6 }}>
      {pl.hints.map((h, i) => i < n ? (
        <div key={i} data-benji-hint={i} style={{ display:'flex', gap:8, alignItems:'flex-start', padding: big ? '8px 12px' : '7px 10px', borderRadius:12, background:'#FFF4D6', fontFamily:T.font, fontWeight:700, fontSize: big ? 15.5 : 13.5, color:'#5A4310', lineHeight:1.3 }}>
          <span style={{ flexShrink:0 }}>💡</span><span><b>{i + 1}. tipp:</b> {h}</span>
        </div>
      ) : (
        <div key={i} style={{ padding: big ? '8px 12px' : '7px 10px', borderRadius:12, border:`1.5px dashed ${T.inkMute}55`, fontFamily:T.font, fontWeight:700, fontSize: big ? 14 : 12.5, color:T.inkMute }}>
          {i + 1}. tipp — hamarosan…
        </div>
      ))}
    </div>
  );
}
function BenjiQuestionCard({ q, big, hints }) {
  const c = BENJI_BY_ID[q.c] || {};
  const tp = BENJI_TYPE[q.t] || {};
  const pl = q.t === 'photo' ? BENJI_PLACES[q.p] : null;
  const visual = pl ? <BenjiPhoto pl={pl} big={big} />
    : q.t === 'flag' ? <BenjiFlag id={q.c} h={big ? 150 : 96} />""")
rep("""      {visual}
      <div style={{ fontFamily:T.font, fontWeight:800, fontSize: big ? 17 : 14.5, color:T.inkSoft, textAlign:'center' }}>{tp.q}</div>
    </div>""", """      {visual}
      <div style={{ fontFamily:T.font, fontWeight:800, fontSize: big ? 17 : 14.5, color:T.inkSoft, textAlign:'center' }}>{tp.q}</div>
      {pl && <BenjiHints pl={pl} n={hints || 0} big={big} />}
    </div>""")

# Megfejtés-kártya: a helyszín neve
rep("""  else if (q.t === 'cur') line =""", """  else if (q.t === 'photo') line = <React.Fragment>A kép helye: {strong((BENJI_PLACES[q.p] || {}).name)}</React.Fragment>;
  else if (q.t === 'cur') line =""")
rep("""    : q.t === 'cur' ? 'Kód: '""", """    : q.t === 'photo' ? ((BENJI_PLACES[q.p] || {}).city || '') + ', ' + c.name
    : q.t === 'cur' ? 'Kód: '""")

# Host: tippek az óra szerint + előtöltés
rep("""      <BenjiQuestionCard q={q} big />""", """      <BenjiQuestionCard q={q} big hints={inReveal ? 3 : benjiHintsShown(totalMs ? 1 - leftMs / totalMs : 0)} />""")
rep("""  const totalMs = st ? st.secs * 1000 * benjiSpeed() : 0;
  const leftMs = st && phase === 'q' ? Math.max(0, st.qAt + totalMs - now) : 0;
""", """  const totalMs = st ? st.secs * 1000 * benjiSpeed() : 0;
  const leftMs = st && phase === 'q' ? Math.max(0, st.qAt + totalMs - now) : 0;
  React.useEffect(() => { if (st && st.qs) { benjiPreload(st.qs[qi]); benjiPreload(st.qs[qi + 1]); } }, [qi, st && st.qs && st.qs.length]);
""")
# Telefon: ugyanígy, a SAJÁT órája szerint
rep("""      <BenjiQuestionCard q={q} />""", """      <BenjiQuestionCard q={q} hints={inReveal ? 3 : benjiHintsShown(total ? 1 - left / total : 0)} />""")
rep("""  const left = phase === 'q' ? Math.max(0, (seenRef.current[qi] || now) + total - now) : 0;
""", """  const left = phase === 'q' ? Math.max(0, (seenRef.current[qi] || now) + total - now) : 0;
  React.useEffect(() => { if (st && st.qs) { benjiPreload(st.qs[qi]); benjiPreload(st.qs[qi + 1]); } }, [qi, st && st.qs && st.qs.length]);
""")

if os.environ.get('DRY'): print('DRY OK'); raise SystemExit
io.open(p, 'w', encoding='utf-8').write(s)
print('OK', len(rows), 'helyszín')
