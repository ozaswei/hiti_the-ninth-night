import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
globalThis.window=globalThis;
for(const file of ['world','life','community','tales','chapter'])
 runInThisContext(readFileSync('game/'+file+'.js','utf8'));
let g,p,old;
function reset(x=675,dir=1){
 g=new Maru();g.enter(false);p=g.p;Object.assign(p,{x,face:dir,turn:dir});old={};tick({},24)
}
function tick(k={},n=1){
 for(let i=0;i<n;i++){
  const down=Object.fromEntries(Object.keys(k).filter(b=>k[b]&&!old[b]).map(b=>[b,true]));
  const [x,y]=[p.x,p.y];
  g.step(1/120,k,down);old=k;
  assert(Math.hypot(p.x-x,p.y-y)<14,'No attach teleport');
  if(p.swing)assert(Math.abs(Math.hypot(p.x-p.swing.x,p.y-58-p.swing.y)-p.swing.len)<.01)
 }
}
function transfer(at,delay,dir=1,mode='mouse'){
 reset(dir===1?675:1211,dir);const move=dir===1?{right:1}:{left:1};
 tick({jump:1},12);tick({...move,rope:1},at);assert.equal(p.swing?.x,943);
 tick({...move,jump:1,rope:mode==='held'},1);
 tick({...move,rope:mode==='held'},delay-1);
 if(mode==='mouse')g.aim={x:g.camX+720,y:g.camY+405};
 const next=dir===1?1358:505;
 let minSpeed=Infinity;
 for(let i=0;i<43;i++){
  tick({...move,rope:1});
  assert.notEqual(p.cast?.x,943,'old ring stole the cast');
  minSpeed=Math.min(minSpeed,dir*p.dx);
  if(p.swing)break
 }
 assert.equal(p.swing?.x,next,'next ring must catch '+[at,delay,dir,mode]);
 assert(minSpeed>0,'no forward-speed reversal on catch')
}
transfer(92,10);
console.log('Centre-click after jump picked the second ring');
let count=0;
for(const dir of [1,-1])for(const mode of ['mouse','key','held'])
 for(const t of [67,76,82,88,92,98,102])for(const wait of [3,7,10,13]){
  transfer(t,wait,dir,mode);count++
 }
console.log(count,'forward and reverse transfers with jump, centre click, keys and held assistance passed');
for(const x of [505,943,1358]){
 for(const tapping of [true,false]){
  reset(x);tick({rope:1},tapping?1:40);tick({},37);
  assert(!p.request&&!p.cast&&!p.zip&&!p.swing&&p.on&&!p.focus,'no rope on the street');
 }
}
reset(910);tick({jump:1},8);assert.equal(g.ringTarget(),null);tick({jump:1},4);
assert.equal(g.ringTarget().x,943);
assert.equal(g.ringTarget(1,{x:1358,y:269}).x,943,'a distant mouse target cannot extend reach');
reset(50);tick({jump:1},10);tick({left:1,rope:1},25);assert(!p.cast&&!p.swing&&!p.zip);
reset(180);tick({jump:1},3);tick({jump:1,rope:1,right:1},35);assert(p.swing?.x===505,'buffered at edge of reach');
reset(533);tick({jump:1},12);tick({rope:1,right:1},6);tick({},21);assert(p.zip);
tick({right:1},53);assert(!p.zip&&p.dy<0&&p.x>505);
reset();tick({jump:1},12);tick({right:1,rope:1},92);tick({right:1,jump:1});tick({right:1},8);
tick({left:1,rope:1},26);assert.equal(p.swing?.x,943,'deliberate reversal');
reset(675);tick({jump:1},12);tick({right:1,rope:1},102);tick({right:1,jump:1});tick({right:1},17);
tick({right:1,rope:1},8);assert(p.zip||p.swing,'close catch');
console.log('Range, buffer, tap launch, intentional reversal and late catch passed');
// An aerial cast started as Nayan falls must not lift him after landing.
reset(533);tick({jump:1},30);tick({},63);tick({rope:1});assert(p.cast);
tick({rope:1},39);assert(p.on&&!p.cast&&!p.swing&&!p.zip&&!p.focus);
for(const room of ['street','practice','workshop']){
 reset(220);
 if(room==='practice')g.resetYard();
 if(room==='workshop')g.enter(true);
 p=g.p;
 if(room==='street'){
  tick({jump:1},116);tick({},8);assert(p.on&&p.ground,'start on a balcony')
 }
 tick({rope:1},42);assert(p.on&&!p.cast&&!p.swing&&!p.zip&&!p.focus);
 tick({jump:1},5);assert(!g.canGrapple);tick({jump:1},6);assert(g.canGrapple)
}
console.log('No ground casts or tap pulls on the street, balcony, courtyard or workshop. Cancelled late casts.');
for(const dir of [1,-1])for(const first of [69,75,80,86,92]){
 reset(dir===1?357:1506,dir);tick({jump:1},12);
 const rings=[];
 for(let i=0;i<first+134;i++){
  tick({[dir===1?'right':'left']:1,rope:1,jump:i===first||i===first+90});
  if(p.swing&&p.swing.x!==rings.at(-1))rings.push(p.swing.x)
 }
 assert.deepEqual(rings,dir===1?[505,943,1358]:[1358,943,505])
}
console.log('All three street rings in both directions across five release timings');
