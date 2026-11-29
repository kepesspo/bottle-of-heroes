// v10.483 — kódos védelem: a kódot a profilhoz KÖTÖTT címre küldjük, a felületen nem írható át
//  A) még nincs kötött cím: beírható; kódkéréskor ez lesz a kötött cím (tippAuth + profil)
//  B) utána nincs mező, csak a maszkolt cím; az „Újraküldés" MINDIG erre küld
//  C) az admin által beállított profil-e-mail a kötött cím — a profilt nem írjuk felül
//  D) a teljes cím sehol nem látszik a felületen (maszkolva)
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const ROOT = '/home/user/bottle-of-heroes';
const stub = fs.readFileSync(ROOT + '/tests/fbstub.js', 'utf8');
let fail = 0;
const ok = (c, l, e) => { console.log((c ? '  OK   ' : '  HIBA ') + l + (e !== undefined ? '  → ' + e : '')); if (!c) fail++; };
const PROFILES = [ { id:'p0', name:'Sere', color:'#E07A5F' }, { id:'p1', name:'Kecsi', color:'#4FC2A0', email:'kecsi.admin@example.com' } ];
const CFG = { enabled:true, mode:'tipp', tippTitle:'Tippbajnokság', tippRequireCode:true, tippMailUrl:'https://mail.example/x', teams:[], matches:[] };
const mountAs = (p, who) => p.evaluate(who => {
  try { localStorage.setItem('boh_tipp_who', who || ''); } catch(e) {}
  window.__bRoot.render(React.createElement(BingoScreen, { key:'k' + Math.random(), go:() => {}, deepLink:true, app:'tipp' }));
}, who);
const gate = p => p.evaluate(() => ({
  input: !!document.querySelector('[data-gate-email]'), locked: (document.querySelector('[data-gate-email-locked]') || {}).textContent || '',
  note: !!document.querySelector('[data-gate-email-note]'), btn: (document.querySelector('[data-gate-request]') || {}).textContent || '',
  text: document.getElementById('__b').innerText,
}));
const auth = p => p.evaluate(() => ((window.__fbStore.config || {}).tippAuth) || {});
const mails = p => p.evaluate(() => window.__mails.map(m => JSON.parse(m).to));

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const p = await b.newPage({ viewport: { width: 402, height: 1200 } });
  const errs = []; p.on('pageerror', e => { if (!/ServiceWorker/.test(e.message)) errs.push(e.message); });
  await p.route('**://**', r => r.request().url().startsWith('file://') ? r.continue() : r.abort());
  await p.addInitScript(stub);
  await p.addInitScript(`try{localStorage.setItem('boh_onboarded','1');localStorage.setItem('boh_splash','0');}catch(e){}`);
  await p.goto('file://' + ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3200);
  await p.evaluate(({ profiles, cfg }) => {
    window.__fbStore['config'] = Object.assign(window.__fbStore['config'] || {}, { bingoConfig: JSON.parse(JSON.stringify(cfg)) });
    window.getProfiles = () => Promise.resolve(profiles);
    window.__mails = []; window.fetch = (u, o) => { window.__mails.push(o.body); return Promise.resolve({}); };
    const r0 = document.getElementById('root'); if (r0) r0.style.display = 'none';
    const d = document.createElement('div'); d.id = '__b';
    d.style.cssText = 'position:absolute;left:0;top:0;width:402px;min-height:1200px;z-index:9;background:#fff;display:flex;flex-direction:column';
    document.body.appendChild(d); window.__bRoot = ReactDOM.createRoot(d);
  }, { profiles: PROFILES, cfg: CFG });

  console.log('\n===== A. ELSŐ KÓDKÉRÉS: A CÍM BEÍRHATÓ, UTÁNA KÖTÖTT =====');
  await mountAs(p, 'p0'); await p.waitForTimeout(900);
  let g = await gate(p);
  ok(g.input && !g.locked && /nem írható át/.test(g.text), 'kötött cím nélkül van mező, és előre szól, hogy utána nem írható át', JSON.stringify({ input: g.input, locked: g.locked }));
  await p.fill('[data-gate-email]', 'sere.eredeti@example.com');
  await p.click('[data-gate-request]'); await p.waitForTimeout(500);
  let a = await auth(p);
  ok(a.p0 && a.p0.email === 'sere.eredeti@example.com' && a.p0.code, 'a cím a tippAuth-ba került a kóddal', JSON.stringify(a.p0));
  ok((await mails(p)).join() === 'sere.eredeti@example.com', 'a kód erre a címre ment');
  g = await gate(p);
  ok(!g.input && /s\*+i@example\.com/.test(g.locked), '⚠️ a kérés után RÖGTÖN nincs mező, csak a maszkolt cím', JSON.stringify(g.locked));
  const code1 = a.p0.code;

  console.log('\n===== B. ÚJRANYITVA: NEM ÍRHATÓ ÁT, MINDIG A KÖTÖTT CÍMRE MEGY =====');
  await mountAs(p, 'p0'); await p.waitForTimeout(900);
  g = await gate(p);
  ok(!g.input && g.locked && g.note && /Újraküldés/.test(g.btn), 'nincs e-mail mező, a cím zárolt, „Szólj az adminnak" jegyzet', JSON.stringify({ input: g.input, locked: g.locked, btn: g.btn }));
  ok(!/sere\.eredeti@example\.com/.test(g.text), 'a teljes cím nem látszik a felületen');
  await p.click('[data-gate-request]'); await p.waitForTimeout(500);
  a = await auth(p);
  ok((await mails(p)).slice(-1)[0] === 'sere.eredeti@example.com' && a.p0.email === 'sere.eredeti@example.com' && a.p0.code === code1, 'az Újraküldés UGYANARRA a címre, ugyanazzal a kóddal megy', JSON.stringify(a.p0));
  ok(/Elküldtük a kódot ide: s\*+i@example\.com/.test(await p.evaluate(() => (document.querySelector('[data-gate-sent]') || {}).textContent || '')), 'a visszaigazolás is maszkolt');

  console.log('\n===== C. ADMIN ÁLTAL BEÁLLÍTOTT PROFIL-E-MAIL =====');
  const profBefore = JSON.stringify(await p.evaluate(() => window.__fbStore.profiles || null));
  await mountAs(p, 'p1'); await p.waitForTimeout(900);
  g = await gate(p);
  ok(!g.input && /k\*+n@example\.com/.test(g.locked), 'a profil e-mailje zárolt, maszkolva', g.locked);
  await p.click('[data-gate-request]'); await p.waitForTimeout(500);
  a = await auth(p);
  ok((await mails(p)).slice(-1)[0] === 'kecsi.admin@example.com' && a.p1 && a.p1.email === 'kecsi.admin@example.com', 'a kód a profil címére ment', JSON.stringify(a.p1));
  ok(JSON.stringify(await p.evaluate(() => window.__fbStore.profiles || null)) === profBefore, 'a profil e-mailjét nem írtuk felül');

  console.log('\n===== D. KONTROLL: A MASZKOLÓ =====');
  const m = await p.evaluate(() => [bohMaskEmail('ab@x.hu'), bohMaskEmail('a@x.hu'), bohMaskEmail('szecsike@gmail.com')]);
  ok(m[0] === 'a*@x.hu' && m[1] === 'a*@x.hu' && m[2] === 's******e@gmail.com', 'rövid és hosszú név maszkolása', JSON.stringify(m));

  ok(errs.length === 0, 'nincs JS hiba', errs.join(' | '));
  await b.close();
  console.log(fail ? `\n${fail} HIBA` : '\nMINDEN OK');
  process.exit(fail ? 1 : 0);
})();
