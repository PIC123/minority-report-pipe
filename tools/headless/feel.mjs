// Does the gesture engine feel right? Realistic hand paths in, intents out. Plain node, no browser, runs in a second:
//   node tools/headless/feel.mjs
// Each case is something that once made the wall jerky. Expectations assume the defaults in src/tune.js.
import { readFileSync } from 'node:fs';
globalThis.location = { search: '' }; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
const url = src => 'data:text/javascript,' + encodeURIComponent(src), read = f => readFileSync(new URL('../../src/' + f, import.meta.url), 'utf8');
const { GestureEngine } = await import(url(read('gestures.js').replace("'./tune.js'", JSON.stringify(url(read('tune.js'))))));
const hand=(x,y,pose,off=0)=>({lm:[],label:'Left',pose,pinch:pose==='pinch',pinchDist:1,palm:.3,tip:pose==='point'?{x:x+off,y:y-.12}:{x,y},center:{x,y}});
function run(frames, W = 1600, dt = 33) { const G=new GestureEngine();G.resize(W,900);const ev=[];let maxDrag=0;for(const n of['flick','dragStart','dragEnd','drag','push'])G.on(n,a=>{if(n==='drag')maxDrag=Math.max(maxDrag,Math.abs(a.dx));else ev.push(n==='flick'?(a.vx>0?'flick→':'flick←'):n)});let t=1000;for(const f of frames){G.feed({hands:f?[f]:[],head:null},t);t+=dt}return{ev:ev.join(' ')||'-',maxDrag:Math.round(maxDrag)}}
const hold=(x,p,n,off)=>Array.from({length:n},()=>hand(x,.5,p,off));
const move=(a,b,n,p)=>Array.from({length:n},(_,i)=>{const u=(i+1)/n,e=u*u*(3-2*u);return hand(a+(b-a)*e,.5,p)});
const cases = [
  ['sweep right then swing back', run([...hold(.3,'open',12),...move(.3,.75,9,'open'),...hold(.75,'open',4),...move(.75,.3,11,'open'),...hold(.3,'open',10)]), ['flick→',0]],
  ['two sweeps right (returning between)', run([...hold(.3,'open',12),...move(.3,.75,9,'open'),...hold(.75,'open',3),...move(.75,.3,11,'open'),...hold(.3,'open',6),...move(.3,.75,9,'open'),...hold(.75,'open',9)]), ['flick→ flick→',0]],
  ['deliberate sweep left later', run([...hold(.3,'open',12),...move(.3,.75,9,'open'),...hold(.75,'open',35),...move(.75,.3,9,'open'),...hold(.3,'open',9)]), ['flick→ flick←',0]],
  ['point -> pinch, hand still', run([...hold(.5,'point',15,.05),...hold(.5,'pinch',20)]), ['dragStart',0]],
  ['pinch drag with 1 dropped frame', run([...hold(.4,'pinch',5),...move(.4,.5,8,'pinch'),hand(.5,.5,'other'),...move(.5,.6,8,'pinch'),...hold(.6,'open',8)]), ['dragStart dragEnd']],
  ['throw: drag then open while moving', run([...hold(.3,'pinch',6),...move(.3,.6,8,'pinch').slice(0,6),...move(.55,.8,6,'open'),...hold(.8,'open',8)]), ['dragStart dragEnd']],
  ['medium move, 1600px window', run([...hold(.3,'open',12),...move(.3,.6,13,'open'),...hold(.6,'open',9)],1600), ['-',0]],
  ['medium move, 2560px window', run([...hold(.3,'open',12),...move(.3,.6,13,'open'),...hold(.6,'open',9)],2560), ['-',0]],
  ['hand enters frame fast', run([null,...move(.02,.45,7,'open'),...hold(.45,'open',9)]), ['-',0]],
];
let bad = 0;
for (const [name, r, [events, drag]] of cases) { const ok = r.ev === events && (drag == null || r.maxDrag === drag); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', name, '|', r.ev, '| drag', r.maxDrag); }
process.exit(bad ? 1 : 0);
