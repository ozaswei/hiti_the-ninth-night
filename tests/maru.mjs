import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {readFileSync} from 'node:fs';
const read=file=>readFileSync(new URL('../game/'+file,import.meta.url),'utf8');
const env={window:{}};runInNewContext(read('life.js'),env);
runInNewContext(read('world.js'),env);for(const f of ['community','tales','chapter'])runInNewContext(read(f+'.js'),env);
const Maru=env.window.Maru, step=1/120;
function run(game,frames,keys={},press=keys){
 for(let i=0;i<frames;i++)game.step(step,keys,i?{}:press)
}
function walk(g,x){
 for(let i=0;i<650;i++){
  if(Math.abs(g.p.x-x)<3)break;
  run(g,1,g.p.x<x?{right:true}:{left:true})
 }
 run(g,25)
}
function until(g,phase,limit=1000){
 for(let i=0;i<limit;i++){
  if(g.boss.phase===phase)return;
  run(g,1)
 }
 assert.fail('Expected '+phase+', got '+g.boss.phase+' in '+g.mode)
}
const square=new Maru();
assert(!square.shop);
run(square,100,{right:true});assert(square.p.x>800&&square.camX>0);
walk(square,1620);assert(square.atMarket);run(square,1,{use:true});assert.equal(square.story.i,1);for(let i=0;i<4;i++)run(square,1,{use:true});assert(square.lore[1]);
run(square,130,{jump:true});assert.equal(square.p.ground,Maru.balconies[4]);assert.equal(square.p.y,Maru.heightAt(square.p.ground,square.p.x));
run(square,130,{jump:true,down:true});assert.equal(square.p.y,884);
walk(square,230);run(square,120,{jump:true});assert.equal(square.p.ground,Maru.balconies[0]);assert.equal(square.p.y,Maru.heightAt(square.p.ground,square.p.x));
walk(square,317);run(square,120,{jump:true});assert.equal(square.p.y,535);
run(square,120,{jump:true});assert.equal(square.p.y,351);
run(square,1,{lamp:true});assert.equal(square.count,0);run(square,175);assert.equal(square.count,1);
run(square,1,{lamp:true});assert(!square.p.lit);
run(square,130,{down:true,jump:true});assert(square.p.y>351);
const swing=new Maru();
run(swing,82,{rope:true,right:true});
assert(swing.p.swing&&swing.p.y<630);
run(swing,1);assert(!swing.p.swing&&swing.p.dy<0);
run(swing,180);assert(swing.p.on);
const oil=new Maru();
run(oil,1940,{lamp:true});assert(!oil.p.lit&&oil.p.oil<.15);
run(oil,500);assert.equal(oil.p.oil,1);
const g=new Maru();walk(g,220);run(g,1,{use:true});assert(g.shop);
const time=g.streetTime;
run(g,5000);assert.equal(g.mode,'lost');assert.equal(g.p.hp,0);
g.enter(true);assert.equal(g.p.hp,5);
until(g,'warn');
run(g,42,{right:true});until(g,'open');
assert.equal(g.p.hp,5);
run(g,48,{sword:true});assert.equal(g.boss.left,6);
run(g,123,{sword:true},{lamp:true,sword:true});
assert.equal(g.boss.left,4);
for(let k=0;k<2;k++){
 until(g,'fall');run(g,17);
 run(g,14,{sword:true});
 assert(g.boss.parry);run(g,95,{sword:true});
}
assert.equal(g.boss.phase,'bowl');
run(g,420);assert.equal(g.boss.left,1);
until(g,'fall');run(g,17);run(g,60,{sword:true});assert.equal(g.boss.phase,'bowl');
run(g,130,{rope:true});assert.equal(g.mode,'won');assert(g.won);
g.enter(false);assert(!g.shop);assert(g.streetTime>time);
console.log('Maru movement, both balcony routes, rope, oil, shop, damage, retry, dodge, lamp, parry, bowl rewind, win and return passed');

// Traverse the lamp-only ledges with real directional inputs, without teleporting.
const route=new Maru();
run(route,67,{left:true});
run(route,30);
for(let i=0;i<3;i++)run(route,120,{jump:true});
run(route,336,{lamp:true});
for(const frames of [86,101,94,67]){
 run(route,frames,{jump:true,right:true});
 run(route,60);
}
assert.equal(route.count,3);
assert.equal(route.p.hp,6);
assert.equal(route.p.y,380);
const stroll=new Maru();run(stroll,90,{walk:true,right:true});assert.equal(stroll.p.dx,178);

// A player can finish without parrying or taking damage.
const dodge=new Maru();
dodge.enter(true);
for(let i=0;i<3;i++){
 until(dodge,'warn');
 const towards=i===1?{left:true}:{right:true};
 run(dodge,40,towards);
 until(dodge,'open');
 if(i===2){
  assert.equal(dodge.waves.length,2);
  run(dodge,99,{jump:true});
 }
 run(dodge,119,{sword:true},i===0?{lamp:true,sword:true}:{sword:true});
}
assert.equal(dodge.boss.phase,'bowl');
run(dodge,180,{rope:true});assert.equal(dodge.mode,'won');assert.equal(dodge.p.hp,5);
console.log('Full three-wick route, walk speed and no-damage dodge victory passed');
