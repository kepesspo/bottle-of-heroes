# v10.491: Winter Wonderland — a kézírásos cím nem lóghat bele a „DNR A TORTÁN" sorba, és a két szó
# sem egymásba. A Great Vibes nagy „W"-jének hurka balra / felfelé kilóg a saját dobozából: egy sima
# szóköz kevés volt, és a felirat túl közel ült. A cím szavanként, flex-réssel (`WW_WORD_GAP`) áll.
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.490';", "const APP_VERSION = 'v10.491';")
rep("""// Havazás — canvas, modul-szintű""", """// v10.491: a kézírásos cím SZAVANKÉNT. A Great Vibes nagy „W"-jének hurka balra kilóg a saját
// dobozából, és egy sima szóköz mellett belelógott az előző szó végébe (Winter|Wonderland). A rés a
// `WW_WORD_GAP` (flex columnGap) — a szerkeszthető címre is (bármilyen szavakra) ugyanúgy él.
const WW_WORD_GAP = '0.36em';
function wwTitleWords(text, nowrap) {
  return (
    <span data-ww-titlewords style={{ display:'flex', flexWrap: nowrap ? 'nowrap' : 'wrap', justifyContent:'center', columnGap: WW_WORD_GAP, rowGap:'0.05em' }}>
      {String(text || '').split(/\\s+/).filter(Boolean).map((w, i) => <span key={i} data-ww-titleword style={{ whiteSpace:'nowrap' }}>{w}</span>)}
    </span>
  );
}

// Havazás — canvas, modul-szintű""")
# kapu
rep("""        <div style={{ fontFamily:WW_SCRIPT, fontSize:'min(7.2vh, 12.5vw)', lineHeight:1, color:WW_FROST, textShadow:'0 0 24px rgba(170,215,255,0.5)', textAlign:'center' }}>Winter Wonderland</div>""",
    """        <div data-ww-gatetitle style={{ fontFamily:WW_SCRIPT, fontSize:'min(7.2vh, 12.5vw)', lineHeight:1.1, marginTop:'1vh', color:WW_FROST, textShadow:'0 0 24px rgba(170,215,255,0.5)', textAlign:'center' }}>{wwTitleWords('Winter Wonderland')}</div>""")
# TV fejléc
rep("""letterSpacing:'0.5em', paddingLeft:'0.5em', textTransform:'uppercase', color:WW_GOLD }}>{menu.subtitle}</div> : null}
          <div data-ww-title style={{ fontFamily:WW_SCRIPT, fontSize: wide ? '11.5vh' : 'min(9vh, 14vw)', lineHeight:1.02,""",
    """letterSpacing:'0.5em', paddingLeft:'0.5em', textTransform:'uppercase', color:WW_GOLD, marginBottom: wide ? '2.4vh' : '1.6vh' }}>{menu.subtitle}</div> : null}
          <div data-ww-title style={{ fontFamily:WW_SCRIPT, fontSize: wide ? '11vh' : 'min(9vh, 14vw)', lineHeight:1.1,""")
rep("""whiteSpace: wide ? 'nowrap' : 'normal' }}>{menu.title}</div>""", """whiteSpace: wide ? 'nowrap' : 'normal' }}>{wwTitleWords(menu.title, wide)}</div>""")
# telefon
rep("""textTransform:'uppercase', color:WW_GOLD, marginTop:8 }}>{menu.subtitle}</div> : null}
          <div data-ww-title style={{ fontFamily:WW_SCRIPT, fontSize:'min(15vw, 64px)', lineHeight:1.05,""",
    """textTransform:'uppercase', color:WW_GOLD, marginTop:8, marginBottom:14 }}>{menu.subtitle}</div> : null}
          <div data-ww-title style={{ fontFamily:WW_SCRIPT, fontSize:'min(15vw, 64px)', lineHeight:1.1,""")
rep("""color:WW_FROST, textShadow:'0 0 22px rgba(170,215,255,0.5)' }}>{menu.title}</div>""",
    """color:WW_FROST, textShadow:'0 0 22px rgba(170,215,255,0.5)' }}>{wwTitleWords(menu.title)}</div>""")
open(P, 'w', encoding='utf-8').write(s)
print('ok')
