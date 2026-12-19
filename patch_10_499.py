# v10.499 — Benji kedvence: a válasz módosítható, amíg van idő és nem válaszolt mindenki
import io
p = 'app.src.html'
s = io.open(p, encoding='utf-8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.498'", "const APP_VERSION = 'v10.499'")

# A telefon maga is látja, hogy mindenki válaszolt-e (a saját helyi válaszával együtt).
rep("""  const helped = !!(my && my.h);
""", """  const helped = !!(my && my.h);
  // Mindenki válaszolt? Ekkor a válasz lezárul (a host fél másodperc múlva felfed).
  const allIn = (() => {
    const js = (st && st.joined) || []; const am = room.benjiAns || {};
    if (!js.length) return false;
    return js.every(id => {
      const a = id === selId ? my : am[id];
      return a && a.qi === qi && a.a !== null && a.a !== undefined;
    });
  })();
""")

# Módosítás: amíg van idő és nem válaszolt mindenki, másik opcióra lehet váltani.
rep("const answer = (i) => { if (picked !== null || phase !== 'q' || left <= 0) return; send(i, helped); };",
    "const canChange = phase === 'q' && left > 0 && !allIn;\n"
    "  const answer = (i) => { if (!canChange || i === picked) return; send(i, helped); };")

rep("onClick={isIn && !inReveal && picked === null && left > 0 && !gone.includes(i) ? () => answer(i) : null} />;",
    "onClick={isIn && !inReveal && canChange && picked !== i && !gone.includes(i) ? () => answer(i) : null} />;")

rep("""      {!inReveal && picked !== null && <div data-benji-sent style={{ fontFamily:T.font, fontWeight:800, fontSize:14, color:T.inkSoft }}>Beküldve — várjuk a többieket…</div>}""",
    """      {!inReveal && picked !== null && (
        <div data-benji-sent={canChange ? 'open' : 'locked'} style={{ textAlign:'center', fontFamily:T.font, fontWeight:800, fontSize:14, color:T.inkSoft }}>
          {canChange ? 'Beküldve — várjuk a többieket…' : 'Mindenki válaszolt — jön a megoldás…'}
          {canChange && <div style={{ fontWeight:600, fontSize:12.5, color:T.inkMute, marginTop:3 }}>Amíg nem válaszolt mindenki, másikra is nyomhatsz.</div>}
        </div>
      )}""")

# ⚠️ A felfedés időzítője a LEGFRISSEBB válaszokat olvassa (ref), nem az effekt
# lefutásakor rögzített closure-t — különben lejáratkor (vagy egy utolsó pillanatos
# módosításnál) a kérdés eleji, üres válaszokkal könyvelne.
rep("""  React.useEffect(() => {
    if (phase !== 'q' || !q) return;
    if (allAnswered) { const t = setTimeout(reveal, 500); return () => clearTimeout(t); }
    const t = setTimeout(reveal, Math.max(0, st.qAt + totalMs - Date.now()) + 300);""",
"""  const revealRef = React.useRef(reveal);
  revealRef.current = reveal;
  React.useEffect(() => {
    if (phase !== 'q' || !q) return;
    if (allAnswered) { const t = setTimeout(() => revealRef.current(), 500); return () => clearTimeout(t); }
    const t = setTimeout(() => revealRef.current(), Math.max(0, st.qAt + totalMs - Date.now()) + 300);""")

io.open(p, 'w', encoding='utf-8').write(s)
print('OK')
