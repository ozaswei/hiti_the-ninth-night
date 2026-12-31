const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const text=fs.readFileSync('dist/HITI-Maru.html','utf8');
assert(!/Lakhey|Jhyalincha|Mask bell|Blue ribbons/i.test(text),'No retired story or reward should ship');
const files=['maru.webp','workshop.png','attire.webp','hands.png','echoes.png','cast.webp','fauna.webp','valley.webp'];
const assets=[...text.matchAll(/data:image\/(?:png|webp);base64,([A-Za-z0-9+/=]+)/g)].map(m=>Buffer.from(m[1],'base64'));
assert.equal(assets.length,files.length);
assets.forEach((buf,i)=>assert(buf.equals(fs.readFileSync('game/art/'+files[i]))));
const grad=()=>({addColorStop(){}});
// Require real Canvas argument counts during startup, including baked
// artwork. A no-op context used to let malformed offscreen ellipses pass.
let offscreenEllipses=0;
const noop=()=>{};
function context2D(offscreen=false){
 return new Proxy({
  globalAlpha:1,createLinearGradient:grad,createRadialGradient:grad,
  measureText:t=>({width:t.length*10}),
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  ellipse(x,y,rx,ry,rotation,start,end){
   if(arguments.length<7)throw new TypeError('ellipse requires 7 arguments, got '+arguments.length);
   if(rx<0||ry<0)throw new RangeError('Negative ellipse radius');
   if(offscreen)offscreenEllipses++
  }
 },{get:(o,k)=>o[k]??noop})
}
const ctx=context2D();
class Node {
 getBoundingClientRect(){return {left:0,top:0,width:1440,height:810}}style={};data={};tagName='DIV';classes=new Set();blur(){}setPointerCapture(){}
 classList={contains:k=>this.classes.has(k),toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k),add:k=>this.classes.add(k),remove:k=>this.classes.delete(k)};
 getContext(){return ctx}
}
let velocity,raf,stamp=0,handlers={},events={},pad=null;
const ids=Object.fromEntries([...text.matchAll(/id="(\w+)"/g)].map(m=>[m[1],new Node()]));
const btn=Object.fromEntries([...text.matchAll(/data-key="(\w+)"/g)].map(m=>[m[1],Object.assign(new Node(),{dataset:{key:m[1]}})]));
const surface=new Node();
let document={createElement(tag){
 if(tag!=='canvas')return new Node();
 const tile=context2D(true);
 return {getContext:()=>tile}
},body:new Node(),querySelector:()=>surface,getElementById:id=>ids[id],querySelectorAll:()=>Object.values(btn),addEventListener:(k,f)=>events[k]=f};
const world={window:null,document,navigator:{getGamepads:()=>[pad]},matchMedia:()=>({matches:false}),requestAnimationFrame:f=>raf=f,addEventListener:(k,f)=>handlers[k]=f,Image:class {decode(){assert(/^data:image\/(png|webp);base64,/.test(this.src));return Promise.resolve()}}};
world.window=world;
const scripts=[...text.matchAll(/<script>([\s\S]+?)<\/script>/g)];
assert.equal(scripts.length,17);const context=vm.createContext(world);
for(const [i,m] of scripts.entries()){
 vm.runInContext(m[1],context);
 if(i===0)world.Maru=class extends world.Maru{constructor(...args){super(...args);velocity=this}};
}
const frame=(n)=>{for(let j=0;j<n;j++)raf(stamp+=1000/60)};
const key=(code,up=false)=>handlers[up?'keyup':'keydown']({code,target:document.body,preventDefault(){}});
const hold=(k,n)=>{key(k);frame(n);key(k,true)};
setImmediate(()=>{
 const g=velocity;assert(g&&ids.veil.hidden,ids.hint.textContent);
 assert(offscreenEllipses>0,'Boot should draw cached artwork');
 frame(1);hold('KeyA',52);hold('KeyE',13);assert(g.shop);
 hold('KeyQ',2);assert(g.p.lit);hold('KeyV',2);assert(g.p.attack);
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
 pad={axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))};pad.buttons[0].pressed=true;frame(6);pad.buttons[0].pressed=false;pad.buttons[5].pressed=true;frame(20);assert(g.p.swing);pad.buttons[5].pressed=false;frame(2);assert(!g.p.swing);
 frame(120);
 btn.down.onpointerdown(pt);btn.sword.onpointerdown({...pt,pointerId:32});frame(32);
 assert(g.p.charge>.42);btn.sword.onpointerup({...pt,pointerId:32});btn.down.onpointerup(pt);frame(9);
 assert.equal(g.p.motion.kind,'flare');frame(40);
 pad.buttons[2].pressed=true;frame(26);assert.equal(g.p.motion.kind,'sweep');pad.buttons[2].pressed=false;frame(40);
 handlers.blur();assert(!ids.veil.hidden);ids.primary.onclick();frame(4);
 console.log('Standalone data and script load, keyboard, pause, touch, gamepad, lost focus and restart checks passed');
});
setImmediate(()=>{
 const g=velocity;
 g.enter(false);hold('Tab',1);assert(ids.list.innerHTML.includes('The Drowned Reflection'));
 ids.list.onclick({target:{closest:()=>({dataset:{fight:'4'}})}});
 frame(8);assert.equal(g.arena.id,4);
 hold('KeyQ',120);assert(g.p.lit);
 hold('Escape',1);ids.exit.onclick();frame(2);
 hold('KeyI',1);assert(ids.list.innerHTML.includes('Deep reservoir'));
 assert(ids.list.innerHTML.includes('Marigold cord')&&!ids.list.innerHTML.includes('Secret stock'));
 ids.bindings.onclick();ids.list.onclick({target:{closest:()=>({dataset:{bind:'sword'}})}});
 key('KeyZ');ids.primary.onclick();hold('KeyZ',8);assert(g.p.attack);
 frame(40);hold('KeyQ',220);assert.equal(g.lights[8],0);assert(g.trail.some(v=>v>.5));
 console.log('Packaged encounter selection, shopping, key reassignment and lamp drawing passed')
});
setImmediate(()=>{
 const g=velocity;g.enter(false);
 const mouse=button=>surface.onmousedown({button,clientX:940,clientY:50,preventDefault(){}});
 mouse(0);frame(7);assert(g.p.attack);handlers.mouseup({button:0});
 frame(50);g.p.x=810;mouse(2);frame(4);handlers.mouseup({button:2});assert(!g.p.cast&&!g.p.swing);hold('Space',6);mouse(2);frame(15);assert.equal(g.p.swing.x,943);
 handlers.mouseup({button:2});frame(2);assert(!g.p.swing);
 g.enter(false);mouse(1);frame(5);assert.equal(g.p.embers,1);assert.equal(g.p.motion.kind,'flare');
 handlers.mouseup({button:1});
 console.log('Mouse cut, aimed cast, release and selected power passed')
});
setImmediate(()=>{
 world.devicePixelRatio=2;
 handlers.resize();
 assert.equal(surface.width,2880);assert.equal(surface.height,1620);
 world.devicePixelRatio=4;handlers.resize();
 assert.equal(surface.width,3840);assert.equal(surface.height,2160);
 frame(3);
 console.log('Physical display resolution, logical coordinates and 4K cap passed')
});
setImmediate(()=>{
 // Reproduce the report using canvas coordinates, simulated DOM events,
 // variable camera framing, a jump, and a neutral click between rings.
 const g=velocity;
 const click=(x,y)=>surface.onmousedown({button:2,clientX:x,clientY:y,preventDefault(){}});
 for(const camera of [false,true]){
  g.practice=false;g.enter(false);g.camera=camera;
  const p=g.p;Object.assign(p,{x:675,turn:1,face:1});frame(12);
  hold('Space',6);key('KeyD');click(720+(943-g.camX-720)*g.zoom,405+(237-g.camY-405)*g.zoom);
  frame(46);assert.equal(p.swing?.x,943);
  handlers.mouseup({button:2});key('Space');frame(5);key('Space',true);
  click(720,405);frame(2);assert.equal(p.cast?.x??p.swing?.x,1358);
  frame(12);assert.equal(p.swing?.x,1358);
  handlers.mouseup({button:2});key('KeyD',true);frame(4)
 }
 console.log('Packaged right-click jump transfers passed with both camera settings')
});
setImmediate(()=>{
 const original=velocity;
 original.enter(false);original.p.x=647;
 const before=original.time;
 hold('Escape',1);ids.practice.onclick();const yard=velocity;
 assert(yard!==original&&yard.practice);frame(8);
 const tick=yard.time;hold('BracketLeft',12);assert.equal(yard.speed,.5);assert(Math.abs(yard.time-tick-.1)<.01);
 hold('BracketRight',1);const stop=yard.time;frame(25);assert.equal(yard.time,stop);
 key('Space');hold('Period',1);key('Space',true);assert(yard.p.dy<0);assert(Math.abs(yard.time-stop-1/120)<1e-7);
 hold('Escape',1);ids.outfit.selectedIndex=2;ids.outfit.onchange();ids.camera.onclick();
 assert.equal(yard.outfit,2);assert.equal(yard.camera,false);ids.freeze.onclick();frame(8);assert(yard.time>stop+.02);
 hold('Escape',1);ids.exit.onclick();assert.equal(original.p.x,647);assert.equal(original.time,before);
 frame(6);assert(original.time>before&&original.outfit===2&&!original.practice);
 hold('Escape',1);ids.lens.onclick();ids.primary.onclick();frame(68);
 assert(original.closeView&&original.zoom>1.5);
 hold('Escape',1);ids.lens.onclick();ids.primary.onclick();frame(70);
 assert(!original.closeView&&original.zoom<1.02);
 console.log('Close inspection and wide street cameras passed');
 console.log('Courtyard menu, speed, freeze, frame advance, outfits, camera and return to saved position passed')
});
