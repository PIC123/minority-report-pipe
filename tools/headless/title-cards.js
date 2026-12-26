// Renders the title card (assets/img/<id>.jpg) and a matching soft depth map (assets/depth/<id>.png)
// for entries that have no photo we are allowed to use.
//   node tools/headless/title-cards.js put-that-there things-that-think inform alterego
// Overwrites those files, so only name entries that have no real photo.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const root = path.join(__dirname, '../..'), ids = process.argv.slice(2);
const { entries } = JSON.parse(fs.readFileSync(path.join(root, 'data/timeline.json')));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

// Depth is one soft raised plateau under the text block. Raising the letters themselves tears them as the camera moves.
const DEPTH = `<!doctype html><style>body{margin:0;width:1280px;height:800px;overflow:hidden;background:#343434}
div{position:absolute;left:60px;right:60px;top:170px;bottom:170px;border-radius:200px;background:#b8b8b8;filter:blur(80px)}</style><div></div>`;
const art = e => `<!doctype html><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Rajdhani:wght@700&family=Share+Tech+Mono&display=block">
<style>*{box-sizing:border-box;margin:0}body{width:1280px;height:800px;overflow:hidden;background:radial-gradient(ellipse at 50% 45%,#0d2b38,#071019 75%);font-family:Rajdhani}
#g{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(95,232,255,.10) 0 2px,transparent 2px 64px),repeating-linear-gradient(90deg,rgba(95,232,255,.10) 0 2px,transparent 2px 64px)}
#y{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:560px;line-height:1;font-weight:700;color:rgba(95,232,255,.13)}
.k{position:absolute;width:90px;height:90px;border:4px solid rgba(95,232,255,.75)}
#t{position:absolute;inset:0 110px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
h1{font-size:132px;line-height:1;color:#e6f4fb;text-shadow:0 0 34px rgba(95,232,255,.55);text-wrap:balance}p{margin-top:26px;font:30px 'Share Tech Mono';letter-spacing:.14em;text-transform:uppercase;color:#a5c4d8}</style>
<div id="g"></div><div id="y">${esc(e.year)}</div>
<div class="k" style="left:70px;top:70px;border-right:0;border-bottom:0"></div><div class="k" style="right:70px;top:70px;border-left:0;border-bottom:0"></div>
<div class="k" style="left:70px;bottom:70px;border-right:0;border-top:0"></div><div class="k" style="right:70px;bottom:70px;border-left:0;border-top:0"></div>
<div id="t"><h1>${esc(e.title)}</h1><p>${esc(e.group)}</p></div>`;
(async () => {
  if (!ids.length) throw new Error('name at least one entry id');
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  for (const id of ids) {
    const e = entries.find(x => x.id === id); if (!e) throw new Error('no entry ' + id);
    for (const [depth, file] of [[false, `assets/img/${id}.jpg`], [true, `assets/depth/${id}.png`]]) {
      await p.setContent(depth ? DEPTH : art(e), { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
      await p.screenshot({ path: path.join(root, file), ...(depth ? {} : { type: 'jpeg', quality: 88 }) });
    }
    console.log('wrote', id);
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
