// All game coordinates are measured at the soles of Nayan's shoes.
(() => {
'use strict';
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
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
const shopRings=[[348,195],[1092,195]];
class Maru {
 constructor(sound=()=>{}){
  this.street=new window.Street();this.sound=sound; this.time=0; this.streetTime=0; this.found=[false,false,false];
  this.won=false; this.intro=true;this.freeze=0;
  this.enter(false);
 }
 get count(){return this.found.filter(Boolean).length}
 get maxHP(){return 5+(this.count===3?1:0)}
 get surfaces(){return this.shop?benches:balconies}
 get rings(){return this.shop?shopRings:streetRings}
 get floor(){return this.shop?SHOP:STREET}
 get atDoor(){return !this.shop&&this.p.x<336&&this.p.y>812}
 get atMarket(){return !this.shop&&this.p.x>1560&&this.p.y>810&&this.street.people[13].alpha>.5}
 enter(shop){
  this.freeze=0;this.shop=shop; this.boss=null; this.mode='play';this.ambience=0;this.effects=[];this.waves=[];
  this.p={x:shop?320:this.intro?533:362,y:this.floor,dx:0,dy:0,face:shop?1:-1,on:true,
   grace:.11,buffer:0,skip:0,swing:null,attack:0,cool:0,combo:0,inv:0,hurt:0,walk:0,
   hp:this.maxHP,oil:1,lit:false,raise:0,echo:0,lock:0};
  Object.assign(this.p,{turn:this.p.face,gait:0,pace:0,lean:0,air:0,land:0,
   reveal:0,wall:0,kick:0,mantle:null,ground:null,queue:0,grip:0});
  this.lights=balconies.map(()=>0);this.wickLight=[0,0,0];this.trail=Array(31).fill(0);
  this.camX=0;this.camY=shop?0:192;this.shake=0;this.flare=0;this.note='';this.noteTime=0;
  this.fade=this.intro?0:.48;
  if(shop){
   this.boss={left:6,i:0,turn:0,phase:'intro',t:0,limit:2,hit:0,glint:0,parry:false,
     hands:[{x:825,y:356},{x:1180,y:259}],mark:0,ax:0,ay:0,bowl:null};
   this.sound('gate');
  }
 }
 say(str,span=1.7){this.note=str;this.noteTime=span}
 burst(x,y,color,n=12,s=210){
  for(let i=0;i<n;i++){
   const a=Math.random()*Math.PI*2,v=(.3+Math.random())*s,life=.26+Math.random()*.48;
   this.effects.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)-45,life,full:life,color});
  }
 }
 damage(source){
  const p=this.p;if(p.inv>0||this.mode!=='play')return;
  p.hp--;p.hurt=.23;p.inv=1.35;p.swing=null;p.mantle=null;p.dx=p.x<source?-340:340;p.dy=-308;p.on=false;
  this.sound('hurt');this.shake=8;this.flare=.22;this.burst(p.x,p.y-43,'#ff6743');
  if(!p.hp){this.mode='lost';this.sound('lost')}
 }
 hook(axis){
  const p=this.p;
  let best=Infinity;
  for(const [x,y] of this.rings){
   const len=Math.hypot(x-p.x,p.y-50-y);
   if(y>p.y-94||len>770)continue;
   const cost=len+((x-p.x)*axis<-32?235:0);
   if(cost>=best)continue;
   best=cost;
   p.swing={x,y,len,a:Math.atan2(p.x-x,p.y-50-y),v:(axis||Math.sign(x-p.x)||p.face)*1.04};
  }
  if(p.swing){this.sound('hook');this.burst(p.swing.x,p.swing.y,'#ffc66b',8,105);p.on=false;p.grace=0}
  else this.say('Move below a gold ring to throw the rope.');
 }
 updateLight(dt){
  const p=this.p;
  p.reveal=approach(p.reveal,p.lit?1:0,dt*(p.lit?1.15:1.85));
  if(this.shop)return;
  const radius=735*p.reveal;
  const expose=(x,y,old)=>{
   const strength=clamp((radius-Math.hypot(x-p.x,y-p.y+53))/175,0,1);
   return approach(old,strength,dt*(strength>old?2:1.3))
  };
  balconies.forEach(([x,r,y,ghost],i)=>{
   if(ghost)this.lights[i]=expose((x+r)*.5,y,this.lights[i])
  });
  wicks.forEach(([x,y],i)=>this.wickLight[i]=expose(x,y,this.wickLight[i]));
  this.trail.forEach((v,i)=>this.trail[i]=expose(315+i*42,865,v))
 }
 // Distance-driven gait and independent body rotation keep the feet in phase.
 pose(dt){
  const p=this.p;
  const speed=Math.abs(p.dx),blend=(a,b,k)=>a+(b-a)*(1-Math.exp(-dt*k));
  p.turn=approach(p.turn,p.face,dt*(p.attack?19:12.5));
  p.pace=blend(p.pace,Math.min(1,speed/350),17);
  p.air=blend(p.air,p.on?0:1,22);
  p.lean=blend(p.lean,clamp((p.dx-p.prevV)*.038,-1,1),13);
  p.grip=blend(p.grip,p.lit?1:0,7);
  if(p.on){
   const old=Math.floor(p.gait/Math.PI);
   p.gait+=speed*dt*Math.PI/(39+29*p.pace);
   if(Math.floor(p.gait/Math.PI)!==old&&speed>55){
    this.sound('step');
    if(!this.shop&&this.street.damp>.18)this.street.splash(p.x-8*p.face,p.y,5,'foot')
   }
  }
 }
 advancePlayer(dt,keys,down){
  const p=this.p,axis=Number(!!keys.right)-Number(!!keys.left);
  p.prevV=p.dx;
  for(const key of ['land','kick','queue','inv','hurt','cool','attack','skip','buffer','grace','raise','echo','lock'])p[key]=Math.max(0,p[key]-dt);
  if(down.lamp){
   if(p.lit){p.lit=false;this.sound('off')}
   else if(p.oil>.12){p.lit=true;p.raise=.36;this.sound('lit')}
   else this.say('Let the copper lamp refill.',1)
  }
  if(p.lit){
   p.oil=Math.max(0,p.oil-dt/16);
   if(!p.oil){p.lit=false;this.sound('off');this.say('Lamp empty  ·  Oil returns on its own.',1.45)}
  }else p.oil=Math.min(1,p.oil+dt*.27);
  this.updateLight(dt);
  if(down.jump)p.buffer=.135;
  if(down.sword)p.queue=.14;
  if(p.mantle){
   const m=p.mantle;m.t+=dt;
   const u=Math.min(1,m.t/.205);
   p.x=m.x+(m.tx-m.x)*u*u*(3-2*u);
   p.y=m.y+(m.ty-m.y)*(1-(1-u)**2)-Math.sin(u*Math.PI)*11;
   if(u>=1){p.on=true;p.mantle=null;p.dy=0;p.grace=.11;p.ground=m.surface}
   return
  }
  if((p.queue||keys.sword)&&!p.cool&&!p.hurt){
   p.queue=0;
   p.attack=.29;p.struck=false;p.cool=.425;p.combo=1-p.combo;p.raise=0;
   this.sound('blade');
  }
  if(down.rope&&!p.swing&&this.boss?.phase!=='bowl'&&!p.hurt)this.hook(axis);
  if(p.swing&&(!keys.rope||down.jump)){
   p.swing=null;p.dy=Math.min(p.dy,-440);p.dx=clamp(p.dx*1.13,-720,720);
   p.buffer=0;p.lock=.18;this.sound('jump')
  }
  const oldY=p.y;
  if(p.swing){
   const r=p.swing;
   r.len=approach(r.len,Math.min(r.len,this.shop?232:245),dt*384);
   r.v+=(-1860/r.len*Math.sin(r.a)+axis*4.7-r.v*.24)*dt;
   r.v=clamp(r.v,-3.4,3.4);r.a+=r.v*dt;
   if(Math.abs(r.a)>1.23){r.a=Math.sign(r.a)*1.23;r.v*=-.37}
   p.x=r.x+Math.sin(r.a)*r.len;p.y=r.y+Math.cos(r.a)*r.len+50;
   p.dx=r.v*r.len*Math.cos(r.a);p.dy=-r.v*r.len*Math.sin(r.a);
   p.face=axis||Math.sign(p.dx)||p.face;p.wall=0;
  }else{
   if(!p.hurt){
    if(axis&&!p.kick)p.face=axis;
    if(!p.kick)p.dx=approach(p.dx,axis*(keys.walk?178:390),(p.on?3550:p.lock?420:1960)*dt)
   }
   const edge=p.x<47?-1:p.x>(this.shop?1393:1813)?1:0;
   p.wall=!p.on&&p.dy>0&&axis===edge&&!p.hurt?edge:0;
   if(p.wall){
    p.dy=Math.min(p.dy,118);
    if(p.buffer){p.dy=-970;p.dx=-p.wall*460;p.face=-p.wall;p.wall=0;p.kick=.16;p.buffer=0;this.sound('jump')}
   }
   if(p.buffer&&p.grace&&!p.hurt){
    if(keys.down&&p.y<this.floor-2){p.skip=.2;p.dy=95}
    else {p.dy=-966;this.sound('jump');this.burst(p.x,p.y-2,'#ffe1a1',5,76)}
    p.grace=0;p.buffer=0;p.on=false;
   }
   if(!keys.jump&&p.dy< -460&&!p.lock&&!p.kick)p.dy+=dt*1960;
   p.dy=Math.min(1180,p.dy+dt*2130);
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
   if(lip&&!hit&&p.y<this.floor-10){p.mantle=lip;p.dx=p.dy=0;return}
   p.on=!!hit||p.y>=this.floor;p.ground=hit;
   if(p.on){
    if(p.dy>420){
     p.land=.17;this.sound('land');
     if(!this.shop&&this.street.damp>.18)this.street.splash(p.x,surface,13,'foot');
     else this.burst(p.x,surface-2,'#ffe5b6',6,75)
    }
    p.y=surface;p.dy=0;p.grace=.115;p.wall=0;
    p.walk+=Math.abs(p.dx)*dt
   }
  }
  p.x=clamp(p.x,45,this.shop?1395:1815);if(p.y<(this.shop?108:-55)){p.y=this.shop?108:-55;p.dy=Math.max(0,p.dy)}
  if(!this.shop&&p.lit)wicks.forEach(([x,y],i)=>{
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
  this.mode='won';this.won=true;this.sound('win');this.burst(this.p.x,this.p.y-61,'#ffdc86',58,340)
 }
 encounter(dt,keys,down){
  const b=this.boss,p=this.p;b.t+=dt;b.glint=Math.max(0,b.glint-dt);
  const u=Math.min(1,b.t/b.limit),h=b.hands[b.i],other=b.hands[1-b.i],urgent=b.left<=3;
  this.ambience=approach(this.ambience,b.left<=4&&b.left>0?1:0,dt*.55);
  const hover=(hand,x,y)=>{hand.x=approach(hand.x,x,dt*490);hand.y=approach(hand.y,y+17*Math.sin(this.time*2.5+hand.x*.001),dt*430)};
  hover(other,b.i?376:1120,255);
  if(b.phase==='intro'){
   if(u===1)this.phase('track',1.2);
  }else if(b.phase==='track'){
   hover(h,clamp(p.x+Math.sin(this.time*4)*30,139,1301),293);
   if(u===1){
    b.mark=clamp(p.x,113,1327);this.sound('warn');this.phase('warn',urgent?.64:.84);
   }
  }else if(b.phase==='warn'){
   hover(h,b.mark,217);
   if(b.t>=.27&&b.t-dt<.27)this.sound('warn');
   if(u===1){b.ax=h.x;b.ay=h.y;this.phase('fall',.235)}
  }else if(b.phase==='fall'){
   h.x=b.ax+(b.mark-b.ax)*u;h.y=b.ay+(SHOP-65-b.ay)*u*u;
   if(u===1){
    b.parry=Math.abs(p.x-h.x)<152&&p.y>SHOP-142&&p.attack>.095;
    if(b.parry){p.inv=.65;this.sound('parry');p.echo=2.25;this.say('Parry  ·  The knot is exposed!',.9)}
    else {
     if(Math.abs(p.x-h.x)<112&&p.y>SHOP-136)this.damage(h.x);
     if(urgent)for(const v of [-350,350])this.waves.push({x:h.x,v,delay:.13})
    }
    this.shake=6;this.sound('slam');this.burst(h.x,SHOP-4,'#ffa55b',25);
    this.phase('open',b.parry?2.25:urgent?1.55:1.95)
   }
  }else if(b.phase==='open'){
   const dist=Math.abs(p.x-h.x);
   if(!p.struck&&p.attack>.045&&p.attack<.244&&dist<150&&Math.abs(p.y-47-h.y)<113&&!p.hurt&&b.hit<2&&!b.glint){
    if(p.reveal>.38||p.echo){
     p.face=Math.sign(h.x-p.x)||p.face;p.struck=true;this.freeze=.054;
     b.hit++;b.left--;b.glint=.28;this.shake=3;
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
   if(Math.abs(p.x-a.x)<31&&p.y>SHOP-42)this.damage(a.x)
  }
  this.waves=this.waves.filter(a=>a.x>20&&a.x<1420)
 }
 step(dt,keys={},down={}){
  if(this.mode!=='play')return;
  if(this.freeze>0){this.freeze-=dt;if(!Object.values(down).some(Boolean))return}
  if(Object.values(down).some(Boolean)||keys.left||keys.right)this.intro=false;
  this.time+=dt;this.shake=Math.max(0,this.shake-26*dt);this.noteTime-=dt;
  this.flare=Math.max(0,this.flare-dt);this.fade=Math.max(0,this.fade-dt);
  if(down.use&&this.atDoor){this.enter(true);return}
  if(down.use&&this.atMarket)this.say('“Two taps, then a crash. Check the copper shop.”',3);
  this.advancePlayer(dt,keys,down);this.pose(dt);
  if(this.shop)this.encounter(dt,keys,down);
  else{
   this.streetTime+=dt;this.street.tick(this,dt);
   this.camX+= (clamp(this.p.x-720,0,420)-this.camX)*(1-Math.exp(-dt*6));
   this.camY+= (clamp(this.p.y-430,-197,192)-this.camY)*(1-Math.exp(-dt*5));
  }
  for(const q of this.effects){q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=580*dt;q.life-=dt}
  this.effects=this.effects.filter(q=>q.life>0)
 }
}
window.Maru=Maru;Maru.balconies=balconies;Maru.wicks=wicks;Maru.heightAt=heightAt;
})();
