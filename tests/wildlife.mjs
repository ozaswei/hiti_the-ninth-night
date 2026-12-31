import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const env={window:{}};
for(const name of ['world','life','community','tales','chapter','wildlife'])
 runInNewContext(readFileSync(new URL('../game/'+name+'.js',import.meta.url),'utf8'),env);
const g=new env.window.Maru(),s=g.street;
s.timeChoice=1;s.skyChoice=0;g.p.x=936;
function advance(n){
 for(let i=0;i<n;i++){
  g.step(1/120);
  for(const b of s.birds){
   assert(Number.isFinite(b.x+b.y+b.phase+b.v));
   assert(b.alpha>=0&&b.alpha<=1)
  }
  for(const a of s.animals){
   assert(a.x>=352&&a.x<=1460);
   assert(Number.isFinite(a.bodyMotion.q+a.bodyMotion.tilt))
  }
 }
}
advance(1);
const visible=()=>new Set(s.birds.filter(b=>b.alpha>.8).map(b=>b.kind));
assert.deepEqual(visible(),new Set(['pigeon','myna','sparrow','crow','bulbul','kite','swallow']));

const bird=s.birds[0],dog=s.animals[0],start=dog.bodyMotion.q;
g.impact(bird.x,bird.y,1,'land');advance(22);
assert(bird.flying&&bird.y<bird.base-15);
const remaining=bird.flight;
// A second impact used to restart the path in mid-air.
g.impact(bird.x,bird.y,1,'land');advance(1);
assert(bird.flight<remaining);
advance(402);
assert(!bird.flying&&bird.y===bird.base);
assert(dog.bodyMotion.q>start);

s.timeChoice=3;advance(910);
assert.deepEqual(visible(),new Set(['bat']));
assert(s.animals.some(a=>a.kind==='rat'&&a.alpha>.8));
s.skyChoice=4;advance(750);
assert(s.birds.every(b=>b.alpha<.05));
s.skyChoice=0;s.timeChoice=1;advance(910);
assert.equal(visible().size,7);
assert(s.animals.every(a=>a.kind!=='rat'||a.alpha<.1));
console.log('Seven daytime bird species, takeoff, repeated impact, landing, animal strides, storm shelter and night wildlife passed.');

// Exercise both draw paths with projected, camera-relative coordinates.
// Record operations rather than depending on a particular canvas package.
const ops=[];
function check(...args){
 for(const value of args.flat(2))if(typeof value==='number')assert(Number.isFinite(value));
}
const brush=new Proxy({globalAlpha:1,canvas:{width:1440},
 createLinearGradient(...args){check(...args);return {addColorStop:check}},
 drawImage(...args){check(...args);ops.push(args.slice(1))},
 rotate(turn){check(turn);ops.push(turn)}
},{get:(o,k)=>o[k]??check});
const offscreen=new Proxy({createLinearGradient:brush.createLinearGradient},{get:(o,k)=>o[k]??check});
env.window.document=env.document={createElement:()=>({getContext:()=>offscreen})};
runInNewContext(readFileSync(new URL('../game/garden.js',import.meta.url),'utf8'),env);
const kit={c:brush,line:check,path:check,oval:check,art:{fauna:{width:1774,height:887}}};
const garden=env.window.makeGarden(kit),models=env.window.makeWildlife(kit);
function pose(){
 ops.length=0;
 garden.plants(s,g);garden.leaves(g);garden.kite(s,s.people[7],[10,-54]);
 for(const b of s.birds)models.bird(b,s);
 for(const a of s.animals)models.animal(a,s);
 return [...ops]
}
const day=pose();
assert(day.length>0);
assert.deepEqual(day,pose(),'A second draw should not advance the animation');
s.wind*=-2;
assert.notDeepEqual(day,pose(),'Sail, plants and tails should react to wind');
s.timeChoice=3;advance(900);pose();
console.log('Wind response, kite grip, foliage and articulated wildlife render paths passed.');
