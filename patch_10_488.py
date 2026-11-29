# v10.488 — DNR a tortán: (1) a vendég a TÖBBI vendég egyéni pontját nem látja a lezárásig (csak a sajátját és
# az este összpontját); (2) a pontozás „Elküldöm" gombbal megy ki — a koppintás csak piszkozat.
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.487';", "const APP_VERSION = 'v10.488';")

rep("""function tortaRatingComplete(r) { return TORTA_CATS.every(c => tortaCatVal(r, c.k) > 0); }""",
"""function tortaRatingComplete(r) { return TORTA_CATS.every(c => tortaCatVal(r, c.k) > 0); }
// v10.488: két értékelés kategóriánként azonos-e (a piszkozat és az elküldött összevetéséhez)
function tortaSameRating(a, b) { return TORTA_CATS.every(c => tortaCatVal(a, c.k) === tortaCatVal(b, c.k)); }""")

# ── piszkozat + küldés ──
rep("""  const writeTortaRating = (evId, catKey, val) => {
    const ev = tortaEvenings.find(x => x.id === evId);
    if (!canEdit || !ev || ev.locked || !tortaScoringOpen(ev) || !tortaGuestIds(ev, tortaTeams).includes(who)) return;
    const cur = { ...(((tortaScores[evId] || {})[who]) || {}) };
    cur[catKey] = (cur[catKey] === val) ? null : val;   // ugyanarra koppintva törlődik
    cur.at = Date.now();
    setTortaScores(prev => ({ ...prev, [evId]: { ...(prev[evId] || {}), [who]: cur } }));
    // beágyazott set+merge (nem dotted path) — v10.323 mintája
    if (db) db.collection('config').doc('tortaScores').set({ [evId]: { [who]: cur } }, { merge: true }).catch(() => {});
  };""",
"""  // v10.488: a koppintás csak PISZKOZAT (memória + localStorage), az „Elküldöm" írja ki a teljes értékelést.
  // Így a félkész pontozás nem számít bele élőben, és egy elnyomott gomb sem megy ki azonnal.
  const canRate = evId => {
    const ev = tortaEvenings.find(x => x.id === evId);
    return !!(canEdit && ev && !ev.locked && tortaScoringOpen(ev) && tortaGuestIds(ev, tortaTeams).includes(who));
  };
  const tortaDraftKey = evId => 'boh_torta_draft_' + evId + '_' + who;
  const tortaDraftOf = evId => {
    if (tortaDrafts[evId]) return tortaDrafts[evId];
    try { const raw = localStorage.getItem(tortaDraftKey(evId)); if (raw) return JSON.parse(raw); } catch(e) {}
    return null;
  };
  const editTortaDraft = (evId, catKey, val) => {
    if (!canRate(evId)) return;
    const base = tortaDraftOf(evId) || ((tortaScores[evId] || {})[who]) || {};
    const cur = {};
    TORTA_CATS.forEach(c => { const v = tortaCatVal(base, c.k); if (v) cur[c.k] = v; });
    if (cur[catKey] === val) delete cur[catKey]; else cur[catKey] = val;   // ugyanarra koppintva törlődik
    setTortaDrafts(prev => ({ ...prev, [evId]: cur }));
    try { localStorage.setItem(tortaDraftKey(evId), JSON.stringify(cur)); } catch(e) {}
  };
  const sendTortaRating = evId => {
    if (!canRate(evId)) return;
    const d = tortaDraftOf(evId);
    if (!d || !tortaRatingComplete(d)) return;
    const rec = { at: Date.now(), sent: true };
    TORTA_CATS.forEach(c => { rec[c.k] = tortaCatVal(d, c.k); });
    setTortaScores(prev => ({ ...prev, [evId]: { ...(prev[evId] || {}), [who]: rec } }));
    setTortaDrafts(prev => { const n = { ...prev }; delete n[evId]; return n; });
    try { localStorage.removeItem(tortaDraftKey(evId)); } catch(e) {}
    // beágyazott set+merge (nem dotted path) — v10.323 mintája
    if (db) db.collection('config').doc('tortaScores').set({ [evId]: { [who]: rec } }, { merge: true }).catch(() => {});
  };""")

# állapot
rep("""  const [sessCode, setSessCode] = React.useState({ who: null, code: '' });""",
"""  const [sessCode, setSessCode] = React.useState({ who: null, code: '' });
  const [tortaDrafts, setTortaDrafts] = React.useState({});   // v10.488: { [evId]: piszkozat }""")
rep("""  React.useEffect(() => { setSessCode({ who: null, code: '' }); setGateCode(''); setGateErr(''); setGateSent(false); }, [who]);""",
"""  React.useEffect(() => { setSessCode({ who: null, code: '' }); setGateCode(''); setGateErr(''); setGateSent(false); setTortaDrafts({}); }, [who]);""")

# kártya
rep("""              const mine = ((tortaScores[ev.id] || {})[who]) || {};
              const mySum = tortaRatingSum(mine);
              const doneCats = TORTA_CATS.filter(c => tortaCatVal(mine, c.k) > 0).length;
              const open = tortaScoringOpen(ev);
              const editable = canEdit && !ev.locked && open;
              return (
                <div key={ev.id} data-torta-ev={ev.id} data-torta-open={open ? '1' : '0'} style={{ background:T.surface, borderRadius:18, padding:'14px', boxShadow:T.shadow, marginBottom:12, borderLeft: tortaRatingComplete(mine) ? `4px solid ${T.mint}` : '4px solid transparent' }}>""",
"""              const stored = ((tortaScores[ev.id] || {})[who]) || {};
              const draft = tortaDraftOf(ev.id);
              const mine = draft || stored;
              const changed = !!draft && !tortaSameRating(draft, stored);
              const sentOk = tortaRatingComplete(stored) && !changed;
              const mySum = tortaRatingSum(mine);
              const doneCats = TORTA_CATS.filter(c => tortaCatVal(mine, c.k) > 0).length;
              const open = tortaScoringOpen(ev);
              const editable = canEdit && !ev.locked && open;
              const canSend = editable && tortaRatingComplete(mine) && !sentOk;
              return (
                <div key={ev.id} data-torta-ev={ev.id} data-torta-open={open ? '1' : '0'} style={{ background:T.surface, borderRadius:18, padding:'14px', boxShadow:T.shadow, marginBottom:12, borderLeft: sentOk ? `4px solid ${T.mint}` : '4px solid transparent' }}>""")
rep("""onClick={() => writeTortaRating(ev.id, c.k, n)}""", """onClick={() => editTortaDraft(ev.id, c.k, n)}""")
rep("""                    <span style={{ fontFamily:T.font, fontWeight:800, fontSize:11.5, color:T.inkSoft }}>{tortaRatingComplete(mine) ? 'Értékelés kész' : `${doneCats}/${TORTA_CATS.length} kategória`}</span>
                    <div style={{ flex:1 }} />
                    <span style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:T.coral }}>{mySum} / {TORTA_CATS.length * TORTA_CAT_MAX} pont</span>
                  </div>""",
"""                    <span style={{ fontFamily:T.font, fontWeight:800, fontSize:11.5, color:T.inkSoft }}>{tortaRatingComplete(mine) ? 'Értékelés kész' : `${doneCats}/${TORTA_CATS.length} kategória`}</span>
                    <div style={{ flex:1 }} />
                    <span style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:T.coral }}>{mySum} / {TORTA_CATS.length * TORTA_CAT_MAX} pont</span>
                  </div>
                  {editable && (
                    <div style={{ marginTop:10 }}>
                      {sentOk ? (
                        <div data-torta-sent style={{ display:'flex', alignItems:'center', gap:8, fontFamily:T.font, fontWeight:800, fontSize:12, color:T.mintDeep || T.mint, background:T.mintSoft, borderRadius:12, padding:'10px 12px' }}>
                          <span>Elküldve</span><div style={{ flex:1 }} /><span style={{ fontWeight:700, fontSize:11, color:T.inkSoft }}>Lezárásig módosíthatod</span>
                        </div>
                      ) : (
                        <React.Fragment>
                          <button type="button" data-torta-send={ev.id} disabled={!canSend} onClick={() => sendTortaRating(ev.id)}
                            style={{ width:'100%', height:46, borderRadius:14, border:'none', background: canSend ? T.mint : 'rgba(20,30,50,0.08)', color: canSend ? '#fff' : T.inkMute, fontFamily:T.font, fontWeight:900, fontSize:15, cursor: canSend ? 'pointer' : 'default' }}>
                            {tortaRatingComplete(stored) ? 'Módosítás elküldése' : 'Elküldöm'}
                          </button>
                          {!tortaRatingComplete(mine) && <div data-torta-sendhint style={{ fontFamily:T.font, fontWeight:700, fontSize:11, color:T.inkMute, textAlign:'center', marginTop:6 }}>Még {TORTA_CATS.length - doneCats} kategória hiányzik — csak teljes értékelés küldhető el.</div>}
                          {changed && tortaRatingComplete(stored) && <div data-torta-unsent style={{ fontFamily:T.font, fontWeight:700, fontSize:11, color:T.coral, textAlign:'center', marginTop:6 }}>A módosítás még nincs elküldve — az előző értékelésed számít.</div>}
                        </React.Fragment>
                      )}
                    </div>
                  )}""")

# ── a többi vendég egyéni pontja a lezárásig rejtve ──
rep("""                            {tortaGuestIds(ev, tortaTeams).filter(pid => tortaRatingSum(sc[pid]) > 0).map(pid => {
                              const pr = profiles.find(p => p.id === pid);
                              return (
                                <div key={pid} style={{ display:'flex', alignItems:'center', gap:5 }}>
                                  <Avatar pr={pr} size={18} />
                                  <span style={{ fontFamily:T.font, fontWeight:700, fontSize:11.5, color:T.ink }}>{pr ? pr.name : '?'}</span>
                                  <span style={{ fontFamily:T.font, fontWeight:800, fontSize:11.5, color:T.inkSoft }}>{tortaRatingSum(sc[pid])}{tortaRatingComplete(sc[pid]) ? '' : '…'}</span>
                                </div>""",
"""                            {tortaGuestIds(ev, tortaTeams).filter(pid => tortaRatingSum(sc[pid]) > 0).map(pid => {
                              const pr = profiles.find(p => p.id === pid);
                              // ⚠️ v10.488: más egyéni pontja csak a LEZÁRT estén látszik — addig csak a saját
                              const showNum = ev.locked || pid === who;
                              return (
                                <div key={pid} data-torta-guestscore={pid} data-torta-guestnum={showNum ? '1' : '0'} style={{ display:'flex', alignItems:'center', gap:5 }}>
                                  <Avatar pr={pr} size={18} />
                                  <span style={{ fontFamily:T.font, fontWeight:700, fontSize:11.5, color:T.ink }}>{pr ? pr.name : '?'}</span>
                                  {showNum
                                    ? <span style={{ fontFamily:T.font, fontWeight:800, fontSize:11.5, color:T.inkSoft }}>{tortaRatingSum(sc[pid])}{tortaRatingComplete(sc[pid]) ? '' : '…'}</span>
                                    : <span style={{ fontFamily:T.font, fontWeight:700, fontSize:11, color:T.inkMute }}>{tortaRatingComplete(sc[pid]) ? 'értékelt' : 'folyamatban'}</span>}
                                </div>""")

open(P, 'w', encoding='utf-8').write(s)
print('ok')
