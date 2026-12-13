// v10.490 — Winter Wonderland: jelszavas TV-étlap + itallap, QR-kóddal a telefonra
//
// Fogódzók:
//  1) jelszó nélkül nincs étlap; rossz jelszó → „Hibás jelszó"; a képernyő gombjaival ÉS a
//     billentyűzettel beírt 2027.03 enged be; az eszköz megjegyzi; a lakat kilépteti
//  2) TV (1920×1080): két oszlop, QR a fejlécben, a vendég-kulcs magától létrejön, és
//     NINCS görgetés — a vezérlők nem lógnak rá a QR-ra
//  3) ⚠️ sok tételnél a betű zsugorodik (--k < 1), és MINDEN tétel kifér — enélkül egy
//     hosszú itallap alja a TV-n némán levágódna
//  4) szerkesztő: átírás, új szekció + tétel, a név nélküli tétel kimarad, a mentés a
//     store-ba megy, és a TV azonnal mutatja
//  5) telefon (QR-link): jelszó NÉLKÜL, Étlap/Itallap fül, élő frissítés; rossz kulcs → hiba
//  6) a DNR központban ott a kártya, és a vissza a központba visz
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const ROOT = '/home/user/bottle-of-heroes';
const stub = fs.readFileSync(ROOT + '/tests/fbstub.js', 'utf8');
let fail = 0;
const ok = (c, l, e) => { console.log((c ? '  OK   ' : '  HIBA ') + l + (e !== undefined ? '  → ' + e : '')); if (!c) fail++; };
const click = (p, sel) => p.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.click(); return true; }, sel);
const has = (p, sel) => p.evaluate(s => !!document.querySelector(s), sel);

async function open(b, query, init, vp) {
  const p = await b.newPage({ viewport: vp || { width: 1920, height: 1080 } });
  p.__errs = []; p.on('pageerror', e => { if (!/ServiceWorker/.test(e.message)) p.__errs.push(e.message); });
  await p.route('**://**', r => r.request().url().startsWith('file://') ? r.continue() : r.abort());
  await p.addInitScript(stub);
  await p.addInitScript(`try{localStorage.setItem('boh_onboarded','1');localStorage.setItem('boh_splash','0');}catch(e){}` + (init || ''));
  await p.goto('file://' + ROOT + '/index.html' + (query || ''), { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3000);
  return p;
}
const UNLOCK = "localStorage.setItem('boh_ww_ok','2027.03');";
const seed = (doc) => `window.__fbStore = window.__fbStore || {}; window.__fbStore.config = Object.assign(window.__fbStore.config || {}, { winterMenu: ${JSON.stringify(doc)} });`;

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });

  console.log('\n===== 1. JELSZÓ =====');
  let p = await open(b, '?screen=winter');
  ok(await has(p, '[data-ww-gate]') && !(await has(p, '[data-ww-board]')), 'jelszó nélkül csak a kapu látszik');
  ok(await p.evaluate(() => document.title) === 'Winter Wonderland', 'az oldal címe „Winter Wonderland"');
  for (const k of '2027.04') await click(p, `[data-ww-key="${k}"]`);
  await p.waitForTimeout(300);
  ok(/Hibás jelszó/.test(await p.evaluate(() => document.querySelector('[data-ww-gate-err]').textContent)), 'rossz jelszó → „Hibás jelszó"');
  await p.waitForTimeout(800);
  ok(!(await has(p, '[data-ww-board]')), 'rossz jelszóval nem enged be');
  for (const k of '2027.03') await click(p, `[data-ww-key="${k}"]`);
  await p.waitForTimeout(600);
  ok(await has(p, '[data-ww-board]'), '⚠️ a képernyő gombjaival beírt 2027.03 beenged');
  ok(await p.evaluate(() => localStorage.getItem('boh_ww_ok')) === '2027.03', 'az eszköz megjegyzi');
  // ⚠️ Újratöltéssel NEM mérjük: a headless Chromium file:// alatt az újratöltésnél néha
  // elveszíti a localStorage-ot (az egész appban, a központ oldalán is — mérve). Ezért a
  // megjegyzett állapotot előre beírt értékkel nyitjuk (lent), a lakatot itt.
  await p.mouse.move(400, 400); await p.waitForTimeout(150);
  await click(p, '[data-ww-lock]'); await p.waitForTimeout(400);
  ok(await has(p, '[data-ww-gate]') && !(await p.evaluate(() => localStorage.getItem('boh_ww_ok'))), 'a lakat kilépteti és elfelejti');
  await p.keyboard.type('2027,03'); await p.waitForTimeout(600);
  ok(await has(p, '[data-ww-board]'), 'billentyűzettel is (a vessző is pontnak számít)');
  ok(p.__errs.length === 0, 'nincs JS hiba', p.__errs.join(' | '));
  await p.close();
  p = await open(b, '?screen=winter', UNLOCK);
  ok(await has(p, '[data-ww-board]') && !(await has(p, '[data-ww-gate]')), 'megjegyzett jelszóval újranyitva nem kéri újra');
  await p.close();
  p = await open(b, '?screen=winter', "localStorage.setItem('boh_ww_ok','2026.01');");
  ok(await has(p, '[data-ww-gate]'), 'kontroll: egy RÉGI jelszó tárolva → újra kéri (jelszócserénél)');
  await p.close();

  console.log('\n===== 2. TV-NÉZET (1920×1080) =====');
  p = await open(b, '?screen=winter', UNLOCK);
  const tv = await p.evaluate(() => {
    const r = s => { const e = document.querySelector(s); return e ? e.getBoundingClientRect() : null; };
    const food = r('[data-ww-food]'), drinks = r('[data-ww-drinks]'), qr = r('[data-ww-qr]');
    const store = window.__fbStore.config && window.__fbStore.config.winterMenu;
    const qrImg = document.querySelector('[data-ww-qrimg]');
    const boxes = [...document.querySelectorAll('[data-ww-fitbox]')].map(b => ({ need: b.firstElementChild.scrollHeight, avail: b.clientHeight }));
    return { food, drinks, qr, key: store && store.guestKey, qrOk: !!(qrImg && /^data:image\/png/.test(qrImg.src)), boxes,
      pageScroll: document.documentElement.scrollHeight - innerHeight, title: (document.querySelector('[data-ww-title]') || {}).textContent,
      cols: [...document.querySelectorAll('[data-ww-cols]')].map(x => x.getAttribute('data-ww-cols')).join(','),
      sample: !!document.querySelector('[data-ww-sample]'), items: document.querySelectorAll('[data-ww-item]').length, wide: document.querySelector('[data-ww-board]').getAttribute('data-ww-wide') };
  });
  ok(tv.wide === '1' && tv.food && tv.drinks && Math.abs(tv.food.top - tv.drinks.top) < 2 && tv.food.right < tv.drinks.left, 'két oszlop egymás mellett: Étlap | Itallap', JSON.stringify([tv.food && tv.food.left, tv.drinks && tv.drinks.left]));
  ok(tv.title === 'Winter Wonderland' && tv.sample && tv.items === 12, 'a mintatartalom (12 tétel) a címmel, „Mintatartalom" jelzéssel', tv.items);
  ok(!!tv.key && tv.qrOk && tv.qr && tv.qr.top < 260, '⚠️ a vendég-kulcs magától létrejött, és a QR a fejlécben áll', tv.key);
  ok(tv.boxes.length === 2 && tv.boxes.every(x => x.need <= x.avail + 1) && tv.pageScroll <= 0, 'minden kifér, nincs görgetés', JSON.stringify(tv.boxes));
  ok(tv.cols === '1,1', 'kontroll: a rövid lap EGY hasábban marad', tv.cols);
  await p.mouse.move(600, 600); await p.waitForTimeout(200);
  const ov = await p.evaluate(() => {
    const q = document.querySelector('[data-ww-qr]').getBoundingClientRect();
    return [...document.querySelectorAll('[data-ww-controls] button')].some(b => { const r = b.getBoundingClientRect(); return !(r.right < q.left || r.left > q.right || r.bottom < q.top || r.top > q.bottom); });
  });
  ok(!ov, 'a vezérlő gombok nem lógnak rá a QR-kódra');
  const qrUrl = await p.evaluate(() => (window.__fbStore.config.winterMenu || {}).guestKey);
  await p.close();

  console.log('\n===== 3. HOSSZÚ ÉTLAP: ZSUGORODIK, DE KIFÉR =====');
  const many = (pre, n) => [{ title: pre + ' I', items: Array.from({ length: n }, (_, i) => ({ name: pre + ' tétel ' + (i + 1), desc: 'hosszabb leírás, több összetevővel és fűszerrel', tag: i % 4 ? '' : 'vega' })) },
                            { title: pre + ' II', items: Array.from({ length: n }, (_, i) => ({ name: pre + ' második ' + (i + 1), desc: 'leírás', tag: '' })) }];
  p = await open(b, '?screen=winter', UNLOCK + seed({ guestKey: 'K1', food: many('Étel', 10), drinks: many('Ital', 14) }));
  await p.waitForTimeout(600);
  const fit = await p.evaluate(() => ({
    k: +getComputedStyle(document.querySelector('[data-ww-board]')).getPropertyValue('--k'),
    boxes: [...document.querySelectorAll('[data-ww-fitbox]')].map(b => ({ need: b.firstElementChild.scrollHeight, avail: b.clientHeight })),
    last: (() => { const l = [...document.querySelectorAll('[data-ww-drinks] [data-ww-item]')].pop(); const box = l.closest('[data-ww-fitbox]').getBoundingClientRect(); const r = l.getBoundingClientRect(); return { b: r.bottom, box: box.bottom }; })(),
    n: document.querySelectorAll('[data-ww-item]').length,
    cols: (document.querySelector('[data-ww-drinks] [data-ww-cols]') || {}).getAttribute && document.querySelector('[data-ww-drinks] [data-ww-cols]').getAttribute('data-ww-cols'),
  }));
  ok(fit.n === 48 && fit.cols === '2' && fit.k >= 0.42, '⚠️ 48 tételnél a lapok KÉT hasábra váltanak (nem a minimumig zsugorodnak egy hasábban)', fit.cols + ' / ' + fit.k.toFixed(2));
  ok(fit.boxes.every(x => x.need <= x.avail + 1) && fit.last.b <= fit.last.box, '⚠️ és az itallap UTOLSÓ tétele is a lapon belül marad', JSON.stringify(fit.last));
  await p.close();

  console.log('\n===== 4. SZERKESZTŐ =====');
  p = await open(b, '?screen=winter', UNLOCK + seed({ guestKey: 'K2', title: 'Winter Wonderland', subtitle: 'DNR a tortán',
    food: [{ title: 'Főétel', items: [{ name: 'Régi étel', desc: 'régi leírás', tag: '' }] }], drinks: [{ title: 'Ital', items: [{ name: 'Tea', desc: '', tag: '' }] }] }));
  await p.mouse.move(500, 500); await p.waitForTimeout(150);
  await click(p, '[data-ww-edit]'); await p.waitForTimeout(400);
  ok(await has(p, '[data-ww-editor]'), 'a Szerkesztés gomb megnyitja a szerkesztőt');
  await p.fill('[data-ww-editor] [data-ww-item-name]', 'Bejgli');
  await p.fill('[data-ww-editor] [data-ww-item-desc]', 'diós és mákos');
  await click(p, '[data-ww-add-sec]'); await p.waitForTimeout(150);
  const secs = await p.$$('[data-ww-editor] [data-ww-sec-title]');
  await secs[1].fill('Desszert');
  const names = await p.$$('[data-ww-editor] [data-ww-item-name]');
  await names[1].fill('Mézeskalács');
  await click(p, '[data-ww-editor] [data-ww-ed-sec]:nth-of-type(2) [data-ww-add-item]');   // üres tétel: kimarad
  await p.evaluate(() => { const b = document.querySelectorAll('[data-ww-add-item]'); b[b.length - 1].click(); });
  await p.waitForTimeout(150);
  await click(p, '[data-ww-edtab="drinks"]'); await p.waitForTimeout(150);
  await p.fill('[data-ww-editor] [data-ww-item-name]', 'Forralt bor');
  await p.fill('[data-ww-editor] [data-ww-item-tag]', 'meleg');
  await click(p, '[data-ww-save]'); await p.waitForTimeout(600);
  const saved = await p.evaluate(() => window.__fbStore.config.winterMenu);
  ok(!(await has(p, '[data-ww-editor]')), 'mentés után a szerkesztő bezárul');
  ok(saved.food.length === 2 && saved.food[0].items[0].name === 'Bejgli' && saved.food[0].items[0].desc === 'diós és mákos', 'a store-ban az átírt tétel', JSON.stringify(saved.food[0]));
  ok(saved.food[1].title === 'Desszert' && saved.food[1].items.length === 1 && saved.food[1].items[0].name === 'Mézeskalács', '⚠️ az új szekció és tétel megvan, a NÉV NÉLKÜLI tétel kimaradt', JSON.stringify(saved.food[1]));
  ok(saved.drinks[0].items[0].name === 'Forralt bor' && saved.drinks[0].items[0].tag === 'meleg' && saved.guestKey === 'K2', 'az itallap is, és a vendég-kulcs megmaradt');
  const shown = await p.evaluate(() => ({ t: document.querySelector('[data-ww-board]').innerText, sample: !!document.querySelector('[data-ww-sample]') }));
  ok(/Bejgli/.test(shown.t) && /Mézeskalács/.test(shown.t) && /DESSZERT/i.test(shown.t) && !/Régi étel/.test(shown.t) && !shown.sample, 'a TV azonnal az új étlapot mutatja');
  ok(p.__errs.length === 0, 'nincs JS hiba', p.__errs.join(' | '));
  await p.close();

  console.log('\n===== 5. TELEFON (QR-LINK) =====');
  const doc = { guestKey: 'KEY9', title: 'Winter Wonderland', subtitle: 'DNR a tortán',
    food: [{ title: 'Főétel', items: [{ name: 'Töltött káposzta', desc: 'tejföllel', tag: '' }] }], drinks: [{ title: 'Melegítők', items: [{ name: 'Forralt bor', desc: '', tag: '' }] }] };
  p = await open(b, '?screen=winter&m=KEY9', seed(doc), { width: 390, height: 844 });
  ok(await has(p, '[data-ww-guest]') && !(await has(p, '[data-ww-gate]')), '⚠️ a QR-link jelszó NÉLKÜL az étlapot nyitja');
  const g1 = await p.evaluate(() => document.querySelector('[data-ww-guestlist]').innerText);
  ok(/Töltött káposzta/.test(g1) && !/Forralt bor/.test(g1), 'alapból az Étlap fül');
  await click(p, '[data-ww-tab="drinks"]'); await p.waitForTimeout(200);
  ok(/Forralt bor/.test(await p.evaluate(() => document.querySelector('[data-ww-guestlist]').innerText)), 'az Itallap fül az italokat mutatja');
  await p.evaluate(() => firebase.firestore().collection('config').doc('winterMenu').set({ drinks: [{ title: 'Melegítők', items: [{ name: 'Hot Toddy', desc: '', tag: '' }] }] }, { merge: true }));
  await p.waitForTimeout(400);
  ok(/Hot Toddy/.test(await p.evaluate(() => document.querySelector('[data-ww-guestlist]').innerText)), 'élőben frissül, ha a szervezők átírják');
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  ok(wide <= 0, '390 px-en nincs vízszintes görgetés', wide);
  ok(!(await has(p, '[data-ww-edit]')) && !(await has(p, '[data-ww-editor]')), 'a telefonon nincs szerkesztés');
  await p.close();
  p = await open(b, '?screen=winter&m=ROSSZ', seed(doc), { width: 390, height: 844 });
  ok(await has(p, '[data-ww-badlink]') && !(await has(p, '[data-ww-guest]')), 'rossz kulcs → „Ez a link már nem érvényes"');
  await p.close();

  console.log('\n===== 6. DNR KÖZPONT =====');
  p = await open(b, '', UNLOCK, { width: 390, height: 844 });
  const cards = await p.evaluate(() => [...document.querySelectorAll('[data-hub-card]')].map(x => x.getAttribute('data-hub-card')));
  // a „DNR a tortán" kártya alapból rejtett (bingoConfig.apps) — ha látszik, utána, ha nem, az Events után
  const after = cards.includes('torta') ? 'torta' : 'log';
  ok(cards.includes('winter') && cards.indexOf('winter') === cards.indexOf(after) + 1, 'a Winter Wonderland kártya a „DNR a tortán" helyén / után', cards.join(','));
  await click(p, '[data-hub-open="winter"]'); await p.waitForTimeout(500);
  await click(p, '[data-hub-open="winter"]'); await p.waitForTimeout(900);
  ok(await has(p, '[data-ww-board]'), 'a központból megnyílik');
  await p.mouse.move(200, 300); await p.waitForTimeout(150);
  await click(p, '[data-ww-back]'); await p.waitForTimeout(800);
  ok(await p.evaluate(() => document.querySelector('[data-dnr-hub]') && !document.querySelector('[data-ww-screen]')), 'a vissza a központba visz');
  await p.close();

  await b.close();
  console.log(fail ? `\n❌ ${fail} HIBA` : '\n✅ MINDEN ELLENORZES RENDBEN');
  process.exit(fail ? 1 : 0);
})();
