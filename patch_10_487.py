# v10.487 — DNR a tortán: a házigazda a SAJÁT estéjének pontjait nem látja, amíg az admin le nem zárja
# (belépve sem). Rejtve: az este összpontja, a vendégenkénti pontok, és a ranglistán a saját csapat
# összpontja — a többiek helyezése nélkületek számolódik (a sorrend különben elárulná az állást).
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.486';", "const APP_VERSION = 'v10.487';")

rep("""  const tortaStandings = tortaTeams.map(tm => {
    const hosted = tortaEvenings.filter(ev => ev.hostId === tm.id);
    const pts = hosted.reduce((s, ev) => s + tortaEveningTotal(ev, tortaTeams, tortaScores).pts, 0);
    return { tm, pts, hosted: hosted.length };
  }).filter(x => x.hosted > 0).sort((a, b) => b.pts - a.pts);
  const tortaMedal = {};
  tortaStandings.slice(0, 3).forEach((x, i) => { if (x.pts > 0) tortaMedal[x.tm.id] = ['🥇','🥈','🥉'][i]; });""",
"""  // ⚠️ v10.487: a házigazda a SAJÁT, még le nem zárt estéjének pontját nem látja (belépve sem).
  const ownHostHide = ev => !!(mode === 'torta' && myTortaTeam && ev && ev.hostId === myTortaTeam.id && !ev.locked);
  const myHostHidden = tortaEvenings.some(ownHostHide);
  const tortaStandingsAll = tortaTeams.map(tm => {
    const hosted = tortaEvenings.filter(ev => ev.hostId === tm.id);
    const pts = hosted.reduce((s, ev) => s + tortaEveningTotal(ev, tortaTeams, tortaScores).pts, 0);
    return { tm, pts, hosted: hosted.length };
  }).filter(x => x.hosted > 0).sort((a, b) => b.pts - a.pts);
  // a saját csapat kikerül a sorrendből (a helyezés elárulná az állást), és alul, 🔒-tel áll
  const myHiddenRow = myHostHidden ? tortaStandingsAll.find(x => x.tm.id === myTortaTeam.id) || null : null;
  const tortaStandings = myHiddenRow ? tortaStandingsAll.filter(x => x !== myHiddenRow) : tortaStandingsAll;
  const tortaMedal = {};
  if (!myHiddenRow) tortaStandings.slice(0, 3).forEach((x, i) => { if (x.pts > 0) tortaMedal[x.tm.id] = ['🥇','🥈','🥉'][i]; });""")

rep("""                  ) : tortaStandings.length === 0 ? (
                    <div style={{ fontFamily:T.font, fontSize:12, color:T.inkMute }}>Még nincs házigazda-alkalom.</div>""",
"""                  ) : tortaStandings.length === 0 && !myHiddenRow ? (
                    <div style={{ fontFamily:T.font, fontSize:12, color:T.inkMute }}>Még nincs házigazda-alkalom.</div>""")

rep("""                          <span data-torta-pts style={{ fontFamily:T.font, fontWeight:900, fontSize:13, color:T.coral }}>{pts}</span>
                        </div>
                      ))}""",
"""                          <span data-torta-pts style={{ fontFamily:T.font, fontWeight:900, fontSize:13, color:T.coral }}>{pts}</span>
                        </div>
                      ))}
                      {myHiddenRow && (
                        <div data-torta-team={myHiddenRow.tm.id} data-torta-myhidden style={{ display:'flex', alignItems:'center', gap:8, background:T.mintSoft, borderRadius:10, padding:'6px 8px' }}>
                          <span style={{ fontFamily:T.font, fontWeight:800, fontSize:13, color:T.inkMute, width:22, textAlign:'center', flexShrink:0 }}>–</span>
                          <div style={{ display:'flex', flexShrink:0 }}>{teamMembers(myHiddenRow.tm).map((pr, j) => <div key={pr.id} style={{ marginLeft: j ? -7 : 0, borderRadius:'50%', border:`2px solid ${T.surface}` }}><Avatar pr={pr} size={22} /></div>)}</div>
                          <span style={{ fontFamily:T.font, fontWeight:800, fontSize:12.5, color:T.ink, flex:1, minWidth:0, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{myHiddenRow.tm.name}</span>
                          <span aria-label="Rejtve a lezárásig" style={{ fontSize:13 }}>🔒</span>
                        </div>
                      )}
                      {myHiddenRow && <div data-torta-myhidden-note style={{ fontFamily:T.font, fontWeight:700, fontSize:10.5, color:T.inkMute, lineHeight:1.4, margin:'2px 4px 0' }}>A ti pontotok az estétek lezárása után látszik — addig a helyezés nélkületek számolódik.</div>}""")

# este-kártya: a saját házigazda-estén a pont rejtve
rep("""                          {tortaHide ? <span data-torta-evtotal-locked aria-label="A pont belépés után látszik" style={{ fontSize:13, flexShrink:0 }}>🔒</span>""",
"""                          {(tortaHide || ownHostHide(ev)) ? <span data-torta-evtotal-locked aria-label="A pont még rejtve" style={{ fontSize:13, flexShrink:0 }}>🔒</span>""")
rep("""                        {!tortaHide && tot.started > 0 && (""",
"""                        {!tortaHide && ownHostHide(ev) && <div data-torta-ownhost-note style={{ fontFamily:T.font, fontWeight:700, fontSize:10.5, color:T.inkMute, marginTop:4 }}>Ti vagytok a házigazdák — a pontokat az este lezárása után látjátok.</div>}
                        {!tortaHide && !ownHostHide(ev) && tot.started > 0 && (""")

open(P, 'w', encoding='utf-8').write(s)
print('ok')
