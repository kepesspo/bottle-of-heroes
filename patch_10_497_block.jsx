// ─── ORSZÁG-VÁROS KIEGÉSZÍTŐ: Betű + Szó-ellenőrző (v10.496, Google v10.497) ───
// Két fül egy eszközben. A Betű fül a régi Betűsorsoló (LetterDrawTool); a
// Szó-ellenőrző a beírt vagy bemondott szót nézi meg két lépésben:
//  1. KEZDŐBETŰ — UGYANAZ a szabály, mint a játékban (ovfjLetterOk): ékezetes pár
//     kétirányú (O / Ó), digráf egyirányú (N alatt a „nyár" NEM ér). Ez biztos.
//  2. LÉTEZIK-E + KATEGÓRIA — Google keresés (új lapon), a kategória szavával
//     kiegészítve („bécs város"). Ezt a TÁRSASÁG dönti el: a Google-t az app nem
//     tudja kérdezni (fizetős API-kulcs kellene, és a kulcs a böngészőben ülne).
// A v10.496 Wikipédia-ellenőrzése tulajdonosi kérésre kikerült.
const OVFJ_GOOGLE_HINT = { orszag:'ország', varos:'város', fiu:'férfinév', lany:'női név', noveny:'növény', allat:'állat', targy:'', hires:'' };
function ovfjGoogleUrl(word, catKey) {
  const h = OVFJ_GOOGLE_HINT[catKey] || '';
  return 'https://www.google.com/search?hl=hu&q=' + encodeURIComponent(String(word || '').trim() + (h ? ' ' + h : ''));
}

function ovfjLetterReason(word, letter) {
  const s = String(word || '').trim().toLowerCase();
  const l = String(letter || '').toLowerCase();
  if (l.length === 1) {
    const d = OVFJ_DIGRAPHS.find(x => x[0] === l && s.startsWith(x));
    if (d) return `${letter.toUpperCase()} alatt a ${d.toUpperCase()} nem ér`;
  }
  return `Nem ${ovfjLetterPair(String(letter || '').toUpperCase())} betűvel kezdődik`;
}

function OvfjWordCheck({ letter }) {
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const ALL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const [L, setL] = React.useState(letter || null);
  const [cat, setCat] = React.useState(() => { const c = lsGet('boh_ovfj_cat', 'orszag'); return OVFJ_CATS.some(x => x.key === c) ? c : 'orszag'; });
  const [word, setWord] = React.useState('');
  const [res, setRes] = React.useState(null);     // { state:'ok'|'warn'|'bad', word, url, opened }
  const [listening, setListening] = React.useState(false);
  const recRef = React.useRef(null);
  const stripRef = React.useRef(null);
  const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

  // Új húzott betű → az ellenőrző is arra áll (a kézi választást felülírja).
  React.useEffect(() => { if (letter) { setL(letter); setRes(null); } }, [letter]);
  React.useEffect(() => () => { try { recRef.current && recRef.current.abort(); } catch (e) {} }, []);
  // A kiválasztott betű csipje legyen látható a görgethető sávban.
  React.useEffect(() => { try {
    const el = stripRef.current && stripRef.current.querySelector('[aria-pressed="true"]');
    if (el && el.scrollIntoView) el.scrollIntoView({ block:'nearest', inline:'center' });
  } catch (e) {} }, [L]);

  const catObj = OVFJ_CATS.find(x => x.key === cat) || OVFJ_CATS[0];
  // A kattintás (és az Enter) felhasználói gesztus: jó betűnél RÖGTÖN megnyitja a
  // Google-t. A bemondott szónál (onresult) nincs gesztus — ott a böngésző blokkolná
  // az új lapot, ezért csak a kártya jön a „Keresés a Google-ben" gombbal.
  const check = (raw, openNow) => {
    const w = String(raw == null ? word : raw).trim();
    if (!w || !L) return;
    if (!ovfjLetterOk(w, L)) { setRes({ state:'bad', word:w, reason: ovfjLetterReason(w, L) }); return; }
    const url = ovfjGoogleUrl(w, cat);
    let opened = false;
    // A 'noopener' jellemzővel a window.open MINDIG null-t ad — így nem tudnánk, hogy
    // megnyílt-e. Ezért utólag vágjuk el az openert.
    if (openNow) { try { const wn = window.open(url, '_blank'); if (wn) { try { wn.opener = null; } catch (e) {} opened = true; } } catch (e) {} }
    setRes({ state:'ok', word:w, url, opened });
  };
  const pickCat = (k) => { setCat(k); lsSet('boh_ovfj_cat', k); setRes(null); };
  const pickL = (l) => { setL(l); setRes(null); };
  const listen = () => {
    if (!SR) return;
    if (listening) { try { recRef.current && recRef.current.stop(); } catch (e) {} return; }
    try {
      const rec = new SR();
      rec.lang = 'hu-HU'; rec.interimResults = false; rec.maxAlternatives = 1;
      rec.onresult = (e) => {
        const t = String((e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript) || '').trim().replace(/[.!?,]+$/, '');
        if (t) { setWord(t); check(t, false); }
      };
      rec.onerror = () => { setListening(false); setRes({ state:'warn', word:'', reason:'Próbáld újra, vagy írd be' }); };
      rec.onend = () => setListening(false);
      recRef.current = rec; setListening(true); setRes(null); rec.start();
    } catch (e) { setListening(false); }
  };

  const TONE = { ok: RV_TONES.ok, warn: RV_TONES.warn, bad: RV_TONES.bad };
  const head = { ok:'Jó kezdőbetű', warn:'Nem hallottam', bad:'Nem ér' };
  const label = { fontFamily:T.font, fontWeight:900, fontSize:11, letterSpacing:'0.08em', color:T.inkSoft, textTransform:'uppercase', marginBottom:8 };

  return (
    <div data-ovfj-word style={{ display:'flex', flexDirection:'column', gap:16 }}>
      <div>
        <div style={label}>Betű</div>
        <div ref={stripRef} style={{ display:'flex', gap:6, overflowX:'auto', paddingBottom:4, WebkitOverflowScrolling:'touch', scrollbarWidth:'none' }}>
          {ALL.map(l => {
            const on = l === L;
            return (
              <button key={l} data-ovfj-letter={l} aria-pressed={on} onClick={() => pickL(l)}
                style={{ minWidth:36, height:38, borderRadius:11, flexShrink:0, cursor:'pointer', padding:0,
                         border: on ? 'none' : `1.5px solid ${T.inkMute}30`, background: on ? T.mint : T.surface,
                         color: on ? '#fff' : T.ink, fontFamily:T.font, fontWeight:900, fontSize:15, WebkitTapHighlightColor:'transparent' }}>{l}</button>
            );
          })}
        </div>
        {L && /[AEIOUÖÜ]/.test(L) && (
          <div style={{ fontFamily:T.font, fontSize:12, color:T.inkSoft, marginTop:4 }}>Ér: {ovfjLetterPair(L)}</div>
        )}
      </div>

      <div>
        <div style={label}>Kategória</div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4, minmax(0, 1fr))', gap:6 }}>
          {OVFJ_CATS.map(c => {
            const on = c.key === cat;
            return (
              <button key={c.key} data-ovfj-cat={c.key} aria-pressed={on} onClick={() => pickCat(c.key)}
                style={{ padding:'8px 4px', borderRadius:12, cursor:'pointer', textAlign:'center', minWidth:0,
                         border: on ? `2px solid ${T.mint}` : `1.5px solid ${T.inkMute}30`, background: on ? T.mintSoft : T.surface,
                         WebkitTapHighlightColor:'transparent' }}>
                <div style={{ fontSize:18, lineHeight:1 }}>{c.emoji}</div>
                <div style={{ fontFamily:T.font, fontWeight:800, fontSize:11, color: on ? T.mint : T.ink, marginTop:3, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{c.label}</div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div style={label}>Szó</div>
        <div style={{ display:'flex', gap:8 }}>
          <input data-ovfj-input value={word} placeholder={listening ? 'Hallgatlak…' : (L ? `${catObj.label} ${ovfjLetterPair(L)} betűvel…` : 'Előbb válassz betűt')}
            onChange={e => { setWord(e.target.value); if (res) setRes(null); }}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); check(null, true); } }}
            autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="search"
            style={{ flex:1, minWidth:0, height:48, borderRadius:14, border:`1.5px solid ${T.inkMute}40`, background:T.surface,
                     padding:'0 14px', fontFamily:T.font, fontWeight:800, fontSize:16, color:T.ink, outline:'none' }} />
          {SR && (
            <button data-ovfj-mic={listening ? 'on' : 'off'} aria-label={listening ? 'Felvétel leállítása' : 'Bemondom'} onClick={listen}
              style={{ width:48, height:48, borderRadius:14, flexShrink:0, cursor:'pointer', display:'grid', placeItems:'center', padding:0,
                       border: listening ? 'none' : `1.5px solid ${T.inkMute}40`, background: listening ? T.coral : T.surface,
                       animation: listening ? 'pulse 1.2s ease-in-out infinite' : 'none', WebkitTapHighlightColor:'transparent' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={listening ? '#fff' : T.ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <PrimaryButton onClick={() => check(null, true)} disabled={!L || !word.trim()}>
        <span data-ovfj-check style={{ display:'inline-flex', alignItems:'center', gap:8 }}>{OVFJ_UI.search('#fff', 18)} Ellenőrzés</span>
      </PrimaryButton>

      {res && (() => {
        const tn = TONE[res.state] || RV_TONES.info;
        return (
          <div data-ovfj-verdict={res.state} role="status"
            style={{ borderRadius:18, padding:'14px 16px', background:tn[0], border:`1.5px solid ${tn[2]}55` }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <span style={{ width:34, height:34, borderRadius:'50%', background:tn[2], display:'grid', placeItems:'center', flexShrink:0 }}>
                {res.state === 'ok' ? OVFJ_UI.check('#fff', 20) : res.state === 'bad' ? OVFJ_UI.cross('#fff', 20)
                  : <span style={{ color:'#fff', fontFamily:T.font, fontWeight:900, fontSize:18, lineHeight:1 }}>?</span>}
              </span>
              <div style={{ minWidth:0, flex:1 }}>
                <div style={{ fontFamily:T.font, fontWeight:900, fontSize:17, color:tn[1] }}>{head[res.state]}{res.word ? ` · ${res.word}` : ''}</div>
                {res.reason && <div data-ovfj-reason style={{ fontFamily:T.font, fontWeight:700, fontSize:13, color:tn[1], marginTop:2 }}>{res.reason}</div>}
              </div>
            </div>
            {res.state === 'ok' && (
              <div data-ovfj-reason style={{ fontFamily:T.font, fontWeight:700, fontSize:13, lineHeight:1.4, color:T.ink, marginTop:10 }}>
                {res.opened ? 'Megnyitottam a Google-ben — nézzétek meg, létezik-e, és illik-e a kategóriába.' : 'A Google-ben nézzétek meg, létezik-e, és illik-e a kategóriába.'}
              </div>
            )}
            {res.state === 'ok' && (
              <a data-ovfj-google href={res.url} target="_blank" rel="noopener noreferrer"
                style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:8, marginTop:12, height:46, borderRadius:14,
                         background:T.surface, border:`1.5px solid ${tn[2]}66`, fontFamily:T.font, fontWeight:900, fontSize:15, color:tn[1], textDecoration:'none' }}>
                {OVFJ_UI.search(tn[1], 18)} {res.opened ? 'Google keresés újra' : 'Keresés a Google-ben'}
              </a>
            )}
          </div>
        );
      })()}
    </div>
  );
}

