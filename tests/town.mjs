import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
globalThis.window=globalThis;
for(const name of ['world','life','community','tales','chapter'])
 runInThisContext(readFileSync(new URL('../game/'+name+'.js',import.meta.url),'utf8'));
function advance(g,n=1,keys={}){
 for(let i=0;i<n;i++)g.step(1/120,keys,i?{}:keys)
}

// The dancers can overlap Nayan on screen without taking his Talk button.
const g=new Maru(),s=g.street;
g.p.x=897;
assert.equal(g.interaction,null);
advance(g,60);
assert.equal(g.interaction,null);
for(let n=0;n<420&&!g.interaction;n++)advance(g);
const greeter=g.interaction?.actor;
assert(greeter&&greeter.greeted>0&&greeter.y>=882);
assert.equal(g.interaction.kind,'chat');
advance(g,1,{use:true});advance(g,137);
assert.equal(greeter.y,884);
assert.equal(g.p.face,-greeter.face);
advance(g,1,{jump:true});
assert(!g.p.on&&!g.interaction);
console.log('A passer-by crossed into the street, stopped to chat and faced Nayan. Jumping cleared the prompt.');

const local=new Maru(),aju=local.street.people[18];
advance(local,150);
assert(Math.abs(aju.x-local.p.x)<115&&aju.x<aju.a);
assert.equal(local.interaction.actor,aju);
assert.equal(aju.y,local.p.y);
local.p.x=1651;
assert.equal(local.interaction.actor,local.street.people[13]);
advance(local,1,{jump:true});
assert(!local.interaction&&!local.atMarket);
local.p.x=224;
assert(!local.interaction&&!local.atDoor);

// Watch the whole population cross both thresholds. Exits use the same
// narrow doorway in reverse, even if the weather changes halfway through.
const town=new Maru(),street=town.street;
street.nextAccident=Infinity;
const entered=new Set(),exited=new Set();
let near=0,far=0,down=false,up=false;
function observe(frames){
 for(let n=0;n<frames;n++){
  advance(town);
  const interaction=town.interaction;
  for(const a of street.people){
   assert(Number.isFinite(a.x+a.y+a.scale+a.body.depthTurn));
   if(a.indoors){
    assert.equal(a.alpha,0);
    assert.equal(a.x,a.home);
    assert.equal(a.y,a.home===224?832:823);
    entered.add(a.id);
    continue
   }
   if(a.threshold)assert.equal(a.x,a.home);
   else if(a.x<395||a.x>1390)assert(a.y>=870,a.name+' crossed a wall at '+a.x+', '+a.y);
   if(entered.has(a.id)&&a.alpha===1&&!a.entering)exited.add(a.id);
   if(a.id===16){
    near=Math.max(near,a.scale);
    far=far?Math.min(far,a.scale):a.scale;
    down||=a.body.depthTurn>.35;up||=a.body.depthTurn<-.35
   }
   if(['chat','tale'].includes(interaction?.kind)&&a===interaction.actor){
    assert(!a.entering&&a.alpha>=.98&&a.y>=882)
   }
  }
 }
}
observe(12*120);
assert(near>far*1.15&&up&&down);
street.timeChoice=3;observe(24*120);
for(const a of street.people)assert.equal(a.indoors,street.closed(a),a.name);
town.p.x=1651;assert(!town.atMarket);
street.timeChoice=1;observe(22*120);
assert.deepEqual(exited,entered);
assert(town.atMarket);
street.skyChoice=4;observe(3*120);street.skyChoice=0;observe(20*120);
assert(street.people.every(a=>!a.indoors&&!a.entering&&a.alpha===1));
console.log('Projected depth, both house entrances, overnight closures, return to market and interrupted shelter routes passed.');


// Cats should land on the same eave geometry that catches Nayan.
for(const [x,target,ledge] of [[422,352,11],[1398,1460,5]]){
 const yard=new Maru(),cat=yard.street.animals[1];
 Object.assign(cat,{x,target,wait:7});
 advance(yard,120);
 assert.equal(cat.climb,1);
 assert.equal(cat.y,Maru.heightAt(Maru.balconies[ledge],cat.x));
 cat.target=930;advance(yard,100);
 assert.equal(cat.climb,0);
 assert(cat.y>=870);
}
console.log('Cats landed on both eaves and returned to the paving.');
