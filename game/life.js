// Street clock, market routines and weather. The workshop has a separate sky.
(() => {
'use strict';
const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=(x)=>clamp(x)**2*(3-2*clamp(x));
const tau=Math.PI*2;
const sky=['Clear','Cloud','Wind','Rain','Storm','Mist'];
const fronts=[[0,0,.26,0],[.58,0,.36,0],[.38,0,1,0],[.79,.73,.65,.08],[1,1,1.35,.14],[.23,0,.16,.88]];
const times=['Dawn','Day','Dusk','Night'];
const routes=[
 // X, depth, role, destination, alternate destination, costume
 [476,792,'shop',403,1290,0],[616,780,'talk',620,1084,1],[677,780,'talk',681,1145,2],
 [1084,762,'pray',999,737,3],[1240,795,'shop',1420,418,4],
 [828,811,'dance',833,926,5],[897,811,'dance',901,991,6],
 [1384,847,'run',413,1410,7],[419,824,'walk',1215,380,8],
 [427,884,'walk',1362,436,9],[757,765,'pray',785,1101,10],
 [1135,814,'shop',1327,488,11],[201,884,'smith',201,201,12],[1651,884,'seller',1651,1651,13],
 [1276,837,'run',423,1288,14],[547,761,'walk',1177,525,15],
 [975,854,'water',539,1350,16],[1180,849,'water',552,1378,17],
 [651,884,'elder',651,651,18]
];
// Ground coordinates already contain the projection into the street camera.
// Pairs describe the depth of each stop, from the shrine to the front paving.
const lanes=[
 [829,778],[781,835],[781,835],[760,796],[829,884],[812,777],[812,777],
 [818,860],[852,815],[884,827],[760,793],[817,858],[884,884],[884,884],
 [846,791],[774,804],[844,785],[828,864],[884,884]
];
function scaleAt(a){
 const front=a.child?.84:a.id===18?1.34:1.39+(a.id%4-1.5)*.037;
 return front*lerp(.35,1,clamp((a.y-757)/127))
}
class Street {
 constructor(){
  this.timeChoice=-1;this.skyChoice=-1;this.hour=15;this.light=1;this.dawn=0;this.sunset=0;
  this.cloud=.08;this.wet=0;this.fog=0;this.wind=42;this.drift=0;this.damp=.06;
  this.weather=0;this.day=1;this.gust=0;this.clock=0;this.storm=0;this.flash=0;
  this.people=routes.map(([x,y,role,a,b,id])=>({x,y,role,a,b,id,target:a,face:a<x?-1:1,
   child:role==='run',calm:0,reaction:null,
   vy:0,walkY:y,entering:false,indoors:false,threshold:false,speakingUntil:0,wait:role==='talk'?7:role==='dance'?8:role==='pray'?6:role==='shop'?4:id%3*.4,alpha:1,action:role,stride:id,v:0,raincoat:0,cover:0}));
  this.animals=['dog','cat','rat','dog','cat','rat'].map((kind,i)=>({kind,x:[697,1126,394,1316,369,1422][i],
   y:[863,874,878,840,874,871][i],v:0,target:380+174*i,face:i%2?1:-1,alpha:kind==='rat'?0:1,phase:0,wait:1+i*.55,panic:0}));
  this.birds=Array.from({length:28},(_,i)=>({i,kind:i<7?'pigeon':i<14?'swallow':i<18?'kite':'bat',
    x:i<7?443+i*122:(i*401)%1840,y:i<7?844+i%3*8:152+(i*67)%301,
    perch:i<7?443+i*122:0,flight:0,alpha:i<18?1:0,phase:i,v:(i%3?1:-1)*(70+i%7*12)}));
  this.drops=[];this.spray=[];this.leaves=[];this.pending=0;
  this.ripple=[];this.seed=6677;this.porch=0;
  this.walls=[];this.splashCount={};this.initializeCommunity();
  for(const a of this.people)a.scale=scaleAt(a)
 }
 random(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 get period(){return this.hour<5||this.hour>=20?3:this.hour<8?0:this.hour<17?1:2}
 get title(){return times[this.period]+'  ·  '+sky[this.weather]}
 get night(){return 1-this.light}
 updateSky(t,dt){
  this.clock=t;
  const h=this.hour=this.timeChoice<0?(15+this.offset+t/(this.fast?5:120))%24:[6.4,12,18.6,0][this.timeChoice];
  this.day=1+Math.floor((15+this.offset+t/(this.fast?5:120))/24);
  const seq=[0,2,1,3,4,5,0,1,2,3,5];
  const j=this.weather=this.skyChoice<0?seq[Math.floor(t/(this.fast?15:165))%seq.length]:this.skyChoice;
  let [cloud,wet,wind,fog]=fronts[j];
  const k=1-Math.exp(-dt*(this.fast||this.skyChoice>=0?1.35:.098));
  const sun=1-Math.exp(-dt*1.35);
  this.light=lerp(this.light,ease((h-4.8)/3.25)*ease((20.4-h)/3.6),sun);
  this.sunset=lerp(this.sunset,ease(1-Math.abs(h-18.3)/2.4),sun);
  this.dawn=lerp(this.dawn,ease(1-Math.abs(h-6.5)/2.3),sun);
  this.cloud=lerp(this.cloud,cloud,k);this.wet=lerp(this.wet,wet,k);
  this.storm=lerp(this.storm,+(j===4),k);this.fog=lerp(this.fog,fog,k);
  this.damp=lerp(this.damp,wet,dt*(wet>this.damp?.79:.071));
  this.gust=wind*(1+.31*Math.sin(t*1.65)+.15*Math.sin(t*3.82));
  this.wind=lerp(this.wind,this.gust*230*Math.tanh(3*Math.sin(.123*t+1.1)),dt*4);
  this.drift+=this.wind*dt;
  this.flash=this.storm*ease(1-Math.abs(t%7.8-1.1)/.48);
 }
 // Civilians have no damage, targeting or reward path. A swing is a noise
 // event. Only goods in front of the arc can be dislodged.
 startle(g){
  const p=g.p;
  if(!p.cutting||p.stroke.heard||p.motion.elapsed<.105)return;
  p.stroke.heard=true;
  const reach=146*p.motion.strength;
  // Foreground goods take precedence over distant shoppers. One mishap
  // per swing keeps individual reactions legible even in a crowded market.
  const weight=a=>a.role==='seller'?3:a.id===9?2:0;
  let spilled=false;
  for(const a of [...this.people].sort((a,b)=>weight(b)-weight(a))){
   if(a.alpha<.65||a.entering||a.indoors||a.y<831||a.reaction||a.calm>0||a.job&&a.job.type!=='chore'||a.homeTime)continue;
   const cart=a.role==='seller',basket=a.id===9||a.role==='shop'&&a.cover<.1;
   const x=cart?1584:a.x+(basket?18*a.face:0);
   const dx=x-p.x,dy=a.y-p.y+34;
   if(Math.abs(dy)>102||Math.hypot(dx,dy*.7)>reach+(a.child?60:cart?46:17))continue;
   const dir=Math.sign(a.x-p.x)||p.motion.dir;
   const spill=p.motion.kind!=='dive'&&!spilled&&(cart||basket)&&dx*p.motion.dir>=-27&&Math.abs(dy)<71&&Math.abs(dx)<reach+(cart?42:0);
   if(a.role==='elder')continue;
   if(a.job?.type==='chore'){a.resumeJob=a.job;a.job=null}
   a.memory.scared++;a.emotion='surprised';a.moodUntil=this.clock+2;
   if(!spilled&&!a.child&&(a.carry||a.vessel)&&Math.abs(dx)<reach&&dx*p.motion.dir>=-38){
    this.drop(g,a,a.carry?'lantern':a.vessel,true);spilled=true;continue
   }
   const fixed=a.role==='smith'||cart;
   const edge=a.y<870;
   const dest=clamp(a.x+dir*(a.child?173:fixed?0:48),edge?395:183,edge?1390:1683);
   const r=a.reaction={time:0,origin:a.x,dir,dest,cart,spill,goods:[],collected:0,
    state:'flinch',duck:0,scare:0,stage:0};
   if(spill){
    this.spill(g,a,r,x,true);spilled=true;
   }else if((!this.speech||this.speech.until<this.clock)&&!a.child){
    this.speech={a,until:this.clock+1.33,text:a.role==='smith'?'Careful with that blade!':'Watch where you swing!'}
   }
  }
 }
 spill(g,a,r,x,player){
    const {cart,dir}=r;
    const count=cart?5:4;
    const ground=Math.min(884,a.y+12);
    for(let i=0;i<count;i++){
     const dx=cart?-40-i*54:(i-1.35)*69+dir*24;
     r.goods.push({x,y:a.y-40,ground,vx:dx,vy:-98-this.random()*89,landed:0,index:i})
    }
    g.sound('spill');
    this.incident(g,a,r,cart?'flowers':'fruit',player)
 }
 react(a,dt,g){
  const r=a.reaction;
  r.time+=dt;r.stage+=dt;
  if(r.kind&&r.kind!=='fruit'&&r.kind!=='flowers'){this.cleanup(g,a,r,dt);return}
  const move=(dest,speed)=>{
   const delta=dest-a.x;
   a.v=clamp(delta*9,-speed,speed);
   a.x+=a.v*dt;if(Math.abs(a.v)>6)a.face=Math.sign(a.v);
   a.stride+=Math.abs(a.v)*dt/(a.scale*(speed>120?89:68))*tau;
   a.action=speed>120?'run':'walk';
   return Math.abs(delta)<3
  };
  const next=state=>{r.state=state;r.stage=0};
  a.v=0;a.action='startled';
  r.scare=ease(r.time/.08)*ease(((r.spill?1.32:.54)-r.time)/.28);
  for(const item of r.goods){
   if(item.landed>=3)continue;
   item.vy+=604*dt;item.x=clamp(item.x+item.vx*dt,a.y<870?408:164,a.y<870?1377:1706);item.y+=item.vy*dt;
   if(item.y>=item.ground){
    item.landed++;item.y=item.ground;item.vy*=-.39;item.vx*=.64
   }
  }
  if(r.state==='flinch'){
   a.face=-r.dir;
   if(!r.cart&&a.role!=='smith')a.x=clamp(a.x+r.dir*dt*104*ease(1-r.time/.22),a.y<870?395:180,a.y<870?1390:1690);
   if(r.time>(r.spill?1.15:a.child?.19:.36))next(r.spill?'approach':'retreat')
  }else if(r.state==='retreat'){
   if(move(r.dest,a.child?250:94))next('watch')
  }else if(r.state==='watch'){
   a.face=-r.dir;
   if(r.stage>(a.child?.82:.62))next('resume')
  }else if(r.state==='approach'){
   if(!r.goods.length){next(r.cart?'return':'resume');return}
   const item=r.goods[0],side=Math.sign(item.x-a.x)||a.face;
   if(move(clamp(item.x-side*13,180,1690),103)){a.face=side;next('gather')}
  }else if(r.state==='gather'){
   a.action='gather';
   r.duck=Math.sin(Math.min(1,r.stage/.52)*Math.PI)**2;
   if(r.goods.length&&r.stage>=.26&&r.stage-dt<.26){
    r.goods.shift();r.collected++;g.sound('pickup')
   }
   if(r.stage>=.52){r.duck=0;next(r.goods.length?'approach':r.cart?'return':'resume')}
  }else if(r.state==='return'){
   if(move(r.origin,96))next('resume')
  }else{
   if(r.cart){a.x=r.origin;a.face=-1}
   if(r.kind)this.finishIncident(a,r);
   a.reaction=null;a.calm=4;a.action='walk';a.job=a.resumeJob;a.resumeJob=null
  }
 }
 // Both houses open onto the front paving. Residents first round the
 // corner, then turn into the door. They retrace that path after shelter.
 door(a,inside,dt){
  const sill=a.home===224?832:823;
  if(a.indoors&&a.homeTime){
   a.homeTime=Math.max(0,a.homeTime-dt);a.carry=false;
   if(!a.homeTime){a.absent=false;a.target=a.a}
  }
  if(a.indoors&&inside)return true;
  if(a.indoors)a.threshold=true;
  if(!inside&&!a.indoors&&!a.threshold){a.entering=false;return false}
  a.entering=true;a.job=null;a.greeted=0;
  const side=a.home===224?1:-1;
  if(!a.threshold){
   a.walkY=884;
   const ahead=this.people.filter(b=>b!==a&&b.home===a.home&&b.entering&&!b.indoors&&
    (b.threshold||Math.abs(b.x-b.home)<Math.abs(a.x-a.home)||b.x===a.x&&b.id<a.id)).length;
   const gap=side*ahead*43;
   const dx=a.home+gap-a.x;
   const speed=a.child||a.absent?209:147;
   a.v=lerp(a.v,clamp(dx*7,-speed,speed),1-Math.exp(-dt*14));
   if(Math.abs(a.v)>5)a.face=Math.sign(a.v);
   a.x+=a.v*dt;
   a.action=Math.abs(dx)<4?'shelter':a.child||a.absent?'run':'walk';
   a.stride+=Math.abs(a.v)*dt/(a.scale*75)*tau;
   if(ahead||Math.abs(a.x-a.home)>1||a.y<882)return true;
   a.x=a.home;a.threshold=true
  }
  if(a.indoors&&this.people.some(b=>b!==a&&b.home===a.home&&b.threshold&&!b.indoors))return true;
  a.indoors=false;a.v=0;a.walkY=inside?sill:884;a.action='shelter';
  a.alpha=ease((a.y-sill)/22);
  if(inside&&a.y<=sill+.3){
   a.indoors=true;a.threshold=false;a.alpha=0;a.vy=0;a.y=sill
  }else if(!inside&&a.y>=883){
   a.threshold=false;a.entering=false;a.alpha=1
  }
  return true
 }
 // When Nayan pauses, invite one passer-by onto the same row of stones.
 // The conversation affordance only appears once the walk is complete.
 approach(p,dt,g){
  const still=g.atStreet&&!p.cutting&&Math.abs(p.dx)<16&&!g.story&&!g.welcomeTime;
  this.still=still?(this.still||0)+dt:0;
  if(this.still<.48||this.wet>.43||this.events.length||this.clock<this.nextHello)return;
  if(this.people.some(a=>a.alpha>.98&&!a.entering&&a.y>=882&&Math.abs(a.x-p.x)<110))return;
  let pick=null,range=143;
  for(const a of this.people){
   if(a.entering||a.job||a.reaction||a.calm||a.carry||a.vessel||a.greetWait>this.clock||
      a.y<816||this.closed(a)||['smith','seller','elder'].includes(a.role))continue;
   const d=Math.hypot(a.x-p.x,(a.y-884)*1.35);
   if(d<range){pick=a;range=d}
  }
  if(pick){
   pick.greetX=clamp(p.x+(pick.x<p.x?-68:68),291,1488);
   pick.greeted=3.7;pick.greetWait=this.clock+29;this.nextHello=this.clock+8
  }
 }
 // Resolve a pass by letting one person drift behind the other. Project
 // ahead briefly so fast walkers can sidestep before their feet overlap.
 depth(a,p,dt,g){
  if(a.indoors)return;
  let y=a.walkY;
  a.passing=false;
  if(!a.entering&&!a.job&&!a.reaction&&!a.greeted&&a.speakingUntil<=this.clock&&
     !['elder','seller','smith'].includes(a.role)&&(Math.abs(a.v)>6||a.walkY>870)){
   const x=a.x+.32*a.v;
   for(const b of this.people){
    if(b===a||b.indoors||b.alpha<.4||Math.abs(x-b.x-.32*b.v)>54||Math.abs(y-b.walkY)>20)continue;
    if(Math.abs(b.v)>6&&b.id>a.id&&!b.entering&&!b.job)continue;
    y=b.walkY>=850||a.y<=b.y?b.walkY-26:b.walkY+26
   }
   if(g.atStreet&&Math.abs(x-p.x)<60)y=Math.min(y,850);
   if(a.x<=402&&a.v<0||a.x>=1382&&a.v>0)y=a.walkY;
   a.passing=y!==a.walkY
  }
  // Outside the square there is only paving in front of the facades.
  // A traveller cannot cross their corners until they reach that paving.
  if(!a.threshold){
   if(a.y<870)a.x=clamp(a.x,395,1390);
   if(a.x<395||a.x>1390)y=884
  }
  const speed=a.threshold?54:a.action==='run'?68:a.entering?49:37;
  const target=clamp(y,757,884),distance=target-a.y;
  a.vy=lerp(a.vy,clamp(7*distance,-speed,speed),1-Math.exp(-dt*16));
  a.y=clamp(a.y+a.vy*dt,757,884);
  if(Math.abs(distance)<.25){a.y=target;a.vy=0}
  if(!a.threshold&&(a.x<395||a.x>1390))a.y=Math.max(a.y,870);
  a.scale=scaleAt(a)
 }
 updatePeople(p,dt,g){
  this.approach(p,dt,g);
  for(const a of this.people){
   const local=a.role==='seller'||a.role==='smith'||a.role==='elder',pair=a.role==='talk',dancer=a.role==='dance';
   const after=this.closed(a);
   const retreat=!local&&this.wet>.48&&(dancer||a.role==='run'||a.role==='pray'||this.storm>.67&&a.id%3!==0);
   a.raincoat=lerp(a.raincoat,+(this.wet>.23||this.night>.63),dt*3);
   const umbrella=this.wet>.18&&!a.carry&&!a.vessel&&!local&&!retreat&&a.x>325&&a.x<1537;
   a.cover=lerp(a.cover,+umbrella,dt*5);
   a.calm=Math.max(0,a.calm-dt);a.walkY=a.y;
   if(a.reaction){a.vy=0;this.react(a,dt,g);continue}
   if(this.door(a,after||retreat||a.homeTime>0,dt)){
    if(!a.indoors)this.dailyAction(a,after,retreat,dt);
    continue
   }
   if(this.onDuty(g,a,dt))continue;
   const welcome=a.welcomeGoal?.until>this.clock?a.welcomeGoal:null;
   const near=g.atStreet&&Math.abs(a.x-p.x)<147;
   if(!near||p.cutting||Math.abs(p.dx)>68)a.greeted=0;
   const talking=a.speakingUntil>this.clock;
   const hello=!!a.greeted&&!welcome;
   const target=talking?a.x:welcome?welcome.x:hello?a.greetX:
    a.role==='elder'&&near&&Math.abs(p.dx)<16?clamp(p.x+(p.x<a.a?74:-74),a.a-34,a.a+34):this.destination(a);
   const dx=target-a.x,run=a.child||this.wet>.4&&a.cover<.3&&!local;
   a.walkY=talking||hello||a.refill||target<395||target>1390||a.carry&&a.id===8?884:
    welcome?welcome.y:lanes[a.id][+(a.target===a.b)];
   const moving=Math.abs(dx)>2.5||!a.passing&&Math.abs(a.y-a.walkY)>3;
   let action=moving?(run?'run':'walk'):a.role;
   const speed=welcome?(a.child?302:157):run?177:clamp((66+a.id%4*8)*a.scale,46,113);
   let v=moving?clamp(dx*6,-speed,speed):0;
   if(a.vessel)v*=.75;
   else if(a.id===9)v*=.84;
   if(a.role==='elder')v*=.62;
   if(this.damp>.5&&!run)v*=.89;
   if(!moving){
    if(welcome||hello||talking){
     action=welcome&&!a.carry?'clap':'greet';a.face=Math.sign(p.x-a.x)||a.face
    }else if(!local){
     a.wait-=dt;
     if(a.wait<=0){
      a.target=a.target===a.a?a.b:a.a;
      a.wait=a.child?.45:pair?8:dancer?10:a.role==='pray'?5:a.role==='shop'?4:1.2
     }
    }
    if(!welcome&&!hello&&!talking){
     if(pair)a.face=a.id===1?1:-1;
     if(a.role==='pray')a.face=a.x<945?1:-1;
     if(a.role==='shop')a.face=a.x<900?-1:1
    }
   }
   if(a.id===9&&g.intro&&this.clock<5){v=0;action='walk'}
   if(local&&!moving)a.face=near?Math.sign(p.x-a.x)||a.face:a.role==='seller'?-1:1;
   a.action=action;a.v=talking?0:lerp(a.v,v,1-Math.exp(-dt*12));
   a.x=clamp(a.x+a.v*dt,180,1690);
   if(Math.abs(a.v)>8)a.face=Math.sign(a.v);
   a.stride+=Math.abs(a.v)*dt/(a.scale*(run?89:68))*tau;
   this.dailyAction(a,after,retreat,dt)
  }
  for(const a of this.people)this.depth(a,p,dt,g)
 }
 // The task chooses the destination. The actual travelled distance,
 // turn and carried mass drive footfalls, elbow follow-through and prop lag.
 bodies(g,dt){
  for(const a of this.people){
   const k=a.action,elder=a.role==='elder',child=a.child;
   const basket=(a.id===9||a.role==='shop')&&!a.job&&!a.reaction;
   const m=a.body??={x:a.x,y:a.y,v:0,depthTurn:0,pace:0,phase:a.id*.39,turn:a.face,load:0,
    carry:0,tilt:0,tiltV:0,brace:0,drop:0,scare:0,bow:0,reach:0,job:k,change:1,
    arm:0,twist:0,hammer:0,push:0,balance:0,work:0,run:0,step:42};
   const speed=clamp((a.x-m.x)/dt,-300,300),depth=clamp((a.y-m.y)/dt,-90,90);
   const v=Math.hypot(speed,depth*1.65)/a.scale;
   const accel=clamp((speed-m.v)*.022,-1,1)*a.face;
   const mass=a.vessel?1:basket?.82:a.carry?.28:0;
   m.x=a.x;m.y=a.y;m.v=lerp(m.v,speed,dt*15);
   m.depthTurn=lerp(m.depthTurn,depth*1.65/Math.max(v*a.scale,29),dt*12);
   m.load=lerp(m.load,mass,dt*9);
   m.pace=lerp(m.pace,clamp(v/58),dt*14);
   m.run=lerp(m.run,ease((v-132)/105),dt*12);
   m.turn=lerp(m.turn,a.face,dt*13);
   m.step=(elder?35:47)-m.load*4+29*m.run;
   const old=m.phase;
   m.phase+=dt*Math.PI*Math.min(child?4.1:3.45,v/m.step);
   if(Math.floor(m.phase/Math.PI)!==Math.floor(old/Math.PI)&&!g.away&&a.alpha>.48&&this.damp>.35)
    this.splash(a.x,a.y,child?2:4,'foot',speed);
   m.arm=lerp(m.arm,Math.cos(m.phase)*m.pace,dt*25);
   m.twist=lerp(m.twist,m.arm*.9+accel*.14,dt*15);
   m.brace=lerp(m.brace,accel,dt*21);
   const caught=a.reaction?.scare||0;
   m.scare=lerp(m.scare,caught,dt*24);
   const crouch=a.reaction?.duck||(['sweep','collect','marbles','drain','fill','hide','cards','repair'].includes(k)?.55+.27*Math.sin(this.clock*4.3):0);
   m.drop=lerp(m.drop,crouch,dt*17);
   m.bow=lerp(m.bow,['pray','prayer','listen'].includes(k)?1:0,dt*5);
   if(m.job!==k){m.job=k;m.change=0;m.work=0}
   m.work+=dt;m.change=clamp(m.change+dt*6.4);
   const beat=(m.work/1.06)%1;
   const strike=ease(beat/.56)-ease((beat-.56)/.126);
   const ring=beat>.687?Math.sin((beat-.687)*39)*Math.exp(-13*(beat-.687)):0;
   m.hammer=k==='smith'||k==='repair'?(strike+.16*ring)*m.change:0;
   if(k==='smith'&&beat>=.687&&beat<.687+dt/1.06&&!g.away&&a.alpha>.5){
    if(Math.abs(g.p.x-a.x)<267&&g.p.y>632)g.sound('dent');
    g.burst(a.x+a.face*26,a.y-41,'#ffc260',4,70)
   }
   const push=k==='wheel'?ease(beat/.56)-ease((beat-.62)/.38):0;
   m.push=lerp(m.push,push,dt*12);
   m.balance=lerp(m.balance,(m.load*4.3+m.pace*(2.6+5*m.run)+m.brace*6+
    (elder?6:0)+m.push*8+5*m.bow-m.scare*9+m.drop*15-5*m.hammer),dt*17);
   const goal=.21*m.brace+.095*m.arm+this.wind*a.face*.00029;
   m.tiltV+=dt*((goal-m.tilt)*92-(6+m.load*5)*m.tiltV);
   m.tilt+=m.tiltV*dt;
   m.carry=lerp(m.carry,(Math.cos(m.phase*2)*2.6*m.pace+4*m.load+6*m.brace),dt*10)
  }
  const seller=this.people[13].body;
  this.cartV=(this.cartV||0)+dt*((-17*seller.push-(this.cart||0))*108-13*(this.cartV||0));
  this.cart=(this.cart||0)+this.cartV*dt
 }
 updateAnimals(p,dt){
  const t=this.clock;
  for(const [i,a] of this.animals.entries()){
   const rat=a.kind==='rat',cat=a.kind==='cat',shelter=this.wet>.42||!rat&&this.night>.86;
   const near=Math.abs(a.x-p.x)<(cat?99:128)&&Math.abs(p.y-a.y)<110;
   a.alpha=lerp(a.alpha,rat?ease((this.night-.43)*3)*(1-this.wet):1,dt*2.8);
   a.wait-=dt;a.panic=Math.max(0,a.panic-dt);
   if(near&&(cat||rat||Math.abs(p.dx)>150||p.cutting)){
    a.panic=.75;a.target=clamp(a.x+Math.sign(a.x-p.x||1)*224,145,1735);a.wait=2
   }else if(!a.panic&&shelter){a.target=i%2?1352+i*18:358+i*21}
   else if(!a.panic&&near&&!cat&&!rat){a.target=p.x+Math.sign(a.x-p.x||1)*56;a.face=Math.sign(p.x-a.x)||1}
   else if(a.wait<=0){
    a.target=242+this.random()*1391;a.wait=rat?1+this.random()*2:4+this.random()*6;
   }
   const speed=a.panic?325:rat?194:shelter?144:cat?65:94;
   a.target=clamp(a.target,352,1460);
   a.v=lerp(a.v,clamp((a.target-a.x)*4,-speed,speed),dt*8);
   a.x=clamp(a.x+a.v*dt,352,1460);if(Math.abs(a.v)>7)a.face=Math.sign(a.v);
   a.phase+=Math.abs(a.v)*dt/(rat?24:cat?40:54)*tau;
   a.rest=shelter&&Math.abs(a.v)<5;
  }
  if(this.flock)return this.flock(p,dt);
  for(const a of this.birds){
   const bat=a.kind==='bat',pigeon=a.kind==='pigeon';
   const active=(bat?ease((this.night-.6)*4):ease((this.light-.15)*2.4))*(1-ease((this.wet-.24)*1.5));
   a.alpha=lerp(a.alpha,active,dt*1.1);
   if(pigeon){
    if((Math.abs(a.x-p.x)<124&&Math.abs(a.y-p.y)<122)||active<.2)a.flight=3.2;
    else a.flight=Math.max(0,a.flight-dt);
    const home=a.perch+37*Math.sin(t*.83+a.i*8);
    if(a.flight>2.85)a.v=132*(a.flee||Math.sign(a.x-p.x||1));else a.flee=0;
    const dest=a.flight?a.x+a.v:home;
    a.x=clamp(a.x+clamp((dest-a.x)*1.35,-198,198)*dt,100,1750);
    if(!a.flight&&Math.abs(dest-a.x)>8)a.v=Math.sign(dest-a.x)*132;
    a.y=lerp(a.y,a.flight?412+Math.sin(t*2+a.i)*35:844+a.i%3*8,dt*(a.flight?1.35:1.75));
    a.flying=a.flight||a.y<834;
   }else{
    a.x=(2220+a.x+(a.v+this.wind*.24)*dt)%2120-100;
    a.y=183+(a.i*79)%241+Math.sin(t*(bat?3.6:.91)+a.i)*33+17*Math.cos(t*1.6+a.i);
    a.flying=true;
   }
   a.phase+=dt*(a.kind==='kite'?2.6:bat?20:13)
  }
 }
 splash(x,y,n,kind='floor',velocity=0){
  this.splashCount[kind]=(this.splashCount[kind]||0)+1;
  for(let i=0;i<n&&this.spray.length<215;i++){
   const life=.12+this.random()*.18;
   this.spray.push({x,y,dx:(this.random()-.5)*144+this.wind*.09+velocity*.31,dy:-45-this.random()*88,life});
  }
  if((kind==='floor'||kind==='foot')&&this.ripple.length<90)this.ripple.push({x,y,age:0})
 }
 updateRain(g,dt){
  const p=g.p,t=this.clock;
  const solids=this.walls;solids.length=0;
  // Project each collider onto the screen at the depth occupied by the drop.
  const cover=(l,r,y,kind)=>solids.push({l,r,y,kind});
  const surfaces=g.practice?g.surfaces:window.Maru.balconies;
  for(const [l,r,y,ghost,rise] of surfaces)if(!ghost){
   const count=rise?Math.ceil(Math.abs(rise)/9):1;
   for(let i=0;i<count;i++)cover(l+(r-l)*i/count,l+(r-l)*(i+1)/count,y+(rise||0)*(i+.5)/count,'roof')
  }
  cover(p.x-14,p.x+14,p.y-109,'hero');cover(p.x-20,p.x+20,p.y-67,'hero');
  if(!g.practice)for(const a of this.people)if(a.alpha>.4){
   const covered=a.cover>.48&&!a.reaction&&a.id!==9;
   const w=(covered?42:13)*a.scale;
   const cx=covered?a.x+(a.face*8-this.wind*.044)*a.scale:a.x;
   cover(cx-w,cx+w,a.y-(covered?116:91)*a.scale,covered?'umbrella':'npc')
  }
  if(!g.practice&&this.people[13].alpha>.4)cover(1529,1644,812,'cart');
  if(!g.practice)for(const a of this.animals)if(a.alpha>.4)cover(a.x-18,a.x+18,a.y-(a.kind==='rat'?10:25),'animal');
  solids.sort((a,b)=>a.y-b.y);
  if(this.wet>.015){
   this.pending+=dt*545*this.wet;
   while(this.pending>=1){
    this.pending--;
    const lane=this.random();
    this.drops.push({x:this.random()*2300-220,y:-220,dy:640+this.random()*490,lane,ground:lane<.23?790+lane*295:884})
   }
  }
  let n=0;
  for(const d of this.drops){
   const prev=d.y;d.y+=d.dy*dt;d.x+=this.wind*dt;
   let kind=d.y>=d.ground?'floor':'',y=d.ground;
   if(d.lane>.22&&d.lane<.90)for(const s of solids){
    if(s.y<prev)continue;
    if(s.y>d.y)break;
    if(d.x>s.l&&d.x<s.r){kind=s.kind;y=s.y;break}
   }
   if(kind){
    if(kind!=='floor'||this.random()<.34)this.splash(d.x,y,kind==='floor'?1:3,kind);
    continue
   }
   this.drops[n++]=d
  }
  this.drops.length=n;
  for(const a of this.spray){a.dy+=780*dt;a.x+=a.dx*dt;a.y+=a.dy*dt;a.life-=dt}
  this.spray=this.spray.filter(a=>a.life>0);
  for(const a of this.ripple)a.age+=dt;
  this.ripple=this.ripple.filter(a=>a.age<.5);
  if(this.wet>.25&&Math.floor(t*15)!==Math.floor((t-dt)*15)){
   const [l,r,y,ghost,rise]=surfaces[Math.floor(this.random()*surfaces.length)];
   if(!ghost&&y<755)this.drops.push({x:rise<0?l-2:r+2,y:y+Math.max(0,rise||0)+13,dy:368,lane:.65,ground:884})
  }
 }
 tick(g,dt){
  const p=g.p,t=g.streetTime;
  this.updateSky(t,dt);
  if(!g.practice){
   this.community(g,dt);this.startle(g);this.updatePeople(p,dt,g);this.bodies(g,dt);this.updateAnimals(p,dt)
  }
  this.wildlife(g,dt);
  if(this.wet>.005||this.drops.length||this.spray.length||this.ripple.length)this.updateRain(g,dt);
  this.porch*=Math.exp(-dt*6);
  if(Math.abs(p.x-205)<132&&Math.abs(p.y-692)<50||Math.abs(p.x-1670)<128&&Math.abs(p.y-735)<50){
   if(p.land>.08||p.cutting)this.porch=1
  }
  if(this.leaves.length<56&&this.random()<dt*(9+Math.abs(this.wind)*.065)){
   const ground=this.random()<.38;
   this.leaves.push({x:this.random()*1860,y:ground?877:this.random()*670,dx:0,dy:0,age:0,spin:this.random()*tau,life:3+5*this.random(),ground})
  }
  for(const a of this.leaves){
   const dx=a.x-p.x,dy=a.y-p.y+37;
   if(Math.abs(dx)<(p.cutting?138:48)&&Math.abs(dy)<84&&(p.cutting||Math.abs(p.dx)>50||p.land>.06)){
    a.dx=p.cutting?p.face*417:p.dx*.78;a.dy=-102-this.random()*114;a.ground=false
   }
   a.dx=lerp(a.dx,this.wind*(a.ground?.14:.8),dt*2);
   a.dy+=dt*(a.ground?0:177);a.x+=dt*a.dx;a.age+=dt;
   a.y+=dt*Math.min(a.dy,47+27*Math.cos(t*4+a.spin));
   if(a.y>=879){a.ground=true;a.y=879;a.dy=0}
  }
  this.leaves=this.leaves.filter(a=>a.age<a.life&&a.x>-60&&a.x<1920);
 }
}
window.Street=Street;Street.times=times;Street.sky=sky
})();
