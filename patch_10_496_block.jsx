// ─── ORSZÁG-VÁROS KIEGÉSZÍTŐ: Betű + Szó-ellenőrző (v10.496) ───
// Két fül egy eszközben. A Betű fül a régi Betűsorsoló (LetterDrawTool); a
// Szó-ellenőrző a beírt vagy bemondott szót nézi meg két lépésben:
//  1. KEZDŐBETŰ — UGYANAZ a szabály, mint a játékban (ovfjLetterOk): ékezetes pár
//     kétirányú (O / Ó), digráf egyirányú (N alatt a „nyár" NEM ér). Ez biztos.
//  2. LÉTEZIK-E + KATEGÓRIA — a magyar Wikipédiából (szócikk + az első mondata).
//     Ez CSAK segítség: ha nincs szócikk, attól még lehet jó a szó — ezért ilyenkor
//     „döntsétek el" a válasz, nem „nem ér".
// A kategória-egyezés kulcsszavas (OVFJ_CAT_HINTS): a szócikk első mondata
// („A kutya … ragadozó emlős") mondja meg, mi a szó. A Tárgynál nincs ilyen szabály
// — ott a létező szócikk elég.
const OVFJ_CAT_HINTS = {
  orszag: /ország|állam|köztársaság|királyság|hercegség|fejedelemség|szultánság|emírség|császárság|föderáció/i,
  varos:  /város|főváros|település|község|megyeszékhely|metropolisz/i,
  fiu:    /férfinév|férfi név|fiúnév|keresztnév|utónév/i,
  lany:   /női név|női keresztnév|női utónév|leánynév|keresztnév|utónév/i,
  noveny: /növény|fafaj|\bfa\b|fák|cserje|virág|nemzetség|zöldség|gyümölcs|fűféle|kaktusz|páfrány|moha|fűszer|gyógynövény|termés/i,
  allat:  /állat|emlős|madár|halfaj|\bhal\b|rovar|hüllő|kétéltű|ízeltlábú|puhatestű|pók|kígyó|gyík|béka|bogár|lepke|fajta|alfaj|\bfaj\b|ragadozó|háziasított|kérődző|rágcsáló|patás|főemlős/i,
  targy:  null,
  hires:  /\(\s*[^)]*\b(1\d{3}|20\d{2})\b|született|színész|énekes|zenész|politikus|író\b|költő|festő|szobrász|labdarúgó|sportoló|tudós|feltaláló|uralkodó|király|herceg|filozófus|zeneszerző|rendező|modell|üzletember|műsorvezető/i,
};
// Tulajdonnév-kategóriák: minden szót nagybetűvel kérdezünk („new york" → „New York").
const OVFJ_CAT_PROPER = { orszag:1, varos:1, fiu:1, lany:1, hires:1 };
const OVFJ_WIKI_TIMEOUT = 7000;

function ovfjWikiTitle(w, proper) {
  const s = String(w || '').trim().replace(/\s+/g, ' ');
  if (!s) return '';
  const cap = x => x ? x[0].toUpperCase() + x.slice(1) : x;
  return proper ? s.split(' ').map(cap).join(' ') : cap(s);
}
async function ovfjWikiFetch(title) {
  const url = 'https://hu.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1'
    + '&prop=extracts%7Cpageprops&ppprop=disambiguation&exintro=1&explaintext=1&exsentences=2&titles='
    + encodeURIComponent(title);
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const tm = ctl ? setTimeout(() => ctl.abort(), OVFJ_WIKI_TIMEOUT) : null;
  try {
    const r = await fetch(url, ctl ? { signal: ctl.signal } : {});
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    const pages = (j && j.query && j.query.pages) || {};
    const pg = Object.keys(pages).map(k => pages[k])[0];
    if (!pg || 'missing' in pg || 'invalid' in pg) return null;
    return { title: pg.title, extract: String(pg.extract || '').trim(),
             disambig: !!(pg.pageprops && 'disambiguation' in pg.pageprops) };
  } finally { if (tm) clearTimeout(tm); }
}
// Sorban próbálja a jelölteket; az első NEM többértelmű találat nyer. A neveknél a
// főszócikk gyakran egyértelműsítő lap („Béla lehet…"), ezért ott a „(keresztnév)"
// alakot is megkérdezi. Hálózati hibánál DOB — a hívó „nincs internet"-et mond.
async function ovfjWikiLookup(word, catKey) {
  const base = ovfjWikiTitle(word, OVFJ_CAT_PROPER[catKey]);
  const cands = [base];
  const plain = ovfjWikiTitle(word, false);
  if (plain !== base) cands.push(plain);
  if (catKey === 'fiu' || catKey === 'lany') cands.push(base + ' (keresztnév)', base + ' (utónév)', base + ' (név)');
  let dis = null;
  for (const t of cands) {
    const hit = await ovfjWikiFetch(t);
    if (!hit) continue;
    if (!hit.disambig) return Object.assign({ found: true }, hit);
    if (!dis) dis = hit;
  }
  return dis ? Object.assign({ found: true }, dis) : { found: false };
}
// A kezdőbetű-hiba OKA, emberi mondatban. A szabály maga az ovfjLetterOk.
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
  const [res, setRes] = React.useState(null);     // { state:'loading'|'ok'|'warn'|'bad'|'net', … }
  const [listening, setListening] = React.useState(false);
  const seq = React.useRef(0);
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
  const check = (raw) => {
    const w = String(raw == null ? word : raw).trim();
    if (!w || !L) return;
    const id = ++seq.current;
    if (!ovfjLetterOk(w, L)) { setRes({ state:'bad', word:w, reason: ovfjLetterReason(w, L) }); return; }
    setRes({ state:'loading', word:w });
    ovfjWikiLookup(w, cat).then(r => {
      if (id !== seq.current) return;
      if (!r.found) { setRes({ state:'warn', word:w, reason:'Nem találtam a Wikipédián — lehet jó, döntsétek el' }); return; }
      const hint = OVFJ_CAT_HINTS[cat];
      const match = !r.disambig && (!hint || hint.test(r.title + ' ' + r.extract));
      setRes({ state: match ? 'ok' : 'warn', word:w, title:r.title, extract:r.extract,
               reason: match ? '' : r.disambig ? 'Többértelmű szó — döntsétek el' : `Létezik, de nem biztos, hogy ${catObj.label.toLowerCase()}` });
    }).catch(() => { if (id === seq.current) setRes({ state:'net', word:w, reason:'Nincs internet — csak a kezdőbetűt ellenőriztem, az jó' }); });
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
        if (t) { setWord(t); check(t); }
      };
      rec.onerror = () => { setListening(false); setRes({ state:'warn', word:'', reason:'Nem hallottam — próbáld újra, vagy írd be' }); };
      rec.onend = () => setListening(false);
      recRef.current = rec; setListening(true); setRes(null); rec.start();
    } catch (e) { setListening(false); }
  };

  const TONE = { ok: RV_TONES.ok, warn: RV_TONES.warn, bad: RV_TONES.bad, net: RV_TONES.info };
  const head = { ok:'Érvényes', warn:'Talán', bad:'Nem ér', net:'Kezdőbetű rendben' };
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
            onChange={e => { setWord(e.target.value); if (res && res.state !== 'loading') setRes(null); }}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); check(); } }}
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

      <PrimaryButton onClick={() => check()} disabled={!L || !word.trim() || (res && res.state === 'loading')}>
        <span data-ovfj-check>{res && res.state === 'loading' ? 'Ellenőrzés…' : 'Ellenőrzés'}</span>
      </PrimaryButton>

      {res && res.state !== 'loading' && (() => {
        const tn = TONE[res.state] || RV_TONES.info;
        return (
          <div data-ovfj-verdict={res.state} role="status"
            style={{ borderRadius:18, padding:'14px 16px', background:tn[0], border:`1.5px solid ${tn[2]}55` }}>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <span style={{ width:34, height:34, borderRadius:'50%', background:tn[2], display:'grid', placeItems:'center', flexShrink:0 }}>
                {res.state === 'ok' ? OVFJ_UI.check('#fff', 20) : res.state === 'bad' ? OVFJ_UI.cross('#fff', 20)
                  : <span style={{ color:'#fff', fontFamily:T.font, fontWeight:900, fontSize:18, lineHeight:1 }}>{res.state === 'net' ? 'i' : '?'}</span>}
              </span>
              <div style={{ minWidth:0, flex:1 }}>
                <div style={{ fontFamily:T.font, fontWeight:900, fontSize:17, color:tn[1] }}>{head[res.state]}{res.word ? ` · ${res.word}` : ''}</div>
                {res.reason && <div data-ovfj-reason style={{ fontFamily:T.font, fontWeight:700, fontSize:13, color:tn[1], marginTop:2 }}>{res.reason}</div>}
              </div>
            </div>
            {res.extract && (
              <div data-ovfj-extract style={{ fontFamily:T.font, fontSize:13, lineHeight:1.45, color:T.ink, marginTop:10,
                                             display:'-webkit-box', WebkitLineClamp:4, WebkitBoxOrient:'vertical', overflow:'hidden' }}>
                <b>{res.title}</b> — {res.extract}
              </div>
            )}
            {res.word && res.state !== 'bad' && (
              <a href={`https://www.google.com/search?q=${encodeURIComponent(res.word)}`} target="_blank" rel="noreferrer"
                style={{ display:'inline-flex', alignItems:'center', gap:5, marginTop:10, fontFamily:T.font, fontWeight:800, fontSize:12.5, color:tn[1], textDecoration:'none' }}>
                {OVFJ_UI.search(tn[1], 15)} Rákeresek
              </a>
            )}
          </div>
        );
      })()}
    </div>
  );
}

function OvfjTool() {
  const [tab, setTab] = React.useState('letter');
  const [letter, setLetter] = React.useState(null);
  const tabs = [{ id:'letter', label:'Betű' }, { id:'word', label:'Szó-ellenőrző' }];
  return (
    <div data-ovfj-tool={tab}>
      <div style={{ display:'flex', gap:4, padding:4, borderRadius:14, background:T.bgSoft, marginBottom:18 }}>
        {tabs.map(x => {
          const on = x.id === tab;
          return (
            <button key={x.id} data-ovfj-tab={x.id} aria-pressed={on} onClick={() => setTab(x.id)}
              style={{ flex:1, height:38, borderRadius:11, border:'none', cursor:'pointer', fontFamily:T.font, fontWeight:900, fontSize:14,
                       background: on ? T.surface : 'transparent', color: on ? T.ink : T.inkSoft,
                       boxShadow: on ? '0 1px 4px rgba(0,0,0,0.12)' : 'none', WebkitTapHighlightColor:'transparent' }}>{x.label}</button>
          );
        })}
      </div>
      {/* Mindkét fül a DOM-ban marad: fülváltáskor se vesszen el a kihúzott betűk sora. */}
      <div style={{ display: tab === 'letter' ? 'block' : 'none' }}>
        <LetterDrawTool onLetter={setLetter} onGoWord={() => setTab('word')} />
      </div>
      <div style={{ display: tab === 'word' ? 'block' : 'none' }}>
        <OvfjWordCheck letter={letter} />
      </div>
    </div>
  );
}
