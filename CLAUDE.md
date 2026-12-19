# Bottle of Heroes — fejlesztési összefoglaló

## Projekt
Magyar ivós mobiljáték app. React 18 UMD, Firebase Firestore multiplayer.

**GitHub:** https://github.com/kepesspo/bottle-of-heroes  
**Push parancs:**
```bash
git remote set-url origin https://<TOKEN>@github.com/kepesspo/bottle-of-heroes.git && git push -u origin main
```
(Token a session kontextusában van — ne tárold fájlban!)

## ⚠️ BUILD WORKFLOW (v9.902 óta) — EZT KÖVESD!
- **FORRÁS: `app.src.html`** — MINDEN kód-szerkesztés ebben történik (JSX, `type="text/babel"`).
- **`index.html` GENERÁLT FÁJL — SOHA ne szerkeszd kézzel!** A `node build.js` állítja elő.
- Munkafolyamat minden változtatásnál:
  1. szerkeszd az `app.src.html`-t (verzióbump is itt: `const APP_VERSION = '...'`)
  2. `node build.js` — előfordítja a JSX-et (a forrásba ágyazott Babellel), production React-et
     illeszt be a `vendor/`-ból, kidobja a Babel-standalone-t, és generálja az `sw.js`-t
  3. tesztek az `index.html` (buildelt) ellen futnak
  4. commitold MINDKETTŐT (`app.src.html` + `index.html` + `sw.js`)
- Az `app.src.html` önmagában is futtatható böngészőben (dev mód, lassú — böngészőben fordít).
- `sw.js`: cache-elő service worker (stale-while-revalidate) — a build generálja, cache-név az APP_VERSION.
  Frissítésnél a felhasználó "Új verzió" sávot kap; az admin "kényszerített frissítés" továbbra is működik.

## Architektúra
- Forrás: `app.src.html` (~61000 sor) → buildelt `index.html` (~2 MB)
- Game bannerek/ikonok: `assets/` mappa (útvonal-hivatkozás az `IMGS` objektumból)
- Beépített avatarok: `assets/avatars/char_*.png` (a CHAR_AVATARS útvonalakat hivatkozik)
- Python patch scriptek (`patch_5_XX.py`) minden nagyobb változáshoz — az app.src.html-t patchelik!
- Firebase Firestore compat SDK online multiplayer módhoz

## Játékok listája (24 db)
`busz, imposztor, memoria, erem, ticktak, kezcsere, anagramma, ringfire, rulett, kisebb, tapper, kategoria, hajime, kopapir, fingerit, uveg, zene, loverseny, otdolog, szerencse, sohanem, collect, kivagyok, mindenki, igazhamis`

Minden játékhoz: `id, name, difficulty, category, emoji, symbol, img, banner, color, desc`

## Game kategóriák
- **Egyéni** — 1 játékos játszik
- **Páros** — 2 játékos (kihívó + véletlenszerűen kisorsolt ellenfél)
- **Csapat** — mindenki játszik

## PlayScreen fontos elemek

### Top bar (fejléc)
- Bal: info gomb (44px) **54px-es láthatatlan konténerben**
- Közép: `currentGame.banner` → banner kép (`width:100%, height:auto`), egyébként ikon+szöveg
- Jobb: KÖR SVG gyűrű (54px) — körszámláló

### Footer (alsó sáv) — sorrend: MENÜ | Ki játszik | Kövi
- **MENÜ gomb** (bal): ikon + "MENÜ" felirat
- **Player pill** (közép, flex:1): Egyéni/Páros/Csapat variáns, stabil wrapper divben
- **Kövi gomb** (jobb): következő játék ikonja + "Kövi" felirat, aktív/inaktív állapot

### pendingCommit pattern
Az advance funkciók nem commitálnak azonnal — `setPendingCommit({newPlayers, fb, newTurn, newGameIdx, newRound})` — a Kövi gomb nyomására fut `commitPending()`.

### Páros ellenfél auto-select
`useEffect([turn, gameIdx])` — véletlenszerűen választ ellenfelet, nem kell manuálisan kiválasztani.

## CSS osztályok
- `.appbar-shell` — sticky fejléc (Players/Games oldal), lekerekített alsó sarkok
- `.bottombar-shell` — alsó sáv, lekerekített felső sarkok  
- `.play-footer-inner` — játék footer belső sor (`align-items:stretch, gap:12px`)

## Banner képek
- Forrás: `game-headers/` mappa (800×120px PNG, átlátszó háttér)
- Középre igazított verzió: `game-headers-centered/` (automatikusan generált PIL-lel)
- Beágyazva: `IMGS['<id>_banner.png']` kulcs alatt

## ⚠️ Safe area és felső státuszsáv (iOS PWA) — VISSZATÉRŐ HIBA
**Mielőtt hozzányúlsz: `docs/safe-area.md`.** Automata védelem:
`node tests/safearea_test.js`.

Röviden, ami a legtöbb kört elvitte:
- **Böngészőben ez NEM reprodukálható** (`env(safe-area-inset-*)` = 0). Soha ne
  "ránézésre" javítsd — szimulálj (lásd a doksit), vagy kérj számot a
  készülékről (Beállítások alja, TESZT DB módban).
- A **service worker `stale-while-revalidate`**: az első indítás a push után
  még az ELŐZŐ buildet futtatja. Verziót ellenőrizni, mielőtt kijelentenéd,
  hogy a javítás nem működik.
- **iOS a `position:fixed` rétegeket üresnek látja** a státuszsáv mögött → a sáv
  színének *folyamban lévő* tartalomból kell jönnie (a gyökér konténer
  háttere), és a `theme-color` metának is ugyanazt kell adnia.
- **`100dvh` iOS PWA-ban nem következetes** → a teljes képernyős magasság
  `var(--app-h, 100dvh)`, ahol az `--app-h` mért érték, és csak a konkrét
  iOS-aláírásra (`screen.height - innerHeight == env(safe-area-inset-top)`)
  aktiválódik.

## Én még soha (v10.288)
A kérdés-lap **egy színű**, és a szín a témából jön (`T.bgSoft`) — a fűszerszintet
csak a bal felső jelvény viszi (`SPICE[].badge`, fix szín, fehér felirattal).
Amit könnyű elrontani: mivel a lap színe témafüggő, a **tinta is `T.ink`** kell
legyen. A régi fix `CARD_INK = '#14202F'` sötét témán sötét szöveget hagyna
sötét lapon. Ugyanezért származik a perem és a két halvány kör is `T.ink`-ből.
A `DrinkDistributor` nem szab saját szélességet — a szülő dönt (játékon belül
a kérdés-lappal egyenlő, a Büntetés-modalban 296 px). Kiosztás után a léptetők
eltűnnek, és csak azok maradnak a listában, akik ténylegesen kaptak kortyot.

## Büntetés (játékon kívüli korty)
Két belépő (MENÜ → Büntetés, Wildcard → „Szabályszegő?"), **egy** felület
(`PenaltyModal`) és **egy** logika (`givePenalty`). Mielőtt hozzányúlsz:
`docs/buntetes.md` — három csapda van benne (abszolút szám, fordított kör,
`pendingCommit`-felülírás). Teszt: `node tests/penalty_unified_test.js`.

## „Ki igyon?" — a KÖZÖS korty-sor (v10.291)
Minden ilyen felület **egyetlen** `PlayerDrinkRow`-ból épül (`app.src.html`,
a `DRINK_ROW_H` konstans alatt). Ne írj újat: korábban négy változat élt
(Büntetés + Én még soha közösen, a Kategória kézzel lemásolva, a Lóverseny
fehér kártyára forkolva), és a másolatok elcsúsztak — a nulla egyszer `–` volt,
egyszer `0`, a `+` egyszer korall, egyszer menta.

A különbség **prop, nem új markup**:
- `variant='stepper'` (alap) — `−  szám  +`. Büntetés, Én még soha, Lóverseny.
- `variant='pick'` — léptető helyett pipa, egy embert választunk. Kategória.
- `readOnly` — szám gomb nélkül (kiosztás utáni összegzés). Nullánál nem ír
  ki `0 🍺`-t: ott vagy a `meta` beszél, vagy semmi.
- `meta` — jobbra tolt chip. A Lóverseny tétje ide megy (ló-pont + korty),
  **nem** második sorba: a sor mind a négy helyen pontosan `DRINK_ROW_H` = 48 px.
- `max` — plafon egy játékosra (Én még soha: 1).
  `addDisabled` — a **közös** keret fogyott el (Lóverseny nyereménye).

Két dolog, amit könnyen elrontasz:
- **Ikonok.** A korongos `BohIcon` (`check`/`cross`/`plus`/`minus`) a *lágy*
  hátterű sorokra való, ahol a saját színe hordozza a jelentést. Tömör
  mint/korall gombon beleolvadna — ott a vonalas `Icon` megy fehérrel.
  Unicode `✓ ✕ − +` sehol.
- **Tesztfogódzó.** A léptetők SVG-k, nincs szöveges `+`/`−`. A tesztek
  `button[aria-label="Egy korttyal több"]` / `"…kevesebb"` alapján kattintanak
  (`ledger_test.js`, `sohanem_test.js`, `penalty_unified_test.js`). Ha
  átnevezed az aria-labelt, négy teszt némán elnémul.

## Szólánc (v10.286, számok v10.289 óta)
Hőfok-lap a Szerencsekerék pasztelljeiből — **egy szín = egy tét**
(`SZ_TONES`, `szTone()`): zöld 1–4 szó / 1 korty, sárga 5–7 / 2, rózsa 8+ / 3,
felszorozva a nehézséggel és a wildcarddal. A tinta FIX `#14202F`.
A lánc **1 szóval indul** (`fresh(1, 0, true)`) és `SZ_MAX_LEN = 10` szónál
zárul; aki odáig elviszi, **mindenkinek** +1 pontot hoz. Három dolog, ami együtt mozog:
- a `stake:[1,3]` tartományt kézzel kell utánaigazítani, ha a `korty` értékek
  változnak, különben a korty-korong mást ígér, mint amit a játék kioszt;
- **23 kategória**, mind pontosan **20 szavas** (10 lánc + 10 csali), mert
  `SZ_MAX_LEN` láncszó után is kell legalább 3 csali — 13 szónál minden
  szinten ugyanaz a három lenne, és két kör után mindenki tudná, hogy azokat
  nem kell nézni;
- a `chainPool` / `decoyPool` vágás `SZ_MAX_LEN`-hez igazodik, nem felezés. Két invariáns, amit könnyű
elrontani, és a `tests/szolanc_test.js` őriz:
- **`SZ_CARD_H` / `SZ_ACT_H`**: az átadás és a villantás UGYANAZT a téglalapot
  használja (méret *és* pozíció). A villantáson üresen fenn kell tartani a
  gombsor helyét — enélkül a középre igazítás 31 px-szel feljebb tolja a lapot.
- **`chainPool` / `decoyPool`**: a kevert lista kettévágva. Ha egy kalapból
  húznál, a csali megint jövőbeli láncszem lenne, és a játék előre kiadná magát.

## Szoba-töltés animációk (v10.292)
`RoomFillArt` — négy rajz, szobanyitáskor sorsolva (`BOH_ROOM_ART_COUNT = 4`),
a „TÖLTJÜK A SZOBÁT" felirat fölött. SVG, nem kép: a kontúr a `T.ink`-ből jön.
- **0 korsó** · **1 palack** · **2 feles-sor** (hat stampedli, balról jobbra)
  — mind a három EGY edényt tölt meg, és a töltés maga a folyamatjelző.
- **3 koccintás** — két korsó lendül össze, a becsapódásnál szikra, csillag és
  habcseppek. Ez az egyetlen, ami nem tölt: azt mondja, hogy *többen lesztek*.

Amit könnyű elrontani:
- A koccintásnál a **fülek kifelé néznek** — befelé fordítva a két fül a
  koccanáskor egymásba érne.
- A becsapódás **34%-nál** van, és a szikra/csillag/csepp MIND oda van időzítve.
  Ha az egyiket elcsúsztatod, szétesik a mozdulat.
- A nyugalmi helyzet ±30 egység és −13° dőlés, ezért a viewBox `-16 0 272 150`
  — a 16 egységnyi eltartás nélkül levágódik a két szélső korsó.
Teszt: `node tests/roomart_test.js` (mind a négy rajzol és animál, a koccanásnál
a rés tényleg nullára zár, és felvillan a csillag).

## Nehézségi korty-szorzó (v10.296) — EGY forrás
A szorzó a `DIFFICULTY_INFO` `mult` mezőjéből jön, és a szintek azonosítója
**`easy` / `mid` / `hard` / `extreme`** (1 / 2 / 3 / 5) — a `gameMeta.difficulty`
ezt tárolja. A `GAMES[].difficulty` (`könnyű`/`közepes`/`nehéz`) ettől FÜGGETLEN:
az a játék saját, statikus címkéje a kártyán, nem a partira beállított szint.
A kettőt összekeverni néma hiba: a magyar címkére illesztő szorzó mindig 1-et ad.

Hol számolódik és hogyan jut le:
- `PlayScreen`: `diffDrinks = diffMeta.mult`, a wildcarddal `diffDrinks * wcMult`
- ez megy le a `GameContent`-nek **`drinkMult` propként** — új játéknál ezt add
  tovább, ne számolj újat
- a könyvelés (`advanceLoverseny`) és a banner (`onResult`) **már szoroz**, tehát
  a korty-osztó sor csak KIJELZ: `PlayerDrinkRow`/`DrinkDistributor` `drinkMult`-ja
  kizárólag a megjelenített számot skálázza, a `onFinish` nyers marad

Egy felület, ami KIMARAD, és nem véletlenül:
- **Büntetés** (`PenaltyModal`) — abszolút, se nehézség, se wildcard nem szorozza
  (`docs/buntetes.md` 1. csapda, `penalty` jelző az `onResult`-ban)
- **Hajime, Kéz csere, Medúza** — abszolút (v10.370–371): a korty MAGA a
  hibaszám / összenézés-szám, se nehézség, se wildcard nem szorozza, és a
  „Fordított kör" sem fordít rajta. A jelző az **`absolute:true`**: az
  `onResult`-ban (banner) ÉS az `advanceLoverseny` `opts.absolute`-jában
  (könyvelés). A Medúza kör közbeni `DrinkDistributor`-a is `drinkMult={1}`-gyel
  megy (nyers). ⚠️ Audit-hiba volt: a banner „3 KORTY"-ot írt, miközben a vesztes
  a hibaszáma × nehézség-et itta (Sere 3 hiba → 9 korty nehéz szinten). Ezek a
  „számold-és-idd" játékok — a szám maga a korty. Teszt: `hajime_kezcsere_test.js`.

**Fejléc-korong: `stakeAbsolute` FIX korong (v10.372).** A három abszolút játék
mégis kap korty-korongot, de **fixet**: `stake:[1,5], stakeAbsolute:true`. A
`stakeAbsolute` a `stakeMult`-ot 1-re állítja (a nehézség/wildcard NEM szorozza a
korongot — nehéz szinten IS „1–5 KORTY"), a tone semleges (`T.inkMute`, nem a
difficulty-tone), és az info-lap külön jegyzetet ad. Az **Útvesztő** viszont
NEM abszolút (a vesztes `csapda-korty + 2` × nehézség), így NORMÁL skálázott
korongot kapott: `stake:[2,8]` → nehéz szinten „6–24 KORTY". A `stake_test`
VART_NULL listáján innentől csak a DNR/solo játékok maradnak.

A **Lóverseny v10.299-ig szintén kivétel volt** (`scale=1`) — már nem az, lásd lent.

Teszt: `node tests/diffmult_test.js` — mind a négy szinten összeveti a léptetőre
írt számot azzal, amennyi ténylegesen a játékosra kerül, és őrzi a büntetés
abszolút voltát.

## ⚠️ A `gameMeta` MENTETT config — nem callback-csatorna (v10.297)
A `gameMeta` egészében lemegy a Firestore-ba (`createRoom` → `rooms/<kód>`).
Csak **szerializálható** érték kerülhet bele: szám, string, tömb, sima objektum.
Egy React callback beletétele az EGÉSZ szobanyitást megöli:

> `invalid-argument — Unsupported field value: a function (found in field
> gameMeta.onBetUpdate)`

A csapda alattomos, mert **időben eltolva üt**: a callbacket a `PlayScreen`
teszi bele játék közben, a hiba viszont a KÖVETKEZŐ szobanyitáskor jön — így
véletlenszerűnek látszik, és az első parti még hibátlanul lefut.

Ha egy játéknak fel kell szólnia a `PlayScreen`-hez, az **prop**, nem `gameMeta`:
a `GameContent` már így adja tovább a `drinkMult`, `onLiveDrinkUpdate`,
`onSetHideFooter` mezőket. Új visszahívásnál ezt a sort bővítsd.

Két védőháló, ami ezt őrzi:
- `sanitizeForFirestore` kidobja a függvény-mezőket (a kulcs eltűnik, nem `null`
  lesz — egy `null` felülírna egy valódi mezőt)
- a `tests/fbstub.js` a valódi Firestore-ral azonosan **dob** függvényre is, nem
  csak `undefined`-ra. Amíg ez hiányzott, a hiba MINDEN teszten átment, és csak
  éles eszközön bukott ki.

Teszt: `node tests/roomcreate_fn_test.js` — a sanitizer viselkedése, és a valódi
repró: egy végigjátszott meccs UTÁN is nyitható új szoba.

## Fontos szabályok
1. Minden commitnál verzióbump kötelező (az `app.src.html`-ben!)
2. Kódot CSAK az `app.src.html`-ben szerkessz, majd `node build.js` (lásd BUILD WORKFLOW fent)
3. Nagy változásoknál Python patch script (`patch_5_XX.py`)
4. Assert-ekkel ellenőrizni a string replacement-et
5. `align-items:stretch` a footer rowon → egyforma magasság
6. Pill variánsok stabil `flex:1, minWidth:0, overflow:hidden` wrapperben

## Lóverseny: tartomány a fejlécben, és a tét is szorzódik (v10.299)
Két dolog változott együtt, és csak együtt van értelmük.

**A fejléc-korong TARTOMÁNYT mutat**, nem az éppen beállított tétet:
`stakeOf(meta, létszám) → [0, 6 × létszám]`, felszorozva a nehézséggel és a
wildcarddal. Az alsó határ 0, mert a **nyertes nem iszik**; a felső azért `6 ×
létszám` és nem 6, mert a vesztes a **saját tétjén felül a nyertesek kalapjából
is kap** — szélső esetben rajta kívül mindenki nyer 6-tal, és mind rá öntik.
A `stakeOf` **második paramétere a játékosszám** — ez az egyetlen ilyen a
mezőnyben, a többi csak a `gameMeta`-t nézi.

Korábban az élő tétet mutatta (`onBetUpdate` → `loversenyBet`). Az azért bukott,
mert a fejléc mást ígért, mint amennyit a játékos végül ivott. **A csatorna
megszűnt** — ha visszahoznád, előbb a kalapot is oldd meg.

**A tét szorzódik**: 2 korty nehéz szinten 6. A `scale=1` kivétel megszűnt az
`advanceLoverseny`-ben. Ami könnyen elromlik: a játék MINDENT nyers kortyban
tart (tét 1–6, ajándék a kalapból), a `drinkMult` csak a KIJELZÉST skálázza
(`shown()`, a `PlayerDrinkRow` `drinkMult`-ja), a könyvelés pedig egyszer szoroz
az `advanceLoverseny`-ben. **Ha itt is szoroznál az `onAdvance` számaiba,
duplán menne fel.** A léptető szándékosan nyers marad (1–6): a szorzót a
léptető alatti mondat írja ki (`6 kortyot (2 × 3)`).

Teszt: `node tests/diffmult_test.js` 3. blokkja — mindenki ugyanarra a lóra tesz
1/2/3-at, és a **vesztes ágra játszik rá** (addig újrapróbálja a futamot, amíg
megkapja): nehéz szinten `[3,6,9]` kerül fel. Ha ez a retry kikerül, a teszt
némán üresen fut át — az első változata pontosan így csúszott át.
A tartományt a `stake_test.js` 6. blokkja őrzi (2/3/5/6 fő → 12/18/30/36).

## Gombfeliraton NINCS pipa (v10.300)
Díszítő pipa (`✓` / `✔`) **egyetlen gomb feliratára sem** kerül — se elé, se
mögé. Ez húsz helyen élt („Ki osztom ✓", „Tét megerősítése ✓", „✓ Kitalálták",
„Senki nem rontott ✔", „N ember iszik ✔"…), és mind kikerült: a gomb szövege
önmagában mondja meg, mi történik.

Ami MARAD, és nem tévesztendő össze ezzel — ott a pipa nem dísz, hanem **maga az
állapot**:
- bevásárlólista-elem négyzete (`toggleCartItem`) — a pipa a „kipipálva"
- kvíz bónusz-tipp gombjai — a pipa a *saját választásod* és a *helyes válasz*
  jelölése; nélküle nem látszana, mit tippeltél

Szintén maradnak a `✅` **emoji** felületek (RSVP „✅ Jövök", „✅ Élő" állapot) —
az másik vizuális nyelv, nem ez a gombtípus.

## Lóverseny: kiosztás után (v10.300)
A „Ki osztom" megnyomása három dolgot csinál egyszerre, és ezek együtt járnak:
1. **a gomb eltűnik** (`!acceptedDistribution` a feltételében),
2. **a nyertesek kiesnek a listából** — csak az marad, akinek innia kell,
3. **a léptetők eltűnnek** (`readOnly`), mert már nincs mit osztani.

A megmaradt sor a **teljes** mennyiséget mutatja: `bet + given`, nem csak az
ajándékot. Ez a lényeg, amit könnyű elrontani — kiosztás előtt a sor szándékosan
csak az ajándékot lépteti (`cnt={given}`, a tét a jobb oldali chipben van), de
utána az a vesztes, aki nem kapott ajándékot, `0`-val szerepelne, holott a saját
tétjét meg kell innia.

Teszt: `node tests/drinkrow_unified_test.js` utolsó blokkja — kiosztja a teljes
kalapot, megnyomja a gombot, és mind a négyet ellenőrzi (sorszám csökken, gomb
eltűnt, léptetők eltűntek, egyetlen gomb feliratán sincs pipa).

## Szólánc létra: egy csip = egy szó (v10.301)
Az átadó-lap csíkja **`SZ_MAX_LEN` (=10) csipből** áll, és a beteltek száma
PONTOSAN a jelenlegi szószám — ugyanaz, ami a jelvényen áll (`4 SZÓ` → 4 csip).
Mind a betelt csip **a fokozat színét** viszi (`tone.badge`), egyetlen színnel.

Amit ez javított, és amit könnyű visszacsinálni: a létra korábban a SZINTEKET
mutatta (`i + 2`, tehát `MAX_LEN - 1` = 9 szakasz, 2-től indexelve), a már
teljesített szakaszok pedig a TÉMA színét vitték (`T.mint` — ez nem minden
témában zöld, világos témán kék), a jelenlegi meg a fokozatét. Így 4 szónál
**„2 kék + 1 zöld"** állt: se a csipek száma nem egyezett a jelvénnyel, se a
színük egymással.

A gyökér-ok az volt, hogy **v10.289** a kezdést 2→1 szóra és a maximumot
12→10-re vitte, de a létrát (és a tesztet, és ezt a doksit) nem igazította
utána. Ha a kezdő szószám megint változik, a létra `i + 1`-es indexelését
ellenőrizd.

Teszt: `node tests/szolanc_test.js` 4. blokkja — csipszám, betelt szám ÉS az
egyetlen szín. A régi létrával mind a három bukik.

## Kisebb/Nagyobb: fejléc-korong és a két fő gomb (v10.302)
**A korong tartományt mutat**, nem a KÖR gyűrűt. A játék korábban `stake:null`
volt (v10.276 „határtalan halmozók" csoportja), ezért a fejlécben a körszámláló
állt — pedig a felső határ kiszámolható.

A tét 1-ről indul, minden jó tipp után **+1** (alap) vagy **×2** (`stackMode`),
bukásnál a játékos a *pillanatnyi* tétet issza, majd a tét nullázódik. Ebből:
- **+1 mód** — a pakli szab határt: `[1, 52 × decks]`. Ez PONTOS.
- **×2 mód** — a valódi plafon `2^(lapok−1)`, ami sem kiírható, sem értelmes
  ígéret. Ezért a kijelzés a `KISEBB_X2_DOUBLINGS = 8` **gyakorlati plafonon**
  áll meg (256). Ez tudatosan választott szám, nincs játékbeli megfelelője —
  nyolcnál hosszabb hibátlan sorozatnál a korong ALULMOND. Ha valaha pontos
  akar lenni, a játékban kell tétplafont bevezetni, nem a korongon szépíteni.

**A két fő gomb EGY sorban van** (`flexDirection:'row'`, `flex:1`), magasságuk
marad 100 px. Fél szélességen a régi 26 px-es felirat + 38 px-es háromszög nem
fért ki, ezért 22 / 28, és `whiteSpace:'nowrap'` tiltja a tördelést — enélkül a
„Nagyobb" két sorba törne 360 px-es kijelzőn.

Teszt: `node tests/stake_test.js` 6b. blokkja — 1 pakli / 2 pakli / nehéz / ×2,
és a két gomb egy sorban, 100 px-en, törés nélkül.

## Ország-Város: szavazat-index és a kétjegyű betűk (v10.303)
**Minden szó KÜLÖN értékelhető.** A `hostVote` / `submitVote` sokáig index
nélkül képezte a kulcsot (`ovfjVoteKey(round, pid, cat)`), miközben a sorok és a
pontszámítás index-szel olvasnak. Következmény: bármelyik szó gombja a 0. szó
kulcsára írt, a 2.+ szavakra pedig „senki nem szavazott" állt — és a
`finishVoting` szabálya szerint (`vals.length === 0 || yes > no`) azok
**automatikusan pontot értek**. Az `ai` indexnek végig kell mennie az
`onVote(pid, cat, yes, ai)` láncon.

**Ahol két kezdet is jó, két különböző szabály él — ne keverd össze őket:**
- **kétjegyű** (`OVFJ_DIGRAPHS`): `NY` → „nap" és „nyár" is jó;
- **ékezetes pár** (`OVFJ_PAIRS`, v10.307): `a↔á e↔é i↔í o↔ó ö↔ő u↔ú ü↔ű`.
  Itt a szabály **KÉTIRÁNYÚ**: `O` alatt az „óra" is ér, és `Ó` alatt az „orr"
  is. A címke a pár mindkét tagjánál ugyanaz („O / Ó").
  Az `o` és az `ö` **nem pár** (ahogy az `u` és az `ü` sem): külön betűk, nem
  hosszú/rövid változatok — `Ö` alatt az „orr" nem ér.

A **digráf egyirányú, az ékezetes pár kétirányú** — ez szándékos különbség.
`N` alatt a „nyár" nem ér (a szűkebb kör nem olvadhat bele a tágabba), `O`
alatt viszont az „óra" igen: az `o` és az `ó` ugyanaz a hang, a játékos nem
azon bukjon, hogy melyik ékezetes alakra gondolt. A felület
ugyanazt mondja, amit a szabály: `ovfjLetterPair()` mindkettőt kiírja („N / NY”,
„O / Ó”), és a sorsoló animáció ilyenkor kisebb betűmérettel rajzol, hogy
beférjen.
Az `X` és az `Y` eleve nincs az `OVFJ_LETTERS`-ben.

**Egy szavazó-nézet, három hívási hely.** Az `OVFJVotingView`-t a host, a
telefon és (v10.303 óta) a host kör végi „Mit írtak?" panelje is rendereli — az
utóbbi `readOnly`-val, ami az értékelő gombokat rejti, de a szavazat-számlálót
és az érvényesség-jelölést meghagyja. A `tallies` a telefonon is megy: az adat
ugyanabban a szoba-pillanatképben ül (`ovfjV<pid>` mezők).

Teszt: `node tests/ovfj_vote_test.js` — a „TÖBB SZÓ" blokk a szavazat-indexet
őrzi (a javítás nélkül a 0. szó kulcsára megy és az ELSŐ szó gombja jelölődik),
az „EGY FORRÁS" blokk pedig azt, hogy egyetlen komponens-definíció van.

**A szószám körönként állítható** (v10.304): az `OVFJLimitPicker` a lobby mellett
a host kör végi lapján is kint van (`round < totalRounds`). Az `answerLimit`
lemegy az `ovfjState`-be, tehát a telefonok a következő körtől azzal dolgoznak.

Teszt: `ovfj_vote_test.js` „BETŰPÁROK" blokkja (22 eset, mindkét irány) és
`ovfj_sync_test.js` 1b. blokkja — az végigviszi az első kört, és a host kör végi
lapján ellenőrzi a három csempét, a szószám-választót és a „Mit írtak?" panelt
(utóbbiban NINCS értékelő gomb — `readOnly`).

## MENÜ → Vezérlés panel (v10.308)
Fentről lefelé: **vezető-fejléc → szobakód-kártya → NÉGY gomb EGY sorban →
„Játékos hozzáadása" (teljes szélesség) → Kilépés**.

Amit könnyű visszacsinálni, mert korábban másképp volt:
- a négy gomb **egy sorban** áll, nem 2×2 rácsban;
- a szobakód sorában **nincs apró „+"** — a játékos-hozzáadás lent, teljes
  szélességben, ONLINE és OFFLINE partiban ugyanúgy (korábban online szobában
  csak a pici „+" volt, offline csak a széles gomb — két hely, egy funkció);
- a **Kilépés szöveges gomb** (átlátszó háttér), nem tömör menta sáv;
- a **vezető-fejléc** nem sárga kártya: a lap saját háttere viszi, és a
  pontszám függőleges elválasztó után, csillaggal áll.

**A színek témából jönnek** (`T.mint`, `T.bgSoft`) — a küldött design kék
felületei ugyanezek egy kék témában. Egyetlen kivétel az „Újra" gomb fix zöld
árnyalata (`#2E9E76`): enélkül a semleges háttértől nem vált el a letiltott
„Vissza"-tól. Zöld akcentusú témában emiatt az „Újra" és a „Következő" közel
kerül egymáshoz — ott az ikon és a felirat különbözteti meg őket.

Teszt: `node tests/gamectrl_test.js` — online ÉS offline partiban méri az
elrendezést (egy sor, négy külön háttér, nincs apró „+", sorrend, Kilépés).
A menü PORTÁLBA renderel, ezért a teszt esetenként újratölti az oldalt —
enélkül a második eset mindkét panel gombjait látná.

## Nyolc képernyő az új design szerint (v10.311)
Egy csomagban nyolc felület igazodott a küldött mockupokhoz. A mockupok az
**`ice` (Jéghegy) témában** készültek — ha összevetnéd őket, előbb állítsd át a
témát, különben a meleg alapértelmezés miatt minden színt eltérésnek látsz.
Az összehasonlító képek Playwrighttal, a **buildelt `index.html`-ből** készültek.

**Játékosok (üres).** Középre igazított kör-ikon jelvény + „Még nincsenek
játékosok". A régi nagy halvány `0` kikerült. A szaggatott kontúr a **körön**
van, nem a lapon: a kártya tömör fehér, mint a képernyő többi lapja. A
„Játékos hozzáadása" **körvonalas** — tömör mentaként ugyanolyan súlyú volt,
mint a lenti „Tovább a játékokhoz", és két elsődleges gomb állt egy lapon.
Az info-sávban a haladás-pöttyök **jobbra** mentek: elöl felsorolás-jelnek
látszottak, nem állapotjelzőnek.

**Zene Felismerés.** A bakelit lemez **kikerült**, helyette hanghullám, közepén
a fehér kör lejátszás-gomb — a sáv maga a gomb. A `ZENE_WAVE` **fix** minta (a
véletlen minden újrarajzoláskor más sávot adna), a `wavePulse` animáció csak
lejátszás alatt fut, és **nem a zene ritmusára** — a preview-hoz nincs analizer.
A „Lejátszás" innentől **szöveg-felirat**, nem tömör gomb, alatta `ZENE_TICKS`
pöttyös idővonal (a preview hossza ismeretlenül **30 mp**-nek számít).

**5 dolog.** Érem-ikon a „KATEGÓRIA" fölé, a gyűrű 11→**7 px**, az öt jelölő
`flex:1`-gyel **kitölti a sort** (fix 50 px helyett), és ívelt nyíl mutat rájuk,
amíg egy sincs bejelölve.

**Mit választanál.** A gyűrűs visszaszámláló helyett **vízszintes sor**
(vonal — ⏱ szám mp — vonal): a gyűrű 88 px-et vitt el a két laptól. A body-beli
„MIT VÁLASZTANÁL?" felirat kikerült (a fejlécben már ott van). Minden kérdés
**két emojit** visz (`ea`/`eb`) a kör-jelvénybe — új kérdésnél **mindkettő
kell**, fél párral a lapok elcsúsznak. Az A/B **sarok-fül**, ezért a szülőn
`paddingTop:12` van: a fül 10 px-szel a lap fölé lóg.

## Mit választanál: 100 kérdés (v10.312)
A bank 15-ről **100**-ra nőtt. A játék `gameIdx % hossz` szerint lapoz, tehát a
darabszám maga is működési kérdés: 15 kérdésnél egy hosszabb esten belül
visszajött ugyanaz a dilemma.

A `statsA` a „hányan választanák az A-t" — **kitalált szám, nem mérés**. A játék
egyedül a többségi oldal eldöntésére használja (`statsA >= 50`), és a felfedés
ezzel zárja a kört („a többséggel értettél egyet" / „kisebbségben voltál").
Ebből jön három megkötés, amit új kérdésnél tartani kell:
- **nincs 50** — ott a többség érzésre is döntetlen, és a záró mondat olyat
  állítana, ami nem igaz;
- **1–99 között marad** — a 0 és a 100 azt ígérné, hogy az egyik oldalt SENKI
  nem választja;
- **mindkét oldalon kell nyerő kérdés** — ha minden érték 50 fölött állna, a „B"
  soha nem érne pontot, és a játék egy kör után kiadná magát.

Az opciók **60 karakternél rövidebbek**: a 74 px-es kör-jelvény mellett ennél
hosszabb szöveg 360 px-es kijelzőn négy sorba törik, és kilóg a 118 px-es lapból.

Teszt: `node tests/mitval_test.js` — böngésző nélkül fut (a tömb sima
objektum-literál, a forrásból kiértékelhető), ezért a teljes bank átnézése
másodperc. Őrzi a darabszámot, a két emojit (megléte ÉS hogy a páron belül
különböznek), a `statsA` fenti három szabályát, az ismétlődés-mentességet
(kérdés-pár és opció-szöveg szintjén is) és a hosszkorlátot.

**Időpárbaj.** A cél-lap **`T.mint`**, nem `T.ink` — a fekete tábla
hibaüzenet-sávnak látszott. Céltábla-ikon, halvány koncentrikus körök,
„Minél közelebb, annál jobb!" pirula. A játékos-kártya `isUp` jelzővel mondja
meg, kinél van a stopper („Te következel" / „Várakozik"), és az indító gomb a
**téma mentája**, nem a játékos saját színe: sárga játékoson a fehér felirat
alig látszott.

**Kártyacsata.** A szaggatott kontúr a **dobózónára** költözött; a sor tömör
fehér, benne `CB_ROUND_TONE` színes korong + pontozott vezetővonal. A korong
színe a **kör sorszámát** jelöli, nem a tulajdonost — játékos-színnel mind az öt
sor egyforma lenne. A kéz **legyezőben** áll (a kiválasztott lap kiegyenesedik),
a lapok 36×48 → **46×62 px**, és a `CB_SUITS` jel az **értékből** jön, hogy
ugyanaz a lap mindig ugyanazt vigye. A színjel dísz: a játékban csak a szám számít.

**Szűrés.** A kategória chip-pirulákból **teljes szélességű sor** lett, színes
ikon-csempével és rádió-koronggal (`FILTER_CATS`); a nehézség **arc-ikonos**
kártya (`FILTER_DIFFS`). A három fokozat színe **FIX**, nem témafüggő: a
„zöld = könnyű, piros = nehéz" jelentés nem lehet kék.

**Játékmenet.** A nehézség és a játéksorrend **kompakt sor-kártya** lett
(`SetupPickCard`), egymás mellett, a részletek `SetupPickSheet`-en nyílnak; a
max körök saját dobozt kapott. A stat sáv (játékos / játék / perc) **marad**.
A „Nehézségi szintek" külön info-gomb megszűnt — a választó **maga írja ki** a
kortyszorzót (`DIFFICULTY_INFO[].mult`, `N× korty` chip). Ez nem elhagyható:
a szint fő hatása a szorzó, és a `diffEasyNote`-féle szövegek csak időzítőkről
beszélnek. A MÓDOK sorai fehérek, kör-ikonnal — a bekapcsolt mód korábban tömör
menta sáv volt, súlyosabb, mint a képernyő elsődleges gombja.

A `SetupPickSheet` sorai `role="radio"` + `aria-checked`-et visznek: a
kiválasztottságot a korong és a háttér mutatja, szöveges „MOST EZ" nélkül —
a jelölés így is megfogható géppel és teszttel.

Teszt: `node tests/setupflow_test.js` (három külön doboz, a két kompakt kártya
egy sorban, a választó kiírja mind a négy szintet a szorzóval, és pontosan egy
sor van bejelölve).

## Splash: a logó mögött nincs semmi (v10.313)
A nyitóképernyőn a logó **leérkezik, és megáll** — `impactDrop` + `impactSettle`,
más nem. A becsapódás-effektek kikerültek:
- **fehér villanás** (`#splash-flash` + `splashFlash`) — teljes képernyős
  felvillanás a becsapódás pillanatában,
- **lökéshullám-gyűrűk** (négy `.splash-shock` + `splashShock`) — a logó mögül
  kifutó körök,
- **fényudvar** (`impactGlow` indulásnál, `splashLogoIdle` 2,3 mp után
  végtelenítve) — a logó körüli lüktető glow.

A logón most **fix** `drop-shadow` van, nem animált filter: ez árnyék, nem
fényjáték. Aki visszaállítaná, ne csak a keyframe-eket hozza vissza — a
`_startSplashAnim` időzítései és a témából jövő `glow`/`ring` színek is
kikerültek. A `--splash-ring` amúgy is halott volt: beállítottuk, de sehol nem
használtuk.

A felirat (`splashLetterSlam`) és a tagline (`splashTagline`) **marad** — azok
nem a logó mögött vannak, hanem alatta, és a szöveg érkezését jelzik.

## DNR exkluzív: hat játék (v10.314)
A jelölő a `GAMES[]` bejegyzésen a **`dnr:true`** mező — nem a `category`.
A kategória marad, ami volt (mind a hat `Csapat`); a DNR-státusz e mellé jön.
Aki `category:'DNR'`-t írna, az kiesne a saját kategória-szekciójából.

A hat játék: **blackjack, imposztor, kisebb, beerpong, powerhour, ovfj**
(a `busz` a hetedik, de az azonosítóval van bedrótozva: `g.id === 'busz' || g.dnr`).

A jelölő két helyre megy le, és sehova máshova:
- a Szűrés `DNR Exkluzív` sora (`f === 'DNR'`),
- a kártyán a **★ DNR EXKLUZÍV** szalag.

Amit könnyű összekeverni: a `config/homeConfig.dnrAppsEnabled` kapcsoló **NEM**
ezekre vonatkozik. Az a főoldal alján lévő „TOVÁBBI DNR" sort kapcsolja
(`dnrAppsOn`, egyetlen helyen) — a DNR exkluzív játékok a listában attól
függetlenül ott maradnak.

## Kártyacsata, Mit választanál, Időpárbaj, Ritmus, Quiz (v10.315)

**Kártyacsata — a lerakott lap KISEBB.** A `CardChip` `small` propja 46×62-ről
30×38-ra viszi a lapot a kör-soron. A méret nem esetleges: a sor `minHeight`-ja
62 px, és a 30×38-as lap (+2 px keret, +2 px dobózóna-keret, +16 px sor-padding)
pontosan 62-t ad — **a sor magassága lerakáskor sem változik**. Ha a lap vagy a
paddingek változnak, a `minHeight`-ot utána kell igazítani, különben a sorok
megugranak lerakáskor.

**A lap visszahozható a kézbe** — kétféleképp, és mindkettő ugyanoda fut:
a soron kívül elengedve, vagy egyszerűen **rákoppintva** (a `pointerdown`
kezdőpontjához képest 6 px-nél kisebb elmozdulás = koppintás). A kéz
`sort((a,b)=>a-b)`-vel rendezve marad, különben a visszatett lap a legyező
végére ugrana. A kéz `justifyContent:'center'`.

**A tervező-lap fölött két sor** mondja el a szabályt és a tétet — enélkül a
képernyő egy nevet és öt üres sort mutatott.

**Mit választanál — az óra NEM indul a lap megjelenésével.** `started` állapot +
„Felfed & Indít" gomb, ugyanaz a minta, mint az Ötdolognál. A kérdés indulás
előtt **nem látszik**: ha látszana, a játékos elolvashatná, majd felkészülve
indítaná, és az óra semmit nem mérne. A választás már **nem** hív `startTimer`-t
(az meghosszabbította volna a kört).

**⚠️ Időpárbaj — alkomponens NEM mehet a törzsbe.** A `PlayerCard` és a `BigBtn`
a játék törzsében volt definiálva, ezért minden újrarendereléskor ÚJ
függvény-azonosságot kapott: a React nem frissítette a fát, hanem **leszedte és
újramountolta**, az avatar `<img>` pedig újratöltődött. Ez volt az „ugrálnak az
avatar képek". Mindkettő kikerült a komponensen kívülre
(`IdoparbajPlayerCard`, `IdoparbajBigBtn`), a `tgt` pedig **prop**, nem closure.
Új alkomponenst ne tegyél a törzsbe.

**Ritmus — van fejléc-korong.** Eddig `stake:null` volt („határtalan halmozók").
A vesztes a **pontkülönbséget** issza, és a pont `Math.max(0, …)`-szal 0-ra van
vágva, tehát a plafon a **nem-csapda felvillanások száma**. A `ritmusMaxDrinks()`
a játék saját ütemezéséből számol (900→380 ms láthatóság, 150→60 ms rés),
`(1 - trapChance)`-szal szorozva: 30 mp / 20% csapda → **1–32 korty**.
Ha a `spawnNext` tempója változik, ezt a függvényt is át kell vezetni.

**Quiz — a korty-kiosztó a KÖZÖS `PlayerDrinkRow`.** Kézzel lemásolt változat
volt benne: unicode `−`/`+` a korongos `BohIcon` helyett, saját színek, és
hiányzó `aria-label`. A `quiz_test.js` emiatt a `'+'` feliratra kattintott —
most `button[aria-label="Egy korttyal több"]`-re, mint a többi korty-teszt.

Teszt: `stake_test.js` (Ritmus három beállítással), `quiz_test.js`,
`drinkrow_unified_test.js`.

## DNR Pub: fix gombsávok, címkék, értékelő lap (v10.316)

**A két gombsáv PORTÁLBA megy.** A lista alján az „Új keverés" + „Receptek", a
részleteknél a „Szerkesztés" + „Értékelés" — mindkettő `ReactDOM.createPortal`
a `document.body`-ba, ugyanazzal a `bottom:'calc(-1 * env(safe-area-inset-bottom)
- 80px)'` számítással, mint a `DrinkForm` lábléce. Ez nem stílus: a `100dvh` és
az animált wrapper iOS PWA-ban elcsúsztatná a sávot a valódi képernyő-aljtól
(lásd `docs/safe-area.md`). A görgő terület alsó paddingja ezért
`calc(env(safe-area-inset-bottom) + 104px)` — enélkül az utolsó kártyát takarná.

A **„Receptek" szándékosan kicsi** (ikon + 11 px felirat): az elsődleges akció az
új keverés felvétele, a receptek csak egy átkapcsoló. Két egyforma súlyú gomb
korábban azt sugallta, hogy egyenrangúak.

**Fotó helyett címke.** A fotó-feltöltő kikerült az űrlapból, de az `image`
mezőt a mentés **visszaadja** — enélkül a korábban feltöltött képek az első
szerkesztéskor csendben eltűnnének. A címkék **kisbetűsítve és trimmelve**
tárolódnak (`addTag`), különben az „Édes" és az „édes" két külön címke lenne, és
a szűrő egyiket sem találná meg. A már használt címkék javaslatként megjelennek
(`tagSuggest`) — gépelés helyett egy koppintás, így nem szóródik szét a névtér.

**A tag-szűrő a típus-szűrő UTÁN fut**, tehát a kettő kombinálható („Shot" +
„édes"). Több kijelölt címkénél **MINDEGYIKNEK** szerepelnie kell az italon.
Az `allTags` egy forrás: a szűrő és az űrlap javaslatai ugyanabból dolgoznak.

**Az értékelés külön lapra került** (`ratingFor` → `SheetOverlay`). Korábban a
csillagok és a „ki vagy?" profil-választó a részletek kártyájába volt ágyazva:
a kártya minden megnyitáskor más magasságú volt, és a választó lejjebb tolta az
egész lapot. A lapon a csillagok csak akkor élők, ha már ki van választva a
értékelő — különben a pontszám nem tudná, kihez tartozik.

**A Törlés a szerkesztő lap aljára költözött**, megerősítéssel. A részleteknél
ugyanakkora súlyt kapott, mint a Szerkesztés, holott visszavonhatatlan.

**A kosárba tevés ikon lett**, a „Keverte:" sor jobb szélén. Teljes szélességű
gombként kettévágta a lapot a hozzávalók és az értékelések között.

## Kisebb/Nagyobb: observer nézet és élő korty-könyvelés (v10.317)

**A kortyok MENET KÖZBEN kerülnek fel.** Eddig csak a `finishGame` könyvelt, az
pedig kizárólag akkor futott le, ha a pakli elfogyott vagy egy játékos maradt —
ha a parti előbb lépett tovább, **minden rontás nyom nélkül elveszett**. Mostantól
minden rontásnál azonnal megy az `onLiveDrinkUpdate`, és a `finishGame` **csak a
győztes pontját** adja. Ha ott is osztanánk kortyot, minden rontás duplán számítana.

A két csatorna másképp skáláz, és ezt könnyű elrontani:
- **`onLiveDrinkUpdate` NYERS számot vár** (nem szoroz) → itt `failedPot * drinkMult` megy;
- **`onResult` maga szoroz** (`diffDrinks * wcMult`) → oda a nyers `failedPot` megy.
A fejléc-korong is szorzódik (`stake_test`: nehéz szinten 3–156), tehát a
kiosztott korty és a korong ígérete csak így marad szinkronban.

**A tipp AZONOSÍTÓT visz** (`kisebbGuess.ts`). Enélkül két egyforma tipp
(ugyanaz a játékos, ugyanaz az irány) ugyanaz a mezőérték lett volna, a Firestore
nem küldött volna újabb snapshotot — ez volt a „nem működnek a gombok". Ráadásul
a régi tipp bennragadt a mezőben, és a kör visszaértekor **magától lefutott
volna**. A host `lastGuessTsRef`-fel dobja a már feldolgozottat.

**A `kisebbTurn` bővült**: `card`, `lives`, `livesOn`, `activePids`, `remaining`.
Az observer enélkül nem tudta megmutatni, mire tippel az ember, és **nem látszott
az élet** sem.

**`KisebbCard` modul-szintű** — a host és az observer UGYANAZT a lapot rajzolja,
így a két képernyő nem tud elcsúszni egymástól. (És nem a komponens törzsében:
ott minden újrarenderelés újramountolna — lásd az Időpárbaj avatar-hibáját.)

A „Ki vagy?" képernyő a többi választóval egy nyelvet beszél: kör-ikon jelvény,
avataros sorok, chevron — nem tömör színes névgombok.

## Nyolc javítás: bannerek, rácsok, csapdák, PWA-kapcsolók (v10.318)

**⚠️ A banner ELŐBB jön, mint az advance.** A „Ki vagyok én" és az „5 dolog"
fordítva hívta: `onAdvance` → `onResult`. Az advance `gameIdx`-et válthat, a
`useEffect([gameIdx])` pedig `setGameResult(null)`-t hív — a banner így
kitörlődhetett, mielőtt megjelent volna. Új játéknál is EZ a sorrend:
**`onResult`, aztán `onAdvance`.** Mindkettő `winners`/`losers` tömböt is kap,
különben a banner csak a nevet tudja, az arcot nem.

**Szerencsekerék — a címke nem csúszhat a hub alá.** A `labelR` eddig fix arány
volt (`rad × 0.45` két játékosnál), a középső „PÖRGESS!" gomb viszont `46·k`
sugarú: két főnél a név pont alá került. Mostantól a `labelR` alsó határa
`hubR + címkeblokk/2 + 6` — ha a hub vagy az avatar mérete változik, ez
automatikusan követi.

**⚠️ Útvesztő — egy TÍPUSBÓL TÖBB is lerakható.** A kód önmagával került
ellentmondásba: a `TRAPS` a mezők ötöde (6×6-on 7, 7×7-en 10), a `canPlace`
viszont típusonként egyet engedett, és csak öt típus van. A lerakás így a
nagyobb pályákon SOHA nem telt be — a számláló „5 / 10"-en állt, a „Kész" gomb
pedig hazudott. A típusonkénti korlát került ki, nem a képlet: a `gamecfg_test`
azt őrzi, hogy a csapdaszám **kövesse a pályát**. Ha valaha visszajönne a
típusonkénti korlát, a `TRAPS`-ot is le kell sapkázni a típusok számára.

**Memória — a rács oszlopszáma a LAPOKBÓL jön**, nem a helyből. Az `auto-fill`
más párszámnál csonka utolsó sort hagyott. A `memCols` a négyzetgyökhöz
legközelebbi OSZTÓ: 8 lap → 4×2 · 12 → 4×3 · 16 → 4×4 · 20 → 5×4 · 24 → 6×4.
A kör végén **végeredmény-tábla** mutatja, ki hány párt talált — eddig csak a
győztes és a vesztes látszott, a köztük levők teljesítménye sehol.

**Kvíz — a vesztes is bekerül a bannerbe.** A kiosztás után `onResult` csak a
nyertest vitte (`drinks:0`, `losers` nélkül). Most `winners`/`losers` megy, és a
korty is: ha mindenki ugyanannyit kapott, egy szám áll a banneren, ha nem, a
`loseNote` sorolja fel nevenként — ugyanaz a szabály, mint a `givePenalty`-nél.

**PWA appok külön kapcsolhatók.** A `config/homeConfig.dnrApps` térkép
appokra bontva (`{ bar:false }`), a `dnrAppEnabled()` egy forrásból dönt.
A hiányzó mező **BE**-t jelent — egy régi config különben csendben mindent
elrejtene. A „TOVÁBBI DNR" sor akkor is elmarad, ha a mester-kapcsoló BE van,
de egyetlen app sincs engedélyezve (üres lapra vinne).

**Kártyacsata** — a kör-sor összege EGY lapnál is kint van (eddig csak 1-nél
többnél), és a `SetupPickSheet` sorai megkapták a 18 px vízszintes paddingot.

## Wildcard, dupla kör, Kategória, Tapper (v10.319)

**⚠️ A wildcard KÉT részre válik szét.** Az időzítő bármikor lejárhat — akár a
Ritmus közepén —, és a teljes képernyős popup ott elvágta a kört. A szétválasztás:
- a **SZABÁLY** (`activeWildcard`: felső sáv + hatás, pl. a dupla szorzó)
  **azonnal** életbe lép — ez csak megjelenik, nem szakít félbe semmit;
- a **POPUP** (`showWcPopup`, és a Szerencsekör bannere) csak a **következő
  átmenetnél** jön elő, a `commitRound` blokkjából, elsőbbséggel a körszámláló
  fölött (a kettő egymásra csúszna).

Ez a határvonal nem esztétikai: a `stake_test` azt őrzi, hogy dupla wildcard
alatt a fejléc-korong a TELJES szorzót mutassa (nehéz × dupla = 6). Ha a szabály
is az átmenetig várna, az a teszt — és vele a korong ígérete — elcsúszna.
A Szerencsekör **pontja** is azonnal felmegy (az csak állapot), csak a bannere
vár a popupra.

**Kivétel a magukban futó játék** (`isSoloGame` — Busz, Power Hour): ott nincs
átmenet, amire várni lehetne, ezért a wildcard szándékosan menet közben jön.
A `soloNowRef` követi az épp futó játékot. Ha ez a jelző elromlana, a Buszban
soha többé nem lenne wildcard.

**Dupla kör: a banner sem írhat „+1"-et.** A könyvelés régóta szorzott
(`points + pm[id] * wcMult`), a banner viszont **bedrótozott** `'+1'`-et
mutatott — a nagy kártyán és a kicsinyített sávon is. Dupla körben két pont ment
fel, a felirat meg mást állított. A szám mostantól a banner SAJÁT effektjéből
jön (`gameResult.effect === 'double' ? 2 : 1`), nem az élő `wcMult`-ból: egy már
lezárt banner különben megkapná egy későbbi kör szorzóját.

**Kategória: ki kezd.** A játék körbe megy, de sehol nem állt, kinél indul a sor
— a footer „most ő jön" pirulája a következő kört jelzi, nem a kezdést. A
`challenger` innentől prop, és a kategória-lap alatt egy sor mondja ki.

**⚠️ Tapper: a párost a HOST küldi le** (`tapperPair`). Az observer eddig
találgatta („az első más `id`-jű játékos"), a host viszont **véletlenszerűen**
sorsol ellenfelet. Kettőnél több játékosnál a kettő rendszeresen eltért: a
telefon a rossz névre írt (`tapperInput.<név>`), a host pedig sosem látta meg a
nyomást — ezért „csak a host képernyőn" ment a játék. A `tapperInput` NÉVVEL
kulcsolt, tehát a szinkronizált párosnak és a hosti névnek egyeznie kell.

## Ország-Város és a Büntetés pont-módja (v10.320)

**⚠️ Egy szavas módban az Enter NEM ment.** `lim === 1`-nél nincs `+` gomb és
nincs szó-chip sem (`lim !== 1 && saved.length > 0`) — az Enter viszont
meghívta az `addWord`-öt, a szó `saved`-be került, az input letiltódott
(„megvan mind"), és **semmi nem vette ki onnan**. A szó véglegesen bennragadt.
Innentől `lim === 1`-nél az Enter csak a következő kategóriára ugrik, és a
`disabled` sem kapcsol be (`full && lim !== 1`).

**Idő nélküli körben csak teljes lappal lehet beadni.** Nincs, ami lezárja a
kört, ezért a „Kész vagyok!" addig letiltott, amíg minden kategóriában megvan a
kért **darabszám** (`ovfjLimit(limit) || 1`) érvényes szó. Időzítős körben ez
NEM áll: ott az óra zár, és a félig kitöltött lapot is be kell tudni adni.

**A betűkészlet sima latin** (`A…Z`, Q/W/X/Y nélkül). A magyar készlet (Á, Ő,
CS, LY, TY, ZS…) túl sok játszhatatlan kört adott. Az **érvényesség szabályai
változatlanok**: az ékezetes pár továbbra is kétirányú (`O` alatt az „óra" is
ér), a digráf pedig egyirányú (`N` alatt a „nyár" NEM ér) — azok a húzott
betűtől függetlenül élnek, és a `ovfj_vote_test` őrzi őket.

**A host kihagyhatja magát.** A `HostPickScreen` régóta tud `onSkip`-et, az
Ország-Város csak nem adta át. Ha a host nem játszik, az írás fázisban nem
üres űrlapot kap, hanem a **haladást** (ki van kész) — a `hostPid === null`
ágakat a kód már eddig is kezelte.

## Büntetés: korty VAGY pont (v10.320)
A `PenaltyModal` kapott egy szegmens-váltót. A két ág ugyanazt a kiosztót
használja, csak más mezőbe ír: `drinks` vagy `points`. **A váltás nullázza a
kiosztást** — ami kortynak szánt 3-as volt, pontként mást jelentene.

A `givePenalty` `opts.kind`-ból dönt. Pont módban a kapók a banner **nyertes**
oldalára kerülnek (`drinks:0`, hogy a szám-oszlop ne írjon korty-számot), és a
modal saját címet ad („Ki kap pontot?") — a hívó „…ki igyon?" felirata ott
ellentmondana. Ami **nem** változott: a szám mindkét ágban ABSZOLÚT, se a
nehézség, se a wildcard nem szorozza (`docs/buntetes.md` 1. csapda).

Mindkét belépő átadja a típust. **A MENÜ-gomb neve v10.368 óta „Osztás"**
(régen „Büntetés") — mivel pontot is lehet vele adni, a „büntetés" szó
félrevezető volt; a korty-módú modal címe ezért „Ki igyon?" (a pont-módúé
változatlanul „Ki kap pontot?"). A Wildcard-belépő marad „Szabályszegő?".
⚠️ Öt teszt a régi feliratra kattintott (`penalty_test`, `penalty_unified_test`,
`diffmult_test`, `gamectrl_test`, `nopoints_test`) — mind átállt „Osztás"-ra.

**⚠️ A banner a TÉNYLEGES pontot mutatja (v10.367).** Korábban a nyertes-oldali
szám bedrótozva `+1` (dupla körben `+2`) volt — a `wcPts` a wildcard-effektből
jött, nem a kiosztott pontból. Pont-büntetésnél ez hazudott: Kecsi 5 / Luca 2
kiosztásnál a fejléc „+1 PONT"-ot írt, a valós bontás csak a jegyzetben volt.
Innentől a `givePenalty` pont-ága **`winPoints`** mezőt küld: egyforma osztásnál
a szám (a banner „+N PONT"-ot ír), fejenként MÁSnál `null` — akkor a banner
**elrejti a metrikát**, és a jegyzet sorolja fel nevenként (Kecsi 5⭐, Luca 2⭐).
A normál győzelem (nincs `winPoints`) változatlanul a `wcPts`-t mutatja.
Teszt: `penalty_unified_test.js` 9a/9b blokk.

## 🌪 Szélvihar (Busz) — mikor sül el (v10.320)
A lánc ellenőrizve, `node tests/szelvihar_test.js`. Négy feltételnek EGYSZERRE
kell teljesülnie, különben csendben nem történik semmi:
1. **online szoba** (`roomCode`) — offline Buszban nincs;
2. a Busz beállításokban a **Szélvihar kapcsoló BE** (`buszConfig.szelviharEnabled`,
   alapból KI);
3. a játék a **`bus` fázisban** van;
4. van legalább egy **néző, aki NEM ül a buszon** (`busWatchers[pid]` igaz, és
   vagy nincs a `busRiders` között, vagy már `busRiderDone`). Ha senki nem nézi,
   az ütemező 45 mp múlva újrapróbál.

Az időzítés **3–10 perc** (`randomDelay`), tehát egy rövid teszt-partiban simán
elő sem jön — ez nem hiba. A `window.__szelviharTestDelay` erre való: az első
tüzelés idejét írja felül.

A gomb 3 mp-ig él a célnál, az esemény 5 mp után magától törlődik. A megnyomás
új útvonalat oszt ÉS a még úton lévő buszozókat visszateszi a startra
(`busRiderPositions[rid] = 0`), majd `szelviharAnnounce`-ot ír — arra ugrik fel
mindenkinél a popup.

## „Fradi - Grill" shot-sorozat a Pubban (v10.321)
Hét beépített DNR keverés (`FRADI_GRILL_SHOTS`, modul-szintű konstans a
`BarScreen` felett, a `DNR_MIXES`-be spreadelve). Egyetlen alap-arány, hét
ízvariáció: **csak a HELL és a Sió íze változik**, a Finlandia és a szóda /
citrom-lime nem — ezért a hét bejegyzés egy `.map()`-ből jön, nem hét kézzel
írt objektumból.

**Az arányok 1 literre vannak felszorozva.** A kapott alap
(250 Finlandia : 250 HELL : 250 Sió : 100 szóda) **850 ml**, tehát a szorzó
1,176 — így áll a recept **295 / 295 / 295 / 115 ml**-en, ami pontosan 1000 ml.
Ha az arány valaha változik, a négy szám összegének 1000-nek kell maradnia
(a `bar_fradigrill_test` ezt méri): a `serv:25` ezen a literen alapul
(1 liter ÷ 4 cl-es feles ≈ 25 adag), és a részletek lapján az adagszámláló
ebből skálázza a mennyiségeket.

**A címke KISBETŰS** (`FRADI_GRILL_TAG = 'fradi - grill'`). Az `allTags` és a
tag-szűrő is `toLowerCase()`-el dolgozik, egy nagybetűs változat külön címkévé
esne szét, és a szűrő egyiket sem találná meg — ugyanaz a szabály, amit az
űrlap `addTag`-je érvényesít a kézzel felvett italokra.

A **címkék a részletek lapján is kint vannak** (a jegyzet alatt, pirulákban).
Eddig kizárólag a lista szűrőjében látszottak, tehát a recept mellett sehol nem
derült ki, milyen címke alatt fut az ital.

Teszt: `node tests/bar_fradigrill_test.js` — a hét recept adata (1000 ml,
egyedi HELL+Sió páros, egy közös kisbetűs címke), a lista, a szűrés (a címke
nélküli Barack Attack / Bogyóbomba kiesik) és a részletek lapja.

## Pub: az értékelő lap alatt eltűnik a gombsáv (v10.322)
A részletek „Szerkesztés / Értékelés" sávja `ReactDOM.createPortal`-lal a
`document.body`-ba megy (`docs/safe-area.md` — iOS PWA-ban másképp nem tapad a
képernyő aljához). Emiatt viszont **magasabban ült, mint a fölé nyíló értékelő
lap**, és rácsúszott a csillagokra: a „HÁNY CSILLAGOT ÉR?" sort a sáv takarta,
és rá sem lehetett koppintani.

**Nem z-indexszel javítjuk.** A sáv a MÖGÖTTE lévő részletek laphoz tartozik —
aktívnak sem szabad látszania, amíg az értékelő lap nyitva van. Ezért
`{!ratingFor && ReactDOM.createPortal(…)}`: a lap alatt egyszerűen nincs sáv.
Ugyanez a minta bármelyik jövőbeli portálos sávra: ha lap nyílik fölé, a sávot
a lap állapota kapcsolja ki, nem a rétegsorrend.

A `SheetOverlay` alsó `calc(6px + env(safe-area-inset-bottom))` paddingja
változatlan — az a home indicatortól tartja el a tartalmat, a takarást nem az
okozta.

Teszt: `bar_fradigrill_test.js` „AZ ERTEKELO LAP" blokkja. A fogódzó a
**hit-test** (`elementFromPoint` a csillag-sor közepén), nem a geometria: a sáv
nem tolta el a tartalmat, csak ráfeküdt, ezért a „képernyőn belül van" ellenőrzés
a hibás verzión is átment. Az `elementFromPoint` viszont a sávot adta vissza.

## Pub: az értékelés visszavonható (v10.323)
Az értékelő lapon a saját pontszám törölhető — „Értékelésem törlése", a
csillagok alatt, és **csak akkor jelenik meg, ha a kiválasztott értékelő már
értékelt** (`mine > 0`). Nincs megerősítés: egy koppintással vissza is rakható
egy csillag, szemben az ital törlésével, ami visszavonhatatlan (az ezért maradt
a szerkesztő lap alján, megerősítéssel).

**A 0 csillag NEM visszavonás.** Az `avgOf` az értékek átlagát veszi, tehát egy
lementett 0 lehúzná az átlagot — „mindenki utálja" lenne belőle, holott a
játékos épp azt mondta, hogy nem akar véleményt adni. A mezőt tényleg ki kell
venni a térképből, ezt teszi az `unrate`.

**Beágyazott `FieldValue.delete()`, nem dotted path.** A `set({ [drinkId]:
{ [rater]: FieldValue.delete() } }, { merge:true })` alak azért kell, mert a
`update('id.rater')` a pontot MEZŐÚTKÉNT értelmezné — egy pontot tartalmazó
ital-id (a Firestore auto-id-k is bármit tartalmazhatnak) csendben rossz helyre
írna. A `set`+`merge` a kulcsokat szó szerinti mezőnévnek veszi; a `fbstub` is
így viselkedik.

Teszt: `bar_fradigrill_test.js` „AZ ERTEKELES TORLESE" blokkja. A fogódzó a
**store** (`window.__fbStore`), nem a felület: a kulcsnak el kell TŰNNIE
(`{}`), nem `0`-ra vagy `null`-ra állnia — a felületen mind a három egyformán
„nincs értékelés"-nek látszik, az átlagban viszont nem.

## Busz: mi fordult ezen a megállón? (v10.324)
A „Húzott lapok" sor pozíciónként **mindig csak az UTOLSÓ lapot** mutatja
(`busPositionDrawnCards`), mert a következő buszozó felülírja. Az előzményt
ezért külön térkép őrzi:

```
busPositionHistory[posIdx] = [{ c: lap, r: [{ id, ok }] }, …]
```

A megállóra koppintva a `BusStopHistorySheet` nyílik — **egy komponens**, mert a
host tábla és a nézőmód ugyanazt mutatja; két másolat elcsúszna egymástól
(ugyanaz a hiba, ami a korty-sornál négy változatot szült).

Három dolog, amit könnyű elrontani:
- **Egy húzás TÖBB buszozóhoz tartozhat.** Aki ugyanazon a megállón áll, mind
  UGYANARRA a lapra tippel, ezért az `r` tömb, nem egyetlen azonosító.
- **KÉT könyvelő hely van.** A host (`resolvePosition`) és a játékos-eszköz
  (`BuszPlayerView`, inline másolat) külön oldja fel a pozíciót — a
  `busPushHistory` hívást MINDKETTŐBE be kell tenni, különben a telefonról
  játszott kör nyom nélkül marad.
- **A `BUS_HISTORY_MAX = 12` nem esztétika.** A TELJES `buszState` újraíródik a
  `rooms/<kód>` dokumentumba minden lépésnél, tehát a történet minden eleme
  drágítja az összes további írást. A plafonnál a **legrégebbi** esik ki.

A jelvény (darabszám a lap sarkán) csak **1-nél több** előzménynél jelenik meg:
egyetlen bejegyzésnél a látható lap maga az egész történet, ott a jelvény
zajt csinálna. Nélküle viszont senki nem tudná, hogy van mit megnyitni.

A történet ott nullázódik, ahol a `busPositionDrawnCards` is: a busz indulásakor
és a **szélvihar** új osztásánál. (A `startBus` eddig egyiket sem nullázta —
egy újrajátszott parti a régi húzott lapokkal indult volna.)

Teszt: `node tests/bus_history_test.js`. A 2. blokk a lényeg: **végigjátszik**
három bukott tippet ugyanazon a megállón, és a `__fbStore`-ból olvassa vissza a
hármat — seedelt előzménnyel a renderelés akkor is átmenne, ha a könyvelés soha
nem írna semmit. A tipp-gombokra **várni kell** (bukás után 6 mp-ig áll az
eredmény-sáv); fix várakozással a 2. és 3. kattintás némán elveszne.

## Blackjack: a telefonos felület három képernyője (v10.325)
A küldött mockupok szerint igazodott a **csatlakozás**, a **tét** és az
**asztal**. Az összehasonlító képek Playwrighttal, a buildelt `index.html`-ből
készültek, a **`BlackjackObserverView`** közvetlen mountolásával (a szoba a
`fbstub` `__fbStore`-jában ül) — a teljes parti végigjátszása nélkül.

**Csatlakozás.** A három készlet-választó **EGY sorban**, csempeként (korsó +
szám + „KORTY" pirula). Egymás alatt, teljes szélességű gombként mindhárom
ugyanakkora súlyú volt, mint a képernyő elsődleges akciója. A kijelölést
**borostyán keret** viszi, nem menta: a menta a megerősítő gombok színe, itt
egy választás áll, nem egy akció. A pipa zöld **körbe** került konfettivel
(`BJ_CONFETTI` — a pozíciók FIXEK, véletlennel minden újrarendereléskor máshova
ugrálna a szemcse), és a blokk nyitánya vonal–korsó-medál–vonal.

**Tét.** A lap felső harmada `T.mintSoft`, benne a medál, a cím és a tömör
**„Készleted" sáv**. A −/+ **kör**, a szám keretes dobozban. Új a
**gyorsválasztó sor** (1/2/3/5 korty): ami nem fér a készletbe, az **le van
tiltva** — enélkül egy koppintással olyan tétet állítana be a játékos, amit a
`setMyBet` clamp-je (`Math.min(myChips, v)`) úgyis visszavág, és a felület
mást mutatna, mint ami ténylegesen bemegy.

**Asztal.** A poszton halvány ♣/♥ vízjel (`aria-hidden`, `pointerEvents:none`).
A lefordított lap háta **zöld mintás fehér kerettel** (`BJCardEl`) — a kékes hát
idegen testként ült az asztal zöldjén. A helyek **nem csempék**: kör-avatar,
a soros játékosnál arany gyűrű, a helyeket **függőleges vonal** választja el.
Az akciógombok **KÖRÖK, a felirat a kör ALATT** — a régi széles téglalapokon a
felirat mellett álló emoji négy gombnál (split is) kicsordult.

Két dolog, amit könnyű elrontani:
- **A `BJActionBtn` MODUL-szintű.** A komponens törzsében minden újrarenderelés
  új függvény-azonosságot adna, és a React leszedné-újramountolná a gombokat
  (ugyanaz a hiba, ami az Időpárbajnál az avatarokat ugráltatta).
- **Egy kéznél a pontszám a FEJLÉC sorában van**, split után marad kezenként.
  A kettőt együtt renderelve a szám kétszer jelenne meg.

Teszt: `node tests/bj_design_test.js` — az elrendezést méri, nem a színt: egy
sor / három vízszintes pozíció, a letiltott gyorsválasztó, a kör alakú léptetők
és akciógombok (négyzetes befoglaló + `50%` sugár), a felirat a korong alatt,
a fejlécbe került pontszám, és a csempe-háttér nélküli helyek elválasztóval.

## Éremdobás, Kártyacsata, admin XP-lap, Statisztika fülsor (v10.326)

**Éremdobás — a játék saját végképernyője nem szorzott.** „iszik 1-et" volt
bedrótozva, miközben az `onResult` ÉS a könyvelés is szoroz a nehézséggel:
nehéz szinten a banner 3-at mondott, a játék 1-et. A szám innentől a
`drinkMult` propból jön (a `GameContent` eddig nem adta tovább az éremnek).
A szöveg **„N kortyot"**, nem „N-et": a magyar toldalék számonként más
(1-et / 3-at / 5-öt), a „kortyot" viszont mindegyikkel jó.

**Kártyacsata — a kör-sor az ÖSSZEGET mutatta egy lapon.** Aki két lapot rakott
egy körre, annál a 3+4-ből egyetlen „7"-es chip lett — egy nem létező lap.
A `results` mostantól a lapokat is viszi (`p1c` / `p2c`), és a sor minden
lerakott lapot külön chipben rajzol; egynél többnél az összeg **pirulában** áll
mellettük (`=25`). A tét-oldal tükrözve van: balra lapok→összeg, jobbra
összeg→lapok, hogy a két oszlop a középső jel felé fusson.

**Admin: „Büntetés" fül → „XP & Szint".** A büntetés-lista funkciója rég más
(a Büntetés-modal osztja a kortyot/pontot), ezért a fül kikerült. Helyette az
`AdminXpInfo` írja le, miből jön az XP — és a súlyokat **az `XP_W` konstansból
olvassa**, nem beírt számokból: különben a leírás csendben elcsúszna a
képlettől, amint a súlyok változnak. Ugyanígy a szint-küszöbök az
`xpForLevel()`-ből és a rangok a `LEVEL_BANDS`-ből jönnek.
Az `AdminPunishments` komponens **megmaradt** (a `config/punishments`
dokumentum és a `PUNISHMENTS_DEFAULT` is) — csak nincs rá belépő.

**Statisztika fülsor.** Négy fül (Profil / Játékok / Beerpong / Busz) + a Múlt
gomb 360 px-es kijelzőn már nem fért ki: előbb a „Beerpong" felirat vált
ellipszisre, aztán a sor kicsúszott. A fülek `flex:'1 0 auto'` + `minWidth:60`
— széles képernyőn kitöltik a sort, keskenyen megtartják az olvasható méretet,
és a **konténer görgethető vízszintesen**. A **Múlt a görgő sávon KÍVÜL** marad,
különben elgörögne a fülekkel.

Teszt: `node tests/erem_cardbattle_test.js` — az Érem mindhárom nehézségen
összeveti a játék végképernyőjét a **result bannerrel** (pont ez a kettő tért
el), a Kártyacsata pedig végigjátszik egy partit, ahol mindkét játékos MIND az
öt lapját az 1. körre teszi: ott kell tíz chipnek és két `=25` pirulának lennie.

## Csoportos ivászat: számlálódik, és a PARTI szintjét követi (v10.327)
**Igen, számlálódik.** A „Megiszom!" MINDEN játékos `drinks` mezőjét növeli
(`setPlayers`), a parti végén pedig ez megy fel a statisztikába
(`totalDrinks += p.drinks`) — ugyanaz a csatorna, mint a játékokban szerzett
kortyoké.

**A mennyiség viszont rossz forrásból jött.** A `currentGame.difficulty`
(`könnyű`/`közepes`/`nehéz`) adta az 1/2/3-at — az a **játék saját, statikus
címkéje**, nem a partira beállított szint, tehát extrém nehézségen ugyanannyi
kortyot osztott, mint könnyűn. Innentől a `DIFFICULTY_INFO[].mult` (1/2/3/5),
mint minden más korty-forrásnál. Pontosan az a keverés, amitől a v10.296
szakasz óv.

**A wildcard szorzó NEM játszik.** A csoportos ivászat nem egy kör eredménye,
hanem két kör KÖZÖTT felugró esemény — nincs mihez képest duplázni.

Az esemény 5–10 percenként sül el, és a popup nem játék közben jön: az ütemező
csak „esedékesre" állít, a felület pedig a **következő kör/játék** kezdete után
~1,8 mp-cel mutatja. Ezért egy rövid teszt-partiban elő sem jönne — a
`window.__groupDrinkTestDelay` írja felül az első tüzelés idejét (ugyanaz a
fogódzó, mint a szélviharnál).

Teszt: `node tests/groupdrink_test.js` — mind a négy szinten. A hordozó játék az
**Éremdobás**, aminek a kártyáján `könnyű` áll: a régi képlet így mind a négy
esetben 1-et adott volna, tehát a teszt tényleg a parti szintjét méri.

**A Büntetés marad ABSZOLÚT** — ott a játékos konkrét számot választ, és
pontosan annyi megy fel (`docs/buntetes.md` 1. csapda).

**Teszt-harness buktató, ami órákat tud elvinni:** a `PlayScreen`-t
`gameMeta.modes` NÉLKÜL mountolva a `trackScores` hamis, a könyvelés meg sem
történik, és a **Kövi gomb végig letiltott marad** (`active = !!pendingCommit`).
A mérés ilyenkor csupa nullát ad, és úgy néz ki, mintha a játék nem könyvelne.
Játék-tesztben `modes: ['points']` (vagy `['drinks']`) kell.

## ⚠️ Fix réteg + safe area: a felhúzás kioltotta a paddingot (v10.328)
Hét teljes képernyős `position:fixed` wrapper `top:'calc(-1 * env(safe-area-inset-top))'`
+ `paddingTop:'env(safe-area-inset-top)'` párost vitt. A kettő **eredője nulla**,
tehát a tartalom a **státuszsáv mögé** került. Böngészőben láthatatlan.

Ami elromlott tőle: a Busz „host játszik játékosként" nézetében a felső sáv a
**🎮 kijárattal** együtt a sáv alá csúszott — a játékos nem tudott visszalépni.
Helyesen `top:0` + `paddingTop:env(...)`: a háttér így is befest a sáv mögé
(a padding-terület a konténer hátterét viseli), a tartalom viszont alatta kezdődik.

**Miért tűnt néha jónak:** a gyökér konténer `slideIn` animációja `transform`-ot
használ, ami futás közben **tartalmazó blokkot** csinál a `fixed` elemeknek — a
0,35 mp alatt a felhúzás a már paddingelt héjhoz képest számít.

A pull-up NEM mindig hibás: ahol a padding *nagyobb* (`calc(env(...) + 20px)`),
ott szándékosan kompenzál (Profil-részletek, ünneplő overlay) — ezért a teszt a
**kioltó párosra** szűr, nem a felhúzásra.

A Busz játékos-nézet azonosító sávja ezen felül **sticky** lett: ez az egyetlen
kijárat azon a képernyőn, és sok játékosnál a „Kiosztott kortyok" lista
elgörgette.

Részletek és a szimulációs recept: `docs/safe-area.md` 6. szakasz.
Teszt: `node tests/safearea_test.js` 4. blokkja.

## BohTimer — a KÖZÖS visszaszámláló (v10.329, még nincs bekötve)
Ma **nyolc** külön időzítő-megjelenítés él: gyűrű (Ötdolog, Fingerit, Power Hour,
Csak egy szó, Ritmus, Tabu), vízszintes sor (Mit választanál) és pöttyös idővonal
(Zene). Mind ugyanazt csinálja, csak máshogy néz ki — és a gyűrűk **148–200 px**
magasságot esznek a játék tartalma elől.

A `BohTimer` mindhárom variánsa **30 px** (`BOH_TIMER_H`), és vízszintes:

```jsx
<BohTimer variant="bar|ticks|pill" total={30} left={12.4} label="Kör" paused={false} />
```

`total` / `left` **másodpercben**. A komponens **nem méri az időt**, csak
kirajzolja, amit kap — így ugyanaz a nézet szolgálja ki a host-oldali és a
Firestore-ból szinkronizált (observer) időzítőt is.

**⚠️ A három fokozat színe FIX, NEM témafüggő** (`BOH_TIMER_TONES`). Ez nem
esztétika: a `T.mint` a téma **akcentusa** (barackban `#E06030`, jégben
`#2070C0`), a `T.coral` pedig barackban `#F08060` — vagyis témából származtatva
a **vészjelzés VILÁGOSABB lenne, mint a nyugalmi állapot**. Ugyanaz a szabály,
mint a Szűrés nehézség-kártyáinál: a „zöld = van idő, piros = mindjárt lejár"
jelentés nem lehet kék.

**A `bar` variáns a LETELT időt rajzolja, nem a hátralévőt** — és a jobb végén
ott a jelölt „necces" zóna, amibe a mozgó fej beér. Fordítva (fogyó sávnál) a
zóna a bal szélre esne, pont a szám-csip alá. A sor végén a **kezdő időtartam**
áll (`/ 30 mp`) — az a léc, amihez a hátralévő szám méri magát.

Három apróság, ami könnyen elromlik:
- **A riasztás küszöbe az utolsó negyed, DE legfeljebb 5 mp.** Egy 60 mp-es
  körnél a negyed 15 mp lenne — ott a piros túl korán jönne.
- **A zóna szélessége UGYANAZ a küszöb** (`min(25%, 5/total)`), nem külön szám:
  így a zóna pontosan ott kezdődik, ahol a szám is pirosra vált. 20 mp-ig
  negyed, fölötte arányosan keskenyebb (30 mp → 1/6, 60 mp → 1/12).
- **A sávban a szám OPAK csipben ül.** Közvetlenül a sávra írva a végén a
  színes kitöltésre esne, és beleolvadna.

Teszt: `node tests/bohtimer_test.js` — a küszöbök, a fix színek (kontrollal:
barack témában a `T.coral` tényleg világosabb a `T.mint`-nél) és a 30 px.

## Busz: mióta megy a busz (v10.330)
A `BohTimer` **`pill`** variánsa, `elapsed` móddal — **felfelé** számol, `m:ss`
alakban. Csak a játék MÁSODIK felében jelenik meg (a `bus` fázisban, ahol már
ül valaki a buszon); a piramis alatt nincs.

Három helyen látszik, mindhárom UGYANAZT a számot mutatja: a host tábláján (a
lépés-számláló mellett), a nézőmód fejlécében és a buszozó játékos fejléc-sorában.

**⚠️ A kezdés időbélyege a SZOBÁBAN ül** (`busStartedAt`, a `startBus` írja ki),
nem eszközönként. Enélkül minden telefon mást számolna, és a később csatlakozó
0-ról indulna. A **ketyegés viszont helyi** (1 mp-es interval a `BusRideClock`-ban)
— másodpercenkénti Firestore-írás értelmetlen terhelés lenne.

Az eszközök órái között lehet eltérés, ezért a különbség **0-ra van vágva**:
egy előresiető telefon különben negatív időt mutatna.

**A felfelé számláló SEMLEGES színű.** Nincs határidő, amihez képest „kevés idő"
lenne — a zöld/borostyán/piros itt talált jelentést állítana. A `BOH_TIMER_TONES`
csak a visszaszámláló variánsokra vonatkozik.

Teszt: `node tests/bus_clock_test.js` — a `m:ss` alak, mindhárom felület, hogy a
piramisban NINCS óra, és hogy tényleg ketyeg.

## ⚠️ Blackjack: a telefon gyors koppintásai elvesztek (v10.331)
A tünet „az observernél nem működnek a gombok" volt. A Hit/Stand néha nem
csinált semmit — de **csak élesben, két készülékkel**.

**Az ok.** A telefon a LEGUTOLSÓ pillanatképből számolja a következő állapotot
(`bjDoHit(bj, …)`), a pillanatkép viszont csak a hálózati köridő (100–300 ms)
után ér vissza. Két gyors koppintás között a második még a RÉGI állapotot látta,
és a saját írása felülírta az elsőt — a lap nem jelent meg, a gomb „halottnak"
látszott. Lassan (1 mp-enként) koppintva minden működött, ezért tűnt esetlegesnek.

**A javítás — optimista visszhang jelölővel.** Minden írás `echoTok`-ot kap, a
telefon AZONNAL alkalmazza helyben (`bjAct`), és csak akkor engedi el, ha a SAJÁT
írása ért vissza. Ugyanaz a minta, mint a Kisebb/Nagyobb tipp-azonosítója.

**Bármelyik pillanatképre elengedni KEVÉS** — ez volt az első, hibás javításom:
az érkező pillanatkép lehet RÉGEBBI, mint amit már kiírtunk, és a visszhang
elengedése után a következő koppintás megint a régiből indul. Pont ez történik
két gyors koppintásnál.

Biztonsági háló: ha a saját írásunk soha nem ér vissza (a host közben felülírta),
4 mp után visszaállunk a szoba állapotára.

**⚠️ A hiba csak KÉSLELTETÉSSEL látszik.** A `fbstub` azonnal kézbesít, ezért a
`bj_race_test` maga tolja el a pillanatkép-kézbesítést 250 ms-mal. Enélkül a
hibás kód is átmegy — fejlesztés közben át is ment, kétszer.

Teszt: `node tests/bj_race_test.js` — lassú ÉS gyors koppintás-sorozat, két
mountolt készülékkel (host tábla + telefon) ugyanarra a szobára.

## Útvesztő: a csapda-leírás EGY forrásból (v10.332)
A leírás és a viselkedés két helyen élt, és el is csúszott:

| csapda | amit ÍRT | amit CSINÁL |
|---|---|---|
| 🧱 Fal | „3 lépés késés" | **5** lépés (3 megállás + 2 visszapattanás) |
| 🌀 Örvény | „2 mezővel visszadobja" | a pozíció NEM változik — **3** lépést veszít |
| 🔀 Teleport | „random pozícióra ugrik" | ez a **legenyhébb**: +1 lépés |

Innentől az `UTVESZTO_TRAPS` (modul-szintű, a `GAMES` tömb ELŐTT) hordozza a
`korty` / `delay` / `note` mezőket ÉS a `steps()` függvényt, ami **maga a
viselkedés** — a `buildAnim` ezt fűzi a sorba. A `delay` ugyanennek a hossza,
tehát a kiírt szám nem tud elszakadni attól, amit a játék csinál.

**Miért „lépés" a mértékegység?** A győztes az, akinek KEVESEBB lépése van
(`steps: seq.length`), tehát a késleltetés pontosan ennyi lépéssel ront. Nem
másodperc: az animáció tempója nem befolyásolja az eredményt.

A hatás **három helyen** látszik, mind ugyanabból a forrásból:
- a játék leírásában (`GAMES[].desc` — az info-lapon és a kártyán),
- az intró CSAPDÁK blokkjában (hatás + magyarázat),
- a **lerakó gombokon** — nem csak a kiválasztott alatt, hogy össze lehessen
  hasonlítani, mit érdemes hova rakni.

Teszt: `node tests/utveszto_traps_test.js` — a `steps()` hossza = a kiírt
`delay`, a konkrét számok, a leírás és a gombok.

## ⚠️ Fordított kör: a LEGACY result-alak kimaradt a cseréből (v10.333)
A Collect & Boom-ban a „Fordított kör" wildcard alatt a **könyvelés megfordult**
(a bombás kapott pontot, a többiek ittak), a **banner viszont a régi állást**
mutatta: „Sere csapta fel a bombát! · ISZIK". Két külön állítás ugyanarról a körről.

Az ok nem a játékban volt: a `PlayScreen` `onResult`-jában a csere kapuja a
`winners`/`losers` tömbre szűrt. A **legacy alak** — `{correct, playerName,
drinks, subtitle}` — egyiket sem viszi, tehát a feltétel hamis volt, és a banner
változatlanul ment tovább. A könyvelés (`advance`, `advancePaired`,
`advanceTeam`, `advanceLoverseny`) **mind** kezeli a reverse-t — ezért csúszott
szét a kettő.

**Ez 34 hívási helyet érintett (~15 játék)**, nem egyet. A kapu ezért most maga
normalizálja a legacy alakot (`playerName` + `correct` → egyelemű
`winners`/`losers`), ugyanúgy, ahogy a banner is teszi rendereléskor. Új játéknál
így nem kell erre gondolni — de a **teljes alak továbbra is jobb**: a legacy
alak csak EGY embert nevez meg, tehát a Collect & Boom bannere a többiek pontját
sosem mutatta. A `collect` ezért átállt `winners`/`losers`-re, és ezzel a
`onResult` → `onAdvance` **sorrend** is helyreállt (v10.318).

A `__wildcardTestEffect` fogódzó mellékesen javult: a `pool` kihagyja az éppen
aktív wildcardot, ezért egy újraidőzítésnél a kikényszerített effekt **magától
átváltott** volna másra. A teljes `WILDCARDS` listára is ránézünk, így a forced
effekt pinnelve marad.

Teszt: `node tests/wc_reverse_test.js` — a fogódzó a két állítás **egyezése**,
nem a konkrét oldal: aki a banneren nyertes, annak pontot kell kapnia és nem
ihat. Három blokk: `collect` fordított körben, `collect` wildcard nélkül
(kontroll), és a `mitval` — az **maradt legacy alak**, tehát az általánosított
kaput méri. A javítás előtt mindhárom blokk bukik.

## Időpárbaj: a saját telefonról is játszható (v10.334)
Ha a host egy laptop, a játékot addig senki nem tudta játszani — a stopper csak
a host képernyőjén volt. Most a szobához csatlakozott telefon kiválasztja, hogy
ki ő (`IdoparbajObserverView`, ugyanaz az avataros „Ki vagy?" választó, mint a
Tappernél), és onnan indít/állít.

**⚠️ A stopper a TELEFONON fut, nem a hoston.** Ez a döntő különbség a
Tapperhez képest: ott a telefon csak a nyomva tartás tényét küldi, és a hoston
fut az óra. Itt a **mért idő maga a játék**, 0,1 mp felbontással — egy 100–300
ms-os hálózati köridő indításnál ÉS megállításnál is torzítana, tehát ~0,5 mp-et
hazudna. Ezért a telefon helyben mér, és **csak a kész eredmény** megy fel
(`idoInput.<pid> = { st:'done', t, tok }`).

Ugyanezért a telefon a **saját helyi állapotából** rajzol (`localRun`), nem a
szoba fázisából: különben az „Indítás" után a „Stop" csak a pillanatkép
visszaérésekor jelenne meg, és a mérés első negyed másodpercében nem lehetne
megállítani. (Ugyanaz a lecke, mint a Blackjack optimista visszhangjánál.)

Két dolog, ami a többi szinkron-játékból jön, és itt is kell:
- **A párost a HOST küldi le** (`idoState.p1/p2`) — az ellenfelet a `PlayScreen`
  véletlenszerűen sorsolja, a telefon nem tudja kitalálni (ez volt a Tapper
  v10.319-es hibája);
- **minden bemenet jelölőt visz** (`tok`), és a host `seenTokRef`-fel dobja a
  már feldolgozottat. Enélkül ugyanaz a bemenet a következő pillanatképnél újra
  lefutna, sőt a kör visszaértekor magától elsülne (`kisebbGuess.ts` mintája).

A cél-lap **egy komponens** (`IdoparbajTargetCard`) — a host tábla és a telefon
ugyanazt rajzolja.

Teszt: `node tests/idoparbaj_phone_test.js` — két mountolt készülék (host tábla
+ telefon) ugyanarra a szobára, **250 ms-os mesterséges pillanatkép-késéssel**.
A fő fogódzó: egy 1,5 mp-es tartás után a szobában is 1,5 mp áll, nem 2,0.

## ⚠️ A `db` NEM látható az app szkriptjéből — a telefonos írások némán elhaltak (v10.334)
A `var db = firebase.firestore()` a Firebase-init **IIFE-jében** ül, egy külön
`<script>` blokkban. Az alkalmazás a `<script type="text/babel">` blokkban van,
onnan a `db` egyszerűen nincs hatókörben.

Öt helyen bare `db`-vel írtunk, mindegyik `typeof db === 'undefined'` őrzővel —
**az őrző mindig igaz volt**, tehát a függvény visszatért, és a telefon írása
nyom nélkül elveszett. **Nem volt hibaüzenet**, ez tette láthatatlanná.

Mérve: a `TapperObserverView`-ban egy valódi lenyomás után a szoba
`tapperInput` mezője `undefined` maradt. Érintett volt a **Tapper** (mindkét
irány) és a **Kisebb/Nagyobb** telefonos tippje is.

Ami MŰKÖDÖTT, és ezért nem tűnt fel: a `bjWrite` (Blackjack) és a `syncRoom` /
`subscribeRoom` — azok `firebase.firestore()`-t hívnak közvetlenül, illetve az
init-IIFE-n belül vannak. Ezért ment a Blackjack telefonról, a Tapper nem.

Innentől minden szoba-írás a **`bohRoomRef(code)`**-on keresztül megy. Aki új
telefonos írást ír, azt használja — bare `db`-t ne.

Teszt: `idoparbaj_phone_test.js` 6. blokkja. A fogódzó a **hiba aláírása**:
egyetlen `typeof db === 'undefined'` őrző sem maradhat a forrásban.

## ⚠️ Alkomponens a törzsben = minden rendereléskor ÚJRAMOUNT (v10.335)
Bejelentés: „Tappernél ugrálnak az avatarok. Mindig ráfrissül."

Ha egy alkomponens a szülő **törzsében** van definiálva, minden
újrarendereléskor ÚJ függvény-azonosságot kap. A React ezt **más
komponens-típusnak** látja: nem frissíti a meglévő fát, hanem leszedi és
újramountolja — az avatar `<img>` pedig ezzel együtt újratöltődik.

A Tappernél ez látható is: a visszaszámláló `setInterval` **40 ms-onként**
ketyeg, tehát másodpercenként 25-ször épült újra mindkét tábla.

**Ez már harmadszor jött elő** (Időpárbaj v10.315, Blackjack v10.325), ezért
most az összes olyan hely javult, ahol alkomponens ült a törzsben, JSX-ként
használjuk, ÉS a szülő gyakran renderel:

| hely | ütem | mi lett belőle |
|---|---|---|
| `TapperGame` `Btn` | 40 ms | `TapperBtn` (modul-szint) |
| `KisebbGame` `LargeCard` | 600 ms | törölve — egysoros burkoló volt a `KisebbCard` körül |
| `BeerPongObserverView` `PlayerChip` | 1000 ms | `BpObsPlayerChip`, a `hydObs` a hívási helyre került |
| `KoPapirGame` `PlayerCard` | 3000 ms | `KoPapirPlayerCard` — **árnyékolta** is az azonos nevű, modul-szintű `PlayerCard`-ot |

**A döntő különbség nem a definíció helye, hanem a HASZNÁLAT.** A result-banner
`Pile` / `Metric` / `Row` szándékosan a renderen belül keletkezik, DE **sima
függvényként** hívjuk (`Pile({...})`), nem JSX-ként — a React így nem lát külön
típust. Ezek maradnak.

Teszt: `node tests/avatar_remount_test.js`. A fogódzó **nem a geometria**:
a `tapper_press_test` az avatar pozícióját méri, az újramountolt kép viszont
UGYANOTT jelenik meg, tehát az a teszt a hibás verzión is átment. Itt a
DOM-csomópontot jelöljük meg, és azt nézzük, megvan-e a ketyegés után — a hibás
verzión **0 / 2** élte túl. A 2. blokk forrás-szinten őrzi a többi helyet.

## Beer Pong: a DÖNTŐ, és a bajnokság utáni kísértet-push (v10.336)

**A döntő mindig EGY meccs, és saját pohár-száma van.** A „Visszavágó" kapcsoló
szövege szerint minden meccs két menetes — a megerősítő gomb viszont az egyenes
kieséses ágban a **döntőt is** automatikusan két menetre bontotta (`isSEFinals`
mellől hiányzott a döntő-kivétel). Új beállítás: `finalCups` (alapból =
`maxCups`), és a döntő kimarad a két menetből.

**⚠️ A döntő felismerése két naiv szabályt is megbuktat**, mindkettőt valódi
felálláson — ezért van a `isSEFinalMatch` bejárása:
- **„egy meccs van a körben"** → 3 játékosnál a **0. kör is** egy meccs (a
  harmadik szabadkártyát kap), utána viszont még jön a döntő;
- **„nincs következő kör"** → 2 játékosnál a bracket MINDIG épít egy üres
  (`tbd`) második kört, tehát a valódi döntő is „nem utolsó"-nak látszana.

A tényleges szabály: a döntő az a meccs, ami után **nincs kivel játszani** —
nincs másik függőben lévő meccs, és nincs későbbi körben várakozó (szabadkártyás)
játékos rajtuk kívül.

**⚠️ A kísértet-push.** A néző-képernyő az **első pillanatképnél is** értesített:
a feltétel `!prev?.bpNotif` volt, `prev` viszont a szoba React-állapota, ami
mountoláskor még `null`. Így a szobában ÜLŐ, régi `bpNotif` **minden
megnyitáskor újra elsült** — a bajnokság vége után is, amikor már nincs
következő meccs. Ugyanez állt a `roundEvent` / `gameEvent` / `bpTimerAlert`
eseményekre is (a régi eredmény-banner is felugrott).

Innentől az első pillanatképnél csak **megjegyezzük** az időbélyegeket
(`seenEvtRef`), és a bajnokság lezárásakor a két beerpong-esemény **törlődik is**
a szobából. Aki új szoba-eseményt vezet be: az `_fresh(kulcs)` kapun menjen át,
ne a `prev`-hez hasonlítson.

Teszt: `node tests/bp_final_test.js` — 2 és 3 játékossal (a két naiv szabály
bukó esetei), és a push-blokk egy **már bent lévő** értesítéssel nyit szobát.
A javítás előtt mind az öt állítás bukik, a push-blokk épp a bejelentett
szöveggel: „🏓 Következő meccs! | Sere vs Kecsi".

## „Játék indítása" — a gomb megvárja a hálózatot (v10.337)
Bejelentés: „ha túl gyorsan nyomom a játékmenet után a játék indítása gombot,
beragad a szoba létrehozása képernyő. Valaminek a letöltése/betöltése nem
történt meg."

Két ok, és a **második** magyarázza a beragadást:

1. A szobanyitás az **első Firestore-körforduló**. Indulás után pár tizedig a
   csatorna még épül (persistence, long-polling felderítés), tehát a legelső
   írás a leglassabb.
2. **⚠️ A `config/dbMode` figyelő `location.reload()`-ot hív**, ha az eszköz
   gyorsítótárazott teszt/éles beállítása más, mint a szerveren lévő. Ez a
   pillanatkép a betöltés UTÁN pár tizeddel érkezik — pont abba az ablakba,
   amikor a gyors felhasználó már a „Töltjük a szobát" képernyőn áll. Az
   újratöltés **elvágja a folyamatban lévő szoba-írást**.

A javítás három részből áll:
- **`window.bohNetReady` + `onBohNetReady(cb)`** (a Firebase-init IIFE-ben).
  Készre áll az első `config/dbMode` pillanatképnél (hibánál is), **vagy 8 mp
  után**. Az időkorlát nem elhagyható: offline is el kell tudni indulni.
- A **két „Játék indítása" gomb** (Játékok és Játékmenet) addig letiltva,
  „Betöltés…" felirattal.
- Az **újratöltés halasztott**, amíg a szoba-létrehozás fut (`window.__bohBusy`);
  utána magától lefut (`__bohPendingReload`). A dbMode-váltás ritka, egy
  folyamatban lévő parti-indítást nem szakíthat meg.

**A `PrimaryButton` `disabled`-je eddig CSAK kozmetika volt**: elszürkítette a
gombot és levette az `onClick`-et, de a DOM-ban a gomb aktív maradt — a
billentyűzet és a képolvasó használhatónak látta. Most valódi `disabled` +
`aria-disabled` megy ki. A `netready_test` 2. blokkja pont ezt fogja: a régi
kódon a szürke gombra kattintva **elindult a parti**.

Teszt: `node tests/netready_test.js`. A 3. blokk fogódzója egy **jelölő az
ablakon**: ha az oldal újratöltődik, a jelölő eltűnik. Van hozzá kontroll-ág is
— foglaltság nélkül tényleg újratölt, tehát a mérés nem üresen fut át.

## Pontgyűjtés nélkül: nincs banner, Állás fül és Büntetés (v10.338)
A „Pontgyűjtés" mód (`gameMeta.modes` → `'points'`) kikapcsolva a `trackScores`
hamis, és a **könyvelés meg sem történik**: az `advance` / `advancePaired` /
`advanceTeam` / `advanceLoverseny` mind változatlanul hagyja a játékosokat —
se pont, se korty nem kerül fel.

Három felület viszont úgy viselkedett, mintha kerülne:
- a **result banner** „+1 pont"-ot és korty-számot hirdetett;
- a **MENÜ → Állás** fül végig nullákat mutatott;
- **⚠️ a Büntetés gomb TÉNYLEG írt a játékosokra.** A `givePenalty` nem nézi a
  `trackScores`-t, tehát pontgyűjtés nélkül a büntetés volt az **egyetlen**, ami
  számolt. Ez nem csak zavaró volt: csendben adatot keletkeztetett egy olyan
  partiban, ahol a játékok maguk semmit nem könyvelnek.

A banner kapuja az **`onResult` elején** van, nem lentebb: így a hang, a konfetti
és a nézőknek küldött `gameEvent` is elmarad. A wildcard-sáv **„Szabályszegő?"**
gombja ugyanazt a `PenaltyModal`-t nyitja, ezért az is kimarad.

A játékos-hozzáadás után a menü az Állás fülre ugrott — pontgyűjtés nélkül az
nem létezik, ott a Szerkesztés a célállomás.

Teszt: `node tests/nopoints_test.js`. Két dolog nélkül üresen futna át:
- a **kontroll-blokk** (pontgyűjtéssel mindhárom felület ott van) — enélkül egy
  „mindent elrejtő" regresszió is átmenne;
- a **hajtó bizonyítása**: a kontrollban a bannernek FEL KELL jönnie, különben a
  „nincs banner" akkor is igaz lenne, ha a játék el sem indult volna.

## 5 dolog: PÁROS játék licittel (v10.339)
A soros játékos **licitál**: megmondja, hány odaillő szót vállal (3–8). Ha
összejön, ő kap pontot és az ellenfele iszik — ha nem, fordítva. A játék
`category`-ja `Egyéni` → **`Páros`**, tehát a `PlayScreen` sorsol ellenfelet.

**⚠️ Az időablak `licit × PER_WORD`**, és a `PER_WORD` szándékosan úgy van
beállítva, hogy **5-ös liciten pontosan a régi ablak** jöjjön ki (9 / 7 / 5 / 4
mp). Alapértelmezett liciten a játék tehát változatlan — csak a licit mozdítja.

**Miért arányos az idő, ha a licit így nem szorítja a játékost?** Mert magasabb
liciten nem az IDŐ fogy el, hanem az ÖTLET: nyolc szerszámot mondani akkor is
nehéz, ha van rá idő. A kockázat **tudás-alapú, nem tempó-alapú** — így extrém
szinten sem válik játszhatatlanná. A `OTDOLOG_MIN_WINDOW = 4` alsó korlát kell:
extrém szinten a 3-as licit 2,4 mp lenne, amibe bejelölni sem lehet.

**A licit VAK döntés**: a kategória a licitálás alatt még satírozva van. Ha
látszana, nem lenne tét — a játékos a kategóriát ismerve pontosan tudná, mennyit
vállalhat.

A jelölő-sor a licit szerint méreteződik (6 fölött 52 px és kisebb szám, hogy
nyolc is kiférjen 360 px-en).

Teszt: `node tests/otdolog_licit_test.js`. Az 1. blokk a `PER_WORD`-öt őrzi —
ha valaki átírja, a „régi játék 5-ös liciten" ígéret némán elveszne.

**A `gameorder_test` bannerelemzője javult**: sor helyett **bejegyzés**-alapú.
A több sorba tördelt bejegyzések (a `kisebb` a `stakeOf` miatt) nyitó sorában
nincs `banner:`, ezért a régi szűrő hiányzónak jelentette őket, holott ott a kép.
Ez a teszt **v10.302 óta volt tartósan piros** emiatt.

## Halott kód kivezetése: Büntetés-lista és app-design kapcsoló (v10.340)
Két gépezet élt a forrásban belépő és fogyasztó nélkül. **A viselkedés nem
változott** — ez tisztán takarítás, 132 sorral és egy indulási Firestore-
olvasással kevesebb.

**Büntetés-lista.** A v10.326 kivette az admin fülét, de a gépezet maradt:
- az `AdminPunishments` komponens (59 sor) — sehonnan nem hivatkozott rá semmi;
- a `PUNISHMENTS` változóba **három helyen írtunk, és sehol nem olvastuk**
  (nincs `PUNISHMENTS[...]`, nincs `.map`/`.filter` fogyasztó);
- és **indulásnál minden alkalommal lefutott egy Firestore-olvasás**
  (`config/punishments`), hogy feltöltse ezt a senki által nem használt
  változót. Pont az indulás az, amit a v10.337-ben lassúnak találtunk.

A `config/punishments` **dokumentum a Firestore-ban marad** — kód nem töröl
adatot; csak nem olvassuk és nem írjuk többé.

**App-design kapcsoló.** A `playful` mód rég megszűnt, de maradt egy store
feliratkozókkal, egy setter, egy init-hook és a `useAppDesign` hook — **nulla
hívóval**. A `_setAppDesign` ráadásul konstans `'classic'`-ot írt felül, tehát a
feliratkozók soha nem sültek el: egy kapcsoló, aminek egy állása van. Vele ment
a `config/homeDesign` három hozzáférője (`getHomeDesign` / `setHomeDesign` /
`onHomeDesign`) — egyiket sem hívta senki —, két árva kommentár, és a
`PlayerCard` `playful` propja, amit soha senki nem adott át.

**Ami a listán maradt, és nem véletlenül:** a „Mindenki Iszik" játék. Az
funkcionálisan a Szerencsekerék és a MENÜ → Büntetés gyengébb változata (nincs
benne döntés), de ez tartalmi kérdés, nem halott kód — a kivétele a tulajdonos
döntése.

## A „Szabályszegő?" belépő marad, pontgyűjtés nélkül is (v10.341)
A v10.338-ban a MENÜ → Büntetés gombbal EGYÜTT ezt is elrejtettem, mert
ugyanazt a `PenaltyModal`-t nyitja. Tulajdonosi döntés: **a wildcard-sávi
belépő maradjon** — kézreesőbb, mint a menüben turkálni. A menübeli gomb
továbbra is kimarad, tehát pontgyűjtés nélkül **egy** belépő van, a kényelmes.

**⚠️ Ebből következik a banner-kapu finomítása.** A v10.338 pontgyűjtés nélkül
MINDEN eredmény-bannert elnyelt. Ha a gomb marad, de a banner nem jön, a játékos
kioszt három kortyot — és semmi visszajelzést nem kap róla. A kapu ezért
mostantól `!trackScores && !res.penalty`: a **játék**-eredményeket nyeli el, a
**büntetést** átengedi, mert az ténylegesen megtörtént és ténylegesen ír a
játékosokra.

## Új játék: „Ne ugyanazt!" (v10.342)
Páros, de **kooperatív**: ketten közösen játszanak. Három körben egyszerre
mondanak egy-egy szót a témára, úgy, hogy NE ugyanazt. Egyszer sem egyeztek →
**mindketten pont**; ahányszor egyeztek, **annyi kortyot isznak** (0–3).

**⚠️ A JÁTÉK A TÉMÁK SZŰKSÉGÉN ÁLL VAGY BUKIK.** „Állatok"-nál két ember
gyakorlatilag soha nem mond ugyanazt: mindig pont járna, nincs tét. Ezért mind a
**40 téma szűk** — 3–8 kézenfekvő válasz („Piros gyümölcs", „Sakkfigura",
„Úszásnem"). Ilyenkor a játék arról szól, hogy **szándékosan a kevésbé
kézenfekvőt mondod**, mert a másik is a kézenfekvőre gondol. **Új téma
felvételénél EZ a szabály**, nem az, hogy „legyen érdekes" — a
`neugyanazt_test` 4. blokkja ezért kifejezetten tág gyűjtőfogalmakra szűr.

**⚠️ Az egyidejűség a játék másik fele.** Ha az egyik hangosan kimondja előbb, a
másik triviálisan kikerüli — nincs játék. Ezért 3-2-1 visszaszámlálás van, és a
host utána jelzi, hogy egyeztek-e. Ez ugyanaz, ahogy élőben játsszák; a
telefonos, rejtett beadás később jöhet rá.

Egy meccs **három KÜLÖNBÖZŐ** témát kap (`gameIdx * 3 + i`), tehát egy hosszabb
estén sem jön vissza ugyanaz a hármas.

**Amit új játéknál könnyű elfelejteni** (mindkettőbe belefutottam):
- a `PlayScreen` a Páros játékokhoz **kézi „Vesztettem / Nyertem!" gombokat**
  rak ki, hacsak az azonosító nincs a kizárás-listán. Aki maga könyvel, oda
  kell írja magát, különben két, egymásnak ellentmondó út vezet a ponthoz;
- a `gameorder_test` **megköveteli a `banner:` mezőt** és a fájl létezését. A
  `symbol` mezőt viszont a kód **sehol nem olvassa** (mind a 46 bejegyzésen
  halott adat), az `img`-nek pedig emoji-tartaléka van — új játékhoz elég a
  banner.

Teszt: `node tests/neugyanazt_test.js`.

## Modal / bottom sheet alatt a státuszsáv is besötétedik (v10.343)
A modalok sötétítő háttere `position:fixed` — **pontosan az a réteg, amit iOS
nem fest a státuszsáv mögé** (`docs/safe-area.md` 1. és 1/b.). Ezért a lap
besötétedett, a státuszsáv világos maradt, és a kettő élesen elvált.

A javítás magát a `statusBarBg`-t sötétíti (`bohBlendOver`), így mind a három
festő csatorna követi: a gyökér konténer háttere, a fix festősáv és a
`theme-color`.

**⚠️ Nem regisztrációval, hanem DOM-detektorral** (`bohScanOverlayTint`):
negyven ilyen fedő réteg van a forrásban, és egy új modal írójától nem várható
el, hogy erre gondoljon. Részletek és a három kizárandó határeset:
`docs/safe-area.md` 1/b.

Teszt: `node tests/statusbar_dim_test.js`.

## A profil-statisztika lap túl nagyban jött fel (v10.344)
Bejelentés: „ha a statisztika oldalon rányomok egy profilra, akkor túl nagyban
jelenik meg" — a kártya a képernyő tetejétől az aljáig ért.

**⚠️ Az ok a KÖZÖS `ActionModal`-ban volt:** a kártyának nem volt
magasság-korlátja és nem volt görgetése. Rövid modalnál (egy mondat + két gomb)
ez sosem látszott; a `QuickStatsModal` viszont egy teljes profil-statisztikát
tesz bele (csempék, XP-sáv, kitüntetések, grafikon), és a kártya addig nőtt,
amíg el nem fogyott a képernyő.

**A második, súlyosabb következmény:** ami nem fért ki, az **levágódott**, és
görgetni sem lehetett hozzá. A puszta „mekkora a kártya" mérés ezt nem fogná
meg — a teszt ezért külön nézi, hogy a törzs görgethető-e és hogy a gomb a
kártyán belül van-e.

A kártya: `maxHeight: min(100%, 620px)` + `overflow:hidden`; a **fej és a
gombsor** `flexShrink:0`, a törzs `flex:0 1 auto; minHeight:0; overflowY:auto`
— vagyis rövid modalnál a természetes magasság marad, és **csak akkor görget,
ha tényleg nem fér ki**. A javítás a közös komponensben van, tehát minden hosszú
modal örökli.

Teszt: `node tests/actionmodal_size_test.js`. A 4. blokk a kontroll: egy RÖVID
modal nem változhat — enélkül egy „mindent 620-ra vágok" regresszió is átmenne.

**A `growth_test` bedrótozott játékszáma megszűnt:** „45" állt benne, és a 46.
játék felvételekor (v10.342) némán elpirult, pedig a termék jól működött. A
szám mostantól a `GAMES` listából jön — ami változhat, azt a forrásból kell
kérdezni.

## Az Imposztorról és a Kisebb/Nagyobbról lekerült a DNR jelölés (v10.345–346)
A jelölő a `GAMES[]` bejegyzésen a **`dnr:true`** mező — a `category` NEM
változott, mindkettő marad `Csapat`, és a Kisebb/Nagyobb `observer:true`-ja sem
mozdult (az a telefonos nézet, semmi köze a DNR-hez). A jelölés két helyre hat,
és mindkettő magától követi: a Szűrés „DNR Exkluzív" sora és a kártyán a ★ szalag.

A kör innentől: **blackjack, beerpong, powerhour, ovfj** (+ a `busz`,
ami azonosítóval van bedrótozva).

⚠️ A `kisebb` bejegyzés **többsoros** (a `stakeOf:(m)=>{ … }` miatt), tehát a
`dnr:true` NEM a `{ id:'kisebb'` sorban ült — soralapú keresés elvétené. Ugyanaz
az alak, amitől a `gameorder_test` régi, sor-alapú banner-elemzője elpirult.

Ezt eddig **semmi nem őrizte**, tehát egy véletlen `dnr:true` észrevétlenül
beszivárgott volna — a `gameorder_test` mostantól a teljes kört ellenőrzi.

A `config/homeConfig.dnrAppsEnabled` kapcsolóhoz ennek semmi köze: az a főoldal
alján lévő „TOVÁBBI DNR" sort kapcsolja.

**A `dnr_toggle_test` egy tartósan piros sora is javult:** bedrótozott
„Quick Game" feliratot keresett, a gomb viszont régóta „Villám Játék". A
felirat mostantól a forrásból jön (`t('quickGame')`). Ez a harmadik ilyen néma
piros sor ebben a menetben — a `wildcard_test` tartomány-gombja és a
`gameorder_test` banner-elemzője után.

## DNR gomb a Szűrő mellett (v10.347)
Ötödik chip a játékválasztó szűrősorán. Megnyomva a lista helyén **csak a DNR
exkluzív játékok** állnak, és nem rács-csempeként, hanem a **Kedvencek széles
sorai** (`FavTile`) alakjában.

**A szín FIX, nem témafüggő** (`DNR_INK = '#0E0E18'`, `DNR_GOLD = '#FFD23F'`).
A kártyán a „★ DNR EXKLUZÍV" szalag már ezt a párost viszi, a gomb pedig
UGYANARRA mutat — témából származtatva a kettő minden témában elcsúszna
egymástól. A szalag mostantól ugyanebből a két konstansból olvas. Ez a sor
egyetlen sötét chipje, ezért válik el a többitől; bekapcsolva **megfordul**
(arany háttéren sötét felirat), így a be/ki nem csak árnyalatban tér el.

**Melyik játék DNR: egy forrás.** `isDnrGame(g)` = `g.id === 'busz' || g.dnr`
(a `busz` azért lóg ki, mert azon nincs jelölő — v10.314). Két felület olvassa:
a Szűrés „DNR Exkluzív" sora és az új gomb.

**A Szűrés DNR sora MEGMARAD, és a kettő kizárja egymást.** Nem duplikáció:
a szűrő kategórián belül szűr és **kombinálható a nehézséggel**, a gomb viszont
reflektor — mindent elrejt, és másik alakban mutatja a játékokat. Egyszerre
bekapcsolva fél-állapot lenne (szűrt lista DNR fejléccel), ezért a gomb törli a
szűrőket, a szűrő pedig kikapcsolja a gombot.

### ⚠️ Öt felirat nem fér ki egy sorba minden telefonon
Mérve, nem ránézésre. A chipek min-content szélessége: `Összes 55 · Törlés 50 ·
Véletlen 90 · Szűrő 47 · DNR 51` + 4 × 8 px rés. A **legrosszabb eset** a
számlálós felirat: `Szűrő (2)` = 69 px (a szám mindegy), tehát **347 px**. A sor
a képernyő − 32 px: 360 → 328 · 375 → 343 · **390 → 358** · 402 → 370.

Ezért a `.chipbar` **390 px-től** teszi a DNR-t a Szűrő mellé; alatta a sor
**alá** kerül, teljes szélességben (ott még feltűnőbb is, és a négy régi chip
pontosan úgy áll, ahogy a gomb előtt állt).

**⚠️ A hibás elrendezés nem lógott ki, és nem is vágódott le semmi — a felirat
KETTÉTÖRT** („Szűrő" / „(1)") a 44 px-es gombon. A rács `1fr` oszlopának `auto`
minimuma ugyanis a leghosszabb **szó**, nem a teljes felirat: tördelhető szöveg
alatt az oszlop boldogan zsugorodik a felirat alá. Ezért kapott **minden chip
`whiteSpace:'nowrap'`-ot** — ettől a min-content a teljes felirat lesz.

A szűk keresztmetszet a **Véletlen** (90 px, a kockaikonnal): `1fr` oszlopok
egyenlően osztoznak, tehát amit a Véletlen a saját részén felül elvisz, azt a
másik háromtól veszi el. 390 px-en a Szűrő így 60 px-et kapott a kellő 69 helyett.

Teszt: `node tests/dnr_button_test.js`. Két fogódzó, amit könnyű elrontani:
- **a tördelés-detektor a szöveg SORAINAK számát nézi** (Range `getClientRects()`),
  nem a doboz túlcsordulását — a `scrollWidth` alapú ellenőrzés a hibás verzión
  is zöld volt (lemérve: `kilóg = 0 px`, miközben a felirat két sorban állt);
- **a Szűrés lap sorára `#__g`-n KÍVÜL kell kattintani.** A kategória-fejléc
  gombjának felirata szó szerint „Egyéni", és a DOM-ban előbb jön — egy sima
  `querySelectorAll('button')` a szekciót csukja be a szűrő helyett. Az 5. blokk
  első állítása pont ezen bukott, és a következő kettő ÚGY ment át, hogy soha
  nem volt aktív szűrő.

## A DNR felület az alapértelmezés (v10.348)
A játékválasztó a **DNR reflektor-móddal nyit**: megnyitáskor az öt DNR
exkluzív játék áll, kedvenc-soros alakban. A teljes kínálathoz a DNR gombot
**ki** kell kapcsolni (bekapcsolva arany, kikapcsolva sötét — látszik, hogy egy
aktív állapotból lehet kilépni).

Egy sor változott (`useState(false)` → `useState(true)`), de a következménye
nem apró: **mind az öt DNR játék egyedül játszható** (`SOLO_IDS`), tehát a
nyitóképernyőn egymást kizáró játékok állnak — aki vegyes partit akar, előbb ki
kell kapcsolja a módot.

A mód a **képernyő állapota, nem mentett beállítás**: a `GamesScreen`
kilépéskor lebomlik, tehát visszatérve megint a DNR felület jön fel.

**⚠️ Három teszt némán elpirult volna** — mindegyik a rácsos listát méri, ami
alapból már nincs ott. A javítás mindenhol ugyanaz: a mountolás után egy
koppintás a `button[data-chip="dnr"]`-re.
- `gameorder_test` — a `soloNames` a chip-sor feliratait adta vissza
  („Összes | Törlés | Véletlen | Szűrő | DNR"), és a kategória-sorrend mérése
  `-1 < -1 < -1`-re esett szét;
- `setupflow_test` — a beállítás-gombok száma 13-ról 4-re esett (a kedvenc-soros
  DNR listán csak azok a ceruzák látszanak);
- a `.grid-games` léte önmagában is állítás volt.

## A DNR játékok CSAK a DNR felületen, és nincs Kedvencek (v10.349)
Két változás, és a második az elsőből következik.

**A DNR exkluzív játékok kikerültek a normál listából.** Eddig két helyen
álltak: a DNR felületen ÉS a saját kategória-szekciójukban (mind az öt
`Csapat`) — ugyanaz a játék két alakban, két helyen. A kategória-szekciók
innentől `!isDnrGame`-mel szűrnek, tehát a rács 46-ról **41 csempére** fogyott.

**A Kedvencek szekció megszűnt.** A listája bedrótozva `['beerpong','busz']`
volt — **mindkettő DNR játék**, tehát az első változás után pont azokat
ismételte volna meg, amiket épp kivettünk. A `FavTile` komponens **marad**: a
DNR szekció sorai abból épülnek.

**⚠️ Ebből következik a Szűrés „DNR Exkluzív" sorának halála.** DNR játékok
nélkül a normál listán az a szűrő nem szűkítene, hanem **kiürítené** a
képernyőt. Kikerült a `FILTER_CATS`-ból és a `gameMatchesFilter`-ből is.
Innentől egyetlen belépő van a DNR játékokhoz — a gomb —, és az egyben az
alapértelmezett nézet is (v10.348). Az `isDnrGame` továbbra is egy forrás, csak
már két másik helyet szolgál ki: a DNR szekciót és a kategóriák kizárását.

Az **„Önálló" szűrő megmaradt**, de gyakorlatilag a Farkasosra szűkült: a
`SOLO_IDS` többi tagja mind DNR játék, azok pedig már nincsenek a listán.

**A `setupflow_test` egy sora emiatt bukott, és a javítása is tanulságos:** a
beállítható játékok ceruza-gombjai mostantól **két felületen oszlanak meg**
(9 a rácson + 4 a DNR-en = 13). Egy nézetben számolva a teszt 9-et látott.
A gomb-nyitogató kör is mindkét felületen végigmegy — enélkül a négy DNR játék
beállító lapja soha többé nem lenne tesztelve.

## 5 dolog: nyílt licit, látszó kategória, sávos óra (v10.350)
Négy változás, és a második **megfordít** egy korábbi szabályt.

**A licitnek nincs felső határa.** Az `OTDOLOG_MAX_BID = 8` megszűnt — a licit
addig mehet, ameddig vállalják. Ebből következik, hogy a jelölő-sor nem lehet
többé egyetlen `flex` sor: 12 szónál a csempék 20 px szélesek lennének. **Rács**
lett belőle, soronként legfeljebb `OTDOLOG_COLS` (=6) jelölővel.

**⚠️ A kategória MÁR A LICIT ALATT látszik.** A v10.339 szándékosan satírozta
(„a licit VAK döntés: ha a kategória látszana, nem lenne tét"), a tulajdonos
döntése az ellenkező: **kategória nélkül nem lehet értelmesen számot vállalni**.
A satírozott sáv és vele a „Felfed" szóhasználat is megszűnt — a gomb már csak
`Indítás`. Aki a vak licitet visszahozná, ezt a bekezdést írja át, ne csak a
satírozást tegye vissza.

**A „&lt;név&gt; licitál" sor kikerült** — ki jön, azt a footer pirulája mondja meg.

**Az óra a közös `BohTimer` `bar` változata** (30 px, vízszintes) a 160 px-es
gyűrű helyett. Pontosan erre készült (v10.329): a gyűrű 160 px-et vett el a
jelölők és a kategória-lap elől.

### ⚠️ A kézi „Vesztettem / Nyertem!" gombok — és a helyes mechanizmus
A játék `Páros` (v10.339 óta), a `PlayScreen` pedig a Páros játékokhoz kirakja
a két kézi gombot. Ez **két, egymásnak ellentmondó utat** nyitott a ponthoz: az
óra lejártakor (vagy a licit teljesítésekor) a játék MÁR eldöntötte az
eredményt, a gombok mégis felülírhatták.

A javítás **nem** az azonosító-alapú kizárás-lista bővítése, hanem **üres
`cta`** a `SCENARIOS.otdolog`-on. Ez már létező jelzés: az `erem`, `tapper`,
`kopapir`, `ritmus`, `reakcio`, `szamsor` és `cardbattle` mind így mondja meg,
hogy maga könyvel. Egy azonosító-lista mellettük harmadik forrás lett volna.

**Mérve, és érdemes tudni:** az `otdolog` volt az EGYETLEN nem-kizárt játék
nem-üres `cta`-val, tehát a kézi gombpár ma már sehol nem jelenik meg az appban.
Ezért a teszt kontrollja nem lehet másik játék: **futásidőben visszaadja** a
`cta`-t, és úgy ellenőrzi, hogy a gombok tényleg megjelennek — enélkül a
„nincs gomb" akkor is igaz lenne, ha a szelektor rossz.

Teszt: `node tests/otdolog_licit_test.js` (7 blokk: időablak, licit-választó,
nincs plafon, teljesített/bukott licit, óra + jelölő-rács, nincs kézi gomb).

## „Ne ugyanazt!": saját ikon a banner rajzából (v10.351)
A játék `img` mező nélkül volt felvéve, tehát a kártyán az **emoji-tartalék**
(🙊) látszott — más rajz, mint a banner két buborékja. Innentől a két felület
ugyanazt a képet viszi.

**⚠️ Az ikon nem a bannerből van kivágva.** Ott a rajz mindössze **127×93 px**;
egy 512-es ikonná nagyítva (4× fölött) elmosódna, miközben a többi 45 játék
ikonja éles 512-es rajz. A `make_neugyanazt_icon.py` **újrarajzolja** ugyanazokkal
a **mért** arányokkal és színekkel (`#1A2A4A` / `#F08060`, 6 px vonal a banner
léptékében), ikon-felbontáson — így a két rajz nem tud elcsúszni egymástól.
A generátor a repóban marad: ha a banner változik, ebből kell újrafuttatni.

Két dolog, ami a rajzban számít:
- **a korall buborék a sötét FÖLÉ kerül** (a fehér töltése eltakarja a sötét
  buborék jobb alsó sarkát) — fordított sorrenddel más kép jön ki;
- **a farkak tömörek**, nem körvonalasak, és a buborék *előtt* rajzolódnak, hogy
  a fehér töltés levágja a felső végüket.

**A `gameorder_test` asset-őre kibővült:** eddig csak a `banner:` hivatkozásokat
ellenőrizte, mostantól az `img:`-eket is. Egy hiányzó vagy elgépelt ikon-kulcs
ugyanis **némán** az emoji-tartalékra esik vissza — ránézésre szándékos
döntésnek látszik, nem hibának. Mind a 46 játék mindkét fájlja megvan.

## A DNR mód túléli a képernyő-váltást (v10.352)
Bejelentés: „ha Játékmenetről visszalépek, akkor mindig a DNR felület jön be,
nem pedig az, ahol kiválasztottam a játékot."

**⚠️ Az ok a `BottleApp` feltételes renderelése:**
`{screen==='games' && <GamesScreen …/>}` — a Játékmenetre lépve a képernyő
**lebomlik**, visszatérve új példány keletkezik, a `dnrMode` pedig az
alapértelmezésével indul (v10.348 óta `true`). Vagyis a felhasználó kikapcsolta
a módot, kiválasztotta a játékokat, és a visszalépés csendben visszakapcsolta.

A javítás **modul-szintű emlékezet** (`_dnrModeMemo`), és ez a választás
szándékos:
- **modul-szintű** — friss indításnál marad a DNR alapértelmezés (v10.348), a
  parti közbeni oda-vissza lépés viszont megőrzi, amit a felhasználó beállított;
- **NEM `localStorage`** — ott tárolva egyetlen kikapcsolás után soha többé nem
  nyílna a DNR felülettel, ami visszacsinálná a v10.348-at.

A kiinduló érték egy helyen áll (`DNR_MODE_DEFAULT`), és a memo is ebből indul —
két külön `true` könnyen elcsúszna egymástól. **A `toggleFilter` is írja** a
memót: a szűrő ugyanúgy kikapcsolja a módot, tehát a visszalépésnek azt is
követnie kell.

Teszt: `dnr_button_test.js` 7. blokk. Három fogódzó:
- a harness **ugyanúgy vált**, ahogy a `BottleApp` (feltételes renderelés,
  tehát tényleg lebomlik) — egy `display:none` nem reprodukálná a hibát;
- **7b. kontroll**: friss oldalbetöltésnél megint a DNR felület nyílik —
  enélkül egy „soha többé ne nyisson DNR-rel" regresszió is átmenne;
- **7c.**: forrás-szinten ellenőrzi, hogy a `BottleApp` tényleg feltételesen
  rendereli a `GamesScreen`-t — ha ez megváltozna, a harness mást mérne, mint
  a valóság.

## 5 dolog: ki mondja a szavakat (v10.353)
A licit alatt kiválasztható, **ki teljesíti** a vállalást — és a könyvelés ezt
követi, nem a licitálót:
- ha összejön → a **mondó** kap pontot, a másik iszik;
- ha nem → fordítva.

Alapértelmezés a **kihívó**, tehát aki nem nyúl hozzá, annak a játék változatlan.

**⚠️ A választó a KÖZÖS `PlayerDrinkRow` `variant='pick'` sora**, nem új markup
(lásd a „Ki igyon?" szakaszt: *Ne írj újat*). Ugyanaz a sor szolgálja ki a
Kategória játékot is; egy saját, tömör színes névgomb-pár elcsúszna tőle.

**⚠️ A tét-mondat NEVEKKEL beszél.** Eddig második személyben szólt
(„…ő kap pontot és **te** iszol"), ami a kihívóra volt szabva — ha az ellenfél
mondja a szavakat, ez szó szerint az ellenkezőjét állította volna. Ugyanezért
nevezi meg a banner `winNote`-ja is a **mondót**, nem a kihívót.

Egy `performer` / `other` pár van, és a tét-mondat, a futás közbeni jelzés, a
banner és a könyvelés **mind ebből a kettőből** dolgozik — külön leágazásokkal
elcsúsznának egymástól.

Indulás után a választó eltűnik, ezért egy sor jelzi, kire megy a játék: a
footer pirulája a **párost** mutatja, nem a mondót.

Teszt: `node tests/otdolog_licit_test.js` 8. blokk — három eset (kihívó mondja
és megvan · ellenfél mondja és megvan · ellenfél mondja és bukik), és mindegyiknél
a **banner ÉS a könyvelés együtt** van ellenőrizve.
A sor-fogódzó: ⚠️ a sor `innerText`-je az avatar kezdőbetűjével indul
(„S\nSere"), tehát a `startsWith(név)` a belső név-divet találja meg, nem a
kattintható sort — a teszt ezért `display:flex` + 14 px sarok + *tartalmazza* a
nevet alapján keres.

## ⚠️ „Fordított kör": nem volt banner-hiba a Kvízben — halott kód volt (v10.354)
Feltételeztem, hogy a Kvíz `confirmGift`-je a v10.333-as családba tartozik:
valódi könyvelést küld, a bannert viszont LEGACY alakban (`playerName:null`),
tehát fordított körben a könyvelés megfordul, a banner nem.

**A mérés megcáfolta:** a `wc_reverse_test` új Kvíz-blokkja a RÉGI kódon is
átment. Az ok: a játékban **két** ajándék-megerősítő függvény volt, és a
felhasználó a másikat éri el.
- `confirmGifts` (**többes szám**) — ez van gombra kötve, és **már** a teljes
  `winners`/`losers` alakot küldi (v10.318 óta);
- `confirmGift` (egyes szám) — **semmi nem hívta**. Sőt az `openGiftPool` sem,
  tehát a `giftPool` mindig `null` volt: az egész fürt elérhetetlen volt.

Ezért nem javítás lett belőle, hanem **kivezetés** (mint a v10.340): a
`giftPool` állapot + `openGiftPool` + `giveOneDrink` + `takeOneDrink` +
`confirmGift`. A viselkedés nem változott — nem volt elérhető.

**⚠️ Egy hívó bennmaradt a reset-effektben** (`setGiftPool(null)`), és ezt a
MEGLÉVŐ `quiz_test` kapta el: a játék `ErrorBoundary`-ra futott
(„setGiftPool is not defined"). Érdemes tudni, hogy ez **nem látszott „JS
hibaként"** — a határoló elnyelte, tehát a `pageerror`-figyelő néma maradt, és
csak a teszt saját állításai buktak el.

### A tíz legacy hívási hely — mérve
A forrásban tíz `onResult({… playerName:null …})` van. **Nyolc valódi no-op**
(„Mindenki hibátlan!", „Döntetlen!", „Senki nem rontott!"…): ott üres a
könyvelés, tehát nincs mit megfordítani, és a nem-üres testvérük már az új
alakot küldi. A kilencedik a most kivezetett halott kód.

**A tizedik az Ország-Város, és az MÁS eset** — lásd lent.

A `wc_reverse_test` 4–5. blokkja marad: az a LIVE ágat (`confirmGifts`) méri,
fordított körben és wildcard nélkül is, és a kettő pontos tükre egymásnak.
A Kvíz összekeveri a válaszokat, ezért a blokk `Math.random = 0.5`-tel indul
(a forrásbeli `a[0]` így marad az „A" opció) — **csak** ebben a két blokkban,
mert a wildcard sorsolása is `Math.random`-ot használ.

## NEW jelölő + öt új páros játék (v10.355–)
A jelölő a `GAMES[]` bejegyzésen az **`isNew:true`** mező — ugyanaz a minta,
mint a `dnr:true` (v10.314). Két helyre hat, és mindkettő magától követi:
a kártyán a **★ NEW** szalag, és a Szűrés **„Új játékok"** sora (`f === 'NEW'`).

**⚠️ A szín FIX** (`NEW_PINK = '#FF4D6D'`), nem témafüggő: az „ez új" ugyanazt
jelenti minden témában — ugyanaz a szabály, mint a DNR párosnál.

**⚠️ A NEW és a DNR szalag EGY helyen áll** (a kártya alján), ezért a kettő
kizárja egymást: `!isDnrGame(g) && isNewGame(g)`. Ha egy játék valaha mindkettő
lenne, a DNR nyer — az márka-jelzés, a NEW csak időbeli. A
`newgames_test` 1. blokkja külön méri, hogy nincs ilyen játék.

### Az ikonok és a bannerek EGY forrásból
Az ikon a `make_new_icons.py`-ból jön (512×512, a többi ikon stílusában), a
**banner PEDIG AZ IKONBÓL** (`make_banners.py`) — így a kártya és a fejléc rajza
nem tud elcsúszni egymástól. A generátor két mért tanulsága:
- **a 20 px-es kontúr MINDKÉT oldalon eszi a szélességet**: egy 66 px-es ujjból
  csak 26 px fehér mag marad, ami 32 px-es kártya-ikonon 1,6 px — összemosódik.
  Ezért lett a kézen két *vastag* ujj négy vékony helyett;
- **a farok/tail mindig ELŐSZÖR, tömören**, a buborék fehér töltése vágja le a
  végét (ugyanaz a minta, mint a „Ne ugyanazt!" ikonnál).

A `make_banners.py` a projekt saját Nunito woff2-jéből instanciál 900-as súlyt
(`fontTools` kell hozzá). Ezzel a **„Ne ugyanazt!" bannere is újragenerálódott**
— az volt az egyetlen, ami DejaVu Sans-szal készült, és kilógott a sorból.

### Chicken (v10.355)
Felváltva nyomtok; minden nyomás +1 kortyot rak a kalapba. Van egy **rejtett
robbanás-pont**: aki azt a nyomást teszi, issza az EGÉSZ kalapot. Aki előbb
passzol, a kalap **felét** issza — a pont mindkét esetben a másiké.

**⚠️ A robbanás-pont a kör ELEJÉN dől el** (`boomRef`), nem nyomásonként
sorsolunk. Nyomásonkénti sorsolással a kockázat NEM nőne a kalappal, és a
passzolás döntése értelmét vesztené — pont az veszne el, amitől ez „push your
luck".

**Üres kalapnál nincs passz**: nulla kalappal a „passzolok" ingyen pont lenne a
másiknak, döntés nélkül.

**⚠️ A számok NYERSEN mennek ki mindkét csatornán** — az `onResult` `drinks`-ét
és az `onAdvance` térképét is a `PlayScreen` szorozza (`diffDrinks * wcMult`).
Ha a játék is szorozna, duplán menne fel (v10.299 Lóverseny-lecke). A
`newgames_test` 5. blokkja ezt méri: nehéz szinten a 3-as kalap 9 — **nem 3 és
nem 27**.

Teszt: `node tests/newgames_test.js`. A banner-szám kiolvasásánál egy csapda:
**a fejléc-korong is „KORTY"-ot ír** („1–7 KORTY"), és a DOM-ban előbb jön —
naivan szedve a szám a tartomány felső vége lenne (mérve: 7 a 3 helyett). A
teszt ezért kihagyja azt, ami előtt gondolatjel áll.

### Ujjösszeg — a Finger It átalakítása (v10.356)
A régi Finger It **csapatjáték** volt. Az új a klasszikus **Morra** páros
változata: ketten egyszerre mutattok 0–5 ujjat, és közben bemondjátok, mit
tippeltek a **közös összegre**. Aki eltalálta, pontot kap; három találat nélküli
kör után mindketten isztok egyet.

**⚠️ Az egyidejűség a játék fele.** Ha az egyik előbb mondja be a tippjét, a
másik triviálisan igazodik hozzá — nincs blöff. Ezért 3-2-1 visszaszámlálás van,
és a host UTÁNA jelzi, ki talált (ugyanaz a minta, mint a „Ne ugyanazt!"-nál).

**Az `id` MARAD `fingerit`:** ahhoz tapad a `game_stats/fingerit.playCount` és
a játszottsági sorrend. Új azonosítóval az eddigi számláló elveszne, és a játék
hátra kerülne a listában. A régi `FingeritGame` (185 sor) kikerült.

**⚠️ A `SCENARIOS`-ban MÁR VOLT egy `fingerit` bejegyzés** („Finger it — ki
tévesztett?"), és **a későbbi kulcs nyer** a JS objektum-literálban: az új
felirat ezért nem látszott. A régit ki kellett venni, nem újat hozzáadni. Ezt a
teszt kiírása leplezte le, nem egy állítás — érdemes a kiírásokat elolvasni.

### Igen–Nem, Ultimátum, Mennyi? (v10.357)
- **Igen–Nem** — kooperatív: az egyik látja a szót, a másik 10 igen/nem
  kérdésből találgat. Megvan → **mindkettő pont**; elfogytak → **mindkettő
  iszik**. A szóbank a **meglévő `MUTASD_SZAVAK`** (konkrét főnevek) — új bank
  helyett egy forrást használunk. A szó indulás előtt satírozva van, különben a
  kérdező belelátna.
- **Ultimátum** — 6 korty a kalapban, az egyik ajánlatot tesz, a másik elfogadja
  vagy elutasítja. **⚠️ Az elutasítás KÖZÖS bukás** (mindketten a felét isszák),
  nem büntetés: ha csak az ajánlattevő inna, a másiknak MINDIG megérné
  visszautasítani, és nem lenne miről alkudni. Ez a játék **nem oszt pontot** —
  tisztán korty-alku.
- **Mennyi?** — szám-kérdés, a közelebbi tipp nyer. **⚠️ Az app NEM kéri be a két
  tippet:** két szám-mező a hoston lassú és hibázós, a számokat pedig úgyis
  hangosan mondjátok. Az app felfedi a választ, és utána jelölitek, ki volt
  közelebb (ugyanaz a minta, mint az Ujjösszegnél). A 36 kérdés mind **kerek,
  ellenőrizhető tény** — vitatható válasznál a kör vitába fulladna.

**Az Ultimátum `loseNote`-ja MÁR SZORZOTT számokat ír** (`n * drinkMult`),
mert a két játékos eltérő mennyiséget iszik, és a banner egyetlen számot mutat.
Nyers számokkal a szöveg mást mondana, mint amennyi felkerül.

Teszt: `node tests/newgames_test.js` (13 blokk). Minden játéknál a fogódzó a
**banner ÉS a könyvelés egyezése**, nem külön a kettő.

## A közös BohTimer bekötése (v10.358)
A `BohTimer` v10.329 óta készen állt, de sokáig **csak két helyen** ment
(Ötdolog sáv, Busz pill). A többi játék saját gyűrűt rajzolt — mind ugyanazt
csinálta, csak másképp nézett ki, és **76–100 px magasságot evett** a játék
tartalma elől. Ez a három maradt, és mind a három átállt:

| játék | régi | új |
|---|---|---|
| Csak Egy Szó | 100 px gyűrű | 30 px sáv |
| Ritmus Játék | 76 px gyűrű a fejléc-sorban | 30 px sáv a sor ALATT |
| Tabu Szó | 84 px gyűrű + „másodperc" felirat | 30 px sáv |

(A negyedik, a Finger It gyűrűje az Ujjösszeg-átírással már eltűnt — v10.356.)

**⚠️ A PlayScreen fejléc-gyűrűje NEM időzítő**, hanem a KÖR-számláló
(`strokeDasharray={circOuter}`) — ahhoz nem nyúlunk, és a `#__p [role="timer"]`
szelektor nem is találja meg.

**⚠️ A Ritmusnál a gyűrű egy HÁROM ELEMŰ sor közepén ült** (játékos-pirula ·
gyűrű · pont-pirula). Egy 30 px-es, teljes szélességű sáv nem fér abba a sorba,
ezért a sor kételeművé vált, és a sáv a sor **alá** került. A `space-between`
így is helyes: a két pirula a két szélre megy.

A Tabunál a „másodperc" felirat is kikerült — a sáv maga írja ki a
mértékegységet (`12 mp / 30 mp`).

Teszt: `node tests/bohtimer_test.js` utolsó blokkja. A fogódzó nem a kinézet,
hanem **két állítás együtt**: van `[role="timer"]` 30 px-en, ÉS a játék
törzsében **nem maradt `stroke-dasharray`-es kör** — enélkül egy visszatett
gyűrű a sáv mellett észrevétlen maradna.

## ⚠️ Ország-Város: a kortyok VÉGRE felkerülnek, plafonnal (v10.359)
**Az eredeti hiba mérve volt, nem feltételezve.** Egy végigjátszott körben a
banner ezt írta: „Alfa: 3 korty", `drinks: 3`-mal — a játék viszont **egyetlen
könyvelő hívást sem küldött**. Se `onAdvance` valódi térképpel, se
`onLiveDrinkUpdate`; a `onAdvance({})` egyszer futott, a legvégén, ÜRESEN.
Vagyis az Ország-Város kortyai **soha nem kerültek fel** a `players[].drinks`
mezőre, tehát a parti végi statisztikába sem — miközben a banner végig azt
mondta, hogy valaki iszik.

**A csatorna az `onLiveDrinkUpdate`**, mint a Kisebb/Nagyobbnál (v10.317): az a
dokumentált út a játék KÖZBENI könyvelésre. A játék saját, belső körökben megy,
tehát az `onAdvance` (ami kört léptet) nem használható rá. A komponens eddig
egyik propot sem kapta meg — a `GameContent` bekötése is bővült.

**A plafon tulajdonosi döntés** (`OVFJ_MAX_DRINKS = 5`, játékosonként és
körönként). A régi kód-megjegyzés szerint „a teljes pontkülönbség korty… több
válasznál ez egy körben húsz is lehet" — amíg semmi nem került fel, ez nem
látszott; élesítve viszont brutális lenne.

**⚠️ HÁROM helyen kell UGYANANNAK a számnak lennie**, különben a banner mást
mond, mint amennyi felkerül:
- a **könyvelés** → `n * drinkMult` (az `onLiveDrinkUpdate` NEM szoroz)
- a **banner száma** → `n` (az `onResult` MAGA szoroz)
- a **felirat számai** → `n * drinkMult` (kézi szöveg, nem megy át a szorzón)

**⚠️ A legacy `playerName:null` alak SZÁNDÉKOSAN MARAD.** A könyvelés az
`onLiveDrinkUpdate`-en megy, amit a „Fordított kör" wildcard **nem fordít meg**.
`winners`/`losers`-t küldve a BANNER megfordulna, a KÖNYVELÉS nem — pont az az
ellentmondás, amit a v10.333 és a v10.354 javított. Ez a tizedik legacy hívási
hely, és az egyetlen, amelyik nem nő ki belőle.

Teszt: `node tests/ovfj_drinks_test.js`. **A fogódzó a JÁTÉKOS-ÁLLAPOT, nem a
banner** — a banner a hibás verzión is helyesen írta ki a számot, pont ez tette
láthatatlanná. Ellenőrizve: a könyvelést kivéve mindhárom mérő blokk elbukik,
`dr: 0`-val (az eredeti tünet).

## Új csapatjáték: „Csendes árverés" (v10.360)
> **⚠️ ELAVULT (v10.363): a Csendes árverés mint különálló JÁTÉK MEGSZŰNT — a
> licit-mechanika beolvadt a wildcard-rendszerbe (lásd „Licit-wildcard" lentebb).
> A `arveres` már nincs a `GAMES`-ben. Az alábbi három szakasz (v10.360/361/362)
> a régi különálló játékot írja le, historikus okból marad meg. A licit-UI és az
> `ARVERES_DIJAK` viszont ÉL — az `AuctionOverlay`-ben.**

Az app kisorsol egy nyereményt, és mindenki **titokban** licitál 0–6 kortyot.
A legmagasabb licit nyer — és annyit is iszik, amennyit ígért.

**⚠️ A titkosság a játék fele.** Aki látja a másik számát, csak rátesz egyet —
akkor nincs döntés, csak sorrend. Ezért megy körbe a telefon: átadó-lap →
„Én vagyok" → léptető → „Kész", és a következő átadó-lap **semmit nem mutat**
az előzőből. A haladás-pirulák is csak neveket írnak ki, számot soha.
A léptető ezért **nem** a közös `PlayerDrinkRow`: az a sor a TELJES mezőnyt
mutatja egyszerre, itt viszont pontosan egy embert szabad. A felfedésen viszont
már az a sor jön (`readOnly`), a nyertesen `meta` chippel.

**⚠️ A díjak MONDATOK, nem kód.** A `PlayScreen` nem tárol kör-közi állapotot,
tehát egy „a következő körben nem iszol" hatást az app nem tudna érvényesíteni —
a társaság tartatja be. **Új díj felvételénél EZ a szabály**: magában érthető
legyen, és a társaság maga be tudja tartatni. (Ezért nincs köztük „duplán ér a
pontod" — azt csak az app tudná megcsinálni.)

**⚠️ A nyertes a banner ISZIK oldalán áll.** Elsőre fordítottnak látszik, de
pontosan ezt ígérte: annyit iszik, amennyit licitált. Amit *nyert*, az a
`loseNote`-ban áll („Nyeremény: …"). **A játék pontot nem oszt** — mint az
Ultimátum: a nyeremény maga a jutalom.

Két szélső eset, ami a szabályból következik:
- **döntetlen** — az összes legmagasabb licitáló nyer, és mind isszák a sajátjukat;
- **mindenki 0** — a nyeremény elvész, és senki nem iszik. Ez a játék egyetlen
  valódi no-opja, ezért ott a legacy `playerName:null` banner-alak a helyes
  (nincs mit megfordítania a „Fordított kör" wildcardnak — v10.354).

A számok **nyersen** mennek ki mindkét csatornán (a `PlayScreen` szoroz); a
`drinkMult` csak a léptető és a sor **kijelzését** skálázza. Ha a játék is
szorozna, nehéz szinten 2-es licitből 18 lenne 6 helyett (v10.299-lecke).

### Nincs licit-plafon, és ez a fejlécet is átírja (v10.361)
Az `ARVERES_MAX_BID = 6` **megszűnt** — a licit addig megy, ameddig vállalják.
Ebből **következik** a fejléc-korong változása: `stake:[0,6]` → **`stake:null`**.
Felső határ nélkül nincs igaz tartomány, amit a korong kiírhatna. Eleinte (v10.361)
ott a **körszámláló** állt — de **v10.362 óta** az `∞` korty-korong (lásd lent).
A `stake` továbbra is `null`; aki tartományt hozna vissza, előbb a plafont hozza
vissza — és a `stake_test` `VART_NULL` listáját is igazítsa.

**A fekete gomb kikerült.** Az app sehol nem használ tömör sötét elsődleges
gombot; az akció mindenhol a közös `PrimaryButton`. Két helyen állt: „Én vagyok
&lt;név&gt;" és „Licitálás indul".

**A név-chipsor helyett a Lóverseny játékos-jelző sora** (avatar + név + haladó
pöttyök + „N/M"). A régi hat pirula nem mondta meg, hányadiknál tartunk, és sok
játékosnál két sorba tört. Ugyaninnen jön a **léptető alakja** is: 52×52-es −/+
és közöttük a széles, színkódolt tét-kártya.

**⚠️ A három tét-szín EGY forrásból jön** (`STAKE_TONE_BG`), és a Lóverseny is
erre állt át — két kézzel írt másolat pontosan az a fajta elcsúszás, amiből a
korty-sornál négy változat lett (v10.291). A Lóverseny **hívása** változatlan
(nyers `amount`), tehát ott a renderelés bitre ugyanaz.

**A két játék szándékosan MÁS számot ad a kártyának:** a Lóverseny a nyers tétet
(a szorzót a léptető alatti mondat írja ki — v10.299), az árverés a már szorzott
számot (ott nincs ilyen mondat, és a felfedés `PlayerDrinkRow`-ja is szorzottan
mutat — nyersen a két képernyő mást mondana ugyanarról a licitről).

Teszt: `newgames_test` 18. blokk. **A plafon-mentesség fogódzója nem a `+` gomb
`disabled` állapota, hanem hogy a szám tényleg nő** — egy `Math.min(...)` a
`step`-ben letiltás NÉLKÜL is megállítaná, és a gomb-alapú ellenőrzés átmenne
rajta.

Teszt: `node tests/newgames_test.js` 14–17. blokk. A 14. fogódzója a
**szivárgás-mérés**: a második játékos léptetőjénél a teljes játéktér szövegében
nem szerepelhet az első licitje.

**⚠️ A „Ki rontott?" panelt a Csapat játékoknál NEM a `cta: []` zárja ki.**
Az csak a Páros „Vesztettem / Nyertem!" gombpárra hat; a csapat-panelt a
`PlayScreen` hosszú **id-listája** kapcsolja ki (`sohanem`, `ovfj`, `collect`,
`memoria`… mind ott van). Az árverés első végigjátszásán ott állt a panel a
játék alatt — az `advanceLoverseny`-t hívja, tehát egy második, ellentmondó út
vezetett a könyveléshez. **Új, maga-könyvelő csapatjátéknál MINDKETTŐT be kell
állítani.** A `newgames_test` 14. blokkja ezt külön méri.

### A fejlécben ∞ korty-korong, nem körszámláló (v10.362)
A v10.361 a plafon nélküli licit miatt **körszámlálót** tett a fejlécbe. Ez nem a
korty-tétet mutatta, holott a játék tétje korty. Tulajdonosi kérés: **legyen
korty-korong**, és a korlátlanságot az **`∞` jel** fejezze ki — ez pontosan azt
mondja, ami igaz, tartomány-hazugság nélkül.

- A jelző a `GAMES[]` bejegyzésen a **`stakeInfinite:true`** mező (a `stake`
  **marad `null`** — a `stake_test` `VART_NULL` és a `newgames_test:537` erre
  épül; egy hamis `stake` pár tartományt ígérne).
- A fejléc a korty-korong ágán rajzol (`stakeText || stakeInfinite`), az érték
  `∞`, a nehézség-tone **marad** (a nyertes tényleg `licit × drinkMult`-ot iszik,
  csak a plafon végtelen).
- **⚠️ Az ∞-korong NEM kattintható:** nincs `stakeBase`, tehát a
  `DifficultyInfoSheet` `stakeBase[0]`-ja elszállna. A tét-magyarázat a játékban,
  a léptető alatt áll.

Teszt: `newgames_test` 18. blokk — a `stakeInfinite` igaz, a fejlécben `∞` áll,
NINCS „N–M KORTY" tartomány ÉS nincs körszámláló.
> **⚠️ Ez a `stakeInfinite`/∞ megoldás a v10.363-mal KIKERÜLT** (a játék megszűnt).
> Ha valaha visszatérne, a fenti a recept.

## Licit-wildcard: a Csendes árverés beolvadt a wildcardba (v10.363)
Tulajdonosi döntés: a Csendes árverés mint **külön játék megszűnt**, és a
licit-mechanika **wildcard** lett. Az ok kettős: (1) a wildcardok maguk is
kör-módosító *mondatok* (a 14-ből 11 tisztán társasági szabály), tehát az árverés
díjai ugyanabba a családba tartoznak; (2) a wildcardnak **már van** tartós, látható
sávja (`activeWildcard`) — pont az, ami az árverésből hiányzott, és amitől a
nyeremény elfelejtődött. Így a wildcard is gazdagabb: mostantól nemcsak *kapsz*
egy szabályt, hanem **megveheted** kortyért egy előnyt.

**A mechanika.** Új wildcard `effect:'auction'` (🔨) a poolban. Amikor a
wildcard-időzítő ezt sorsolja, az `applyWildcard` **nem** állít tartós szabály-
sávot és nincs reverse/double/lucky — helyette megnyitja az **`AuctionOverlay`**-t
(a régi licit-UI, „add körbe a telefont", titkos licitek, a díj a
`ARVERES_DIJAK`-ból). Ugyanúgy az **átmenetnél** jön, mint a popup (nem vágja el a
játékot); SOLO játéknál (Busz, Power Hour) rögtön, mert ott nincs átmenet.

**A felejtés megoldása: `activePrizes`.** A licit `onFinish`-e a `PlayScreen`
`finishAuction`-jébe fut: a nyertes(ek) **issza(k)** a licitet (`top × diffDrinks`
— a wildcard-szorzó itt nem játszik, mert AZ maga a wildcard), és a díj bekerül egy
**tartós személyes sávba** (`🎁 <név> — <díj>`), amit a **„Felhasználva"** gomb
vesz ki. **Több díj is állhat egyszerre** (külön licitekből) — ezért lista, nem az
egyszemélyes `activeWildcard`.

Három dolog, amit könnyű elrontani:
- **A licit NYERS számot ad vissza** (`top`), a szorzást a `finishAuction` végzi —
  ha az overlay is szorozna, duplán menne fel (v10.299 Lóverseny-lecke).
- **Az `applyWildcard` és az átmenet-horog KÜLÖN ágazik** `effect:'auction'`-re:
  előbbi a SOLO (azonnali) esetet, utóbbi a normál (átmenetnél) esetet nyitja. Ha
  csak az egyiket vezeted be, az egyik pálya-típuson néma marad.
- **Döntetlennél több nyertes** van: mind isznak, és mind kapnak egy-egy díj-sávot.

Ami MEGSZŰNT a v10.360–362-ből: az `arveres` `GAMES`/`SCENARIOS` bejegyzés, a
render-switch, az `ArveresGame` (→ `AuctionOverlay`), a `stakeInfinite`/∞ fejléc.
Ami MEGMARADT: `ARVERES_DIJAK`, `ArveresDijCard`, a licit/felfedés UI.

Teszt: `node tests/auction_wildcard_test.js` — forrás-invariánsok (auction-wildcard
van, `arveres` játék nincs), a licit-kontraktus (`AuctionOverlay` → a legmagasabb
licit nyer), és az integráció (SOLO játékon nyit, a nyertes iszik `× nehézség`, a
tartós sáv megjelenik és a „Felhasználva" kiveszi).

### A nyeremény-bank OBJEKTUM, és van gépi (pont) díj (v10.364)
Az `ARVERES_DIJAK` string helyett **objektum-lista** (`{ text, points? }`), és
13 díjra bővült (új: 5/10 kortyos kiosztás, „Átok" — a másik dupláz a Kövi
körben, +1 és +3 pont).

**⚠️ Két díj-TÍPUS, két útvonal a `finishAuction`-ben:**
- **Mondat-díj** (a többség) — a társaság tartatja be → a **tartós díj-sávba**
  kerül (`activePrizes`), a „Felhasználva" veszi ki.
- **Pont-díj** (`points` mező) — **KIVÉTEL**: a pontot CSAK az app tudja adni (a
  társaság nem ír kézzel a táblára), ezért a `finishAuction` **azonnal jóváírja**
  a nyertes(ek)nek, és **NEM** teszi a sávba (nincs mit megjegyezni). Ez az
  egyetlen gépi hatású díj — minden más mondat.

Amit könnyű elrontani:
- **A nyertes MINDIG issza a licitjét**, a díj típusától függetlenül (fizet a
  nyereményért). A pont-díjnál tehát iszik ÉS pontot kap.
- **Pont-díj csak `trackScores` mellett sorsolódik** (`openAuction` szűri) —
  különben a nyertes fizetne, de a pont sehol nem számítana.
- **Új díj felvételénél**: ha a társaság be tudja tartatni → csak `text`. Ha
  csak az app tudja (pont) → `points` mező. Egyéb gépi hatás (pl. kör-közi
  „feleannyit iszol") NEM kódolható — az marad mondat (a `PlayScreen` nem tárol
  kör-közi állapotot, v10.360).

Teszt: `auction_wildcard_test.js` 4. blokk — a pont-díj +3 pontot ad, a nyertes
issza a licitet is, és NINCS tartós sáv.

### Célzó díj: az „Átok" célpontot választ (v10.365)
Az „Átok" díjon a **`target: true`** mező jelzi, hogy a nyertes kiválaszt valakit.
A felfedés után az `AuctionOverlay` egy `'target'` fázisba lép: a **közös
`PlayerDrinkRow` `variant='pick'`** sorával (a Kategória is ezt használja — *ne
írj újat*) a nyertes rákoppint egy játékosra (magára nem — `others` szűri ki).
A célpont a `finishAuction`-ön át a `activePrizes` bejegyzésbe kerül
(`target: <név>`), és a tartós sáv **„🎁 Sere → Luca — Átok…"** alakban mutatja.

Két dolog, amit könnyű elrontani:
- **Döntetlennél MINDEN nyertes külön célpontot választ** — a `tgtIdx` lépteti a
  `winners`-t, a `targets` (winnerId → név) gyűjti; csak az utolsó után `onFinish`.
- **A célpont NÉV, nem id** kerül a sávba (a sáv csak kiír, nem hivatkozik
  játékos-objektumra) — így egy időközbeni játékos-változás sem szállasztja el.

Teszt: `auction_wildcard_test.js` 5. blokk — az Átok díjnál a felfedés a
választásra hív, a pick-sorra koppintva a sávban „Sere → Luca" áll.

## „Minden körben" wildcard-teszt kapcsoló (v10.369)
A wildcard alapból **időzítővel** jön (6–9 percenként), ezért egy rövid teszt-
partiban elő sem jön. A Játékmenet → Wildcard → **„🧪 Minden körben (teszt)"**
kapcsoló a `gameMeta`-ba `wildcardEveryRound:true`-t tesz — ilyenkor **NEM az
időzítő** hoz wildcardot, hanem **minden körváltás** (a `commitRound` átmenet-
horgában), determinisztikusan. A sorsolás, az effektek (dupla/fordított/szerencse)
és a **licit-árverés** is így gyorsan tesztelhető.

- **`pickWildcard`** kiemelve (közös az időzítővel és a körváltással) — a `pool`
  kihagyja az aktívat, és tiszteli a `__wildcardTestEffect` forced-effektet.
- Az **időzítő kimarad**, ha a mód aktív (`if (!wildcardOn || wildcardEveryRound)
  return;`), különben KÉT forrás hozna wildcardot.
- A körváltásnál `applyWildcard(wc, true)` — **popupNow**: rögtön mutatjuk, a
  körszámláló helyett. Auction-wildcardnál az overlay nyílik (mint máskor is).
- A gyakoriság-választó bekapcsolva **ki van szürkítve** (nem számít), és a
  numerikus tartomány `sel`-je is figyeli a flaget.

⚠️ A flag **sima boolean** — lemehet a Firestore-ba (`gameMeta` → `createRoom`),
nem callback (v10.297 csapda).

Teszt: `node tests/wildcard_every_test.js` — everyRound módban egy szerencse-kör
UTÁN ott a „Dupla kör" sáv; a **kontroll** blokk (everyRound nélkül, perces
időzítő) ugyanazt játssza, és NEM jön wildcard — enélkül az 1. blokk akkor is
átmenne, ha a wildcard máshonnan jönne.

## Imposztor: telefonról is játszható — titkos szerep + szavazás (v10.374)
Eddig körbeadós volt (egy host-telefon). Mostantól **minden telefon a SAJÁT
szerepét látja** (nincs körbeadás), és onnan is szavaz — a host koordinál.
Offline (nincs `roomCode`) marad a régi körbeadós flow; online (`roomCode`) az új.

**⚠️ A titkos szerep egy KÖZÖS szoba-dokumentumon megy át.** A biztonság kulcsa,
hogy a globális `impState` CSAK a fázist viszi, az imposztor kilétét NEM. A
szerepek **per-player** mezőben mennek le: `impRole.<pid> = { imp, word }` — az
imposztor `word:null`-t kap, a csapat a szót. Minden telefon a `impRole[myPid]`-t
olvassa. (Bizalmi modell: elvileg a DB-ben más mezője is olvasható, de az app
többi része is így működik — a tulajdonos döntése volt.)

Három dolog, amit könnyű elrontani:
- **A map-mezők törléséhez `null` kell**, nem `{}` — a `syncRoom` MERGE-el, egy
  üres map nem törölné az előző kör `impReady`/`impVote`-ját (v10.297 mintája).
- **A `bookResult` KÖZÖS** (offline utolsó szavazat ÉS az online „mindenki
  szavazott" ág is ezt hívja) — a `resultFiredRef` védi a dupla könyveléstől.
  A szavazatok a hostnál `voter.id → megszavazott INDEX` alakra konvertálódnak.
- **Az `observerName` külön effekttel állítja a `selId`-t** — a `useState`
  initializer csak egyszer fut, tehát a csatlakozott név nem választaná ki a
  játékost. Enélkül a telefon a „Ki vagy?" választónál ragadna.

A host koordinátor a felfedésnél/szavazásnál a haladást mutatja (`N/M kész`,
`N/M szavazott`) + gomb a következő fázisra; az eredmény a nagy képernyőn jön.

Teszt: `node tests/imposztor_online_test.js` — host + telefon EGY szobán:
a szerepek titkossága (imposztor word=null), a telefon helyes szerepe (a csapat
a szót, az imposztor „TE VAGY AZ IMPOSZTOR"-t — és fordítva NEM), a kész-jelzés,
és a teljes szavazás → könyvelés (imposztor lebukik → 3 korty, a helyes szavazók
+1 pont).

## Mindenki Iszik: KI VELE? — koccintás (v10.375)
A régi „Mindenki Iszik" **passzív** volt: az app kisorsolt egy nevet, aki egyedül
ivott egyet — nulla döntés, a CLAUDE.md (v10.340) is a leggyengébb/fölösleges
játékként tartotta számon. Az új mechanika **szociális csavar**: a sorsolt játékos
**kiválaszt egy társat**, és **koccintanak** — mindketten isznak egyet. Nincs
lezárás-gond (nem halmoz, nem passzol tovább), tisztán társasági fordulat.

- a sorsolt = `list[gameIdx % N]`, a választó a **többieket** mutatja (magát NEM);
- a koccintás gomb **tiltott**, amíg nincs partner (egyedül — egy fő — nincs
  választó, ott a sorsolt egyedül iszik).

**⚠️ A partner-választó a KÖZÖS `PlayerDrinkRow` `variant='pick'` sora** — nem új
markup (a Kategória is ezt használja; *ne írj újat*, v10.291).

**⚠️ A szám NYERSEN megy ki mindkét csatornán** — a PlayScreen szoroz
(`diffDrinks * wcMult`), az `onResult` `drinks`-ét ÉS az `onAdvance` térképét is.
Fejenként **1 raw korty**; a `drinkMult` CSAK a kijelzést skálázza — ha a játék
is szorozna, duplán menne fel (v10.299 Lóverseny-lecke). Nehéz szinten fejenként
1 raw = **3 korty**.

A fejléc-korong **fix `[1,1]`** (× nehézség) — mindketten ugyanannyit isznak.

A játék **pontot nem oszt** (mint az Ultimátum, az Árverés) — tisztán korty.
A két ivó a banner ISZIK oldalán (`winners:[], losers:[sorsolt, partner]`),
egyforma osztás → egy „N KORTY" metrika; a „Fordított kör" wildcard a
`winners`/`losers` + `dm` páron egyszerre fordít (v10.333).

Teszt: `node tests/mindenki_test.js` — a koccintás gomb tiltott partner nélkül,
a picker a sorsoltat kihagyja, és koccintás után KETTEN isznak a helyes skálázott
számmal (nehéz: 3/3). ⚠️ A picker-sor innerText-je az avatar kezdőbetűjével indul
(„KKecsi"), ezért *tartalmazza* a nevet, nem `startsWith` (v10.353 fogódzó).

## Beer Pong 2.0: izolált duplikátum a fejlesztéshez (v10.376)
Tulajdonosi döntés: a Beer Pong új funkcióit (telefonos eredmény-beküldés,
párhuzamos asztalok, helyosztók) NE a meglévő `beerpong`-on fejlesszük, hanem egy
**különálló duplikátumon** — így a bevált Beer Pong Torna stabil és érintetlen
marad, bármi történik a 2.0-val.

**A `beerpong2` a `beerpong` teljes, IZOLÁLT másolata.** Külön komponens-stack,
külön config-kulcs, külön szoba-mező — semmi mutálható állapotot nem oszt a
régivel:

| réteg | régi | 2.0 |
|---|---|---|
| játék-komponens | `BeerPongGame` | `BeerPong2Game` |
| beállító lap | `BeerPongConfigSheet` | `BeerPong2ConfigSheet` |
| tábló | `BeerPongTableau` | `BeerPong2Tableau` |
| observer | `BeerPongObserverView` | `BeerPong2ObserverView` |
| `gameMeta` kulcs | `beerpongConfig` | `beerpong2Config` |
| szoba-mező | `bpState`/`bpNotif`/`bpTimerAlert` | `bp2State`/`bp2Notif`/`bp2TimerAlert` |

**Ami SZÁNDÉKOSAN közös (read-only, nem mutál):** `BeerPongConfetti`,
`CupCounter`, `BpObsPlayerChip` (modul-szintű chip — mindkét observer használja),
`BP_TOURNAMENT_TYPES*`, és a `game:'beerpong'` string a `saveTournament`-ben (így
a 2.0 tornák is a MEGLÉVŐ statisztikába/előzménybe folynak, nem hasad ketté).

**Bekötés négy helyen:** a `GAMES` bejegyzés (`id:'beerpong2'`, `dnr:true`, a
`beerpong` ikon/banner újrahasznosítva), a `GAME_CONFIG_DEFS` registry, a
`GameContent` dispatch, és az observer-diszpécser (`room.bp2State &&
_curGameId2 === 'beerpong2'`).

⚠️ **A duplikáláskor a `BpObsPlayerChip` (modul-szintű helper) a tabló és az
observer KÖZÖTT ült** (a régi 69712. sor), ezért a tabló-tartomány másolása
véletlenül duplikálta — `VarRedeclaration` build-hibát adott. A helper KÖZÖS
marad (egy definíció, mindkét observer hívja); ha újra duplikálsz BP-t, a
tartományból ezt hagyd ki.

⚠️ **A `beerpong2` `dnr:true`, tehát a DNR/NEW szalag KIZÁRJA egymást** — NEM
kaphat `isNew:true`-t is (a `newgames_test` 1. blokkja bukna). Két teszt
hardcode-olt listáját bővíteni kellett: `stake_test` `VART_NULL` és
`gameorder_test` DNR-köre (mindkettőben `beerpong2` a helyére került).

Teszt: `node tests/beerpong2_test.js` — a 2.0 végigjátszható és bajnokot hirdet
(a bajnok pontot kap), a 2.0 `bp2State`-et ír és `bpState`-et NEM, a régi
fordítva (`bpState`, nem `bp2State`), és a 2.0 observer a `bp2State`-ből rajzol.
A `bp_final_test` (a RÉGI Beer Pong) változatlanul zöld — ez a bizonyíték, hogy
a meglévő nem sérült.

## Beer Pong 2.0: telefonos eredmény-beküldés (v10.377)
A roadmap #1: a meccs játékosai a **telefonjukon** állítják a poharat és
**beküldik**, a **host** marad a hiteles és **egy koppintással** jóváhagyja. Ez
oldja fel a host-szűk keresztmetszetet (eddig csak a host tudott pontozni), és
megágyaz a párhuzamos asztaloknak (#2).

**A csatorna a szoba `bp2Submit` mezője** — NEM a `bp2State` (az a hosté, a
`syncRoom` írja). A telefon `bohRoomRef(code).update({ bp2Submit: {...} })`-vel ír,
a host `subscribeRoom`-mal figyeli. A javaslat alakja:
`{ p1id, p2id, p1, p2, by, ts }`.

**⚠️ A javaslat a meccs KÉT játékosának id-jére hivatkozik** (`p1id`/`p2id`), nem
egy meccs-indexre. Így egy elavult, már lejátszott meccsre szóló beküldést a host
render maga kiszűr (`s.p1id === currentMatch.p1.id && s.p2id === currentMatch.p2.id`).
A bracket **véletlenszerűen sorsol**, tehát a telefon a `bp2State` aktuális
meccséből olvassa az orientációt — a beküldés ugyanabban az orientációban megy
vissza, a host nem cserél p1/p2-t.

**A host jóváhagyása EGY tap, refaktor nélkül a törékeny confirm-úton.** A
megerősítő gomb `onClick`-ja `doConfirm()`-má lett kiemelve (a gomb ÉS a
telefon-elfogadás ugyanazt futtatja). Az „Elfogadom": beállítja a `cups1/cups2`-t
a javasolt értékre, majd egy **auto-rögzítő effekt** (`pendingConfirmRef` +
`[cups1,cups2]` figyelés) lefuttatja a `doConfirm()`-ot, amint a state tükrözi az
értéket. Így a `handleSEConfirm`/`handleRRConfirm`/`handleGroupConfirm` (visszavágó,
polip-tiebreaker) érintetlen marad — csak a cups-állapoton keresztül hívjuk.

**⚠️ A `CupCounter` a játék-komponensbe ágyazott** (nested, nem modul-szintű),
ezért a `BeerPong2ObserverView`-ból NEM elérhető — a telefon-panel **saját inline
léptetőt** rajzol (ugyanaz a `−`/szám/`+` szerkezet). Aki modul-szintre emelné,
mindkét játékból ki kell vennie.

A `bp2State` sync mostantól viszi a `maxCups`/`finalCups`-ot is — a telefonnak
kell a léptető plafonjához. Az `observerName` a diszpécserből lemegy a 2.0
observernek (a `by` mezőhöz). Döntetlen nem küldhető/rögzíthető (SE-ben nincs
értelme) — a gomb tiltott.

Teszt: `node tests/beerpong2_phone_test.js` — host + telefon EGY szobán: a telefon
beküldő-panelt mutat, a beküldés megtölti a `bp2Submit`-et a helyes id-kkel, a
hoston megjelenik a jóváhagyó sáv, és az „Elfogadom" rögzíti a meccset (2 főnél
bajnok + pont + a vesztes a pohár-különbséget issza), végül a `bp2Submit` törlődik.
⚠️ A bracket sorsol, ezért a teszt a `bp2State`-ből olvassa a meccs orientációját;
az `innerText` a `text-transform:uppercase` miatt NAGYBETŰS, ezért a cím-ellenőrzés
`/i`.

## Beer Pong 2.0: párhuzamos asztalok (v10.378)
A roadmap #2: a kieséses kör **több meccse mehet EGYSZERRE**, telefonról beküldve;
a host mindegyiket **külön** jóváhagyja. Config: **`tables`** (1–4), csak SE-ben és
**visszavágó nélkül** él (`const TABLES = (TOURNAMENT==='se' && !VISSZAVAGO) ? ... : 1`)
— a két menetes ág a mutató-utat használja.

**⚠️ A `bp2Submit` mostantól MAP** (kulcs: `p1id + '__' + p2id`), nem egyetlen
objektum. Így több asztal beküldése egyszerre megfér. A telefon `set(..., {merge:true})`-vel
ír egy kulcsot (nem `update`, ami az egész mezőt cserélné); a host `FieldValue.delete()`-tel
(szintén `set`+`merge`) veszi ki a feldolgozottat — dotted-path helyett, mert a
kulcs `|`/`.` karaktert is tartalmazhat (v10.323 mintája).

**⚠️ A `handleSEConfirm` explicit cups-ot fogad** (`(rounds, curRound, curMatch,
setCB, aCups, bCups)`) — így egy TETSZŐLEGES függőben lévő meccs is lezárható, nem
csak a `seCurMatch` mutató. A meccs-koordinátát (r,i) a beküldés két játékos-id-jéből
keressük vissza a jelenlegi körben. A pontozó-motor round-advance logikája már eddig
is bírta a kör-on-belüli tetszőleges sorrendet (a `curMatch` PARAMÉTER, és utána
újraszkennel a következő függőre) — csak a UI kötötte egy mutatóhoz.

**A host** a beküldéseket egy **kártya-táblaként** mutatja (egy kártya asztalonként),
mindegyik külön Elfogadom/Elvetem. Az SE-elfogadás `handleSEConfirm`-ot hív explicit
cups-szal; a RR/group (egy asztal) a régi cups+`doConfirm` mutató-utat. A manuális
meccs-kártya (pointer) megmarad — a host kézzel is pontozhat egy asztalt.

**A telefon** SE + `tables>1` esetén a kör első `tables` függőben lévő meccsét
mutatja, mindegyiket saját léptető-párral és beküldő-gombbal (per-match `bpEntries`
state, `_activeKey`-re nullázva). `tables===1` és a nem-SE típusok a régi
egy-meccses viselkedést kapják (a lista ilyenkor egy elemű).

**⚠️ A `CupCounter` nested** (a játék-komponensbe ágyazott), ezért a telefon-panel
saját inline léptetőt rajzol — ez a v10.377 óta így van, a párhuzamos kártyák is
ezt viszik.

Teszt: `node tests/beerpong2_tables_test.js` — 4 játékos / 2 asztal: a telefon 2
beküldő-kártyát mutat, két egyidejű beküldés a hoston 2 jóváhagyó kártyát ad,
mindkettő elfogadása lezárja a két elődöntőt (out-of-order is jó, mindkét vesztes a
pohár-különbséget issza) és a DÖNTŐRE lép, végül a döntő bajnokot hirdet ponttal.
A `beerpong2_phone_test` (egy asztal) és a `bp_final_test` (régi) változatlanul zöld.
⚠️ A teszt `thirdPlace:false`-szal fut, hogy a bronz-meccs (lásd lent) ne zavarja.

## Beer Pong 2.0: 3. helyért meccs (bronz) + végső rangsor (v10.379)
A roadmap #3: a döntő után a **két elődöntő-vesztes** játszik a **3. helyért**, és a
champion-képernyő **teljes rangsort** mutat (🥇🥈🥉 + a többi hely). Config:
**`thirdPlace`** (alapból BE), csak SE-ben.

**⚠️ A bajnokot VISSZATARTJUK a bronzig.** A `finishSE(champ, dm, roundsSnap)` — most
kap egy **bracket-pillanatképet** — a champion beállítása ELŐTT megnézi: ha `THIRD_PLACE`
és van 2 elődöntő-vesztes, akkor NEM zár le, hanem `pendingChampRef`-be teszi a bajnokot
és `setBronzeMatch`-el elindítja a bronzot. A bronz lezárása (`resolveBronze`) után jön a
`setChampion` + a végső `onAdvance` (a bronz-kortyokkal EGYÜTT — a `dm` a champion-időben
még nem tartalmazza őket). A 4 `finishSE` hívási hely mind átadja a pillanatképet (`nr`
vagy `[...nr, nextRound]`).

**Az elődöntő-vesztesek felismerése bracket-alakfüggetlen** (`semifinalLosersFrom`): a
vesztest kör-index szerint csoportosítjuk; a döntő (legmagasabb kör) ALATTI legmagasabb
kör két vesztese a bronz-páros. 2 játékosnál (nincs 2 elődöntő-vesztes) → nincs bronz,
azonnal bajnok. A `computeRanking` ugyanígy: 1. bajnok, 2. döntő-vesztes, 3-4. a bronz,
majd a korábbi körök vesztesei kör szerint csökkenő sorrendben.

**A bronz ugyanazon az úton scoreolható**, mint bármely meccs: pszeudo-`currentMatch`
lesz (a `bronzeActive` ág a currentMatch-blokkban), tehát a host manuális kártyája ÉS a
telefonos beküldés (`acceptSub` bronz-ág, a host board és a phone `_activeMatches` is
felismeri) is működik. A `bp2State` viszi a `bronze`-t (slim) és a `thirdPlace`-t.

**⚠️ A `bronzeMatch` state a bp2State-sync effekt FELETT áll** — a sync deps hivatkozik
rá, ezért TDZ-hibát adott (`Cannot access 'bronzeMatch' before initialization`), amíg a
`finishSE`-blokknál (lejjebb) volt. A state-et a `champion` state mellé emeltük; a
helper-függvények és a `finishSE`/`resolveBronze` maradhattak lejjebb.

⚠️ **A `thirdPlace` alapból BE**, tehát a 4+ fős SE tesztek most a bronzon is átmennek —
a `beerpong2_tables_test` ezért kapott `thirdPlace:false`-t (a parallel-fókuszhoz).

Teszt: `node tests/beerpong2_bronze_test.js` — 4 játékos, teljes lefutás: elődöntők →
döntő → a döntő NEM hirdet bajnokot, a BRONZ indul a 2 elődöntő-vesztessel („3. helyért"
címke) → a bronz lezárása bajnokot hirdet, a Végeredmény 🥇🥈🥉-mal, és az `onAdvance`
a bronz UTÁN megy (bajnok-pont + a bronz-vesztes kortyai is benne).

## Beer Pong 2.0: 1 csoportos 2 lépcsős opció (erősorrend) (v10.380)
A 2 lépcsős tornáknál (`grp_rr_se`, `grp_rr_rr`) engedélyezve az **1 csoport**. Ok:
egy közös körmérkőzés = **erősorrend**, majd az arra épülő főszakasz.

**⚠️ 1 csoportnál MINDENKI továbbjut** a főszakaszra, a végső állás szerint kiemelve
— NEM csak a top `groupAdvance`. A finals-build (`handleGroupConfirm` setCB, „start
finals" blokk): `oneGroup = ng.length === 1` → `take = standings.length`, és a seed-
összefésülés `maxPos = max(advByGroup hosszak)`-ig megy (nem `GROUP_ADVANCE`-ig). Több
csoportnál a régi viselkedés marad (top `GROUP_ADVANCE`/csoport, pozíció szerint
összefésülve). A kieséses ág `buildSEBracketOrdered`-del seedeli az állás-sorrendet
(1. vs utolsó…), a RR ág simán mindenkit visz.

**A `numGroups` alsó határa 1** két helyen: a `BeerPong2ConfigSheet` léptetője
(`Math.max(1, …)`) és a `initTournament` mindkét ága (`Math.max(1, Math.min(NUM_GROUPS,
floor(N/2)))`). A config lapon 1 csoportnál a „Továbbjutók/csoport" sor helyett egy
jegyzet áll („mindenki továbbjut, erősorrend szerint kiemelve"), mert a `groupAdvance`
ilyenkor nem játszik.

⚠️ Ez CSAK a `beerpong2` — a régi `beerpong` min-2 csoportja változatlan.

Teszt: `node tests/beerpong2_group1_test.js` — `grp_rr_se`, 1 csoport, **`groupAdvance:1`**
(!), 4 játékos: pontosan 1 csoport, 6 meccses RR, majd a kieséses főszakaszba MIND A 4
játékos bekerül. A `groupAdvance:1` a fogódzó: az 1-csoport-felülírás nélkül a régi
logika 1 embert vinne tovább (degenerált).

## Beer Pong beállítás: onboarding-WIZARD + a generikus szekciók elrejtése (v10.381)
Tulajdonosi kérés: a beer pongnál (Torna ÉS 2.0) a Játékmenet **generikus szekciói
feleslegesek** — Nehézség, Játéksorrend, Max körök, Módok, Egyéb. A beer pong nyers
**pohár-különbséget** oszt (`{raw:true}`), a nehézség NEM hat rá; sorrend/max kör
egy önálló tornán értelmetlen. Helyettük a beállítás egy lépésenkénti **wizard**.

**A `SetupScreen` felismeri a beer pongot** (`bpOnly = games.length===1 &&
(id==='beerpong' || id==='beerpong2')`) és a középső szekciók helyett EGYETLEN „Beer
Pong beállítása" gombot mutat; a summary és az indító gomb marad. A gomb a
`BeerPongSetupWizard`-ot nyitja (nem a régi config-lapot). A képernyő nem-beer-pong
esetben VÁLTOZATLAN (a szekciók a `bpOnly ? … : <React.Fragment>…</React.Fragment>`
else-ágán).

**`BeerPongSetupWizard`** — teljes képernyős, 4 lépéses flow, felül haladássávval:
1. **Mód** (Egyéni/Csapat), 2. **Formátum** (a 4 torna-típus), 3. **Részletek**
(poharak, döntő poharai, meccs-idő + a formátumhoz illő extrák), 4. **Név +
összefoglaló**. A záró gomb **„Torna indítása"** → `onClose()` + `onStart()` (a
SetupScreen `go('play')`-je).

- **Egy komponens, két játék:** a `gameId`-ből jön az `is2 = gameId==='beerpong2'`.
  A **tables** és a **3. helyért** lépés CSAK 2.0-nál látszik; a config-kulcs
  `beerpongConfig` vagy `beerpong2Config` (a `SetupScreen` `bpMetaKey`-je dönti el,
  és a `setBpConfig` oda ír).
- **⚠️ A `Stepper`/`ToggleRow` FÜGGVÉNYEK, nem JSX-komponensek** — `Stepper({…})`-ként
  hívjuk, nem `<Stepper/>`, hogy a React ne remountolja őket rendereléskor (v10.335).
- **Nehézség és módok teljesen kimaradnak** a beer pong beállításból (tulajdonosi
  döntés: „dobjuk el mindet").

⚠️ A `beerpong` (Torna) config-lapja (`BeerPongConfigSheet`) és a 2.0-é
(`BeerPong2ConfigSheet`) a `GAME_CONFIG_DEFS`-ben MEGMARAD — más játék még hivatkozhat
a mintára —, csak a beer pong SetupScreen-belépője megy a wizardra.

Teszt: `node tests/beerpong_wizard_test.js` — beer pong 2.0-nál a generikus szekciók
eltűnnek, a gomb megnyitja a wizardot, a flow végigmegy (formátum→config, név→config),
a „Torna indítása" `go('play')`-t hív; a régi `beerpong` is a wizardot kapja, a
`beerpongConfig`-ba ír, és NINCS benne 2.0-mező (Asztalok, 3. helyért). A
`setupflow_test` (nem-beer-pong) változatlanul zöld.

### A wizard MAGA a Játékmenet lépés — nincs köztes képernyő (v10.382)
Tulajdonosi UX: a köztes „Beer Pong beállítása" gombos képernyő üres volt és egy
fölösleges koppintás. Innentől beer pongnál a `SetupScreen` **azonnal a wizardot
rendereli** (early return `if (bpOnly) return <BeerPongSetupWizard onBack={()=>go('games')}
onStart={()=>go('play')} …/>`), köztes összefoglaló/gomb/alsó indítósáv nélkül.

- A wizard `onBack` propot kapott: a **lépés-1 „‹"** a Játékokhoz visz
  (`go('games')`), a lépcsőn belül visszalép. A **✕** csak overlay-módban (ha
  `onClose` van) látszik — képernyő-módban egy üres 40 px-es helykitöltő tartja a
  progress-sávot középen.
- A záró **„Torna indítása"** `onStart()`-ot hív (a SetupScreen `go('play')`-je);
  `onClose` opcionális.
- A régi gombos/overlay-út (bpWizard state, a bpOnly-gomb ág, az overlay render)
  **kivezetve** — bezavart volna, mert a wizard most a screen.

⚠️ Bottom sheet helyett teljes képernyős flow: egy 4 lépéses onboarding-hoz a
sheet szűk; a döntés „egyből a flow" volt.

## ⚠️ Beer Pong 2.0: a PlayScreen-beli beerpong-kivételeket ÁT KELL VEZETNI (v10.384)
Bejelentés: „a beer pongnál miért van Ki rontott rész + gomb?" A duplikáláskor
(v10.376) a `beerpong2` bekötése kimaradt a PlayScreen több `beerpong`-kivételéből.
A `beerpong` string a forrásban **sok helyen** kézzel van bedrótozva — új BP-nél
MINDET tükrözni kell:

- **„Ki rontott?" csapat-panel** (`currentGame.category === 'Csapat' && … !== 'beerpong'`):
  a maga-könyvelő csapatjátékokat egy hosszú id-lista zárja ki (nem a `cta:[]`,
  CLAUDE.md v10.361). A `beerpong2` kimaradt → kijött a panel (avatarok + „Senki
  nem rontott"), egy MÁSODIK, ellentmondó könyvelő út. Javítva: `… !== 'beerpong2'`.
- **Layout flex** (a torna-UI kitölti a képernyőt): `flex:'1 1 0'` + `minHeight:0`
  a `beerpong`/`busz`-nál — a `beerpong2` is ide kell.
- **Footer „Kövi"** (`bpEndActive`/`active`): a beer pong a `bpEnded` jelzőn aktiválja
  a Kövit (nem a `pendingCommit`-on), mert maga könyvel. A `beerpong2` is passzolja
  az `onSetBpEnded`-et, tehát `isBeerPong = 'beerpong' || 'beerpong2'`.
- **Solo-listák**: `SOLO_GAME_IDS`, `SOLO_IDS`, a Villám Játék pool-kizárása — a
  `beerpong2` mindháromba, hogy önálló tornaként viselkedjen (ne legyen keverhető,
  ne sorsolódjon random mini-játékként).
- **„Ki nyert a körben?" prompt-felirat** (v10.385): a `scenario.prompt` a
  játék-terület tetején a `SCENARIO_DEFAULTS['Csapat']`-ból jön (a beer pongnak
  nincs saját `SCENARIOS` bejegyzése). A torna maga hirdet bajnokot, ez a felirat
  csak zaj — a kizáró lista (`!== 'busz' && … !== 'ovfj'`) mostantól a
  `beerpong`/`beerpong2`-t is tartalmazza.

Teszt: `node tests/beerpong2_panel_test.js` — a PlayScreen beerpong2-vel: a meccs-lap
renderelődik (VS + nevek), de NINCS „Ki rontott" / „Senki nem rontott" panel ÉS
nincs „Ki nyert a körben?" felirat.

## Beer Pong 2.0: nincs asztal-limit + per-meccs óra (v10.386)
Tulajdonosi kérés: az observeren nem lehetett **kiválasztani**, melyik meccset
játszod — a `tables` cap (alapból 1) döntött helyetted, ezért nem lehetett „2
külön meccset kezelni". Új modell: a host **létrehoz + szerkeszt + validál**;
az observer **megnézi a párosításokat/eredményeket, ÉS bármelyik meccset
elindíthatja/rögzítheti**. Asztal-limit nélkül.

**A `tables` config MEGSZŰNT** (config sheet, wizard, `bp2State` sync, observer
cap). A kör/csoport **MINDEN függő meccse** egy kártya az observeren — a `_pendOK`
szűri (`p1 && p2 && winner==null && !tbd && !draw`), és az `_activeMatches` a
torna-típus szerint gyűjti (SE: aktuális kör; RR: összes; grp_ groups: aktuális
csoport; grp_ finals: SE-kör vagy RR). A motor out-of-order része már kész volt
(v10.378 `handleSEConfirm` explicit cups + id-alapú koordináta).

**Per-meccs óra: közös `bp2Live` MAP** a szoba-dokumentumban (mint a `bp2Submit`),
amit a host ÉS az observer is ír. `bp2Live[mkId] = { startedAt, p1id, p2id }` —
bárki elindíthat egy meccset. A visszaszámláló a **`BeerPong2MatchClock`**
(modul-szintű, `BpObsPlayerChip` mellett): a kezdés időbélyege a szobában ül, a
ketyegés HELYI (1 mp-es interval), a Busz-óra mintája (v10.330) — **nincs
másodpercenkénti Firestore-írás**. Hátralévő = `perc*60 − (most − startedAt)`,
0-ra vágva; host és observer UGYANEZT rajzolja (a meccs oraja a meccshez tartozik,
nem az eszközhöz).

Amit könnyű elrontani:
- **Elfogadáskor/elvetéskor a `bp2Live[mkId]` TÖRLŐDIK** — a `clearSub` mostantól
  `clearLive`-ot is hív; a host manuális `doConfirm` a `currentMatch` mkId-jét
  törli a `confirmHandler` előtt. Enélkül a lezárt meccs órája ott ragadna.
- A `bp2State` sync **`matchMinutes`-t visz** (a plafon-`maxCups` mellett) — a
  per-meccs órához az observernek is kell.
- A host is indíthat órát (`hostStartMatch`) — a v10.387 óta a párosítás-listákba
  ágyazva (lásd lent), nem külön panelben.

⚠️ A régi `beerpong` (Torna) érintetlen (nem volt `tables`); a `bp_final_test`
zöld. A `beerpong2_tables_test` továbbra is zöld (a párhuzamos beküldés maga
változatlan, csak a cap tűnt el).

Teszt: `node tests/beerpong2_live_test.js`.

## Beer Pong 2.0: párhuzamos elfogadás RR/csoportban + a ▶/óra a párosításokba (v10.387)
Három bejelentett hiba a v10.386 után:
1. „az observer beküldött 2 meccset, de csak 1-et tudok elfogadni a hoston";
2. „csak az 1 csapat (csoport) meccsei indíthatóak";
3. „az Élő meccsek részt kombináljuk a párosításokkal — ne legyen 2 helyen".

**#1 + #2 gyökér-oka: az RR/csoport út MUTATÓ-kötött maradt** (a v10.378 csak az
SE-t oldotta fel). Javítás:
- **`handleRRConfirm` és `handleGroupConfirm` explicit cups-ot fogad**
  (`aCupsArg/bCupsArg`, ill. `giArg/miArg/aCupsArg/bCupsArg`) — ha nincs megadva,
  a mutató (visszafelé kompatibilis, ezért a régi `beerpong` is kaphatta,
  változatlan viselkedéssel). Így egy TETSZŐLEGES függő RR/csoport-meccs
  lezárható, nem csak a soros.
- **`acceptSub` minden típusban id-alapú koordinátát keres** (bronz / SE / RR /
  csoport) és explicit cups-szal zár — nem a `cups1/cups2` mutató-állapoton át.
- **A host beküldés-szűrője BÁRMELYIK függő meccsre igaz** (SE: aktuális kör; RR:
  összes; csoport: MINDEN csoport minden függő meccse) — nem csak a `currentMatch`.
  Enélkül csak 1 jóváhagyó kártya jött ki. ⚠️ A `_pmatch` helper a `filter`
  callbackon BELÜL van (a `sub` a callback paramétere) — kívül `sub is not defined`.
- **Az observer `_activeMatches` csoport-ága MINDEN csoport függő meccsét gyűjti**
  (`flatMap`), nem csak a `tsCurGroup`-ét.

**#3: nincs külön „Élő meccsek" panel** — a ▶ Indítás / óra a párosítás-sorokba
ágyazva (`renderMatchLiveCtl`): a **RR meccs-lista** soraiba, a **csoportkártya**
függő-meccs-csíkjába (renderGroupOverview RR-ág) és a **két lépcsős csoport
meccs-listájába**. ⚠️ A lista-renderelők DUPLIKÁLTAK (régi `beerpong` + 2.0), és
byte-azonosak — a 2.0-only injektálás ezért `{typeof renderMatchLiveCtl ===
'function' && …}` GUARD-dal megy (a régi `beerpong`-ban a helyi
`renderMatchLiveCtl` nincs deklarálva → `typeof` 'undefined' → nem renderel),
így a `replace_all` biztonságos. A plain-SE `renderSEBracket` (swap-soros) és a
`BracketView` (fa) NEM kapott ▶-t — ott az observer indít, a host validál.

Teszt: `node tests/beerpong2_parallel_test.js` — grp_rr_se, 2 csoport (2-2 fő):
az observer MINDKÉT csoport meccsét mutatja, mindkét beküldésre 2 jóváhagyó
kártya jön, és MINDKETTŐ elfogadható (mindkét vesztes iszik, a torna a döntőre
lép). A javítás előtt a host csak 1-et fogadott el, és az observer csak 1 csoportot mutatott.

### Wizard Részletek: két szekció (v10.388)
A beer pong wizard Részletek lépése két kártya: FELÜL **🏆 Bajnokság** (a torna
felépítése — Visszavágó, 3. helyért, Hány kör, Csoportok száma, Továbbjutók/
csoport), ALUL **🍺 Meccs** (egy meccs — Poharak száma, Poharak a döntőben, Meccs
hossza). Csak csoportosítás; a config-kulcsok változatlanok. ⚠️ A szekció-fejlécek
CSS-ből NAGYBETŰSEK (`textTransform`), ezért az `innerText`-ben „BAJNOKSÁG"/„MECCS"
— a `beerpong_wizard_test` erre szűr, nem a kisbetűs alakra.

## Beer Pong 2.0 observer: beküldött eredmény felül + óra-leállás + kompakt rács (v10.389)
Három observer-oldali kérés:
- **A beküldött (host jóváhagyására váró) eredmények FELÜL, lenyitható panelben**
  (`_submitted` vs `_open` szétválasztva; `subExp` állapot, alapból ZÁRVA, a fejléc
  a darabszámot mutatja). Korábban a beküldött kártyák a nyitottak közé keveredtek.
- **Beküldéskor leáll az időzítő** — a `submitMatch` a `bp2Submit` írásával EGYÜTT
  `bp2Live[mkId]`-t is töröl (`FieldValue.delete()`), így a per-meccs óra megáll.
- **Nagy kijelzőn kompakt rács** — a nyitott meccsek `display:grid`
  (`repeat(auto-fill, minmax(300px, 1fr))`), tehát széles képernyőn több oszlop
  (nem foglalja el az egész magasságot); a kártyák is kisebbek (avatar 52→44,
  léptető 36→34, padding/gap szűkebb). Mobilon egy oszlop (`1fr`).

Teszt: `node tests/beerpong2_observer_test.js` — nagy (1300 px) kijelzőn: a rács
több oszlopos, egy meccs indítása után az óra beküldéskor megáll (`bp2Live` üres),
és a beküldött eredmény a nyitott meccsek ELŐTT, lenyitható panelben (alapból zárva,
a fejléc a számot mutatja, lenyitva a pontszám-sor látszik).

## Beer Pong 2.0 host: beküldött eredmények FELÜL + KÖZÖS óra host↔observer (v10.390)
Három host-oldali kérés/hiba:
- **A beküldött (jóváhagyásra váró) eredmények a HOSTON is FELÜL** — a
  jóváhagyó kártyák a `renderMatchCard`-ból kiemelve **`renderSubmissions()`**-be
  kerültek, és a fő render a meccs-kártya **ELŐTT** hívja őket. (A szűrő
  változatlan: minden függő meccs beküldése elfogadható, id-alapú koordináta.)
- **⚠️ KÖZÖS óra: a host fő kártyájának időzítője a `bp2Live`-ból megy** (nem a
  régi helyi `timerSecs`). A „▶ Start" `hostStartMatch(currentMatch)`-ot hív (a
  szobába ír), és ha a meccs élő (bárki indította), a fő kártya a
  `BeerPong2MatchClock`-ot rajzolja. Így a host és az observer UGYANAZT indítja
  és látja — eddig a host helyi órája nem szinkronizált. A régi `timerSecs`/
  `startTimer`/`stopTimer`/`timerRunning` a kártyán már nem használt (a
  `resetTimer` az advance-ekben marad — 0-ra állít, ártalmatlan).
- **Beküldött meccs nem indítható újra** — a `renderMatchLiveCtl` a `submitMap`-et
  is nézi: beküldött meccsnél „⏳ beküldve" jelzőt ad ▶ helyett, és a fő kártya
  Start-ja `disabled`, ha a mutató meccs be van küldve. Eddig observer-beküldés
  után a host mégis el tudta indítani.

Amit NEM old meg: a játék KÖZBENI (be nem küldött) pohárszám nem szinkronizál a
host és az observer közt — mindkettő helyben számol, a hiteles eredmény a
beküldéssel/jóváhagyással kerül a `bp2State`-be (ez szándékos, a `bpEntries`/
`cups1/cups2` eszközönként helyi).

Teszt: `node tests/beerpong2_hostsync_test.js` — host + observer egy szobán:
a host Start a `bp2Live`-ba ír (observer is látja), az observer indítása a host
fő kijelzőjén órát mutat, a beküldött eredmény a meccs-kártya FÖLÖTT van, és a
beküldött meccs Start-ja letiltva.

## Beer Pong 2.0: beküldött eredmény módosítható + host-panel lenyitható (v10.391)
Két kérés:
- **Observer: egy már beküldött (jóváhagyásra váró) eredmény MÓDOSÍTHATÓ** — a
  beküldött-panel során „✏️ Módosítás" gomb; a `startEdit` a léptetőt a beküldött
  értékkel tölti (`bpEntries`), és a meccset `editKeys`-be teszi → visszakerül a
  NYITOTT (szerkeszthető) kártyák közé (sárga kerettel, „Módosítás beküldése"
  felirattal). Az újra-beküldés felülírja a `bp2Submit[mkId]`-t, amit a host
  `subscribeRoom`-mal olvas → a host jóváhagyó kártyája az ÚJ eredményt mutatja.
  A `_submitted`/`_open` szűrő az `editKeys`-t is nézi; a `_activeKey`-effekt a
  `bpEntries` mellett az `editKeys`-t is nulázza új aktív-halmaznál.
- **Host: a beküldött-panel LENYITHATÓ** (`subHostExp`, alapból NYITVA — a host
  fő dolga a jóváhagyás, ezért ne legyen egy tap a gombok előtt; de becsukható,
  a fejléc a darabszámot mutatja). ⚠️ A lenyitható fejléc `cursor:pointer`; a
  külső panel-div NEM kattintható — teszt/kattintás a fejlécet célozza.

Teszt: `beerpong2_observer_test.js` (4. blokk: módosítás → a store bp2Submit
megváltozik → a rejtett host is az új eredményt mutatja) és
`beerpong2_hostsync_test.js` (E. blokk: a host panel becsukható, becsukva az
Elfogadom gomb eltűnik, a fejléc marad).

## Beer Pong 2.0 observer: nagy-kijelzős layout + nincs „Aktuális meccs" (v10.392)
Tulajdonosi kérés a nagy kijelzős observer-nézetre:
- **Nincs „⚡ Aktuális meccs" kártya** — a játszható-meccsek rács már mutatja a
  meccseket és az indítást, a külön aktuális-meccs kártya redundáns volt. (Csak a
  2.0 `BeerPong2ObserverView`-ból tűnt el; a régi `BeerPongObserverView` érintetlen.)
- **A beküldött-panel TELJES SZÉLESSÉG**, a két oszlop FÖLÖTT (kikerült a bal
  oszlopból a flex-row konténer elé).
- **Az „📋 Eredmények" a JOBB oszlopba** került (a „🍺 Pohár összesítő" mellé);
  eddig a bal oszlopban, a meccsek közt volt.
- **Nagy kijelzőn a standings (ágrajz / csoport-állás) a meccs-rács FÖLÖTT** — CSS
  `order`-rel: a standings-blokkokat `order: isWide ? 2 : 5`, a meccs-rácsot
  `order: isWide ? 5 : 1` wrapper fogja. Így nagy kijelzőn standings→meccsek, de
  **mobilon marad meccsek→standings** (a néző gyorsan tud eredményt küldeni).

⚠️ A `BeerPongObserverView` (régi) és a `BeerPong2ObserverView` (2.0) MINDKETTŐ
tartalmazza a `flexDirection: isWide ? 'row'` konténert, a `{/* Match results */}`
és a `{/* Right column: Drinks leaderboard */}` markert — a szerkesztést a 2.0
függvény kezdetéhez (`function BeerPong2ObserverView`) kell scope-olni, különben a
RÉGI observerbe kerül a módosítás (a `beerpong2_observer_test` némán bukik, mert a
2.0 nézetből eltűnik a panel).

Teszt: `beerpong2_observer_test.js` 0. blokk — nagy (1300 px) kijelzőn: nincs
„Aktuális meccs", az „Eredmények" a rács jobbján (jobb oszlop), és a standings a
meccs-rács fölött (a fogódzók LEVÉL-elemekre szűrnek — a teljes-szélességű ős
elrontaná a pozíció-mérést).

## Beer Pong 2.0: csoportok egymás mellett + szélesebb sáv + host ▶-redundancia (v10.393)
Három apró kérés:
- **Host: a csoport-állás kártyából KIKERÜLT a ▶ indító** (a v10.387-es
  `renderGroupOverview` pending-meccs strip) — redundáns volt, mert a meccsek a
  match-listából (A/B tabos) úgyis indíthatók. A strip MINDKÉT `renderGroupOverview`
  másolatból törölve (a régi `beerpong`-ban úgyis csak `null`-t renderelt a guard
  miatt). A match-lista ▶-jei (`renderRRMatchList`, két lépcsős csoport-lista) MARADNAK.
- **Observer: a csoport-állások EGYMÁS MELLETT** — a „🔵 Csoportkör" blokk
  `tsGroupsArr.map`-je `display:grid` `repeat(auto-fit, minmax(260px,1fr))`
  wrapperbe került (nagy kijelzőn több oszlop, mobilon egy). A per-csoport
  `marginBottom` nagy kijelzőn 0 (a grid `gap` tartja a rést).
- **Observer: szélesebb jobb sáv** — a jobb oszlop `200px` → `264px` (a régi túl
  keskeny volt a Pohár összesítőnek/Eredményeknek).

⚠️ Mindkét observer-változás CSAK a `BeerPong2ObserverView`-ban (a `flex … 200px`
és a `🔵 Csoportkör` marker a régiben is megvan — line-scope a 2.0 függvényhez).

Teszt: `node tests/beerpong2_grouplayout_test.js` — grp_rr 2 csoport, nagy kijelző:
a két csoport-fejléc egy sorban / eltérő oszlopban, a jobb sáv > 240px, és a host
csoport-állás kártyáján nincs ▶ gomb.

## ⚠️ Beer Pong 2.0: POZÍCIÓ-alapú meccs-kulcs — a többszörös leg bugja (v10.394)
Bejelentés: „ha egy csoportban 3× játszanak egymással, 1 meccshez 2× írunk
eredményt, és a beküldés elfogadása után nem tűnik el a meccs."

**Gyökér-ok:** a meccs-kulcs a csupasz `p1id__p2id` volt. Ha egy páros TÖBBSZÖR
játszik (rrLegs>1), mind a leg UGYANARRA a kulcsra esett → a `bp2Submit`/`bp2Live`
ütközött, a host `findIndex(... p1.id===sub.p1id ...)` az ELSŐ függő azonos-páros
meccset zárta (nem a beküldöttet), és a beküldés kulcsa nem tűnt el.

**Javítás: POZÍCIÓ-alapú kulcs** (`_mk`), amit host és observer UGYANÚGY számol a
közös `bp2State`-ből:
- SE (és grp_ döntő SE): `se#<kör>#<matchIdx>`
- RR (és grp_ döntő RR): `rr#<idx>`
- csoportkör: `g#<gi>#<mi>`
- bronz: `bronze`

Az observer a `_activeMatches`-ben minden meccsre ráteszi az `_mk`-t (index-alapú
map + filter), és `bp2Submit[_mk] = { mk, ... }`-t ír. A host `acceptSub` és a
beküldés-szűrő a kulcsot PARSE-olja (`key.split('#')`) és a PONTOS pozíción lévő
meccset zárja/mutatja — nem páros-egyezéssel. A `hostStartMatch`, `renderMatchLiveCtl`
és a fő-kártya időzítője is a `currentMatchKey`-t / átadott kulcsot használja.

⚠️ **A tesztek is POZÍCIÓ-alapú kulccsal küldenek be** (`mk` mező), mint a valós
observer — a `p1id__p2id` kulcs elavult. A `parallel`/`tables`/`hostsync` teszt
`submitAll`-ja `map[s.mk]`-t ír.

Teszt: `node tests/beerpong2_multileg_test.js` — 1 csoport / 3 fő / rrLegs:3 → 9
meccs, egy páros 3× (KÜLÖNBÖZŐ mk). Egy konkrét leg beküldése+elfogadása CSAK azt
zárja le (a többi függő marad), és a beküldés eltűnik.

### Layout-finomítás (v10.394)
- **Observer oszlop-arány 6:2** (a fix 264px helyett flex `6 1 0` / `2 1 0`,
  `minWidth:240`) — nagy kijelzőn a jobb sáv arányosan nő.
- **Csoportok közti elválasztás** — a második+ csoport-oszlop `borderLeft`+`paddingLeft`.
- **Beküldött-panel `marginBottom:12`** — nem ér hozzá az alatta lévő kártyához.
## ⚠️ Beer Pong 2.0: ÉLŐ pohárszám-szinkron host ↔ observer (v10.395)
Bejelentés: „host oldalon elindítok egy meccset, a számláló mindkét helyen fut,
DE amit a host beír, azt az observer nem látja — és fordítva."

**A csatorna: a KÖZÖS `bp2Live[mkId]` `c1`/`c2` mezője.** Elindított meccsnél a
pohárszám többé nem eszköz-helyi (`cups1/cups2`, ill. observer `bpEntries`), hanem
a szoba `bp2Live`-bejegyzésében ül — így mindkét fél UGYANAZT írja és látja.

**⚠️ A hiba a WRITE-BACK visszhang volt.** Az első verzióban a host egy *effekttel*
tükrözte a `bp2Live`-ot a saját `cups1/cups2`-jébe, MAJD egy másik effekt a
`cups1/cups2`-t VISSZAírta a `bp2Live`-ba. Két íróval (host + observer, ugyanaz a
meccs — 2 fős döntőnél ez MINDIG így van) a kettő felülcsapta egymást: a
beírt szám 0-ra ugrott, a teszt flakyzett. A javítás **megszünteti a write-back
effektet**: a host pohár-állítása KÖZVETLEN (`hostSetCup`), nem effekt — élő
meccsnél rögtön a `bp2Live`-ba ír (a helyi `cups` optimistán frissül), és
CSAK a másik fél írásának OLVASÁSA maradt effekt (adopt). Így egyik oldal sem ír
`bp2Live`-ot egy `bp2Live`-változás HATÁSÁRA — csak felhasználói akcióra, tehát
nincs visszacsatolás.

Három dolog, amit könnyű elrontani:
- **Beküldött meccsre EGYIK fél sem ír élő pohárt** (`submitMap[key]` őr a host
  adopt-effektjében): a meccs a jóváhagyásig BEFAGY, különben a host tovább
  írná a `bp2Live`-ot, amit a beküldés épp töröl — és a bejegyzés visszaéledne.
- **Az observer `_setEntry` a friss állapotból halmoz** (`setBpEntries(prev=>…)`,
  a `cur`-t a `prev`-ből, NEM a render-closure-ből): két gyors kattintás
  különben ugyanabból a stale értékből indul, nem lép kettőt. Ez bukatta a
  beküldött-eredmény MÓDOSÍTÁSÁT (a `submitMatch` tie-őre — `e.a===e.b` — némán
  visszafordult, mert a +2 valójában +1 maradt).
- **Az élő meccs pohara `_entryOf`-ból jön** (`_liveCups(mkId) || bpEntries`),
  nem a helyi `bpEntries`-ből: elindítás után a közös érték a hiteles.

Teszt: `node tests/beerpong2_livecups_test.js` — host + observer egy szobán,
2 fős döntő: a host +3-a a közös `bp2Live.c1`-be kerül és az observer LÁTJA,
az observer +2-je a `bp2Live.c2`-be és a host LÁTJA. Háromszor lefuttatva stabil
(a write-back visszhang előtt flaky volt). A `beerpong2_observer_test` 4. blokkja
(beküldött eredmény módosítása) a friss-állapot-halmozást őrzi.

## Beer Pong 2.0: observer-oldali DÖNTETLEN (v10.396)
Bejelentés: „Observer képernyőről Döntetlen-t nem lehet megadni. Legyen ugy hogy
az időzítő indítása után lesz aktív a gomb, hogy utána döntetlent meg lehessen adni."

Az observer beküldő gombja eddig `disabled={e.a===e.b}` volt — egyenlő pohárnál
(döntetlen) SOHA nem lehetett beküldeni. Mostantól:
- **Döntetlen CSAK körmérkőzős pozíción** (`_mk` `rr#`/`g#` — RR torna, csoportkör,
  `grp_*_rr` döntő). SE / SE-döntő / bronz **nem enged** döntetlent (ahol a host
  `canConfirm`-ja is winner-t követel).
- **ÉS csak ELINDÍTOTT meccsnél** (`bp2Live` bejegyzés van): egy le sem játszott
  0–0 döntetlen értelmetlen. A kapu: `canDraw = drawsOK && !!live`. Így a felhasználó
  útja: ▶ Indítás → játék → egyenlő állás → a gomb „Döntetlen beküldése" lesz.
- **Időzítő nélkül** (`matchMinutes:0`) nincs indítás-gomb, tehát observerről nincs
  döntetlen — ott a **host** rögzíti (a saját megerősítő gombja RR/csoportban
  `canConfirm=true`-val döntetlent is enged). Ez tudatos: a felirat 0–0-nál marad a
  régi „Állítsd be az eredményt", nincs zavaró óra-hint.

A host `renderSubmissions` accept-gombja eddig `disabled={draw}` volt (minden
döntetlent tiltott). Mostantól csak **SE/bronz** pozíción tilt (`blockDraw = draw &&
!/^(rr|g)#/`); RR/csoport pozíción a gomb „**Döntetlen rögzítése**", és az `acceptSub`
a meglévő `handleRRConfirm`/`handleGroupConfirm`-en át rögzíti (azok `isDraw = aCups
=== bCups`-ból már kezelik a döntetlent — `draw:true`). A `submitMatch` tie-őre
(`e.a===e.b` early-return) ugyanezt a `drawsOK && isLive` feltételt kapta.

⚠️ A `beerpong2_parallel_test` `matchMinutes:5`-tel fut: a fogódzó a fresh 0–0
csoport-meccs feliratát (`Állítsd be az eredményt`) számolja — ha a felirat
draw-hintre váltana indítás előtt, a teszt elveszti a kártyákat.

Teszt: `node tests/beerpong2_draw_test.js` — RR: indítás előtt a döntetlen tiltott,
indítás után „Döntetlen beküldése" aktív, beküldve p1===p2, a host „Döntetlen
rögzítése" gombja elfogadja → a meccs `draw:true`-val zárul; SE kontroll: indítás
után is tiltott (SE-ben nincs döntetlen).

## Beer Pong 2.0: 3. helyért a Csoport → Kieséses formátumban is (v10.397)
Bejelentés: „3. helyért opció nincs még." A bronz-meccs eddig CSAK tiszta SE-nél
élt (`THIRD_PLACE = … && TOURNAMENT === 'se'`), és a wizard kapcsoló is csak ott
jelent meg (`is2 && tournament === 'se'`). A **`grp_rr_se` (Csoport → Kieséses)**
döntője viszont szintén kieséses ág — ott is értelmes a 3. helyért.

Három egysoros változás, minden más gépezet már formátum-független volt:
- **Motor:** `THIRD_PLACE = (bpCfg.thirdPlace ?? true) && (TOURNAMENT === 'se' ||
  TOURNAMENT === 'grp_rr_se')`.
- **`finishSE` bronz-kapu:** `if (THIRD_PLACE && !bronzeStartedRef.current)` — a
  korábbi külön `TOURNAMENT === 'se'` szűrés kimaradt (a `THIRD_PLACE` már
  magában foglalja a kieséses-ágú formátumot, és a `finishSE` csak SE-ágon fut).
- **Wizard kapcsoló:** `is2 && (tournament === 'se' || tournament === 'grp_rr_se')`.

Ami MÁR jó volt (nem kellett hozzányúlni): `bronzeActive`, `computeRanking`,
`semifinalLosersFrom`, a `bp2State` sync (`bronze` + `thirdPlace`) — egyik sincs
`TOURNAMENT === 'se'`-hez kötve, mind a `seRounds`/`bronzeMatch` alapján dolgozik,
amit a grp_rr_se döntő SE-ága ugyanúgy tölt.

⚠️ A `grp_rr_se` döntőben csak akkor van bronz, ha a döntő SE-ága legalább 4-fős
(van elődöntő) — 2 továbbjutónál nincs elődöntő-vesztes, `semifinalLosersFrom`
< 2 elemet ad, és a `finishSE` simán bajnokot hirdet (a `semis.length === 2` őr).

Teszt: `node tests/beerpong2_grp_bronze_test.js` — grp_rr_se, 2 csoport × 2,
groupAdvance:2 (mind a 4 továbbjut), thirdPlace:true: csoportkör → SE döntő 2
elődöntővel → a döntő UTÁN nincs azonnal bajnok, a bronz indul a 2 elődöntő-
vesztessel → a bronz lezárása bajnokot + 🥇🥈🥉 rangsort ad. A pozíció-alapú
`mk` kulcsokkal küld be (g#/se#/bronze), mint a valós observer.

## Esemény RSVP: Egyedi (vendég) jelentkező (v10.398)
Kérés: a DNR eseményre jelentkezésnél legyen olyan is, aki NINCS a mentett
profilok között — egy „Egyedi" opció, névbeírással és default avatarral, és
CSAK az adott esemény listáján szerepeljen (nem lesz mentett profil).

**Miért illik jól:** az RSVP a háttérben már eddig is NÉVHEZ kötött
(`rsvp[<név>] = 'yes'/'maybe'/'no'`), nem profilhoz — a „Ki vagy?" rács csak egy
belépő a profilokhoz. A vendég így egy újabb `rsvp` kulcs, séma-változás nélkül.
A jelentkező-lista `profiles.find(...name===name)` fallbackje amúgy is
kecsesen rajzol ismeretlen nevet: **szürke kör + kezdőbetű** = a „default avatar".

Három döntés (a tulajdonossal átbeszélve), és ahogy megvalósult:
1. **Foglalt név TILTVA** — a `submitGuest` a beírt nevet a mentett profilok ÉS a
   már jelentkezettek (`getDetail().rsvp` kulcsai) ellen ellenőrzi, kis/nagybetű-
   érzéketlenül; ütközésnél „Ez a név már foglalt". ⚠️ Ez a kulcs-ütközés (a
   NÉV a kulcs) miatt kell: egy vendég „Sere" különben FELÜLÍRNÁ a valódi Sere
   válaszát.
2. **Törlés/módosítás a LISTÁRÓL** — a vendég nincs a „Ki vagy?" rácsban, ezért a
   jelentkező-lista sorai lettek interaktívak (a sor mostantól `<button>`):
   koppintás = a válasz módosítása (a státusz-lépésre visz `{name, guest:true}`-val),
   hosszú nyomás (600 ms) = törlés (`clearRsvpByName`). Ez a profiloknak is
   működik, egységesen.
3. **Default avatar** — a lista meglévő kezdőbetűs szürke köre (nincs külön 👤).

Felépítés: az „Egyedi" csempe a `profiles.map` UTÁN a rácsban (szaggatott keret,
`＋`); egy új `rsvpStep === 'custom'` név-beíró lépés (Enter is beküld); a
`submitGuest` a MEGLÉVŐ státusz-lépésre (`'status'`) ad át egy `{name, guest:true}`
pszeudo-profilt, tehát a `saveRsvp` (`rsvp.<név> = status`) és a státusz-lépés
avatarja (`rsvpProfile?.color||'#888'` + kezdőbetű) változatlanul jó. A vendég
SEHOL nem lesz mentett profil (a flow nem hív profil-mentést).

Közös helper: `clearRsvpByName(name)` (a who-rács inline `_clearRsvp`-je is erre
hív) — egy helyen a törlés-logika.

Teszt: `node tests/event_guest_rsvp_test.js` — `EventLogScreen` mountolva, seedelt
`events` szoba + 2 mentett profil: az Egyedi csempe megvan, foglalt névre („Sere")
hiba és nem lép tovább, szabad névvel („Béla") a vendég beküld (`rsvp.Béla='yes'`,
szürke+B avatar a listán), a listáról koppintva módosít (yes→no), hosszú nyomással
töröl.

## ⚠️ Esemény RSVP: a long-press timer REF-ben, nem a .map() `let`-jében (v10.399)
Bejelentés (másik szálon megtalálva): a jelentkező-listán egy **rövid koppintás
is törölhette** a jelentkezést.

**Gyökér-ok:** a hosszú-nyomás (`_lpTimer`/`_lpFired`) a `.map()` callback **lokális
`let`-jében** ült (v10.398). Minden render új closure-t ad ezeknek. A lista sűrűn
re-renderelődik (Firestore-snapshot: az esemény-doksi / rsvp bármely változása). Ha a
nyomás közben re-render jött: `mousedown` a RÉGI closure-ben fegyverezte élesre a
600 ms-os timert, a `mouseup` viszont már az ÚJ closure `_lpTimer`-ét (`null`) törölte
→ az eredeti timer lefutott → `clearRsvpByName` → **koppintásra is törlődött a
jelentkezés**.

**Javítás:** a timer és a „fired" jelző a **KÖZÖS `lpRef = React.useRef({timer,fired})`**-ben
ül (komponens-szint), ami túléli a re-rendert; egyszerre úgyis egy nyomás van, tehát egy
ref elég. Mindkét long-press hely átállt: a jelentkező-**lista** sorai ÉS a „Ki vagy?"
**rács** profil-csempéi (utóbbiban a régi lokális-`let` minta is ott lapult).

**Mellék-javítás (offline cache):** a `saveRsvp` `.catch()` ága és a `clearRsvpByName`
mindkét ága mostantól **`evSave(next)`-et is hív** — enélkül hálózati hiba / offline
után az app-újraindítás visszahozta a törölt (vagy elvesztette a mentett) választ,
mert csak a `setEvents` futott, a localStorage-cache nem frissült.

Teszt: `node tests/event_guest_rsvp_test.js` **4b. blokk** — `mousedown` → *re-render
kikényszerítése* (írás az esemény-doksiba) → `mouseup` a 600 ms-os küszöb ELŐTT →
700 ms várakozás: a jelentkezésnek MEG KELL maradnia. ⚠️ Ellenőrizve: a hibás (lokális
`let`) verzión a 4b elbukik (`{}` — a koppintás törölt), a javított verzión zöld.

## DNR Bingó: 3. mód — „DNR a tortán" (v10.400)
Főzős-vendéglátós sorozat: 2 fős csapatok, alkalmanként 1 házigazda + 2 vendégcsapat
(6 fő). A 4 vendég 5 kategóriában (🍴 Ételek, 💡 Kreativitás, 🏠 Vendéglátás,
🎉 Élmény, ⭐ Összhatás) 1–10 ponttal értékel → alkalmanként max. **200** pont; a
ranglista a házigazda-csapatok összpontja (mindig 4 vendég pontoz, így az összeg fair).

**A meglévő Tipp-vázra épül, nem új app:** `config/bingoConfig.mode === 'torta'`, a
`BingoScreen` harmadik ága, az `AdminBingo` harmadik módgombja (`⚽ Bingó · 🎯 Tipp ·
🍽️ Tortán`). Közös marad: a „Ki vagy?" profilválasztó, a `boh_bingo_who`, és az
**e-mailes kódvédelem** (`tippRequireCode`/`tippMailUrl`/`config/tippAuth` — ugyanaz
a kapcsoló mindkét módban). A kód-kártya ezért kiemelve **`renderGate(mit)`**, az admin
kapcsoló **`renderCodeGateAdmin(on, off)`** — sima függvényhívás, nem JSX-komponens
(v10.335).

Adat:
- `bingoConfig.tortaTeams = [{ id, name, members:[pid,pid] }]` — egy profil csak egy
  csapatban lehet (az admin választó kiszűri a foglaltat); **név nélküli csapat
  mentéskor a tagok nevéből kap nevet** („Luca & Béla"), tag nélküli kiesik.
- `bingoConfig.tortaEvenings = [{ id, date, hostId, guestIds:[tid,tid], locked }]` — az
  admin KÉZZEL viszi fel (nincs automata sorsolás — tulajdonosi döntés). Mentéskor a
  törölt csapatra mutató host/vendég kiesik, a vendég ≠ házigazda.
- `config/tortaScores = { [alkalomId]: { [profilId]: { etel, kreativ, vendeg, elmeny,
  ossz, at } } }` — **beágyazott `set`+`merge`**, nem dotted path (v10.323).

Szabályok, amiket könnyű elrontani:
- **A házigazda a saját estéjét NEM pontozza** — a pontozó kártyát csak a
  `tortaGuestIds(ev, teams)` (a 2 vendégcsapat tagjai) kapja; a `writeTortaRating`
  is ellenőrzi.
- **Az összeg a JOGOSULT vendégek pontjából** számol (`tortaEveningTotal`) — egy
  közben áthelyezett/törölt vendég régi pontja nem torzít.
- **Élőben látszik** (tulajdonosi döntés): a félkész értékelés is beszámít, a kártya
  „k/4 értékelt"-et mutat. Lezárt alkalomnál (`locked`) a gombok tiltva.
- Ugyanarra az értékre koppintva az érték **törlődik** (visszavonás).
- ⚠️ A Firestore-szabályok nincsenek a repóban: a `config/tortaScores` írásának ugyanúgy
  engedélyezettnek kell lennie, mint a `config/tippAnswers`-nek.

Teszt: `node tests/torta_test.js` — vendég-pontozás a store-ba, visszavonás, élő
ranglista (két vendég összege), a házigazda nem pontozhat, lezárás, kódvédelem, a Tipp
mód közös gate-je (regresszió) és az admin mentése (auto-név, kieső csapat/vendég).

### Logó (v10.401)
`assets/dnr_torta_logo.png` (`TORTA_LOGO`) — 512×512, átlátszó háttérrel. A kapott
1254 px-es webp-ből vágva és palettásra tömörítve (250 → 38 KB, szemre azonos). Három
helyen jelenik meg, csak Tortán módban: a „Ki vagy?" képernyőn (132 px), a pontozó nézet
tetején (96 px), és a főképernyő gombján az emoji helyett (40 px). A főképernyő-gomb
Tortán módban **a logó színeit viszi** (sötétkék gradiens, arany alsó él), nem a
Bingó/Tipp zöldjét. A PWA-ikon (`dnr_bingo_icon.png`, manifest) szándékosan NEM
változik — az a DNR Bingó app ikonja, módtól függetlenül.

### A Tortán mód a főképernyőn és a beállításokban (v10.402)
Két bejelentett hiba: (1) Tortán módban a „DNR appok" lapon és az admin „Melyik app
látszódjon" listán még a **DNR Bingó ikonja és neve** állt; (2) a Bingó app
kikapcsolása a beállításokban (`homeConfig.dnrApps.bingo = false`) csak a lap sorát
rejtette el — a **főképernyő nagy gombja maradt**, mert az csak a `bingoOn`-t
(`bingoConfig.enabled`) nézte.

- A főképernyő gombja mostantól `bingoOn && dnrAppEnabled(homeCfg, 'bingo')`.
- **`dnrAppView(app, bingoCfg)`** — a Bingó bejegyzés MEGJELENÍTETT alakja: Tortán
  módban `TORTA_LOGO` + `tortaTitle`. A `DNR_APPS` maga statikus marad; a lap ÉS az
  admin lista a `dnrAppView`-n át rajzol (a főképernyő gombja eddig is mód-függő volt).
- **`useBingoCfg()`** — közös `config/bingoConfig` figyelő (HomeScreen, AdminHomeToggles).
- **A nyitóképernyő és a „Főképernyőhöz adás" ikonja** a config ELŐTT fut, ezért a mód
  `localStorage`-ba kerül (`boh_bingo_mode`, `boh_torta_title` — `bohRememberBingoMode`,
  a `useBingoCfg` és a `BingoScreen` is írja). A `?screen=bingo` splash és az
  `apple-touch-icon` ebből dönt — tehát **az első megnyitás után** lesz torta.
  ⚠️ A `manifest-bingo.json` ikonja statikus, és egy **már telepített** PWA ikonját
  semmi nem cseréli: azt újra kell a főképernyőre tenni.

Teszt: `node tests/torta_home_test.js`. (A `dnr_button_test` 5 helyett 6 DNR
játékot vár — a Beer Pong 2.0 óta tartósan piros volt.)

### „Ki vagy?" Tortán módban: csak a csapattagok (v10.403)
Tortán módban a választó (`pickProfiles`) CSAK a `tortaTeams`-be felvett profilokat
mutatja — a többiek se nem pontoznak, se nem házigazdák. Egy korábban elmentett, de
csapaton kívüli `who` (`boh_bingo_who`) is visszakerül a választóra (`showPicker`);
ez csak akkor él, ha a csapatok ÉS a profilok már betöltődtek, különben betöltés
közben mindenkit kidobna. Csapat nélkül a választó az admin-teendőt írja ki. Bingó és
Tipp módban változatlanul minden profil választható.
Teszt: `torta_test.js` 8b. blokk (kontrollal: Tipp módban mind a 7 profil).

## DNR a tortán: animált SORSOLÁS, zsákutca nélkül (v10.404)
Egy húzás = egy alkalom: **1 házigazda + pontosan 2 vendégpáros**. Egy szezon egy kör:
mindenki **egyszer** házigazda, és csapatonként **max. 2** vendégség.

**⚠️ A keret PONTOSAN kifogy, ezért a vak húzás elakad.** N csapat → N este × 2 =
2N vendéghely, és N × 2 = 2N vendégjegy, tehát mindenki PONTOSAN 2-szer vendég. A
véletlen „húzz a maradékból" módszer az utolsó estére gyakran csak a házigazda SAJÁT
jegyét hagyja meg → 1 vendég. Mérve: 5 csapatnál a vak húzás a szezonok **~46%-ában**
akad el (`torta_draw_test` 1b — ez a kontroll, enélkül az 1. blokk akkor is zöld lenne,
ha a feladat eleve nem tudna elakadni).

**A megoldás: `tortaFeasible(hosts, cap)`** — maximális folyam (forrás → hátralévő
házigazda [2] → vendég [1, ha nem önmaga] → nyelő [maradék keret]). A `tortaDrawPick`
a házigazdát szabadon húzza (a hátralévők úgyis mind sorra kerülnek), a vendégpárt
viszont CSAK azok közül, amelyek után a maradék még kiosztható. Ha már a felvett
alkalmak zsákutcát okoztak, a `tortaDrawBlocker` „Zsákutca" hibát ad — 1 vendéget soha.

**Felület:**
- „🎲 Sorsolás" kártya a Tortán képernyőn → **admin PIN** (ugyanaz a `config/adminPin`
  és `boh_admin_ok`, mint az Admin felületen; a telefon megjegyzi) → panel a csapatok
  állásával (🏠 volt-e házigazda, 🍽️ n/2 vendégség).
- **Próba húzás**: csak az adott telefonon, NEM ír semmit.
- **Éles sorsolás**: az eredmény AZONNAL eldől és a `config/tortaDraw`-ba kerül
  (`{ id, hostId, guestIds, hostPool, guestPool, startedAt, status:'pending' }`) —
  minden telefon ugyanazt animálja. Az animáció csak lejátssza; a tárcsa sorrendje és a
  keverés a `draw.id`-ből seedelt (`tortaSeeded`), így mindenhol ugyanaz a mozdulat.
- **Az „Elfogadom"** új alkalmat fűz a `bingoConfig.tortaEvenings` végére (`date:''`
  → „Időpont később", az admin utána állítja be), a draw → `accepted`. Előtte ÚJRA
  ellenőriz: ha közben kézzel változtak az alkalmak, „elavult" hibát ad.
  **„Újrasorsolás"** = új húzás új azonosítóval.

Amit könnyű elrontani:
- **Ki lássa az animációt?** Az ELSŐ pillanatképben érkező függő húzást NEM animáljuk
  (`drawInitRef`) — az már megtörtént, a később nyitó rögtön az eredményt kapja. Csak a
  menet közben beérkező húzás animál. Ez óra-eltérés-független (nem `startedAt`-ot
  hasonlít a helyi órához).
- **A kártyán NINCS csapatnév** (tulajdonosi kérés) — `TortaPairCard` a két tag nevét és
  avatarját mutatja.
- **`TortaDrawShow` / `TortaPairCard` / `TortaAv` modul-szintű** (v10.335 — a törzsben
  minden render újramountolná az animációt).
- ⚠️ A Firestore-szabályoknak a `config/tortaDraw` írását is engedniük kell.
- ⚠️ Az `AdminBingo` a saját szerkesztő-állapotából menti a `tortaEvenings`-t: ha az admin
  felület nyitva volt a sorsolás elfogadásakor, egy ottani mentés felülírhatja — sorsolás
  után az admin lapot újra kell nyitni.

Teszt: `node tests/torta_draw_test.js` — 3…8 csapattal 400-400 teljes szezon (mind
szabályos), a vak húzás kontrollja, kézzel elrontott állás, PIN, próba (nem ment), éles
sorsolás + elfogadás (az animáció PONTOSAN a mentett húzást mutatja), késői megnyitás
animáció nélkül, újrasorsolás, zsákutca a panelen.

### Admin → Bingó: a „Megjelenítés a főképernyőn" AZONNAL ment (v10.405)
Bejelentés: „az admin felületről nem lehet kinyomni a Bingót". Két ok:
- **A kapcsoló csak `markDirty`-t hívott** — a lap alji „Mentés" nélkül semmi nem ment
  ki, miközben a Beállítások kapcsolói (`AdminHomeToggles`) azonnal írnak. Most a
  kapcsoló maga ír: `set({ enabled }, { merge:true })` — CSAK ezt a mezőt, a többi félkész
  szerkesztés nem megy ki vele. Hibánál visszabillen és kiírja az okot.
- **⚠️ A `setBingoConfig` elnyelte a hibát** (`.catch(console.warn)`), így a `persist`
  `.then`-je hibás írásnál is lefutott: „Mentve ✓" állt, a Firestore-ban pedig semmi.
  Most továbbdobja, és a lap „Nem sikerült menteni (kód)"-ot ír.

Két különböző kapcsoló rejti a főképernyő gombját, és BÁRMELYIK elég (v10.402 óta):
`bingoConfig.enabled` (Admin → Bingó) és `homeConfig.dnrApps.bingo` (Admin → Rendszer →
Beállítások → Melyik app látszódjon).

Teszt: `torta_home_test.js` 7–8. blokk (Mentés nélkül is eltűnik; elutasított írásnál
hibaüzenet, nem „Mentve").

### Sorsolás: lassú, weben nagy, 2/3–1/3, és MINDIG PIN (v10.406)
- **Lassú (~22 mp)** — a tárcsa 8,5 mp-ig pörög (`TORTA_REEL_MS`), a házigazda 2,6 mp-ig
  kimerevítve, 10 keverés, a két vendég 2,8 mp különbséggel fordul fel, és mindkettő
  előtt 1,1 mp-ig felizzik (`hot`). Az idővonal egy helyen: `tortaDrawTimeline()`.
- **Weben (≥ `TORTA_WIDE_MIN` = 860 px) 2/3–1/3**: balra a sorsolás, jobbra a „📜
  KISORSOLT ESTÉK" (`history` = a `tortaEvenings` hozzáfűzési sorrendben; a show végén a
  mostani húzás „ÚJ"/„PRÓBA" címkével a lista tetejére kerül). Mobilon a lista a sorsolás
  ALATT áll.
- **⚠️ A nagyítás (`k`) a szélességhez ÉS a magassághoz is igazodik**, és weben a
  házigazda meg a vendégek EGYMÁS MELLETT állnak. Egymás alatt, csak szélességre
  skálázva egy 900 px magas képernyőn a vendégkártyák lelógtak. A vendég-blokk helye
  az elejétől fenn van tartva (`visibility:hidden`), különben a házigazda oldalra ugrana.
- **⚠️ A PIN-t MINDEN panelnyitáskor kéri.** Korábban az Admin felület eltárolt
  feloldását (`boh_admin_ok`) is elfogadta — azon a telefonon soha nem kért jelszót. Az
  `adminOk` most csak a munkamenetre él. Beállított admin PIN nélkül NEM lehet sorsolni.
  Egy újratöltés után a függő húzás a panelből (PIN után) fogadható el.

Teszt: `torta_draw_test.js` — a lassúság mérve (tárcsa > 7 mp, egész > 18 mp), a PIN a
`boh_admin_ok` ellenére is, PIN nélkül tiltás, és weben az arány (2/3 ± 3%), az oldalsáv
sorai, a nagyítás, és hogy a vendég-blokk kifér.

### Sorsolás: egymás utáni húzások, elvetés, visszavonás (v10.407)
- **Nem kell kilépni.** Az „Elfogadom" után a show NYITVA marad (`keepOpenId`), a
  „🎲 Következő sorsolás" ugyanitt indítja a következőt; az oldalsávon az épp elfogadott
  este „ELFOGADVA" jelölést kap. A többi telefonon az elfogadott show bezárul, és a
  következő függő húzás megint animál náluk.
- **Próbaszezon.** A „Következő próba" a már kihúzott PRÓBA-estékre (`practiceHist`) építve
  húz tovább — a zsákutca-szabály ezekre is él, tehát egy teljes szezon végigpróbálható.
  Semmi nem mentődik; bezáráskor elvész. A végén „🏁 … minden estéje kisorsolva".
- **Véletlen éles húzás:**
  - függő → **„Elvetés"** (a show alján és a panelben): `status:'discarded'`, nem lesz
    belőle este;
  - már elfogadott → a panelben **„Visszavonás"** az UTOLSÓ elfogadott sorsolásra
    (törli az estét, `status:'undone'`) — DE csak ha még senki nem pontozott rá; ha
    igen, az Admin → Bingó → Alkalmak alatt törölhető (pontokkal együtt döntés kérdése).
- Teszt-fogódzó: `window.__tortaDrawSpeed` (pl. 0.06) az egész idővonalat skálázza.

Teszt: `torta_draw_test.js` 4. (nyitva marad, Következő, Elvetés), 9. (5 próba-húzás
egymás után, más-más házigazdával, semmi nem mentődik) és 10. (visszavonás; pontozott
estére nincs) blokk.

### Sorsolás: a pecsét a kártya alatt + automata végigsorsolás (v10.408)
- **A „🏠 HÁZIGAZDA" pecsét a kártya ALATT áll** (`data-torta-stamp`, `top: 100% + 8k`),
  a helyét a host-blokk `marginBottom`-ja tartja fenn. A jobb alsó sarokban két soros
  névnél rácsúszott a második névre. A páros-kártya neve 3 sorig tördel
  (`WebkitLineClamp:3`, `overflowWrap:'anywhere'`) — a kisebb vendégkártyán két sornál
  a hosszú nevek „…"-ra vágódtak.
- **Automata végigsorsolás** — kapcsoló a Sorsolás panelen (`autoMode`, eszközönként
  `boh_torta_auto`-ban megjegyezve). A FUTÓ állapot külön (`autoActive`): a show
  „⏸ Megállítás" gombja csak a futást állítja le, a beállítást nem. Bekapcsolva:
  - **próba**: kész húzás után `TORTA_AUTO_PAUSE` (3,5 mp) szünet, majd magától jön a
    következő, a szezon végéig;
  - **éles**: kész húzás után magától **elfogad**, majd 1,2 mp múlva a következő —
    ugyanaz a komponens marad (a státusz `accepted`-re vált), ezért az effekt a
    `draw.status`-ra is figyel. Csak az adminnál fut (`auto={autoActive && adminOk}`);
    a többi telefon ugyanúgy nézi, mint kézi módban.
  - futás közben a kézi gombok rejtve vannak (`autoRunning`), a szezon végén
    visszajönnek („🏁 … kisorsolva" + Bezárás).
- ⚠️ Élesben az automata minden húzást elfogad — véletlen futásnál a „Megállítás" után az
  utolsó elfogadott este a panelből visszavonható (v10.407), a korábbiak az Adminban.

Teszt: `torta_draw_test.js` 11. (pecsét vs név geometriája két szélességen), 12.
(automata próba: 5 este gombnyomás nélkül, semmi nem mentődik) és 13. (automata éles:
elfogad és továbbmegy; a Megállítás után nem nő a szám; végigfuttatva 5 este, mindenki
1× házigazda és 2× vendég).

## ⚠️ DNR KÖZPONT: az app nyitóképernyője (v10.409) — a DNR refaktor 1. lépése
Az app mostantól a **`DnrHubScreen`**-nel nyit (`screen === 'hub'`), nem a DNR Games
főoldallal. A központ a DNR család indítója: a **DNR Games** (a régi `HomeScreen`) és a
többi DNR app (Events, BOX, Pub, Bingó/Tortán, Liga) innen nyílik.

**Két nézet, a fejléc váltójával** (tulajdonosi döntés: „A és B is, váltó gombbal"):
- **`grid` (A · Rács, alap)** — kiemelt sötét DNR Games kártya („Megnyitás" + „Kód
  beírása"), alatta a többi app 2 oszlopos csempékben (páratlan darabszámnál az utolsó
  teljes széles);
- **`cards` (B · Kártyák)** — egy aktív kártya középen, a szomszédok kilógnak; lapozás
  húzással, nyilakkal és pöttyökkel. **NINCS alsó kerek ikonsor** — tulajdonosi döntés:
  duplikáció lett volna a kártyák mellett. A sáv a teljes képernyőszélességet kapja
  (`100vw`), és függőleges ráhagyással, különben az aktív kártya árnyéka egyenes élen
  levágódik.
A nézet eszközönként megjegyezve: `boh_hub_view`.

**Melyik app látszik — UGYANAZ a két kapcsoló, mint eddig:** `homeConfig.dnrAppsEnabled`
(mester) + `homeConfig.dnrApps.<screen>`, a Bingónál a `bingoConfig.enabled` is
(v10.402/405). A DNR Games mindig ott van. Ha csak a Games maradna, a központ a config
betöltése után egyenesen a Games-t nyitja (fölösleges lépés lenne).

**Ami a DNR Games főoldaláról KIKERÜLT** (a központba költözött): a „TOVÁBBI DNR" sor
és a „DNR appok" lap (`showMoreApps`), valamint a nagy Bingó/Tortán gomb. Helyettük a
bal felső sarokban **„‹ DNR"** gomb (`data-home-hub`) visz vissza a központba. A főoldal
nagy címe „Bottle of Heroes" → **„DNR Games"**, a kis felirat „DNR GAMES" →
„PARTIJÁTÉKOK".

**Navigáció — amit könnyű elrontani:**
- **A központból nyitott app „vissza"-ja a KÖZPONTBA vigyen**, ne a Games főoldalra. Az
  appok `go('home')`-ot hívnak vissza; a `go` ezt `hubReturnRef` alapján `'hub'`-ra
  fordítja (`openFromHub` állítja, csak a `HUB_APP_SCREENS` képernyőkről). A Games
  főoldaláról nyitott Liga (szezonzáró badge) továbbra is a Games főoldalra tér vissza.
- **A router `order` listájába a `'hub'` is bekerült** (lapozás iránya — `setupflow_test`
  6. blokk őrzi: ami kimarad, mindig balról csúszik be).
- **`?screen=games` (és `game`/`jatek`/`jatekok`) → egyenesen a DNR Games főoldal.** A
  `<head>` eleji alias-normalizáló eddig TÖRÖLTE ezeket (régen a Games volt az alap); most
  `games`-re normalizál, a `BottleApp` `_gamesApp` ága nyitja a `home`-ot. `hub`/`dnr` →
  törlődik (= központ). Az önálló appok (`?screen=bingo|bar|dnrbox|events|liga`) és a
  szoba-link (`?room=`) változatlanul a saját képernyőjükkel nyitnak.
- A státuszsáv a központban is a téma hátterét kapja (`baseBarBg`-ben a `'hub'`).

**⚠️ A Games főoldalán maradt dolgok** (a központban NINCSENEK): az admin fogaskerék, a
szezonzáró felugró, a hirdetmény, a verziószám/teszt-DB kapcsoló. Ezek a „Megnyitás"
után jönnek elő — ha a központba kellenek, a `HomeScreen`-ből kell átemelni őket.

**Tesztek:** a Games főoldalról induló tesztek (`roomcreate`, `roomcreate_fn`,
`safearea`, `adminpress`, `season_close`, `testdb`) mostantól `?screen=games`-szel
nyitnak; a `pwa_apps_test` a „TOVÁBBI DNR" lap helyett a központ csempéit méri; a
`torta_home_test` a központ Bingó-csempéjét (`data-hub-open="bingo"`); a
`screenalias_test` a `games`-aliasok új célját (`?screen=games`).
Új: `node tests/dnr_hub_test.js` — nyitás a központtal, Rács (Games + 5 app), app →
vissza a központba, Games ↔ központ („‹ DNR"), Kártyák (6 kártya, nyíl-lapozás, nincs
alsó ikonsor, a nézet megmarad), kikapcsolt app nem jelenik meg, `?screen=bingo` nem a
központba nyit.

**Ami még HÁTRAVAN a DNR refaktorból:** a repó átnevezése (`/bottle-of-heroes/` →
`/DNR/`) + átirányító régi repó + takarító service worker, a manifestek `start_url`-ja
(relatívra), a Spotify redirect URI, és egy valódi DNR logó (most betűs „DNR" + arany pont).

### Központ: admin a fejlécben, nincs görgetés, a nyilak léptetnek (v10.410)
Bejelentés (iPhone): „az admin gomb kerüljön ki a főképernyőre, a DNR és a gombok
kerüljenek felülre, a görgetést vegyük ki, a nyilak nem léptetnek."
- **Admin a központ fejlécében** (`data-hub-admin`, fogaskerék a nézetváltó mellett):
  koppintásra a közös **`AdminPinModal`** (modul-szintű) → `onOpen('admin')`. Az
  `'admin'` és az `'observer'` bekerült a `HUB_APP_SCREENS`-be, így a vissza a
  központba visz. A **Games főoldal fogaskereke innentől CSAK a Beállítások** — a
  2 mp-es hosszú nyomás kikerült (egy belépő, ne kettő). `adminpress_test` átírva.
- **⚠️ Dupla safe-area.** A központ `calc(env(safe-area-inset-top) + 22px)` felső
  paddinget vitt, de a gyökér konténer a safe-area-t már levonja (a Games főoldal is
  `top:14`-gyel indul) — iPhone-on a fejléc ~50 px-szel lejjebb csúszott. Most `14px`.
- **Nincs görgetés.** A Kártyák nézetben a sáv `flex:1`, mért magasságú, és a kártya
  a 280×440-es alapon rajzol, egyetlen `k` szorzóval (`min(1.15, (trackH−64)/CH,
  (trackW−80)/CW)`) skálázva. A Rács nézet `vh < 760` alatt (`tight`) vízszintes,
  42 px-es ikonú csempékre vált — 375×667-en is kifér görgetés nélkül.
- **⚠️ A nyilak nem léptettek:** a kártya-sáv `position:relative` + `marginBottom:-74`
  rálógott a (nem pozicionált) nyíl-sorra, és mivel a pozicionált elem a később jövő
  nem-pozicionált testvér FÖLÉ festődik, elnyelte a koppintást. A teszt
  `element.click()`-je ezt nem látta. Most nincs negatív margó, a nyíl-sor
  `position:relative; zIndex:2`, és a sáv árnyéka `clipPath:'inset(-80px 0px)'`-szel
  lóghat ki függőlegesen (vízszintesen vág).
Teszt: `dnr_hub_test` — valódi egérkattintás a nyílra + `elementFromPoint`, három
kijelzőméreten nincs görgető elem, a kártya a nyilak fölött végződik, a fejléc felül.

### Központ: csak Kártyák, köszöntés a központban, ikonok a körben (v10.411)
- **A Rács nézet és a nézetváltó KIKERÜLT** (tulajdonosi döntés: „csak a kártya
  opció legyen"). A `boh_hub_view` már nem számít; a `data-dnr-hub` mindig `cards`.
  Vele ment a „Kód beírása" gomb is (az a DNR Games főoldalán megvan).
  ⚠️ Kártyán a NEM aktív app „Megnyitás" gombja előbb odalapoz, csak a második
  koppintás nyit — a tesztek (`dnr_hub`, `pwa_apps`) ezért kétszer kattintanak.
- **A köszöntés a központba költözött** (`HubGreeting`, modul-szintű): „👋 Szia,
  csapat!" + `nap · verzió`, és vele a **rejtett TESZT DB kapcsoló** (3 koppintás a
  verzió-soron) és a TESZT DB pirula. A Games főoldalán már nincs; a `testdb_test`
  ezért a központtal nyit (`?screen=games` nélkül).
- **Kör-ikon:** a négyzetes app-ikonok (Events, Pub, Bingó, Liga) díszpöttyei és a Pub
  habja a 160 px-es kör szélén túl ültek és levágódtak. Most **112 px-en, a körön
  belül** állnak (`circleImg`, 28%-os saroklekerekítéssel — a fehér PNG sarka
  látszott); a BOX lemeze kerek, az kitölti a kört (`ICON_FILL`). A Games és a
  Tortán logó marad 134.
Teszt: `dnr_hub_test` (nincs váltó, köszöntés a központban és nem a Games-en, az
ikonok aránya a körhöz).

### Központ: a fejléc a képernyő szélein (v10.412)
Weben (2000 px) a „DNR" és az admin gomb egy 720 px-es középső oszlopban állt — a gomb
a kép közepére került. A belső konténernek nincs `maxWidth`-je, a vízszintes padding
`clamp(18px, 2.5vw, 40px)`. A kártya-sáv amúgy is `100vw`, a nyíl-sor középre igazít.
Teszt: `dnr_hub_test` (2000 px-en mindkettő ≤ 60 px-re a széltől).

### Központ: a „DNR a tortán" a harmadik kártya (v10.413)
A kártyák sorrendje a központban: **Games · Events · Bingó/Tortán · BOX · Pub · Liga**
(`HUB_ORDER`). Csak a központé — a `DNR_APPS` (admin „Melyik app látszódjon" lista)
sorrendje változatlan. A Bingó helye módtól független (Bingó/Tipp/Tortán ugyanott).
Teszt: `dnr_hub_test` (a 3. kártya a `bingo`).

### Splash: DNR logó + „DNR" felirat (v10.414)
A nyitóképernyőn a „Bottle of Heroes" helyett a **DNR logó** (`assets/splash_dnr_logo.png`)
és a **„DNR"** felirat áll (három betű, `.splash-word-dnr` — 44 px), alatta változatlanul
a szlogen („Ivós kalandjáték"). A logó a kapott JPG-ből készült: a fehér háttér a
**sarkokból elárasztva** került ki (csak a külső fehér — a címkék és kártyák belső
fehérje marad, mert a fekete kontúr megállítja), szorosra vágva, 720×547, RGBA.
- ⚠️ **A logó NEM négyzetes**, ezért a `#splash-logo` `height:auto` (és `max-width:86vw`).
  Fix 346×346-tal torzulna. A négyzetes app-ikonok (Bingó, Liga, Pub, Box deep-link)
  így is 346×346-ban állnak.
- A `pwa_apps_test` splash-őre a DNR logót nézi (átlátszó háttér); a négyzetesség csak
  a fixen 200×200-as Events logóra kötelező.
- A régi `assets/splash_logo.png` a repóban maradt, de már semmi nem hivatkozza.

## Admin felület: oldalsáv weben, keskeny oszlop, olvasható mezők (v10.415)
Bejelentés: „az admin felület olvashatatlan, ennyire széthúzva" — 2000 px-en minden
mező a teljes szélességre nyúlt, és a mezők a TÉMA HÁTTERÉT (`T.bg`, meleg témán
narancs) vitték fehér kártyán.
- **≥ `ADMIN_WIDE_MIN` (960 px): oldalsáv** (`data-admin-nav`, sticky) a három
  kategória-fejléccel és mind a 15 füllel, mellette a tartalom **legfeljebb
  `ADMIN_BODY_MAX` (820 px)**, a kettő EGYÜTT középre igazítva (külön igazítva
  ~500 px üres rés maradt köztük). A fül címe nagy fejlécként áll a tartalom tetején.
- **Telefonon** a régi kategória-sáv + pirulák maradnak (az `adminpress_test`
  pirula-árnyék blokkja erre épül), csak a 820 px-es oszlopba fogva.
- **⚠️ Közös űrlap-stílus egy stíluslapból** (`adminFormCss()`, `<style>` az admin
  gyökerén, `[data-admin-screen] [data-admin-body]`-re szűkítve): input/select/textarea
  fehér (`T.surface`) háttér, halvány keret, menta fókuszgyűrű, saját select-nyíl,
  `accent-color` a checkboxokon. A ~15 admin alfül mind saját inline stílust ír — 15
  helyen átírni elcsúszna, ezért egy helyről, **`!important`-tal** (az inline style
  különben mindig nyer). Új admin mezőnél nem kell stílus: a lap elkapja.
Teszt: `adminpress_test` utolsó blokkja (2000 px: 15 fül az oldalsávban, a tartalom
≤ 820 px, nincs rés, a mező háttere fehér).

### Sorsolás a jobb felső sarokban + „Do not reject" (v10.416)
- **A 🎲 Sorsolás gomb az `AppBar` jobb oldalán** (`data-torta-drawbtn`), Tortán módban
  mindig — a „Ki vagy?" választón is, profil NÉLKÜL (úgyis admin PIN védi). A régi
  `data-torta-drawcard` kártya (profilválasztás UTÁN, a pontozó lap közepén) kikerült.
  Függő húzásnál arany pötty a gombon (`data-torta-pendingdot`), és a tartalom tetején
  egy sáv („Friss sorsolás · jóváhagyásra vár" + `data-torta-replay` „Megnézem") —
  ez is látszik profil nélkül.
- **A splash szlogenje: „Do not reject"** (a DNR feloldása), a „Ivós kalandjáték" helyett.
Teszt: `torta_draw_test` 14. blokk (a választón is ott a gomb a jobb felső sarokban,
nincs régi kártya, profil nélkül is PIN-t kér).

### DNR a tortán: pontozni CSAK az este időpontja után lehet (v10.417)
Eddig egy este az elfogadás pillanatától pontozható volt — a vendégek az este ELŐTT is
beírhattak pontot. Innentől **`tortaScoringOpen(ev)`**: van `date`, és az már elmúlt.
- **Időpont nélkül** (friss sorsolás: „Időpont később") **nem** pontozható — az admin
  előbb beállítja a dátumot (Admin → Játék → Bingó → Alkalmak).
- A kapu KÉT helyen él: a gombok `editable`-jében ÉS a `writeTortaRating`-ben (egy régi,
  nyitva hagyott képernyő se tudjon írni).
- A kártya kiírja: „⏳ még nem pontozható" + „A pontozás az este kezdetekor nyílik meg
  (…)". Ha van várakozó estém, a képernyő **30 mp-enként újrarajzol**, így a pontozás
  újratöltés nélkül megnyílik, amikor elérkezik az időpont.
- A `date` `datetime-local` alak → a `Date.parse` HELYI időként olvassa.
- A visszavonás (v10.407) feltétele, hogy „még senki nem pontozott" — ez így a dátumig
  biztosan teljesül.
Teszt: `torta_test.js` 6b. blokk (jövőbeli és dátum nélküli este tiltva, kiírja,
kontrollal: a múltbeli újra pontozható).

### Sorsolás: a tárcsán nincs kétszer egymás után ugyanaz (v10.418)
Bejelentés: „a pörgetésnél egymás után 2-szer is jön ugyanaz — nehogy azt higgyék,
csalás." A tárcsa eddig a `hostPool` többszöri, körönként kevert ismétlése volt: a
körök HATÁRÁN (az egyik kör utolsója = a következő első) és a legvégén (az utolsó
kör vége = a kihúzott házigazda) is ismételhetett.
**`tortaReelSeq(pool, hostId, rnd)`** (modul-szintű): a sort HÁTULRÓL építi — az
utolsó elem a kihúzott házigazda, és minden elem az utána következőtől különbözik.
Így a végpont kötött, a szomszéd-tilalom mindig teljesíthető, és **2 csapatnál
szigorúan felváltva** jönnek. A hossz változatlan (≈ max(6 kör, 26 elem)), a seed a
`draw.id`-ből jön, tehát minden telefon ugyanazt pörgeti. 1 hátralévő házigazdánál
(utolsó este) értelemszerűen csak az az egy csapat pörög.
Teszt: `torta_draw_test.js` 15. blokk (1080 sor 2/3/5/8 csapattal: nincs szomszédos
ismétlés, a végén a házigazda, 2 csapatnál felváltva, determinisztikus).

## ⚠️ Bingó, Tipp, Tortán: három KÜLÖN app (v10.419)
Tulajdonosi kérés: „szét kellene szedni … külön appokra. Mögötte megmaradhat ugyanaz
a mechanika, de külön akarom kezelni őket." Eddig EGY app volt (`screen === 'bingo'`)
három móddal (`bingoConfig.mode`), és egyszerre csak a kiválasztott mód látszott.

**Ami külön lett:**
- **képernyő**: `bingo` / `tipp` / `torta` — mind a `BingoScreen`, az **`app` prop**
  adja a módot (`bingoScreenMode`). Külön `key`, tehát váltáskor újramountol.
- **deep link + PWA**: `?screen=tipp` / `?screen=torta` (aliasok: `tippbajnoksag`,
  `tortan`…), saját `manifest-tipp.json` / `manifest-torta.json`, ikon
  (`dnr_tipp_icon.png`, `dnr_torta_icon.png` — a `make_bingo_app_icons.py`
  generálja), cím és nyitókép.
- **láthatóság**: `bingoConfig.apps = { bingo, tipp, torta }` (`bingoAppOn`). A
  központban KÉT kapcsoló rejthet: ez ÉS a `homeConfig.dnrApps.<app>`.
- **admin**: három fül (Bingó / Tipp / Tortán), mindegyik `<AdminBingo app=…>`; a
  mód-váltó megszűnt. A „Megjelenítés a DNR központban" kapcsoló a TELJES `apps`
  térképet írja ki (materializálva). Az **Alaphelyzet csak a saját app** adatait
  nullázza — a Bingó fülön nem törölheti a Tortán csapatait.
- **„Ki vagy?"**: `boh_bingo_who` / `boh_tipp_who` / `boh_torta_who`; az új kulcs
  első nyitáskor a régi közös `boh_bingo_who`-t veszi át.
- **központ sorrend**: Games · Events · **Tortán** · Tipp · Bingó · BOX · Pub · Liga.

**Ami KÖZÖS maradt:** a `config/bingoConfig` doksi (a Tortán csapatai, a Tipp
meccsei, a Bingó mezői mind benne), a `config/bingo` / `tippAnswers` / `tortaScores`
/ `tortaDraw`, és az **e-mailes kódvédelem** (`tippRequireCode` — a Tipp és a Tortán
fülön ugyanaz a kapcsoló, a felirat ki is írja).

**⚠️ Migráció — ezt könnyű elrontani:**
- **hiányzó `apps` (vagy kulcs) = a RÉGI szabály**: csak a `mode` appja látszik, és
  csak ha `enabled !== false`. Így a frissítés után pontosan az látszik, ami addig.
  Aki az `apps` hiányát „mind BE"-nek venné, egy Tortánt használó csapatnak hirtelen
  felbukkanna a Bingó és a Tipp is.
- **régi, telepített ikon**: a `?screen=bingo` linkkel indul. Ha a Bingó nincs
  bekapcsolva, de a régi mód (pl. Tortán) appja igen, AZ nyílik (`bingoScreenMode`,
  csak `deepLink` mellett) — különben a telefonon lévő „DNR a tortán" ikon csendben
  Bingót nyitna. A splash/ikon ezt a `boh_bingo_mode`-ból tudja (a config előtt fut).
  Új ikonhoz a Tortánt a központból újra a főképernyőre kell tenni (`?screen=torta`).
- A `bingoConfig.mode` és `enabled` mezőt a mentés **változatlanul visszaírja** —
  csak a régi ikon átirányításához kell.

Teszt: `node tests/bingo_split_test.js` (deep linkek, régi ikon + kontroll, központ →
vissza, apponkénti „Ki vagy?", apponkénti Alaphelyzet, admin fülek) és
`tests/torta_home_test.js` (régi config = csak a Tortán, három sor a beállításokban,
apponkénti kapcsoló, materializált `apps`). A `torta_test` / `torta_draw_test` már
`app:'torta'`-val mountol; az `adminpress_test` 17 fület vár.

## ⚠️ Admin: APPOK szerint kategorizálva + a Hirdetmény a DNR központban (v10.420)
Tulajdonosi kérés: „a különböző appokra vonatkozó dolgok be legyenek kategorizálva,
ami mindent érint, az legyen kivezetve — ilyen a Hirdetmény. Az most a játékban
jelenik meg, ezt is ki kell vezetni."

**A kategóriák** (`AdminScreen` `CATEGORIES`, a központ sorrendjében):
| kategória | fülek |
|---|---|
| **Általános** (mindent érint) | Profilok · Hirdetmény · DNR központ · Rendszer · Növekedés · Fejlesztés |
| DNR Games | Játékok · Wildcard · Partik · Szobák · Zene · Beállítások |
| DNR Events | Események · Téma |
| DNR a tortán / Tipp / Bingó | egy-egy fül (a szerkesztő) |
| DNR BOX / Pub | Téma |
| DNR Liga | Szezonok · Statisztika · XP & Szint |

- **Egy-fülű appnál** az oldalsávon nincs „fejléc + al-elem" duplázás: maga az app
  sora a gomb (`data-admin-tab` a fejlécen). Telefonon a kilenc app egy **görgethető
  sáv** (`data-admin-catbar`), az al-fül sor (`data-admin-subtabs`) csak több fülnél van.
- **Szétszedett kártyák:** a régi „Beállítások" mindent egy lapon vitt. Az
  `AdminHomeToggles({ only })` három szakasza három helyre megy: `hub` (Általános →
  DNR központ), `setup` (Games → Beállítások), `season` (Liga → Szezonok); `only`
  nélkül mind a három (régi hívók). A témák az appjukhoz (`AdminAppTheme`), a
  téma-pörgető a Games-hez (az a Games témája); a Rendszerben csak az admin PIN és a
  kényszerített frissítés maradt.
- Az app-ikonok négyzetes képén nagy a fehér margó — a `zoom` rávág, abszolút
  középre igazítva (gridben a túllógó kép a bal felső sarokhoz igazodott).
- ⚠️ A `CATEGORIES` a komponensen BELÜL marad: a `TORTA_LOGO` később deklarált `const`
  — modul-szinten a betöltéskor TDZ-hibát dobna.

**Hirdetmény → DNR központ.** Eddig a DNR Games főoldalán állt, tehát aki egyenesen
egy másik appot nyitott, sosem látta. Most a központ köszöntése alatt
(`HubAnnouncement`, `useAnnouncement`), a Games főoldaláról kikerült. **Bezárható**: a
bezárás a TARTALOMRA szól (`boh_ann_closed` = cím|szöveg), tehát egy új hirdetmény
megint előjön. A push-értesítés (`_bohAnnounceNotif`) is innen megy (és az Eventsből).
A 📣 jel csak akkor áll elöl, ha a cím maga nem emojival indul.

Teszt: `node tests/admin_apps_test.js` (sorrend, egy-fülű appok, mi hova került —
és mi NINCS az Általánosban —, telefonos sáv, hirdetmény a központban és NEM a Games-en,
bezárás + új hirdetmény). Igazítva: `adminpress_test` (22 fül, `data-admin-subtabs`),
`setupflow_test` (DNR Games → Beállítások), `dnr_toggle_test` („DNR központ" kártya; a v10.409 óta piros „TOVÁBBI DNR" kereső helyett a központ kártyáit nézi).

## ⚠️ EGY téma-forrás az összes apphoz (v10.421)
Tulajdonosi kérés: „a színeket és a témákat egységesíteni szeretném — egy felületen
kezelni az összes apphoz a témát." Eddig HÁROM, egymástól független rendszer élt:
- a Games/központ/Liga/Bingó… az **eszköz** `boh_theme`-jét viselte (a Games
  beállítás-lapján telefononként választható volt);
- az Events / Pub / BOX **saját admin-dokumentumot** (`config/eventsTheme` /
  `barTheme` / `dnrboxTheme`), de **csak deep linken** — a központból nyitva a Games
  eszköz-témáját viselték, vagyis ugyanaz az app két színben jelent meg.

**Most egy dokumentum dönt:** `config/appThemes = { default, apps: { <app>: <téma> } }`.
Az app vagy a közös `default`-ot viseli, vagy (ha kapott) a sajátját. Az appok:
`hub` (a központ ÉS az Admin) · `games` · `events` · `torta` · `tipp` · `bingo` · `box` ·
`pub` · `liga` (`BOH_THEME_APPS`). Melyik képernyő melyik appé: `bohAppOfScreen()` —
a Games összes játékképernyője (`players`/`play`/`observer`…) a `games`.

- **Egy feloldó** (`bohThemeKey(app, cfg)`) szolgál ki mindent: a boot-időbeli `let T`-t
  (`bohAppOfUrl()`), a **nyitóképet** (a splash-szkript ugyanezt a szabályt írja ES5-ben,
  mert a config ELŐTT fut — gyorsítótár: `boh_app_themes`), a `BottleApp`-ot és az
  Events `useEventsTheme`-jét.
- **A `BottleApp` a renderelés elején állítja a globális `T`-t** a képernyő appja szerint
  (`appTheme`), így minden gyerek már az új témával rajzol, és a `--app-bg`, a
  `theme-color` és a statuszsáv is követi. A `handleSetTheme` innentől csak az admin
  téma-pörgetőjének **előnézete** (`themePreview`); leállításkor `setTheme(null)` engedi el.
- **Az Events téma az appon BELÜL is él** (eddig csak deep linken): `const T = evT`.
- **A Games beállítás-lapjáról kikerült a téma-választó** — a téma nem eszközönkénti
  beállítás többé. Admin: **Általános → Témák** (`AdminThemes`): fent a közös téma,
  alatta mind a kilenc app egy sora („Közös" vagy saját téma), „Mindenhol a közös",
  és a téma-pörgető. Minden koppintás azonnal ment, a TELJES alakot írja ki.
  A Pub/BOX admin-kategória ezzel megszűnt (csak a témájuk volt), az Events egy fülű lett.

**⚠️ Migráció — ezt könnyű elrontani:** mentett `appThemes` NÉLKÜL a RÉGI forrás él
tovább (`BOH_THEME_LEGACY`): Events/Pub/BOX a régi saját dokumentuma (a `BottleApp`
továbbra is gyorsítótárazza őket: `boh_events_theme`…), a többi az eszköz `boh_theme`-je.
Így a frissítés után semmi nem változik, amíg az admin nem dönt — és a régi tesztek
`boh_theme`-mel továbbra is a választott témát kapják. A Témák lap ezt a régi állapotot
**materializálva** mutatja (`bohMaterializeThemeCfg`: ami eltér a közöstől, az saját), és az
első koppintás pontosan ezt írja ki — a régi Events-téma nem vész el. Ha a `default` már
mentve van, a hiányzó app-kulcs a KÖZÖSET jelenti, nem a régit.

Teszt: `node tests/themes_test.js` (régi állapot + kontroll, közös + app-saját a központból
nyitva, deep link + nyitókép, a Témák lap négy művelete, a régi állapot első mentése, a
Games beállítás-lapján nincs téma-választó). ⚠️ A régi Events-téma tesztben a Firestore-ba
is kell (`config/eventsTheme`): a `BottleApp` onnan frissíti a gyorsítótárat, és egy üres
dokumentum a gyorsítótárat is `ice`-ra írná. Igazítva: `admin_apps_test` (hét kategória,
Témák fül), `adminpress_test` (20 fül).

### DNR Pub: új kerek logó (v10.422)
A kapott logó (`assets/src/dnr_pub_logo_src.webp`) a `make_pub_logo.py`-val két fájl lesz:
- **`assets/dnr_pub_logo.png`** (`PUB_LOGO`) — 512×512, **átlátszó** háttér (a fehér a
  sarkokból elárasztva megy ki, a kör krémszíne marad). A központ kártyája (134 px, mint
  a Tortán — `circleImg`), az admin Témák sora és a `?screen=bar` nyitóképe ezt viseli.
- **`assets/dnr_pub_icon.png`** — 1024×1024, **fehér** háttér: főképernyő-ikon és
  `manifest-bar.json` (iOS az átlátszót feketére festené).
⚠️ Egy már telepített Pub-ikont semmi nem cserél ki — újra a főképernyőre kell tenni.
A régi `assets/splash_pub_logo.png` a repóban maradt, de már semmi nem hivatkozza.

## Egységes app-ikonok a DNR Games stílusában (v10.423)
Tulajdonosi kérés: „nagyon különbözők a logók — egységesíteni, a kiindulás a Games,
az maradjon." A Games ikon (`dnr_games_icon.png`) változatlan; a többi hét app ikonját a
**`make_unified_icons.py`** rajzolja UGYANABBAN a nyelvben: kék|narancs félkör-háttér,
talajvonal, vastag fekete kontúr, fehér „matrica"-sáv a tárgy körül, a Games palettája
(bordó, sárga, borostyán, krém, jégkék), felirat NÉLKÜL.

| app | motívum |
|---|---|
| Events | naptár + koccintó pohár |
| a tortán | tálaló búra tányéron, villa és kés |
| Tipp | tippszelvény pipákkal + focilabda |
| Bingó | bingókártya pöttyökkel + filc |
| BOX | retro zenegép + hangjegy |
| Pub | két koccintó korsó |
| Liga | serleg a dobogón |

**Két fájl appanként** (a szkript mindkettőt írja):
- `dnr_<app>_app.png` (v10.424 előtt `_icon.png`) — 1024×1024, **fehér** háttér: főképernyő-ikon, manifest, a
  központ köre, az admin listái (iOS az átlátszót feketére festené).
- `dnr_<app>_mark.png` — 512×512, **átlátszó** háttér: a nyitóképek és az app saját
  oldalai (`TORTA_LOGO`, `PUB_LOGO` erre mutat) — a fehér négyzet a téma-háttéren kilógna.

A központban **minden ikon 134 px** a körben (`circleImg`), mint a Games: azonos a
kompozíció, nincs többé négyzetes/kerek/kitöltő külön méret. Az adminban a rávágás
mindenhol `zoom:1.25`. A korábbi márka-logók (`dnr_torta_logo.png`, `dnr_pub_logo.png`,
`splash_*_logo.png`) a repóban maradtak, de már semmi nem hivatkozza őket.
⚠️ Egy már telepített főképernyő-ikont semmi nem cserél ki — újra ki kell tenni.

Teszt: `dnr_hub_test` (mind a hét ikon a Games méretén a körben), `pwa_apps_test` (a
nyitókép-jelek átlátszóak — a palettás PNG `tRNS`-darabbal is az).

### ⚠️ Új kép = ÚJ fájlnév (v10.424)
Bejelentés: „DNR event nem változott". A v10.423 az új ikonokat a **régi néven**
(`dnr_<app>_icon.png`) írta felül — a Tortán és a Pub új útvonalat kapott (`_mark`),
azok frissültek, a többi (Events, Tipp, Bingó, BOX, Liga) nem. A service worker a
saját domainről jövő képeket **cache-first** adja (`sw.js`), alatta a böngésző
HTTP-gyorsítótára is tart, tehát egy azonos nevű kép a készüléken a régi maradhat.
Az ikonok ezért új néven állnak: **`dnr_<app>_app.png`** (a `make_unified_icons.py`
már ezt írja). **Ha egy assetet tartalmában cserélsz, a nevét is cseréld** — a
felülírás csendben hatástalan. A `pwa_apps_test` utolsó blokkja őrzi, hogy a hét
régi névre ne legyen hivatkozás. A régi `make_bingo_app_icons.py` / `make_pub_logo.py`
még a régi neveket írja: azok elavultak, nem hivatkozott fájlt állítanak elő.

## DNR Games fejléc: Beállítások helyett „Kiegészítők" (v10.425)
Tulajdonosi kérés: a fogaskerék és ami benne volt (Splash, Hangeffektek) nem kell —
helyette egy gomb a **játék-kiegészítőknek**. A jobb felső pirula: **Kiegészítők** (kocka-
ikon, `data-home-tools`) | Statisztika.

- **`GAME_TOOLS`** a regiszter, **`GameToolsSheet`** a lap (lista → eszköz, „‹ Kiegészítők"
  vissza). Új kiegészítő: egy sor a `GAME_TOOLS`-ba + egy ág a lapban. Mind modul-szintű
  (v10.335 — a törzsben minden render újramountolna).
- **Első: `LetterDrawTool` (Betűsorsoló).** Két készlet (`LETTER_SETS`): az **Alap UGYANAZ,
  mint az Ország-Város húzása** (`OVFJ_LETTERS`, Q/W/X/Y nélkül) — függvényként hivatkozva,
  mert az a konstans lejjebb van (betöltéskor TDZ lenne); és a teljes A–Z. „Ne ismételjen"
  (alapból BE): a készlet végén a gomb újrakezdést kínál. A pörgés a végső betűt dönti el
  ELŐRE, és közben sem mutat kétszer egymás után ugyanazt. Eszközönként megjegyzett:
  `boh_letter_set`, `boh_letter_norep`; a kihúzottak listája csak a lap nyitva tartásáig él.
- **A Splash / Hangeffektek kapcsoló megszűnt.** A tárolt értékük (`boh_splash`,
  `boh_snd`) továbbra is hat — aki korábban kikapcsolta, annál kikapcsolva marad.
- **⚠️ A safe-area diagnosztika (TESZT DB) a Kiegészítők lap aljára költözött** — a
  `docs/safe-area.md` 4. pontja erre hivatkozik („kérj számot a készülékről").

Teszt: `node tests/gametools_test.js` (fejléc, lista, sorsolás, 22 húzás = mind a 22 betű
egyszer + kontroll ismétléssel, készletváltás, a diagnosztika csak TESZT DB-n). Igazítva:
`adminpress_test` (a fejléc-gomb a Kiegészítőket nyitja), `themes_test` 6. blokk.

## Imposztor-segítség (v10.426)
Kérés: „aki imposztor, annak legyen hint, hogy picit közelebb legyen — és ezt a
beállításokban lehessen bekapcsolni". Az Imposztor kapott beállító lapot
(`ImposztorConfigSheet`, `GAME_CONFIG_DEFS.imposztor` → `gameMeta.imposztorConfig`),
egy kapcsolóval: **Imposztor-segítség** (alapból KI).

- **A tipp a szó KATEGÓRIÁJA** (`IMPOSZTOR_TIPPEK`: Banán → Gyümölcs, Tűzoltó →
  Foglalkozás) — közelebb visz, de nem árulja el. **Minden `IMPOSZTOR_SZAVAK` szóhoz
  kell egy** (új szónál ide is!), és a tipp nem tartalmazhatja a szót (Film ≠ Filmstúdió).
- **Online** a szerep viszi: `impRole.<pid> = { imp, word, hint }` — csak az imposztoré
  nem `null`. **Offline** a körbeadós lapon a „IMPOSZTOR" alatt. Mindkettő a közös
  `ImposztorHint` csipet rajzolja (modul-szintű).
- **⚠️ A felfedő lap MINDENKINÉL magasabb, ha a segítség be van kapcsolva** (`minHeight`
  a `hintOn`-ból, nem az `isImpostor`-ból). Két ok: (1) a csip megnövelte a lapot, a
  nyomva tartott gomb elugrott az ujj alól, és a tartás megszakadt — az imposztor nem
  látta a szerepét; (2) ha csak az imposztor lapja nőne, a körbeadott telefonon a
  magasság elárulná, ki az.

Teszt: `node tests/imposztor_hint_test.js` (szótár teljessége, online szerep + telefon,
kontroll kikapcsolva, offline lap, a gomb nem ugrik el, a beállító lap).

### Imposztor: „Más szó" mód (v10.427)
Kérés: „mindenki ugyanazt a szót kapja, és egy valaki más szót — nem imposztor szót;
beállításban kapcsolható." Az Imposztor beállító lapján új sor: **Játékmód** —
`Klasszikus` (alap) / `Más szó` (`imposztorConfig.mode === 'undercover'`).

- **Az imposztor is szót kap, és NEM tudja, hogy ő a kakukktojás.** Offline a lapja
  ugyanúgy „TITKOS SZÓ", online a szerepe `word`-öt visz (`imp:true` marad a
  könyveléshez). ⚠️ A telefon ezért a `imp && !word` alapján dönt az „IMPOSZTOR"
  képernyőről, nem a puszta `imp`-ből — különben elárulná.
- **A szava lehetőleg UGYANABBÓL a kategóriából jön** (`imposztorOddWord`, az
  `IMPOSZTOR_TIPPEK` alapján: Banán mellé másik gyümölcs) — egy idegen szóval az első
  tippnél lebukna. Ha a kategóriában nincs más szó, a bankból húz. Körönként egyszer
  sorsol (a `gameIdx`-effektben), két imposztornál mindkettő ugyanazt kapja.
- **A Segítség ebben a módban nem él** (`hintOn = !undercover && …`), és a beállító
  lapon el is tűnik — itt az imposztornak van szava, nincs mit segíteni.
- Az eredmény-lap mindkét szót kiírja („Szó: X · az imposztoré: Y").

Teszt: `imposztor_hint_test.js` 6–9. blokk (kakukktojás-szó kategóriája 249 szón, online
szerep + a telefon nem árulja el, offline két különböző szó, a beállító lap).

### Imposztor: csonka szavak a bankban (v10.428)
Bejelentés képpel: „A hosszú szó nem jelent meg" — a lapon „Laborató" állt. Nem a
megjelenítés vágta le: **a bankban volt csonkán** (`'Laborató'`). Ugyanígy javítva:
Cirkuszpor → Cirkuszsátor, Medvebölcső → Jegesmedve, Útlap → Útlevél, Sajtárda →
Sajttál, Trachoma → Patika, Tüzijáték → Tűzijáték, Surf → Szörf, Lovagló → Lovaglás,
és a kétszer szereplő Tengerész egyike → Halász. A tipp-szótár (`IMPOSZTOR_TIPPEK`)
ugyanígy átírva — a kettőnek szóra pontosan egyeznie kell.

A hosszú szavakra a lap is felkészült: `impWordSize(w, alap)` — 10 betűig az alapméret,
fölötte arányosan kisebb (min. 60%), és `overflowWrap:'anywhere'`.
Teszt: `imposztor_hint_test.js` 1. blokk (nincs ismétlés, nincs ismert hibás alak, a
leghosszabb szó 360 px-en is kifér).

### Imposztor: az imposztorok száma beállítható (v10.429)
Kérés: „2 imposztor volt — be lehessen állítani, hogy 1 legyen." Eddig bedrótozva 5
főtől 2 volt. Új sor a beállító lapon: **Imposztorok száma** — `Auto` (alap, a régi
szabály) / `1` / `2` / `3` (`imposztorConfig.count`).

Egy forrás: **`imposztorCount(cfg, n)`** (modul-szintű, a játék és a lap is ezt hívja).
⚠️ Mindig marad **legalább 2 nem-imposztor** (`min(kért, n − 2)`, de legalább 1) —
különben nincs kit kiszavazni, és a játék magától eldőlne. A lap kiírja, hány imposztor
lesz a mostani létszámmal (`playerCount` a `GameConfigHost`-ból). A „szavazhattok az
egyik imposztorra" és az „Imposztorok" felirat innentől `> 1`-re néz, nem `=== 2`-re.

Teszt: `imposztor_hint_test.js` 10–11. blokk (a szabály táblája; 5 fővel „1" → egy
imposztor, kontroll Auto → 2, „3" → 3; a lap kiírja a várható számot).

## Gender Reveal: élő képvetítő kivetítőre (v10.430)
Önálló DNR app (`screen === 'reveal'`, deep link `?screen=reveal`, aliasok:
`genderreveal`, `vetito`…; saját manifest, ikon — `make_unified_icons.py assets reveal`).
A központban az utolsó kártya, az adminban saját kategória (jelszó, cím, ürítés).

**Folyam:** jelszó → szerepválasztó → **Vetítő** (laptop/projektor) vagy **Operátor**
(feltöltés). EGY jelszó mindkettőnek (`config/revealConfig.password`). **⚠️ A jelszót
NEM mentjük (v10.431, tulajdonosi döntés):** minden megnyitáskor bekéri, csak a
munkamenetre él; a v10.430-ban esetleg eltárolt `boh_reveal_pw` kulcsot törli.
Jelszócserénél menet közben is kidob. Jelszó nélkül nem lehet belépni.

**Adat:** `revealPhotos/<id> = { src:<dataURL>, w, h, at:<ms>, hidden }` — egy kép egy
dokumentum. ⚠️ Nincs Storage SDK: a `revealCompress` 1920 px-re kicsinyít és addig
tömörít, amíg `REVEAL_MAX_CHARS` (900 000) alá nem kerül — a Firestore 1 MB-os
dokumentum-korlátja miatt. Az admin „Összes kép törlése" 400-as kötegekben töröl.

**⚠️ A sorrend (`useRevealSequence`) a lényeg:**
- az ELSŐ pillanatképben lévő képek a kör tagjai (feltöltési sorrendben, körbe);
- ami UTÁNA érkezik, az `uj` sorba kerül, és a MOSTANI kép után RÖGTÖN jön („✨ ÚJ KÉP"),
  nem szakítja félbe — majd a kör ott folytatódik, ahol abbamaradt;
- az épp vetített kép elrejtése/törlése azonnal továbblép; ha nincs kép, üres állapot
  (a `title` + „Hamarosan érkeznek a képek…").
- Az időzítő **ref-en át** hívja az `advance`-t: függőségként minden beérkező kép
  újraindítaná a mostani kép óráját.

**Vetítő:** portál a `body`-ba (fix, sötét — NEM témafüggő, a kivetítőn a sötét a jó),
négy mód (`REVEAL_MODES`: Áttűnés · Ken Burns · Polaroid · Kollázs), idő 5/8/12/20 mp —
mindkettő eszközönként (`boh_reveal_mode`, `boh_reveal_secs`). A vezérlők 3 mp
tétlenség után eltűnnek a kurzorral együtt, ezért az „ÚJ KÉP" jelvény **alul** ül.
Wake Lock (a laptop nem alszik el), Teljes képernyő gomb / `F`, `→` következő, szóköz szünet.
Kollázsban az új kép mindig a nagy helyre kerül.

**Operátor:** „Fotó készítése" (kamera) + „Képek kiválasztása" (több fájl), egymás után
tölt (párhuzamosan egy telefon memóriája elfogyhat), haladásjelző, hibalista (HEIC, amit a
böngésző nem tud dekódolni). A lista a legfrissebbel kezd; Elrejt/Mutat és Törlés
(megerősítéssel).

Teszt: `node tests/reveal_test.js` (`window.__revealSpeed` az ütemet skálázza).
Igazítva: `dnr_hub_test` (7 kártya), `themes_test` / `admin_apps_test` (10 app, 8
kategória), `adminpress_test` (21 fül).

## Gender Reveal: leleplezés, vendégek, jókívánságok, Babaquiz, album (v10.432)
Három szerep a jelszó után: **Vetítő · Operátor · Leleplező**, plusz két jelszó NÉLKÜLI
link (a saját kulcsukkal): **vendég** (`?screen=reveal&g=<guestKey>`, a vetítő QR-kódja)
és **galéria** (`?screen=reveal&album=<albumKey>`, a szülőknek, csak nézhető). A két kulcs
az admin első mentésekor keletkezik, „Új" gombbal cserélhető (a régi link megszűnik).

### ⚠️ A leleplezés — ki mit lát
- Az eredmény a **`config/revealSecret`**-ben ül (`result`, `code`, `videoUrl`) — CSAK az
  admin írja, az adminban is **maszkolva** („●●● beállítva", 👁 Mutat).
- **Az operátor NEM indíthatja** (tulajdonosi kérés: ő sem tudja az eredményt) — az
  operátor nézetben nincs ilyen gomb. A **Leleplező** szerep külön kódot kér (`code`, NEM
  a közös jelszó), és ő SEM látja az eredményt: a gomb csak átmásolja a titkos
  dokumentumból a `config/revealState`-be (`{ phase:'reveal', run, result, videoUrl }`).
  A vetítő ott olvassa először — addig a `revealState`-ben nincs eredmény.
- **Próba-leleplezés** (`test:true`): ugyanaz a menet „PRÓBA" felirattal, videó nélkül,
  és nem színezi a vetítőt — egy főpróbához, ami nem árulja el.
- A vetítőn: **10-től visszaszámlálás dobpergéssel → [videó] → robbanás** (konfetti,
  lufik, óriási „FIÚ!"/„LÁNY!", cintányér) → vissza a képfolyamhoz a kiderült
  színben, sarok-jelvénnyel. A hang WebAudio-ból jön (nincs hangfájl), az AudioContext a
  Vetítő szerep koppintásakor születik — különben a böngésző némítaná.
- **⚠️ Az első pillanatképben ülő leleplezést NEM játsszuk le** (`firstRef`): a később
  nyitott vetítő rögtön a kiderült színt kapja. Csak a menet közben érkező új `run`
  indít előadást (óra-független). Lekésve: „↻ Leleplezés újra" a vetítőn.
- **Videó:** a vetítő gépéről betöltött fájl (🎬 Videó gomb — elsőbbséget kap) VAGY az
  admin közvetlen .mp4 linkje. YouTube link NEM megy (`<video>` nem játssza). Hibás
  videónál (`onError`) a robbanás jön, nem akad el; „Tovább ›" gomb is van.
- Admin „Visszaállítás" → `phase:'idle'` (a vetítő elengedi a színt).

### Vendégek: kép + jókívánság, jóváhagyással
- A vendég előbb nevet ad (`boh_reveal_guest_name`), utána fotóz/galériából tölt, és
  üzenetet ír (max. `REVEAL_WISH_MAX` = 140). **Minden `pending:true`** — a vetítő a
  jóváhagyásig nem mutatja.
- A jókívánság UGYANABBAN a gyűjteményben ül (`revealPhotos`, `kind:'wish'`): egy
  sorrend, egy moderáció, egy ürítés. A vetítőn kártyaként jön a képek között (mind a
  négy módban), a küldő nevével.
- **⚠️ Jóváhagyáskor az `at` friss lesz** (`approve`): a vetítő így ÚJ tételnek látja, és
  rögtön a mostani után jön („💌 ÚJ ÜZENET" / „✨ ÚJ KÉP"). „Eldob" = törlés.

### Babaquiz
- Kérdések: `config/revealQuiz.questions` (admin szerkeszti; hiányában `REVEAL_QUIZ_DEFAULT`
  — 10 általános babás kérdés). Az operátor vezeti (`RevealQuizControl`): indítás →
  megoldás → következő → eredménytábla → vége.
- **Az indítás LEMÁSOLJA a kérdéseket** a `revealQuizState.qs`-be, és új `run`-t kap: a
  kör közbeni admin-szerkesztés nem zavarja a futó kvízt, és a régi kör válaszai nem
  számítanak bele.
- Válasz: `revealQuizAns/<gid>.a['<run>_<idx>']` — egy kérdésre egyszer. A vetítő a kvíz
  alatt a képfolyam helyett a kérdést mutatja (QR-ral), a végén top 10 tábla.

### Album
- `revealBuildAlbum(items)` → saját, tömörítés NÉLKÜLI ZIP (`revealZip` + `revealCrc32`;
  a JPEG/WebP már tömörített): minden jóváhagyott, nem rejtett kép (`kep_001_<név>.webp`)
  + `jokivansagok.txt`. Admin „Album letöltése (ZIP)" és a galéria-link „Összes letöltése".
- Az ürítés a kvízválaszokat is törli, és a megerősítés rákérdez az albumra.

⚠️ A Firestore-szabályoknak engedniük kell: `config/revealSecret`, `revealState`,
`revealQuiz`, `revealQuizState`, és a `revealQuizAns` gyűjteményt.

Teszt: `node tests/reveal_extras_test.js` (titkos eredmény + maszk, az operátor nem
leleplezhet, kód-kapu, próba, leleplezés végig, hibás videó, később nyitott vetítő,
vendég → jóváhagyás → vetítő, Babaquiz végig, ZIP Python `zipfile`-lal ellenőrizve,
galéria- és rossz link). A `reveal_test.js` változatlanul zöld.

## Gender Reveal: polaroid-fal, papíros Babakvíz, időzített leleplezés (v10.433)
**Csak a Polaroid maradt** (az Áttűnés / Ken Burns / Kollázs és a módváltó kikerült), de
széles vásznon **több lap látszik egyszerre**, kis átfedéssel (`RevealBoardCard`):
- a helyek száma `revealBoardCount(w, h)` — az arányból (16:9 → 4) ÉS a szélességből
  (legalább 300 px / lap): álló telefonon 1, fekvő telefonon 2; és sosem több, mint a képek;
- a lap mérete és helye px-ben (`revealCardGeom`, `useRevealViewport`), **a vászonra
  szorítva** (a forgatott befoglaló félszélességével) — a szélső lap nem lóghat ki;
- minden váltás a **legrégebbi** helyre ejt (az új kerül felülre); a már kint lévő kép
  csak előre jön, nem kerül ki kétszer; induláskor a helyek gyorsan feltöltődnek;
- a jókívánság ugyanilyen lap (rózsaszín „papír", alul a küldő neve).
⚠️ A `revealDrop` animáció `--rot` CSS-változóval forgat vissza — a lap `left/top`-pal áll,
nem `translate(-50%)`-tel. Teszt-fogódzó: a mérést az ejtés (1,25×) UTÁN kell végezni.

**Telefonos vetítő:** a vezérlősáv EGY sorban marad, vízszintesen görgethető (`nowrap`),
keskenyen kisebb chipekkel; a QR ott nem jelenik meg.

**A videó a visszaszámlálás után indul** — a `<video>` már a számolás alatt betöltődik
(rejtve, `preload="auto"`), és a „0"-nál KÉZZEL indítjuk (`play()`); ha a böngésző a hangos
lejátszást nem engedi, némítva indul, és „🔊 Hang" gomb jön elő. Betölthetetlen videónál
egyenesen a robbanás jön.

### Babakvíz — papíron (a kapott PDF alapján)
`REVEAL_QUIZ_DEFAULT` = a játékmesteri lap **20 kérdése, A/B/C** (megoldókulcs:
`BBABCABBAACBBCAABBAA`), `REVEAL_QUIZ_BANDS` = a négy pontsáv. **Nincs QR és nincs telefonos
válasz** (a vendégoldalról is kikerült): mindenki papíron karikáz, az app csak lapoz:
**20 kérdés (`q`) → ugyanaz a 20 a helyes válasszal kiemelve (`sol`) → pontozás (`end`) → vége.**
- Lapozni a vetítőn lehet (`🍼 Babakvíz` gomb a sávban, alul ‹ Előző / Következő ›, ←/→,
  szóköz) ÉS az operátor telefonján — mindkettő a `revealQuizState`-et írja
  (`revealQuizStep` — EGY lépés-logika). Kérdezéskor a helyes válasz NINCS kiemelve.
- A kvíz-lap krém alapú, a papírlap színeivel (A kék · B sárga · C rózsa).

### Időzített leleplezés + sarok-visszaszámláló
- Admin → Leleplezés: **időpont** (`revealConfig.revealAt`, `datetime-local` → HELYI idő,
  ms) és **„Visszaszámláló a vetítő jobb felső sarkában"** (`revealConfig.countdownOn`).
  Ezek NEM titkosak (a vetítő olvassa), ezért a `revealConfig`-ba mennek, nem a secretbe.
- **⚠️ A szülő (Leleplező, saját kóddal) engedélye NÉLKÜL nem indul el.** Az
  „Engedélyezem a leleplezést" `revealState = { phase:'armed', run }`-t ír — eredmény NÉLKÜL.
  Az időpont előtt 10 mp-cel (hogy a „0" az időpontra essen) a vetítő maga olvassa ki a
  titkos eredményt, és `{ phase:'reveal', run:'<run>-go', … }`-t ír: több vetítőnél is
  ugyanaz az azonosító, tehát egyszer fut. Engedély nélkül az időpont elmúlik, a sarok
  „MINDJÁRT KIDERÜL"-t ír, és semmi nem történik. Későbbi engedélyre azonnal indul.
- A szülő az időpont előtt is indíthatja („Leleplezés most"), visszavonhatja az
  engedélyt, és van próba. Az admin „Visszaállítás" az engedélyt is törli.

### DNR admin PIN
A DNR központ admin-gombjának belépő kódja **`DNR_ADMIN_PIN = '202703'`** (v10.433-ig
bedrótozott `199509`). Ez NEM a Firestore `config/adminPin` (az az Admin felület saját
PIN-je, Rendszer fül) — a központ gombja ezt a konstanst nézi.

Teszt: `reveal_test.js` 4. blokk (4 lap 16:9-en, nincs ismétlés, nem lóg ki, átfedés;
telefonon 1 lap, egysoros sáv) és `reveal_extras_test.js` 3b (videó-előtöltés), 5b
(időzítés: engedély nélkül nem indul, engedéllyel magától, sarok-óra be/ki), 7 (a PDF 20
kérdése és kulcsa, lapozás vetítőn/operátoron/billentyűn, megoldás-kiemelés, pontsávok).
`adminpress_test` az új PIN-nel.

## Gender Reveal: 1–3 polaroid, 3/5/8 mp, krém felület, Szülők szerep (v10.434)
- **Polaroidok száma: 1 / 2 / 3** — a vetítő sávjában (`🖼 1/2/3`, `data-reveal-slotsbtn`),
  eszközönként megjegyezve (`boh_reveal_slots`, alap **3**). `revealBoardCount(pref, w, n)`:
  a választott szám, DE egy lap legalább 260 px (álló telefonon mindig 1), és több hely
  nincs, mint kép. A régi arány-alapú (akár 5 lapos) szabály megszűnt.
- **Idő: 3 / 5 / 8 mp** (`REVEAL_SECS`, alap 5).
- **Az egész vetítő a Babakvíz krém papírja** (`REVEAL_PAPER` + `RevealPaperBlobs` — a kvíz
  is ezt használja, EGY forrás): világos chipek sötét tintával (`REVEAL_INK`), fehér
  sarok-óra, halvány polaroid-árnyék. A visszaszámlálás is papíron megy; a videó fekete és
  a robbanás a kiderült szín marad. Leleplezés után a foltok a kiderült szín árnyalatait kapják.
- **⚠️ HIBA volt: a polaroid a Babakvíz FÖLÉ került.** A lap `z-index`-e minden váltással
  nő (`zRef`), a fal pedig nem zárta le a saját rétegét → ~30 váltás után átlépte a kvíz
  30-as rétegét. Javítás: a fal `zIndex:1` + `isolation:'isolate'`, és kvíz alatt nem is
  rajzolódik (`{!qstate && stage()}`). Új rétegnél ugyanez: ha a gyerekek z-indexe nő, a
  szülő zárja le.
- **Szerepek: Vetítő · Operátor · Szülők** (a „Leleplező" neve Szülők lett, azonosítója
  marad `trigger`). **A Babakvíz-lapozó (`RevealQuizControl`) a Szülőkhöz költözött**, a
  szülői kód mögé — az operátornál NINCS (ő a képeket kezeli). A vetítő saját kvíz-gombjai
  maradnak.

Teszt: `reveal_test.js` 4. blokk (alap 3 lap, 1/2/3 választó + megmarad, 3/5/8 mp, krém
háttér; a réteg-hiba reprodukálva: z > 30 után a kvíz-lapon `elementFromPoint` — a javítás
nélkül elbukik) és `reveal_extras_test.js` 7. blokk (az operátornál nincs kvíz-vezérlő, a
Szülőknél csak kóddal van, és onnan lapoz).

## Gender Reveal: Kisfiú/Kislány, telefonon távirányító, kvíz csak a Szülőktől (v10.435)
- **A kiírás „KISFIÚ!” / „KISLÁNY!”** (`REVEAL_RESULTS[].word`, a név `Kisfiú`/`Kislány`).
  A hosszabb szó miatt a robbanás felirata `min(26vh, 13vw)` + `nowrap` — a régi `22vw`
  8 betűvel kilógott volna.
- **⚠️ Telefonon a Vetítő szerep TÁVIRÁNYÍTÓ, nem vetít** (`RevealProjectorHost`: ha a
  rövidebb oldal < `REVEAL_PHONE_MAX` = 500 px → `RevealRemote`). A teljes képernyős
  portál iOS-en szétesett (a `position:fixed` réteg mögött a státuszsáv és a home-sáv a
  gyökér színét mutatta — `docs/safe-area.md`), és telefonon amúgy sem nézik. A
  távirányító sima képernyő a témával: idő 3/5/8, polaroid 1/2/3, Szünet/Folytatás,
  Következő ›.
- **A vezérlés KÖZÖS dokumentumon megy:** `config/revealProjector = { secs, slots, paused,
  next }`. A laptop vetítője is ezt írja a saját gombjaival (és a `localStorage`-ba is),
  és átveszi, amit a telefon ír. A `next` jelölő: minden ÚJ érték egy lépés; az első
  pillanatképet csak megjegyzi. ⚠️ A vetítő SAJÁT „Következő" gombja NEM írja a jelölőt —
  különben a visszaérkező pillanatkép még egyet léptetne. ⚠️ A Firestore-szabályoknak a
  `config/revealProjector` írását is engedniük kell.
- **A Babakvízt a vetítőről NEM lehet indítani** (a `data-reveal-quizbtn` kikerült) —
  csak a Szülők nézetből. Futó kvíz alatt a vetítő lapozó-gombjai maradnak.
- **A leleplezés-jelvény és a sarok-óra a felső gombsor ALATT** (`max(3vh, 74px)`):
  látható sávnál eddig rácsúsztak.

Teszt: `reveal_test.js` 4. blokk (390×844-en távirányító, nincs vetítés; a távirányító
írása a laptopon lapszámot vált, léptet, megállít) és `reveal_extras_test.js` 7. blokk (nincs
kvíz-gomb a vetítőn, a Szülők indítják) + 5b (a sarok-óra a gombsor alatt).

## Gender Reveal: tippek a kép alatt + számláló a vetítőn (v10.436)
Az operátor minden kép ALÁ bejelöli, ki mire tippelt: **👤 Személy** (1 tipp) vagy
**👥 Pár** (2 tipp — a pár két tagja máshogy is tippelhet). Ugyanarra koppintva a tipp
törlődik. Üzenetnél (`kind:'wish'`) nincs választó.

- **Adat a képen:** `revealPhotos/<id>.pair` + `.votes = ['boy'|'girl'|null, …]`
  (`revealVoteWrite`, `set`+`merge`; pár → személy váltáskor a tömb 1 elemre vágódik).
  Nincs külön gyűjtemény, tehát az ürítés a tippeket is viszi.
- **⚠️ Minden olvasás a `revealVotesOf`-on megy** (a `pair` szerint vág), a számolás a
  `revealVoteTally` — ez a vetítő, az operátor és a távirányító közös forrása.
- **Mi számít:** csak a VETÍTŐN lévő kép (jóváhagyott, nem rejtett). Egy kép elrejtése a
  tippjét is kiveszi a számlálóból — ami nem látszik, az nem is számít.
- **A vetítőn:** `RevealVoteMeter` alul középen (💙 szám — arány-sáv — szám 💗,
  „TIPPEK · N"). Csak ha van tipp; Babakvíz és leleplezés alatt nincs. A leleplezés után
  a kiderült oldal kiemelve („🎯"), a másik halványítva. ⚠️ Amíg a számláló látszik, a
  polaroid-fal a vászon felső `REVEAL_METER_ROOM` (86%) részén áll — különben a középső
  lap alja (a felirattal és a tippel) a számláló alá kerül.
- **A polaroidon is** látszik a tipp (💙/💗 a lap alsó sávjának jobb szélén).
- Az operátor a lista fölött, a távirányító a fejléc-kártyán írja ki az állást.

Teszt: `node tests/reveal_votes_test.js` (a számolás szabályai; az operátor-választó a kép
alatt, pár két sorral, store-írás és törlés; a vetítő élőben követi — tipp, törlés,
pár → személy, elrejtés; kvíz alatt nincs; a számláló alul középen; leleplezés utáni
kiemelés; távirányító).

### Az operátor csak feltölt, nem fotóz (v10.437)
Tulajdonosi kérés: az operátor a saját fényképezőjével, saját beállításokkal készíti a
képet, és utána tölti fel — az appból nem fotóz. Az operátor nézetből kikerült a
„📷 Fotó készítése" gomb és a `capture` inputja; egyetlen elsődleges gomb maradt,
**„🖼️ Képek feltöltése"** (`data-reveal-pick`, több kép egyszerre). **A vendég nézet
fotó-gombja MARAD** — ott a gyors, telefonos kép a cél.
Teszt: `reveal_test.js` 6. blokk (nincs `data-reveal-camera`, nincs `capture` attribútum,
a feltöltő `multiple`).

## Gender Reveal: a vetítőn nincs beállítás + a leleplezés fent középen (v10.438)
Tulajdonosi kérés: „A vetítőn ne legyen beállítási opció, az csak a szülők részén."
**Ez felülírja a v10.434–435 vetítő-gombjait és a telefonos távirányítót.**
- **A vetítő sávján csak: ‹ Vissza · darabszám · 🎬 Videó · ⛶ Teljes képernyő.** A Videó
  azért marad, mert a fájl a vetítő GÉPÉRŐL töltődik (máshonnan nem lehet). Kikerült: idő,
  polaroid-szám, QR, Szünet, Következő, „Leleplezés újra", és a kvíz-lapozó gombsor
  (`data-reveal-quiznav`). A billentyűk (→ ← szóköz F) maradnak. Szünetben a sáv csak
  jelez (`data-reveal-paused`).
- **Minden beállítás a Szülőknél**, a szülői kód mögött: `RevealProjectorPanel`
  (`data-reveal-parentctl`, a leleplezés és a Babakvíz között) — idő 3/5/8, polaroid 1/2/3,
  Szünet/Folytatás, Következő ›, vendég-QR látszik/rejtve, és a tippek állása. Mind a
  `config/revealProjector`-ba ír (`{ secs, slots, paused, next, qr }`); a vetítő CSAK
  olvassa (és a `localStorage`-ba menti tartaléknak). A „Leleplezés újra" a Szülők
  meglévő gombja (új `run` → minden vetítő újra lejátssza).
- **Telefonon a Vetítő szerep nem távirányító**, hanem tájékoztató (`RevealPhoneNote`):
  „a vetítő a laptopon fut, a beállítások a Szülők részen". A `RevealRemote` megszűnt.
- **A visszaszámláló és az eredmény-jelvény fent KÖZÉPEN** (`left:50%` + `translateX`),
  a gombsor alatt. ⚠️ A polaroid-fal a jelvény ALJA alatt kezdődik: a `topRef` mért
  alja (`topEdge`) a fal `top`-ja, és a `revealCardGeom` a maradék magassággal számol —
  különben a középső lap teteje a visszaszámláló alá csúszna.

Teszt: `reveal_test.js` 4. blokk (a sávon csak a három gomb; telefonon tájékoztató; a
közös dokumentumot a laptop követi), `reveal_extras_test.js` (a jelvény és az óra középen,
a fal alatta; a Szülők panelje ír; a kvízt a Szülők lapozója viszi végig),
`reveal_votes_test.js` 5. blokk (a panel kiírja az állást).

## Gender Reveal: az admin is kiürült, a videó a Szülőknél, a polaroid újra nagy (v10.439)
- **Az adminban CSAK a belépés és a titkos rész marad:** jelszó, eredmény, szülői kód,
  videó-link, + az állapot és a vészhelyzeti „Visszaállítás". Egy kártya
  (`data-admin-reveal-moved`) megmondja, hova került a többi.
- **A Szülők nézet (a kód után), sorrendben:** Leleplezés → ⏰ Időpont + visszaszámláló
  (`RevealScheduleCard`) → 🎬 Leleplező videó (`RevealVideoCard`) → Vetítő beállításai →
  Babakvíz lapozó + „✏️ Kérdések szerkesztése" (`RevealQuizEditBox` → `RevealQuizEditor`,
  a régi `AdminRevealQuiz`) → 🔗 Cím és linkek (`RevealLinksCard`; a cím első mentése is
  létrehozza a vendég/album kulcsot) → 📦 Album és ürítés (`RevealAlbumCard`).
  A kártyák közös elemei a modul-szintű `rv*` függvények (nem komponensek — v10.335).
- **A videó nem a vetítő gépéről jön többé**, hanem a Szülők töltik fel. Storage SDK
  nincs, ezért **darabolva a Firestore-ba**: `revealVideo/<vid>_NNN = { vid, i, d:<base64> }`
  (`REVEAL_VIDEO_CHUNK` = 690 000 bájt ≈ 920 KB base64 — az 1 MB-os dokumentum-korlát
  alatt), max. `REVEAL_VIDEO_MAX` = 60 MB. A `config/revealVideo` meta (`vid, n, name, type,
  size`) ⚠️ CSAK a teljes feltöltés után kapja meg a `vid`-et (addig `uploading:true`), így a
  vetítő félkész videót nem tölt be. A vetítő (`useRevealVideo`) a darabokból Blob-URL-t
  rak össze, és ez elsőbbséget kap az admin linkjével szemben. A Szülőknél **nincs
  előnézet** (ők sem nézik meg előre). ⚠️ A Firestore-szabályoknak a `revealVideo`
  gyűjteményt és a `config/revealVideo`-t is engedniük kell.
- **A polaroid újra nagy:** a v10.438 óta a fal a felső óra alatt kezdődik, és a lap a
  kisebb magasság 70%-át kapta → összement. `revealCardGeom(…, roomy)`: ilyenkor a maradék
  90%-a jár, középre igazítva. Mérve: órával és nélküle ugyanakkora (≈500 px 1280×720-on).

Teszt: `reveal_extras_test.js` 1. (admin csak a titkos rész; a Szülők kártyái és mentése)
és 3c. blokk (3 darab < 1 MB, a vetítő betölti, a leleplezés `blob:` videót visz, törlés);
`reveal_test.js` 4. (a vetítő sávján csak Vissza · Teljes képernyő) és 7. (ürítés a
Szülők kártyájáról).

## Gender Reveal: az operátor képei lapozóban, a legújabb elöl (v10.440)
A „A vetítőn" rács helyett **vízszintes lapozó** (`data-reveal-track`, `scroll-snap x
mandatory`): egy kép = egy teljes szélességű lap, ujjal oldalra húzva vagy az alsó ‹ ›
gombokkal (`data-reveal-slideprev/next`, közöttük `N / M`) lép.
- **A legújabb mindig az első** (`latest` = fordított sorrend), „1. kép" + LEGÚJABB
  jelöléssel. ⚠️ Új kép érkezésekor (feltöltés vagy jóváhagyás — az `at` friss lesz) a
  lapozó **visszaugrik az elejére**, különben az index elcsúszna, és az operátor a régi
  helyen egy másik képet látna.
- **A lap fejléce** (`data-reveal-slidehead`): felül „N. kép / M", jobbra az **Elrejt** és a
  **🗑** — már NEM a képen ülnek, így tippelés közben nem lehet véletlenül elrejteni/törölni.
- A kép **egészben** látszik (`objectFit:contain`, `clamp(220px, 46vh, 460px)` magas).
- **A tipp-választó nagyobb** (`RevealVotePicker`): a Kisfiú/Kislány gomb legalább 50 px
  magas, 16 px-es felirattal; a Személy/Pár váltó is nagyobb.
- A tesztfogódzók maradtak (`data-reveal-thumb`, `data-reveal-hide`, `data-reveal-del`,
  `data-reveal-votepick`) — minden lap a DOM-ban van, csak oldalra görgetve.

Teszt: `reveal_votes_test.js` 6. blokk (a legújabb elöl, a gombok a fejlécben és nem a
képen, ≥ 48 px-es tipp-gomb, „›" és húzás is lép, új képre visszaugrik az elejére).

### Az operátor nézet egy képernyőre fér (v10.441)
Bejelentés (iPhone-képpel): a kép 46vh-s fix magassága miatt a tipp-gombok és a lapozó
a képernyő alá csúsztak. Most:
- a görgő terület (`data-reveal-opscroll`) **oszlop-flex**, a belső oszlop `flex:'1 0 auto'`
  (legalább akkora, mint a képernyő), a lapozó `flex:'1 1 0'` a maradékot kapja, a kép
  (`data-reveal-slideimg`) pedig a lapon belül `flex:'1 1 0'` — **a kép magassága a
  kijelzőhöz igazodik**, a fejléc, a tipp-gombok és a ‹ › fix méretűek;
- ⚠️ a lapozó sáv sorai (`alignItems:'stretch'`) a sáv magasságát kapják, ezért a lap
  `display:flex` + a kártya `flex:1` — `height:100%` itt nem kell;
- a „Képek feltöltése" gomb vékony, egysoros (ikon a felirat mellett);
- ha mégsem fér ki (hosszú „Jóváhagyásra vár" lista), görget: a lapozó min. 360 px.
Mérve, páros tipp-móddal: 390×844 → kép 350 px, 375×667 → 173 px, mindkettő görgetés nélkül.
Teszt: `reveal_votes_test.js` 7. blokk.

## Babakvíz: két borító + ugrás bármelyik oldalra (v10.442)
A menet: **Borító (`cover`) → 20 kérdés (`q`) → Megoldások borító (`solcover`) → 20
megoldás (`sol`) → Pontozás (`end`)**. A kvíz eddig rögtön az 1. kérdéssel nyitott, és a
megoldások is szó nélkül kezdődtek.
- **EGY lineáris oldallista** (`revealQuizPages(n)`, `revealQuizPos(st)`): a léptetés
  (`revealQuizStep`, ±1) és az ugrás (`revealQuizGoto(st, pos, qs)`) ugyanazt a pozíciót
  használja — két külön logika elcsúszna egymástól. 20 kérdésnél 43 oldal.
- **Nem futó kvíznél az ugrás el is indítja** (új `run`, a kérdések lemásolva — mint az
  indításnál), így egyenesen a megoldásokhoz is lehet menni.
- **A Szülők lapozóján** „🔢 Ugrás oldalra" (alapból csukva): két rács (Kérdések: Borító +
  1–20 · Megoldások: Borító + 1–20) és a Pontozás; az aktuális oldal kiemelve
  (`aria-pressed`). A borítón az „‹ Előző" tiltott.
- **A borítók a vetítőn:** logó + nagy cím („Babakvíz" / „Megoldások"), a kérdés-borítón
  a kérdésszám és az A/B/C korongok a papírlap színeivel.
- ⚠️ A régi `phase:'q'` → `'sol'` közvetlen átmenet megszűnt: aki a lépés-logikához nyúl,
  a lista sorrendjét módosítsa, ne külön ágat írjon.

Teszt: `reveal_extras_test.js` 7. blokk (az első oldal a borító, a megoldások előtt is
borító, visszalépés a borítón át, az ugró-rács 7 oldala 2 kérdésnél, ugrás a 2.
megoldásra / a borítóra / a pontozásra, és nem futó kvíznél az ugrás elindítja).

## Gender Reveal: vendég-QR mindig, új beküldő oldal, üzenet-polaroid design (v10.443)
- **⚠️ A QR azért nem látszott, mert nem volt kulcs.** A `guestKey` / `albumKey` eddig
  CSAK mentéskor keletkezett (admin jelszó-mentés / Szülők cím-mentés). Most a
  **`revealEnsureKeys(cfg)`** a vetítő és a Szülők link-kártyája nyitásakor pótolja —
  csak a hiányzót írja, a meglévőt soha (különben a kint lévő QR-ok megszűnnének).
- **A QR-kártya felirata**: „Küldj képet vagy üzenetet!" + „jóváhagyás után kerül ide".
  ⚠️ A fal alja a QR FÖLÖTT van (`qrRoom`, a számlálóval közös `bottomCut`), és ilyenkor
  is a `roomy` geometria jár — a lapok szélesség-korlátosak, tehát nem lesznek kisebbek.
- **Vendégoldal** (`RevealGuest`, a téma színeivel): név-lépés („Küldj valamit a
  kivetítőre!"), utána **Kép / Üzenet fül** (`data-reveal-guesttab`). Az Üzenet fülön
  **élő polaroid-előnézet** (`RevealWishPolaroid`), alul **„Beküldéseid"** (`data-reveal-mine`,
  név szerint, „Jóváhagyásra vár" / „A kivetítőn"). ⚠️ A két rejtett fájl-mező a fülektől
  FÜGGETLENÜL a DOM-ban van — a fül-váltás nem viheti el a refeket.
- **Az üzenet-polaroid** (`RevealWishFace`, modul-szintű, a vetítő ÉS az előnézet közös
  arca): vonalas levélpapír rózsa → krém → kék átmenettel, rózsa margó, halvány nagy
  idézőjel, két kis lufi a sarokban; a lapon felül csíkos washi-szalag (`RevealWishTape`).
  A betűméretet a `revealWishFont(text, w, h)` adja (egy forrás).

Teszt: `reveal_test.js` 2. blokk (kulcs nélküli configon kulcs + QR a vetítőn),
`reveal_extras_test.js` 6. blokk (Kép fül alapból, élő előnézet a névvel, „Beküldéseid"
mindkét tétellel, a vetítőn ugyanaz az üzenet-arc).

## ⚠️ Gender Reveal Szülők: NÉGY FÜL, a jóváhagyott design szerint (v10.444)
A design-terv (artifact „Gender Reveal – Szülők design") beépítve. A régi hosszú, három
képernyőnyi oldal helyett: felül **állapot-sáv** (`RevealParentStatus`: időpont ·
engedély · kvíz/képfolyam), alul **fül-sáv** (`RevealParentTabs`, `data-reveal-ptab`):
1. **Leleplezés** (`RevealParentRevealTab`): sötét kártya nagy visszaszámlálóval →
   „Előkészületek" sorok (eredmény · időpont — a sorra koppintva nyílik a mező ·
   visszaszámláló-kapcsoló · videó: `RevealVideoRow`) → lent a gombok (a helyzettől
   függően: Engedélyezem / Leleplezés indítása / újra; Leleplezés most; Próba).
2. **Vetítő** (`RevealProjectorPanel`): előnézet-rajz, Szünet + Következő kép, EGY kártyán
   a képváltás / polaroidok (szegmens) és a QR (kapcsoló), tippek állása.
3. **Kvíz** (`RevealQuizControl`): az épp vetített oldal, ‹ + Következő, az ugró-rács
   MINDIG kint (Kérdések / Megoldások szegmens — `data-reveal-quiz-sec`), „Kérdések
   szerkesztése" teljes képernyős lapon (`data-reveal-p-quizedit`, NEM portál).
4. **Esemény**: cím, linkek (Másol, „Új linkek készítése" megerősítéssel), album, legalul
   szaggatott piros keretben az ürítés.

Ami mindenhol egységes, és amit könnyű elrontani:
- **A színek a DNR TÉMÁBÓL jönnek** (tulajdonosi kérés): `T.bg` háttér, `T.surface`
  kártya, `T.border` vonal, `T.mint` akció. FIX csak az állapot-tónus (`RV_TONES`: zöld =
  kész, borostyán = teendő, kék = folyamatban, piros = hiba) és a leleplezés sötét
  kártyája (`REVEAL_NIGHT`) — ezek jelentést hordoznak, nem lehetnek témafüggők.
- **Nincs „Mentés" gomb**: az időpont `onChange`-re, a kapcsoló koppintásra, a cím 450 ms
  késleltetéssel ment; mellette „Mentve" villan (`rvMsg`).
- **Az építőelemek függvények** (`rvRow`, `rvSwitch`, `rvSeg`, `rvPill`, `rvIconBox`,
  `rvIcon`, `rvBtn`), nem JSX-komponensek (v10.335). `rvRow` `onClick`-kel maga a sor gomb
  — ilyenkor a `right` NEM tartalmazhat gombot (beágyazott `<button>`).
- A fül **nincs megjegyezve** (`localStorage` nélkül): újranyitva a Leleplezés fül jön —
  különben a tesztek egymás fülállapotát örökölnék.
- A QR-kapcsoló EGY gomb (`data-reveal-ctl-qr` = `'1'`/`'0'`), nem két szegmens.

Teszt: `reveal_extras_test.js` 1. blokk (négy fül, mi melyik fülön van, nincs Mentés
gomb, a cím azonnal ment, az időpont a sorra koppintva nyílik, a kapcsoló ment), 7. blokk
(Kvíz fül, Vetítő fül, az ugró-rács két része). Mérve jade témán, 390×844: mind a
négy fül görgetés nélkül kifér.

## Gender Reveal operátor: a kép jól látható, a tipp-választó kicsi (v10.445)
A Szülők készletével (`rvBtn`, `rvCard`, `rvPill`, `rvIcon`) és a DNR téma színeivel.
- **A kép sötét háttéren** (`#16131C` — fotónézegető-szabvány, a kép ettől „kiemelkedik"),
  `contain`, a lapozó a maradék helyet kapja; **koppintásra teljes képernyő**
  (`data-reveal-oplightbox`, fekete, koppintásra zár). Az üzenet a közös
  `RevealWishPolaroid`-dal látszik (ugyanaz, mint a vetítőn).
- **A tipp-választó egy sor** (`RevealVotePicker`): `[👤|👥]` ikon-kapcsoló + Kisfiú /
  Kislány 40 px-es gomb; párnál egy „2. tipp" sor jön. Mérve 390×844-en, páros módban
  a kép 350 → **451 px**; a választó személynél 59 px.
- ⚠️ **A lapozó lapján `minWidth:0`** kell: a flex-elem alapértelmezett `min-width:auto`-ja
  a tartalomhoz (fejléc: sorszám, LEGÚJABB, név, Elrejt, 🗑) szélesítette a lapot, és a jobb
  széle (a „Kislány" gomb) levágódott. A LEGÚJABB jelvény ezért kisebb is.

Teszt: `reveal_votes_test.js` 6. blokk (36–44 px-es gomb, ≤ 64 px-es választó, teljes
képernyős nézet nyit/zár) és 7. blokk (páros módban a kép ≥ 400 px).

### Jóváhagyás: gomb + teljes képernyős lapozó (v10.446)
A jóváhagyásra várók csíkja helyett a feltöltés mellett **„Jóváhagyás N" gomb**
(`data-reveal-pendbtn`, csak ha van várakozó). Megnyitva a **`RevealPendingReview`**:
UGYANAZ a felület, mint az operátor lapozója — fejléc (sorszám, Fotó/Üzenet, beküldő),
nagy kép sötét háttéren / az üzenet a közös `RevealWishPolaroid`-dal, alul **Eldob** és
**Mehet a vetítőre**, legalul ‹ N / M ›. A sorrend a beküldésé (legrégebbi elöl).
- Döntés után a tétel kiesik, a lapozó ugyanott marad → a következő csúszik a helyére;
  ha elfogyott, a felület magától bezárul.
- ⚠️ Kiürüléskor a `review` állapot is visszaáll (effekt az operátorban) — különben egy
  később érkező beküldés **magától felnyitná** a felületet.
- NEM portál (`position:fixed` a szülő DOM-jában), a tesztek `#__side`-ből érik el.
Teszt: `reveal_extras_test.js` 6. blokk (gomb a darabszámmal, 1 / 2 → léptetés 2 / 2,
nagy kép + üzenet-polaroid, bezárul az utolsó után, új beküldés nem nyitja fel magától).

### Kompakt szerepválasztó + MINDENHOL a DNR AppBar (v10.447)
- **A szerepválasztó EGY kártya, három sor** (`data-reveal-roles` · ikon-csempe · név +
  rövid leírás · nyíl). A régi három nagy kártya telefonon nem fért ki — a Szülők lelógott.
- ⚠️ **A felső navigáció (AppBar) a DNR app egyedi része — tulajdonosi döntés: marad.**
  Saját fejlécet NE írj: a jóváhagyó felület (`RevealPendingReview`) és a Babakvíz
  kérdés-szerkesztő lapja is az `AppBar`-t használja (`onBack` = bezárás, `right` = a
  darabszám-pirula). A design-terv mockupjainak sima fehér fejléce csak vázlat volt.

## ⚠️ Szülők: a fül-sáv és a Leleplezés gombjai FIX alsó DOKKBAN (v10.448)
Bejelentés (iPhone-kép): „Az alsó rész szörnyen néz ki" — a fül-sáv a görgő oszlop
folyamában ült, iOS PWA-ban nem ért le a képernyő aljáig, és a Leleplezés fül gombjait
eltakarta. A javítás a Pub mintája (`docs/safe-area.md`):
- **`RevealParentTabs` portál a `body`-ba** (`data-reveal-pdock`, `position:fixed`,
  `bottom: calc(-1 * env(safe-area-inset-bottom) - 80px)` + ugyanennyi alsó padding) —
  a háttér a home-indikátor mögé is lefest, a fülök fölötte állnak.
- **A dokk felső része egy rés** (`data-reveal-pdockslot`, a `dockRef` callback-ref
  állapotba teszi): a Leleplezés fül a gombjait (`data-reveal-firepanel`) **ide
  portálozza** — így a fő akció mindig a hüvelykujj alatt van, és nem csúszhat a fül-sáv
  alá. A többi fül nem használja (a rés üres).
- **z-index 6600**: a tartalom fölött, de a megerősítő modal (`ActionModal` 9998) és a
  kérdés-szerkesztő lap (7000) ALATT — azok eltakarják a dokkot.
- A görgő terület alsó paddingja a fültől függ (Leleplezés: +220, a többi: +100), különben
  az utolsó kártya a dokk alá görgetődne.
⚠️ Tesztben a dokk a `body`-ban van, nem a `#__side`-ban — a szelektor `#__side` NÉLKÜL
kell, és a kattintás JS `.click()` (a teszt-oldalpanel 6500-as rétege alatt van).
Mérve iOS-szimulációval (402×812, 34 px home-sáv): a gombok alja = a fül-sáv teteje,
nincs átfedés.

## Gender Reveal: 1 kép + 1 üzenet / vendég, szülői jóváhagyás, vetítő-sarkok (v10.449)
- **Vendégenként EGY kép és EGY üzenet** (`REVEAL_GUEST_LIMIT`). ⚠️ Az azonosító
  **eszközönkénti** (`revealGuestId()` → `boh_reveal_gid`, a beküldésen `gid` mező), NEM a
  név — a „Nem te vagy?" névcserével különben új keret nyílna. Régi, `gid` nélküli tételnél a
  név számít (`revealGuestMine`). Elküldés után a fül „elküldve" kártyát mutat a saját
  beküldéssel és az állapotával (`data-reveal-guestdone`); a fájl-mező nem `multiple`, és az
  `onFiles` maga is ellenőriz (a rejtett mezőn át se menjen második). A küldés KÖZBEN is zár
  (`sending`) — a pillanatkép visszaérkezéséig egy második koppintás átcsúszna. **Eldobott
  (törölt) beküldés után újra küldhet.**
- **A Szülők is jóváhagyhatnak:** az állapot-sorban „N Jóváhagyás ›" gomb
  (`data-reveal-ppendbtn`, csak ha van várakozó) → UGYANAZ a `RevealPendingReview`, mint az
  operátornál. A jóváhagyás/eldobás közös helper: `revealApprove` / `revealRemove`.
  ⚠️ A body-ba portálozott dokk (v10.448) a fölé nyíló lapok alatt **eltűnik**
  (`!review && !sheet` — a kérdés-szerkesztő `onSheet`-tel szól fel), NEM rétegsorrenddel
  (v10.322 Pub-minta): a gyökér konténer stacking-contextje miatt a lap z-indexe nem
  feltétlenül győz.
- **A vetítőn fixen:** bal fent a képek (és üzenetek) száma (`data-reveal-tally`, benne a
  `data-reveal-count`), jobb fent — csak ha van — „N jóváhagyásra vár"
  (`data-reveal-pendbadge`). A vetítő ezért MINDEN tételt figyel (`useRevealPhotos(true)`), a
  sorrend a szűrt listából megy. A felső sor minden eleme `data-reveal-topm`: a fal a
  legalacsonyabb ALJA alatt kezdődik (a régi egyetlen `topRef` helyett). Kvíz és leleplezés
  alatt a sarkok nincsenek.
Teszt: `reveal_extras_test.js` 6b. blokk.

## Gender Reveal: Menü, Operátor, Jóváhagyás — a jóváhagyott design szerint (v10.450)
A design-vászon 5–8. táblája (Jéghegy témában rajzolva, a DNR fejléccel). A színek a
témából jönnek; FIX csak a szerep-csempék pasztell párja és az állapot-tónusok.
- **Menü** (`data-reveal-menu`, jelszó után): felül kártya az esemény címével és a
  leleplezés idejével (`data-reveal-menuwhen`, `revealFmtCoarse` — „még 2 ó 15 p", a sor
  csak a „ · " után törhet), alatta „MI LESZ EZ A KÉSZÜLÉK?" és a három szerep sorokban,
  mindegyiken a készülék-csip (`data-reveal-roledevice`), a Szülőkön lakat. Legalul a
  vendégeknek: „Olvasd be a kivetítő QR-kódját". ⚠️ A `RevealScreen` új hookjai (`now`) a
  vendég/album **korai return ELŐTT** állnak — utána hook-sorrend-hibával a galéria-link
  üres maradt (a teszt el is kapta).
- **Operátor:** a fejlécben a darabszám (`data-reveal-opcount`), alatta a sárga „N
  Jóváhagyásra vár" gomb + a tippek csipje. A lap: „N. kép" + LEGÚJABB, alatta ki · mikor
  (`revealAgo`), jobbra ikon-gombok (rejtés `eyeoff`/`eye`, törlés) — a kép sötét keretben,
  „Nagyítás" jellel. **A ‹ › nyilak helyett bélyegkép-csík** (`data-reveal-slidenav`, elemei
  `data-reveal-strip={i}`, az aktív `aria-current`), ami csak a SAJÁT sávját görgeti (az oldal
  nem ugrik). **A feltöltés fix alsó dokkban** (`revealBottomDock`, `data-reveal-opdock` — a
  Szülők dokkjának mintája, portál a body-ba), a haladásjelzővel együtt; a jóváhagyó lap és a
  nagyítás alatt eltűnik. Mérve 390×844, páros tipp-móddal: a kép 403 px, a csík a dokk fölött.
- **Jóváhagyás:** fejléc-pirula „1 / N" (`data-reveal-reviewpos`), a lapon a beküldő
  kezdőbetűs korongja (`revealAvatar` — szín a névből), neve, „Fotó · 1 perce". **A döntés-
  gombok a lap ALJÁN, fixen, az ÉPP látható tételre** (`data-reveal-reject` / `-approve`),
  fölöttük pöttyök (`data-reveal-reviewdot`). ⚠️ Tesztben: előbb oda kell lapozni
  (`decide()` helper a `reveal_extras_test`-ben), a gomb nem a laphoz tartozik.

## Gender Reveal: belépés KÓDDAL, kirakott számgombokkal (v10.451)
A közös belépő ÉS a Szülők kódja jelszómező helyett a közös `RevealCodePad`: pöttyök (annyi,
ahány jegyű a beállított kód) + 3×4 számbillentyűzet (`data-reveal-key="0"…"9"`,
`data-reveal-keyback`). Az utolsó jegy után **magától ellenőriz** (140 ms), hibánál
megrázza a pöttyöket és „Hibás kód"-ot ír. A **fizikai billentyűzet is megy** (számok,
Backspace, Enter — a laptopon a vetítőhöz), de csak ha nem egy beviteli mezőben gépelnek.
- ⚠️ **Régi, betűs jelszónál a szövegmező marad** (`revealIsNumCode`) — különben a
  számbillentyűzettel be sem lehetne lépni. Az admin mezője innentől csak számjegyet fogad
  (`inputMode="numeric"`, a nem-szám kiesik), és betűs régi értéknél figyelmeztet.
- A kód hossza a pöttyökből látszik — ez tudatos (ettől tud magától ellenőrizni).
- Tesztben: `p.keyboard.type('1234')`, utána **≥ 300 ms** várakozás (a késleltetett
  ellenőrzés miatt) — a régi `fill` + Enter a `data-reveal-pw` / `data-reveal-code` mezőre
  csak a betűs tartalék-ágon működik.
Teszt: `reveal_test.js` 1. blokk (gombok, pöttyök, hibás kód, a képernyő gombjaival és
billentyűzettel beírt jó kód, Backspace, betűs tartalék, az admin csak számot ment).

## Gender Reveal: a szervezői visszajelzés BAL ALUL, kicsiben (v10.452)
**Felülírja a v10.449 két felső sarok-csipjét.** A képszám (`data-reveal-count`), az
üzenetszám (`data-reveal-wishcount`) és — ha van — a várakozók száma
(`data-reveal-pendbadge`, borostyán szám + „vár") EGY halk csipben áll a vetítő bal alsó
sarkában (`data-reveal-tally`, ~24 px magas, 10–14 px betű, 80% átlátszóság). Ez a
szervezőknek szól („kell-e jóváhagyni"), nem a vendégeknek — ezért nem hivalkodó.
- A fal alja a csip FÖLÖTT van (`statusRoom` a `boardH`-ban, a számláló és a QR mellett a
  harmadik alsó foglalás). Felül nincs több sarok-elem (`data-reveal-topm` csak a középső
  jelvényen / órán maradt).
- A Szülői kód admin-mezője is figyelmeztet, ha a régi kód betűs: a Szülők belépője csak
  számkódnál ad számbillentyűzetet (`revealIsNumCode`).
Teszt: `reveal_extras_test.js` 6b. blokk (bal alul, kicsi, a fal fölötte; a Szülői kód
számbillentyűzeten).

## Gender Reveal: a visszaszámláló-kapcsoló a Szülők VETÍTŐ fülén (v10.453)
A „Visszaszámláló a vetítőn" kapcsoló (`data-reveal-p-countdown`, `revealConfig.countdownOn`)
a Leleplezés fül Előkészületek kártyájáról a **Vetítő fülre** került (`RevealProjectorPanel`,
a QR-kapcsoló alá) — a vetítő megjelenését állítja, nem a leleplezést. Az **időpont marad a
Leleplezés fülön**; ha nincs időpont, a kapcsoló alatt figyelmeztetés áll
(`data-reveal-p-countdownnote` — „Időpont nélkül nem látszik").
⚠️ Tesztben a belépő kódot csak a számbillentyűzet megjelenése UTÁN szabad gépelni
(`waitForSelector('[data-reveal-key]')`) — különben a leütések a semmibe mennek, és a teszt
billeg (`reveal_extras_test` `login()`).
Teszt: `reveal_extras_test.js` 1. blokk.

## Gender Reveal: „Tippek a vetítőn" kapcsoló (v10.454)
A Szülők Vetítő fülén (a QR-kapcsoló alatt): `data-reveal-ctl-votes` →
`config/revealProjector.votes` (alapból BE — hiányzó mező = BE). Kikapcsolva a vetítőn
**se az alsó számláló** (`meterOn` a `showVotes`-ot is nézi), **se a polaroidok tipp-jele**
(`RevealBoardCard` `hideVotes`) nem látszik. A tippek ettől még **számolódnak és
rögzíthetők** — az operátornál és a Szülők panelén az állás ugyanúgy látszik; ez csak a
vetítő megjelenése. Mint a többi vetítő-beállítás: a vetítő CSAK olvassa.
Teszt: `reveal_votes_test.js` 3. blokk (KI → semmi, BE → visszajön) és 5. blokk (a kapcsoló
a közös dokumentumba ír, a vetítő követi).

## ⚠️ Gender Reveal: a titkos rész is a Szülőknél — az adminban CSAK a belépő kód (v10.455)
**Felülírja a v10.439-et** („az adminban a belépés és a titkos rész marad"). Az admin
(`AdminReveal`) innentől egyetlen mezőt visz: a közös **belépő kódot** (`data-admin-reveal-pw`).
Az eredmény, a szülői kód, a videó-link és az állapot + Visszaállítás a Szülők Leleplezés
fülén áll, a **`RevealSecretCard`**-ban (`data-reveal-p-secret`):
- **Alapból CSUKVA**; az Előkészületek „Eredmény és kód" sorára (`data-reveal-p-secretrow`)
  koppintva nyílik — így a fül továbbra is kifér egy képernyőre.
- **Az eredmény MASZKOLVA** („●●● beállítva", `data-reveal-p-masked`), csak a 👁 Mutat
  (`data-reveal-p-peek`) után látszik — aki nem akarja tudni, ne lássa véletlenül. Koppintásra
  ment (`data-reveal-p-result`).
- **A szülői kód CSAK a „Mentés" gombra** (`data-reveal-p-codesave`, min. 4 számjegy) — egy
  félig begépelt, magától mentett kód kizárná a többieket.
- **A videó-link** 600 ms késleltetéssel ment; **YouTube-linkre figyelmeztet**
  (`revealIsYoutube`, `data-reveal-p-videowarn`): a `<video>` nem játssza le, ilyenkor fel kell
  tölteni a videót, vagy közvetlen .mp4 link kell.
- **Szülői kód nélkül** (friss telepítés) a Szülők belépője nem az adminhoz küld, hanem
  **ott helyben beállíttatja az elsőt** (`data-reveal-nocode` → `data-reveal-p-newcode`,
  „Kód mentése"). A közös belépő kód úgyis védi a szerepválasztót.
⚠️ Ez megfordítja a korábbi elvet („az eredményt a szülők sem látják") — tulajdonosi
döntés: a titkos rész kezelője a Szülők szerep (gyakorlatban egy megbízott szervező). Ezért
lett a maszk alapértelmezett.
Teszt: `reveal_extras_test.js` 1. blokk (az adminban nincs titkos mező; első kód a
Szülőknél, rövid kód tiltva; csukott kártya; eredmény → titkos doksi; YouTube-figyelmeztetés;
újranyitva maszkolva, Mutat után a Kislány kijelölve).

## Gender Reveal: lágy dobpergés, videó után nincs robbanás-képernyő, nincs videó-link (v10.456)
- **A dobpergés LÁGY** (`revealSoftHit` + `revealDrumroll`): sávszűrt (≈ 260 Hz, a dob
  „teste") + aluláteresztő zaj puha felfutással, alatta halk, erősödő 62 Hz-es dübörgés. A
  régi a 600 Hz FÖLÖTTI zajt engedte át hirtelen indítással — „nagyon éles" volt. Mérve
  (OfflineAudioContext): a magas-frekvenciás arány 1,18 → 0,02, a csúcs 0,58 → 0,17, az RMS
  kb. a kétharmadára — tompább ÉS halkabb, de nem némább.
- **Ha a videó LEMENT, a végén NINCS „Kisfiú/Kislány" robbanás** (`finishVideo` → `onDone`):
  a videó maga a leleplezés, utána rögtön a vetítő jön a kiderült színnel és a felső
  jelvénnyel. A videó-szakasz „Tovább ›" gombja is így zár. **Hibás / el nem induló
  videónál marad a robbanás** — különben semmi nem mondaná ki az eredményt.
- **A Szülők titkos kártyájáról kikerült a videó-link mező** (a videót feltöltik). A
  `revealSecret.videoUrl` a régi adatban maradhat — a vetítő ezért a **YouTube-linket
  figyelmen kívül hagyja** (`revealIsYoutube` a `vidSrc`-ben): nincs `<video>`, a robbanás jön.
- A Leleplezés fül sötét kártyáján a „Az eredményt ti sem látjátok" mondat kikerült —
  a szülők tudják az eredményt (v10.455).
Teszt: `reveal_extras_test.js` 3b2. blokk — egy valódi, 1 mp-es webm-mel
(`tests/fixtures/tiny_reveal.webm`, ffmpeg-gel készült) a szakaszok sorrendje
`count > video > none` (NINCS `boom`), és a vetítő a kiderült színnel folytatja; YouTube-
linknél nincs `<video>`, a robbanás jön.

## Gender Reveal: nagy (80 MB+) leleplező videó (v10.457)
A `REVEAL_VIDEO_MAX` 60 → **200 MB**. Egy 80 MB-os videó ~117 darab (≈ 107 MB base64 a
Firestore-ban). Két dolog kellett hozzá, nem csak a szám:
- **A feltöltés darabonként olvas** (`file.slice(...).arrayBuffer()`), nem `file.arrayBuffer()`
  egyben — az egész fájl + a base64-másolat egy telefon memóriáját vinné el. Darabonként 3
  próba (`revealRetry`), mert a telefonos net egy-egy írást elejthet.
- **A vetítő id alapján tölt** (`revealVideoPartId(vid, i)`), 4 szálon, darabonként rögtön
  visszafejtve — nem egyetlen ~110 MB-os `collection.get()`-tel. A sávon százalék látszik
  („🎬 videó töltődik… 40%"), a Szülőknél is („Feltöltés… 34% (40 / 117)").
⚠️ A darab-index 3 jegyű (`_NNN`) → legfeljebb 999 darab ≈ 690 MB; a plafon ezért nem
emelhető tetszőlegesen a padding nélkül.
Teszt: `reveal_extras_test.js` 3c. blokk — 85 MB-os fájl: 130 darab, mind 1 MB alatt, a régi
darabok törölve, és a vetítő „videó kész".


## Gender Reveal: hang, lágy átmenet a videó után, saját zene a visszaszámlálásra (v10.458)
- **A videó HANGGAL indul** (`v.muted = false`, `v.volume` = a Szülők hangereje). A hangerő
  `config/revealProjector.vol` (`REVEAL_VOLS` = 25/50/75/100%, alap 100%, `revealVolOf`), a
  Szülők Leleplezés fülén (`RevealVolumeRow`, csak ha van videó vagy zene). **Némítás opció
  NINCS** — tulajdonosi kérés: mindenképp legyen hang. Ha a böngésző mégsem engedi a hangos
  indítást, némítva megy, és KÖZÉPEN nagy „🔊 Hang bekapcsolása" gomb jön (`data-reveal-unmute`).
  ⚠️ A böngésző csak felhasználói koppintás után ad hangot: ha a vetítő oldalát újratöltötték és
  még senki nem nyúlt hozzá, a bal alsó szervezői csipben „🔇 koppints egyet a hangért" áll
  (`data-reveal-needtap`, `navigator.userActivation`).
- **Nincs éles vágás a videó után** (`outro` szakasz): a videó utolsó `REVEAL_OUTRO_FADE`
  (2,5 mp, rövid videónál a harmada) másodpercében a kép a kiderült pasztellbe, a hang a csendbe
  úszik (`data-reveal-videofade`, rAF). Utána a szín ~2,8 mp alatt **a polaroid-fal FÖLÖTT**
  oldódik fel, lágy konfetti-esővel (`RevealConfettiRain` — felülről hullik, nem robban),
  `REVEAL_OUTRO_MS` = 7 mp. ⚠️ A kiderült színt az `onLand` már az átmenet ELEJÉN beállítja
  (nem az `onDone`), különben a feloldódó szín mögött még a krém papír állna. Az outro alatt a
  réteg `pointerEvents:none`. A „Tovább ›" ugyanide visz.
- **Saját zene a visszaszámlálásra** (`RevealMusicRow`, a dobpergés HELYETT): `revealAudio/<vid>_NNN`
  + `config/revealAudio`, max. `REVEAL_MUSIC_MAX` = 20 MB. Ugyanaz a darabolt út, mint a videóé —
  a `revealUploadVideo` / `revealDeleteVideo` / `useRevealVideo` és a Szülők sora
  (`RevealMediaRow`) **gyűjtemény-paramétert** kapott (`coll`, a meta a `config/<coll>`). A zene
  az elejéről indul, az utolsó ~1,2 mp-ben elhalkul, a „0"-nál megáll; ha nem indul el, a
  dobpergés szól. ⚠️ A Firestore-szabályoknak a `revealAudio` gyűjteményt és a
  `config/revealAudio`-t is engedniük kell.
Teszt: `reveal_extras_test.js` 3b2. (`count>video>outro>none`, hanggal + 50%, a szín már az
átmenet alatt) és 3c. blokk (négy hangerő-fokozat némítás nélkül, zene-feltöltés külön
gyűjteménybe, a vetítő „zene kész", a zene a blobból szól a beállított hangerővel, törlés).

## ⚠️ Gender Reveal: a hang a leleplezés ELŐTT élesedik — nincs nagy „Hang bekapcsolása" gomb (v10.459)
**Felülírja a v10.458 középső nagy gombját.** Tulajdonosi kérés: amikor a videó már megy,
senki ne akarjon (és ne kelljen) interaktálni.
- **A `<video>` és az `<audio>` a VETÍTŐÉ, nem a show-é** (`vEl` / `aEl`, `data-reveal-video` /
  `data-reveal-musicel`, állandóan a DOM-ban, `display:none`). A `RevealShow` ezeket kapja
  propként, a „video" szakaszban maga kapcsolja láthatóra (`style.display`), lebontáskor
  megállítja és elrejti. A régi, link-alapú videónál a show adja meg a `src`-t.
  ⚠️ Ok: Safari elemenként engedi a hangos lejátszást (egy koppintásban elindított elem
  később is szólhat), Chrome dokumentumonként — egy a show-val együtt születő elem a
  „0"-nál már gesztus nélkül indulna.
- **Élesítés (`probeEl`)**: minden koppintáskor / billentyűnél és amikor a média betöltött
  (`onLoadedData`), a vetítő csendben elindítja az elemet hangosan, 0 hangerővel, és azonnal
  megállítja. Az eredmény `snd[src]` — a bal alsó szervezői csipben **🔊 hang kész** vagy
  **🔇 kattints egyet a hangért** (`data-reveal-sound` = `ok`/`off`). ⚠️ Leleplezés alatt nem
  próbál (`showRef`), különben megállítaná a már induló videót.
- **Újratöltött vetítő** (`navigator.userActivation.hasBeenActive` hamis) + van média →
  teljes képernyős **„▶ Vetítő indítása"** kapu (`data-reveal-startgate`): egy kattintás
  élesít ÉS teljes képernyőre vált. Leleplezés alatt nem jön elő.
- Ha a böngésző mégis megtagadja: a videó némítva megy, és csak egy **kicsi, halk 🔇** áll a
  bal alsó sarokban (`data-reveal-unmute`, < 40 px) — a nagy középső gomb megszűnt.
Teszt: `reveal_extras_test.js` 3d. blokk (valódi webm + wav: a csip „hang kész", a próba
után a videó áll és rejtve, a leleplezés hanggal, interakció nélkül indul, nincs nagy gomb;
`userActivation` nélkül a kapu megjelenik, egy kattintás után eltűnik és élesít).

## Gender Reveal: új logó — „Lufipár" (v10.460)
Tulajdonosi választás három javaslatból („A · Lufipár"): rózsaszín és kék lufi kicsit
egymásra fedve, a zsinórjuk egy kétszínű masniban fut össze, a DNR ikon-nyelvén (kék|narancs
félkör, talajvonal, fekete kontúr, fehér matrica-sáv). A régi rajz (szögletes zsinór, törött
kérdőjel) lecserélve.
- **Új fájlnév** (v10.424 szabálya): `assets/dnr_reveal_logo_app.png` (1024, fehér háttér —
  főképernyő-ikon, manifest, központ, admin) és `assets/dnr_reveal_logo_mark.png` (512,
  átlátszó — `REVEAL_LOGO`, nyitókép). A régi `dnr_reveal_app/mark.png` a repóban maradt (a
  tesztek feltöltési mintaképnek használják), de az app már nem hivatkozza.
- **Generátor: `node make_reveal_logo.js`** — SVG-ből Playwrighttal (nem PIL: sima görbék). A
  `make_unified_icons.py` `reveal()` rajza elavult, ne abból generáld újra.
⚠️ Egy már telepített Gender Reveal főképernyő-ikont semmi nem cserél ki — újra ki kell tenni.

## Gender Reveal: beépített visszaszámláló zene (v10.461)
Ha a Szülők nem töltöttek fel saját zenét, a dobpergés helyett a **beépített zene** szól:
`assets/reveal_countdown_music.mp3` (`REVEAL_DEFAULT_MUSIC`, 9,7 mp, 192 kbps). A forrás a
tulajdonos által küldött „10 Seconds Timer – 3D Countdown" (McZerrill). A 10 ütése a 10
számváltásra van igazítva: **0,55 mp levágva az elejéről, `atempo=1.03`**. Az ütések így
≈ 0,05 · 1,04 · 2,07 · … · 9,04 mp-nél szólnak. Feltöltött saját zene felülírja; törlése után
megint a beépített szól.
- **`useRevealMusic()`**: a feltöltött zene, vagy ha nincs, a beépített. A beépítettet is
  **Blob-URL-ként** adja (`fetch` → blob). A service worker cache-first válasza egy médiaelem
  Range-kérésére Safariban elakadhat. Ha a fetch nem megy (file://), a sima útvonalat adja.
  A `useRevealVideo` ehhez `metaLoaded`/`has`/`uploading` mezőt is visszaad.
- **⚠️ Nincs halkítás, ha a zene a „0” előtt magától véget ér** (`a.duration <= total + 0.3`).
  A régi 1,2 mp-es halkítás pont az utolsó ütést (9 mp) nyelte volna el. Hosszabb, saját
  zenénél a halkítás marad.
- A hangerő-sor (`RevealVolumeRow`) innentől mindig kint van, mert zene mindig van. A
  Szülőknél a sor „Beépített visszaszámláló zene", a vetítő csipje „🎵 alapzene kész".
- Újravágás: `ffmpeg -ss 0.55 -i src.mp3 -af "atempo=1.03,afade=t=in:d=0.02,areverse,silenceremove=start_periods=1:start_threshold=-60dB,areverse" -c:a libmp3lame -b:a 192k`.
  Tartalomcserénél **új fájlnév** kell (v10.424).
Teszt: `reveal_extras_test.js` 3c. blokk vége (törlés után a beépítettre áll vissza, 9–10,3 mp
hosszú, a Szülők felirata és a hangerő-sor).

## Gender Reveal: élő vetítés-link azoknak, akik nem tudnak eljönni (v10.462)
`?screen=reveal&live=<liveKey>`: jelszó nélkül nyílik, és **csak a vetítő** látszik,
élőben (képfolyam, Babakvíz, leleplezés). A kulcs a `config/revealConfig.liveKey`-ben ül.
A `revealEnsureKeys` a vendég- és az album-kulccsal együtt pótolja, az „Új linkek készítése"
mindhármat cseréli. A link a Szülők **Esemény** fülén áll (`data-reveal-p-liveurl`), a
vendég- és a galéria-link között.
- **Ugyanaz a `RevealProjector`, `watch` proppal** — nem másolat. A gyökéren
  `data-reveal-watch="1"`.
- **⚠️ A néző SEMMIT nem ír a közös dokumentumokba.** Nincs időzített indítás (a `<run>-go`
  írását a buli vetítője végzi), nincs `revealEnsureKeys`, a szóköz nem állít szünetet
  (`togglePause`), és a nyilak nem lapozzák a közös kvízt (`revealQuizWrite`). Csak az `F`
  (teljes képernyő) él. Enélkül egy távoli néző billentyűje megállíthatná vagy lapozhatná a
  buli kivetítőjét.
- **Telefonon is vetít.** A buli „Vetítő" szerepe telefonon tájékoztató (`RevealPhoneNote`),
  az élő link viszont egyenesen a `RevealProjector`-t rendereli. Távolról többnyire
  telefonon nézik.
- ‹ Vissza helyett „● ÉLŐ" jelzés (`data-reveal-livebadge`). A szervezői csipből kimarad a
  jóváhagyásra várók száma. A start-kapu „Élő vetítés indítása": egy koppintás kell, hogy a
  leleplezés hanggal menjen.
- Később nyitva ugyanaz a szabály, mint a vetítőnél: a már lezajlott leleplezést nem
  játssza le, rögtön a kiderült színt kapja.
Teszt: `reveal_extras_test.js` 9. blokk (kulcs, jelszó nélkül néző-mód, az elmúlt időpontú
engedélyezett leleplezést NEM indítja, a szóköz nem ír szünetet, nincs várakozó-szám, a
menet közben érkező leleplezés lejátszódik, telefonon is vetít, rossz kulcs).

### A média-állapot is a bal alsó csipben (v10.463)
A „🎵 (alap)zene kész” (`data-reveal-musicready`) és a „🎬 videó kész”
(`data-reveal-videoready`) a felső vezérlősávból a bal alsó szervezői csipbe
(`data-reveal-tally`) került, a hang-állapot után. Töltés közben a csip százalékot mutat
(„🎵 zene 40%”). Ezek a szervezőknek szólnak, nem a vendégeknek, ezért a felső sávon
csak a Vissza / ÉLŐ jelzés, a Szünet és a Teljes képernyő maradt. A csip leleplezés és
kvíz alatt nem látszik (`cornersOn`), tehát az állapotot a show előtt kell ellenőrizni.
Teszt: `reveal_extras_test.js` 3c. blokk (a jelzés a csipben van, a felső sávban nincs).

### A csipben a „kész" = ZÖLD, felirat nélkül (v10.464)
A bal alsó csipben a hang, a zene és a videó kész állapota **zöld** (`#1F6B50`, ugyanaz,
mint a `RV_TONES.ok` tintája), és nincs mögötte „kész" szó: `🔊 hang · 🎵 alapzene ·
🎬 videó`. Töltés közben a tinta színével és százalékkal áll („🎵 zene 40%"). A hang
hibás állapota marad piros, teljes mondattal („🔇 kattints egyet a hangért"), mert ott
teendő van. Teszt: `reveal_extras_test.js` 3c. blokk (zöld, és nincs „kész").

### v10.465 visszavonva (v10.466)
A v10.465 (bélyegkép a listákban, teljes kép a `revealFull` gyűjteményben) tulajdonosi
döntésre **visszavonva** — a kód a v10.464 állapotán áll, csak a verziószám lépett
(v10.466), hogy a már v10.465-öt futtató eszközök is frissüljenek. Ha valaki a v10.465
alatt töltött fel képet, annak a `revealPhotos` dokumentumában csak a bélyeg (≤ 800 px)
van, a teljes kép a `revealFull`-ban maradt — a vetítő ilyenkor a bélyeget mutatja.
Ha a memória-kérdés később újra előjön, a megoldás a git-előzményben van (`0bc4609`).

## Gender Reveal: 10 vagy 20 mp-es visszaszámlálás (v10.467)
A Szülők Leleplezés fülén (`RevealCountdownRow`, `data-reveal-p-countfrom`) választható a
visszaszámlálás hossza, és mindkettőhöz saját beépített zene tartozik (`REVEAL_COUNTDOWNS`):
- **10 mp · Óra** — `assets/reveal_countdown_music.mp3` (a v10.461-es, alap);
- **20 mp · Legyen Ön is milliomos** — `assets/reveal_countdown_milliomos.mp3` (a tulajdonos által
  küldött mp3, a végi csend levágva → 20,0 mp, 192 kbps).

A beállítás a közös `config/revealProjector.countdown` (10 | 20; hiányzó = 10, `revealCountdownOf`),
a vetítő CSAK olvassa — mint a többi vetítő-beállítás. Három helyen kell ugyanannak a számnak lennie:
- a show (`RevealShow` `countFrom` propja) — ettől számol vissza;
- a beépített zene (`useRevealMusic(cdown.music)` — váltáskor újratölt, a régi blobot elengedi);
- **az időzített indítás küszöbe** (`revealAt - cdown.s * 1000`) — különben 20 mp-es módban a „0"
  10 mp-cel az időpont UTÁN esne.

Feltöltött saját zene felülírja a beépítettet, a hosszt viszont a kapcsoló adja. A milliomos zene
20 mp-en belül magától véget ér, ezért nincs rajta halkítás (v10.461 szabálya).
Teszt: `reveal_extras_test.js` 3c2. blokk (alap 10, a választás a dokumentumba megy, a vetítő a
milliomos zenére vált, 20-tól számol 1-ig, vissza 10-re az óra-zene jön).

## Gender Reveal: felirat a kiderült színen + „KISFIÚ VAGY KISLÁNY?" (v10.468)
- **A videó utáni átmenetben (outro)** a pasztell szín és a konfetti fölött ott áll a
  „KISLÁNY!" / „KISFIÚ!" felirat az emojival (`data-reveal-outroword`, ugyanaz a stílus, mint a
  robbanásé). A szín ehhez tovább marad: `REVEAL_OUTRO_HOLD` = 5,5 mp (a régi 2,8 helyett), a
  `revealOutroFade` fele ideig teljesen áll. ⚠️ A felirat UGYANAZZAL az animációval halványul,
  mint a szín — külön időzítéssel a felirat a már átlátszó szín fölött, a képfal előtt lógna.
  A `REVEAL_OUTRO_MS` (7 mp) változatlan, így a konfetti a felirat eltűnése után is hull még.
- **A visszaszámlálás fejléce** „FIÚ VAGY LÁNY?" → **„KISFIÚ VAGY KISLÁNY?"**
  (`data-reveal-question`), ugyanaz a szóhasználat, mint az eredményé (v10.435).
Teszt: `reveal_extras_test.js` 3. blokk (a fejléc) és 3b2. blokk (az outro alatt „KISLÁNY!").

## Gender Reveal Szülők: a leleplezés gombjai EGY sorban (v10.469)
A dokkba portálozott gombsor (`data-reveal-firepanel`) egyetlen sor (`data-reveal-firerow`):
balra a **nagy fő gomb** (`flex:1`, 56 px — „Engedélyezem a leleplezést", engedélyezve
„Engedély visszavonása", időpont után / nélkül „Leleplezés indítása" / „újra"), mellette
két **kicsi, 76 px-es** gomb: **Most** (`data-reveal-fire`, `aria-label="Leleplezés most"`,
csak jövőbeli időpontnál) és **Próba** (`data-reveal-test`). A fő gomb felirata 390 px-en két
sorba tör (`lineHeight:1.15`) — ez szándékos, a két kicsi gomb így fér mellé. A görgő terület
alsó ráhagyása a Leleplezés fülön ezért 220 → 170 px.
Teszt: `reveal_extras_test.js` (egy sorban, a fő gomb a legszélesebb, a végén a „Próba").

## Gender Reveal Szülők: „A nagy pillanatig" fele akkora (v10.470)
A Leleplezés fül sötét kártyája (`data-reveal-phero`) ~136 → **~59 px**: EGY sor — balra a
felirat („A NAGY PILLANATIG" / „KIDERÜLT") és egy rövid mondat („A vetítő mutatja meg." /
„Engedélyezve · magától indul." / „A vetítőn újra lejátszható."), jobbra a visszaszámláló
(`data-reveal-pcount`, 24 px-es számok, 9,5 px-es egységek). A mondatok szándékosan rövidek:
a jobb oldali óra mellett hosszabb szöveg több sorba törne, és a kártya visszanőne.
Teszt: `reveal_extras_test.js` (≤ 72 px).

## Gender Reveal belépés: trimelt kód + útmutató a betűs kódhoz (v10.471)
Bejelentés (képpel): a belépőn számbillentyűzet helyett szövegmező állt. A `RevealCodePad`
CSAK számkódnál ad billentyűzetet (`revealIsNumCode`), a tárolt `revealConfig.password` tehát
nem tiszta számjegysor volt. Két javítás:
- **A tárolt kódot trimeljük** (`revealIsNumCode`, a `RevealCodePad` `code`-ja és a
  `RevealScreen` `pw`-je) — egy szóköz vagy sortörés a kód körül ne kapcsoljon vissza
  szövegmezőre („ 1245⏎” → számbillentyűzet, 1245 beenged).
- **Betűs (régi) kódnál a szövegmező MARAD** (különben senki nem tudna belépni), de fölötte
  sárga sáv mondja meg, hol kell számkódra cserélni (`data-reveal-legacypw`, `legacyWhere`
  prop: belépő → „Admin → Gender Reveal → Belépő kód”, szülői → „Szülők → Leleplezés →
  Eredmény és kód”). A beállítás helye NEM változott.
Teszt: `reveal_test.js` 1. blokk.

## ⚠️ DNR központ: nincs automatikus átugrás + a Games is kikapcsolható; Bingó-vendég (v10.472)
**A központ NEM ugrik át magától a Games-re**, ha csak az az egy app látszik. Korábban
ilyenkor (`others.length === 0` → `onOpen('home')`) a központ és vele az **admin gomb
elérhetetlen** lett, a Games „‹ DNR" gombja pedig rögtön visszadobott a Games-re.
Felülírja a v10.409 „ha csak a Games maradna, egyenesen a Games-t nyitja" szabályát.
- **A DNR Games is kikapcsolható**: `homeConfig.dnrApps.home` (Admin → Általános → DNR
  központ, a lista tetején külön sor: `data-admin-games-row`). A mester-kapcsoló
  („DNR appok a központban") ettől FÜGGETLEN — az csak a többi appot viszi.
- Ha egy app sem látszik: üres állapot (`data-hub-empty`), az admin fogaskerék ott is kint.
- A `?screen=games` deep link kikapcsolt Games mellett is nyílik (csak a kártya tűnik el).

**DNR Bingó „Ki vagy?" két részben** (csak a Bingóban — a Tipp e-mailes kódhoz, a Tortán
csapathoz kötött, ott marad a profil-rács):
- **Profilok** — lenyitható (`data-who-profiles`, alapból CSUKVA), benne a `data-who-pick` gombok;
- **Vendég** (`data-who-guestbox`) — név (`data-who-guestname`), vagy üresen **„Vendég N"**,
  gomb: `data-who-guest`. A vendég a `config/bingo` **`_guests`** térképébe kerül
  (`{ name, color, at }`, `g_…` azonosító) — ugyanabba a doksiba, mint a jelölések, így
  új Firestore-szabály nem kell. Az eszköz megjegyzi (`boh_bingo_guest`): újra belépve
  UGYANAZT a vendéget kapja (kártya és jelölések megmaradnak). Az Állásban „· vendég" jelöléssel.
Teszt: `node tests/hub_bingoguest_test.js`. Igazítva: `dnr_toggle_test` (a központ marad;
a mester-kapcsoló kereső kihagyja a Games sorát).

## ⚠️ DNR Bingó: szettek, korty, kör-alapú jelölés, 4×4-es kártya (v10.473)
Tulajdonosi kérés (OTP Gála): az előadók beszélnek, és ha elhangzik egy szó, **akinek a
kártyáján rajta van**, az iszik 1/2/3 kortyot; **mindenki maga jelöl**; a személyenkénti
kortyszám ÉS a teli kártya is számít. A foci-listát nem kellett átírni.

**Szettek** (`BINGO_PRESETS`: `foci` · `otp`). Az AKTÍV szett mezői a `bingoConfig` felső
szintjén ülnek (`title`, `titleEmoji`, `center:{e,t}`, `items:[{e,t,k}]` — a képernyő ezt
olvassa), a mentett szettek a `bingoSets[<id>]`-ben, az aktív a `bingoSetId`. Admin →
DNR Bingó: szett-csipek (`data-bingo-set`); váltáskor a mostani a `bingoSets`-be mentődik,
a cél onnan (vagy a presetből) töltődik, és **új kör** indul. Az OTP Gála preset a tulajdonos
táblázata: **18 szó** korty-értékkel.
- ⚠️ A `setBingoConfig` TELJES felülírás (`set` merge nélkül) — minden új mező a
  `buildPayload`-ban kell legyen, különben a Tipp/Tortán fül mentése kitörli.

**Korty** — tételenként `k` (1–3, `bingoK`), admin gomb `data-bingo-item-k` (1→2→3→1). A mezőn
jelvény (`data-bingo-k`); a saját sáv (`data-bingo-mysips`) és az Állás (`data-bingo-sips`) a
megjelölt tételek `k`-összegét mutatja. Teli kártya → `setCelebrate('full')`, az Állásban „TELI".

**⚠️ Kör-alapú jelölés** — a jelölés MEZŐ-pozíció, tehát listacserénél régen más tételekre
csúszott át (és nem volt mindenkit nulláző gomb). Most `config/bingo.r_<bingoRound>.<who>`
(`bingoMarkStore`); szettváltás és az admin „Új kör" (`data-bingo-newround`) új `bingoRound`-ot ír.
Kör nélküli régi config a régi, felső szintű mezőket olvassa (visszafelé kompatibilis).

**Kártyaméret a tételszámból** (`bingoGridOf`): 24+ → 5×5, középen a szett ingyen mezője ·
16–23 → **4×4, ingyen mező nélkül** · 16 alatt nincs kártya, hanem üzenet (`data-bingo-toofew`)
— ⚠️ régen 24 alatt CSENDBEN a foci-lista jött. Mindenki a teljes listából kap stabil, saját
válogatást (`bingoCardFor`). 4×4-en a leghosszabb szó szabja a betűt (`bingoCellFont`).
A foci-beégetések (DÖNTŐ, ⚽, „…a döntőben") a szettbe kerültek.
Teszt: `node tests/bingo_sets_test.js`.

### OTP Gála 2027: 24 szó, 5×5, középen „OTP Gála 2027" (v10.474)
A tulajdonos táblázata a TAVALYI Gála 18 szava — ehhez jött 6 új (Mesterséges intelligencia,
Kiberbiztonság, Bizalom, Csapatmunka, Stratégia, Köszönöm a figyelmet), így 24 → 5×5-ös kártya,
a középső ingyen mező: 🥂 **OTP Gála 2027** (a középső mező felirata max. 20 karakter).
- **A preset verziót kap (`pv`)**: a `bingoSets`-be egy RÉGEBBI verzióból mentett másolat
  helyett váltáskor a friss preset töltődik (`(saved.pv||0) < (preset.pv||0)`), és a váltás a
  betöltött szettet a verziójával együtt rögtön el is menti. ⚠️ Új preset-tartalomnál a `pv`-t
  emelni kell — különben aki egyszer már átváltott, a régi listát kapja vissza. A foci `pv`
  nélküli marad: a régi, kézzel szerkesztett foci-listát nem írja felül.
- Admin: „Alap lista visszatöltése" (`data-bingo-preset`) a beépített szett listáját tölti a
  szerkesztőbe (a Mentés viszi ki) — ha az OTP szett már a régi listával aktív.
Teszt: `bingo_sets_test.js` 5b. (24 szó, 5×5, a felirat) és 5c. blokk (a régi 18 szavas
másolat helyett a preset jön; a visszatöltés működik).

### Bingó: ki léphet be — Profil + vendég / Csak vendég / Csak profil (v10.475)
Admin → DNR Bingó, a láthatóság alatt: háromállású választó (`data-bingo-who`), a
`bingoConfig.bingoWho`-ba (`'both'` alap — a hiányzó mező is az, `'guest'`, `'profile'`;
egy forrás: `bingoWhoOf(cfg)`). **Azonnal ment** (`set`+`merge`, mint a láthatóság), és a
`buildPayload` is viszi — ⚠️ a teljes Mentés `set` merge NÉLKÜL, enélkül a következő mentés
törölné.
- **Csak vendég** — a „Ki vagy?" csak a Vendég dobozt mutatja (`data-who-profiles` nincs);
- **Csak profil** — a klasszikus, nyitott profil-rács (`data-who-pick` rögtön látszik), nincs
  vendég-belépés és nincs `data-who-split`.
- Egy elmentett, a módban nem engedett „who" (`bingoWhoAllowed` — a vendég-id `g_`-vel
  kezdődik) **visszakerül a választóra**: „Csak profil" mellett egy régi vendég nem marad bent.
  A már bent lévő vendégek jelölései és az Állás-soruk megmaradnak.
Teszt: `hub_bingoguest_test.js` D. blokk (a teljes Mentés tényleges lefutását is ellenőrzi —
a Mentés gomb csak módosítás után él, a teszt ezért előbb átír egy mezőt).

### Központ: a kör-ikon gyűrűje a KÉP FÖLÖTT (v10.476)
A kártya körének gyűrűje `inset box-shadow` volt a kör `span`-ján — az a tartalom ALÁ
festődik, ezért a négyzetes, fehér hátterű ikon (134 px, a sarka ~95 px-re a középtől) a négy
átlón kitakarta a 74–80 px-es gyűrűt („megszakad a kör"). Most a gyűrű külön réteg a kép
fölött (`data-hub-ring`, `position:absolute; inset:0`, `pointerEvents:none`), a kör
`data-hub-circle`. Teszt: `dnr_hub_test` — pixel-mérés a Bingó kör négy átlóján (a régi
buildon fehér → HIBA).

## Bingó: kártya-kinézet — Ikonos / Nagy szöveg / Kaparós (v10.477)
Admin → DNR Bingó → „Kártya kinézete" (`data-bingo-style`) → `bingoConfig.bingoCardStyle`
(`'icon'` alap, hiányzó mező is · `'text'` · `'scratch'`; `bingoStyleOf`). Azonnal ment (merge),
és a `buildPayload` is viszi (a teljes Mentés merge NÉLKÜL ír).
- **A két új változatban NINCS ikon, és a korty REJTETT** — a kipipálás fedi fel (az X helyén):
  Nagy szöveg → `+2 🍺` mentán; Kaparós → `2 KORTY`, a mező a **tét színére** vált
  (`BINGO_K_TONES`: zöld 1 · narancs 2 · piros 3 — FIX, mint a nehézség-színek). Felfedve a
  szó kicsiben, egy sorban marad alul. Mezők: `data-bingo-cellstyle`, felfedés: `data-bingo-reveal`;
  a `data-bingo-k` jelvény itt nincs (a tesztek erre építenek).
- **A betűméret MÉRT** (`bingoFitText`): a szót canvason méri (900-as súly, `bingoWordW`), a rács
  valódi szélességéhez (`gridRef` + ResizeObserver), és a sorszámot is nézi (a szöveg a mező
  magasságába is beférjen). A webfont betöltése után újramér (`document.fonts.ready` → cache ürítés).
  ⚠️ Becsült betűszélességgel „Csapatmunk|a" tört, és a hosszú szavak feleslegesen kicsik lettek.
- **Elválasztás** (`bingoHyphenCuts`): a magyar szótag-határon (mássalhangzó + magánhangzó ELŐTT,
  a kétjegyű betű — sz, cs, gy… — együtt marad), a legkiegyensúlyozottabb vágás, **puha
  kötőjellel** (U+00AD): a böngésző csak akkor tör ott, ha kell. Csak ha nagyobb betűt ad.
Teszt: `bingo_sets_test.js` 8. blokk (rejtett korty, nincs ikon, minden felirat befér, egyetlen szó
sem törik elválasztás nélkül — a detektor kipróbálva: egy túl nagy betűs „„Micsoda" 2 sort ad —,
felfedés + saját sáv, a kaparós szín, kontroll: az ikonos változatlan, az admin ír).

## OTP Gála: 36 szó, BINGÓ-korty, új kör hosszváltáskor (v10.478)
- **36 szó** (`BINGO_PRESETS.otp`, `pv:3`): a 24-hez +12 OTP-hez és gálabeszédekhez kötött szó
  (OTP Csoport, Simple app, Lakáshitel, Infláció, Kamat, Régió, Díj, Pénzügyi tudatosság, Jövő,
  Partnerség, Részvényesek, Tehetség). ⚠️ Miért nem 24: 24 mezőbe 24 szóból MINDENKINEK ugyanaz a
  24 kerül (csak más sorrendben), és a „csak az iszik, akinek a kártyáján van" szabály semmit nem
  szűr. 36-ból mindenki saját 24-et kap (`bingoCardFor(pid, 36).slice(0, 24)` — két játékos átlag
  ~16 közös szóval).
- **⚠️ A lista HOSSZÁNAK változása új kört indít** a Mentésnél (`roundN` = a futó kör tételszáma, a
  `persist` frissíti). A kártya-elrendezés a tételszámból jön, tehát 24 → 36-nál a futó kör pipái
  más szavakra csúsznának át. Azonos darabszámnál (elírás javítása, korty átírása) a kör marad.
  Mentés előtt figyelmeztet: `data-bingo-newround-note` („24 → 36 — mentéskor új kör indul").
- **BINGÓ-korty** — `bingoConfig.bingoLineSips` 0–3 (hiányzó = **1**, `bingoLineSipsOf`), admin:
  `data-bingo-linesips`, azonnal ment + `buildPayload`. Minden összejött sor N korty, és
  **beszámít a kortyösszegbe** (`sipsOf` = mezők `k`-összege + bingók × N — a saját sáv és az
  Állás is). A felugró gombja „+N korty 🍺" (`data-bingo-celebrate-ok`); a 0 a régi viselkedés
  („Fenékig!", nem számít bele). A teli kártya ünneplése változatlan.
  ⚠️ A `BINGO_LINE_SIPS` a `sipsOf` ELŐTT áll — utána deklarálva a ranglista-számítás TDZ-hibával
  elszállt (a képernyő üres maradt).
Teszt: `bingo_sets_test.js` 5b (36 különböző szó; két játékos más-más 24-et kap) és 9. blokk (alap /
Nincs / +2 BINGÓ-korty a sávban és a gombon; admin; hosszváltás → új kör, kontroll: azonos darabszám
→ a kör marad).

## Új téma: „OTP zöld" + Bingó használati útmutató (v10.479)
- **`THEMES.otp`** — a háttér az OTP márkazöldje (`#52AE30`), a tinta sötétzöld (`#0C2410`: a
  zöldön 5,9:1, fehér kártyán 16:1), az akció-szín (`mint`) mélyzöld `#1E7316` (fehér felirat
  6:1, és elválik a zöld háttértől). A `THEME_LIST`-ben „OTP zöld" néven — így az admin
  Általános → Témák lapján a közös és az apponkénti választóban is megjelenik. ⚠️ A nyitókép
  ES5-ös téma-táblájába is felkerült (`otp` sor a splash-szkriptben) — az a config ELŐTT fut,
  külön másolat; enélkül OTP témájú app a nyitóképen a meleg (warm) színt kapná.
- **A Bingó vendég-név mező** `T.bg` helyett `T.surfaceMuted` hátteret visel: OTP témán az
  alapszín erős zöld mezőt rajzolt a fehér kártyára.
- **`docs/otp_gala_bingo_utmutato.png`** — 3 lépéses plakát (1920×1080 @2×, OTP zöld):
  1. Nyomj a Bingóra (központ) · 2. Válassz nevet · 3. Mehet a játék — valódi, a buildelt
  `index.html`-ből Playwrighttal felvett képernyőkkel (OTP téma, OTP Gála szett, Kaparós
  kinézet). Ha a felület változik, a képernyőket újra kell venni.
Teszt: `contrast_test.js` (az `otp` téma is a körben — nincs 2,5 alatti kontraszt).

### OTP Gála: mikrofon nélkül (v10.480)
Az OTP Gála szett címéről lekerült a 🎤 (`titleEmoji:''`, `pv` 3 → 4); az üres emojinál a fejléc
csak a címet írja. ⚠️ A már AKTÍV szetten a mentett `titleEmoji` marad, amíg az admin nem nyúl
hozzá: Admin → DNR Bingó → „Alap lista visszatöltése" + Mentés (ez a 36 szót is hozza, és — mivel
a darabszám változik — új kört indít), vagy a Cím-emoji mező kiürítése + Mentés.
A plakát (`docs/otp_gala_bingo_utmutato.png`) is mikrofon nélkül készült újra.
Teszt: `bingo_sets_test.js` 5c. blokk (pv:4 + üres emoji; élő OTP szett 🎤-mal → visszatöltés után
a fejlécben nincs mikrofon).

## DNR a tortán: képek az estékről (v10.481)
Az Alkalmak listán minden este kártyáján „📷 Képek az estéről · N" sor (`data-torta-photos`), alatta
vízszintes bélyeg-csík (`data-torta-thumb`), koppintásra teljes képernyős nézegető
(`TortaPhotoViewer`, modul-szintű — `data-torta-viewer`, lapozás ‹ › / húzás / ← →, Esc zár).
- **Ki tölthet fel:** az este RÉSZTVEVŐI (`tortaParticipantIds` = a házigazda-páros + a két
  vendégpáros), és csak `canEdit` mellett (kódvédelemnél feloldás után). **Mindenki látja** a
  képeket — a kívülálló is. Több kép egyszerre (`multiple`), **egymás után** töltődnek fel
  (párhuzamosan egy telefon memóriája elfogyhat — mint a Reveal-nél).
- **⚠️ KÉT gyűjtemény:** `tortaPhotos/<id> = { ev, th, w, h, at, by, name }` — a bélyeg
  (`TORTA_THUMB_SIDE` = 420 px, ≈15–30 KB) + meta, ezt figyeli a képernyő (csak Tortán módban);
  `tortaPhotoFull/<ugyanaz az id> = { ev, src }` — a teljes kép (`revealCompress`, ≤ 900 000
  karakter), CSAK a nézegetőben, megnyitáskor töltődik le (`_tortaFullCache`). Így 50 kép sem
  tölt le 50 teljes fotót a lista megnyitásakor. A teljes kép íródik ELŐBB, így a listában csak
  olyan bélyeg jelenik meg, aminek megvan a párja.
- **Törlés:** csak a SAJÁT kép (`by === who`), két lépésben (`data-torta-photodel` ask → confirm),
  mindkét gyűjteményből.
- ⚠️ A Firestore-szabályoknak a `tortaPhotos` ÉS a `tortaPhotoFull` gyűjteményt is engedniük kell.
Teszt: `node tests/torta_photos_test.js` (feltöltés két gyűjteménybe azonos id-vel; a bélyeg kicsi és
a listában nincs teljes kép; vendég is tölthet, kívülálló csak néz; a nézegető a teljes képet tölti
és lapoz; csak a saját kép törölhető, két lépésben; kontroll: kódvédelemnél nincs feltöltés).

### Videó is az estéről (v10.482)
A „+ Kép / videó" gomb (`accept="image/*,video/*"`) videót is fogad, max. **`TORTA_VIDEO_MAX` = 100 MB**.
A Gender Reveal darabolt útján megy (Storage SDK nincs): `tortaVideoPart/<id>_NNN = { ev, vid, i, d:<base64> }`
(`REVEAL_VIDEO_CHUNK` ≈ 690 KB / darab, `revealVideoPartId`, `revealRetry`), a meta a `tortaPhotos/<id>`-ben:
`{ kind:'video', th, w, h, dur, n, type, size, at, by, name }`.
- **⚠️ A meta íródik UTOLJÁRA**, az összes darab után — a listában félkész videó nem jelenik meg. Hibánál a
  már felírt darabok törlődnek.
- **Bélyeg = poszterkocka** (`tortaVideoPoster`: a ~0,1 mp-es kocka canvasra, 420 px). Ha a böngésző nem tudja
  dekódolni (HEVC .mov asztali Chrome-on), a videó **bélyeg nélkül is felmegy** (`th:''`), sötét ▶ csempével —
  ezért a lista-szűrő `p.th || p.kind === 'video'`.
- **Darabonként olvas** (`file.slice`), egymás után; a gomb százalékot mutat („Feltöltés… 0/1 · 40%").
- **A nézegető** megnyitáskor 4 szálon tölti a darabokat (`tortaLoadVideo`), Blob-URL-be rakja
  (`_tortaVidCache`), és `<video controls playsInline>`-ot ad (`data-torta-viewervideo`). Töltés közben
  „Videó betöltése… N%", lejátszhatatlan formátumnál üzenet (`data-torta-videoload="bad"`). A videón
  húzás / nyíl nem lapoz (az a tekerésé).
- **Törlés:** a meta megy előbb (a listából rögtön eltűnik), utána mind az `n` darab.
- ⚠️ A Firestore-szabályoknak a `tortaVideoPart` gyűjteményt is engedniük kell.
Teszt: `torta_photos_test.js` 7. blokk (valódi webm: meta + 1 darab + poszterkocka; 1,5 MB → 3 darab < 1 MB;
dekódolhatatlan is felmegy; 101 MB → hiba, semmi nem íródik; a nézegető Blob-URL-ből lejátssza; törléskor a
darabok is eltűnnek).

### Feltöltés csak az este napján + rögzített e-mail a kódkérésnél (v10.483)
**Kép/videó csak az este NAPJÁN** tölthető fel: `tortaUploadWindow(ev)` = a nap 0:00-tól **másnap reggel
6-ig** (`TORTA_UPLOAD_GRACE_H` — egy 19 órás este éjfél után is tart), `tortaUploadOpen(ev, now)`. Időpont
nélkül nem. Előtte/utána a résztvevő üzenetet lát (`data-torta-photoclosed`: „…az este napján lehet
(december 2.)" / „A feltöltés lezárult"), a kívülálló nem; a meglévő képek mindig látszanak. ⚠️ A rejtett
fájl-mező **maga is ellenőriz** — egy nyitva felejtett képernyő a zárás után se töltsön fel.

**A kódos védelem e-mailje KÖTÖTT** (`boundEmail` = az admin profil-e-mailje, vagy ha nincs, az első
kódkéréskor megadott cím a `config/tippAuth`-ban). Kötött cím mellett **nincs e-mail mező**, csak a
maszkolt cím (`data-gate-email-locked`, `bohMaskEmail` → `s******e@gmail.com`), és a „Kód kérése /
Újraküldés" MINDIG oda küld. ⚠️ Ok: eddig bárki kiválaszthatta más profilját, beírhatta a saját címét, és
az „Újraküldés" a MEGLÉVŐ kódot az ő címére küldte — azaz átvehette a szerkesztést. A profil-e-mailt a kód
csak az ELSŐ kötéskor írja (meglévőt soha). Cím cseréje: Admin → Profilok (a profil-e-mail elsőbbséget kap).
Teszt: `torta_photos_test.js` 8. blokk, `node tests/codegate_email_test.js`.

### ⚠️ A Tortán MINDIG kódot kér, a pontok csak belépve látszanak (v10.484)
Tulajdonosi döntés („Csak belépve látszik"): `requireCode = mode === 'torta' || cfg.tippRequireCode` — a Tortán
a kapcsolótól FÜGGETLENÜL kódot kér (az admin Tortán fülén a kapcsoló helyett „Mindig be" csip
`data-admin-torta-codefixed`, csak a küldő URL szerkeszthető; a Tipp továbbra is a kapcsolót követi).
Kód nélkül (`tortaHide = mode === 'torta' && !unlocked`): a ranglista helyén `data-torta-rank-locked`, az esték
összpontja helyén 🔒 (`data-torta-evtotal-locked`), a vendégenkénti pontok és a saját pontozó kártya nincsenek
kint, a kód-kártya mindenkinek kint van (nem csak a vendégeknek). Kóddal belépve MINDENKI mindent lát — a
házigazda is. A képek kód nélkül is látszanak (nem pont).
⚠️ Ez megjelenítési rejtés: a `config/tortaScores` a böngészőbe ugyanúgy letöltődik (a bizalmi modell az app
többi részével azonos). ⚠️ Küldő URL (`tippMailUrl`) nélkül senki nem tud belépni → senki nem lát pontot.
⚠️ Tesztekben a Tortán-tesztek init-ben belépnek (`boh_tipp_code_p<i>` + `tippAuth` = `TESZT1`); a kódvédelmi
blokkok előtte törlik az adott profil kódját. Teszt: `torta_test.js` 7b. blokk.

### ⚠️ A Tortán a kódot NEM jegyzi meg (v10.485)
Bejelentés: egy közös telefonon a profilt átváltva is látszottak a pontok — a feloldás eszközönként,
profilonként a localStorage-ba ment (`boh_tipp_code_<pid>`). A Tortán innentől a feloldás CSAK a képernyő
memóriájában él (`sessCode = { who, code }`): **profilváltáskor (a visszaváltásnál is), újranyitáskor és a
„Kilépés" gombra** (`data-torta-logout`, a saját sávon) újra kéri. A Tipp a régi marad (megjegyzi — ott a
kód csak a szerkesztést védi, a tippek amúgy is nyilvánosak). A kód-mező Enterre is felold
(`data-gate-code`, `data-gate-unlock`), a profilváltó gomb `data-who-switch`.
⚠️ Tesztekben a Tortán-tesztek egy init-szkripttel minden megnyitáskor beírják a `TESZT1` kódot (mint egy
felhasználó); a kódvédelmi blokkok `window.__noAutoUnlock = true`-val kapcsolják ki. Teszt: `torta_test.js` 7c.

### Admin: e-mail csere → a régi belépő kód törlődik (v10.486)
Bejelentés: egy profilhoz elírt e-mail kötődött, és a kód oda ment ki. A cím az **Admin → Profilok**
szerkesztőjében javítható (a profil-e-mail elsőbbséget kap — v10.483), DE a kódkérő a MEGLÉVŐ kódot küldi
újra, tehát a rossz címen lévő kód érvényes maradt volna. Innentől a `saveProfileEdit` — ha az e-mail
ténylegesen változott (kis/nagybetű-érzéketlenül) — törli a `config/tippAuth.<pid>`-t (`set` + `merge` +
`FieldValue.delete()`), és a következő kódkérés ÚJ kódot generál az új címre. A mező alatt figyelmeztetés
(`data-admin-email-reset-note`), ha a cím eltér a mentettől. Csak az e-mail cseréje nullázza, a név nem.
Teszt: `node tests/profile_email_reset_test.js`.

### ⚠️ A házigazda a SAJÁT estéjének pontját nem látja a lezárásig (v10.487)
Bejelentés (képpel): belépve a házigazda a saját estéjén is látta a „0 / 200"-at. Ez volt az eredeti kérés
értelme — a kód (v10.484–485) azért kell, hogy tudjuk, ki néz. `ownHostHide(ev)` = Tortán mód + a belépett
profil csapata az este házigazdája + az este NINCS lezárva (`locked`). Ilyenkor:
- az este kártyáján a pont helyén 🔒 (`data-torta-evtotal-locked`), a vendégenkénti pontok nincsenek kint,
  helyettük „Ti vagytok a házigazdák — a pontokat az este lezárása után látjátok" (`data-torta-ownhost-note`);
- **a ranglistán a saját csapat kikerül a sorrendből**, és a lista végén, „–" helyezéssel és 🔒-tel áll
  (`data-torta-myhidden`, alatta `data-torta-myhidden-note`); a többiek helyezése nélkülük számolódik, érem
  nincs. ⚠️ Nem elég a számot elrejteni: a sorrend és az érem is elárulná az állást.
Ahol a csapat VENDÉG, ott mindent lát; az admin lezárása után a saját estéjét is. A `tortaStandingsAll` a teljes
lista, a `tortaStandings` a megjelenített. Teszt: `torta_test.js` 7d. blokk (kontrollal: lezárás után látja).

### DNR a tortán: „Elküldöm" gomb + a többiek egyéni pontja rejtve (v10.488)
- **A koppintás csak PISZKOZAT** (`tortaDrafts` állapot + `localStorage` `boh_torta_draft_<ev>_<who>` —
  újranyitva megmarad). Kimenni az **„Elküldöm"** gombbal megy (`data-torta-send`, `sendTortaRating`), és
  CSAK teljes (5/5) értékelés küldhető; addig `data-torta-sendhint`. Elküldve: „Elküldve" sáv
  (`data-torta-sent`, nem gomb). Lezárásig módosítható: a piszkozat eltér → „Módosítás elküldése", és amíg
  nincs elküldve, az ELŐZŐ számít (`data-torta-unsent`). Az írás a teljes rekord (`{ etel…ossz, at, sent:true }`,
  beágyazott `set`+`merge`). A régi `writeTortaRating` megszűnt; a jogosultság-őr a `canRate(evId)`
  (dátum, lezárás, vendég, `canEdit`) — a piszkozat-szerkesztés ÉS a küldés is ezen megy át.
- **Más vendég egyéni pontja a lezárásig nem látszik** (`data-torta-guestscore`, `data-torta-guestnum`):
  a saját számmal, a többieké csak „értékelt" / „folyamatban". Az este ÖSSZPONTJA továbbra is látszik
  (abból egyéni szám nem fejthető vissza). Lezárt estén minden egyéni pont kint van.
- ⚠️ Tesztben a pontozás után `send(p, ev)` kell — enélkül a store üres marad (`torta_test.js` 2–4. blokk).

## ⚠️ Kényszerített frissítés: a LEGÚJABB buildet hozza, a zárt appokat is eléri (v10.489)
Admin → Általános → Rendszer → „Kényszerített frissítés" (`config/forceReload = { ts }`). Eddig sima
`location.reload()` volt, és ez két okból nem volt elég:
- **a service worker stale-while-revalidate**: az újratöltés a gyorsítótárból a RÉGI `index.html`-t
  adta vissza, tehát a „frissített" app gyakran ugyanazt a verziót futtatta;
- **csak a nyitva lévő appok** kapták meg (`ts > _bohLoadTs`); egy zárt app a következő megnyitáskor
  semmit nem tudott róla.

Most a **`bohHardReload()`** minden cache-t töröl, frissíti a SW-t (`reg.update()`), és cache-törő
paraméterrel navigál (`?_fr=<ms>` — a HTTP-gyorsítótárat is megkerüli). Az `_fr`-t a head ELSŐ
szkriptje rögtön leveszi az URL-ről (a `screen` normalizálása mellett). Legfeljebb 2,5 mp-et vár a
takarításra, utána mindenképp navigál.

Az eszköz megjegyzi az utoljára teljesített kérést (**`boh_force_seen`**):
- `ts > seen` → **előbb** megjegyzi, aztán újratölt (ha a hálózat még a régit adná, nincs hurok);
- **friss eszköz** (nincs `seen`) egy a betöltés ELŐTTI kéréssel: csak megjegyzi — már az aktuális
  buildet futtatja;
- így egy zárt app a **következő megnyitáskor egyszer** újratölt.
⚠️ A v10.489 előtti buildet futtató, zárt eszközt ez még nem éri el (azon a régi logika fut) — az
első megnyitás után már igen.

Teszt: `node tests/force_reload_test.js` (friss eszköz, nyitott app `_fr`-rel és hurok nélkül, zárt app
egyszer, kontroll, a head megtartja a többi paramétert).

## Winter Wonderland: a DNR a tortán saját estéje — étlap + itallap a TV-re (v10.490)
Önálló DNR app (`screen === 'winter'`, deep link `?screen=winter`, aliasok: `winterwonderland`, `ww`,
`etlap`, `menu`; saját manifest, ikon — `node make_winter_logo.js`: hógömb fenyővel, a DNR
ikon-nyelvén). A központban a „DNR a tortán" után áll (`HUB_ORDER`), kapcsolója a szokásos
`homeConfig.dnrApps.winter`. A komponensek forrása: `patch_10_490_block.jsx`.

- **Jelszó: `WW_PASSWORD = '2027.03'`** (konstans). A kapu TV-barát számbillentyűzet ponttal
  (`data-ww-key`), a fizikai billentyűzet is megy (a vessző is pontnak számít), az utolsó jegy
  után magától ellenőriz. **Az eszköz megjegyzi** (`boh_ww_ok` = maga a jelszó — ha a jelszó
  változik, újra kéri); a TV-n a lakat-gomb (`data-ww-lock`) léptet ki.
- **Adat:** `config/winterMenu = { title, subtitle, food:[{ title, items:[{ name, desc, tag }] }],
  drinks:[…], guestKey, at }`. Amíg nincs mentett lista, a **mintatartalom** (`WW_DEFAULT_MENU`)
  látszik „Mintatartalom" jelzéssel. A szerkesztő (`data-ww-edit`, vagy az **E** billentyű) a
  jelszó mögött, a TV-n / laptopon; a név nélküli tétel és az üres szekció mentéskor kimarad.
- **QR → a vendég telefonja**: `?screen=winter&m=<guestKey>` — **jelszó NÉLKÜL**, csak olvasható,
  Étlap / Itallap füllel, élőben frissül. A `guestKey`-t az első TV-megnyitás pótolja (a meglévőt
  soha nem írja felül). Rossz kulcs → „Ez a link már nem érvényes".
- **A stílus FIX, nem témafüggő** (éjkék, jég, ezüst, arany; havazás canvason — `WinterSnow`,
  modul-szintű). Betűk **helyben** (`assets/fonts/greatvibes-*`, `cormorant-*`, OFL — `WW Script`,
  `WW Serif`), hogy a TV hálózati hiba esetén is a téli betűkkel rajzoljon. A Cormorant régies
  számait a gyökér `lining-nums`-ra állítja. A státuszsáv / `theme-color` a `WW_NIGHT`.
- **⚠️ A TV-n NINCS görgetés** (`useWinterFit`): a két lap betűszorzója (`--k`) addig zsugorodik,
  amíg mindkettő kifér; ha egy hasábban `WW_TWO_COL_BELOW` (0,68) alá menne, a lapok **két
  hasábra** váltanak (`data-ww-cols`), és a szorzó újraindul; vissza egy hasábra csak bő hely
  mellett (`worst > 2,15`), hogy ne billegjen. Álló kijelzőn / telefonon egymás alatt, görgetve.
- A vezérlők (Vissza · Szerkesztés · Teljes képernyő · Kilépés) **alul**, csak egérmozgás /
  billentyű után 3,5 mp-ig — a fejlécben a QR áll, oda nem lóghatnak rá. **F** = teljes képernyő,
  Wake Lock (a TV nem alszik el).
- ⚠️ A Firestore-szabályoknak a `config/winterMenu` írását is engedniük kell.

Teszt: `node tests/winter_test.js` (jelszó: rossz / gombokkal / billentyűzettel / lakat / régi
jelszó → újra kér; TV 1920×1080: két lap, QR a fejlécben, magától létrejött kulcs, nincs görgetés,
a vezérlők nem takarják a QR-t; 48 tételnél két hasáb és az utolsó tétel is a lapon; szerkesztő →
store → TV; telefon jelszó nélkül, fülek, élő frissítés, rossz kulcs; központ-kártya + vissza).
⚠️ A headless Chromium file:// alatt újratöltéskor néha elveszíti a localStorage-ot (az egész
appban, mérve) — a „megjegyzi" ellenőrzés ezért előre beírt értékkel nyit, nem újratöltéssel.

### Winter Wonderland: a kézírásos cím nem lóg bele semmibe (v10.491)
Bejelentés (képpel): a „Winter Wonderland" cím a „DNR A TORTÁN" feliratba lógott, és a két szó is
egymásba ért. A Great Vibes nagy „W"-jének hurka balra és felfelé kilóg a saját dobozából, ezért a
`getBoundingClientRect` nem látja.
- A cím **szavanként** áll (`wwTitleWords` → `data-ww-titleword`), flex-réssel (`WW_WORD_GAP` =
  0,36 em) — a szerkeszthető címre is, a TV-n, a kapun és a telefonon egyaránt.
- A felirat és a cím között hely van (`marginBottom` a feliraton, a cím `lineHeight:1.1`).
Teszt: `winter_test.js` 7. blokk — **pixel-mérés** (képernyőkép-különbség, minden rész külön
látszik, a halvány fényudvar kiszűrve): a szavak tintája között és a felirat alatt is ≥ 6 px.
A **kontroll** a régi beállítással (szóköznyi rés, szoros sor) méri az átfedést — enélkül a zöld
nem bizonyítana semmit.

## Winter Wonderland: Hógolyó-csata minijáték + a valódi fogások (v10.492)
**A TV-n** a vezérlősáv „Hógolyó-csata" gombja (`data-ww-game`, vagy a **G** billentyű) lobbyt nyit:
két csapat (`WW_TEAMS`: **Jégcsapok** kék · **Rénszarvasok** narancs), középen a QR („Csatlakozz"),
Indítás (`data-ww-sb-start`, Enter) → 3-2-1 → **30 mp** → eredmény („X nyert!", „Y: egy korty!",
legjobb dobó) → „Új csata" / „Vissza az étlaphoz" (Esc). Játék közben az étlap `visibility:hidden`.
**A telefonon** (a QR-link) a lobby indulására MAGÁTÓL a játékra vált (`WinterGuest`): név →
„Csatlakozom" → a **kisebb** csapatba ül (csapatcsere a lobbyban), **felfelé húzás = 1 hógolyó**
(lefelé / 30 px-nél rövidebb nem), **rázás = 2** (iOS-en engedély a Csatlakozom koppintásával).
Az „Étlap" gomb vissza, onnan a „csatlakozz" sáv (`data-ww-sb-open`) visz be újra.
- Adat: `config/winterGame = { phase:'off'|'lobby'|'count'|'play'|'end', run, dur, countAt, playAt,
  endAt, result }` és `winterThrows/<run>_<pid> = { run, pid, name, team, n }`.
- **⚠️ Csak a TV ír fázist**, a saját időbélyegeiből ütemezve (egy újratöltött TV is folytatja); a
  telefon csak a saját `n`-jét. A telefon órája a `play` VÉTELÉTŐL számol, nem a TV órájához.
- **⚠️ A telefon nem dobásonként ír**: 400 ms-onként feltölti az ÖSSZES dobását (`n`, nem
  növekmény — egy elveszett írás nem visz el dobást); a vége után a TV `WW_SB_SETTLE_MS`-ig vár.
- Új lobby = új `run`, a régi körök dobás-dokumentumai törlődnek; a már csatlakozott telefon
  ugyanazzal a névvel és csapattal magától újra beül (`boh_ww_name`, `boh_ww_team`, `boh_ww_pid`).
- Teszt-fogódzó: `window.__wwSbSpeed` (pl. 0.1) az egész ütemet skálázza.
- ⚠️ A Firestore-szabályoknak a `config/winterGame` és a `winterThrows` írását is engedniük kell.

**Az alapétlap a valódi menü** (`WW_DEFAULT_MENU`: Holly Jolly Camembert · Truffle Snow Pork ·
Winter Wonderland Cheesecake, az összetevők ` · `-tal), a felirat „DNR · The Winter Edition". Az
itallap még minta. Ez csak akkor látszik, ha a `config/winterMenu`-ben nincs mentett lista — egy
már mentett étlapot NEM ír felül. A szerkesztő leírás-mezője 180 karakterig enged.
Teszt: `node tests/winter_snowball_test.js`.

### Winter Wonderland: kreatív fogásnevek (v10.493)
Tulajdonosi választás: az előétel **Holly Jolly Camembert** (a leveles tészta karácsonyfa és a nap
alakú tészta, közepén sült camembert-tel — EGY tételként), a főétel **Truffle Snow Pork** (a fehér
szarvasgombás püré a „hó"; a „Tenderloin" szót a vendégek nem ismernék). A desszert marad
**Winter Wonderland Cheesecake**. Az itallap is a valódi: **Pezsgő & bor** (Pezsgő · Alkoholmentes
pezsgő · Bor) · **Koktélok** (két Baileys-alapú: White Christmas, Hot Cocoa Hug) · **Alkoholmentes
koktélok** (Rudolph's Punch, Frosty Apple Fizz) — a koktélok neve és összetevője JAVASLAT, a
szervezők a Szerkesztésben írják át. Ez az alapétlap (`WW_DEFAULT_MENU`) — egy már MENTETT
`config/winterMenu` felülírja, azt a TV-n a Szerkesztésben kell átírni.

### Winter Wonderland: a végleges itallap (v10.494)
A koktélok a tulajdonos OTTHONI készletéből (fotók alapján) állnak össze, és a felosztás alkohol szerint
megy: **Pezsgő & bor** (Pezsgő · Bor — bor CSAK alkoholos) · **Koktélok** (két Baileys-alapú:
**Merry Chai-stmas** — meleg, Kashmir chai + Baileys + méz + tejszínhab; **Nutcracker Cream** — Baileys +
amaretto + vodka + tejszín, JÉG NÉLKÜL: előre hűtött hozzávalók, fagyasztott pohár) · **Alkoholmentes**
(Alkoholmentes pezsgő · **Rudolph's Red Punch** — meleg almalé + fűszeres gyümölcstea + vörösáfonya-lekvár ·
**Frosty Elderflower Fizz** — hűtött bodzás-citrusos tea + alkoholmentes pezsgő, cukros perem). A
„Melegítők" szekció megszűnt. Ugyanaz a szabály: egy MENTETT `config/winterMenu` felülírja az alapot.

### Winter Wonderland: bor nélkül (v10.495)
A bor lekerült az itallapról; az első szekció neve „Pezsgő & bor" → **„Pezsgő"** (egy tétel: Pezsgő).
Az alkoholmentes pezsgő marad az Alkoholmentes szekcióban. Az alapétlap így 3 fogás + 6 ital
(`winter_test` 1. blokk). Egy MENTETT `config/winterMenu` ezt is felülírja.

## Kiegészítők: „Ország-Város" — Betű + Szó-ellenőrző (v10.496)
A Kiegészítők régi **Betűsorsoló** eszköze (`id:'letter'`) helyén az **Ország-Város** (`id:'ovfj'`,
`OvfjTool`) áll, két füllel (`data-ovfj-tab`):
- **Betű** — a változatlan `LetterDrawTool` (két új prop: `onLetter` a húzott betűt adja át,
  `onGoWord` a „Szó ellenőrzése X betűvel ›" link). Mindkét fül a DOM-ban marad (`display:none`),
  hogy fülváltáskor ne vesszen el a kihúzottak sora.
- **Szó-ellenőrző** (`OvfjWordCheck`) — betű (A–Z sáv, a húzott betű előválasztva), kategória
  (`OVFJ_CATS`, `boh_ovfj_cat`), a szó **beírva vagy bemondva** (Web Speech API, `hu-HU`; a
  mikrofon csak ott jelenik meg, ahol a böngésző tudja). Két lépésben ellenőriz:
  1. **kezdőbetű** — UGYANAZ a szabály, mint a játékban (`ovfjLetterOk`: ékezetes pár kétirányú,
     digráf egyirányú). Hiba → „Nem ér" + ok (`ovfjLetterReason`), és nincs hálózati kérés;
  2. **létezik-e + kategória** — a magyar Wikipédiából (`ovfjWikiLookup`: szócikk + első két
     mondat, átirányítással; neveknél az egyértelműsítő lap után a „(keresztnév)" alakot is
     kérdezi). A kategóriát kulcsszó dönti el a kivonatban (`OVFJ_CAT_HINTS`; a Tárgynál nincs
     ilyen, ott a szócikk elég).
- **⚠️ Négy kimenet, és a Wikipédia SOSEM mond „Nem ér"-t:** `ok` Érvényes · `warn` Talán (nincs
  szócikk / más kategória / többértelmű — „döntsétek el") · `bad` Nem ér (CSAK a kezdőbetű) ·
  `net` Kezdőbetű rendben (nincs internet). Egy hiányzó szócikk nem bizonyítja, hogy a szó rossz.
Teszt: `node tests/ovfj_tool_test.js` (a Wikipédiát a teszt szolgálja ki `page.route`-tal, a
mikrofont egy hamis `SpeechRecognition`). Igazítva: `gametools_test` (`data-tool-open="ovfj"`).

### Szó-ellenőrző: Wikipédia helyett Google keresés (v10.497)
Tulajdonosi kérés. **Felülírja a v10.496 2. lépését** (a Wikipédia-lekérdezés, `OVFJ_CAT_HINTS`, a négy
kimenet — mind kikerült). Most:
- **a kezdőbetűt az app dönti el** (változatlanul `ovfjLetterOk`): rossz → „Nem ér", és NINCS Google;
- **jó betűnél megnyílik a Google** új lapon (`ovfjGoogleUrl`): a szó + a kategória szava
  (`OVFJ_GOOGLE_HINT`: „bécs város", „béla férfinév", „béla női név"…; Tárgynál és Híres embernél csak
  a szó). A létezést és a kategóriát a TÁRSASÁG dönti el — a Google-t az app nem tudja kérdezni
  (fizetős API-kulcs kellene, és a kulcs a böngészőben ülne).
- ⚠️ **A lap csak felhasználói gesztusra nyílik magától** (Ellenőrzés gomb, Enter). A bemondott szónál
  (`onresult`) nincs gesztus, a böngésző blokkolná → ott csak a kártya „Keresés a Google-ben" gombja.
- ⚠️ **`window.open` `'noopener'` NÉLKÜL**, az openert utólag vágjuk el: a `noopener` jellemzővel a
  `window.open` MINDIG `null`-t ad, és nem tudnánk, hogy megnyílt-e. Letiltott felugró ablaknál a kártya
  nem állítja, hogy „Megnyitottam", a gomb ad linket (`data-ovfj-google`).
Teszt: `tests/ovfj_tool_test.js` (a `window.open`-t rögzítő stubbal; a külső kérések naplózva — Wikipédia
nem megy ki).


## Új játék: „Benji kedvence" — földrajz-kvíz a saját telefonon (v10.498)
Önálló, szobás játék, mint a Blackjack (`id:'benji'`, `category:'Egyéni'`, `dnr:true`,
`observer:true`, `stake:null`). A host nagy képernyője mutatja a QR-t, a kérdést, az órát
(`BohTimer bar`), a számlálót („KÉRDÉS 3 / 10") és hogy KI válaszolt már (`BenjiAnsweredRow`) —
azt, hogy MIT, nem. Mindenki a saját telefonján válaszol ugyanarra a kérdésre (4 gomb). A
felfedés a lejáratkor vagy ha mindenki válaszolt jön; a host lép tovább („Következő kérdés").
- **Kérdéstípusok:** Főváros · Zászló (`assets/flags/<iso>.svg`, flag-icons, MIT — emoji
  zászló helyett, mert Windowson az emoji zászló két betű) · Népesség (4 sáv) · Térképvázlat.
- **Pontozás:** jó válasz +1 pont a játék saját tábláján; rossz válasz / kifutás **1 korty**,
  `onLiveDrinkUpdate`-tel ÉLŐBEN, már szorozva (`× drinkMult` — ⚠️ az élő csatorna NEM szoroz).
  A végén a győztes(ek) partipontot kapnak: `onResult` → `onAdvance({}, pm)` — a kortyot itt
  NEM könyveljük újra.
- **Segítség** (két rossz választ vesz el, `benjiHelpRemoved` — determinisztikus kérdés +
  játékos szerint): az ELSŐ ingyenes, utána mindegyik 1 korty (`helps` számláló a szobában).
- **Beállítások** (`BenjiConfigSheet` → `gameMeta.benjiConfig`, `benjiCfgOf`): régiók,
  kérdéstípusok (legalább egy marad), ismertség ★–★★★★ (ez NEM a parti nehézsége), kérdések
  száma, **idő kérdésenként**, **segítség be/ki**.
- **Szoba:** `benjiState = { gameIdx, phase:'lobby'|'q'|'reveal'|'end', qi, qs, secs, help, qAt,
  joined, scores, drinks, helps, res }` — CSAK a host írja (optimista visszhang `tok`-kal);
  `benjiJoined` (arrayUnion); `benjiAns.<pid> = { qi, a, h, tok }` — a telefon csak a sajátját.
  A kérdéssor egyszer készül (`benjiBuildQuestions`) és lemegy; a telefon órája a kérdés
  MEGÉRKEZÉSÉTŐL számol (a host órája más eszközön jár). A host is játszhat (HostPickScreen →
  a fejléc váltójával a telefonos nézetbe lép). Offline: egy telefon, a kérdés körbejár.
- **Adat:** `benji_countries.txt` (iso|név|főváros|lakosság millióban|régió|ismertség), a
  patch ágyazza be (`BENJI_RAW`). A lakosság KÖZELÍTŐ, ezért a sáv-határ ±15%-án belüli
  ország nem kap népesség-kérdést (`benjiPopNear`); a „-" főváros (Palesztina) és a névből
  kitalálható főváros (Mexikóváros) nem kérdés; a majdnem egyforma zászlók
  (`BENJI_LOOKALIKE`: Románia–Csád…) nem kerülnek egy kérdésbe.
- **Körvonalak:** `assets/benji_shapes_v1.json` (164 ország, 100×100-as SVG path, lustán
  töltve — `benjiLoadShapes`, a játék indulásakor előre). Generátor: `make_benji_shapes.js`
  (Natural Earth). ⚠️ A `BENJI_SHAPE_IDS` lista PONTOSAN az asset kulcsai (a patch számolja,
  a teszt őrzi); a pöttynyi szigetállamok kimaradnak. Tartalomcserénél új fájlnév (`_v2`).
- Ikon + banner: `python3 make_benji_icon.py`.
Teszt: `node tests/benji_test.js` (adat, generátor 900 kérdésen, host + két telefon 250 ms-os
késéssel végig, offline, beállítások). Igazítva: `stake_test` VART_NULL, `gameorder_test` és
`dnr_button_test` DNR-köre (hét játék).
A `roomcreate_fn_test` a játéklistán előbb kikapcsolja a DNR-módot (v10.348 óta tartósan piros volt — a Lóverseny csak a teljes listán van).

## Benji kedvence: a válasz módosítható + a lejárati könyvelés javítva (v10.499)
- **A válasz módosítható**, amíg **van idő ÉS nem válaszolt mindenki** (`canChange` a
  `BenjiObserverView`-ban): beküldés után a többi opció nyomható marad, a telefon „másikra is
  nyomhatsz" sort ír (`data-benji-sent="open"`). A telefon maga számolja, hogy mindenki válaszolt-e
  (`allIn` — a szoba `benjiAns`-a + a SAJÁT helyi válasza); ekkor lezár (`data-benji-sent="locked"`,
  minden opció tiltva), és a host fél másodperc múlva felfed. A host oldalon nem kellett változás:
  a `benjiAns.<pid>` felülíródik, a felfedés a legutolsót könyveli. A segítség továbbra is csak a
  válasz ELŐTT kérhető. Offline (egy telefon, egy válaszoló) nincs módosítás: az egyetlen válasz
  már „mindenki", tehát a szabály szerint rögtön felfed.
- **⚠️ Hiba volt (v10.498): a lejáratos felfedés a kérdés ELEJI válaszokkal könyvelt.** Az időzítő
  a `reveal` closure-t az effekt lefutásakor rögzítette (deps: `phase, qi, allAnswered, qAt`), és
  egy részleges válasz egyiket sem változtatja. Ha valaki válaszolt, de nem mindenki, lejáratkor a
  válaszolót is „Kifutott"-nak vette (korty, pont nélkül). Most `revealRef` — az időzítő mindig a
  legfrissebb `reveal`-t hívja. Új időzített akciónál ugyanez: ne a closure-t add a `setTimeout`-nak.
Teszt: `benji_test.js` — 1. kérdés: rossz → módosítás jóra (a store-ban a módosított áll), majd
mindenki válaszolt → a telefon lezár; 4. kérdés: módosítás után lejár az idő, és Kecsi pontot kap.
A régi (closure-os) időzítővel a 4. kérdés blokkja elbukik (`{"p1":3,"p2":3}`).

## Benji kedvence: megfejtés-kártya + a telefon is mutatja, ki mire szavazott (v10.500)
- **`BenjiAnswerCard`** (modul-szintű, a host ÉS a telefon UGYANEZT rajzolja) a felfedéskor a
  kérdés-lap alatt áll: zászló + „MEGFEJTÉS" + a pontos adat — főváros („X fővárosa: Y"),
  népesség („X lakossága: kb. 36,6 millió", alatta a sáv és a főváros), zászló/körvonal („Ez X
  zászlaja / körvonala", alatta a főváros). Kérdés közben SEHOL nincs kint.
- **A népesség KÖZELÍTŐ** (a forrás millióban tárolja), ezért „kb."; a magyar alak a
  `benjiFmtPop` (220 ezer · 9,1 millió · 145 millió · 1,41 milliárd).
- **A telefon is avatarokat mutat** az opciókon felfedéskor — a host felfedésének eredményéből
  (`benjiState.res`), nem a `benjiAns`-ból: az a kör közben módosulhat, a `res` a könyvelt állapot.
  Az avatar fehér gyűrűt kap (a zöld/korall gombon a hasonló színű különben beleolvad).
  Tesztfogódzó: `[data-benji-who]` (azonosítók vesszővel), `[data-benji-answer]`,
  `[data-benji-answer-value]`.
Teszt: `benji_test.js` 1. kérdés — kérdés közben nincs megfejtés/avatar; felfedéskor a megfejtés a
hoston és mindkét telefonon a pontos értékkel, és mindkét telefon mutatja, ki mire szavazott.

## Benji kedvence: Nehezítés — nehéz szinten a megfejtés körüli országok (v10.501)
Új beállítás: **Nehezítés** (`benjiConfig.level` = `easy` / `mid` / `hard`, alap `mid` = a régi
viselkedés). A **rossz válaszokat** választja ki — a kérdezett országokat továbbra is az
**Ismertség** szűri, a kettő független:
- **Könnyű** — más földrészről, ismert (★★-ig) országok: könnyen kizárható;
- **Közepes** — ugyanarról a földrészről, hasonló ismertséggel (a v10.498 óta így);
- **Nehéz** — a megfejtés **szárazföldi szomszédai** (a 6 legközelebbiből sorsolva), és ha nincs
  belőlük 3 (szigetország, kevés szomszéd), a **legközelebbi** országok. Budapest mellé így Bécs /
  Pozsony / Belgrád jön, a fővárosnál, a zászlónál és a körvonalnál egyaránt.
- A **népesség-kérdésre nem hat** (a négy sáv fix) — a beállítás-sor ezt ki is írja.

**Adat: `BENJI_GEO`** (`benji_geo.txt` → beágyazva `BENJI_GEO_RAW`): `ISO|szél|hossz|szomszédok`.
Generátor: `make_benji_geo.js` (Natural Earth, a közös határvonalakból `topojson.neighbors`; a
középpont a LEGNAGYOBB sokszögé, tehát az anyaországé). ⚠️ A tengerentúli területen át adódó
„szomszéd" (Franciaország–Brazília Francia Guyanán át) 6000 km fölötti középpont-távolságnál
kiesik. A távolság `benjiDist` (gömbi, km). A zászló-hasonlóság (`BENJI_LOOKALIKE`) és a
körvonal-lét szűrője minden szinten él.
Teszt: `benji_test.js` 2. blokk — 197 ország földrajzi adata; az átlagos távolság nehéz (~960 km)
< közepes (~3200) < könnyű (~8500); nehéz szinten ahol van ≥ 3 szomszéd, a rossz válaszok mind
szomszédok; könnyű szinten mind más földrészről; Budapest példa; a beállító lap „Nehéz" gombja.

## Benji kedvence: új kérdéstípus — Pénznem (v10.502)
`BENJI_TYPES` ötödik tagja: **`cur`** (💰 Pénznem, „Mi a pénzneme?"), az alapértelmezett típusok
között. Adat: `benji_currency.txt` → beágyazva `BENJI_CUR_RAW` (`ISO|kód|rövid név|teljes név`,
ugyanabban a sorrendben, mint a `benji_countries.txt` — a patch ellenőrzi). Zimbabwe kimarad
(`-`: a ZiG mellett az USD a valódi fizetőeszköz).
- **⚠️ A válasz-gombon a RÖVID név (a „család") áll** — dollár, frank, euró, rúpia… —, és a négy
  opció ebben KÜLÖNBÖZIK. A teljes név („kanadai dollár") a nevével kiadná magát, ezért az csak a
  megfejtés-kártyán jelenik meg, a valutakóddal („Kód: HUF").
- **Árulkodó pénznem** (`benjiCurGiveaway`: a rövid név az ország nevével kezdődik vagy benne van —
  afgáni, boliviano, leone) → az az ország nem kap pénznem-kérdést.
- A zavaró válaszokat a **Nehezítés** ugyanúgy válogatja (nehéz szinten a szomszédok pénzneme: a
  forint mellé euró / lej / dinár / hrivnya), csak az azonos „családú" ország kimarad.
- Bulgária 2026 óta euró. Ha egy ország pénzneme változik, a `benji_currency.txt`-t kell javítani,
  és újrafuttatni a patch beágyazását.
Teszt: `benji_test.js` 2. blokk (3600 pénznem-kérdés három szinten: 4 különböző család, helyes
megfejtés, nincs árulkodó; a forint-példa; a megfejtés-kártya szövege).

## Benji kedvence: emelkedő segítség-ár + csúszkás népesség (v10.503)
- **A segítség ára:** az első ingyenes, a második 1 korty, a harmadik 2, … — `benjiHelpCost(eddigi)`
  = az addig felhasznált segítségek száma; a gomb felirata (`benjiHelpLabel`) ugyanebből jön, a
  könyvelés (`reveal`) is. A `helps` számláló a szobában (játékosonként, az egész játékra).
- **Népesség-kérdés: Sávok vagy Csúszka** (`benjiConfig.popMode` = `bands` alap / `slider`, a
  beállító lapon csak akkor látszik, ha a népesség be van kapcsolva). Csúszkás módban:
  - a kérdés `{ t:'pop', o:[], a:-1, sl:1 }`; minden ország jöhet (a sáv-határ közelsége itt nem számít);
  - a telefonon `BenjiPopSlider`: **logaritmikus** skála 10 ezertől 1,5 milliárdig, két értékes jegyre
    kerekítve (`benjiSlToVal` / `benjiValToSl`), „Tipp beküldése" gomb; a tipp a `benjiAns.<pid>.a`
    mezőben SZÁM (millióban). Amíg nem válaszolt mindenki, módosítható (mint a gomboknál);
  - **csak a legközelebbi nyer** (abszolút eltérés; pontos döntetlennél mindegyik) +1 ponttal, a
    többiek 1 kortyot isznak (× nehézség), mint egy rossz válasznál; segítség nincs;
  - felfedéskor `BenjiSliderBoard`: mindenki tippje eltérés szerint sorban, a nyertes 🎯-val —
    a host ÉS a telefon is (a `benjiState.res`-ből);
  - **offline** (egy telefon, egyszerre egy válaszoló) nincs kihez mérni: ott a ±25%-on belüli tipp
    számít találatnak (`BENJI_SL_SOLO_TOL`).
⚠️ Tesztben: a `HostPickScreen` PORTÁLBA renderel — a „nem játszik" gombot a teljes dokumentumban
kell keresni, nem a host konténerében. A levett (DOM-ból kivett) React-gyökerek időzítői tovább
futnak: egy későbbi blokk saját `onLiveDrinkUpdate`-tömböt kapjon.
Teszt: `benji_test.js` 4b. blokk (ár-tábla, generátor, szobás csúszkás kör két telefonnal, offline
csúszka) és 5. blokk (a „Népesség-kérdés" sor).

## Benji kedvence: új kérdéstípus — „Hol készült a kép?" (v10.504)
`BENJI_TYPES` hatodik tagja: **`photo`** (📷, „Melyik országban készült a kép?"), az alapértelmezett
típusok között. A válaszok országok (mint a zászlónál), a Nehezítés ugyanúgy válogat.
- **Adat:** `benji_places.txt` → beágyazva `BENJI_PLACES_RAW` (69 helyszín, 54 ország):
  `ISO|angol Wikipédia-cikk|helyszín|város|tipp1|tipp2|tipp3|Commons-fájl (opcionális)`. Egy országnak
  több helyszíne is lehet, a kérdés a helyszín indexét viszi (`q.p`). ⚠️ A tipp nem nevezheti meg
  az országot (a teszt a név tövére szűr).
- **⚠️ A kép JÁTÉK KÖZBEN töltődik a Wikimediáról** (`benjiPlaceImage`, minden eszköz maga, `origin=*`):
  előbb a megadott Commons-fájl, aztán a cikk képei — csak **JPEG, szabad licenc** (`BENJI_FREE_LIC`),
  ≥ 500 px, a logó / térkép / címer / zászló kimarad (`BENJI_NOT_PHOTO`), és a helyszín nevét viselő
  fotó kerül előre (a Wikipédia ábécérendben adja a cikk képeit). A kép alatt a fotós + licenc.
  A következő kérdés képe előre töltődik (`benjiPreload`). **Ha nem jön kép** (nincs net, 429): üzenet,
  és a tippekből is kitalálható.
- **Fokozatos tippek:** a kérdés idejének 25 / 50 / 75%-ánál jön elő egy-egy (`benjiHintsShown`) —
  a host a saját órája, a telefon a SAJÁT órája szerint; felfedéskor mind a 3 + „A kép helye: …".
- A képeket az app nem tárolja (a repóban nincs fotó) — a fejlesztői környezetből a Wikimedia
  rate-limitel, ezért a helyszínek fájlnevei nincsenek előre ellenőrizve; a futásidejű választó erre épül.
Teszt: `benji_test.js` 3b. blokk (a Wikimediát a teszt szolgálja ki `page.route`-tal).

## Benji kedvence: gyorsasági pontozás — mint a Kahootban (v10.505)
Új beállítás: **Gyorsasági pontozás** (`benjiConfig.speed`, alapból KI; a lap alján, a Segítség alatt).
Bekapcsolva a jó válasz **500–1000 pont** (`benjiSpeedPts(ms, totalMs)`): azonnal 1000, lineárisan
csökken, az idő végén 500. A rossz válasz / kifutás változatlanul 1 korty (× nehézség), a csúszkás
népesség-kérdésnél a legközelebbi kap pontot ugyanígy, a saját válaszideje szerint.
- **A válaszidő a telefon SAJÁT órája szerint** megy (`benjiAns.<pid>.ms`, a kérdés megérkezésétől —
  a hálózati késés nem bünteti); **módosításnál az utolsó számít**. Offline a host a `qAt`-tól mér.
- A beállítás a kezdéskor lemegy az állapotba (`benjiState.speed`), mint a `secs` / `help`.
- **Külön számláló a találatokra**: `benjiState.hits` — gyors módban a tábla `N pont` + `k / n helyes`,
  sima módban a régi `k / n`. A nyertes a legtöbb PONTOT gyűjtő (partipont +1, mint eddig).
- A felfedés a pontot és az időt is kiírja (host-sor: `+960 pont · 1,2 mp`, telefon: „⚡ 1,2 mp alatt").
Teszt: `benji_test.js` 4c. blokk (képlet, két telefon: a gyorsabb több pontot kap és nyer) és 5. blokk.

## Benji kedvence: csúszkás népesség — lejáratkor a csúszka ÁLLÁSA számít (v10.506)
Ha valaki elkezdte húzni a csúszkát, de nem nyomta meg a „Tipp beküldése" gombot, lejáratkor az
számít, **ahol a csúszka áll**. Beküldés után továbbhúzva is az aktuális állás számít.
- A telefon mozgatáskor (150 ms késleltetéssel) felírja az állást: `benjiAns.<pid> = { qi, a, h, ms,
  sv, svms }` — az **`sv`** a csúszka állása, a `svms` a mozgatás ideje (gyors módban ez a válaszidő).
  ⚠️ Az `a` (beküldött tipp) ettől NEM változik, és az `a:null`-os rekord **nem számít válasznak** a
  „mindenki válaszolt"-hoz — különben az első mozdítás felfedné a kérdést.
- A host könyvelése csúszkás kérdésnél az `sv`-t olvassa (`slOf`), ha nincs, az `a`-t. Offline a host
  saját csúszkája számít, ha megmozdították (`offSlMovedRef`). A csúszkához NEM nyúló játékos
  változatlanul „Kifutott".
- `res.<pid>.auto` jelzi, hogy nem a beküldött érték ment be — a telefon kiírja: „A csúszka állását
  vettük: …". Kör közben: „Ha lejár az idő, a csúszka állása számít."
- ⚠️ A legutolsó ~150 ms mozdítás a host lejárata után érkezhet, és akkor nem számít.
Teszt: `benji_test.js` 4d. blokk.

## ⚠️ Benji kedvence: a képes kérdés csak akkor indul, ha MINDENKINÉL betöltött a kép (v10.507)
Bejelentés: Androidon a játékos nem látta a képet, csak a szöveg/válaszok jöttek. Két változás:
- **A képet a HOST keresi meg, és a címét leküldi** (`benjiState.pimg = { qi, srcs, credit }`) — a
  telefonok nem kérdezik maguk a Wikimedia API-t (egy wifin sok telefon kérése könnyen 429-et kap).
  Csak ha a host nem talált képet (`srcs:[]`), próbálja a telefon a saját feloldást.
- **Tartalék-címek**: `srcs` = a 960-as bélyeg, egy 500-as bélyeg, az eredeti fájl. A `benjiLoadImg`
  sorban próbálja (12 mp / cím), és a TÉNYLEGESEN betöltött címet adja; a kérdés-lap azt rajzolja
  (`benjiReadyImage`, `BenjiPhoto given=…`). `referrerPolicy="no-referrer"`.
- **Új fázis: `prep`** (`benjiPhaseFor(q)` — csak a `photo` kérdés kapja): az óra még NEM fut, a
  kérdés nem látszik. A telefon betölti a képet → `benjiReady.<pid> = qi`; a host a saját betöltése után
  (a játszó host a saját betöltésével számít) és ha minden `joined` kész → `phase:'q'`, friss `qAt`.
  Hibás betöltésnél is jelez (ott a tippekből kell kitalálni). **20 mp után akkor is indul**
  (`BENJI_PREP_MAX`), és a hoston van „Indítás most" gomb — egy beragadt telefon ne állítsa meg.
- A host „Kép betöltése… N / M kész" + avatarok; a telefon „Nálad kész — várjuk a többieket…".
- A lobby-init a `benjiReady`-t is nullázza.
Teszt: `benji_test.js` 3c. blokk (1/2 kész → vár, se kérdés, se óra; a második jelzésre indul; a 960-as
bélyeg 404 → a telefon az 500-ast rajzolja).

## Benji kedvence: 3-2-1 minden kérdés előtt + a host-játékos órája a hostéval egyezik (v10.508)
- **3-2-1 visszaszámlálás** (`BenjiCountdown`) minden kérdés előtt, a hoston és a telefonokon is —
  közben se kérdés, se óra, se válasz-gomb. A `qAt` a **jövőbe** mutat (`most + benjiCountMs()`, 3 mp),
  és a `benjiState.cd`-ben a hossz is lemegy. Képes kérdésnél a betöltés (`prep`) UTÁN jön.
  Teszt-fogódzó: `window.__benjiCountMs` (a `benji_test` alapból 0-ra állítja, a 4e. blokk 1500-zal méri).
- **A telefon** a kérdés megérkezésétől + `cd`-től számol (`qStart`); a válaszidő (`ms`, gyors mód) is ettől.
- **⚠️ A host saját játékos-nézete (`fixedId`) a host `qAt`-jából számol**, nem a megérkezéstől: a
  nézet csak az átváltáskor mountol, és addig a régi `seenRef` az átváltás pillanatát vette kezdetnek —
  a host-játékosnak teljes idő járt, a többieknek már fogyott. Ugyanaz az eszköz, tehát a `qAt` pontos.
Teszt: `benji_test.js` 4e. blokk (3 → 2 → 1, utána a kérdés; a host 1,5 mp után átvált → az órája
ugyanott tart).
