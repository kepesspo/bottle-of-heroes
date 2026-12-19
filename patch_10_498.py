#!/usr/bin/env python3
# v10.498 — Új játék: „Benji kedvence" (földrajz-kvíz, szobás, mint a Blackjack)
import json, re
P = 'app.src.html'
s = open(P, encoding='utf-8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.497'", "const APP_VERSION = 'v10.498'")

# ── adat + körvonal-lista a blokkba ──
rows = [l.strip() for l in open('benji_countries.txt', encoding='utf-8') if l.strip()]
assert len(rows) == 197
for r in rows:
    assert len(r.split('|')) == 6 and '`' not in r and '$' not in r, r
shapes = json.load(open('assets/benji_shapes_v1.json', encoding='utf-8'))
block = open('patch_10_498_block.jsx', encoding='utf-8').read()
block = block.replace('__BENJI_DATA__', '\n'.join(rows)).replace('__BENJI_SHAPE_IDS__', ' '.join(sorted(shapes)))
assert '__BENJI' not in block
rep("function BlackjackGame({ players, roomCode, gameIdx,", block + "function BlackjackGame({ players, roomCode, gameIdx,")

# ── képek ──
rep("  'chicken_banner.png': 'assets/chicken_banner.png',\n",
    "  'chicken_banner.png': 'assets/chicken_banner.png',\n"
    "  'benji_icon.png': 'assets/benji_icon.png',\n"
    "  'benji_banner.png': 'assets/benji_banner.png',\n")

# ── GAMES bejegyzés (a Blackjack után) ──
rep("Blackjack másfélszeresét ér!' },\n",
    "Blackjack másfélszeresét ér!' },\n"
    "  { id:'benji', observer:true, stake:null, roundTime:'slow',  name:'Benji kedvence',        difficulty:'közepes', category:'Egyéni', emoji:'🌍', img:IMGS['benji_icon.png'], banner:IMGS['benji_banner.png'], dnr:true, color:'#3E8ED0', desc:'Földrajz-kvíz a saját telefonodon! Mindenki ugyanarra a kérdésre válaszol: főváros, zászló, népesség vagy térképvázlat. Rossz válasz vagy lejárt idő egy korty, jó válasz egy pont — a végén a legjobb kap partipontot. A Segítség két rossz választ elvesz: az első ingyenes, utána egy korty.' },\n")

# ── beállító lap ──
rep("  imposztor:  { metaKey:'imposztorConfig',  Comp: ImposztorConfigSheet },\n",
    "  imposztor:  { metaKey:'imposztorConfig',  Comp: ImposztorConfigSheet },\n"
    "  benji:      { metaKey:'benjiConfig',      Comp: BenjiConfigSheet },\n")

# ── önálló (solo) játék: mindenhol, ahol a Blackjack ──
rep("const SOLO_GAME_IDS = ['busz', 'beerpong', 'beerpong2', 'powerhour', 'ovfj', 'farkasos', 'blackjack'];",
    "const SOLO_GAME_IDS = ['busz', 'beerpong', 'beerpong2', 'powerhour', 'ovfj', 'farkasos', 'blackjack', 'benji'];")
rep("selectedGames.includes('farkasos') || selectedGames.includes('blackjack');",
    "selectedGames.includes('farkasos') || selectedGames.includes('blackjack') || selectedGames.includes('benji');")
rep("['powerhour','ovfj','farkasos','blackjack'].includes(sid)", "['powerhour','ovfj','farkasos','blackjack','benji'].includes(sid)")
rep("} else if (id === 'powerhour' || id === 'ovfj' || id === 'farkasos' || id === 'blackjack') {",
    "} else if (id === 'powerhour' || id === 'ovfj' || id === 'farkasos' || id === 'blackjack' || id === 'benji') {")
rep("x!=='farkasos'&&x!=='blackjack'), id]);", "x!=='farkasos'&&x!=='blackjack'&&x!=='benji'), id]);")
rep("['busz','beerpong','beerpong2','powerhour','ovfj','blackjack','farkasos'].includes(g.id)",
    "['busz','beerpong','beerpong2','powerhour','ovfj','blackjack','farkasos','benji'].includes(g.id)")
rep("const SOLO_IDS = new Set(['busz','beerpong','beerpong2','powerhour','ovfj','farkasos','blackjack']);",
    "const SOLO_IDS = new Set(['busz','beerpong','beerpong2','powerhour','ovfj','farkasos','blackjack','benji']);")

# ── SCENARIOS: maga könyvel → nincs kézi gombpár ──
rep("  chicken:   { prompt:'Felváltva nyomjátok — de vigyázz, mikor robban!', cta:[] },\n",
    "  chicken:   { prompt:'Felváltva nyomjátok — de vigyázz, mikor robban!', cta:[] },\n"
    "  // `cta: []` — a Benji maga könyvel (élő korty + végső pont), v10.498.\n"
    "  benji:     { prompt:'Mindenki a saját telefonján válaszol!', cta:[] },\n")

# ── GameContent ──
rep("  if (gameId === 'blackjack') return <BlackjackGame key={gameIdx}",
    "  if (gameId === 'benji') return <BenjiGame key={gameIdx} gameIdx={gameIdx} players={players||[]} roomCode={roomCode} gameMeta={gameMeta} onAdvance={onAdvance} onResult={onResult} onSetHideFooter={onSetHideFooter} onLiveDrinkUpdate={onLiveDrinkUpdate} onSetBuszSwitch={onSetBuszSwitch} drinkMult={drinkMult} />;\n"
    "  if (gameId === 'blackjack') return <BlackjackGame key={gameIdx}")

# ── a játéktér fölötti prompt-sor nem kell ──
rep("{currentGameId !== 'busz' && currentGameId !== 'utveszto' && currentGameId !== 'blackjack' && currentGameId !== 'ovfj'",
    "{currentGameId !== 'busz' && currentGameId !== 'utveszto' && currentGameId !== 'blackjack' && currentGameId !== 'benji' && currentGameId !== 'ovfj'")

# ── observer-váltó ──
rep("  if (_ovCurG === 'blackjack') return <BlackjackObserverView room={room} code={code} onLeave={onLeave} />;\n",
    "  if (_ovCurG === 'blackjack') return <BlackjackObserverView room={room} code={code} onLeave={onLeave} />;\n"
    "  if (_ovCurG === 'benji') return <BenjiObserverView room={room} code={code} observerName={observerName} />;\n")

open(P, 'w', encoding='utf-8').write(s)
print('OK v10.498')
