// Chapter memories share an arena in Maru. Each has its own resolution rule.
(()=>{
'use strict';
const {abs,sin,cos,min,max,hypot}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const Maru=window.Maru;
// The choreography shares the projectile clock. Each beat starts with a
// readable change in balance, peaks as the threat becomes live and settles.
// Columns: preparation, time to contact, recovery, spring frequency, force.
const accents=[
 [.4,.50,.56,20,.72],[.66,.52,.86,15,1.5],[.55,.52,.82,26,1.72],
 [.32,.50,.53,21,1.08],[.51,.52,.75,14,1.15],[.63,.50,.88,18,1.39],
 [.34,.49,.51,26,.85],[.38,.50,.57,23,.81],[.29,.52,.34,32,1.14],
 [.32,.50,.54,19,.75],[.56,.52,.62,16,1.12],[.55,.52,.74,23,1.57]
];
function choreograph(g,a,dt){
 const n=a.id-1+(a.id===10?a.phase:0),t=a.t;
 const [lead,peak,rest,hz,power]=accents[n];
 const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const elapsed=a.beat?t-a.at:-99;
 const pre=ease((lead-a.next+t)/lead);
 const load=a.safe?0:pre+ease(1-max(0,elapsed)/peak*1.45)*(elapsed>=0?1:0);
 const hit=a.safe?0:ease((elapsed/peak-.16)/.84)*ease(1-(elapsed-peak)/rest);
 const shock=clamp(a.flash/.38,0,1)||0;
 const side=a.beat%2?1:-1;
 const body=a.body??={x:a.x,y:a.y,angle:0,vx:0,vy:0,va:0};
 const plant=abs(sin(t*5)),trail=t*.72;
 let x=930,y=690,angle=0;
 switch(n){
  case 0: // The fish banks on its way up, then drives through a wave.
   x+=429*cos(t*1.16);y=483+87*sin(t*2.32)-74*load+114*hit;
   angle=.24*sin(t*1.16)+.32*load-.54*hit;break;
  case 1: // Weight moves between the knuckles and the rear foot.
   x=1174+28*cos(t*.87)+24*load-63*hit;y=733+4*sin(t*2)-30*load+14*hit;
   angle=.04*load-.089*hit;break;
  case 2: // Buried jaw. Its pivot stays below the earth.
   x+=7*sin(t*14)*load;y=753+8*sin(t*2.52)+44*load-83*hit;
   angle=.032*sin(10*t)*hit;break;
  case 3: // The stone guardian climbs in three distinct steps.
   x=1230-47*hit+35*load;
   y=712-29*(.5+.5*cos(t*2.3))**3-28*load+35*hit;angle=.12*(load-hit);break;
  case 4:
   x+=237*sin(trail);y=592-63*cos(trail*2)-82*load+91*hit;
   angle=.15*sin(trail+.4)-.26*hit;break;
  case 5:
   x=1090+54*sin(t*1.44)+39*load-123*hit;y=709+15*load-32*hit+6*plant;
   angle=.19*load-.21*hit;break;
  case 6:
   x+=226*sin(t*1.4)+side*148*hit;y=651+49*load-62*hit;
   angle=.14*sin(t*3)+side*(.29*hit-.24*load);break;
  case 7:
   x=930+319*cos(t*1.08);y=628+51*sin(5*t)-63*load+92*hit;
   angle=.19*cos(t*3.6);break;
  case 8:
   x+=495*sin(2*t);y=735-91*(1-(2*plant-1)**2)-48*load+18*hit;
   angle=.17*cos(t*2)-.11*hit;break;
  case 9:
   x=1000+77*cos(.8*t);y=630+5*sin(t*2.6)-9*load+25*hit;angle=.036*sin(1.5*t);break;
  case 10:
   x+=396*sin(t*1.35)+side*76*hit;y=506+72*sin(2.7*t)-65*load+102*hit;
   angle=.21*cos(1.35*t)+.22*load-.27*hit;break;
  case 11:
   x+=103*sin(t*.87);y=523+23*cos(t*1.8)-41*load+119*hit;
   angle=.051*cos(t*1.9)+.12*side*hit;break
 }
 if(a.safe){x=930;y=546;angle=0}
 if(elapsed>=peak&&elapsed-dt<peak&&!a.safe){
  const ground=[1,2,3,5,7,8].includes(n);
  g.impact(body.x,ground?879:body.y+64,power,ground?'slam':'pulse');
  if(power>=1.3){g.sound('thud');g.shake=max(g.shake,2.7)}
  if(ground)g.burst(body.x,873,n===7?'#95fff1':'#ffbe72',12,166)
 }
 const away=body.x>g.p.x?1:-1;
 const spring=(key,velocity,goal)=>{
  body[velocity]+=dt*((goal-body[key])*hz*hz-1.77*hz*body[velocity]);
  body[key]+=dt*body[velocity]
 };
 spring('x','vx',x+away*shock*29/power);
 spring('y','vy',y-shock*23);
 spring('angle','va',angle+.084*away*shock);
 a.x=body.x;a.y=body.y;
 Object.assign(body,{load,hit,power,n})
}
const book=Maru.book=[
 ['The Hollow Hands','Maru','Rewind','The bowls are safe!'],
 ['The Fish Above the Roofs','Asan','Reverse rain','Look up! He brought the rain back!'],
 ['The Weight of Gold','Itum Bahal','Compound interest','You lifted that burden, Nayan!'],
 ['The Mouth Beneath the Field','Tundikhel','Silent footfall','The ground held!'],
 ['The Unpaired Step','Swayambhunath','False stair','He saw through the stair!'],
 ['The Drowned Reflection','Rani Pokhari','Returning tide','He pulled the boy ashore!'],
 ['The Empty Load','Bhimsensthan','Dividing burden','Every parcel found a home!'],
 ['The Unread Line','Makhan','Ink blot','We can read the last line again!'],
 ['The Backward Customer','Thahiti','Retracing steps','The lane is safe after dark!'],
 ['The Boy Without a Drum','Majipa','Stolen pause','Hear that? The rhythm is back!'],
 ['Kichkandi of Rani Pokhari','Last crossing','The steady thread','Dawn came. You kept your word!'],
];
// Only the seven main memories award techniques. Save data stores their
// victories, so older saves receive each earned move without replaying a fight.
Maru.lessons=[
 ['Double jump and air dash','Press jump again in midair. Dash once before landing.'],
 ['Spin Blade','Attack in midair for a full turning cut. Down + attack still rebounds.'],
 ['Rope launch','Dash while holding the rope to launch in either direction.'],
 ['Wall dash','Hold toward a wall and dash to surge up it.'],
 ['Long climb and glide','Hold up to run up walls or glide while falling.'],
 ['Perfect dodge and counter','Dash just before impact or parry, then strike back.'],
 ['Lamplight mastery','Your copper light uncovers nearby memories faster.']
];
const stock=Maru.stock=[
 ['Tara','Marigold cord',9,'One extra heart'],
 ['Copper workshop','Deep reservoir',7,'Ten more seconds of oil'],
];
// Hours and weather mirror the three beats from the original climate studies.
const sky=[
 [],['Day Wind','Dusk Rain','Night Clear'],['Dawn Mist','Day Clear','Dusk Cloud'],
 ['Dusk Cloud','Night Storm','Night Wind'],['Night Mist','Dawn Wind','Day Clear'],
 ['Dusk Clear','Night Mist','Night Rain'],['Day Cloud','Dusk Wind','Night Rain'],
 ['Night Clear','Dawn Wind','Day Mist'],['Dusk Rain','Night Cloud','Dawn Clear'],
 ['Day Clear','Dusk Wind','Night Mist'],['Dawn Clear','Day Cloud','Dusk Wind','Dusk Rain','Night Storm','Night Mist']
];
const key='hiti.maru.chapter.1';
Object.assign(Maru.prototype,{
 has(id){return !!this.practice||this.clears.includes(id)},
 initChapter(){
  this.clears=[];this.gear=[];this.coins=0;this.welcomeTime=0;
  try{
   const data=JSON.parse(window.localStorage.getItem(key));
   if(!data)return;
   // Keep retired achievements separate from active counts, perks and shops.
   this.archive=data.archive||{medal:data.clears.includes(12),wick:data.gear.includes(3),story:!!data.lore?.[1]};
   // Earlier saves may already have archived the other festival. Keep both.
   if(!this.archive.mask)this.archive.mask={medal:data.clears.includes(11),bell:data.gear.includes(2),story:!!data.lore?.[0]};
   this.clears=book.map((_,i)=>i).filter(i=>data.clears.includes(i));
   this.gear=stock.map((_,i)=>i).filter(i=>data.gear.includes(i));
   this.coins=clamp(data.coins|0,0,1000);
   this.lore[0]=!!data.workshopStory;
   this.blessed=this.blessed.map((_,i)=>this.clears.includes(i+11))
  }catch{this.volatile=true}
 },
 saveChapter(){
  if(this.practice)return;
  const {clears,gear,coins,lore,archive}=this;
  try{window.localStorage.setItem(key,JSON.stringify({clears,gear,coins,workshopStory:lore[0],archive}))}catch{this.volatile=true}
 },
 recordWin(i){
  if(this.practice||!book[i])return;
  this.learned=this.clears.includes(i)?null:Maru.lessons[i];
  this.latest=i;this.welcomeTime=8;this.nextPraise=0;
  if(this.clears.includes(i))return;
  this.clears.push(i);this.coins+=i>=10?8:4;
  this.saveChapter()
 },
 price(i){
  return max(1,stock[i][2]-min(3,Math.floor(this.clears.length/2))-Number(i!==0&&this.blessed[0]))
 },
 buy(i){
  if(this.practice||!stock[i]||this.gear.includes(i)||stock[i][4]&&!this.clears.includes(stock[i][4])||this.coins<this.price(i))return false;
  this.coins-=this.price(i);this.gear.push(i);if(!i)this.p.hp++;
  this.sound('wick');this.saveChapter();return true
 },
 welcome(dt){
  const s=this.street,p=this.p;
  if(!this.clears.length||!this.atStreet||p.cutting||s.events.some(r=>!r.done&&r.player))return;
  const crowd=s.people.filter(a=>a.alpha>.98&&!a.entering&&!a.indoors&&!a.reaction&&!a.job&&!a.homeTime&&!a.vessel&&a.id!==9&&
   !['elder','smith','seller'].includes(a.role)&&(!a.child||s.night<.45&&s.wet<.5))
   .sort((a,b)=>Math.hypot(a.x-p.x,2*(a.y-p.y))-Math.hypot(b.x-p.x,2*(b.y-p.y)));
  if(!crowd.length)return;
  if(this.welcomeTime&&this.welcomeTime>7.99)this.say('Word reaches Maru   ·   '+book[this.latest][0],2.15);
  if(!this.welcomeTime){
   if(s.clock>(this.nextPraise||0)&&abs(crowd[0].x-p.x)<107){
    s.say(crowd[0],this.clears.length>5?'It’s Nayan! Come see!':'Good luck, Nayan!');this.nextPraise=s.clock+24
   }
   return
  }
  const t=8-this.welcomeTime;this.welcomeTime=max(0,this.welcomeTime-dt);
  if(t>=this.nextPraise){
   const n=Math.floor(t/2.6);
   s.say(crowd[min(n,crowd.length-1)], [book[this.latest][3],'Nayan! Over here!','Three cheers for the coppersmith!','Tell us how you did it!'][n],2);
   this.nextPraise=t+2.6
  }
  for(const a of crowd){
   const i=crowd.indexOf(a);
   if(!a.child&&i>=min(8,3+this.clears.length))continue;
   const goal=p.x+(a.child?sin(t*3+a.id)*116:(a.id%2?1:-1)*(76+24*(a.id%5)));
   // Route cheering through the same paths as errands and conversations.
   a.welcomeGoal={x:clamp(goal,287,1501),y:a.child?854:884-16*(i%3),until:s.clock+.04};
   if(a.child)a.cheerUntil=s.clock+.05
  }
  if(!this.welcomeTime)this.nextPraise=s.clock+22
 },
 flourish(dt,keys,down){
  const p=this.p,s=this.street;
  if(p.on&&!p.attack&&!p.charge&&!p.hurt&&!p.block&&!p.cast&&abs(p.dx)<2&&!Object.values(keys).some(Boolean)&&!Object.values(down).some(Boolean))p.idle+=dt;
  else p.idle=0;
  const cycle=Math.floor((p.idle-2)/3.6),beat=(p.idle-2)%3.6;
  p.idleWeight=p.idle>2?clamp(min(beat,3.6-beat)*2.6,0,1):0;
  p.beat=beat;
  if(p.idleWeight&&p.lastIdle!==cycle){
   const near=s.animals.find(a=>a.kind==='dog'&&a.alpha>.6&&abs(a.x-p.x)<74);
   const edge=p.ground&&min(abs(p.ground[0]-p.x),abs(p.ground[1]-p.x))<37;
   const local=p.hp<3?'wound':p.x<69||p.x>(this.shop?1371:1791)?'lean':edge?'dangle':
    this.shop?'wipe':s.wet>.34?'rain':abs(s.wind)>175?'hat':near&&p.y>840?'dog':s.night>.5?'warm':'look';
   p.idleKind=[local,'toss','fold','lamp','sit','stretch','rope','wipe','yawn','coin','pray','hands'][cycle%12];
   p.lastIdle=cycle
  }
  if(!p.idle)p.lastIdle=-1;
  if(this.practice){
   for(const target of this.targets){
    const {x,y}=target;
    if(this.rebound(x,y-32)||p.cutting&&!p.struck&&p.stroke.kind!=='dive'&&
       (hypot(p.blade.tx-x,p.blade.ty-y)<39||hypot(p.blade.x-x,p.blade.y-y)<34)){
     if(!p.struck){this.gain();this.burst(x,y,'#ffe595');this.sound('dent');target.force=this.contact(x,y)}
     p.struck=true;target.hit=this.time;target.dir=p.face;this.hits++;
    }
   }
   return
  }
  if(this.trial||this.arena)return;
  if(!this.shop&&this.rebound(958,810))this.bellTime=this.time;
  if(!p.cutting||p.stroke.contact)return;
  const b=p.blade;
  const wood=this.surfaces.find(([x,r,y,h],i)=>b.tx>=x&&b.tx<=r&&abs(b.ty-y)<15&&(!h||this.lights[i]>.5));
  const bell=!this.shop&&hypot(b.tx-958,b.ty-842)<46;
  const stone=b.ty>this.floor-12;
  if(!wood&&!stone&&!bell)return;
  p.stroke.contact=true;p.strike=wood?.31:bell?.69:.45;
  this.impact(b.tx,b.ty,Math.max(.6,p.strike),bell?'bell':'floor',wood);
  if(bell)this.bellTime=this.time;
  this.sound(bell?'dent':wood?'brush':'land');
  if(stone&&!this.shop&&s.damp>.15)s.splash(b.tx,this.floor,12,'foot');
  else this.burst(b.tx,b.ty,bell?'#ffca65':wood?'#e1a462':'#abc4d1',10,148)
 },
 startMemory(id){
  if(this.practice||id<0||id>10||id===10&&this.clears.filter(n=>n<7).length<7)return false;
  this.intro=false;this.enter(id===0);
  if(!id)return;
  this.camX=210;this.camY=192;this.p.x=622;this.p.turn=this.p.face=1;
  this.arena={id,t:0,beat:0,next:1.4,shots:[],at:0,progress:0,phase:0,x:1140,y:609,
   quota:[0,3,3,3,3,2,3,3,3,3,2][id],cool:0,hold:0,carry:false,hidden:false};
  this.arena.sky=sky[id][0];this.arena.light=0;this.arena.wet=0;this.arena.fog=0;this.arena.wind=0;
  this.sound('gate')
 },
 arenaStep(dt,k,d){
  const a=this.arena,p=this.p,id=a.id;
  a.t+=dt;a.cool=max(0,a.cool-dt);a.flash=max(0,(a.flash||0)-dt);
  p.x=clamp(p.x,284,1576);
  const nx=a.progress,stage=a.phase,late=nx>=1||stage>0;
  const weather=a.sky=sky[id][id===10?stage*2+Number(nx>0):min(2,id===5?nx+Number(a.carry):nx)];
  for(const [field,goal] of Object.entries({
   light:weather.includes('Night')?1:weather.includes('Dusk')?.55:weather.includes('Dawn')?.2:0,
   wet:/Rain|Storm/.test(weather)?1:0,fog:weather.includes('Mist')?1:0,wind:/Wind|Storm/.test(weather)?1:0
  }))a[field]+=(goal-a[field])*dt*2;
  const near=(x,y=844,w=82)=>abs(p.x-x)<w&&abs(p.y-40-y)<85;
  const see=p.lit&&p.reveal>.55;
  const cut=(x,y)=>{
   if(!p.cutting||p.struck)return false;
   const b=p.blade,u=b.tx-b.x,v=b.ty-b.y;
   const k=clamp(((x-b.x)*u+(y-b.y)*v)/(u*u+v*v),0,1);
   return hypot(x-b.x-k*u,y-b.y-k*v)<39
  };
  const score=()=>{
   if(a.cool)return;
   a.progress++;a.cool=id===10?1.8:1.15;a.carry=false;a.hold=0;a.flash=.38;
   this.sound('wick');this.burst(p.x,p.y-70,'#8af3dc',24);
   if(a.progress<a.quota)return;
   if(id===10&&stage<2){
    a.phase++;a.cool=1.25;a.quota=stage?2:3;a.progress=a.beat=0;a.next=a.t+1.25;a.shots=[];a.hidden=false;
    p.hp=min(this.maxHP,p.hp+1);return
   }
   if(id===10){a.safe=true;a.shots=[];return}
   this.mode='won';this.recordWin(id);this.sound('win')
  };
  const at=arr=>arr[min(nx,arr.length-1)];

  a.target=0;a.ty=840;a.kind='light';
  const target=(x,kind,y=840)=>{a.target=x;a.ty=y;a.kind=kind};
  const shoot=(x,y,vx,vy,kind='spark',delay=.44,r=21)=>a.shots.push({x,y,vx,vy,kind,delay,r,age:0});
  const wave=(dir=1,speed=370,kind='wave',delay=.52,y=851)=>shoot(dir>0?286:1574,y,dir*speed,0,kind,delay,29);
  const drop=(x,kind='tile',delay=.5)=>shoot(x,359,0,484,kind,delay,27);
  const cast=a.t>=a.next;
  if(cast){a.beat++;a.hidden=late&&(a.beat%2===0||a.beat===1&&id!==10);a.next=a.t+[0,2.2,2.35,2.6,2.3,2.8,2.5,2.2,2.1,2.7,1.95][id];a.at=a.t}
  choreograph(this,a,dt);
  const side=a.beat%2?1:-1;
  // The finale opens only after the tell and its answering attack.
  const opening=()=>!a.cool&&a.beat>nx&&a.t-a.at>.65;

  if(cast&&!(id===3&&a.hidden)&&!a.safe)this.sound('warn');
  switch(id){
   case 1:

    target(at([825,1320,527]),'pool',876);
    a.hint='Land on the three pools. Jump clear of the tiles.';
    if(cast){drop(p.x);if(a.hidden)shoot(a.target,887,0,-440,'rain',.65)}
    if(near(a.target)&&p.land>.04&&p.on&&!a.cool){
     if(!nx||a.vault){score();a.vault=false}
     else this.say('Swing from a ring before landing on this pool.',1)
    }
    if(p.swing)a.vault=true;
    if(nx&&!a.vault)a.hint='Swing from a ring, then land in the next pool.';
    break;
   case 2:
    target(a.carry?at([1290,590,1330]):at([754,1184,697]),a.carry?'give':'plate');
    a.hint=a.carry?'Take the plate to the waiting silhouette.':'Catch the gold disc as it falls. A cut summons more debt.';
    if(cast)wave(side,338+38*nx,'coin');
    if(p.cutting&&!p.struck){p.struck=true;drop(p.x,'coin');if(late)drop(p.x+94,'coin',.81)}
    if(!a.carry)a.ty=430+min(410,(a.t%3.4)*269);
    if(near(a.target,a.ty)&&!a.cool){if(a.carry)score();else a.carry=true}
    break;
   case 3:

    target(at([648,1237,930]),'knot');
    a.hint='Stand on the knot and hold rope between tremors.';
    if(cast){wave(side,440,'crack');if(a.hidden)wave(-side,466,'crack',1.28)}
    if(near(a.target)&&k.rope){
     p.zip=p.request=p.cast=p.swing=null;
     if(a.beat>nx&&a.t-a.at>.94){a.hold+=dt;if(a.hold>.38)score()}
    }else a.hold=0;
    if(a.beat<=nx||a.t-a.at<.94)a.hint='Jump the tremor. Wait for the knot to glow.';
    break;
   case 4:
    target(at([888,1280,658]),'step',800);
    a.hint='Light the lamp. Dive-cut the lone turquoise stair from above.';
    if(cast){drop(p.x,'stone');if(a.hidden)for(const dx of [-127,127])drop(p.x+dx,'stone',.82)}
    if(see&&this.rebound(a.target,800)){if(!a.cool)score()}
    break;
   case 5:
    target(a.carry?581:1270,a.carry?'give':'loop',810);
    a.hint=a.carry?'Parry a returning sweep.':'Jump the sweep. Cast the rope beside the trapped shadow.';
    if(cast){wave(side,467,'tide');if(a.hidden)wave(-side,508,'tide',1.65,795)}
    if(!a.carry&&!a.cool&&near(a.target)&&k.rope){p.zip=p.request=p.cast=p.swing=null;a.carry=true}
    break;
   case 6:
    target(a.carry?at([1348,591,1122]):at([644,1078,501]),a.carry?'give':'parcel');
    a.hint=a.carry?'Deliver the parcel. Watch the swinging pole.':'Lift a parcel with your lamp. Strikes split the load.';
    if(cast){shoot(930,386,0,0,'pole',.5,40);if(a.hidden)wave(-side,325,'parcel')}
    if(p.cutting&&!p.struck){p.struck=true;drop(p.x-83,'parcel');drop(p.x+83,'parcel')}
    if(near(a.target)&&!a.cool){if(a.carry)score();else if(see)a.carry=true}
    break;
   case 7:
    a.hint='Light the lamp and parry three ink lunges as they reach you.';
    if(cast){wave(side,490,'ink');if(a.hidden)wave(side,530,'blot',1.24,770)}
    break;
   case 8:
    target(at([1363,952,490]),'foot');
    a.hint='Hold the lamp over each print, from right to left. Stay ahead of your echo.';
    if(cast){drop(p.x,'foot');if(a.hidden)drop(a.lastX||p.x,'foot',1);a.lastX=p.x}
    if(near(a.target)&&see){a.hold+=dt;if(a.hold>.49)score()}else a.hold=0;
    break;
   case 9:
    target(at([779,1265,595]),'rest');

    a.hint='Stop inside each drum circle. Let the stray shadow rush past.';
    if(cast)wave(side,a.hidden?712:504,'runner',a.hidden?.85:.46);
    if(near(a.target)&&p.on&&abs(p.dx)<5){a.hold+=dt;if(a.hold>.58)score()}else a.hold=0;
    break;
   case 10:
    if(a.safe){
     a.hidden=false;target(930,'hand');
     a.hint='Lower the sword and lamp. Stand in the steady light and interact.';
     if(near(930)&&!p.lit&&!p.attack&&!p.charge&&d.use){this.recordWin(id);this.mode='won';this.sound('win')}
    }else if(stage===0){
     target(at([790,1210]),'wick',815);
     a.hint='I   ·   Dodge the twin taps. Light the lamp and strike both false wicks.';
     if(cast){drop(p.x,'knife');drop(p.x+side*143,'knife',.83);if(a.hidden)wave(-side,349,'ink')}
     if(see&&opening()&&cut(a.target,815)){p.struck=true;this.contact(a.target,815);score()}
    }else if(stage===1){
     target(at([1320,565,1060]),'loop',at([695,646,719]));
     a.hint='II   ·   Jump to each neighbour and cast the rope. Watch the tide.';
     if(cast){wave(-side,577,'tide');if(a.hidden)wave(side,531,'tide',1.36)}
     if(near(a.target,a.ty,109)&&k.rope){p.zip=p.request=p.cast=p.swing=null;if(opening())score()}
    }else{
     target(at([648,1281]),'thread',812);
     a.hint='III   ·   Cut the two flickering red threads. Spare the steady light.';
     if(cast){wave(side,497,'blot');drop(p.x,'knife',.93);if(a.hidden)wave(-side,437,'ink',1.56)}
     if(opening()&&cut(a.target,812)){p.struck=true;this.contact(a.target,812);score()}
    }
  }
  a.sealed=!a.safe&&(id===10&&!opening()||id===3&&(a.beat<=nx||a.t-a.at<.94)||a.cool>.03);
  if(id===10&&!a.safe&&a.sealed)a.hint=['I   ·   Parry the twin taps. Cut when the wick opens.','II   ·   Avoid the flood. Cast on the next opening.','III   ·   Dodge the pulse. Watch the red threads.'][stage];
  if(a.phase!==stage||this.mode!=='play')return;
  for(const q of a.shots){
   q.delay-=dt;if(q.delay>0)continue;
   q.age+=dt;q.x+=dt*q.vx;q.y+=dt*q.vy;
   if(q.kind==='pole'){q.x=930+462*sin(q.age*3);q.y=391+448*cos(q.age*3)}
   if(q.kind==='runner'&&a.hidden&&q.age>.69&&q.age<1.01)q.x-=q.vx*dt;
   if(p.nova&&hypot(p.x-q.x,p.y-q.y-48)<240){q.dead=true;this.burst(q.x,q.y,'#ff9062');continue}
   if(this.rebound(q.x,q.y-q.r)){q.dead=true;continue}
   if(hypot(p.x-q.x,p.y-43-q.y)>q.r+34)continue;
   if(p.guarding){
    q.dead=true;this.contact(q.x,q.y,'parry');this.gain();this.sound('parry');if(this.has(5))p.riposte=.54;p.inv=this.blessed[0]?1.25:.38;
    if(this.gear.includes(2))p.hp=min(this.maxHP,p.hp+1);
    this.burst(q.x,q.y,'#8afcfb');
    if(id===7&&see&&q.kind==='ink'||id===5&&a.carry)score()
   }else if(!p.dash){this.damage(q.x);q.dead=true}
   else if(this.dodge()){q.dead=true}
  }
  a.shots=a.shots.filter(q=>!q.dead&&q.age<4&&q.x>218&&q.x<1643&&q.y<942&&q.y>217)
 }
})
})();
