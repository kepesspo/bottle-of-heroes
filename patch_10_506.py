# v10.506 — Benji kedvence: csúszkás népesség — lejáratkor a csúszka ÁLLÁSA számít
import io
p = 'app.src.html'
s = io.open(p, encoding='utf-8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.505'", "const APP_VERSION = 'v10.506'")

# ── Host könyvelés: csúszkás kérdésnél a csúszka állása (`sv`) számít, ha megmozdították ──
rep("""    const guessOf = id => { const a = ans[id] && ans[id].qi === qi ? ans[id] : null; return a && typeof a.a === 'number' ? a.a : null; };""",
"""    // Csúszkás kérdésnél a csúszka ÁLLÁSA számít (`sv`, mozgatáskor a telefon felírja) — akkor is,
    // ha a tippet nem küldték be, vagy beküldés után még továbbhúzták. Offline a host csúszkája.
    const slOf = id => {
      const a = ans[id] && ans[id].qi === qi ? ans[id] : null;
      if (a && typeof a.sv === 'number') return { v: a.sv, ms: typeof a.svms === 'number' ? a.svms : a.ms, auto: a.a !== a.sv };
      if (a && typeof a.a === 'number') return { v: a.a, ms: a.ms, auto: false };
      if (!isOnline && id === offTurnId && offSlMovedRef.current === qi) return { v: offSl, ms: offSlMsRef.current, auto: true };
      return null;
    };
    const guessOf = id => { const g = q.sl ? slOf(id) : null; return g ? g.v : null; };""")
rep("""      const a = ans[id] && ans[id].qi === qi ? ans[id] : null;
      const pick = a && a.a !== null && a.a !== undefined ? a.a : null;
      const ok = !q.sl ? pick === q.a""", """      const a = ans[id] && ans[id].qi === qi ? ans[id] : null;
      const slg = q.sl ? slOf(id) : null;
      const pick = q.sl ? (slg ? slg.v : null) : (a && a.a !== null && a.a !== undefined ? a.a : null);
      const ok = !q.sl ? pick === q.a""")
rep("""      const ms = a && typeof a.ms === 'number' ? Math.max(0, a.ms) : totalMs;""",
"""      const rawMs = q.sl ? (slg ? slg.ms : null) : (a ? a.ms : null);
      const ms = typeof rawMs === 'number' ? Math.max(0, rawMs) : totalMs;""")
rep("""      res[id] = { a: pick, ok, h: usedHelp, hc: helpCost, d: d * drinkMult, pts, ms: pick === null ? null : ms };""",
"""      res[id] = { a: pick, ok, h: usedHelp, hc: helpCost, d: d * drinkMult, pts, ms: pick === null ? null : ms, auto: !!(slg && slg.auto) };""")

# Offline: a host csúszkájának mozgatását is jegyezzük
rep("""  const [offSl, setOffSl] = React.useState(10);
  React.useEffect(() => { setOffSl(10); }, [qi]);""", """  const [offSl, setOffSl] = React.useState(10);
  const offSlMovedRef = React.useRef(-1);
  const offSlMsRef = React.useRef(null);
  React.useEffect(() => { setOffSl(10); }, [qi]);
  const offSlMove = (v) => { setOffSl(v); offSlMovedRef.current = qi; offSlMsRef.current = st ? Date.now() - st.qAt : null; };""")
rep("""          <BenjiPopSlider value={offSl} onChange={setOffSl} disabled={!!offA} />""",
"""          <BenjiPopSlider value={offSl} onChange={offSlMove} disabled={!!offA} />""")

# ── Telefon: mozgatáskor felírja az állást (rövid késleltetéssel) ──
rep("""  const send = (a, h) => {
    if (!me) return;
    // A válaszidő a kérdés MEGÉRKEZÉSÉTŐL (a hálózati késés nem számít bele); módosításnál az utolsó számít.
    const ms = Math.max(0, Date.now() - (seenRef.current[qi] || Date.now()));
    setMine(m => ({ ...m, [qi]: { qi, a, h, ms } }));
    const ref = bohRoomRef(code);
    ref && ref.update({ ['benjiAns.' + me.id]: { qi, a, h, ms, tok: benjiTok() } }).catch(() => {});
  };""", """  const slTimerRef = React.useRef(null);
  const send = (a, h) => {
    if (!me) return;
    // A válaszidő a kérdés MEGÉRKEZÉSÉTŐL (a hálózati késés nem számít bele); módosításnál az utolsó számít.
    const ms = Math.max(0, Date.now() - (seenRef.current[qi] || Date.now()));
    // Csúszkás kérdésnél a beküldött érték egyben a csúszka állása is.
    const extra = q && q.sl && typeof a === 'number' ? { sv: a, svms: ms } : {};
    clearTimeout(slTimerRef.current);
    setMine(m => ({ ...m, [qi]: { qi, a, h, ms, ...extra } }));
    const ref = bohRoomRef(code);
    ref && ref.update({ ['benjiAns.' + me.id]: { qi, a, h, ms, ...extra, tok: benjiTok() } }).catch(() => {});
  };
  // Csúszka mozgatása: az állás felkerül (beküldés nélkül is) — ha lejár az idő, ez számít.
  // A beküldött tippet NEM írja felül (`a` marad), és nem számít válasznak a „mindenki válaszolt"-hoz.
  const slMove = (v) => {
    setSlv(v);
    if (!me || !q || !q.sl) return;
    const svms = Math.max(0, Date.now() - (seenRef.current[qi] || Date.now()));
    const base = mine[qi] || (roomA && roomA.qi === qi ? roomA : null) || {};
    const rec = { qi, a: typeof base.a === 'number' ? base.a : null, h: false, ms: typeof base.ms === 'number' ? base.ms : null, sv: v, svms };
    setMine(m => ({ ...m, [qi]: rec }));
    clearTimeout(slTimerRef.current);
    slTimerRef.current = setTimeout(() => {
      const ref = bohRoomRef(code);
      ref && ref.update({ ['benjiAns.' + me.id]: { ...rec, tok: benjiTok() } }).catch(() => {});
    }, 150);
  };""")
rep("""          <BenjiPopSlider value={slv} onChange={setSlv} disabled={!canChange} />""",
"""          <BenjiPopSlider value={slv} onChange={slMove} disabled={!canChange} />""")
rep("""      {!inReveal && picked === null && left <= 0 && isIn && <div style={{ fontFamily:T.font, fontWeight:800, fontSize:14, color:T.coral }}>Lejárt az idő!</div>}""",
"""      {!inReveal && picked === null && left <= 0 && isIn && <div style={{ fontFamily:T.font, fontWeight:800, fontSize:14, color:T.coral, textAlign:'center' }}>Lejárt az idő!{q.sl && my && typeof my.sv === 'number' ? <div data-benji-slauto style={{ color:T.inkSoft, fontSize:13, marginTop:3 }}>A csúszka állása számít: {benjiFmtPop(my.sv)}</div> : null}</div>}
      {!inReveal && q.sl && isIn && canChange && my && typeof my.sv === 'number' && my.sv !== picked && <div style={{ fontFamily:T.font, fontWeight:600, fontSize:12.5, color:T.inkMute, textAlign:'center' }}>Ha lejár az idő, a csúszka állása számít.</div>}""")
rep("""          {st.speed && res.ok && res.ms !== null && res.ms !== undefined ? <div data-benji-mytime""",
"""          {q.sl && res.auto && res.a !== null ? <div data-benji-myauto style={{ fontSize:13, fontWeight:800, marginTop:3 }}>A csúszka állását vettük: {benjiFmtPop(res.a)}</div> : null}
          {st.speed && res.ok && res.ms !== null && res.ms !== undefined ? <div data-benji-mytime""")

io.open(p, 'w', encoding='utf-8').write(s)
print('OK')
