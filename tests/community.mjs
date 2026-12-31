import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
globalThis.window=globalThis;
for(const name of ['world','life','community','tales','chapter'])runInThisContext(readFileSync('game/'+name+'.js','utf8'));
const step=(game,frames,held={},press=held)=>{
 for(let i=0;i<frames;i++)game.step(1/120,held,i?{}:press)
};
const use=g=>step(g,1,{use:true});
function walk(g,x){
 for(let i=0;i<770;i++){
  if(Math.abs(g.p.x-x)<4)break;
  step(g,1,g.p.x<x?{right:true}:{left:true})
 }
 step(g,22);assert(Math.abs(g.p.x-x)<36)
}
const square=new Maru(),s=square.street;
step(square,1880);
assert(s.seen.clay&&s.pools.length&&s.events[0].witnesses.length);
assert(s.people.some(a=>a.child&&a.job?.type==='witness'));
assert(!s.people.some(a=>a.child&&a.job?.duty==='sweep'));
step(square,1600);
assert(!s.people[16].reaction);
step(square,120*180);
for(const kind of ['fruit','flowers','clay','copper'])assert(s.seen[kind],kind);
console.log('Three minutes without player inputs:',s.seen);
const indoors=new Maru();indoors.enter(true);step(indoors,1750);
assert(indoors.street.seen.clay&&indoors.streetTime>13);
for(const outcome of ['lit','out','wet','broken']){
 const g=new Maru(),street=g.street;
 street.timeChoice=3;step(g,450);
 const a=street.people[8];
 assert(a.carry);
 street.drop(g,a,'lantern',false,outcome);
 const r=a.reaction;
 step(g,96);assert.equal(a.emotion,'sad');
 assert.equal(r.flame,outcome==='lit');
 if(outcome==='broken')assert(r.goods.length>0);
 step(g,1000);assert(!a.reaction);
 if(['lit','out'].includes(outcome))assert(a.carry);
 else assert(a.homeTime>0);
 assert.equal(g.p.hp,5)
}
const relight=new Maru(),rs=relight.street;rs.timeChoice=3;step(relight,300);
const lamp=rs.people[1];lamp.x=970;lamp.y=884;lamp.face=1;
rs.drop(relight,lamp,'lantern',true,'wet');
step(relight,121,{lamp:true});relight.p.x=lamp.x;
assert.equal(relight.interaction.label,'Apologise');use(relight);use(relight);
assert(lamp.reaction.flame&&lamp.memory.helped);
const bystander=new Maru();bystander.street.timeChoice=3;step(bystander,400);
const lit=bystander.street.people[8];lit.x=912;lit.y=884;bystander.p.x=870;bystander.p.face=1;
step(bystander,23,{sword:true});assert(bystander.street.events.some(e=>e.kind==='lantern'&&e.player));
console.log('Independent events, families, children, workshop time, lamp outcomes and relighting passed');
const workshop=new Maru();
assert.equal(Maru.festival.gates.length,0);
walk(workshop,651);use(workshop);
assert.equal(workshop.story.lines[1],'Two knocks');
for(let page=0;page<4;page++)use(workshop);
assert.match(workshop.journal(),/two knocks/);
walk(workshop,414);workshop.street.waitFor(2);
step(workshop,445,{lamp:true});
assert(!['begin','wait','reveal'].includes(workshop.interaction?.kind));
assert.equal(workshop.beginTrial(0),false);
assert(!workshop.trial&&workshop.seals[0]===0);
console.log('Aju leads to the workshop. No hidden encounter at dusk.');

// Exercise the dormant trial mechanics only against a test route.
Maru.festival.gates.push(414);
Maru.festival.route.push([675,1000,1340]);
Maru.festival.names.push('Test trial');
Maru.book.push(['Test trial','Test','Test','Test']);
for(const i of [0]){
 const g=new Maru();
 assert(!g.lore[i]&&!g.trial);
 walk(g,651);use(g);assert.equal(g.story.i,i);
 for(let page=0;page<4;page++)use(g);
 assert(g.lore[i]);
 walk(g,Maru.festival.gates[i]);
 assert.equal(g.interaction.kind,'wait');use(g);
 assert.equal(g.street.period,i+2);
 assert.equal(g.interaction.kind,'reveal');
 step(g,20,{lamp:true});assert(g.seals[i]<.4);
 step(g,445);assert.equal(g.interaction.kind,'begin');use(g);
 assert.equal(g.trial.phase,'trail');
 for(const x of Maru.festival.route[i]){
  walk(g,x);
  step(g,236)
 }
 assert(g.trial.phase!=='trail');
 const t=g.trial;
 let action='',last=-1;
 for(let n=0;n<5000&&!t.result;n++){
  let key={};
  if(t.phase==='test'){
    if(last!==t.round){action='';last=t.round}
    if(t.action==='jump'&&t.time>t.hit-.35)key={jump:true};
    if(t.action==='parry'&&t.time>t.hit-.11)key={sword:true};
    if(t.action==='guard'&&Math.abs(g.p.x-t.beacon)>24)key=g.p.x<t.beacon?{right:true}:{left:true}
  }
  step(g,1,key,key.jump&&!g.p.on?{}:key)
 }
 assert.equal(t.result,'won',JSON.stringify(t));
 assert(g.blessed[i]);
 assert.equal(g.p.hp,5);use(g);assert(!g.trial);
 console.log(t.name,t.score,'successes from fresh game, trial, blessing and return');
}
const retry=new Maru();assert.equal(retry.beginTrial(1),false);assert.equal(retry.beginTrial(0),false);
retry.lore[0]=true;retry.beginTrial(0);step(retry,2670);
assert.equal(retry.trial.result,'retry');use(retry);assert.equal(retry.trial.phase,'trail');
console.log('Missed chase and trial retry passed');
