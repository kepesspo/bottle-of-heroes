#!/usr/bin/env python3
# v10.492: Winter Wonderland — Hógolyó-csata minijáték (TV + telefon) + a valódi fogások alapétlapnak
import re, pathlib
P = pathlib.Path('app.src.html')
s = P.read_text(encoding='utf-8')
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, f'{n} != {cnt}: {old[:80]!r}'
    s = s.replace(old, new)

old_ver = re.search(r"const APP_VERSION = '([^']+)'", s).group(1)
assert old_ver == 'v10.491', old_ver
rep("const APP_VERSION = 'v10.491'", "const APP_VERSION = 'v10.492'")

# ── 1. a valódi menü az alapétlap ──
a = s.index("const WW_DEFAULT_MENU = {")
b = s.index("function wwParam(k)")
s = s[:a] + """const WW_DEFAULT_MENU = {
  title: 'Winter Wonderland',
  subtitle: 'DNR · The Winter Edition',
  food: [
    { title:'Előétel', items:[
      { name:'Christmas Cheese Tree', desc:'karácsonyfa alakú leveles tészta · leveles tésztás koszorú · sült camembert mártogatós · áfonyalekvár, dió, parmezán · friss rozmaring és méz', tag:'' } ] },
    { title:'Főétel', items:[
      { name:'Winter Pork Tenderloin', desc:'átsült sertésszűzérme · fehér szarvasgombás burgonyapüré · zöldborsmártás · mézes, kakukkfüves bébirépa', tag:'' } ] },
    { title:'Desszert', items:[
      { name:'Winter Wonderland Cheesecake', desc:'selymes fehércsokoládés sajttortakrém · vajas kekszalap · házi epres betét · fehércsokoládé-forgács · friss eper, menta és porcukor', tag:'' } ] },
  ],
  drinks: [
    { title:'Melegítők', items:[
      { name:'Forralt bor', desc:'fahéj, szegfűszeg, narancs', tag:'' },
      { name:'Hot Toddy', desc:'whisky, méz, citrom, fahéj', tag:'' } ] },
    { title:'Koktélok', items:[
      { name:'White Russian', desc:'vodka, kávélikőr, tejszín', tag:'' },
      { name:'Hóvirág Spritz', desc:'bodza, prosecco, szóda, menta', tag:'' } ] },
    { title:'Alkoholmentes', items:[
      { name:'Almás-fahéjas punch', desc:'meleg almalé, narancshéj', tag:'0%' },
      { name:'Forró csoki', desc:'mályvacukorral', tag:'0%' } ] },
  ],
};

""" + s[b:]
# a hosszabb összetevő-lista is beírható legyen
rep("""placeholder="Leírás (összetevők)" onChange={e => upItem(si, ii, { desc: e.target.value })} maxLength={90}""",
    """placeholder="Leírás (összetevők)" onChange={e => upItem(si, ii, { desc: e.target.value })} maxLength={180}""")

# ── 2. a játék komponensei a WinterScreen elé ──
block = pathlib.Path('patch_10_492_block.jsx').read_text(encoding='utf-8')
rep("function WinterScreen({ go, deepLink }) {", block + "\nfunction WinterScreen({ go, deepLink }) {")

# ikon a vezérlőhöz
rep("""full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', lock:'M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z',""",
    """full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', lock:'M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z',
    ball:'M12 3a9 9 0 100 18 9 9 0 000-18zM5 8c3 1 5 4 5 8M19 8c-3 1-5 4-5 8',""")

# ── 3. TV: a játék a tábla helyén ──
rep("function WinterBoard({ menu, loaded, onLock, onBack }) {",
    "function WinterBoard({ menu, loaded, onLock, onBack, game }) {\n  const sbOn = wwSbActive(game);")
rep("""      if (e.key === 'f' || e.key === 'F') toggleFs();
      else if (e.key === 'e' || e.key === 'E') setEdit(true);
    };
    addEventListener('keydown', on); return () => removeEventListener('keydown', on);
  }, [edit, toggleFs]);""",
    """      if (e.key === 'f' || e.key === 'F') toggleFs();
      else if (sbOn) return;
      else if (e.key === 'e' || e.key === 'E') setEdit(true);
      else if (e.key === 'g' || e.key === 'G') wwSbOpenLobby();
    };
    addEventListener('keydown', on); return () => removeEventListener('keydown', on);
  }, [edit, toggleFs, sbOn]);""")
rep("""      {/* fejléc: logó · cím · QR */}
      <div data-ww-head""", """      {sbOn && <WinterSnowballTV game={game} url={url} />}
      {/* fejléc: logó · cím · QR */}
      <div data-ww-head aria-hidden={sbOn || undefined}""")
rep("""alignItems:'center', gap:'2vw', padding: wide ? '3.2vh 3.4vw 1.2vh' : 'calc(env(safe-area-inset-top) + 24px) 5vw 2vh' }}>""",
    """alignItems:'center', gap:'2vw', padding: wide ? '3.2vh 3.4vw 1.2vh' : 'calc(env(safe-area-inset-top) + 24px) 5vw 2vh', visibility: sbOn ? 'hidden' : 'visible' }}>""")
rep("""      <div ref={bodyRef} data-ww-body style={{ flex:'1 1 0', minHeight:0,""",
    """      <div ref={bodyRef} data-ww-body style={{ visibility: sbOn ? 'hidden' : 'visible', flex:'1 1 0', minHeight:0,""")
rep("""      {menu.sample && (
        <div data-ww-sample""", """      {menu.sample && !sbOn && (
        <div data-ww-sample""")
rep("""          <button type="button" data-ww-edit onClick={() => setEdit(true)} style={ctl}>{wwIcon('edit', 18)}Szerkesztés</button>""",
    """          {!sbOn && <button type="button" data-ww-game onClick={wwSbOpenLobby} style={ctl}>{wwIcon('ball', 18)}Hógolyó-csata</button>}
          {!sbOn && <button type="button" data-ww-edit onClick={() => setEdit(true)} style={ctl}>{wwIcon('edit', 18)}Szerkesztés</button>}""")

# ── 4. telefon: étlap ↔ játék ──
rep("function WinterGuestMenu({ menu }) {", """// A vendég telefonja: étlap, és ha a TV-n hógolyó-csata indul, a játék (magától átvált rá).
function WinterGuest({ menu, game }) {
  const on = wwSbActive(game);
  const [view, setView] = React.useState(on ? 'game' : 'menu');
  const lastRun = React.useRef(on ? game.run : null);
  React.useEffect(() => {
    if (on && game.run !== lastRun.current) { lastRun.current = game.run; setView('game'); }
    if (!on) setView('menu');
  }, [on, game && game.run]);
  if (on && view === 'game') return <WinterSnowballPhone game={game} onMenu={() => setView('menu')} />;
  return <WinterGuestMenu menu={menu} onGame={on ? () => setView('game') : null} />;
}
function WinterGuestMenu({ menu, onGame }) {""")
rep("""          <div style={{ width:'70%', margin:'4px auto 0' }}>{wwDivider('100%', WW_GOLD)}</div>
        </div>
        <div style={{ position:'sticky'""", """          <div style={{ width:'70%', margin:'4px auto 0' }}>{wwDivider('100%', WW_GOLD)}</div>
        </div>
        {onGame && <button type="button" data-ww-sb-open onClick={onGame} style={{ width:'100%', marginTop:16, display:'flex', alignItems:'center', justifyContent:'center', gap:10, height:54, borderRadius:16, border:'none', background:WW_ICE, color:WW_NIGHT, fontFamily:WW_SERIF, fontWeight:700, fontSize:19, cursor:'pointer', boxShadow:'0 0 30px rgba(170,215,255,0.35)' }}>{wwIcon('ball', 20)}Hógolyó-csata — csatlakozz!</button>}
        <div style={{ position:'sticky'""")

# ── 5. WinterScreen: a játék-dokumentum + animációk ──
rep("""  const doc = useRevealDoc('winterMenu');
  const menu = React.useMemo(() => wwNorm(doc.v), [doc.v]);""",
    """  const doc = useRevealDoc('winterMenu');
  const menu = React.useMemo(() => wwNorm(doc.v), [doc.v]);
  const gdoc = useRevealDoc('winterGame');
  const game = gdoc.v || {};""")
rep("""      : (menu.guestKey && mParam === menu.guestKey) ? <WinterGuestMenu menu={menu} />""",
    """      : (menu.guestKey && mParam === menu.guestKey) ? <WinterGuest menu={menu} game={game} />""")
rep("""    body = <WinterBoard menu={menu} loaded={doc.loaded} onLock={lock} onBack={onBack} />;""",
    """    body = <WinterBoard menu={menu} loaded={doc.loaded} onLock={lock} onBack={onBack} game={game} />;""")
rep("""      <WinterSnow density={mParam ? 45 : 70} />
      {body}""", """      <style>{WW_SB_CSS}</style>
      <WinterSnow density={mParam ? 45 : 70} />
      {body}""")
rep("function WinterScreen({ go, deepLink }) {", """const WW_SB_CSS = '@keyframes wwSbFlyR{0%{transform:translate(0,0) scale(.6);opacity:0}12%{opacity:1}100%{transform:translate(46vw,-8vh) scale(1);opacity:.15}}'
  + '@keyframes wwSbFlyL{0%{transform:translate(0,0) scale(.6);opacity:0}12%{opacity:1}100%{transform:translate(-46vw,-8vh) scale(1);opacity:.15}}'
  + '@keyframes wwSbPop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.08);opacity:1}100%{transform:scale(1);opacity:1}}'
  + '@keyframes wwSbThrow{0%{transform:translateY(0) scale(1)}40%{transform:translateY(-46px) scale(.82)}100%{transform:translateY(0) scale(1)}}'
  + '@keyframes wwSbHint{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}';
function WinterScreen({ go, deepLink }) {""")

# a „nem érvényes" oldal címe is szavanként (v10.491)
rep("""<div style={{ fontFamily:WW_SCRIPT, fontSize:44, color:WW_FROST }}>Winter Wonderland</div>""",
    """<div style={{ fontFamily:WW_SCRIPT, fontSize:44, color:WW_FROST }}>{wwTitleWords('Winter Wonderland')}</div>""")
# a QR-kártya felirata változtatható (a lobbyban „Csatlakozz")
rep("function WinterQr({ url, big }) {", "function WinterQr({ url, big, label }) {")
rep("""<div style={{ fontFamily:WW_SCRIPT, fontSize:'3.4vh', lineHeight:1 }}>Étlap</div>""", """<div style={{ fontFamily:WW_SCRIPT, fontSize:'3.4vh', lineHeight:1 }}>{label || 'Étlap'}</div>""")
P.write_text(s, encoding='utf-8')
print('OK v10.492')
