// A resident owns a daily route. Jobs borrow the resident for a conversation,
// an incident or an errand. Neither their destination nor their memory is lost.
(()=>{
'use strict';
const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
const names=['Bina','Sujan','Rupa','Kiran','Nirmala','Prabha','Rita','Amit','Gita','Hari','Laxmi','Suraj','Dinesh','Tara','Nima','Mina','Sita','Rajan','Aju'];
const speak={
 fruit:['My oranges!','Why did you do that, Nayan?'],flowers:['Catch the marigolds!','Nayan! My marigolds!'],
 clay:['Oh, my last pot…','That was our last pot.'],copper:['What a dent!','Nayan, look at that rim!'],
 lantern:['Wait! My light!','Mind the flame, Nayan!']
};
const chores=['kite','marbles','sweep','bargain','weigh','share','cards','ball','hide','story','repair','garland','chase','prayer','music','topi','feed','wheel','copy','count','monkey','visit','race'];
function move(a,x,dt,speed=107){
 const d=x-a.x;
 a.v=clamp(d*9,-speed,speed);
 a.x+=a.v*dt;
 if(Math.abs(a.v)>5)a.face=Math.sign(a.v);
 a.stride+=Math.abs(a.v)*dt/(a.scale*75)*Math.PI*2;
 a.action=Math.abs(d)<4?'wait':speed>148?'run':'walk';
 return Math.abs(d)<4
}
const busy=a=>a.reaction||a.job||a.homeTime||a.entering||a.indoors||a.alpha<.58||a.calm>0;
const safe=a=>!['elder','seller','smith','water'].includes(a.role);
Object.assign(window.Street.prototype,{
 initializeCommunity(){
  this.events=[];this.pools=[];this.tracks=[];this.chores=[];
  this.nextAccident=13;this.nextChore=3;this.workIndex=0;this.accidentIndex=0;this.fast=false;this.offset=0;
  this.seen={};this.moment=0;this.dry=true;this.friendship=0;
  for(const a of this.people){
   Object.assign(a,{name:names[a.id],memory:{scared:0,helped:0,apologies:0,seen:0},
    temper:['gentle','proud','shy','stern'][a.id%4],emotion:'calm',moodUntil:0,
    home:a.x<930?224:1562,job:null,homeTime:0,carry:false,greeted:0,
    vessel:a.id===16?'clay':a.id===17?'copper':null,refill:0,absent:false,
    family:[7,14].includes(a.id)?8:a.id===8?7:null,wet:0,resumeJob:null});
  }
 },
 waitFor(period){
  const hour=period===2?18.15:21;
  if(this.timeChoice<0)this.offset+=(hour+24-this.hour)%24;
  else this.timeChoice=period;
 },
 closed(a){
  if(a.role==='elder')return false;
  if([1,2,8,10,15].includes(a.id))return false;
  if(a.child)return this.hour<7||this.hour>=18.6;
  return this.hour<5.45+a.id%4*.26||this.hour>=19.4+a.id%3*.19
 },
 destination(a){
  if(a.refill)return 553;
  if(a.carry&&this.period===3)return a.target===a.a?408+(a.id===2?85:a.id*12):1448-(a.id===2?88:a.id*9);
  if(a.child&&this.wet>.23)return 648+a.id*6;
  if(this.period===0&&a.role==='shop')return 1332+12*a.id;
  if(this.period===2&&a.role==='shop')return 408+22*a.id;
  return a.target
 },
 dailyAction(a,after,retreat,dt){
  if(a.memory.scared-a.memory.apologies>=2&&a.action==='greet')a.action='wary';
  if(a.refill&&Math.abs(a.x-553)<8){
   a.action='fill';a.refill-=dt;
   if(a.refill<=0){a.refill=0;a.vessel=a.id===16?'clay':'copper';a.target=a.b}
  }
  if(a.role==='elder'&&Math.abs(a.v)<9)a.action='story';
  if(a.child&&after&&Math.abs(a.x-a.home)>30&&a.called!==this.day){
   a.called=this.day;
   const parent=this.people[a.family];
   if(!this.events.length&&parent.alpha>.5)this.say(parent,a.name+'! Time to come home.');
   if(!busy(parent)&&!parent.carry)parent.job={type:'escort',child:a,time:0};
  }
  if(a.child&&!after)a.called=0;
  if(!after&&!retreat&&Math.abs(a.v)<15){
   if(a.role==='smith'&&this.period===0)a.action='sweep';
   if(a.role==='seller'&&this.period===2)a.action='count';
   if(a.child&&this.wet>.23)a.action='shelter';
   if(a.id===10&&this.period===0)a.action='pray';
  }
  if(a.child&&after&&Math.abs(a.x-a.home)>15)a.action='run';
  if(this.wet>.3&&Math.abs(a.v)>90&&this.clock>(a.splashAt||0)){
   this.splash(a.x,a.y,3,'foot');a.splashAt=this.clock+.34
  }
 },
 say(a,text,duration=2){
  this.speech={a,text,until:this.clock+duration}
 },
 incident(g,a,r,kind,player){
  r.kind=kind;r.owner=a;r.player=player;r.witnesses=[];r.done=false;r.helped=false;
  r.at=a.x;r.check=.36;r.angry=player&&(a.temper==='stern'||a.temper==='proud'||a.memory.scared>1);
  a.emotion='surprised';a.moodUntil=this.clock+1;
  this.events.push(r);this.seen[kind]=(this.seen[kind]||0)+1;
  this.say(a,player&&a.memory.scared>1?'Again, Nayan? Please stop.':speak[kind][+player],2.25);
  this.nextAccident=Math.max(this.nextAccident,this.clock+14)
 },
 drop(g,a,kind,player,outcome){
  const r=a.reaction={time:0,stage:0,state:'flinch',duck:0,scare:1,dir:a.face,
   origin:a.x,cart:false,spill:false,goods:[],collected:0,x:a.x+a.face*17,y:a.y-45,
   vy:-84,vx:a.face*88,rotation:0,ground:Math.min(884,a.y+13)};
  const random=this.random();
  r.outcome=outcome||(kind==='clay'?'broken':kind==='copper'?'dented':
   random<.25?'broken':this.wet>.4?'wet':random<.69?'out':'lit');
  r.broken=r.outcome==='broken';r.flame=kind==='lantern';a.carry=false;a.vessel=null;
  this.incident(g,a,r,kind,player);
  if(!g.away)g.sound('spill')
 },
 cleanup(g,a,r,dt){
  r.scare=clamp(1-r.time);a.v=0;a.action='startled';
  const change=state=>{r.state=state;r.stage=0;r.duck=0};
  if(r.state==='flinch'){
   r.y+=r.vy*dt;r.vy+=660*dt;r.x=a.y<870?clamp(r.x+r.vx*dt,416,1369):clamp(r.x+r.vx*dt,181,1670);r.rotation+=r.dir*dt*4.3;
   if(r.y<r.ground)return;
   r.y=r.ground;r.flame=r.outcome==='lit';
   if(!g.away)g.sound(r.broken?'break':r.kind==='copper'?'dent':'land');
   if(r.kind!=='lantern'){
    this.splash(r.x,r.y,25,'water');
    this.pools.push({x:r.x,y:r.y,age:0,life:1});
   }
   if(r.broken){
    for(let i=0;i<7;i++)r.goods.push({x:r.x+(i-3)*11,y:r.y+Math.sin(i*7)*5,angle:i*1.4})
   }
   change('look')
  }else if(r.state==='look'){
   if(r.stage>1.32)change('approach')
  }else if(r.state==='approach'){
   if(move(a,clamp(r.x-r.dir*16,164,1700),dt))change(r.broken?'sweep':'lift')
  }else if(r.state==='sweep'){
   a.action='sweep';r.duck=.52+.32*Math.sin(r.stage*8);
   if(r.stage>.55){r.stage=0;r.goods.shift();r.collected++;if(!g.away)g.sound('brush')}
   if(!r.goods.length)change('finish')
  }else if(r.state==='lift'){
   r.duck=Math.sin(Math.min(1,r.stage/.94)*Math.PI);
   if(r.stage>.45){r.held=true;r.y=a.y-39+34*r.duck;r.x=a.x+a.face*16;r.rotation=0}
   if(r.stage>.94)change('inspect')
  }else if(r.state==='inspect'){
   a.action='inspect';
   if(r.kind==='lantern'&&!r.flame&&r.stage>.3&&!r.asked){
    r.asked=true;this.say(a,r.outcome==='wet'?'My wick is soaked.':'Can you spare a light?')
   }
   if(r.stage>1.65&&!r.flame&&r.kind==='lantern'&&r.outcome==='out'){
    r.flame=true;if(!g.away)g.sound('lit')
   }
   if(r.stage>(r.outcome==='wet'?3.5:2.5))change('finish')
  }else{
   a.calm=5;a.reaction=null;
   if(r.kind==='lantern'){
    a.carry=r.flame;
    if(!r.flame||r.broken){a.homeTime=15;a.absent=true}
   }else if(r.kind==='copper'&&!r.repaired){a.job={type:'smith',to:238,time:0}}
   else a.refill=1.9;
   this.finishIncident(a,r)
  }
 },
 finishIncident(a,r){
  r.done=true;a.emotion=r.helped?'relieved':r.angry?'angry':'sad';a.moodUntil=this.clock+3;
  if(r.helped)this.say(a,'Thank you, Nayan.');
  else if(r.witnesses.some(w=>w.worked))this.say(a,'Thank you for stopping.')
 },
 witness(r){
  const a=r.owner,unsafe=r.broken||r.kind==='lantern';
  const distance=b=>Math.hypot(b.x-r.at,2*(b.y-a.y));
  const near=this.people.filter(b=>b!==a&&!b.entering&&!b.indoors&&b.alpha>.55&&!b.homeTime&&distance(b)<450)
   .sort((x,y)=>distance(x)-distance(y));
  let helpers=0,child=false;
  for(const b of near){
   b.memory.seen++;
   if(b.job?.type==='chore'&&safe(b)&&!b.child&&Math.abs(b.x-r.at)<177){b.resumeJob=b.job;b.job=null}
   if(b.job||!safe(b)||b.reaction?.kind||b.calm||b.speakingUntil>this.clock||b.carry&&r.kind!=='lantern')continue;
   if(b.reaction&&b.child&&r.player)continue;
   const help=helpers<2&&(!b.child||!child);
   if(b.reaction)continue;
   const duty=help?(unsafe&&b.child?'fetch':r.kind==='lantern'&&!r.broken?'light':unsafe?'sweep':'collect'):'look';
   const w=b.job={type:'witness',event:r,duty,time:0,work:0,worked:false,slot:helpers};
   if(help){helpers++;child||=b.child}
   r.witnesses.push(w);
   if(r.witnesses.length>=5)break
  }
  // A child playing across the square can fetch a broom, never handle shards.
  const kid=this.people.find(b=>b.child&&!busy(b)&&Math.abs(b.x-r.at)<700);
  if(!child&&kid&&!this.closed(kid)){
   const w=kid.job={type:'witness',event:r,duty:unsafe?'fetch':'collect',time:0,work:0,worked:false,slot:2};
   r.witnesses.push(w)
  }
 },
 onDuty(g,a,dt){
  const j=a.job;if(!j)return false;
  j.time+=dt;
  if(j.type==='escort'){
   const kid=j.child;
   if(j.time>8||kid.alpha<.25||!this.closed(kid)){a.job=null;return false}
   a.walkY=884;
   if(move(a,kid.x+(kid.home===224?49:-49),dt,184))a.action='greet';
   return true
  }
  if(j.type==='smith'){
   a.walkY=884;
   if(move(a,272,dt)){
    a.action='repair';j.work=(j.work||0)+dt;
    if(j.work>2.4){a.job=null;a.refill=2}
   }
   return true
  }
  if(j.type==='chore'){
   if(['race','chase','hide'].includes(j.what)){
    const gap=a.id===14?1.05:0;
    const n=Math.max(0,j.time-gap);
    j.to=j.what==='hide'?(a.id===7?374:n<4?892:423):983-348*Math.cos(n*.9)
   }
   if(j.time>j.duration||this.closed(a)||this.storm>.65){a.job=null;return false}
   a.walkY=j.to<395||j.to>1390?884:j.what==='prayer'?766:a.child?824:808;
   if(move(a,j.to,dt,a.child?202:96)&&Math.abs(a.y-a.walkY)<18){
    a.action=j.what;a.face=j.face;
    if(!j.begun){
     j.begun=true;this.seen[j.what]=(this.seen[j.what]||0)+1;
     if(j.line&&!this.events.length)this.say(a,j.line)
    }
   }
   return true
  }
  const r=j.event;
  if(r.done||j.time>9||j.duty==='look'&&j.time>1.6){
   a.job=a.resumeJob;a.resumeJob=null;return false
  }
  if(j.duty==='fetch'&&j.time<1.2){
   a.walkY=884;move(a,a.x<930?332:1520,dt,208);return true
  }
  const at=r.x??r.at;
  if(j.duty==='look'||j.time<.35+j.slot*.19){
   a.face=Math.sign(at-a.x)||1;a.action='watch';a.v=0;return true
  }
  const to=at+[-43,48,85][j.slot];
  a.walkY=clamp(r.owner.y-(j.slot===2?24:11),757,884);
  if(!move(a,clamp(to,178,1682),dt,a.child?212:158)||Math.abs(a.y-r.owner.y)>29)return true;
  a.face=Math.sign(at-a.x)||1;
  j.work+=dt;a.action=j.duty;
  if(j.work>.64&&!j.worked){
   j.worked=true;
   if(j.duty==='fetch')this.say(a,'I brought the broom!');
   if(j.duty==='light'&&a.carry&&!r.broken&&!r.flame&&r.outcome!=='wet'){
    r.flame=true;this.say(a,'Here, take my light.')
   }
   if((j.duty==='collect'||j.duty==='sweep')&&r.goods.length>1){
    r.goods.pop();r.collected++;if(!g.away)g.sound('pickup')
   }
  }
  return true
 },
 contribute(g,r){
  const a=r.owner;
  if(!r.apology&&r.player){
   r.apology=true;r.angry=false;a.memory.apologies++;a.emotion='calm';
   this.say(a,'All right. Give me a hand?');return
  }
  if(r.helped)return;
  if(r.kind==='lantern'&&!r.broken&&!r.flame){
   if(!g.p.lit||g.p.reveal<.4){g.say('Light your copper lamp and let the flame settle.');return}
   if(r.outcome==='wet'){r.outcome='out';r.dried=true}
   r.flame=true;g.sound('lit')
  }else if(r.kind==='copper'){r.repaired=true;g.sound('dent')}
  else if(r.goods.length){
   const n=Math.min(r.goods.length,2);r.goods.splice(-n);r.collected+=n;g.sound('pickup')
  }
  a.memory.helped++;this.friendship++;r.helped=true;r.angry=false;a.emotion='relieved';
  this.say(a,r.repaired?'The rim fits again!':r.broken?'Thank you. Mind the pieces.':'That helps, Nayan!');
  g.helpTime=.56;
 },
 accident(g){
  const options=this.night>.68?['lantern']:['clay','fruit','copper','flowers'];
  const kind=options[this.accidentIndex%options.length];
  const choices=this.people.filter(a=>!busy(a)&&!this.closed(a)&&!a.refill&&
    (kind==='lantern'?a.carry:kind==='fruit'?a.id===9:kind==='flowers'?a.id===13:a.vessel===kind));
  if(!choices.length)return false;
  const a=choices[this.accidentIndex%choices.length];this.accidentIndex++;
  if(kind==='flowers'||kind==='fruit'){
   const cart=kind==='flowers';
   const r=a.reaction={time:0,origin:a.x,dir:a.face,cart,spill:true,goods:[],collected:0,state:'flinch',duck:0,scare:0,stage:0};
   this.spill(g,a,r,cart?1584:a.x+17*a.face,false)
  }else this.drop(g,a,kind,false);
  return true
 },
 chore(){
  const work=chores[this.workIndex++%chores.length];
  const job=(id,what,x,face,line='',duration=8)=>{
   const a=this.people[id];if(busy(a)||this.closed(a)||a.carry||a.refill||a.greeted||a.speakingUntil>this.clock)return;
   a.job={type:'chore',what,to:x,face,line,time:0,duration}
  };
  if(this.night>.7){
   this.omens=6;
   const a=this.people[8];
   if(!busy(a)&&!this.events.length&&this.workIndex%3===1)this.say(a,'Who is there by the water?');
   return
  }
  if(this.wet>.43){
   if(this.workIndex%2===1){
    job(2,'shareCover',670,1,'Come under here.');job(1,'shelter',701,-1);
    job(0,'drain',382,1);return
   }
   job(4,'cover',1478,1,'Get the cloth over the fruit!');
   job(11,'drain',1296,-1);job(15,'laundry',370,1);return
  }
  if(['marbles','ball','hide','kite','copy','race','chase'].includes(work)){
   const x=work==='hide'?380:911;
   job(7,work,x,1,work==='hide'?'Count to ten!':'',10);
   job(14,work,x+103,-1,'',10)
  }else if(['bargain','weigh','count','wheel','garland','monkey'].includes(work)){
   job(13,work,1651,-1,work==='bargain'?'Two garlands for that?':work==='wheel'?'Give it a push!':'',9);
   job(11,work,1492,1,'',9)
  }else if(work==='repair')job(12,work,201,1);
  else if(work==='feed')job(0,'feed',770,1);
  else if(work==='prayer'||work==='music')job(3,work,995,-1);
  else{
   job(1,work,671,1,work==='story'?'Have you heard the ninth bell?':'',10);
   job(2,work,738,-1,'',10);
   if(work==='story')job(7,'listen',770,-1)
  }
 },
 community(g,dt){
  if(this.dry&&this.wet>.40){this.nextChore=this.clock+.2;this.dry=false}
  if(!this.dry&&this.wet<.14){
   this.dry=true;
   for(const a of this.people)if(a.wet>.18&&!busy(a))a.shakeOff=1.1
  }
  this.omens=Math.max(0,(this.omens||0)-dt);
  for(const a of this.people){
   a.wet=clamp(a.wet+dt*(!a.indoors&&this.wet>.4&&a.cover<.5?.32:-.07));
   if(a.shakeOff>0)a.shakeOff-=dt;
   if(!a.reaction&&a.moodUntil<this.clock)a.emotion='calm';
   if(a.greeted>0)a.greeted=Math.max(0,a.greeted-dt);
   if(!a.reaction&&!a.homeTime)a.carry=!a.indoors&&this.night>.45&&[1,2,8,10,15].includes(a.id);
  }
  this.events=this.events.filter(r=>!r.done);
  for(const r of this.events){
   if(r.time>r.check){
    this.witness(r);r.check=Infinity
   }
   if(r.time>1.9&&!r.recruited&&r.player&&!g.p.cutting&&r.goods.length>1){
    r.recruited=true;
    const c=this.people.find(a=>a.child&&!a.entering&&a.alpha>.7&&!a.job&&!a.reaction&&Math.abs(a.x-r.at)<478);
    if(c&&!this.closed(c)){
     const j=c.job={type:'witness',event:r,duty:r.broken?'fetch':'collect',time:0,work:0,worked:false,slot:2};
     r.witnesses.push(j)
    }
   }
   if(r.time>.64&&r.owner.emotion==='surprised'){
    r.owner.emotion=r.angry?'angry':'sad';
    if(r.kind==='lantern'&&r.broken)this.say(r.owner,'The glass is gone…')
   }
  }
  if(this.clock>=this.nextAccident&&!this.events.length){
   this.nextAccident=this.clock+(this.accident(g)?32+this.random()*16:3)
  }
  if(this.clock>=this.nextChore){this.chore();this.nextChore=this.clock+6.8}
  for(const b of this.pools){
   b.age+=dt;b.life-=dt*(this.wet>.4?.012:.024+.03*this.light);
   if(Math.abs(g.p.x-b.x)<53&&g.p.y>870&&Math.abs(g.p.dx)>42&&this.clock>(this.lastTrack||0)){
    this.splash(g.p.x,879,7,'foot');this.lastTrack=this.clock+.14;this.wetFeet=2
   }
  }
  this.pools=this.pools.filter(b=>b.life>0);
  if(this.wetFeet>0){
   this.wetFeet-=dt;
   if(g.p.y>878&&Math.abs(g.p.dx)>60&&this.clock>this.lastTrack){
    this.lastTrack=this.clock+.15;this.tracks.push({x:g.p.x,y:881-this.tracks.length%2*6,life:1})
   }
  }
  for(const b of this.tracks)b.life-=dt*.17;
  this.tracks=this.tracks.filter(b=>b.life>0);
 },
 wildlife(g,dt){
  const dog=this.animals[0],rat=this.animals[2],cat=this.animals[1];
  const pool=this.pools[0];dog.drinking=false;
  if(this.wet>.4)dog.soaked=true;
  if(dog.soaked&&this.wet<.16){dog.soaked=false;dog.shake=1}
  if(dog.shake>0){dog.shake-=dt;if(this.random()<.26)this.splash(dog.x,dog.y-20,2,'fur')}
  const otherCat=this.animals[4];
  if(this.clock%37<3&&this.light>.6&&Math.abs(dog.x-otherCat.x)<235&&!dog.panic){
   dog.target=otherCat.x;otherCat.panic=.29;
   otherCat.target=clamp(otherCat.x+Math.sign(otherCat.x-dog.x)*206,169,1680)
  }
  for(const animal of this.animals){
   animal.streetY??=animal.y;
   const edge=clamp(Math.max(515-animal.x,animal.x-1270)/120);
   const ground=animal.streetY+(876-animal.streetY)*edge*edge*(3-2*edge);
   if(animal.kind!=='cat'){animal.y=ground;continue}
   // A cat heads for an actual eave. Its jump carries through the apex
   // before the next request to flee or shelter can turn it back.
   const left=animal.x<930;
   const toward=left?animal.x<434&&animal.target<367:animal.x>1360&&animal.target>1430;
   if(!animal.climb&&toward&&this.light>.65&&!animal.panic&&this.wet<.35)animal.rising=true;
   const up=animal.rising||toward&&this.light>.56&&!animal.panic&&this.wet<.4&&animal.climb===1;
   const t=animal.climb=clamp((animal.climb||0)+dt*(up?2.08:-1.92));
   if(t===1)animal.rising=false;
   const eave=window.Maru.heightAt(window.Maru.balconies[left?11:5],animal.x);
   animal.y=ground-(ground-eave)*(t+1.19*t*(1-t))
  }
  if(pool&&pool.age>2&&pool.age<11&&!dog.panic){
   dog.target=pool.x-16;dog.drinking=Math.abs(dog.x-dog.target)<17
  }
  if(rat.alpha>.62&&!cat.panic&&Math.abs(rat.x-cat.x)<190){
   cat.target=rat.x;rat.target=clamp(rat.x+Math.sign(rat.x-cat.x)*182,151,1680);rat.panic=.32
  }
  if(this.omens&&this.night>.55){dog.face=dog.x<1040?1:-1;dog.target=dog.x}
  const feeder=this.people.find(a=>a.action==='feed'&&!a.entering);
  for(const b of this.birds)if(b.kind==='pigeon'&&!b.flight&&feeder)b.perch=feeder.x+13*b.i;
 }
})
})();
