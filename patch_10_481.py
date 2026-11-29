# v10.481 — DNR a tortán: képek az estékről. Az este résztvevői (házigazda + a két vendégpáros)
# tölthetnek fel, mindenki láthatja. Két gyűjtemény: `tortaPhotos` (bélyeg + meta — ezt figyeli a
# képernyő) és `tortaPhotoFull` (a teljes kép — CSAK megnyitáskor töltődik le).
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.480';", "const APP_VERSION = 'v10.481';")

# ── modul-szintű segédek ──
rep("""// Egy alkalom összpontja: csak a jogosult vendégek értékelése számít""",
"""// ── v10.481: képek az estékről ──────────────────────────────────────────────────────
// ⚠️ KÉT gyűjtemény: a `tortaPhotos` csak a bélyeget (≈30 KB) és a metát viszi — ezt figyeli
// a képernyő, így 50 kép sem tölt le 50 teljes fotót. A teljes kép a `tortaPhotoFull/<ugyanaz az
// id>`-ben ül, és csak a nézegetőben, megnyitáskor töltődik le (`_tortaFullCache`).
// A teljes kép ÍRÓDIK ELŐBB: így a listában csak olyan bélyeg jelenik meg, aminek már megvan a
// teljes párja. ⚠️ A Firestore-szabályoknak mindkét gyűjteményt engedniük kell.
const TORTA_THUMB_SIDE = 420;
const _tortaFullCache = {};
// Ki tölthet fel: az este résztvevői — a házigazda-páros ÉS a két vendégpáros.
function tortaParticipantIds(ev, teams) {
  const host = (teams || []).find(t => ev && t.id === ev.hostId);
  const out = (host && Array.isArray(host.members) ? host.members : []).filter(Boolean);
  tortaGuestIds(ev, teams).forEach(pid => { if (!out.includes(pid)) out.push(pid); });
  return out;
}
function tortaMakeThumb(file) {
  return revealLoadImage(file).then(img => {
    const W = img.width || img.naturalWidth, H = img.height || img.naturalHeight;
    if (!W || !H) throw new Error('decode');
    const k = Math.min(1, TORTA_THUMB_SIDE / Math.max(W, H));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    const ctx = c.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height);
    if (img.close) { try { img.close(); } catch(e) {} }
    return canvasToCompressedURL(c, 0.72);
  });
}
function tortaUploadPhoto(file, evId, by, name) {
  return Promise.all([revealCompress(file), tortaMakeThumb(file)]).then(([full, th]) => {
    if (typeof firebase === 'undefined') throw new Error('offline');
    const db = firebase.firestore();
    const ref = db.collection('tortaPhotos').doc();
    return db.collection('tortaPhotoFull').doc(ref.id).set({ ev: evId, src: full.src })
      .then(() => ref.set({ ev: evId, th, w: full.w, h: full.h, at: Date.now(), by: by || '', name: String(name || '').slice(0, 40) }));
  });
}
function tortaDeletePhoto(p) {
  if (!p || typeof firebase === 'undefined') return Promise.resolve();
  const db = firebase.firestore();
  delete _tortaFullCache[p.id];
  return Promise.all([db.collection('tortaPhotos').doc(p.id).delete(), db.collection('tortaPhotoFull').doc(p.id).delete()]).catch(() => {});
}
// Teljes képernyős nézegető — modul-szintű (v10.335: a törzsben minden render újramountolná).
function TortaPhotoViewer({ photos, start, who, onClose }) {
  const [i, setI] = React.useState(start || 0);
  const [full, setFull] = React.useState({});
  const [askDel, setAskDel] = React.useState(false);
  const n = photos.length;
  const idx = Math.max(0, Math.min(i, n - 1));
  const p = photos[idx];
  const touch = React.useRef(null);
  React.useEffect(() => { if (!n) onClose(); }, [n]);
  React.useEffect(() => {
    setAskDel(false);
    if (!p) return;
    if (_tortaFullCache[p.id]) { setFull(f => Object.assign({}, f, { [p.id]: _tortaFullCache[p.id] })); return; }
    if (typeof firebase === 'undefined') return;
    firebase.firestore().collection('tortaPhotoFull').doc(p.id).get().then(d => {
      const src = d && d.exists && d.data() && d.data().src;
      if (src) { _tortaFullCache[p.id] = src; setFull(f => Object.assign({}, f, { [p.id]: src })); }
    }).catch(() => {});
  }, [p && p.id]);
  React.useEffect(() => {
    const k = e => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight') setI(v => Math.min(n - 1, v + 1)); else if (e.key === 'ArrowLeft') setI(v => Math.max(0, v - 1)); };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [n]);
  if (!p) return null;
  const src = full[p.id] || p.th;
  const navBtn = (dir, dis) => (
    <button type="button" data-torta-viewernav={dir} disabled={dis} aria-label={dir === 'prev' ? 'Előző kép' : 'Következő kép'}
      onClick={() => setI(v => Math.max(0, Math.min(n - 1, v + (dir === 'prev' ? -1 : 1))))}
      style={{ width:52, height:52, borderRadius:'50%', border:'none', background:'rgba(255,255,255,0.12)', color:'#fff', fontSize:26, fontWeight:900, cursor: dis ? 'default' : 'pointer', opacity: dis ? 0.3 : 1, display:'grid', placeItems:'center' }}>{dir === 'prev' ? '‹' : '›'}</button>
  );
  return (
    <div data-torta-viewer style={{ position:'fixed', inset:0, zIndex:95, background:'#0B0B10', display:'flex', flexDirection:'column', paddingTop:'env(safe-area-inset-top)', paddingBottom:'env(safe-area-inset-bottom)', boxSizing:'border-box' }}
      onTouchStart={e => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={e => { const x0 = touch.current; touch.current = null; if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; if (dx < -50) setI(v => Math.min(n - 1, v + 1)); else if (dx > 50) setI(v => Math.max(0, v - 1)); }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px' }}>
        <button type="button" data-torta-viewerclose onClick={onClose} aria-label="Bezárás" style={{ width:40, height:40, borderRadius:'50%', border:'none', background:'rgba(255,255,255,0.12)', color:'#fff', fontSize:20, fontWeight:900, cursor:'pointer' }}>✕</button>
        <div style={{ flex:1, minWidth:0 }}>
          <div data-torta-viewerpos style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:'#fff' }}>{idx + 1} / {n}</div>
          <div style={{ fontFamily:T.font, fontWeight:700, fontSize:11.5, color:'rgba(255,255,255,0.65)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{p.name || 'Ismeretlen'}{p.at ? ' · ' + new Date(p.at).toLocaleDateString('hu-HU', { month:'short', day:'numeric' }) : ''}</div>
        </div>
        {who && p.by === who && (
          <button type="button" data-torta-photodel={askDel ? 'confirm' : 'ask'} onClick={() => { if (!askDel) { setAskDel(true); return; } tortaDeletePhoto(p); setAskDel(false); }}
            style={{ height:36, padding:'0 14px', borderRadius:999, border:'none', background: askDel ? '#E05040' : 'rgba(255,255,255,0.12)', color:'#fff', fontFamily:T.font, fontWeight:800, fontSize:12.5, cursor:'pointer' }}>{askDel ? 'Biztos? Törlés' : 'Törlés'}</button>
        )}
      </div>
      <div style={{ flex:1, minHeight:0, display:'grid', placeItems:'center', padding:'0 10px' }}>
        <img data-torta-viewerimg={full[p.id] ? 'full' : 'thumb'} src={src} alt="" style={{ maxWidth:'100%', maxHeight:'100%', objectFit:'contain', borderRadius:6 }} />
      </div>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:24, padding:'12px 0 14px' }}>
        {navBtn('prev', idx === 0)}
        {navBtn('next', idx >= n - 1)}
      </div>
    </div>
  );
}
// Egy alkalom összpontja: csak a jogosult vendégek értékelése számít""")

# ── állapot + feliratkozás ──
rep("""  const [tortaDraw, setTortaDraw] = React.useState(null);""",
"""  const [tortaDraw, setTortaDraw] = React.useState(null);
  const [tortaPhotos, setTortaPhotos] = React.useState([]);   // v10.481: képek az estékről (bélyeg + meta)
  const [photoBusy, setPhotoBusy] = React.useState(null);     // { ev, done, n }
  const [photoErr, setPhotoErr] = React.useState(null);       // { ev, msg }
  const [photoView, setPhotoView] = React.useState(null);     // { ev, idx }
  const photoInputRef = React.useRef(null);
  const photoTargetRef = React.useRef(null);""")
rep("""  const mode = bingoScreenMode(app, cfg, deepLink);""",
"""  const mode = bingoScreenMode(app, cfg, deepLink);
  // v10.481: a képeket csak a Tortán figyeli (a Bingó/Tipp nem tölt le semmit)
  React.useEffect(() => {
    if (!db || mode !== 'torta') return;
    const un = db.collection('tortaPhotos').onSnapshot(snap => {
      const list = snap.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(p => p && p.ev && p.th);
      list.sort((a, b) => (a.at || 0) - (b.at || 0) || (a.id < b.id ? -1 : 1));
      setTortaPhotos(list);
    }, () => {});
    return () => { try { un(); } catch(e) {} };
  }, [mode]);""")

# ── a kártya alján: képcsík + feltöltés ──
rep("""                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </React.Fragment>
            )}
            <div style={{ fontFamily:T.font, fontSize:10.5, color:T.inkMute, textAlign:'center', marginTop:12, lineHeight:1.5 }}>Minden vendég""",
"""                          </div>
                        )}
                        {/* v10.481: képek az estéről — a résztvevők töltenek fel, mindenki látja */}
                        {(() => {
                          const evPh = tortaPhotos.filter(p => p.ev === ev.id);
                          const canUp = !!(canEdit && tortaParticipantIds(ev, tortaTeams).includes(who));
                          if (!evPh.length && !canUp) return null;
                          const busy = photoBusy && photoBusy.ev === ev.id;
                          return (
                            <div data-torta-photos={ev.id} style={{ marginTop:10, paddingTop:10, borderTop:`1px solid ${T.inkMute}1f` }}>
                              <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom: evPh.length ? 8 : 0 }}>
                                <span style={{ fontFamily:T.font, fontWeight:800, fontSize:11.5, color:T.inkSoft }}>📷 Képek az estéről{evPh.length ? ` · ${evPh.length}` : ''}</span>
                                <div style={{ flex:1 }} />
                                {canUp && (
                                  <button type="button" data-torta-photoadd={ev.id} disabled={!!photoBusy} onClick={() => { photoTargetRef.current = ev.id; setPhotoErr(null); if (photoInputRef.current) photoInputRef.current.click(); }}
                                    style={{ height:32, padding:'0 12px', borderRadius:999, border:'none', background: photoBusy ? T.mintSoft : T.mint, color:'#fff', fontFamily:T.font, fontWeight:800, fontSize:12, cursor: photoBusy ? 'default' : 'pointer', flexShrink:0, whiteSpace:'nowrap' }}>
                                    {busy ? `Feltöltés… ${photoBusy.done}/${photoBusy.n}` : '+ Kép feltöltése'}
                                  </button>
                                )}
                              </div>
                              {evPh.length > 0 && (
                                <div data-torta-strip style={{ display:'flex', gap:6, overflowX:'auto', WebkitOverflowScrolling:'touch', paddingBottom:2 }}>
                                  {evPh.map((p, i) => (
                                    <button key={p.id} type="button" data-torta-thumb={p.id} onClick={() => setPhotoView({ ev: ev.id, idx: i })} aria-label={`${i + 1}. kép megnyitása`}
                                      style={{ width:68, height:68, flexShrink:0, padding:0, border:'none', borderRadius:10, overflow:'hidden', cursor:'pointer', background:T.surfaceMuted || T.bg }}>
                                      <img src={p.th} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} />
                                    </button>
                                  ))}
                                </div>
                              )}
                              {photoErr && photoErr.ev === ev.id && <div data-torta-photoerr style={{ fontFamily:T.font, fontWeight:700, fontSize:11, color:T.coral, marginTop:6 }}>{photoErr.msg}</div>}
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              </React.Fragment>
            )}
            {/* v10.481: a feltöltő mező és a nézegető — a kártyáktól függetlenül a DOM-ban */}
            <input ref={photoInputRef} data-torta-photoinput type="file" accept="image/*" multiple style={{ display:'none' }}
              onChange={e => {
                const files = Array.from(e.target.files || []); e.target.value = '';
                const evId = photoTargetRef.current; if (!files.length || !evId) return;
                const nm = (whoProf && whoProf.name) || '';
                let done = 0, bad = 0;
                setPhotoBusy({ ev: evId, done: 0, n: files.length });
                // egymás után: párhuzamosan egy telefon memóriája elfogyhat (mint a Reveal-nél)
                files.reduce((pr, f) => pr.then(() => tortaUploadPhoto(f, evId, who, nm).catch(() => { bad++; }).then(() => { done++; setPhotoBusy({ ev: evId, done, n: files.length }); })), Promise.resolve())
                  .then(() => { setPhotoBusy(null); if (bad) setPhotoErr({ ev: evId, msg: bad === files.length ? 'Nem sikerült feltölteni a képet.' : `${bad} kép nem sikerült.` }); });
              }} />
            {photoView && (() => {
              const list = tortaPhotos.filter(p => p.ev === photoView.ev);
              return <TortaPhotoViewer key={photoView.ev + ':' + photoView.idx} photos={list} start={photoView.idx} who={who} onClose={() => setPhotoView(null)} />;
            })()}
            <div style={{ fontFamily:T.font, fontSize:10.5, color:T.inkMute, textAlign:'center', marginTop:12, lineHeight:1.5 }}>Minden vendég""")
open(P, 'w', encoding='utf-8').write(s)
print('OK')
