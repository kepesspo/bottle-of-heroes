// v10.496–497 — Kiegészítők → „Ország-Város": Betű + Szó-ellenőrző fül.
//
// v10.497 óta a létezés-ellenőrzés Google keresés (új lapon), nem Wikipédia. A teszt
// a window.open-t helyettesíti (rögzíti az URL-t), és minden külső kérést naplóz. Fogódzók:
//  1) a Szó-ellenőrző betű nélkül nem ellenőriz; a húzott betű átjön (a „Szó ellenőrzése" link)
//  2) jó kezdőbetű → „Jó kezdőbetű", és RÖGTÖN megnyílik a Google a kategória szavával
//  3) ⚠️ a kezdőbetű-szabály UGYANAZ, mint a játékban: rossz betű → „Nem ér", és NEM nyílik
//     Google; N alatt a NY nem ér (digráf egyirányú); O alatt az „Ó" igen (ékezetes pár)
//  4) nincs Wikipédia-kérés (és semmilyen más külső kérés)
//  5) letiltott felugró ablaknál a kártya gombja ad Google-linket
//  6) bemondás: a felismert szót beírja és ellenőrzi; gesztus híján NEM nyit lapot, csak gombot ad;
//     SpeechRecognition nélkül nincs mikrofon gomb
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const ROOT = '/home/user/bottle-of-heroes';
const stub = fs.readFileSync(ROOT + '/tests/fbstub.js', 'utf8');
let fail = 0;
const ok = (c, l, e) => { console.log((c ? '  OK   ' : '  HIBA ') + l + (e !== undefined ? '  → ' + e : '')); if (!c) fail++; };

async function open(b, { speech = 'fake', blockPopup = false } = {}) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.__errs = []; p.on('pageerror', e => { if (!/ServiceWorker/.test(e.message)) p.__errs.push(e.message); });
  p.__ext = [];
  await p.route('**://**', r => {
    const u = r.request().url();
    if (u.startsWith('file://')) return r.continue();
    p.__ext.push(u);
    return r.abort();
  });
  await p.addInitScript(stub);
  await p.addInitScript(() => { try { localStorage.setItem('boh_onboarded', '1'); localStorage.setItem('boh_splash', '0'); } catch(e) {} });
  await p.addInitScript((block) => {
    window.__opens = [];
    window.open = (u, t) => { window.__opens.push({ u: String(u), t }); return block ? null : { opener: window }; };
  }, blockPopup);
  if (speech === 'fake') await p.addInitScript(() => {
    window.__heard = 'Kutya.';
    class FakeSR { start() { setTimeout(() => { this.onresult && this.onresult({ results: [[{ transcript: window.__heard }]] }); this.onend && this.onend(); }, 150); }
                   stop() { this.onend && this.onend(); } abort() {} }
    window.SpeechRecognition = FakeSR; window.webkitSpeechRecognition = FakeSR;
  });
  if (speech === 'none') await p.addInitScript(() => { window.SpeechRecognition = undefined; window.webkitSpeechRecognition = undefined; });
  await p.goto('file://' + ROOT + '/index.html?screen=games', { waitUntil: 'domcontentloaded' });
  await p.waitForTimeout(3200);
  await p.evaluate(() => document.querySelector('[data-home-tools]').click()); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('[data-tool-open="ovfj"]').click()); await p.waitForTimeout(300);
  return p;
}
const click = (p, sel) => p.evaluate(s => document.querySelector(s).click(), sel);
const tab = async (p, id) => { await click(p, `[data-ovfj-tab="${id}"]`); await p.waitForTimeout(150); };
const setup = async (p, letter, cat) => { await click(p, `[data-ovfj-letter="${letter}"]`); await click(p, `[data-ovfj-cat="${cat}"]`); await p.waitForTimeout(100); };
const opens = p => p.evaluate(() => window.__opens.map(o => o.u));
const verdict = p => p.evaluate(() => {
  const v = document.querySelector('[data-ovfj-verdict]');
  const g = v && v.querySelector('[data-ovfj-google]');
  return v ? { state: v.getAttribute('data-ovfj-verdict'), text: v.innerText,
               reason: (v.querySelector('[data-ovfj-reason]') || {}).innerText || '',
               google: g ? g.getAttribute('href') : null, gtext: g ? g.innerText : '' } : null;
});
async function checkWord(p, w, how = 'enter') {
  await p.fill('[data-ovfj-input]', w);
  if (how === 'enter') await p.press('[data-ovfj-input]', 'Enter');
  else await p.click('button:has([data-ovfj-check])');
  await p.waitForTimeout(150);
  return verdict(p);
}
const q = u => { try { return new URL(u).searchParams.get('q'); } catch (e) { return null; } };

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });

  console.log('\n===== 1. FÜLEK, BETŰ ÁTADÁSA =====');
  let p = await open(b);
  ok(await p.evaluate(() => document.querySelector('[data-ovfj-tool]').getAttribute('data-ovfj-tool')) === 'letter', 'a Betű füllel nyílik');
  await tab(p, 'word');
  ok(await p.evaluate(() => document.querySelector('[data-ovfj-check]').closest('button').disabled), 'betű nélkül az Ellenőrzés tiltott');
  await tab(p, 'letter');
  await p.evaluate(() => document.querySelector('[data-letter-draw]').closest('button').click()); await p.waitForTimeout(1500);
  const drawn = await p.evaluate(() => document.querySelector('[data-letter-face]').innerText);
  ok(await p.evaluate(() => !!document.querySelector('[data-letter-goword]')), 'húzás után ott a „Szó ellenőrzése" link');
  await click(p, '[data-letter-goword]'); await p.waitForTimeout(200);
  const sel = await p.evaluate(() => { const b = document.querySelector('[data-ovfj-letter][aria-pressed="true"]'); return b && b.getAttribute('data-ovfj-letter'); });
  ok(await p.evaluate(() => document.querySelector('[data-ovfj-tool]').getAttribute('data-ovfj-tool')) === 'word' && sel === drawn, 'a link a Szó fülre visz, a húzott betűvel', drawn + ' / ' + sel);
  await tab(p, 'letter');
  ok(await p.evaluate(() => document.querySelectorAll('[data-letter-used]').length) === 1, 'fülváltáskor megmarad a kihúzottak sora');
  await tab(p, 'word');

  console.log('\n===== 2. JÓ KEZDŐBETŰ → GOOGLE =====');
  await setup(p, 'A', 'orszag');
  let r = await checkWord(p, 'ausztria');
  let o = await opens(p);
  ok(r && r.state === 'ok' && /Jó kezdőbetű/.test(r.text), 'A + Ország: „ausztria" → Jó kezdőbetű', JSON.stringify(r));
  ok(o.length === 1 && /^https:\/\/www\.google\.com\/search\?/.test(o[0]) && q(o[0]) === 'ausztria ország', 'Enterre rögtön megnyílik a Google: „ausztria ország"', o.join(' | '));
  ok(/Megnyitottam a Google-ben/.test(r.reason) && /újra/.test(r.gtext) && r.google === o[0], 'a kártya kiírja, és ad egy „újra" gombot ugyanazzal a linkkel', r.reason + ' / ' + r.gtext);
  ok(await p.evaluate(() => localStorage.getItem('boh_ovfj_cat')) === 'orszag', 'a kategória megmarad (boh_ovfj_cat)');
  await setup(p, 'B', 'fiu');
  r = await checkWord(p, 'béla', 'click');
  o = await opens(p);
  ok(o.length === 2 && q(o[1]) === 'béla férfinév', 'gombnyomásra is nyílik; Fiú neve → „béla férfinév"', o[1]);
  await setup(p, 'Z', 'targy');
  await checkWord(p, 'zongoraszék');
  o = await opens(p);
  ok(q(o[2]) === 'zongoraszék', 'Tárgynál csak a szó megy', o[2]);

  console.log('\n===== 3. KEZDŐBETŰ-SZABÁLY =====');
  await setup(p, 'B', 'orszag');
  const nBefore = (await opens(p)).length;
  r = await checkWord(p, 'ausztria');
  ok(r && r.state === 'bad' && /Nem B betűvel/.test(r.reason), 'rossz kezdőbetű → Nem ér', JSON.stringify(r));
  ok((await opens(p)).length === nBefore && !r.google, 'rossz kezdőbetűnél nem nyílik Google, és nincs gomb sem');
  await setup(p, 'N', 'varos');
  r = await checkWord(p, 'nyíregyháza');
  ok(r && r.state === 'bad' && /N alatt a NY nem ér/.test(r.reason), '⚠️ N alatt a NY nem ér (digráf egyirányú)', r && r.reason);
  await setup(p, 'O', 'varos');
  r = await checkWord(p, 'óbuda');
  ok(r && r.state === 'ok', '⚠️ O alatt az Ó ér (ékezetes pár)', JSON.stringify(r));
  ok(await p.evaluate(() => /O \/ Ó/.test(document.querySelector('[data-ovfj-word]').innerText)), 'magánhangzónál kiírja: „Ér: O / Ó"');

  console.log('\n===== 4. NINCS WIKIPÉDIA =====');
  ok(!p.__ext.some(u => /wikipedia/.test(u)), 'egyetlen Wikipédia-kérés sem ment ki', p.__ext.filter(u => /wiki/.test(u)).join(','));
  ok(await p.evaluate(() => !/Wikipédi/i.test(document.querySelector('[data-ovfj-word]').innerText)), 'a felületen sincs Wikipédia');
  ok(p.__errs.length === 0, 'nincs JS hiba', p.__errs.join(' | '));

  console.log('\n===== 6. BEMONDÁS =====');
  await setup(p, 'K', 'allat');
  const nB2 = (await opens(p)).length;
  ok(await p.evaluate(() => !!document.querySelector('[data-ovfj-mic]')), 'van mikrofon gomb');
  await click(p, '[data-ovfj-mic]');
  await p.waitForFunction(() => { const v = document.querySelector('[data-ovfj-verdict]'); return v && v.getAttribute('data-ovfj-verdict') === 'ok'; }, null, { timeout: 5000 }).catch(() => {});
  const val = await p.evaluate(() => document.querySelector('[data-ovfj-input]').value);
  r = await verdict(p);
  ok(val === 'Kutya' && r && r.state === 'ok', 'a bemondott „Kutya." beíródik (pont nélkül), jó kezdőbetű', val + ' / ' + JSON.stringify(r));
  ok((await opens(p)).length === nB2 && r.google && q(r.google) === 'Kutya állat' && /Keresés a Google-ben/.test(r.gtext),
     'bemondásnál nem nyit magától lapot (nincs gesztus), a gomb viszi: „Kutya állat"', r && r.google);
  await p.close();
  {
    const p2 = await open(b, { speech: 'none' });
    await tab(p2, 'word');
    ok(await p2.evaluate(() => !document.querySelector('[data-ovfj-mic]')), 'kontroll: SpeechRecognition nélkül nincs mikrofon gomb, csak beírás');
    await p2.close();
  }

  console.log('\n===== 5. LETILTOTT FELUGRÓ ABLAK =====');
  p = await open(b, { blockPopup: true });
  await tab(p, 'word');
  await setup(p, 'V', 'varos');
  r = await checkWord(p, 'veszprém');
  ok(r && r.state === 'ok' && !/Megnyitottam/.test(r.reason) && /Keresés a Google-ben/.test(r.gtext) && q(r.google) === 'veszprém város',
     'ha a böngésző nem nyitotta meg, nem állítja, hogy megnyitotta — a gomb ad linket', JSON.stringify(r));
  ok(p.__errs.length === 0, 'nincs JS hiba', p.__errs.join(' | '));
  await p.close();

  await b.close();
  console.log(fail ? '\n❌ ' + fail + ' HIBA' : '\n✅ MINDEN ELLENORZES RENDBEN');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
