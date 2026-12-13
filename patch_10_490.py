# v10.490: Winter Wonderland — a DNR a tortán saját estéje: jelszavas TV-nézet (étlap + itallap),
# QR-kóddal a vendégek telefonjára, szerkesztővel. A komponensek: patch_10_490_block.jsx
P = 'app.src.html'
s = open(P, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    assert n == cnt, (n, old[:90])
    s = s.replace(old, new)

rep("const APP_VERSION = 'v10.489';", "const APP_VERSION = 'v10.490';")
# 1) ?screen= aliasok
rep("        reveal:'reveal', genderreveal:'reveal', 'gender-reveal':'reveal', gender:'reveal', vetito:'reveal', kivetito:'reveal',\n",
    "        reveal:'reveal', genderreveal:'reveal', 'gender-reveal':'reveal', gender:'reveal', vetito:'reveal', kivetito:'reveal',\n"
    "        winter:'winter', winterwonderland:'winter', 'winter-wonderland':'winter', ww:'winter', etlap:'winter', menu:'winter',\n")
# 2) ikon
rep("    var isReveal=q.indexOf('screen=reveal')!==-1;\n    if(isReveal){",
    "    var isReveal=q.indexOf('screen=reveal')!==-1;\n    var isWinter=q.indexOf('screen=winter')!==-1;\n    if(isWinter){\n"
    "      document.write('<link rel=\"apple-touch-icon\" sizes=\"1024x1024\" href=\"assets/dnr_winter_app.png\"/>');\n"
    "      document.write('<link rel=\"icon\" type=\"image/png\" sizes=\"512x512\" href=\"assets/dnr_winter_app.png\"/>');\n"
    "    } else if(isReveal){")
# 3) manifest
rep("var rv=q.indexOf('screen=reveal')!==-1;document.write('<link rel=\"manifest\" href=\"'+(rv?'manifest-reveal.json':",
    "var rv=q.indexOf('screen=reveal')!==-1;var ww=q.indexOf('screen=winter')!==-1;document.write('<link rel=\"manifest\" href=\"'+(ww?'manifest-winter.json':rv?'manifest-reveal.json':")
# 4) cím
rep("""      } else if (location.search.indexOf('screen=reveal') !== -1) {
        document.title = 'Gender Reveal';""",
"""      } else if (location.search.indexOf('screen=winter') !== -1) {
        document.title = 'Winter Wonderland';
        var mww = document.querySelector('meta[name="apple-mobile-web-app-title"]');
        if (mww) mww.setAttribute('content', 'Winter Wonderland');
      } else if (location.search.indexOf('screen=reveal') !== -1) {
        document.title = 'Gender Reveal';""")
# 5) betűtípusok (helyben — a TV offline is a téli betűkkel rajzol)
FACE = """    @font-face {
      font-family: '%s'; font-style: normal; font-weight: %s; font-display: swap;
      src: url('assets/fonts/%s.woff2') format('woff2');
      unicode-range: %s;
    }
"""
EXT = "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF"
LAT = "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD"
faces = ("    /* v10.490: Winter Wonderland — Great Vibes (kézírás) + Cormorant Garamond (antikva), OFL */\n"
  + FACE % ('WW Script', '400', 'greatvibes-latin-ext', EXT) + FACE % ('WW Script', '400', 'greatvibes-latin', LAT)
  + FACE % ('WW Serif', '300 700', 'cormorant-latin-ext', EXT) + FACE % ('WW Serif', '300 700', 'cormorant-latin', LAT))
rep("""      src: url('assets/fonts/nunito-latin.woff2') format('woff2');
      unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
    }
""", """      src: url('assets/fonts/nunito-latin.woff2') format('woff2');
      unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
    }
""" + faces)
# 6) nyitókép
rep("""    else if(q.indexOf('screen=reveal')!==-1)
      brand={icon:'assets/dnr_reveal_logo_mark.png', title:'Gender Reveal', tag:'Fiú vagy lány?'};""",
"""    else if(q.indexOf('screen=reveal')!==-1)
      brand={icon:'assets/dnr_reveal_logo_mark.png', title:'Gender Reveal', tag:'Fiú vagy lány?'};
    else if(q.indexOf('screen=winter')!==-1)
      brand={icon:'assets/dnr_winter_mark.png', title:'Winter Wonderland', tag:'DNR a tortán'};""")
# 7) DNR központ: kártya a „DNR a tortán" után
rep("  { screen:'reveal',  name:'Gender Reveal', icon:'assets/dnr_reveal_logo_app.png', sub: () => 'Élő képvetítő kivetítőre' },\n];",
    "  { screen:'reveal',  name:'Gender Reveal', icon:'assets/dnr_reveal_logo_app.png', sub: () => 'Élő képvetítő kivetítőre' },\n"
    "  { screen:'winter',  name:'Winter Wonderland', icon:'assets/dnr_winter_app.png', sub: () => 'Étlap és itallap a TV-re' },\n];")
rep("  const HUB_ORDER = ['log', 'torta', 'tipp', 'bingo', 'jukebox', 'bar', 'stats', 'reveal'];",
    "  const HUB_ORDER = ['log', 'torta', 'winter', 'tipp', 'bingo', 'jukebox', 'bar', 'stats', 'reveal'];")
# 8) BottleApp
rep("  const _revealApp = _initScreen === 'reveal';\n",
    "  const _revealApp = _initScreen === 'reveal';\n  const _winterApp = _initScreen === 'winter';\n")
rep("_revealApp ? 'reveal' : _ligaApp ? 'stats'", "_revealApp ? 'reveal' : _winterApp ? 'winter' : _ligaApp ? 'stats'")
rep("!_tippApp && !_tortaApp && !_ligaApp && !_revealApp; } catch(e) { return false; }",
    "!_tippApp && !_tortaApp && !_ligaApp && !_revealApp && !_winterApp; } catch(e) { return false; }")
rep("  const HUB_APP_SCREENS = ['log', 'create', 'jukebox', 'bar', 'bingo', 'tipp', 'torta', 'reveal', 'stats', 'admin', 'observer'];",
    "  const HUB_APP_SCREENS = ['log', 'create', 'jukebox', 'bar', 'bingo', 'tipp', 'torta', 'reveal', 'winter', 'stats', 'admin', 'observer'];")
rep("  const order = ['hub','home','stats','bingo','tipp','torta','reveal','bar',",
    "  const order = ['hub','home','stats','bingo','tipp','torta','reveal','winter','bar',")
rep("        {screen==='reveal'   && <RevealScreen   go={go} deepLink={_revealApp} />}\n",
    "        {screen==='reveal'   && <RevealScreen   go={go} deepLink={_revealApp} />}\n"
    "        {screen==='winter'   && <WinterScreen   go={go} deepLink={_winterApp} />}\n")
rep("                 : _q.indexOf('screen=reveal') !== -1 ? 'reveal'\n",
    "                 : _q.indexOf('screen=reveal') !== -1 ? 'reveal'\n                 : _q.indexOf('screen=winter') !== -1 ? 'winter'\n")
# a státuszsáv / theme-color a téli éjszaka színét kapja (a TV-nézet saját, fix stílusú)
rep("  const baseBarBg = (creatingRoom || screen === 'hub' || screen === 'home' || screen === 'play') ? T.bg : T.surface;",
    "  const baseBarBg = screen === 'winter' ? WW_NIGHT : (creatingRoom || screen === 'hub' || screen === 'home' || screen === 'play') ? T.bg : T.surface;")
# 9) a komponensek — a Gender Reveal elé
block = open('patch_10_490_block.jsx', encoding='utf-8').read()
rep("function RevealScreen({ go, deepLink }) {", block + "\n\nfunction RevealScreen({ go, deepLink }) {")

open(P, 'w', encoding='utf-8').write(s)
print('ok')
