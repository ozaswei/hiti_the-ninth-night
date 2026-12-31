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
Maru.festival.gates.push(414); // test-only route
const trial=new Maru();trial.lore[0]=true;trial.beginTrial(0,true);frames(trial,533);
Maru.festival.gates.pop();
assert(trial.trial.dancer.x<570&&trial.impulses.some(i=>i.kind==='slam'));
console.log('Ten mini-bosses, three finale phases and a test-only trial passed');

// Capture the final canvas transforms. Simulation positions alone cannot
// detect a wrist detaching, a rotating elbow or a planted boot sliding.
runInThisContext(readFileSync('game/rig.js','utf8'));
const readRig=()=>{
 let geometry,cvs=[1,0,0,1,0,0],stack=[];
 const noop=()=>{},project=(x=0,y=0)=>[cvs[0]*x+cvs[2]*y+cvs[4],cvs[1]*x+cvs[3]*y+cvs[5],Math.atan2(cvs[1],cvs[0])];
 const c={
  save(){stack.push(cvs)},restore(){cvs=stack.pop()},setLineDash:noop,
  translate(x,y){const [X,Y]=project(x,y);cvs=[...cvs.slice(0,4),X,Y]},
  rotate(t){const [a,b,c,d,x,y]=cvs,s=Math.sin(t),f=Math.cos(t);cvs=[a*f+c*s,b*f+d*s,c*f-a*s,d*f-b*s,x,y]},
  scale(u,v){const [a,b,c,d,x,y]=cvs;cvs=[a*u,b*u,c*v,d*v,x,y]},
  drawImage(im,sx,sy){
    if(sx===942)geometry.shoes.push(project());
    if(sx===82&&sy===640)geometry.shoulders.push(project());
  }
 };
 const body=makeRig({c,art:{rig:{}},line:(pts,col)=>{if(col==='#321e15')geometry.lines.push(pts)},glow:noop,
  oval:noop,
  path:(pts,fill,stroke)=>{if(stroke==='#492222')geometry.hands.push(project())}});
 return g=>{geometry={hands:[],shoes:[],shoulders:[],lines:[]};body.hero(g);return geometry}
};
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const metrics=readRig(),diff=(a,b)=>Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)))*180/Math.PI;

function position(g,x,dir=1){
 g.enter(false);g.camera=true;g.zoom=1.045;g.camX=x<720?-720*(1-1/g.zoom):420+720*(1-1/g.zoom);
 Object.assign(g.p,{x,face:dir,turn:dir});
 frames(g,24)
}
let slip=0;
for(const dir of [1,-1])for(let i=88;i<=156;i+=2){
 const g=new Maru();position(g,dir===1?400:1240,dir);
 frames(g,i,{[dir===1?'right':'left']:1});
 let first;
 for(let f=0;f<53;f++){
  const cam=g.camX;g.step(dt);
  if(g.p.dx)continue;
  first??=metrics(g);
  assert(dir*(g.camX-cam)>-1e-5,'camera reversal while stopping')
 }
 const last=metrics(g),foot=Number(first.shoes[1][1]>first.shoes[0][1]);
 slip=Math.max(slip,distance(first.shoes[foot],last.shoes[foot]))
}
console.log('70 stops, maximum planted boot displacement',slip.toFixed(2));
assert(slip<2);
{
 const g=new Maru();position(g,357);
 let prev=metrics(g);
 for(let i=0;i<54;i++){
  frames(g,1,{parry:i===0});
  const m=metrics(g);
  if(!i)assert(g.p.guarding,'protection starts before the blade finishes rising');
  for(const side of [0,1]){
   assert(distance(prev.hands[side],m.hands[side])<10,'guard snapped');
   assert(diff(prev.hands[side][2],m.hands[side][2])<30,'guard wrist popped')
  }
  prev=m
 }
}
{
 const g=new Maru();position(g,357);frames(g,12,{jump:1});
 const hooks=new Set();
 let prev;
 for(let i=0;i<230;i++){
  const jump=i===78||i===168;
  g.step(dt,{right:1,rope:1,jump},!i?{right:1,rope:1}:jump?{jump:1}:{});
  const m=metrics(g);
  if(g.p.swing){
   hooks.add(g.p.swing.x);
   assert(distance(m.hands[0],m.lines[0][0])<.1,'rope detached from grip');
   assert(distance(m.hands[1],m.shoulders[1])>10,'lower hand folded into shoulder');
   if(prev)assert(diff(prev.hands[1][2],m.hands[1][2])<45,'lower wrist flipped')
  }
  prev=g.p.swing?m:null
 }
 assert.equal(hooks.size,3)
}
{
 const g=new Maru(),hold={rope:1};
 position(g,357);frames(g,12,{jump:1});
 for(let i=0;i<218;i++){
  const turn=i>=110;
  g.step(dt,{...hold,right:!turn,left:turn},i?{}:hold);
  if(!g.p.swing)continue;
  const m=metrics(g);
  assert(distance(m.hands[1],m.shoulders[1])>13,'free hand crossed shoulder while turning')
 }
}
{
 const g=new Maru(),aju=g.street.people[18];
 position(g,aju.x+64,-1);frames(g,1,{use:1});
 assert(g.story);
 frames(g,240);
 assert(g.zoom>1.55&&g.zoom<=1.57,'story close-up');
 assert(g.p.joints.listen>.9,'Nayan should stay animated during the story')
}
console.log('Continuous guard, lower wrist, upper rope contact, reversal and story close-up passed');
