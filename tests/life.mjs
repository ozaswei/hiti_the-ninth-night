import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';

const env={window:{}};
for(const file of ['world','life','community','tales','chapter']){
 const src=readFileSync(new URL('../game/'+file+'.js',import.meta.url),'utf8');
 runInNewContext(src,env)
}
const {Maru}=env.window;
function advance(g,frames,keys={},first=keys){
 for(let i=0;i<frames;i++)g.step(1/120,keys,i?{}:first);
}

const route=new Maru();
advance(route,338,{right:true});
advance(route,50);
for(let n=0;n<2;n++)advance(route,135,{jump:true});
advance(route,34,{left:true,jump:true});advance(route,110);
assert.equal(route.p.ground,Maru.balconies[7]);
advance(route,110,{jump:true});
assert.equal(route.p.ground,Maru.balconies[15]);
assert(route.camY<0);
const west=new Maru();advance(west,67,{left:true});advance(west,30);
for(let i=0;i<4;i++)advance(west,125,{jump:true});
assert.equal(west.p.ground,Maru.balconies[13]);

const ledges=new Maru();
let tested=0;
for(const shop of [false,true]){
 ledges.enter(shop);
 for(const surface of ledges.surfaces){
  const p=ledges.p;
  const [l,r,y,hidden]=surface, x=(l+r)/2;
  Object.assign(p,{x,y:Maru.heightAt(surface,x)-4,dy:130,on:false,ground:null,lit:!!hidden,reveal:hidden?1:0});
  ledges.lights.fill(hidden?1:0);
  advance(ledges,8);
  assert.equal(ledges.p.ground,surface,'landing '+surface);
  tested++;
 }
}
const grip=new Maru();
Object.assign(grip.p,{x:444,y:565,dy:177,on:false,grace:0});
advance(grip,1,{left:true});assert(grip.p.mantle);
advance(grip,30);assert.equal(grip.p.ground,Maru.balconies[1]);
const wall=new Maru();Object.assign(wall.p,{x:45,dy:388,y:604,on:false,grace:0});
advance(wall,5,{left:true});assert.equal(wall.p.wall,-1);assert(wall.p.dy<145);
advance(wall,2,{left:true,jump:true});assert(wall.p.dx>0&&wall.p.dy<0);
const lamp=new Maru();
advance(lamp,1,{lamp:true});
assert.equal(lamp.lights[8],0);assert.equal(lamp.wickLight[0],0);
advance(lamp,360);
assert.equal(lamp.lights[8],0);assert.equal(lamp.wickLight[0],0);
assert(lamp.trail.filter(x=>x>0).length<=10);
Object.assign(lamp.p,{x:570,y:491,dy:0,on:true,ground:Maru.balconies[8]});
lamp.lights[8]=.5;
advance(lamp,12);assert(lamp.lights[8]>.5&&lamp.lights[8]<1);
assert(lamp.lights[9]===0&&lamp.lights[10]===0);
advance(lamp,50);assert(lamp.lights[8]>.9);
advance(lamp,18,{lamp:true});assert(lamp.lights[8]>.2);
advance(lamp,285);assert.equal(lamp.lights[8],0);

const walk=new Maru();
advance(walk,6,{right:true});assert(walk.p.turn>-1&&walk.p.turn<1);
advance(walk,22,{right:true});assert.equal(walk.p.turn,1);
assert(walk.p.gait>0);
advance(walk,3,{sword:true});advance(walk,40);
advance(walk,1,{sword:true});advance(walk,11);
assert.equal(walk.p.combo,1);assert(walk.p.attack>.21);

const city=new Maru(),street=city.street,activities=new Set(),times=new Set(),skies=new Set();
street.fast=true;
let fewest=99,most=0,maxRain=0;
for(let i=0;i<330;i++){
 advance(city,60);
 for(const a of street.people)if(a.alpha>.5)activities.add(a.action);
 const active=street.people.filter(a=>a.alpha>.5).length;
 fewest=Math.min(fewest,active);most=Math.max(most,active);
 maxRain=Math.max(maxRain,street.drops.length);
 times.add(street.period);skies.add(street.weather);
}
assert.equal(times.size,4);assert.equal(skies.size,6);assert(most>fewest);
assert(maxRain>300&&maxRain<900);
for(const action of ['walk','talk','shop','pray','run','dance','shelter'])assert(activities.has(action),action);
for(const item of ['floor','hero','npc','umbrella','roof','animal'])assert(street.splashCount[item]>0,item);
street.timeChoice=3;street.skyChoice=0;advance(city,1000);
assert(street.birds.every(b=>b.kind==='bat'?b.alpha>.8:b.alpha<.1));
assert(street.animals.some(a=>a.kind==='rat'&&a.alpha>.8));
assert(!city.atMarket);assert(street.people.some(a=>a.raincoat>.6));
street.timeChoice=1;street.skyChoice=0;advance(city,1000);
assert(street.birds.every(b=>b.kind==='bat'?b.alpha<.1:b.alpha>.8));
assert(street.animals.every(a=>a.kind!=='rat'||a.alpha<.15));
street.skyChoice=3;advance(city,520);assert(street.people.some(a=>a.cover>.8));
advance(city,72,{right:true});assert(street.splashCount.foot>0);
const t=street.clock;
city.enter(true);advance(city,200);assert(street.clock>t);
console.log(tested,'landings, both roof routes, mantle, wall kick, lamp propagation, motion, daily routines, wildlife and rain collisions passed');
