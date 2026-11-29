# v10.484 — DNR a tortán: MINDIG kódot kér, és a pontok csak belépve látszanak. Kód nélkül a ranglista,
# az esték összpontja és a vendégenkénti pontok rejtve; aki kóddal belépett (a házigazda is), mindent lát.
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.483';", "const APP_VERSION = 'v10.484';")

# ── admin: a Tortán fülön nincs kapcsoló, csak a küldő URL ──
rep("""  const renderCodeGateAdmin = (onTxt, offTxt) => (""", """  const renderCodeGateAdmin = (onTxt, offTxt, fixedOn) => (""")
rep("""          <div style={{ fontFamily:T.font, fontSize:12, color:T.inkSoft, marginTop:2 }}>{tippRequireCode ? onTxt : offTxt}</div>
        </div>
        <Toggle on={tippRequireCode} onChange={() => { setTippRequireCode(v => !v); markDirty(); }} />
      </div>
      {tippRequireCode && (""",
"""          <div style={{ fontFamily:T.font, fontSize:12, color:T.inkSoft, marginTop:2 }}>{(fixedOn || tippRequireCode) ? onTxt : offTxt}</div>
        </div>
        {fixedOn ? <span data-admin-torta-codefixed style={{ fontFamily:T.font, fontWeight:800, fontSize:11, color:T.mintDeep || T.mint, background:T.mintSoft, borderRadius:999, padding:'4px 10px', flexShrink:0 }}>Mindig be</span>
          : <Toggle on={tippRequireCode} onChange={() => { setTippRequireCode(v => !v); markDirty(); }} />}
      </div>
      {(fixedOn || tippRequireCode) && (""")
rep("""{renderCodeGateAdmin('A pontozáshoz kód kell (e-mailben) · közös a Tipp appal', 'Bárki pontozhat kód nélkül · közös a Tipp appal')}""",
"""{renderCodeGateAdmin('A Tortán MINDIG kódot kér — a pontok is csak belépve látszanak. A küldő URL közös a Tipp appal.', '', true)}""")

# ── képernyő: a Tortán mindig kódot kér ──
rep("""  const requireCode = !!(cfg && cfg.tippRequireCode);""",
"""  // v10.484: a Tortán MINDIG kódot kér (a pontok is csak belépve látszanak); a Tipp a kapcsolót követi
  const requireCode = mode === 'torta' || !!(cfg && cfg.tippRequireCode);""")

# a kód-kártya: opcionális kiegészítő mondat
rep("""  const renderGate = (what) => (""", """  const renderGate = (what, extra) => (""")
rep("""        : <React.Fragment>Add meg az e-mail címed — küldünk egy egyedi kódot, amivel csak te tudod szerkeszteni {what}. ⚠️ Az első kód után a cím a profilodhoz kötődik, és itt már nem írható át.</React.Fragment>}</div>""",
"""        : <React.Fragment>Add meg az e-mail címed — küldünk egy egyedi kódot, amivel csak te tudod szerkeszteni {what}. ⚠️ Az első kód után a cím a profilodhoz kötődik, és itt már nem írható át.</React.Fragment>}
        {extra ? <span style={{ display:'block', marginTop:5, fontWeight:800, color:T.ink }}>{extra}</span> : null}</div>""")

# saját sáv lakatja + a kód-kártya mindenkinek, aki nincs belépve
rep("""{requireCode && myGuestEvenings.length ? (unlocked ? ' · 🔓' : ' · 🔒') : ''}</div>""",
"""{requireCode ? (unlocked ? ' · 🔓' : ' · 🔒') : ''}</div>""")
rep("""            {requireCode && !unlocked && myGuestEvenings.length > 0 && renderGate('a pontozásodat')}

            {/* Pontozandó estéim — ahol vendég vagyok */}
            {myGuestEvenings.map(ev => {""",
"""            {requireCode && !unlocked && renderGate('a pontozásodat', '🔒 A pontok és a ranglista csak belépés után látszanak.')}

            {/* Pontozandó estéim — ahol vendég vagyok (v10.484: csak belépve) */}
            {!tortaHide && myGuestEvenings.map(ev => {""")

# a rejtés jelzője (a requireCode/unlocked után — a canEdit mellett)
rep("""  const canEdit = who && (!requireCode || unlocked);""",
"""  const canEdit = who && (!requireCode || unlocked);
  // v10.484: Tortán módban kód nélkül a pontok rejtve (ranglista, esték összpontja, vendégenkénti pontok)
  const tortaHide = mode === 'torta' && !unlocked;""")

# ranglista
rep("""                  {tortaStandings.length === 0 ? (
                    <div style={{ fontFamily:T.font, fontSize:12, color:T.inkMute }}>Még nincs házigazda-alkalom.</div>""",
"""                  {tortaHide ? (
                    <div data-torta-rank-locked style={{ fontFamily:T.font, fontWeight:700, fontSize:12, color:T.inkMute }}>🔒 A ranglista belépés után látszik.</div>
                  ) : tortaStandings.length === 0 ? (
                    <div style={{ fontFamily:T.font, fontSize:12, color:T.inkMute }}>Még nincs házigazda-alkalom.</div>""")

# esték: összpont és vendégenkénti pontok
rep("""                          <span data-torta-evtotal style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:T.coral, flexShrink:0 }}>{tot.pts} / {TORTA_EVENING_MAX}</span>""",
"""                          {tortaHide ? <span data-torta-evtotal-locked aria-label="A pont belépés után látszik" style={{ fontSize:13, flexShrink:0 }}>🔒</span>
                            : <span data-torta-evtotal style={{ fontFamily:T.font, fontWeight:900, fontSize:14, color:T.coral, flexShrink:0 }}>{tot.pts} / {TORTA_EVENING_MAX}</span>}""")
rep("""                        {tot.started > 0 && (
                          <div style={{ display:'flex', flexWrap:'wrap', gap:'5px 12px', marginTop:8""",
"""                        {!tortaHide && tot.started > 0 && (
                          <div style={{ display:'flex', flexWrap:'wrap', gap:'5px 12px', marginTop:8""")

open(P, 'w', encoding='utf-8').write(s)
print('ok')
