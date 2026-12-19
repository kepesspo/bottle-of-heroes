# v10.508 — Benji kedvence: 3-2-1 visszaszámlálás minden kérdés előtt + a host-játékos órája a hostéval egyezik
import io
p = 'app.src.html'
s = io.open(p, encoding='utf-8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.507'", "const APP_VERSION = 'v10.508'")

# ── Konstans + a visszaszámláló nézet ──
rep("""const benjiPhaseFor = (q) => (q && q.t === 'photo') ? 'prep' : 'q';""",
"""const benjiPhaseFor = (q) => (q && q.t === 'photo') ? 'prep' : 'q';
// Minden kérdés előtt 3-2-1: a `qAt` a JÖVŐBE mutat (most + 3 mp), az óra onnan indul.
// Teszt-fogódzó: `window.__benjiCountMs` (pl. 0 = nincs visszaszámlálás).
const benjiCountMs = () => (typeof window !== 'undefined' && typeof window.__benjiCountMs === 'number') ? window.__benjiCountMs : 3000;
function BenjiCountdown({ msLeft, cd, q, big }) {
  const step = (cd || 3000) / 3;
  const n = Math.min(3, Math.max(1, Math.ceil(msLeft / step)));
  const tp = (q && BENJI_TYPE[q.t]) || {};
  return (
    <div data-benji-countdown={n} style={{ width:'100%', background:T.surface, borderRadius:20, boxShadow:T.shadow, padding: big ? '34px 16px' : '26px 16px', display:'flex', flexDirection:'column', alignItems:'center', gap:12, boxSizing:'border-box' }}>
      <div style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 12px', borderRadius:999, background:T.mintSoft, fontFamily:T.font, fontWeight:900, fontSize:12, color:T.mintDeep, letterSpacing:'0.06em', textTransform:'uppercase' }}>
        <span>{tp.e}</span><span>{tp.l}</span>
      </div>
      <div key={n} style={{ width: big ? 150 : 120, height: big ? 150 : 120, borderRadius:999, background:T.mint, color:'#fff', display:'grid', placeItems:'center',
                            fontFamily:T.font, fontWeight:900, fontSize: big ? 84 : 68, lineHeight:1, boxShadow:'0 8px 24px rgba(0,0,0,0.15)', animation:'benjiCdPop 0.45s ease-out' }}>{n}</div>
      <div style={{ fontFamily:T.font, fontWeight:900, fontSize: big ? 19 : 17, color:T.ink }}>Készülj!</div>
      <style>{'@keyframes benjiCdPop{0%{transform:scale(1.5);opacity:0}100%{transform:scale(1);opacity:1}}'}</style>
    </div>
  );
}""")

# ── Host: a `qAt` mostantól most + visszaszámlálás ──
rep("""      setLocal({ gameIdx, phase: benjiPhaseFor(qs0[0]), qi:0, qs: qs0, pimg: null, secs: cfg.secs, help: cfg.help, speed: cfg.speed, qAt: Date.now(),""",
"""      setLocal({ gameIdx, phase: benjiPhaseFor(qs0[0]), qi:0, qs: qs0, pimg: null, secs: cfg.secs, help: cfg.help, speed: cfg.speed, qAt: Date.now() + (benjiPhaseFor(qs0[0]) === 'q' ? benjiCountMs() : 0), cd: benjiCountMs(),""")
rep("""    put({ ...cur, phase:'q', qAt: Date.now() });""", """    put({ ...cur, phase:'q', qAt: Date.now() + benjiCountMs(), cd: benjiCountMs() });""")
rep("""    put({ ...st, phase: benjiPhaseFor(qs0[0]), qi:0, qs: qs0, pimg: null, secs: cfg.secs, help: cfg.help, speed: cfg.speed, qAt: Date.now(), joined: ids,""",
"""    put({ ...st, phase: benjiPhaseFor(qs0[0]), qi:0, qs: qs0, pimg: null, secs: cfg.secs, help: cfg.help, speed: cfg.speed, qAt: Date.now() + (benjiPhaseFor(qs0[0]) === 'q' ? benjiCountMs() : 0), cd: benjiCountMs(), joined: ids,""")
rep("""    put({ ...st, phase: benjiPhaseFor(st.qs[qi + 1]), qi: qi + 1, qAt: Date.now(), pimg: null,""",
"""    put({ ...st, phase: benjiPhaseFor(st.qs[qi + 1]), qi: qi + 1, qAt: Date.now() + (benjiPhaseFor(st.qs[qi + 1]) === 'q' ? benjiCountMs() : 0), cd: benjiCountMs(), pimg: null,""")
rep("""  const leftMs = st && phase === 'q' ? Math.max(0, st.qAt + totalMs - now) : 0;""",
"""  const nowT = Math.max(now, Date.now());
  const counting = !!(st && phase === 'q' && nowT < st.qAt);
  const leftMs = st && phase === 'q' ? Math.max(0, Math.min(totalMs, st.qAt + totalMs - nowT)) : 0;""")

# Host felület: visszaszámlálás alatt a kérdés helyett 3-2-1
rep("""  const inReveal = phase === 'reveal';
  const res = st.res || {};
  const offPlayer = offTurnId ? pById(offTurnId) : null;""", """  if (counting) {
    const cp = offTurnId ? pById(offTurnId) : null;
    return wrap(
      <React.Fragment>
        <div style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between', gap:10 }}>
          <span data-benji-counter style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:T.inkSoft, letterSpacing:'0.06em' }}>KÉRDÉS {qi + 1} / {st.qs.length}</span>
          {!isOnline && cp && <span style={{ display:'inline-flex', alignItems:'center', gap:6, fontFamily:T.font, fontWeight:900, fontSize:14, color:T.ink }}><PlayerAvatar player={cp} size={24} />{cp.name} jön</span>}
        </div>
        <BenjiCountdown msLeft={st.qAt - nowT} cd={st.cd} q={q} big />
      </React.Fragment>
    );
  }
  const inReveal = phase === 'reveal';
  const res = st.res || {};
  const offPlayer = offTurnId ? pById(offTurnId) : null;""")

# ── Telefon: az óra kezdete ──
rep("""  const left = phase === 'q' ? Math.max(0, (seenRef.current[qi] || now) + total - now) : 0;""",
"""  // A host saját játékos-nézete (`fixedId`) UGYANAZON az eszközön fut, mint a host → a host `qAt`-ja
  // pontosan jó (benne a 3-2-1): így nem az átváltás pillanatától indul az órája. A többi telefon a
  // kérdés MEGÉRKEZÉSÉTŐL számol (+ a visszaszámlálás), mert a host órája más eszközön jár.
  const cdMs = st && typeof st.cd === 'number' ? st.cd : 0;
  const qStart = !st ? 0 : fixedId ? st.qAt : (seenRef.current[qi] || Date.now()) + cdMs;
  const nowT = Math.max(now, Date.now());
  const counting = phase === 'q' && nowT < qStart;
  const left = phase === 'q' ? Math.max(0, Math.min(total, qStart + total - nowT)) : 0;""")
rep("""    const ms = Math.max(0, Date.now() - (seenRef.current[qi] || Date.now()));""",
"""    const ms = Math.max(0, Date.now() - (qStart || Date.now()));""")
rep("""    const svms = Math.max(0, Date.now() - (seenRef.current[qi] || Date.now()));""",
"""    const svms = Math.max(0, Date.now() - (qStart || Date.now()));""")
rep("""  const canChange = phase === 'q' && left > 0 && !allIn;""", """  const canChange = phase === 'q' && !counting && left > 0 && !allIn;""")
rep("""  return shell(
    <React.Fragment>
      {head}
      <div style={{ width:'100%', display:'flex', justifyContent:'space-between', fontFamily:T.font, fontWeight:900, fontSize:13, color:T.inkSoft, letterSpacing:'0.06em' }}>
        <span>KÉRDÉS {qi + 1} / {st.qs.length}</span>
      </div>""", """  if (counting) {
    return shell(
      <React.Fragment>
        {head}
        <div style={{ width:'100%', fontFamily:T.font, fontWeight:900, fontSize:13, color:T.inkSoft, letterSpacing:'0.06em' }}>KÉRDÉS {qi + 1} / {st.qs.length}</div>
        <BenjiCountdown msLeft={qStart - nowT} cd={cdMs} q={q} />
      </React.Fragment>
    );
  }
  return shell(
    <React.Fragment>
      {head}
      <div style={{ width:'100%', display:'flex', justifyContent:'space-between', fontFamily:T.font, fontWeight:900, fontSize:13, color:T.inkSoft, letterSpacing:'0.06em' }}>
        <span>KÉRDÉS {qi + 1} / {st.qs.length}</span>
      </div>""")

io.open(p, 'w', encoding='utf-8').write(s)
print('OK')
