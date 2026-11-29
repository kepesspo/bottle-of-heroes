# v10.486 — Admin → Profilok: ha az admin MEGVÁLTOZTATJA egy profil e-mailjét, a profilhoz tartozó
# belépő kód (config/tippAuth.<pid>) törlődik. A régi kód a régi (pl. elírt) címre ment ki — enélkül
# az a cím továbbra is be tudna lépni, mert a „Kód kérése" a MEGLÉVŐ kódot küldi újra.
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.485';", "const APP_VERSION = 'v10.486';")

rep("""    window.saveProfile(prof).then(() => {
      setSavingProfile(false); setEditingProfile(null); load();
    }).catch(() => setSavingProfile(false));
  }""",
"""    // ⚠️ v10.486: e-mail csere → a régi kód érvénytelen (az a régi címre ment ki)
    const emailChanged = String(p.email || '').trim().toLowerCase() !== prof.email.toLowerCase();
    window.saveProfile(prof).then(() => {
      if (emailChanged && p.id && typeof firebase !== 'undefined')
        return firebase.firestore().collection('config').doc('tippAuth').set({ [p.id]: firebase.firestore.FieldValue.delete() }, { merge: true }).catch(() => {});
    }).then(() => {
      setSavingProfile(false); setEditingProfile(null); load();
    }).catch(() => setSavingProfile(false));
  }""")

rep("""                  <TextInput value={epEmail} onChange={e => setEpEmail(e.target.value)} type="email" placeholder="pl. peter@email.hu" style={{ marginBottom:10, fontSize:14, padding:'10px 12px' }} />""",
"""                  <TextInput value={epEmail} onChange={e => setEpEmail(e.target.value)} type="email" placeholder="pl. peter@email.hu" style={{ marginBottom:10, fontSize:14, padding:'10px 12px' }} />
                  {(() => { const cur = (profiles.find(x => x.id === editingProfile) || {}).email || ''; return String(cur).trim().toLowerCase() !== epEmail.trim().toLowerCase() && cur
                    ? <div data-admin-email-reset-note style={{ fontFamily:T.font, fontSize:11, fontWeight:700, color:T.coral, margin:'-4px 0 10px', lineHeight:1.4 }}>Mentéskor a régi belépő kód érvénytelen lesz — az új címre új kódot kell kérni.</div> : null; })()}""")

open(P, 'w', encoding='utf-8').write(s)
print('ok')
