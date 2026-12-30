const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const text=fs.readFileSync('dist/HITI-Maru.html','utf8');
const files=['square','workshop','rig','hands','guardians'];
const assets=[...text.matchAll(/data:image\/png;base64,([A-Za-z0-9+/=]+)/g)].map(m=>Buffer.from(m[1],'base64'));
assert.equal(assets.length,5);
assets.forEach((buf,i)=>assert(buf.equals(fs.readFileSync('game/art/'+files[i]+'.png'))));
const grad=()=>({addColorStop(){}});
const ctx=new Proxy({createLinearGradient:grad,createRadialGradient:grad,measureText:t=>({width:t.length*10})},{get:(o,k)=>o[k]||(()=>{})});
class Node {
 style={};data={};tagName='DIV';classes=new Set();blur(){}setPointerCapture(){}
 classList={contains:k=>this.classes.has(k),toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k),add:k=>this.classes.add(k),remove:k=>this.classes.delete(k)};
 getContext(){return ctx}
}
let velocity,raf,stamp=0,handlers={},events={},pad=null;
const ids=Object.fromEntries([...text.matchAll(/id="(\w+)"/g)].map(m=>[m[1],new Node()]));
const btn=Object.fromEntries([...text.matchAll(/data-key="(\w+)"/g)].map(m=>[m[1],Object.assign(new Node(),{dataset:{key:m[1]}})]));
let document={body:new Node(),querySelector:()=>new Node(),getElementById:id=>ids[id],querySelectorAll:()=>Object.values(btn),addEventListener:(k,f)=>events[k]=f};
const world={window:null,document,navigator:{getGamepads:()=>[pad]},matchMedia:()=>({matches:false}),requestAnimationFrame:f=>raf=f,addEventListener:(k,f)=>handlers[k]=f,Image:class {decode(){assert(this.src.startsWith('data:image/png;base64,'));return Promise.resolve()}}};
world.window=world;
const scripts=[...text.matchAll(/<script>([\s\S]+?)<\/script>/g)];
assert.equal(scripts.length,9);const context=vm.createContext(world);
for(const [i,m] of scripts.entries()){
 vm.runInContext(m[1],context);
 if(i===0)world.Maru=class extends world.Maru{constructor(...args){super(...args);velocity=this}};
}
const frame=(n)=>{for(let j=0;j<n;j++)raf(stamp+=1000/60)};
const key=(code,up=false)=>handlers[up?'keyup':'keydown']({code,target:document.body,preventDefault(){}});
const hold=(k,n)=>{key(k);frame(n);key(k,true)};
setImmediate(()=>{
 const g=velocity;assert(g&&ids.veil.hidden);frame(1);hold('KeyA',52);hold('KeyE',13);assert(g.shop);
 hold('KeyK',2);assert(g.p.lit);hold('KeyJ',2);assert(g.p.attack);
 hold('Escape',20);assert.equal(ids.title.textContent,'Paused');const at=g.time;frame(20);assert.equal(at,g.time);
 ids.exit.onclick();frame(3);assert(!g.shop);
hold('Escape',1);
ids.hour.selectedIndex=4;ids.hour.onchange();
ids.sky.selectedIndex=5;ids.sky.onchange();
ids.primary.onclick();frame(180);
assert.equal(g.street.period,3);assert.equal(g.street.weather,4);assert(g.street.drops.length>0);
 handlers.pointerdown({pointerType:'touch'});const pt={pointerId:31,preventDefault(){}};
 btn.right.onpointerdown(pt);btn.jump.onpointerdown({...pt,pointerId:32});frame(22);
 assert(g.p.y<744&&g.p.x>450);btn.right.onpointerup(pt);btn.jump.onpointerup({...pt,pointerId:32});frame(50);
 pad={axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};pad.buttons[5].pressed=true;frame(20);assert(g.p.swing);pad.buttons[5].pressed=false;frame(2);assert(!g.p.swing);
 frame(120);
 btn.down.onpointerdown(pt);btn.sword.onpointerdown({...pt,pointerId:32});frame(32);
 assert(g.p.charge>.42);btn.sword.onpointerup({...pt,pointerId:32});btn.down.onpointerup(pt);frame(9);
 assert.equal(g.p.motion.kind,'flare');frame(40);
 pad.buttons[2].pressed=true;frame(26);assert.equal(g.p.motion.kind,'sweep');pad.buttons[2].pressed=false;frame(40);
 handlers.blur();assert(!ids.veil.hidden);ids.primary.onclick();frame(4);
 console.log('Standalone data and script load, keyboard, pause, touch, gamepad, lost focus and restart checks passed');
});
