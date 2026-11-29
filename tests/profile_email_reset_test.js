// v10.486 — Admin → Profilok: e-mail csere → a profil belépő kódja (config/tippAuth.<pid>) törlődik
//  A) az e-mail átírása figyelmeztet, mentéskor a kód eltűnik (a másik profilé marad)
//  B) kontroll: csak a név változik → a kód marad
//  C) a kódkérő utána az ÚJ címet mutatja (maszkolva), és ÚJ kódot küld oda
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const ROOT = '/home/user/bottle-of-heroes';
const stub = fs.readFileSync(ROOT + '/tests/fbstub.js', 'utf8');
let fail = 0;
const ok = (c, l, e) => { console.log((c ? '  OK   ' : '  HIBA ') + l + (e !== undefined ? '  → ' + e : '')); if (!c) fail++; };

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
  const p = await b.newPage({ viewport: { width: 402, height: 1400 } });
  const errs = []; p.on('pageerror', e => { if (!/ServiceWorker/.test(e.message)) errs.push(e.message); });
  await p.route('**://**', r => r.request().url().startsWith('file://') ? r.continue() : r.abort());
  await p.addInitScript(stub);
  await p.addInitScript(`try{localStorage.setItem('boh_onboarded','1');localStorage.setItem('boh_splash','0');}catch(e){}`);
  await p.goto('file://' + ROOT + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3200);
  await p.evaluate(() => {
    window.__profs = [ { id:'p0', name:'Sere', color:'#E07A5F', email:'rossz.cim@example.com' }, { id:'p1', name:'Kecsi', color:'#4FC2A0', email:'kecsi@example.com' } ];
    window.getProfiles = () => Promise.resolve(JSON.parse(JSON.stringify(window.__profs)));
    window.saveProfile = prof => { const i = window.__profs.findIndex(x => x.id === prof.id); window.__profs[i] = Object.assign({}, window.__profs[i], prof); return Promise.resolve(prof.id); };
    window.__fbStore['config'] = Object.assign(window.__fbStore['config'] || {}, {
      tippAuth: { p0: { email:'rossz.cim@example.com', code:'REGI01' }, p1: { email:'kecsi@example.com', code:'KECSI1' } },
      bingoConfig: { enabled:true, mode:'tipp', apps:{ tipp:true }, tippTitle:'Tipp', tippRequireCode:true, tippMailUrl:'https://mail.example/x', teams:[], matches:[] },
    });
    window.__mails = []; window.fetch = (u, o) => { window.__mails.push(JSON.parse(o.body)); return Promise.resolve({}); };
    const r0 = document.getElementById('root'); if (r0) r0.style.display = 'none';
    const d = document.createElement('div'); d.id = '__a';
    d.style.cssText = 'position:absolute;left:0;top:0;width:402px;min-height:1400px;z-index:9;background:#fff;display:flex;flex-direction:column';
    document.body.appendChild(d); window.__aRoot = ReactDOM.createRoot(d);
  });
  const mountAdmin = () => p.evaluate(() => window.__aRoot.render(React.createElement(AdminProfiles, { key: Math.random() })));
  const auth = () => p.evaluate(() => JSON.parse(JSON.stringify((window.__fbStore.config || {}).tippAuth || {})));
  const openEdit = async name => { await p.evaluate(n => { const row = [...document.querySelectorAll('#__a div')].find(d => d.style.cursor === 'pointer' && d.innerText.includes(n) && d.innerText.length < 200); row && row.click(); }, name); await p.waitForTimeout(300); };
  const setInput = (sel, v) => p.evaluate(({ sel, v }) => { const i = document.querySelector(sel); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); }, { sel, v });
  const save = async () => { await p.evaluate(() => [...document.querySelectorAll('#__a button')].find(b => b.textContent === 'Profil mentése').click()); await p.waitForTimeout(500); };

  console.log('\n===== A. E-MAIL CSERE → A KÓD TÖRLŐDIK =====');
  await mountAdmin(); await p.waitForTimeout(600);
  await openEdit('Sere');
  ok(await p.evaluate(() => !!document.querySelector('#__a input[type="email"]')), 'megnyílt a szerkesztő az e-mail mezővel');
  ok(!(await p.evaluate(() => !!document.querySelector('[data-admin-email-reset-note]'))), 'változatlan címnél nincs figyelmeztetés');
  await setInput('#__a input[type="email"]', 'jo.cim@example.com'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => !!document.querySelector('[data-admin-email-reset-note]')), 'átírt címnél figyelmeztet: a régi kód érvénytelen lesz');
  await save();
  let a = await auth();
  ok(!a.p0 && a.p1 && a.p1.code === 'KECSI1', '⚠️ mentés után a Sere kódja törlődött, a Kecsié megmaradt', JSON.stringify(a));
  ok(await p.evaluate(() => window.__profs[0].email) === 'jo.cim@example.com', 'a profil e-mailje az új cím');

  console.log('\n===== B. KONTROLL: CSAK A NÉV VÁLTOZIK =====');
  await mountAdmin(); await p.waitForTimeout(600);
  await openEdit('Kecsi');
  await setInput('#__a input:not([type="email"]):not([type="tel"]):not([type="date"])', 'Kecsike'); await p.waitForTimeout(150);
  await save();
  a = await auth();
  ok(a.p1 && a.p1.code === 'KECSI1', 'név-csere után a kód marad', JSON.stringify(a.p1));

  console.log('\n===== C. A KÓDKÉRŐ AZ ÚJ CÍMET HASZNÁLJA, ÚJ KÓDDAL =====');
  await p.evaluate(() => { try { localStorage.setItem('boh_tipp_who', 'p0'); } catch(e) {} window.__aRoot.render(React.createElement(BingoScreen, { key: 'b' + Math.random(), go: () => {}, deepLink: true, app: 'tipp' })); });
  await p.waitForTimeout(900);
  const lk = await p.evaluate(() => (document.querySelector('[data-gate-email-locked]') || {}).textContent || '');
  ok(/j\*+m@example\.com/.test(lk) && !/rossz/.test(lk), 'a zárolt cím az ÚJ (maszkolva)', lk);
  await p.evaluate(() => document.querySelector('[data-gate-request]').click()); await p.waitForTimeout(500);
  a = await auth();
  const m = await p.evaluate(() => window.__mails.slice(-1)[0]);
  ok(m && m.to === 'jo.cim@example.com' && a.p0 && a.p0.code && a.p0.code !== 'REGI01' && m.code === a.p0.code, '⚠️ ÚJ kód megy az új címre (a régi kód nem jön vissza)', JSON.stringify({ to: m && m.to, uj: a.p0 && a.p0.code }));

  ok(errs.length === 0, 'nincs JS hiba', errs.join(' | '));
  await b.close();
  console.log(fail ? `\n${fail} HIBA` : '\nMINDEN OK');
  process.exit(fail ? 1 : 0);
})();
