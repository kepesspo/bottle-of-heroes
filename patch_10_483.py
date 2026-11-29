# v10.483 — (1) DNR a tortán: kép/videó CSAK az este napján tölthető fel (másnap reggel 6-ig);
# (2) kódos védelem: a kódot MINDIG a profilhoz kötött e-mail címre küldjük — azt a felületen nem
# lehet átírni (eddig bárki beírhatta a sajátját, és az „Újraküldés" az ő címére küldte a kódot).
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.482';", "const APP_VERSION = 'v10.483';")

# ── (1) feltöltési ablak ──
rep("""function tortaMakeThumb(file) {""",
"""// v10.483: feltölteni CSAK az este napján lehet — a nap elejétől másnap reggel 6-ig (egy 19 órás este
// éjfél után is tart). Dátum nélkül („Időpont később") nem. A dátum datetime-local (helyi idő).
const TORTA_UPLOAD_GRACE_H = 6;
function tortaUploadWindow(ev) {
  const t = ev && ev.date ? Date.parse(ev.date) : NaN;
  if (!isFinite(t)) return null;
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  const start = d.getTime();
  const e = new Date(start); e.setDate(e.getDate() + 1); e.setHours(TORTA_UPLOAD_GRACE_H, 0, 0, 0);
  return { start, end: e.getTime() };
}
function tortaUploadOpen(ev, now) { const w = tortaUploadWindow(ev); const t = now == null ? Date.now() : now; return !!(w && t >= w.start && t < w.end); }
function tortaMakeThumb(file) {""")

rep("""                          const canUp = !!(canEdit && tortaParticipantIds(ev, tortaTeams).includes(who));
                          if (!evPh.length && !canUp) return null;""",
"""                          const isPart = !!(canEdit && tortaParticipantIds(ev, tortaTeams).includes(who));
                          const upWin = tortaUploadWindow(ev);
                          const canUp = isPart && tortaUploadOpen(ev, now);
                          // a résztvevő látja, mikor nyílik / mikor zárult — a kívülálló csak a képeket
                          const upNote = isPart && !canUp ? (!upWin ? 'Feltölteni az este napján lehet (még nincs időpont).'
                            : now < upWin.start ? `Feltölteni az este napján lehet (${new Date(upWin.start).toLocaleDateString('hu-HU', { month:'long', day:'numeric' })}).`
                            : 'A feltöltés lezárult (az este napján lehetett).') : '';
                          if (!evPh.length && !isPart) return null;""")
rep("""                              {photoErr && photoErr.ev === ev.id && <div data-torta-photoerr""",
"""                              {upNote && <div data-torta-photoclosed style={{ fontFamily:T.font, fontWeight:700, fontSize:11, color:T.inkMute, marginTop: evPh.length ? 6 : 4 }}>{upNote}</div>}
                              {photoErr && photoErr.ev === ev.id && <div data-torta-photoerr""")
# a mező is ellenőriz (egy nyitva felejtett képernyő éjfél után se töltsön fel)
rep("""                const evId = photoTargetRef.current; if (!files.length || !evId) return;""",
"""                const evId = photoTargetRef.current; if (!files.length || !evId) return;
                const evObj = tortaEvenings.find(x => x.id === evId);
                if (!tortaUploadOpen(evObj, Date.now())) { setPhotoErr({ ev: evId, msg: 'Feltölteni csak az este napján lehet.' }); return; }""")

# ── (2) rögzített e-mail ──
rep("""  const genCode = () => {""",
"""  // v10.483: a kódot a profilhoz KÖTÖTT címre küldjük — az admin által beállított profil-e-mail, vagy az
  // első kódkéréskor megadott cím. Ezt a felületen nem lehet átírni; csere csak az Admin → Profilok alatt.
  const boundEmail = String((whoProf && whoProf.email) || (authRec && authRec.email) || '').trim();
  const genCode = () => {""")
rep("""    const email = gateEmail.trim();
    if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(email)) { setGateErr('Adj meg egy érvényes e-mail címet.'); return; }""",
"""    const email = boundEmail || gateEmail.trim();
    if (!/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(email)) { setGateErr('Adj meg egy érvényes e-mail címet.'); return; }""")
rep("""    if (db && (!whoProf || whoProf.email !== email)) window.bohColl('profiles').doc(who).set({ email }, { merge: true }).catch(() => {});""",
"""    // csak az ELSŐ kötéskor írjuk a profilba — egy meglévő címet soha nem írunk felül
    if (db && !boundEmail && !String((whoProf && whoProf.email) || '').trim()) window.bohColl('profiles').doc(who).set({ email }, { merge: true }).catch(() => {});""")
rep("""  React.useEffect(() => {
    const em = (authRec && authRec.email) || (whoProf && whoProf.email) || '';
    if (em && !gateEmail) setGateEmail(em);
  }, [who, whoProf && whoProf.email, authRec && authRec.email]);
""", "")

rep("""      <div style={{ fontFamily:T.font, fontSize:12, color:T.inkSoft, lineHeight:1.5, marginBottom:11 }}>Add meg az e-mail címed — küldünk egy egyedi kódot, amivel csak te tudod szerkeszteni {what}.</div>
      {gateSent && (
        <div style={{ fontFamily:T.font, fontWeight:800, fontSize:12, color:T.mintDeep || T.mint, background:T.mintSoft, borderRadius:10, padding:'9px 11px', marginBottom:10 }}>✉️ Elküldtük a kódot ide: {gateEmail || (authRec && authRec.email) || ''}. Nézd meg a postafiókod (a Spam mappát is)!</div>
      )}
      <div style={{ display:'flex', gap:7, marginBottom:9 }}>
        <input value={gateEmail} onChange={e => { setGateEmail(e.target.value); setGateErr(''); }} placeholder="pl. te@email.hu" type="email" style={{ flex:1, minWidth:0, boxSizing:'border-box', padding:'11px 12px', borderRadius:11, border:`1.5px solid ${T.border}`, background:T.bg, fontFamily:T.font, fontSize:14, color:T.ink, outline:'none' }} />
        <button onClick={requestCode}""",
"""      <div style={{ fontFamily:T.font, fontSize:12, color:T.inkSoft, lineHeight:1.5, marginBottom:11 }}>{boundEmail
        ? <React.Fragment>A profilodhoz tartozó e-mail címre küldünk egy egyedi kódot, amivel csak te tudod szerkeszteni {what}.</React.Fragment>
        : <React.Fragment>Add meg az e-mail címed — küldünk egy egyedi kódot, amivel csak te tudod szerkeszteni {what}. ⚠️ Az első kód után a cím a profilodhoz kötődik, és itt már nem írható át.</React.Fragment>}</div>
      {gateSent && (
        <div data-gate-sent style={{ fontFamily:T.font, fontWeight:800, fontSize:12, color:T.mintDeep || T.mint, background:T.mintSoft, borderRadius:10, padding:'9px 11px', marginBottom:10 }}>✉️ Elküldtük a kódot ide: {bohMaskEmail(boundEmail || gateEmail)}. Nézd meg a postafiókod (a Spam mappát is)!</div>
      )}
      <div style={{ display:'flex', gap:7, marginBottom: boundEmail ? 4 : 9 }}>
        {boundEmail ? (
          <div data-gate-email-locked title="A cím a profilhoz kötött" style={{ flex:1, minWidth:0, boxSizing:'border-box', padding:'11px 12px', borderRadius:11, border:`1.5px dashed ${T.border}`, background:T.surfaceMuted || T.bg, fontFamily:T.font, fontWeight:800, fontSize:14, color:T.inkSoft, display:'flex', alignItems:'center', gap:7, overflow:'hidden' }}>
            <span aria-hidden="true" style={{ fontSize:13, flexShrink:0 }}>🔒</span>
            <span style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{bohMaskEmail(boundEmail)}</span>
          </div>
        ) : (
          <input data-gate-email value={gateEmail} onChange={e => { setGateEmail(e.target.value); setGateErr(''); }} placeholder="pl. te@email.hu" type="email" style={{ flex:1, minWidth:0, boxSizing:'border-box', padding:'11px 12px', borderRadius:11, border:`1.5px solid ${T.border}`, background:T.surfaceMuted || T.bg, fontFamily:T.font, fontSize:14, color:T.ink, outline:'none' }} />
        )}
        <button data-gate-request onClick={requestCode}""")
rep("""{gateSending ? '…' : (authRec ? 'Újraküldés' : 'Kód kérése')}</button>
      </div>""",
"""{gateSending ? '…' : (authRec ? 'Újraküldés' : 'Kód kérése')}</button>
      </div>
      {boundEmail && <div data-gate-email-note style={{ fontFamily:T.font, fontWeight:700, fontSize:10.5, color:T.inkMute, margin:'0 2px 9px' }}>Nem a te címed, vagy megváltozott? Szólj az adminnak.</div>}""")

# maszkoló — modul-szintű, a BingoScreen elé
rep("""function BingoScreen({ go, deepLink, app }) {""",
"""// v10.483: e-mail maszkolva (bárki kiválaszthat egy profilt — a teljes címet ne lássa más): s****k@gmail.com
function bohMaskEmail(e) {
  e = String(e || '').trim(); const at = e.lastIndexOf('@'); if (at < 1) return e;
  const u = e.slice(0, at), d = e.slice(at);
  return (u.length <= 2 ? u[0] + '*' : u[0] + '*'.repeat(Math.min(6, u.length - 2)) + u[u.length - 1]) + d;
}
function BingoScreen({ go, deepLink, app }) {""")

open(P, 'w', encoding='utf-8').write(s)
print('ok')
