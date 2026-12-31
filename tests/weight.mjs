import {runInThisContext} from 'node:vm';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
globalThis.window=globalThis;
for(const file of ['world','life','community','tales','chapter'])runInThisContext(readFileSync('game/'+file+'.js','utf8'));
const dt=1/120;
function frames(g,n,keys={}){
 for(let i=0;i<n;i++)g.step(dt,keys,i?{}:keys)
}
for(const walk of [true,false]){
 const g=new Maru();g.p.x=400;
 const key={right:true,walk};
 frames(g,110,key);
 const q=g.p.gait;frames(g,240,key);const rate=(g.p.gait-q)/(2*Math.PI);
 assert(Math.abs(rate-(walk?2:390/111))<.001);
 let float=0;
 for(let i=0;i<600;i++){
  const foot=n=>Maru.footPose(n%1,g.p.sprint,g.p.stepLength);
  const a=foot(i/600),b=foot(i/600+.5),next=foot((i+1)/600);
  if(!a.plant&&!b.plant)float++;
  assert(Math.abs(a.x-next.x)<1,'ankle continuity');
  if(a.plant&&next.plant)assert(Math.abs(a.x-next.x-g.p.stepLength/300)<.001,'contact speed matches travel')
 }
 if(walk)assert.equal(float,0);else assert(float>0);
 frames(g,10);assert(g.p.joints.braceKnee>.1);
 console.log(walk?'Walk':'Run',rate.toFixed(3),'steps/second, continuous contact curve and braking passed')
}
const village=new Maru();village.street.skyChoice=3;
frames(village,225);
for(const a of village.street.people){
 assert(Object.values(a.body).every(x=>typeof x!=='number'||Number.isFinite(x)));
 assert(Math.abs(a.body.tilt)<.75)
}
assert(village.street.people[16].body.load>.9);
assert(village.street.people[9].body.load>.65);
const pigeon=village.street.birds.find(b=>b.kind==='pigeon');
village.impact(pigeon.x,pigeon.y,1.3,'land');
assert(pigeon.flight>2);
const wood=Maru.balconies[0];Object.assign(village.p,{x:199,y:666,dy:688,on:false});
frames(village,7);
assert(village.impulses.some(v=>v.roof===wood&&v.power>.4));
village.p.motion={kind:'cut'};const quick=village.contact(187,600);
village.p.motion={kind:'flare'};const strong=village.contact(187,600);
assert(strong>quick*1.8);
console.log('Carrier load, street reactions, impact strength and timber response passed');
const patterns=new Set();
for(let index=0;index<12;index++){
 const g=new Maru();g.clears=[0,1,2,3,4,5,6];
 g.startMemory(Math.min(index+1,10));assert(g.arena);
 const a=g.arena;a.phase=Math.max(0,index-9);
 let load=0,hit=0;
 for(let j=0;j<310;j++){
  g.step(dt);const m=a.body;
  assert(m&&m.n===index&&Number.isFinite(m.angle)&&Number.isFinite(m.vx));
  load=Math.max(load,m.load);hit=Math.max(hit,m.hit);
  if(j===218)patterns.add([Math.round(m.x),Math.round(m.y)].join(','))
 }
 assert(load>.97&&hit>.97)
}
assert.equal(patterns.size,12);
const hands=new Maru();hands.enter(true);frames(hands,526);
assert(hands.impulses.some(i=>i.kind==='slam'));
const trial=new Maru();trial.lore[0]=true;trial.beginTrial(0,true);frames(trial,533);
assert(trial.trial.dancer.x<570&&trial.impulses.some(i=>i.kind==='slam'));
console.log('Ten mini-bosses, three finale phases and the Lakhey trial passed');
