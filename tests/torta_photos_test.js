// v10.481 — DNR a tortán: képek az estékről
//  1) a résztvevő (házigazda) feltölt 2 képet: a `tortaPhotos`-ba bélyeg + meta, a `tortaPhotoFull`-ba
//     a teljes kép UGYANAZZAL az id-vel; a kártyán 2 bélyeg és a darabszám
//  2) a bélyeg KICSI (a lista csak ezt tölti le), a teljes kép nagyobb
//  3) vendég (Vivi) is feltölthet; KÍVÜLÁLLÓ (Dóri, más csapat) látja a képeket, de nem tölthet fel
//  4) nézegető: a koppintott képen nyílik, a teljes képet tölti be, lapoz, Esc bezárja
//  5) törlés: csak a saját képet, két lépésben; mindkét gyűjteményből eltűnik
//  6) kontroll: kódvédelemnél (feloldás nélkül) nincs feltöltés gomb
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
const CFG = {
  enabled: true, mode: 'torta', tortaTitle: 'DNR a tortán', tippRequireCode: false,
  tortaTeams: [
    { id:'tA', name:'Csapat A', members:['p0','p1'] }, { id:'tB', name:'Csapat B', members:['p2','p3'] },
    { id:'tC', name:'Csapat C', members:['p4','p5'] }, { id:'tD', name:'Csapat D', members:['p6','p7'] },
  ],
  tortaEvenings: [ { id:'e1', date:'2026-10-10T19:00', hostId:'tA', guestIds:['tB','tC'], locked:false } ],
};
const IMG = ROOT + '/assets/dnr_reveal_app.png';
const mountAs = (p, who) => p.evaluate(who => {
  try { localStorage.setItem('boh_torta_who', who || ''); } catch(e) {}
  window.__bRoot.render(React.createElement(BingoScreen, { key: 'k' + who + Math.random(), go: () => {}, deepLink: true, app: 'torta' }));
}, who);
const store = p => p.evaluate(() => ({ meta: window.__fbStore.tortaPhotos || {}, full: window.__fbStore.tortaPhotoFull || {} }));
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
  await p.addInitScript(`try{localStorage.setItem('boh_onboarded','1');localStorage.setItem('boh_splash','0');}catch(e){}`);
  await p.goto('file://' + ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3200);
  await p.evaluate(({ profiles, cfg }) => {
    window.__fbStore['config'] = Object.assign(window.__fbStore['config'] || {}, { bingoConfig: JSON.parse(JSON.stringify(cfg)) });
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
  ok(card.thumbs === 2 && /Képek az estéről · 2/.test(card.t), 'a kártyán 2 bélyeg és a darabszám', JSON.stringify(card));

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

  console.log('\n===== 6. KONTROLL: KÓDVÉDELEM FELOLDÁS NÉLKÜL =====');
  await p.evaluate(() => firebase.firestore().collection('config').doc('bingoConfig').set({ tippRequireCode: true }, { merge: true }));
  await mountAs(p, 'p0'); await p.waitForTimeout(900);
  const g = await p.evaluate(() => ({ add: !!document.querySelector('[data-torta-photoadd="e1"]'), thumbs: document.querySelectorAll('[data-torta-thumb]').length }));
  ok(!g.add && g.thumbs === 2, 'kóddal védett, feloldatlan: a képek látszanak, feltölteni nem lehet', JSON.stringify(g));

  ok(errs.length === 0, 'nincs JS hiba', errs.join(' | '));
  await b.close();
  console.log(fail ? `\n${fail} HIBA` : '\nMINDEN OK');
  process.exit(fail ? 1 : 0);
})();
