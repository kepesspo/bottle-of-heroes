# v10.485 — DNR a tortán: a kódot NEM jegyezzük meg. Eddig a feloldás eszközönként, profilonként a
# localStorage-ba ment (`boh_tipp_code_<pid>`), így egy közös telefonon a profilt átváltva — vagy újra
# megnyitva — kód nélkül is látszottak a pontok. Most a feloldás csak a képernyő memóriájában él:
# profilváltásnál, újranyitáskor (és a „Kilépés" gombra) újra kéri. A Tipp marad a régi (megjegyzi).
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.484';", "const APP_VERSION = 'v10.485';")

rep("""  const [unlockTick, setUnlockTick] = React.useState(0);""",
"""  const [unlockTick, setUnlockTick] = React.useState(0);
  // v10.485: a Tortán a feloldás CSAK itt él (nem a localStorage-ban) — { who, code }
  const [sessCode, setSessCode] = React.useState({ who: null, code: '' });
  React.useEffect(() => { setSessCode({ who: null, code: '' }); setGateCode(''); setGateErr(''); setGateSent(false); }, [who]);""")

rep("""  const storedCode = who ? (() => { try { return localStorage.getItem('boh_tipp_code_' + who) || ''; } catch(e) { return ''; } })() : '';""",
"""  // ⚠️ v10.485: a Tortán NEM a localStorage-ból — különben egy közös telefonon a profilt átváltva (vagy
  // újranyitva) kód nélkül is látszanának a pontok. Profilváltáskor a `sessCode` nullázódik.
  const storedCode = !who ? '' : mode === 'torta' ? (sessCode.who === who ? sessCode.code : '')
    : (() => { try { return localStorage.getItem('boh_tipp_code_' + who) || ''; } catch(e) { return ''; } })();""")

rep("""    try { localStorage.setItem('boh_tipp_code_' + who, c); } catch(e) {}
    setGateErr(''); setGateCode(''); setUnlockTick(t => t + 1);""",
"""    if (mode === 'torta') setSessCode({ who, code: c });
    else { try { localStorage.setItem('boh_tipp_code_' + who, c); } catch(e) {} }
    setGateErr(''); setGateCode(''); setUnlockTick(t => t + 1);""")

# tesztfogódzók a kód-mezőn és a gombon, Enter is felold
rep("""        <input value={gateCode} onChange={e => { setGateCode(e.target.value); setGateErr(''); }} placeholder="6 jegyű kód" maxLength={8}""",
"""        <input data-gate-code value={gateCode} onChange={e => { setGateCode(e.target.value); setGateErr(''); }} onKeyDown={e => { if (e.key === 'Enter') submitCode(); }} placeholder="6 jegyű kód" maxLength={8}""")
rep("""        <button onClick={submitCode} style={{ padding:'11px 18px',""", """        <button data-gate-unlock onClick={submitCode} style={{ padding:'11px 18px',""")

# Kilépés gomb a saját sávon (a telefon átadása előtt)
rep("""{requireCode ? (unlocked ? ' · 🔓' : ' · 🔒') : ''}</div>
              </div>
            </div>
            {requireCode && !unlocked && renderGate(""",
"""{requireCode ? (unlocked ? ' · 🔓' : ' · 🔒') : ''}</div>
              </div>
              {unlocked && (
                <button type="button" data-torta-logout onClick={() => { setSessCode({ who: null, code: '' }); setGateSent(false); }}
                  style={{ height:32, padding:'0 12px', borderRadius:999, border:`1.5px solid ${T.border}`, background:'transparent', color:T.inkSoft, fontFamily:T.font, fontWeight:800, fontSize:12, cursor:'pointer', flexShrink:0 }}>Kilépés</button>
              )}
            </div>
            {requireCode && !unlocked && renderGate(""")

rep("{who && <button onClick={() => pickWho(null)} style={{ border:'none', background:T.surfaceMuted",
    "{who && <button data-who-switch onClick={() => pickWho(null)} style={{ border:'none', background:T.surfaceMuted")

open(P, 'w', encoding='utf-8').write(s)
print('ok')
