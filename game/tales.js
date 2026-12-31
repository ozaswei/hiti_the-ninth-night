// Oral histories give clues, never instructions for real-world ritual.
// The trials take place in fictional lamplight memories projected over Maru.
(()=>{
'use strict';
const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n));
const story=[
 ['Aju','The boy in blue',
  'I used to hide when I heard the bells on Lakhey’s ankles. Then a boy in blue and white stepped right into his path.',
  'The elders called him Jhyalincha. He teased the great mask and ran. We laughed so hard we forgot to be frightened.',
  'In one tale, Lakhey made a promise to protect the children of Majipa. Lasin is a female Lakhe in other tellings. The one who leads this chase is the boy.',
  'In my dream I saw two blue ribbons at the copper workshop. At dusk, let your lamp warm the ribbons until you see him. Then call him and follow.'],
];
const gates=[414];
const names=['Majipa Lakhey'];
const rewards=['Lakhey’s Courage'];
const route=[[675,1000,1340]];
const pattern=['jump','parry','guard','parry','jump','guard'];
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const close=(p,x,r)=>Math.abs(p.x-x)<r&&p.y>800;
const skill=(label,kind,actor,index)=>({label,kind,actor,index});
const bookPraise=id=>window.Maru.book[id][3];
function actorLine(a){
 if(a.memory.helped)return 'I remember what you did for me. Safe travels, Nayan.';
 if(a.memory.scared>a.memory.apologies)return 'Please keep the sword down near us.';
 if(a.memory.seen)return 'Someone took a tumble earlier. We all stopped to look.';
 if(a.child)return 'Race me to the steps! Last one has to count.';
 if(a.carry)return 'Stay in the light. The dogs keep staring at an empty lane.';
 if(a.role==='water')return 'Wait for the others to fill their pots at the hiti.';
 if(a.role==='smith')return 'A hard knock dents copper. A patient hand rounds it again.';
 return ['Good to see you, Nayan.','Did you hear bells at the phalcha?','Tara sells marigolds by the east gate.'][a.id%3]
}
Object.defineProperties(window.Maru.prototype,Object.getOwnPropertyDescriptors({
 initTales(){
  this.lore=[false];this.blessed=[false];this.seals=[0];this.ghost=0;
  this.trial=null;this.story=null;this.helpTime=0;this.spectral=0;
 },
 journal(){
  return this.blessed[0]?rewards[0]+' • A parry protects you longer.':
   this.lore[0]?'Jhyalincha • Dusk, beside the blue ribbons right of the workshop.':
   'Find Aju under the shelter near the workshop.'
 },
 get interaction(){
  if(this.shop||this.practice)return null;
  if(this.arena)return this.arena.safe?skill('Take hand','finish'):null;
  if(this.story)return skill('Next','story');
  if(this.trial)return this.trial.result?skill(this.trial.result==='won'?'Bow':'Retry','result'):null;
  const s=this.street,p=this.p;
  // Street conversations require feet on the same paving. Birds, balcony
  // silhouettes, queues at a door and figures deep in the square cannot
  // take the foreground button, even when their projected X overlaps.
  if(!this.atStreet||p.mantle||p.roll||p.dash||p.hurt)return null;
  const beside=a=>!a.entering&&!a.indoors&&!a.homeTime&&a.alpha>=.98&&Math.abs(a.y-p.y)<=2;
  for(const r of s.events){
   if(!r.done&&!r.helped&&r.time>.66&&beside(r.owner)&&close(p,r.x??r.owner.x,103)){
    const verb=r.player&&!r.apology?'Apologise':r.kind==='copper'?'Repair':
     r.broken?'Sweep':r.kind==='lantern'&&!r.flame?'Relight':r.kind==='lantern'?'Comfort':'Help';
    return skill(verb,'help',r)
   }
  }
  const smith=s.people[12],seller=s.people[13];
  if(this.clears.length&&(Math.abs(p.x-131)<34&&beside(smith)&&!smith.reaction||
    Math.abs(p.x-1510)<36&&beside(seller)&&!seller.reaction))return skill('Shop','store');
  if(this.atDoor)return skill('Enter','door');
  for(let i=0;i<gates.length;i++){
   if(this.lore[i]&&close(p,gates[i],81)){
    if(s.period!==i+2)return skill('Wait for dusk','wait',null,i);
    if(this.seals[i]<.94||!p.lit)return skill('Light lamp','reveal',null,i);
    return skill('Call boy','begin',null,i)
   }
  }
  const elder=s.people[18];
  if(close(p,elder.x,114)&&beside(elder))return skill('Talk','tale',elder,0);
  if(this.atMarket&&beside(seller))return skill('Talk','chat',seller);
  let a=null,dist=92;
  for(const other of s.people){
   const d=Math.abs(other.x-p.x);
   if(d<dist&&beside(other)&&!other.reaction&&!other.job&&!s.closed(other)){
    dist=d;a=other
   }
  }
  return a?skill('Talk','chat',a):null
 },
 useAction(){
  const u=this.interaction;if(!u)return false;
  const a=u.actor,i=u.index,s=this.street;
  switch(u.kind){
   case 'door':this.enter(true);return true;
   case 'help':s.contribute(this,a);break;
   case 'chat':s.say(a,this.clears.length&&!a.memory.scared&&!a.memory.helped?
    (a.child?'Nayan! Show us that jump again!':bookPraise(this.clears.at(-1))):actorLine(a),3);
    a.speakingUntil=s.clock+3;a.face=Math.sign(this.p.x-a.x)||a.face;
    this.p.face=-a.face;break;
   case 'tale':
    a.face=Math.sign(this.p.x-a.x)||a.face;this.p.face=-a.face;
    this.noteTime=0;this.story={i,page:2,lines:story[i]};return true;
   case 'story':{
    const d=this.story;
    if(++d.page===d.lines.length){
     this.lore[d.i]=true;this.saveChapter();this.story=null;this.sound('wick');
     this.say('Find the blue ribbons just right of the workshop at dusk.',3.6);
    }
    return true
   }
   case 'wait':s.waitFor(i+2);this.say('Time passes in Maru…');break;
   case 'reveal':
    if(!this.p.lit&&this.p.oil>.12){this.p.lit=true;this.sound('lit')}
    this.say(this.p.lit?'Stay near the sign until it takes shape.':'Wait for oil to return.');break;
   case 'begin':this.beginTrial(i);return true;
   case 'result':
    if(this.trial.result==='won'){this.trial=null;this.p.inv=.6;this.say('The streets of Maru return.',1.6)}
    else this.beginTrial(this.trial.i,this.trial.phase!=='trail');
    return true
  }
  return false
 },
 spiritLight(dt){
  const p=this.p,s=this.street;
  this.helpTime=Math.max(0,this.helpTime-dt);
  const expose=(v,x,allowed,range)=>{
   const d=Math.hypot(x-p.x,p.y-869);
   const target=p.lit&&allowed?ease((this.spectral*range-d)/82):0;
   return v+clamp(target-v,-dt*1.4,dt*.71)
  };
  this.seals=this.seals.map((v,i)=>expose(v,gates[i],this.lore[i]&&s.period===i+2,244));
  this.ghost=expose(this.ghost,1040,s.night>.52||s.omens>0,310)
 },
 beginTrial(i,retry=false){
  if(i!==0||this.practice||!this.lore[0])return false;
  const p=this.p;
  this.trial={i,name:names[i],phase:retry?'ready':'trail',time:0,clock:0,steps:0,focus:0,
   round:0,score:0,mistakes:0,success:false,result:'',call:0,runner:gates[i]};
  Object.assign(p,{x:gates[i],y:884,on:true,dx:0,dy:0,attack:0,charge:0,swing:null,cast:null,spin:0,dash:0,block:0,mantle:null,
   oil:1,lit:true,face:1,turn:1,ground:null,wall:0,lock:0,queue:0});
  this.noteTime=0;this.street.speech=null;this.sound('gate')
 },
 trialStep(dt){
  const t=this.trial,p=this.p;if(!t||t.result)return;
  t.time+=dt;t.clock+=dt;
  // Follow the dancer's support foot with a damped change of direction.
  const dancer=t.dancer??={x:t.phase==='trail'?Math.max(354,t.runner-214):1126,v:0,step:0};
  const dest=t.phase==='trail'?Math.max(354,t.runner-214):552;
  const hz=t.phase==='ready'?3.35:10;
  dancer.v+=dt*((dest-dancer.x)*hz*hz-1.89*hz*dancer.v);
  dancer.x+=dt*dancer.v;
  dancer.step+=dt*(2.1+Math.min(1,Math.abs(dancer.v)/180)*7);
  const i=t.i;
  const phase=name=>{t.phase=name;t.time=0;t.focus=0;t.success=false;t.action='';t.beacon=0};
  const result=won=>{
   t.result=won?'won':'retry';this.sound(won?'win':'off');
   if(won){
    this.blessed[i]=true;this.recordWin(i+11);this.burst(p.x,p.y-55,'#ffd17b',49,292);
    p.oil=1;p.lit=true
   }
  };
  const point=()=>{
   t.success=true;t.score++;this.sound('wick');this.burst(p.x,p.y-72,'#ffef89',16,100)
  };
  if(t.phase==='trail'){
   const x=route[i][t.steps];
   const lead=gates[i]+Math.max(0,t.time-.8)*234;
   t.runner=Math.min(x,lead);
   if(t.runner===x&&t.time>t.call){
    this.sound('warn');t.call=t.time+1.5
   }
   if(Math.abs(t.runner-x)<2&&close(p,x,81)&&p.lit){
    t.focus+=dt;
    if(t.focus>.16){
     this.sound('wick');this.burst(x,823,'#affffc',13);t.steps++;t.focus=0;
     if(t.steps===3)phase('ready')
    }
   }else t.focus=Math.max(0,t.focus-dt);
   if(t.phase==='trail'&&t.time>22)result(false);
   return
  }
  if(t.phase==='ready'){
   p.oil=1;
   if(t.time>2.4)phase('test');
   return
  }
  t.secret=t.round===3;
  const period=2.35-.105*t.round+(t.secret?.38:0),hit=period-.48,action=pattern[t.round];
  t.hit=hit;t.action=action;t.beacon=t.round===2?900:1160;
  if(!t.success&&action==='guard'){
   if(close(p,t.beacon,109)&&p.lit)t.focus+=dt;
   if(t.focus>.26)point()
  }
  if(!t.secret&&t.time>=hit-.46&&t.time-dt<hit-.46)this.sound('warn');
  if(t.time>=hit&&t.time-dt<hit){
   if(!t.success&&(action==='jump'&&p.y<814||action==='parry'&&p.guarding))point();
   this.impact(dancer.x,879,t.secret?1.51:1.08,'slam');
   if(t.success&&action==='parry')this.contact(p.x,p.y-52,'parry');
   this.sound(t.success?'parry':'slam');this.shake=t.success?2:5;
  }
  if(t.time>=period){
   if(!t.success)t.mistakes++;
   if(++t.round===6)result(t.score>=4);
   else phase('test')
  }
 },
 trialHint(ui){
  const t=this.trial;
  if(t.result)return ui.use+(t.result==='won'?'  ·  Bow and return to Maru':'  ·  Try the trial again');
  if(t.phase==='trail')return (!this.p.lit?ui.lamp+'  ·  Relight the lamp.  ':'')+
    'Keep up with Jhyalincha. Reach each blue ribbon.   '+t.steps+' / 3';
  if(t.phase==='ready')return 'Answer four of six calls. Watch the shrinking ring.';
  if(t.secret&&!t.success)return 'Silent mask   ·   Parry when the rings meet.';
  if(t.success)return 'Lakhey acknowledges you.';
  if(t.action==='parry')return ui.sword+'  ·  Parry as the rings meet.';
  if(t.action==='jump')return 'Jump above the pulse as the rings meet.';
  return 'Carry the lit lamp into the blue circle.   '+(t.beacon>this.p.x?'→':'←')
 }
}));
window.Maru.festival={gates,names,rewards,route}
})();
