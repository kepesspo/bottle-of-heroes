# v10.503 — Benji kedvence: (1) a segítség ára emelkedik (ingyenes, 1, 2, 3… korty);
#            (2) népesség-kérdés csúszkával: a legközelebbi tipp nyer
import io
p = 'app.src.html'
s = io.open(p, encoding='utf-8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.502'", "const APP_VERSION = 'v10.503'")

# ── (1) Segítség: az n-edik segítség ára n-1 korty ──
rep("""A Segítség két rossz választ elvesz: az első ingyenes, utána egy korty.' },""",
    """A Segítség két rossz választ elvesz: az első ingyenes, a második egy korty, és utána mindegyik eggyel több.' },""")
rep("""const BENJI_LETTERS = ['A','B','C','D'];
""", """const BENJI_LETTERS = ['A','B','C','D'];
// A Segítség ára: az ELSŐ ingyenes, a második 1 korty, a harmadik 2, … (eddigi segítségek száma).
const benjiHelpCost = (usedBefore) => Math.max(0, usedBefore | 0);
const benjiHelpLabel = (usedBefore) => benjiHelpCost(usedBefore) ? '(' + benjiHelpCost(usedBefore) + ' korty)' : '(ingyenes)';
""")
rep("""      // Az ELSŐ segítség ingyenes, utána mindegyik 1 korty.
      const helpCost = usedHelp && (helps[id] || 0) >= 1 ? 1 : 0;""",
    """      // Az ELSŐ segítség ingyenes, a második 1 korty, utána mindig eggyel több.
      const helpCost = usedHelp ? benjiHelpCost(helps[id] || 0) : 0;""")
rep("""💡 Segítség {offHelpsUsed >= 1 ? '(1 korty)' : '(ingyenes)'}""", """💡 Segítség {benjiHelpLabel(offHelpsUsed)}""")
rep("""💡 Segítség {helpsUsed >= 1 ? '(1 korty)' : '(ingyenes)'}""", """💡 Segítség {benjiHelpLabel(helpsUsed)}""")
rep("""'Két rossz választ elvesz — az első ingyenes, utána egy korty'""", """'Két rossz választ elvesz — az első ingyenes, a második 1 korty, utána mindig eggyel több'""")

# ── (2) Csúszkás népesség ──
rep("""    level: ['easy','mid','hard'].includes(c.level) ? c.level : BENJI_DEFAULTS.level,
""", """    level: ['easy','mid','hard'].includes(c.level) ? c.level : BENJI_DEFAULTS.level,
    popMode: c.popMode === 'slider' ? 'slider' : 'bands',
""")
# A csúszkás kérdésre minden ország jó (a sáv-határ közelsége itt nem számít).
rep("""    const cands = pool.filter(c => !used.has(c.id) && benjiEligible(c, t));""",
    """    const sl = t === 'pop' && cfg.popMode === 'slider';
    const cands = pool.filter(c => !used.has(c.id) && (sl || benjiEligible(c, t)));""")
rep("""    if (t === 'pop') {
      o = ['0','1','2','3']; a = benjiPopBand(c.pop);""", """    if (sl) {
      o = []; a = -1;
    } else if (t === 'pop') {
      o = ['0','1','2','3']; a = benjiPopBand(c.pop);""")
rep("""    qs.push({ t, c: c.id, o, a });""", """    qs.push(sl ? { t, c: c.id, o, a, sl: 1 } : { t, c: c.id, o, a });""")

# Csúszka-komponens + a tippek sorrendje (modul-szint — a host és a telefon ugyanazt rajzolja).
rep("""// Lakosság magyar alakban""", """// ── Csúszkás népesség-tipp: logaritmikus skála 10 ezertől 1,5 milliárdig ──
const BENJI_SL_MIN = 0.01, BENJI_SL_MAX = 1500, BENJI_SL_STEPS = 1000;
// Egyszemélyes (offline) körben nincs kihez mérni: a ±25%-on belüli tipp számít találatnak.
const BENJI_SL_SOLO_TOL = 0.25;
const benjiSlToVal = (x) => { const lo = Math.log10(BENJI_SL_MIN), hi = Math.log10(BENJI_SL_MAX); const v = Math.pow(10, lo + (x / BENJI_SL_STEPS) * (hi - lo));
  const m = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / m) * m; };   // két értékes jegyre kerekítve
const benjiValToSl = (v) => { const lo = Math.log10(BENJI_SL_MIN), hi = Math.log10(BENJI_SL_MAX); return Math.round((Math.log10(Math.max(BENJI_SL_MIN, Math.min(BENJI_SL_MAX, v))) - lo) / (hi - lo) * BENJI_SL_STEPS); };
function BenjiPopSlider({ value, onChange, disabled }) {
  const x = benjiValToSl(value);
  return (
    <div data-benji-slider style={{ width:'100%', padding:'14px 14px 10px', borderRadius:18, background:T.surface, boxShadow:T.shadowPill, boxSizing:'border-box', opacity: disabled ? 0.6 : 1 }}>
      <div data-benji-slval style={{ textAlign:'center', fontFamily:T.font, fontWeight:900, fontSize:28, color:T.ink, lineHeight:1.1 }}>{benjiFmtPop(value)}</div>
      <div style={{ textAlign:'center', fontFamily:T.font, fontWeight:700, fontSize:12, color:T.inkMute, marginBottom:8 }}>lakos</div>
      <input type="range" data-benji-slinput min={0} max={BENJI_SL_STEPS} step={1} value={x} disabled={disabled}
        onChange={e => onChange(benjiSlToVal(+e.target.value))}
        style={{ width:'100%', accentColor:T.mint, height:30, cursor: disabled ? 'default' : 'pointer' }} />
      <div style={{ display:'flex', justifyContent:'space-between', fontFamily:T.font, fontWeight:700, fontSize:11, color:T.inkMute }}>
        <span>10 ezer</span><span>1 millió</span><span>100 millió</span><span>1,5 milliárd</span>
      </div>
    </div>
  );
}
// Felfedés után: mindenki tippje, a megfejtéstől való eltérés szerint sorban.
function BenjiSliderBoard({ q, st, players }) {
  const c = BENJI_BY_ID[q.c] || {}; const res = st.res || {};
  const rows = (st.joined || []).map(id => ({ p: players.find(x => x.id === id), r: res[id] })).filter(x => x.p && x.r && x.r.a !== null && x.r.a !== undefined)
    .sort((a, b) => Math.abs(a.r.a - c.pop) - Math.abs(b.r.a - c.pop));
  if (!rows.length) return null;
  return (
    <div data-benji-slboard style={{ width:'100%', display:'flex', flexDirection:'column', gap:6 }}>
      {rows.map(({ p, r }) => (
        <div key={p.id} data-benji-slrow={p.id} data-benji-slwin={r.ok ? '1' : '0'} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 12px', borderRadius:14, background: r.ok ? '#DCF3EA' : T.surface, boxShadow:T.shadowPill }}>
          <span style={{ width:18, textAlign:'center', fontSize:15 }}>{r.ok ? '🎯' : ''}</span>
          <PlayerAvatar player={p} size={26} />
          <span style={{ flex:1, minWidth:0, fontFamily:T.font, fontWeight:800, fontSize:14.5, color:T.ink, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.name}</span>
          <span style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color: r.ok ? '#1E7A5A' : T.inkSoft }}>{benjiFmtPop(r.a)}</span>
        </div>
      ))}
    </div>
  );
}
// Lakosság magyar alakban""")

# Megfejtés-kártya: csúszkás kérdésnél nincs sáv
rep("""  const sub = q.t === 'pop' ? 'Sáv: ' + BENJI_POP_BANDS[q.a] + (c.cap ? ' · Főváros: ' + c.cap : '')""",
    """  const sub = q.t === 'pop' && q.sl ? (c.cap ? 'Főváros: ' + c.cap : null)
    : q.t === 'pop' ? 'Sáv: ' + BENJI_POP_BANDS[q.a] + (c.cap ? ' · Főváros: ' + c.cap : '')""")

# Könyvelés: csúszkás kérdésnél a LEGKÖZELEBBI tipp nyer (döntetlennél mindegyik), a többiek isznak.
rep("""    const live = {};
    respondents.forEach(id => {
      const a = ans[id] && ans[id].qi === qi ? ans[id] : null;
      const pick = a && a.a !== null && a.a !== undefined ? a.a : null;
      const ok = pick === q.a;""", """    const live = {};
    const cPop = (BENJI_BY_ID[q.c] || {}).pop;
    const guessOf = id => { const a = ans[id] && ans[id].qi === qi ? ans[id] : null; return a && typeof a.a === 'number' ? a.a : null; };
    let best = Infinity;
    if (q.sl) respondents.forEach(id => { const g = guessOf(id); if (g !== null) best = Math.min(best, Math.abs(g - cPop)); });
    respondents.forEach(id => {
      const a = ans[id] && ans[id].qi === qi ? ans[id] : null;
      const pick = a && a.a !== null && a.a !== undefined ? a.a : null;
      const ok = !q.sl ? pick === q.a
        : pick === null ? false
        : respondents.length > 1 ? Math.abs(pick - cPop) === best
        : Math.abs(pick / cPop - 1) <= BENJI_SL_SOLO_TOL;""")

# ── Host-nézet ──
rep("""      {!isOnline && !inReveal && st.help && !offA && offHelp !== qi && (""",
    """      {q.sl && !isOnline && !inReveal && offTurnId && (
        <React.Fragment>
          <BenjiPopSlider value={offSl} onChange={setOffSl} disabled={!!offA} />
          {!offA && <button data-benji-slsend onClick={() => setLocalAns(m => ({ ...m, [offTurnId]: { qi, a: offSl, h: false } }))}
            style={{ width:'100%', padding:'14px', borderRadius:16, border:'none', background:T.mint, color:'#fff', fontFamily:T.font, fontWeight:900, fontSize:16, cursor:'pointer' }}>Tipp beküldése</button>}
        </React.Fragment>
      )}
      {q.sl && isOnline && !inReveal && <div style={{ fontFamily:T.font, fontWeight:800, fontSize:15, color:T.inkSoft, textAlign:'center' }}>Mindenki a telefonján állítja be a tippjét — a legközelebbi nyer!</div>}
      {q.sl && inReveal && <BenjiSliderBoard q={q} st={st} players={players} />}
      {!q.sl && !isOnline && !inReveal && st.help && !offA && offHelp !== qi && (""")
rep("""  const [offHelp, setOffHelp] = React.useState(-1);""", """  const [offHelp, setOffHelp] = React.useState(-1);
  const [offSl, setOffSl] = React.useState(10);
  React.useEffect(() => { setOffSl(10); }, [qi]);""")
# a soronkénti eredmény a tippet is kiírja
rep("""                  {r.ok ? '+1 pont' : r.a === null ? 'Kifutott' : 'Rossz'}{r.h ? ' · 💡' : ''}{r.d ? ` · ${r.d} 🍺` : ''}""",
    """                  {r.ok ? '+1 pont' : r.a === null ? 'Kifutott' : q.sl ? 'Messzebb' : 'Rossz'}{r.h ? ' · 💡' : ''}{r.d ? ` · ${r.d} 🍺` : ''}""")

# ── Telefon ──
rep("""  const helpsUsed = st && me ? ((st.helps || {})[me.id] || 0) : 0;""", """  const helpsUsed = st && me ? ((st.helps || {})[me.id] || 0) : 0;
  const [slv, setSlv] = React.useState(10);
  React.useEffect(() => { setSlv(typeof picked === 'number' && q && q.sl ? picked : 10); }, [qi]);""")
rep("""      {isIn && !inReveal && st.help && picked === null && !helped && left > 0 && (""",
    """      {q.sl && isIn && !inReveal && (
        <React.Fragment>
          <BenjiPopSlider value={slv} onChange={setSlv} disabled={!canChange} />
          {canChange && slv !== picked && (
            <button data-benji-slsend onClick={() => send(slv, false)}
              style={{ width:'100%', padding:'14px', borderRadius:16, border:'none', background:T.mint, color:'#fff', fontFamily:T.font, fontWeight:900, fontSize:16, cursor:'pointer' }}>
              {picked === null ? 'Tipp beküldése' : 'Módosítás beküldése'}
            </button>
          )}
        </React.Fragment>
      )}
      {q.sl && inReveal && <BenjiSliderBoard q={q} st={st} players={players} />}
      {!q.sl && isIn && !inReveal && st.help && picked === null && !helped && left > 0 && (""")
rep("""          {canChange ? 'Beküldve — várjuk a többieket…' : 'Mindenki válaszolt — jön a megoldás…'}
          {canChange && <div style={{ fontWeight:600, fontSize:12.5, color:T.inkMute, marginTop:3 }}>Amíg nem válaszolt mindenki, másikra is nyomhatsz.</div>}""",
    """          {canChange ? (q.sl ? 'Beküldve: ' + benjiFmtPop(picked) + ' — várjuk a többieket…' : 'Beküldve — várjuk a többieket…') : 'Mindenki válaszolt — jön a megoldás…'}
          {canChange && <div style={{ fontWeight:600, fontSize:12.5, color:T.inkMute, marginTop:3 }}>{q.sl ? 'Amíg nem válaszolt mindenki, a csúszkán módosíthatod.' : 'Amíg nem válaszolt mindenki, másikra is nyomhatsz.'}</div>}""")
rep("""          {res.ok ? 'Eltaláltad! +1 pont' : res.a === null ? 'Kifutottál az időből' : 'Nem talált'}""",
    """          {q.sl ? (res.ok ? 'Te voltál a legközelebb! +1 pont' : res.a === null ? 'Kifutottál az időből' : 'Más volt közelebb')
            : res.ok ? 'Eltaláltad! +1 pont' : res.a === null ? 'Kifutottál az időből' : 'Nem talált'}""")

# ── Beállítás ──
rep("""      <CfgRow label="Ismertség" hint={(BENJI_FAME.find(f => f.v === cfg.fame) || {}).h}""",
    """      {cfg.types.includes('pop') && <CfgRow label="Népesség-kérdés" hint={cfg.popMode === 'slider' ? 'Mindenki csúszkán tippel — csak a legközelebbi kap pontot, a többiek isznak' : 'Négy sávból kell választani — aki eltalálja, pontot kap'}
        options={[{ v:'bands', l:'Sávok' }, { v:'slider', l:'Csúszka' }]} value={cfg.popMode} onPick={v => setConfig(c => ({ ...c, popMode: v }))} />}
      <CfgRow label="Ismertség" hint={(BENJI_FAME.find(f => f.v === cfg.fame) || {}).h}""")

io.open(p, 'w', encoding='utf-8').write(s)
print('OK')
