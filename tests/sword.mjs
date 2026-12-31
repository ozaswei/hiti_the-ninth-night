import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const env={window:{}};
for(const name of ['life','world','community','tales','chapter']){
 runInNewContext(readFileSync(new URL('../game/'+name+'.js',import.meta.url),'utf8'),env)
}
const {Maru}=env.window,hit={sword:true},low={down:true,sword:true};
function run(g,n,held={},press=held){
 for(let i=0;i<n;i++){
  g.step(1/120,held,i?{}:press);
  const p=g.p;
  assert(p.ribbon.length<=16);
  if(p.cutting){
   const b=p.blade;
   assert(Math.abs(Math.hypot(b.tx-b.x,b.ty-b.y)-b.span)<1e-6)
  }
 }
}
const moves=new Maru();
run(moves,22,hit);
assert.equal(moves.p.motion.kind,'cut');
run(moves,12);
run(moves,1,hit);run(moves,12);
assert.equal(moves.p.motion.kind,'sweep','buffered return');
run(moves,51,hit);
assert.equal(moves.p.motion.kind,'finish');
run(moves,95);
assert.equal(moves.p.ribbon.length,0);
run(moves,30,{right:true});run(moves,15,{right:true,sword:true});
assert.equal(moves.p.motion.kind,'run');
run(moves,100);
run(moves,7,low);run(moves,2);
assert.equal(moves.p.motion.kind,'rise');
run(moves,100);run(moves,63,low);
assert(moves.p.charge>.42&&!moves.p.cutting);run(moves,21);
assert.equal(moves.p.motion.kind,'flare');assert.equal(moves.p.blade.span,62);
run(moves,97);run(moves,19,{jump:true});
run(moves,13,{...hit,jump:true});
assert.equal(moves.p.motion.kind,'air');
run(moves,34);run(moves,1,low);
assert.equal(moves.p.motion.kind,'dive');assert(moves.p.dy>600);
const market=new Maru(),carrier=market.street.people[9];
run(market,24,hit);
assert.equal(market.street.people.filter(a=>a.reaction?.spill).length,1);
assert.match(market.street.speech.text,/Why did you/);
const spill=carrier.reaction;
assert.equal(spill.goods.length,4);
const destination=carrier.target;
let bent=false,landed=false;
for(let i=0;i<820;i++){
 run(market,1);
 bent||=spill.duck>.88;landed||=spill.goods.some(item=>item.landed>0)
}
assert(bent&&landed&&spill.collected===4);
assert(!carrier.reaction&&carrier.target===destination&&carrier.v>0);
const shop=new Maru(),seller=shop.street.people[13];
shop.p.x=1465;shop.p.face=1;shop.p.turn=1;
run(shop,24,hit);const cart=seller.reaction;
assert(cart.spill&&cart.goods.length===5);
assert.match(shop.street.speech.text,/marigolds/);
run(shop,1440);
assert.equal(cart.collected,5);
assert.equal(seller.x,cart.origin);assert(!seller.reaction);
const children=new Maru(),child=children.street.people.find(a=>a.child);
const original=child.target;
children.p.x=child.x+36;
run(children,20,hit);
assert(child.reaction&&!child.reaction.spill);
run(children,30,hit);
assert.equal(child.action,'run');
assert(child.x<child.reaction.origin-25);
run(children,300);
assert(!child.reaction&&child.target===original);
for(const a of children.street.people)assert(!('hp' in a));
assert.equal(children.p.hp,children.maxHP);
const roof=new Maru();roof.p.y=535;roof.p.x=375;
run(roof,26,hit);assert(roof.street.people.every(a=>!a.reaction));
const back=new Maru();back.p.face=back.p.turn=1;run(back,23,hit);
assert(!back.street.people[9].reaction?.spill);
const combat=new Maru();combat.recordWin(5);combat.enter(true);
while(combat.boss.phase!=='fall')run(combat,1);
run(combat,17);run(combat,14,hit);
assert(combat.boss.parry);run(combat,45,hit);
assert.equal(combat.p.motion.kind,'counter');
console.log('Swing paths, combo buffering, charge, aerial cuts, counter, spills, recovery and child safety passed');
