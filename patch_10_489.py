# v10.489 — Kényszerített frissítés, ami tényleg a LEGÚJABB buildet hozza, és a zárt appokat is eléri.
# Eddig: `location.reload()` — a service worker (stale-while-revalidate) a gyorsítótárból a RÉGI
# index.html-t adta vissza, tehát az újratöltés gyakran ugyanazt a verziót futtatta; és csak a
# NYITVA lévő appok kapták meg (ts > betöltés ideje). Most:
#   - `bohHardReload()`: minden cache törlése + SW frissítés + cache-törő paraméteres navigáció (`_fr`),
#     amit a head első szkriptje azonnal levesz az URL-ről;
#   - az eszköz megjegyzi az utoljára teljesített kérést (`boh_force_seen`), így egy zárt app a
#     KÖVETKEZŐ megnyitáskor hajtja végre (ha még nem tette). Friss eszközön csak megjegyzi.
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.488';", "const APP_VERSION = 'v10.489';")

# head: a cache-törő paraméter le az URL-ről (mielőtt bármi más olvasná a query-t)
rep("""      var q = new URLSearchParams(location.search);
      var raw = (q.get('screen') || '').trim().toLowerCase();
      if (!raw) return;
      var canon = ALIAS[raw];
      if (canon === undefined || canon === raw) return;   // ismeretlen vagy mar jo
      if (canon) q.set('screen', canon); else q.delete('screen');""",
"""      var q = new URLSearchParams(location.search);
      // v10.489: a kényszerített frissítés cache-törő paramétere — csak a hálózati kérésnek kell
      var bust = q.has('_fr'); if (bust) q.delete('_fr');
      var raw = (q.get('screen') || '').trim().toLowerCase();
      var canon = raw ? ALIAS[raw] : undefined;
      if (canon === undefined || canon === raw) {           // ismeretlen vagy mar jo
        if (!bust) return;
      } else if (canon) q.set('screen', canon); else q.delete('screen');""")

rep("""  window.triggerForceReload = function() {
    return db.collection('config').doc('forceReload').set({ ts: Date.now() });
  };
  window._bohLoadTs = Date.now();
  try {
    db.collection('config').doc('forceReload').onSnapshot(function(d) {
      var ts = d.exists && d.data().ts;
      if (ts && ts > window._bohLoadTs) { location.reload(); }
    });
  } catch(e) {}""",
"""  window.triggerForceReload = function() {
    var ts = Date.now();
    // a kiküldő eszköz is újratölt (az onSnapshot-ból) — a `seen`-t NEM írjuk előre
    return db.collection('config').doc('forceReload').set({ ts: ts });
  };
  // v10.489: a valódi frissítés — a sima `location.reload()` a service worker gyorsítótárából a RÉGI
  // buildet adta vissza. Minden cache törlése → SW frissítés → cache-törő navigáció (a HTTP-cache-t
  // is megkerüli). Az `_fr` paramétert a head első szkriptje rögtön leveszi az URL-ről.
  window.bohHardReload = function() {
    if (window.__bohHardReloading) return;
    window.__bohHardReloading = true;
    var go = function() {
      try {
        var u = new URL(location.href);
        u.searchParams.set('_fr', String(Date.now()));
        location.replace(u.toString());
      } catch(e) { location.reload(); }
    };
    var steps = [];
    try { if (window.caches && caches.keys) steps.push(caches.keys().then(function(ks) { return Promise.all(ks.map(function(k) { return caches.delete(k); })); })); } catch(e) {}
    try { if (navigator.serviceWorker && navigator.serviceWorker.getRegistrations) steps.push(navigator.serviceWorker.getRegistrations().then(function(rs) { return Promise.all(rs.map(function(r) { return r.update().catch(function(){}); })); })); } catch(e) {}
    // legfeljebb 2,5 mp-et várunk — egy beragadt SW se tartsa vissza
    Promise.race([Promise.all(steps).catch(function(){}), new Promise(function(r) { setTimeout(r, 2500); })]).then(go, go);
  };
  window._bohLoadTs = Date.now();
  try {
    db.collection('config').doc('forceReload').onSnapshot(function(d) {
      var ts = d.exists && d.data().ts;
      if (!ts) return;
      var seen = 0;
      try { seen = +(localStorage.getItem('boh_force_seen') || 0); } catch(e) {}
      // Friss eszköz (még sosem látott kérést): már az aktuális buildet futtatja — csak megjegyezzük.
      // Kivétel: ha a kérés a MOSTANI betöltés után jött (nyitott app), azt végrehajtjuk.
      if (!seen && ts <= window._bohLoadTs) { try { localStorage.setItem('boh_force_seen', String(ts)); } catch(e) {} return; }
      if (ts <= seen) return;
      // ELŐBB jegyezzük meg — ha a hálózat még a régit adná, se kerüljön végtelen újratöltésbe
      try { localStorage.setItem('boh_force_seen', String(ts)); } catch(e) {}
      window.bohHardReload();
    });
  } catch(e) {}""")

rep("""        <div style={{ fontFamily:T.font, fontSize:12, color:T.sub, marginBottom:12 }}>Minden megnyitott app azonnal újratölt — deploy után hasznos, ha valakinél régi verzió ragadt be.</div>""",
"""        <div style={{ fontFamily:T.font, fontSize:12, color:T.sub, marginBottom:12 }}>Minden készülék a legfrissebb verzióra áll: a nyitva lévők azonnal, a bezártak a következő megnyitáskor. A gyorsítótárat is törli, tehát nem a régi buildet tölti újra. Ez az eszköz: <b>{APP_VERSION}</b>.</div>""")

rep("""  if (done) return <div style={{ fontFamily:T.font, fontSize:13, color:T.mint, fontWeight:800, textAlign:'center', padding:'8px 0' }}>✓ Frissítés kiküldve (ez az eszköz is újratölt…)</div>;""",
"""  if (done) return <div data-force-reload-done style={{ fontFamily:T.font, fontSize:13, color:T.mint, fontWeight:800, textAlign:'center', padding:'8px 0' }}>Frissítés kiküldve — ez az eszköz is újratölt…</div>;""")

open(P, 'w', encoding='utf-8').write(s)
print('ok')
