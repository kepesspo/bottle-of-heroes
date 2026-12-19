// ─── BENJI KEDVENCE — földrajz-kvíz, a szobához csatlakozó telefonokkal (v10.498) ───
// Mindenki a SAJÁT telefonján válaszol ugyanarra a kérdésre (4 gomb). A host
// nagy képernyője mutatja a kérdést, az órát és hogy ki válaszolt már (de azt
// nem, hogy mit). A felfedés a lejáratkor vagy ha mindenki válaszolt jön.
// Rossz válasz / kifutás = 1 korty (élőben könyvelve), jó válasz = 1 pont a
// játék saját tábláján; a végén a győztes kap partipontot.
//
// ⚠️ Adat: saját lista (iso2|név|főváros|lakosság millióban|régió|ismertség 1–4).
// A lakosság KÖZELÍTŐ (2024 körüli) — ezért a sáv-határ ±15%-án belüli ország
// NEM kap népesség-kérdést (`benjiPopNear`), ott a kerekítés eldönthetné.
// A „-" főváros = vitatott / nincs egyértelmű válasz → nincs főváros-kérdés.
const BENJI_RAW = `__BENJI_DATA__`;
const BENJI_COUNTRIES = BENJI_RAW.trim().split('\n').map(l => {
  const [id, name, cap, pop, reg, fame] = l.split('|');
  return { id, name, cap: cap === '-' ? null : cap, pop: +pop, reg, fame: +fame };
});
const BENJI_BY_ID = {};
BENJI_COUNTRIES.forEach(c => { BENJI_BY_ID[c.id] = c; });
// Akiknek van felismerhető körvonala az `assets/benji_shapes_v1.json`-ban.
// ⚠️ A teszt őrzi, hogy ez a lista PONTOSAN az asset kulcsai.
const BENJI_SHAPE_IDS = new Set('__BENJI_SHAPE_IDS__'.split(' '));
const BENJI_SHAPES_URL = 'assets/benji_shapes_v1.json';
const BENJI_REGIONS = [
  { k:'eu', l:'Európa',  e:'🏰' },
  { k:'as', l:'Ázsia',   e:'🏯' },
  { k:'af', l:'Afrika',  e:'🦁' },
  { k:'am', l:'Amerika', e:'🗽' },
  { k:'oc', l:'Óceánia', e:'🏝️' },
];
const BENJI_TYPES = [
  { k:'cap',   l:'Főváros',      e:'🏛️', q:'Mi a fővárosa?' },
  { k:'flag',  l:'Zászló',       e:'🚩', q:'Melyik ország zászlaja?' },
  { k:'pop',   l:'Népesség',     e:'👥', q:'Hány lakosa van?' },
  { k:'shape', l:'Térképvázlat', e:'🗺️', q:'Melyik ország ez?' },
];
const BENJI_TYPE = {}; BENJI_TYPES.forEach(t => { BENJI_TYPE[t.k] = t; });
const BENJI_POP_BANDS = ['1 millió alatt', '1–10 millió', '10–100 millió', '100 millió felett'];
const BENJI_FAME = [
  { v:1, l:'★',    h:'Csak a legismertebb országok' },
  { v:2, l:'★★',   h:'Ismert országok is' },
  { v:3, l:'★★★',  h:'Kevésbé ismertek is' },
  { v:4, l:'★★★★', h:'Mind a 197 ország' },
];
// Majdnem egyforma zászlók: nem kerülhetnek egy kérdésbe (Románia–Csád…).
const BENJI_LOOKALIKE = ['RO-TD','ID-MC','NL-LU','AU-NZ','CI-IE','GN-ML','SN-ML','EC-CO','VE-CO','VE-EC','SI-SK','SI-RU','SK-RU','PL-ID','PL-MC','NO-IS'];
const benjiLooksAlike = (a, b) => BENJI_LOOKALIKE.includes(a + '-' + b) || BENJI_LOOKALIKE.includes(b + '-' + a);
const benjiPopBand = (p) => p < 1 ? 0 : p < 10 ? 1 : p < 100 ? 2 : 3;
const benjiPopNear = (p) => [1, 10, 100].some(t => p >= t * 0.85 && p <= t * 1.15);
// Az a főváros, ami a nevéből kitalálható (Mexikó → Mexikóváros), nem kérdés.
const benjiCapGiveaway = (c) => !c.cap || c.cap.toLowerCase().slice(0, 5) === c.name.toLowerCase().slice(0, 5);
function benjiEligible(c, t) {
  if (t === 'cap') return !benjiCapGiveaway(c);
  if (t === 'pop') return !benjiPopNear(c.pop);
  if (t === 'shape') return BENJI_SHAPE_IDS.has(c.id);
  return true;
}
const BENJI_DEFAULTS = { regions: ['eu','as','af','am','oc'], types: ['cap','flag','pop','shape'], fame: 2, count: 10, secs: 20, help: true };
function benjiCfgOf(meta) {
  const c = (meta && meta.benjiConfig) || {};
  const pick = (arr, all) => (Array.isArray(arr) && arr.filter(x => all.includes(x)).length) ? arr.filter(x => all.includes(x)) : all;
  return {
    regions: pick(c.regions, BENJI_DEFAULTS.regions),
    types: pick(c.types, BENJI_DEFAULTS.types),
    fame: [1,2,3,4].includes(c.fame) ? c.fame : BENJI_DEFAULTS.fame,
    count: typeof c.count === 'number' && c.count > 0 ? c.count : BENJI_DEFAULTS.count,
    secs: typeof c.secs === 'number' && c.secs > 0 ? c.secs : BENJI_DEFAULTS.secs,
    help: c.help !== false,
  };
}
function benjiShuffle(a, rnd) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
// A kérdéssor EGYSZER készül (a host), és lemegy a szobába — a telefonok csak
// olvassák. Egy kérdés: { t, c, o:[4], a } — az `o` főváros-névnél szöveg,
// zászlónál/körvonalnál ország-kód, népességnél sáv-index (szövegként).
function benjiBuildQuestions(cfg, rnd) {
  rnd = rnd || Math.random;
  let pool = BENJI_COUNTRIES.filter(c => cfg.regions.includes(c.reg) && c.fame <= cfg.fame);
  if (pool.length < 8) pool = BENJI_COUNTRIES.filter(c => cfg.regions.includes(c.reg));
  if (pool.length < 8) pool = BENJI_COUNTRIES.slice();
  const used = new Set();
  const qs = [];
  let guard = 0;
  while (qs.length < cfg.count && guard++ < cfg.count * 30) {
    const t = cfg.types[Math.floor(rnd() * cfg.types.length)];
    const cands = pool.filter(c => !used.has(c.id) && benjiEligible(c, t));
    if (!cands.length) continue;
    const c = cands[Math.floor(rnd() * cands.length)];
    let o, a;
    if (t === 'pop') {
      o = ['0','1','2','3']; a = benjiPopBand(c.pop);
    } else {
      // Zavaró válaszok: lehetőleg ugyanabból a régióból, hasonló ismertséggel.
      const others = BENJI_COUNTRIES.filter(x => x.id !== c.id
        && (t !== 'cap' || (x.cap && x.cap !== c.cap))
        && (t !== 'shape' || BENJI_SHAPE_IDS.has(x.id))
        && (t !== 'flag' || !benjiLooksAlike(x.id, c.id)));
      const near = benjiShuffle(others.filter(x => x.reg === c.reg && Math.abs(x.fame - c.fame) <= 1), rnd);
      const rest = benjiShuffle(others.filter(x => !near.includes(x)), rnd);
      const ds = [];
      for (const x of near.concat(rest)) {
        if (ds.length >= 3) break;
        if (t === 'flag' && ds.some(y => benjiLooksAlike(x.id, y.id))) continue;
        ds.push(x);
      }
      const all = benjiShuffle([c].concat(ds), rnd);
      o = all.map(x => t === 'cap' ? x.cap : x.id);
      a = all.indexOf(c);
    }
    used.add(c.id);
    qs.push({ t, c: c.id, o, a });
  }
  return qs;
}
// Egy válaszlehetőség felirata (a host és a telefon ugyanígy írja ki).
function benjiOptLabel(q, opt) {
  if (q.t === 'pop') return BENJI_POP_BANDS[+opt];
  if (q.t === 'cap') return opt;
  return (BENJI_BY_ID[opt] || {}).name || opt;
}
// A Segítség két ROSSZ választ vesz el. Determinisztikus (kérdés + játékos):
// a telefon újratöltés után is ugyanazt a kettőt veszi el.
function benjiHelpRemoved(q, qi, pid) {
  const wrong = [0,1,2,3].filter(i => i !== q.a);
  let h = 0; const s = String(pid) + ':' + qi;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const keep = wrong[h % 3];
  return wrong.filter(i => i !== keep);
}
// A körvonal-asset lustán töltődik (csak ha kell), egyszer.
let _benjiShapes = null, _benjiShapesP = null;
function benjiLoadShapes() {
  if (_benjiShapes) return Promise.resolve(_benjiShapes);
  if (!_benjiShapesP) _benjiShapesP = fetch(BENJI_SHAPES_URL).then(r => r.json()).then(j => (_benjiShapes = j)).catch(() => { _benjiShapesP = null; return null; });
  return _benjiShapesP;
}
function useBenjiShapes(need) {
  const [s, setS] = React.useState(_benjiShapes);
  React.useEffect(() => { if (!need || s) return; let live = true; benjiLoadShapes().then(j => { if (live && j) setS(j); }); return () => { live = false; }; }, [need]);
  return s;
}
function BenjiFlag({ id, h = 120 }) {
  return <img data-benji-flag={id} src={'assets/flags/' + String(id).toLowerCase() + '.svg'} alt=""
    style={{ height:h, width: h * 4 / 3, objectFit:'cover', borderRadius:Math.max(4, h * 0.06), boxShadow:'0 2px 10px rgba(0,0,0,0.18)', border:'1px solid rgba(0,0,0,0.12)', background:'#fff', display:'block' }} />;
}
function BenjiShape({ id, size = 180 }) {
  const shapes = useBenjiShapes(true);
  const d = shapes && shapes[id];
  return (
    <svg data-benji-shape={id} viewBox="0 0 100 100" width={size} height={size} style={{ display:'block' }}>
      {d ? <path d={d} fill={T.mint} stroke={T.ink} strokeWidth={1.1} strokeLinejoin="round" fillRule="evenodd" />
         : <circle cx="50" cy="50" r="8" fill="none" stroke={T.inkMute} strokeWidth="2" />}
    </svg>
  );
}
// A kérdés „lapja": a host nagyban, a telefon kicsiben rajzolja — EGY komponens.
function BenjiQuestionCard({ q, big }) {
  const c = BENJI_BY_ID[q.c] || {};
  const tp = BENJI_TYPE[q.t] || {};
  const visual = q.t === 'flag' ? <BenjiFlag id={q.c} h={big ? 150 : 96} />
    : q.t === 'shape' ? <BenjiShape id={q.c} size={big ? 220 : 150} />
    : <div style={{ fontFamily:T.font, fontWeight:900, fontSize: big ? 34 : 24, color:T.ink, textAlign:'center', lineHeight:1.15 }}>{c.name}</div>;
  return (
    <div data-benji-qcard={q.t} style={{ width:'100%', background:T.surface, borderRadius:20, boxShadow:T.shadow, padding: big ? '18px 16px 20px' : '12px 12px 14px', display:'flex', flexDirection:'column', alignItems:'center', gap: big ? 14 : 10, boxSizing:'border-box' }}>
      <div style={{ display:'inline-flex', alignItems:'center', gap:6, padding:'4px 12px', borderRadius:999, background:T.mintSoft, fontFamily:T.font, fontWeight:900, fontSize:12, color:T.mintDeep, letterSpacing:'0.06em', textTransform:'uppercase' }}>
        <span>{tp.e}</span><span>{tp.l}</span>
      </div>
      {visual}
      <div style={{ fontFamily:T.font, fontWeight:800, fontSize: big ? 17 : 14.5, color:T.inkSoft, textAlign:'center' }}>{tp.q}</div>
    </div>
  );
}
const BENJI_LETTERS = ['A','B','C','D'];
// Egy válasz-gomb / -sor. `state`: null | 'picked' | 'right' | 'wrong' | 'gone'.
function BenjiOption({ q, i, state, onClick, who, big }) {
  const lab = benjiOptLabel(q, q.o[i]);
  const isFlagOpt = false;
  const bg = state === 'right' ? '#2E9E76' : state === 'wrong' ? T.coral : state === 'picked' ? T.mint : T.surface;
  const fg = state === 'right' || state === 'wrong' || state === 'picked' ? '#fff' : T.ink;
  return (
    <button data-benji-opt={i} data-benji-optstate={state || ''} onClick={onClick} disabled={!onClick || state === 'gone'}
      style={{ width:'100%', minHeight: big ? 64 : 58, display:'flex', alignItems:'center', gap:10, padding:'10px 14px', borderRadius:16,
               border: state ? 'none' : `2px solid ${T.inkMute}26`, background:bg, color:fg, opacity: state === 'gone' ? 0.28 : 1,
               boxShadow: state === 'right' ? '0 4px 14px rgba(46,158,118,0.35)' : T.shadowPill, cursor: onClick && state !== 'gone' ? 'pointer' : 'default',
               textAlign:'left', boxSizing:'border-box', touchAction:'manipulation', textDecoration: state === 'gone' ? 'line-through' : 'none' }}>
      <span style={{ width:28, height:28, borderRadius:999, flexShrink:0, display:'grid', placeItems:'center', background: state ? 'rgba(255,255,255,0.22)' : T.mintSoft, fontFamily:T.font, fontWeight:900, fontSize:13, color: state ? '#fff' : T.mintDeep }}>{BENJI_LETTERS[i]}</span>
      <span style={{ flex:1, minWidth:0, fontFamily:T.font, fontWeight:800, fontSize: big ? 18 : 16, lineHeight:1.2, overflowWrap:'anywhere' }}>{lab}</span>
      {who && who.length > 0 && (
        <span style={{ display:'flex', flexShrink:0 }}>
          {who.slice(0, 5).map((p, k) => <span key={p.id} style={{ marginLeft: k ? -8 : 0 }}><PlayerAvatar player={p} size={26} /></span>)}
          {who.length > 5 && <span style={{ fontFamily:T.font, fontWeight:900, fontSize:12, marginLeft:4 }}>+{who.length - 5}</span>}
        </span>
      )}
    </button>
  );
}
function BenjiScoreboard({ players, st, final }) {
  const ids = st.joined || [];
  const rows = ids.map(id => players.find(p => p.id === id)).filter(Boolean)
    .map(p => ({ p, s: (st.scores || {})[p.id] || 0, d: (st.drinks || {})[p.id] || 0 }))
    .sort((a, b) => (b.s - a.s) || (a.d - b.d));
  const top = rows.length ? rows[0].s : 0;
  return (
    <div data-benji-board style={{ width:'100%', display:'flex', flexDirection:'column', gap:8 }}>
      {rows.map((r, i) => (
        <div key={r.p.id} data-benji-row={r.p.id} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 14px', borderRadius:16, background: final && r.s === top && top > 0 ? T.mintSoft : T.surface, boxShadow:T.shadowPill }}>
          <span style={{ width:22, fontFamily:T.font, fontWeight:900, fontSize:15, color:T.inkMute, textAlign:'center' }}>{final && r.s === top && top > 0 ? '🏆' : (i + 1) + '.'}</span>
          <PlayerAvatar player={r.p} size={34} />
          <span style={{ flex:1, minWidth:0, fontFamily:T.font, fontWeight:800, fontSize:16, color:T.ink, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{r.p.name}</span>
          <span data-benji-score style={{ fontFamily:T.font, fontWeight:900, fontSize:17, color:T.ink }}>{r.s}<span style={{ fontSize:12, color:T.inkMute }}> / {(st.qs || []).length}</span></span>
          <span style={{ fontFamily:T.font, fontWeight:800, fontSize:13, color:T.coral, minWidth:44, textAlign:'right' }}>{r.d ? r.d + ' 🍺' : ''}</span>
        </div>
      ))}
    </div>
  );
}
// Ki válaszolt már (a host nagy képernyőjén) — a válasz NEM látszik.
function BenjiAnsweredRow({ players, ids, answered }) {
  return (
    <div data-benji-answered style={{ display:'flex', flexWrap:'wrap', justifyContent:'center', gap:10 }}>
      {ids.map(id => players.find(p => p.id === id)).filter(Boolean).map(p => {
        const done = answered.includes(p.id);
        return (
          <div key={p.id} data-benji-done={done ? '1' : '0'} style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:4, opacity: done ? 1 : 0.45 }}>
            <div style={{ position:'relative' }}>
              <PlayerAvatar player={p} size={40} />
              {done && <span style={{ position:'absolute', right:-4, bottom:-4, width:18, height:18, borderRadius:999, background:'#2E9E76', border:'2px solid #fff', display:'grid', placeItems:'center' }}>{Icon.check ? Icon.check('#fff') : null}</span>}
            </div>
            <span style={{ fontFamily:T.font, fontWeight:700, fontSize:11.5, color:T.ink, maxWidth:64, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.name}</span>
          </div>
        );
      })}
    </div>
  );
}
function benjiTok() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
// Teszt-fogódzó: `window.__benjiSpeed` (pl. 0.1) az időt skálázza.
const benjiSpeed = () => (typeof window !== 'undefined' && window.__benjiSpeed) || 1;

function BenjiGame({ players, roomCode, gameIdx, gameMeta, onAdvance, onResult, onSetHideFooter, onLiveDrinkUpdate, onSetBuszSwitch, drinkMult = 1 }) {
  const cfg = benjiCfgOf(gameMeta);
  const isOnline = !!roomCode;
  const [room, setRoom] = React.useState(null);
  const [local, setLocal] = React.useState(null);           // offline állapot
  const [localAns, setLocalAns] = React.useState({});       // offline válaszok
  const [echo, setEcho] = React.useState(null);             // host optimista visszhang
  const echoTokRef = React.useRef(null);
  const [showQR, setShowQR] = React.useState(false);
  const [hostView, setHostView] = React.useState('host');   // 'host' | 'player'
  const hostSelfRef = React.useRef(null);
  const [hostPickDone, setHostPickDone] = React.useState(false);
  const initRef = React.useRef(false);
  const bookedRef = React.useRef(-1);
  const endedRef = React.useRef(false);
  const [now, setNow] = React.useState(Date.now());
  // A körvonal-assetet előre letöltjük, hogy az első térképes kérdésnél ne kelljen várni.
  React.useEffect(() => { if (cfg.types.includes('shape')) benjiLoadShapes(); }, []);

  React.useEffect(() => {
    if (!isOnline) {
      setLocal({ gameIdx, phase:'q', qi:0, qs: benjiBuildQuestions(cfg), secs: cfg.secs, help: cfg.help, qAt: Date.now(),
                 joined: players.map(p => p.id), scores:{}, drinks:{}, helps:{}, res:null });
      return;
    }
    const ref = bohRoomRef(roomCode); if (!ref) return;
    return ref.onSnapshot(s => setRoom(s.data() || null));
  }, [roomCode, gameIdx]);
  // A szoba-állapot inicializálása (online): csatlakozási lobby.
  React.useEffect(() => {
    if (!isOnline || !room || initRef.current) return;
    if (!room.benjiState || room.benjiState.gameIdx !== gameIdx) {
      initRef.current = true;
      const ref = bohRoomRef(roomCode);
      ref && ref.update({ benjiState: { gameIdx, phase:'lobby', qi:0, qs:[], secs: cfg.secs, help: cfg.help, joined:[], scores:{}, drinks:{}, helps:{}, res:null },
                          benjiAns: null }).catch(() => {});
    } else initRef.current = true;
  }, [room]);
  const inc = isOnline ? (room && room.benjiState) : local;
  React.useEffect(() => {
    if (!isOnline || !inc) return;
    if (!echoTokRef.current || inc.tok === echoTokRef.current) { echoTokRef.current = null; setEcho(null); }
  }, [inc]);
  const st = isOnline ? (echo || inc || null) : local;
  const ans = isOnline ? ((room && room.benjiAns) || {}) : localAns;
  function put(ns) {
    if (!isOnline) { setLocal(ns); return; }
    const tok = benjiTok(); const next = { ...ns, tok };
    echoTokRef.current = tok; setEcho(next);
    const ref = bohRoomRef(roomCode);
    ref && ref.update({ benjiState: next }).catch(() => {});
  }

  // Host is játszhat: a PlayScreen fejlécének váltójával lép a telefonos nézetbe.
  React.useEffect(() => {
    if (onSetBuszSwitch) onSetBuszSwitch((isOnline && hostSelfRef.current) ? { fn: () => setHostView(m => m === 'host' ? 'player' : 'host'), badge: 0 } : null);
  }, [isOnline, hostPickDone]);
  React.useEffect(() => () => { onSetBuszSwitch && onSetBuszSwitch(null); onSetHideFooter && onSetHideFooter(false); }, []);
  React.useEffect(() => {
    if (onSetHideFooter) onSetHideFooter(isOnline && (hostView === 'player' || !hostPickDone));
  }, [isOnline, hostView, hostPickDone]);

  const phase = st ? st.phase : null;
  const qi = st ? st.qi : 0;
  const q = st && st.qs ? st.qs[qi] : null;
  const joined = (st && st.joined) || [];
  const roomJoined = isOnline ? ((room && room.benjiJoined) || []) : players.map(p => p.id);
  // Offline: egy telefon, a kérdések körbejárnak a játékosok közt.
  const offTurnId = !isOnline && joined.length ? joined[qi % joined.length] : null;
  const answeredIds = joined.filter(id => { const a = ans[id]; return a && a.qi === qi && a.a !== null && a.a !== undefined; });
  const respondents = isOnline ? joined : (offTurnId ? [offTurnId] : []);
  const allAnswered = respondents.length > 0 && respondents.every(id => answeredIds.includes(id));

  // Óra: csak a 'q' fázisban ketyeg.
  React.useEffect(() => {
    if (phase !== 'q') return;
    const iv = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(iv);
  }, [phase, qi]);
  const totalMs = st ? st.secs * 1000 * benjiSpeed() : 0;
  const leftMs = st && phase === 'q' ? Math.max(0, st.qAt + totalMs - now) : 0;

  function reveal() {
    if (!st || st.phase !== 'q' || bookedRef.current === qi) return;
    bookedRef.current = qi;
    const res = {}; const scores = { ...(st.scores || {}) }; const drinks = { ...(st.drinks || {}) }; const helps = { ...(st.helps || {}) };
    const live = {};
    respondents.forEach(id => {
      const a = ans[id] && ans[id].qi === qi ? ans[id] : null;
      const pick = a && a.a !== null && a.a !== undefined ? a.a : null;
      const ok = pick === q.a;
      const usedHelp = !!(a && a.h && st.help);
      // Az ELSŐ segítség ingyenes, utána mindegyik 1 korty.
      const helpCost = usedHelp && (helps[id] || 0) >= 1 ? 1 : 0;
      if (usedHelp) helps[id] = (helps[id] || 0) + 1;
      const d = (ok ? 0 : 1) + helpCost;
      if (ok) scores[id] = (scores[id] || 0) + 1;
      if (d) { drinks[id] = (drinks[id] || 0) + d * drinkMult; live[id] = d * drinkMult; }
      res[id] = { a: pick, ok, h: usedHelp, hc: helpCost, d: d * drinkMult };
    });
    // ⚠️ Az `onLiveDrinkUpdate` NEM szoroz → itt már a szorzott szám megy.
    if (Object.keys(live).length && typeof onLiveDrinkUpdate === 'function') onLiveDrinkUpdate(live);
    put({ ...st, phase:'reveal', res, scores, drinks, helps });
  }
  React.useEffect(() => {
    if (phase !== 'q' || !q) return;
    if (allAnswered) { const t = setTimeout(reveal, 500); return () => clearTimeout(t); }
    const t = setTimeout(reveal, Math.max(0, st.qAt + totalMs - Date.now()) + 300);
    return () => clearTimeout(t);
  }, [phase, qi, allAnswered, st && st.qAt]);

  function startGame() {
    const ids = players.map(p => p.id).filter(id => roomJoined.includes(id));
    if (!ids.length) return;
    bookedRef.current = -1; endedRef.current = false;
    put({ ...st, phase:'q', qi:0, qs: benjiBuildQuestions(cfg), secs: cfg.secs, help: cfg.help, qAt: Date.now(), joined: ids, scores:{}, drinks:{}, helps:{}, res:null });
  }
  function next() {
    if (!st) return;
    if (qi + 1 >= st.qs.length) { put({ ...st, phase:'end' }); return; }
    // Aki közben csatlakozott, a következő kérdéstől játszik.
    const more = isOnline ? players.map(p => p.id).filter(id => roomJoined.includes(id) && !joined.includes(id)) : [];
    put({ ...st, phase:'q', qi: qi + 1, qAt: Date.now(), res:null, joined: joined.concat(more) });
  }
  // A vége: a győztes(ek) partipontot kapnak. A kortyok már menet közben felmentek.
  React.useEffect(() => {
    if (phase !== 'end' || endedRef.current) return;
    endedRef.current = true;
    const sc = st.scores || {};
    const ps = joined.map(id => players.find(p => p.id === id)).filter(Boolean);
    const top = Math.max(0, ...ps.map(p => sc[p.id] || 0));
    const winners = top > 0 ? ps.filter(p => (sc[p.id] || 0) === top) : [];
    const pm = {}; winners.forEach(p => { pm[p.id] = 1; });
    setTimeout(() => {
      if (winners.length) onResult && onResult({ winners, losers: [], drinks: 0, winNote: `+1 pont · ${top}/${st.qs.length} helyes` });
      else onResult && onResult({ correct:false, playerName:null, drinks:0, subtitle:'Senki nem talált el egyet sem' });
      onAdvance && onAdvance({}, pm);
    }, 300);
  }, [phase]);

  // Offline válasz (a soros játékos a host telefonján).
  const [offHelp, setOffHelp] = React.useState(-1);
  function offAnswer(i) {
    if (!offTurnId || phase !== 'q') return;
    setLocalAns(m => ({ ...m, [offTurnId]: { qi, a: i, h: offHelp === qi } }));
  }

  // ── host-kiválasztás (online): játszik-e a host ──
  if (isOnline && !hostSelfRef.current && !hostPickDone) {
    return (
      <HostPickScreen emoji="🌍" banner={IMGS['benji_banner.png']} players={players} takenIds={roomJoined}
        onConfirm={(pid) => {
          hostSelfRef.current = pid; setHostPickDone(true);
          const ref = bohRoomRef(roomCode);
          ref && ref.update({ benjiJoined: firebase.firestore.FieldValue.arrayUnion(pid), benjiHostPid: pid }).catch(() => {});
        }}
        onSkip={() => setHostPickDone(true)} />
    );
  }
  if (isOnline && hostView === 'player' && room && hostSelfRef.current) {
    return <BenjiObserverView room={room} code={roomCode} fixedId={hostSelfRef.current} onLeave={() => setHostView('host')} />;
  }
  if (!st) return <div style={{ padding:30, textAlign:'center', fontFamily:T.font, color:T.inkSoft }}>Betöltés…</div>;

  const roomUrl = roomCode ? (window.location.origin + window.location.pathname + '?room=' + roomCode) : null;
  const pById = id => players.find(p => p.id === id);
  const wrap = (children) => (
    <div data-benji-host={phase} style={{ width:'100%', display:'flex', flexDirection:'column', alignItems:'center', gap:14, paddingBottom:12 }}>
      {children}
      {showQR && roomUrl && <QRModal url={roomUrl} onClose={() => setShowQR(false)} />}
    </div>
  );

  if (phase === 'lobby') {
    const ready = players.filter(p => roomJoined.includes(p.id));
    return wrap(
      <React.Fragment>
        <LobbyTicketCard desc="Csatlakozz a telefonoddal! Mindenki a saját telefonján válaszol — rossz válasz egy korty, jó válasz egy pont." roomCode={roomCode} onShowQR={() => setShowQR(true)} />
        <div style={{ width:'100%', display:'flex', flexWrap:'wrap', gap:6, justifyContent:'center' }}>
          {cfg.types.map(k => <span key={k} style={{ padding:'4px 10px', borderRadius:999, background:T.surface, boxShadow:T.shadowPill, fontFamily:T.font, fontWeight:800, fontSize:12, color:T.ink }}>{BENJI_TYPE[k].e} {BENJI_TYPE[k].l}</span>)}
          <span style={{ padding:'4px 10px', borderRadius:999, background:T.surface, boxShadow:T.shadowPill, fontFamily:T.font, fontWeight:800, fontSize:12, color:T.ink }}>{cfg.count} kérdés · {cfg.secs} mp</span>
        </div>
        <LobbyList title="Csatlakozott játékosok" count={ready.length} total={players.length} style={{ width:'100%' }} stateKey={'benji_' + roomCode}>
          {[...players].sort((a, b) => (roomJoined.includes(b.id) ? 1 : 0) - (roomJoined.includes(a.id) ? 1 : 0)).map(p => (
            <LobbyRow key={p.id} player={p} pill={roomJoined.includes(p.id) ? { bg:'#DCF3EA', fg:'#3DA888', label:'Bent van' } : 'wait'} dim={!roomJoined.includes(p.id)} />
          ))}
        </LobbyList>
        <button data-benji-start onClick={startGame} disabled={!ready.length}
          style={{ width:'100%', padding:'15px', borderRadius:16, border:'none', background: ready.length ? T.mint : T.surfaceMuted, color:'#fff', fontFamily:T.font, fontWeight:900, fontSize:16, cursor: ready.length ? 'pointer' : 'default' }}>
          {ready.length ? `Indulhat (${ready.length} játékos)` : 'Várakozás a játékosokra…'}
        </button>
      </React.Fragment>
    );
  }

  if (phase === 'end') {
    return wrap(
      <React.Fragment>
        <div style={{ fontSize:44, lineHeight:1 }}>🌍</div>
        <div style={{ fontFamily:T.font, fontWeight:900, fontSize:22, color:T.ink }}>Végeredmény</div>
        <BenjiScoreboard players={players} st={st} final />
      </React.Fragment>
    );
  }

  if (!q) return null;
  const inReveal = phase === 'reveal';
  const res = st.res || {};
  const offPlayer = offTurnId ? pById(offTurnId) : null;
  const offA = offTurnId && ans[offTurnId] && ans[offTurnId].qi === qi ? ans[offTurnId] : null;
  const offGone = !isOnline && offHelp === qi ? benjiHelpRemoved(q, qi, offTurnId) : [];
  const offHelpsUsed = offTurnId ? ((st.helps || {})[offTurnId] || 0) : 0;
  return wrap(
    <React.Fragment>
      <div style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between', gap:10 }}>
        <span data-benji-counter style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:T.inkSoft, letterSpacing:'0.06em' }}>KÉRDÉS {qi + 1} / {st.qs.length}</span>
        {!isOnline && offPlayer && (
          <span style={{ display:'inline-flex', alignItems:'center', gap:6, fontFamily:T.font, fontWeight:900, fontSize:14, color:T.ink }}>
            <PlayerAvatar player={offPlayer} size={24} />{offPlayer.name} jön
          </span>
        )}
      </div>
      {!inReveal && <BohTimer variant="bar" total={st.secs} left={leftMs / 1000 / benjiSpeed()} label="Idő" style={{ width:'100%' }} />}
      <BenjiQuestionCard q={q} big />
      <div style={{ width:'100%', display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(240px, 1fr))', gap:10 }}>
        {q.o.map((_, i) => {
          const who = inReveal ? respondents.filter(id => res[id] && res[id].a === i).map(pById).filter(Boolean) : null;
          const state = inReveal ? (i === q.a ? 'right' : (who && who.length ? 'wrong' : null))
            : (!isOnline && offA && offA.a === i) ? 'picked' : (offGone.includes(i) ? 'gone' : null);
          return <BenjiOption key={i} q={q} i={i} big state={state} who={who}
            onClick={!isOnline && !inReveal && !offA ? () => offAnswer(i) : null} />;
        })}
      </div>
      {!isOnline && !inReveal && st.help && !offA && offHelp !== qi && (
        <button data-benji-help onClick={() => setOffHelp(qi)} style={{ padding:'10px 18px', borderRadius:14, border:`2px solid ${T.mint}`, background:'transparent', fontFamily:T.font, fontWeight:900, fontSize:14, color:T.mintDeep, cursor:'pointer' }}>
          💡 Segítség {offHelpsUsed >= 1 ? '(1 korty)' : '(ingyenes)'}
        </button>
      )}
      {!inReveal && isOnline && <BenjiAnsweredRow players={players} ids={joined} answered={answeredIds} />}
      {inReveal && (
        <div data-benji-reveal style={{ width:'100%', display:'flex', flexDirection:'column', gap:6 }}>
          {respondents.map(id => { const p = pById(id); const r = res[id]; if (!p || !r) return null;
            return (
              <div key={id} data-benji-res={id} style={{ display:'flex', alignItems:'center', gap:10, padding:'8px 12px', borderRadius:14, background:T.surface, boxShadow:T.shadowPill }}>
                <PlayerAvatar player={p} size={28} />
                <span style={{ flex:1, fontFamily:T.font, fontWeight:800, fontSize:14.5, color:T.ink }}>{p.name}</span>
                <span style={{ fontFamily:T.font, fontWeight:800, fontSize:13, color: r.ok ? '#2E9E76' : T.coral }}>
                  {r.ok ? '+1 pont' : r.a === null ? 'Kifutott' : 'Rossz'}{r.h ? ' · 💡' : ''}{r.d ? ` · ${r.d} 🍺` : ''}
                </span>
              </div>
            ); })}
          <button data-benji-next onClick={() => { setOffHelp(-1); next(); }}
            style={{ marginTop:6, width:'100%', padding:'15px', borderRadius:16, border:'none', background:T.mint, color:'#fff', fontFamily:T.font, fontWeight:900, fontSize:16, cursor:'pointer' }}>
            {qi + 1 >= st.qs.length ? 'Végeredmény' : 'Következő kérdés'}
          </button>
        </div>
      )}
      {isOnline && !inReveal && (
        <button onClick={reveal} style={{ padding:'8px 16px', borderRadius:12, border:'none', background:'rgba(20,30,50,0.07)', fontFamily:T.font, fontWeight:700, fontSize:13, color:T.inkSoft, cursor:'pointer' }}>Felfedés most</button>
      )}
    </React.Fragment>
  );
}

// ── A telefon: „Ki vagy?" → a saját 4 gombja ugyanarra a kérdésre ──
function BenjiObserverView({ room, code, observerName, fixedId, onLeave }) {
  const st = room.benjiState || null;
  const players = room.players || [];
  const joinedRoom = room.benjiJoined || [];
  const [selId, setSelId] = React.useState(() => fixedId || (players.find(p => p.name === observerName) || {}).id || null);
  React.useEffect(() => {
    if (fixedId || !observerName || selId) return;
    const m = players.find(p => p.name === observerName); if (m) setSelId(m.id);
  }, [observerName]);
  React.useEffect(() => {
    if (!selId || joinedRoom.includes(selId)) return;
    const ref = bohRoomRef(code);
    ref && ref.update({ benjiJoined: firebase.firestore.FieldValue.arrayUnion(selId) }).catch(() => {});
  }, [selId]);
  const me = players.find(p => p.id === selId) || null;
  const phase = st ? st.phase : null;
  React.useEffect(() => { if (st && (st.qs || []).some(x => x.t === 'shape')) benjiLoadShapes(); }, [st && (st.qs || []).length]);
  const qi = st ? st.qi : 0;
  const q = st && st.qs ? st.qs[qi] : null;
  // A HELYI válasz azonnal látszik (a pillanatkép később ér vissza).
  const [mine, setMine] = React.useState({});      // qi -> { a, h }
  const roomA = (room.benjiAns || {})[selId];
  const my = mine[qi] || (roomA && roomA.qi === qi ? roomA : null) || null;
  const picked = my && my.a !== null && my.a !== undefined ? my.a : null;
  const helped = !!(my && my.h);
  // Saját óra: a kérdés MEGÉRKEZÉSÉTŐL számol (a host órája más eszközön jár).
  const seenRef = React.useRef({});
  if (phase === 'q' && seenRef.current[qi] === undefined) seenRef.current[qi] = Date.now();
  const [now, setNow] = React.useState(Date.now());
  React.useEffect(() => { if (phase !== 'q') return; const iv = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(iv); }, [phase, qi]);
  const total = st ? st.secs * 1000 * benjiSpeed() : 0;
  const left = phase === 'q' ? Math.max(0, (seenRef.current[qi] || now) + total - now) : 0;
  const send = (a, h) => {
    if (!me) return;
    setMine(m => ({ ...m, [qi]: { qi, a, h } }));
    const ref = bohRoomRef(code);
    ref && ref.update({ ['benjiAns.' + me.id]: { qi, a, h, tok: benjiTok() } }).catch(() => {});
  };
  const answer = (i) => { if (picked !== null || phase !== 'q' || left <= 0) return; send(i, helped); };
  const useHelp = () => { if (helped || picked !== null) return; send(null, true); };
  const helpsUsed = st && me ? ((st.helps || {})[me.id] || 0) : 0;
  const gone = helped && q && me ? benjiHelpRemoved(q, qi, me.id) : [];
  const res = st && st.res && me ? st.res[me.id] : null;

  const shell = (children) => (
    <div data-benji-phone={phase || 'none'} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:12, background:T.bg, padding:'14px 16px 24px', overflow:'auto', boxSizing:'border-box' }}>
      <div style={{ width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <span style={{ fontFamily:T.font, fontWeight:900, fontSize:12.5, color:T.inkMute, textTransform:'uppercase', letterSpacing:'0.1em' }}>🌍 Benji kedvence · {code}</span>
        {onLeave && <button onClick={onLeave} style={{ padding:'4px 10px', border:'none', background:T.coralSoft, color:T.coral, borderRadius:999, fontFamily:T.font, fontWeight:800, fontSize:11, cursor:'pointer' }}>Vissza</button>}
      </div>
      {children}
    </div>
  );
  if (!st) return shell(<div style={{ marginTop:40, fontFamily:T.font, fontSize:14, color:T.inkMute }}>Várakozás a játékra…</div>);
  if (!me) {
    return shell(
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap:16, width:'100%', maxWidth:340, marginTop:16 }}>
        <div style={{ fontSize:44 }}>🌍</div>
        <div style={{ textAlign:'center' }}>
          <div style={{ fontFamily:T.font, fontWeight:900, fontSize:21, color:T.ink }}>Ki vagy?</div>
          <div style={{ fontFamily:T.font, fontSize:13.5, color:T.inkSoft, marginTop:4 }}>Válaszd ki magad — a saját telefonodon válaszolsz.</div>
        </div>
        <div style={{ display:'flex', flexDirection:'column', gap:8, width:'100%' }}>
          {players.map(p => (
            <button key={p.id} data-benji-pick={p.id} onClick={() => setSelId(p.id)}
              style={{ width:'100%', display:'flex', alignItems:'center', gap:12, padding:'10px 14px', borderRadius:16, border:'none', background:T.surface, boxShadow:T.shadow, cursor:'pointer', textAlign:'left' }}>
              <PlayerAvatar player={p} size={40} />
              <span style={{ flex:1, minWidth:0, fontFamily:T.font, fontWeight:800, fontSize:16, color:T.ink }}>{p.name}</span>
              {joinedRoom.includes(p.id) && <span style={{ fontFamily:T.font, fontWeight:800, fontSize:11.5, color:'#3DA888' }}>bent van</span>}
              <span style={{ fontFamily:T.font, fontWeight:900, fontSize:16, color:T.inkMute }}>›</span>
            </button>
          ))}
        </div>
      </div>
    );
  }
  const head = (
    <div style={{ width:'100%', display:'flex', alignItems:'center', gap:10, padding:'8px 12px', borderRadius:14, background:T.surface, boxShadow:T.shadowPill, boxSizing:'border-box' }}>
      <PlayerAvatar player={me} size={30} />
      <span style={{ flex:1, fontFamily:T.font, fontWeight:900, fontSize:15, color:T.ink }}>{me.name}</span>
      <span data-benji-myscore style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:T.mintDeep }}>{(st.scores || {})[me.id] || 0} pont</span>
      {((st.drinks || {})[me.id] || 0) > 0 && <span style={{ fontFamily:T.font, fontWeight:800, fontSize:13, color:T.coral }}>{st.drinks[me.id]} 🍺</span>}
    </div>
  );
  if (phase === 'lobby') return shell(<React.Fragment>{head}<div data-benji-wait style={{ marginTop:30, textAlign:'center', fontFamily:T.font, fontWeight:800, fontSize:16, color:T.ink }}>Bent vagy! 🎉<div style={{ fontWeight:600, fontSize:13.5, color:T.inkSoft, marginTop:6 }}>Várjuk, hogy a host elindítsa.</div></div></React.Fragment>);
  if (phase === 'end') return shell(<React.Fragment>{head}<div style={{ fontFamily:T.font, fontWeight:900, fontSize:20, color:T.ink }}>Végeredmény</div><BenjiScoreboard players={players} st={st} final /></React.Fragment>);
  if (!q) return shell(head);
  const isIn = (st.joined || []).includes(me.id);
  const inReveal = phase === 'reveal';
  return shell(
    <React.Fragment>
      {head}
      <div style={{ width:'100%', display:'flex', justifyContent:'space-between', fontFamily:T.font, fontWeight:900, fontSize:13, color:T.inkSoft, letterSpacing:'0.06em' }}>
        <span>KÉRDÉS {qi + 1} / {st.qs.length}</span>
      </div>
      {!inReveal && <BohTimer variant="bar" total={st.secs} left={left / 1000 / benjiSpeed()} label="Idő" style={{ width:'100%' }} />}
      <BenjiQuestionCard q={q} />
      {!isIn && <div style={{ fontFamily:T.font, fontSize:13.5, color:T.inkSoft, textAlign:'center' }}>A következő kérdéstől játszol.</div>}
      <div style={{ width:'100%', display:'flex', flexDirection:'column', gap:8 }}>
        {q.o.map((_, i) => {
          const state = inReveal ? (i === q.a ? 'right' : (res && res.a === i ? 'wrong' : null))
            : picked === i ? 'picked' : gone.includes(i) ? 'gone' : null;
          return <BenjiOption key={i} q={q} i={i} state={state}
            onClick={isIn && !inReveal && picked === null && left > 0 && !gone.includes(i) ? () => answer(i) : null} />;
        })}
      </div>
      {isIn && !inReveal && st.help && picked === null && !helped && left > 0 && (
        <button data-benji-help onClick={useHelp} style={{ padding:'10px 18px', borderRadius:14, border:`2px solid ${T.mint}`, background:'transparent', fontFamily:T.font, fontWeight:900, fontSize:14, color:T.mintDeep, cursor:'pointer' }}>
          💡 Segítség {helpsUsed >= 1 ? '(1 korty)' : '(ingyenes)'}
        </button>
      )}
      {!inReveal && picked !== null && <div data-benji-sent style={{ fontFamily:T.font, fontWeight:800, fontSize:14, color:T.inkSoft }}>Beküldve — várjuk a többieket…</div>}
      {!inReveal && picked === null && left <= 0 && isIn && <div style={{ fontFamily:T.font, fontWeight:800, fontSize:14, color:T.coral }}>Lejárt az idő!</div>}
      {inReveal && res && (
        <div data-benji-myres={res.ok ? 'ok' : 'bad'} style={{ width:'100%', padding:'12px 14px', borderRadius:16, background: res.ok ? '#DCF3EA' : T.coralSoft, textAlign:'center', fontFamily:T.font, fontWeight:900, fontSize:17, color: res.ok ? '#2E9E76' : T.coral, boxSizing:'border-box' }}>
          {res.ok ? 'Eltaláltad! +1 pont' : res.a === null ? 'Kifutottál az időből' : 'Nem talált'}
          {res.d ? <div style={{ fontSize:14, fontWeight:800, marginTop:4 }}>Igyál {res.d} kortyot{res.hc ? ' (a segítséggel együtt)' : ''} 🍺</div> : null}
        </div>
      )}
      {inReveal && <div style={{ fontFamily:T.font, fontSize:13, color:T.inkSoft }}>A host lép tovább a következő kérdésre.</div>}
    </React.Fragment>
  );
}

function BenjiConfigSheet({ config, setConfig, onClose }) {
  const cfg = benjiCfgOf({ benjiConfig: config });
  const toggle = (key, k, all) => setConfig(c => {
    const cur = benjiCfgOf({ benjiConfig: c })[key];
    const next = cur.includes(k) ? cur.filter(x => x !== k) : all.filter(x => cur.includes(x) || x === k);
    return { ...c, [key]: next.length ? next : cur };   // az utolsót nem lehet kikapcsolni
  });
  const chips = (key, list) => (
    <div style={{ display:'flex', flexWrap:'wrap', gap:8, paddingTop:8 }}>
      {list.map(x => {
        const on = cfg[key].includes(x.k);
        return (
          <button key={x.k} data-benji-cfg={key + ':' + x.k} aria-pressed={on} onClick={() => toggle(key, x.k, list.map(y => y.k))}
            style={{ padding:'9px 13px', borderRadius:999, border: on ? `2px solid ${T.mint}` : `2px solid ${T.inkMute}22`, background: on ? `${T.mint}14` : T.surface,
                     fontFamily:T.font, fontWeight:800, fontSize:14, color: on ? T.mintDeep : T.inkSoft, cursor:'pointer' }}>
            {x.e} {x.l}
          </button>
        );
      })}
    </div>
  );
  const label = (t, h) => (
    <div style={{ paddingTop:14 }}>
      <div style={{ fontFamily:T.font, fontWeight:900, fontSize:15, color:T.ink }}>{t}</div>
      {h && <div style={{ fontFamily:T.font, fontSize:12.5, color:T.inkSoft, marginTop:2 }}>{h}</div>}
    </div>
  );
  return (
    <CfgSheet title="Benji kedvence beállítások" onClose={onClose}
      subtitle="Földrajz-kvíz: mindenki a saját telefonján válaszol. Rossz válasz egy korty, jó válasz egy pont.">
      {label('Régiók', 'Melyik földrészek országai jöjjenek')}
      {chips('regions', BENJI_REGIONS)}
      {label('Kérdéstípusok', 'Legalább egy kell')}
      {chips('types', BENJI_TYPES)}
      <CfgRow label="Ismertség" hint={(BENJI_FAME.find(f => f.v === cfg.fame) || {}).h}
        options={BENJI_FAME.map(f => ({ v:f.v, l:f.l }))} value={cfg.fame} onPick={v => setConfig(c => ({ ...c, fame: v }))} />
      <CfgRow label="Kérdések száma" hint="Ennyi kérdés után jön a végeredmény"
        options={[10,15,25,50].map(n => ({ v:n, l:String(n) }))} value={cfg.count} onPick={v => setConfig(c => ({ ...c, count: v }))} />
      <CfgRow label="Idő kérdésenként" hint="Ennyi másodperc van válaszolni"
        options={[10,15,20,30].map(n => ({ v:n, l:n + ' mp' }))} value={cfg.secs} onPick={v => setConfig(c => ({ ...c, secs: v }))} />
      <CfgRow label="Segítség" hint={cfg.help ? 'Két rossz választ elvesz — az első ingyenes, utána egy korty' : 'Nincs segítség'}
        options={[{ v:true, l:'Be' }, { v:false, l:'Ki' }]} value={cfg.help} onPick={v => setConfig(c => ({ ...c, help: v }))} />
    </CfgSheet>
  );
}

