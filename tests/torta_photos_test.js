// v10.481 — DNR a tortán: képek az estékről
//  1) a résztvevő (házigazda) feltölt 2 képet: a `tortaPhotos`-ba bélyeg + meta, a `tortaPhotoFull`-ba
//     a teljes kép UGYANAZZAL az id-vel; a kártyán 2 bélyeg és a darabszám
//  2) a bélyeg KICSI (a lista csak ezt tölti le), a teljes kép nagyobb
//  3) vendég (Vivi) is feltölthet; KÍVÜLÁLLÓ (Dóri, más csapat) látja a képeket, de nem tölthet fel
//  4) nézegető: a koppintott képen nyílik, a teljes képet tölti be, lapoz, Esc bezárja
//  5) törlés: csak a saját képet, két lépésben; mindkét gyűjteményből eltűnik
//  6) kontroll: kódvédelemnél (feloldás nélkül) nincs feltöltés gomb
//  8) v10.483 — feltölteni CSAK az este napján (másnap 6-ig): előtte/utána/dátum nélkül nincs gomb,
//     a résztvevő üzenetet lát, a kívülálló nem; a mező maga is ellenőriz
//  7) v10.482 — videó: darabolva a `tortaVideoPart`-ba, a meta (poszterkocka, hossz, darabszám)
//     a `tortaPhotos`-ba; dekódolhatatlan videó bélyeg nélkül is felmegy; 100 MB fölött hiba és
//     semmi nem íródik; a nézegető összerakja és lejátssza; törléskor a darabok is eltűnnek
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const ROOT = '/home/user/bottle-of-heroes';
const stub = fs.readFileSync(ROOT + '/tests/fbstub.js', 'utf8');
let fail = 0;
const ok = (c, l, e) => { console.log((c ? '  OK   ' : '  HIBA ') + l + (e !== undefined ? '  → ' + e : '')); if (!c) fail++; };
const PROFILES = [
  { id:'p0', name:'Sere',  color:'#E07A5F' }, { id:'p1', name:'Kecsi', color:'#4FC2A0' },
  { id:'p2', name:'Vivi',  color:'#A78BFA' }, { id:'p3', name:'Robi',  color:'#5BA0DB' },
  { id:'p4', name:'Luca',  color:'#F4C95A' }, { id:'p5', name:'Béla',  color:'#98A2B3' },
  { id:'p6', name:'Dóri',  color:'#E0A050' }, { id:'p7', name:'Geri',  color:'#50A0E0' },
];
const pad = n => String(n).padStart(2, '0');
const dayStr = (off, hh) => { const d = new Date(); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${hh}`; };
const CFG = {
  enabled: true, mode: 'torta', tortaTitle: 'DNR a tortán', tippRequireCode: false,
  tortaTeams: [
    { id:'tA', name:'Csapat A', members:['p0','p1'] }, { id:'tB', name:'Csapat B', members:['p2','p3'] },
    { id:'tC', name:'Csapat C', members:['p4','p5'] }, { id:'tD', name:'Csapat D', members:['p6','p7'] },
  ],
  tortaEvenings: [ { id:'e1', date:dayStr(0, '19:00'), hostId:'tA', guestIds:['tB','tC'], locked:false } ],
};
const IMG = ROOT + '/assets/dnr_reveal_app.png';
const mountAs = (p, who) => p.evaluate(who => {
  try { localStorage.setItem('boh_torta_who', who || ''); } catch(e) {}
  window.__bRoot.render(React.createElement(BingoScreen, { key: 'k' + who + Math.random(), go: () => {}, deepLink: true, app: 'torta' }));
}, who);
const store = p => p.evaluate(() => ({ meta: window.__fbStore.tortaPhotos || {}, full: window.__fbStore.tortaPhotoFull || {}, parts: window.__fbStore.tortaVideoPart || {} }));
const upload = async (p, files) => {
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-torta-photoadd="e1"]')]);
  await fc.setFiles(files);
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(250); if (!(await p.evaluate(() => /Feltöltés…/.test(document.getElementById('__b').innerText)))) break; }
  await p.waitForTimeout(300);
};

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const p = await b.newPage({ viewport: { width: 402, height: 1400 } });
  const errs = []; p.on('pageerror', e => { if (!/ServiceWorker/.test(e.message)) errs.push(e.message); });
  await p.route('**://**', r => r.request().url().startsWith('file://') ? r.continue() : r.abort());
  await p.addInitScript(stub);
  // v10.485: a Tortán NEM jegyzi meg a kódot — minden megnyitáskor beírjuk (mint egy felhasználó).
  // `window.__noAutoUnlock = true` alatt nem: ott a kódvédelmet mérjük.
  await p.addInitScript(() => { setInterval(() => {
    if (window.__noAutoUnlock) return;
    const inp = document.querySelector('[data-gate-code]'); if (!inp || inp.__busy) return;
    inp.__busy = true;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(inp, 'TESZT1');
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    setTimeout(() => { const b = document.querySelector('[data-gate-unlock]'); if (b) b.click(); inp.__busy = false; }, 40);
  }, 60); });
  await p.addInitScript(`try{localStorage.setItem('boh_onboarded','1');localStorage.setItem('boh_splash','0');}catch(e){}`);
  await p.goto('file://' + ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3200);
  await p.evaluate(({ profiles, cfg }) => {
    window.__fbStore['config'] = Object.assign(window.__fbStore['config'] || {}, { tippAuth: Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['p' + i, { code: 'TESZT1' }])), bingoConfig: JSON.parse(JSON.stringify(cfg)) });
    window.getProfiles = () => Promise.resolve(profiles);
    const r0 = document.getElementById('root'); if (r0) r0.style.display = 'none';
    const d = document.createElement('div'); d.id = '__b';
    d.style.cssText = 'position:absolute;left:0;top:0;width:402px;min-height:1400px;z-index:9;background:#fff;display:flex;flex-direction:column';
    document.body.appendChild(d); window.__bRoot = ReactDOM.createRoot(d);
  }, { profiles: PROFILES, cfg: CFG });

  console.log('\n===== 1–2. A HÁZIGAZDA FELTÖLT KÉT KÉPET =====');
  await mountAs(p, 'p0'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => !!document.querySelector('[data-torta-photoadd="e1"]')), 'a házigazdának van „Kép feltöltése" gombja');
  await upload(p, [IMG, IMG]);
  let st = await store(p);
  const ids = Object.keys(st.meta);
  ok(ids.length === 2 && ids.every(id => st.full[id]), 'két bélyeg + két teljes kép, UGYANAZZAL az id-vel', JSON.stringify({ meta: ids.length, full: Object.keys(st.full).length }));
  const m0 = st.meta[ids[0]];
  ok(m0.ev === 'e1' && m0.by === 'p0' && m0.name === 'Sere' && m0.w > 0 && m0.h > 0, 'a meta: este, feltöltő, név, méret', JSON.stringify({ ev: m0.ev, by: m0.by, name: m0.name, w: m0.w }));
  ok(m0.th.length < 120000 && st.full[ids[0]].src.length > m0.th.length, '⚠️ a bélyeg kicsi, a teljes kép nagyobb (a lista csak a bélyeget tölti)', JSON.stringify({ th: m0.th.length, full: st.full[ids[0]].src.length }));
  ok(!('src' in m0), 'a listázott dokumentumban NINCS teljes kép');
  const card = await p.evaluate(() => ({ thumbs: document.querySelectorAll('[data-torta-photos="e1"] [data-torta-thumb]').length, t: document.querySelector('[data-torta-photos="e1"]').innerText }));
  ok(card.thumbs === 2 && /Képek, videók az estéről · 2/.test(card.t), 'a kártyán 2 bélyeg és a darabszám', JSON.stringify(card));

  console.log('\n===== 3. VENDÉG IS FELTÖLTHET, KÍVÜLÁLLÓ CSAK NÉZ =====');
  await mountAs(p, 'p2'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => !!document.querySelector('[data-torta-photoadd="e1"]')), 'a vendégnek (Vivi) is van feltöltés gombja');
  await upload(p, [IMG]);
  st = await store(p);
  ok(Object.values(st.meta).filter(x => x.by === 'p2').length === 1, 'a vendég képe is felkerült');
  await mountAs(p, 'p6'); await p.waitForTimeout(900);
  const out = await p.evaluate(() => ({ add: !!document.querySelector('[data-torta-photoadd="e1"]'), thumbs: document.querySelectorAll('[data-torta-thumb]').length }));
  ok(!out.add && out.thumbs === 3, 'a kívülálló (Dóri) látja a 3 képet, de nem tölthet fel', JSON.stringify(out));

  console.log('\n===== 4. NÉZEGETŐ =====');
  await p.evaluate(() => document.querySelectorAll('[data-torta-thumb]')[1].click()); await p.waitForTimeout(600);
  let v = await p.evaluate(() => ({ open: !!document.querySelector('[data-torta-viewer]'), pos: (document.querySelector('[data-torta-viewerpos]') || {}).textContent, img: (document.querySelector('[data-torta-viewerimg]') || {}).getAttribute && document.querySelector('[data-torta-viewerimg]').getAttribute('data-torta-viewerimg'), del: !!document.querySelector('[data-torta-photodel]') }));
  ok(v.open && v.pos === '2 / 3', 'a koppintott (2.) képen nyílik', JSON.stringify(v));
  ok(v.img === 'full', '⚠️ a nézegető a TELJES képet tölti be (nem a bélyeget mutatja)', v.img);
  ok(!v.del, 'más képét nem törölheti (nincs Törlés gomb)');
  await p.evaluate(() => document.querySelector('[data-torta-viewernav="next"]').click()); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelector('[data-torta-viewerpos]').textContent) === '3 / 3', 'a „›" lapoz');
  await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.querySelector('[data-torta-viewerpos]').textContent) === '2 / 3', 'a ← nyíl visszalapoz');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  ok(!(await p.evaluate(() => !!document.querySelector('[data-torta-viewer]'))), 'Esc bezárja');

  console.log('\n===== 5. TÖRLÉS: CSAK A SAJÁT, KÉT LÉPÉSBEN =====');
  await mountAs(p, 'p2'); await p.waitForTimeout(900);
  const myIdx = await p.evaluate(() => [...document.querySelectorAll('[data-torta-thumb]')].length - 1); // a Vivi képe a legújabb
  await p.evaluate(i => document.querySelectorAll('[data-torta-thumb]')[i].click(), myIdx); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-torta-photodel]').click()); await p.waitForTimeout(150);
  st = await store(p);
  ok(Object.keys(st.meta).length === 3 && (await p.evaluate(() => document.querySelector('[data-torta-photodel]').getAttribute('data-torta-photodel'))) === 'confirm', 'az első koppintás csak rákérdez („Biztos? Törlés"), még nem töröl');
  await p.evaluate(() => document.querySelector('[data-torta-photodel]').click()); await p.waitForTimeout(500);
  st = await store(p);
  ok(Object.keys(st.meta).length === 2 && Object.keys(st.full).length === 2 && !Object.values(st.meta).some(x => x.by === 'p2'), 'a második után a kép MINDKÉT gyűjteményből eltűnt', JSON.stringify({ meta: Object.keys(st.meta).length, full: Object.keys(st.full).length }));

  console.log('\n===== 7. VIDEÓ =====');
  await mountAs(p, 'p0'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => (document.querySelector('[data-torta-photoinput]').getAttribute('accept') || '').includes('video/')), 'a feltöltő mező videót is elfogad');
  const before = Object.keys((await store(p)).meta);
  await upload(p, [ROOT + '/tests/fixtures/tiny_reveal.webm']);
  st = await store(p);
  const vId = Object.keys(st.meta).find(id => !before.includes(id));
  const vm = vId && st.meta[vId];
  ok(vm && vm.kind === 'video' && vm.n === 1 && vm.dur > 0.5 && vm.th && vm.th.length > 100 && vm.by === 'p0', 'a videó metája: kind=video, 1 darab, hossz, poszterkocka-bélyeg', JSON.stringify(vm && { kind: vm.kind, n: vm.n, dur: vm.dur, th: (vm.th || '').length }));
  const vParts = Object.entries(st.parts).filter(([k, x]) => x.vid === vId);
  ok(vParts.length === 1 && vParts[0][0] === vId + '_000' && !st.full[vId], 'a darab a `tortaVideoPart`-ba ment (nem a `tortaPhotoFull`-ba)', JSON.stringify(vParts.map(x => x[0])));
  ok(!('d' in vm), 'a listázott meta NEM viszi a videó adatát');
  const vt = await p.evaluate(id => { const b = document.querySelector(`[data-torta-thumb="${id}"]`); return b && { kind: b.getAttribute('data-torta-thumbkind'), t: b.innerText }; }, vId);
  ok(vt && vt.kind === 'video' && /0:01/.test(vt.t), 'a csíkon videó-bélyeg ▶-lel és a hosszal', JSON.stringify(vt));

  // nagyobb, dekódolhatatlan „videó": több darab, bélyeg nélkül
  const big = Buffer.alloc(1572864, 7);
  const before2 = Object.keys(st.meta);
  await upload(p, [{ name: 'nagy.mp4', mimeType: 'video/mp4', buffer: big }]);
  st = await store(p);
  const bId = Object.keys(st.meta).find(id => !before2.includes(id));
  const bm = bId && st.meta[bId];
  const bParts = Object.entries(st.parts).filter(([k, x]) => x.vid === bId);
  ok(bm && bm.kind === 'video' && bm.n === 3 && bParts.length === 3 && bParts.every(([k, x]) => JSON.stringify(x).length < 1000000), '1,5 MB → 3 darab, mind 1 MB alatt', JSON.stringify({ n: bm && bm.n, parts: bParts.length }));
  ok(bm && bm.th === '' && await p.evaluate(id => !!document.querySelector(`[data-torta-thumb="${id}"]`), bId), 'dekódolhatatlan videó is felmegy, bélyeg nélkül is a csíkon van');

  // 100 MB fölött
  const before3 = Object.keys(st.meta).length, parts3 = Object.keys(st.parts).length;
  const tul = require('os').tmpdir() + '/torta_tul_' + process.pid + '.mp4';
  fs.writeFileSync(tul, ''); fs.truncateSync(tul, 101 * 1024 * 1024);   // ritka fájl — a Playwright 50 MB fölötti puffert nem enged
  await upload(p, [tul]);
  try { fs.unlinkSync(tul); } catch(e) {}
  st = await store(p);
  const err = await p.evaluate(() => (document.querySelector('[data-torta-photoerr]') || {}).textContent || '');
  ok(/100 MB/.test(err) && Object.keys(st.meta).length === before3 && Object.keys(st.parts).length === parts3, '100 MB fölött hibaüzenet, és semmi nem íródik', err);

  // nézegető: összerakja és lejátssza
  await p.evaluate(id => document.querySelector(`[data-torta-thumb="${id}"]`).click(), vId);
  let vv = null;
  for (let i = 0; i < 20; i++) { await p.waitForTimeout(250); vv = await p.evaluate(() => { const v = document.querySelector('[data-torta-viewervideo]'); return v && { src: v.src.slice(0, 4), rs: v.readyState, pos: document.querySelector('[data-torta-viewerpos]').textContent }; }); if (vv && vv.rs >= 1) break; }
  ok(vv && vv.src === 'blob' && vv.rs >= 1 && /🎬 0:01/.test(vv.pos), '⚠️ a nézegető a darabokból Blob-URL-t rak össze, és a videó betölt', JSON.stringify(vv));
  const played = await p.evaluate(() => { const v = document.querySelector('[data-torta-viewervideo]'); v.muted = true; return v.play().then(() => new Promise(r => setTimeout(() => r(v.currentTime), 500))).catch(e => -1); });
  ok(played > 0, 'a videó lejátszható', played);
  // a dekódolhatatlan: hibaüzenet, nem akad el
  await p.evaluate(() => document.querySelector('[data-torta-viewernav="next"]').click());
  let bad = '';
  for (let i = 0; i < 20; i++) { await p.waitForTimeout(250); bad = await p.evaluate(() => (document.querySelector('[data-torta-videoload]') || {}).getAttribute ? document.querySelector('[data-torta-videoload]').getAttribute('data-torta-videoload') : ''); if (bad === 'bad') break; }
  ok(bad === 'bad', 'a nem lejátszható videónál üzenet jelenik meg', bad);

  // törlés: a darabok is
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.evaluate(id => document.querySelector(`[data-torta-thumb="${id}"]`).click(), vId); await p.waitForTimeout(400);
  await p.evaluate(() => document.querySelector('[data-torta-photodel]').click()); await p.waitForTimeout(150);
  await p.evaluate(() => document.querySelector('[data-torta-photodel]').click()); await p.waitForTimeout(600);
  st = await store(p);
  ok(!st.meta[vId] && !Object.values(st.parts).some(x => x.vid === vId) && Object.values(st.parts).some(x => x.vid === bId), 'a videó törlésekor a meta ÉS a darabjai eltűnnek (a másik videóé marad)');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);

  console.log('\n===== 8. CSAK AZ ESTE NAPJÁN =====');
  const setDate = (dt) => p.evaluate(dt => { const c = window.__fbStore.config.bingoConfig; c.tortaEvenings[0].date = dt; return firebase.firestore().collection('config').doc('bingoConfig').set(JSON.parse(JSON.stringify(c))); }, dt);
  const look = async who => { await mountAs(p, who); await p.waitForTimeout(800); return p.evaluate(() => ({ add: !!document.querySelector('[data-torta-photoadd="e1"]'), note: (document.querySelector('[data-torta-photoclosed]') || {}).textContent || '', thumbs: document.querySelectorAll('[data-torta-thumb]').length })); };
  let w;
  await setDate(dayStr(0, '00:30')); w = await look('p0');
  ok(w.add && !w.note, 'az este napján (akár reggeli időponttal is) van feltöltés gomb', JSON.stringify(w));
  await setDate(dayStr(-1, '19:00'));
  const late = await p.evaluate(() => new Date().getHours());
  w = await look('p0');
  ok(late < 6 ? w.add : (!w.add && /lezárult/.test(w.note)), late < 6 ? 'tegnapi este: hajnali 6-ig még tölthető' : 'tegnapi este (6 óra után): NINCS gomb, „A feltöltés lezárult"', JSON.stringify(w));
  ok(w.thumbs >= 3, 'a már feltöltött képek továbbra is látszanak', w.thumbs);
  await setDate(dayStr(3, '19:00')); w = await look('p0');
  ok(!w.add && /este napján lehet \(/.test(w.note), 'jövőbeli este: nincs gomb, kiírja a napot', JSON.stringify(w));
  await setDate(''); w = await look('p0');
  ok(!w.add && /még nincs időpont/.test(w.note), 'időpont nélkül: nincs gomb', JSON.stringify(w));
  w = await look('p6');
  ok(!w.add && !w.note, 'a kívülálló nem kap üzenetet sem', JSON.stringify(w));
  // nyitva felejtett képernyő: a gomb még kint, közben az időpont elmúlik → a mező maga is elutasít
  await setDate(dayStr(0, '19:00')); await mountAs(p, 'p0'); await p.waitForTimeout(800);
  const nMeta = Object.keys((await store(p)).meta).length;
  const [fc8] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-torta-photoadd="e1"]')]);
  await p.evaluate(() => { const c = window.__fbStore.config.bingoConfig; c.tortaEvenings[0].date = '2020-01-01T19:00'; firebase.firestore().collection('config').doc('bingoConfig').set(JSON.parse(JSON.stringify(c))); });
  await p.waitForTimeout(400);
  await fc8.setFiles([IMG]); await p.waitForTimeout(1500);
  ok(Object.keys((await store(p)).meta).length === nMeta, '⚠️ ha közben lezárult, a mező sem tölt fel', await p.evaluate(() => (document.querySelector('[data-torta-photoerr]') || {}).textContent || ''));
  await setDate(dayStr(0, '19:00'));

  console.log('\n===== 6. KONTROLL: KÓDVÉDELEM FELOLDÁS NÉLKÜL =====');
  await p.evaluate(() => firebase.firestore().collection('config').doc('bingoConfig').set({ tippRequireCode: true }, { merge: true }));
  await p.evaluate(() => { window.__noAutoUnlock = true; });   // p0 NINCS belépve
  await mountAs(p, 'p0'); await p.waitForTimeout(900);
  const g = await p.evaluate(() => ({ add: !!document.querySelector('[data-torta-photoadd="e1"]'), thumbs: document.querySelectorAll('[data-torta-thumb]').length }));
  ok(!g.add && g.thumbs === 3, 'belépés nélkül: a képek látszanak, feltölteni nem lehet', JSON.stringify(g));

  ok(errs.length === 0, 'nincs JS hiba', errs.join(' | '));
  await b.close();
  console.log(fail ? `\n${fail} HIBA` : '\nMINDEN OK');
  process.exit(fail ? 1 : 0);
})();
