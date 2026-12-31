// All game coordinates are measured at the soles of Nayan's shoes.
(() => {
'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
// The contact portion is linear in world distance. At a walk both
// feet overlap before the back shoe rolls from heel to toe.
function footPose(q,run,step){
 const support=.559-.299*run,plant=q<support;
 const u=clamp((q-support)/(1-support),0,1),reach=support*step;
 const swing=smooth(u)+(.014-.082*run)*Math.sin(u*Math.PI)**2;
 const x=plant?reach-2*q*step:reach*(2*swing-1);
 const heel=-.18*(1-smooth(q/.067))+.42*smooth((q-support+.096)/.096);
 const swingHeel=.42+.62*Math.sin(Math.PI*u)*(1-.56*u)*(.58+run*.42)-.60*smooth((u-.28)/.66);
 const pitch=plant?heel:swingHeel;
 const lift=Math.sin(u*Math.PI)**1.45*(8+run*18)*(1+.28*Math.cos(Math.PI*u));
 return {x,lift:lift+Math.max(0,pitch)*8+Math.max(0,-pitch)*4,pitch,plant}
}
const approach=(a,b,n)=>a+clamp(b-a,-n,n);
const STREET=884, SHOP=622;
// One-way eaves, balconies, cloth awnings, projecting ledges and roof ridges.
// Optional fifth value is the change in height along a sloped tile roof.
const balconies=[[53,368,691,0,9],[290,419,535],[65,361,402,0,13],[311,460,351],
 [1574,1764,746,0,-43],[1377,1641,648,0,-18],[1533,1833,539,0,-19],[1416,1550,380],
 [517,685,491,1],[849,1032,404,1],[1192,1356,488,1],
 [331,415,666],[30,206,202,0,-34],[206,404,168,0,84],
 [1428,1548,522],[1458,1663,261,0,-71],[1663,1843,190,0,35],
 [1670,1840,630,0,12],[37,292,537,0,9]];
const benches=[[50,235,530],[65,190,391],[1260,1380,406],[1202,1390,535]];
const heightAt=([l,r,y,,rise=0],x)=>y+rise*clamp((x-l)/(r-l),0,1);
const wicks=[[370,300],[945,348],[1490,328]];
const streetRings=[[505,268],[943,237],[1358,269]];
const yardRings=[[295,275],[688,384],[1040,198],[1458,312],[1695,129]];
const yardRoofs=[[0,302,498,0,62],[80,338,698],[391,557,585,0,-36],[596,725,436],[835,936,628],
 [1100,1190,493],[1325,1518,693],[1487,1860,541,0,-80],[1593,1860,320,0,46]];
const shopRings=[[348,195],[1092,195]];
// Poses specify time, hand (relative to shoulder), blade angle, hip travel,
// torso pitch and knee compression. Each cut has its own accent and recovery.
const strokes={
 cut:[[0,6,27,-1.4,0,0,0],[.067,-9,-20,-2.43,-4,-5,4],[.124,26,-13,-.84,3,4,2],[.187,32,6,.36,8,11,6],[.25,19,20,.72,9,12,8],[.34,11,23,.54,5,7,5],[.46,6,27,.23,0,0,0]],
 sweep:[[0,8,22,.6,0,0,0],[.062,6,28,1.06,-3,-4,7],[.14,32,3,-.12,6,9,6],[.214,12,-25,-1.95,7,5,1],[.29,-6,-16,-2.36,4,-2,-1],[.355,3,6,-1.58,1,-2,1],[.46,6,27,-.9,0,0,0]],
 finish:[[0,4,22,-1.3,0,0,0],[.09,-18,-18,-2.78,-6,-8,6],[.166,25,-16,-.93,3,6,1],[.225,32,6,.24,12,14,8],[.28,26,14,.5,12,15,11],[.4,15,20,.31,6,9,7],[.56,6,27,.03,0,0,0]],
 run:[[0,4,19,-2.4,0,0,0],[.052,-20,-9,-2.65,-3,-3,4],[.118,25,-15,-.63,1,5,3],[.18,32,5,.21,6,9,5],[.238,26,15,.48,6,7,6],[.335,16,20,.31,1,4,3],[.455,4,19,0,0,0,0]],
 air:[[0,1,20,-1.5,0,0,0],[.06,-12,-23,-2.49,-4,-7,0],[.14,30,-8,-.46,4,7,0],[.213,22,18,.95,7,13,0],[.32,1,25,1.32,3,8,0],[.45,0,20,.7,0,0,0]],
 dive:[[0,10,14,-.93,0,0,0],[.06,24,-8,-.49,0,-4,0],[.155,20,21,1.28,1,9,1],[.255,5,28,1.67,0,12,3],[.38,15,22,1.11,0,6,4],[.5,4,21,.71,0,0,0]],
 rise:[[0,6,21,.3,0,0,0],[.065,9,26,.94,-3,-5,9],[.135,32,1,-.24,4,7,5],[.21,4,-27,-1.7,5,3,-2],[.29,-11,-20,-2.24,4,-4,-2],[.39,8,6,-1.34,1,-1,2],[.5,6,27,-.83,0,0,0]],
 flare:[[0,-14,-16,-2.55,-4,-7,7],[.085,-19,-15,-2.82,-7,-10,8],[.15,26,-13,-.73,4,7,4],[.216,32,7,.3,12,15,8],[.29,22,15,.55,14,15,12],[.42,15,20,.34,7,9,7],[.59,6,27,.12,0,0,0]],
 counter:[[0,8,17,-1.6,0,0,0],[.045,-3,-23,-1.97,-4,-5,4],[.105,29,-7,-.28,4,7,3],[.16,33,3,.11,11,11,6],[.24,26,8,.29,9,11,6],[.34,17,18,.1,4,6,4],[.45,6,27,-.12,0,0,0]]
};
strokes.spin=strokes.air;
const smooth=x=>clamp(x,0,1)**2*(3-2*clamp(x,0,1));
function sample(keys,t){
 let i=0;while(i<keys.length-2&&keys[i+1][0]<t)i++;
 const a=keys[i],b=keys[i+1],l=keys[i-1]||a,r=keys[i+2]||b;
 const u=clamp((t-a[0])/(b[0]-a[0]),0,1),v=1-u;
 return a.slice(1).map((value,j)=>{
  const k=j+1,m0=l===a?0:(b[k]-l[k])/(b[0]-l[0]),m1=r===b?0:(r[k]-a[k])/(r[0]-a[0]);
  return value+(b[k]-value)*smooth(u)+v*u*(b[0]-a[0])*(v*m0-u*m1)
 })
}
// Use the segment from guard to tip. The palm is broad enough for
// close-range parries and the point can also catch the outer fingers.
function touches(blade,x,y){
 if(!blade)return false;
 const dx=blade.tx-blade.x,dy=blade.ty-blade.y;
 const t=clamp(((x-blade.x)*dx+(y-blade.y)*dy)/(dx*dx+dy*dy),0,1);
 return Math.hypot(blade.x+dx*t-x,blade.y+dy*t-y)<57
}
class Maru {
 attackInput(dt,keys,down,axis){
  const p=this.p;
  p.chain=Math.max(0,p.chain-dt);p.riposte=Math.max(0,p.riposte-dt);
  if(p.hurt){p.charge=p.queue=0;return}
  if(p.mantle){if(down.sword)p.queue=.19;return}
  if((down.special&&!p.embers)||(down.heal&&p.embers<2)||(down.ultimate&&p.embers<5))this.say('Earn embers from parries, rebounds and workshop cuts.',1);
  else if(down.heal&&p.hp===this.maxHP)this.say('Already at full health.',.85);
  if(down.heal&&p.hp<this.maxHP&&p.embers>=2){
   p.embers-=2;p.hp++;this.burst(p.x,p.y-62,'#89ffdb');this.sound('wick')
  }
  if(down.ultimate&&p.embers>=5){
   p.embers=0;p.nova=.5;p.inv=1.1;this.waves=[];this.sound('heavy');this.burst(p.x,p.y-48,'#ff9d43',50,380)
  }
  if(down.parry&&!p.parryWait){
   p.guardFrom=p.motion;p.block=.235;p.parryWait=.49;p.charge=p.attack=p.chain=p.cool=0;this.sound('backcut')
  }
  if(p.block){if(down.sword)p.queue=.23;return}
  if(p.streak&&p.spin>0&&keys.down&&keys.sword&&!down.sword)return;
  if(down.sword)p.queue=.19;
  let special='';
  if(down.special&&p.embers&&!p.cool&&!p.charge){p.embers--;special='flare'}
  if(p.charge){
   if(keys.sword&&keys.down&&p.on){
    const old=p.charge;p.charge=Math.min(.7,old+dt);
    if(old<.42&&p.charge>=.42){this.sound('parry');this.burst(p.x-24*p.face,p.y-95,'#ffcd54',9,83)}
    return
   }
   special=p.charge>=.42?'flare':'rise'
  }
  if(p.cool||!(p.queue||keys.sword||special))return;
  p.queue=p.roll=0;
  if(!special&&!p.riposte&&keys.down&&p.on&&keys.sword){
   p.charge=dt;p.attack=p.chain=0;p.stroke=null;return
  }
  const b=this.boss;
  const target=b&&b.phase==='open'&&Math.abs(p.x-b.hands[b.i].x)<157?Math.sign(b.hands[b.i].x-p.x):0;
  p.face=target||axis||p.face;
  p.combo=p.chain?(p.combo+1)%3:0;
  const kind=special||(p.riposte?'counter':keys.down?(p.on?'rise':'dive'):
   p.swing?'sweep':!p.on?(this.has(1)?'spin':'air'):p.combo===2?'finish':p.combo===1?'sweep':Math.abs(p.dx)>220?'run':'cut');
  const length=strokes[kind].at(-1)[0];
  p.stroke={kind,length,side:p.face,prev:p.motion,voiced:false};
  p.attack=length;p.struck=false;p.chain=.71;p.riposte=0;p.raise=0;p.charge=0;
  p.cool=(kind==='finish'||kind==='flare') ? .46 : kind==='counter' ? .31 : .346;
  if(!p.on&&!p.swing){p.spin=0;p.arc=0}
  if(kind==='dive'&&!p.swing)p.dy=Math.max(p.dy,675)
 }
 animate(dt){
  const p=this.p,m=p.stroke,active=p.attack>0,charging=p.charge>0;
  const elapsed=active?m.length-p.attack:0,k=active?m.kind:'';
  const dir=active?m.side:p.face;
  const strength=k==='flare'?1.34:k==='spin'?1.22:k==='finish'||k==='counter'?1.13:1;
  // Let the blade accelerate through the centre of a cut. The hand and
  // torso finish their travel before the shoulder settles back to neutral.
  const phase=active?smooth(elapsed/.057)*smooth(p.attack/.14):smooth(p.charge/.11);
  let pose=active?sample(strokes[k],elapsed):charging?sample(strokes.flare,0):[0,0,0,0,0,0];
  if(active&&this.has(1)&&['cut','run','finish'].includes(k)){
   const reach=Math.sin(Math.PI*smooth((elapsed-.055)/.23));
   pose[3]+=reach*2;pose[4]+=reach*2;pose[1]-=reach*3
  }
  if(active&&['cut','sweep','finish','run','flare','counter'].includes(k)){
   const reach=Math.sin(Math.PI*smooth((elapsed-.045)/.285));
   const follow=Math.sin(Math.PI*smooth((elapsed-.15)/.24));
   pose[0]-=3*reach;pose[1]-=4*reach;
   pose[2]+=(k==='sweep'?-1:1)*(.17*follow-.12*reach);
   pose[3]+=3*reach;pose[4]+=2*follow;pose[5]+=1.5*follow
  }
  if(active){
   // Windup and follow-through also move the hit path.
   const heavy=k==='finish'||k==='flare',force=heavy?1:k==='counter'?.72:.43;
   const load=Math.sin(Math.PI*smooth(elapsed/(heavy?.14:.096)));
   const drive=Math.sin(Math.PI*smooth((elapsed-.055)/(heavy?.28:.214)));
   const recover=Math.sin(Math.PI*smooth((elapsed-.22)/(m.length-.22)));
   if(p.on){
    pose[3]+=force*(-4*load+4.5*drive-2*recover);
    pose[4]+=force*(-3*load+3*drive+2.5*recover);
    pose[5]+=force*(5*load+2*drive+4*recover)
   }
   pose[0]-=(p.joints.absorb||0)*4;pose[2]-=(p.joints.absorb||0)*.19
  }
  let weight=phase;
  if(active&&m.prev?.weight&&m.prev.dir===dir&&elapsed<.07){
   const mix=smooth(elapsed/.07);
   pose=pose.map((v,i)=>m.prev.pose[i]+(v-m.prev.pose[i])*mix);
   weight=m.prev.weight+(phase-m.prev.weight)*mix
  }
  if(active&&elapsed>=.058&&!m.voiced){
   m.voiced=true;this.sound(k==='flare'||k==='finish'?'heavy':k==='sweep'||k==='rise'?'backcut':'blade')
  }
  p.motion={pose,weight,dir,kind:k,elapsed,strength};
  // Store actual tip travel at simulation rate, including jumps and camera motion.
  const start=k==='counter' ? .046 : (k==='finish'||k==='flare') ? .098 : .068;
  const end=k==='spin' ? .285 : k==='counter' ? .2 : k==='dive' ? .31 : .246;
  p.cutting=active&&elapsed>=start&&elapsed<=end;
  p.guarding=p.block>0||active&&elapsed<.201;
  p.blade=null;
  // Guard protection starts on the press. The forearm travels to the
  // guard position over 76 ms, then keeps the guard until recovery.
  const guardTime=.49-p.parryWait;
  if((p.block||p.guardFrom&&guardTime<.345)&&!active&&!charging&&!p.hurt){
   const lift=smooth(guardTime/.076),settle=smooth((guardTime-.235)/.11);
   const guard=[17,-9,-1.12,0,-3,5],from=p.guardFrom;
   const prior=from?.weight&&from.dir===dir?from.weight:0;
   const hold=(prior+(1-prior)*lift)*(1-settle);
   if(prior)for(let i=0;i<guard.length;i++)guard[i]=from.pose[i]+(guard[i]-from.pose[i])*lift;
   const angle=guard[2],x=p.x+dir*(guard[0]+guard[3]+guard[4]),y=p.y-78+guard[1]+guard[5];
   p.motion={pose:guard,weight:hold,dir,kind:'guard',elapsed:guardTime,strength:1};
   p.blade={x,y,tx:x+dir*48*Math.cos(angle),ty:y+48*Math.sin(angle),span:48,angle,dir};p.cutting=false
  }else if(weight>.001){
   const [hx,hy,angle,shift,pitch,sink]=pose;
   const spin=p.swing?0:k==='spin'?smooth(elapsed/.293):0;
   const rot=dir*spin*Math.PI*2+(p.swing?-p.swing.a:0);
   const pivot=p.swing?-58:-54;
   // A hanging fighter rotates around the grip. Remove the ground
   // lunge from the weapon arc so the edge and wrist stay together.
   const rx=p.swing?-17*p.turn+2*p.joints.hips-5*p.joints.pump+dir*(hx+pitch*.45):dir*(shift+pitch+hx-3);
   const ry=p.swing?-88+hy-4*p.joints.stretch-pivot:-78+hy+sink-pivot;
   const x=p.x+rx*Math.cos(rot)-ry*Math.sin(rot),y=p.y+pivot+rx*Math.sin(rot)+ry*Math.cos(rot);
   const length=k==='flare'?62:k==='spin'?58:k==='finish'?55:k==='counter'?54:50;
   const yaw=['flare','spin','dive','rise'].includes(k)?0:.59*Math.sin(14*(elapsed-.145))*phase;
   const projected=Math.atan2(Math.sin(angle),Math.cos(angle)*Math.cos(yaw))+rot*dir;
   const depth=length*Math.sin(yaw)*Math.cos(angle);
   const span=Math.sqrt(length*length-depth*depth);
   const dx=dir*Math.cos(projected),dy=Math.sin(projected);
   p.blade={x,y,tx:x+dx*span,ty:y+dy*span,angle:projected,dir,span,depth};
   if(p.cutting){
    p.ribbon.push({...p.blade,born:this.time,id:m});
    if(p.ribbon.length>1&&this.time-p.lastSpark>.028){
     p.lastSpark=this.time;this.burst(x+dx*span*.96,y+dy*span*.96,k==='counter'?'#9ffff4':'#ffd56f',2,65)
    }
   }
  }
  while(p.ribbon.length&&this.time-p.ribbon[0].born>.118)p.ribbon.shift()
 }

 constructor(sound=()=>{}){
  this.initTales();this.initChapter();this.street=new window.Street();this.sound=sound; this.time=0; this.streetTime=0; this.found=[false,false,false];
  this.won=this.clears.includes(0); this.intro=true;this.freeze=0;
  this.enter(false);
 }
 get count(){return this.found.filter(Boolean).length}
 get maxHP(){return 5+(this.count===3?1:0)+Number(this.gear.includes(0))}
 get surfaces(){return this.practice?yardRoofs:this.trial||this.arena?[]:this.shop?benches:balconies}
 get rings(){return this.practice?yardRings:this.trial?[]:this.shop?shopRings:streetRings}
 get floor(){return this.shop?SHOP:STREET}
 get atStreet(){
  const p=this.p;
  return !(this.shop||this.arena||this.practice||this.trial||p.cast||p.swing||p.zip)&&p.on&&p.y===this.floor
 }
 get atDoor(){return this.atStreet&&this.p.x<336}
 get atMarket(){
  const seller=this.street.people[13];
  return this.atStreet&&Math.abs(seller.x-this.p.x)<100&&seller.alpha>=.98&&!seller.entering&&!seller.reaction
 }
 enter(shop){
  this.arena=this.story=this.trial=null;this.seals=[0];this.spectral=this.ghost=0;this.freeze=0;this.shop=shop; this.boss=null; this.mode='play';this.ambience=0;this.effects=[];this.waves=[];this.impulses=[];
  this.p={takeoff:this.floor,x:shop?320:this.intro?533:362,y:this.floor,dx:0,dy:0,face:shop?1:-1,on:true,
   grace:.11,buffer:0,skip:0,swing:null,attack:0,cool:0,combo:0,chain:0,charge:0,riposte:0,ribbon:[],lastSpark:-1,inv:0,hurt:0,walk:0,
   hp:this.maxHP,oil:1,lit:false,raise:0,echo:0,lock:0};
  Object.assign(this.p,{turn:this.p.face,gait:0,pace:0,sprint:0,stepLength:56,load:0,strike:0,stagger:0,brace:0,lean:0,air:0,land:0,
   reveal:0,wall:0,kick:0,mantle:null,ground:null,queue:0,grip:0,cast:null,spin:0,arc:0,airJumps:1,dashes:1,dash:0,dashWait:0,
   wallRun:0,block:0,parryWait:0,idle:0,idleKind:'',idleWeight:0,coil:0,glide:false,streak:0,embers:2,nova:0});
  this.p.joints={hips:0,feet:0,grasp:0,lamp:0,silk:0,glide:0,wall:0,dash:0,
   recoil:0,fall:0,lower:0,rest:0,beat:0};
  this.lights=balconies.map(()=>0);this.wickLight=[0,0,0];this.trail=Array(31).fill(0);
  this.zoom=1;
  Object.assign(this.p,{roll:0,rollSide:1,recover:0,exert:0,mud:0,climbing:0,launch:0,feetWet:0});
  Object.assign(this.p.joints,{brake:0,twist:0,reach:0,pump:0,drag:0,bend:0,roll:0,push:0,slope:0,look:0,heave:0,stretch:0});
  this.camX=0;this.camY=shop?0:192;this.shake=0;this.flare=0;this.note='';this.noteTime=0;
  this.fade=this.intro?0:.48;
  if(shop){
   this.boss={left:6,i:0,turn:0,phase:'intro',t:0,limit:2,hit:0,glint:0,parry:false,
     hands:[{x:825,y:356},{x:1180,y:259}],mark:0,ax:0,ay:0,bowl:null};
   this.sound('gate');
  }
 }
 resetYard(){
  this.practice=true;this.intro=false;this.enter(false);this.hits=0;
  this.speed??=1;
  this.targets=[{x:558,y:827},{x:1040,y:789},{x:1392,y:634}];
  Object.assign(this.p,{x:417,face:1,turn:1,embers:5});
  this.say('Practice courtyard    ·    All techniques available here',2.4)
 }
 dodge(){
  const p=this.p;
  if(!p.dash||!this.has(5)||p.dash<.057||p.inv)return false;
  p.inv=.41;p.riposte=.76;this.gain();this.sound('parry');
  this.burst(p.x,p.y-49,'#acffff',17);this.say('Perfect dodge   ·   Strike back',.76);return true
 }
 say(str,span=1.7){this.note=str;this.noteTime=span}
 burst(x,y,color,n=12,s=210){
  for(let i=0;i<n;i++){
   const a=Math.random()*Math.PI*2,v=(.3+Math.random())*s,life=.26+Math.random()*.48;
   this.effects.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)-45,life,full:life,color});
  }
 }
 footSound(land=false){
  const p=this.p;
  return p.ground?'wood':!this.shop&&this.street.damp>.25?'splash':land?'land':'step'
 }
 impact(x,y,power,kind,roof=null){
  this.impulses.push({x,y,power,kind,roof,t:0});
  const s=this.street;
  if(!this.shop&&!this.arena&&!this.trial&&s){
   for(const l of s.leaves){
    const d=Math.hypot(l.x-x,l.y-y);
    if(d>155*power||kind==='hook')continue;
    const kick=(1-d/(155*power))*power;
    l.ground=false;l.dx+=Math.sign(l.x-x)*kick*231;l.dy-=kick*192
   }
   if(kind!=='hook'&&power>.82){
    for(const a of s.birds)if(a.kind==='pigeon'&&Math.hypot(a.x-x,a.y-y)<245*power){
     a.flight=3.2;a.flee=Math.sign(a.x-x)||1
    }
    for(const a of s.animals)if(Math.hypot(a.x-x,a.y-y)<196*power){
     a.panic=.82;a.wait=1.8;a.target=clamp(a.x+Math.sign(a.x-x||1)*237,145,1735)
    }
   }
  }
  if(this.impulses.length>14)this.impulses.shift()
 }
 contact(x,y,kind='blade'){
  const p=this.p;
  const force=kind==='parry'?1.28:kind==='bounce'?1.05:
    ({flare:1.55,finish:1.35,counter:1.16,run:.93,sweep:.82,dive:1.12,spin:1.08})[p.motion?.kind]||.7;
  p.strike=Math.max(p.strike,force);p.stagger=force*.58;
  this.impact(x,y,force,kind);
  this.freeze=Math.max(this.freeze,kind==='bounce'?.034:.012+force*.034);
  this.shake=Math.max(this.shake,force*2.6);
  if(force>=1.15)this.sound('thud');
  return force
 }
 damage(source){
  const p=this.p;if(p.inv>0||this.mode!=='play'||this.dodge()||p.dash)return;
  p.cast=p.release=p.zip=p.request=null;p.chainGrip=0;p.spin=p.roll=p.dash=p.block=0;p.hp--;p.attack=p.chain=p.charge=p.riposte=p.queue=0;p.cutting=p.guarding=false;p.hurt=.23;p.inv=1.35;p.swing=null;p.mantle=null;p.dx=p.x<source?-340:340;p.dy=-308;p.on=false;
  p.stagger=1.45;
  this.sound('hurt');this.shake=8;this.flare=.22;this.burst(p.x,p.y-43,'#ff6743');
  if(!p.hp){this.mode='lost';this.sound('lost')}
 }
 // This gates only traversal. Encounter-specific rope interactions read
 // the original buttons directly, including the bowl and ground knots.
 get canGrapple(){
  const p=this.p;
  return !p.on&&!p.hurt&&!p.mantle&&!p.zip&&!this.trial&&this.boss?.phase!=='bowl'&&p.takeoff-p.y>=65
 }
 // The 580-unit line starts at the outstretched hand, 34 units beyond
 // the shoulder. Both the cursor and the cast use this same query.
 ringTarget(axis=0,aim=null){
  const p=this.p;
  if(!this.canGrapple)return null;
  const direction=axis||(!p.on&&Math.abs(p.dx)>75?Math.sign(p.dx):0);
  const cone=direction*Math.PI/4;
  let best=null;
  for(const [x,y] of this.rings){
   const dx=x-p.x,up=p.y-96-y,len=Math.hypot(dx,up);
   // High transfers may be nearly level with the next ring. Keep it
   // above the hips and in front, even if it is now below the shoulder.
   const chaining=p.lastHook!=null&&direction*dx>0&&p.lastHook!==x;
   if(up<(chaining?-21:16)||len-34>580||Math.hypot(dx,up+38)<129||p.swing?.x===x)continue;
   const error=aim?Math.hypot(aim.x-x,aim.y-y):Infinity;
   const pointed=error<43;
   const reverse=axis&&axis===-p.depart&&axis*dx>8;
   if(x===p.lastHook&&!p.on&&!reverse){
    if(pointed?axis*p.depart>0:(p.rehook>0||direction*p.depart>=0))continue
   }
   const offset=Math.abs(Math.atan2(dx,up)-cone);
   if(!pointed&&offset>55*Math.PI/180)continue;
   const cost=pointed?error-1000:len+offset*96+Math.min(error,300)*.13;
   if(!best||cost<best.cost)best={x,y,len,cost}
  }
  return best
 }
 ropeInput(dt,keys,down,axis){
  const p=this.p;
  p.rehook=Math.max(0,(p.rehook||0)-dt);
  if(p.on||p.hurt||this.boss?.phase==='bowl'||this.trial){
   if(p.on){
    p.lastHook=null;p.rehook=0;p.depart=0;
    if(down.rope&&!this.arena&&!this.trial&&this.boss?.phase!=='bowl')
     this.say('Jump first, then cast toward a glowing ring.',.88)
   }
   p.request=p.cast=p.zip=p.focus=null;p.chainGrip=0;return
  }
  // Latching on the descent must meet the same height and range checks
  // as the initial throw. A missed throw winds back to the belt.
  if(p.cast&&(!this.canGrapple||Math.hypot(p.x-p.cast.x,p.y-96-p.cast.y)>614)){
   p.cast=p.request=null;p.chainGrip=0
  }
  if(!keys.rope){
   p.chainGrip=0;
   if(p.release)p.release.ahead=null
  }
  if(p.release?.ahead&&!p.cast&&axis!==p.depart)p.release.ahead=null;
  if(p.chainGrip&&keys.rope&&(p.chainGrip-=dt)<=0){
   p.chainGrip=0;
   if(axis===p.depart)p.request={left:.15,auto:true}
  }
  if(down.rope&&!p.swing&&!p.cast&&!p.zip){
   p.request={left:.15,aim:down.point||this.aim,auto:false};p.chainGrip=0
  }
  if(p.request){
   const request=p.request,target=this.ringTarget(axis,request.aim);
   if(request.auto&&(!keys.rope||axis!==p.depart))p.request=null;
   else if(target){
    const {x,y,len}=target;
    const duration=p.lastHook!=null&&!p.on?clamp((len-120)/1350,.054,.145):.128+len/7400;
    p.cast={x,y,t:0,duration,auto:request.auto,dir:axis||Math.sign(x-p.x)||p.face};
    p.request=null;p.face=p.cast.dir;this.sound('hook')
   }else if((request.left-=dt)<=0){
    p.request=null;if(!request.auto)this.say('Move closer or jump toward a glowing ring.',.84)
   }
  }
  p.focus=p.cast?.x??this.ringTarget(axis,p.swing?null:this.pointer)?.x;
 }
 zipStep(dt){
  const p=this.p,z=p.zip;
  // Match entry and exit velocities while the hand passes the pivot.
  const u=Math.min(1,(z.t+=dt)/z.duration),v=1-u;
  const at=(start,end,a,b)=>start+(end-start)*smooth(u)+u*v*(v*a-u*b)*z.duration;
  const x=at(z.sx,z.x+z.dir*16,z.vx,z.dir*450),y=at(z.sy,z.y+74,z.vy,-415);
  p.dx=(x-p.x)/dt;p.dy=(y-p.y)/dt;p.x=x;p.y=y;p.on=false;p.ground=null;
  if(u>=1){
   p.dx=z.dir*450;p.dy=-415;p.lock=.14;p.lastHook=z.x;p.depart=z.dir;p.rehook=.45;
   p.zip=null;p.release={x:z.x,y:z.y,t:0,angle:0}
  }
 }
 gain(){this.p.embers=Math.min(5,this.p.embers+1)}
 spin(duration,dir){
  const p=this.p;p.spin=p.duration=duration;p.arc=dir;p.roll=0
 }
 rebound(x,y){
  const p=this.p;
  if(!p.cutting||p.struck||p.stroke.kind!=='dive'||p.on||p.swing||p.dy<0||
     Math.abs(p.x-x)>65||p.y>y+46||p.y<y-53)return false;
  p.struck=true;p.dy=-906;p.dashes=1;p.airJumps=1;p.lock=.19;
  p.attack=p.cool=p.chain=p.buffer=0;p.cutting=p.guarding=false;p.blade=p.motion=null;
  this.gain();p.streak++;this.spin(.29,p.face);this.contact(x,y,'bounce');this.sound('parry');this.burst(x,y,'#ffdc78',22);
  if(!this.arena)this.say('Ember rebound   × '+p.streak,.66);
  return true
 }
 ropeStep(dt,keys,down,axis){
  const p=this.p;
  this.ropeInput(dt,keys,down,axis);
  if(p.zip){this.zipStep(dt);return}
  if(p.cast&&!keys.rope){
   if(p.cast.auto)p.cast=null;
   else p.cast.tap=true
  }
  if(p.cast&&(p.cast.t+=dt)>=p.cast.duration){
   const {x,y,tap,dir}=p.cast;p.cast=null;
   const distance=Math.hypot(p.x-x,p.y-58-y);
   if(tap||distance<110||p.y-y<75||Math.abs(Math.atan2(p.x-x,p.y-58-y))>=1.44){
    p.zip={x,y,dir,t:0,sx:p.x,sy:p.y,vx:p.dx,vy:p.dy,duration:clamp(distance/1010,.135,.65)};
    p.takeoff=this.floor;p.grace=p.buffer=p.spin=p.dash=p.wall=0;
    this.impact(x,y,1,'hook');this.sound('snap');
    this.burst(x,y,'#94f1db',6,78);this.zipStep(dt);return
   }
   // Integrate the pendulum at the pelvis. The grip occupies the top of
   // the body, 55–64 units closer to the ring along the same radius.
   const a=Math.atan2(p.x-x,p.y-58-y),len=Math.hypot(p.x-x,p.y-58-y);
   if(Math.abs(a)<1.44&&len>=110){
    p.roll=0;
    const tangent=p.dx*Math.cos(a)-p.dy*Math.sin(a);
    const push=(axis||Math.sign(x-p.x)||0)*Math.max(0,186-.42*Math.abs(tangent));
    // A pure projection can reverse a rising jump on a second catch.
    const forward=axis||Math.sign(p.dx);
    const carrying=p.lastHook!=null&&p.dx*forward>100;
    const speed=carrying?forward*Math.max(tangent*forward,Math.min(Math.abs(p.dx)*.90,850)):tangent+push;
    p.swing={x,y,a,len,t:0,v:speed/len,reel:0,climb:0,steps:0,
     target:Math.min(len,this.shop?251:342),assisted:true};
    this.impact(x,y,clamp(Math.abs(tangent)/565,.55,1.65),'hook');this.sound('snap');
    this.burst(x,y,'#ffc66b',8,105);p.on=false;p.glide=false;p.mantle=null;
    p.ground=null;p.takeoff=this.floor;p.grace=p.spin=p.dash=p.wall=p.buffer=0;p.lastHook=x;
    p.face=axis||Math.sign(x-p.x)||p.face
   }
  }
  const launch=down.dash&&this.has(2);
  if(p.swing&&down.dash&&!launch)this.say('Learn rope launch in Itum Bahal.',1);
  if(p.swing&&(!keys.rope||down.jump||launch)){
   const r=p.swing;
   p.release={x:r.x,y:r.y,angle:-r.a,t:0};
   p.swing=null;p.buffer=0;p.lock=.23;p.rehook=.45;
   p.depart=axis||Math.sign(p.dx)||p.face;
   if(down.jump){
    p.dy=Math.min(-470,p.dy-315);p.launch=.14;
    if(keys.rope&&axis){
     const next=this.ringTarget(axis);
     const headroom=next?p.y-next.y:999;
     // From a high release the hand can overtake the target before
     // the second throw. Cast earlier and direct lift into forward travel.
     p.chainGrip=headroom<224?.017:.095;
     if(next&&headroom<224)p.release.ahead={x:next.x,y:next.y,
      duration:p.chainGrip+clamp((next.len-120)/1350,.054,.145)};
     if(headroom<224){
      const before=p.dy;
      p.dy=Math.max(p.dy,-Math.max(48,(headroom-98)*6));
      p.dx+=axis*Math.min(140,(p.dy-before)*.28)
     }
    }
   }
   if(launch){p.dx=(axis||Math.sign(p.dx)||p.face)*948;p.dy=Math.min(-150,p.dy);p.dash=.17;this.spin(.32,Math.sign(p.dx))}
   this.sound('jump')
  }
  if(!p.swing)return;
  const r=p.swing;r.t+=dt;
  const old=r.len,climb=Number(!!keys.up)-Number(!!keys.down);
  if(climb)r.assisted=false;
  // A slanted rope may be longer than the vertical distance to the
  // floor. Keep that length at attachment instead of teleporting the hip.
  const top=Math.min(834,(this.floor-r.y-58-52)/Math.max(.06,Math.cos(r.a)));
  // Ease the first pull taut, then allow hand-over-hand length control.
  // Braking distance limits reel speed so the last step never jerks.
  const remaining=old-r.target;
  const desired=r.assisted?-Math.min(740,Math.sqrt(Math.max(0,remaining)*9800)):-climb*232;
  r.reel=approach(r.reel,desired,dt*(r.assisted?6100:2400));
  r.len=clamp(old+dt*r.reel,Math.min(old,132),top);
  if(r.assisted&&r.len<=r.target)r.len=Math.min(top,r.target);
  if(r.len===old)r.reel=0;
  const radial=(r.len-old)/dt;
  r.climb+=(climb&&Math.abs(radial)>10?1-r.climb:-r.climb)*(1-Math.exp(-dt*13));
  if(!r.assisted)r.steps+=(old-r.len)*Math.PI/36;
  const sn=Math.sin(r.a),cs=Math.cos(r.a);
  // Tangential force fades toward the apex. Gravity reverses the swing
  // continuously, without a hard stop or a velocity flip at a fixed angle.
  r.v*=Math.pow(old/r.len,.78);
  const force=axis*(Math.sign(r.v)===axis?1220:860)*cs*cs;
  const outward=Math.max(0,Math.abs(r.a)-1.02);
  const brake=Math.sign(r.a)*outward**2*135+(r.a*r.v>0?outward*r.v*11:0);
  r.v+=dt*((force-1870*sn)/r.len-.27*r.v-brake);
  r.v=clamp(r.v,-1030/r.len,1030/r.len);
  r.a+=dt*r.v;
  // Keep position and rope in agreement at the edges of the playable area.
  const bounds=this.arena?[284,1576]:[45,this.shop?1395:1815];
  const lo=Math.asin(clamp((bounds[0]-r.x)/r.len,-1,0));
  const hi=Math.asin(clamp((bounds[1]-r.x)/r.len,0,1));
  if(r.a<lo||r.a>hi){r.a=clamp(r.a,lo,hi);r.v=0}
  const sx=Math.sin(r.a),cy=Math.cos(r.a);
  r.len=Math.min(r.len,(this.floor-r.y-58-52)/Math.max(.06,cy));
  p.x=r.x+sx*r.len;p.y=r.y+cy*r.len+58;
  p.dx=r.v*r.len*cy+radial*sx;p.dy=-r.v*r.len*sx+radial*cy;
  if(axis&&axis*p.dx>80)p.face=axis;
  p.wall=0
 }
 // All secondary motion is integrated at the simulation rate, even when
 // rendering is slower. State lives with this player, never with the painter.
 followThrough(dt){
  const p=this.p,r=p.swing,j=p.joints;
  if(p.release&&(p.release.t+=dt)>.24)p.release=null;
  if(r||p.zip)p.release=null;
  const damp=(key,target,hz,damping=.87)=>{
   const v=key+'V';
   j[key]??=0;
   j[v]=(j[v]||0)+dt*(hz*hz*(target-j[key])-2*damping*hz*(j[v]||0));
   j[key]+=j[v]*dt
  };
  const along=r?clamp(r.v*r.len/795,-1,1):0;
  // The load is greatest near the bottom. Lead a pump with the ribs,
  // let the pelvis follow, then let the feet finish after the reversal.
  const sn=r?Math.sin(r.a):0;
  const effort=r?sn*.45+along*.64:0;
  damp('reach',r?1:p.cast?smooth(p.cast.t/p.cast.duration):0,28);
  damp('listen',this.story||p.speaking?.speakingUntil>this.street.clock&&p.on&&!p.dx?1:0,12);
  damp('fingers',r||p.zip?1:p.cutting||p.block ? .94 : p.dash ? .54 : p.air?0:.24+.33*p.sprint,27);
  damp('lanternGrip',p.cast||p.swing||p.zip||p.motion?.weight>.27||p.wall||p.mantle||p.dash||p.spin||p.idleWeight>.24&&!['lamp','warm'].includes(p.idleKind)?1:0,27);
  damp('pump',r?clamp(along*.8+sn*.6,-1,1):0,17,.72);
  damp('drag',r?clamp(along-sn*.72,-1,1):0,7.8,.65);
  damp('stretch',r?clamp((r.v*r.v*r.len/2200)+Math.cos(r.a)-.9,-.45,1.25):0,19,.64);
  damp('brake',clamp((p.prevV-p.dx)*.026,-1,1),19,.98);
  const turn=p.turn,twist=p.attack?Math.sin(Math.PI*clamp(p.motion.elapsed/.3,0,1)):0;
  damp('twist',clamp(turn*.8+turn*(.2*Math.cos(p.gait-.24)*p.pace-.65*twist)+p.lean*.16,-1,1),20);
  damp('shoulders',Math.cos(p.gait-.14)*p.pace*(1-p.air),32,.83);
  damp('trailing',Math.cos(p.gait-.35)*p.pace*(1-p.air),26,.81);
  damp('absorb',p.strike,33,.7);
  damp('coilBack',p.stagger,23,.68);
  damp('braceKnee',p.brace,25,.85);
  damp('push',p.launch?Math.sin(p.launch/.14*Math.PI):0,36);
  damp('bend',p.on?0:p.wall ? .5 : clamp(.49-Math.abs(p.dy)/1700,0,.5),21);
  const roof=p.ground;
  damp('slope',roof?Math.atan2(roof[4]||0,roof[1]-roof[0]):0,46);
  damp('look',roof&&p.idle>.6&&Math.min(Math.abs(p.x-roof[0]),Math.abs(roof[1]-p.x))<50?1:0,9);
  p.exert=clamp(p.exert+dt*(r||p.dash||p.attack||Math.abs(p.dx)>320 ? .14 : -.23),0,1);
  p.feetWet=p.fabric?.wet||0;
  p.mud=clamp(p.mud+dt*(p.on&&!roof&&this.street.damp>.25&&Math.abs(p.dx)>120 ? .5 : -.043),0,1);
  damp('heave',p.exert,7);

  damp('hips',effort,12,.7);
  damp('feet',effort,8,.64);
  // Let the free hand trail on the backswing and reach again before
  // loading the rope. Hand changes are timed independently of facing.
  const forward=r?along*p.face:0;
  damp('grasp',r&&!p.attack&&!p.block?Math.min(1,smooth((forward+.27)/.72)+r.climb*2+Math.max(0,1-r.t*2.5)):0,17,.96);
  damp('lamp',clamp(-p.dx*.00062-(p.dx-p.prevV)*.003+Math.sin(this.time*3)*.045,-1,1),14,.5);
  damp('silk',clamp((this.shop?0:this.arena?210*this.arena.wind:this.street.wind)*.0028-p.dx*.0026,-1,1),12,.65);
  damp('glide',p.glide?1:0,22);
  damp('wall',p.wall,25);
  damp('dash',p.dash?1:0,31);
  damp('recoil',p.hurt?1:0,29);
  damp('fall',clamp(p.dy/740,-1,1),18);
  damp('lower',p.land?Math.sin(Math.PI*p.land/.17)*p.load:0,36,.68);
  if(p.idleWeight){j.kind=p.idleKind;j.beat=p.beat}
  damp('rest',p.idleWeight,32);
 }
 updateLight(dt){
  const p=this.p;
  p.reveal=approach(p.reveal,p.lit?1:0,dt*(p.lit?1.15:1.85));
  if(this.practice){
   this.spectral=approach(this.spectral,p.lit?1:0,dt*.68);return
  }
  if(this.shop||this.arena)return;
  this.spectral=approach(this.spectral,p.lit?1:0,dt*(p.lit?(this.has(6)?.68:.40):.84));
  // Warm light stays close to the lamp. A stone is discovered from its
  // nearest edge, and remembers contact briefly while a jump resolves.
  const radius=p.lit?204*smooth(Math.min(1,this.spectral*1.75)):0;
  const expose=(x,y,old,ledge=false)=>{
   const d=Math.hypot(x-p.x,y-p.y+53);
   const strength=smooth((radius-d)/(ledge?52:79));
   const landing=ledge&&!p.on&&p.dy>180&&p.y<y&&p.y+dt*p.dy>=y-135;
   return approach(old,strength,dt*(strength>old?(landing?13:1.9):ledge?1.18:2.4))
  };
  balconies.forEach(([x,r,y,ghost],i)=>{
   if(ghost)this.lights[i]=expose(clamp(p.x,x,r),y,this.lights[i],true)
  });
  wicks.forEach(([x,y],i)=>this.wickLight[i]=expose(x,y,this.wickLight[i]));
  this.trail.forEach((v,i)=>this.trail[i]=expose(315+i*42,865,v))
 }
 // A stopping step is a pair of world-space footfalls. The contact
 // shoe bears the weight first and the other steps past it. Never blend
 // the two soles through one another into an arbitrary idle stance.
 footfalls(dt,axis,oldX){
  const p=this.p,dir=p.face;
  const moving=axis||!p.on||p.dash||p.roll||p.hurt||p.mantle||p.attack||p.block||p.charge||p.air>.13;
  if(moving)p.stop=null;
  else if(!p.stop&&Math.abs(p.prevV)>35&&Math.abs(p.turn)>.92){
   const v=Math.abs(p.prevV),ticks=Math.ceil(v/(3550*dt));
   const distance=(ticks-1)*dt*(v-.5*3550*dt*ticks);
   const end=oldX+Math.sign(p.prevV)*distance;
   const feet=[0,1].map(i=>{
    const q=(p.gait/(Math.PI*2)+i*.5)%1,step=footPose(q,p.sprint,p.stepLength);
    const a=p.pace*(1-p.air);
    const x=oldX+dir*((2*i-1)*10*(1-a)+a*step.x);
    return {x,h:step.lift*a,angle:step.pitch*a,plant:step.plant}
   });
   const left=feet[0],right=feet[1];
   const plant=left.plant&&!right.plant?0:right.plant&&!left.plant?1:
    left.h+.08*Math.abs(left.x-end)<right.h+.08*Math.abs(right.x-end)?0:1;
   const anchor=feet[plant],free=feet[1-plant];
   const toward=Math.sign(end-anchor.x)||dir;
   anchor.target=end+clamp(anchor.x-end,-20,20);
   free.target=end+toward*clamp(23-Math.abs(anchor.target-end),8,16);
   p.stop={feet,plant,t:0}
  }
  if(p.stop){
   const stop=p.stop;
   stop.t=Math.min(.23,stop.t+dt);
   p.soles=stop.feet.map((s,i)=>{
    const planted=i===stop.plant;
    // For a long stride the other shoe lands first, freeing the rear
    // heel for a short recovery step. At normal stops the anchor stays.
    const lift=planted?Math.min(8,Math.abs(s.x-s.target)*.7):Math.min(9,Math.abs(s.x-s.target)*.32);
    const u=clamp(planted&&lift>.5?(stop.t-.072)/.15:stop.t/(planted?.078:.125),0,1);
    const k=smooth(u);
    return {x:s.x+(s.target-s.x)*k-p.x,h:s.h*(1-k)+lift*Math.sin(Math.PI*k),angle:s.angle*(1-k)}
   })
  }else p.soles=null;
 }
 // Distance-driven gait and independent body rotation keep the feet in phase.
 pose(dt){
  const p=this.p;
  const speed=Math.abs(p.dx),blend=(a,b,k)=>a+(b-a)*(1-Math.exp(-dt*k));
  p.turn=approach(p.turn,p.attack&&p.stroke.length-p.attack<.24?p.stroke.side:p.face,dt*(p.attack?24:13));
  p.pace=blend(p.pace,Math.min(1,speed/109),16);
  p.sprint=blend(p.sprint,smooth((speed-120)/248),16);
  p.stepLength=56+55*p.sprint;
  p.strike*=Math.exp(-dt*14);p.stagger*=Math.exp(-dt*10);
  p.brace=Math.max(0,p.brace-4.5*dt);
  p.air=blend(p.air,p.on?0:1,22);
  p.lean=blend(p.lean,clamp((p.dx-p.prevV)*.028,-1,1),14);
  p.grip=blend(p.grip,p.lit?1:0,7);
  if(p.on){
   const old=Math.floor(p.gait/Math.PI);
   if(!p.dash&&!p.roll)p.gait+=Math.min(3.6,speed/p.stepLength)*dt*Math.PI;
   if(Math.floor(p.gait/Math.PI)!==old&&speed>55){
    this.sound(this.footSound());
    if(!this.shop&&this.street.damp>.18)this.street.splash(p.x-8*p.face,p.y,5,'foot',p.dx)
   }
  }
 }
 advancePlayer(dt,keys,down){
  const p=this.p,axis=Number(!!keys.right)-Number(!!keys.left),oldX=p.x;
  p.prevV=p.dx;
  if(p.on)p.takeoff=p.y;
  if(p.on&&p.dx*axis<=0&&Math.abs(p.dx)>72)p.brace=Math.max(p.brace,Math.min(1,Math.abs(p.dx)/325));
  for(const key of ['roll','launch','climbing','nova','spin','block','parryWait','dash','dashWait','land','kick','queue','inv','hurt','cool','attack','skip','buffer','grace','raise','echo','lock'])p[key]=Math.max(0,p[key]-dt);
  if(down.lamp){
   if(p.lit){p.lit=false;this.sound('off')}
   else if(p.oil>.12){p.lit=true;p.raise=.36;this.sound('lit')}
   else this.say('Let the copper lamp refill.',1)
  }
  if(p.lit){
   if(this.trial||this.arena||this.practice)p.oil=1;
   p.oil=Math.max(0,p.oil-dt/(this.gear.includes(1)?26:16));
   if(!p.oil){p.lit=false;this.sound('off');this.say('Lamp empty  ·  Oil returns on its own.',1.45)}
  }else p.oil=Math.min(1,p.oil+dt*.27);
  this.updateLight(dt);
  if(p.on){
   p.dashes=1;p.airJumps=1;p.wallRun=this.has(4) ? .49 : .23;p.streak=0;
   const stored=p.coil;
   p.coil=keys.down&&!p.ground&&!keys.sword?Math.min(.6,p.coil+dt):Math.max(0,p.coil-dt*1.7);
   if(stored<=.4&&p.coil>.4){this.sound('wick');this.burst(p.x,p.y-5,'#ffbf51',10,103)}
  }
  if(down.jump)p.buffer=.135;
  if(down.dash&&p.wall&&this.has(3)&&!p.dashWait&&!p.hurt){
   p.dy=-1060;p.dashWait=.45;p.climbing=.23;p.lock=.19;
   this.burst(p.x,p.y-35,'#bcfff6');this.sound('hook')
  }
  if(down.dash&&!p.dashWait&&!p.hurt&&!p.swing&&!p.mantle&&(p.on||this.has(0)&&p.dashes)){
   if(!p.on)p.dashes--;
   if(!p.cutting&&p.cool<.18){p.attack=p.cool=p.charge=0}
   p.dash=.135;p.dashWait=.31;p.lock=.19;p.dx=(axis||p.face)*936;p.dy=0;
   this.burst(p.x,p.y-45,'#b3faf5',10);this.sound('hook')
  }
  this.attackInput(dt,keys,down,axis);
  if(p.mantle){
   p.stop=p.soles=null;
   const m=p.mantle;m.t+=dt;
   const u=Math.min(1,m.t/.205);
   p.x=m.x+(m.tx-m.x)*u*u*(3-2*u);
   p.y=m.y+(m.ty-m.y)*(1-(1-u)**2)-Math.sin(u*Math.PI)*11;
   if(u>=1){p.on=true;p.mantle=null;p.dy=0;p.grace=.11;p.ground=m.surface}
   return
  }
  const zipping=p.zip;
  this.ropeStep(dt,keys,down,axis);
  if(zipping||p.zip){p.stop=p.soles=null;return}
  const oldY=p.y;
  if(!p.swing){
   if(!p.hurt){
    if(axis&&!p.kick){
     p.face=axis;
     if(p.rollSide!==axis)p.roll=0
    }
    if(!p.kick&&!p.dash)p.dx=approach(p.dx,axis*(keys.walk?112:390),(p.on?3550:p.lock?420:1960)*dt)
   }
   const edge=p.x<47?-1:p.x>(this.shop?1393:1813)?1:0;
   p.wall=!p.on&&axis===edge&&!p.hurt&&!p.kick?edge:0;
   if(p.wall){
    if(p.climbing){p.dy=Math.min(-570,p.dy)}
    else if(keys.up&&p.wallRun>0){p.dy=Math.min(p.dy,-478);p.wallRun-=dt}
    else p.dy=Math.min(p.dy,118);
    p.airJumps=1;p.dashes=1;
    if(p.buffer){p.climbing=0;p.dy=-970;p.dx=-p.wall*460;p.face=-p.wall;p.wall=0;p.kick=.16;p.buffer=0;this.spin(.35,p.face);this.sound('jump')}
   }
   if(p.buffer&&p.grace&&!p.hurt){
    if(keys.down&&p.y<this.floor-2){p.skip=.2;p.dy=95}
    else {p.launch=.14;p.roll=0;p.dash=0;p.dy=p.coil>.4?-1250:-966;p.coil=0;this.sound('jump');this.burst(p.x,p.y-2,'#ffe1a1',5,76)}
    p.grace=0;p.buffer=0;p.on=false;
   }
   else if(down.jump&&this.has(0)&&!p.on&&!p.hurt&&!p.kick&&!p.wall&&p.airJumps&&!p.lock){
    p.airJumps--;p.buffer=0;p.dy=-866;p.lock=.115;
    this.spin(.36,axis||p.face);this.sound('jump');this.burst(p.x,p.y-9,'#ffdc8a',11,120)
   }
   p.glide=!!(this.has(4)&&keys.up&&p.dy>0&&!p.wall&&!p.hurt&&!p.attack&&!p.on);
   if(!keys.jump&&p.dy< -460&&!p.lock&&!p.kick)p.dy+=dt*1960;
   const gravity=keys.jump&&Math.abs(p.dy)<105&&!p.wall&&!p.on?1620:2130;
   if(!p.dash)p.dy=Math.min(p.glide?195:1180,p.dy+dt*gravity);
   p.x+=p.dx*dt;p.y+=p.dy*dt;
   let surface=this.floor,hit=null,lip=null;
   if(!p.skip&&p.dy>=0){
    this.surfaces.forEach((ledge,i)=>{
     const [l,r,y,ghost]=ledge;
     if(ghost&&this.lights[i]<.46)return;
     const at=heightAt(ledge,p.x);
     // Track a slope continuously even while descending it.
     if(p.x>=l-6&&p.x<=r+6&&((oldY<=at+1&&p.y>=at)||(p.on&&p.ground===ledge))&&at<surface){
      surface=at;hit=ledge
     }
     const side=axis>0?l:r,gap=axis*(side-p.x);
     if(!keys.down&&axis&&!p.on&&p.dy<860&&!p.hurt&&gap>=-7&&gap<26&&p.y>at+3&&p.y<at+62){
      const tx=side+axis*19;
      lip={surface:ledge,x:p.x,y:p.y,tx,ty:heightAt(ledge,tx),t:0}
     }
    })
   }
   if(lip&&!hit&&!p.cast&&p.y<this.floor-10){p.mantle=lip;p.attack=p.charge=0;p.dx=p.dy=0;return}
   p.on=!!hit||p.y>=this.floor;p.ground=hit;
   if(p.on){
    p.focus=p.request=p.cast=null;p.chainGrip=0;p.takeoff=surface;
    p.climbing=0;p.glide=false;
    if(p.dy>865&&Math.abs(p.dx)>303&&!p.hurt&&!p.attack&&!p.block&&!p.cast&&!p.spin){
     p.roll=.31;p.rollSide=Math.sign(p.dx)
    }
    if(p.dy>420){
     p.load=clamp((p.dy-270)/770,.24,1.16);
     p.land=.17;this.sound(this.footSound(true));
     this.impact(p.x,surface,p.load,'land',hit);
     if(!this.shop&&this.street.damp>.18)this.street.splash(p.x,surface,13,'foot',p.dx);
     else this.burst(p.x,surface-2,'#ffe5b6',6,75)
    }
    p.y=surface;p.dy=0;p.spin=0;p.grace=.115;p.wall=0;
    p.walk+=Math.abs(p.dx)*dt
   }
  }
  p.x=clamp(p.x,45,this.shop?1395:1815);if(p.y<(this.shop?108:-55)){p.y=this.shop?108:-55;p.dy=Math.max(0,p.dy)}
  this.footfalls(dt,axis,oldX);
  if(!this.practice&&!this.shop&&!this.arena&&!this.trial&&p.lit)wicks.forEach(([x,y],i)=>{
   if(!this.found[i]&&this.wickLight[i]>.62&&Math.hypot(x-p.x,y-p.y+40)<79){
    this.found[i]=true;this.burst(x,y,'#79ffed',35);p.oil=1;p.hp=this.maxHP;
    this.sound('wick');this.say(this.count===3?'Three wicks returned  ·  Extra health earned':'Spirit wick  '+this.count+' / 3  ·  Oil restored',2)
   }
  })
 }
 phase(name,limit){
  const b=this.boss;b.phase=name;b.t=0;b.limit=limit;
  if(name==='track'){
   b.i=b.turn++%2;b.hit=0;b.parry=false;
  }
 }
 win(){
  this.recordWin(0);this.mode='won';this.won=true;this.sound('win');this.burst(this.p.x,this.p.y-61,'#ffdc86',58,340)
 }
 encounter(dt,keys,down){
  const b=this.boss,p=this.p;b.t+=dt;b.glint=Math.max(0,b.glint-dt);
  const u=Math.min(1,b.t/b.limit),h=b.hands[b.i],other=b.hands[1-b.i],urgent=b.left<=3;
  this.ambience=approach(this.ambience,b.left<=4&&b.left>0?1:0,dt*.55);
  const hover=(hand,x,y)=>{hand.x=approach(hand.x,x,dt*490);hand.y=approach(hand.y,y+17*Math.sin(this.time*2.5+hand.x*.001),dt*430)};
  hover(other,b.i?376:1120,255);
  if(b.phase==='open'&&this.rebound(h.x,h.y-49)){
   if(b.hit<2&&b.left>1&&(p.reveal>.38||p.echo)){b.left--;b.hit++;b.glint=.15}
  }
  if(b.phase==='intro'){
   if(u===1)this.phase('track',1.2);
  }else if(b.phase==='track'){
   hover(h,clamp(p.x+Math.sin(this.time*4)*30,139,1301),293);
   if(u===1){
    b.mark=clamp(p.x,113,1327);this.sound('warn');this.phase('warn',urgent?.64:.84);
   }
  }else if(b.phase==='warn'){
   hover(h,b.mark,234-64*smooth((u-.28)/.6));
   if(b.t>=.27&&b.t-dt<.27)this.sound('warn');
   if(u===1){b.ax=h.x;b.ay=h.y;this.phase('fall',.235)}
  }else if(b.phase==='fall'){
   h.x=b.ax+(b.mark-b.ax)*u;h.y=b.ay+(SHOP-65-b.ay)*u*u;
   if(u===1){
    b.parry=Math.abs(p.x-h.x)<152&&p.y>SHOP-142&&p.guarding;
    if(b.parry){this.gain();if(this.gear.includes(2))p.hp=Math.min(this.maxHP,p.hp+1);p.inv=this.blessed[0]?1.35:.65;
     if(this.blessed[0]){this.burst(p.x,p.y-50,'#ffc361',30);p.echo=3}if(this.has(5))p.riposte=.85;this.sound('parry');p.echo=2.25;this.say('Parry  ·  The knot is exposed!',.9)}
    else {
     if(Math.abs(p.x-h.x)<112&&p.y>SHOP-136)this.damage(h.x);
     if(urgent)for(const v of [-350,350])this.waves.push({x:h.x,v,delay:.13})
    }
    h.crash=this.time;
    if(b.parry)this.contact(h.x,SHOP-68,'parry');
    this.impact(h.x,SHOP,1.56,'slam');
    this.shake=6;this.sound('slam');this.burst(h.x,SHOP-4,'#ffa55b',25);
    this.phase('open',b.parry?2.25:urgent?1.55:1.95)
   }
  }else if(b.phase==='open'){
   const dist=Math.abs(p.x-h.x);
   if(!p.struck&&p.cutting&&dist<150*p.motion.strength&&touches(p.blade,h.x,h.y)&&Math.abs(p.y-47-h.y)<113&&!p.hurt&&b.hit<2&&!b.glint){
    if(p.reveal>.38||p.echo){
     p.face=Math.sign(h.x-p.x)||p.face;p.struck=true;h.punch=this.contact(h.x,h.y-16);h.side=p.face;h.lastCut=this.time;
     this.gain();b.hit++;b.left--;b.glint=.28;this.shake=3;
     this.noteTime=0;this.sound('cut');this.burst(h.x,h.y-10,'#74ffef',26);
     if(!b.left){
      b.bowl={x:h.x,y:120};this.waves=[];p.swing=null;
      this.freeze=0;this.phase('bowl',3.3);this.sound('wick');return
     }
    }else this.say(p.lit?'Hold the light steady…':'Raise the lamp to see the knot.',.5)
   }
   if(u===1||b.hit===2&&!b.glint){b.ay=h.y;this.phase('rise',.58)}
  }else if(b.phase==='rise'){
   h.y=b.ay-(b.ay-288)*Math.sin(u*Math.PI/2);
   if(u===1)this.phase('track',urgent?.9:1.25)
  }else if(b.phase==='bowl'){
   hover(h,b.i?1090:350,226);
   b.bowl.y=115+489*u*u;
   if((down.rope||keys.rope)&&u>.035){
    this.sound('hook');this.phase('catch',.63);this.burst(b.bowl.x,b.bowl.y,'#ffe4a1',18)
   }else if(u===1){
    b.bowl=null;b.left=1;this.say('One thread rewinds. Try the catch again.',2);this.phase('track',1.45)
   }
  }else if(b.phase==='catch'){
   b.bowl.x+=(p.x-b.bowl.x)*dt*7;b.bowl.y+=(p.y-45-b.bowl.y)*dt*7;
   if(u===1)this.win()
  }
  for(const a of this.waves){
   a.delay-=dt;if(a.delay>0)continue;
   a.x+=a.v*dt;
   if(this.rebound(a.x,SHOP-30)){a.x=-200;continue}
   if(Math.abs(p.x-a.x)<31&&p.y>SHOP-42)this.damage(a.x)
  }
  this.waves=this.waves.filter(a=>a.x>20&&a.x<1420)
 }
 // Damped links measured from the vertical, in world space. Stiffness and
 // air drag change as fabric soaks through. Motion propagates from the knot.
 textiles(dt){
  const s=this.street,p=this.p,a=this.arena,t=this.time;
  const rain=this.shop?this.ambience:a?a.wet:s.wet;
  const wind=this.shop?Math.sin(t*2)*37:a?80*Math.sin(t)+210*a.wind:s.wind;
  const trail=(actor,x,y,dir,seed,amount=1,count=7,stiff=1)=>{
   const cloth=actor.fabric??={x,y,wet:0,links:Array.from({length:count},()=>({angle:-dir*.53,v:0,z:0}))};
   const vx=clamp((x-cloth.x)/dt,-950,950),vy=clamp((y-cloth.y)/dt,-950,950);
   cloth.x=x;cloth.y=y;
   const near=actor===p?0:clamp(1-Math.hypot(x-p.x,y-p.y+56)/173,0,1);
   const gust=near*(p.dx*.57+(p.cutting?485*p.face:0));
   // Use the outer roof or an umbrella as a rain shadow. A wet hem
   // takes time to dry even when the character walks under cover.
   const outdoor=!this.shop&&!a&&!this.trial;
   const roof=outdoor&&this.surfaces.some(surface=>{
    const [l,r,,ghost]=surface;
    if(ghost)return false;
    const distance=y-heightAt(surface,x);
    const crossing=x-wind*distance/935;
    return distance>48&&distance<327&&crossing>l&&crossing<r
   });
   const exposure=rain*(roof ? .12 : 1)*(1-.85*(actor.cover||0));
   cloth.wet=approach(cloth.wet,exposure,dt*(exposure>cloth.wet ? .59 : .135));
   const wet=cloth.wet;
   let wake=0;
   for(const wave of this.impulses){
    const dx=x-wave.x,d=Math.hypot(dx,y-wave.y);
    if(d<343)wake+=Math.sign(dx)*wave.power*390*Math.max(0,1-Math.abs(wave.t*840-d)/139)
   }
   const air=(wind+gust+wake-vx*1.36)*amount*(1-.42*wet);
   const fall=153+wet*132-vy*.68;
   const force=Math.min(1,(Math.abs(air)+Math.abs(vy))/460);
   const aim=Math.atan2(air-dir*(76+55*stiff),Math.max(45,fall));
   let prev=aim;
   for(let i=0;i<count;i++){
    const link=cloth.links[i],u=i/(count-1);
    const wave=Math.sin(t*(6+force*4)+seed-3.8*u);
    const offset=(1-wet*.64)*(.04+.19*force)*wave;
    const target=i?prev+offset*.56+.045*Math.sin(t*4+u*4+seed):aim+offset;
    const spring=(32-9*u)*stiff;
    const diff=target-link.angle;
    link.v+=dt*(spring*spring*diff-(1.48+wet*.4)*spring*link.v);
    link.angle+=dt*link.v;
    link.z+=dt*12*((.21+.37*force)*Math.cos(t*5+seed-4*u)-link.z);
    prev=link.angle
   }
  };
  trail(p,p.x,p.y-57,p.face,1);
  if(this.boss)for(const [i,h] of this.boss.hands.entries())trail(h,h.x,h.y,1-i*2,i);
  else if(a)trail(a,a.x,a.y,a.id===10||a.id===5?1:-1,a.id,1.4,9,.88);
  else if(this.trial){
   const tr=this.trial;
   trail(tr,tr.dancer?.x??552,771,1,4,1.4,8)
  }else if(!this.practice){
   for(const n of s.people)if(n.alpha>.025)trail(n,n.x,n.y-40,n.face,n.id,1.18,4,1.1)
  }
 }
 viewState(){
  const p=this.p;
  return {id:p,time:this.time,camX:this.camX,camY:this.camY,zoom:this.zoom,
   p:{...p,joints:{...p.joints},swing:p.swing&&{...p.swing},cast:p.cast&&{...p.cast},zip:p.zip&&{...p.zip},
    fabric:p.fabric&&{...p.fabric,links:p.fabric.links.map(l=>({...l}))},
    mantle:p.mantle&&{...p.mantle},release:p.release&&{...p.release}}}
 }
 interpolate(old,alpha){
  if(!old||old.id!==this.p||this.time===old.time||alpha>=1)return this;
  const mix=(a,b)=>a+(b-a)*alpha;
  const blend=(a,b,keys)=>{
   const result={...b};
   for(const k of keys)if(Number.isFinite(a[k])&&Number.isFinite(b[k]))result[k]=mix(a[k],b[k]);
   return result
  };
  const view=Object.create(this),prev=old.p,now=this.p;
  for(const k of ['time','camX','camY','zoom'])view[k]=mix(old[k],this[k]);
  const p=view.p=blend(prev,now,['x','y','turn','pace','sprint','stepLength','air','gait','grip','lean','reveal','idleWeight','coil','feetWet','mud']);
  p.joints=blend(prev.joints,now.joints,Object.keys(now.joints));
  if(prev.soles&&now.soles)p.soles=now.soles.map((s,i)=>blend(prev.soles[i],s,['x','h','angle']));
  if(prev.fabric&&now.fabric)p.fabric={...now.fabric,
   links:now.fabric.links.map((l,i)=>blend(prev.fabric.links[i],l,['angle','z']))};
  for(const k of ['spin','roll'])if(now[k]&&prev[k])p[k]=mix(prev[k],now[k]);
  for(const k of ['swing','cast','release','mantle','zip'])if(prev[k]&&now[k])p[k]=blend(prev[k],now[k],['t','a','v','len','steps','climb']);
  if(prev.stroke===now.stroke&&prev.motion&&now.motion&&prev.motion.kind===now.motion.kind){
   p.motion=blend(prev.motion,now.motion,['weight','elapsed']);
   p.motion.pose=now.motion.pose.map((v,i)=>mix(prev.motion.pose[i],v));
   if(prev.blade&&now.blade)p.blade=blend(prev.blade,now.blade,['x','y','angle','tx','ty','depth','span'])
  }
  return view
 }
 lens(dt){
  const p=this.p,staticRoom=this.shop||this.arena||this.trial;
  const ease=k=>1-Math.exp(-k*dt);
  const onLine=p.swing||p.cast||p.zip||p.release;
  // NPC chatter used to zoom in on passing bystanders just as Nayan
  // stopped. Reserve the close framing for actual conversations.
  const talking=this.story||this.street.speech?.until>this.street.clock&&this.street.speech.a===p.speaking;
  const near=talking&&p.on&&!p.dx&&!this.practice;
  // Keep both hooks in the screen during transfers even on the close lens.
  const target=staticRoom||onLine?1:this.closeView?(near?1.83:1.53):!this.camera?1:near?1.57:1.045;
  this.zoom+=(target-this.zoom)*ease(near?2.55:3.8);
  if(staticRoom)return;
  const margin=720*(1-1/this.zoom);
  const centre=near?(p.x+(this.story?this.street.people[18].x:p.speaking.x))*.5:p.x;
  // An exponential tracker already creates a small lead-in. During
  // travel never chase a point past the actor's stopping position.
  const focus=clamp(centre-720,-margin,420+margin);
  this.camX=clamp(this.camX+(focus-this.camX)*ease(onLine?10:8),-margin,420+margin);
  const y=clamp(p.y-438+(this.camera?clamp(p.dy*.065,-48,62):0),-197,191+303*clamp(1-1.045/this.zoom,0,1));
  this.camY+=(y-this.camY)*ease(7)
 }
 step(dt,keys={},down={}){
  if(this.mode!=='play')return;
  if(this.story||this.trial?.result){
   if(this.story){
    // Time in the market and active encounters remain paused while
    // Nayan settles facing Aju. Cloth, expression and breathing continue.
    this.time+=dt;
    const p=this.p;
    p.prevV=p.dx=0;p.charge=p.block=p.attack=p.idle=p.idleWeight=0;
    p.roll=p.dash=p.launch=p.land=0;
    this.pose(dt);this.animate(dt);this.followThrough(dt);this.textiles(dt);this.lens(dt)
   }
   if(down.use)this.useAction();
   return
  }
  if(this.freeze>0){this.freeze-=dt;if(!Object.values(down).some(Boolean))return}
  if(Object.values(down).some(Boolean)||keys.left||keys.right)this.intro=false;
  this.time+=dt;this.shake=Math.max(0,this.shake-26*dt);this.noteTime-=dt;
  this.flare=Math.max(0,this.flare-dt);this.fade=Math.max(0,this.fade-dt);
  if(down.use){
   const u=this.interaction;
   this.p.speaking=u?.kind==='chat'?u.actor:null;
   if(this.useAction())return
  }
  if(this.impulses.length)this.impulses=this.impulses.filter(v=>(v.t+=dt)<.7);
  this.advancePlayer(dt,keys,down);this.pose(dt);this.animate(dt);this.flourish(dt,keys,down);this.followThrough(dt);
  this.streetTime+=dt;
  if(this.practice)this.street.tick(this,dt);
  else if(this.shop||this.trial||this.arena){
   // Residents keep their appointments even while Nayan is inside.
   this.street.tick({streetTime:this.streetTime,away:true,sound:()=>{},p:{x:-900,y:880,dx:0,dy:0}},dt)
  }else {this.street.tick(this,dt);this.welcome(dt)}
  if(this.shop)this.encounter(dt,keys,down);
  else if(this.arena)this.arenaStep(dt,keys,down);
  else{
   if(this.trial){
    this.p.x=clamp(this.p.x,301,1559);
    this.trialStep(dt)
   }else if(!this.practice)this.spiritLight(dt);
   if(this.trial){this.camX+=(210-this.camX)*(1-Math.exp(-dt*7));this.camY+=(192-this.camY)*(1-Math.exp(-dt*6))}
  }
  this.textiles(dt);this.lens(dt);
  for(const q of this.effects){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=580*dt;q.life-=dt}
  this.effects=this.effects.filter(q=>q.life>0)
 }
}
window.Maru=Maru;Maru.footPose=footPose;Maru.balconies=balconies;Maru.wicks=wicks;Maru.heightAt=heightAt;
})();
