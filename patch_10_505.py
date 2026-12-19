# v10.505 — Benji kedvence: gyorsasági pontozás (mint a Kahootban)
import io
p = 'app.src.html'
s = io.open(p, encoding='utf-8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.504'", "const APP_VERSION = 'v10.505'")

# ── Beállítás + a pontszám-képlet ──
rep("""    help: c.help !== false,
  };
}
function benjiShuffle(""", """    help: c.help !== false,
    speed: c.speed === true,
  };
}
// Gyorsasági pontozás (Kahoot-mintára): jó válaszért 1000 pont azonnal, és a kérdés
// idejének végéig lineárisan 500-ig csökken. Az idő a válasz (utolsó módosítás) pillanata.
const BENJI_SPEED_MAX = 1000, BENJI_SPEED_MIN = 500;
function benjiSpeedPts(ms, totalMs) {
  const f = totalMs > 0 ? Math.max(0, Math.min(1, (ms || 0) / totalMs)) : 1;
  return Math.round(BENJI_SPEED_MAX - (BENJI_SPEED_MAX - BENJI_SPEED_MIN) * f);
}
const benjiFmtSec = (ms) => (Math.round((ms || 0) / 100) / 10).toFixed(1).replace('.', ',') + ' mp';
function benjiShuffle(""")

# ── Pontozótábla: gyors módban pontszám + találatok ──
rep("""    .map(p => ({ p, s: (st.scores || {})[p.id] || 0, d: (st.drinks || {})[p.id] || 0 }))
    .sort((a, b) => (b.s - a.s) || (a.d - b.d));""", """    .map(p => ({ p, s: (st.scores || {})[p.id] || 0, k: (st.hits || {})[p.id] || 0, d: (st.drinks || {})[p.id] || 0 }))
    .sort((a, b) => (b.s - a.s) || (a.d - b.d));""")
rep("""          <span data-benji-score style={{ fontFamily:T.font, fontWeight:900, fontSize:17, color:T.ink }}>{r.s}<span style={{ fontSize:12, color:T.inkMute }}> / {(st.qs || []).length}</span></span>""",
"""          {st.speed
            ? <span data-benji-score style={{ fontFamily:T.font, fontWeight:900, fontSize:17, color:T.ink, textAlign:'right' }}>{r.s}<span style={{ fontSize:12, color:T.inkMute }}> pont</span>
                <div data-benji-hits style={{ fontSize:11, fontWeight:800, color:T.inkMute }}>{r.k} / {(st.qs || []).length} helyes</div></span>
            : <span data-benji-score style={{ fontFamily:T.font, fontWeight:900, fontSize:17, color:T.ink }}>{r.s}<span style={{ fontSize:12, color:T.inkMute }}> / {(st.qs || []).length}</span></span>}""")

# ── Host: állapot, könyvelés ──
rep("""      setLocal({ gameIdx, phase:'q', qi:0, qs: benjiBuildQuestions(cfg), secs: cfg.secs, help: cfg.help, qAt: Date.now(),
                 joined: players.map(p => p.id), scores:{}, drinks:{}, helps:{}, res:null });""",
"""      setLocal({ gameIdx, phase:'q', qi:0, qs: benjiBuildQuestions(cfg), secs: cfg.secs, help: cfg.help, speed: cfg.speed, qAt: Date.now(),
                 joined: players.map(p => p.id), scores:{}, hits:{}, drinks:{}, helps:{}, res:null });""")
rep("""      ref && ref.update({ benjiState: { gameIdx, phase:'lobby', qi:0, qs:[], secs: cfg.secs, help: cfg.help, joined:[], scores:{}, drinks:{}, helps:{}, res:null },""",
"""      ref && ref.update({ benjiState: { gameIdx, phase:'lobby', qi:0, qs:[], secs: cfg.secs, help: cfg.help, speed: cfg.speed, joined:[], scores:{}, hits:{}, drinks:{}, helps:{}, res:null },""")
rep("""    put({ ...st, phase:'q', qi:0, qs: benjiBuildQuestions(cfg), secs: cfg.secs, help: cfg.help, qAt: Date.now(), joined: ids, scores:{}, drinks:{}, helps:{}, res:null });""",
"""    put({ ...st, phase:'q', qi:0, qs: benjiBuildQuestions(cfg), secs: cfg.secs, help: cfg.help, speed: cfg.speed, qAt: Date.now(), joined: ids, scores:{}, hits:{}, drinks:{}, helps:{}, res:null });""")
rep("""    const res = {}; const scores = { ...(st.scores || {}) }; const drinks = { ...(st.drinks || {}) }; const helps = { ...(st.helps || {}) };""",
"""    const res = {}; const scores = { ...(st.scores || {}) }; const hits = { ...(st.hits || {}) }; const drinks = { ...(st.drinks || {}) }; const helps = { ...(st.helps || {}) };""")
rep("""      const d = (ok ? 0 : 1) + helpCost;
      if (ok) scores[id] = (scores[id] || 0) + 1;
      if (d) { drinks[id] = (drinks[id] || 0) + d * drinkMult; live[id] = d * drinkMult; }
      res[id] = { a: pick, ok, h: usedHelp, hc: helpCost, d: d * drinkMult };
    });""", """      const d = (ok ? 0 : 1) + helpCost;
      // Gyors módban a jó válasz 500–1000 pont a válaszidő szerint, különben 1.
      const ms = a && typeof a.ms === 'number' ? Math.max(0, a.ms) : totalMs;
      const pts = !ok ? 0 : st.speed ? benjiSpeedPts(ms, totalMs) : 1;
      if (ok) { scores[id] = (scores[id] || 0) + pts; hits[id] = (hits[id] || 0) + 1; }
      if (d) { drinks[id] = (drinks[id] || 0) + d * drinkMult; live[id] = d * drinkMult; }
      res[id] = { a: pick, ok, h: usedHelp, hc: helpCost, d: d * drinkMult, pts, ms: pick === null ? null : ms };
    });""")
rep("""    put({ ...st, phase:'reveal', res, scores, drinks, helps });""", """    put({ ...st, phase:'reveal', res, scores, hits, drinks, helps });""")
rep("""      if (winners.length) onResult && onResult({ winners, losers: [], drinks: 0, winNote: `+1 pont · ${top}/${st.qs.length} helyes` });""",
"""      const hitsOf = id => (st.hits || {})[id] || 0;
      if (winners.length) onResult && onResult({ winners, losers: [], drinks: 0, winNote: st.speed
        ? `+1 pont · ${top} pont (${hitsOf(winners[0].id)}/${st.qs.length} helyes)` : `+1 pont · ${top}/${st.qs.length} helyes` });""")

# Offline válasz: az idő a kérdés kezdetétől
rep("""    setLocalAns(m => ({ ...m, [offTurnId]: { qi, a: i, h: offHelp === qi } }));""",
"""    setLocalAns(m => ({ ...m, [offTurnId]: { qi, a: i, h: offHelp === qi, ms: Date.now() - st.qAt } }));""")
rep("""          {!offA && <button data-benji-slsend onClick={() => setLocalAns(m => ({ ...m, [offTurnId]: { qi, a: offSl, h: false } }))}""",
"""          {!offA && <button data-benji-slsend onClick={() => setLocalAns(m => ({ ...m, [offTurnId]: { qi, a: offSl, h: false, ms: Date.now() - st.qAt } }))}""")

# Lobby-csip
rep("""          <span style={{ padding:'4px 10px', borderRadius:999, background:T.surface, boxShadow:T.shadowPill, fontFamily:T.font, fontWeight:800, fontSize:12, color:T.ink }}>{cfg.count} kérdés · {cfg.secs} mp · {(BENJI_LEVELS.find(f => f.v === cfg.level) || {}).l}</span>""",
"""          <span style={{ padding:'4px 10px', borderRadius:999, background:T.surface, boxShadow:T.shadowPill, fontFamily:T.font, fontWeight:800, fontSize:12, color:T.ink }}>{cfg.count} kérdés · {cfg.secs} mp · {(BENJI_LEVELS.find(f => f.v === cfg.level) || {}).l}</span>
          {cfg.speed && <span data-benji-speedchip style={{ padding:'4px 10px', borderRadius:999, background:'#FFF4D6', boxShadow:T.shadowPill, fontFamily:T.font, fontWeight:800, fontSize:12, color:'#7A5A10' }}>⚡ Gyorsasági pontozás</span>}""")
rep("""        <LobbyTicketCard desc="Csatlakozz a telefonoddal! Mindenki a saját telefonján válaszol — rossz válasz egy korty, jó válasz egy pont." """,
"""        <LobbyTicketCard desc={cfg.speed ? 'Csatlakozz a telefonoddal! Mindenki a saját telefonján válaszol — rossz válasz egy korty, jó válasz 500–1000 pont: minél gyorsabb, annál több.' : 'Csatlakozz a telefonoddal! Mindenki a saját telefonján válaszol — rossz válasz egy korty, jó válasz egy pont.'} """)

# Host felfedés-sor
rep("""                  {r.ok ? '+1 pont' : r.a === null ? 'Kifutott' : q.sl ? 'Messzebb' : 'Rossz'}{r.h ? ' · 💡' : ''}{r.d ? ` · ${r.d} 🍺` : ''}""",
"""                  {r.ok ? `+${r.pts || 1} pont` : r.a === null ? 'Kifutott' : q.sl ? 'Messzebb' : 'Rossz'}{st.speed && r.a !== null && r.ms !== null && r.ms !== undefined ? ` · ${benjiFmtSec(r.ms)}` : ''}{r.h ? ' · 💡' : ''}{r.d ? ` · ${r.d} 🍺` : ''}""")

# ── Telefon: a válaszidő a SAJÁT órája szerint ──
rep("""  const send = (a, h) => {
    if (!me) return;
    setMine(m => ({ ...m, [qi]: { qi, a, h } }));
    const ref = bohRoomRef(code);
    ref && ref.update({ ['benjiAns.' + me.id]: { qi, a, h, tok: benjiTok() } }).catch(() => {});
  };""", """  const send = (a, h) => {
    if (!me) return;
    // A válaszidő a kérdés MEGÉRKEZÉSÉTŐL (a hálózati késés nem számít bele); módosításnál az utolsó számít.
    const ms = Math.max(0, Date.now() - (seenRef.current[qi] || Date.now()));
    setMine(m => ({ ...m, [qi]: { qi, a, h, ms } }));
    const ref = bohRoomRef(code);
    ref && ref.update({ ['benjiAns.' + me.id]: { qi, a, h, ms, tok: benjiTok() } }).catch(() => {});
  };""")
rep("""          {q.sl ? (res.ok ? 'Te voltál a legközelebb! +1 pont' : res.a === null ? 'Kifutottál az időből' : 'Más volt közelebb')
            : res.ok ? 'Eltaláltad! +1 pont' : res.a === null ? 'Kifutottál az időből' : 'Nem talált'}""",
"""          {q.sl ? (res.ok ? `Te voltál a legközelebb! +${res.pts || 1} pont` : res.a === null ? 'Kifutottál az időből' : 'Más volt közelebb')
            : res.ok ? `Eltaláltad! +${res.pts || 1} pont` : res.a === null ? 'Kifutottál az időből' : 'Nem talált'}
          {st.speed && res.ok && res.ms !== null && res.ms !== undefined ? <div data-benji-mytime style={{ fontSize:13, fontWeight:800, marginTop:3 }}>⚡ {benjiFmtSec(res.ms)} alatt</div> : null}""")
rep("""          {canChange && <div style={{ fontWeight:600, fontSize:12.5, color:T.inkMute, marginTop:3 }}>{q.sl ? 'Amíg nem válaszolt mindenki, a csúszkán módosíthatod.' : 'Amíg nem válaszolt mindenki, másikra is nyomhatsz.'}</div>}""",
"""          {canChange && <div style={{ fontWeight:600, fontSize:12.5, color:T.inkMute, marginTop:3 }}>{q.sl ? 'Amíg nem válaszolt mindenki, a csúszkán módosíthatod.' : 'Amíg nem válaszolt mindenki, másikra is nyomhatsz.'}{st.speed ? ' (A módosítás ideje számít.)' : ''}</div>}""")

# ── Beállító lap ──
rep("""        options={[{ v:true, l:'Be' }, { v:false, l:'Ki' }]} value={cfg.help} onPick={v => setConfig(c => ({ ...c, help: v }))} />
    </CfgSheet>""", """        options={[{ v:true, l:'Be' }, { v:false, l:'Ki' }]} value={cfg.help} onPick={v => setConfig(c => ({ ...c, help: v }))} />
      <CfgRow label="Gyorsasági pontozás" hint={cfg.speed ? 'Mint a Kahootban: jó válasz 500–1000 pont — azonnal 1000, az idő végén 500. A rossz válasz továbbra is egy korty.' : 'Minden jó válasz 1 pont, a gyorsaság nem számít'}
        options={[{ v:true, l:'Be' }, { v:false, l:'Ki' }]} value={cfg.speed} onPick={v => setConfig(c => ({ ...c, speed: v }))} />
    </CfgSheet>""")

io.open(p, 'w', encoding='utf-8').write(s)
print('OK')
