import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
globalThis.window=globalThis;
for(const name of ['world','life','community','tales','chapter'])runInThisContext(readFileSync('game/'+name+'.js','utf8'));
const step=(g,n,k={},d=k)=>{for(let i=0;i<n;i++)g.step(1/120,k,i?{}:d)};
const g=new Maru();g.recordWin(0);g.recordWin(2);
step(g,36,{jump:1});step(g,1);step(g,20,{jump:1});
assert.equal(g.p.airJumps,0);assert(g.p.spin>0);assert(g.p.y<596);
step(g,4,{dash:1,right:1});assert.equal(g.p.dashes,0);assert(g.p.dx>900);
step(g,130);assert(!g.blessed.some(Boolean));
g.enter(false);step(g,12,{jump:1});step(g,4,{rope:1});assert(g.p.cast&&!g.p.swing);
step(g,52,{rope:1,right:1},{});assert(g.p.swing);
step(g,1,{dash:1,right:1,rope:1},{dash:1});assert(!g.p.swing&&g.p.dx>900);
const b=new Maru();step(b,132,{right:1});step(b,30);
assert(Math.abs(b.p.x-958)<38);step(b,41,{jump:1});
for(let i=1;i<=5;i++){
 step(b,45,{down:1,sword:1});
 assert.equal(b.p.streak,i);assert(b.p.dy<0&&b.p.spin&&b.p.dashes&&b.p.airJumps);
 step(b,28)
}
console.log('Unblessed double jump, dash, cast, rope launch and 5 chained rebounds');
const navigate=(x,p,w=21)=>Math.abs(p.x-x)>w?{[p.x<x?'right':'left']:1}:{};
const game=new Maru();
assert.equal(game.startMemory(10),false);
game.recordWin(0); // The workshop route is exercised in tests/maru.mjs.
for(const id of [1,2,3,4,5,6,10,7,8,9]){
 game.startMemory(id);
 const p=game.p,a=game.arena,stages=new Set();
 let last={};
 for(let i=0;i<120*46&&game.mode==='play';i++){
  stages.add(a.phase);
  const k=navigate(a.target||875,p);
  if([4,6,7,8,10].includes(id)&&!!p.lit===!!a.safe)k.lamp=1;
  if(id===1){
   if(a.progress&&!a.vault&&!p.swing){if(p.on)k.jump=1;else if(game.canGrapple)k.rope=1}
   if(!p.swing&&Math.abs(p.x-a.target)<55&&p.on)k.jump=1
  }
  if(p.hp<3&&p.embers>=2)k.heal=1;
  if(id===3||id===5&&!a.carry||id===10&&a.phase===1){
   if(Math.abs(p.x-a.target)<64){
    if(id===10){if(p.on||p.dy<0)k.jump=1;if(p.y<805)k.rope=1}
    else k.rope=1
   }
  }
  if(id===4&&Math.abs(p.x-a.target)<50){
   if(p.on||p.dy<0)k.jump=1;
   if(!p.on&&p.y<753&&p.dy>=0)k.down=k.sword=1
  }
  if(id===7||id===5&&a.carry){
   if(a.shots.some(q=>q.delay<0&&Math.abs(q.x-p.x)<108)&&!p.parryWait)k.parry=1
  }
  if(id===10&&a.phase!==1){
   if(a.safe&&!p.lit&&!p.attack&&Math.abs(p.x-930)<48)k.use=1;
   else if(!a.safe&&Math.abs(p.x-a.target)<56)k.sword=1
  }
  const down=Object.fromEntries(Object.keys(k).filter(x=>!last[x]).map(x=>[x,1]));
  step(game,1,k,down);last=k
 }
 assert.equal(game.mode,'won',JSON.stringify([id,a.phase,a.progress,p.hp,p.x,p.y,a.target]));
 if(id===10)assert.equal(stages.size,3);
 assert(game.clears.includes(id));assert(!game.blessed.some(Boolean));
 console.log('Controls only',Maru.book[id][0],a.t.toFixed(1),'s',p.hp,'hearts')
}
const store=new Map();
globalThis.localStorage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
const town=new Maru();town.recordWin(0);town.recordWin(0);assert.equal(town.coins,4);
town.recordWin(1);assert(!town.buy(2));assert(town.price(0)<Maru.stock[0][2]);
assert(town.buy(0));assert.equal(town.maxHP,6);
let clap=false,cheer=false,children=false;
for(let n=0;n<920;n++){
 step(town,1);
 clap||=town.street.people.some(a=>a.action==='clap');
 children||=town.street.people.some(a=>a.child&&a.cheerUntil&&a.action==='run');
 cheer||=!!town.street.speech
}
assert(clap&&children&&cheer);
const before=town.coins;
town.recordWin(11);assert(!town.buy(2));assert(!town.buy(3));assert.equal(town.coins,before);
const restored=new Maru();assert(!restored.blessed[0]&&!restored.gear.includes(2)&&restored.maxHP===6);
assert.equal(restored.price(1),Maru.stock[1][2]-1);
console.log('Victory recognition, awards, discounts, locked stock and persistence passed');
const tech=new Maru();tech.recordWin(4);
step(tech,320);assert(tech.p.idleWeight>0);
step(tech,1,{right:1});assert.equal(tech.p.idleWeight,0);
step(tech,740);assert.equal(tech.p.idleKind,'toss');
step(tech,1,{sword:1});assert.equal(tech.p.idleWeight,0);
tech.enter(false);Object.assign(tech.p,{x:45,y:615,on:false,grace:0,dy:180,wallRun:.23});
step(tech,14,{up:1,left:1});assert(tech.p.dy<0&&tech.p.wall);
step(tech,1,{left:1,jump:1});assert(tech.p.kick&&tech.p.airJumps===1);
step(tech,24,{jump:1},{});step(tech,1);step(tech,1,{jump:1});assert.equal(tech.p.airJumps,0);
tech.enter(false);tech.p.x=930;step(tech,60,{down:1});step(tech,1,{jump:1});assert(tech.p.dy< -1190);
step(tech,75,{up:1});assert(tech.p.glide&&tech.p.dy<=195);
tech.enter(false);tech.p.hp=2;step(tech,1,{heal:1});assert.equal(tech.p.hp,3);assert.equal(tech.p.embers,0);
tech.p.embers=5;step(tech,1,{ultimate:1});assert(tech.p.inv>1&&tech.p.nova&&tech.p.embers===0);
console.log('Idle cancellation, wall run, kick, jump budget, charged jump, glide and powers passed');
