// v10.498 — „Benji kedvence": földrajz-kvíz, a szobához csatlakozó telefonokkal
//
// Amit ez a teszt őriz:
//  1. az ADAT: 197 ország, egyedi kód és név, érvényes régió/ismertség, minden
//     zászló-fájl megvan, és a körvonal-lista (`BENJI_SHAPE_IDS`) PONTOSAN az
//     asset kulcsai — enélkül egy hiányzó körvonal üres kérdést adna;
//  2. a kérdésgenerátor: 4 különböző válasz, a jó benne van, a sáv-határ közeli
//     ország nem kap népesség-kérdést, és a hasonló zászlók nem kerülnek egymás mellé;
//  3. HOST + KÉT TELEFON egy szobán, 250 ms-os pillanatkép-késéssel: a host nem
//     mutatja, ki mit válaszolt, a felfedés a pontot és a (nehézséggel SZORZOTT)
//     kortyot könyveli, az első segítség ingyenes, a második egy korty, a kifutás
//     korty, a végén a győztes partipontot kap;
//  4. offline (egy telefon, körbejár) és a beállító lap.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const ROOT = '/home/user/bottle-of-heroes';
const stub = fs.readFileSync(ROOT + '/tests/fbstub.js', 'utf8');
let fail = 0;
const ok = (c, l, e) => { console.log((c ? '  OK   ' : '  HIBA ') + l + (e !== undefined ? '  → ' + e : '')); if (!c) fail++; };

const PL = [{ id:'p0', name:'Sere',  color:'#E07A5F', points:0, drinks:0 },
            { id:'p1', name:'Kecsi', color:'#4FC2A0', points:0, drinks:0 },
            { id:'p2', name:'Vivi',  color:'#A78BFA', points:0, drinks:0 }];
const CODE = '880022';
const LAG = 250;
const SRC = fs.readFileSync(ROOT + '/app.src.html', 'utf8');

const st = p => p.evaluate(c => (window.__fbStore['rooms'][c] || {}).benjiState || null, CODE);
const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
const click = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return 'NINCS'; if (e.disabled) return 'TILTOTT'; e.click(); return 'ok'; }, sel);
const waitFor = async (p, fn, ms = 4000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await p.waitForTimeout(80); } return false; };

(async () => {
  // ── 1. ADAT (böngésző nélkül is ellenőrizhető részek) ──
  console.log('\n===== 1. ADAT =====');
  const rows = fs.readFileSync(ROOT + '/benji_countries.txt', 'utf8').trim().split('\n').map(l => l.split('|'));
  ok(rows.length === 197, '197 ország', rows.length);
  ok(new Set(rows.map(r => r[0])).size === 197, 'egyedi országkódok');
  ok(new Set(rows.map(r => r[1])).size === 197, 'egyedi magyar nevek');
  ok(rows.every(r => ['eu','as','af','am','oc'].includes(r[4])), 'minden régió érvényes');
  ok(rows.every(r => ['1','2','3','4'].includes(r[5])), 'minden ismertség 1–4');
  ok(rows.every(r => +r[3] > 0), 'minden lakosság pozitív szám');
  const caps = rows.filter(r => r[2] !== '-').map(r => r[2]);
  ok(new Set(caps).size === caps.length, 'nincs két azonos főváros');
  const noFlag = rows.filter(r => !fs.existsSync(ROOT + '/assets/flags/' + r[0].toLowerCase() + '.svg')).map(r => r[0]);
  ok(noFlag.length === 0, 'minden országnak van zászló-fájlja', noFlag.join(','));
  const shapes = JSON.parse(fs.readFileSync(ROOT + '/assets/benji_shapes_v1.json', 'utf8'));
  const m = SRC.match(/const BENJI_SHAPE_IDS = new Set\('([A-Z ]+)'\.split/);
  const inSrc = m ? m[1].split(' ').sort() : [];
  ok(JSON.stringify(inSrc) === JSON.stringify(Object.keys(shapes).sort()), 'a BENJI_SHAPE_IDS pontosan az asset kulcsai', inSrc.length + ' / ' + Object.keys(shapes).length);
  ok(['HU','IT','JP','US','FR','NO','CL'].every(k => shapes[k] && shapes[k].length > 200), 'a jellegzetes körvonalak megvannak');
  ok(!shapes.VA && !shapes.TV && !shapes.MC, 'pöttynyi országnak nincs körvonal-kérdése');
  ok(SRC.includes("_ovCurG === 'benji'"), 'az observer-váltó ismeri a játékot');
  ok(SRC.includes("if (gameId === 'benji') return <BenjiGame"), 'a GameContent rendereli');
  ok(/SOLO_GAME_IDS = \[[^\]]*'benji'/.test(SRC), 'önálló játék (SOLO_GAME_IDS)');

  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const p = await b.newPage({ viewport: { width: 402, height: 2100 } });
  const errs = [];
  p.on('pageerror', e => { if (!/ServiceWorker/.test(e.message)) errs.push(e.message); });
  await p.route('**://**', r => r.request().url().startsWith('file://') ? r.continue() : r.abort());
  await p.addInitScript(stub);
  await p.addInitScript(`try{localStorage.setItem('boh_onboarded','1');localStorage.setItem('boh_splash','0');}catch(e){}`);
  await p.addInitScript(`window.__benjiCountMs = 0;`);   // a 3-2-1 külön blokkban (4e) van tesztelve
  await p.goto('file://' + ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3200);

  // ── 2. KÉRDÉSGENERÁTOR ──
  console.log('\n===== 2. KERDESGENERATOR =====');
  const gen = await p.evaluate(() => {
    const cfg = benjiCfgOf({ benjiConfig: { fame: 4, count: 150 } });
    const bad = []; let n = 0, pops = 0, flags = 0, shapesN = 0;
    for (let k = 0; k < 6; k++) {
      const qs = benjiBuildQuestions(cfg);
      n += qs.length;
      const ids = qs.map(q => q.c);
      if (new Set(ids).size !== ids.length) bad.push('ismétlődő ország egy menetben');
      qs.forEach(q => {
        const c = BENJI_BY_ID[q.c];
        if (q.o.length !== 4 || new Set(q.o).size !== 4) bad.push('nem 4 különböző válasz: ' + q.c + ' ' + q.t);
        if (q.a < 0 || q.a > 3) bad.push('rossz index ' + q.c);
        if (q.t === 'cap' && q.o[q.a] !== c.cap) bad.push('rossz főváros ' + q.c);
        if (q.t === 'pop') { pops++; if (benjiPopNear(c.pop)) bad.push('határ közeli lakosság ' + q.c); if (+q.o[q.a] !== benjiPopBand(c.pop)) bad.push('rossz sáv ' + q.c); }
        if (q.t === 'flag') { flags++; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (benjiLooksAlike(q.o[i], q.o[j])) bad.push('hasonló zászlók ' + q.o[i] + q.o[j]); }
        if (q.t === 'shape') { shapesN++; if (q.o.some(x => !BENJI_SHAPE_IDS.has(x))) bad.push('körvonal nélküli opció ' + q.c); }
        if ((q.t === 'flag' || q.t === 'shape') && q.o[q.a] !== q.c) bad.push('rossz jó-válasz ' + q.c);
      });
    }
    const eu = benjiBuildQuestions(benjiCfgOf({ benjiConfig: { regions: ['eu'], fame: 1, count: 10 } }));
    return { bad: bad.slice(0, 5), n, pops, flags, shapesN, euOk: eu.length === 10 && eu.every(q => BENJI_BY_ID[q.c].reg === 'eu' && BENJI_BY_ID[q.c].fame === 1) };
  });
  ok(gen.bad.length === 0, `${gen.n} generált kérdés mind szabályos (pop ${gen.pops}, zászló ${gen.flags}, körvonal ${gen.shapesN})`, gen.bad.join(' | '));
  ok(gen.euOk, 'a régió- és ismertség-szűrő tart (Európa, ★)');

  // v10.502: Pénznem-kérdés
  const cur = await p.evaluate(() => {
    const bad = []; let n = 0; const asked = new Set();
    for (let k = 0; k < 10; k++) for (const level of ['easy','mid','hard']) {
      benjiBuildQuestions(benjiCfgOf({ benjiConfig: { fame: 4, count: 120, level, types: ['cur'] } })).forEach(q => {
        n++; asked.add(q.c);
        const c = BENJI_BY_ID[q.c], k2 = BENJI_CUR[q.c];
        if (q.t !== 'cur') bad.push('nem cur');
        if (q.o.length !== 4 || new Set(q.o).size !== 4) bad.push('nem 4 különböző pénznem: ' + q.c + ' ' + q.o);
        if (q.o[q.a] !== k2.b) bad.push('rossz megfejtés ' + q.c);
        if (benjiCurGiveaway(c)) bad.push('árulkodó pénznem kérdezve: ' + q.c);
        if (q.o.some(x => !Object.values(BENJI_CUR).some(v => v.b === x))) bad.push('ismeretlen opció ' + q.o);
      });
    }
    let hu = null;
    for (let k = 0; k < 400 && !hu; k++) { const q = benjiBuildQuestions(benjiCfgOf({ benjiConfig: { regions:['eu'], fame: 4, count: 60, level:'hard', types:['cur'] } })).find(q => q.c === 'HU'); if (q) hu = q.o; }
    return { bad: bad.slice(0, 4), n, curN: Object.keys(BENJI_CUR).length, askedAF: asked.has('AF') || asked.has('BO') || asked.has('SL'),
      types: benjiCfgOf({}).types, hu, lab: benjiOptLabel({ t:'cur' }, 'forint') };
  });
  ok(cur.curN === 196 && cur.bad.length === 0, `${cur.n} pénznem-kérdés mind szabályos (196 ország pénzneme, 4 különböző „család")`, cur.bad.join(' | '));
  ok(!cur.askedAF, 'az árulkodó pénznemű országot (afgáni, boliviano, leone) nem kérdezi');
  ok(cur.types.includes('cur'), 'a pénznem az alapértelmezett típusok között van');
  ok(cur.hu && cur.hu.includes('forint') && cur.hu.filter(x => ['euró','lej','dinár','hrivnya'].includes(x)).length === 3, 'nehéz szinten a forint mellé a szomszédok pénzneme jön', JSON.stringify(cur.hu));
  ok(cur.lab === 'Forint', 'a válasz-gombon nagy kezdőbetűvel');

  // v10.501: Nehezítés — a rossz válaszok a szint szerint
  const lv = await p.evaluate(() => {
    const out = {}; const bad = [];
    const idOf = (q, x) => q.t === 'cap' ? (BENJI_COUNTRIES.find(c => c.cap === x) || {}).id : x;
    for (const level of ['easy', 'mid', 'hard']) {
      let sum = 0, n = 0, nb = 0, otherReg = 0, nbAvail = 0;
      for (let k = 0; k < 8; k++) {
        const qs = benjiBuildQuestions(benjiCfgOf({ benjiConfig: { fame: 4, count: 150, level, types: ['cap','flag','shape'] } }));
        qs.forEach(q => {
          if (q.o.length !== 4 || new Set(q.o).size !== 4) bad.push(level + ' nem 4 különböző: ' + q.c);
          const c = BENJI_BY_ID[q.c]; const nbs = (BENJI_GEO[q.c] || {}).nb || [];
          q.o.forEach((x, i) => { if (i === q.a) return; const id = idOf(q, x); n++; sum += benjiDist(q.c, id);
            if (nbs.includes(id)) nb++; if (BENJI_BY_ID[id].reg !== c.reg) otherReg++; });
          nbAvail += Math.min(3, nbs.length);
        });
      }
      out[level] = { km: Math.round(sum / n), nb: +(nb / n).toFixed(2), other: +(otherReg / n).toFixed(2), nbShare: +(nb / Math.max(1, nbAvail)).toFixed(2) };
    }
    // konkrét példa: Magyarország fővárosa nehéz szinten → szomszéd-fővárosok
    let hu = null;
    for (let k = 0; k < 400 && !hu; k++) { const q = benjiBuildQuestions(benjiCfgOf({ benjiConfig: { regions:['eu'], fame: 4, count: 60, level:'hard', types:['cap'] } })).find(q => q.c === 'HU'); if (q) hu = q.o; }
    return { out, bad: bad.slice(0, 3), hu, geoN: Object.keys(BENJI_GEO).length };
  });
  const curCard = await p.evaluate(() => {
    const d = document.createElement('div'); document.body.appendChild(d);
    ReactDOM.flushSync(() => ReactDOM.createRoot(d).render(React.createElement(BenjiAnswerCard, { q: { t:'cur', c:'HU', o:['forint','euró','lej','dinár'], a:0 } })));
    const t = d.textContent; d.remove(); return t;
  });
  ok(/Magyarország pénzneme: magyar forint/.test(curCard) && /Kód: HUF/.test(curCard), 'a megfejtés-kártya a teljes pénznem-nevet és a kódot írja', curCard);
  ok(lv.geoN === 197 && lv.bad.length === 0, 'mind a 197 országnak van földrajzi adata, minden szinten szabályos a kérdés', lv.bad.join(' | '));
  ok(lv.out.hard.km < lv.out.mid.km && lv.out.mid.km < lv.out.easy.km, 'a rossz válaszok átlagos távolsága: nehéz < közepes < könnyű', JSON.stringify(lv.out));
  ok(lv.out.hard.nbShare >= 0.85, 'nehéz szinten a rossz válaszok szinte mind a megfejtés szomszédai (ahol van elég szomszéd)', JSON.stringify(lv.out.hard));
  ok(lv.out.easy.other >= 0.9, 'könnyű szinten a rossz válaszok más földrészről jönnek', JSON.stringify(lv.out.easy));
  ok(lv.hu && lv.hu.filter(x => ['Bécs','Pozsony','Bukarest','Belgrád','Zágráb','Ljubljana','Kijev'].includes(x)).length === 3, 'nehéz szinten Budapest mellé szomszéd-fővárosok jönnek', JSON.stringify(lv.hu));
  const helpOk = await p.evaluate(() => { const q = { a: 2, o: ['a','b','c','d'] }; const r = benjiHelpRemoved(q, 3, 'p1'); return r.length === 2 && !r.includes(2) && JSON.stringify(r) === JSON.stringify(benjiHelpRemoved(q, 3, 'p1')); });
  ok(helpOk, 'a Segítség két ROSSZ választ vesz el, determinisztikusan');

  // A körvonal tényleg kirajzolódik (file:// alatt a fetch nem megy, ezért a
  // gyorsítótárat töltjük fel — élesben a `benjiLoadShapes` teszi ugyanezt).
  const shapeDraw = await p.evaluate(j => {
    _benjiShapes = j;
    const d = document.createElement('div'); d.id = '__shp'; document.body.appendChild(d);
    ReactDOM.createRoot(d).render(React.createElement(BenjiQuestionCard, { q: { t:'shape', c:'IT', o:['IT','DE','AT','GR'], a:0 }, big:true }));
    return new Promise(r => setTimeout(() => { const path = document.querySelector('#__shp [data-benji-shape="IT"] path'); const bb = path && path.getBBox(); d.remove(); r(bb ? Math.round(bb.width) + 'x' + Math.round(bb.height) : null); }, 300));
  }, shapes);
  ok(!!shapeDraw && +shapeDraw.split('x')[1] > 80, 'a körvonal kirajzolódik (Olaszország, a doboz magasságát kitölti)', shapeDraw);

  // ── 3. HOST + KÉT TELEFON ──
  console.log('\n===== 3. HOST + KET TELEFON =====');
  await p.evaluate(({ pl, code, lag }) => {
    window.__benjiSpeed = 0.25;   // 20 mp → 5 mp
    window.__fbStore['rooms'] = { [code]: { code, players: pl, gameIdx: 0, selectedGames: ['benji'] } };
    window.__res = null; window.__adv = null; window.__live = [];
    const r0 = document.getElementById('root'); if (r0) r0.style.display = 'none';
    const mk = (id, top) => { const d = document.createElement('div'); d.id = id; d.style.cssText = `position:absolute;left:0;top:${top}px;width:402px;height:700px;overflow:auto;z-index:9;background:#fff`; document.body.appendChild(d); return d; };
    ReactDOM.createRoot(mk('__host', 0)).render(React.createElement(BenjiGame, {
      gameIdx: 0, players: pl, roomCode: code, drinkMult: 3,
      gameMeta: { benjiConfig: { count: 4, secs: 20, types: ['cap','flag','pop','shape'], fame: 2 } },
      onResult: r => { window.__res = r; }, onAdvance: (dm, pm) => { window.__adv = { dm, pm }; },
      onLiveDrinkUpdate: m => { window.__live.push(m); } }));
    const phone = (id, top) => {
      function W() {
        const [room, setRoom] = React.useState(() => window.__fbStore['rooms'][code]);
        React.useEffect(() => firebase.firestore().collection('rooms').doc(code)
          .onSnapshot(s => { const d = s.data() || null; setTimeout(() => setRoom(d), lag); }), []);
        if (!room) return null;
        return React.createElement(BenjiObserverView, { code, room, observerName: null });
      }
      ReactDOM.createRoot(mk(id, top)).render(React.createElement(W));
    };
    phone('__k', 700); phone('__v', 1400);
  }, { pl: PL, code: CODE, lag: LAG });
  await p.waitForTimeout(900);

  // a host nem játszik
  const skip = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => /nem játszik/.test(y.textContent)); if (!x) return false; x.click(); return true; });
  ok(skip, 'a host kihagyhatja magát („nem játszik")');
  await p.waitForTimeout(400);
  ok((await st(p)) && (await st(p)).phase === 'lobby', 'a szobában lobby állapot');
  ok(await click(p, '#__k [data-benji-pick="p1"]') === 'ok', 'Kecsi kiválasztja magát a telefonján');
  ok(await click(p, '#__v [data-benji-pick="p2"]') === 'ok', 'Vivi kiválasztja magát');
  await p.waitForTimeout(LAG + 500);
  ok(/Bent vagy/.test(await txt(p, '#__k')), 'a telefonon: „Bent vagy!"');
  ok(/Indulhat \(2 játékos\)/.test(await txt(p, '#__host')), 'a host lobbyja 2 csatlakozottat lát', (await txt(p, '[data-benji-start]')));
  await click(p, '[data-benji-start]');
  await p.waitForTimeout(LAG + 500);
  let s = await st(p);
  ok(s && s.phase === 'q' && s.qs.length === 4 && JSON.stringify(s.joined) === '["p1","p2"]', 'indulás: 4 kérdés, a két csatlakozott játszik', s && JSON.stringify([s.phase, s.qs.length, s.joined]));
  ok(/KÉRDÉS 1 \/ 4/.test(await txt(p, '#__host')), 'a host mutatja a számlálót (1 / 4)');
  ok(await p.evaluate(() => !!document.querySelector('#__host [role="timer"]')), 'a host mutatja az órát (közös BohTimer)');

  // 1. kérdés: Kecsi jó, Vivi rossz
  let q = s.qs[0]; let wrong = [0,1,2,3].find(i => i !== q.a);
  // v10.499: Kecsi előbb rosszat nyom, aztán meggondolja magát (még nem válaszolt mindenki)
  await click(p, `#__k [data-benji-opt="${wrong}"]`);
  await p.waitForTimeout(60);
  ok(/Beküldve/.test(await txt(p, '#__k')), 'a beküldés AZONNAL látszik a telefonon (a pillanatkép előtt)');
  ok(await p.evaluate(() => document.querySelector('#__k [data-benji-sent]')?.getAttribute('data-benji-sent')) === 'open' && /másikra is nyomhatsz/.test(await txt(p, '#__k')),
     'beküldés után: „másikra is nyomhatsz" (a kör még nyitott)');
  await p.waitForTimeout(LAG + 200);
  const canClickOther = await p.evaluate(a => !document.querySelector(`#__k [data-benji-opt="${a}"]`).disabled, q.a);
  ok(canClickOther, 'a többi opció a beküldés után is nyomható');
  await click(p, `#__k [data-benji-opt="${q.a}"]`);
  await p.waitForTimeout(80);
  ok(await p.evaluate(a => document.querySelector(`#__k [data-benji-opt="${a}"]`)?.getAttribute('data-benji-optstate'), q.a) === 'picked', 'a módosítás AZONNAL látszik a telefonon');
  ok(((await p.evaluate(c => window.__fbStore['rooms'][c].benjiAns, CODE)) || {}).p1?.a === q.a, 'a szobában a MÓDOSÍTOTT válasz áll');
  await p.waitForTimeout(LAG + 200);
  const doneK = await p.evaluate(() => [...document.querySelectorAll('#__host [data-benji-done="1"]')].length);
  const hostOptStates = await p.evaluate(() => [...document.querySelectorAll('#__host [data-benji-opt]')].map(x => x.getAttribute('data-benji-optstate')).join(','));
  ok(doneK === 1 && (await st(p)).phase === 'q', 'a host látja, hogy EGY ember válaszolt, a kör még fut');
  ok(hostOptStates === ',,,', 'a host NEM mutatja, ki mit válaszolt', hostOptStates);
  ok(await p.evaluate(() => !document.querySelector('[data-benji-answer]') && !document.querySelector('#__v [data-benji-who]')),
     'kérdés közben sehol nincs megfejtés, és a telefon sem mutat avatarokat');
  await click(p, `#__v [data-benji-opt="${wrong}"]`);
  // Mindenki válaszolt → Kecsi telefonja lezár (a felfedés még nem ért oda).
  await p.waitForTimeout(LAG + 150);
  const lockK = await p.evaluate(() => ({ s: document.querySelector('#__k [data-benji-sent]')?.getAttribute('data-benji-sent'),
    free: [...document.querySelectorAll('#__k [data-benji-opt]')].filter(b => !b.disabled).length, ph: document.querySelector('#__k [data-benji-phone]')?.getAttribute('data-benji-phone') }));
  ok(lockK.ph === 'reveal' || (lockK.s === 'locked' && lockK.free === 0), 'mindenki válaszolt → a telefon lezár, nincs több módosítás', JSON.stringify(lockK));
  ok(await waitFor(p, async () => ((await st(p)) || {}).phase === 'reveal'), 'mindenki válaszolt → felfedés');
  s = await st(p);
  ok((s.scores || {}).p1 === 1 && !(s.scores || {}).p2, 'Kecsi +1 pont, Vivi semmi', JSON.stringify(s.scores));
  let live = await p.evaluate(() => window.__live);
  ok(JSON.stringify(live) === '[{"p2":3}]', 'Vivi rossz válasza: 1 korty × 3 (nehéz) élőben könyvelve', JSON.stringify(live));
  await p.waitForTimeout(LAG + 200);
  ok(await p.evaluate(() => document.querySelector('#__v [data-benji-myres]')?.getAttribute('data-benji-myres')) === 'bad', 'Vivi telefonja: „Nem talált"');
  ok(/Igyál 3 kortyot/.test(await txt(p, '#__v')), 'Vivi telefonja kiírja a kortyot (3)');
  ok(await p.evaluate(() => document.querySelector('#__k [data-benji-myres]')?.getAttribute('data-benji-myres')) === 'ok', 'Kecsi telefonja: „Eltaláltad!"');
  const hostRight = await p.evaluate(a => document.querySelector(`#__host [data-benji-opt="${a}"]`)?.getAttribute('data-benji-optstate'), q.a);
  ok(hostRight === 'right', 'felfedéskor a host kiemeli a jó választ');
  // v10.500: a megfejtés mindenkinél kint van, és a telefon is mutatja, ki mire szavazott.
  const ansInfo = await p.evaluate(qq => {
    const c = BENJI_BY_ID[qq.c];
    const want = qq.t === 'cap' ? c.cap : qq.t === 'pop' ? benjiFmtPop(c.pop) : c.name;
    const at = sel => { const e = document.querySelector(sel + ' [data-benji-answer]'); return e ? { id: e.getAttribute('data-benji-answer'), v: e.querySelector('[data-benji-answer-value]')?.textContent, line: e.textContent } : null; };
    return { want, h: at('#__host'), k: at('#__k'), v: at('#__v') };
  }, q);
  ok(['h','k','v'].every(k => ansInfo[k] && ansInfo[k].id === q.c && ansInfo[k].v === ansInfo.want && /MEGFEJTÉS/.test(ansInfo[k].line)),
     'a megfejtés a hoston ÉS mindkét telefonon kint van (pontos érték)', JSON.stringify(ansInfo));
  const whoK = await p.evaluate(({ a, w }) => ({
    right: document.querySelector(`#__k [data-benji-opt="${a}"] [data-benji-who]`)?.getAttribute('data-benji-who'),
    wrong: document.querySelector(`#__k [data-benji-opt="${w}"] [data-benji-who]`)?.getAttribute('data-benji-who') }), { a: q.a, w: wrong });
  ok(whoK.right === 'p1' && whoK.wrong === 'p2', 'Kecsi telefonján az avatarok: ő a jón, Vivi a rosszon', JSON.stringify(whoK));
  const whoV = await p.evaluate(a => document.querySelector(`#__v [data-benji-opt="${a}"] [data-benji-who]`)?.getAttribute('data-benji-who'), q.a);
  ok(whoV === 'p1', 'Vivi telefonján is látszik, hogy Kecsi a jóra szavazott', whoV);

  // 2. kérdés: Vivi segítséget kér (ingyenes) és rosszat mond; Kecsi jót
  await click(p, '[data-benji-next]');
  await p.waitForTimeout(LAG + 300);
  s = await st(p); q = s.qs[1];
  ok(/ingyenes/.test(await txt(p, '#__v [data-benji-help]')), 'az első segítség „ingyenes"');
  await click(p, '#__v [data-benji-help]');
  await p.waitForTimeout(80);
  const gone = await p.evaluate(() => [...document.querySelectorAll('#__v [data-benji-optstate="gone"]')].map(x => +x.getAttribute('data-benji-opt')));
  ok(gone.length === 2 && !gone.includes(q.a), 'a segítség két rossz választ vesz el', JSON.stringify(gone));
  wrong = [0,1,2,3].find(i => i !== q.a && !gone.includes(i));
  await click(p, `#__v [data-benji-opt="${wrong}"]`);
  await click(p, `#__k [data-benji-opt="${q.a}"]`);
  await waitFor(p, async () => ((await st(p)) || {}).phase === 'reveal');
  live = await p.evaluate(() => window.__live);
  ok(JSON.stringify(live[1]) === '{"p2":3}', 'ingyenes segítség + rossz válasz = csak a rossz válasz kortya', JSON.stringify(live[1]));

  // 3. kérdés: Vivi megint segítséget kér (most 1 korty), és most jót mond
  await click(p, '[data-benji-next]');
  await p.waitForTimeout(LAG + 300);
  s = await st(p); q = s.qs[2];
  ok(/1 korty/.test(await txt(p, '#__v [data-benji-help]')), 'a második segítség „1 korty"');
  await click(p, '#__v [data-benji-help]');
  await p.waitForTimeout(80);
  await click(p, `#__v [data-benji-opt="${q.a}"]`);
  await click(p, `#__k [data-benji-opt="${q.a}"]`);
  await waitFor(p, async () => ((await st(p)) || {}).phase === 'reveal');
  live = await p.evaluate(() => window.__live);
  ok(JSON.stringify(live[2]) === '{"p2":3}', 'második segítség jó válasszal: 1 korty × 3', JSON.stringify(live[2]));

  // 4. kérdés: Kecsi rosszat nyom, majd átírja jóra; Vivi nem válaszol → lejár az idő.
  // ⚠️ A felfedés a LEGFRISSEBB válaszokat könyveli (nem a kérdés eleji üreset).
  await click(p, '[data-benji-next]');
  await p.waitForTimeout(LAG + 300);
  s = await st(p); q = s.qs[3]; wrong = [0,1,2,3].find(i => i !== q.a);
  await click(p, `#__k [data-benji-opt="${wrong}"]`);
  await p.waitForTimeout(LAG + 200);
  await click(p, `#__k [data-benji-opt="${q.a}"]`);
  ok(await waitFor(p, async () => ((await st(p)) || {}).phase === 'reveal', 9000), 'Vivi nem válaszol → lejár az idő, jön a felfedés');
  live = await p.evaluate(() => window.__live);
  ok(JSON.stringify(live[3]) === '{"p2":3}', 'lejáratkor: csak a kifutott Vivi iszik, Kecsi módosított jó válasza számít', JSON.stringify(live[3]));
  ok(((await st(p)).scores || {}).p1 === 4, 'Kecsi pontot kap a lejáratkor felfedett kérdésre', JSON.stringify((await st(p)).scores));
  await p.waitForTimeout(LAG + 200);
  ok(/Kifutottál/.test(await txt(p, '#__v')), 'Vivi telefonja: „Kifutottál az időből"');

  // vége
  ok(/Végeredmény/.test(await txt(p, '[data-benji-next]')), 'az utolsó kérdés után „Végeredmény"');
  await click(p, '[data-benji-next]');
  await p.waitForTimeout(LAG + 700);
  s = await st(p);
  ok(s.phase === 'end', 'vége állapot');
  const res = await p.evaluate(() => window.__res && { w: (window.__res.winners || []).map(x => x.id), n: window.__res.winNote });
  const adv = await p.evaluate(() => window.__adv);
  ok(res && JSON.stringify(res.w) === '["p1"]' && /4\/4 helyes/.test(res.n), 'a banner: Kecsi nyert, 4/4 helyes', JSON.stringify(res));
  ok(adv && JSON.stringify(adv.pm) === '{"p1":1}' && JSON.stringify(adv.dm) === '{}', 'onAdvance: Kecsi partipont, kortyot NEM könyvel még egyszer', JSON.stringify(adv));
  ok(/Végeredmény/.test(await txt(p, '#__k')) && !!(await p.evaluate(() => document.querySelector('#__v [data-benji-board]'))), 'a telefonokon is a végeredmény');
  ok(JSON.stringify(s.drinks) === '{"p2":12}', 'a játék saját korty-táblája', JSON.stringify(s.drinks));

  // ── 3b. „HOL KÉSZÜLT A KÉP?" (v10.504) ──
  console.log('\n===== 3b. FOTO-KERDES =====');
  const ph = await p.evaluate(() => {
    const norm = x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const bad = [];
    BENJI_PLACES.forEach(pl => {
      const c = BENJI_BY_ID[pl.c]; if (!c) { bad.push('ismeretlen ország ' + pl.c); return; }
      if (pl.hints.length !== 3 || pl.hints.some(h => !h || h.length < 8)) bad.push('3 tipp kell: ' + pl.name);
      // (Az „Amerikai Egyesült Államok" töve a földrész neve is — ott az „államok"-ot nézzük.)
      const stem = pl.c === 'US' ? 'egyesult allam' : norm(c.name).slice(0, 5);
      pl.hints.forEach(h => { if (norm(h).includes(stem)) bad.push('a tipp kiadja az országot: ' + pl.name + ' — ' + h); });
      if (!pl.title || /\s/.test(pl.title)) bad.push('hibás cikkcím: ' + pl.name);
      if (pl.file && !/\.jpe?g$/i.test(pl.file)) bad.push('nem JPEG fájl: ' + pl.file);
    });
    let n = 0;
    for (const level of ['easy','mid','hard']) for (let k = 0; k < 6; k++)
      benjiBuildQuestions(benjiCfgOf({ benjiConfig: { fame: 4, count: 80, level, types: ['photo'] } })).forEach(q => {
        n++;
        const pl = BENJI_PLACES[q.p];
        if (!pl || pl.c !== q.c) bad.push('a kép nem a kérdezett országé: ' + q.c);
        if (q.o.length !== 4 || new Set(q.o).size !== 4 || q.o[q.a] !== q.c) bad.push('rossz opciók ' + q.c);
      });
    const sched = [0, 0.24, 0.25, 0.49, 0.5, 0.75, 1].map(benjiHintsShown).join(',');
    return { bad: bad.slice(0, 4), n, places: BENJI_PLACES.length, countries: Object.keys(BENJI_PLACES_BY_ISO).length, sched };
  });
  ok(ph.places >= 50 && ph.bad.length === 0, `${ph.places} helyszín (${ph.countries} ország), ${ph.n} fotó-kérdés mind szabályos — a tipp nem nevezi meg az országot`, ph.bad.join(' | '));

  // A kép JÁTÉK KÖZBEN jön a Wikimediáról — itt a teszt szolgálja ki (nincs külső hálózat).
  const IMG = fs.readFileSync(path.join(__dirname, '..', 'assets', 'benji_banner.png'));
  const wikiLog = [];
  await p.route(/^https:\/\/(en\.wikipedia|commons\.wikimedia)\.org\/w\/api\.php/, route => {
    const u = new URL(route.request().url()); wikiLog.push(u.host + ' ' + (u.searchParams.get('titles') || ''));
    const cors = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
    if (u.host === 'en.wikipedia.org') {
      return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ query: { pages: { '1': { title: u.searchParams.get('titles'),
        pageimage: 'Some_logo.svg', images: [{ title: 'File:Architect portrait.jpg' }, { title: 'File:Location map.jpg' }, { title: 'File:Nonfree photo.jpg' }, { title: 'File:Teszt hely good photo.jpg' }] } } } }) });
    }
    const titles = (u.searchParams.get('titles') || '').split('|');
    const pages = {}; titles.forEach((t, i) => {
      const nonfree = /Nonfree/.test(t);
      pages[String(i + 1)] = { title: t.replace(/_/g, ' '), imageinfo: [{ mime: 'image/jpeg', width: 1600, height: 1000, thumburl: 'https://upload.wikimedia.org/test/' + i + '.jpg',
        extmetadata: { LicenseShortName: { value: nonfree ? 'Fair use' : 'CC BY-SA 4.0' }, Artist: { value: '<a href="x">Teszt Fotós</a>' } } }] };
    });
    return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ query: { pages } }) });
  });
  await p.route(/^https:\/\/upload\.wikimedia\.org\//, route => route.fulfill({ status: 200, headers: { 'Content-Type': 'image/png' }, body: IMG }));
  const pick = await p.evaluate(async () => {
    const r1 = await benjiPlaceImage({ title: 'Teszt_hely', file: '' });                 // a cikk képei közül választ
    const r2 = await benjiPlaceImage({ title: 'Teszt_hely2', file: 'Given_photo.jpg' }); // megadott fájl
    return { r1, r2 };
  });
  ok(pick.r1 && pick.r1.credit === 'Teszt Fotós · CC BY-SA 4.0', 'a cikk képei közül a SZABAD licencű fotót választja (logó, térkép, nem szabad kimarad)', JSON.stringify(pick.r1));
  ok(wikiLog.some(x => /commons/.test(x) && /good_photo/.test(x) && !/logo|map/i.test(x)), 'a logó és a térkép már a licenc-lekérdezés előtt kiesik', wikiLog.join(' || '));
  ok(wikiLog.some(x => /commons/.test(x) && /^commons\.wikimedia\.org File:Teszt_hely_good_photo\.jpg/.test(x)), 'a helyszín nevét viselő fotó kerül előre (nem az ábécérendben első portré)', wikiLog.join(' || '));
  ok(pick.r2 && /upload\.wikimedia\.org/.test(pick.r2.src), 'a megadott Commons-fájlt közvetlenül használja', JSON.stringify(pick.r2));
  ok(ph.sched === '0,0,1,1,2,3,3', 'a tippek 25 / 50 / 75%-nál jönnek elő', ph.sched);

  // Offline végigjátszás csak fotó-kérdéssel: a tippek az óra szerint jönnek elő.
  await p.evaluate(({ pl }) => {
    ['__host','__k','__v'].forEach(id => document.getElementById(id)?.remove());
    window.__benjiSpeed = 0.25;   // 20 mp → 5 mp
    const d = document.createElement('div'); d.id = '__ph'; d.style.cssText = 'position:absolute;left:0;top:0;width:402px;height:1100px;overflow:auto;z-index:9;background:#fff'; document.body.appendChild(d);
    ReactDOM.createRoot(d).render(React.createElement(BenjiGame, { gameIdx: 7, players: pl.slice(0, 2), drinkMult: 1,
      gameMeta: { benjiConfig: { count: 2, types: ['photo'], secs: 20 } }, onResult: () => {}, onAdvance: () => {}, onLiveDrinkUpdate: () => {} }));
  }, { pl: PL });
  await p.waitForTimeout(400);
  await p.waitForTimeout(300);
  const h0 = await p.evaluate(() => ({ n: document.querySelectorAll('#__ph [data-benji-hint]').length, img: document.querySelector('#__ph [data-benji-photo]')?.naturalWidth || 0,
    credit: document.querySelector('#__ph [data-benji-credit]')?.textContent || '', soon: (document.querySelector('#__ph [data-benji-hints]')?.textContent.match(/hamarosan/g) || []).length }));
  ok(h0.n === 0 && h0.soon === 3, 'a kérdés elején csak a kép látszik, a 3 tipp „hamarosan"', JSON.stringify(h0));
  ok(h0.img > 100, 'a kép betöltődött (a Wikimediáról, itt a teszt kiszolgálójáról)', String(h0.img));
  ok(/Fotó: .+ · Wikimedia Commons/.test(h0.credit), 'a kép alatt a fotós és a licenc', h0.credit);
  await p.waitForTimeout(1000);
  const h1 = await p.evaluate(() => document.querySelectorAll('#__ph [data-benji-hint]').length);
  ok(h1 === 1, 'negyed időnél előjön az 1. tipp', String(h1));
  await p.waitForTimeout(2600);
  const h3 = await p.evaluate(() => document.querySelectorAll('#__ph [data-benji-hint]').length);
  ok(h3 === 3, 'háromnegyed időnél mind a 3 tipp kint van', String(h3));
  await p.waitForTimeout(1800);
  const rv = await p.evaluate(() => ({ ans: document.querySelector('#__ph [data-benji-answer-line]')?.textContent || '', n: document.querySelectorAll('#__ph [data-benji-hint]').length }));
  ok(/A kép helye: /.test(rv.ans) && rv.n === 3, 'felfedéskor: „A kép helye: …" és mind a 3 tipp', JSON.stringify(rv));
  await p.evaluate(() => { document.getElementById('__ph')?.remove(); window.__benjiSpeed = 0.25; });
  // Ha a Wikimedia nem érhető el: üzenet, a tippek ugyanúgy jönnek.
  await p.unroute(/^https:\/\/(en\.wikipedia|commons\.wikimedia)\.org\/w\/api\.php/);
  await p.route(/^https:\/\/(en\.wikipedia|commons\.wikimedia)\.org\/w\/api\.php/, route => route.fulfill({ status: 503, body: '' }));
  const failBox = await p.evaluate(async () => {
    Object.keys(_benjiImg).forEach(k => delete _benjiImg[k]);
    const d = document.createElement('div'); document.body.appendChild(d);
    const pl = BENJI_PLACES.find(x => !x.file && x.title !== 'Teszt_hely');
    ReactDOM.createRoot(d).render(React.createElement(BenjiQuestionCard, { q: { t:'photo', c: pl.c, o: [pl.c,'HU','AT','DE'], a: 0, p: BENJI_PLACES.indexOf(pl) }, hints: 2 }));
    await new Promise(r => setTimeout(r, 900));
    const t = d.textContent; const st = d.querySelector('[data-benji-photobox]')?.getAttribute('data-benji-photobox'); const n = d.querySelectorAll('[data-benji-hint]').length; d.remove(); return { t, st, n };
  });
  ok(failBox.st === 'fail' && /tippekből is kitalálható/.test(failBox.t) && failBox.n === 2, 'betölthetetlen képnél üzenet, a tippek maradnak', JSON.stringify(failBox));



  // ── 3c. KÉPES KÉRDÉS: CSAK AKKOR INDUL, HA MINDENKINÉL BETÖLTÖTT (v10.507) ──
  console.log('\n===== 3c. KEP-BETOLTES MINDENKINEL =====');
  await p.unroute(/^https:\/\/(en\.wikipedia|commons\.wikimedia)\.org\/w\/api\.php/);
  await p.route(/^https:\/\/(en\.wikipedia|commons\.wikimedia)\.org\/w\/api\.php/, route => {
    const u = new URL(route.request().url());
    const cors = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
    if (u.host === 'en.wikipedia.org') return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ query: { pages: { '1': { title: u.searchParams.get('titles'), images: [{ title: 'File:Place photo.jpg' }] } } } }) });
    const titles = (u.searchParams.get('titles') || '').split('|'); const pages = {};
    titles.forEach((t, i) => { pages[String(i + 1)] = { title: t.replace(/_/g, ' '), imageinfo: [{ mime: 'image/jpeg', width: 1600, height: 1000, thumburl: 'https://upload.wikimedia.org/x/960px-' + i + '.jpg', url: 'https://upload.wikimedia.org/x/orig' + i + '.jpg', extmetadata: { LicenseShortName: { value: 'CC BY 4.0' }, Artist: { value: 'Fotós' } } }] }; });
    return route.fulfill({ status: 200, headers: cors, body: JSON.stringify({ query: { pages } }) });
  });
  // A 960-as bélyeg NEM jön le (mint egy készüléken, ahol elakad) → a tartalék 500-as kell legyen
  await p.unroute(/^https:\/\/upload\.wikimedia\.org\//);
  await p.route(/^https:\/\/upload\.wikimedia\.org\//, route => /\/960px-/.test(route.request().url()) ? route.fulfill({ status: 404, body: '' }) : route.fulfill({ status: 200, headers: { 'Content-Type': 'image/png' }, body: IMG }));
  const CODE5 = '880066';
  await p.evaluate(({ pl, code, lag }) => {
    Object.keys(_benjiImg).forEach(k => delete _benjiImg[k]); Object.keys(_benjiImgOk).forEach(k => delete _benjiImgOk[k]);
    window.__benjiSpeed = 0.25;
    window.__fbStore['rooms'][code] = { code, players: pl, gameIdx: 0, selectedGames: ['benji'] };
    const mk = (id, top) => { const d = document.createElement('div'); d.id = id; d.style.cssText = `position:absolute;left:0;top:${top}px;width:402px;height:700px;overflow:auto;z-index:9;background:#fff`; document.body.appendChild(d); return d; };
    ReactDOM.createRoot(mk('__h5', 0)).render(React.createElement(BenjiGame, { gameIdx: 0, players: pl, roomCode: code, drinkMult: 1,
      gameMeta: { benjiConfig: { count: 1, secs: 20, types: ['photo'], fame: 4 } }, onResult: () => {}, onAdvance: () => {}, onLiveDrinkUpdate: () => {} }));
    function W() {
      const [room, setRoom] = React.useState(() => window.__fbStore['rooms'][code]);
      React.useEffect(() => firebase.firestore().collection('rooms').doc(code).onSnapshot(s => { const d = s.data() || null; setTimeout(() => setRoom(d), lag); }), []);
      return room ? React.createElement(BenjiObserverView, { code, room, observerName: null }) : null;
    }
    ReactDOM.createRoot(mk('__k5', 700)).render(React.createElement(W));
  }, { pl: PL, code: CODE5, lag: LAG });
  await p.waitForTimeout(800);
  const st5 = () => p.evaluate(c => window.__fbStore['rooms'][c] || {}, CODE5);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => /nem játszik/.test(y.textContent)); x && x.click(); });
  await p.waitForTimeout(400);
  await click(p, '#__k5 [data-benji-pick="p1"]');
  // Vivi is csatlakozott — de az ő telefonja még tölt (itt nincs is felrakva)
  await p.evaluate(c => firebase.firestore().collection('rooms').doc(c).update({ benjiJoined: firebase.firestore.FieldValue.arrayUnion('p2') }), CODE5);
  await p.waitForTimeout(LAG + 500);
  await click(p, '#__h5 [data-benji-start]');
  await p.waitForTimeout(LAG + 1600);
  let r5 = await st5();
  ok(r5.benjiState.phase === 'prep' && r5.benjiState.pimg && r5.benjiState.pimg.srcs.length >= 2, 'képes kérdésnél előbb betöltés jön, a host leküldi a kép címét (tartalékokkal)', JSON.stringify(r5.benjiState.pimg));
  ok(r5.benjiReady && r5.benjiReady.p1 === 0 && r5.benjiReady.p2 === undefined, 'Kecsi telefonja betöltötte és jelezte, Vivi még nem', JSON.stringify(r5.benjiReady));
  ok(/1 \/ 2 kész/.test(await txt(p, '#__h5 [data-benji-prep]')) && /Nálad kész/.test(await txt(p, '#__k5')), 'a host 1/2-t mutat, Kecsi telefonja: „Nálad kész — várjuk a többieket"');
  ok(!(await p.evaluate(() => document.querySelector('#__k5 [data-benji-opt]'))) && !(await p.evaluate(() => document.querySelector('#__h5 [role="timer"]'))), 'amíg nem töltött be mindenkinél, se kérdés, se óra');
  await p.waitForTimeout(1200);
  ok((await st5()).benjiState.phase === 'prep', 'és vár (nem indul el magától a kérdés)');
  // Vivi telefonja is betöltött
  await p.evaluate(c => firebase.firestore().collection('rooms').doc(c).update({ 'benjiReady.p2': 0 }), CODE5);
  ok(await waitFor(p, async () => ((await st5()).benjiState || {}).phase === 'q'), 'ha mindenkinél betöltött → indul a kérdés');
  await p.waitForTimeout(LAG + 300);
  const ph5 = await p.evaluate(() => ({ box: document.querySelector('#__k5 [data-benji-photobox]')?.getAttribute('data-benji-photobox'), src: document.querySelector('#__k5 [data-benji-photo]')?.getAttribute('src') || '', w: document.querySelector('#__k5 [data-benji-photo]')?.naturalWidth || 0 }));
  ok(ph5.box === 'ok' && ph5.w > 0 && /500px-/.test(ph5.src), 'a telefonon rögtön a kép látszik — a 960-as nem jött le, a tartalék 500-as igen', JSON.stringify(ph5));
  await p.evaluate(() => ['__h5','__k5'].forEach(id => document.getElementById(id)?.remove()));

  // ── 4. OFFLINE ──
  console.log('\n===== 4. OFFLINE =====');
  await p.evaluate(({ pl }) => {
    ['__host','__k','__v'].forEach(id => document.getElementById(id)?.remove());
    window.__live = []; window.__res = null;
    const d = document.createElement('div'); d.id = '__off'; d.style.cssText = 'position:absolute;left:0;top:0;width:402px;height:900px;overflow:auto;z-index:9;background:#fff'; document.body.appendChild(d);
    ReactDOM.createRoot(d).render(React.createElement(BenjiGame, { gameIdx: 0, players: pl.slice(0, 2), drinkMult: 1,
      gameMeta: { benjiConfig: { count: 2, types: ['cap'] } },
      onResult: r => { window.__res = r; }, onAdvance: () => {}, onLiveDrinkUpdate: m => window.__live.push(m) }));
  }, { pl: PL });
  await p.waitForTimeout(500);
  ok(/Sere jön/.test(await txt(p, '#__off')), 'offline: az első kérdés Seréé');
  const offQ = await p.evaluate(() => { const b = [...document.querySelectorAll('#__off [data-benji-opt]')]; return b.length; });
  ok(offQ === 4, 'offline: 4 kattintható válasz a host telefonján');
  await click(p, '#__off [data-benji-help]');
  await p.waitForTimeout(100);
  const offGone = await p.evaluate(() => document.querySelectorAll('#__off [data-benji-optstate="gone"]').length);
  ok(offGone === 2, 'offline: a segítség is működik');
  const firstOk = await p.evaluate(() => [...document.querySelectorAll('#__off [data-benji-opt]')].find(x => !x.disabled));
  await p.evaluate(() => { [...document.querySelectorAll('#__off [data-benji-opt]')].find(x => !x.disabled).click(); });
  ok(await waitFor(p, async () => !!(await p.evaluate(() => document.querySelector('#__off [data-benji-next]')))), 'offline: válasz után felfedés');
  await click(p, '#__off [data-benji-next]');
  await p.waitForTimeout(300);
  ok(/Kecsi jön/.test(await txt(p, '#__off')), 'offline: a második kérdés Kecsié (körbejár)');

  // ── 4b. v10.503: SEGÍTSÉG ÁRA + CSÚSZKÁS NÉPESSÉG ──
  console.log('\n===== 4b. SEGITSEG ARA + CSUSZKA =====');
  const hc = await p.evaluate(() => ({ c: [0,1,2,3,4].map(benjiHelpCost).join(','), l: [0,1,2].map(benjiHelpLabel).join(' / ') }));
  ok(hc.c === '0,1,2,3,4' && hc.l === '(ingyenes) / (1 korty) / (2 korty)', 'segítség: az első ingyenes, a második 1 korty, utána mindig eggyel több', JSON.stringify(hc));
  const slGen = await p.evaluate(() => {
    const qs = benjiBuildQuestions(benjiCfgOf({ benjiConfig: { fame: 4, count: 120, types: ['pop'], popMode: 'slider' } }));
    const bands = benjiBuildQuestions(benjiCfgOf({ benjiConfig: { fame: 4, count: 120, types: ['pop'] } }));
    return { n: qs.length, allSl: qs.every(q => q.sl === 1 && q.o.length === 0), near: qs.some(q => benjiPopNear(BENJI_BY_ID[q.c].pop)),
             bandsOk: bands.every(q => !q.sl && q.o.length === 4), def: benjiCfgOf({}).popMode,
             round: [benjiSlToVal(0), benjiSlToVal(1000), benjiSlToVal(benjiValToSl(9.1))] };
  });
  ok(slGen.allSl && slGen.n > 100 && slGen.near, 'csúszkás módban minden népesség-kérdés csúszkás, és a sáv-határ közeli ország is jöhet', JSON.stringify(slGen));
  ok(slGen.bandsOk && slGen.def === 'bands', 'alapból a sávos mód marad (kontroll)');
  ok(slGen.round[0] === 0.01 && slGen.round[1] === 1500 && Math.abs(slGen.round[2] - 9.1) < 0.2, 'a csúszka 10 ezertől 1,5 milliárdig megy, két értékes jegyre kerekít', JSON.stringify(slGen.round));

  // Szobás kör: két telefon, a legközelebbi tipp nyer
  const CODE2 = '880033';
  await p.evaluate(({ pl, code, lag }) => {
    document.getElementById('__off')?.remove();
    window.__fbStore['rooms'][code] = { code, players: pl, gameIdx: 0, selectedGames: ['benji'] };
    window.__res = null; window.__adv = null; window.__live = [];
    const mk = (id, top) => { const d = document.createElement('div'); d.id = id; d.style.cssText = `position:absolute;left:0;top:${top}px;width:402px;height:700px;overflow:auto;z-index:9;background:#fff`; document.body.appendChild(d); return d; };
    ReactDOM.createRoot(mk('__h2', 0)).render(React.createElement(BenjiGame, { gameIdx: 0, players: pl, roomCode: code, drinkMult: 2,
      gameMeta: { benjiConfig: { count: 1, secs: 20, types: ['pop'], popMode: 'slider', fame: 2 } },
      onResult: r => { window.__res = r; }, onAdvance: (dm, pm) => { window.__adv = { dm, pm }; }, onLiveDrinkUpdate: m => { window.__live.push(m); } }));
    const phone = (id, top) => {
      function W() {
        const [room, setRoom] = React.useState(() => window.__fbStore['rooms'][code]);
        React.useEffect(() => firebase.firestore().collection('rooms').doc(code).onSnapshot(s => { const d = s.data() || null; setTimeout(() => setRoom(d), lag); }), []);
        return room ? React.createElement(BenjiObserverView, { code, room, observerName: null }) : null;
      }
      ReactDOM.createRoot(mk(id, top)).render(React.createElement(W));
    };
    phone('__k2', 700); phone('__v2', 1400);
  }, { pl: PL, code: CODE2, lag: LAG });
  await p.waitForTimeout(800);
  const st2 = () => p.evaluate(c => (window.__fbStore['rooms'][c] || {}).benjiState || null, CODE2);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => /nem játszik/.test(y.textContent)); x && x.click(); });
  await p.waitForTimeout(400);
  await click(p, '#__k2 [data-benji-pick="p1"]'); await click(p, '#__v2 [data-benji-pick="p2"]');
  await p.waitForTimeout(LAG + 500);
  await click(p, '#__h2 [data-benji-start]');
  await p.waitForTimeout(LAG + 500);
  let s2 = await st2();
  const actual = await p.evaluate(c => BENJI_BY_ID[c].pop, s2.qs[0].c);
  ok(s2.qs[0].sl === 1, 'a kérdés csúszkás', JSON.stringify(s2.qs[0]));
  ok(await p.evaluate(() => !!document.querySelector('#__k2 [data-benji-slider]') && !document.querySelector('#__k2 [data-benji-help]') && !document.querySelector('#__k2 [data-benji-opt]')),
     'a telefonon csúszka van, válasz-gomb és segítség nincs');
  const slide = (sel, x) => p.evaluate(({ sel, x }) => { const el = document.querySelector(sel + ' [data-benji-slinput]'); const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, String(x)); el.dispatchEvent(new Event('input', { bubbles: true })); }, { sel, x });
  const xNear = await p.evaluate(v => benjiValToSl(v), actual);
  await slide('#__k2', xNear);
  await p.waitForTimeout(80);
  const shown = await txt(p, '#__k2 [data-benji-slval]');
  ok(shown.length > 0, 'a csúszka mellett látszik a beállított szám', shown);
  await click(p, '#__k2 [data-benji-slsend]');
  await p.waitForTimeout(LAG + 200);
  ok(/Beküldve: /.test(await txt(p, '#__k2')) && (await st2()).phase === 'q', 'Kecsi beküldte, a kör még fut');
  await slide('#__v2', actual > 300 ? 0 : 1000);   // Vivi messze tippel
  await p.waitForTimeout(80);
  await click(p, '#__v2 [data-benji-slsend]');
  ok(await waitFor(p, async () => ((await st2()) || {}).phase === 'reveal'), 'mindketten tippeltek → felfedés');
  s2 = await st2();
  const live2 = await p.evaluate(() => window.__live);
  ok((s2.scores || {}).p1 === 1 && !(s2.scores || {}).p2, 'csak a legközelebbi (Kecsi) kap pontot', JSON.stringify(s2.scores));
  ok(JSON.stringify(live2) === '[{"p2":2}]', 'a többiek isznak: Vivi 1 korty × 2', JSON.stringify(live2));
  await p.waitForTimeout(LAG + 200);
  ok(/Te voltál a legközelebb/.test(await txt(p, '#__k2')) && /Más volt közelebb/.test(await txt(p, '#__v2')), 'a telefonok kiírják, ki volt a legközelebb');
  const board = await p.evaluate(() => [...document.querySelectorAll('#__v2 [data-benji-slrow]')].map(x => x.getAttribute('data-benji-slrow') + ':' + x.getAttribute('data-benji-slwin')).join(','));
  ok(board === 'p1:1,p2:0', 'a tippek sorrendje az eltérés szerint, a nyertes jelölve (Vivi telefonján is)', board);
  ok(await p.evaluate(() => !!document.querySelector('#__h2 [data-benji-slboard]')), 'a host is mutatja a tippek sorrendjét');
  ok(/kb\./.test(await txt(p, '#__h2 [data-benji-answer]')), 'a megfejtés-kártya a pontos (kb.) lakosságot írja');

  // Offline csúszka: egyedül ±25%-on belül számít találatnak
  await p.evaluate(({ pl }) => {
    ['__h2','__k2','__v2'].forEach(id => document.getElementById(id)?.remove());
    window.__live2 = [];   // külön tömb: a korábbi, levett példányok időzítői még futhatnak
    const d = document.createElement('div'); d.id = '__off2'; d.style.cssText = 'position:absolute;left:0;top:0;width:402px;height:900px;overflow:auto;z-index:9;background:#fff'; document.body.appendChild(d);
    ReactDOM.createRoot(d).render(React.createElement(BenjiGame, { gameIdx: 3, players: pl.slice(0, 2), drinkMult: 1,
      gameMeta: { benjiConfig: { count: 2, types: ['pop'], popMode: 'slider' } }, onResult: () => {}, onAdvance: () => {}, onLiveDrinkUpdate: m => window.__live2.push(m) }));
  }, { pl: PL });
  await p.waitForTimeout(400);
  const offC = await p.evaluate(() => { const t = document.querySelector('#__off2 [data-benji-qcard]'); return t ? t.textContent : ''; });
  const offPop = await p.evaluate(txt => { const c = BENJI_COUNTRIES.find(c => txt.includes(c.name)); return c ? c.pop : null; }, offC);
  await slide('#__off2', await p.evaluate(v => benjiValToSl(v), offPop));
  await click(p, '#__off2 [data-benji-slsend]');
  ok(await waitFor(p, async () => !!(await p.evaluate(() => document.querySelector('#__off2 [data-benji-next]')))), 'offline csúszka: beküldés után felfedés');
  ok(await p.evaluate(() => /\+1 pont/.test(document.querySelector('#__off2 [data-benji-reveal]')?.textContent || '')) && (await p.evaluate(() => window.__live2.length)) === 0, 'offline: a ±25%-on belüli tipp pontot ér, nincs korty');


  // ── 4c. GYORSASÁGI PONTOZÁS (v10.505) ──
  console.log('\n===== 4c. GYORSASAGI PONTOZAS =====');
  const sp = await p.evaluate(() => ({ t: [0, 2500, 5000, 9000].map(ms => benjiSpeedPts(ms, 5000)).join(','), def: benjiCfgOf({}).speed, on: benjiCfgOf({ benjiConfig: { speed: true } }).speed }));
  ok(sp.t === '1000,750,500,500' && sp.def === false && sp.on === true, 'a képlet: azonnal 1000, félidőnél 750, a végén 500 (alapból KI)', JSON.stringify(sp));
  const CODE3 = '880044';
  await p.evaluate(({ pl, code, lag }) => {
    document.getElementById('__off2')?.remove();
    window.__benjiSpeed = 0.25;   // 20 mp → 5 mp
    window.__fbStore['rooms'][code] = { code, players: pl, gameIdx: 0, selectedGames: ['benji'] };
    window.__res3 = null; window.__adv3 = null; window.__live3 = [];
    const mk = (id, top) => { const d = document.createElement('div'); d.id = id; d.style.cssText = `position:absolute;left:0;top:${top}px;width:402px;height:700px;overflow:auto;z-index:9;background:#fff`; document.body.appendChild(d); return d; };
    ReactDOM.createRoot(mk('__h3', 0)).render(React.createElement(BenjiGame, { gameIdx: 0, players: pl, roomCode: code, drinkMult: 1,
      gameMeta: { benjiConfig: { count: 1, secs: 20, types: ['cap'], fame: 2, speed: true } },
      onResult: r => { window.__res3 = r; }, onAdvance: (dm, pm) => { window.__adv3 = { dm, pm }; }, onLiveDrinkUpdate: m => { window.__live3.push(m); } }));
    const phone = (id, top) => {
      function W() {
        const [room, setRoom] = React.useState(() => window.__fbStore['rooms'][code]);
        React.useEffect(() => firebase.firestore().collection('rooms').doc(code).onSnapshot(s => { const d = s.data() || null; setTimeout(() => setRoom(d), lag); }), []);
        return room ? React.createElement(BenjiObserverView, { code, room, observerName: null }) : null;
      }
      ReactDOM.createRoot(mk(id, top)).render(React.createElement(W));
    };
    phone('__k3', 700); phone('__v3', 1400);
  }, { pl: PL, code: CODE3, lag: LAG });
  await p.waitForTimeout(800);
  const st3 = () => p.evaluate(c => (window.__fbStore['rooms'][c] || {}).benjiState || null, CODE3);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => /nem játszik/.test(y.textContent)); x && x.click(); });
  await p.waitForTimeout(400);
  ok(await p.evaluate(() => !!document.querySelector('#__h3 [data-benji-speedchip]')), 'a lobbyban látszik: ⚡ Gyorsasági pontozás');
  await click(p, '#__k3 [data-benji-pick="p1"]'); await click(p, '#__v3 [data-benji-pick="p2"]');
  await p.waitForTimeout(LAG + 500);
  await click(p, '#__h3 [data-benji-start]');
  await p.waitForTimeout(LAG + 400);
  let s3 = await st3();
  const right = s3.qs[0].a;
  await click(p, `#__k3 [data-benji-opt="${right}"]`);          // Kecsi azonnal
  await p.waitForTimeout(2200);
  await click(p, `#__v3 [data-benji-opt="${right}"]`);          // Vivi ~2 mp-cel később
  ok(await waitFor(p, async () => ((await st3()) || {}).phase === 'reveal'), 'mindketten jól válaszoltak → felfedés');
  s3 = await st3();
  const pk = (s3.scores || {}).p1 || 0, pv = (s3.scores || {}).p2 || 0;
  ok(pk > pv && pk >= 880 && pk <= 1000 && pv >= 500 && pv < pk - 100, 'a gyorsabb több pontot kap (Kecsi > Vivi, mindkettő 500–1000)', JSON.stringify(s3.scores));
  ok(JSON.stringify(s3.hits) === '{"p1":1,"p2":1}' && (await p.evaluate(() => window.__live3.length)) === 0, 'a találatok külön számolódnak, jó válaszra nincs korty', JSON.stringify(s3.hits));
  await p.waitForTimeout(LAG + 200);
  const kt = await txt(p, '#__k3 [data-benji-myres]');
  ok(new RegExp('\\+' + pk + ' pont').test(kt) && /mp alatt/.test(kt), 'a telefon kiírja a pontot és a válaszidőt', kt);
  ok(new RegExp('\\+' + pv + ' pont').test(await txt(p, '#__h3 [data-benji-res="p2"]')) && /mp/.test(await txt(p, '#__h3 [data-benji-res="p2"]')), 'a host felfedés-sora is pontot + időt mutat');
  await click(p, '#__h3 [data-benji-next]');
  await p.waitForTimeout(LAG + 600);
  const bt = await txt(p, '#__h3 [data-benji-board]');
  ok(/pont/.test(bt) && /1 \/ 1 helyes/.test(bt), 'a végeredmény pontszámot és helyes-számot mutat', bt.replace(/\s+/g, ' '));
  const r3 = await p.evaluate(() => ({ res: window.__res3, adv: window.__adv3 }));
  ok(r3.res && JSON.stringify(r3.res.winners.map(x => x.id)) === '["p1"]' && new RegExp(pk + ' pont').test(r3.res.winNote) && JSON.stringify(r3.adv.pm) === '{"p1":1}', 'a gyorsabb nyer, partipontot kap', JSON.stringify(r3.res && r3.res.winNote));
  await p.evaluate(() => ['__h3','__k3','__v3'].forEach(id => document.getElementById(id)?.remove()));


  // ── 4d. CSÚSZKA: LEJÁRATKOR AZ ÁLLÁS SZÁMÍT (v10.506) ──
  console.log('\n===== 4d. CSUSZKA LEJARATKOR =====');
  const CODE4 = '880055';
  await p.evaluate(({ pl, code, lag }) => {
    window.__benjiSpeed = 0.25;   // 20 mp → 5 mp
    window.__fbStore['rooms'][code] = { code, players: pl, gameIdx: 0, selectedGames: ['benji'] };
    window.__live4 = [];
    const mk = (id, top) => { const d = document.createElement('div'); d.id = id; d.style.cssText = `position:absolute;left:0;top:${top}px;width:402px;height:700px;overflow:auto;z-index:9;background:#fff`; document.body.appendChild(d); return d; };
    ReactDOM.createRoot(mk('__h4', 0)).render(React.createElement(BenjiGame, { gameIdx: 0, players: pl, roomCode: code, drinkMult: 1,
      gameMeta: { benjiConfig: { count: 1, secs: 20, types: ['pop'], popMode: 'slider', fame: 2 } },
      onResult: () => {}, onAdvance: () => {}, onLiveDrinkUpdate: m => { window.__live4.push(m); } }));
    const phone = (id, top) => {
      function W() {
        const [room, setRoom] = React.useState(() => window.__fbStore['rooms'][code]);
        React.useEffect(() => firebase.firestore().collection('rooms').doc(code).onSnapshot(s => { const d = s.data() || null; setTimeout(() => setRoom(d), lag); }), []);
        return room ? React.createElement(BenjiObserverView, { code, room, observerName: null }) : null;
      }
      ReactDOM.createRoot(mk(id, top)).render(React.createElement(W));
    };
    phone('__k4', 700); phone('__v4', 1400);
  }, { pl: PL, code: CODE4, lag: LAG });
  await p.waitForTimeout(800);
  const st4 = () => p.evaluate(c => (window.__fbStore['rooms'][c] || {}).benjiState || null, CODE4);
  const ans4 = () => p.evaluate(c => (window.__fbStore['rooms'][c] || {}).benjiAns || {}, CODE4);
  await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => /nem játszik/.test(y.textContent)); x && x.click(); });
  await p.waitForTimeout(400);
  await click(p, '#__k4 [data-benji-pick="p1"]'); await click(p, '#__v4 [data-benji-pick="p2"]');
  await p.waitForTimeout(LAG + 500);
  await click(p, '#__h4 [data-benji-start]');
  await p.waitForTimeout(LAG + 400);
  let s4 = await st4();
  const act4 = await p.evaluate(c => BENJI_BY_ID[c].pop, s4.qs[0].c);
  const near4 = await p.evaluate(v => benjiValToSl(v), act4);
  const far4 = act4 > 300 ? 0 : 1000, mid4 = act4 > 300 ? 120 : 880;
  // Kecsi a helyes érték közelébe húzza, de NEM küldi be
  await slide('#__k4', near4);
  // Vivi messzire tippel és beküldi, aztán továbbhúzza (de már nem küldi be)
  await slide('#__v4', far4); await p.waitForTimeout(60); await click(p, '#__v4 [data-benji-slsend]');
  await p.waitForTimeout(LAG + 150);
  await slide('#__v4', mid4);
  await p.waitForTimeout(400);
  const a4 = await ans4();
  ok(a4.p1 && a4.p1.a === null && typeof a4.p1.sv === 'number' && (await st4()).phase === 'q', 'a csúszka állása beküldés nélkül is felkerül, de nem számít válasznak (a kör fut)', JSON.stringify(a4.p1));
  ok(/csúszka állása számít/.test(await txt(p, '#__k4')), 'a telefon jelzi: ha lejár az idő, a csúszka állása számít');
  ok(await waitFor(p, async () => ((await st4()) || {}).phase === 'reveal', 9000), 'lejárt az idő → felfedés');
  s4 = await st4();
  const r4 = s4.res || {};
  const vMid = await p.evaluate(x => benjiSlToVal(x), mid4);
  ok(r4.p1 && r4.p1.a !== null && r4.p1.auto === true && r4.p1.ok === true && (s4.scores || {}).p1 === 1, 'Kecsi be nem küldött csúszka-állása számított, és ő volt a legközelebb', JSON.stringify(r4.p1));
  ok(r4.p2 && Math.abs(r4.p2.a - vMid) < 1e-9 && r4.p2.auto === true, 'Vivinél a beküldés UTÁNI állás számított (nem a beküldött)', JSON.stringify(r4.p2) + ' vs ' + vMid);
  ok(JSON.stringify(await p.evaluate(() => window.__live4)) === '[{"p2":1}]', 'Vivi iszik (messzebb volt), Kecsi nem');
  await p.waitForTimeout(LAG + 200);
  ok(/csúszka állását vettük/.test(await txt(p, '#__k4 [data-benji-myres]')), 'Kecsi telefonja kiírja: a csúszka állását vettük');
  await p.evaluate(() => ['__h4','__k4','__v4'].forEach(id => document.getElementById(id)?.remove()));


  // ── 4e. 3-2-1 + A HOST-JÁTÉKOS ÓRÁJA (v10.508) ──
  console.log('\n===== 4e. VISSZASZAMLALAS + HOST-JATEKOS =====');
  const CODE6 = '880077';
  await p.evaluate(({ pl, code, lag }) => {
    window.__benjiSpeed = 0.25; window.__benjiCountMs = 1500;
    window.__fbStore['rooms'][code] = { code, players: pl, gameIdx: 0, selectedGames: ['benji'] };
    window.__sw6 = null;
    const mk = (id, top) => { const d = document.createElement('div'); d.id = id; d.style.cssText = `position:absolute;left:0;top:${top}px;width:402px;height:700px;overflow:auto;z-index:9;background:#fff`; document.body.appendChild(d); return d; };
    function H() {
      return React.createElement(BenjiGame, { gameIdx: 0, players: pl, roomCode: code, drinkMult: 1,
        gameMeta: { benjiConfig: { count: 2, secs: 20, types: ['cap'], fame: 2 } }, onResult: () => {}, onAdvance: () => {}, onLiveDrinkUpdate: () => {},
        onSetBuszSwitch: x => { window.__sw6 = x; }, onSetHideFooter: () => {} });
    }
    ReactDOM.createRoot(mk('__h6', 0)).render(React.createElement(H));
    function W() {
      const [room, setRoom] = React.useState(() => window.__fbStore['rooms'][code]);
      React.useEffect(() => firebase.firestore().collection('rooms').doc(code).onSnapshot(s => { const d = s.data() || null; setTimeout(() => setRoom(d), lag); }), []);
      return room ? React.createElement(BenjiObserverView, { code, room, observerName: null }) : null;
    }
    ReactDOM.createRoot(mk('__v6', 700)).render(React.createElement(W));
  }, { pl: PL, code: CODE6, lag: LAG });
  await p.waitForTimeout(800);
  // A host játszik (Kecsi)
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(y => !y.closest('#__v6') && y.textContent.trim() === 'KKecsi'); b && b.click(); });
  await p.waitForTimeout(150);
  await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(y => /Én vagyok: Kecsi/.test(y.textContent)); b && b.click(); });
  await p.waitForTimeout(300);
  await click(p, '#__v6 [data-benji-pick="p2"]');
  await p.waitForTimeout(LAG + 500);
  await click(p, '#__h6 [data-benji-start]');
  await p.waitForTimeout(LAG + 120);
  const cd1 = await p.evaluate(() => ({ h: document.querySelector('#__h6 [data-benji-countdown]')?.getAttribute('data-benji-countdown'), v: document.querySelector('#__v6 [data-benji-countdown]')?.getAttribute('data-benji-countdown'),
    hOpt: !!document.querySelector('#__h6 [data-benji-opt]'), vOpt: !!document.querySelector('#__v6 [data-benji-opt]'), hTimer: !!document.querySelector('#__h6 [role="timer"]') }));
  ok(cd1.h && cd1.v && !cd1.hOpt && !cd1.vOpt && !cd1.hTimer, 'a kérdés előtt 3-2-1 a hoston és a telefonon is — se kérdés, se óra', JSON.stringify(cd1));
  const s6 = await p.evaluate(c => window.__fbStore['rooms'][c].benjiState, CODE6);
  ok(s6.qAt - Date.now() > 300 && s6.cd === 1500, 'a qAt a jövőbe mutat (most + visszaszámlálás)', String(s6.qAt - Date.now()));
  const seen = [];
  for (let i = 0; i < 12; i++) { const n = await p.evaluate(() => document.querySelector('#__h6 [data-benji-countdown]')?.getAttribute('data-benji-countdown')); if (n && !seen.includes(n)) seen.push(n); await p.waitForTimeout(130); }
  ok(seen.join(',') === '3,2,1' || seen.join(',') === '2,1', 'a szám 3 → 2 → 1', seen.join(','));
  ok(await waitFor(p, async () => p.evaluate(() => !!document.querySelector('#__h6 [data-benji-opt]') && !!document.querySelector('#__v6 [data-benji-opt]'))), 'a visszaszámlálás után jön a kérdés');
  // 1,5 mp-cel a kérdés indulása után a host átvált játékosra: az órája ugyanott tart, ahol a hosté
  await p.waitForTimeout(1500);
  const hostLeft = await p.evaluate(() => parseFloat((document.querySelector('#__h6 [role="timer"]')?.getAttribute('aria-label') || '').replace(/[^0-9.,]/g, '').replace(',', '.')));
  await p.evaluate(() => window.__sw6 && window.__sw6.fn());
  await p.waitForTimeout(150);
  const plLeft = await p.evaluate(() => parseFloat((document.querySelector('#__h6 [role="timer"]')?.getAttribute('aria-label') || '').replace(/[^0-9.,]/g, '').replace(',', '.')));
  const plPhone = await p.evaluate(() => !!document.querySelector('#__h6 [data-benji-phone]'));
  ok(plPhone && !isNaN(plLeft) && plLeft < 16 && Math.abs(plLeft - hostLeft) <= 2, 'a host játékos-nézetében az óra a host órájával egyezik (nem az átváltáskor indul)', `host ${hostLeft} → játékos ${plLeft}`);
  await p.evaluate(() => { window.__benjiCountMs = 0; ['__h6','__v6'].forEach(id => document.getElementById(id)?.remove()); });

  // ── 5. BEÁLLÍTÓ LAP ──
  console.log('\n===== 5. BEALLITASOK =====');
  await p.evaluate(() => {
    document.getElementById('__off2')?.remove();
    document.getElementById('__off')?.remove();
    window.__cfg = { regions: ['eu'] };
    const d = document.createElement('div'); d.id = '__cfgwrap'; document.body.appendChild(d);
    function W() { const [c, setC] = React.useState(window.__cfg); window.__cfg = c; return React.createElement(BenjiConfigSheet, { config: c, setConfig: setC, onClose: () => {} }); }
    ReactDOM.createRoot(d).render(React.createElement(W));
  });
  await p.waitForTimeout(400);
  await click(p, '[data-benji-cfg="regions:eu"]');
  await p.waitForTimeout(100);
  ok(JSON.stringify(await p.evaluate(() => window.__cfg.regions)) === '["eu"]', 'az utolsó régiót nem lehet kikapcsolni');
  await click(p, '[data-benji-cfg="regions:af"]');
  await p.waitForTimeout(100);
  ok(JSON.stringify(await p.evaluate(() => window.__cfg.regions)) === '["eu","af"]', 'régió hozzáadható');
  const bodyTxt = await p.evaluate(() => document.body.innerText);
  ok(/Idő kérdésenként/.test(bodyTxt) && /Segítség/.test(bodyTxt), 'a lapon van idő- és segítség-beállítás');
  const timeBtn = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => y.textContent.trim() === '30 mp'); if (!x) return false; x.click(); return true; });
  await p.waitForTimeout(100);
  ok(timeBtn && (await p.evaluate(() => window.__cfg.secs)) === 30, 'az idő állítható (30 mp)');
  const helpOff = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => y.textContent.trim() === 'Ki'); if (!x) return false; x.click(); return true; });
  await p.waitForTimeout(100);
  ok(helpOff && (await p.evaluate(() => window.__cfg.help)) === false, 'a segítség kikapcsolható');
  ok(/Nehezítés/.test(bodyTxt), 'a lapon van Nehezítés-sor');
  ok(/Népesség-kérdés/.test(bodyTxt) && /1 korty, utána mindig eggyel több|ingyenes/.test(bodyTxt), 'a lapon van Népesség-kérdés sor');
  const slBtn = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => y.textContent.trim() === 'Csúszka'); if (!x) return false; x.click(); return true; });
  await p.waitForTimeout(100);
  ok(slBtn && (await p.evaluate(() => window.__cfg.popMode)) === 'slider', 'a népesség-mód állítható (Csúszka)');
  ok(/legközelebbi kap pontot/.test(await p.evaluate(() => document.body.innerText)), 'a sor kiírja a csúszkás szabályt');
  const hardBtn = await p.evaluate(() => { const x = [...document.querySelectorAll('button')].find(y => y.textContent.trim() === 'Nehéz'); if (!x) return false; x.click(); return true; });
  await p.waitForTimeout(100);
  ok(hardBtn && (await p.evaluate(() => window.__cfg.level)) === 'hard', 'a nehezítés állítható (Nehéz)');
  ok(/szomszédai/.test(await p.evaluate(() => document.body.innerText)), 'a sor kiírja, mit jelent a nehéz szint');
  ok(/Gyorsasági pontozás/.test(await p.evaluate(() => document.body.innerText)), 'a lapon van Gyorsasági pontozás sor');
  const spOn = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(y => y.textContent.trim() === 'Be'); const x = b[b.length - 1]; if (!x) return false; x.click(); return true; });
  await p.waitForTimeout(100);
  ok(spOn && (await p.evaluate(() => window.__cfg.speed)) === true && /Kahoot/.test(await p.evaluate(() => document.body.innerText)), 'a gyorsasági pontozás bekapcsolható, a sor kiírja a szabályt');

  ok(errs.length === 0, 'nincs JS hiba', errs.slice(0, 3).join(' | '));
  await b.close();
  console.log(fail ? `\n${fail} HIBA` : '\nMINDEN OK');
  process.exit(fail ? 1 : 0);
})();
