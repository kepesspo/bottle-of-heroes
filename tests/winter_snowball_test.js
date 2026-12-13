// v10.492 — Winter Wonderland: Hógolyó-csata (TV + telefon)
//
// Fogódzók:
//  1) TV: a „Hógolyó-csata" gomb lobbyt nyit (új kör-azonosító), játékos nélkül az Indítás
//     tiltott; a csatlakozók csapatonként megjelennek; 3-2-1 → játék → vége → eredmény
//     ⚠️ az eredményt a TV rögzíti a store-ba (győztes, pontok, legjobb dobó), és a vesztes
//     csapat neve + „egy korty" kint van; az „Új csata" új kört nyit, a régi dobások törlődnek
//  2) telefon: a lobby indulására MAGÁTÓL átvált a játékra; név → csatlakozás a KISEBB
//     csapatba; csapatcsere; felfelé húzás = dobás, lefelé NEM; a számláló feltöltődik;
//     eredmény; az Étlap gomb vissza, a sáv újra be; új kör → magától újra beül
//  3) kontroll: nincs játék → a telefonon nincs csatlakozó sáv, a TV-n az étlap
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const ROOT = '/home/user/bottle-of-heroes';
const stub = fs.readFileSync(ROOT + '/tests/fbstub.js', 'utf8');
let fail = 0;
const ok = (c, l, e) => { console.log((c ? '  OK   ' : '  HIBA ') + l + (e !== undefined ? '  → ' + e : '')); if (!c) fail++; };
const click = (p, sel) => p.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.click(); return true; }, sel);
const has = (p, sel) => p.evaluate(s => !!document.querySelector(s), sel);
const attr = (p, sel, a) => p.evaluate(([s, a]) => { const e = document.querySelector(s); return e ? e.getAttribute(a) : null; }, [sel, a]);
const txt = (p, sel) => p.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText : ''; }, sel);
const game = p => p.evaluate(() => (window.__fbStore.config || {}).winterGame || null);
const throwsOf = p => p.evaluate(() => window.__fbStore.winterThrows || {});
const fsSet = (p, coll, id, data) => p.evaluate(([c, i, d]) => firebase.firestore().collection(c).doc(i).set(d, { merge: true }), [coll, id, data]);
const waitFor = async (p, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 6000)) { if (await fn()) return true; await p.waitForTimeout(80); } return false; };

async function open(b, query, init, vp) {
  const p = await b.newPage({ viewport: vp || { width: 1920, height: 1080 } });
  p.__errs = []; p.on('pageerror', e => { if (!/ServiceWorker/.test(e.message)) p.__errs.push(e.message); });
  await p.route('**://**', r => r.request().url().startsWith('file://') ? r.continue() : r.abort());
  await p.addInitScript(stub);
  await p.addInitScript(`try{localStorage.setItem('boh_onboarded','1');localStorage.setItem('boh_splash','0');}catch(e){} window.__wwSbSpeed = 0.1;` + (init || ''));
  await p.goto('file://' + ROOT + '/index.html' + (query || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3000);
  return p;
}
const UNLOCK = "localStorage.setItem('boh_ww_ok','2027.03');";
const seed = (cfg) => `window.__fbStore = window.__fbStore || {}; window.__fbStore.config = Object.assign(window.__fbStore.config || {}, ${JSON.stringify(cfg)});`
  + (cfg.__throws ? `window.__fbStore.winterThrows = ${JSON.stringify(cfg.__throws)};` : '');
const MENU = { guestKey: 'KEY1', title: 'Winter Wonderland', subtitle: 'DNR · The Winter Edition' };

(async () => {
  const b = await chromium.launch();

  console.log('\n===== 1. TV =====');
  let p = await open(b, '?screen=winter', UNLOCK + seed({ winterMenu: MENU }));
  ok(await has(p, '[data-ww-game]') && !(await has(p, '[data-ww-sb]')), 'a TV az étlapot mutatja, a vezérlőn ott a „Hógolyó-csata" gomb');
  await click(p, '[data-ww-game]');
  await waitFor(p, () => has(p, '[data-ww-sb-phase="lobby"]'));
  let g = await game(p);
  ok(g && g.phase === 'lobby' && g.run, 'a gomb lobbyt nyit, új kör-azonosítóval', g && g.run);
  const run1 = g.run;
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('[data-ww-body]')).visibility === 'hidden'), 'a játék alatt az étlap nem látszik át');
  ok(await p.evaluate(() => document.querySelector('[data-ww-sb-start]').disabled), 'játékos nélkül az Indítás tiltott');
  ok(await has(p, '[data-ww-sb] [data-ww-qrimg]'), 'a lobbyban ott a QR-kód');
  await fsSet(p, 'winterThrows', run1 + '_pA', { run: run1, pid: 'pA', name: 'Sere', team: 'blue', n: 0 });
  await fsSet(p, 'winterThrows', run1 + '_pB', { run: run1, pid: 'pB', name: 'Kecsi', team: 'orange', n: 0 });
  await fsSet(p, 'winterThrows', 'OLD_pX', { run: 'OLD', pid: 'pX', name: 'Régi', team: 'blue', n: 99 });
  await p.waitForTimeout(300);
  const ros = await p.evaluate(() => ['blue', 'orange'].map(t => [...document.querySelectorAll(`[data-ww-sb-roster="${t}"] [data-ww-sb-player]`)].map(e => e.textContent).join(',')));
  ok(ros[0] === 'Sere' && ros[1] === 'Kecsi', 'a csatlakozók a saját csapatuknál (a régi kör játékosa nem)', JSON.stringify(ros));
  ok(!(await p.evaluate(() => document.querySelector('[data-ww-sb-start]').disabled)) && /2 fő/.test(await txt(p, '[data-ww-sb-start]')), 'két játékossal indítható', await txt(p, '[data-ww-sb-start]'));
  await click(p, '[data-ww-sb-start]');
  ok(await waitFor(p, () => has(p, '[data-ww-sb-count]'), 2000), '3-2-1 visszaszámlálás');
  ok(await waitFor(p, () => has(p, '[data-ww-sb-phase="play"]'), 3000), 'utána indul a játék');
  g = await game(p);
  ok(g.phase === 'play' && g.playAt, 'a TV a store-ba írta: play', g.phase);
  await fsSet(p, 'winterThrows', run1 + '_pA', { n: 5 });
  await fsSet(p, 'winterThrows', run1 + '_pB', { n: 3 });
  await p.waitForTimeout(250);
  const live = await p.evaluate(() => ({ b: document.querySelector('[data-ww-sb-score="blue"]').textContent, o: document.querySelector('[data-ww-sb-score="orange"]').textContent,
    w: parseFloat(document.querySelector('[data-ww-sb-barblue]').style.width), balls: document.querySelectorAll('[data-ww-sb-ball]').length }));
  ok(/5/.test(live.b) && /3/.test(live.o) && Math.abs(live.w - 62.5) < 0.2, 'élő állás és kötélhúzás-sáv (5 : 3 → 62,5%)', JSON.stringify(live));
  ok(live.balls > 0, 'az új dobások hógolyóként átrepülnek', live.balls);
  ok(await waitFor(p, () => has(p, '[data-ww-sb-phase="result"]'), 6000), 'a 30 mp (gyorsítva) után eredmény');
  g = await game(p);
  ok(g.result && g.result.blue === 5 && g.result.orange === 3 && g.result.winner === 'blue' && g.result.top && g.result.top.name === 'Sere', 'az eredmény a store-ban: Jégcsapok nyert, legjobb dobó Sere', JSON.stringify(g.result));
  const resTxt = await txt(p, '[data-ww-sb-result]');
  ok(/Jégcsapok nyert/.test(resTxt) && /Rénszarvasok: egy korty/.test(resTxt) && /Sere/.test(resTxt), 'a TV kiírja a győztest, a vesztes kortyát és a legjobb dobót', resTxt.replace(/\n/g, ' | '));
  await click(p, '[data-ww-sb-again]');
  ok(await waitFor(p, async () => { const x = await game(p); return x && x.phase === 'lobby' && x.run !== run1; }), '„Új csata": új lobby, új kör-azonosító');
  await p.waitForTimeout(300);
  const left = Object.keys(await throwsOf(p));
  ok(left.length === 0, 'a régi körök dobásai törlődtek', left.join(','));
  await click(p, '[data-ww-sb-close]');
  ok(await waitFor(p, async () => (await game(p)).phase === 'off' && !(await has(p, '[data-ww-sb]'))), 'Vissza az étlaphoz: phase off, a TV újra az étlap');
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('[data-ww-body]')).visibility === 'visible'), 'az étlap újra látszik');
  ok(p.__errs.length === 0, 'nincs JS-hiba', p.__errs.join(' | '));
  await p.close();

  console.log('\n===== 2. TELEFON =====');
  const PHONE = { width: 390, height: 844 };
  p = await open(b, '?screen=winter&m=KEY1', seed({ winterMenu: MENU, winterGame: { phase: 'lobby', run: 'R1', dur: 30 },
    __throws: { R1_pZ: { run: 'R1', pid: 'pZ', name: 'Luca', team: 'blue', n: 0 } } }), PHONE);
  ok(await has(p, '[data-ww-sbp-step="join"]'), 'futó lobbynál a telefon magától a játékot mutatja (név megadása)');
  await p.fill('[data-ww-sb-name]', 'Béla');
  await click(p, '[data-ww-sb-join]');
  await waitFor(p, () => has(p, '[data-ww-sbp-step="lobby"] [data-ww-sb-teambadge]'));
  let th = await throwsOf(p);
  let mine = Object.entries(th).find(([k, v]) => v.name === 'Béla');
  ok(mine && mine[0].startsWith('R1_') && mine[1].team === 'orange', 'csatlakozás a KISEBB csapatba (Luca kék → Béla narancs)', mine && JSON.stringify(mine[1]));
  const myId = mine[0];
  await click(p, '[data-ww-sb-switch]');
  await p.waitForTimeout(200);
  th = await throwsOf(p);
  ok(th[myId].team === 'blue' && (await attr(p, '[data-ww-sb-teambadge]', 'data-ww-sb-teambadge')) === 'blue', 'csapatcsere → kék', th[myId].team);
  await fsSet(p, 'config', 'winterGame', { phase: 'play', playAt: Date.now() });
  ok(await waitFor(p, () => has(p, '[data-ww-sb-pad]')), 'play → dobó felület');
  const pad = await p.$('[data-ww-sb-pad]'); const bb = await pad.boundingBox();
  const cx = bb.x + bb.width / 2, cy = bb.y + bb.height * 0.75;
  const swipe = async (dy) => { await p.mouse.move(cx, cy); await p.mouse.down(); await p.mouse.move(cx, cy + dy / 2); await p.mouse.move(cx, cy + dy); await p.mouse.up(); await p.waitForTimeout(60); };
  await swipe(-160); await swipe(-160); await swipe(-160);
  await swipe(140);    // lefelé: nem dobás
  await swipe(-10);    // túl rövid: nem dobás
  ok((await txt(p, '[data-ww-sbp-mine]')).trim() === '3', 'három felfelé húzás = 3 dobás (lefelé és rövid nem számít)', await txt(p, '[data-ww-sbp-mine]'));
  ok(await waitFor(p, async () => ((await throwsOf(p))[myId] || {}).n === 3, 1500), 'a számláló feltöltődik a store-ba (n = 3)');
  ok(/0:\d\d/.test(await txt(p, '[data-ww-sbp-left]')), 'a telefonon fut az óra', await txt(p, '[data-ww-sbp-left]'));
  await fsSet(p, 'config', 'winterGame', { phase: 'end', endAt: Date.now() });
  await waitFor(p, () => has(p, '[data-ww-sbp-step="end"]'));
  await swipe(-160);
  ok(((await throwsOf(p))[myId] || {}).n === 3, 'a vége után már nem lehet dobni');
  await fsSet(p, 'config', 'winterGame', { result: { blue: 3, orange: 7, winner: 'orange', top: { name: 'Luca', n: 7 } } });
  ok(await waitFor(p, async () => (await attr(p, '[data-ww-sbp-outcome]', 'data-ww-sbp-outcome')) === 'lost'), 'eredmény: a kék vesztett → „Igyál egy kortyot"', await txt(p, '[data-ww-sbp]').then(t => t.replace(/\n/g, ' | ')));
  await click(p, '[data-ww-sb-menu]');
  ok(await waitFor(p, () => has(p, '[data-ww-guestlist]')) && await has(p, '[data-ww-sb-open]'), 'az Étlap gomb visszavisz, és ott a „csatlakozz" sáv');
  await click(p, '[data-ww-sb-open]');
  ok(await waitFor(p, () => has(p, '[data-ww-sbp]')), 'a sáv visszavisz a játékba');
  await click(p, '[data-ww-sb-menu]');
  await fsSet(p, 'config', 'winterGame', { phase: 'lobby', run: 'R2', result: null, playAt: null, endAt: null });
  ok(await waitFor(p, () => has(p, '[data-ww-sbp-step="lobby"]')), '⚠️ új kör: az étlapról magától a játékra vált');
  ok(await waitFor(p, async () => { const t = await throwsOf(p); return Object.entries(t).some(([k, v]) => k.startsWith('R2_') && v.name === 'Béla' && v.team === 'blue' && v.n === 0); }), 'és újra beül ugyanazzal a névvel és csapattal, nullázott számlálóval');
  ok(p.__errs.length === 0, 'nincs JS-hiba', p.__errs.join(' | '));
  await p.close();

  console.log('\n===== 3. KONTROLL: nincs játék =====');
  p = await open(b, '?screen=winter&m=KEY1', seed({ winterMenu: MENU, winterGame: { phase: 'off', run: 'R9' } }), PHONE);
  ok(await has(p, '[data-ww-guestlist]') && !(await has(p, '[data-ww-sb-open]')) && !(await has(p, '[data-ww-sbp]')), 'kikapcsolt játéknál a telefon az étlapot mutatja, csatlakozó sáv nélkül');
  await p.close();
  p = await open(b, '?screen=winter&m=KEY1', seed({ winterMenu: MENU }), PHONE);
  ok(await has(p, '[data-ww-guestlist]') && !(await has(p, '[data-ww-sb-open]')), 'játék-dokumentum nélkül is');
  const items = await p.evaluate(() => [...document.querySelectorAll('[data-ww-itemname]')].map(e => e.textContent).join(' | '));
  ok(/Christmas Cheese Tree/.test(items) && /Winter Pork Tenderloin/.test(items) && /Winter Wonderland Cheesecake/.test(items), 'az alapétlap a valódi három fogás', items);
  await p.close();

  await b.close();
  console.log(fail ? `\n❌ ${fail} HIBA` : '\n✅ MIND ZÖLD');
  process.exit(fail ? 1 : 0);
})();
