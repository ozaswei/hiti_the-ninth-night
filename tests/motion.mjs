import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
globalThis.window=globalThis;
for(const name of ['world','life','community','tales','chapter','rig'])runInThisContext(readFileSync('game/'+name+'.js','utf8'));
const g=new Maru(),dt=1/120;
let prev={};
function tick(k={}){
 const pressed=Object.fromEntries(Object.keys(k).filter(x=>k[x]&&!prev[x]).map(x=>[x,true]));
 g.step(dt,k,pressed);prev=k;
 const p=g.p,r=p.swing;
 for(const n of [p.x,p.y,p.dx,p.dy,...Object.values(p.joints).filter(v=>typeof v==='number')])assert(Number.isFinite(n));
 if(r){
  assert(Math.abs(Math.hypot(p.x-r.x,p.y-58-r.y)-r.len)<.001);
  assert(r.len>=132&&r.len<=750);
  assert(p.y<=g.floor+.001);
 }
}
// Simulate a moving catch and multiple passes with no further steering.
g.p.x=680;for(let i=0;i<12;i++)tick({jump:1});
let reversals=0,last=0,peak=0,load=0;
for(let i=0;i<750;i++){
 tick({rope:true,right:i<72});
 const r=g.p.swing;
 if(!r){assert(i<30);continue}
 const speed=Math.abs(r.v);
 if(r.v*last<0){reversals++;assert(speed<.15,'swing must slow through its apex')}
 peak=Math.max(peak,Math.abs(r.a));
 load=Math.max(load,g.p.joints.grasp);
 last=r.v
}
assert(reversals>=4&&peak>.75&&load>.94);
const len=g.p.swing.len;
for(let i=0;i<72;i++)tick({rope:true,up:true});
assert(g.p.swing.len<len-78&&g.p.swing.climb>.9&&g.p.swing.steps>Math.PI*2);
for(let i=0;i<96;i++)tick({rope:true,down:true});
assert(g.p.swing.len>len-20);
for(let i=0;i<88;i++)tick({rope:true,right:true});
const {dx,dy}=g.p;tick();
assert(!g.p.swing&&g.p.release);
assert(Math.abs(dx-g.p.dx)<4&&Math.abs(dy-g.p.dy)<19);
for(let i=0;i<46;i++)tick();
assert.equal(g.p.release,null);
console.log('Smooth reversals, climb, descent and momentum release passed');
// Reproduce the ring transfer in the gameplay preview.
g.enter(false);g.p.x=675;g.p.turn=g.p.face=1;
const used=new Set();
for(let i=0;i<390;i++){
 const k=i<12?{}:i<24?{jump:1}:i<116?{rope:1,right:1}:i<126?{right:1}:{right:i<166,rope:1};
 tick(k);if(g.p.swing)used.add(g.p.swing.x)
}
assert.deepEqual([...used],[943,1358]);
g.recordWin(2);tick({left:1,dash:1});
assert(g.p.dx< -900&&!g.p.swing&&g.p.spin>0);
console.log('Two-ring transfer and directed rope dash passed');
// Drawing cannot advance the animation clock. Sample the entire idle cycle
// twice per frame and ensure a controller with a faster display sees the same pose.
const noop=()=>{},calls=[];
const c={save:noop,restore:noop,rotate:noop,translate:noop,scale:noop,setLineDash:noop,
 drawImage:(_, ...args)=>{assert(args.every(Number.isFinite));calls.push(args)}};
const {hero}=makeRig({c,art:{rig:{}},line:noop,path:noop,oval:noop,glow:noop});
g.enter(false);g.p.x=870;
const kinds=new Set();
for(let i=0;i<5450;i++){
 tick();
 if(i%19)continue;
 if(g.p.idleWeight>.8)kinds.add(g.p.idleKind);
 calls.length=0;hero(g);const first=calls.splice(0);hero(g);
 assert.deepEqual(calls,first);
}
for(const v of ['lamp','sit','fold','coin','stretch','toss','wipe','rope','pray','yawn','hands'])assert(kinds.has(v));
console.log('Idle cycle and repeatable finite pose rendering passed');
