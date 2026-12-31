import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const env={window:{}};
for(const file of ['world','life','community','tales','chapter','panorama']){
 runInNewContext(readFileSync(new URL('../game/'+file+'.js',import.meta.url),'utf8'),env)
}
const g=new env.window.Maru();
const art={maru:{},valley:{}};
const noop=()=>{};
const draws=new Map();
let clipped=0,slit=0;
const c=new Proxy({
 createLinearGradient:()=>({addColorStop:noop}),
 drawImage:(source,...args)=>draws.set(source,args),clip:()=>clipped++,
 rect:(x,y,w,h)=>{if(h===132)slit=w}
},{get:(target,key)=>target[key]??noop});
const scene=env.window.makePanorama({c,art,glow:noop,path:noop,box:noop,line:noop,oval:noop,grad:noop});
const position=(x,y,z)=>{
 g.camX=x;g.camY=y;g.zoom=z;
 scene.sky(g);
 const [l,t,w,h]=draws.get(art.valley);
 const px=u=>720+(u-720-x)*z,py=v=>405+(v-405-y)*z;
 assert(px(l)<=0&&py(t)<=0&&px(l+w)>=1440&&py(t+h)>=810);
 assert.deepEqual(draws.get(art.maru),[0,0,1860,975]);
 return [px(l+w*.29),py(t+h*.27)]
};
const [sx,sy]=position(0,192,1);
for(const z of [1,1.045,1.53,1.57,1.83]){
 for(const x of [-720*(1-1/z),0,210,420,420+720*(1-1/z)])for(const y of [-197,0,192,315]){
  const [tx,ty]=position(x,y,z);
  assert(Math.abs((tx-sx)+.018*x)<1e-6);
  assert(Math.abs((ty-sy)+.038*(y-192))<1e-6)
 }
}
for(const [x,y] of [[224,832],[1562,823]]){
 const a={x,y:y+51,entering:true};
 clipped=0;scene.threshold(a);assert.equal(clipped,0);
 a.threshold=true;scene.threshold(a);const wide=slit;
 a.y=y;scene.threshold(a);assert(slit<wide*.1);
 a.indoors=true;scene.threshold(a);assert.equal(clipped,2)
}
console.log('Distant peaks, valley coverage at five zoom levels and two closing door masks passed.');
