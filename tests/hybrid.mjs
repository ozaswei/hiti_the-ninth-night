import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
globalThis.window=globalThis;
for(const name of ['world','life','community','tales','chapter'])runInThisContext(readFileSync('game/'+name+'.js','utf8'));
const dt=1/120;
function run(g,n,keys={},press=keys){
 for(let i=0;i<n;i++)g.step(dt,keys,i?{}:press)
}
function pose(g){
 run(g,16,{jump:1});run(g,16,{sword:1});return g.p.motion.kind
}
const plain=new Maru();
assert.equal(pose(plain),'air');assert(Math.abs(Math.hypot(plain.p.blade.span,plain.p.blade.depth)-50)<1e-6);
run(plain,1,{jump:1,dash:1});
assert.equal(plain.p.dash,0);assert.equal(plain.p.spin,0);
plain.recordWin(11);
assert(Maru.lessons.every((_,i)=>!plain.has(i)));
plain.recordWin(0);plain.enter(false);
assert.equal(pose(plain),'air');
plain.recordWin(1);plain.enter(false);assert.equal(pose(plain),'spin');
assert(plain.p.blade.span>50);run(plain,78);plain.enter(false);
run(plain,14,{jump:1});run(plain,18,{down:1,sword:1});assert.equal(plain.p.motion.kind,'dive');
const rope=new Maru();run(rope,12,{jump:1});run(rope,52,{rope:1,right:1});
assert(rope.p.swing);run(rope,1,{rope:1,dash:1,right:1},{dash:1});
assert(rope.p.swing);rope.recordWin(2);run(rope,1,{rope:1,dash:1,left:1},{dash:1});
assert(!rope.p.swing&&rope.p.dx<-900);
const wall=new Maru();wall.recordWin(3);
Object.assign(wall.p,{x:45,wall:-1,on:false,y:680,dy:103});
run(wall,7,{left:1,dash:1});assert(wall.p.climbing>0&&wall.p.dy<-800);
const counter=new Maru();counter.recordWin(5);run(counter,3,{dash:1});
counter.damage(457);assert(counter.p.riposte&&counter.p.hp===5);run(counter,9,{sword:1});
assert.equal(counter.p.motion.kind,'counter');
const mastered=new Maru(),base=new Maru();mastered.recordWin(6);
for(const g of [mastered,base])run(g,95,{lamp:1});
assert(mastered.spectral>base.spectral&&mastered.spectral<1);
console.log('Seven core lessons, normal aerial cut, Spin Blade, rebound control and optional trial independence passed');

const g=new Maru();g.resetYard();g.camera=true;
assert(Maru.lessons.every((_,i)=>g.has(i)));assert.equal(g.rings.length,5);
assert.equal(g.interaction,null);assert.equal(g.startMemory(0),false);
run(g,34,{right:1});run(g,76,{jump:1});run(g,165,{down:1,sword:1});
assert(g.hits>=2);assert.equal(g.clears.length,0);
g.resetYard();g.street.skyChoice=4;g.street.timeChoice=3;run(g,501);
assert(g.p.fabric.wet>.93&&g.p.feetWet>.93&&g.street.night>.9);
assert(g.street.drops.length>0);
g.street.skyChoice=0;run(g,1000);
assert(g.p.fabric.wet<.22);
g.resetYard();g.p.x=597;g.aim={x:1040,y:198};
run(g,12,{jump:1});let samples=0;
for(let i=0;i<435;i++){
 const prev=g.viewState();
 run(g,1,{rope:1,right:i<50},i?{}:{rope:1});
 const view=g.interpolate(prev,.5);
 if(!g.p.swing||!prev.p.swing)continue;
 samples++;
 const r=view.p.swing;
 assert(Math.abs(view.p.x-(g.p.x+prev.p.x)/2)<1e-7);
 assert(Math.abs(Math.hypot(view.p.x-r.x,view.p.y-58-r.y)-r.len)<.13);
 assert(view.p.fabric.links.every(l=>Number.isFinite(l.angle)));
 assert(view.zoom>=1&&view.camX+720>=720/view.zoom-.001)
}
assert(samples>380);const old=g.viewState();g.enter(false);assert.equal(g.interpolate(old,.5),g);
console.log('All-skills yard, bronze target streak, soaking, drying and interpolated pendulum passed');

const town=new Maru();town.street.skyChoice=4;run(town,431);
const visible=town.street.people.filter(a=>a.alpha>.3);
assert(visible.some(n=>n.fabric.wet>.92));
assert(visible.some(n=>n.cover>.9&&n.fabric.wet<.23));
assert(visible.some(n=>n.cover<.1&&n.x<320&&n.fabric.wet<.24));
for(const person of visible)assert(person.fabric.links.length===4);
const dry=new Maru();dry.p.x=155;dry.street.skyChoice=4;run(dry,430);
assert(dry.p.fabric.wet<.17&&town.p.fabric.wet>.92);

town.enter(true);run(town,89);assert(town.boss.hands.every(h=>h.fabric.links.length===7));
town.enter(false);town.lore[0]=true;
assert.equal(town.beginTrial(0),false);
Maru.festival.gates.push(414); // test-only route
Maru.festival.route.push([675,1000,1340]);
town.beginTrial(0);run(town,119);
Maru.festival.gates.pop();Maru.festival.route.pop();
assert(town.trial.fabric.links.length===8);
town.clears=[0,1,2,3,4,5,6];
for(let i=1;i<=10;i++){
 town.startMemory(i);run(town,95);
 assert(town.arena.fabric.links.every(l=>Number.isFinite(l.angle)&&Number.isFinite(l.z)));
}
let save={clears:[0,1,11,12],lore:[true,true],gear:[0,2,3],coins:6};
globalThis.localStorage={getItem:()=>JSON.stringify(save),setItem:(_,v)=>save=JSON.parse(v)};
const migrated=new Maru();
assert.deepEqual(migrated.clears,[0,1]);assert.deepEqual(migrated.gear,[0]);
assert.deepEqual(migrated.blessed,[false]);assert.equal(migrated.beginTrial(1),false);
assert(!migrated.lore[0]);assert.equal(migrated.beginTrial(0),false);assert.equal(migrated.coins,6);
migrated.saveChapter();
const archive={medal:true,wick:true,story:true,mask:{medal:true,bell:true,story:true}};
assert.deepEqual(save.archive,archive);
assert(!/Lakhey|Jhyalincha|Mask bell|Pulu Kisi|Airawat|Parijat/i.test(JSON.stringify([Maru.book,Maru.stock,Maru.festival,migrated.journal()])));
save={clears:[1,11],lore:[true],gear:[2],coins:6,archive:{medal:true,wick:true,story:true}};
const previous=new Maru();previous.lore[0]=true;previous.saveChapter();
const again=new Maru();assert(again.lore[0]);assert.deepEqual(again.archive,archive);
assert.deepEqual(again.clears,[1]);assert.deepEqual(again.gear,[]);assert(!again.blessed[0]);
const copy=JSON.stringify(save);migrated.resetYard();migrated.recordWin(5);migrated.saveChapter();assert.equal(JSON.stringify(save),copy);
console.log('Residents, workshop, every memory and trial cloth, retired save data and practice isolation passed');
