// Winter Wonderland logó (v10.490) — hógömb fenyővel és hópelyhekkel, a DNR ikon-nyelvén
// (kék|narancs félkör, talajvonal, fekete kontúr, fehér matrica-sáv).
// Futtatás: node make_winter_logo.js → assets/dnr_winter_app.png (1024, fehér háttér)
//                                    + assets/dnr_winter_mark.png (512, átlátszó)
// ⚠️ Új tartalom = új fájlnév (CLAUDE.md v10.424).
const { chromium } = require('playwright');
const ROOT = __dirname;
const INK='#0A0C0E', BLUE='#86A7CA', ORANGE='#FDAA45', ICE='#DCEFFF', BORDO='#A63A50', YEL='#FDCD65', PINE='#4E9A72', CREAM='#FFF7E8';
const LW=22, ST=LW+34;
const bg = `
  <path d="M112,850 L112,650 A400,400 0 0 1 512,250 L512,850 Z" fill="${BLUE}"/>
  <path d="M912,850 L912,650 A400,400 0 0 0 512,250 L512,850 Z" fill="${ORANGE}"/>`;
const ground = `<rect x="120" y="842" width="784" height="20" rx="10" fill="${INK}"/>`;
const sticker = obj => `<g>${obj.replace(/stroke-width="[\d.]+"/g, 'stroke-width="'+ST+'"').replace(/stroke="#0A0C0E"/g,'stroke="#fff"').replace(/fill="(?!none)[^"]+"/g,'fill="#fff"')}</g>${obj}`;
const flake = (x,y,r,w=9) => `<g stroke="${INK}" stroke-width="${w}" stroke-linecap="round">
  ${[0,60,120].map(a => `<line x1="${x - r*Math.cos(a*Math.PI/180)}" y1="${y - r*Math.sin(a*Math.PI/180)}" x2="${x + r*Math.cos(a*Math.PI/180)}" y2="${y + r*Math.sin(a*Math.PI/180)}"/>`).join('')}</g>`;
const obj = `
  <path d="M332,700 L692,700 L742,830 L282,830 Z" fill="${BORDO}" stroke="${INK}" stroke-width="${LW}" stroke-linejoin="round"/>
  <rect x="300" y="752" width="424" height="34" fill="${YEL}" stroke="${INK}" stroke-width="14"/>
  <circle cx="512" cy="460" r="250" fill="${ICE}" stroke="${INK}" stroke-width="${LW}"/>
  <path d="M290,560 C360,520 430,540 512,512 C600,486 670,520 734,560 C710,640 640,706 512,710 C384,706 314,640 290,560 Z" fill="${CREAM}" stroke="${INK}" stroke-width="16" stroke-linejoin="round"/>
  <path d="M512,268 L612,420 L574,420 L644,522 L380,522 L450,420 L412,420 Z" fill="${PINE}" stroke="${INK}" stroke-width="18" stroke-linejoin="round"/>
  <rect x="490" y="522" width="44" height="46" fill="${BORDO}" stroke="${INK}" stroke-width="14"/>
  <path d="M512,226 L522,252 L550,254 L528,270 L536,298 L512,282 L488,298 L496,270 L474,254 L502,252 Z" fill="${YEL}" stroke="${INK}" stroke-width="12" stroke-linejoin="round"/>
  <path d="M340,360 Q360,280 430,248" fill="none" stroke="#fff" stroke-width="22" stroke-linecap="round" opacity=".95"/>
  <circle cx="660" cy="330" r="12" fill="#fff" stroke="${INK}" stroke-width="7"/>
  <circle cx="368" cy="450" r="10" fill="#fff" stroke="${INK}" stroke-width="7"/>
  <circle cx="676" cy="470" r="9" fill="#fff" stroke="${INK}" stroke-width="7"/>
  <circle cx="596" cy="276" r="8" fill="#fff" stroke="${INK}" stroke-width="7"/>`;
const ALL = bg + sticker(obj) + ground + flake(214, 300, 40) + flake(820, 250, 34) + flake(860, 420, 24, 8);
const svg = (bgFill, px) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${px}" height="${px}">
${bgFill ? `<rect width="1024" height="1024" fill="${bgFill}"/>` : ''}${ALL}</svg>`;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport:{ width:1024, height:1024 } });
  for (const [bgFill, px, name] of [['#fff', 1024, 'app'], ['', 512, 'mark']]) {
    await p.setViewportSize({ width:px, height:px });
    await p.setContent(`<html><body style="margin:0;background:transparent">${svg(bgFill, px)}</body></html>`);
    await p.waitForTimeout(150);
    await p.screenshot({ path: ROOT + '/assets/dnr_winter_' + name + '.png', clip:{ x:0, y:0, width:px, height:px }, omitBackground: !bgFill });
  }
  await b.close();
})();
