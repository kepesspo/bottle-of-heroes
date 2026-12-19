// v10.496 — Kiegészítők → „Ország-Város": Betű + Szó-ellenőrző fül.
//
// A Wikipédiát a teszt maga szolgálja ki (page.route) — a valódi hálózat nem kell, és
// így determinisztikus. Fogódzók:
//  1) a Szó-ellenőrző betű nélkül nem ellenőriz; a húzott betű átjön (a „Szó ellenőrzése" link)
//  2) érvényes szó: kezdőbetű jó + szócikk + a kategória-kulcsszó → „Érvényes", kivonattal
//  3) ⚠️ a kezdőbetű-szabály UGYANAZ, mint a játékban: rossz betű → „Nem ér"; N alatt a NY nem
//     ér (digráf egyirányú); O alatt az „Ó" igen (ékezetes pár kétirányú)
//  4) név: az egyértelműsítő lap után a „(keresztnév)" alakot is megkérdezi
//  5) létező, de más kategória → „Talán" (nem „Nem ér"); nincs szócikk → „Talán"
//  6) nincs internet → csak a kezdőbetű, „Kezdőbetű rendben"
//  7) bemondás: a mikrofon a felismert szót beírja és ellenőrzi; SpeechRecognition nélkül nincs gomb
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const ROOT = '/home/user/bottle-of-heroes';
const stub = fs.readFileSync(ROOT + '/tests/fbstub.js', 'utf8');
let fail = 0;
const ok = (c, l, e) => { console.log((c ? '  OK   ' : '  HIBA ') + l + (e !== undefined ? '  → ' + e : '')); if (!c) fail++; };

const WIKI = {
  'Ausztria': { extract: 'Ausztria (hivatalosan Osztrák Köztársaság) közép-európai ország.' },
  'Budapest': { extract: 'Budapest Magyarország fővárosa és legnépesebb települése.' },
  'Bécs': { extract: 'Bécs Ausztria fővárosa és legnagyobb városa.' },
  'Béla': { extract: 'Béla lehet:', disambig: true },
  'Béla (keresztnév)': { extract: 'A Béla ősi magyar férfinév.' },
  'Kutya': { extract: 'A kutya a farkas háziasított alfaja, ragadozó emlős.' },
};
async function open(b, { offline = false, speech = 'fake' } = {}) {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.__errs = []; p.on('pageerror', e => { if (!/ServiceWorker/.test(e.message)) p.__errs.push(e.message); });
  p.__wikiCalls = [];
  await p.route('**://**', r => {
    const u = r.request().url();
    if (u.startsWith('file://')) return r.continue();
    if (u.includes('hu.wikipedia.org/w/api.php')) {
      if (offline) return r.abort();
      const title = new URL(u).searchParams.get('titles');
      p.__wikiCalls.push(title);
      const hit = WIKI[title];
      const page = hit ? { pageid: 1, title, extract: hit.extract, ...(hit.disambig ? { pageprops: { disambiguation: '' } } : {}) }
                       : { ns: 0, title, missing: '' };
      return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
                         body: JSON.stringify({ query: { pages: { [hit ? '1' : '-1']: page } } }) });
    }
    return r.abort();
  });
  await p.addInitScript(stub);
  await p.addInitScript(() => { try { localStorage.setItem('boh_onboarded', '1'); localStorage.setItem('boh_splash', '0'); } catch(e) {} });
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
async function checkWord(p, w) {
  await p.fill('[data-ovfj-input]', w);
  await p.press('[data-ovfj-input]', 'Enter');
  await p.waitForFunction(() => { const v = document.querySelector('[data-ovfj-verdict]'); return v && v.getAttribute('data-ovfj-verdict') !== 'loading'; }, null, { timeout: 5000 }).catch(() => {});
  return p.evaluate(() => {
    const v = document.querySelector('[data-ovfj-verdict]');
    return v ? { state: v.getAttribute('data-ovfj-verdict'), text: v.innerText,
                 reason: (v.querySelector('[data-ovfj-reason]') || {}).innerText || '',
                 extract: (v.querySelector('[data-ovfj-extract]') || {}).innerText || '' } : null;
  });
}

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

  console.log('\n===== 2. ÉRVÉNYES SZÓ =====');
  await setup(p, 'A', 'orszag');
  let r = await checkWord(p, 'ausztria');
  ok(r && r.state === 'ok' && /Érvényes/.test(r.text) && /ország/.test(r.extract), 'A + Ország: „ausztria" → Érvényes, kivonattal', JSON.stringify(r));
  ok(p.__wikiCalls.includes('Ausztria'), 'a tulajdonnevet nagybetűvel kérdezi', p.__wikiCalls.join(','));
  ok(await p.evaluate(() => localStorage.getItem('boh_ovfj_cat')) === 'orszag', 'a kategória megmarad (boh_ovfj_cat)');

  console.log('\n===== 3. KEZDŐBETŰ-SZABÁLY =====');
  await setup(p, 'B', 'orszag');
  const callsBefore = p.__wikiCalls.length;
  r = await checkWord(p, 'ausztria');
  ok(r && r.state === 'bad' && /Nem B betűvel/.test(r.reason), 'rossz kezdőbetű → Nem ér', JSON.stringify(r));
  ok(p.__wikiCalls.length === callsBefore, 'rossz kezdőbetűnél nem kérdez a Wikipédiától');
  await setup(p, 'N', 'varos');
  r = await checkWord(p, 'nyíregyháza');
  ok(r && r.state === 'bad' && /N alatt a NY nem ér/.test(r.reason), '⚠️ N alatt a NY nem ér (digráf egyirányú)', r && r.reason);
  await setup(p, 'O', 'varos');
  r = await checkWord(p, 'óbuda');
  ok(r && r.state !== 'bad', '⚠️ O alatt az Ó ér (ékezetes pár)', JSON.stringify(r));
  ok(await p.evaluate(() => /O \/ Ó/.test(document.querySelector('[data-ovfj-word]').innerText)), 'magánhangzónál kiírja: „Ér: O / Ó"');

  console.log('\n===== 4. NÉV: EGYÉRTELMŰSÍTŐ LAP UTÁN =====');
  await setup(p, 'B', 'fiu');
  r = await checkWord(p, 'béla');
  ok(r && r.state === 'ok' && /férfinév/.test(r.extract), '„béla" → a (keresztnév) szócikk → Érvényes', JSON.stringify(r));

  console.log('\n===== 5. TALÁN =====');
  await setup(p, 'B', 'orszag');
  r = await checkWord(p, 'bécs');
  ok(r && r.state === 'warn' && /nem biztos, hogy ország/.test(r.reason), 'létező, de város → Talán, nem „Nem ér"', JSON.stringify(r));
  await setup(p, 'Z', 'targy');
  r = await checkWord(p, 'zongoraszék');
  ok(r && r.state === 'warn' && /Nem találtam/.test(r.reason), 'nincs szócikk → Talán („döntsétek el")', JSON.stringify(r));
  ok(p.__errs.length === 0, 'nincs JS hiba', p.__errs.join(' | '));

  console.log('\n===== 7. BEMONDÁS =====');
  await setup(p, 'K', 'allat');
  ok(await p.evaluate(() => !!document.querySelector('[data-ovfj-mic]')), 'van mikrofon gomb');
  await click(p, '[data-ovfj-mic]');
  await p.waitForFunction(() => { const v = document.querySelector('[data-ovfj-verdict]'); return v && v.getAttribute('data-ovfj-verdict') === 'ok'; }, null, { timeout: 5000 }).catch(() => {});
  const sp = await p.evaluate(() => ({ val: document.querySelector('[data-ovfj-input]').value, v: (document.querySelector('[data-ovfj-verdict]') || {}).getAttribute && document.querySelector('[data-ovfj-verdict]').getAttribute('data-ovfj-verdict') }));
  ok(sp.val === 'Kutya' && sp.v === 'ok', 'a bemondott „Kutya." beíródik (pont nélkül) és Érvényes', JSON.stringify(sp));
  await p.close();
  {
    const q = await open(b, { speech: 'none' });
    await tab(q, 'word');
    ok(await q.evaluate(() => !document.querySelector('[data-ovfj-mic]')), 'kontroll: SpeechRecognition nélkül nincs mikrofon gomb, csak beírás');
    await q.close();
  }

  console.log('\n===== 6. NINCS INTERNET =====');
  p = await open(b, { offline: true });
  await tab(p, 'word');
  await setup(p, 'A', 'orszag');
  r = await checkWord(p, 'ausztria');
  ok(r && r.state === 'net' && /Kezdőbetű rendben/.test(r.text), 'hálózat nélkül: csak a kezdőbetű, „Kezdőbetű rendben"', JSON.stringify(r));
  ok(p.__errs.length === 0, 'nincs JS hiba', p.__errs.join(' | '));
  await p.close();

  await b.close();
  console.log(fail ? '\n❌ ' + fail + ' HIBA' : '\n✅ MINDEN ELLENORZES RENDBEN');
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('CRASH', e); process.exit(1); });
