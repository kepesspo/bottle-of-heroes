# v10.507 — Benji kedvence: a képes kérdés csak akkor indul, ha MINDENKINÉL betöltött a kép
import io
p = 'app.src.html'
s = io.open(p, encoding='utf-8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.506'", "const APP_VERSION = 'v10.507'")

# ── Kép: több tartalék-URL + betöltés-ellenőrzés ──
rep("""      return { src: ii.thumburl || ii.url, credit: (artist || 'ismeretlen') + ' · ' + lic };""",
"""      // Tartalékok: a 960-as bélyeg, egy kisebb (500-as) bélyeg, végül az eredeti fájl.
      const th = ii.thumburl || ii.url;
      const srcs = [th, th.replace(/\\/960px-/, '/500px-'), ii.url].filter((x, i, a) => x && a.indexOf(x) === i);
      return { src: th, srcs, credit: (artist || 'ismeretlen') + ' · ' + lic };""")
rep("""// A következő kérdés képét előre feloldjuk és letöltjük.
function benjiPreload(q) {
  if (!q || q.t !== 'photo' || !BENJI_PLACES[q.p]) return;
  benjiPlaceImage(BENJI_PLACES[q.p]).then(r => { if (r) { const im = new Image(); im.src = r.src; } });
}""", """// Egy kép tényleges betöltése: a tartalék-URL-eken sorban végigmegy, az első BETÖLTÖTT címet adja
// (vagy null-t). Eredmény eszközönként gyorsítótárazva — a kérdés-lap ugyanezt a címet rajzolja.
const _benjiImgOk = {};
const BENJI_IMG_TIMEOUT = 12000;
function benjiLoadImg(srcs) {
  const list = (srcs || []).filter(Boolean);
  if (!list.length) return Promise.resolve(null);
  const key = list.join('|');
  if (_benjiImgOk[key]) return _benjiImgOk[key];
  const job = (async () => {
    for (const u of list) {
      const ok = await new Promise(res => {
        const im = new Image(); let done = false;
        const fin = v => { if (!done) { done = true; clearTimeout(t); res(v); } };
        const t = setTimeout(() => fin(false), BENJI_IMG_TIMEOUT);
        im.onload = () => fin(im.naturalWidth > 0); im.onerror = () => fin(false);
        im.referrerPolicy = 'no-referrer'; im.src = u;
      });
      if (ok) return u;
    }
    return null;
  })();
  _benjiImgOk[key] = job;
  job.then(v => { if (!v) delete _benjiImgOk[key]; });
  return job;
}
// A kép feloldása + betöltése egyben: { src (a betöltött cím), credit } vagy null.
// `given`: a host által már feloldott kép ({ srcs, credit }) — ilyenkor nincs saját API-hívás.
async function benjiReadyImage(pl, given) {
  let r = given && given.srcs && given.srcs.length ? given : null;
  if (!r) r = await benjiPlaceImage(pl);
  if (!r) return null;
  const src = await benjiLoadImg(r.srcs || [r.src]);
  return src ? { src, credit: r.credit } : null;
}
// A következő kérdés képét előre feloldjuk és letöltjük (csak a host — a telefonok a host címét kapják).
function benjiPreload(q) {
  if (!q || q.t !== 'photo' || !BENJI_PLACES[q.p]) return;
  benjiPlaceImage(BENJI_PLACES[q.p]).then(r => { if (r) benjiLoadImg(r.srcs || [r.src]); });
}
// Képes kérdésnél előbb 'prep' fázis jön: addig nem indul az óra, amíg mindenkinél be nem töltött a kép.
const benjiPhaseFor = (q) => (q && q.t === 'photo') ? 'prep' : 'q';
const BENJI_PREP_MAX = 20000;   // ennyi után akkor is indul (egy beragadt telefon ne állítsa meg a játékot)""")

# ── A kérdés-lap képe: a már betöltött címet rajzolja ──
rep("""function BenjiPhoto({ pl, big }) {
  const [img, setImg] = React.useState(undefined);   // undefined = tölt, null = nincs
  const [bad, setBad] = React.useState(false);
  React.useEffect(() => {
    let live = true; setImg(undefined); setBad(false);
    benjiPlaceImage(pl).then(r => { if (live) setImg(r || null); });
    return () => { live = false; };
  }, [pl.title]);""", """function BenjiPhoto({ pl, big, given }) {
  const [img, setImg] = React.useState(undefined);   // undefined = tölt, null = nincs
  const [bad, setBad] = React.useState(false);
  const gkey = given && given.srcs ? given.srcs.join('|') : '';
  React.useEffect(() => {
    let live = true; setImg(undefined); setBad(false);
    benjiReadyImage(pl, given).then(r => { if (live) setImg(r || null); });
    return () => { live = false; };
  }, [pl.title, gkey]);""")
rep("""          : img ? <img data-benji-photo={pl.title} src={img.src} alt="" onError={() => setBad(true)} style=""",
"""          : img ? <img data-benji-photo={pl.title} src={img.src} alt="" referrerPolicy="no-referrer" onError={() => setBad(true)} style=""")
rep("""function BenjiQuestionCard({ q, big, hints }) {
  const c = BENJI_BY_ID[q.c] || {};
  const tp = BENJI_TYPE[q.t] || {};
  const pl = q.t === 'photo' ? BENJI_PLACES[q.p] : null;
  const visual = pl ? <BenjiPhoto pl={pl} big={big} />""", """function BenjiQuestionCard({ q, big, hints, img }) {
  const c = BENJI_BY_ID[q.c] || {};
  const tp = BENJI_TYPE[q.t] || {};
  const pl = q.t === 'photo' ? BENJI_PLACES[q.p] : null;
  const visual = pl ? <BenjiPhoto pl={pl} big={big} given={img} />""")

# ── Host: fázis-indítás ──
rep("""      setLocal({ gameIdx, phase:'q', qi:0, qs: benjiBuildQuestions(cfg),""", """      const qs0 = benjiBuildQuestions(cfg);
      setLocal({ gameIdx, phase: benjiPhaseFor(qs0[0]), qi:0, qs: qs0, pimg: null,""")
rep("""      setLocal({ gameIdx, phase: benjiPhaseFor(qs0[0]), qi:0, qs: qs0, pimg: null, secs: cfg.secs, help: cfg.help, speed: cfg.speed, qAt: Date.now(),
                 joined: players.map(p => p.id), scores:{}, hits:{}, drinks:{}, helps:{}, res:null });""",
"""      setLocal({ gameIdx, phase: benjiPhaseFor(qs0[0]), qi:0, qs: qs0, pimg: null, secs: cfg.secs, help: cfg.help, speed: cfg.speed, qAt: Date.now(),
                 joined: players.map(p => p.id), scores:{}, hits:{}, drinks:{}, helps:{}, res:null });""")
rep("""                          benjiAns: null }).catch(() => {});""", """                          benjiAns: null, benjiReady: null }).catch(() => {});""")
rep("""    put({ ...st, phase:'q', qi:0, qs: benjiBuildQuestions(cfg), secs: cfg.secs, help: cfg.help, speed: cfg.speed, qAt: Date.now(), joined: ids, scores:{}, hits:{}, drinks:{}, helps:{}, res:null });""",
"""    const qs0 = benjiBuildQuestions(cfg);
    put({ ...st, phase: benjiPhaseFor(qs0[0]), qi:0, qs: qs0, pimg: null, secs: cfg.secs, help: cfg.help, speed: cfg.speed, qAt: Date.now(), joined: ids, scores:{}, hits:{}, drinks:{}, helps:{}, res:null });""")
rep("""    put({ ...st, phase:'q', qi: qi + 1, qAt: Date.now(), res:null, joined: joined.concat(more) });""",
"""    put({ ...st, phase: benjiPhaseFor(st.qs[qi + 1]), qi: qi + 1, qAt: Date.now(), pimg: null, res:null, joined: joined.concat(more) });""")

# ── Host: a 'prep' fázis — feloldja a képet, leküldi, megvárja, hogy mindenkinél betöltsön ──
rep("""  function reveal() {
    if (!st || st.phase !== 'q' || bookedRef.current === qi) return;""", """  const stRef = React.useRef(st); stRef.current = st;
  const [hostImgQi, setHostImgQi] = React.useState(-1);   // a host maga is betöltötte (vagy feladta)
  React.useEffect(() => {
    if (phase !== 'prep' || !q) return;
    let live = true;
    const pl = BENJI_PLACES[q.p];
    benjiPlaceImage(pl).then(r => {
      if (!live) return;
      const cur = stRef.current;
      if (!cur || cur.phase !== 'prep' || cur.qi !== qi) return;
      // A feloldott címet leküldjük: a telefonoknak nem kell maguknak a Wikimediát kérdezni.
      put({ ...cur, pimg: { qi, srcs: r ? (r.srcs || [r.src]) : [], credit: r ? r.credit : '' } });
      return benjiLoadImg(r ? (r.srcs || [r.src]) : []);
    }).then(() => { if (live) setHostImgQi(qi); });
    return () => { live = false; };
  }, [phase, qi]);
  const readyMap = isOnline ? ((room && room.benjiReady) || {}) : {};
  const readyIds = joined.filter(id => readyMap[id] === qi || (id === hostSelfRef.current && hostImgQi === qi));
  const prepDone = phase === 'prep' && hostImgQi === qi && (!isOnline || joined.every(id => readyIds.includes(id)));
  function goQuestion() {
    const cur = stRef.current;
    if (!cur || cur.phase !== 'prep') return;
    put({ ...cur, phase:'q', qAt: Date.now() });
  }
  React.useEffect(() => {
    if (phase !== 'prep') return;
    if (prepDone) { const t = setTimeout(goQuestion, 250); return () => clearTimeout(t); }
    const t = setTimeout(goQuestion, Math.max(0, (st.qAt || Date.now()) + BENJI_PREP_MAX - Date.now()));
    return () => clearTimeout(t);
  }, [phase, qi, prepDone]);

  function reveal() {
    if (!st || st.phase !== 'q' || bookedRef.current === qi) return;""")

# Host felület: a 'prep' képernyő
rep("""  if (!q) return null;
  const inReveal = phase === 'reveal';
  const res = st.res || {};
  const offPlayer""", """  if (!q) return null;
  if (phase === 'prep') {
    return wrap(
      <React.Fragment>
        <div style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between', gap:10 }}>
          <span data-benji-counter style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:T.inkSoft, letterSpacing:'0.06em' }}>KÉRDÉS {qi + 1} / {st.qs.length}</span>
        </div>
        <div data-benji-prep={isOnline ? readyIds.length + '/' + joined.length : (hostImgQi === qi ? 'ok' : 'wait')}
          style={{ width:'100%', background:T.surface, borderRadius:20, boxShadow:T.shadow, padding:'26px 16px', display:'flex', flexDirection:'column', alignItems:'center', gap:12, boxSizing:'border-box' }}>
          <div style={{ fontSize:40, lineHeight:1 }}>📷</div>
          <div style={{ fontFamily:T.font, fontWeight:900, fontSize:19, color:T.ink, textAlign:'center' }}>Kép betöltése…</div>
          <div style={{ fontFamily:T.font, fontWeight:700, fontSize:14, color:T.inkSoft, textAlign:'center' }}>
            {isOnline ? `Ha mindenkinél betöltött, indul a kérdés — ${readyIds.length} / ${joined.length} kész` : 'Ha betöltött, indul a kérdés.'}
          </div>
          {isOnline && <BenjiAnsweredRow players={players} ids={joined} answered={readyIds} />}
        </div>
        <button data-benji-prepgo onClick={goQuestion} style={{ padding:'8px 16px', borderRadius:12, border:'none', background:'rgba(20,30,50,0.07)', fontFamily:T.font, fontWeight:700, fontSize:13, color:T.inkSoft, cursor:'pointer' }}>Indítás most</button>
      </React.Fragment>
    );
  }
  const inReveal = phase === 'reveal';
  const res = st.res || {};
  const offPlayer""")
rep("""      <BenjiQuestionCard q={q} big hints={inReveal ? 3 : benjiHintsShown(totalMs ? 1 - leftMs / totalMs : 0)} />""",
"""      <BenjiQuestionCard q={q} big img={st.pimg && st.pimg.qi === qi ? st.pimg : undefined} hints={inReveal ? 3 : benjiHintsShown(totalMs ? 1 - leftMs / totalMs : 0)} />""")

# ── Telefon: betölti a host által küldött képet, és jelzi, hogy kész ──
rep("""  React.useEffect(() => { if (st && st.qs) { benjiPreload(st.qs[qi]); benjiPreload(st.qs[qi + 1]); } }, [qi, st && st.qs && st.qs.length]);
  const slTimerRef""", """  // Képes kérdés: a 'prep' fázisban a host leküldi a kép címét → betöltjük → `benjiReady.<pid> = qi`.
  const pimg = st && st.pimg && st.pimg.qi === qi ? st.pimg : null;
  const [prepState, setPrepState] = React.useState({});   // qi -> 'loading' | 'ok' | 'fail'
  React.useEffect(() => {
    if (phase !== 'prep' || !pimg || !me || !q || q.t !== 'photo') return;
    let live = true;
    setPrepState(m => ({ ...m, [qi]: 'loading' }));
    benjiReadyImage(BENJI_PLACES[q.p], pimg).then(r => {
      if (!live) return;
      setPrepState(m => ({ ...m, [qi]: r ? 'ok' : 'fail' }));
      const ref = bohRoomRef(code);
      ref && ref.update({ ['benjiReady.' + me.id]: qi }).catch(() => {});
    });
    return () => { live = false; };
  }, [phase, qi, !!pimg, me && me.id]);
  const slTimerRef""")
rep("""  const isIn = (st.joined || []).includes(me.id);
  const inReveal = phase === 'reveal';
  return shell(""", """  const isIn = (st.joined || []).includes(me.id);
  const inReveal = phase === 'reveal';
  if (phase === 'prep') {
    const rm = room.benjiReady || {}; const js = st.joined || [];
    const nReady = js.filter(id => rm[id] === qi || (id === me.id && prepState[qi] && prepState[qi] !== 'loading')).length;
    return shell(
      <React.Fragment>
        {head}
        <div style={{ width:'100%', fontFamily:T.font, fontWeight:900, fontSize:13, color:T.inkSoft, letterSpacing:'0.06em' }}>KÉRDÉS {qi + 1} / {st.qs.length}</div>
        <div data-benji-phoneprep={prepState[qi] || 'wait'} style={{ width:'100%', marginTop:20, textAlign:'center', fontFamily:T.font }}>
          <div style={{ fontSize:40 }}>📷</div>
          <div style={{ fontWeight:900, fontSize:18, color:T.ink, marginTop:6 }}>
            {prepState[qi] === 'ok' || prepState[qi] === 'fail' ? 'Nálad kész — várjuk a többieket…' : 'Kép betöltése…'}
          </div>
          <div style={{ fontWeight:700, fontSize:13.5, color:T.inkSoft, marginTop:6 }}>Ha mindenkinél betöltött, indul a kérdés · {nReady} / {js.length}</div>
        </div>
      </React.Fragment>
    );
  }
  return shell(""")
rep("""      <BenjiQuestionCard q={q} hints={inReveal ? 3 : benjiHintsShown(total ? 1 - left / total : 0)} />""",
"""      <BenjiQuestionCard q={q} img={pimg || undefined} hints={inReveal ? 3 : benjiHintsShown(total ? 1 - left / total : 0)} />""")

io.open(p, 'w', encoding='utf-8').write(s)
print('OK')
