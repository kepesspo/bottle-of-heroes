
// ═══ Winter Wonderland: Hógolyó-csata (v10.492) ═══════════════════════════════════════
// Két csapat (Jégcsapok · Rénszarvasok), 30 mp. A telefonon felfelé húzással dobsz (rázásra
// dupla), a TV kötélhúzás-sávon mutatja az állást. A vesztes csapat iszik egy kortyot.
//   config/winterGame = { phase:'off'|'lobby'|'count'|'play'|'end', run, dur,
//                         countAt, playAt, endAt, result:{ blue, orange, winner, top } }
//   winterThrows/<run>_<pid> = { run, pid, name, team:'blue'|'orange', n }
// ⚠️ A TV a hiteles óra: CSAK a TV ír fázist (a saját időbélyegeivel), a telefon csak a saját
// dobás-számát. A telefon nem méri az időt a TV órájához — a fázisváltást követi, a hátralévő
// időt a VÉTEL pillanatától számolja (két eszköz órája másodpercekkel eltérhet).
// ⚠️ A telefon dobásonként NEM ír: a helyi számlálót 400 ms-onként tölti fel (`n` = összes
// dobás ebben a körben, nem növekmény → egy elveszett írás nem visz el dobást).
// ⚠️ A vége után a TV `WW_SB_SETTLE_MS`-ig még fogad (a telefonok utolsó feltöltése), csak
// utána rögzíti az eredményt.
const WW_TEAMS = {
  blue:   { name:'Jégcsapok',    color:'#5AA9FF', soft:'#9FD3FF', ink:'#0A1830' },
  orange: { name:'Rénszarvasok', color:'#FF9E5E', soft:'#FFC08F', ink:'#0A1830' },
};
const WW_SB_DUR = 30;               // mp
const WW_SB_COUNT_MS = 3000;        // 3-2-1
const WW_SB_SETTLE_MS = 1500;
function wwSbMs(ms) { return ms * ((typeof window !== 'undefined' && window.__wwSbSpeed) || 1); }
function wwSbActive(g) { return !!(g && g.run && g.phase && g.phase !== 'off'); }
function wwPid() {
  try { let p = localStorage.getItem('boh_ww_pid'); if (!p) { p = 'p' + revealKeyGen(); localStorage.setItem('boh_ww_pid', p); } return p; }
  catch(e) { return 'p' + revealKeyGen(); }
}
// a kör dobásai (a régi körök dokumentumai kiszűrve)
function useWinterThrows(run) {
  const [list, setList] = React.useState([]);
  React.useEffect(() => {
    if (!run) { setList([]); return; }
    const db = revealDb(); if (!db) return;
    const un = db.collection('winterThrows').onSnapshot(s => {
      setList(s.docs.map(d => ({ id: d.id, ...d.data() })).filter(t => t.run === run && WW_TEAMS[t.team]));
    }, () => {});
    return () => { try { un(); } catch(e) {} };
  }, [run]);
  return list;
}
function wwSbTally(list) {
  const t = { blue: 0, orange: 0, nBlue: 0, nOrange: 0, top: null };
  list.forEach(p => {
    const n = Math.max(0, Number(p.n) || 0);
    if (p.team === 'blue') { t.blue += n; t.nBlue++; } else { t.orange += n; t.nOrange++; }
    if (n > 0 && (!t.top || n > t.top.n)) t.top = { name: p.name, n, team: p.team };
  });
  return t;
}
function wwSbWinner(t) { return t.blue > t.orange ? 'blue' : t.orange > t.blue ? 'orange' : 'tie'; }
function wwSbWrite(patch) {
  const db = revealDb(); if (!db) return Promise.resolve();
  return db.collection('config').doc('winterGame').set(patch, { merge:true }).catch(() => {});
}
// Új lobby: új kör-azonosító, a régi körök dobás-dokumentumai törlődnek
function wwSbOpenLobby() {
  const run = revealToken();
  const db = revealDb();
  if (db) db.collection('winterThrows').get().then(s => s.docs.forEach(d => { if ((d.data() || {}).run !== run) d.ref.delete().catch(() => {}); })).catch(() => {});
  return wwSbWrite({ phase:'lobby', run, dur: WW_SB_DUR, countAt: null, playAt: null, endAt: null, result: null });
}

// Hóvár (SVG) — a TV mindkét csapatnál ezt rajzolja, csak a szín más
function wwFort(team, size) {
  const c = WW_TEAMS[team];
  const deer = team === 'orange';
  return (
    <svg viewBox="0 0 380 300" width={size} height={size * 300 / 380} aria-hidden="true" style={{ display:'block', overflow:'visible' }}>
      <path d="M20 290 V150 h50 v-30 h50 v30 h60 v-30 h50 v30 h60 v-30 h50 v30 h20 V290 z" fill={deer ? '#FFF4E8' : '#E7F2FD'} stroke={c.color} strokeWidth="6" strokeLinejoin="round" />
      <path d="M60 205h80M200 235h100M95 262h70" stroke={deer ? '#F6D7B8' : '#B8D6F2'} strokeWidth="6" strokeLinecap="round" />
      {deer ? (
        <g>
          <circle cx="190" cy="88" r="36" fill="#C98A5A" stroke="#8A5530" strokeWidth="6" />
          <path d="M165 60 l-15-24 M158 48 l-13 2 M215 60 l15-24 M222 48 l13 2" stroke="#8A5530" strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx="178" cy="84" r="4.5" fill="#0A1830" /><circle cx="202" cy="84" r="4.5" fill="#0A1830" />
          <circle cx="190" cy="100" r="8" fill="#E23B3B" />
        </g>
      ) : (
        <g>
          <circle cx="190" cy="88" r="36" fill="#F4FAFF" stroke={c.color} strokeWidth="6" />
          <circle cx="178" cy="83" r="4.5" fill="#0A1830" /><circle cx="202" cy="83" r="4.5" fill="#0A1830" />
          <path d="M190 92 l16 5 -16 4z" fill="#FF9E5E" />
          <path d="M176 104 q14 9 28 0" stroke="#0A1830" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
function wwTeamBadge(team, small) {
  const c = WW_TEAMS[team];
  return <span data-ww-sb-teambadge={team} style={{ display:'inline-flex', alignItems:'center', gap:8, padding: small ? '4px 12px' : '6px 16px', borderRadius:999, background:c.color + '33', border:`1px solid ${c.color}`, color:c.soft, fontFamily:WW_SERIF, fontWeight:700, fontSize: small ? 15 : 18 }}>
    <span style={{ width:10, height:10, borderRadius:'50%', background:c.color }} />{c.name}
  </span>;
}

// Repülő hógolyók a TV-n: az új dobások után néhány golyó átrepül a pályán
function WinterSbBalls({ tally }) {
  const [balls, setBalls] = React.useState([]);
  const prev = React.useRef(null);
  const seq = React.useRef(0);
  React.useEffect(() => {
    const p = prev.current; prev.current = { blue: tally.blue, orange: tally.orange };
    if (!p) return;
    const add = [];
    ['blue', 'orange'].forEach(team => {
      const d = Math.min(4, Math.max(0, tally[team] - p[team]));
      for (let i = 0; i < d; i++) add.push({ id: ++seq.current, team, y: 30 + Math.random() * 40, delay: i * 90 });
    });
    if (!add.length) return;
    setBalls(b => b.concat(add).slice(-40));
    const ids = add.map(a => a.id);
    setTimeout(() => setBalls(b => b.filter(x => !ids.includes(x.id))), 1600);
  }, [tally.blue, tally.orange]);
  return (
    <div aria-hidden="true" style={{ position:'absolute', inset:0, pointerEvents:'none', overflow:'hidden' }}>
      {balls.map(b => (
        <span key={b.id} data-ww-sb-ball={b.team} style={{ position:'absolute', top: b.y + '%', left: b.team === 'blue' ? '26%' : '74%', width:'2.6vh', height:'2.6vh', marginLeft:'-1.3vh', borderRadius:'50%', background:'radial-gradient(circle at 35% 30%, #FFFFFF, #DDEBFA 70%)', boxShadow:`0 0 0 0.35vh ${WW_TEAMS[b.team].color}66, 0 0.6vh 1.4vh rgba(0,0,0,0.35)`, animation:`${b.team === 'blue' ? 'wwSbFlyR' : 'wwSbFlyL'} 1.25s ease-out ${b.delay}ms both` }} />
      ))}
    </div>
  );
}

// ── TV: lobby → 3-2-1 → 30 mp → eredmény ───────────────────────────────────────────────
function WinterSnowballTV({ game, url }) {
  const list = useWinterThrows(game.run);
  const tally = wwSbTally(list);
  const [now, setNow] = React.useState(Date.now());
  React.useEffect(() => { const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, []);
  const dur = Number(game.dur) || WW_SB_DUR;
  const tallyRef = React.useRef(tally); tallyRef.current = tally;
  // a fázisváltások ütemezése — a TV SAJÁT időbélyegeiből, így egy újratöltött TV is folytatja
  React.useEffect(() => {
    let t = null;
    if (game.phase === 'count' && game.countAt) {
      t = setTimeout(() => wwSbWrite({ phase:'play', playAt: Date.now() }), Math.max(0, game.countAt + wwSbMs(WW_SB_COUNT_MS) - Date.now()));
    } else if (game.phase === 'play' && game.playAt) {
      t = setTimeout(() => wwSbWrite({ phase:'end', endAt: Date.now() }), Math.max(0, game.playAt + wwSbMs(dur * 1000) - Date.now()));
    } else if (game.phase === 'end' && !game.result) {
      t = setTimeout(() => {
        const s = tallyRef.current;
        wwSbWrite({ result: { blue: s.blue, orange: s.orange, winner: wwSbWinner(s), top: s.top || null } });
      }, Math.max(0, (game.endAt || Date.now()) + wwSbMs(WW_SB_SETTLE_MS) - Date.now()));
    }
    return () => clearTimeout(t);
  }, [game.phase, game.countAt, game.playAt, game.endAt, !!game.result, dur]);
  const players = list.length;
  const start = () => { if (players) wwSbWrite({ phase:'count', countAt: Date.now() }); };
  const close = () => wwSbWrite({ phase:'off' });
  React.useEffect(() => {
    const on = (e) => {
      const tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA') return;
      if (e.key === 'Escape') close();
      else if (e.key === 'Enter' && game.phase === 'lobby') start();
      else if (e.key === 'Enter' && game.phase === 'end' && game.result) wwSbOpenLobby();
    };
    addEventListener('keydown', on); return () => removeEventListener('keydown', on);
  });
  const btn = (primary) => ({ display:'flex', alignItems:'center', gap:10, height:'6.4vh', minHeight:46, padding:'0 3.2vh', borderRadius:'3.2vh', border: primary ? 'none' : '1px solid rgba(207,233,255,0.35)', background: primary ? WW_ICE : 'rgba(8,20,42,0.6)', color: primary ? WW_NIGHT : WW_FROST, fontFamily:WW_SERIF, fontWeight:700, fontSize:'max(17px, 2.4vh)', cursor:'pointer' });
  const head = (sub) => (
    <div style={{ textAlign:'center', flex:'0 0 auto' }}>
      <div style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:'2vh', letterSpacing:'0.4em', paddingLeft:'0.4em', textTransform:'uppercase', color:WW_GOLD }}>{sub}</div>
      <div data-ww-sb-title style={{ fontFamily:WW_SCRIPT, fontSize:'9vh', lineHeight:1.1, color:WW_FROST, textShadow:'0 0 28px rgba(170,215,255,0.5)' }}>{wwTitleWords('Hógolyó-csata', true)}</div>
    </div>
  );
  const roster = (team) => {
    const c = WW_TEAMS[team]; const ps = list.filter(p => p.team === team);
    return (
      <div data-ww-sb-roster={team} style={{ ...WW_GLASS, borderRadius:'2.6vh', padding:'2.4vh 2.4vw', minHeight:0, display:'flex', flexDirection:'column', gap:'1.4vh', borderColor: c.color + '88' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
          <span style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:'3.4vh', color:c.soft }}>{c.name}</span>
          <span style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:'2.6vh', color:WW_SILVER }}>{ps.length} fő</span>
        </div>
        <div style={{ display:'flex', flexWrap:'wrap', gap:'1vh', alignContent:'flex-start', overflow:'hidden' }}>
          {ps.length ? ps.map(p => <span key={p.id} data-ww-sb-player style={{ padding:'0.7vh 1.6vh', borderRadius:999, background:c.color + '26', border:`1px solid ${c.color}77`, fontFamily:WW_SERIF, fontWeight:700, fontSize:'2.4vh', color:WW_FROST }}>{p.name}</span>)
            : <span style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:'2.2vh', color:WW_SILVER }}>Még senki…</span>}
        </div>
      </div>
    );
  };
  const wrap = { position:'absolute', inset:0, zIndex:10, display:'flex', flexDirection:'column', padding:'3.4vh 3.4vw', boxSizing:'border-box', gap:'2.4vh' };

  if (game.phase === 'lobby') return (
    <div data-ww-sb data-ww-sb-phase="lobby" style={wrap}>
      {head('Minijáték · ' + dur + ' másodperc')}
      <div style={{ flex:1, minHeight:0, display:'grid', gridTemplateColumns:'1fr auto 1fr', gap:'2.6vw', alignItems:'stretch' }}>
        {roster('blue')}
        <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:'2vh', maxWidth:'34vw' }}>
          {url ? <WinterQr url={url} big label="Csatlakozz" /> : null}
          <div style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:'2.6vh', textAlign:'center', color:WW_FROST }}>Olvasd be a QR-kódot, és csatlakozz!</div>
          <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:'2.1vh', textAlign:'center', color:WW_SILVER, lineHeight:1.35 }}>Húzd felfelé az ujjad a telefonon: minden húzás egy hógolyó. Rázásra dupla!<br />A vesztes csapat iszik egy kortyot.</div>
        </div>
        {roster('orange')}
      </div>
      <div style={{ flex:'0 0 auto', display:'flex', justifyContent:'center', gap:'2vw' }}>
        <button type="button" data-ww-sb-close onClick={close} style={btn(false)}>{wwIcon('back', 20)}Vissza az étlaphoz</button>
        <button type="button" data-ww-sb-start disabled={!players} onClick={start} style={{ ...btn(true), opacity: players ? 1 : 0.45, cursor: players ? 'pointer' : 'default' }}>Indítás{players ? ` (${players} fő)` : ''}</button>
      </div>
    </div>
  );

  if (game.phase === 'count') {
    const left = Math.max(1, Math.ceil((game.countAt + wwSbMs(WW_SB_COUNT_MS) - now) / wwSbMs(1000)));
    return (
      <div data-ww-sb data-ww-sb-phase="count" style={{ ...wrap, alignItems:'center', justifyContent:'center' }}>
        {head('Készüljetek!')}
        <div data-ww-sb-count key={left} style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:'34vh', lineHeight:1, color:WW_FROST, textShadow:'0 0 60px rgba(170,215,255,0.6)', animation:'wwSbPop .9s ease-out both' }}>{left}</div>
      </div>
    );
  }

  const res = game.result;
  const blue = res ? res.blue : tally.blue, orange = res ? res.orange : tally.orange;
  const total = blue + orange;
  const share = total ? blue / total : 0.5;
  const left = game.phase === 'play' && game.playAt ? Math.max(0, Math.ceil((game.playAt + wwSbMs(dur * 1000) - now) / wwSbMs(1000))) : 0;
  const top = res ? res.top : tally.top;
  const winner = res ? res.winner : null;
  return (
    <div data-ww-sb data-ww-sb-phase={game.phase === 'play' ? 'play' : res ? 'result' : 'end'} style={wrap}>
      {head(game.phase === 'play' ? 'Dobjatok!' : res ? 'Vége a csatának' : 'Vége!')}
      <div style={{ flex:'0 0 auto', padding:'0 4vw' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', fontFamily:WW_SERIF, fontWeight:700, fontSize:'3.6vh', marginBottom:'1vh' }}>
          <span data-ww-sb-score="blue" style={{ color:WW_TEAMS.blue.soft }}>{WW_TEAMS.blue.name} · {blue}</span>
          {game.phase === 'play' ? <span data-ww-sb-left style={{ minWidth:'11vh', height:'11vh', borderRadius:'50%', display:'grid', placeItems:'center', border:`2px solid ${WW_GOLD}`, background:'rgba(8,20,42,0.7)', fontSize:'5.6vh', color: left <= 5 ? '#FFB3BC' : WW_FROST }}>{left}</span> : null}
          <span data-ww-sb-score="orange" style={{ color:WW_TEAMS.orange.soft }}>{orange} · {WW_TEAMS.orange.name}</span>
        </div>
        <div data-ww-sb-bar style={{ position:'relative', height:'4vh', borderRadius:'2vh', overflow:'hidden', background:WW_TEAMS.orange.color, border:'2px solid rgba(255,255,255,0.5)' }}>
          <div data-ww-sb-barblue style={{ height:'100%', width: (share * 100).toFixed(1) + '%', background:`linear-gradient(90deg, ${WW_TEAMS.blue.color}, ${WW_TEAMS.blue.soft})`, transition:'width .35s ease-out' }} />
          <div style={{ position:'absolute', left:'50%', top:-4, bottom:-4, width:2, background:WW_FROST }} />
        </div>
      </div>
      <div style={{ flex:1, minHeight:0, position:'relative', display:'flex', alignItems:'flex-end', justifyContent:'space-between', padding:'0 5vw' }}>
        <div style={{ opacity: winner === 'orange' ? 0.45 : 1, transform: winner === 'blue' ? 'scale(1.06)' : 'none', transition:'all .5s' }}>{wwFort('blue', 'min(34vh, 24vw)')}</div>
        {res ? (
          <div data-ww-sb-result={winner} style={{ alignSelf:'center', textAlign:'center', display:'flex', flexDirection:'column', alignItems:'center', gap:'1.4vh' }}>
            <div style={{ fontFamily:WW_SCRIPT, fontSize:'8vh', lineHeight:1.1, color: winner === 'tie' ? WW_FROST : WW_TEAMS[winner].soft }}>{winner === 'tie' ? 'Döntetlen!' : WW_TEAMS[winner].name + ' nyert!'}</div>
            <div data-ww-sb-drink style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:'3vh', color:WW_FROST }}>{winner === 'tie' ? 'Mindenki iszik egy kortyot' : WW_TEAMS[winner === 'blue' ? 'orange' : 'blue'].name + ': egy korty!'}</div>
            {top ? <div data-ww-sb-top style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:'2.4vh', color:WW_SILVER }}>Legjobb dobó: <b style={{ color:WW_GOLD, fontStyle:'normal' }}>{top.name}</b> · {top.n}</div> : null}
            <div style={{ display:'flex', gap:'1.4vw', marginTop:'1.4vh' }}>
              <button type="button" data-ww-sb-close onClick={close} style={btn(false)}>Vissza az étlaphoz</button>
              <button type="button" data-ww-sb-again onClick={wwSbOpenLobby} style={btn(true)}>Új csata</button>
            </div>
          </div>
        ) : (
          <div style={{ alignSelf:'center', textAlign:'center' }}>
            {top ? <div data-ww-sb-top style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:'2.6vh', color:WW_FROST, padding:'1vh 2vh', borderRadius:999, background:'rgba(8,20,42,0.6)' }}>Legjobb dobó: {top.name} · {top.n}</div> : null}
          </div>
        )}
        <div style={{ opacity: winner === 'blue' ? 0.45 : 1, transform: winner === 'orange' ? 'scale(1.06)' : 'none', transition:'all .5s' }}>{wwFort('orange', 'min(34vh, 24vw)')}</div>
        {game.phase === 'play' && <WinterSbBalls tally={tally} />}
      </div>
    </div>
  );
}

// ── Telefon: csatlakozás → csapat → dobás ──────────────────────────────────────────────
function WinterSnowballPhone({ game, onMenu }) {
  const pid = React.useMemo(() => wwPid(), []);
  const list = useWinterThrows(game.run);
  const me = list.find(p => p.pid === pid) || null;
  const [name, setName] = React.useState(() => revealStore('boh_ww_name') || '');
  const [joined, setJoined] = React.useState(() => !!revealStore('boh_ww_name'));
  const [mine, setMine] = React.useState(0);           // a saját dobásaim ebben a körben
  const [flash, setFlash] = React.useState(0);
  const cntRef = React.useRef(0); const sentRef = React.useRef(-1);
  const runRef = React.useRef(game.run);
  const phaseRef = React.useRef(game.phase); phaseRef.current = game.phase;
  const [left, setLeft] = React.useState(0);
  const playSeen = React.useRef(null);                 // mikor láttuk a play fázist (helyi óra)
  const db = revealDb();
  const docRef = () => db && game.run ? db.collection('winterThrows').doc(game.run + '_' + pid) : null;
  // új kör → nulláz; ha már csatlakoztunk, a csapatot megtartva újra beül
  React.useEffect(() => {
    if (runRef.current !== game.run) { runRef.current = game.run; cntRef.current = 0; sentRef.current = -1; setMine(0); }
  }, [game.run]);
  React.useEffect(() => {
    if (!joined || !name.trim() || me || !game.run) return;
    const ref = docRef(); if (!ref) return;
    const nb = list.filter(p => p.team === 'blue').length, no = list.filter(p => p.team === 'orange').length;
    const remembered = revealStore('boh_ww_team');
    const team = WW_TEAMS[remembered] ? remembered : (nb <= no ? 'blue' : 'orange');
    revealStore('boh_ww_team', team);
    ref.set({ run: game.run, pid, name: name.trim().slice(0, 18), team, n: cntRef.current }, { merge:true }).catch(() => {});
  }, [joined, me, game.run, list.length]);
  // a dobás-számláló feltöltése
  React.useEffect(() => {
    const flush = () => {
      if (sentRef.current === cntRef.current || !me) return;
      const ref = docRef(); if (!ref) return;
      sentRef.current = cntRef.current;
      ref.set({ n: cntRef.current }, { merge:true }).catch(() => { sentRef.current = -1; });
    };
    const t = setInterval(flush, 400);
    if (game.phase === 'end') flush();
    return () => clearInterval(t);
  }, [game.phase, game.run, !!me]);
  // hátralévő idő: a play fázis VÉTELÉTŐL (a TV órájához nem igazodunk)
  React.useEffect(() => {
    if (game.phase !== 'play') { playSeen.current = null; return; }
    if (!playSeen.current) playSeen.current = Date.now();
    const dur = Number(game.dur) || WW_SB_DUR;
    const tick = () => setLeft(Math.max(0, Math.ceil((playSeen.current + wwSbMs(dur * 1000) - Date.now()) / wwSbMs(1000))));
    tick(); const t = setInterval(tick, 200); return () => clearInterval(t);
  }, [game.phase, game.playAt]);
  const throwBall = React.useCallback((k) => {
    if (phaseRef.current !== 'play') return;
    cntRef.current += k; setMine(cntRef.current); setFlash(f => f + 1);
    try { navigator.vibrate && navigator.vibrate(k > 1 ? [20, 30, 20] : 15); } catch(e) {}
  }, []);
  // rázás: dupla hógolyó (legfeljebb 0,6 mp-enként)
  React.useEffect(() => {
    if (game.phase !== 'play') return;
    let last = 0;
    const on = (e) => {
      const a = e.accelerationIncludingGravity || e.acceleration; if (!a) return;
      const m = Math.sqrt((a.x || 0) ** 2 + (a.y || 0) ** 2 + (a.z || 0) ** 2);
      const now = Date.now();
      if (m > 28 && now - last > 600) { last = now; throwBall(2); }
    };
    addEventListener('devicemotion', on); return () => removeEventListener('devicemotion', on);
  }, [game.phase, throwBall]);
  const startY = React.useRef(null);
  const onDown = (e) => { startY.current = e.clientY; };
  const onUp = (e) => { if (startY.current == null) return; const dy = e.clientY - startY.current; startY.current = null; if (dy < -30) throwBall(1); };
  const join = () => {
    const n = name.trim(); if (!n) return;
    revealStore('boh_ww_name', n); setJoined(true);
    // iOS: a rázás-érzékelőhöz engedély kell, és csak koppintásból kérhető
    try { if (window.DeviceMotionEvent && typeof DeviceMotionEvent.requestPermission === 'function') DeviceMotionEvent.requestPermission().catch(() => {}); } catch(e) {}
  };
  const switchTeam = () => {
    if (!me) return;
    const team = me.team === 'blue' ? 'orange' : 'blue';
    revealStore('boh_ww_team', team);
    const ref = docRef(); ref && ref.set({ team }, { merge:true }).catch(() => {});
  };
  const page = { position:'relative', zIndex:1, height:'100%', display:'flex', flexDirection:'column', alignItems:'center', padding:'calc(env(safe-area-inset-top) + 18px) 20px calc(env(safe-area-inset-bottom) + 22px)', boxSizing:'border-box', textAlign:'center', gap:12 };
  const pbtn = (primary) => ({ height:52, padding:'0 22px', borderRadius:16, border: primary ? 'none' : '1px solid rgba(207,233,255,0.3)', background: primary ? WW_ICE : 'rgba(255,255,255,0.06)', color: primary ? WW_NIGHT : WW_FROST, fontFamily:WW_SERIF, fontWeight:700, fontSize:19, cursor:'pointer' });
  const topRow = (
    <div style={{ alignSelf:'stretch', display:'flex', justifyContent:'space-between', alignItems:'center', minHeight:40 }}>
      <button type="button" data-ww-sb-menu onClick={onMenu} style={{ display:'flex', alignItems:'center', gap:4, height:40, padding:'0 12px', borderRadius:20, border:'1px solid rgba(207,233,255,0.25)', background:'rgba(255,255,255,0.06)', color:WW_ICE, fontFamily:WW_SERIF, fontWeight:700, fontSize:16, cursor:'pointer' }}>{wwIcon('back', 16)}Étlap</button>
      {me ? wwTeamBadge(me.team, true) : null}
    </div>
  );
  const title = <div style={{ fontFamily:WW_SCRIPT, fontSize:46, lineHeight:1.1, color:WW_FROST, textShadow:'0 0 22px rgba(170,215,255,0.5)' }}>{wwTitleWords('Hógolyó-csata')}</div>;

  if (!joined || !name.trim()) return (
    <div data-ww-sbp data-ww-sbp-step="join" style={page}>
      {topRow}{title}
      <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:18, color:WW_SILVER }}>Két csapat, 30 másodperc. Húzd felfelé az ujjad, és dobj!</div>
      <input data-ww-sb-name value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') join(); }} maxLength={18} placeholder="A neved" style={{ width:'100%', maxWidth:340, height:52, boxSizing:'border-box', borderRadius:14, border:'1px solid rgba(207,233,255,0.35)', background:'rgba(4,12,28,0.55)', color:WW_FROST, fontFamily:WW_SERIF, fontWeight:700, fontSize:20, padding:'0 14px', textAlign:'center', outline:'none', marginTop:10 }} />
      <button type="button" data-ww-sb-join disabled={!name.trim()} onClick={join} style={{ ...pbtn(true), width:'100%', maxWidth:340, opacity: name.trim() ? 1 : 0.5 }}>Csatlakozom</button>
    </div>
  );

  if (game.phase === 'lobby' || !me) return (
    <div data-ww-sbp data-ww-sbp-step="lobby" style={page}>
      {topRow}{title}
      <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:16 }}>
        <div style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:22 }}>Szia, {name.trim()}!</div>
        {me ? <div style={{ transform:'scale(1.25)' }}>{wwTeamBadge(me.team)}</div> : <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', color:WW_SILVER }}>Beülsz egy csapatba…</div>}
        {me && game.phase === 'lobby' ? <button type="button" data-ww-sb-switch onClick={switchTeam} style={pbtn(false)}>Csapatcsere</button> : null}
        <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:18, color:WW_SILVER }}>{game.phase === 'lobby' ? 'Várjuk, hogy a TV-n elinduljon…' : 'A csata már megy, beszállsz!'}</div>
        <button type="button" data-ww-sb-rename onClick={() => { revealStore('boh_ww_name', ''); setJoined(false); }} style={{ background:'none', border:'none', color:WW_SILVER, fontFamily:WW_SERIF, fontSize:15, textDecoration:'underline', cursor:'pointer' }}>Nem te vagy?</button>
      </div>
    </div>
  );

  if (game.phase === 'count') return (
    <div data-ww-sbp data-ww-sbp-step="count" style={{ ...page, justifyContent:'center' }}>
      <div style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:22, color:WW_GOLD, letterSpacing:'0.3em', textTransform:'uppercase' }}>Készülj!</div>
      {wwTeamBadge(me.team)}
      <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:18, color:WW_SILVER }}>Nézd a TV-t, mindjárt indul!</div>
    </div>
  );

  if (game.phase === 'play') return (
    <div data-ww-sbp data-ww-sbp-step="play" style={{ ...page, userSelect:'none', WebkitUserSelect:'none' }}>
      <div style={{ alignSelf:'stretch', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        {wwTeamBadge(me.team, true)}
        <span data-ww-sbp-left style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:32, color: left <= 5 ? '#FFB3BC' : WW_FROST }}>0:{String(left).padStart(2, '0')}</span>
      </div>
      <div style={{ marginTop:8 }}>
        <div style={{ fontFamily:WW_SERIF, fontSize:16, color:WW_SILVER }}>a te dobásaid</div>
        <div data-ww-sbp-mine key={flash} style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:68, lineHeight:1, animation:'wwSbPop .35s ease-out' }}>{mine}</div>
      </div>
      <div data-ww-sb-pad onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => { startY.current = null; }} style={{ flex:1, alignSelf:'stretch', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'flex-end', gap:16, touchAction:'none', cursor:'grab', paddingBottom:10 }}>
        <svg width="56" height="84" viewBox="0 0 60 90" aria-hidden="true" style={{ animation:'wwSbHint 1.2s ease-in-out infinite' }}><path d="M30 86V14M12 32l18-18 18 18" fill="none" stroke={WW_TEAMS[me.team].color} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <div key={flash} style={{ width:'min(56vw, 230px)', height:'min(56vw, 230px)', borderRadius:'50%', background:'radial-gradient(circle at 35% 30%, #FFFFFF, #DDEBFA 65%, #B9D3EE)', boxShadow:`0 14px 36px rgba(0,0,0,0.35), 0 0 0 4px ${WW_TEAMS[me.team].color}`, animation: flash ? 'wwSbThrow .35s ease-out' : 'none' }} />
        <div style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:17, color:WW_SILVER }}>Húzd felfelé! Rázásra dupla.</div>
      </div>
    </div>
  );

  // vége / eredmény
  const res = game.result;
  const won = res && res.winner === me.team, tie = res && res.winner === 'tie';
  return (
    <div data-ww-sbp data-ww-sbp-step={res ? 'result' : 'end'} style={{ ...page, justifyContent:'center' }}>
      {res ? (
        <>
          <div data-ww-sbp-outcome={tie ? 'tie' : won ? 'won' : 'lost'} style={{ fontFamily:WW_SCRIPT, fontSize:54, lineHeight:1.1, color: won ? WW_GOLD : WW_FROST }}>{tie ? 'Döntetlen!' : won ? 'Nyertetek!' : 'Most nem jött össze'}</div>
          <div style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:21 }}>{tie || !won ? 'Igyál egy kortyot!' : 'A másik csapat iszik egy kortyot.'}</div>
          <div style={{ fontFamily:WW_SERIF, fontSize:18, color:WW_SILVER }}>{WW_TEAMS.blue.name} {res.blue} · {res.orange} {WW_TEAMS.orange.name}</div>
          <div style={{ fontFamily:WW_SERIF, fontSize:18, color:WW_SILVER }}>A te dobásaid: <b style={{ color:WW_FROST }}>{mine}</b></div>
        </>
      ) : (
        <>
          <div style={{ fontFamily:WW_SCRIPT, fontSize:54, color:WW_FROST }}>Vége!</div>
          <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:18, color:WW_SILVER }}>Számoljuk a hógolyókat…</div>
        </>
      )}
      <button type="button" data-ww-sb-menu onClick={onMenu} style={{ ...pbtn(false), marginTop:12 }}>Vissza az étlaphoz</button>
    </div>
  );
}
