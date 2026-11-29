# v10.482 — DNR a tortán: videó is feltölthető az estéről. Storage SDK nincs, ezért a Gender Reveal
# darabolt útján (≈690 KB-os darabok a `tortaVideoPart` gyűjteményben); a meta (poszterkocka-bélyeg,
# hossz, darabszám) a `tortaPhotos`-ba kerül `kind:'video'`-val, és UTOLJÁRA íródik.
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.481';", "const APP_VERSION = 'v10.482';")

# ── törlés: videónál a darabok is ──
rep("""function tortaDeletePhoto(p) {
  if (!p || typeof firebase === 'undefined') return Promise.resolve();
  const db = firebase.firestore();
  delete _tortaFullCache[p.id];
  return Promise.all([db.collection('tortaPhotos').doc(p.id).delete(), db.collection('tortaPhotoFull').doc(p.id).delete()]).catch(() => {});
}""",
"""function tortaDeletePhoto(p) {
  if (!p || typeof firebase === 'undefined') return Promise.resolve();
  const db = firebase.firestore();
  delete _tortaFullCache[p.id];
  if (p.kind === 'video') {
    if (_tortaVidCache[p.id]) { try { URL.revokeObjectURL(_tortaVidCache[p.id]); } catch(e) {} delete _tortaVidCache[p.id]; }
    // a meta megy ELŐBB: a listából rögtön eltűnik, a darabok utána
    return db.collection('tortaPhotos').doc(p.id).delete().then(() => tortaWipeVideoParts(db, p.id, p.n || 0)).catch(() => {});
  }
  return Promise.all([db.collection('tortaPhotos').doc(p.id).delete(), db.collection('tortaPhotoFull').doc(p.id).delete()]).catch(() => {});
}
// ── v10.482: videó az estéről ───────────────────────────────────────────────────────────
// A Gender Reveal darabolt útja (REVEAL_VIDEO_CHUNK ≈ 690 KB / darab, az 1 MB-os dokumentum-korlát
// alatt): `tortaVideoPart/<id>_NNN = { ev, vid, i, d:<base64> }`. A meta a `tortaPhotos/<id>`-ben
// (`kind:'video'`, poszterkocka-bélyeg, hossz, darabszám) — ⚠️ CSAK az összes darab UTÁN íródik,
// így a listában félkész videó nem jelenik meg. A nézegető megnyitáskor rakja össze (Blob-URL).
const TORTA_VIDEO_MAX = 100 * 1024 * 1024;
const _tortaVidCache = {};
function tortaIsVideo(f) { return !!f && (/^video\\//.test(f.type || '') || /\\.(mp4|mov|m4v|webm|3gp)$/i.test(f.name || '')); }
function tortaFmtDur(sec) { sec = Math.max(0, Math.round(sec || 0)); return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); }
// Poszterkocka: a videó ~0,1 mp-es képkockája bélyegnek. Ha a böngésző nem tudja dekódolni (pl. HEVC
// .mov asztali Chrome-on), a videó attól még felmegy — bélyeg nélkül, sötét ▶ csempével.
function tortaVideoPoster(file) {
  return new Promise(res => {
    let url = null, fin = false, to = null;
    const v = document.createElement('video');
    const done = r => {
      if (fin) return; fin = true; clearTimeout(to);
      try { v.removeAttribute('src'); v.load(); } catch(e) {}
      if (url) try { URL.revokeObjectURL(url); } catch(e) {}
      res(r || { th:'', w:0, h:0, dur:0 });
    };
    to = setTimeout(() => done(null), 8000);
    try { url = URL.createObjectURL(file); } catch(e) { done(null); return; }
    v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto';
    v.onerror = () => done(null);
    v.onloadedmetadata = () => {
      const d = isFinite(v.duration) ? v.duration : 0;
      try { v.currentTime = d ? Math.min(0.1, d / 2) : 0.1; } catch(e) { done(null); }
    };
    v.onseeked = () => {
      const W = v.videoWidth, H = v.videoHeight, d = isFinite(v.duration) ? v.duration : 0;
      if (!W || !H) { done({ th:'', w:0, h:0, dur:d }); return; }
      try {
        const k = Math.min(1, TORTA_THUMB_SIDE / Math.max(W, H));
        const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
        const ctx = c.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(v, 0, 0, c.width, c.height);
        done({ th: canvasToCompressedURL(c, 0.72), w: W, h: H, dur: d });
      } catch(e) { done({ th:'', w:W, h:H, dur:d }); }
    };
    v.src = url; try { v.load(); } catch(e) {}
  });
}
function tortaWipeVideoParts(db, id, n) {
  let p = Promise.resolve();
  for (let i = 0; i < n; i++) p = p.then(() => db.collection('tortaVideoPart').doc(revealVideoPartId(id, i)).delete().catch(() => {}));
  return p;
}
function tortaUploadVideo(file, evId, by, name, onProg) {
  if (typeof firebase === 'undefined') return Promise.reject(new Error('offline'));
  if (file.size > TORTA_VIDEO_MAX) return Promise.reject(new Error('A videó legfeljebb ' + Math.round(TORTA_VIDEO_MAX / 1048576) + ' MB lehet.'));
  const db = firebase.firestore();
  const ref = db.collection('tortaPhotos').doc(), id = ref.id;
  const CH = REVEAL_VIDEO_CHUNK, size = file.size, n = Math.max(1, Math.ceil(size / CH));
  return tortaVideoPoster(file).then(pv => {
    // ⚠️ darabonként olvasunk (file.slice) — egy nagy videó egyben + base64-ben a telefon memóriáját vinné el
    let p = Promise.resolve();
    for (let i = 0; i < n; i++) p = p
      .then(() => file.slice(i * CH, Math.min(size, (i + 1) * CH)).arrayBuffer())
      .then(b => { const d = revealB64(new Uint8Array(b)); return revealRetry(() => db.collection('tortaVideoPart').doc(revealVideoPartId(id, i)).set({ ev: evId, vid: id, i, d }), 3); })
      .then(() => onProg && onProg((i + 1) / n));
    return p
      .then(() => ref.set({ ev: evId, kind:'video', th: pv.th || '', w: pv.w || 0, h: pv.h || 0, dur: pv.dur || 0, n, type: file.type || 'video/mp4', size,
        at: Date.now(), by: by || '', name: String(name || '').slice(0, 40) }))
      .catch(e => tortaWipeVideoParts(db, id, n).then(() => { throw e; }));
  });
}
// A nézegető: id alapján, 4 szálon tölti a darabokat, és egy Blob-URL-be rakja (gyorsítótárazva).
function tortaLoadVideo(p, onPct) {
  if (_tortaVidCache[p.id]) return Promise.resolve(_tortaVidCache[p.id]);
  if (typeof firebase === 'undefined') return Promise.reject(new Error('offline'));
  const db = firebase.firestore(), n = p.n || 0, bins = new Array(n);
  let next = 0, done = 0;
  const worker = () => {
    if (next >= n) return Promise.resolve();
    const i = next++;
    return revealRetry(() => db.collection('tortaVideoPart').doc(revealVideoPartId(p.id, i)).get(), 3).then(snap => {
      const x = snap && snap.exists ? snap.data() : null;
      if (!x || x.vid !== p.id || !x.d) throw new Error('hiányos');
      bins[i] = revealUnB64(x.d); done++;
      if (onPct) onPct(Math.round(done * 100 / n));
    }).then(worker);
  };
  return Promise.all([0, 1, 2, 3].map(worker)).then(() => {
    if (!n || done !== n) throw new Error('hiányos');
    const url = URL.createObjectURL(new Blob(bins, { type: p.type || 'video/mp4' }));
    _tortaVidCache[p.id] = url;
    return url;
  });
}""")

# ── nézegető: videó ──
rep("""  const [askDel, setAskDel] = React.useState(false);
  const n = photos.length;
  const idx = Math.max(0, Math.min(i, n - 1));
  const p = photos[idx];
  const touch = React.useRef(null);
  React.useEffect(() => { if (!n) onClose(); }, [n]);
  React.useEffect(() => {
    setAskDel(false);
    if (!p) return;
    if (_tortaFullCache[p.id])""",
"""  const [askDel, setAskDel] = React.useState(false);
  const [vid, setVid] = React.useState({});   // v10.482: { [id]: { url, pct, failed, bad } }
  const n = photos.length;
  const idx = Math.max(0, Math.min(i, n - 1));
  const p = photos[idx];
  const touch = React.useRef(null);
  React.useEffect(() => { if (!n) onClose(); }, [n]);
  React.useEffect(() => {
    setAskDel(false);
    if (!p) return;
    if (p.kind === 'video') {
      const put = o => setVid(v => Object.assign({}, v, { [p.id]: Object.assign({}, v[p.id], o) }));
      if (_tortaVidCache[p.id]) { put({ url: _tortaVidCache[p.id] }); return; }
      put({ pct: 0, failed: false });
      tortaLoadVideo(p, pct => put({ pct })).then(url => put({ url })).catch(() => put({ failed: true }));
      return;
    }
    if (_tortaFullCache[p.id])""")

rep("""    const k = e => { if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight')""",
"""    // a videó saját nyíl-kezelése (tekerés) mellett ne lapozzon
    const k = e => { if (e.target && e.target.tagName === 'VIDEO' && e.key !== 'Escape') return; if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowRight')""")

rep("""  if (!p) return null;
  const src = full[p.id] || p.th;""",
"""  if (!p) return null;
  const src = full[p.id] || p.th;
  const isVid = p.kind === 'video', vs = vid[p.id] || {};""")

rep("""      onTouchStart={e => { touch.current = e.touches[0].clientX; }}""",
"""      onTouchStart={e => { touch.current = (e.target && e.target.tagName === 'VIDEO') ? null : e.touches[0].clientX; }}""")

rep("""          <div data-torta-viewerpos style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:'#fff' }}>{idx + 1} / {n}</div>""",
"""          <div data-torta-viewerpos style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:'#fff' }}>{idx + 1} / {n}{isVid ? ' · 🎬 ' + tortaFmtDur(p.dur) : ''}</div>""")

rep("""        <img data-torta-viewerimg={full[p.id] ? 'full' : 'thumb'} src={src} alt="" style={{ maxWidth:'100%', maxHeight:'100%', objectFit:'contain', borderRadius:6 }} />""",
"""        {isVid ? (
          vs.url && !vs.bad ? (
            <video key={p.id} data-torta-viewervideo src={vs.url} controls playsInline preload="auto" poster={p.th || undefined}
              onError={() => setVid(v => Object.assign({}, v, { [p.id]: Object.assign({}, v[p.id], { bad: true }) }))}
              style={{ maxWidth:'100%', maxHeight:'100%', borderRadius:6, background:'#000' }} />
          ) : (
            <div style={{ position:'relative', display:'grid', placeItems:'center', maxWidth:'100%', maxHeight:'100%' }}>
              {p.th ? <img src={p.th} alt="" style={{ maxWidth:'100%', maxHeight:'70vh', objectFit:'contain', borderRadius:6, opacity:0.45 }} /> : <div style={{ width:240, height:160, borderRadius:10, background:'rgba(255,255,255,0.06)' }} />}
              <div data-torta-videoload={vs.bad ? 'bad' : vs.failed ? 'failed' : 'loading'} style={{ position:'absolute', left:12, right:12, textAlign:'center', fontFamily:T.font, fontWeight:800, fontSize:14, color:'#fff', textShadow:'0 1px 6px rgba(0,0,0,0.7)' }}>
                {vs.bad ? 'Ezen az eszközön ez a videó nem játszható le.' : vs.failed ? 'Nem sikerült betölteni a videót.' : `Videó betöltése… ${vs.pct || 0}%`}
              </div>
            </div>
          )
        ) : (
          <img data-torta-viewerimg={full[p.id] ? 'full' : 'thumb'} src={src} alt="" style={{ maxWidth:'100%', maxHeight:'100%', objectFit:'contain', borderRadius:6 }} />
        )}""")

# ── lista: a videó-meta bélyeg nélkül is számít ──
rep(""".filter(p => p && p.ev && p.th);""", """.filter(p => p && p.ev && (p.th || p.kind === 'video'));""")

# ── kártya: felirat, gomb, bélyeg ──
rep("""<span style={{ fontFamily:T.font, fontWeight:800, fontSize:11.5, color:T.inkSoft }}>📷 Képek az estéről{evPh.length ? ` · ${evPh.length}` : ''}</span>""",
"""<span style={{ fontFamily:T.font, fontWeight:800, fontSize:11.5, color:T.inkSoft }}>📷 Képek, videók az estéről{evPh.length ? ` · ${evPh.length}` : ''}</span>""")
rep("""{busy ? `Feltöltés… ${photoBusy.done}/${photoBusy.n}` : '+ Kép feltöltése'}""",
"""{busy ? `Feltöltés… ${photoBusy.done}/${photoBusy.n}${photoBusy.pct != null ? ` · ${photoBusy.pct}%` : ''}` : '+ Kép / videó'}""")
rep("""                                    <button key={p.id} type="button" data-torta-thumb={p.id} onClick={() => setPhotoView({ ev: ev.id, idx: i })} aria-label={`${i + 1}. kép megnyitása`}
                                      style={{ width:68, height:68, flexShrink:0, padding:0, border:'none', borderRadius:10, overflow:'hidden', cursor:'pointer', background:T.surfaceMuted || T.bg }}>
                                      <img src={p.th} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} />
                                    </button>""",
"""                                    <button key={p.id} type="button" data-torta-thumb={p.id} data-torta-thumbkind={p.kind === 'video' ? 'video' : 'photo'} onClick={() => setPhotoView({ ev: ev.id, idx: i })} aria-label={`${i + 1}. ${p.kind === 'video' ? 'videó' : 'kép'} megnyitása`}
                                      style={{ position:'relative', width:68, height:68, flexShrink:0, padding:0, border:'none', borderRadius:10, overflow:'hidden', cursor:'pointer', background: p.kind === 'video' ? '#1B1B24' : (T.surfaceMuted || T.bg) }}>
                                      {p.th ? <img src={p.th} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} /> : null}
                                      {p.kind === 'video' && (
                                        <React.Fragment>
                                          <span aria-hidden="true" style={{ position:'absolute', left:'50%', top:'50%', width:26, height:26, marginLeft:-13, marginTop:-13, borderRadius:'50%', background:'rgba(0,0,0,0.55)', display:'grid', placeItems:'center' }}>
                                            <span style={{ width:0, height:0, marginLeft:3, borderTop:'6px solid transparent', borderBottom:'6px solid transparent', borderLeft:'10px solid #fff' }} />
                                          </span>
                                          {p.dur > 0 && <span style={{ position:'absolute', right:4, bottom:4, padding:'1px 5px', borderRadius:6, background:'rgba(0,0,0,0.6)', color:'#fff', fontFamily:T.font, fontWeight:800, fontSize:9.5 }}>{tortaFmtDur(p.dur)}</span>}
                                        </React.Fragment>
                                      )}
                                    </button>""")

# ── a feltöltő mező: kép VAGY videó ──
rep("""<input ref={photoInputRef} data-torta-photoinput type="file" accept="image/*" multiple style={{ display:'none' }}""",
"""<input ref={photoInputRef} data-torta-photoinput type="file" accept="image/*,video/*" multiple style={{ display:'none' }}""")
rep("""                let done = 0, bad = 0;
                setPhotoBusy({ ev: evId, done: 0, n: files.length });
                // egymás után: párhuzamosan egy telefon memóriája elfogyhat (mint a Reveal-nél)
                files.reduce((pr, f) => pr.then(() => tortaUploadPhoto(f, evId, who, nm).catch(() => { bad++; }).then(() => { done++; setPhotoBusy({ ev: evId, done, n: files.length }); })), Promise.resolve())
                  .then(() => { setPhotoBusy(null); if (bad) setPhotoErr({ ev: evId, msg: bad === files.length ? 'Nem sikerült feltölteni a képet.' : `${bad} kép nem sikerült.` }); });""",
"""                let done = 0, bad = 0; const msgs = [];
                setPhotoBusy({ ev: evId, done: 0, n: files.length });
                // egymás után: párhuzamosan egy telefon memóriája elfogyhat (mint a Reveal-nél)
                // v10.482: a videó darabolva megy fel, közben százalékot mutat
                const one = f => tortaIsVideo(f)
                  ? tortaUploadVideo(f, evId, who, nm, fr => setPhotoBusy({ ev: evId, done, n: files.length, pct: Math.round(fr * 100) }))
                  : tortaUploadPhoto(f, evId, who, nm);
                files.reduce((pr, f) => pr.then(() => one(f).catch(e => { bad++; msgs.push((e && e.message) || ''); }).then(() => { done++; setPhotoBusy({ ev: evId, done, n: files.length }); })), Promise.resolve())
                  .then(() => {
                    setPhotoBusy(null);
                    if (!bad) return;
                    const big = msgs.find(m => /MB lehet/.test(m));
                    setPhotoErr({ ev: evId, msg: big ? (bad > 1 ? `${big} (${bad} fájl nem sikerült.)` : big) : bad === files.length ? 'Nem sikerült feltölteni.' : `${bad} fájl nem sikerült.` });
                  });""")

open(P, 'w', encoding='utf-8').write(s)
print('ok')
