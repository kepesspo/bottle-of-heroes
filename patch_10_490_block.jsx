// ── Winter Wonderland (v10.490) ───────────────────────────────────────────────────
// A DNR a tortán SAJÁT estéje: étlap + itallap a TV-re, QR-kóddal a vendégek telefonjára.
//   config/winterMenu = { title, subtitle, food:[{ title, items:[{ name, desc, tag }] }],
//                         drinks:[…ugyanígy], guestKey, at }
// ⚠️ A TV-nézet jelszavas (`WW_PASSWORD`), az eszköz megjegyzi (`boh_ww_ok` = a jelszó — ha a
// jelszó változik, újra kéri). A telefonos étlap (`?screen=winter&m=<guestKey>`) jelszó NÉLKÜL
// nyílik, csak olvasható — a QR-kód ezt viszi. A `guestKey`-t az első TV-megnyitás pótolja.
// ⚠️ A stílus FIX (nem témafüggő): a TV-n a téli éjszaka a látvány maga.
// ⚠️ A TV-n NINCS görgetés: a két oszlop betűmérete (`--k`) addig zsugorodik, amíg a
// leghosszabb lap is kifér (`useWinterFit`). Telefonon / álló kijelzőn görget.
const WW_PASSWORD = '2027.03';
const WW_LOGO = 'assets/dnr_winter_mark.png';
const WW_NIGHT = '#0A1830';
const WW_ICE = '#CFE9FF';
const WW_FROST = '#F4FAFF';
const WW_SILVER = '#AFC3DA';
const WW_GOLD = '#E9CD86';
const WW_SCRIPT = "'WW Script', 'Snell Roundhand', 'Brush Script MT', cursive";
const WW_SERIF = "'WW Serif', 'Cormorant Garamond', Georgia, 'Times New Roman', serif";
const WW_BG = 'radial-gradient(ellipse 85% 60% at 50% -12%, rgba(130,180,255,0.34), transparent 62%), '
  + 'radial-gradient(ellipse 55% 45% at 100% 105%, rgba(160,130,255,0.16), transparent 62%), '
  + 'radial-gradient(ellipse 50% 40% at 0% 100%, rgba(120,210,255,0.12), transparent 62%), '
  + 'linear-gradient(180deg, #0D1F40 0%, #0A1830 55%, #06101F 100%)';
const WW_GLASS = { background:'linear-gradient(160deg, rgba(255,255,255,0.10), rgba(255,255,255,0.03))', border:'1px solid rgba(207,233,255,0.22)', boxShadow:'0 20px 60px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.12)', backdropFilter:'blur(6px)', WebkitBackdropFilter:'blur(6px)' };

// Mintatartalom: amíg a szervezők nem mentenek, ez látszik (a szerkesztő is ebből indul).
const WW_DEFAULT_MENU = {
  title: 'Winter Wonderland',
  subtitle: 'DNR a tortán',
  food: [
    { title:'Előétel', items:[
      { name:'Sütőtökkrémleves', desc:'pirított tökmag, fenyőmézes tejszín', tag:'' },
      { name:'Hópehely bruschetta', desc:'kecskesajt, sült cékla, dió', tag:'vega' } ] },
    { title:'Főétel', items:[
      { name:'Vörösboros marhapofa', desc:'vajas gyökérpüré, karamellizált hagyma', tag:'' },
      { name:'Erdei gombás rizottó', desc:'parmezán, kakukkfű, szarvasgomba-olaj', tag:'vega' } ] },
    { title:'Desszert', items:[
      { name:'Hógolyó', desc:'fehércsokoládé-mousse, kókusz, áfonya', tag:'' },
      { name:'Fahéjas almás rétes', desc:'vaníliasodó, porcukor-hó', tag:'' } ] },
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

function wwParam(k) { try { return new URLSearchParams(location.search).get(k) || ''; } catch(e) { return ''; } }
function wwMenuUrl(key) { return key ? revealBaseUrl() + '?screen=winter&m=' + key : ''; }
function wwCleanSecs(a) {
  return (Array.isArray(a) ? a : []).filter(Boolean).map(s => ({
    title: String(s.title || '').trim(),
    items: (Array.isArray(s.items) ? s.items : []).filter(Boolean)
      .map(it => ({ name: String(it.name || '').trim(), desc: String(it.desc || '').trim(), tag: String(it.tag || '').trim() }))
      .filter(it => it.name),
  })).filter(s => s.title || s.items.length);
}
// A mentett dokumentum → megjeleníthető étlap. Hiányzó lista = a minta (sample).
function wwNorm(doc) {
  const d = doc || {};
  const sample = !Array.isArray(d.food) && !Array.isArray(d.drinks);
  return {
    title: String(d.title || '').trim() || WW_DEFAULT_MENU.title,
    subtitle: typeof d.subtitle === 'string' ? d.subtitle.trim() : WW_DEFAULT_MENU.subtitle,
    food: Array.isArray(d.food) ? wwCleanSecs(d.food) : WW_DEFAULT_MENU.food,
    drinks: Array.isArray(d.drinks) ? wwCleanSecs(d.drinks) : WW_DEFAULT_MENU.drinks,
    guestKey: d.guestKey || '',
    sample,
  };
}

// Vonalas ikonok (a szerkesztő és a TV-vezérlők) — függvény, nem komponens (v10.335)
function wwIcon(name, size) {
  const P = {
    up:'M6 15l6-6 6 6', down:'M6 9l6 6 6-6', back:'M15 5l-7 7 7 7', plus:'M12 5v14M5 12h14', close:'M6 6l12 12M18 6L6 18',
    trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', edit:'M4 20h4L19 9l-4-4L4 16v4z',
    full:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', lock:'M7 11V8a5 5 0 0110 0v3M5 11h14v10H5z',
  };
  return <svg width={size || 20} height={size || 20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display:'block', flexShrink:0 }}><path d={P[name]} /></svg>;
}
// Hópehely-dísz (SVG) — a fejléc és az oszlopok elválasztója
function wwFlake(size, color, op) {
  const arms = [0, 60, 120].map(a => {
    const r = a * Math.PI / 180, c = Math.cos(r) * 10, s = Math.sin(r) * 10;
    return <line key={a} x1={12 - c} y1={12 - s} x2={12 + c} y2={12 + s} />;
  });
  const ticks = [0, 60, 120, 180, 240, 300].map(a => <path key={a} d="M12 5.5l-2-2M12 5.5l2-2" transform={`rotate(${a} 12 12)`} />);
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color || WW_ICE} strokeWidth="1.3" strokeLinecap="round" aria-hidden="true" style={{ display:'block', opacity: op == null ? 1 : op, flexShrink:0 }}>{arms}{ticks}</svg>;
}
function wwDivider(w, color) {
  return (
    <div aria-hidden="true" style={{ display:'flex', alignItems:'center', gap:'0.6em', width:w || '100%', justifyContent:'center' }}>
      <span style={{ flex:1, height:1, background:`linear-gradient(90deg, transparent, ${color || WW_SILVER})`, opacity:0.7 }} />
      {wwFlake('1.1em', color || WW_ICE, 0.9)}
      <span style={{ flex:1, height:1, background:`linear-gradient(270deg, transparent, ${color || WW_SILVER})`, opacity:0.7 }} />
    </div>
  );
}

// Havazás — canvas, modul-szintű (a törzsben minden render újraindítaná — v10.335).
// `density`: pehely / megapixel. Csökkentett mozgásnál egyszer rajzol, nem animál.
function WinterSnow({ density }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const reduce = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch(e) { return false; } })();
    let W = 0, H = 0, dpr = 1, raf = 0, dead = false, P = [];
    const mk = (y) => {
      const z = Math.random();   // mélység: a közeli pehely nagyobb, gyorsabb, élesebb
      return { x: Math.random() * W, y: y == null ? Math.random() * H : y, r: (0.8 + z * 2.6) * dpr, vy: (0.25 + z * 0.9) * dpr,
        ph: Math.random() * 6.28, sw: 0.3 + Math.random() * 0.9, a: 0.35 + z * 0.55 };
    };
    const fit = () => {
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      W = cv.width = Math.round(cv.clientWidth * dpr); H = cv.height = Math.round(cv.clientHeight * dpr);
      const n = Math.round((W * H) / (dpr * dpr) / 1e6 * (density || 70));
      P = []; for (let i = 0; i < Math.min(n, 260); i++) P.push(mk());
    };
    const draw = (t) => {
      ctx.clearRect(0, 0, W, H);
      for (const f of P) {
        ctx.globalAlpha = f.a; ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(f.x + Math.sin(t / 1600 + f.ph) * f.sw * 6 * dpr, f.y, f.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const tick = (t) => {
      if (dead) return;
      if (document.visibilityState === 'visible') {
        for (const f of P) { f.y += f.vy; if (f.y - f.r > H) Object.assign(f, mk(-f.r * 2)); }
        draw(t);
      }
      raf = requestAnimationFrame(tick);
    };
    fit(); addEventListener('resize', fit);
    if (reduce) draw(0); else raf = requestAnimationFrame(tick);
    return () => { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', fit); };
  }, [density]);
  return <canvas ref={ref} data-ww-snow aria-hidden="true" style={{ position:'absolute', inset:0, width:'100%', height:'100%', pointerEvents:'none', zIndex:0 }} />;
}

// Egy tétel — a TV és a telefon UGYANEZT rajzolja (csak a léptéket kapja: `u` = egy egység CSS-ben)
function WinterItem({ it, u }) {
  return (
    <div data-ww-item style={{ breakInside:'avoid', marginBottom:`calc(${u} * 0.9)` }}>
      <div style={{ display:'flex', alignItems:'baseline', gap:`calc(${u} * 0.6)`, flexWrap:'wrap' }}>
        <span data-ww-itemname style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:`calc(${u} * 1.55)`, lineHeight:1.12, color:WW_FROST, letterSpacing:'0.01em' }}>{it.name}</span>
        {it.tag ? <span data-ww-itemtag style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:`calc(${u} * 0.78)`, lineHeight:1, color:WW_NIGHT, background:WW_ICE, borderRadius:999, padding:`calc(${u} * 0.22) calc(${u} * 0.55)`, letterSpacing:'0.06em', textTransform:'uppercase', alignSelf:'center' }}>{it.tag}</span> : null}
      </div>
      {it.desc ? <div data-ww-itemdesc style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontWeight:500, fontSize:`calc(${u} * 1.08)`, lineHeight:1.25, color:WW_SILVER, marginTop:`calc(${u} * 0.15)` }}>{it.desc}</div> : null}
    </div>
  );
}
function WinterSection({ s, u }) {
  return (
    <div data-ww-section style={{ marginBottom:`calc(${u} * 1.2)` }}>
      {s.title ? (
        <div data-ww-sectitle style={{ breakInside:'avoid', breakAfter:'avoid', display:'flex', alignItems:'center', gap:`calc(${u} * 0.7)`, marginBottom:`calc(${u} * 0.7)` }}>
          <span style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:`calc(${u} * 0.95)`, letterSpacing:'0.32em', textTransform:'uppercase', color:WW_GOLD, whiteSpace:'nowrap' }}>{s.title}</span>
          <span aria-hidden="true" style={{ flex:1, height:1, background:`linear-gradient(90deg, ${WW_GOLD}, transparent)`, opacity:0.55 }} />
        </div>
      ) : null}
      {s.items.map((it, i) => <WinterItem key={i} it={it} u={u} />)}
    </div>
  );
}
function WinterMenuCol({ label, secs, u, attr, cols }) {
  return (
    <div {...{ [attr]: '' }} style={{ display:'flex', flexDirection:'column' }}>
      <div style={{ textAlign:'center', marginBottom:`calc(${u} * 0.9)` }}>
        <div style={{ fontFamily:WW_SCRIPT, fontSize:`calc(${u} * 3.2)`, lineHeight:1.05, color:WW_FROST, textShadow:'0 0 18px rgba(170,215,255,0.45)' }}>{label}</div>
        <div style={{ marginTop:`calc(${u} * 0.35)`, padding:`0 calc(${u} * 2)` }}>{wwDivider('100%')}</div>
      </div>
      {secs.length ? <div data-ww-cols={cols || 1} style={{ columnCount: cols || 1, columnGap:`calc(${u} * 2.4)` }}>{secs.map((s, i) => <WinterSection key={i} s={s} u={u} />)}</div>
        : <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:`calc(${u} * 1.1)`, color:WW_SILVER, textAlign:'center' }}>Hamarosan…</div>}
    </div>
  );
}

// A TV két lapja: a `--k` szorzó addig zsugorodik, amíg mindkét lap kifér (és nő, ha van hely).
// ⚠️ Ha egy hasábban a betű a `WW_TWO_COL_BELOW` alá menne, a lapok KÉT hasábra váltanak
// (`cols`), és a szorzó újraindul — különben egy hosszú itallap vagy olvashatatlanul apró
// lenne, vagy (a minimumon) az alja levágódna. Vissza egy hasábra csak bő hely mellett
// (`worst > 2.15` — egy hasábban ~kétszer olyan magas), hogy ne billegjen.
const WW_TWO_COL_BELOW = 0.68;
function useWinterFit(ref, deps) {
  const [k, setK] = React.useState(1);
  const [cols, setCols] = React.useState(1);
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    const on = () => setTick(t => t + 1);
    addEventListener('resize', on);
    let ro = null; try { if (window.ResizeObserver && ref.current) { ro = new ResizeObserver(on); ro.observe(ref.current); } } catch(e) {}
    try { document.fonts && document.fonts.ready.then(on); } catch(e) {}
    return () => { removeEventListener('resize', on); try { ro && ro.disconnect(); } catch(e) {} };
  }, []);
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    let worst = Infinity;
    el.querySelectorAll('[data-ww-fitbox]').forEach(box => {
      const inner = box.firstElementChild; if (!inner) return;
      const need = inner.scrollHeight, avail = box.clientHeight;
      if (need > 0 && avail > 0) worst = Math.min(worst, avail / need);
    });
    if (!isFinite(worst)) return;
    if (cols === 2 && worst > 2.15) { setCols(1); return; }
    let nk = k;
    if (worst < 1) nk = k * worst * 0.97;
    else if (worst > 1.12 && k < 1) nk = Math.min(1, k * worst * 0.97);
    if (nk < WW_TWO_COL_BELOW && cols === 1) { setCols(2); setK(1); return; }
    nk = Math.max(0.36, Math.min(1, nk));
    if (Math.abs(nk - k) > 0.008) setK(nk);
  }, deps.concat([k, cols, tick]));
  return { k, cols };
}

function WinterQr({ url, big }) {
  const src = React.useMemo(() => { try { return url && window.makeQRDataURL ? window.makeQRDataURL(url, 360) : ''; } catch(e) { return ''; } }, [url]);
  if (!src) return null;
  return (
    <div data-ww-qr style={{ display:'flex', alignItems:'center', gap:'1.6vh', padding:'1.3vh 1.6vh 1.3vh 1.3vh', borderRadius:'2vh', background:'rgba(244,250,255,0.96)', boxShadow:'0 0 0 1px rgba(255,255,255,0.6), 0 14px 40px rgba(0,0,0,0.35), 0 0 40px rgba(170,215,255,0.25)' }}>
      <img data-ww-qrimg src={src} alt="QR-kód az étlaphoz" style={{ width: big ? '17vh' : '14vh', height:'auto', display:'block', borderRadius:'0.8vh' }} />
      <div style={{ color:WW_NIGHT, maxWidth:'15vh' }}>
        <div style={{ fontFamily:WW_SCRIPT, fontSize:'3.4vh', lineHeight:1 }}>Étlap</div>
        <div style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:'1.85vh', lineHeight:1.2, marginTop:'0.6vh' }}>a telefonodon</div>
        <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontWeight:500, fontSize:'1.55vh', lineHeight:1.25, marginTop:'0.6vh', color:'#3C5478' }}>Olvasd be a kamerával!</div>
      </div>
    </div>
  );
}

// ── Jelszó-kapu — TV-barát billentyűzet (számok + pont), a fizikai billentyűzet is megy ──
function WinterGate({ onOk, onBack }) {
  const [v, setV] = React.useState('');
  const [bad, setBad] = React.useState(false);
  const check = React.useCallback((val) => {
    if (val === WW_PASSWORD) { try { localStorage.setItem('boh_ww_ok', WW_PASSWORD); } catch(e) {} onOk(); return; }
    setBad(true); setTimeout(() => { setBad(false); vRef.current = ''; setV(''); }, 650);
  }, [onOk]);
  const vRef = React.useRef('');
  const press = React.useCallback((key) => {
    setBad(false);
    const prev = vRef.current;
    const nv = key === 'back' ? prev.slice(0, -1) : prev.length >= 12 ? prev : prev + key;
    vRef.current = nv; setV(nv);
    // az utolsó jegy után magától ellenőriz (a hossz a pöttyökből úgyis látszik)
    if (key !== 'back' && nv.length === WW_PASSWORD.length) setTimeout(() => check(nv), 160);
  }, [check]);
  React.useEffect(() => {
    const on = (e) => {
      const tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA') return;
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); press(e.key); }
      else if (e.key === '.' || e.key === ',' || e.key === 'Decimal') { e.preventDefault(); press('.'); }
      else if (e.key === 'Backspace') { e.preventDefault(); press('back'); }
      else if (e.key === 'Enter' && v) { e.preventDefault(); check(v); }
    };
    addEventListener('keydown', on); return () => removeEventListener('keydown', on);
  }, [press, check, v]);
  const keys = ['1','2','3','4','5','6','7','8','9','.','0','back'];
  const kb = { height:'min(8.4vh, 15vw)', borderRadius:'1.6vh', border:'1px solid rgba(207,233,255,0.28)', background:'rgba(255,255,255,0.08)', color:WW_FROST, fontFamily:WW_SERIF, fontWeight:700, fontSize:'min(4.2vh, 7vw)', cursor:'pointer', display:'grid', placeItems:'center' };
  return (
    <div data-ww-gate style={{ position:'relative', zIndex:1, height:'100%', display:'flex', alignItems:'center', justifyContent:'center', padding:'3vh 4vw', boxSizing:'border-box' }}>
      {onBack && <button type="button" data-ww-back onClick={onBack} style={{ position:'absolute', top:'calc(env(safe-area-inset-top) + 2vh)', left:'2vw', display:'flex', alignItems:'center', gap:6, height:44, padding:'0 14px', borderRadius:22, border:'1px solid rgba(207,233,255,0.25)', background:'rgba(255,255,255,0.06)', color:WW_ICE, fontFamily:WW_SERIF, fontWeight:700, fontSize:17, cursor:'pointer' }}>{wwIcon('back', 18)}DNR</button>}
      <div style={{ ...WW_GLASS, width:'min(92vw, 62vh)', borderRadius:'3.2vh', padding:'4vh 4vh 3.6vh', boxSizing:'border-box', display:'flex', flexDirection:'column', alignItems:'center', gap:'1.8vh' }}>
        <img src={WW_LOGO} alt="" style={{ width:'min(15vh, 26vw)', height:'auto', filter:'drop-shadow(0 8px 24px rgba(120,180,255,0.35))' }} />
        <div style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:'min(1.8vh, 3.4vw)', letterSpacing:'0.42em', color:WW_GOLD, textTransform:'uppercase', marginTop:'0.4vh' }}>DNR a tortán</div>
        <div style={{ fontFamily:WW_SCRIPT, fontSize:'min(7.2vh, 12.5vw)', lineHeight:1, color:WW_FROST, textShadow:'0 0 24px rgba(170,215,255,0.5)', textAlign:'center' }}>Winter Wonderland</div>
        <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:'min(2.3vh, 4.4vw)', color:WW_SILVER }}>Add meg a jelszót</div>
        <div data-ww-pwbox aria-live="polite" style={{ width:'100%', height:'min(7.6vh, 13vw)', borderRadius:'1.6vh', border:`1px solid ${bad ? 'rgba(255,140,150,0.9)' : 'rgba(207,233,255,0.35)'}`, background:'rgba(4,12,28,0.45)', display:'flex', alignItems:'center', justifyContent:'center', gap:'1.1vh', animation: bad ? 'shakeLose .45s' : 'none' }}>
          {v ? v.split('').map((c, i) => <span key={i} style={{ width:'1.5vh', height:'1.5vh', minWidth:9, minHeight:9, borderRadius:'50%', background:WW_FROST, boxShadow:'0 0 10px rgba(207,233,255,0.8)' }} />)
            : <span style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:'min(2.2vh, 4vw)', color:'rgba(175,195,218,0.6)' }}>• • • • • • •</span>}
        </div>
        <div data-ww-gate-err style={{ minHeight:'2.4vh', fontFamily:WW_SERIF, fontWeight:700, fontSize:'min(2.1vh, 4vw)', color:'#FFB3BC' }}>{bad ? 'Hibás jelszó' : ''}</div>
        <div style={{ width:'100%', display:'grid', gridTemplateColumns:'repeat(3, 1fr)', gap:'1.2vh' }}>
          {keys.map(k => (
            <button key={k} type="button" data-ww-key={k} aria-label={k === 'back' ? 'Törlés' : k === '.' ? 'Pont' : k} onClick={() => press(k)} style={kb}>
              {k === 'back' ? wwIcon('back', 26) : k}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── TV-nézet ────────────────────────────────────────────────────────────────────────
function WinterBoard({ menu, loaded, onLock, onBack }) {
  const [edit, setEdit] = React.useState(false);
  const [active, setActive] = React.useState(true);   // vezérlők láthatók-e (mozgás után 3,5 mp)
  const [vw, setVw] = React.useState(() => ({ w: innerWidth, h: innerHeight }));
  const bodyRef = React.useRef(null);
  const idleRef = React.useRef(null);
  const wide = vw.w >= vw.h * 1.05;
  // a vendég-link kulcsa: az első megnyitás pótolja (a meglévőt soha nem írja felül)
  React.useEffect(() => {
    if (!loaded || menu.guestKey) return;
    const db = revealDb(); if (!db) return;
    db.collection('config').doc('winterMenu').set({ guestKey: revealKeyGen() }, { merge:true }).catch(() => {});
  }, [loaded, menu.guestKey]);
  React.useEffect(() => {
    const on = () => setVw({ w: innerWidth, h: innerHeight });
    addEventListener('resize', on); return () => removeEventListener('resize', on);
  }, []);
  const poke = React.useCallback(() => {
    setActive(true); clearTimeout(idleRef.current);
    idleRef.current = setTimeout(() => setActive(false), 3500);
  }, []);
  React.useEffect(() => {
    poke();
    const on = () => poke();
    addEventListener('mousemove', on); addEventListener('touchstart', on); addEventListener('keydown', on);
    return () => { clearTimeout(idleRef.current); removeEventListener('mousemove', on); removeEventListener('touchstart', on); removeEventListener('keydown', on); };
  }, [poke]);
  // a TV ne aludjon el (Wake Lock), és látható maradjon visszatéréskor is
  React.useEffect(() => {
    let lock = null, dead = false;
    const req = () => { try { if (navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(l => { if (dead) l.release(); else lock = l; }).catch(() => {}); } catch(e) {} };
    req(); document.addEventListener('visibilitychange', req);
    return () => { dead = true; document.removeEventListener('visibilitychange', req); try { lock && lock.release(); } catch(e) {} };
  }, []);
  const toggleFs = React.useCallback(() => {
    try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); } catch(e) {}
  }, []);
  React.useEffect(() => {
    if (edit) return;
    const on = (e) => {
      const tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'TEXTAREA') return;
      if (e.key === 'f' || e.key === 'F') toggleFs();
      else if (e.key === 'e' || e.key === 'E') setEdit(true);
    };
    addEventListener('keydown', on); return () => removeEventListener('keydown', on);
  }, [edit, toggleFs]);
  const { k, cols } = useWinterFit(bodyRef, [menu, wide, vw.w, vw.h]);
  const url = wwMenuUrl(menu.guestKey);
  // egy egység: 16:9 TV-n a magasságból, de túl keskeny kijelzőn a szélesség is korlátoz
  const u = wide ? `calc(var(--k) * min(2.35vh, 1.32vw))` : `calc(var(--k) * min(2.6vh, 4.2vw))`;
  const ctl = { display:'flex', alignItems:'center', gap:8, height:46, padding:'0 16px', borderRadius:23, border:'1px solid rgba(207,233,255,0.28)', background:'rgba(8,20,42,0.72)', color:WW_FROST, fontFamily:WW_SERIF, fontWeight:700, fontSize:18, cursor:'pointer', backdropFilter:'blur(6px)', WebkitBackdropFilter:'blur(6px)' };
  return (
    <div data-ww-board data-ww-wide={wide ? '1' : '0'} style={{ position:'relative', zIndex:1, height:'100%', display:'flex', flexDirection:'column', cursor: active || edit ? 'default' : 'none', '--k': k }}>
      {/* fejléc: logó · cím · QR */}
      <div data-ww-head style={{ flex:'0 0 auto', display:'grid', gridTemplateColumns: wide ? '1fr auto 1fr' : '1fr', alignItems:'center', gap:'2vw', padding: wide ? '3.2vh 3.4vw 1.2vh' : 'calc(env(safe-area-inset-top) + 24px) 5vw 2vh' }}>
        {wide && (
          <div style={{ display:'flex', alignItems:'center' }}>
            <span style={{ width:'17vh', height:'17vh', borderRadius:'50%', display:'grid', placeItems:'center', background:'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.18), rgba(255,255,255,0.03) 70%)', border:'1px solid rgba(207,233,255,0.25)', boxShadow:'0 0 50px rgba(150,200,255,0.18)' }}>
              <img src={WW_LOGO} alt="" style={{ width:'13.5vh', height:'auto' }} />
            </span>
          </div>
        )}
        <div style={{ textAlign:'center' }}>
          {menu.subtitle ? <div data-ww-subtitle style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize: wide ? '2.1vh' : 'min(2.2vh, 3.6vw)', letterSpacing:'0.5em', paddingLeft:'0.5em', textTransform:'uppercase', color:WW_GOLD }}>{menu.subtitle}</div> : null}
          <div data-ww-title style={{ fontFamily:WW_SCRIPT, fontSize: wide ? '11.5vh' : 'min(9vh, 14vw)', lineHeight:1.02, color:WW_FROST, textShadow:'0 0 30px rgba(170,215,255,0.55), 0 0 2px rgba(255,255,255,0.8)', whiteSpace: wide ? 'nowrap' : 'normal' }}>{menu.title}</div>
          <div style={{ width: wide ? '34vw' : '70vw', margin:'0.4vh auto 0' }}>{wwDivider('100%', WW_GOLD)}</div>
        </div>
        {wide && <div style={{ display:'flex', justifyContent:'flex-end' }}>{url ? <WinterQr url={url} /> : null}</div>}
      </div>
      {/* a két lap */}
      <div ref={bodyRef} data-ww-body style={{ flex:'1 1 0', minHeight:0, display:'grid', gridTemplateColumns: wide ? '1fr 1fr' : '1fr', gap: wide ? '2.6vw' : '3vh', padding: wide ? '1.4vh 3.4vw 3.4vh' : '1vh 5vw calc(env(safe-area-inset-bottom) + 80px)', overflowY: wide ? 'hidden' : 'auto' }}>
        {[['Étlap', menu.food, 'data-ww-food'], ['Itallap', menu.drinks, 'data-ww-drinks']].map(([label, secs, attr]) => (
          <div key={attr} data-ww-fitbox={wide ? '' : undefined} style={{ ...WW_GLASS, borderRadius:'2.6vh', padding: wide ? '2.6vh 2.4vw 1.2vh' : '3vh 5vw 2vh', minHeight:0, overflow: wide ? 'hidden' : 'visible' }}>
            <WinterMenuCol label={label} secs={secs} u={u} attr={attr} cols={wide ? cols : 1} />
          </div>
        ))}
        {!wide && url ? <div style={{ display:'flex', justifyContent:'center' }}><WinterQr url={url} big /></div> : null}
      </div>
      {menu.sample && (
        <div data-ww-sample style={{ position:'absolute', left:'50%', bottom:'0.8vh', transform:'translateX(-50%)', fontFamily:WW_SERIF, fontStyle:'italic', fontSize:'1.5vh', color:'rgba(207,233,255,0.55)', whiteSpace:'nowrap', opacity: active ? 1 : 0, transition:'opacity .4s' }}>Mintatartalom — a Szerkesztés gombbal (vagy az E betűvel) írhatjátok át</div>
      )}
      {/* vezérlők: csak mozgás után látszanak */}
      {/* alul: a fejlécben a QR-kód áll, oda nem lóghatnak rá */}
      <div data-ww-controls style={{ position:'absolute', bottom:'calc(env(safe-area-inset-bottom) + 12px)', right:14, left:14, display:'flex', justifyContent:'space-between', gap:10, opacity: active && !edit ? 1 : 0, pointerEvents: active && !edit ? 'auto' : 'none', transition:'opacity .4s', zIndex:5 }}>
        <div>{onBack && <button type="button" data-ww-back onClick={onBack} style={ctl}>{wwIcon('back', 18)}DNR</button>}</div>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap', justifyContent:'flex-end' }}>
          <button type="button" data-ww-edit onClick={() => setEdit(true)} style={ctl}>{wwIcon('edit', 18)}Szerkesztés</button>
          <button type="button" data-ww-fs onClick={toggleFs} style={ctl}>{wwIcon('full', 18)}Teljes képernyő</button>
          <button type="button" data-ww-lock onClick={onLock} aria-label="Kilépés" style={ctl}>{wwIcon('lock', 18)}</button>
        </div>
      </div>
      {edit && <WinterEditor menu={menu} onClose={() => setEdit(false)} />}
    </div>
  );
}

// ── Szerkesztő (a TV-n vagy laptopon, a jelszó mögött) ──────────────────────────────────
let _wwKeySeq = 0;
function wwWithKeys(secs) { return secs.map(s => ({ _k: ++_wwKeySeq, title: s.title, items: s.items.map(it => ({ _k: ++_wwKeySeq, ...it })) })); }
function WinterEditor({ menu, onClose }) {
  const [title, setTitle] = React.useState(menu.title);
  const [subtitle, setSubtitle] = React.useState(menu.subtitle);
  const [lists, setLists] = React.useState(() => ({ food: wwWithKeys(menu.food), drinks: wwWithKeys(menu.drinks) }));
  const [tab, setTab] = React.useState('food');
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState('');
  const secs = lists[tab];
  const setSecs = (fn) => setLists(L => ({ ...L, [tab]: fn(L[tab]) }));
  const move = (arr, i, d) => { const j = i + d; if (j < 0 || j >= arr.length) return arr; const a = arr.slice(); [a[i], a[j]] = [a[j], a[i]]; return a; };
  const upSec = (si, patch) => setSecs(S => S.map((s, i) => i === si ? { ...s, ...patch } : s));
  const upItem = (si, ii, patch) => upSec(si, { items: secs[si].items.map((it, j) => j === ii ? { ...it, ...patch } : it) });
  const strip = (S) => wwCleanSecs(S.map(s => ({ title: s.title, items: s.items.map(it => ({ name: it.name, desc: it.desc, tag: it.tag })) })));
  const save = () => {
    const db = revealDb(); if (!db) { setErr('Nincs kapcsolat'); return; }
    setBusy(true); setErr('');
    db.collection('config').doc('winterMenu').set({ title: title.trim() || WW_DEFAULT_MENU.title, subtitle: subtitle.trim(), food: strip(lists.food), drinks: strip(lists.drinks), at: Date.now() }, { merge:true })
      .then(() => { setBusy(false); onClose(); })
      .catch(e => { setBusy(false); setErr('Nem sikerült menteni' + (e && e.code ? ' (' + e.code + ')' : '')); });
  };
  const inp = { width:'100%', boxSizing:'border-box', height:44, borderRadius:12, border:'1px solid rgba(207,233,255,0.28)', background:'rgba(4,12,28,0.55)', color:WW_FROST, fontFamily:WW_SERIF, fontWeight:600, fontSize:18, padding:'0 12px', outline:'none' };
  const sbtn = { width:40, height:40, flexShrink:0, borderRadius:10, border:'1px solid rgba(207,233,255,0.22)', background:'rgba(255,255,255,0.06)', color:WW_ICE, display:'grid', placeItems:'center', cursor:'pointer' };
  const lbl = { fontFamily:WW_SERIF, fontWeight:700, fontSize:13, letterSpacing:'0.2em', textTransform:'uppercase', color:WW_GOLD, marginBottom:6 };
  return (
    <div data-ww-editor style={{ position:'absolute', inset:0, zIndex:20, background:'rgba(5,12,26,0.86)', backdropFilter:'blur(8px)', WebkitBackdropFilter:'blur(8px)', display:'flex', flexDirection:'column', cursor:'default' }}>
      <div style={{ flex:'0 0 auto', display:'flex', alignItems:'center', gap:12, padding:'calc(env(safe-area-inset-top) + 14px) 20px 12px', borderBottom:'1px solid rgba(207,233,255,0.15)' }}>
        <div style={{ flex:1, fontFamily:WW_SCRIPT, fontSize:38, color:WW_FROST, lineHeight:1 }}>Étlap szerkesztése</div>
        <button type="button" data-ww-cancel onClick={onClose} style={{ ...sbtn, width:'auto', padding:'0 16px', height:44, fontFamily:WW_SERIF, fontWeight:700, fontSize:17 }}>Mégse</button>
        <button type="button" data-ww-save disabled={busy} onClick={save} style={{ height:44, padding:'0 22px', borderRadius:12, border:'none', background:WW_ICE, color:WW_NIGHT, fontFamily:WW_SERIF, fontWeight:700, fontSize:18, cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.6 : 1 }}>{busy ? 'Mentés…' : 'Mentés'}</button>
      </div>
      {err && <div data-ww-saveerr style={{ padding:'8px 20px', color:'#FFB3BC', fontFamily:WW_SERIF, fontWeight:700, fontSize:16 }}>{err}</div>}
      <div style={{ flex:1, minHeight:0, overflowY:'auto', WebkitOverflowScrolling:'touch' }}>
        <div style={{ maxWidth:980, margin:'0 auto', padding:'18px 20px calc(env(safe-area-inset-bottom) + 40px)', display:'flex', flexDirection:'column', gap:16 }}>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(260px, 1fr))', gap:12 }}>
            <div><div style={lbl}>Cím</div><input data-ww-ed-title value={title} onChange={e => setTitle(e.target.value)} maxLength={40} style={inp} /></div>
            <div><div style={lbl}>Felirat a cím fölött</div><input data-ww-ed-subtitle value={subtitle} onChange={e => setSubtitle(e.target.value)} maxLength={40} style={inp} /></div>
          </div>
          <div style={{ display:'flex', gap:8 }}>
            {[['food', 'Étlap'], ['drinks', 'Itallap']].map(([id, l]) => (
              <button key={id} type="button" data-ww-edtab={id} aria-pressed={tab === id} onClick={() => setTab(id)} style={{ flex:1, height:48, borderRadius:14, border:`1px solid ${tab === id ? WW_ICE : 'rgba(207,233,255,0.22)'}`, background: tab === id ? 'rgba(207,233,255,0.16)' : 'transparent', color:WW_FROST, fontFamily:WW_SCRIPT, fontSize:30, cursor:'pointer' }}>{l}</button>
            ))}
          </div>
          {secs.map((s, si) => (
            <div key={s._k} data-ww-ed-sec style={{ ...WW_GLASS, borderRadius:18, padding:14, display:'flex', flexDirection:'column', gap:10 }}>
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                <input data-ww-sec-title value={s.title} placeholder="Szekció (pl. Főétel)" onChange={e => upSec(si, { title: e.target.value })} maxLength={30} style={{ ...inp, fontWeight:700, color:WW_GOLD }} />
                <button type="button" aria-label="Szekció fel" onClick={() => setSecs(S => move(S, si, -1))} style={sbtn}>{wwIcon('up')}</button>
                <button type="button" aria-label="Szekció le" onClick={() => setSecs(S => move(S, si, 1))} style={sbtn}>{wwIcon('down')}</button>
                <button type="button" data-ww-del-sec aria-label="Szekció törlése" onClick={() => setSecs(S => S.filter((_, i) => i !== si))} style={{ ...sbtn, color:'#FFB3BC' }}>{wwIcon('trash')}</button>
              </div>
              {s.items.map((it, ii) => (
                <div key={it._k} data-ww-ed-item style={{ display:'flex', gap:8, alignItems:'flex-start', paddingLeft:10, borderLeft:'2px solid rgba(233,205,134,0.35)' }}>
                  <div style={{ flex:1, minWidth:0, display:'grid', gridTemplateColumns:'minmax(0, 1fr) 110px', gap:8 }}>
                    <input data-ww-item-name value={it.name} placeholder="Név" onChange={e => upItem(si, ii, { name: e.target.value })} maxLength={50} style={inp} />
                    <input data-ww-item-tag value={it.tag} placeholder="Címke" onChange={e => upItem(si, ii, { tag: e.target.value })} maxLength={12} style={{ ...inp, fontSize:15 }} />
                    <input data-ww-item-desc value={it.desc} placeholder="Leírás (összetevők)" onChange={e => upItem(si, ii, { desc: e.target.value })} maxLength={90} style={{ ...inp, gridColumn:'1 / -1', fontStyle:'italic', fontWeight:500, color:WW_SILVER }} />
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                    <button type="button" aria-label="Tétel fel" onClick={() => upSec(si, { items: move(s.items, ii, -1) })} style={sbtn}>{wwIcon('up')}</button>
                    <button type="button" aria-label="Tétel le" onClick={() => upSec(si, { items: move(s.items, ii, 1) })} style={sbtn}>{wwIcon('down')}</button>
                  </div>
                  <button type="button" data-ww-del-item aria-label="Tétel törlése" onClick={() => upSec(si, { items: s.items.filter((_, j) => j !== ii) })} style={{ ...sbtn, color:'#FFB3BC' }}>{wwIcon('close')}</button>
                </div>
              ))}
              <button type="button" data-ww-add-item onClick={() => upSec(si, { items: s.items.concat([{ _k: ++_wwKeySeq, name:'', desc:'', tag:'' }]) })} style={{ alignSelf:'flex-start', display:'flex', alignItems:'center', gap:6, height:40, padding:'0 14px', borderRadius:12, border:'1px dashed rgba(207,233,255,0.4)', background:'transparent', color:WW_ICE, fontFamily:WW_SERIF, fontWeight:700, fontSize:16, cursor:'pointer' }}>{wwIcon('plus', 18)}Tétel</button>
            </div>
          ))}
          <button type="button" data-ww-add-sec onClick={() => setSecs(S => S.concat([{ _k: ++_wwKeySeq, title:'', items:[{ _k: ++_wwKeySeq, name:'', desc:'', tag:'' }] }]))} style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, height:50, borderRadius:16, border:'1px dashed rgba(233,205,134,0.55)', background:'transparent', color:WW_GOLD, fontFamily:WW_SERIF, fontWeight:700, fontSize:18, cursor:'pointer' }}>{wwIcon('plus', 20)}Új szekció</button>
          <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:15, color:WW_SILVER, textAlign:'center' }}>Név nélküli tétel és üres szekció mentéskor kimarad. A változás azonnal megjelenik a TV-n és a vendégek telefonján is.</div>
        </div>
      </div>
    </div>
  );
}

// ── A vendégek telefonja (QR-kód) — jelszó nélkül, csak olvasható ──────────────────────
function WinterGuestMenu({ menu }) {
  const [tab, setTab] = React.useState('food');
  const secs = tab === 'food' ? menu.food : menu.drinks;
  const u = '15px';
  return (
    <div data-ww-guest style={{ position:'relative', zIndex:1, height:'100%', overflowY:'auto', WebkitOverflowScrolling:'touch' }}>
      <div style={{ maxWidth:560, margin:'0 auto', padding:'calc(env(safe-area-inset-top) + 26px) 18px calc(env(safe-area-inset-bottom) + 34px)', boxSizing:'border-box' }}>
        <div style={{ textAlign:'center' }}>
          <img src={WW_LOGO} alt="" style={{ width:92, height:'auto', filter:'drop-shadow(0 8px 22px rgba(120,180,255,0.35))' }} />
          {menu.subtitle ? <div style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:12, letterSpacing:'0.45em', paddingLeft:'0.45em', textTransform:'uppercase', color:WW_GOLD, marginTop:8 }}>{menu.subtitle}</div> : null}
          <div data-ww-title style={{ fontFamily:WW_SCRIPT, fontSize:'min(15vw, 64px)', lineHeight:1.05, color:WW_FROST, textShadow:'0 0 22px rgba(170,215,255,0.5)' }}>{menu.title}</div>
          <div style={{ width:'70%', margin:'4px auto 0' }}>{wwDivider('100%', WW_GOLD)}</div>
        </div>
        <div style={{ position:'sticky', top:'calc(env(safe-area-inset-top) + 8px)', zIndex:2, display:'flex', gap:6, margin:'18px 0 16px', padding:5, borderRadius:18, background:'rgba(8,20,42,0.82)', border:'1px solid rgba(207,233,255,0.22)', backdropFilter:'blur(8px)', WebkitBackdropFilter:'blur(8px)' }}>
          {[['food', 'Étlap'], ['drinks', 'Itallap']].map(([id, l]) => (
            <button key={id} type="button" data-ww-tab={id} aria-pressed={tab === id} onClick={() => setTab(id)} style={{ flex:1, height:46, borderRadius:14, border:'none', background: tab === id ? WW_ICE : 'transparent', color: tab === id ? WW_NIGHT : WW_FROST, fontFamily:WW_SCRIPT, fontSize:30, lineHeight:1, cursor:'pointer' }}>{l}</button>
          ))}
        </div>
        <div data-ww-guestlist style={{ ...WW_GLASS, borderRadius:22, padding:'20px 18px 8px' }}>
          {secs.length ? secs.map((s, i) => <WinterSection key={i} s={s} u={u} />)
            : <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:17, color:WW_SILVER, textAlign:'center', paddingBottom:12 }}>Hamarosan…</div>}
        </div>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginTop:20, fontFamily:WW_SERIF, fontStyle:'italic', fontSize:14, color:'rgba(175,195,218,0.75)' }}>{wwFlake(14, WW_SILVER, 0.8)}Jó étvágyat!{wwFlake(14, WW_SILVER, 0.8)}</div>
      </div>
    </div>
  );
}

function WinterScreen({ go, deepLink }) {
  const doc = useRevealDoc('winterMenu');
  const menu = React.useMemo(() => wwNorm(doc.v), [doc.v]);
  const mParam = React.useMemo(() => wwParam('m'), []);
  const [ok, setOk] = React.useState(() => { try { return localStorage.getItem('boh_ww_ok') === WW_PASSWORD; } catch(e) { return false; } });
  const onBack = deepLink ? null : () => go('home');
  const lock = () => { try { localStorage.removeItem('boh_ww_ok'); } catch(e) {} setOk(false); };
  let body;
  if (mParam) {
    body = !doc.loaded ? null
      : (menu.guestKey && mParam === menu.guestKey) ? <WinterGuestMenu menu={menu} />
      : (
        <div data-ww-badlink style={{ position:'relative', zIndex:1, height:'100%', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:14, padding:24, textAlign:'center' }}>
          <img src={WW_LOGO} alt="" style={{ width:110, height:'auto' }} />
          <div style={{ fontFamily:WW_SCRIPT, fontSize:44, color:WW_FROST }}>Winter Wonderland</div>
          <div style={{ fontFamily:WW_SERIF, fontWeight:700, fontSize:19, color:WW_ICE }}>Ez a link már nem érvényes</div>
          <div style={{ fontFamily:WW_SERIF, fontStyle:'italic', fontSize:16, color:WW_SILVER }}>Olvasd be újra a QR-kódot a TV-ről.</div>
        </div>
      );
  } else if (!ok) {
    body = <WinterGate onOk={() => setOk(true)} onBack={onBack} />;
  } else {
    body = <WinterBoard menu={menu} loaded={doc.loaded} onLock={lock} onBack={onBack} />;
  }
  return ReactDOM.createPortal(
    <div data-ww-screen style={{ position:'fixed', inset:0, zIndex:6000, background:WW_BG, color:WW_FROST, overflow:'hidden', WebkitFontSmoothing:'antialiased', fontVariantNumeric:'lining-nums' }}>
      <WinterSnow density={mParam ? 45 : 70} />
      {body}
    </div>,
    document.body
  );
}
