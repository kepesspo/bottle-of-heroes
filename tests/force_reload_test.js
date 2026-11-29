// v10.489 — Kényszerített frissítés: a legújabb buildet hozza, és a zárt appokat is eléri.
//   1) friss eszköz egy RÉGI kéréssel: nem tölt újra, csak megjegyzi;
//   2) nyitott app + új kérés: újratölt, a navigáció cache-törő `_fr` paraméterrel megy,
//      amit a head rögtön levesz az URL-ről, és nincs újratöltési hurok;
//   3) zárt app (régebbi `seen`): a következő megnyitáskor EGYSZER újratölt;
//   4) kontroll: ugyanaz a `seen` → nincs újratöltés.
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const fs = require('fs');
const stub = fs.readFileSync(__dirname + '/fbstub.js', 'utf8');
const BASE = 'file:///home/user/bottle-of-heroes/index.html';
const SRC = fs.readFileSync('/home/user/bottle-of-heroes/app.src.html', 'utf8');

(async () => {
  let fail = 0;
  const ok = (l, c, e) => { console.log((c ? '  OK   ' : '  HIBA ') + l + (e !== undefined ? '  → ' + e : '')); if (!c) fail++; };
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });

  // A „szerver" kérése localStorage-ban él (`__srv_fr`), hogy az újratöltés után is meglegyen.
  const open = async (seed) => {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
    const p = await ctx.newPage();
    p.__navs = [];
    p.__errs = []; p.on('pageerror', e => p.__errs.push(e.message));
    await p.route('**://**', r => {
      const u = r.request().url();
      if (!u.startsWith('file://')) return r.abort();
      if (/index\.html/.test(u) && r.request().isNavigationRequest()) p.__navs.push(u);
      return r.continue();
    });
    await p.addInitScript(stub);
    await p.addInitScript(`
      try {
        localStorage.setItem('boh_onboarded','1');
        if (!localStorage.getItem('__seeded')) {
          localStorage.setItem('__seeded','1');
          ${seed.srv ? `localStorage.setItem('__srv_fr', '${seed.srv}');` : ''}
          ${seed.seen ? `localStorage.setItem('boh_force_seen', '${seed.seen}');` : ''}
        }
        var t = +(localStorage.getItem('__srv_fr') || 0);
        window.__fbStore['config'] = t ? { forceReload: { ts: t } } : {};
      } catch(e) {}
    `);
    await p.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.waitForTimeout(3000);
    return { p, ctx };
  };
  const seen = p => p.evaluate(() => localStorage.getItem('boh_force_seen'));

  console.log('\n1. friss eszköz, régi kérés');
  {
    const { p, ctx } = await open({ srv: 1000 });
    ok('nem töltött újra', p.__navs.length === 1, p.__navs.length);
    ok('megjegyezte a kérést', (await seen(p)) === '1000', await seen(p));
    ok('nincs JS hiba', p.__errs.length === 0, p.__errs.join(' | '));
    await ctx.close();
  }

  console.log('\n2. nyitott app, új kérés');
  {
    const { p, ctx } = await open({ srv: 1000 });
    await p.evaluate(() => { window.__marker = 1; });
    const ts = await p.evaluate(() => { const t = Date.now(); localStorage.setItem('__srv_fr', String(t)); window.triggerForceReload(); return t; });
    await p.waitForTimeout(4000);
    ok('újratöltött', await p.evaluate(() => !window.__marker));
    ok('két navigáció', p.__navs.length === 2, p.__navs.length);
    ok('a második cache-törő `_fr`-rel ment', /[?&]_fr=\d+/.test(p.__navs[1] || ''), p.__navs[1]);
    ok('az `_fr` lekerült az URL-ről', !/_fr=/.test(p.url()), p.url());
    ok('a `seen` az új kérés', (await seen(p)) === String(ts), await seen(p));
    await p.waitForTimeout(3000);
    ok('nincs újratöltési hurok', p.__navs.length === 2, p.__navs.length);
    ok('nincs JS hiba', p.__errs.length === 0, p.__errs.join(' | '));
    await ctx.close();
  }

  console.log('\n3. zárt app: régebbi `seen`, közben kiküldött kérés');
  {
    const { p, ctx } = await open({ srv: 2000, seen: 1000 });
    await p.waitForTimeout(2500);
    ok('egyszer újratöltött', p.__navs.length === 2, p.__navs.length);
    ok('cache-törővel', /[?&]_fr=\d+/.test(p.__navs[1] || ''), p.__navs[1]);
    ok('a `seen` = 2000', (await seen(p)) === '2000', await seen(p));
    await p.waitForTimeout(2500);
    ok('utána nyugalom', p.__navs.length === 2, p.__navs.length);
    await ctx.close();
  }

  console.log('\n4. kontroll: már teljesített kérés');
  {
    const { p, ctx } = await open({ srv: 2000, seen: 2000 });
    await p.waitForTimeout(2000);
    ok('nem töltött újra', p.__navs.length === 1, p.__navs.length);
    await ctx.close();
  }

  console.log('\n5. a head szkript a query többi részét megtartja');
  {
    const ctx = await b.newContext(); const p = await ctx.newPage();
    await p.route('**://**', r => r.request().url().startsWith('file://') ? r.continue() : r.abort());
    await p.addInitScript(stub);
    await p.goto(BASE + '?screen=pub&_fr=123', { waitUntil: 'domcontentloaded', timeout: 90000 });
    ok('`_fr` le, a `screen` normalizálva marad', /\?screen=bar$/.test(p.url()), p.url());
    await ctx.close();
  }

  console.log('\n6. forrás');
  ok('a régi sima reload kikerült', !/ts > window\._bohLoadTs\) \{ location\.reload/.test(SRC));
  ok('az admin kártya kiírja a verziót', /A gyorsítótárat is törli[^]*?\{APP_VERSION\}/.test(SRC));

  await b.close();
  console.log(fail ? `\n❌ ${fail} HIBA` : '\n✅ MINDEN ELLENORZES RENDBEN');
  process.exit(fail ? 1 : 0);
})();
