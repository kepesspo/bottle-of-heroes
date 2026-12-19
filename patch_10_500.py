# v10.500 — Benji kedvence: a megfejtés kiírva mindenkinek + a telefonon is látszik, ki mire szavazott
import io
p = 'app.src.html'
s = io.open(p, encoding='utf-8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.499'", "const APP_VERSION = 'v10.500'")

# ── Megfejtés-kártya: a host és a telefon UGYANEZT rajzolja (egy komponens) ──
rep("""const BENJI_LETTERS = ['A','B','C','D'];
""", """const BENJI_LETTERS = ['A','B','C','D'];
// Lakosság magyar alakban (a forrás millióban tárolja, KÖZELÍTŐ érték).
function benjiFmtPop(m) {
  const hu = (x, d) => x.toFixed(d).replace(/\\.0+$/, '').replace('.', ',');
  if (m >= 1000) return hu(m / 1000, 2).replace(/,?0+$/, '') + ' milliárd';
  if (m >= 1) return hu(m, m >= 100 ? 0 : 1) + ' millió';
  return Math.round(m * 1000).toLocaleString('hu-HU') + ' ezer';
}
// A felfedéskor mindenki látja a PONTOS megfejtést: az országot és a kért adatot.
function BenjiAnswerCard({ q, big }) {
  const c = BENJI_BY_ID[q.c] || {};
  const strong = (t) => <b data-benji-answer-value style={{ fontWeight:900, color:'#1E7A5A' }}>{t}</b>;
  let line;
  if (q.t === 'cap') line = <React.Fragment>{c.name} fővárosa: {strong(c.cap)}</React.Fragment>;
  else if (q.t === 'pop') line = <React.Fragment>{c.name} lakossága: kb. {strong(benjiFmtPop(c.pop))}</React.Fragment>;
  else if (q.t === 'flag') line = <React.Fragment>Ez {strong(c.name)} zászlaja</React.Fragment>;
  else line = <React.Fragment>Ez {strong(c.name)} körvonala</React.Fragment>;
  const sub = q.t === 'pop' ? 'Sáv: ' + BENJI_POP_BANDS[q.a] + (c.cap ? ' · Főváros: ' + c.cap : '')
    : q.t !== 'cap' && c.cap ? 'Főváros: ' + c.cap : null;
  return (
    <div data-benji-answer={q.c} style={{ width:'100%', display:'flex', alignItems:'center', gap: big ? 16 : 12, padding: big ? '14px 18px' : '11px 14px', borderRadius:18,
      background:'#DCF3EA', border:'2px solid #2E9E7633', boxSizing:'border-box' }}>
      <BenjiFlag id={q.c} h={big ? 46 : 34} />
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontFamily:T.font, fontWeight:900, fontSize:11.5, letterSpacing:'0.12em', color:'#2E9E76' }}>MEGFEJTÉS</div>
        <div data-benji-answer-line style={{ fontFamily:T.font, fontWeight:800, fontSize: big ? 21 : 16.5, color:'#14202F', lineHeight:1.25, overflowWrap:'anywhere' }}>{line}</div>
        {sub && <div style={{ fontFamily:T.font, fontWeight:700, fontSize: big ? 14 : 12.5, color:'#3C5A50', marginTop:2 }}>{sub}</div>}
      </div>
    </div>
  );
}
""")

# Host: a megfejtés a kérdés-lap alatt, felfedéskor.
rep("""      <BenjiQuestionCard q={q} big />
""", """      <BenjiQuestionCard q={q} big />
      {inReveal && <BenjiAnswerCard q={q} big />}
""")

# Telefon: megfejtés + a többiek avatarja az opciókon.
rep("""      <BenjiQuestionCard q={q} />
""", """      <BenjiQuestionCard q={q} />
      {inReveal && <BenjiAnswerCard q={q} />}
""")
rep("""          const state = inReveal ? (i === q.a ? 'right' : (res && res.a === i ? 'wrong' : null))
            : picked === i ? 'picked' : gone.includes(i) ? 'gone' : null;
          return <BenjiOption key={i} q={q} i={i} state={state}
""", """          const state = inReveal ? (i === q.a ? 'right' : (res && res.a === i ? 'wrong' : null))
            : picked === i ? 'picked' : gone.includes(i) ? 'gone' : null;
          // Felfedéskor a telefon is mutatja, ki mire szavazott (a host felfedésének eredményéből).
          const allRes = (st && st.res) || {};
          const who = inReveal ? (st.joined || []).filter(id => allRes[id] && allRes[id].a === i)
            .map(id => players.find(p => p.id === id)).filter(Boolean) : null;
          return <BenjiOption key={i} q={q} i={i} state={state} who={who}
""")

# Tesztfogódzó: kik vannak az opción (azonosítók).
rep("""        <span style={{ display:'flex', flexShrink:0 }}>
          {who.slice(0, 5)""", """        <span data-benji-who={who.map(p => p.id).join(',')} style={{ display:'flex', flexShrink:0 }}>
          {who.slice(0, 5)""")

# Fehér gyűrű: a színes (zöld/korall) gombon a hasonló színű avatar különben beleolvad.
rep("<PlayerAvatar player={p} size={26} /></span>)}", "<PlayerAvatar player={p} size={26} boxShadow=\"0 0 0 2px #fff\" /></span>)}")

io.open(p, 'w', encoding='utf-8').write(s)
print('OK')
