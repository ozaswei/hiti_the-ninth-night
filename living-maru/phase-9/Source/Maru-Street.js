const $=id=>document.getElementById(id), canvas=$('square');let c=canvas.getContext('2d',{alpha:false});const images={};
const byId=Object.fromEntries(catalog.map(r=>[r[0],r])), clamp=(v,l,h)=>Math.max(l,Math.min(v,h)), dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.5);
// Legacy market coordinates remain stable. The new western street joins at x=160.
const WEST=-940, WEST_EXIT=WEST-115;
const zoom=.855,W=1280/zoom,padY=584*(1/zoom-1);
const X=p=>160+1.22*p,Y=p=>p-66, G=Y(655),min=WEST+44,max=X(2137),camEnd=X(2172)-W;

const size=()=>50,reach=y=>.48296*size(y);
// These are the 25 approved one-way decks. The IDs also identify routes in
// the movement tests. The cat follows its own network of perches in runs.
const surfaces=[
 ['home','home veranda',-851,-609,396],['porch','home porch',-659,-574,372],
 ['middle','home balcony',-660,-583,290],['high','home gallery',-650,-554,158],
 ['homeRoof','home eave',min,-601,84],
 ['copper','copper awning',-104,373,392],['loft','copper loft',-98,3,302],
 ['rail','copper balcony',-107,3,205],['copperRoof','western eave',-81,371,112],
 ['seat','peepal seat',637,814,483],
 ['basket','basket awning',821,1121,381],['basketRoof','basket house',814,1123,141],
 ['ledge','shop cornice',1135,1389,357],['tower','tall house',1092,1430,14],
 ['flower','flower awning',1470,1656,390],['gallery','balcony',1490,1676,186],
 ['shopRoof','gallery roof',1439,1726,76],
 ['bench','falcha seat',1696,2210,491],['falcha','falcha eave',1644,2246,347],
 ['peak','falcha ridge',1889,2012,256],['gate','courtyard gate',2170,2501,258],
 ['cap','gate ridge',2265,2377,219],['veranda','low veranda',2576,max,304],
 ['east','east balcony',2576,max,190],['eastRoof','eastern eave',2524,max,8]
].map(([id,name,l,r,y])=>({id,name,l,r,y,light:0}));
const jumpHeight=224, ascentGravity=1660, fallGravity=1970;
const jumpSpeed=Math.sqrt(2*ascentGravity*jumpHeight);
const spawn=()=>({x:-523,y:G,f:1,rate:0,phase:.216,weight:0,vx:0,vy:0,held:null,action:null,target:null,ground:true,anchor:0,ledge:null,skip:null,jump:0,dash:0,grace:.12,cd:0,air:true,kick:0,wall:0,land:0});
let cam=WEST,liftView=0,effects=[];
const lerp=(a,b,f)=>a+(b-a)*f, sat=x=>clamp(x,0,1),smooth=x=>sat(x)**2*(3-2*sat(x));
function launch(){
 if(hero.climb){leaveLip(hero,true);return}
 if(hero.squat)return;
 if(hero.held||hero.action){notify('Set down your load to jump.');return}
 hero.target=null;
 if(hero.ground&&hero.ledge&&(keys.s||keys.arrowdown)){
  hero.dropGuard=t+.38;hero.departed=hero.ledge;hero.skip=hero.ledge;hero.ledge=null;hero.y+=3;hero.vy=92;hero.jump=hero.grace=0;hero.ground=false;return
 }
 hero.jump=.125;
}
function boost(){
 const a=hero;
 if(a.climb||a.squat||a.held||a.action||a.cd>0||!a.air)return;
 sound.event('dash');a.interact=.58;
 a.target=null;a.dash=.155;a.cd=.44;a.dashTime=t;a.aerial=!a.ground;
 a.wall=0;a.kick=0;
 if(a.ground)contactFX(a.x-6*(Math.sign(direction())||a.f),a.y,Math.sign(direction())||a.f,2);
 a.motion??={phase:a.phase,yaw:77*a.f,swing:1,move:0};
 {
  // Left supports from phase 0 to .28. Send the other knee forward.
  const m=a.motion;m.swing=m.phase<.5?-1:1;
  if(m.move<.1)m.swing=(direction()||a.f)>0?-1:1;
  m.dashPose=Math.max(m.dashPose||0,.245);m.aerial=a.aerial
 }
 a.f=Math.sign(direction())||a.f;
 if(!a.ground)a.air=false;
}
function direction(){return +(keys.d||keys.arrowright||0)- +(keys.a||keys.arrowleft||0)}
function onSquare(){return hero.ground&&hero.y===G}
function dropDust(a){
 for(let j=0;j<10;j++)effects.push({x:a.x,y:a.y,v:Math.random()*144-72,h:-Math.random()*52,age:0})
}
// Speeds refer to simulated seconds. Only update() scales elapsed time.
let timeScale=1;
function toggleRate(){
 timeScale=timeScale===1?.5:1;
 for(const id of ['speed','pace'])assign(id,timeScale===1?'1×':'½×');
}
function damp(o,k,target,hz,dt,init=0){let q=o[k]??init;return o[k]=q+(target-q)*(-Math.expm1(-hz*dt))}
let accumulator=0;
// The feet belong to the supporting ground even when a pose lifts a leg.
const layers=[],movingLights=[];
const pens=[];let tileNo=0,groundY=0,lastOrder=[],frameShade=1,overflow=0;
function layer(y,x,w,label,paint,tint=1){
 if(x+w<cam||x-w>cam+W||y+liftView>786+Math.max(85,w*1.5)||!Number.isFinite(y))return;
 layers.push({x,y,label,paint,tint})
}
function flat(l,top,w,h,draw,offset=.39,bird=false){
 const base=c;
 if(graphics&&!demo){
  if(graphics.plane(base,l,top,w,h,pen=>{
   c=pen;try{draw()}finally{c=base}
  },offset))return;
  overflow++
 }
 if((night>.001||rain.cover>.002||bird)&&!demo){
  const k=pens[tileNo++]??=mistSheet(64,64);
  if(k.canvas.width<Math.ceil(w)||k.canvas.height<Math.ceil(h)){k.canvas.width=Math.max(350,w+2);k.canvas.height=Math.max(180,h+2)}
  k.save();k.clearRect(0,0,w+1,h+1);k.translate(-l,-top);c=k;
  try{draw()}finally{k.restore();c=base}
  if(rain.cover>.002&&!bird){
   k.save();k.globalCompositeOperation='source-atop';k.fillStyle='rgba(52,67,87,'+rain.cover*(.32-.18*night)+')';k.fillRect(0,0,w,h);k.restore()
  }
  c.drawImage(k.canvas,0,0,w,h,l,top,w,h);return
 }
 c.save();draw();c.restore()
}
function birdLayer(x,y,w,h,draw){
 flat(x,y,w,h,draw,.39,true)
}
function paintActors(){
 layers.sort((a,b)=>a.y-b.y||a.x-b.x);
 let z=-1000;lastOrder=layers;
 for(const a of layers){
  groundY=a.y;frameShade=a.tint;
  // A subpixel gap breaks exact ties without using submission order for Z.
  z=Math.max(a.y,z+.86);a.z=z;
  graphics?.depth(z,a.tint);
  c.save();a.paint();c.restore()
 }
 frameShade=1;graphics?.depth(504)
}
function actor(x,y,name,w=55){
 return {x,y,name,u:w,seed:1+Math.random()*9,yaw:55,move:0,speed:0,phase:0,run:0,nod:0,look:0,age:0,dx:0,dy:0}
}
function gait(a,x,y,dt,f=0){
 let d=Math.hypot(x-a.x,y-a.y),v=Math.min(4.8,d/dt/a.u);
 if(f)damp(a,'yaw',f*71,9,dt);
 else if(Math.abs(x-a.x)>.01)damp(a,'yaw',Math.sign(x-a.x)*73,9,dt);
 a.x=x;a.y=y;a.speed=v;a.phase=(a.phase+d/a.u/Motion.stride(v,true))%1;
 damp(a,'move',smooth(v/.93),16,dt);damp(a,'run',smooth((v-1.58)/1.56),11,dt)
}
function walk(a,x,y,speed,dt){
 speed*=a.paceScale??1;
 const r=Math.hypot(x-a.x,y-a.y),f=r<.4?1:Math.min(1,speed*dt/r,Math.max(5,4.6*r)*dt/r);
 gait(a,lerp(a.x,x,f),lerp(a.y,y,f),dt);return r<.51
}
function humanAt(a,name=a.name,x=a.x+(a.dx||0),y=a.y+(a.dy||0)){
 shadow(x,y,a.u*.352,a.u*.046,.62);
 if(a.model)Motion.get(a.model,name);
 return Motion.human(name,a,x,y,a.u,t)
}
function poolLight(x,y,w=53,k=.45){
 c.save();c.translate(x,y);c.scale(1,.26);c.globalCompositeOperation='lighter';halo(0,0,w,k*.86,'#ff9c49');c.restore()
}
function litPoint(x,y){
 if(x<cam-30||x>cam+W+30)return;
 movingLights.push([1.25*(x-cam)*zoom,1.25*(y+padY+liftView)*zoom,(groundY-504)*1.08+68])
}
function itemArt(id,x,y,w,rotation=0){
 c.save();c.translate(x,y);c.rotate(rotation);c.drawImage(images[id],-w*.5,-w*.5,w,w);c.restore()
}
const stoneCache={};

// Atlas strip registration: the carved mouth and the landing pool share
// anchors with the existing hand-animated water carrier tracks.
// Re-use the original continuous carved wall, corner and pavement, all in the
// fountain painting's pixel coordinates. Two source paintings have different
// plinth heights. Project the side wall between the pool floor and the actual
// seat, then run its courses level beneath the tree. Keep the distant brickwork
// and the pool lip in their original positions.
function stoneReturn(k,art){
 // The foreground uses a 0.4 vertical scale below the spout. In this
 // projection row 700 meets Aju's feet and cane at world height 511.
 const floor=700;
 k.drawImage(art,1261,755,411,171,1227,floor,513,171);
 // Follow the right-hand kerb towards the viewer. Each paving row spans the
 // space from that kerb to the foot of the return, without stretching water.
 for(let row=0;row<87;row++){
  const t=row/86,x=999+70*t,right=1126+116*t,edge=1222+49*t;
  k.drawImage(art,x,694+row,right-x,1,x,694+row,edge-x,1);
  // Reuse the bevel and mortar on the kerb for the opposite joint.
  k.drawImage(art,994+71*t,694+row,7,1,edge-2,694+row,4,1)
 }
 // The rear joint at (1127,694) turns forward to the exposed corner.
 for(let x=1127;x<1227;x++){
  const t=(x-1127)/100;
  k.drawImage(art,x,572,1,122+60*t,x,572,1,123+(floor-694)*t)
 }
 k.drawImage(art,1227,360,445,212,1227,360,513,212);
 k.drawImage(art,1227,572,445,182,1227,572,513,floor-572+1);
 const contact=k.createLinearGradient(0,floor,0,floor+9);
 contact.addColorStop(0,'#301d16a5');contact.addColorStop(1,'#301d1600');
 k.fillStyle=contact;k.fillRect(1227,floor,513,9)
}
function basinArtwork(){
 if(stoneCache.well)return stoneCache.well;
 const g=mistSheet(1672,941),a=images.approved;
 g.drawImage(a,0,0);
 // Replace the illustrated thread with live water. Keep the recess in the stone.
 g.drawImage(a,793,664,18,86,814,664,19,86);
 g.drawImage(a,738,745,48,20,799,745,52,20);
 stoneCache.full=g.canvas;
 const k=mistSheet(1740,941);k.drawImage(g.canvas,0,0);
 stoneReturn(k,g.canvas);
 k.globalCompositeOperation='destination-in';
 function edge(x,y,u,v){
  const f=k.createLinearGradient(x,y,u,v);
  f.addColorStop(0,'#000');f.addColorStop(1,'#0000');
  k.fillStyle=f;k.fillRect(0,0,k.canvas.width,k.canvas.height)
 }
 // Cut along the timber jamb, the wall coping and the shop step. Leave the
 // trunk in the original scene. The masonry itself stays opaque.
 edge(354,0,347,0);
 edge(0,363,0,358);
 edge(0,781,0,819);
 // End the street overlay just past each flanking step. This keeps the
 // original pavement and its brick joints intact outside the courtyard.
 edge(358,778,348,785);
 edge(1698,752,1731,769);
 k.fillStyle='#000';k.beginPath();k.moveTo(0,0);k.lineTo(1412,0);
 k.lineTo(1414,387);k.lineTo(1406,413);k.lineTo(1407,449);
 k.lineTo(1394,470);k.lineTo(1389,495);k.lineTo(1363,520);
 k.lineTo(1351,549);k.lineTo(1327,561);k.lineTo(1315,564);
 k.lineTo(1268,607);k.lineTo(1260,611);k.lineTo(1340,613);
 k.lineTo(1438,616);k.lineTo(1540,616);k.lineTo(1663,614);
 k.lineTo(1736,612);k.lineTo(1736,696);k.lineTo(1715,701);
 k.lineTo(1715,730);k.lineTo(1735,749);k.lineTo(1735,940);
 k.lineTo(0,940);k.closePath();k.fill();
 k.globalCompositeOperation='source-atop';k.fillStyle='rgba(53,30,51,.105)';k.fillRect(0,0,1740,941);
 return stoneCache.well=k.canvas
}
function court(x,y,u,small,ctx=c){
 const center=x+spoutX*u,mouth=y-u*spoutZ*ca7;
 const a=basinArtwork();
 ctx.save();ctx.imageSmoothingQuality='high';
 if(small){
  const dx=center-824*.332;
  ctx.drawImage(a,0,0,a.width,655,dx,mouth-655*.298,a.width*.332,655*.298+.25);
  ctx.drawImage(a,0,655,a.width,286,dx,mouth,a.width*.332,286*.40)
 }else{
  const sc=u*.0072;
  ctx.drawImage(stoneCache.full,center-824*sc,mouth-655*sc,1672*sc,941*sc)
 }
 ctx.restore()
}

// The copper shop corner occludes the upper landing.
const landing=380, wellStart=3.95;
function wellFloor(x){
 const k=clamp((x-395)/21,0,4);
 return 480+14*(Math.floor(k)+smooth((k%1-.16)/.79))
}
function wellStep(){
 const s=carrier(play.trip%2?16:8,play.wellAge);
 const x=hiti.x+s.x*hiti.u;
 return {x,y:wellFloor(x),s}
}
function waterVisit(v,dt){
 if(v.wellEmpty){
  v.wellWait=Math.max(0,v.wellWait-dt);
  if(night<.17&&rain.wet<.07&&!v.wellWait){v.trip++;v.wellAge=wellStart;v.wellEmpty=false}
  return
 }
 v.wellAge+=dt;
 if(v.wellAge>returnTime+6.9){
  v.wellEmpty=true;v.wellWait=140+Math.random()*120
 }
}
function wellArt(){
 if(cam>724)return;
 const {x,y,u}=hiti,s=play.wellEmpty?null:wellStep();
 const still={inStream:false};
 if(s&&s.x>cam-74){
  layer(s.y,s.x,76,'water carrier',()=>{
   c.save();c.beginPath();c.rect(landing,322,258,240);c.clip();shadow(s.x,s.y,18,2.6,.61);
   Motion.waterRig(s.s,s.x,s.y,u,t,wellLook);c.restore()
  })
 }
 const inFlow=s&&s.s.inStream;
 layer(inFlow?537:511,x+30,62,'spout',()=>{
  flat(503,486,59,61,()=>{
   for(let i=0;i<13;i++){
    let xx=529+31*sin(i*5.6+t*.53),yy=535+5*sin(i*3.3+t*.77);
    line(xx,yy,xx+2.21,yy,'#ecd59b97',.58)
   }
   spring(x,y,u,inFlow?s.s:still,t);
   darkRect(503,486,59,61,.42*night)
  })
 })
}
function darkRect(x,y,w,h,f){
 if(f<=.001)return;c.save();c.globalCompositeOperation='source-atop';c.fillStyle='rgba(7,14,36,'+sat(f)+')';c.fillRect(x,y,w,h);c.restore()
}
// The front row of falcha pillars is in the street painting. Visitors wait in
// the bays or sit on the front edge. Repainting the pillars on top would erase
// fog, shadows, rain and the edges of their carved capitals.
const porticoPosts=[1707,1819,1939,2088,2201];
const stalls=[
 {id:12,left:201,w:139,top:412,bottom:520,table:91,home:259,goods:'teapot',name:'Dinesh',
  rim:[[202,490],[294,490],[294,520],[202,520]]},
 {id:13,left:850,w:178,top:399,bottom:521,table:137,home:942,goods:'flowers',name:'Tara',
  rim:[[863,483],[887,471],[919,475],[936,459],[969,453],[991,469],[1000,486],[996,522],[865,522]]}
];
// Only the existing front edge of each display hides the merchant's legs.
// Sample the already lit scene, so this stays in register in every weather.
function counterLayer(s){
 if(!s.a.inside||s.a.hidden||s.door===1||s.left>cam+W||s.left+s.w<cam)return;
 const x=s.left,y=450,w=s.w,h=74,m=c.getTransform();
 const tile=s.foreground??=mistSheet(w*2,h*2);
 tile.clearRect(0,0,w*2,h*2);
 tile.drawImage(canvas,x*m.a+m.e,y*m.d+m.f,w*m.a,h*m.d,0,0,w*2,h*2);
 const paint=()=>{
  c.save();c.beginPath();for(const [px,py] of s.rim)c.lineTo(px,py);
  c.closePath();c.clip();c.drawImage(tile.canvas,x,y,w,h);c.restore()
 };
 layer(521,x+w/2,w,'display edge',()=>{
  if(graphics&&!demo){
   const base=c;
   if(graphics.plane(base,x,y,w,h,pen=>{c=pen;try{paint()}finally{c=base}},.39))return;
   overflow++
  }
  paint()
 })
}
function scenery(){
 for(const s of stalls){counterLayer(s);doorLayer(s)}
}
// Each keeper owns a circuit. High fixtures light from inside the house.
// Mounts sit under the timber ends of each individual roof or balcony.
const hooks=[[355,399],[1101,389],[1666,354],[2222,354],[2596,309],[-603,207],[-75,399]]
 .map(([x,top])=>({x,top,y:top+16}));
const fixtures=[
 ['home gallery',-603,207,5],['western eave',-65.3,125,5,true],['western eave',353,125,5],
 ['copper awning',-75,399,6],['copper awning',355,399,0],
 ['basket awning',839,389,1],['basket awning',1101,389,1],
 ['falcha eave',1666,354,2],['falcha eave',1944,354,2],['falcha eave',2222,354,3],
 ['low veranda',2596,309,4],['low veranda',2687,309,4],['low veranda',2778,309,4]
].map(([roof,x,top,circuit,painted=false])=>({roof,x,top,circuit,painted,y:top+16}));
let clockFraction=0,timeGoal=0,people=[],keepers=[],errands=[],incident,spillCount,waitSpill,rain;
let stillTime=0;
function setTime(v){
 timeGoal=v;stillTime=0;$('day').setAttribute('aria-pressed',String(!v));$('night').setAttribute('aria-pressed',String(!!v))
}
let sceneWeather='';
const weatherViews={
 mist:[.22,.17,0],sun:[0,0,0],cloud:[0,.76,0],wind:[.39,.22,0],
 light:[.12,.62,.23],steady:[.14,.83,.59],heavy:[.18,1,.91],
 storm:[.31,1,1],moon:[1,0,0]
};
function selectWeather(key){
 sceneWeather=key;
 $('conditions').value=key;
 if(!key){
  rain.mode=0;rain.alert=false;rain.age=0;rain.until=0;
  $('weather').dataset.mode='Auto';$('weather').title='Weather · Auto';$('weather').setAttribute('aria-label','Weather Auto');
  return
 }
 const [hour,cloud,wet]=weatherViews[key];
 clockFraction=hour;night=smooth(hour);setTime(+(hour>.3));StreetLife.checkDaylight();
 Object.assign(rain,{age:wet?0:-1,alert:!!wet,cover:cloud,cloud:cloud,strength:wet,wet,damp:wet?1:0});
 $('weather').dataset.mode=wet?'Rain':'Clear';
 $('weather').title=$('conditions').selectedOptions[0].textContent;
 $('weather').setAttribute('aria-label',$('weather').title);
 if(key==='storm')StreetLife.storm.wait=1.4
}
$('conditions').onchange=e=>selectWeather(e.target.value);
function sunStep(dt){
 if(sceneWeather){
  const [hour,cover,wet]=weatherViews[sceneWeather];
  clockFraction=hour;night=smooth(hour);rain.cover=cover;rain.wet=wet;rain.damp=wet?1:0;rain.alert=wet>0;
  if(wet)rain.age+=dt;
  if(sceneWeather==='wind')breeze.force=.8+.2*sin(t);
  nightVisitor(dt);return
 }
 clockFraction=clamp(clockFraction+(timeGoal?dt:-dt)/45,0,1);
 night=smooth(clockFraction);
 if(clockFraction===timeGoal){
  stillTime+=dt;
  if(stillTime>=(timeGoal?110:175))setTime(1-timeGoal)
 }
 weatherStep(dt);nightVisitor(dt)
}
function addPerson(model,name,x,y,u=54){
 let a=Object.assign(actor(x,y,name,u),{model});people.push(a);return a
}
let spectre;
function weatherStep(dt){
 const r=rain;
 if(r.age<0&&r.mode!==2&&(r.mode===1||(r.until-=dt)<=0)){
  r.age=0;r.until=36+Math.random()*17;r.alert=true;r.spawn=false
 }
 if(r.age>=0)r.age+=dt;
 if(r.mode===2||r.mode===0&&r.age>r.until)r.alert=false;
 if(r.mode===1)r.alert=true;
 const step=(k,desired,dur)=>{r[k]=sat(r[k]+clamp(desired-r[k],-dt/dur,dt/dur))};
 step('cloud',r.alert?1:0,r.alert?9:14);
 r.cover=smooth(r.cloud);
 // Cloud build precedes drops. Wet stone outlasts the shower.
 const wet=r.alert&&r.cover>.945&&play.reel>=4.78;
 step('strength',wet?1:0,wet?7:4);
 r.wet=smooth(r.strength)*(.83+.115*sin(r.age*.36)+.055*cos(r.age*.91));
 step('damp',r.wet>.055?1:0,r.wet>.055?11:45);
 if(!r.alert&&r.age>=0&&r.cover<.001){r.age=-1;r.until=85+Math.random()*75}
}
// The Falcha platform is raised. Approach its steps before turning into
// the dry bays. The middle landing stays clear for people passing through.
const dryBed=2045;
function rainDen(h,d,dt){
 if(!h.sheltered&&rain.wet>.045){
  h.leaving=false;h.sheltered=true;h.awakeIn=d.sleep>.25?.68:.13;d.wait=0;
  if(['meet','growl','gallop'].includes(h.mode)){h.mode='home';h.time=0}
 }
 if(!h.sheltered)return;
 h.awakeIn=Math.max(0,h.awakeIn-dt);
 if(!rain.alert&&rain.wet<.01&&!h.bed){
  h.sheltered=false;h.leaving=Math.abs(h.dog-dryBed)<158;h.stand=.58;d.action='listen';d.wait=1.65;h.outing=false;h.next=28;
 }
}
function landedNear(x,y,r){
 return t-(hero.thud??-10)<.16&&Math.abs(hero.landingX-x)<r&&Math.abs(hero.landingY-y)<95
}
function changePerch(b){
 const places=[[241,207],[469,181],[709,284],[828,202],[994,247],[1211,149],[1520,186],[1639,387],[1830,344],[2126,296],[2339,255],[2631,188]];
 const choices=places.filter(([x,y])=>Math.abs(x-b.x)>135&&Math.abs(x-b.x)<684&&!catThreat(x,y)&&!feed.crows.some(a=>Math.abs(a.home[0]-x)<69)&&Math.abs(hero.x-x)+Math.abs(hero.y-y)>83);
 if(!choices.length)return false;
 const target=choices[Math.floor(Math.random()*choices.length)];
 b.home=target;b.f=target[0]>b.x?1:-1;b.fade=1;
 b.trip={x:b.x,y:b.y,tx:target[0],ty:target[1],age:0,length:1.06+Math.abs(target[0]-b.x)/316,arch:48+Math.random()*59,local:true};
 b.until=t+b.trip.length+6+Math.random()*11;return true
}
function streetside(dt){
 for(const a of people){
  if(a.hidden||a.broom||a.hook||a.oil||a.alley)continue;
  const jump=!hero.ground&&!hero.climb&&Math.abs(hero.x-a.x)<128&&hero.y<a.y-32&&hero.y>a.y-262;
  const sees=spectre.opacity>.21&&Math.abs(a.x-spectre.x)<395;
  const eye=jump?hero.x:sees?spectre.x:a.friend?.x;
  const alert=sees&&!jump;
  damp(a,'watch',eye!=null?clamp((eye-a.x)*.47-a.yaw*.35,-36,36):0,8,dt);
  damp(a,'upward',jump?-21:alert?-(13+2*a.seed):0,8,dt);
  damp(a,'shy',alert&&!a.load&&!a.fixed&&a.seed>4?.84:0,6,dt);
 }
 for(const a of errands)if(a.friend){
  if(t>a.until||a.friend.hidden||rain.alert||a.hidden){a.friend=null;a.wave=0;continue}
  a.wave=a.handJob||a.lamp?0:windowed(a.until-t,.02,.93,.22)
 }
 if(t<(play.greetAt??3)||rain.alert)return;
 for(let i=0;i<errands.length;i++){
  const a=errands[i];if(a.hidden||a.friend||a.fixed||a.state!=='go'&&a.state!=='leave')continue;
  for(let j=i+1;j<errands.length;j++){
   const b=errands[j],gap=Math.abs(a.x-b.x);
   if(b.hidden||b.fixed||b.friend||Math.abs(a.y-b.y)>83||gap<49||gap>100||a.v*b.v>=0)continue;
   a.friend=b;b.friend=a;a.until=b.until=t+1.16;play.greetAt=t+9+Math.random()*6;return
  }
 }
}
function shelterVisitors(dt){
 for(const a of rain.court){
  const enter=rain.wet>.32&&rain.alert,leave=rain.wet<.10&&!rain.alert;
  if(a.hidden){
   if(!enter)continue;
   a.state='arrive';a.hidden=false
  }
  if(leave)a.state='out';
  if(a.state==='arrive'){
   const close=smooth((190-Math.abs(a.x-a.spot))/165);
   a.fixed=close>.09;
   if(walk(a,a.spot,lerp(a.lane,491,close),129,dt))a.state='safe'
  }else if(a.state==='safe'){
   stillAt(a,dt,a.f*32);a.look=18*sin(t*1.2+a.seed);a.fixed=true
  }else{
   a.fixed=a.y<558;
   if(walk(a,a.home,a.lane,106,dt)){a.hidden=true;a.fixed=false}
  }
  a.inside=a.y<526
 }
}
// Each grouping belongs to one physical stone threshold. The two falcha
// keepers approach from opposite ends. Doorstep pairs are lit in sequence.
function lampsInit(){
 for(const l of hooks){l.bowls=[];l.pala=null}
 for(const [i,left,right,y,roof] of [[1,1259,1332,490,false],[2,1737,2169,491,true],[4,2667,2756,474,false],[5,-699,-628,522,true],[6,-44,41,524,true]]){
  for(const f of [1,-1]){
   const x=f===1?left:right,l=hooks[i+(i===2&&f<0?1:0)];
   const p={x,y,f,roof,wx:x+4.05*f,wy:y-2.825,lit:false,light:0,smoke:-10};
   l.bowls.push(p);l.pala??=p
  }
 }
 rain.court=[['Rupa',1,(porticoPosts[0]+porticoPosts[1])/2,599],['Sujan',-1,(porticoPosts[2]+porticoPosts[3])/2,635]].map(([model,f,spot,lane],i)=>{
  const home=f===1?WEST_EXIT:2930;
  return Object.assign(addPerson(model,'Refuge'+i,home,lane,51),{home,f,spot,lane,hidden:true,yaw:f*70})
 })
}
function attendOil(a,dt){
 const l=a.hook;
 for(const p of l.bowls){
  if(p.lit&&((!p.roof&&rain.wet>.065)||night<.22)){p.lit=false;p.smoke=t}
  damp(p,'light',+p.lit,p.lit?7:17,dt)
 }
 const wants=p=>night>.36&&(p.roof||rain.wet<=.065)&&!p.lit;
 if(l.lit&&(a.state==='return'||a.state==='off')){
  const next=l.bowls.find(wants);
  if(next){a.wick=next;a.hidden=false;a.state='oil';a.age=0;a.tend=0;a.nod=0}
 }
 if(a.state!=='oil'&&a.state!=='wick')return false;
 const p=a.wick,needs=wants(p);
 const f=-p.f,x=p.wx-f*24,y=p.y+11;
 a.lamp=1;a.age+=dt;a.oil=true;
 if(a.state==='oil'){
  const q=smooth((155-Math.abs(a.x-x))/122);
  a.fixed=q>.12;
  if(walk(a,x,lerp(562,y,q),115,dt)){
   a.state='wick';a.age=0
  }
 }else{
  stillAt(a,dt,72*f);
  const r=windowed(a.age,0,1.21,.61);a.low=.84*r;a.nod=26*r;
  a.grasp={x:p.wx-6*f,y:p.wy-2,depth:-.11,side:-1,w:r,angle:22};
  if(a.age>1&&needs)p.lit=true
 }
 if(a.state==='wick'&&a.age>1.94||a.state==='oil'&&!needs){
  a.fixed=false;a.oil=false;a.low=a.nod=0;a.grasp=null;a.state='return';a.age=0
 }
 return true
}
function wickPower(p){
 return p.light*(.93+.045*sin(t*13.2+p.x)+.025*cos(t*22.8+p.x*.42))
}
function palaArt(p){
 const {x,y,f,wx,wy}=p;
 layer(y,x,46,'paalcha',()=>{
  const k=wickPower(p);
  if(k>.015){
   poolLight(wx,y,19,.38*k);litPoint(wx,wy);
   c.save();c.globalCompositeOperation='screen';halo(wx,wy,21,k*.15,'#ff8931');c.restore()
  }
  shadow(x,y+.36,5.5,.96,.95);
  flat(x-27,y-52,54,62,()=>{
   c.save();c.translate(x,y);c.scale(.5*f,.5);
   const clay=c.createLinearGradient(-2,-5,0,.15);clay.addColorStop(0,'#cd7040');clay.addColorStop(.44,'#984525');clay.addColorStop(1,'#421e18');
   c.fillStyle=clay;c.beginPath();c.moveTo(-8,-4.2);c.bezierCurveTo(-6,.66,3.1,2.5,8.7,-5.18);c.closePath();c.fill();
   c.fillStyle='#612616';c.beginPath();c.moveTo(8.65,-5.2);c.bezierCurveTo(4,-5.4,3,-6.34,-1,-6.21);
   c.bezierCurveTo(-11,-6.07,-10,-2.28,-1,-2.21);c.bezierCurveTo(4,-2.2,5,-4.32,8.65,-5.2);c.fill();
   c.strokeStyle='#df8853';c.lineWidth=.77;c.stroke();
   for(let j=0;j<10;j++){const q=j*.206-.94;line(-1+6*sin(q),-2.0-q*q*1.52,-.51+6*sin(q),-2.48-q*q*1.41,'#69331c',.4)}
   c.fillStyle='#301912';c.beginPath();c.ellipse(-.73,-4.21,5.58,1.15,0,0,TAU2);c.fill();
   c.lineCap='round';c.strokeStyle='#e1ac76';c.lineWidth=1.02;
   c.beginPath();c.moveTo(1,-4.24);c.bezierCurveTo(4,-4.13,6.5,-5.67,7.6,-5.34);c.stroke();
   line(7.14,-5.32,8.1,-5.65,'#201214',.97);
   c.translate(8.1,-5.65);
   if(k>.005){
    c.globalCompositeOperation='screen';halo(0,-2,15,.59*k,'#ff8626');
    c.globalAlpha=k;line(-6,2,-2.85,1.26,'#ffbf48',.88);
    const h=6.84+.85*sin(13*t+x)+.41*sin(8.26*t+x*.12),bend=f*(1.6*breeze.force+.62*sin(5*t)+.51*sin(13*t+x));
    const flame=c.createLinearGradient(0,0,0,-h);
    flame.addColorStop(0,'#ffac35');flame.addColorStop(.33,'#ffdd68');flame.addColorStop(.81,'#ff9418');flame.addColorStop(1,'#fc721c55');
    c.fillStyle=flame;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-3.09,-1.56,bend-1.14,-h*.65,bend,-h);
    c.bezierCurveTo(bend*.77,-h*.69,3.44,-1.24,0,0);c.fill();
    c.fillStyle='#fff8cd';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-1.94,-1.64,bend*.29,-h*.61);c.quadraticCurveTo(1.67,-1.5,0,0);c.fill()
   }
   if(night>.1&&k<.65){c.globalAlpha=1;c.globalCompositeOperation='source-atop';c.fillStyle='rgba(10,15,30,'+night*(.63-.75*k)+')';c.fillRect(-17,-4,20,10)}
   const u=t-p.smoke;
   if(u>=0&&u<2.16)for(let i=0;i<8;i++){
    const q=(u-.069*i)/1.65;if(q<0||q>1)continue;
    halo(f*(q*(6+12*breeze.force)+sin(q*8+i*.25)*q*4),-q*38,1.3+q*5,.34*(1-q),'#c6ced4')
   }
   c.restore()
  })
 })
}

function rainPeople(dt){
 const r=rain;
 if(r.wet>.02&&r.alert&&r.guests.length===0&&(!r.spawn||r.age>38)){
  r.tint=((r.tint??Math.floor(Math.random()*6))+1)%6;r.spawn=true;const left=cam<800;
  for(let j=0;j<2;j++){
   let a=addPerson(j?'Rupa':'Sujan','Rain'+j,left?WEST_EXIT-147*j:2908+147*j,606+43*j);
   a.canopy=(r.tint+3*j)%clothColors.length;a.umbrella=0;a.shelter=left?2921:WEST_EXIT;a.yaw=left?63:-63;
   r.guests.push(a)
  }
 }
 for(let a of r.guests){
  a.lamp=night>.37&&a.umbrella<.01?1:0;
  damp(a,'umbrella',+(r.alert||r.wet>.05),3.5,dt);
  if(walk(a,a.shelter,a.y,night>.36?109:98,dt)){
   a.hidden=true;people=people.filter(p=>p!==a)
  }
 }
 r.guests=r.guests.filter(a=>!a.hidden)
}
const clothColors=[
 ['#545660','#252731','#14161f'],['#465b74','#203551','#141b2f'],
 ['#6b605e','#42363f','#221d29'],['#656957','#373f33','#1b2123'],
 ['#755059','#55313e','#2b1822'],['#58676c','#334852','#142331']
];
const brollies=[];
function clothDome(id){
 if(brollies[id])return brollies[id];
 const k=mistSheet(336,144),[shine,base,shade]=clothColors[id];
 k.scale(3.5,3.5);k.translate(48,4);
 k.fillStyle=shade;k.beginPath();k.ellipse(0,29,44,6,0,0,pi*2);k.fill();
 for(let j=0;j<6;j++){
  const x=44*cos(pi*j/6),u=44*cos(pi*(j+1)/6);
  const y=30+6*sin(j*pi/6),v=30+6*sin((j+1)*pi/6);
  const color=k.createLinearGradient(0,0,(u+x)*.29,35);
  color.addColorStop(0,shine);color.addColorStop(.67,j===4?shine:base);color.addColorStop(1,shade);
  k.beginPath();k.moveTo(0,0);k.bezierCurveTo(.53*x,.5,.95*x,14,x,y);
  k.quadraticCurveTo((u+x)/2,.5*(y+v)-3,u,v);
  k.bezierCurveTo(.95*u,14,.53*u,.5,0,0);k.fillStyle=color;k.strokeStyle=shade;k.lineWidth=.55;k.stroke();k.fill();
  k.beginPath();k.moveTo(-.3,0);k.bezierCurveTo(.53*x-.5,.5,.95*x-.5,14,x-.3,y-.45);
  k.lineWidth=.39;k.strokeStyle='#d1e3f74b';k.stroke();
  if(j===5){k.strokeStyle='#bcd7e8a6';k.lineWidth=.68;k.beginPath();k.moveTo(0,0);k.bezierCurveTo(.53*u,.5,.95*u,14,u,v);k.stroke()}
 }
 k.fillStyle=shade;k.fillRect(-.9,-3,1.8,4);k.fillStyle='#b7c1cc';k.fillRect(-1,-3,1.9,.7);
 for(let j=0;j<68;j++){
  const x=38*sin(j*1.83),y=5+.015*x*x+(.5+.5*cos(3.14*j*.38))*(25-.015*x*x);
  k.fillStyle=j%4?'#aabccc42':'#e6f4ff83';k.fillRect(x,y,.48,.64)
 }
 return brollies[id]=k.canvas
}
function canopyShape(a,k){
 // Scale against the walker's height while retaining the palm as the pivot.
 const scale=a.u/55;
 return {sx:scale*(.09+.91*k)*.55,sy:scale*(1.11-.11*k)*.54,top:-(41+10.5*k)*scale}
}
function umbrella(a,p){
 const [x,y]=p,k=smooth(a.umbrella),s=Math.sign(a.yaw);
 const {sx,sy,top}=canopyShape(a,k);
 const tilt=-s*.105+.016*sin(a.phase*TAU2)+breeze.force*.022;
 if(reflectPass){
  const g=reflectPass,base=a.y+a.dy;
  g.save();g.translate(x,base);g.scale(1,-.89);g.translate(0,y-base);g.rotate(tilt);
  g.fillStyle='#141a26';g.fillRect(-.9,top,1.8,-top);g.translate(0,top);
  g.scale(sx,sy);g.globalAlpha=.77;g.drawImage(clothDome(a.canopy),-48,-4,96,41.14);g.restore()
 }
 flat(x-63,y-86,126,116,()=>{
  c.save();c.translate(x,y);c.rotate(tilt);
  c.globalAlpha=smooth(a.umbrella*4);

  line(.3,top,0,5,'#101620',1.87);line(-.6,top,-.6,1,'#9eabb8',.45);
  c.strokeStyle='#322328';c.lineWidth=2.5;c.lineCap='round';c.beginPath();c.moveTo(0,-2);c.lineTo(0,4);c.bezierCurveTo(0,8,4,8,4,4);c.stroke();
  c.translate(0,top);c.scale(sx,sy);
  c.drawImage(clothDome(a.canopy),-48,-4,96,41.14);
  darkRect(-48,-4,96,41,night*.52);
  for(let i=0;i<5;i++){
   let age=(t*2.9+i*.29)%1,px=44*cos(i*pi/4);
   if(Math.abs(px)<24)continue;
   c.globalAlpha=rain.wet*(1-age)*k;
   line(px,31+20*age*age,px-.5,32+20*age*age,'#d6eeff',.8)
  }
  c.restore()
 })
}

// In the painting the sky is visible through hundreds of leaf-sized gaps.
// Precompute the storm grade once, including the view down the narrow lane.
function stormPlate(){
 const {plate,scale}=backdrop;
 const g=mistSheet(plate.width,plate.height,true);
 g.drawImage(plate,0,0);
 const im=g.getImageData(0,0,plate.width,plate.height),p=im.data;
 for(let y=0,k=0;y<plate.height;y++){
  const h=y/scale+high,far=smooth((360-h)/118),top=smooth((-140-h)/113);
  for(let x=0;x<plate.width;x++,k+=4){
   const r=p[k],v=p[k+1],b=p[k+2];
   const sky=Math.max(top,far*Math.max(smooth((b-r+9)/30)*smooth((b-94)/80),smooth((Math.min(v,b)-146)/56)));
   StreetLight.stormPixel(p,k,r,v,b,sky)
  }
 }
 g.putImageData(im,0,0);
 return backdrop.overcast=g.canvas
}
function overcast(){
 if(!rain.cover)return;
 const {scale}=backdrop;
 const cloudy=backdrop.overcast||stormPlate();
 c.save();c.globalAlpha=rain.cover>.999?1:rain.cover;
 if(flash>0)c.drawImage(cloudy,WEST,high,cloudy.width/scale,cloudy.height/scale);
 else{
  c.resetTransform();
  c.drawImage(cloudy,Math.round((WEST-cam)*scale),Math.round((high+Math.round(liftView)+padY)*scale))
 }
 c.restore();

}

// Depressions are fixed in street coordinates. Their outlines emerge as
// the stone saturates, then recede as drainage and evaporation take over.
const basins=[[-910,632,70,17],[-843,561,99,8],[-659,668,132,16],[-504,599,158,21],[-343,706,79,8],[-254,574,113,12],[-82,663,94,14],[51,601,81,8],[248,586,96,9],[391,666,152,19],[487,580,91,10],[608,621,138,17],[757,698,153,16],[814,589,92,11],[975,642,182,14],[1086,573,114,10],[1241,690,190,22],[1381,603,183,19],[1602,660,207,15],[1711,574,118,12],[1880,621,142,22],[2100,698,202,18],[2188,588,154,15],[2366,654,164,21],[2490,605,93,10],[2653,575,105,12],[2730,694,189,24]];
let streetsheet;
function floorMaps(){
 if(streetsheet)return streetsheet;
 const w=Math.ceil(span*.5),h=110,b=mistSheet(w,h,true),g=mistSheet(w,h);
 for(const [x,y,l,r]of basins){
  b.save();b.translate((x-WEST)/2,(y-535)/2);b.scale(l*.62,r*.71);
  const f=b.createRadialGradient(0,0,0,0,0,1);f.addColorStop(0,'#fff');f.addColorStop(.49,'#ffffffec');f.addColorStop(1,'#ffffff00');b.fillStyle=f;b.fillRect(-1,-1,2,2);b.restore()
 }
 let a=b.getImageData(0,0,w,h),raw=a.data.slice();
 for(let i=0;i<w*h;i++){
  const x=i%w,y=(i/w)|0;
  const n=.114*sin(.147*x+.9*y)+.142*sin(x*.052-y*1.78)+.066*sin(.37*x-y*4.23)+.039*sin(x*3.6+y*.48);
  const sx=clamp(x+Math.round(6*sin(x*.087+y*.42)+4*sin(y*.81+x*.04)),0,w-1),sy=clamp(y+Math.round(1.83*sin(x*.054)+.98*sin(x*.21+y*.13)),0,h-1);
  const m=raw[4*(sy*w+sx)+3]/255;
  a.data[4*i+3]=255*sat(m*(.95+n*1.2)+.09*(.66+n))*smooth(y/10)*smooth((h-y)/19)
 }
 b.putImageData(a,0,0);
 // Include the projected valley in the surface used by both water renderers.
 const scale=.5,atlas=mistSheet(w,Math.ceil((750-high)*scale));
 atlas.drawImage(backdrop.plate,0,0,w,atlas.canvas.height);
 atlas.save();atlas.setTransform(scale,0,0,scale,-WEST*scale,-high*scale);
 atlas.restore();
 const plate=atlas.canvas;
 for(let i=0;i<h;i++){
  const sy=(540-high-i*3.02+2*sin(i*.9))*scale;
  g.drawImage(plate,0,sy,plate.width,4*scale,1.8*sin(2*i)+1.35*sin(i*4.7),i,w,1)
 }
 g.globalCompositeOperation='saturation';g.fillStyle='rgba(118,118,118,.5)';g.fillRect(0,0,w,h);
 g.globalCompositeOperation='source-atop';g.fillStyle='#46597547';g.fillRect(0,0,w,h);
 g.globalCompositeOperation='destination-in';g.drawImage(b.canvas,0,0);
 return streetsheet={facade:plate,mirror:g.canvas,mask:b.canvas,pass:mistSheet(w,h)}
}
let reflectPass=null;
const waterFrame={pond:false,street:0,shade:0};
const footprints=Array.from({length:28},()=>({time:-10}));
let nextStep=0;
function wetStep(foot,x,y,h,player){
 const landed=foot.above;
 foot.above=h>.067;
 if(!landed||foot.above||t>=foot.contact&&t-foot.contact<.22||y<551||y>712)return;
 foot.contact=t;
 const r=footprints[nextStep++%footprints.length];
 r.x=x;r.y=y;r.time=t;r.scale=basins.some(([px,py,w,h])=>((x-px)/w)**2+((y-py)/h)**2<1)?1:.55;
 if(player&&Math.abs(hero.vx)>18){
  if(r.scale===1)hero.wetUntil=t+2.15;
  if(hero.wetUntil>t&&t-(hero.stepAt??-1)>.095){
   hero.stepAt=t;Object.assign(stamps[stampIndex++%stamps.length],{age:t,x,y,f:hero.f})
  }
 }
}
function wakes(){
 c.save();c.strokeStyle='#c5d8e5';c.lineWidth=.93;
 for(const v of footprints){
  const p=(t-v.time)*1.82;
  if(p<0||p>1)continue;
  c.globalAlpha=rain.damp*.75*(1-p)*v.scale;
  c.beginPath();c.ellipse(v.x,v.y,2+p*19*v.scale,.71+3.8*p*v.scale,0,0,TAU2);c.stroke();
  if(p<.5)for(let i=-3;i<=3;i++){
   const dx=p*i*12*v.scale,dy=(29+16*sin(i*2.2))*p*(1-2*p)*v.scale;
   line(v.x+dx,v.y-dy,v.x+dx+.65,v.y-dy+1.67,'#ceebff',1.09)
  }
 }
 c.restore()
}

// Keep the reflection separate from the ink and meshes. This frame's solved
// joints, hand props and flames all write to one half-scale street texture.
const contacts=new Float32Array(32);
let rippleCount=0;
function disturbance(x,y,r,strength){
 if(rippleCount>=8||strength<=.002||x<cam-26||x>cam+W+26)return;
 const i=4*rippleCount++;
 contacts[i]=x;contacts[i+1]=y;contacts[i+2]=r;contacts[i+3]=strength
}
function rainCrown(j){
 const [ox,oy,l,r]=basins[j%basins.length];
 const time=t*(1.08+.33*sin(j*35))+j*.3714,p=time%1,seed=Math.floor(time)+j*54.5;
 return [ox+l*.87*sin(seed*7.17),oy+r*.8*cos(seed*12.32),p]
}
function poolGlint(x,y,power,moon=false){
 const k=reflectPass;
 if(!k||power<.005||x<cam-58||x>cam+W+58)return;
 k.save();k.translate(x,Math.max(548,y));k.scale(moon?1.89:.67,moon?3.7:2.66);
 let g=k.createRadialGradient(0,17,0,0,17,31);
 g.addColorStop(0,moon?'#c4ddff':'#ffd691');g.addColorStop(.32,moon?'#8dacec7c':'#ff9b4189');g.addColorStop(1,moon?'#84a3dc00':'#ff6e3700');
 k.globalAlpha=power*.66;k.fillStyle=g;k.fillRect(-32,-15,64,64);
 k.fillStyle=moon?'#e1efff':'#ffe1ae';
 for(let i=0;i<16;i++){
  const p=i/16;k.globalAlpha=power*(1-p)*(.6+.32*sin(t*6+i+x));
  k.fillRect(sin(t*1.6+i*43)*6-4-p*5,1+i*2.24,7+p*12,.84)
 }
 k.restore()
}
function mirrorPerson(a,x,y,u,player){
 const k=reflectPass,base=player?G:y;
 if(!k||base<504||base>716||a.inside||y<422||x<cam-92||x>cam+W+92)return;
 const stamp=a.stamp,fx=.89;
 k.save();k.translate(x,base+(base-y)*fx);k.scale(u,u*fx);
 k.globalAlpha=player?.94:.78;k.fillStyle=night>.44?'#080d1d':'#141624';k.fill(stamp.body);
 if(player||a.model==='Rupa'){k.fillStyle='#843326';k.fill(stamp.silk)}
 if(stamp.cargo){
  const q=stamp.cargo;k.fillStyle=a.item==='gagri'?'#af6336':'#795443';
  k.beginPath();k.ellipse(q[0],q[1],.189,.145,0,0,TAU2);k.fill()
 }
 k.restore()
}
function mirrorObject(x,y,w,h,floor,colour){
 if(!reflectPass||floor<514)return;
 const k=reflectPass;
 k.save();k.fillStyle=colour;k.globalAlpha=.72;k.beginPath();k.ellipse(x,floor+(floor-y)*.89,w*.42,h*.37,0,0,TAU2);k.fill();k.restore()
}
function wetBricks(){
 const d=rain.damp,f=waterFrame;
 reflectPass=null;f.wet=d;f.pond=cam<620&&cam+W>456&&!play.wellEmpty&&wellStep().s.inStream;
 contacts.fill(0);rippleCount=0;f.contacts=contacts;
 if(!graphics&&cam<608&&cam+W>456&&liftView<226){
  c.save();c.beginPath();c.moveTo(476,512);c.lineTo(588,512);c.lineTo(608,543);c.lineTo(456,543);c.closePath();c.clip();
  c.globalCompositeOperation='screen';
  const mx=521+9*sin(t*.032);
  for(let i=0;i<14;i++){
   const x=mx+9*sin(t*2.2+i*1.8),y=513+2.1*i;
   c.globalAlpha=.10*(1-night)+(.12+.37*heavens.visibility)*night;
   line(x-5,y,x+5+4*sin(i*2.6+t),y-.4,'#b6dfff',.76)
  }
  c.restore()
 }
 if(d<.001||liftView>224)return;
 const map=floorMaps(),k=reflectPass=map.pass;
 k.clearRect(0,0,k.canvas.width,k.canvas.height);
 k.save();k.setTransform(.5,0,0,.5,-WEST*.5,-267.5);
 c.save();
 const water=c.createLinearGradient(0,532,0,742);
 water.addColorStop(0,'#26334400');water.addColorStop(.32,'#17263883');water.addColorStop(1,'#101d32a6');
 c.globalAlpha=d;c.fillStyle=water;c.fillRect(cam-1,532,W+2,218);
 if(!graphics){
  c.globalAlpha=d*(.52-.41*night);c.drawImage(map.mirror,WEST,535,span,220);
  c.globalAlpha=d*(.10-.045*night);c.drawImage(map.mask,WEST,535,span,220)
 }
 c.restore();
 // Only draw actual folding leaves. The atlas has transparent space between them.
 for(const s of stalls){
  if(!s.door||!s.shutterCanvas||s.left+s.w<cam||s.left>cam+W)continue;
  k.save();k.translate(s.left,550);k.scale(1,-1.25);k.globalAlpha=.61*(1-.72*night);
  k.drawImage(s.shutterCanvas.canvas,0,s.top-s.bottom,s.w,s.bottom-s.top);k.restore()
 }
 if(night>.05){
  StreetLife.glints();
  for(const l of fixtures)if(l.glow)poolGlint(l.dx,548+(548-l.dy)*.79,l.glow*.58);
  for(const h of hooks)for(const p of h.bowls)poolGlint(p.wx,552+(536-p.wy)*.64,wickPower(p)*.79);
  poolGlint(heavens.x,591,heavens.visibility*.72,true)
 }
}
function finishWater(){
 const k=reflectPass;if(!k)return;
 reflectPass=null;k.restore();
 const map=floorMaps(),d=rain.damp;
 for(let j=0;j<footprints.length&&rippleCount<4;j++){
  const v=footprints[(nextStep+footprints.length-1-j)%footprints.length],p=(t-v.time)*1.82;
  if(p>=0&&p<1)disturbance(v.x,v.y,2+p*19*v.scale,(1-p)*v.scale)
 }
 if(rain.wet>.02)for(let j=0;j<116&&rippleCount<8;j++){
  const [x,y,p]=rainCrown(j);
  disturbance(x,y,.68+13*p,.44*(1-p)*rain.wet)
 }
 if(graphics)return;
 const srcX=Math.max(0,(cam-WEST-4)*.5),sizeX=Math.min(k.canvas.width-srcX,W*.5+5);
 // Limit the expensive full-alpha composite to the camera plus a ripple margin.
 k.save();k.beginPath();k.rect(Math.floor(srcX)-24,0,Math.ceil(sizeX)+50,k.canvas.height);k.clip();
 k.globalCompositeOperation='destination-in';k.drawImage(map.mask,0,0);k.restore();
 c.save();c.globalAlpha=d;
 // Horizontal bands break up the inverted image. Sample fresh local wave
 // crests at the contact positions, without copying the full viewport.
 for(let v=0;v<110;v+=4){
  const off=(.54+1.25*rain.wet)*sin(2.45*t+v*.83);
  c.drawImage(k.canvas,srcX,v,sizeX,4,WEST+srcX*2+off,535+2*v,sizeX*2,8)
 }
 for(let i=0;i<rippleCount*4;i+=4){
  const x=contacts[i],y=contacts[i+1],r=contacts[i+2],a=contacts[i+3];
  c.globalAlpha=d*.92*a;
  c.drawImage(k.canvas,(x-WEST-r)/2,(y-535-r*.28)/2,r,.28*r,x-r+a*6,y-.28*r,2*r,.56*r)
 }
 c.globalCompositeOperation='screen';
 for(let i=0;i<basins.length;i++){
  const [x,y,l,r]=basins[i];if(x<cam-l||x>cam+W+l)continue;
  c.globalAlpha=(.16-.072*night)*d;c.strokeStyle='#b4d0eb';c.lineWidth=.72;c.beginPath();
  for(let j=0;j<5;j++){
   const q=t*(.94+.19*cos(i))+i*.062+j*1.68,dx=x+sin(i*49+j*21)*l*.69,dy=y+sin(i+j*76)*r*.76;
   c.moveTo(dx-13+4*sin(q),dy);c.lineTo(dx+8+7*sin(q*2),dy-.52)
  }
  c.stroke()
 }
 c.restore()
}
function drawWetActors(){
 if(!reflectPass){paintActors();return}
 if(graphics){paintActors();finishWater();return}
 const base=c;
 let k=drawWetActors.sheet;
 if(!k||k.canvas.width!==canvas.width||k.canvas.height!==canvas.height)k=drawWetActors.sheet=mistSheet(canvas.width,canvas.height);
 const transform=base.getTransform();
 k.resetTransform();k.clearRect(0,0,canvas.width,canvas.height);k.setTransform(transform);c=k;
 try{paintActors()}finally{c=base}
 finishWater();
 c.save();c.resetTransform();c.drawImage(k.canvas,0,0);c.restore()
}
const awnings=[[-858,396,-607],[-101,393,376],[807,387,1128],[1470,390,1657],[1660,345,2224],[2228,311,2462],[2553,319,2809]];
// The slow-moving rain streaks and splashes can share a 30 Hz exposure.
// Keep input, character movement, lighting and contact ripples at full rate.
function showers(){
 if(graphics||flash>0){rainField();return}
 // When software frames run long, scale only this translucent layer.
 // A wet spell keeps the same sheet, without resizing on every gust.
 if(seenFPS>0&&seenFPS<51)showers.light=true;
 const base=c,m=c.getTransform(),w=showers.light?Math.min(960,canvas.width):canvas.width,h=Math.round(w*canvas.height/canvas.width);
 const ratio=w/canvas.width;
 const sheet=showers.layer;
 if(!sheet||sheet.canvas.width!==w||sheet.canvas.height!==h)showers.layer=mistSheet(w,h);
 const k=showers.layer;
 const frame=Math.floor(t*(showers.light?22:30));
 if(k.frame!==frame||Math.abs(k.pan-cam)>18||Math.abs(k.lift-liftView)>18||Math.abs(k.wet-rain.wet)>.05){
  k.frame=frame;k.pan=cam;k.lift=liftView;k.wet=rain.wet;
  k.resetTransform();k.clearRect(0,0,w,h);
  k.setTransform(m.a*ratio,m.b*ratio,m.c*ratio,m.d*ratio,m.e*ratio,m.f*ratio);
  c=k;try{rainField()}finally{c=base}
 }
 c.save();c.resetTransform();c.drawImage(k.canvas,0,0,canvas.width,canvas.height);c.restore()
}
function rainField(){
 const lightPass=!graphics&&showers.light;
 const wet=rain.wet,wind=23+29*breeze.force+9*sin(t*.66);
 c.save();
 // Different distances to camera, same gust field.
 for(let layer=0;layer<(3);layer++){
  c.beginPath();c.strokeStyle=['#c0d4ea','#d1e1f2','#e7f1ff'][layer];c.lineWidth=.56+.29*layer;
  c.globalAlpha=(.29+.065*layer)*wet*(1-.33*night);
  const n=(lightPass?208:249)-layer*(lightPass?52:66),v=540+layer*147;
  for(let i=0;i<n;i++){
   let x=cam-36+((i*297.38+421*layer+span*180-t*(100+layer*21)-breeze.angle*24-cam*(1+.14*layer))%(W+90)+(W+90))%(W+90);
   let y=(i*275.63+t*(v+i%7*17)+layer*121.8)%1340-591;
   if(y+liftView<-135||y+liftView>749||x<cam-2||x>cam+W+10)continue;
   if(y>343&&y<537&&awnings.some(a=>x>a[0]&&x<a[2]&&y>a[1]))continue;
   if(y>401&&rain.guests.some(a=>a.umbrella>.54&&Math.abs(x-a.x-a.dx)<30*a.u/55&&y>a.y-1.72*a.u&&y<a.y))continue;
   const h=5+layer*4+i%9;
   c.moveTo(x,y);c.lineTo(x-wind*h*.006,y+h)
  }
  c.stroke()
 }
 if(liftView<320){
  c.globalAlpha=wet*.44;c.strokeStyle='#ddf3ff';c.lineWidth=.81;c.beginPath();
  for(const [x,y,right] of awnings){
   if(x>cam+W||right<cam)continue;
   for(let j=0;j<(20);j++){
    const p=(t*(1.37+j%4*.11)+j*.713)%1,xx=x+(right-x)*(.5+.48*sin(j*18.41+x));
    const yy=y+Math.max(0,538-y)*p*p;
    c.moveTo(xx,yy);c.lineTo(xx-p,yy+1.6+6*p)
   }
  }
  c.stroke();
  // Ballistic crown droplets expand into successively wider, fainter rings.
  for(let j=0;j<(lightPass?82:116);j++){
   const [ox,oy,l,r]=basins[j%basins.length];
   if(ox<cam-l||ox>cam+W+l)continue;
   const [x,y,p]=rainCrown(j);
   c.globalAlpha=wet*(1-p)*(.64-.25*night);c.strokeStyle='#c1dae9';c.lineWidth=.73;
   c.beginPath();c.ellipse(x,y,.68+13*p,.26+2.7*p,.028*sin(j),0,TAU2);c.stroke();
   if(p<.31){
    const q=p/.31;
    for(let b=-1;b<=1;b++){
     const xx=x+q*(b*6+sin(j)-2),yy=y-q*(1-q)*(14+20*cos(j*4+b)**2);
     line(xx,yy,xx-.46,yy+1.65,'#e2effe',.96)
    }
   }
  }
  for(let i=0;i<(6);i++){
   const x=cam+((t*17+i*334)%1980)-221;
   c.save();c.translate(x,562+57*sin(i*124.3+t*.25));c.scale(1,.11);halo(0,0,221,.098*wet,'#b0c6d6');c.restore()
  }
 }
 c.restore()
}

const handLights=new Set(['lamp','g3-lantern','lantern','butter-lamp']);
function exposed(x,y){
 const close=(a,b)=>Math.hypot(x-a,y-26-b)<152;
 return close(hero.x,hero.y-48)||hooks.some(h=>h.power>.18&&close(h.x,h.y))||
  people.some(p=>!p.hidden&&(p.lamp>.09||handLights.has(p.load))&&close(p.x+p.dx,p.y+p.dy-40))||
  items.some(i=>i!==hero.held&&handLights.has(i.id)&&close(i.x,i.y-12))||
  handLights.has(prop?.id)&&close(prop.x,prop.y-16)||
  !!(incident?.dark&&(close(incident.owner.x,incident.owner.y-44)||incident.stage==='wait'&&close(incident.x,incident.y)))
}
function nightVisitor(dt){
 const a=spectre;
 if(night<.84){a.show=0;a.opacity=Math.max(0,a.opacity-dt*1.5);a.delay=4.2;a.first=true;return}
 function visible(x,y){
  const v=(y+Math.round(liftView)+padY)*zoom;
  return x>cam+89&&x<cam+W-89&&v>158&&v<560
 }
 if(a.show<=0&&a.opacity===0&&(a.delay-=dt)<=0){
  let best=-1,score=-1;
  for(const i of [0,2,7,10,11,12,13,14,15,16,17,18,19,20]){
   const [x,y]=runs[i];
   if(!visible(x,y)||exposed(x,y)||Math.hypot(x-hunt.cat,y-hunt.cy)<77)continue;
   const priority=2-Math.abs(x-cam-W*.5)/W+Math.random()*.58+(i!==a.place?.82:0)+(i===7&&a.first?.92:0)-(y>325?.55:0);
   if(priority>score){score=priority;best=i}
  }
  if(best<0){a.delay=.76;return}
  const [x,y]=runs[best];
  Object.assign(a,{place:best,x,y,show:a.first?15:8+Math.random()*7,delay:20+Math.random()*20,turn:x<hero.x?1:-1,first:false,fright:false,age:0})
 }
 if(a.show<=0&&a.opacity===0)return;
 a.age+=dt;
 if(!visible(a.x,a.y)){a.show=0;a.delay=2.6}
 if(exposed(a.x,a.y)){a.show=0;a.fright=true}
 a.show=Math.max(0,a.show-dt);
 a.opacity=sat(a.opacity+dt*(a.fright?-5.8:a.show>1.35?.8:-.79))
}
function visitorArt(){
 const a=spectre;if(a.opacity<=0)return;
 const f=a.opacity;
 c.save();c.translate(a.x,a.y-1);c.scale(a.turn*(1+(a.fright?1-f:0)*.4),.78+.22*f+.025*sin(t*2));
 c.globalCompositeOperation='screen';halo(0,-31,54,.225*f,'#95b7db');c.globalCompositeOperation='source-over';
 c.globalAlpha=f*(.79+.048*sin(4*t));
 let g=c.createLinearGradient(0,-57,0,2);g.addColorStop(0,'#090c18');g.addColorStop(.77,'#030510');g.addColorStop(1,'#07091500');
 c.fillStyle=g;
 c.beginPath();c.moveTo(-24,2);c.bezierCurveTo(-28,-55,20,-49,23,0);c.fill();
 for(let j=0;j<54;j++){
  let i=pi*j/53,x=22*cos(i),y=-3-35*sin(i);
  line(x*.92,y,x*1.12+1.78*sin(j*6+t*3),y+6+4*sin(t+j*3),'#070a14b8',1.36)
 }
 for(let s of [-1,1]){
  c.fillStyle=g;c.beginPath();c.ellipse(s*20,-12,6,15,s*-.31,0,TAU2);c.fill();
  for(let i=0;i<9;i++){
   const q=(a.age*.27+i*.38)%1;
   c.globalAlpha=.19*(1-q)*f;dot(s*(18+q*14+4*cos(t+i)),-7-q*32,5-3*q,'#69789c')
  }
 }
 c.globalAlpha=.91*f;c.translate(4+sin(t*.94),-40+1.1*cos(t*2.4));c.rotate(.085*sin(t*1.65));
 c.fillStyle='#030610';c.beginPath();c.arc(0,0,14,0,TAU2);c.fill();
 for(let i=0;i<46;i++){let u=i*2.4;line(12*cos(u),12*sin(u),16*cos(u)+1.7*sin(t+i),16*sin(u)+3,'#070810cb',1.44)}
 if(a.age%4.8>.17)for(let x of [-3,5]){
  halo(x,-1,5,.35*f,'#eacca1');c.globalAlpha=.91*f;
  dot(x,-1,1.23,'#ffe7bb')
 }
 c.restore()
}

function initWorld(){
 sceneWeather='';$('conditions').value='';
 StreetLife.reset();Court.reset();
 people=[];clockFraction=0;setTime(0);incident=null;spillCount=0;waitSpill=1.15;passage=null;visitDelay=.64;visitNo=0;stillTime=0;
 $('weather').dataset.mode='Auto';$('weather').title='Weather · Auto';$('weather').setAttribute('aria-label','Weather Auto');patch=null;porter=null;tidyClock=33;
 rain={until:49+Math.random()*20,age:-1,wet:0,cover:0,cloud:0,strength:0,alert:false,damp:0,mode:0,guests:[]};
 spectre={delay:3,opacity:0,show:0,place:-1,first:true,age:0};
 Object.assign(performanceClock,{elapsed:0,breakLength:0,waiting:1.2+Math.random()*1.8,playing:false,fade:1,seen:0,shows:0});
 procession=0;chorus=['Sujan','Rupa','Bina','Suraj'].map((model,i)=>Object.assign(actor(2256+53*i,561,'Festival'+i),{model,lastDance:-1}));
 for(const s of stalls){
  s.door=0;s.a=addPerson(s.name,s.name,s.home,514,s.id===12?54:53);
  s.a.fixed=true;s.a.inside=true;s.a.yaw=17;initShop(s)
 }
 keepers=hooks.map((l,i)=>{
  l.power=l.lit=0;
  const home=i<2||i>=5?WEST_EXIT-32*i:2926+71*(4-i);
  const a=addPerson(i%2?'Rupa':'Sujan','Keeper'+i,home,553+28*(i%2),54);
  return Object.assign(a,{hook:l,home,state:'off',hidden:true})
 });
 errands=[
  ['Sujan',-1,1930,557,'seat',2019,'g3-bread-loaf-basket',1],
  ['Rupa',-1,2894,614,'seat',1874,'clay-pot',5],
  ['Bina',1,296,572,'grain',831,'g3-feed-sack',1],
  ['Aju',1,742,511,'tree',742,'',1],
  ['Suraj',-1,2680,658,'run',1517,'',1],
  ['Rupa',1,60,652,'shop',978,'g3-bamboo-steamer-basket',4],
  ['Bina',-1,2895,582,'night',2143,'lamp',0],
  ['Sujan',1,54,613,'night',1874,'lamp',4],
  ['Suraj',-1,2922,661,'watch',467,'lamp',14],
  ['Bina',1,-480,563,'water',1230,'gagri',8],
  ['Sujan',-1,1190,640,'porter',230,'clay-pot',7]
 ].map(([m,f,x,y,role,goal,load,wait],i)=>{
  if(x<125&&role!=='water')x=WEST_EXIT;
  let a=addPerson(m,i===3?'Aju':'Walker'+i,x,y,54);
  if(role==='tree')return Object.assign(a,{f,lane:y,yaw:-18,role,goal,sit:1,fixed:true,state:'rest',wait,hidden:false});
  const outside=(x<125&&role!=='water')||x>2860;
  Object.assign(a,{f,lane:y,yaw:f*74,role,goal,load,wait,late:load==='lamp',state:outside?'waiting':'go',hidden:outside});
  setLoad(a,load,role==='porter'?1:0);
  return a
 });
 for(let a of play.kids)a.y=625;
 play.kite.y=586;play.kite.fixed=true;lampsInit()
}
function stillAt(a,dt,yaw){
 gait(a,a.x,a.y,dt);damp(a,'yaw',yaw,6,dt)
}
function windowed(q,a,b,fade=.44){return smooth((q-a)/fade)*(1-smooth((q-b)/fade))}
// A queue owns every transfer. A change in weather or time can retarget
// the next job but cannot detach an object in the middle of a lift.
function initShop(s){
 s.door=0;s.panels=[0,0];s.latched=false;s.job=null;s.queue=[];s.sleep=false;
 s.until=s.id===12?12:22;s.closedForRain=false;
 s.stock=(s.id===12?['gagri','teapot']:['flowers','g3-bamboo-steamer-basket']).map((id,j)=>({
  id,where:'outside',x:s.left+22+j*(s.table-40),y:549,w:id==='gagri'?26:id==='flowers'?31:29,
  storeX:s.home+(j?13:-12),storeY:486
 }))
}
function panelTip(s,k){
 const f=k?-1:1,u=s.panels[k];
 return s.left+s.w/2-f*s.w*.5*(1-u)
}
function shopPlan(s,closing){
 const a=s.a,mid=s.left+s.w/2,entry=s.left+s.w-23;
 const queue=(kind,dur,params={})=>s.queue.push({kind,dur,...params});
 const go=(x,y,v=66)=>queue('walk',0,{x,y,v});
 const inside=(i)=>go(i.storeX+13,514);
 const shut=(closing)=>{
  if(!closing){
   a.hidden=false;go(mid+12,514);queue('lock',.79,{opening:true})
  }
  for(let k of closing?[0,1]:[1,0]){
   const sign=k?-1:1;
   go(panelTip(s,k)+sign*14,514);
   queue('fold',1.55+Math.random()*.25,{k,sign,closing});
  }
  if(closing){go(mid+12,514);queue('lock',.83,{opening:false})}
  else go(s.home,514)
 };
 const outside=s.stock.find(i=>i.where==='outside'),stored=s.stock.find(i=>i.where==='stored');
 const protect=rain.cover>.63||rain.wet>.025;
 if(s.door>.98){
  if(closing){a.hidden=true;return}
  shut(false);return
 }
 if((closing||protect)&&outside){
  const i=outside;
  go(entry,514);go(entry,553,48);go(i.x+21,553);
  queue('take',1.48,{i,low:true});go(entry,553,59);go(entry,514,43);inside(i);
  queue('put',1.14,{i,low:false});go(s.home,514);return
 }
 if(closing){shut(true);return}
 if(!protect&&stored){
  const i=stored;
  inside(i);queue('take',1.09,{i,low:false});go(entry,514);go(entry,553,44);
  go(i.x+21,553,58);queue('put',1.41,{i,low:true});
  go(entry,553);go(entry,514,48);go(s.home,514);
  s.until=23+24*Math.random();return
 }
 if(!protect&&outside&&s.until<=0&&!timeGoal){
  const i=s.stock[Math.random()<.5?0:1];
  go(entry,514);go(entry,553,45);go(i.x+21,553);
  queue('take',1.42,{i,low:true});queue('inspect',1.3+Math.random(),{i});
  queue('put',1.46,{i,low:true});go(entry,553);go(entry,514,48);go(s.home,514);
  s.until=32+41*Math.random()
 }
}
function shopStep(s,dt){
 const a=s.a,closed=night>.14;
 s.until-=dt;a.age+=dt;a.fixed=true;
 a.nod=a.work=a.task=a.low=0;a.grasp=null;
 if(!s.job&&!s.queue.length)shopPlan(s,closed);
 if(!s.job&&s.queue.length){
  s.job=s.queue.shift();s.job.age=0;
  if(s.job.kind==='fold'&&Math.abs(a.x-hero.x)<565)sound.event('hinge')
 }
 const job=s.job;
 if(!job){
  stillAt(a,dt,9+26*sin(t*.48+s.id));watchPlayer(a,a.x,a.y,dt);
  a.task=.47+.38*sin(.95*t+s.id);a.nod=5+7*a.task;
 }else{
  const {kind,dur,i,low,k,sign}=job;
  let q=(job.age+=dt),p=dur?sat(q/dur):0,done=p===1;
  damp(a,'look',0,8,dt);
  if(kind==='walk'){
   done=walk(a,job.x,job.y,job.v,dt);
   if(Math.abs(job.x-a.x)<2&&Math.abs(job.y-a.y)>3)damp(a,'yaw',job.y>a.y?8:165,9,dt)
  }else if(kind==='fold'){
   let progress=smooth((p-.14)/.72);
   s.panels[k]=job.closing?progress:1-progress;s.door=(s.panels[0]+s.panels[1])*.5;
   const handle=panelTip(s,k);
   gait(a,handle+sign*14,514,dt,-sign*.66);
   a.grasp={x:handle,y:466,depth:.21,w:windowed(p,0,.86,.139),side:-sign,angle:90};
   a.nod=10;a.bank=.35*sign*sin(pi*p)
  }else if(kind==='lock'){
   stillAt(a,dt,-35);a.nod=9;
   a.grasp={x:s.left+s.w/2,y:461,w:windowed(p,0,.73,.26),side:-1,angle:83};
   if(p>.5&&!job.bolt){
    job.bolt=true;s.latched=!job.opening;
    if(Math.abs(a.x-hero.x)<549)sound.event('bolt')
   }
   if(done)a.hidden=s.latched
  }else if(kind==='inspect'){
   stillAt(a,dt,-55+29*sin(pi*p));a.nod=21+4*sin(7*p)
  }else{
   const taking=kind==='take',v=taking?p:1-p;
   stillAt(a,dt,-63);
   const down=windowed(v,.04,.502,.43);
   a.low=down*(low?.95:.34);a.nod=down*18;
   const contact=taking?v>=.478:v>.478;
   if(contact&&!a.shopItem){a.shopItem=i;i.where='held'}
   if(!contact&&a.shopItem){
    i.where=low?'outside':'stored';a.shopItem=null;
    if(Math.abs(a.x-hero.x)<460)sound.event('pickup',i.id)
   }
   const reach=smooth((v-.025)/.4),weight=smooth((v-.48)/.48);
   const [hx,hy]=carryCenter(a,a.x,a.y,i);
   const sx=low?i.x:i.storeX,sy=low?i.y-i.w*.38:i.storeY;
   i.pose=[lerp(sx,hx,weight),lerp(sy,hy,weight)-3*sin(pi*weight)];
   a.grasp={x:i.pose[0],y:i.pose[1],gap:.147,depth:.13,w:reach,grip:.23+.78*smooth((v-.31)/.16),lift:i.id==='gagri'?.063:0}
  }
  if(done){s.job=null;a.bank=0;if(i)i.pose=null}
 }
 a.inside=a.y<530;
 s.step=+(!a.inside||!!a.shopItem||s.job?.kind==='take'||s.queue.some(v=>v.kind==='take'));
 if(a.shopItem&&!a.grasp){
  const [x,y]=carryCenter(a,a.x,a.y,a.shopItem);
  a.grasp={x,y,gap:.147,depth:.13,lift:a.shopItem.id==='gagri'?.063:0};
  a.nod+=7;a.bank=.14*sin(a.phase*TAU2)
 }
}
function carryCenter(a,x,y,i){
 let brass=i.id==='gagri',angle=a.yaw*pi/180;
 return [x+a.u*((brass?.232:.299)*sin(angle)+(brass?.122:0)*cos(angle)),y-a.u*((brass?.834:.925)+.015*a.move*sin(2*TAU2*a.phase))]
}

function keeperStep(a,dt){
 if(attendOil(a,dt))return;
 const l=a.hook,f=-1,want=night>.32?1:night<.27?0:l.lit;
 const mismatch=want!==l.lit;
 a.age+=dt;
 if(l.top<330&&a.state==='off'){
  l.lit=want;
  if(!l.bowls.length||!want||l.bowls.every(p=>p.lit||!p.roof&&rain.wet>.065))return;
  if(attendOil(a,dt))return
 }
 if(a.state==='off'&&mismatch&&!(l===hooks[0]&&stalls[0].step>0)&&!(l===hooks[1]&&stalls[1].step>0)){a.state='visit';a.hidden=false}
 if(a.state==='off')return;
 if(!mismatch&&a.state==='visit')a.state='return';
 if(a.state==='return'&&mismatch)a.state='visit';
 if(a.state==='visit'){
  const reach=l.x-21*f,base=hooks.indexOf(l)<2?567:560+(hooks.indexOf(l)%2)*43;
  if(walk(a,reach,lerp(541,base,smooth(Math.abs(a.x-reach)/(l===hooks[1]?208:134))),111,dt)){a.state='reach';a.age=0}
 }else if(a.state==='reach'){
  stillAt(a,dt,72*f);a.tend=windowed(a.age,0,1.47,.58);a.nod=-26*a.tend;
  if(a.age>.92)l.lit=want;
  if(a.age>2.12)a.state='return'
 }else if(walk(a,a.home,565+51*(hooks.indexOf(l)%2),104,dt)){a.hidden=true;a.state='off'}
 a.fixed=a.state==='reach';a.lamp=night>.25?1:0
}
// Each trip owns one grip. Change it only off the map, never while
// someone is setting down a vessel, greeting a neighbour or recovering it.
const gripsByLoad={
 'clay-pot':['hip','cradle','head','front'],
 'gagri':['head','hip','cradle','front'],
 'g3-bread-loaf-basket':['back','side','front'],
 'g3-bamboo-steamer-basket':['side','back','front'],
 'fruit-basket':['side','front','hip'],flowers:['side','front']
};
function setLoad(a,id,trip=0){
 const modes=gripsByLoad[id];
 if(!modes)return;
 a.grip=modes[trip%modes.length];a.trip=trip;
 a.mass=id==='gagri'?1:id==='clay-pot'?.72:id==='flowers'?.16:.46;
 a.support=a.f<0?1:-1;
 a.anchor=null;a.handJob=1
}
function walkerStep(a,dt){
 if(a.role==='tree'){
  a.age+=dt;
  const home=night>.50||rain.alert;
  if(home&&(a.state==='rest'||a.state==='back'&&a.sit>0)){
   a.state='rise';a.age=0;a.riseFrom=a.sit??1;a.restAge=0
  }
  if(a.state==='rest'||a.state==='rise'){
   a.sit=a.state==='rest'?1:(a.riseFrom??1)*smooth(1-a.age/1.12);
   stillAt(a,dt,-18);a.look=9*sin(t*.69)+6*sin(t*.21);
   if(!a.sit)a.state='leave'
  }else if(a.state==='leave'){
   // Leave the stone apron before turning to cross in front of the hiti.
   if(a.x>710&&a.y<562)walk(a,728,566,57,dt);
   else if(walk(a,WEST_EXIT,566,67,dt)){a.hidden=true;a.state='waiting'}
  }else if(!home){
   a.hidden=false;
   if(walk(a,a.goal,lerp(511,566,smooth(Math.abs(a.goal-a.x)/53)),66,dt)){
    a.sit=smooth((a.restAge=(a.restAge||0)+dt)/1.06);
    damp(a,'yaw',-18,5,dt);
    if(a.sit===1){a.restAge=0;a.state='rest'}
   }else a.state='back'
  }else if(a.state==='back')a.state='leave';
  a.fixed=true;a.dy=a.dx=0;return
 }
 if(a.friend&&a.until>t&&!rain.alert){stillAt(a,dt,Math.sign(a.friend.x-a.x)*46);return}
 const {goal,lane,f,role}=a,seat=role==='seat'||role==='night',nightshift=a.late;
 const active=nightshift?night>.45:night<.36&&(!rain.alert||seat&&a.state==='rest');
 const speed=role==='run'?155:((nightshift?67:79)+a.seed)*(1-.17*(a.mass||0));
 a.age+=dt;
 function enter(s){a.age=0;a.state=s}
 if(a.state==='waiting'){
  if(seat&&errands.some(b=>b!==a&&b.goal===goal&&!b.hidden&&b.state!=='leave'))return;
  if(!active||(a.wait-=dt)>0)return;
  enter('go');a.hidden=false;a.tossed=false;a.yaw=f*72;
  setLoad(a,a.load,a.trip||0)
 }
 if(!active){
  if(a.state==='rest'&&a.age>2.72)a.age=Math.max(a.age,a.duration);
  else if(a.state==='task'||a.state==='go'){a.throwPose=null;enter(a.y<536?'rise':'leave')}
 }
 const q=a.age;
 a.fixed=false;a.inside=false;
 if(a.state==='go'){
  const y=seat?lerp(lane,546,smooth((165-Math.abs(a.x-goal))/159)):lane;
  if(walk(a,goal,y,speed,dt)){
   enter(seat?'step':'task');a.duration=role==='grain'?6:role==='run'?.54:4+Math.random()*8
  }
 }else if(a.state==='step'){
  a.inside=true;a.fixed=true;
  if(walk(a,goal,522,31,dt)){enter('rest');a.duration=7+Math.random()*7}
 }else if(a.state==='rest'){
  a.fixed=true;a.inside=true;
  const stand=a.duration;
  a.sit=windowed(q,1.58,stand,.89);
  a.low=windowed(q,.05,.8,.65)+windowed(q,stand+1.14,stand+1.91,.67);
  a.placed=windowed(q,.49,stand+1.72,.33);
  const lamp=a.load==='lamp';
  a.grasp={x:a.x+24,y:lamp?479:481,gap:.124,side:lamp?1:0,w:a.low,depth:.148};
  stillAt(a,dt,50-42*a.sit);a.look=29*sin(1.09*t+a.seed)*a.sit;a.nod=a.low*17;
  if(q>stand+2.84){a.grasp=null;a.placed=a.low=a.sit=0;enter('rise')}
 }else if(a.state==='rise'){
  a.inside=true;a.fixed=true;
  if(walk(a,goal,547,33,dt))enter('leave')
 }else if(a.state==='task'){
  stillAt(a,dt,role==='grain'?77*f:32*f);watchPlayer(a,a.x,a.y,dt);
  if(role==='grain'){
   a.throwPose={scoop:windowed(q,.19,.81,.49),sweep:windowed(q,.8,1.34,.48),weight:windowed(q,0,1.61,.48)};
   if(!a.tossed&&q>1.16){
    a.tossed=true;Motion.get(a.model,a.name);
    scatter(Motion.human(a.name,a,a.x+a.dx,a.y+a.dy,a.u,t,false)[0],f)
   }
  }
  if(q>a.duration){enter('leave');a.throwPose=null}
 }else if(a.state==='leave'){
  // During the change of shift use the closer exit.
  const exit=a.exit??=(active?f>0?2928:WEST_EXIT:a.x<900?WEST_EXIT:2928);
  if(walk(a,exit,lane,active?rain.alert&&!seat?145:speed:rain.alert?163:126,dt)){
   a.exit=null;a.hidden=true;if(a.grip)a.trip++;a.wait=4+Math.random()*10;a.f=exit<WEST?1:-1;
   if(!seat&&role!=='grain')a.goal=WEST+256+Math.random()*(span-500);
   enter('waiting')
  }
 }
 a.handJob=a.load&&a.load!=='lamp'?(1-(a.placed||0))*(1-(a.throwPose?.weight||0)):0;
 a.lamp=a.load==='lamp'?(1-(a.placed||0))*(1-(a.low||0)):0;
 if(a.load==='lamp')a.handJob=a.low||0;
 damp(a,'task',a.state==='task'?1:0,6,dt)
}
function townStep(dt){
 danceStep(dt);
 for(const s of stalls)shopStep(s,dt);
 for(const a of keepers){
  keeperStep(a,dt);
  // A sudden night preset must also light the lamps beyond the camera.
  const dusk=smooth((night-.21)/.23);
  damp(a.hook,'power',dusk*(a.hook.lit?1:.86),5,dt)
 }
 for(const a of errands)walkerStep(a,dt);
 socialStep(dt);laneStep(dt);shelterVisitors(dt);streetside(dt)
}
function drawMerchandise(i,a,x,y){
 const [cx,cy]=i.pose||carryCenter(a,x,y,i);
 mirrorObject(cx,cy,i.w,i.w,y,'#9c6132');marketObject(i,cx,cy,i.w,.26)
}
function marketObject(i,x,y,w,depth=.33){
 flat(x-w*.52,y-w*.52,w*1.04,w*1.04,()=>{
  itemArt(i.id,x,y,w);
  darkRect(x-w*.52,y-w*.52,w*1.04,w*1.04,.66*night)
 },depth)
}
function stockDisplay(){
 for(const s of stalls)for(const i of s.stock){
  if(i.where==='outside'){
   layer(i.y,i.x,34,'display',()=>{
    shadow(i.x,i.y,14,2,.79);shadow(i.x,i.y,8,1.62,.84-.18*rain.cover);
    marketObject(i,i.x,i.y-i.w*.38,i.w)
   })
  }else if(i.where==='stored'&&s.door<1){
   layer(517,i.storeX,27,'shelf',()=>marketObject(i,i.storeX,i.storeY,i.w))
  }
 }
}
// The shopkeepers' panels come from the same two carved timber sets as
// the jambs. Bake a daylight and overcast swatch once, independent of pose.
function timber(s){
 const produce=s.id===13,{w,top,bottom}=s,h=bottom-top;
 const height=2*(h+(produce?7:0));
 const dry=mistSheet(2*w,height,true),cloud=mistSheet(2*w,height);
 const edges=produce?[683,815,942,1070,1201]:[54,188,314,442,574];
 dry.imageSmoothingQuality='high';
 for(let j=0;j<4;j++){
  dry.drawImage(images.stonework,edges[j],696,edges[j+1]-edges[j],551,j*w/2,0,w/2,h*2)
 }
 if(produce){
  // The produce baskets obscure part of the step. Continue the surviving
  // portion of the same tread underneath the leaves as they unfold.
  const scale=world.width/span;
  for(let j=0;j<3;j++){
   dry.save();dry.translate((j+(j%2))*w*2/3,h*2);if(j%2)dry.scale(-1,1);
   dry.drawImage(world,(1001-WEST)*scale,521-high,61*scale,7,-.5,0,2*w/3+1,14);
   dry.restore()
  }
  const foot=dry.createLinearGradient(0,h*2,0,height);
  foot.addColorStop(0,'#28140eca');foot.addColorStop(.52,'#361a132f');foot.addColorStop(1,'#2415164c');
  dry.fillStyle=foot;dry.fillRect(0,h*2,w*2,14);
  const blend=dry.createLinearGradient(0,0,2*w,0);
  blend.addColorStop(0,'#0000');blend.addColorStop(.07,'#000');
  blend.addColorStop(.85,'#000');blend.addColorStop(.98,'#0000');
  dry.save();dry.beginPath();dry.rect(0,h*2,2*w,14);dry.clip();
  dry.globalCompositeOperation='destination-in';dry.fillStyle=blend;dry.fillRect(0,h*2,2*w,14);dry.restore()
 }
 const pixels=dry.getImageData(0,0,2*w,height),p=pixels.data;
 for(let i=0;i<dry.canvas.width*h*2*4;i+=4){
  // Warm the faded wood of the produce stall. Retain the aged brass,
  // grooves and wear at the bottom. The copper stall has a redder finish.
  const r=p[i],g=p[i+1],b=p[i+2],l=.22*r+.68*g+.1*b;
  if(produce){
   p[i]=l*1.04+13;p[i+1]=l*.743+6;p[i+2]=l*.588+2
  }else{
   p[i]=r*.77+l*.2;p[i+1]=g*.79+l*.26;p[i+2]=b*.68+l*.34+5
  }
 }
 dry.putImageData(pixels,0,0);
 // Same overcast response as the other street materials, below the skyline.
 const {gain,grey,red,green,blue}=StreetLight.overcast(0),bias=[red,green,blue];
 for(let i=0;i<p.length;i+=4){
  const gray=grey*(.22*p[i]+.68*p[i+1]+.1*p[i+2]);
  for(let j=0;j<3;j++)p[i+j]=((1-grey)*p[i+j]+gray)*gain+bias[j]
 }
 cloud.putImageData(pixels,0,0);
 return {dry:dry.canvas,cloud:cloud.canvas}
}
function paintDoor(s,mix){
 const {left:x,w,top,bottom}=s,h=bottom-top,produce=s.id===13;
 const wood=s.timber??=timber(s);
 const sill=produce?(s.shutterStep??=mistSheet(2*w,14)):null;
 if(sill)sill.clearRect(0,0,2*w,14);
 for(let k=0;k<2;k++){
  const f=k?-1:1,amount=s.panels[k],breadth=amount*w/4;
  if(breadth<.05)continue;
  if(sill){
   const from=k?2*w-4*breadth:0;
   const tread=img=>sill.drawImage(img,from,2*h,4*breadth,14,from,0,4*breadth,14);
   if(mix<1)tread(wood.dry);
   if(mix>0){sill.globalAlpha=mix;tread(wood.cloud);sill.globalAlpha=1}
  }
  const hinge=Math.sqrt(1-amount*amount)*4;
  for(let j=0;j<2;j++){
   const leaf=k?3-j:j;
   c.save();c.translate(x+k*w+f*breadth*j,top+(j?hinge:0));
   c.transform(f,(j?-1:1)*hinge/breadth,0,1,0,0);
   if(k){c.translate(breadth,0);c.scale(-1,1)}
   const woodLeaf=img=>c.drawImage(img,leaf*w/2,0,w/2,2*h,-.24,0,breadth+.48,h);
   if(mix<1)woodLeaf(wood.dry);
   if(mix>0){c.globalAlpha=mix;woodLeaf(wood.cloud);c.globalAlpha=1}
   if(amount<1){
    c.fillStyle='rgba(29,19,19,'+(1-amount)*(j?.18:.41)+')';
    c.fillRect(-.24,0,breadth+.48,h)
   }
   c.restore()
  }
 }
 if(s.latched){
  // A hinged brass hasp drops across the sliding bolt as the shop locks.
  const mid=x+w*.51,y=top+.456*h;
  line(mid+.45,y,mid+.45,y+6,'#150c09ad',2.2);
  line(mid,y,mid,y+5.1,'#694329',1.8);
  line(mid-.59,y,mid-.59,y+4.8,'#cc9357',.52);
  dot(mid,y+4.5,1.45,'#492819');dot(mid-.34,y+4,.73,'#dda764')
 }
 // Jamb, lintel and shaded threshold. The left jamb of the produce
 // stall is hidden in the open painting behind the hanging baskets.
 c.save();c.globalCompositeOperation='source-atop';
 if(produce){
  c.drawImage(images.stonework,629,699,51,549,x,top,10,h);
  c.drawImage(images.stonework,1204,699,49,549,x+w-8,top,8,h);
  if(mix){
   c.fillStyle='rgba(52,61,83,'+.34*mix+')';
   c.fillRect(x,top,10,h);c.fillRect(x+w-8,top,8,h)
  }
 }
 const a=produce?9:0,b=produce?7:0;
 const shade=c.createLinearGradient(0,top,0,bottom);
 shade.addColorStop(0,'#1b1118d6');shade.addColorStop(.07,'#20131a71');
 shade.addColorStop(.26,'#21121d13');shade.addColorStop(.75,'#381c1100');
 shade.addColorStop(.97,'#271b1928');shade.addColorStop(1,'#1f141799');
 c.fillStyle=shade;c.fillRect(x,top,w,h);
 const jamb=c.createLinearGradient(x+a,0,x+w-b,0);
 jamb.addColorStop(0,'#1e1016bd');jamb.addColorStop(.06,'#26141b2e');
 jamb.addColorStop(.14,'#210f1800');jamb.addColorStop(.80,'#21131907');
 jamb.addColorStop(.95,'#24141a44');jamb.addColorStop(1,'#1e1117cc');
 c.fillStyle=jamb;c.fillRect(x+a,top,w-a-b,h);
 c.restore()
}
function doorTile(s){
 const {left:x,w,top,bottom}=s,h=bottom-top;
 // Only the moving WebGL plane has an additional overcast pass.
 // Apply the remaining fraction here to avoid a tint change on latching.
 const pass=graphics&&!doorOnHouse(s)?rain.cover*.62*(1-.63*night):0;
 const mix=(rain.cover-pass)/(1-.24*pass);
 const key=[...s.panels,s.latched,Math.round(mix*128)].join('/');
 const tile=s.shutterCanvas??=mistSheet(w*2,h*2);
 if(tile.key!==key){
  const base=c;c=tile;
  c.save();c.clearRect(0,0,w*2,h*2);c.scale(2,2);c.translate(-x,-top);
  try{c.imageSmoothingQuality='high';paintDoor(s,mix);tile.key=key}finally{c.restore();c=base}
 }
 return tile
}
function doorOnHouse(s){return s.door===1&&s.a.hidden}
function closedShops(){
 // Closed stalls belong to the background. Give them exactly the same
 // dusk wash, lamp spill, flash and fog as the rest of their facade.
 for(const s of stalls){
  const {left:x,w,top,bottom}=s;
  if(!doorOnHouse(s)||x>cam+W||x+w<cam)continue;
  const tile=doorTile(s),m=c.getTransform();
  c.save();
  // Match the pixel origin of the plate beneath the door, even mid-pan.
  if(!flash){
   const left=WEST*m.a+m.e,y=high*m.d+m.f;
   c.translate((Math.round(left)-left)/m.a,(Math.round(y)-y)/m.d)
  }
  c.imageSmoothingQuality='medium';
  if(s.shutterStep)c.drawImage(s.shutterStep.canvas,x,bottom-.4,w,7.4);
  c.drawImage(tile.canvas,x,top,w,bottom-top);c.restore()
 }
}
function doorLayer(s){
 if(!s.door||s.left>cam+W||s.left+s.w<cam){s.shutterCanvas=null;return}
 if(doorOnHouse(s)){
  // The cached night view can outlive the off-screen reflection tile.
  if(!s.shutterCanvas)doorTile(s);
  return
 }
 // A moving leaf must still cover the owner's hand and stored goods.
 // Crop the same dusk wash from the same screen coordinates as the wall.
 const {left:x,w,top,bottom}=s,h=bottom-top+(s.id===13?7:0),tile=doorTile(s);
 const skin=s.movingTimber??=mistSheet(2*w,2*h);
 skin.save();skin.clearRect(0,0,2*w,2*h);skin.drawImage(tile.canvas,0,0);
 if(s.shutterStep)skin.drawImage(s.shutterStep.canvas,0,tile.canvas.height);
 if(night>.001&&nightWash){
  skin.globalCompositeOperation='source-atop';
  const sx=384/(W+12),sy=216/(720/zoom+12);
  skin.drawImage(nightWash.canvas,(x-cam+6)*sx,(top+Math.round(liftView)+padY+6)*sy,w*sx,h*sy,0,0,2*w,2*h)
 }
 skin.restore();
 layer(526,x+w/2,w,'timber shutters',()=>{
  if(graphics&&!demo){
   if(graphics.plane(c,x,top,w,h,pen=>pen.drawImage(skin.canvas,x,top,w,h),.39))return;
   overflow++
  }
  c.imageSmoothingQuality='medium';c.drawImage(skin.canvas,x,top,w,h)
 })
}

// Clip the near forearm out of the projected vessel. The pixels through
// the opening are the real sleeve, palm and fingers, including in rain.
function heldArt(a,id,tx,ty,u,contact=1,angle=0){
 if(a.carryArm&&contact>.02&&['hip','cradle','front'].includes(a.grip)){
  const [,e,w,h]=a.carryArm,scale=a.u;
  const end=[lerp(w[0],h[0],1.18),lerp(w[1],h[1],1.18)];
  const ang=Math.atan2(e[1]-end[1],end[0]-e[0]);
  const reach=Math.hypot(end[0]-e[0],end[1]-e[1])*scale;
  c.save();c.beginPath();c.rect(tx-u,ty-u,2*u,2*u);
  c.save();c.translate(a.x+a.dx+e[0]*scale,a.y+a.dy-e[1]*scale);c.rotate(ang);
  const width=scale*.042*contact;
  c.moveTo(0,width);c.lineTo(reach,width*.66);
  c.quadraticCurveTo(reach+width,0,reach,-width*.66);c.lineTo(0,-width);c.closePath();
  c.restore();c.clip('evenodd');itemArt(id,tx,ty,u,angle);c.restore()
 }else itemArt(id,tx,ty,u,angle)
}
function drawWalker(a){
 if(a.hidden)return;
 const x=a.x+a.dx,y=a.y+a.dy;
 if(a.alley&&a.appear===0)return;
 layer(a.inside&&a.role?496:y,x,70,a.name,()=>{
  if(a.alley&&y<551){
   // Distance is shaded by the lane lighting. Keep passersby opaque once
   // they have stepped out from behind the far wall.
   c.globalAlpha*=a.appear??1;
   c.beginPath();c.rect(1396,318,65,245);c.clip()
  }
  if(a.sit>.01)shadow(x,y-a.u*.49,14,2.9,a.sit*.8);
  const hands=humanAt(a),p=hands[1],q=hands[0];
  if(a.role==='tree'){
   const [cx,cy]=q,tip=cx-5;
   line(cx,cy,tip,y,'#3a2115',3.1);line(cx-.6,cy,tip-.5,y-2,'#bc8251',1.25);
   line(cx-3,cy,cx+3,cy,'#794829',3);dot(tip,y,1.7,'#271a18')
  }
  if(a.broom)broomArt(a,hands);if(a.shopItem)drawMerchandise(a.shopItem,a,x,y);
  if(a.oil&&a.low>.1){
   const l=a.wick;
   const ex=lerp(q[0]+3,l.wx,a.low/.84),ey=lerp(q[1]-2,l.wy,a.low/.84);
   line(q[0],q[1],ex,ey,'#ceb686',1.6);dot(ex,ey,1.3,'#ffdb81')
  }
  if(a.hook&&a.tend>.02){
   line(q[0],q[1],a.hook.x,lerp(q[1]-11,a.hook.y,a.tend),'#6f421f',2)
  }
  if(a.umbrella>.005)umbrella(a,p);
 },a.alley?.63+.37*smooth((a.y-413)/135):a.inside&&!a.role?.64:1);
 if(a.broom||(!a.load&&!a.lamp)||a.alley&&a.appear<.4)return;
 const down=a.placed||0;
 layer(y+.65,x,65,a.name+' · held',()=>{
  let r=a.hand?.[1]||[.22,.93],l=a.hand?.[0]||[-.13,.93];
  let lamp=!!a.lamp||a.load==='lamp',u=(lamp?16:28)*(a.u/54);
  let hx=x+a.u*(lamp?r[0]:a.anchor?.[0]??(l[0]+r[0])*.5),hy=y-a.u*(lamp?r[1]:a.anchor?.[1]??(l[1]+r[1])*.5);
  if(!lamp&&a.grip==='back')u*=1.22;
  if(a.role==='grain'){hx=x+10*a.f;hy=y-49;u=21}
  const tx=lerp(hx,x+24,down),ty=lerp(hy+(lamp?u*.375:0),lamp?485:482,down);
  if(down)shadow(tx,492,13,2,.76*down);
  if(!a.inside)mirrorObject(tx,ty,u,u,lerp(y,492,down),lamp?'#562f22':'#815132');
  if(lamp)lanternAt(tx,ty,u,a.alley?StreetLight.laneLamp(a):night>.23?1:0,lerp(y,492,down),cos(a.phase*TAU2)*.143*a.move*(1-down));
  else flat(tx-28,ty-25,56,50,()=>{
   if(a.grip==='back'&&a.carryArm&&down<.94){
    const [shoulder,,,hand]=a.carryArm;
    const sx=x+shoulder[0]*a.u,sy=y-shoulder[1]*a.u,ex=x+hand[0]*a.u,ey=y-hand[1]*a.u;
    for(const [k,w,col] of [[0,2.2,'#603620'],[-.35,.86,'#d5ac6e']]){
     c.beginPath();c.moveTo(tx,ty-5+k);c.quadraticCurveTo(sx,sy-6+k,ex,ey+k);
     c.lineWidth=w;c.strokeStyle=col;c.stroke()
    }
   }

   if(a.grip==='head'&&a.anchor){
    line(tx-4,ty+8,tx+4,ty+8,'#753728',2.1)
   }
   heldArt(a,a.load,tx,ty,u,1-down);
   darkRect(tx-28,ty-25,56,50,.64*night)
  })
 })
}
// A passer-by owns a single object from entry to exit. Another resident or
// Kayan can take the intervening turn. There is no score or completion state.
// Each fragment has one owner, even if the camera leaves the square.
let patch,porter,tidyClock;
function scatterClay(x,y,f,leaves=false){
 const pieces=Array.from({length:leaves?7:14},(_,i)=>({
  x:i<2&&!leaves?(-10+i*7)*f:cos(2.4*i)*(18+Math.random()*20),
  y:i<2&&!leaves?0:sin(2.4*i)*(4+9*Math.random()),size:i<2&&!leaves?6.5:2.2+2.3*Math.random(),
  angle:Math.random()*5,h:4+13*Math.random(),tone:i%4
 }));
 return {x,y,age:0,f,leaves,pieces,swept:0,ready:leaves,delay:leaves?0:2.4+Math.random()*4}
}
function potEvent(m,dt){
 const a=m.owner,f=m.f;
 let q=m.age+=dt;
 if(m.stage==='walk'){
  a.handJob=1;
  if(night>.49||rain.alert){m.cancel=true;m.stage='leave';m.age=0;return}
  if(walk(a,m.x-f*31,607,106-18*(a.mass||0),dt)||hero.dash&&Math.abs(hero.x-a.x)<41&&a.x>min+50&&a.x<2660){
   a.x+=a.dx;a.y+=a.dy;a.dx=a.dy=0;
   m.release=handsOf(a);m.x=a.x+31*f;m.y=a.y;a.fixed=true;m.stage='fall';m.age=0
  }
 }else if(m.stage==='fall'){
  stillAt(a,dt,71*f);a.handJob=1-smooth(q/.67);a.nod=23*smooth(q/.39);a.shoo=.54*windowed(q,.11,.62);
  if(q>=.426){
   if(m.breaks){patch=m.site=scatterClay(m.x,m.y,f)}
   if(Math.abs(hero.x-m.x)<645)sound.event(m.breaks?'crack':'spill',false);
   m.stage='recover';m.age=0
  }
 }else if(m.stage==='recover'){
  const broken=m.breaks,start=broken?2.12:1.19;
  stillAt(a,dt,74*f);
  a.shoo=0;a.nod=24*(1-smooth((q-start)/.61));
  a.low=.995*windowed(q,.29,start,.67);
  a.handJob=smooth((q-.56)/.37);
  const dx=broken?lerp(-10,-3,smooth((q-1.28)/.49)):0;
  a.grasp={x:m.x+f*dx,y:m.y-(broken?3:10)-(broken?11*windowed(q,1.07,1.34,.195):0),
   w:a.low,depth:.16,gap:broken?.055:.14};
  if(broken){
   if(q>1.02)m.site.pieces[0].taken=true;
   if(q>1.89)m.site.pieces[1].taken=true
  }
  if(q>start+1.02){
   a.grasp=null;a.fixed=false;a.low=0;m.stage='leave';m.age=0;
   if(broken)m.site.ready=true
  }
 }else{
  const dir=m.cancel?(a.x<850?-1:1):f;
  const avoid=m.site&&patch===m.site;
  const lane=avoid?lerp(m.y<623?671:559,608,smooth((dir*(a.x-m.x)-66)/109)):608;
  if(walk(a,dir>0?2952:WEST_EXIT,lane,rain.alert?158:108,dt)){
   people=people.filter(p=>p!==a&&p!==m.friend);incident=null;waitSpill=7+Math.random()*6
  }
 }
}
function chip(x,y,k,leaves=false){
 c.save();c.translate(x,y);c.rotate(k.angle);c.scale(k.size,k.size);
 c.beginPath();c.moveTo(-1,-.44);c.quadraticCurveTo(.02,-.87,.94,-.23);c.lineTo(.34,.55);c.lineTo(-.46,.33);c.closePath();
 c.fillStyle=(leaves?['#a57528','#a4552c','#91803e','#a88e39']:['#983f25','#cb6a3d','#ac5732','#e18b57'])[k.tone];c.fill();
 c.lineWidth=.19;c.strokeStyle='#401d18';c.stroke();line(-.92,-.43,.5,-.39,'#ffd299',.19);c.restore()
}
function potArt(m){
 const a=m.owner,q=m.age;
 const broken=m.site!=null,fall=m.stage==='fall',recover=m.stage==='recover';
 if(broken&&!m.site.pieces[0].taken)return;
 const contact=fall?sat(q/.426):recover?1-smooth((q-1.02)/.21):0;
 const x=a.x+a.dx,y=a.y+a.dy;
 layer(y+1,x,74,'pot carrier',()=>{
  const [hx,hy]=fall&&m.release?m.release:handsOf(a);
  if(broken){
   flat(hx-17,hy-17,34,34,()=>{
    chip(hx-2,hy+2,m.site.pieces[0]);if(m.site.pieces[1].taken)chip(hx+3,hy-3,m.site.pieces[1]);
    darkRect(hx-17,hy-17,34,34,night*.62)
   });return
  }
  const bounce=recover?Math.max(0,1-q*2.5):0;
  const px=lerp(hx,m.x,contact)-4*m.f*bounce*sin(16*q),py=lerp(hy,m.y-10,contact**2)-4*bounce*Math.abs(sin(16*q));
  if(contact>0)shadow(px,m.y,12,2.25,.7*contact);
  flat(px-19,py-19,38,38,()=>{heldArt(a,m.kind,px,py,28,1-contact,m.f*contact*(.52+.24*sin(q*19)*bounce));darkRect(px-19,py-19,38,38,night*.66)})
 })
}
function cleanStep(dt){
 if(!patch&&!porter&&!rain.alert&&night<.12&&(tidyClock-=dt)<0&&!incident?.pottery){
  patch=scatterClay(465+Math.random()*1845,614+Math.random()*28,1,true);
  tidyClock=70+Math.random()*66
 }
 if(patch){
  patch.age+=dt;
  if(patch.ready&&!porter&&(patch.delay-=dt)<0){
   const f=patch.x<1450?1:-1;
   const style=Math.random()<.54?'Sujan':'Bina';
   const a=addPerson(style,'StreetCleaner'+style,f>0?WEST_EXIT:2944,patch.y,54);
   porter=Object.assign(a,{f,broom:true,phase:0,stroke:0,state:'travel',yaw:f*71,job:patch})
  }
 }
 const a=porter;if(!a)return;
 const m=a.job,f=a.f;
 a.age+=dt;
 const next=v=>{a.age=0;a.state=v};
 if(a.state==='travel'){
  if(walk(a,m.x-34*f,m.y+2,108,dt))next('tend')
 }else if(a.state==='tend'){
  a.fixed=true;stillAt(a,dt,62*f);
  const q=a.age,beats=m.leaves?4:7,s=clamp((q-.87)/.96,0,beats);
  const part=s%1;
  a.stroke=windowed(q,.04,.87+beats*.96,.62);
  a.swing=(1-smooth(part/.61)+smooth((part-.61)/.39))*a.stroke;
  a.raise=sin(pi*sat((part-.61)/.39))*a.stroke;
  if(Math.floor(s)>Math.floor(m.swept)&&Math.abs(hero.x-a.x)<543)sound.event('sweep');
  m.swept=s;
  m.gather=(Math.floor(s)+smooth(part/.61))/beats;
  const end=.94+beats*.96;
  a.scoop=windowed(q,end+.32,end+1.21,.66);
  a.low=a.stroke*(.61-.105*a.swing)+a.scoop;
  a.nod=12*a.stroke+22*a.scoop;
  m.bin=smooth((q-end-1.05)/.83);
  if(q>end+2.35){
   patch=null;a.fixed=false;a.low=0;a.nod=0;a.swing=0;next('leave')
  }
 }else if(walk(a,f>0?2940:WEST_EXIT,635,96,dt)){
  people=people.filter(p=>p!==a);porter=null;return
 }
 a.lamp=smooth((night-.31)/.16);
 a.grasp={x:a.x+a.dx+f*(8+12*a.stroke+18*(a.swing||0)),y:a.y+a.dy-41+12*a.stroke-5*(a.raise||0)+11*(a.scoop||0),depth:.14,side:1,w:1,angle:22,grip:1};
}
function roadArt(){
 const m=patch;if(!m)return;
 const {x,y,leaves}=m;
 layer(y+.1,x,74,'road debris',()=>{
  const a=porter,f=a?.f||1;
  const s=m.gather||0;
  flat(x-72,y-57,144,83,()=>{
   for(let i=0;i<m.pieces.length;i++){
    const v=m.pieces[i];if(v.taken)continue;
    const q=leaves?1:sat(m.age/(.29+.04*(i%6)));
    const gather=smooth((s-.31*(1-v.x*f/40))/.38);
    const toBin=smooth(((m.bin||0)-.043*i)/.34);
    if(toBin>=1)continue;
    const dx=x+lerp(lerp(v.x*q,(-13+4*cos(i))*f,gather),-46*f,toBin);
    const dy=y+lerp(lerp(v.y*q,3*sin(i),gather),-11,toBin);
    const height=(1-q)*8+4*q*(1-q)*v.h+sin(pi*toBin)*21;
    line(dx-v.size*.82,dy+1.38,dx+v.size*.84,dy+1.4,'#170e1488',2.1);
    chip(dx,dy-height,v,leaves)
   }
   darkRect(x-72,y-57,144,83,night*.65)
  })
 })
}
function broomArt(a,hands){
 const [x,y]=hands[1],leg=a.x+a.dx,floor=a.y+a.dy,f=a.f;
 const w=a.stroke,back=a.swing||0,up=a.raise||0;
 const [hx,hy]=hands[0];
 const place=a.state==='tend'?windowed(a.age,.04,(a.job.leaves?4:7)*.96+2.18,.63):0;
 const bx=lerp(hx-6*f,leg-12*f,place),by=lerp(hy+17,floor-6,place);
 // Bound bundle length stays constant. The recovery lifts the tips.
 const height=clamp(floor-y-5.6*up,0,33),travel=Math.sqrt(Math.max(0,33*33-height*height));
 const ex=lerp(x+8*f, x+travel*f*(.29+.71*back),w),ey=lerp(y+32+1.2*sin(a.phase*TAU2),floor-5.6*up,w);
 if(a.lamp){
  const ang=.095*sin(a.phase*TAU2)*a.move;
  lanternAt(hx-5*sin(ang),hy+5*cos(ang),12,a.lamp,floor,ang)
 }
 flat(leg-78,floor-79,165,98,()=>{
  if(a.lamp)line(hx,hy,hx-4*sin(a.phase*TAU2)*a.move,hy+4,'#382419',1.45);
  if(place<.99){line(hx,hy,bx-6,by-3,'#916338',1);line(hx,hy,bx+6,by-3,'#916338',1)}
  itemArt('g3-bamboo-steamer-basket',bx,by,17);
  // Split tips bend along the paving, with a tightly bound grip.
  const dx=ex-x,dy=ey-y,L=Math.hypot(dx,dy)||1;
  c.save();c.translate(x,y);c.rotate(-Math.atan2(dx,dy));c.lineCap='round';
  for(let i=0;i<31;i++){
   const jitter=sin(16.7*i),s=(i-15)/15;
   c.strokeStyle=['#825233','#bf8748','#66412a','#e0b673','#b28051'][i%5];
   c.lineWidth=i%2?.82:1.13;c.beginPath();c.moveTo(s*1.62,-4-jitter);
   c.quadraticCurveTo(s*1.25,15,s*(6.25+.71*jitter)+1.5*w*f,L+.92*jitter+s*w*dx*.15);c.stroke()
  }
  for(const h of [-2,2,4,7])line(-2.4,h,2.4,h,h===9?'#eab549':h===4?'#308577':'#78331e',1.7);
  c.restore();darkRect(leg-78,floor-79,165,98,night*.65)
 })
}

function startSpill(){
 const dark=night>.37,kind=dark?'lamp':['clay-pot','gagri','fruit-basket','clay-pot','flowers'][spillCount%5];
 const f=spillCount%2===0?1:-1,edge=f>0?WEST_EXIT:2936;
 const goal=clamp(hero.x+f*(190+Math.random()*175),min+130,2490);
 const owner=addPerson('Rupa','Neighbour',edge,603,55);
 const child=!dark&&spillCount%3!==1;
 const friend=addPerson(dark?'Sujan':child?'Nima':'Bina',dark?'Watchman':child?'LittleFriend':'Friend',edge-f*157,647,child?42:54);
 friend.lamp=+dark;owner.yaw=friend.yaw=70*f;owner.handJob=1;
 owner.f=f;setLoad(owner,kind,Math.floor(spillCount/2));
 incident={x:goal+f*33,y:601,f,kind,owner,friend,child,dark,stage:'walk',age:0,step:0,help:false};
 if(kind==='clay-pot'||kind==='gagri'){
  incident.pottery=true;friend.hidden=true;
  incident.breaks=!patch&&kind==='clay-pot'&&(spillCount===0||Math.random()<.71)
 }
 spillCount++
}
function canHelp(){
 const m=incident;
 return !!(m&&!m.pottery&&!m.help&&!m.cancel&&m.stage==='wait'&&Math.abs(hero.x-m.x)<100&&onSquare()&&!hero.held&&!hero.action)
}
function lendHand(){
 if(!canHelp())return;
 const m=incident;m.help=true;order(m.x+m.f*26,G,'assist',{id:m.kind},-m.f)
}
function socialStep(dt){
 let m=incident;
 if(!m&&!rain.alert&&(waitSpill-=dt)<0){startSpill();m=incident}
 if(m?.pottery){potEvent(m,dt);m=null}
 cleanStep(dt);
 if(m){
  let {owner:a,friend:b,x,y,f,dark}=m;
  let q=m.age+=dt;m.step+=dt;
  const change=s=>{m.stage=s;m.age=0};
  if(m.stage==='walk'){
   const stop=rain.alert||(dark?night<.24:night>.42);
   const here=walk(a,x-f*33,y,104,dt);
   walk(b,a.x-f*153,646,108,dt);
   if(stop){m.cancel=true;change('leave')}
   else if(here||hero.dash&&Math.abs(hero.x-a.x)<45&&a.x>min+50&&a.x<2650){
    m.x=a.x+f*33;m.y=a.y;m.step=0;a.fixed=true;change('wait')
   }
  }else if(m.stage==='wait'){
   stillAt(a,dt,73*f);a.nod=23;a.handJob=1-smooth(q/.7);
   a.shoo=.62*windowed(q,.15,.74);
   if(q>.38&&!m.heard){m.heard=true;if(Math.abs(x-hero.x)<550)sound.event('spill',dark)}
   if(m.help&&!hero.action&&!hero.target)m.help=false;
   if(m.help&&hero.action?.kind==='assist'){change('give');m.player=true}
   else if(q>2.5&&!m.help){
    if(walk(b,x+24*f,y+3,135,dt)){b.fixed=true;change('give')}
   }else stillAt(b,dt,63*f)
  }else if(m.stage==='give'){
   const helper=m.player?hero.motion:b;
   stillAt(a,dt,74*f);stillAt(b,dt,(m.player?1:-1)*f*75);
   helper.handJob=windowed(q,.08,2.45,.47);if(dark&&!m.player)b.lamp=1;
   helper.low=windowed(q,.22,.89,.65);
   a.handJob=smooth((q-1.29)/.57);a.nod=18*(1-a.handJob);
   a.happy=windowed(q,2.41,3.18)*(.66+.17*sin(q*11));
   a.nod+=a.happy*14*sin(11*q);
   if(q>1.86&&!m.thanks){
    m.thanks=true;if(Math.abs(x-hero.x)<525)sound.event('return',dark)
   }
   if(q>3.85){a.happy=b.handJob=b.low=0;a.fixed=b.fixed=false;helper.handJob=0;change('leave')}
  }else{
   const side=m.cancel?(a.x<850?-1:1):f;
   const edge=side===1?2936:WEST_EXIT;
   const done=walk(a,edge,601,rain.alert?163:113,dt);
   if(walk(b,edge,654,rain.alert?170:121,dt)&&done){
    people=people.filter(v=>v!==a&&v!==b);
    incident=null;waitSpill=5.5+Math.random()*7
   }
  }
 }
 rainPeople(dt)
}
function handsOf(a){
 const m=a===hero?a.motion:a,u=a===hero?size():a.u;
 if(m.anchor)return [a.x+(a.dx||0)+u*m.anchor[0],a.y+(a.dy||0)-u*m.anchor[1]];
 const [l,r]=m.hand||[[.15,.94],[.18,.94]];
 return [a.x+(a.dx||0)+u*.5*(l[0]+r[0]),a.y+(a.dy||0)-u*.5*(l[1]+r[1])]
}
function spilled(){
 roadArt();if(incident?.pottery){potArt(incident);return}
 const m=incident;if(!m)return;
 const {x,y,kind,f,owner:a,friend:b,dark,stage,age:q}=m;
 let standing=stage==='walk'||stage==='leave',help=stage==='give';
 layer(standing?a.y+a.dy+.85:y+5,standing?a.x:x,86,'passing goods',()=>{
  const A=handsOf(a),B=handsOf(m.player?hero:b);
  if(dark){A[1]+=6;B[1]+=6} // Keep the bail, rather than the flame, between the hands.
  const fall=standing?0:help?1:sat(q/.43);
  const pickup=help?smooth((q-.68)/.38):0;
  const back=help?smooth((q-1.53)/.69):0;
  let dx=lerp(lerp(lerp(A[0],x,fall),B[0],pickup),A[0],back);
  let dy=lerp(lerp(lerp(A[1],y-10,fall**2)-14*fall*(1-fall),B[1],pickup),A[1],back);
  let down=fall*(1-pickup);
  if(down)shadow(dx,y,17,2.6,.76*down);
  const loose=kind.includes('basket')||kind==='flowers';
  if(dark){
   mirrorObject(dx,dy,16,16,y,'#562f22');
   lanternAt(dx,dy,16,1-smooth((fall-.82)/.18)+back,y,1.4*down)
  }
  else flat(dx-42,dy-34,86,68,()=>{
   itemArt(kind,dx,dy,30,down*f*.97);
   if(loose&&down)for(let k=0;k<4;k++){
    const r=sat((m.step-.22-.045*k)/.57);
    itemArt(kind==='flowers'?'flowers':k%2?'tomato':'onion',dx+(k*16-23)*r*down,dy+down*(9-35*r*(1-r)+sin(k)*3),9)
   }
  })
 })
}
// One person at a time in the narrow galli. Scale follows the depth
// along the lane. The walk cycle uses distance in the actor's own space.
let passage,visitNo,visitDelay;
function laneStep(dt){
 if(!passage){
  if((visitDelay-=dt)>0)return;
  const n=visitNo++,f=n%2?-1:1,fromTown=n%3===1;
  const a=addPerson(['Bina','Suraj','Rupa','Sujan'][n%4],'Galli'+n%4,fromTown?(f>0?2928:WEST_EXIT):1425,fromTown?603:432,fromTown?54:27);
  passage=Object.assign(a,{out:!fromTown,f,alley:true,dist:0,stage:fromTown?'approach':'emerge',yaw:fromTown?-71*f:5,
   lane:575+Math.random()*68,limit:1430+f*(380+Math.random()*540)});
 }
 const a=passage;
 const dismiss=()=>{people=people.filter(p=>p!==a);passage=null;visitDelay=4+9*Math.random()};
 const speed=rain.alert?152:83,back=a.stage==='recede';
 damp(a,'lamp',+(night>.41),4,dt);
 if(a.lamp<.01)a.lamp=0;
 if(a.stage==='emerge'||back){
  a.fixed=true;
  a.dist=sat(a.dist+(back?-1:1)*dt*(rain.alert?.32:.231));
  const s=a.dist,z=(.36*s+.64*s*s);
  // Step into view from behind the left reveal instead of scaling from a point.
  a.u=27+27*z;
  a.appear=smooth(s/.13);
  const x=1422+10*z+2*sin(3*s);
  const dy=432+119*z;
  gait(a,x,dy,dt);
  const angle=back?(a.f===1?-178:178):6+21*a.f*smooth((s-.86)/.14);
  damp(a,'laneYaw',angle,9,dt,a.yaw);a.yaw=a.laneYaw;
  if(back&&!s){dismiss();return}
  if(!back&&s===1){a.fixed=false;a.stage='cross'}
 }else if(a.stage==='cross'){
  const edge=rain.alert?(a.f>0?2940:WEST_EXIT):a.limit;
  if(walk(a,edge,a.lane,speed,dt)){if(rain.alert)dismiss();else a.stage='look'}
 }else if(a.stage==='look'){
  stillAt(a,dt,25*a.f);watchPlayer(a,a.x,a.y,dt);
  if((a.age+=dt)>2.4||rain.alert)a.stage='approach'
 }else{
  const gap=Math.abs(a.x-1432),z=smooth((190-gap)/182);
  if(walk(a,1432,lerp(a.lane,551,z),speed,dt)){
   a.stage='recede';a.dist=1;a.fixed=true;a.laneYaw=a.yaw
  }
 }
}
// Reserve a side before meeting an oncoming resident. Offsets are visual
// steering, so the route and a held object's target never get overwritten.
function separate(dt){
 for(let i=0;i<2;i++)play.kids[i].y=625+5*i+(play.exit===undefined?0:27*proximity(play.kids[i].x,177,416,99));
 play.kite.y=586+38*smooth((397-play.kite.x)/93);
 const d=hunt.canine,b=hunt.tabby;
 d.x=hunt.dog;d.y=d.floor;b.x=hunt.cat;b.y=hunt.cy;
 const group=people.filter(a=>!a.hidden&&a.x>WEST_EXIT&&a.x<2920&&(!a.alley||a.y>504));
 if(play.exit===undefined||play.exit<6.4)group.push(...play.kids);
 if(play.kite.x>WEST_EXIT)group.push(play.kite);
 group.push(d);if(b.y>553)group.push(b);
 const props=[...chorus,...items.filter(o=>o!==hero.held),{x:hero.x,y:hero.y,v:hero.vx},
    ...stalls.flatMap(s=>s.stock.filter(i=>i.where==='outside'))];
 if(!play.wellEmpty){const w=wellStep();if(w.x<441)props.push(w)}
 if(incident?.stage==='wait'||incident?.stage==='give')props.push(incident);
 const all=group.concat(props);
 for(const a of group){
  a.dx??=0;a.dy??=0;
  const v=(a.x-(a.prevLaneX??a.x))/dt;a.prevLaneX=a.x;
  damp(a,'v',clamp(v,-278,278),11,dt);
  const approach=a.hook&&a.state==='visit'&&Math.abs(a.x-a.hook.x-21)<(a.hook===hooks[1]?144:80);
  const still=approach||a.fixed||a.inside||a.state==='step'||a===d&&a.sleep>.4;
  a.mobility=still?0:(a===d||a===b?.74:1);
  a.minLane=537+39*proximity(a.x,368,666,97);
  if(!a.hook&&!a.fixed){
   const seated=(a.role==='seat'||a.role==='night')&&a.state==='go'&&Math.abs(a.x-a.goal)<119;
   if(!seated){
    for(const tender of keepers){
     if(tender.hidden||tender.state==='return'||Math.abs(tender.x-tender.hook.x)>205)continue;
     const z=tender.hook.x+21;
     a.minLane=Math.max(a.minLane,537+54*proximity(a.x,z-93,z+62,98))
    }
   }
   if(a.state!=='go'||!seated)a.minLane=Math.max(a.minLane,537+57*proximity(a.x,2242,2440,115)*(1-smooth(procession/1.38)));
   for(const s of stalls){
    const active=s.job||s.queue.length;
    if(!s.latched||active)a.minLane=Math.max(a.minLane,537+(active?52:41)*proximity(a.x,s.left-19,s.left+s.w+23,80))
   }
  }
  a.maxLane=712;a.py=still?0:clamp(0,a.minLane-a.y,711-a.y);
  a.px=0;a.yieldTo=1;
  if(a.alley&&a.y<540){a.py=0;damp(a,'dy',0,8,dt)}
  if(a===porter&&a.state==='travel'&&Math.abs(a.x-patch.x)<132){a.mobility=0;a.py=0}
  if(passage&&passage!==a&&!still&&(passage.stage==='emerge'||passage.stage==='recede'||passage.stage==='approach')){
   const mouth=537+53*proximity(a.x,1384,1470,92)*smooth((passage.y-427)/72)*smooth((185-Math.abs(passage.x-1432))/90);
   a.minLane=Math.max(a.minLane,mouth);
   a.py=Math.max(a.py,a.minLane-a.y)
  }
  if(!a.mobility)continue;
  if(patch&&a!==porter&&!(a===incident?.owner&&incident?.site===patch)){
   const ahead=patch.x-a.x;
   const w=patch.leaves?69:91;
   const start=a.v*ahead>=0?147:52;
   const inside=smooth((w+start-Math.abs(ahead))/start);
   if(inside>0){
    const clearance=patch.leaves?34:48;
    if(a.debris!==patch){
     a.debris=patch;
     const curb=Math.max(543,581*proximity(patch.x,283,682,95),589*proximity(patch.x,820,1060,80),593*proximity(patch.x,2237,2458,80));
     a.sign=patch.y+clearance>688?-1:patch.y-clearance<curb?1:a.y+a.dy<patch.y?-1:1;
     if(a.sign<0&&patch.y-clearance<a.minLane)a.minLane=Math.max(538,patch.y-clearance)
    }
    const pass=patch.y+a.sign*clearance;
    if(!patch.leaves&&ahead*a.v>0&&Math.abs(ahead)<135&&(pass-a.y-a.dy)*a.sign>10)a.yieldTo=.34;
    a.py+=a.sign*Math.max(0,a.sign*(pass-a.y-a.py))*inside;
    if(!patch.leaves&&inside>.07){
     if(a.sign<0)a.minLane=Math.min(a.minLane,pass);if(a.sign>0)a.minLane=Math.max(a.minLane,lerp(a.minLane,pass,inside));
     else a.maxLane=lerp(712,pass,inside)
    }
   }
  }
 }
 for(let pass=0;pass<3;pass++){
  for(let i=0;i<group.length;i++){
   const a=group[i];
   for(let j=i+1;j<all.length;j++){
    const v=all[j],w=a.mobility,u=j<group.length?v.mobility:0;
    if(!(u+w)||Math.abs(a.x-v.x)>205||Math.abs(a.y-v.y)>158)continue;
    const diff=a.x-v.x,closing=(v.v||0)-a.v;
    const rx=a===d||v===d?68:a.umbrella||v.umbrella?65:51;
    const ry=a===d||v===d?32:36;
    const look=diff*closing>0?Math.min(143,Math.abs(closing)*.59):0;
    const k=smooth((rx+look+20-Math.abs(diff))/(rx*.48+look+20));
    if(!k)continue;
    const ay=a.y+a.py,by=v.y+(u?v.py:0);
    const actual=a.y+a.dy-v.y-(v.dy||0);
    let dir=Math.abs(actual)>6?Math.sign(actual):a.y===v.y?1:Math.sign(a.y-v.y);
    if(!u&&w&&by-ry<a.minLane)dir=1;
    else if(!w&&u&&ay-ry<v.minLane)dir=-1;
    else if(!u&&by+ry>712)dir=-1;
    else if(!w&&ay+ry>712)dir=1;
    if(Math.abs(ay-by)>ry+4)continue;
    const need=ry*k-dir*(ay-by);
    if(need<=0)continue;
    const roomA=w?Math.max(0,dir>0?a.maxLane-ay:ay-a.minLane):0;
    const roomB=u?Math.max(0,dir<0?v.maxLane-by:by-v.minLane):0;
    const left=Math.min(roomA,Math.max(need-roomB,need*w/(u+w)));
    const right=Math.min(roomB,need-left);
    if(w)a.py+=left*dir;
    if(u)v.py-=right*dir;
    if(pass===2&&need>left+right+3&&diff*closing>0&&Math.abs(diff)>32){
     const mover=w&&(!u||Math.abs(a.v)>=Math.abs(v.v))?a:v;
     mover.yieldTo=.45
    }
   }
  }
 }
 // Reserve the closest approach of two crossing routes. The resulting
 // displacement is a velocity target for the next quarter-second. Even a
 // crowded passing manoeuvre never changes a resident's position instantly.
 for(const a of group){
  const py=a.y+a.dy;
  a.nextLane=clamp(py+clamp(a.py-a.dy,-24,24),a.minLane,a.maxLane);
  if(!a.mobility)a.nextLane=py
 }
 for(let i=0;i<group.length;i++){
  const a=group[i];
  for(let j=i+1;j<group.length;j++){
   const v=group[j];
   if(!a.mobility&&!v.mobility||Math.abs(a.x-v.x)>157)continue;
   const rx=a===d||v===d?51:40,delta=a.x-v.x,dv=a.v-v.v;
   const closest=delta*dv<0?Math.max(0,Math.abs(delta)-Math.abs(dv)*.29):Math.abs(delta);
   if(closest>=rx)continue;
   const gap=30*Math.sqrt(1-(closest/rx)**2),dist=a.nextLane-v.nextLane;
   if(Math.abs(dist)>=gap)continue;
   const y=a.y+a.dy-v.y-v.dy;
   let front=(Math.abs(y)>4?y:dist)>0?a:v,back=a===front?v:a;
   if(room(front,false)+room(back,true)<gap*.48 && room(front,true)+room(back,false)>gap*1.15
      && Math.abs(y)<23){const save=front;front=back;back=save}
   function room(a,up){
    if(!a.mobility)return 0;
    return Math.max(0,up?a.nextLane-a.minLane:a.maxLane-a.nextLane)
   }
   const free=room(back,true),space=room(front,false);
   const needed=gap+back.nextLane-front.nextLane;
   const advance=Math.min(space,Math.max(needed*.5,needed-free));
   back.nextLane-=Math.min(free,needed-advance);front.nextLane+=advance;
   if(free+space<needed-2&&delta*dv<0&&Math.abs(delta)>38){
    const yieldWalk=Math.abs(a.v)>Math.abs(v.v)?a:v;
    if(yieldWalk.mobility)yieldWalk.yieldTo=.35
   }
  }
 }


 for(const a of group){
  // Limit both velocity and acceleration. No hard correction after a pass.
  const diff=a.mobility?a.nextLane-a.y-a.dy:a.py-a.dy;
  const velocity=clamp(diff*8,-114,114);
  damp(a,'steer',velocity,17,dt);
  a.dy+=a.steer*dt;
  if(!still&&a.x>=354&&a.x<=670&&a.y+a.dy<564){
   a.dy=564-a.y;a.steer=Math.max(0,a.steer)
  }
  if(Math.abs(diff)<.04&&Math.abs(a.steer)<.3)a.dy+=diff;
  damp(a,'dx',0,8,dt);damp(a,'paceScale',a.yieldTo,6,dt,1)
 }
}


let nightWash;
function dusk(){
 if(night<=.001||demo)return;
 const w=W+12,h=720/zoom+12,x=cam-6,y=-padY-Math.round(liftView)-6;
 const ox=Math.round((hero.x-x)/3)*3,oy=Math.round((hero.y-y)/3)*3;
 const key=[ox,oy,y,Math.round(night*320),!!graphics].join('/');
 const k=nightWash??=mistSheet(384,216);
 if(k.key!==key){
  k.key=key;k.save();k.clearRect(0,0,384,216);k.scale(384/w,216/h);
  const g=k.createLinearGradient(0,-50-y,0,730-y);
  g.addColorStop(0,'#07142a');g.addColorStop(.5,'#0b1830');g.addColorStop(.71,'#061024');g.addColorStop(1,'#0f2037');
  k.globalAlpha=night*(graphics?.638:.592);k.fillStyle=g;k.fillRect(0,0,w,h);
  k.globalAlpha=.097*sin(pi*night);k.fillStyle='#ad2947';k.fillRect(0,0,w,h);
  k.globalAlpha=.68*night;
  let sky=k.createLinearGradient(0,-31-y,0,303-y);sky.addColorStop(0,'#030c1e');sky.addColorStop(1,'#14254900');
  k.fillStyle=sky;k.fillRect(0,0,w,h);
  k.globalAlpha=.48*night;
  let v=k.createRadialGradient(ox,oy-41,75,ox,oy-41,808);
  v.addColorStop(0,'#01041200');v.addColorStop(1,'#010412bb');
  k.fillStyle=v;k.fillRect(0,0,w,h);k.restore()
 }
 c.drawImage(k.canvas,x,y,w,h)
}
function lanternAt(x,y,w,lit=0,floor=0,angle=0){
 const flicker=lit*(.93+.04*sin(t*12+x)+.03*cos(t*18.7+x*.1));
 if(flicker>.01){
  litPoint(x,y+4);poolLight(x,floor,51*w/24,.45*flicker*w/24);
  poolGlint(x-Math.sin(angle)*w*.12,Math.max(548,floor)+(Math.max(548,floor)-y)*.79,flicker*w/24)
 }
 const r=lit>.01?w*1.23:w*.59;
 flat(x-r,y-r,2*r,2*r,()=>{
  c.save();c.translate(x,y);c.rotate(angle);
  itemArt('g3-lantern',0,0,w);
  darkRect(-w*.5,-w*.5,w,w,(1-flicker)*(.81*night));
  if(flicker>.01){
   c.globalCompositeOperation='screen';
   halo(0,w*.105,w*.92,.49*flicker,'#ff892c');
   halo(0,w*.126,w*.44,.9*flicker,'#ffbe42');
   c.fillStyle='#fff4b9';c.beginPath();c.ellipse(0,w*.16,w/24,w*.11,0,0,2*pi);c.fill()
  }
  c.restore()
 })
}
function fixedLights(){
 for(const h of hooks)for(const p of h.bowls)if(p.x>=cam-44&&p.x<=cam+W+44)palaArt(p);
 for(const l of fixtures){
  l.glow=0;
  const {x,top,y,circuit,painted,roof}=l;
  if(x<cam-124||x>cam+W+124||y+liftView>845)continue;
  const power=hooks[circuit].power*(1-.14*rain.cover);
  // Paint on the facade, behind walkers and under fog. On the western left
  // corner the original lamp is in the painting. Only its glass needs light.
  const swing=painted?0:(.028*sin(2.6*t+x*.28)+breeze.force*.12);
  const dx=x-16*sin(swing),dy=top+16*cos(swing);
  const glow=power*(.93+.04*sin(t*12+x*.28)+.03*cos(t*18.7+x));
  l.glow=glow;l.dx=dx;l.dy=dy;
  c.save();
  if(!painted){
   c.translate(x,top);c.rotate(swing);
   c.fillStyle='#261916';c.fillRect(-2,-1,4,2);
   c.lineWidth=1.25;c.strokeStyle='#39251b';
   c.beginPath();c.moveTo(0,0);c.lineTo(0,11);c.stroke();
   c.strokeStyle='#a8824f';c.lineWidth=.65;
   for(let q=2;q<10;q+=3){c.beginPath();c.ellipse(0,q,.85,1.8,0,0,TAU2);c.stroke()}
   c.globalAlpha=1-.22*rain.cover-.27*night;
   c.drawImage(images['g3-lantern'],-10,6,20,20)
  }
  c.restore();
  if(glow>.002){
   c.save();c.globalCompositeOperation='screen';
   halo(x,top+1,23,.27*glow,'#ea8135');
   halo(dx,dy,22,.44*glow,'#ff8b23');
   halo(dx,dy+1,10,.93*glow,'#ffbd45');
   c.fillStyle='#ffeea1';c.globalAlpha=.94*glow;
   c.fillRect(dx-2.85,dy-1.55,5.7,5.2);
   c.fillStyle='#fff6cc';c.fillRect(dx-.9,dy-.7,1.8,3.7);
   c.restore();
   if(roof==='western eave'||roof==='home gallery'){
    poolLight(x,roof==='western eave'?207:294,31,.32*glow)
   }else{
    const floor=roof==='falcha eave'?491:roof==='low veranda'?474:528;
    poolLight(dx,floor,44,.28*glow);
   }
  }
 }
}
function duskCreatures(){
 const n=smooth((night-.58)/.29);
 let cycle=(lifeAge+13)%21;
 if(n>.01){
  for(let i=0;i<3;i++){
   let q=cycle-.52*i;
   animal('bat',2824-264*q,43+38*sin(q*2+i)+24*cos(3*q-i)-40*i-230*(1-n),31+3*i,-1,23,true)
  }
 }
 if(n<1){
  let r=lifeAge%37;
  for(let j=0;j<3;j++){
   let q=r-.24*j,x=84+206*q,y=-13+26*sin(q*1.52-j)+9*sin(q*3)+j*11-n*290;
   if(q>0&&x<2898)animal('swallow',x,y,27,1,16,true)
  }
 }
 for(const b of feed.crows)renderCrow(b);
}
function haunt(){
 const deep=smooth((night-.64)/.34);if(deep<.01)return;
 // One shadow only in the passages. Withdraw when the player comes close.
 const q=(lifeAge+3)%28;
 for(const [x,y,delay] of [[1422,503,2],[2348,499,14],[569,515,22]]){
  let strength=deep*windowed(q,delay,delay+3.45,1.12)*smooth((Math.abs(x-hero.x)-65)/135);
  if(strength<.01)continue;
  c.save();c.globalAlpha=strength;c.translate(x+2*cos(t*1.07),y);
  let e=c.createLinearGradient(0,-84,0,0);e.addColorStop(.28,'#000410');e.addColorStop(1,'#01041200');
  c.fillStyle=e;c.beginPath();c.moveTo(-19,1);c.bezierCurveTo(-10,-27,-18,-47,-6,-61);
  c.bezierCurveTo(-13,-91,12,-84,8,-59);c.bezierCurveTo(18,-48,13,-20,21,0);c.fill();
  if(sin(t*2)>.09){dot(-2,-68,1,'#d9d7b8');dot(3,-68,1,'#d9d7b8')}
  c.restore()
 }
 c.save();c.globalCompositeOperation='screen';
 for(let j=0;j<(9);j++){
  const x=cam-338+((j*356+t*12+cam*.19)%(W+676));
  c.save();c.translate(x,547+55*sin(j+t*.19));c.scale(1,.143);
  halo(0,0,278,.152*deep,'#6e8f9d');c.restore()
 }
 c.restore()
}
function worldFrame(){
 layers.length=overflow=tileNo=0;
 if(clockFraction!==worldFrame.last){
  worldFrame.last=clockFraction;$('day').parentElement.style.setProperty('--clock',clockFraction.toFixed(4))
 }
 if(!useBase)dusk();nightSky();Landmarks.lamps();StreetLife.windows();fixedLights();
 StreetLight.begin();StreetLight.galli();Court.view();duskCreatures();haunt();visitorArt();scenery();wetBricks();marks();roofGlimmer();
 if(liftView<405){
  wellArt();stockDisplay();festival();StreetLife.ride();for(let a of people)drawWalker(a);spilled()
 }
 children();flock();pets();
 for(let o of items){
  if(o===hero.held||o===hero.action?.item&&hero.action.time>=0)continue;
  layer(o.y,o.x,37,o.id,()=>{
   const u=size();shadow(o.x,o.y,18,3,.78);shadow(o.x,o.y,9,1.65,.87-.14*rain.cover);
   if(o.id==='gagri'||o.id==='bell')cargo(o.id,o.x,o.y-.13055*u,u);
   else flat(o.x-17,o.y-26,34,34,()=>{cargo(o.id,o.x,o.y-.15*u,u);darkRect(o.x-17,o.y-26,34,34,.61*night)})
  })
 }
 if(prop)layer(prop.y,prop.x,prop.w*prop.scale,'model',()=>flat(prop.x-prop.w*prop.scale,prop.y-1.1*prop.w*prop.scale,2*prop.w*prop.scale,1.8*prop.w*prop.scale,drawProp));
 if(hero.target&&!editing)ring(hero.target.x,G,19+sin(t*4)*4,.8);
 layer(hero.ground?hero.y:(hero.travelPlane??G),hero.x,123,'Nayan',nayan);
 drawWetActors();
 if(!graphics&&night>.005){
  c.save();c.fillStyle='rgba(10,25,61,'+(.19*night)+')';c.fillRect(cam-3,-550,W+6,1360);c.restore()
 }
 if(rain.damp>.14)wakes();if(rain.wet>.01)showers();else showers.light=false
}

function update(dt){
 accumulator+=dt*timeScale;
 while(accumulator>=1/120-1e-9){ fixed(1/120);accumulator-=1/120 }
}
function fixed(dt){
 if(freeze>0&&!demo){freeze=Math.max(0,freeze-dt);return}
 windStep(dt);sound.tick(dt,hero);
 if(demo){demoT+=dt;return}
 let a=hero,px=a.x,old=a.vx;
 simulate(dt);
 if(!editing){animateHuman(a,dt,px,old);events(dt);a.interact=Math.max(0,(a.interact||0)-dt);
 if(a.ground&&Math.abs(old)>288&&Math.sign(old)!==direction()&&!(a.skid>0)){feedback(a.x,a.y,'skid',Math.sign(old));a.skid=.16}
 a.skid=Math.max(0,(a.skid||0)-dt)}
}
function animateHuman(a,dt,x,old){
 const m=a.motion??={phase:a.phase||0,yaw:77*a.f,swing:1},s=Math.abs(a.x-x)/dt/size(),fall=a.vy,C=a.climb,hold=a.wall||a.squat?.wall;
 let paused=a.action||C,air=!a.ground&&!hold&&!C,turn=clamp((a.vx-old)/dt/1850,-1,1);
 let action=a.action,prog=action?sat(action.time/1.067):0;
 let stage=action?.kind==='assist'?0:action?(action.kind==='pick'?prog:1-prog):a.held?1:0;
 let low=action?smooth(stage/.38)*(1-smooth((stage-.5)/.5)):0;
 let crouch=a.squat?smooth(1-a.squat.left/a.squat.dur):0;
 let impact=a.land>0?sin(pi*sat(a.land/(a.recover||.239))**1.64)*(a.impact||1):0;
 m.hard=a.landing===3?impact:0;
 m.launch=smooth((t-(a.startedJump??-1))/.206);
 if(a.kick>0){m.kickedAt=a.startedJump??t;m.kickSide=a.kickDir}
 m.push=air?1-smooth((t-(m.kickedAt??-1))/.24):0;
 m.runJump=!!a.runJump;
 let below=G;
 if(air&&fall>0)for(const l of surfaces)if(l!==a.skip&&l.y>=a.y&&a.x>=l.l-5&&a.x<=l.r+5)below=Math.min(l.y,below);
 m.arrive=air&&fall>0?1-smooth((below-a.y)/116):0;
 m.dashT=sat((t-(a.dashTime??-1))/.155);m.aerial=a.aerial;
 m.cloth=damp(m,'wake',a.dash?1:0,a.dash?33:10,dt);
 m.dashAge=t-(a.dashTime??-3);
 // Give the grounded push-off a short compression without delaying input.
 if(a.dash)m.phase=((m.swing>0?.73:.23)+.27*m.dashT)%1;
 const settling=a.ground&&!a.dash&&m.dashAge<.32&&!a.aerial;
 const brake=settling?sin(pi*sat((m.dashAge-.155)/.165))*(direction()?.19:.68):0;
 if(!a.dash&&m.wasDash&&a.ground)m.phase=m.swing>0?0:.5;
 m.wasDash=!!a.dash;
 damp(m,'bend',Math.max(.77*crouch,impact,brake,a.dash&&!a.aerial?.26*(1-smooth(m.dashAge/.05)):0),a.squat?67:39,dt);
 damp(m,'press',hold?crouch:0,110,dt);
 damp(m,'speed',Math.min(5.23,paused?0:s),22,dt);
 damp(m,'bank',turn,12,dt);damp(m,'move',paused?0:smooth(s/.8),19,dt);
 damp(m,'run',smooth((m.speed-1.03)/1.84),20,dt);
 damp(m,'airPose',air?1:0,air?19:28,dt);damp(m,'brace',hold?1:0,hold?39:18,dt);
 damp(m,'dashPose',a.dash?1-.12*smooth((m.dashT-.72)/.28):0,a.dash?79:21,dt);
 damp(m,'carry',smooth(stage/.38),23,dt);if(action?.kind!=='assist')damp(m,'low',low,35,dt);
 damp(m,'cling',C?1:0,C?61:34,dt);damp(m,'fall',fall,32,dt,fall);
 if(hold)m.wallX=a.face?Math.abs(a.face.x-a.x)/size():radius/size();
 let yaw=hold?90*hold:C?90*C.f:77*a.f;
 if(a.kickDir&&m.push)yaw=lerp(-90*a.kickDir,77*a.kickDir,smooth((t-m.kickedAt)/.165));
 damp(m,'yaw',yaw,a.dash?70:C||hold?59:m.push?48:19,dt);

 if(a.ground&&!paused&&a.dash<=0){
  let D=Motion.stride(m.speed);
  m.phase=(m.phase+Math.abs(a.x-x)/(D*size()))%1;
  if(m.move<.012)m.phase=.136;
 }
 if(C){m.rise=C.rise;m.lip=(C.x-a.x)*C.f/size();m.edge=(a.y-C.goal.y)/size()}
 if(!C&&m.cling<.005)m.cling=m.rise=0;
 m.item=action?.kind==='assist'?null:action&&action.time>=0?action.item.id:a.held?.id;
 a.phase=m.phase
}
// A wall is a single exposed strip of masonry with a definite approach side.
// Its base stops above the pavement. No walkable deck implies a wall.
const radius=.31*size();
const faces=[
 [-842,396,518,1],[-615,396,518,-1],[-672,84,396,-1],
 [-70,392,518,1],[359,112,518,-1],[3,112,392,1],
 [850,141,518,-1],[1119,141,381,-1],
 [1389,14,518,-1],[1468,76,518,1],[2576,8,518,-1]
].map(([x,top,base,f])=>({x,top,base,f}));
// The alley is only 48 units wide after allowing for his body. Even when
// the player steers back toward the launch wall, keep his shoulders inside.
const alleyWalls=faces.filter(w=>w.x===1389||w.x===1468);
function boundAlley(a,ox){
 for(const w of alleyWalls){
  const edge=w.x-radius*w.f;
  if(a.y<w.top||a.y>w.base||(ox-edge)*w.f>0||(a.x-edge)*w.f<=0)continue;
  a.x=edge;a.vx=0
 }
}
function catchWall(a,ox,oy,d,dt){
 const prev=a.wall;a.wall=0;
 if(!d||a.ground||a.kick||a.dash||keys.s||keys.arrowdown||a.dropGuard>t)return;
 for(const w of faces){
  if(w.f!==d||a.y<w.top||a.y>w.base)continue;
  const contact=w.x-radius*d,before=(ox-contact)*d,after=(a.x-contact)*d;
  // Keep the rising arc intact. Pushing toward a wall can stop horizontal
  // movement but cannot change the apex or provide an extra upward impulse.
  if(before>1||after<-.1||a.vx*d<0)continue;
  a.x=contact;a.vx=0;
  if(a.vy<0)return;
  if(!prev||a.face!==w){a.wallAge=0;a.grabSpeed=Math.min(205,a.vy)}
  a.wall=d;a.face=w;a.f=d;a.air=true;a.grace=0;a.wallAge+=dt;
  const speed=lerp(a.grabSpeed,28,smooth(a.wallAge/.10))+44*smooth((a.wallAge-.1)/.45);
  a.vy=speed;a.y=oy+speed*dt;
  if(a.y>w.base)a.wall=0;
  return
 }
}
function prepareJump(a){
 if(a.squat||!a.jump||(!a.grace&&!a.wall))return;
 const dur=a.wall?2/60:a.ground?8/120:0;
 a.squat={left:dur,dur:dur||1/120,wall:a.wall,base:a.y};
 a.jump=a.dash=a.land=a.grace=0;
 if(a.motion)a.motion.swing=cos(a.motion.phase*2*pi-.84)>=0?-1:1
}
function windup(a,dt){
 const q=a.squat;if(!q)return false;
 if(q.left>1e-6){
  q.left-=dt;
  if(q.wall){a.vx=a.vy=0;a.y=q.base;return true}
  return false
 }
 if(q.wall){
  a.vx=-q.wall*296;a.kick=.10;a.kickDir=a.f=-q.wall;a.air=true;
  a.quietUntil=t+.45;
  feedback(a.x+radius*q.wall,a.y-22,'kick',-q.wall)
 }
 sound.event('jump');
 a.vy=-jumpSpeed;a.peakY=a.y;a.departed=a.ledge;a.startedJump=t;
 a.runJump=!!q.wall||Math.abs(a.vx)>80;
 a.wall=a.land=a.dash=a.jump=a.grace=0;a.ground=false;a.ledge=null;a.squat=null;
 return false
}
// Split the apex step between ascent and descent. Early button release has
// no effect. A wall jump, ledge kick and ground jump use the same launch.
function fallStep(a,dt){
 let dy=0;
 if(a.vy<0){
  const up=Math.min(dt,-a.vy/ascentGravity);
  dy=up*(a.vy+.5*up*ascentGravity);
  a.vy=Math.min(0,a.vy+up*ascentGravity);
  dt-=up;
  if(dt>0)a.vy=0
 }
 if(dt>0){
  const next=Math.min(964,a.vy+fallGravity*dt);
  dy+=dt*(a.vy+next)*.5;a.vy=next
 }
 return dy
}
const hangLength=1.605*size();
function tryLip(a,d){
 if(!d||a.climb||a.action||a.held||a.squat||a.skip||a.dash||a.wall||a.ground||a.vy<0||
    keys.s||keys.arrowdown||a.dropGuard>t)return;
 let best,cost=Infinity;
 for(const g of surfaces){
  if(g===a.departed)continue;
  const edge=d>0?g.l:g.r,dx=(edge-a.x)*d,dy=a.y-g.y;
  if(dx<radius-7||dx>radius+7||dy<hangLength-18||dy>hangLength+.01)continue;
  const hx=edge-d*radius;
  if(hx<min||hx>max||g.y+hangLength>G)continue;
  // A lower deck under the hanging feet would cut through the legs.
  if(surfaces.some(s=>s.y>g.y&&s.y<g.y+hangLength&&hx>=s.l&&hx<=s.r))continue;
  const score=Math.abs(dx-radius)+hangLength-dy;
  if(score<cost){best={x:edge,goal:g,f:d};cost=score}
 }
 if(!best)return;
 a.climb={...best,x0:a.x,y0:a.y,age:0,rise:0,grip:0,state:'hang',toward:0};
 a.f=d;a.target=a.ledge=null;a.ground=false;
 a.vx=a.vy=a.jump=a.dash=a.land=a.grace=a.kick=a.wall=0;
 a.quietUntil=t+.3
}
function leaveLip(a,jump){
 const b=a.climb;if(!b||b.state!=='hang')return;
 a.climb=null;a.departed=b.goal;a.dropGuard=t+.19;
 a.grace=a.wall=a.vx=a.vy=0;a.peakY=a.y;
 if(jump){
  a.squat={left:0,dur:1/120,wall:b.f,base:a.y};
  windup(a,0)
 }else a.vy=55
}
function climbStep(a,dt){
 const b=a.climb,U=size(),z=b.goal.y;
 b.age+=dt;b.grip=smooth(b.age/.085);
 if(b.state==='hang'){
  b.toward=direction()===b.f?b.toward+dt:0;
  if(b.toward>=.14)b.state='pull'
 }else b.rise=sat(b.rise+dt/.75);
 const M=b.rise;
 // Transfer weight from hands to the raised knee, then to the planted foot.
 const dy=(1.605+.071*sin(pi*sat(M/.16))-.80*smooth((M-.1)/.43)-.51*smooth((M-.46)/.285)-.295*smooth((M-.681)/.319))*U;
 const lip=.31-.16*smooth((M-.1)/.365)-.43*smooth((M-.421)/.481);
 a.x=lerp(b.x0,b.x-b.f*U*lip,b.grip);
 a.y=lerp(b.y0,z+dy,b.grip);
 if(M===1){
  a.x=clamp(a.x,b.goal.l+1,b.goal.r-1);
  a.y=z;a.ground=true;a.ledge=b.goal;a.departed=null;a.grace=.12;
  a.anchor=Math.max(0,309-z);a.land=0;a.peakY=z;a.air=true;a.climb=null;
 }
}
function nayan(){
 let a=hero,x=a.x,y=a.y,U=size(),m=a.motion||{yaw:77*a.f};
 let floor=a.ground?y:G;
 if(!a.ground)for(let l of surfaces)if(x>=l.l&&x<=l.r&&y<=l.y)floor=Math.min(floor,l.y);
 shadow(x,floor,.5*U,3.5,.72/(1+Math.max(0,floor-y)*.023));
 Motion.human('Nayan',m,x,y,U,t);
}

function followKayan(a,dt){
 const locked=a.wall||a.squat?.wall||a.climb;
 if(locked)a.quietUntil=t+.28;
 const calm=t<(a.quietUntil||0);
 const dir=Math.sign(a.vx);
 if(dir!==a.leadDir){a.leadDir=dir;a.steady=0}
 a.steady=(a.steady||0)+dt;
 const look=calm?0:clamp(a.vx*.25,-76,76)*smooth(a.steady/.28);
 const bias=damp(a,'ahead',look,calm?8:4.8,dt);
 const center=a.x;
 cam+=(clamp(center+bias-W*.5,WEST,camEnd)-cam)*-Math.expm1(-dt*(calm?3.9:6.9));
 if(a.ground){a.travelPlane=a.y;a.anchor=Math.max(0,309-a.y)}
 let lift=clamp(Math.min(Math.max(a.anchor,213-a.y-Math.min(0,a.vy)*.115),507-a.y-Math.max(0,a.vy)*.165),0,524);
 if(a.climb)lift=Math.max(lift,Math.max(0,320-a.climb.goal.y)*smooth(a.climb.age/.52));
 if(calm&&!a.ground)lift=Math.max(lift,270-a.y);
 const q=(t-(a.hitAt??-1))/.235;
 if(q<1)lift-=3.6*sin(q*pi)*(1-q);
 liftView+=(lift-liftView)*-Math.expm1(-dt*(a.vy>360?9:6.6));
 updateCue(a,dt)
}
// Front eaves only. Values are the individual tile pitch and front depth.
const cueRows=new Map([['home eave',12.5],['home veranda',12],['home balcony',11.6],['home gallery',11.6],['copper awning',12],['basket awning',12.1],['flower awning',11.8],['western eave',13.6],['basket house',13.1],['tall house',14.2],['gallery roof',13],['falcha eave',15],['courtyard gate',13],['eastern eave',14.1]]);
function updateCue(a,dt){
 let chosen=null,score=Infinity;
 if(!a.held&&!a.action&&!a.climb&&!a.wall){
  // Solve the descending intersection with the roof plane using the same
  // gravity, take-off speed and air acceleration as the character.
  const ready=a.ground||a.grace>0,vy=ready?-jumpSpeed:a.vy;
  const rise=vy<0?vy*vy/(2*ascentGravity):0;
  for(let s of surfaces){
   if(!cueRows.has(s.name)||a.ledge===s||s===a.skip||t<a.dropGuard)continue;
   const dy=a.y-s.y,edge=clamp(a.x,s.l,s.r),dx=Math.abs(edge-a.x);
   if(dy>rise||dy< -82||dx>142)continue;
   const secs=Math.max(0,-vy/ascentGravity)+(Math.sqrt(Math.max(0,(vy>0?vy*vy:0)+2*fallGravity*(rise-dy)))-Math.max(0,vy))/fallGravity;
   const vel=clamp(Math.sign(edge-a.x)*a.vx,-339,339),acc=Math.min(secs,(339-vel)/1400);
   if(dx>3&&dx>vel*acc+700*acc*acc+339*(secs-acc))continue;
   const rank=dx+Math.abs(dy)*.39-(s.light||0)*18;
   if(rank<score){chosen=s;score=rank}
  }
 }
 for(const s of surfaces)if(s===chosen||s.light>.001)damp(s,'light',s===chosen?1:0,s===chosen?9:13,dt)
}
function roofGlimmer(){
 for(const s of surfaces){
  if(!(s.light>.009)||s.l>cam+W||s.r<cam)continue;
  if(!s.rim){
   const n=Math.round((s.r-s.l)/cueRows.get(s.name));
   const pen=mistSheet(Math.ceil(s.r-s.l)+18,24);
   pen.translate(9,11);pen.lineCap='round';
   for(const [width,col] of [[9,'#b8741912'],[5,'#d6963231'],[2.1,'#edb6519b']]){
    pen.lineWidth=width;pen.strokeStyle=col;pen.beginPath();
    const w=(s.r-s.l)/n;
    for(let j=0;j<n;j++){
     let x=j*w,h=2.1+.49*sin(13*j);
     pen.moveTo(x+.3,-h*.5);pen.quadraticCurveTo(x+w*.5,h*1.5,x+w-.3,-h*.5)
    }
    pen.stroke()
   }
   s.rim=pen.canvas
  }
  c.save();c.globalAlpha=s.light*(.82-.34*night-.05*rain.cover);c.globalCompositeOperation='screen';
  c.drawImage(s.rim,s.l-9,s.y-11);c.restore()
 }
}
function touchDown(a,impact){
 const drop=Math.max(0,a.y-(a.peakY??a.y));
 a.landing=drop>330?3:drop>145?2:1;
 a.impact=clamp(impact/920,.29,1)*[0,.50,.78,1][a.landing];
 a.recover=[0,.133,.209,.307][a.landing];a.land=a.recover;
 if(a.landing===3)a.hitAt=t;
 a.interact=.56;a.thud=t;a.landingX=a.x;a.landingY=a.y;
 if(impact>315&&a.y>=551&&rain.damp>.07){
  Object.assign(footprints[nextStep++%footprints.length],{x:a.x,y:a.y,time:t,scale:1.05+a.landing*.22})
 }
 if(impact>315){sound.event('land');contactFX(a.x,a.y,0,a.landing)}
}
const stamps=Array.from({length:22},()=>({age:-20}));
let stampIndex=0;
function contactFX(x,y,f,power=1){
 const wet=rain.wet>.08||rain.damp>.35;
 for(let j=0;j<4+power*3;j++){
  let v=(Math.random()-.5)*(wet?115:89)-f*40;
  effects.push({x,y,v,h:-(wet?58:26)*(Math.random()+.65),age:0,wet,power})
 }
}
function marks(){
 for(let v of stamps){
  let age=t-v.age;
  if(age<0||age>3.6||v.x<cam-25||v.x>cam+W+25)continue;
  c.save();c.translate(v.x,v.y);c.rotate(v.f*.13);c.scale(v.f,1);
  c.globalAlpha=.54*(1-smooth(age/3.6));c.fillStyle='#2a1b20';
  c.beginPath();c.ellipse(2,0,4.6,1.44,0,0,TAU2);c.ellipse(-4.8,0,1.8,1.26,0,0,TAU2);c.fill();c.restore()
 }
}
function drawContact(){
 for(const p of effects){
  const j=p.age,x=p.x+p.v*j,h=p.h*j+(p.wet?312:74)*j*j;
  if(p.wet===undefined){dot(x,p.y+p.h*j+450*j*j,2.5-6*j,'#ffdd9e94');continue}
  if(h>0)continue;
  c.save();c.globalAlpha=(1-j/.4)*(p.wet?.83:.35)*(1-.62*night);
  if(p.wet)line(x,p.y+h,x-.4,p.y+h+1.6,'#d2ecf7',1.33);
  else dot(x,p.y+h,1.1+5*j,'#e5b189');
  c.restore()
 }
}

function simulate(dt){
 t+=dt;if(toast>0&&(toast-=dt)<=0)$('status').hidden=true;
 if(editing)return;
 const a=hero;
 followKayan(a,dt);
 street(dt);
 wellLook+=(clamp((hero.x-X(289))*.18,-18,18)*(1-smooth((Math.abs(hero.x-X(289))-82)/163))-wellLook)*(1-Math.exp(-dt*6));
 if(effects.length)effects=effects.filter(p=>(p.age+=dt)<.4);
 if(a.climb){climbStep(a,dt);return}
 if(a.action){a.weight=Math.max(0,a.weight-dt/.156);a.action.time+=dt;if(a.action.time>=(a.action.kind==='assist'?3.86:1.07))finish();return}
 for(let k of ['grace','cd','kick','land','jump','dash'])a[k]=Math.max(0,a[k]-dt);
 let d=direction(),q=a.target;
 if(d)a.target=q=null;
 if(a.ground){a.grace=.12;a.air=true}
 prepareJump(a);if(windup(a,dt))return;
 const sprint=keys.shift||keys.c;
 // Holding a direction accelerates from the reviewed 1.3 m gait into a run.
 a.travelTime=d&&a.f===d?(a.travelTime||0)+dt:0;
 const cruising=lerp(86,224,smooth((a.travelTime-.39)/.64));
 let top=a.held?(sprint?196:112):sprint?339:cruising;
 if(q){
  let dx=q.x-a.x;
  if(Math.abs(dx)<.94){a.x=q.x;arrived(q);return}
  d=Math.sign(dx);top=Math.min(top,Math.sqrt(Math.abs(dx)*1950))
 }
 const ox=a.x,oy=a.y;
 let dy=0;
 if(a.dash){
  const p=sat((t-a.dashTime)/.155);
  a.vx=a.f*(780-182*cos(TAU2*p));a.vy=0;
 }else{
  if(!a.kick){
   a.vx=clamp(a.vx,-360,360);
   if(!a.ground&&!sprint)top=224;
   a.vx+=clamp(d*top-a.vx,-dt*(a.ground?1890:1400),dt*(a.ground?1890:1400));
  }
  dy=fallStep(a,dt)
 }
 a.x=clamp(a.x+a.vx*dt,min,max);
 a.y+=dy;
 if(a.ground)a.peakY=oy;else a.peakY=Math.min(a.peakY??oy,a.y);
 if(!a.ground)boundAlley(a,ox);
 catchWall(a,ox,oy,d,dt);
 let floor=G,ledge=null;
 if(a.skip&&a.y>a.skip.y+4)a.skip=null;
 for(const s of surfaces)if(a.x>=s.l-4&&a.x<=s.r+4&&oy<=s.y+.05&&s!==a.skip&&s.y<floor){
  floor=s.y;ledge=s
 }
 if(a.y>=floor&&a.vy>=0){
  a.y=floor;
  if(!a.ground&&a.vy>92)touchDown(a,a.vy);
  a.departed=null;a.peakY=a.y;
  a.ground=true;a.ledge=ledge;a.vy=a.wall=0;
 }else{if(a.ground)a.departed=a.ledge;a.ground=false;a.ledge=null;tryLip(a,d);if(a.climb)return}
 if(q&&(a.x-q.x)*(ox-q.x)<=0){a.x=q.x;arrived(q);return}
 let ds=Math.abs(a.x-ox);
 a.rate=ds/dt;
 a.weight+=clamp(Math.min(1,a.rate/54)-a.weight,-dt*7,dt*7);

 if(!ds&&(a.x<=min||a.x>=max))a.vx=0;
 if(a.rate>8&&!a.wall)a.f=Math.sign(a.x-ox);

}
let prop=null,editing=false,drag=null;
let hero, items, original, practice=false,t=0,toast=0,keys={},stick={x:0,y:0},finger=null,prev=0,ready=false;
function clearInput(){
 keys={};stick={x:0,y:0};finger=null;$('nub').style.transform='';
}
function reset(){
 for(const s of surfaces)s.light=0;for(const d of stamps)d.age=-20;for(const p of footprints)p.time=-10;accumulator=0;wellLook=0;night=freeze=flash=0;bursts=[];
 heavens.frameKey=null;skyWind.elapsed=0;breeze.age=breeze.force=0;breeze.angle=1;breeze.duration=14.1;breeze.peak=5.9;cam=WEST;t=0;effects=[];initStreet();endEdit();prop=null;clearInput();hero=spawn();practice=false;original=null;toast=0;$('status').hidden=true;
 items=[];
 initWorld()
}
function notify(str,d=2.15){$('status').textContent=str;$('status').hidden=false;toast=d}
const getName=o=>byId[o.id]?.[1]||o.id;
function nearest(){return items.filter(o=>!o.done).sort((a,b)=>dist(hero,a)-dist(hero,b))[0]}
function placing(){return {x:hero.x+hero.f*reach(hero.y),y:hero.y}}
function order(x,y,kind='',item=null,f=0){
 if(hero.action)return;
 if(!onSquare()){notify('Come back to the square to interact.');return}
 hero.dash=0;
 clearInput();
 hero.target={x:clamp(x,min,max),y:G,kind,item,f};
}
function pick(o){
 if(!o||hero.held||hero.action)return;
 let f=o.x>hero.x?1:-1,dx=reach(o.y);
 if(o.x-dx<min)f=-1;if(o.x+dx>max)f=1;
 order(o.x-f*dx,o.y,'pick',o,f);
}
function put(){
 if(!hero.held||hero.action||!hero.ground)return;
 let pos=placing();
 if(pos.x<min-25||pos.x>max+25||items.some(o=>o!==hero.held&&dist(o,pos)<45)||people.some(a=>dist(a,pos)<29)){notify('Find a clear spot on the paving.');return}
 order(hero.x,hero.y,'put',hero.held,hero.f)
}
function act(){
 if(paused()||hero.action||editing||!onSquare())return;
 if(hero.held)return put();
 if(canHelp())return lendHand();
 const o=nearest();if(o&&dist(hero,o)<112)pick(o)
}
function arrived(q){
 const a=hero;a.target=null;a.rate=a.vx=a.vy=0;
 if(!q.kind)return;
 a.f=q.f;a.action={kind:q.kind,item:q.item,time:-.156*a.weight};
}
function finish(){
 const a=hero,k=a.action.kind,o=a.action.item;
 if(k==='assist'){a.motion.handJob=0}else if(k==='pick'){a.held=o;sound.event('pickup',o.id)}
 else{
  a.held=null;
  Object.assign(o,placing());
 }
 a.action=null;a.weight=0;
}
function assign(id,value){if($(id).textContent!==value)$(id).textContent=value}
function hud(){
 const a=hero,o=nearest(),help=canHelp()&&!a.held;
 assign('placeName',a.x<-792?'Kayan’s home':a.x<-65?'Kasthamandap':a.x<352?'Copper workshop':a.x<X(522)?'Maru Hiti' :a.x<X(985)?'Maru Tole':a.x<X(1230)?'Market galli':a.x<X(1700)?'Falcha':a.x<X(1920)?'Courtyard gate':'East courtyard');
 $('act').hidden=editing||!onSquare()||!!a.action||!(a.held||help||o&&dist(a,o)<112);
 $('down').hidden=editing||(!a.ledge&&a.climb?.state!=='hang');
 assign('verb',a.held?'Set down':help?'Help':'Pick up');
 const icon=a.held?'#return':help?'#talk':'#lift';
 if($('glyph').getAttribute('href')!==icon)$('glyph').setAttribute('href',icon);
 $('drop').hidden=true;$('resume').hidden=!practice||editing;$('edit').hidden=!prop||editing
}
const pi=Math.PI, sin=Math.sin, cos=Math.cos;
// Orthographic triangle renderer. Skin in Blender rest coordinates (+Z up, -Y forward).
// Kept local to the page so file:// and browsers without WebGL can run the same rigs.
const Motion=(()=>{
const TAU=Math.PI*2,rad=Math.PI/180, sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,f)=>[a[0]*f,a[1]*f,a[2]*f],len=a=>Math.hypot(...a),unit=a=>mul(a,1/(len(a)||1)),dp=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mix=(a,b,f)=>add(a,mul(sub(b,a),f)),up=[0,0,1],dn=[0,0,-1];
function rot(x=0,y=0,z=0){
 let a=cos(rad*x),b=sin(rad*x),d=cos(rad*y),e=sin(rad*y),f=cos(rad*z),g=sin(rad*z);
 return [d*f,b*e*f-a*g,a*e*f+b*g,d*g,b*e*g+a*f,a*e*g-b*f,-e,b*d,a*d]
}
function apply(q,v){return [q[0]*v[0]+q[1]*v[1]+q[2]*v[2],q[3]*v[0]+q[4]*v[1]+q[5]*v[2],q[6]*v[0]+q[7]*v[1]+q[8]*v[2]]}
function prod(m,b){let a=[];for(let j=0;j<9;j+=3)for(let i=0;i<3;i++)a.push(m[j]*b[i]+m[j+1]*b[i+3]+m[j+2]*b[i+6]);return a}
function aim(A,B){
 let a=unit(A),b=unit(B),x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0],d=dp(a,b),f=1/Math.max(.000001,1+d);
 return [d+x*x*f,x*y*f-z,x*z*f+y,x*y*f+z,d+y*y*f,y*z*f-x,x*z*f-y,y*z*f+x,d+z*z*f]
}
function ik(root,goal,L,M,pole){
 let v=sub(goal,root),n=unit(v),d=clamp(len(v),Math.abs(L-M)+.0005,L+M-.0001),a=(d*d+L*L-M*M)/(2*d);
 return add(root,add(mul(n,a),mul(unit(sub(pole,mul(n,dp(pole,n)))),Math.sqrt(Math.max(0,L*L-a*a)))))
}
let meshes={},tiles=[],maps=[],target=document.createElement('canvas'),cx=target.getContext('2d'),zbuf,rgba,frame;
// Keep accessories on the original skeleton. Reuse the portrait UVs and add
// sculpted coils, tiny chased drops and stacked wrist bangles in bind space.
// Fit the adult silhouette once in bind space. Clothes and ornaments on the same
// joint follow the correction. A child's head keeps its own proportions.
function fitAdult(m,p){
 const head=m.j.Head,anchor=head.r,length=len(head.delta);
 const headHeight=anchor[2]/(7.5-1),f=headHeight/length;
 m.headHeight=headHeight;
 const cuffs=[];
 for(const side of ['Left','Right']){
  for(const wrist of [true,false]){
   const end=m.j[side+(wrist?'Hand':'Foot')],parent=m.j[end.parent];
   cuffs.push([end.r,unit(parent.delta),wrist?.087:.096,wrist?.089:.068])
  }
 }
 for(let i=0;i<p.length;i+=3){
  let z=p[i+2];
  if(z>anchor[2]){
   // Preserve the collar and the chin pivot.
   let radial=1-.60*(1-f)*smooth((z-anchor[2])/.034);
   p[i]*=radial;p[i+1]*=radial;p[i+2]=anchor[2]+(z-anchor[2])*f;
  }else if(z<.20||Math.abs(z-.912)<.112){
   for(const [o,axis,r,gain] of cuffs){
    let x=p[i]-o[0],y=p[i+1]-o[1],h=z-o[2],d2=x*x+y*y+h*h;
    if(d2>=r*r)continue;
    const tangent=x*axis[0]+y*axis[1]+h*axis[2],blend=gain*(1-smooth(d2/(r*r)));
    p[i]-=blend*(x-tangent*axis[0]);p[i+1]-=blend*(y-tangent*axis[1]);p[i+2]-=blend*(h-tangent*axis[2])
   }
  }
 }
}
function shoeContact(m,x,y,u,water=false){
 for(const side of ['LeftFoot','RightFoot']){
  const foot=m.j[side],k=foot.k,T=m.T;
  const rx=foot.r[0],ry=foot.r[1]-.064,rz=foot.r[2]-.080;
  let dx=T[k]*rx+T[k+1]*ry+T[k+2]*rz+T[k+3],
      h=T[k+4]*rx+T[k+5]*ry+T[k+6]*rz+T[k+7],
      depth=T[k+8]*rx+T[k+9]*ry+T[k+10]*rz+T[k+11];
  const elevation=water?h*ca7+depth*sa7:h,weight=1-smooth(Math.max(0,elevation-.014)/.13);
  if(!demo&&!water&&rain.damp>.14)wetStep(foot,x+u*dx,y,elevation,m===meshes.Nayan);
  if(weight>.01)shadow(x+u*dx,y+u*(water?depth*sa7:0)+.4,u*(.077+.086*Math.abs(T[k+1])),u*(.023+.007*rain.cover),.89*weight*(1-.20*rain.cover))
 }
}
function pawContact(m,x,y,u,base){
 if(Math.abs(y-base)>10)return;
 if(!m.soles){
  let p=m.p,soles=[[],[],[],[]];
  for(let i=0;i<p.length;i+=3)if(p[i+2]<.018)
    soles[(p[i+1]<0?2:0)+(p[i]>0?1:0)].push(i/3*4);
  m.soles=soles;
 }
 for(const indices of m.soles){
  if(!indices.length)continue;
  let min=Infinity,minX=Infinity,maxX=-Infinity;
  for(let i of indices){
   let sx=m.v[i],h=m.v[i+1];minX=Math.min(minX,sx);maxX=Math.max(maxX,sx);min=Math.min(min,h)
  }
  const opacity=.74*(1-smooth((base-y+min*u)/5.8));
  if(opacity>.01)shadow(x+u*(minX+maxX)*.5,base+.36,1+Math.min(7,(maxX-minX)*u*.78),1.75,opacity)
 }
}
// Rotate the two authored rest meshes into the same anatomical frame using
// the midpoints between the front and rear pads. Rotate normals with the mesh.
function alignPaws(name,m){
 const dog=name==='dog';
 if(!dog&&name!=='cat')return;
 const rear=dog?[-.08825,.30439]:[.06636,.13343],
       front=dog?[.12291,-.19387]:[-.09955,-.06095],
       yaw=Math.atan2(front[0]-rear[0],rear[1]-front[1]),C=cos(yaw),S=sin(yaw);
 const lateral=C*rear[0]+S*rear[1],p=m.p,n=m.n;
 for(let i=0;i<p.length;i+=3){
  const x=p[i],y=p[i+1],a=n[i],b=n[i+1];
  p[i]=C*x+S*y-lateral;p[i+1]=C*y-S*x;
  n[i]=Math.round(C*a+S*b);n[i+1]=Math.round(C*b-S*a)
 }
}

function trimModel(name,m){
 m.name=name;alignPaws(name,m);
 const lady=['Gita','Sita','Tara','Rupa','Bina'].includes(name),cap=['Nayan','Suraj','Dinesh','Aju','Sujan'].includes(name);
 if(!lady&&!cap&&name!=='Nima')return;
 let p=[...m.p],n=[...m.n],w=[...m.w],ids=[...m.i],uv=[...m.t],mat=[...m.m];
 if(name==='Dinesh'&&p.length===8817*3){
  const keep=[];
  for(let i=0;i<ids.length;i+=3){
   let v=ids[i];
   if(v>=4608&&v<=4621||v>=7450&&v<=7457)continue;
   keep.push(i/3)
  }
  const subset=(data,n)=>keep.flatMap(i=>data.slice(i*n,(i+1)*n));
  ids=subset(ids,3);uv=subset(uv,6);mat=subset(mat,4)
 }
 function ring(pos,radius,col,joint,torus=0,d=10,h=5){
  let offset=p.length/3,j=m.b.findIndex(b=>b[0]===joint);
  if(j<0)return;
  for(let y=0;y<=h;y++)for(let x=0;x<d;x++){
   let phi=TAU*x/d,ang=pi*y/h*(torus?2:1),r=torus+radius[0]*(torus?cos(ang):sin(ang));
   p.push(pos[0]+r*cos(phi),pos[1]+(torus?torus+radius[1]*cos(ang):radius[1]*sin(ang))*sin(phi),pos[2]+radius[2]*(torus?sin(ang):cos(ang)));
   n.push(121*cos(phi)*(torus?cos(ang):sin(ang)),121*sin(phi)*(torus?cos(ang):sin(ang)),121*(torus?sin(ang):cos(ang)));w.push(j,0,0,255,0);
   if(y<h){
    let a=offset+y*d+x,b=offset+y*d+(x+1)%d;
    if(torus||y>0){ids.push(a,b,a+d);uv.push(0,0,0,0,0,0);mat.push(...col,0)}
    if(torus||y+1<h){ids.push(b,b+d,a+d);uv.push(0,0,0,0,0,0);mat.push(...col,0)}
   }
  }
 }
 if(lady){
  let hair=[34,22,25],gold=[244,175,53],red=[188,18,28],z0=name==='Sita'?1.463:1.435;
  ring([0,.087,z0],[.069,.065,.057],hair,'Head',0,16,10);
  for(let i=0;i<6;i++)ring([0,.087,z0-.035+i*.013],[.0031,.0031,.0038],[51+2*i,29+i,28+i],'Head',.048+.018*sin(i*.68),15,4);
  for(let i=0;i<8;i++)ring([-.052,.108+.021*cos(i*pi*.25),z0+.02*sin(i*pi*.25)],[.011,.011,.011],i%2?red:gold,'Head',0,7,4);
  for(let s of [-1,1]){
   ring([s*.072,-.011,1.404],[.01,.01,.012],gold,'Head');
   ring([s*.072,-.011,1.392],[.006,.006,.008],red,'Head');
   for(let j=0;j<5;j++)ring([s*.401,-.07,.919+j*.005],[.003,.003,.003],j%2?gold:red,(s===1?'Left':'Right')+'Hand',.0284,10,4)
  }
  let forehead=-.06;
  for(let j=0;j<p.length;j+=3)if(Math.abs(p[j])<.014&&Math.abs(p[j+2]-1.472)<.013)forehead=Math.min(forehead,p[j+1]);
  ring([0,forehead-.002,1.472],[.005,.003,.0053],red,'Head')
 }
 if(name!=='Nima')fitAdult(m,p);
 if(name!=='Nayan'){
  // Ears, small earrings and cuff bands use the existing bind coordinates.
  // Keep them part of the skinned mesh so they follow turns and gestures.
  const side=m.j.Head.r;
  for(const sign of [-1,1]){
   const ear=[sign*.078,side[1]-.004,side[2]+.079];
   ring(ear,[.013,.017,.026],[175,100,68],'Head',0,9,6);
   if(lady){
    ring([ear[0],ear[1]-.009,ear[2]-.026],[.009,.009,.014],[230,161,67],'Head',0,9,6);
    ring([ear[0],ear[1]-.008,ear[2]-.04],[.005,.005,.006],[155,47,29],'Head',0,8,5)
   }
  }
 }
 if(name==='Aju'){
  const face=new Set(),hat=new Set(),other=get('Sujan');
  for(let i=0;i<ids.length;i++){
   const matId=mat[4*Math.floor(i/3)+3];
   if(matId===10)face.add(ids[i]);
   if(matId===4)hat.add(ids[i]);
  }
  for(const i of face){
   const [x,y,z]=p.slice(3*i,3*i+3);
   const k=(1-(1-1/Math.max(1,Math.hypot(x/.088,(y-.001)/.103)))*sat((z-1.436)/.049))*(1-.14*sat((y+.06)/.12)*sat((z-1.42)/.04));
   p[3*i]=x*k;p[3*i+1]=y*k;
  }
  const ref=other.cap.slice().sort((a,b)=>a-b);
  Array.from(hat).sort((a,b)=>a-b).forEach((i,k)=>{
   const [x,y,z]=other.p.subarray(3*ref[k],3*ref[k]+3),a=sat((z-1.471)/.107);
   p[3*i]=x*(1.094+.03*a);p[3*i+1]=y*1.055+.002+.003*a;p[3*i+2]=1.472+.919*(z-1.471)-(.091+.078*a)*y
  });
 }
 // The waist, sleeves and front panels keep their materials in every pose.
 if(name==='Suraj'||name==='Sujan'){
  for(let i=0;i<ids.length;i+=3){
   const h=i/3*4,tex=mat[h+3];
   const z=(p[3*ids[i]+2]+p[3*ids[i+1]+2]+p[3*ids[i+2]+2])/3;
   const sleeve=Math.abs(p[3*ids[i]])>.206;
   if(tex===3||tex===13){
    if(sleeve)mat.splice(h,4,38,30,45,0);
    else if(z>.878&&z<.921)mat.splice(h,4,239,206,161,0);
    else {mat[h]=255;mat[h+1]=202;mat[h+2]=163}
   }
   if(!tex&&mat[h]===71)mat.splice(h,4,38,28,42,0);
   if(!tex&&mat[h]===74&&z<.10)mat.splice(h,4,35,23,29,0);
  }
 }
 if(cap){
  let keep=new Set();
  for(let i=0;i<ids.length;i+=3){
   let id=mat[i/3*4+3];
   if(id===4||id===14)for(let k=0;k<3;k++)keep.add(ids[i+k])
  }
  m.cap=Array.from(keep);
  m.bindHat=m.cap.map(i=>[p[3*i+1],p[3*i+2]]);
 }
 m.p=new Float32Array(p);m.n=new Int8Array(n);m.w=new Uint8Array(w);m.i=new Uint16Array(ids);m.m=new Uint8Array(mat);m.t=new Int16Array(uv);m.v=new Float32Array(4*p.length/3)
}
function steadyHat(m,amount,hold){
 if(!m.cap)return;
 let a=-.22*amount*(1-.85*hold),co=cos(a),si=sin(a);
 for(let k=0;k<m.cap.length;k++){
  let i=m.cap[k]*3,Y=m.bindHat[k][0]-.058,Z=m.bindHat[k][1]-1.495;
  m.p[i+1]=.058+Y*co-Z*si;m.p[i+2]=1.495+Y*si+Z*co+.007*amount*(1-hold)
 }
}

function customizeFabric(can,idx){
 let d=can.getContext('2d',{willReadFrequently:true}),w=can.width,h=can.height;
 let dye=idx===4||idx===6||idx===3||idx===13||idx===14||idx===16;
 if(dye){
  const colors=idx===4||idx===14?['#311a29','#84382b','#b38158','#672d27']:idx===3||idx===13?['#841f31','#9e3434','#b86543','#5f2330']:['#201f30','#251e2a','#49363f','#342939'];
  d.fillStyle=colors[0];d.fillRect(0,0,w,h);
  let isCap=idx===4||idx===14,cloth=idx===3||idx===13;
  let step=w/(isCap?2:cloth?2:5);
  for(let x=-step;x<w+step;x+=step){
   d.fillStyle=colors[1];d.fillRect(x,0,step*.55,h);d.fillStyle=colors[2];d.fillRect(x,0,step*.049,h);
   if(cloth||isCap)for(let y=-step;y<h+step;y+=step){
    d.save();d.translate(x+step*.48,y+step*.45);d.scale(step,step);d.rotate(pi/4);
    for(let j=0;j<3;j++){
     d.fillStyle=colors[(j+2)%4];let z=.25-j*.074;d.fillRect(-z,-z,z*2,z*2)
    }
    d.restore()
   }
  }
  d.fillStyle='#ffe0b719';for(let y=0;y<h;y+=4)d.fillRect(0,y,w,1)
 }else if([5,7,8,9,10,11,12,15,17,18].includes(idx)){
  const tex=d.getImageData(0,0,w,h),pixels=tex.data;
  for(let i=0;i<pixels.length;i+=4){
   let r=pixels[i],g=pixels[i+1],b=pixels[i+2],v=smooth((r-74)/118);
   pixels[i]=r*(.9+.047*v);pixels[i+1]=g*(.915-.131*v);pixels[i+2]=b*(.93-.233*v)
  }
  d.putImageData(tex,0,0)
 }
}
function objectMetal(id,x,y,u,held=false){
 let m=get(id),p=m.p,v=m.v,N=m.n;
 m.resting=!!core&&(!graphics||printingCargo)&&!demo;
 if(m.resting&&m.pic&&m.exposure===exposure()&&m.scale===u&&t>=m.captured&&t-m.captured<.11*timeScale){
  const [dx,dy,w,h]=m.frame;c.drawImage(m.pic,x+dx,y+dy,w,h);return
 }
 m.scale=u;m.captured=t;
 if(graphics&&!printingCargo&&m.uploaded&&graphics.push(m,x,y,u,c,true,null,false,held?.062:0))return;
 for(let k=0,l=0;k<p.length;k+=3,l+=4){
  v[l]=p[k];v[l+1]=.989*p[k+2]+.139*p[k+1];v[l+2]=.139*p[k+2]-.989*p[k+1];
  let angle=N[k]*.007+sin(.73*t)*.041;
  v[l+3]=.67+.0027*N[k+2]-.0018*N[k]+.61*Math.exp(-((angle+.395)**2)*65)+.45*Math.exp(-((angle-.59)**2)*192)
 }
 if(graphics&&!printingCargo&&graphics.push(m,x,y,u,c,true,null,false,held?.062:0)){m.uploaded=true;return}
 drawMesh(m,x,y,u,.46,0,-8)
}

// Fit the source model once. Only the pose, skin, cap and clothes are mutable.
const fitted=new Map();
function unpack(s,Type){
 const data=atob(s),bytes=new Uint8Array(data.length);
 for(let i=0;i<data.length;i++)bytes[i]=data.charCodeAt(i);
 return new Type(bytes.buffer)
}
function get(name,instance=name){
 if(meshes[instance])return meshes[instance];
 const src=library3D[name],template=fitted.get(name);
 let m;
 if(template){
  m={...template,p:template.p.slice(),m:template.m.slice(),v:new Float32Array(template.p.length*4/3)};
 }else{
  const points=unpack(src.p,Int16Array),p=new Float32Array(points.length);
  for(let i=0;i<points.length;i++)p[i]=points[i]*.0001;
  m={p,v:new Float32Array(p.length*4/3),n:unpack(src.n,Int8Array),t:unpack(src.t,Int16Array),i:unpack(src.i,Uint16Array),m:unpack(src.m,Uint8Array)};
  if(src.w){
   for(let i=2;i<p.length;i+=3)if(p[i]<-.012)p[i]=.012;
   m.w=unpack(src.w,Uint8Array)
  }
 }
 if(src.w){
  m.b=src.b;m.T=new Float32Array(src.b.length*12);
  m.j={};src.b.forEach(([id,parent,r,end],i)=>{m.j[id]={id,r,parent,k:i*12,delta:sub(end,r),offset:parent?sub(r,m.j[parent].r):r}})
 }
 for(let i=1;images['skin'+(i-1)]&&!maps[i];i++){
  let im=images['skin'+(i-1)],cn=document.createElement('canvas');cn.width=Math.min(im.width,768);cn.height=Math.min(768,im.height);
  let ctx=cn.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,cn.width,cn.height);customizeFabric(cn,i);tiles[i]=cn;maps[i]={w:cn.width,h:cn.height,d:ctx.getImageData(0,0,cn.width,cn.height).data}
 }
 m.maps=tiles;m.prototypeId=name;
 if(!template){
  trimModel(name,m);
  if(src.w&&name!=='Nayan')Wardrobe.clean(m);
  if(src.w)fitted.set(name,{p:m.p.slice(),n:m.n,w:m.w,i:m.i,m:m.m.slice(),t:m.t,cap:m.cap,bindHat:m.bindHat,headHeight:m.headHeight})
 }
 if(name==='cat'||name==='dog')Wardrobe.fur(m);
 if(instance.startsWith("Court-"))Court.distant(m);
 Wardrobe.dress(m,name,instance);
 if(name==='Nayan')Kayan.sculpt(m,instance==='KayanPortrait'?2:instance==='KayanNear'?1:0);
 m.name=instance;
 if(!m.distant&&(m.b||name==="dog"||name==="cat"))m.streetMaterial=StreetLight.material;
 return meshes[instance]=m
}
const core=(()=>{
 try {
  const z=new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob('AGFzbQEAAAABMQVgB39/f39/f30AYA5/f39/f39/f39/fX19fwBgA39/fQBgBX9/f39/AGAEf399fQADBgUAAQIDBAUDAQAQBhECfwFBgIDAAAt/AEGAgMAACwdABwZtZW1vcnkCAARtZXNoAAAGcmFzdGVyAAEEZWRnZQACB25vcm1hbHMAAwR0b25lAAQLX19oZWFwX2Jhc2UDAQrnGQWCBgMBfw99An8CQCAFQQFIDQADQCADIAItAABBMGxqIgcqAiQiCCABLAABsiIJlCAHKgIgIgogASwAALIiC5SSIAcqAigiDCABLAACsiINlJIhDiAHKgIUIg8gCZQgByoCECIQIAuUkiAHKgIYIhEgDZSSIRIgByoCBCITIAmUIAcqAgAiFCALlJIgByoCCCIVIA2UkiEWIAggACoCBCILlCAKIAAqAgAiDZSSIAwgACoCCCIIlJIgByoCLJIhCSAPIAuUIBAgDZSSIBEgCJSSIAcqAhySIQogEyALlCAUIA2UkiAVIAiUkiAHKgIMkiEMAkAgAi0AAyIXQf8BRg0AIBezQ4GAgDuUIg8gCZQhCSAPIAqUIQogDyAMlCEMIAItAAQiGEUNACADIAItAAFBMGxqIgcqAiQgC5QgByoCICANlJIgByoCKCAIlJIgByoCLJIgGLNDgYCAO5QiD5QgCZIhCSAHKgIUIAuUIAcqAhAgDZSSIAcqAhggCJSSIAcqAhySIA+UIAqSIQogByoCBCALlCAHKgIAIA2UkiAHKgIIIAiUkiAHKgIMkiAPlCAMkiEMIBdB/wFzIBhrIhdBAUgNACADIAItAAJBMGxqIgcqAiQgC5QgByoCICANlJIgByoCKCAIlJIgByoCLJIgF7NDgYCAO5QiD5QgCZIhCSAHKgIUIAuUIAcqAhAgDZSSIAcqAhggCJSSIAcqAhySIA+UIAqSIQogByoCBCALlCAHKgIAIA2UkiAHKgIIIAiUkiAHKgIMkiAPlCAMkiEMCyAEIAk4AgggBCAKOAIEIAQgDDgCACAEIBZDr1oZu5RDw/VIP5IgEkMAUhs7lJIgDkP9gt06lJIgEiAWk0MAAAAAl0OTGlo3lEM7qho7kkMAAFhCIA6TQwAAAACXlJIgBpQgCUNI4XpAlENxPQo/kkMAAAAAl0MAAIA/lkMpXA8+lEP2KFw/kpQ4AgwgBEEQaiEEIAJBBWohAiAAQQxqIQAgAUEDaiEBIAVBf2oiBQ0ACwsL3woGCH8IfQN/Bn0CfwN9AkAgDQ0AIAlFDQAgCSAJbCINQQEgDUEBSxsiDkEBcSEPQQAhEAJAIA1BBEkNACAOQXxxIRFBACENQQAhEANAIAcgDWoiDiAMOAIAIAggDWoiEkIANwIAIA5BBGogDDgCACAOQQhqIAw4AgAgDkEMaiAMOAIAIBJBCGpCADcCACANQRBqIQ0gESAQQQRqIhBHDQALCyAPRQ0AIAcgEEECdCIOaiENIAggDmohDgNAIA5BADYCACANIAw4AgAgDUEEaiENIA5BBGohDiAPQX9qIg8NAAsLAkAgAUEBSA0AIAmyQwAAAD+UIQwgAUEBcSESQQAhDgJAIAFBAUYNACABQf7///8HcSEQQQAhDiAAIQ0DQCANIA0qAgAgCpQgDJI4AgAgDUEEaiIPIAsgDyoCACAKlJM4AgAgDUEQaiIPIA8qAgAgCpQgDJI4AgAgDUEUaiIPIAsgDyoCACAKlJM4AgAgDUEgaiENIBAgDkECaiIORw0ACwsgEkUNACAAIA5BBHRqIg0gDSoCACAKlCAMkjgCACANIAsgDSoCBCAKlJM4AgQLAkAgBUEBSA0AIAlBAnQhEyAJQX9qIRRBACEVA0ACQCAAIAIvAQRBBHRqIg0qAgQiCyAAIAIvAQBBBHRqIg4qAgQiFpMiFyAAIAIvAQJBBHRqIg8qAgAiCiAOKgIAIhiTIhmUIA0qAgAiDCAYkyIaIA8qAgQiGyAWkyIclJMiHYtDppvEO10NACAYIAogDJaWjfwAIhBBACAQQQBKGyIeIBQgGCAKIAyXl478ACIQIBQgEEgbIhBKDQAgFCAWIBsgC5eXjvwAIhIgFCASSBsiHyAWIBsgC5aWjfwAIhJBACASQQBKGyIgSA0AIA0qAgwhISANKgIIISIgDyoCDCEjIA8qAgghJCAOKgIMISUgDioCCCEmIBBBAWohEEMAAIA/IB2VIQwgByAeIAkgIGxqQQJ0Ig1qIScgCCANaiEoA0AgILMgFpMiCiAZlCEpIAogGpQhGyAnIQ8gKCEOIB4hDQNAAkAgDbMgGJMiCyAXlCAbkyAMlCIKQxe30bhdDQAgKSALIByUkyAMlCILQxe30bhdDQBDAACAPyALIAqSkyIdQxe30bhdDQAgCyAilCAKICSUkiAdICaUkiIqIA8qAgBfDQAgDyAqOAIAIAsgIZQgCiAjlJIgHSAllJJDhevRP5YhKiAEIRICQCAELQADIhFFDQAgBiARQQxsaiISKAIIIBIoAgQiAUF/aiIRIBEgCiADLgEGspQgHSADLgECspSSIAsgAy4BCrKUkkMAAAA6lCIrICuOkyABspT8ACIBIBEgAUgbayASKAIAIhJsIAogAy4BBLKUIB0gAy4BALKUkiALIAMuAQiylJJDAAAAOpQiCiAKjpMgErKU/AAiESASQX9qIhIgESASSBtqQQJ0aiESCyAOICpDAABMQpRDPQpOwpJDAAAAAJciCkMAAIBAkiAqQ/LSjT+UIBItAACzlJL8ACIRQf8BIBFB/wFIGzoAACAOQQFqIApDj8I1P5RDAABAQJIgKkPP94M/lCASLQABs5SS/AAiEUH/ASARQf8BSBs6AAAgEi0AAiESIA5BA2pB/wE6AAAgDkECaiAKQ83MzD6UQwAA4ECSICpDUI13P5QgErOUkvwAIhJB/wEgEkH/AUgbOgAACyAPQQRqIQ8gDkEEaiEOIBAgDUEBaiINRw0ACyAnIBNqIScgKCATaiEoICAgH0YhDSAgQQFqISAgDUUNAAsLIARBBGohBCADQQxqIQMgAkEGaiECIBVBAWoiFSAFRw0ACwsL8QIDAn8CfQV/AkAgAUEDSA0AIAFBf2ohAyABQX5qIQQgAkMAAJhClCEFIAJDAAAKQ5QhBiACQwAAMEOUIQIgAUECdCEHQQEhCANAIAAhASAEIQkDQAJAIAEgB2oiCkEHai0AAEUNAAJAAkAgCkEDai0AAEUNACABQQdqLQAADQELIApBBGoiCyALLQAAs0MK1yM/lCACkvwAIgtB/wEgC0H/AUgbOgAAIApBBWoiCyALLQAAs0NmZiY/lCAGkvwAIgtB/wEgC0H/AUgbOgAAIApBBmoiCiAKLQAAs0MK1yM/lCAFkvwAIgpB/wEgCkH/AUgbOgAADAELIApBC2otAAANACAKQQRqIgsgCy0AALNDPQoXP5T8AToAACAKQQVqIgsgCy0AALNDmpkZP5T8AToAACAKQQZqIgogCi0AALND7FE4P5T8AToAAAsgAUEEaiEBIAlBf2oiCQ0ACyAAIAdqIQAgCEEBaiIIIANHDQALCwvoAwQFfwJ9AX8GfQJAIARBAUgNACAEQQdxIQVBACEGAkAgBEEISQ0AIARB+P///wdxIQdBACEGIAIhBANAIARCADcCACAEQRhqQgA3AgAgBEEQakIANwIAIARBCGpCADcCACAEQSBqIQQgByAGQQhqIgZHDQALCyAFRQ0AIAIgBkECdGohBANAIARBADYCACAEQQRqIQQgBUF/aiIFDQALCwJAIANBAUgNAEEAIQgDQCAAIAFBBGovAQAiCUEEdGoiBSoCACEKIAAgAS8BACIEQQR0aiIGKgIAIQsgACABQQJqLwEAIgxBBHRqIgcqAgAhDSACIARBDGxqIgQgBSoCCCAGKgIIIg6TIg8gByoCBCAGKgIEIhCTIhGUIAUqAgQgEJMiECAHKgIIIA6TIhKUkyIOIAQqAgCSOAIAIAQgCiALkyIKIBKUIA8gDSALkyINlJMiCyAEKgIEkjgCBCAEIBAgDZQgCiARlJMiCiAEKgIIkjgCCCACIAxBDGxqIgQgDiAEKgIAkjgCACAEIAsgBCoCBJI4AgQgBCAKIAQqAgiSOAIIIAIgCUEMbGoiBCAOIAQqAgCSOAIAIAQgCyAEKgIEkjgCBCAEIAogBCoCCJI4AgggAUEGaiEBIAhBA2oiCCADSA0ACwsLogIBCH0CQCABRQ0AQwAAgD8gAkMAAAA/lCADQ65HIT+UlyIEkyACQx+Fa76UQwAAgD+SIANDj8J1vpSSIgWUIQYgA0MAAHBBlCACQwAAiEGUkiEHIANDAACAQJQgAkMAACBBlJIhCCABIAFsIgFBASABQQFLGyEBIAJDAADAQJQhCSAFIASUIgJDexQuP5QhBSACQ65HYT6UIQogAkPNzMw9lCELA0ACQCAALQADRQ0AIAAgByAGIAAtAAKzIgKUkiAFIAAtAAGzIgOUIAogAC0AALMiBJSSIAsgApSSQwAAAD+SIgKS/AE6AAIgACAIIAYgA5SSIAKS/AE6AAEgACAGIASUIAmSIAKS/AE6AAALIABBBGohACABQX9qIgENAAsLCw=='),s=>s.charCodeAt(0)))).exports;
  // Views over WebAssembly memory become detached if it grows during play.
  // Reserve capacity for the complete cast before creating any typed views.
  z.memory.grow(1536);
  const sharedGeometry=new Map();
  const heap=z.memory.buffer;
  let top=z.__heap_base.value;
  function alloc(len){let offset=top;top=(top+len+15)&-16;return offset}
  function copy(a){if(!a)return null;const d=new a.constructor(heap,alloc(a.byteLength),a.length);d.set(a);return d}
  const tex=new Int32Array(heap,alloc(32*12),96),dep=alloc(1250*1250*4),dst=alloc(1250*1250*4);
  function cache(m){
   if(m.live)return;
   const prototype=m.distant?m.prototypeId:m.rig||m.prototypeId;
   // Only index, texture, normal and weight buffers are immutable. Cap motion,
   // colours, transforms, projected vertices and joint state are instance local.
   const shared=sharedGeometry.get(prototype);
   if(!shared)sharedGeometry.set(prototype,m);
   for(const k of ['n','w','t','i'])if(m[k])m[k]=shared?.[k]??copy(m[k]);
   for(const k of ['p','v','T','m'])if(m[k])m[k]=copy(m[k]);
   if(!tex[3])maps.forEach((q,idx)=>{q.d=copy(q.d);tex.set([q.w,q.h,q.d.byteOffset],idx*3)});
   m.computeNormals=normals;m.live=true
  }
  // Scratch space belongs to one synchronous render at a time. No updates
  // are issued to the 3D view between the two passes of a software mesh.
  function normals(m,out){
   if(m.v.buffer!==heap||m.i.buffer!==heap||out.byteLength>1250*1250*4)return false;
   z.normals(m.v.byteOffset,m.i.byteOffset,dep,m.i.length,out.length);
   if(!m.normalView)m.normalView=new Float32Array(heap,dep,out.length);
   out.set(m.normalView);return true
  }
  function bind(m){
   cache(m);
   z.mesh(m.p.byteOffset,m.n.byteOffset,m.w.byteOffset,m.T.byteOffset,m.v.byteOffset,m.p.length/3,1)
  }
  function raster(m,x,y,u,sz,center,front,pass){
   cache(m);if(m.uploaded)m.uploaded=false;
   let sc=Math.min(470,Math.ceil(u*(m.distant?1.1:u>140?1.36:m.soles?1.66:u<44?1.34:1.47))),size=Math.ceil(sc*sz),h=size/2,mid=h+center*sc;
   if(target.width<size||target.height<size)target.width=target.height=Math.max(size+6,300);
   let vertices=m.v;
   if(m.soles){
    if(!m.projected)m.projected=copy(vertices);
    else m.projected.set(vertices);
    vertices=m.projected
   }
   z.raster(vertices.byteOffset,m.v.length/4,m.i.byteOffset,m.t.byteOffset,m.m.byteOffset,m.i.length/3,tex.byteOffset,dep,dst,size,sc,mid,front,pass===2);
   if(pass===1)return;
   if(demo&&m===meshes.Nayan&&front<0)z.edge(dst,size,.28);
   let out=m.outFrame;if(!out||out.width!==size)out=m.outFrame=new ImageData(new Uint8ClampedArray(heap,dst,4*size*size),size,size);
   if(!m.distant&&!demo)StreetLight.raster(out.data,size,size,h,mid,sc,x,y,u,m);
   let source=target;
   if(!demo&&pass!==1&&m.resting){
    if(!m.pic)m.pic=document.createElement('canvas');
    if(m.pic.width!==size||m.pic.height!==size)m.pic.width=m.pic.height=size;
    m.exposure=exposure();source=m.pic;source.getContext('2d').putImageData(out,0,0);
    m.frame=[-(h+.5)*u/sc,-(mid+.5)*u/sc,size*u/sc,size*u/sc]
   }else cx.putImageData(out,0,0);
   let w=size*u/sc;
   c.drawImage(source,0,0,size,size,x-(h+.5)*u/sc,y-(mid+.5)*u/sc,w,w)
  }
  return {bind,raster,usage:()=>[top,heap.byteLength]}
 }catch(e){return null}
})();

// Full inspection uses 32-bit indices. Crop the two views in model space
// and interpolate vertex colour without expanding the shared 16-bit heap.
function portraitMesh(m){
 const {i:ids,v,colors}=m;
 for(const [pass,x,w,scale,bottom] of [[0,0,548,344,653],[1,549,731,1440,2420]]){
  const r=(m.views??=[])[pass]??=(()=>{
   const g=mistSheet(w,720,true);
   return {g,pixels:g.createImageData(w,720),depth:new Float32Array(w*720)}
  })();
  const {g,pixels,depth}=r,rgba=pixels.data;
  rgba.fill(0);depth.fill(-5);
  for(let k=0;k<ids.length;k+=3){
   const a=ids[k]*4,b=ids[k+1]*4,d=ids[k+2]*4;
   const ay=bottom-v[a+1]*scale,by=bottom-v[b+1]*scale,dy=bottom-v[d+1]*scale;
   const top=Math.max(0,Math.ceil(Math.min(ay,by,dy))),end=Math.min(719,Math.floor(Math.max(ay,by,dy)));
   if(top>end)continue;
   const ax=w/2+v[a]*scale,bx=w/2+v[b]*scale,dx=w/2+v[d]*scale;
   const l=Math.max(0,Math.ceil(Math.min(ax,bx,dx))),h=Math.min(w-1,Math.floor(Math.max(ax,bx,dx)));
   if(l>h)continue;
   const den=(bx-ax)*(dy-ay)-(dx-ax)*(by-ay);
   if(Math.abs(den)<.00001)continue;
   for(let sy=top;sy<=end;sy++)for(let sx=l;sx<=h;sx++){
    const q=((sx-ax)*(dy-ay)+(sy-ay)*(ax-dx))/den,s=((sx-ax)*(ay-by)+(sy-ay)*(bx-ax))/den,p=1-q-s;
    if(q<-.0001||s<-.0001||p<-.0001)continue;
    const offset=sy*w+sx,z=p*v[a+2]+q*v[b+2]+s*v[d+2];
    if(z<=depth[offset])continue;
    depth[offset]=z;
    const light=.24+.86*(p*v[a+3]+q*v[b+3]+s*v[d+3]);
    for(let j=0;j<3;j++)rgba[offset*4+j]=light*(p*colors[a*.75+j]+q*colors[b*.75+j]+s*colors[d*.75+j]);
    rgba[offset*4+3]=255
   }
  }
  g.putImageData(pixels,0,0);c.drawImage(g.canvas,x,0)
 }
}
function skin(m){
 if(core&&!m.colors)return core.bind(m);
 let {v,p,n,w,T}=m;
 for(let i=0,j=0,k=0;i<p.length;i+=3,j+=5,k+=4){
  let x=p[i],y=p[i+1],z=p[i+2],tx=0,ty=0,tz=0,L=0;
  for(let a=0;a<3;a++){
   let f=a===2?255-w[j+3]-w[j+4]:w[j+3+a];if(f<=0)continue;
   let o=w[j+a]*12;
   tx+=f*(T[o]*x+T[o+1]*y+T[o+2]*z+T[o+3]);
   ty+=f*(T[o+4]*x+T[o+5]*y+T[o+6]*z+T[o+7]);
   tz+=f*(T[o+8]*x+T[o+9]*y+T[o+10]*z+T[o+11]);
   if(!a){
    let nx=n[i],ny=n[i+1],nz=n[i+2],h=T[o+4]*nx+T[o+5]*ny+T[o+6]*nz,d=T[o+8]*nx+T[o+9]*ny+T[o+10]*nz,u=T[o]*nx+T[o+1]*ny+T[o+2]*nz;
    L=.79+.00295*h-.00165*u+.00148*d+.0017*Math.max(0,61-d)
   }
  }
  v[k]=tx/255;v[k+1]=ty/255;v[k+2]=tz/255;v[k+3]=L*(.84+.16*clamp(tz/65+.54,0,1))
 }
}
let printingCargo=false;function drawMesh(m,x,y,u,sz=2.14,center=.82,front=-10,pass=0){
 if(m.colors)return portraitMesh(m);
 if(graphics&&!m.distant&&front===-10){
  if(pass!==0){graphics.push(m,x,y,u,c,pass===2,m.waterBounds);return}
  if(!printingCargo&&graphics.push(m,x,y,u,c,false))return
 }
 if(core)return core.raster(m,x,y,u,sz,center,front,pass);
 let scale=Math.min(480,Math.ceil(u*(u>140?1.39:1.94))),size=Math.ceil(sz*scale);
 if(!frame||target.width<size||target.height<size){
  target.width=target.height=size+8;frame=cx.createImageData(target.width,target.height);
  zbuf=new Float32Array(target.width**2);rgba=frame.data;
 }
 let width=target.width,{v,i:ids,t:uv,m:mat}=m,h=size*.5,cv=h+center*scale;
 if(pass!==2){zbuf.fill(front,0,size*width);rgba.fill(0,0,4*size*width)}
 for(let i=0;i<v.length;i+=4){v[i]=v[i]*scale+h;v[i+1]=cv-v[i+1]*scale}
 for(let i=0,j=0;i<ids.length;i+=3,j+=4){
  let a=4*ids[i],b=4*ids[i+1],d=4*ids[i+2],ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],dx=v[d],dy=v[d+1];
  let l=Math.max(0,Math.ceil(Math.min(ax,bx,dx))),r=Math.min(size-1,Math.floor(Math.max(ax,bx,dx)));if(l>r)continue;
  let t=Math.max(0,Math.ceil(Math.min(ay,by,dy))),bt=Math.min(size-1,Math.floor(Math.max(ay,by,dy)));if(t>bt)continue;
  let den=(bx-ax)*(dy-ay)-(dx-ax)*(by-ay);if(Math.abs(den)<.0001)continue;
  let xx=(dy-ay)/den,xy=(ax-dx)/den,yx=(ay-by)/den,yy=(bx-ax)/den,tex=maps[mat[j+3]];
  for(let sy=t;sy<=bt;sy++)for(let sx=l;sx<=r;sx++){
   let q=xx*(sx-ax)+xy*(sy-ay),s=yx*(sx-ax)+yy*(sy-ay),p=1-q-s;
   if(q<-.0001||s<-.0001||p<-.0001)continue;
   let idx=sy*width+sx,z=p*v[a+2]+q*v[b+2]+s*v[d+2];if(z<=zbuf[idx])continue;
   zbuf[idx]=z;let light=p*v[a+3]+q*v[b+3]+s*v[d+3],m0=mat,o=j;
   if(tex){
    let k=i*2,U=(p*uv[k]+q*uv[k+2]+s*uv[k+4])/2048,V=(p*uv[k+1]+q*uv[k+3]+s*uv[k+5])/2048;
    o=4*((tex.h-1-((V-Math.floor(V))*tex.h|0))*tex.w+((U-Math.floor(U))*tex.w|0));m0=tex.d
   }
   let g=4*idx;
   rgba[g]=m0[o]*light*1.10+4;rgba[g+1]=m0[o+1]*light*1.025+3;rgba[g+2]=m0[o+2]*light*.96+6;rgba[g+3]=255
  }
 }
 if(pass===1)return;
 if(!demo&&!m.distant)StreetLight.raster(rgba,width,size,h,cv,scale,x,y,u,m);
 cx.putImageData(frame,0,0,0,0,size,size);
 c.drawImage(target,0,0,size,size,x-(h+.5)*u/scale,y-(cv+.5)*u/scale,size*u/scale,size*u/scale)
}
// Blend sampled Blender constraints in joint space, then layer eye line and breathing.
// A cached pose can be reused only in the light in which it was painted.
function exposure(){return (Math.round(night*64)<<18)+(Math.round(rain.cover*64)<<10)+(Math.round(rain.wet*16)<<5)+Math.round(frameShade*16)}
function reuseSecondary(m,x,y){
 if(m.exposure!==exposure())return false;
 if(!m.resting||!m.pic||t<m.captured||t-m.captured>=.049*timeScale)return false;
 const [dx,dy,w,h]=m.frame;
 c.drawImage(m.pic,x+dx,y+dy,w,h);return true
}
function waterRig(s,x,y,u,sec,look){
 let data=waterKeys[s.i],m=get(s.i===8?'Gita':'Sita'),pot=get('pot'+s.i),mode=s.mode;
 pot.resting=!graphics&&!demo&&!!core;
 if(pot.resting&&pot.pic&&t>=pot.captured&&t-pot.captured<(.04)*timeScale){
  shoeContact(m,x,y,u,true);if(reuseSecondary(pot,x,y))return
 }
 pot.captured=t;
 if(typeof data[mode]==='string')data[mode]=unpack(data[mode],Int16Array);
 let track=data[mode],stride=1+data.names.length*7+data.length.length*10;
 let j=mode==='act'?s.z*20:mode==='home'?((s.z-pivotTime)/s.pace%1)*40:(s.clock/1.04%1)*36;
 j=clamp(j,0,track.length/stride-1.00001);
 let i=Math.floor(j)*stride,w=j%1;
 function num(f=1){let v=lerp(track[i],track[i+stride]*f,w)/1e4;i++;return v}
 function pt(){return [num(),num(),num()]}
 function quat(){
  let flip=0;
  for(let k=0;k<4;k++)flip+=track[i+k]*track[i+k+stride];
  let f=flip<0?-1:1,Q=[num(f),num(f),num(f),num(f)],L=Math.hypot(...Q)||1,[a,x,y,z]=Q.map(v=>v/L);
  return [1-2*(y*y+z*z),2*(x*y-a*z),2*(x*z+a*y),2*(x*y+a*z),1-2*(x*x+z*z),2*(y*z-a*x),2*(x*z-a*y),2*(y*z+a*x),1-2*(x*x+y*y)]
 }
 const yaw=num(),A=sin(yaw),B=cos(yaw),cam=[B,-A,0,A*sa7,B*sa7,ca7,-A*ca7,-B*ca7,sa7];
 function put(T,k,R,o){
  let q=prod(cam,R),p=apply(cam,o);
  for(let a=0;a<3;a++,k+=4){T[k]=q[3*a];T[k+1]=q[3*a+1];T[k+2]=q[3*a+2];T[k+3]=p[a]}
 }
 for(let n of data.names){
  let o=pt(),R=quat(),b=m.j[n];
  if(!b)continue;
  if(n==='Head'||n==='neck'){
   let O=add(o,apply(R,b.r)),e=n==='Head'?1:.38;
   let soft=(1-smooth((s.z+.3)/.81))+(s.i===16?smooth((s.z-7.3)/.92):0);
   R=prod(rot(e*.96*sin(1.7*sec)*soft,0,e*look*soft),R);o=sub(O,apply(R,b.r))
  }
  if(n.startsWith('Spine'))o[2]+=.002*sin(2.28*sec+1);
  put(m.T,b.k,R,o)
 }
 skin(m);
 if(!pot.w){
  pot.T=new Float32Array(data.length.length*12);pot.w=new Uint8Array(5*pot.p.length/3);
  let k=0;data.length.forEach((v,g)=>{for(let j=0;j<v;j++,k+=5){pot.w[k]=g;pot.w[k+3]=255}})
 }
 for(let n=0;n<data.length.length;n++){
  let o=pt(),R=quat(),scale=pt();put(pot.T,12*n,R.map((v,q)=>v*scale[q%3]),o)
 }
 skin(pot);
 // Plant the lowest sole, carrying the same small correction through both
 // hands and vessel while the shop hides both on the way out.
 let sole=1;
 for(let k=1;k<m.v.length;k+=4)sole=Math.min(sole,m.v[k]);
 const lift=clamp(sole,-.076,.045)*u;
 if(!demo)y+=lift;
 const plane=demo?null:[landing,322,258,240];
 m.waterBounds=pot.waterBounds=plane;
 shoeContact(m,x,y,u,true);
 drawMesh(m,x,y,u,2.39,.88,-10,1);drawMesh(pot,x,y,u,2.39,.88,-10,2)
}
function limbPose(m,hip,rotations){
 let j=m.j;
 for(let [n,parent] of m.b){
  let o=j[n],p=j[parent];o.O=p?add(p.O,apply(p.R,o.offset)):hip;o.R=rotations[n]||p?.R||rot()
 }
}
function matrices(m,yaw){
 const r=sin(yaw*rad),d=cos(yaw*rad),cam=[d,-r,0,0,0,1,-r,-d,0],T=m.T;
 for(let [id]of m.b){
  let j=m.j[id],q=prod(cam,j.R),o=sub(apply(cam,j.O),apply(q,j.r));
  for(let a=0,k=j.k;a<3;a++,k+=4){T[k]=q[3*a];T[k+1]=q[3*a+1];T[k+2]=q[3*a+2];T[k+3]=o[a]}
 }
 return p=>apply(cam,p)
}
// Walk is evaluated in metres, then blended on SO(3) into the sprint and dash.
function interpolate(a,b,u){
 if(u<=0)return a;if(u>=1)return b;
 let dif=prod([a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8]],b);
 let axis=[dif[7]-dif[5],dif[2]-dif[6],dif[3]-dif[1]],angle=Math.atan2(len(axis),dif[0]+dif[4]+dif[8]-1);
 if(angle<1e-6)return a
 const [x,y,z]=unit(axis),c=cos(angle*u),d=sin(angle*u),v=1-c;
 return prod(a,[c+v*x*x,v*x*y-d*z,v*x*z+d*y,v*y*x+d*z,c+v*y*y,v*y*z-d*x,v*z*x-d*y,v*z*y+d*x,c+v*z*z])
}
function heelWalk(m,p){
 const j=m.j,{hypot,sqrt}=Math;
const stride=1.30;
function curve(t,nodes){
 for(let i=1;i<nodes.length;i++)if(t<=nodes[i][0]+1e-7){
  const [a,x,d]=nodes[i-1],[b,y,e]=nodes[i],h=b-a,f=(t-a)/h;
  return x+(y-x)*f*f*(3-2*f)+h*f*(1-f)*((1-f)*d-f*e)
 }
 return nodes.at(-1)[1]
}
const cfoot=.333,plant=.60;
function pivot(ang){
 const a=ang*rad,q=ang<0?-.058:.132;
 return [q*(1-cos(a))+.082*sin(a),.082*cos(a)+q*sin(a)]
}
function shoe(t){
 const a=curve(t,[[0,-15,52],[.053,-6.5,219],[.105,0,0],[.346,0,0],[.455,6.6,137],[.53,21,269],[.6,43,280],[.655,51,0],[.72,37,-370],[.805,5,-277],[.87,-6.4,-107],[.959,-16.3,0],[1,-15,52]])
 let [off,h]=pivot(a), f=cfoot-stride*t+off;
 let toe=curve(t,[[0,-15,52],[.053,-6.5,219],[.105,0,0],[.395,0,0],[.53,1.4,29],[.6,4.8,103],[.683,42.6,50],[.72,35.8,-342],[.805,5,-277],[.87,-6.4,-107],[.959,-16.3,0],[1,-15,52]])
 h+=.014*sm((t-.556)/.098);
 if(t>plant){
  const p=pivot(43),q=pivot(-15),start=cfoot-stride*plant+p[0],end=cfoot+q[0]
  f=curve(t,[[plant,start,-.56],[.623,start-.006,0],[.715,-.239,2.82],[.8,.025,3.07],[.9,.262,1.69],[.955,.326,0],[.98,.319,-.48],[1,end,-1.215]])
  h=curve(t,[[plant,p[1]+.006,.431],[.681,.224,0],[.746,.187,-.96],[.83,.106,-.24],[.871,.104, .07],[.921,.112,0],[.965,.106,-.275],[.99,.0969,-.351],[1,q[1],-.052]])
 }
 return [f,h,a,toe]
}
const sm=x=>x<=0?0:x>1?1:x*x*(3-2*x);
function pose(p){
 const k=TAU*p,C=cos(k),S=sin(k),rise=2*k-.66;
 const fw=-.005*sin(rise+.14),hz=.8188-.0236*cos(2*k-.48)-.0009*cos(4*k-.74);
 const hip=[.032*sin(k+.021),-fw,hz],twist=7.7*cos(k-.10),lean=3.7-1.07*cos(rise-.60),tilt=1.62*sin(k+.56)
 let R={};
 R.Hips=rot(3.1+1.24*cos(rise-.36),-2.55*sin(k+.23),-7.15*cos(k+.087))
 R.Spine02=rot(3.7+.36*cos(rise),-.66*sin(k+.58),-.86*cos(k-.02))
 R.Spine01=rot(lean-.35,tilt*.64,twist*.73)
 R.Spine=rot(lean,tilt,twist)
 R.neck=rot(2.7-.47*cos(rise-.98),.53*tilt,.45*twist-1)
 R.Head=rot(1.77-.82*cos(rise-1.53)+.19*S,.47*sin(k-.62),-3.5+1.33*cos(k-.54))
 R.Scabbard=rot(-12-3.4*sin(k+.29)+1.9*sin(2*k-1.2),2.3*S,-5.7*cos(k+.22))
 R['Lamp swing']=rot(-6.6-8.2*sin(k-.72)-2.6*sin(2*k-.05),-1.5+1.53*C,2.4*sin(k-.03))
 for(let b=1;b<3;b++)for(let i=1;i<=12;i++){
  const u=i/12,g=b-1,t=k-u*2.6-.7*g,v=2*k-4.28*u-.62*g;
  const wave=(4+6*u)*sin(t+.06)+(3.4+3.95*u)*sin(v-.16)+1.9*sin(3*k-6*u)
  R['Sash.'+b+'.'+String(i).padStart(2,'0')]=rot(-34-g*11-22*sm(u*2.3)-8*u+wave,4+8*sin(t-.24*g)+2*g,12-4.8*g+6*sin(k-2.83*u)+2.3*cos(v-.42))
 }
 for(let s of [-1,1])R[(s<0?'Right':'Left')+'Shoulder']=rot(lean,tilt+s*2+.98*S,twist+1.42*cos(k-.04))
 limbPose(m,hip,R)

 for(let s of [-1,1]){
  let n=s<0?'Right':'Left',u=(p+(s<0?.5:0))%1,th=u*TAU;
  let [f,h,ang,toe]=shoe(u)
  const ax=.072+.013*Math.pow(Math.max(0,sin((u-.6)*pi/.4)),2)
  const foot=[s*ax,-f,h],leg=j[n+'UpLeg'],shin=j[n+'Leg']
  let step=len(sub(leg.O,foot)),total=len(leg.delta)+len(shin.delta)
  const knee=ik(leg.O,foot,len(leg.delta),len(shin.delta),[s*.139,-1,-.08])
  R[n+'UpLeg']=aim(leg.delta,sub(knee,leg.O))
  R[n+'Leg']=aim(shin.delta,sub(foot,knee))
  R[n+'Foot']=rot(ang,0,s*3.4); R[n+'ToeBase']=rot(toe,0,s*3.4);
  const a=th+.14,arm=-cos(a),fore=-cos(a-.34),hand=-cos(a-.58);
  const upper=-8.2+(19.0+s*.20)*arm+1.68*sin(2*a-.41)+.65*sin(3*a+.23)
  const lower=12.4+(24.3+s*.62)*fore+2.78*sin(2*a-.94)+.84*cos(3*a-1.12)
  const palm=6.3+23.9*hand+2.7*sin(2*a-1.34)-1.3*s
  const spread=15.8+.8*arm+.80*sin(a-.62)-s*.3
  const sh=j[n+'Arm'].O,ba=j[n+'Arm'].delta,bb=j[n+'ForeArm'].delta
  let el=apply(rot(-upper,-s*spread,twist*.53),dn);
  let wrist=apply(rot(-lower,-s*(2.4-2.3*fore),-s*(3+9*fore)),dn)
  const targetX=.251-.043*sm((arm-.61)/.49)+(s<0?.03*sm((-arm-.23)/.7):.031*sm((arm+.33)/.69));
  const raw=s*(sh[0]+el[0]*len(ba)+wrist[0]*len(bb));
  const adj=.5*(targetX-raw+hypot(targetX-raw,.018));
  const extend=(v,amount)=>{const x=v[0]+s*amount, q=sqrt((1-x*x)/(1-v[0]*v[0]));return [x,v[1]*q,v[2]*q]};
  el=extend(el,adj*.45/len(ba));wrist=extend(wrist,adj*.55/len(bb));
  R[n+'Arm']=prod(aim(dn,el),aim(ba,dn))
  R[n+'ForeArm']=prod(aim(dn,wrist),aim(bb,dn))
  R[n+'Hand']=rot(-palm,-s*(4.6+2*sin(a-.65)),-s*(7+9*hand));
  const curl=.56+.046*sin(a-.81)
  for(let [id,parent] of m.b)if(id.startsWith(n+'Hand')&&/\d$/.test(id)){
    let i=+id.slice(-1),rank=id.includes('Pinky')?3:id.includes('Ring')?2:id.includes('Middle')?1:0;
    let flex=id.includes('Thumb')?3:([0,15,27,16][i]+rank*2.1)*curl+1.17*sin(a-.8-i*.13-rank*.06);
    R[id]=prod(R[parent],rot(0,s*flex,0))
  }
 }
 limbPose(m,hip,R)
 return {hip,R};
}
 return pose(p);
}
function stride(v,npc=false){
 let walk=smooth((v-.94)/1.85),sprint=smooth((v-3.45)/1.7);
 return npc?lerp(lerp(1.13,1.99,walk),2.67,sprint):lerp(1.30,2.67,smooth((v-1.29)/3.67))
}
// Periodic samples of the reviewed Hermite sprint. Forward, height, ankle and
// toe rotations share the same phase. The first 28% rolls from heel to toe.
const fastFoot=[[0.26588,0.09026,-8.0,-8.0],[0.23996,0.08986,-7.50469,-7.50469],[0.21523,0.08881,-6.24137,-6.24137],[0.19114,0.08733,-4.54395,-4.54395],[0.16716,0.08568,-2.74636,-2.74636],[0.14277,0.08418,-1.18251,-1.18251],[0.11753,0.08319,-0.18633,-0.18633],[0.0911,0.083,0.0,0.0],[0.0644,0.083,0.0,0.0],[0.0377,0.083,0.0,0.0],[0.011,0.083,0.0,0.0],[-0.0157,0.083,0.0,0.0],[-0.0424,0.083,0.0,0.0],[-0.0691,0.083,0.0,0.0],[-0.0958,0.083,0.0,0.0],[-0.12242,0.08312,0.05228,0.0],[-0.14829,0.08444,0.62049,0.0],[-0.17328,0.08706,1.76486,0.0],[-0.1974,0.0908,3.42434,0.0],[-0.22067,0.09545,5.53785,0.0],[-0.24308,0.1008,8.04434,0.0],[-0.2646,0.10666,10.90255,0.0],[-0.28469,0.11336,14.34384,0.01041],[-0.30321,0.12065,18.34895,0.23635],[-0.32028,0.12803,22.7849,0.86557],[-0.3361,0.13506,27.51868,2.02005],[-0.35098,0.14136,32.41729,3.77628],[-0.36528,0.14667,37.34772,6.14726],[-0.379,0.152,42.37,9.06718],[-0.39472,0.15849,46.78441,10.89928],[-0.41124,0.16899,50.99474,14.52743],[-0.42833,0.18292,55.01164,19.92802],[-0.44574,0.19971,58.84575,26.92728],[-0.46327,0.21878,62.50774,35.21769],[-0.48066,0.23956,66.00824,44.37275],[-0.4977,0.26165,69.35792,53.86026],[-0.51416,0.28468,72.56741,63.05383],[-0.5298,0.30826,75.64737,71.24301],[-0.54439,0.332,78.60845,77.64162],[-0.55771,0.35567,81.4613,81.4613],[-0.56952,0.3792,84.21657,84.21657],[-0.5796,0.40245,86.8849,86.8849],[-0.58771,0.4253,89.47695,89.47695],[-0.59362,0.44761,92.00511,92.00511],[-0.59711,0.46925,94.48359,94.48359],[-0.59793,0.49009,96.89104,96.89104],[-0.59559,0.51,99.19993,99.19993],[-0.58996,0.52831,101.38271,101.38271],[-0.58115,0.54447,103.41183,103.41183],[-0.56923,0.5585,105.25977,105.25977],[-0.5543,0.57044,106.89897,106.89897],[-0.53644,0.58031,108.3019,108.3019],[-0.51575,0.58815,109.441,109.441],[-0.49243,0.59399,110.28875,110.28875],[-0.46701,0.59785,110.8176,110.8176],[-0.43979,0.59976,111.0,111.0],[-0.41105,0.59972,110.8001,110.8001],[-0.38108,0.59757,110.2048,110.2048],[-0.35016,0.59346,109.2207,109.2207],[-0.31857,0.58758,107.8544,107.8544],[-0.2866,0.58012,106.1125,106.1125],[-0.25453,0.57129,104.0016,104.0016],[-0.22264,0.56127,101.5283,101.5283],[-0.19121,0.55026,98.6992,98.6992],[-0.16054,0.53845,95.5209,95.5209],[-0.1309,0.52605,92.0,92.0],[-0.10233,0.51323,88.21923,88.21923],[-0.07457,0.50021,84.26875,84.26875],[-0.04753,0.48717,80.16625,80.16625],[-0.02114,0.4743,75.92947,75.92947],[0.0047,0.46172,71.57611,71.57611],[0.03004,0.44902,67.12389,67.12389],[0.05498,0.43612,62.59053,62.59053],[0.07959,0.42303,57.99375,57.99375],[0.10395,0.40976,53.35125,53.35125],[0.12814,0.39631,48.68077,48.68077],[0.15223,0.3827,44.0,44.0],[0.17631,0.36893,39.29528,39.29528],[0.20045,0.355,34.57244,34.57244],[0.22477,0.34124,29.87846,29.87846],[0.24949,0.3279,25.26032,25.26032],[0.2742,0.31491,20.76502,20.76502],[0.29836,0.30219,16.43953,16.43953],[0.32143,0.28966,12.33084,12.33084],[0.34288,0.27725,8.48593,8.48593],[0.36217,0.26488,4.95178,4.95178],[0.37878,0.25248,1.72764,1.72764],[0.39215,0.23997,-1.5224,-1.5224],[0.40177,0.22727,-4.68984,-4.68984],[0.40709,0.2143,-7.54801,-7.54801],[0.40778,0.201,-9.87021,-9.87021],[0.40532,0.18764,-11.42977,-11.42977],[0.40016,0.1746,-12.0,-12.0],[0.39234,0.16196,-11.82812,-11.82812],[0.38188,0.14978,-11.375,-11.375],[0.36883,0.13813,-10.73438,-10.73438],[0.35322,0.12708,-10.0,-10.0],[0.33509,0.1167,-9.26563,-9.26563],[0.31446,0.10706,-8.625,-8.625],[0.29138,0.09822,-8.17188,-8.17188],[0.26588,0.09026,-8.0,-8.0]];
function shoe(u,D,run){
 const stance=lerp(.583,.69/D,run),d=.5*D*stance;
 let f=d-D*u,angle=-9*(1-smooth(u/.085))+(29+13*run)*smooth((u-stance+.13)/.13),z=0;
 if(u>stance){
  let h=(u-stance)/(1-stance),j=sin(h*pi);
  f=-d+2*d*smooth(h)-D*(1-stance)*h*(1-h)*(1-2*h)-(.026+.095*run)*j*j*sin(TAU*h);
  angle=(29+13*run)+(13+20*run)*smooth(h/.24)-(51+33*run)*smooth((h-.24)/.65);
  z=(.067+.181*run)*j**1.7*(1+.53*sin(TAU*h))
 }
 let A=angle*rad,l=angle>0?.164:-.06;
 return [f+(1-cos(A))*l+.083*sin(A),.083*cos(A)+l*sin(A)+z,angle]
}
function strike(t){
 let p=t%4;
 for(let [a,b,h] of [[1.07,.74,1],[1.74,.45,.76],[2.60,.64,.95]])if(p>=a-b&&p<a+.17)return h*smooth((p-a+b)/(b-.14))*(1-smooth((p-a+.14)/.14));
 return .12+.08*sin(6*t)
}
// The same FK/IK pass drives hands, shoes, the two cloth chains and attachments.
// Project the same solved joints used by the skinner. The cached outlines are
// shared by wet ground, cached NPCs and the burst. No readback from WebGL.
function contour(j,project,heroMode,side){
 const body=new Path2D(),silk=new Path2D(),at=n=>project(j[n].O);
 function disc(p,r,path=body){path.moveTo(p[0]+r,p[1]);path.arc(p[0],p[1],r,0,TAU)}
 function strip(a,b,r,h=r,path=body){
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,X=-dy/l,Y=dx/l;
  path.moveTo(a[0]+r*X,a[1]+r*Y);path.lineTo(a[0]-r*X,a[1]-r*Y);
  path.lineTo(b[0]-h*X,b[1]-h*Y);path.lineTo(b[0]+h*X,b[1]+h*Y);path.closePath()
 }
 const hips=at('Hips'),neck=at('neck'),head=at('Head'),face=Math.sign(side);
 strip(hips,neck,.134,.108);disc(hips,.138);
 strip(head,[head[0]+face*.019,head[1]+.134],.091,.121);
 disc([head[0]+face*.019,head[1]+.134],.121);
 if(heroMode){
  strip([head[0]+face*.02,head[1]+.184],[head[0]+face*.012,head[1]+.29],.14,.108);
  strip([head[0]+face*.011,head[1]+.26],[head[0]-face*.015,head[1]+.311],.098,.043)
 }
 for(const n of ['Left','Right']){
  const a=at(n+'UpLeg'),b=at(n+'Leg'),d=at(n+'Foot'),e=at(n+'ToeBase');
  strip(a,b,.109,.077);disc(b,.076);strip(b,d,.079,.047);
  strip(d,[e[0]+.041*face,e[1]-.016],.065,.044);
  const sh=at(n+'Arm'),el=at(n+'ForeArm'),w=at(n+'Hand');
  disc(sh,.073);strip(sh,el,.073,.047);strip(el,w,.049,.032);disc(el,.05);
  const tip=project(add(j[n+'Hand'].O,apply(j[n+'Hand'].R,[0,-.004,-.14])));
  strip(w,tip,.035,.027);disc(tip,.026)
 }
 for(let b=1;b<=2;b++){
  let prev=hips;
  for(let i=1;i<=12;i++){
   const bone=j['Sash.'+b+'.'+String(i).padStart(2,'0')];if(!bone)break;
   const next=project(bone.O);strip(prev,next,.038,.036,silk);prev=next
  }
 }
 return {body,silk}
}
function human(name,a,x,y,u,clock,draw=true){

 // World coordinates still interpolate at full rate. Reuse an unchanged
 // background pose, including its actual hands, so attachments never detach.
 const idleHero=name==='Nayan'&&hero.ground&&!hero.action&&!hero.squat&&!hero.dash&&!hero.held&&!hero.land&&a.move<.012&&a.dashPose<.004;
 if(draw&&!demo&&a.hand&&(name!=='Nayan'||idleHero)&&!a.leap&&a.state!=='enter'&&a.state!=='leave'){
  const cache=meshes[name],age=cache?t-cache.captured:Infinity;
  const contact=a.handJob||a.grasp||a.shopItem||a.broom||a.reeling||a.throwPose||a.playHand||a.playKick||a.tend||a.wave;
  // Costly background poses are offset in time. Bodies and anchors continue
  // to move at full speed and Kayan's active motion is sampled every draw.
  const interval=idleHero?.054:contact?(graphics?.018:.041):a.move>.15?(graphics?.024:.047):(graphics?.048:.104);
  const stagger=((a.seed??2)*.419)%1;
  const same=Math.floor(t/interval+stagger)===Math.floor(cache?.captured/interval+stagger);
  if(cache?.poseOwner===a&&cache.exposure===exposure()&&(!idleHero||cache.idleHero)&&age>=0&&(same||age<interval*.68)&&cache.lastScale===u&&(!reflectPass||a.stamp)){
   if(graphics&&graphics.push(cache,x,y,u,c,false,null,true)){
    if(reflectPass)mirrorPerson(a,x,y,u,name==='Nayan');
    shoeContact(cache,x,y,u);return a.hand.map(p=>[x+p[0]*u,y-p[1]*u])
   }
   if(!graphics&&core&&cache.pic&&cache.resting){
    if(reflectPass)mirrorPerson(a,x,y,u,name==='Nayan');
    const [dx,dy,w,h]=cache.frame;
    shoeContact(cache,x,y,u);c.drawImage(cache.pic,x+dx,y+dy,w,h);
    return a.hand.map(p=>[x+p[0]*u,y-p[1]*u])
   }
  }
 }
 const m=name==='Nayan'&&demo?get(name,demo==='portrait'?'KayanPortrait':'KayanNear'):get(name),j=m.j,R={},side=a.yaw??77,beat=clock*(1.43+(a.seed||0)*.04)+(a.seed||0),p=a.phase||0,k=p*TAU,
   heroMode=name==='Nayan'||m.rig==='Suraj',baby=!!a.playHand,old=m.rig==='Aju',smith=false,
   move=a.move||0,run=a.run||0,v=a.speed||0,carry=a.carry||0,load=a.low||0,J=a.airPose||0,B=a.brace||0,E=a.dashPose||0,
   swing=a.swing||1,bend=a.bend||0,K=a.cling||0,M=a.rise||0,push=a.push||0,calm=(1-move)*(1-B)*(1-J)*(1-K),
   breath=sin(beat+.16*sin(beat*1.83))+.23*cos(beat*2.17),shift=sin(.71*beat+.49*sin(.37*beat)),sprint=smooth((v-3.2)/1.85),
   headTurn=(a.look||0)+(a.watch||0),bank=a.bank||0,wind=smith?strike(clock):0,turn=cos(k+.33),D=stride(v,!heroMode),press=a.press||0,
   drop=sat((a.fall||0)/850),apex=1-Math.abs(clamp((a.fall||0)/940,-1,1)),step=sin(2*k-.66);
 let gust=breeze.force, free=m.cap?(1-K)*(1-B)*(1-J)*(1-carry)*(1-E)*(1-(a.task||0))*(1-(a.throwPose?.weight||0)):0;
 let touch=(a.grasp||a.shopItem||a.broom||a.handJob||a.umbrella?0:free)*smooth((gust-.33)/.62),happy=a.happy||0;
 steadyHat(m,gust*free,touch);
 let twist=lerp(5.1,10,run)*turn*move*(1-.6*carry)*(1-J)+2.2*shift*calm+(9-3*press)*B+10*push*swing;
 let lean=3.2+move*(3.2+run*(6.5+5*sprint))+22*E+2*step*move+1.76*breath*calm+21*bend+39*load+bank*5+old*9+smith*(23-16*wind);
 lean+=touch*6;lean=lerp(lean,13-8*drop+6*apex,J);lean=lerp(lean,3+7*press,B);
 // The simulation moves the origin over the edge. Counter-rotate the trunk so
 // the face clears the brick before the weight transfers to the planted knee.
 const hoist=K?smooth((M-.1)/.42):0,stand=K?smooth((M-.665)/.335):0;
 if(K){
  lean=lerp(lean,8+4*hoist+41*smooth((M-.36)/.26)-50*stand,K);
  twist=lerp(twist,(-4+12*hoist)*(1-stand),K)
 }
 let hz=lerp(.826+breath*.004,lerp(.793-.021*cos(2*k-.95),.787-.046*cos(2*k-TAU*.69/D)-.004*cos(4*k-3),run),move);
 hz=lerp(hz,.82-.036*apex,J)-.173*bend-.085*E-.034*smith-.319*load;
 hz=lerp(hz,.815-.085*press+.006*sin(clock*8),B);
 if(K)hz=lerp(hz,lerp(a.edge-.714-.011*sin(pi*sat(M/.16))+.480*hoist,.826-.25*(1-stand),smooth((M-.44)/.29)),K);
 // The skinner uses absolute bone rotations. Distribute pitch down to the pelvis
 // so the actual hip-to-shoulder line, not just the chest mesh, inclines.
 const athlete=heroMode?(1-B)*(1-K)*(1-carry)*(1-load):0;
 const drive=athlete*move*run*(1-J),burst=athlete*E;
 const support=.69/D,beatLeg=2*k-TAU*support;
 const lowPoint=.5+.5*cos(beatLeg);
 const strideBeat=2*k-pi*.5,full=drive*sprint;
 const incline=16+16*sprint+2.7*cos(strideBeat-.62)+4*Math.max(0,bank*Math.sign(side));
 const burstTime=a.dashT||0,midBurst=sin(pi*burstTime),replant=smooth((burstTime-.65)/.35);
 const jumpStart=a.launch??1,landing=a.arrive||0,hard=a.hard||0;

 if(athlete){
  lean=lerp(lean,incline,drive*(1-bend));
  lean=lerp(lean,14+13*(1-jumpStart)-10*apex+6*landing+9*push,J*athlete);
  lean=lerp(lean,64+4*midBurst-16*replant,burst)+hard*24;
  const arc=lerp(lerp(.824,.752,lowPoint)+.007*sin(beatLeg-.5),.785-.044*cos(strideBeat)+.0035*cos(2*strideBeat+.57),sprint);
  hz=lerp(hz,arc-.173*bend,drive*(1-E));
  hz=lerp(hz,.648+.05*midBurst-.008*replant+(a.aerial?.094:0),burst)-hard*.079;
  twist=lerp(twist,(12.6+1.4*sprint)*cos(k+.365),drive);
  twist=lerp(twist,(14-7*replant)*swing,burst)
 }
 const supported=(a.grip?a.handJob||0:0)*(1-load)*(1-(a.sit||0));
 if(supported){
  const pitch=a.grip==='head'?1.5:a.grip==='back'?16:3.2-(a.mass||0)*4;
  lean=lerp(lean,pitch+step*.8,supported);
  twist*=1-.63*supported
 }
 const seat=a.sit||0;
 hz=lerp(hz,(a.role==='tree'?.542:.57)+.004*breath,seat);
 lean=lerp(lean,6+1.4*breath,seat);
 let hip=[.032*shift*calm+.024*move*sin(k+.45)+.012*bank,.074*bend+.006*step*move+.101*load+.018*B+.025*press,hz];
 let roll=3.1*move*sin(k+.49)+2.75*shift*calm+bank*6-4*B;
 if(K){
  const transfer=smooth((M-.48)/.368);
  hip[1]=lerp(hip[1],.304-a.lip-.116*hoist-.468*transfer,K);
  roll=lerp(roll,4.5*sin(pi*M),K)
 }
 if(supported){
  if(a.grip==='hip')roll-=4*a.support*supported;
  if(a.grip==='head')roll*=1-.9*supported
 }
 const posture=Math.max(drive*(1-bend),burst);
 const pelvis=lerp(lerp(5+2*move*step+load*23,13+1.35*cos(strideBeat-.42),posture),27+2*sin(4.4*burstTime),burst);
 hip[0]=lerp(hip[0],-.012*cos(k-.79),full);
 R.Hips=rot(pelvis,-roll,-.77*twist);
 R.Spine02=rot(lerp(lerp(5,lean,.47),lerp(pelvis,lean,.55),posture),roll*.09,twist*.02);
 R.Spine01=rot(lerp(lean*.91,lerp(pelvis,lean,.9),posture),.8*roll,.79*twist);
 R.Spine=rot(lean,roll,twist);
 let pitch=touch*9+16*happy+2+breath*1.53+move*1.57*sin(2*k-1)+10*drop*J+6*B-13*K*(1-M)+12*K*sin(pi*M)+14*load+old*5+smith*(19-8*wind)+(a.nod||0)+(a.upward||0);
 pitch=lerp(lerp(pitch,9+1.8*cos(strideBeat-1.5),full),13+1.8*sin(4.7*burstTime),burst);
 R.neck=rot(lerp(lean,pitch,.65-.09*posture),roll*.43,twist*.42+headTurn*.48);
 R.Head=rot(pitch,1.5*sin(beat-.6)-bank*3+3*B,.14*twist+headTurn+calm*5*sin(beat*.72-.6)-28*B);
 R.Scabbard=rot(-12-4*sin(k+.32)*move-4*breath-15*load,0,-twist*.58);
 R['Lamp swing']=rot(-7-11*move*sin(k-.66)-6*sin(beat)-17*E);
 for(let b=1;b<=2;b++)for(let i=1;i<=12;i++){
  let w=i/12,l=k-4*w-b,phi=clock*3-4*w+b;
  const drag=(a.cloth||0)*smooth((1.2-w)/.61);
  const g=b-1,trail=strideBeat-5.4*w-g,age=(a.dashAge??5)*100,lag=7*w+1.5*g;
  const lift=heroMode?smooth((age+4-lag)/7)*(1-smooth((age-15-lag)/17)):0;
  const relaxed=-49-8*b-9*w+move*(32+6*sin(l))+drag*(18+8*sin(17*clock-5*w+b))+J*(1-E)*(12+50*drop)+B*(52+8*sin(clock*8-4*w))+gust*(19+12*sin(12*clock-6*w))+6*sin(phi)+8*bank;
  const flowing=full?-6-12*g-8*w-(20+10*w)*sin(trail+.4)+7*sin(k-5.8*w+.23*g):0;
  const wake=lift?-9*g+9*sin(.52*age-7*w-1.4*g)+20*Math.exp(-(((age-19-lag)/3.4)**2))-16*Math.exp(-(((age-26-lag)/4.5)**2)):0;
  R['Sash.'+b+'.'+String(i).padStart(2,'0')]=rot(lerp(lerp(relaxed,flowing,full),wake,lift),lerp(12*sin(phi),g*22-13+20*sin(trail+.52),full),lerp(11+6*cos(phi),9-3*g+6*sin(k-3*w)+4*cos(trail),full))
 }
 for(let s of [-1,1])R[(s<0?'Right':'Left')+'Shoulder']=rot(lean,roll+s*(2+3*carry),twist-s*(1+carry*7+K*5));
 limbPose(m,hip,R);
 // Local support points are solved along with both arms. The hand frame
 // also supplies the prop position in the foreground, shadow and reflection.
 let loadPoint=null;
 const graspSide=a.support||1;
 if(supported){
  const bob=.012*sin(2*k-.7)*move;
  const head=j.Head.O;
  switch(a.grip){
   case 'head':loadPoint=[head[0],head[1]-.012,head[2]+.405];break;
   case 'hip':loadPoint=[graspSide*.224,-.149,hz+.154];break;
   case 'side':loadPoint=[graspSide*.257,-.135+.075*cos(k),hz-.126+bob];break;
   case 'back':loadPoint=[hip[0],.275,hz+.228];break;
   case 'cradle':loadPoint=[graspSide*.043,-.29,hz+.278+bob];break;
   default:loadPoint=[0,-.39,hz+.16+bob]
  }
 }
 let basket=[hip[0]*.54,-.385-.098*load,lerp(hz+.206+.009*move*sin(2*k-1.4),.131,load)+.14*load*(1-load)],grips=[],feet=[];
 for(let s of [-1,1]){
  let n=s<0?'Right':'Left',lead=s*swing>0,wall=s>0,th=k+(s>0?pi:0);
  let [f,z,ang]=shoe((p+(s<0?.5:0))%1,D,run);
  let foot=[s*(.114-.026*move),-lerp(s*.081,f,move),lerp(.083,z,move)];
  ang*=move;
  let toeAngle=ang;
  if(full>.001){
   const r=((p+(s<0?.5:0))%1)*100,i=Math.min(99,Math.floor(r)),key=j=>lerp(fastFoot[i][j],fastFoot[i+1][j],r-i);
   foot[1]=lerp(foot[1],-key(0),full);foot[2]=lerp(foot[2],key(1),full);ang=lerp(ang,key(2),full);toeAngle=key(3)
  }
  if(J){
   let drive=smooth((.58-drop)/.52),fl=lead?.135+.233*drive:-.19-.224*drive;
   if(athlete){
    const tuck=jumpStart*(1-landing);
    const start=a.runJump?(lead?.29:-.35):(lead?.097:-.117);
    fl=lerp(start,lead?.23+.088*apex:-.29+.12*apex,tuck);
    fl=lerp(fl,lead?.173:-.12,landing);
    fl=lerp(fl,lead?.31:-.29,push);
    drive=tuck*(.86+.14*apex);
   }
   const lift=athlete?.084+(lead?.30:.171)*drive+.048*apex*(1-landing)+push*(lead?.12:.025):.11+(lead?.29:.185)*drive+.066*apex;
   foot=mix(foot,[s*.093,-fl,lift],J);
   ang=lerp(ang,athlete?lerp(lead?3+16*apex:47+16*(1-jumpStart),lead?-2:4,landing):lead?-4+20*drop:53-23*drop,J)
  }
  if(E){
   const air=a.aerial?1:0;
   const driveForward=.204+.21*smooth(burstTime/.54)-.148*replant;
   const trailing=.31+.329*smooth(burstTime/.49)-.169*replant-.13*air;
   const leadLift=.327-.048*burstTime-.189*replant+air*.136;
   const heel=.127+.136*smooth(burstTime/.47)+.065*replant+.096*air;
   foot=mix(foot,[s*.104,lead?-driveForward:trailing,lead?leadLift:heel],E);
   ang=lerp(ang,lead?31-21*smooth(burstTime/.62)-18*replant:25+53*smooth(burstTime/.38)+11*replant,E)
  }
  // Keep the shoe sole and palms on the actual wall. The trailing boot
  // hangs loose until the brief compression before a kick.
  const near=push&&a.kickSide?s*a.kickSide>0:s*side<0,wx=a.wallX??.31;
  if(B){
   foot=mix(foot,near?[s*.155,.082-wx,.32+.045*press]:[s*.121,.103-.19*press,.142+.041*press+.013*sin(7*clock)],B);
   ang=lerp(ang,near?-84:24-17*press,B)
  }
  if(K){
   const plant=near?smooth((M-.575)/.174):smooth((M-.661)/.217);
   const tuck=near?smooth((M-.35)/.242):smooth((M-.557)/.181);
   const sole=near?.20:.36;
   const horizontal=lerp(near?-.10:-.144,near?-.231:-.19,tuck);
   const lift=lerp(hz-(near?.49:.658),a.edge+(near?-.096:.068),tuck);
   let z=lerp(lift,a.edge+.083,plant)+(near?.095:.121)*sin(pi*plant);
   let f=lerp(horizontal,sole,plant);
   foot=mix(foot,[s*(.114+.09*sin(pi*M)),-a.lip-f,z],K);
   ang=lerp(ang,lerp(near?-84:-77,0,plant),K)
  }
  if(seat)foot=mix(foot,[s*.128,-.378-.028*s,.083],seat);
  if(a.playKick&&wall){foot=mix(foot,[.084,-.36,.31],a.playKick);ang=lerp(ang,-17,a.playKick)}
  if(a.marbles){foot=mix(foot,[s*.21,wall?-.21:.185,.084],a.marbles);ang=lerp(ang,0,a.marbles)}
  let leg=j[n+'UpLeg'],shin=j[n+'Leg'],knee=ik(leg.O,foot,len(leg.delta),len(shin.delta),[s*(.29+.56*load+2.9*K*(1-stand)+2.25*B),-1,lerp(-.13,.25,K*(1-stand))]);
  if(K){
   // Lift the forward knee out sideways as it clears the masonry. A pure
   // two-bone solve becomes singular when the ankle passes near the hip.
   const fold=smooth((M-.285)/.224),over=smooth((M-.510)/.12);
   const z=near?lerp(-.227,.345,fold)-.206*over:lerp(-.276,-.142,smooth((M-.555)/.135));
   const f=near?lerp(.11,.247,over):lerp(.067,-.193,smooth((M-.52)/.155));
   const lateral=Math.sqrt(Math.max(.001,len(leg.delta)**2-z*z-f*f));
   const guide=add(leg.O,[s*lateral,-f,z]);
   knee=mix(knee,guide,K*(1-smooth((M-(near?.629:.677))/.126)))
  }
  R[n+'UpLeg']=aim(leg.delta,sub(knee,leg.O));R[n+'Leg']=aim(shin.delta,sub(foot,knee));
  R[n+'Foot']=rot(ang,0,s*(1-B)*(7-5*move));R[n+'ToeBase']=rot(lerp(ang-Math.max(0,ang)*.8*smooth((.202-foot[2])/.105),toeAngle,full*(1-E)),0,s*3);
  // Humerus leads the forearm by 0.24 radians. Hands follow by another 0.41.
  let h0=-7+4*s*sin(beat-.65),h1=14+5*s*sin(beat-1.03),h2=4+6*s*sin(beat-1.43);
  let a0=lerp(h0,-10-run*4+(20+22*run)*cos(th+.12)+2.8*sin(2*th+.29),move),
      a1=lerp(h1,16+51*run+(25+25*run)*cos(th-.12)+4*sin(2*th-.28),move),
      a2=lerp(h2,7+53*run+(23+24*run)*cos(th-.53)+4*sin(2*th-.94),move);
  let spread=11+2*sin(beat-.16)+move*3.5*cos(th-.76),curl=.49+.099*cos(th-.71)*move+.035*breath;
  a0=lerp(a0,lead?-43+25*drop:51-47*drop,J);a1=lerp(a1,lead?13-19*drop:111-72*drop,J);a2=lerp(a2,lead?4-24*drop:94-75*drop,J);spread+=J*(11+19*drop);
  a0-=bend*28+E*36;a1-=bend*25+E*57;a2-=bend*23+E*66;
  if(heroMode){
   // At left heel strike, the left humerus is trailing. The forearm and
   // wrist follow independently through a 0.23 / 0.41 radian delay.
   let a=th+.835,back=cos(a),trail=cos(a-.168),hand=cos(a-.25);
   const sprintDrive=drive*(1-.82*bend);
   a0=lerp(a0,-20-11*sprint+(47+13.5*sprint)*back+3.7*sin(2*a+.42),sprintDrive);
   a1=lerp(a1,60+(60+21*sprint)*trail-4.7*sin(2*a-.45),sprintDrive);
   a2=lerp(a2,59+(58+23*sprint)*hand-3.8*sin(2*a-.47),sprintDrive);
   if(athlete&&J){
    const pump=sin(pi*jumpStart),open=sat(apex+.6*drop)*(1-landing*.55);
    a0=lerp(a0,lerp(a.runJump&&lead?-44:10,lead?-24:52,jumpStart)+pump*33-19*landing,J);
    a1=lerp(a1,lerp(lead&&a.runJump?10:82,lead?-7:96,jumpStart)+pump*22-48*landing,J);
    a2=lerp(a2,a1-8+9*open,J*.87);
    spread=lerp(spread,16+39*open,J)
   }
   // Sweep from the shoulders. The two wrists trail at different heights.
   const lag=smooth(burstTime/.27),recovery=lead?1:1-.094*replant;
   a0=lerp(a0,(lead?-109:-94)+3*sin(burstTime*6),burst*recovery);
   a1=lerp(a1,(lead?-100:-89)-4*sin(burstTime*4.6),burst*recovery*(.78+.22*lag));
   a2=lerp(a2,(lead?-95:-85)-5*sin(burstTime*4.32),burst*recovery*(.73+.27*lag));
   spread=lerp(spread,15-4*back+3*sin(2*a+.3),drive);
   curl=lerp(curl,.56+.08*hand+.035*sin(beat-.4),athlete);
   curl=lerp(curl,.17+.06*s,burst);
   spread=lerp(spread,17+4*s,burst)
  }

  if(push){
   a0=lerp(a0,near?68:-39,push);a1=lerp(a1,near?99:5,push);
   a2=lerp(a2,a1-10,push)
  }
  let sh=j[n+'Arm'].O,ba=j[n+'Arm'].delta,bb=j[n+'ForeArm'].delta,l1=len(ba),l2=len(bb),
      elbow=add(sh,mul(apply(rot(-a0,-s*spread,twist*.61),dn),l1)),
      wrist=add(elbow,mul(apply(rot(-a1,-s*3.6,-s*(4+10*cos(th-.2))*move),dn),l2));
  let palmRoll=-s*6,palmYaw=-s*(5+7*move*cos(th-.73)),pole=[s*.71,.39,-.91];
  function reach(goal,angle,w,grip,guide=pole){
   if(w<=0)return;
   wrist=mix(wrist,goal,w);elbow=mix(elbow,ik(sh,goal,l1,l2,guide),w);
   a2=lerp(a2,angle,w);curl=lerp(curl,grip,w);palmRoll*=1-w;palmYaw*=1-w
  }
  reach(add(basket,[s*.142,.076,.054*load]),86-33*load,carry,.64);
  if(B){
   const high=near?.044:-.137;
   reach([s*.181,.031-wx,1.219+high-.068*press+.008*sin(7*clock+s)],175,B,.18,[s*.54,.52,-1]);
  }
  if(K){
   // Hold the same lip in world space through the pull. Release each
   // palm separately when transferring weight onto the first foot.
   const release=smooth((M-(near?.58:.614))/.143);
   const lock=1-smooth((M-(near?.686:.72))/.121);
   const place=near?-.005:.032;
   const x=lerp(place,-a.lip+.275,release);
   const height=.022+.177*release;
   reach([s*.186,-a.lip-x,a.edge+height],77-61*release,lock*K,.47,[s*.93,1,-.19]);
  }
  if(a.playKick)reach([s*.36,wall?.08:-.26,.96],18,a.playKick,.26);
  if(a.marbles){
   if(wall)reach([.11,-.445-.16*a.flick,.128+.05*a.flick],19,a.marbles,.86-.62*a.flick);
   else reach([-.19,-.25,.36],27,a.marbles,.48)
  }
  if(a.playHand){
   const p=a.playHand;
   reach([s*p.gap,-p.forward,p.z],p.angle,p.w,p.grip,[s*.91,.32,-1]);
   palmYaw+=s*p.w*24
  }
  if(a.lamp&&wall)reach([.21,-.39+.046*cos(k-.31)-.076*load,.914+.021*sin(2*k-.7)-.51*load],32,a.lamp,1.11);
  if(a.umbrella&&wall){reach([.17,-.176,1.135],92,a.umbrella,.96);palmRoll=-16}
  if(a.reeling){
   const tuck=a.reeling.tuck;
   const pull=(.5+.5*sin(clock*3.2+5.3*play.reel+s*pi*.5));
   const f=.352+.084*pull,v=1.108+.191*pull+.031*sin(clock*2);
   if(wall)reach([.142,-lerp(f,.21,tuck),lerp(v,.986,tuck)],lerp(108,62,tuck),1,1.09);
   else reach([-.128,-f+.085,v-.132],97,1-tuck,.94)
  }
  if(old)reach([s*.18,wall?-.211:-.296,wall?.994+.024*breath:.886],wall?75:83,1,wall?.49:1.25);
  if(smith)reach(wall?[.117,-.395,.922]:[-.184,-.361+.045*wind,.977+.221*wind],wall?63:64*wind,1,1.36);
  if(a.task)reach([s*.18,-.24,.951+.067*sin(beat-.47)],68,a.task*(wall?1:.4),.74);
  if(a.throwPose&&!wall){let {scoop:h,sweep:q}=a.throwPose;
   reach([-.182,-.177-.285*q,.973-.171*h+.238*q],55+53*q,a.throwPose.weight,.94-.71*q)
  }
  if(a.shoo&&!wall)reach([-.221,-.17-.186*a.shoo,.94+.442*a.shoo],56+111*a.shoo,sat(a.shoo*3),.16);
  if(!wall){
   if(happy)reach([-.205,-.278,1.36],158,happy,.21,[-.68,-.5,-1]);
   if(touch){
    let hat=add(j.Head.O,apply(R.Head,[-.073,-.099,.167]));
    reach(hat,141,touch,.31,[-.73,-.64,-.22])
   }
  }
  if(a.wave&&!wall)reach([-.27,-.26+.083*sin(15*clock),1.38],138,a.wave,.08,[-1,.28,-.6]);
  if(a.shy&&!wall)reach([-.13,-.225,1.238],116,a.shy,.12);
  if(a.broom&&!wall)reach([-.236,.20,.932-.29*(a.scoop||0)],-16,1,1.12);
  if(a.work)reach([s*.116,-.39-.056*cos(beat*3),.927+.108*sin(beat*3+.7*s)],66,a.work,.59);
  if(a.tend&&!wall)reach([-.136,-.36,1.49+.032*sin(beat*6)],145,a.tend,.48);
  if(a.handJob){
   const factor=a.handJob*(1-supported);
   reach([s*.104,-.38-.097*load,.966-.765*load],70-48*load,factor,.65);
   if(loadPoint){
    const near=s===graspSide;
    let angle=66,goal=null,guide=[s*.74,.28,-.88];
    switch(a.grip){
     case 'head':
      if(near){goal=add(loadPoint,[s*.157,.145,-.084]);angle=148;guide=[s*.85,.81,-.26]}
      break;
     case 'side':
      if(near){goal=add(loadPoint,[s*.014,.063,.159]);angle=30}
      break;
     case 'hip':
      goal=add(loadPoint,[s*(near?.067:.158),near?.04:-.095,near?-.104:.07]);
      angle=near?77:41;break;
     case 'back':goal=[s*.123,-.182,hz+.343];angle=122;break;
     case 'cradle':
      goal=add(loadPoint,[s*.115,.05,near?-.113:.084]);angle=near?88:48;break;
     default:goal=add(loadPoint,[s*.142,.074,.023])
    }
    if(goal){
     const diff=sub(goal,sh);
     const safe=add(sh,mul(diff,Math.min(1,(l1+l2-.002)/(len(diff)||1))));
     reach(safe,angle,supported,.82,guide)
    }
   }
  }
  if(seat){
   const cane=a.role==='tree'&&n==='Right';
   reach(cane?[-.208,-.29,.714]:[s*.139,-.319,.661+.008*sin(beat)],cane?77:36,seat,cane?.94:.44)
  }
  if(hard&&wall)reach([.17,-.428,.087],13,hard,.11,[.57,.19,-1]);
  if(a.grasp||a.palms){
   const g=a.palms?a.palms[s<0?0:1]:a.grasp;
   if(!g.side||g.side===s){
    // Project the target back to the arm plane. Never scale a forearm to reach it.
    const C=cos(side*rad),S=sin(side*rad),gap=g.gap||0;
    const dx=(g.x-x)/u+s*gap*C,depth=(g.depth??.195)+s*gap*-S;
    const aimAt=[C*dx-S*depth,S*-dx-C*depth,(y-g.y)/u+(g.lift||0)*s+.045];
    // matrices() projects (x,y) into (cos*x - sin*y, -sin*x - cos*y)
    const r=sub(aimAt,sh),d=len(r);
    const safe=add(sh,mul(r,Math.min(1,(l1+l2-.002)/(d||1))));
    reach(safe,g.angle??65,g.w??1,g.grip??.93,[s*.92,.52,-.84])
   }
  }

  let armQ=prod(aim(dn,sub(elbow,sh)),aim(ba,dn));
  R[n+'Arm']=armQ;R[n+'ForeArm']=prod(aim(dn,sub(wrist,elbow)),aim(bb,dn));
  R[n+'Hand']=rot(-a2,palmRoll,palmYaw);
  for(let [id,parent]of m.b)if(id.startsWith(n+'Hand')&&/\d$/.test(id)){
   let i=+id.slice(-1),rank=id.includes('Pinky')?3:id.includes('Ring')?2:id.includes('Middle')?1:0;
   let flex=id.includes('Thumb')?3:([0,14,27,18][i]+rank*1.8)*curl+1.45*sin(th-.62-i*.13-rank*.05)*move;
   R[id]=prod(R[parent],rot(0,s*flex,0))
  }
 }
 if(name==='Nayan'&&!a.item&&!a.grasp){
  const blend=smooth(move)*(1-smooth((v-1.3)/3.65))*(1-sat(E+J+B+K+carry+load+bend+touch));
  if(blend>.001){
   const slow=heelWalk(m,p);
   hip=mix(hip,slow.hip,blend);
   for(const id in slow.R)R[id]=interpolate(R[id]||rot(),slow.R[id],blend);
  }
 }
 limbPose(m,hip,R);
 const screen=matrices(m,side);
 if(name==='Nayan')Kayan.animate(m,a);
 for(let n of ['Right','Left']){
  let hand=j[n+'Hand'],foot=j[n+'Foot'];
  grips.push(screen(add(hand.O,apply(hand.R,[0,-.004,-.09]))));
  feet.push(screen(add(foot.O,apply(foot.R,[0,-.17,-.068]))))
 }
 a.hand=grips;a.feet=feet;
 if(a.grip){
  const limb=graspSide===1?'Left':'Right';
  a.carryArm=loadPoint?[screen(j[limb+'Arm'].O),screen(j[limb+'ForeArm'].O),screen(j[limb+'Hand'].O),grips[graspSide===1?1:0]]:null
 }
 a.anchor=loadPoint?mix(mix(grips[0],grips[1],.5),screen(loadPoint),supported):null;
 if(draw){
  if(reflectPass&&y>392){
   const stamp=a.stamp=contour(j,screen,heroMode,side);
   if(a.item)stamp.cargo=screen(basket);
   if(reflectPass)mirrorPerson(a,x,y,u,name==='Nayan')
  }else a.stamp=null;
  if(!a.leap&&(!heroMode||demo||hero.ground)&&B<.02&&K<.02)shoeContact(m,x,y,u);
  m.lastScale=u;m.resting=(name!=='Nayan'||idleHero)&&!a.leap&&!demo&&!graphics;
  m.exposure=exposure();m.poseOwner=a;m.idleHero=idleHero;m.captured=t;
  printingCargo=!!a.item&&!graphics;skin(m);
  if(name==='Nayan'&&!a.item)drawMesh(m,x,y,u,2.64,.77);else drawMesh(m,x,y,u);
  if(a.item){
   const pos=screen(basket),cx=x+u*pos[0],cy=y-u*pos[1];
   if(graphics){
    if(a.item==='gagri'||a.item==='bell')objectMetal(a.item,cx,cy,u*(a.item==='gagri'?.96:.912),true);
    else flat(cx-.38*u,cy-.43*u,.76*u,.76*u,()=>cargo(a.item,cx,cy,u))
   }else cargo(a.item,cx,cy,u);
   if(!graphics){skin(m);drawMesh(m,x,y,u,2.14,.82,pos[2]+.09)}
  }
 }
 printingCargo=false;return grips.map(p=>[x+p[0]*u,y-p[1]*u])
}
// Rasterise a cropped upper body into the current window clip on either
// renderer. Keep the two poses separate from townspeople walking below.
function neighbour(model,x,eyes,u,time,look,lean,palms){
 const id='window-'+model,m=get(model,id);
 const foot=eyes+u*(1.443-.032*lean);
 const a={phase:.136,seed:2,yaw:10*look,look:41*look,nod:4+lean*6,
  bank:look*.3,palms,task:1};
 human(id,a,x,foot,u,time,false);
 skin(m);drawMesh(m,x,foot,u,1.18,1.28,-9)
}
// Deform the actual dog and cat meshes in a frame aligned to their current support plane.
function quadruped(id,a,x,y,u,time){
 const dog=id==='dog',m=get(id),p=m.p,v=m.v,n=m.n,K=dog?1:.5,step=a.phase*TAU,
  tilt=rad*a.pitch,yaw=rad*a.yaw,cy=cos(yaw),sy=sin(yaw),ct=cos(tilt),st=sin(tilt),
  run=a.flight?a.run*(1-a.flight.weight):a.run,climb=a.climb,crouch=a.crouch,growl=a.growl,bark=a.bark,
  lock=a.lock,flex=cos(step+.36),launch=Math.max(0,sin(step-.2)),bounce=.011*sin(time*3.46)+.017*growl*sin(time*20),
  wave=run*(.058-.042*cos(2*step))+.033*climb*launch,h=a.head;
 m.resting=!graphics&&!demo&&!!core;
 if(!a.flight&&m.resting&&m.pic&&t>=m.captured&&t-m.captured<(run<.22&&climb<.12&&bark<.22?.047:.028)*timeScale){
  if(Math.abs(a.pitch)<17)pawContact(m,x,y,u,(a.floor??y)+(a.dy||0));
  if(reuseSecondary(m,x,y))return
 }
 m.captured=t;
 if(!m.warp){
  m.warp=new Float32Array(10*p.length/3);
  for(let i=0,k=0;i<p.length;i+=3,k+=10){
   let X=p[i]/K,Y=p[i+1]/K,Z=p[i+2]/K,r=m.warp;
   let tail=dog?smooth((Y-.326)/.061)*smooth((Z-.187)/.047)*smooth((Z+Y-.563)/.105):smooth((Y-.22)/.068)*smooth((Z-.44)/.165);
   if(dog&&Y>.382&&Z>.195)tail=1;
   let front=smooth((.077-Y)/.138);
   r[k]=front;r[k+1]=smooth((.39-Z)/.259)*(1-tail);r[k+2]=tail;
   r[k+3]=sat(dog?(.423-Z)/.204:(Z-.435)/.564);
   r[k+4]=smooth((-Y-.122)/.16)*smooth((Z-.365)/.21);
   r[k+5]=smooth((Z-(dog?.635:.721))/(dog?.063:.093))*smooth((.094+Y+.24)/.028+1);
   r[k+6]=smooth((Z-.24)/.19)*(1-tail);
   r[k+7]=Math.exp(-((Y-.065)**2)*28)*r[k+6];r[k+8]=smooth((.15-Z)/.107);r[k+9]=X>0?1:0
  }
 }
 const leap=a.flight;
 const air=leap?.weight||0,flight=leap?.p||0,coil=leap?.coil||0;
 const stretch=air*(1-.77*smooth((flight-.33)/.26)+.59*smooth((flight-.68)/.26));
 const legs=[];
 for(let front=0;front<2;front++)for(let left=0;left<2;left++){
  let q=(a.phase+front*.465+left*lerp(.5,.067,(a.trot||0)*(1-climb))+2)%1,land=.273,j=sat((q-land)/(1-land)),sw=sin(j*pi);
  let d=q<land?(.5*land-q)*1.55:1.55*(land*(smooth(j)-.5)-(1-land)*j*(1-j)*(1-2*j));
  let reach=.137*sw*sw*(front?-1:1),Z=.162*sw**1.6*(1+.28*sin(TAU*j));
  let r=(a.stroke+left*.5+front*.28+2)%1,grasp=smooth((r-.58)/.42);
  legs.push([run*(d+reach)+climb*(.566*(grasp-r+.058)+.065*front),run*Z+climb*(.092*sin(pi*grasp)**2),(.081*sw*(front?1:-1))*run])
 }
 let f0=.191*(dog?1:1.08),z0=dog?.483:.529,cs=cos(h),sn=sin(h);
 // Rotate shoulder and pelvis about the lumbar pivot, preserving section lengths.
 const bend=.16*run*flex+.19*coil-.115*stretch+.137*air*sin(pi*flight)-climb*(.13*sin(step)+.08*launch),C=cos(bend),S=sin(bend);
 let tw=a.tail,ea=a.ears;
 const doze=a.sleep||0,sit=a.sit||0,scratch=a.scratch||0,sniff=a.sniff||0;
 const itch=scratch*(.5+.5*sin(22*time)),nose=sniff*(.9+.1*sin(10*time)),rib=.009*sin(2.17*time);
 for(let i=0,j=0,k=0;i<p.length;i+=3,j+=4,k+=10){
  let X=p[i]/K,F=-p[i+1]/K,Z=p[i+2]/K,r=m.warp,front=r[k],leg=r[k+1],tail=r[k+2],l=r[k+3],head=r[k+4],ear=r[k+5],body=r[k+6],spine=r[k+7];
  const g=legs[(front>.5?2:0)+r[k+9]],shoulder=front*(1-leg);
  let arc=(2*front-1)*S,df=F+.056,dz=Z-.41,squeeze=crouch*(.072+.075*front)+growl*(.051+.076*front);
  let bob=wave+bounce+.022*sin(step+.45)*run*(front-.35)+bark*(.072+.118*a.hop)*front;
  let A=F+(df*(C-1)-dz*arc)*body+g[0]*leg+g[2]*leg*(1-r[k+8])+shoulder*(.076*growl-.072*bark);
  let H=Z+(1-leg)*(bob-squeeze)+body*(df*arc+dz*(C-1))+spine*(-.035*run*flex+.035*climb*(1-launch))+(g[1]+.075*bark*front*a.hop)*leg;
  if(leap){
   // Swing around shoulder/hip. Tuck the hock as the cat crests the arc.
   const far=r[k+9],fore=front>.5;
   const phi=fore?air*(1.16-.49*sin(pi*flight)-.37*smooth((flight-.81)/.19)-far*.18):
     air*(-1.04+1.88*smooth((flight-.29)/.55)+.12*far);
   const pivot=fore?.204:-.218,depth=.326;
   const xx=F-pivot,zz=Z-depth,mask=leg*(1-tail);
   A+=mask*(xx*(cos(phi)-1)-zz*sin(phi));
   H+=mask*(xx*sin(phi)+zz*(cos(phi)-1)+(.028+.016*far)*sin(pi*flight)*air);
   H-=coil*(.086-.03*front)*(1-leg)*(1-tail);
   A-=coil*.047*(1-leg)*(1-tail)
  }
  if(dog&&bark>.001){
   const jaw=smooth((F-.292)/.094)*smooth((.589-Z)/.056)*head;
   H-=.068*jaw*bark;
   A+=bark*(.035*head-.024*spine);
   H+=bark*.024*body*front
  }
  let tx=F-f0,tz=Z-z0;
  A+=head*(tx*(cs-1)-tz*sn)-ear*ea*.057;
  H+=head*(tx*sn+tz*(cs-1))-ear*.025*Math.abs(ea);
  if(tail>0){
   // Measured bind lines: the dog's tail hangs down and the tabby's curves up.
   let w=tw-3.8*l,curve=sin(w)+.31*sin(1.63*w),base=dog?.411:.44;
   let off=dog?(.224*Z-.105)*l:0;
   let angle=dog?(-.99+run*.97+growl*1.85+bark*1.96+.29*sin(w)+.024*growl*sin(67*time-4*l)):
     1.34-run*1.12-climb*2.27-crouch*1.94+.37*curve+.14*l*l*sin(7*time+3*l);
   if(leap)angle=lerp(angle,.05-.28*cos(pi*flight)+.26*sin(4*l-5*flight),air);
   let L=l*(dog?.265:.55),rf=dog?.331+.132*l:.316+.038*sin(l*2.23),rh=dog?.423-.204*l:.435+.564*l;
   let wriggle=dog?.14*bark*sin(tw*2-l*3):.058*sin(5*l-tw);
   A=lerp(A,-(dog?.323:.306)-L*cos(angle)+F+rf+off+wriggle*l,tail);
   H=lerp(H,base+wave+L*sin(angle)+Z-rh-.07*crouch+(.027*growl*sin(56*time-4*l)+.06*curve)*l,tail);
   X+=l*(.041+.112*bark)*sin(w)*tail
  }
  if(sniff+sit>.001){
   H-=nose*(.234*head+.047*front)*(1-leg);
   const rearWeight=smooth((.21-F)/.52);
   H-=sit*(.189*rearWeight+.012)*(1-leg);
   A+=.133*rearWeight*sit;
   // Rotate around measured hip and hock coordinates. The toe follows the
   // lower leg as one piece with no additive stretch along the reach axis.
   const hind=(1-front)*(1-tail)*smooth((.362-Z)/.173);
   if(hind>0&&sit>0){
    const lifted=(a.yaw>0?r[k+9]:1-r[k+9])*scratch;
    const flex=.82+.72*lifted+.087*lifted*sin(21*time);
    const cf=cos(flex),sf=sin(flex),ax=-.129,az=.209;
    const upper=F+.266,high=Z-.343;
    const jointX=ax-.069*cf+.196*sf,jointZ=az-.069*sf-.196*cf;
    const knee=smooth((.188-Z)/.078),ankle=1.46+.69*lifted;
    let X0=lerp(ax+upper*cf-high*sf,jointX+(F+.335)*cos(ankle)-(Z-.147)*sin(ankle),knee);
    let Z0=lerp(az+upper*sf+high*cf,jointZ+(F+.335)*sin(ankle)+(Z-.147)*cos(ankle),knee);
    const pad=smooth((.11-Z)/.082)*(1-lifted);
    X0=lerp(X0,F+.348,pad);
    Z0=lerp(Z0,Z,pad);
    A=lerp(A,X0,sit*hind);H=lerp(H,Math.max(.003+.026*smooth(Z/.061)*(1-pad),Z0),sit*hind);
    X+=lifted*hind*(X>0?.029:-.029)
   }
   A-=head*.118*scratch;
   if(tail>0)H=lerp(H,.024+.145*(1-l)*(1-l)+.045*(Z-.26),sit*tail);
   X+=scratch*head*(a.yaw>0?.078:-.078);
   H-=(.78*head+.22*front*body)*(itch*.02+scratch*.114)
  }
  if(doze>.001){
   // Tuck the paws, flex the spine around a horizontal arc, fold the tail
   // toward the muzzle. The rib cage still rises on the supporting flank.
   const along=F+.169*leg*(1-2*front),angle=along*4.36;
   const radius=.253+X-.068*head;
   let x0=radius*cos(angle)-.153,a0=radius*sin(angle);
   let h0=Math.max(.005,Z-(dog?.299:.268)*smooth(Z/(dog?.334:.303))-head*(dog?.274:.337)+rib*body);
   h0=lerp(h0,.016+.034*Z,leg*.68);
   a0+=.054*(1-2*front)*leg*(1-r[k+8]);
   if(tail){
    const arc=-1.22-l*1.44;
    a0=lerp(a0,.276*sin(arc),tail);
    x0=lerp(x0,.276*cos(arc)-.144,tail);
    h0=lerp(h0,.144-.091*l+.4*(Z-(dog?.423-.204*l:.435+.564*l)),tail)
   }
   A=lerp(A,a0,doze);H=lerp(H,Math.max(.005,h0),doze);X=lerp(X,x0,doze)
  }
  let sf=sy*A+cy*X;
  v[j]=K*(sf*ct-H*st);v[j+1]=K*(sf*st+H*ct);v[j+2]=K*(cy*A-sy*X);
  // At the bark, map the sole to its actual contact height. A reaching
  // paw retains its lift, while a planted paw slightly overlaps the bark.
  if(!dog&&a.barkGrip&&r[k+8]>0){
   const plane=barkAt(y-u*v[j+1])+1.45;
   const gap=K*(Z+g[1])*u;
   v[j]=lerp(v[j],(plane-x-gap)/u,a.barkGrip*r[k+8])
  }
  v[j+3]=(.79+.0018*n[i+2]-.0013*sy*n[i]+.0007*n[i+1])*(1-.065*rain.wet)
 }
 if(air<.08&&Math.abs(a.pitch)<17) pawContact(m,x,y,u,(a.floor??y)+(a.dy||0));
 drawMesh(m,x,y,u,dog?1.95:1.22,dog?.38:.184)
}

// A common time base for the four mirrored dancers. All transforms use
// Blender axes until the final projection, including the turning pivot.
const dancer=(()=>{
const {abs}=Math;
const names=['Sujan','Rupa','Bina','Suraj'],mod=(a,m=16)=>(a%m+m)%m;
// The gesture passes through each control region without coming to a stop.
// A local cubic spline is sampled under a symmetric 100ms kernel.
const gestures={
// lateral, forward, height, base extension, outward angle, palm roll
up:[.263,.201,.222,159,19,-51],flower:[.294,.214,.114,128,22,-33], raise:[.192,.169,.313,160,-22,-60],
curl:[.117,.321,.102,110,-47,-15], chest:[.107,.331,-.112,83,-49,36],
shade:[.171,.202,.303,148,-38,-27], wave:[.341,.204,.154,150,32,-64],
reach:[.506,.145,.017,106,56,-22], unfurl:[.425,.217,.048,111,47,19],
scoop:[.278,.281,-.263,74,34,47], side:[.445,.162,-.134,71,59,19],
offer:[.189,.339,-.166,89,-12,64], open:[.382,.195,-.038,120,45,-32],
bud:[.146,.326,-.064,98,-34,18], ready:[.227,.287,-.131,120,13,7],
clap:[.05,.31,-.145,132,-4,-8], drop:[.246,.205,-.318,36,13,29],
soft:[.294,.316,-.15,82,26,55], float:[.293,.194,.207,145,6,-45],
};
// The two arms make successive, overlapping circles. The head leads the weight transfer.
const curve=[
 [0,'up','side',28,7,41,3],[.50,'raise','scoop',31,8,42,3],
 [1.05,'curl','offer',17,5,23,5],[1.58,'chest','unfurl',-3,0,-13,6],
 [2.08,'scoop','wave',-23,-6,-33,4],[2.66,'side','up',-34,-9,-46,1],
 [3.17,'soft','raise',-29,-7,-34,3],[3.65,'offer','curl',-3,-2,13,7],
 [4.13,'flower','bud',23,4,41,6],[4.67,'up','offer',39,8,53,2],
 [5.10,'float','soft',37,4,54,2],[5.55,'ready','ready',31,1,52,3],
 [6,'clap','clap',32,1,55,6],[6.5,'ready','ready',38,3,50,2],
 [7,'clap','clap',34,0,52,6],[7.42,'open','soft',27,3,36,2],
 [7.97,'flower','wave',12,-4,11,2],[8.55,'wave','shade',-7,-7,-21,3],
 [9.11,'raise','up',-16,-4,-9,6],[9.62,'shade','circle',-2,-1,14,3],
 [10.10,'curl','bud',11,2,27,3],[10.65,'float','offer',13,4,23,3],
 [11.12,'open','unfurl',19,5,36,2],[11.55,'scoop','reach',16,5,18,5],
 [12.01,'scoop','scoop',6,2,9,11],[12.51,'offer','offer',18,4,40,7],
 [13.02,'wave','unfurl',35,7,51,2],[13.55,'ready','ready',31,3,50,2],
 [14,'clap','clap',32,0,55,6],[14.5,'ready','ready',37,-3,53,2],
 [15,'clap','clap',36,-1,53,6],[15.5,'soft','scoop',28,3,36,3]
].map(([t,a,b,...r])=>[t,...r,...gestures[a],...gestures[b==='circle'?'bud':b]]);
function hermite(t) {
 let x=mod(t),i=0;while(i<curve.length-1&&curve[i+1][0]<=x)i++;
 const a=curve[mod(i-1,curve.length)],p=curve[i],q=curve[mod(i+1,curve.length)],r=curve[mod(i+2,curve.length)];
 const h=mod(q[0]-p[0]),f=(x-p[0])/h,wa=h/mod(q[0]-a[0]),wb=h/mod(r[0]-p[0]);
 return p.slice(1).map((v,k)=>{let j=k+1;return lerp(v,q[j],smooth(f))+f*(1-f)*((1-f)*(q[j]-a[j])*wa-f*(r[j]-v)*wb)});
}
function sample(t,sd=.175) {
 let sum=0,o=new Array(16).fill(0);
 for(let k=-10;k<=10;k++){let wt=Math.exp(-.5*(k/3.5)**2),v=hermite(t+sd*k/3.5);for(let j=0;j<16;j++)o[j]+=v[j]*wt;sum+=wt}
 return o.map(v=>v/sum)
}
const ease=x=>{x=clamp(x,0,1);return x*x*x*(10+x*(-15+6*x))}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],DN=[0,0,-1];
function blendRot(a,b,t) {
 if(t===1)return b;if(t===0)return a;
 const q=prod(b,[a[0],a[3],a[6],a[1],a[4],a[7],a[2],a[5],a[8]]);
 const ang=Math.acos(clamp((q[0]+q[4]+q[8]-1)/2,-1,1));
 if(ang<.0000001)return a;
 const [x,y,z]=unit([q[7]-q[5],q[2]-q[6],q[3]-q[1]]),c=cos(t*ang),s=sin(t*ang),v=1-c;
 return prod([c+x*x*v,x*y*v-z*s,x*z*v+y*s,y*x*v+z*s,c+y*y*v,y*z*v-x*s,z*x*v-y*s,z*y*v+x*s,c+z*z*v],a)
}
const steps=[ [.155,-.058,24],[-.045,-.038,-4],[.086,-.026,8],[-.179,-.056,-21],[.094,-.05,37],[-.061,.042,11],[.158,-.046,31],[-.103,.024,5],[.162,-.037,13],[-.072,-.007,-1],[.142,-.055,18],[-.072,-.007,-1],[.142,-.055,18],[-.083,.057,12],[.147,-.06,38],[-.079,.04,7] ];
function footStep(b,S){
 let k=Math.floor((b-(S<0?1:0))*.5)*2+(S<0?1:0);
 if(S===-1&&b>=9&&b<12.03)return [-.072,-.007,0,-1,0];
 if(S===1&&b>9&&b<10.98){let u=smooth((b-9)/1.98),h=sin(pi*u);return [lerp(.162,.142,u)-.051*h,-.04-.071*h,.133*h,lerp(13,18,u),h]}
 let entry=steps[mod(k)],next=steps[mod(k+2)],u=smooth((b-k-1.03)/.91),h=sin(pi*u);
 let height=[.083,.073,.062,.074,.088,.069,.036,.039,.093,.076,.123,.085,.08,.068,.041,.052][mod(k+2)]
 return [lerp(entry[0],next[0],u),lerp(entry[1],next[1],u)-h*.049,h*height,lerp(entry[2],next[2],u),h]
}
function over(b,l,m,r){return smooth((b-l)/(m-l))*(1-smooth((b-m)/(r-m)))}
const stageX=[-2.04,-.651,.651,2.04];
const spin=b=>smooth((b-9.045)/1.87),wave=b=>smooth((b-8.35)/.85)*(1-smooth((b-10.85)/.83));

return function dancer(id,x,y,u,clock,weight=1){
 const name=names[id],male=id===0||id===3,F=id%2?-1:1,B=male?1:-1;
 const m=get(name,'Festival'+id),j=m.j;
 const b=clock/.48,ph=b*TAU,spinT=spin(b),swirl=wave(b),bl=b%8;
 const body=sample(b+.048,.235),[yaw,lean,,bow]=body,gaze=sample(b+.171,.244)[2];
 const breath=sin(pi*b/4+id*.8),quiet=1-swirl;
 const feet=[footStep(b,-1),footStep(b,1)],support=.5+.5*cos((b-.19)*pi);
 const punch=(.5+.5*cos(ph-.51)),dip=over(b,11.32,12.14,13.02);
 const sideX=lerp(feet[0][0],feet[1][0],.156+.688*support)*F;
 const hip=[lerp(sideX,-.053*F,swirl),-.012+.027*sin(ph/2-.64)*quiet,.814-.036*punch-.035*dip+.012*swirl+.003*breath];
 const turn=yaw*F,tilt=F*(lean*.91+2.65*(support-.5)),fall=bow+1.94*punch-.89*cos(ph/2);
 const spinAngle=F*360*spinT,glide=F*swirl*sin(pi*spinT);
 const lap=bl<6.5?6:7,rel=bl-lap,hit=abs(rel);
 const clapGate=ease((bl-5.04)/.70)*(1-ease((bl-7.19)/.69));
 const rise=rel<=0?.474:.444;
 const dur=clamp((hit-.018)/rise,0,1);
 const shape=1-(1-dur)**2.20*(1+dur*.66);
 const float=1-clapGate;
 const waistYaw=F*sample(b+.159,.22)[0];
 const R={Hips:rot(2+fall*.26,tilt*.22-1.42*F*cos(pi*b),waistYaw*.41),
 Spine02:rot(fall*.56,tilt*.54,lerp(waistYaw,turn,.45)*.63),Spine01:rot(fall*.84,tilt*.84,turn*.85),Spine:rot(fall,tilt,turn),
 neck:rot(fall*.65,tilt*.76,turn*.95),Head:rot(-2.49+fall*.64+1.8*punch+breath,tilt*.71+F*2.8*sin(ph*.5-.24),F*(gaze+1.7*breath)+10*glide)};
 const leading=sample(b+.14,.234);
 for(let s of [-1,1]){
   let S=s*F,idx=S===1?4:10,shrug=leading[idx+2]*24+1.4*sin(ph/2+.48*S);
   R[(s>0?'Left':'Right')+'Shoulder']=rot(fall,tilt-s*shrug*float,turn-s*(3.2+6*clapGate+3.1*sin(ph/2+.3*S)));
 }
 limbPose(m,hip,R);
 const shoulders=mix(j.LeftArm.O,j.RightArm.O,.5),arms=[];
 let tracks=[],armsQA=[];
 for(let s of [-1,1]) {
  const n=s===1?'Left':'Right',S=s*F,fo=feet[S===1?1:0],a=fo[4];
  const pitch=10*a+4*a*sin(ph),rfoot=rot(pitch,0,F*fo[3]);
  const foot=[fo[0]*F,fo[1],.083+fo[2]+.011*a];
  const thigh=j[n+'UpLeg'],shin=j[n+'Leg'];
  const pole=apply(rot(0,0,turn*.41),[s*.23,-1,.03]);

  const knee=ik(thigh.O,foot,len(thigh.delta),len(shin.delta),pole)
  R[n+'UpLeg']=aim(thigh.delta,sub(knee,thigh.O));R[n+'Leg']=aim(shin.delta,sub(foot,knee));R[n+'Foot']=rfoot;R[n+'ToeBase']=rfoot;
  const idx=S===1?4:10;
  const [dx,dy,dz]=sample(b-.032,.206).slice(idx);
  const [P,Y,W]=sample(b-.177,.268).slice(idx+3);
  const arc=ph*.5-.51+.54*S,reach=.5+.5*sin(arc-.4);
  const pos=[s*(dx+.019*cos(arc)-.007*B),-dy-.024*sin(arc)-.012*breath,dz+.028*sin(arc+.26)+.01*breath+B*.013];
  const hp=1-2*smooth((bl-6.1)/.8),clapHeight=-.133+.019*hp+.013*sin(ph-.16)+.028*shape;
  const hand=[s*((id===3?.031819:.03145)+(.166+.013*hp)*shape),-.289+s*(id===3?.000019:.00132)+.048*shape,clapHeight-s*[.00359,.00359,.00359,.00081][id]];
  const w=add(shoulders,apply(rot(0,tilt*float,turn),mix(pos,hand,clapGate)));
  const up=j[n+'Arm'],lo=j[n+'ForeArm'];
  const round=sin(arc+.97),inspire=leading[idx+2];
  const normal=apply(rot(0,0,turn),[s*(.81+.18*round+inspire*.50+.19*clapGate),.22+.14*round,-1.23+.22*cos(arc+.23)]);
  let dif=len(sub(w,up.O))-len(up.delta)-len(lo.delta);
  if(dif>-.006){const offs=mul(unit(sub(w,up.O)),dif+.006);for(let d=0;d<3;d++)w[d]-=offs[d]}
  const elbow=ik(up.O,w,len(up.delta),len(lo.delta),normal);
  R[n+'Arm']=aim(up.delta,sub(elbow,up.O));R[n+'ForeArm']=aim(lo.delta,sub(w,elbow));
  // The forearm supplies the axis. Let the wrist trail the elbow in the sweep,
  // roll along that axis, and ease back to the palm contact pose.
  const flick=ph*.5-.98+S*.55, held=unit(sub(w,elbow));
  const wr=prod(rot(0,0,turn+s*(Y+16*cos(flick-.32))),prod(rot(-P-14*sin(flick),0,0),rot(0,0,s*(W+22*sin(flick+.44)))));
  const axis=apply(wr,DN),sep=Math.acos(clamp(dot(axis,held),-1,1));
  const retain=sep<.0001?1:.71*Math.tanh(sep/.75)/sep;
  const placed=blendRot(wr,prod(aim(axis,held),wr),1-.96*retain);
  const impact=prod(rot(0,0,turn),rot(-130+16*shape,s*(9+shape*4),s*(-17+12*shape)));
  R[n+'Hand']=blendRot(placed,impact,clapGate);

  for(let [bone,parent] of m.b)if(bone.startsWith(n+'Hand')&&/\d$/.test(bone)){
    const dig=+bone.slice(-1),thumb=bone.includes('Thumb'),rank=bone.includes('Pinky')?3:bone.includes('Ring')?2:bone.includes('Middle')?1:0;
    const fan=.5+.5*sin(flick-.14*rank-.16*dig+.35);
    const unfurl=sin(ph*.5-.81-.24*dig-.21*rank+.41*S);
    const curvy=thumb?-13+3.6*unfurl:[-23,-14,-7][dig-1]+(rank-1.4)*2.3+(.65+.48*rank)*4*unfurl-3.8*fan;
    const flex=lerp(curvy,thumb?-15:[-43,-20,-10][dig-1]+shape*7,clapGate);
    const fingers=(thumb?2:1.45-rank)*(dig===1?3.35:0)*(.33+fan*.75)*(1-clapGate);
    R[bone]=prod(R[parent],rot(fingers,s*flex,0))
  }

 }
 limbPose(m,hip,R);
 const spinO=rot(0,0,spinAngle);
 const pivot=[-.072*F,-.007,0],spinP=mul(pivot,swirl);

 const center=add(spinP,apply(spinO,sub(hip,spinP)));
 // Ease into and out of an ordinary standing pose, including after a rain alert.
 if(weight<.999){
   const idle={phase:.136,move:0,yaw:0,seed:id,look:0};
   const active={};for(const [n] of m.b)active[n]=j[n].R;
   human(m.name,idle,x,y,u,lifeAge,false);
   const rest=j.Hips.O;
   for(const [n] of m.b)R[n]=interpolate(j[n].R,prod(spinO,active[n]),weight);
   limbPose(m,mix(rest,center,weight),R);
 }else{
  for(const [n] of m.b)R[n]=prod(spinO,j[n].R);
  limbPose(m,center,R);
 }
 matrices(m,0);skin(m);
 m.resting=false;m.poseOwner=null;
 shadow(x,y,.46*u,.049*u,.52);shoeContact(m,x,y,u);drawMesh(m,x,y,u,2.38,.88)
}
})();
function rider(a,x,y,u){
 const p=a.crank,T=lifeAge,glide=a.coast,wh=a.wheel,carry=false,m=get(a.model,a.key),j=m.j;
 const k=TAU*p,C=cos(k),S=sin(k),rise=2*k-.66;
 const hz=.929+.004*cos(rise),forward=-.186+.006*cos(rise-.7)
 const hip=[-.013*S+.006*sin(T*2),-forward,hz],twist=2.6*cos(k-.10),lean=(carry?25.2:27)+1.05*cos(rise-.51)-2.6*glide,tilt=1.6*sin(k+.56)+.4*sin(T)
 let R={};
 R.Hips=rot(8.5+1.1*cos(rise),2.26*sin(k-.23),-2.94*cos(k+.087))
 R.Spine02=rot(lean*.82,1.2*S,-twist*.5)
 R.Spine01=rot(lean,tilt*.64,twist*.76)
 R.Spine=rot(lean-.44,tilt,twist)
 R.neck=rot(lean*.49,tilt*.6,-3+.63*twist)
 R.Head=rot((carry?8.4:5.1)+.9*cos(rise-.3),.4*sin(k-.62),-6+2.1*sin(k-.54)-10*glide+1.6*cos(T-.48))
 for(let s of [-1,1])R[(s<0?'Right':'Left')+'Shoulder']=rot(lean,tilt+s*1+.98*S,twist)
 limbPose(m,hip,R)
 const state={phase:k,wheel:wh,lean:-.013*S,face: .012*sin(k+.3),legs:[]}
 for(let s of [-1,1]){
  const n=s<0?'Right':'Left',q=k+(s>0?pi:0);
  const ang=4-7.5*sin(q+.1)-3.8*cos(q-1.11)+1.0*cos(2*q)
  const pedal=[s*.123,-.166*sin(q),.294+.166*cos(q)]
  const ra=rot(ang,0,s*1.5)
  const foot=sub(pedal,apply(ra,[0,-.100,-.092]))
  const leg=j[n+'UpLeg'],shin=j[n+'Leg']


  const knee=ik(leg.O,foot,len(leg.delta),len(shin.delta),[s*.058,-1,.05])
  R[n+'UpLeg']=aim(leg.delta,sub(knee,leg.O));R[n+'Leg']=aim(shin.delta,sub(foot,knee))
  R[n+'Foot']=ra;R[n+'ToeBase']=ra
  state.legs.push({s,pedal,ang})
  const sh=j[n+'Arm'].O,ba=j[n+'Arm'].delta,bb=j[n+'ForeArm'].delta
  const grip=[s*.238,-(.368+s*.238*state.face),1.079]
  const wrist=add(grip,[-s*.039,.054,.029])
  const elbow=ik(sh,wrist,len(ba),len(bb),[s*.62,.05,-1])

  R[n+'Arm']=prod(aim(dn,sub(elbow,sh)),aim(ba,dn))
  R[n+'ForeArm']=prod(aim(dn,sub(wrist,elbow)),aim(bb,dn))
  R[n+'Hand']=rot(0,-s*90,-s*55)
  for(let [id,parent] of m.b)if(id.startsWith(n+'Hand')&&/\d$/.test(id)){
    let i=+id.slice(-1),rank=id.includes('Pinky')?3:id.includes('Ring')?2:id.includes('Middle')?1:0;
    let flex=id.includes('Thumb')?6:([0,27,42,22][i]+rank*1.3);
    R[id]=prod(R[parent],rot(0,s*flex,0))
  }
 }
 limbPose(m,hip,R);matrices(m,90*a.f);skin(m);
 m.resting=false;drawMesh(m,x,y,u,2.42,.9);
 return state
}

// A small set of live-rig frames is shared between distant walkers.
function pedestrian(model,pose,step){
 const name='Court-'+model,m=get(model,name),move=+(pose==='walk'),phase=move?step/18:.136;
 const a={phase,move,speed:move*1.37,yaw:move?75:pose==='pause'?137:46,
  nod:!move?5*sin(step*pi/4):0,wave:pose==='talk'?.45*(1+sin(step*pi/4)):0};
 const main=c,g=mistSheet(80,80,true);
 try{
  c=g;human(name,a,40,72,40,step*.41,false);skin(m);drawMesh(m,40,72,40)
 }finally{c=main}
 return g.canvas
}
return {pedestrian,usage:()=>core?.usage(),dancer,rider,objectMetal,human,neighbour,stride,drawMesh,get,waterRig,quadruped}})();

// One cached, soft contact mask, transformed into each local support plane.
function shadow(x,y,w,h,opacity=.64){
 if(opacity<.008||(!demo&&(x+w<cam||x-w>cam+W||y-h+liftView>751)))return;
 if(!shadow.mask){
  const a=shadow.mask=document.createElement('canvas');a.width=a.height=96;
  const ctx=a.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
  g.addColorStop(0,'#210e13');g.addColorStop(.38,'#210f15a8');g.addColorStop(.8,'#25111b24');g.addColorStop(1,'#25111b00');
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
 }
 const alpha=c.globalAlpha;
 if(!demo&&w>=14&&y>535&&night<.9&&rain.cover<.95){
  // A broad daylight penumbra falls to the right of the feet. The short,
  // sharper contact directly under the soles remains visible in rain.
  const strength=(1-StreetLight.coverAt(x,y))*(1-night)*(1-rain.cover);
  c.globalAlpha=alpha*.41*opacity*strength;
  c.drawImage(shadow.mask,x-.76*w,y-1.5*h,3.4*w,4.1*h)
 }
 c.globalAlpha=alpha*opacity*(demo?1:1-.13*rain.cover);
 c.drawImage(shadow.mask,x-w,y-h,2*w,2*h);c.globalAlpha=alpha
}

function sprite(id,x,y,w,f=1,b=.39,alpha=1,reflect=true){
 if(!demo&&reflect&&(x>cam+W+w||x<cam-w))return;
 if(!images[id])throw new Error('Missing motion frame '+id);let im=images[id],h=w*im.height/im.width;
 c.save();c.translate(x,y);c.scale(f,1);c.globalAlpha=alpha;
 if(reflect){

  shadow(0,.5,w*.26,w*.044,.65*alpha);
 }
 c.drawImage(im,-w/2,-h*(.5+b),w,h);c.restore();
}
function mark(x,y,name='',focus=false){
 c.save();c.translate(x,y-3*sin(t*3+x));c.shadowColor='#542115';c.shadowBlur=6;
 if(name){
  c.font='600 18px system-ui';let w=c.measureText(name).width+34;
  c.fillStyle='#171929fa';c.strokeStyle='#f6ce89';c.lineWidth=1.5;
  c.beginPath();c.roundRect(-w/2,-53,w,34,5);c.fill();c.stroke();
  c.fillStyle='#fff4ce';c.textAlign='center';c.fillText(name,0,-30);
 }
 c.rotate(pi/4);let d=focus?9:7;
 c.fillStyle=focus?'#ac4623':'#19202a';c.lineWidth=2;c.strokeStyle=focus?'#fffab7':'#f4c369';c.fillRect(-d,-d,2*d,2*d);c.strokeRect(-d,-d,2*d,2*d);c.fillStyle='#ffe6a2';c.fillRect(-2.7,-2.7,5.4,5.4);c.restore();
}
function ring(x,y,w,a){
 c.save();c.lineWidth=1.8;c.strokeStyle='rgba(255,223,140,'+a+')';c.beginPath();c.ellipse(x,y,w,w*.22,0,0,pi*2);c.stroke();c.restore()
}

function person(i,x,y,w,f=1,phase=null,alpha=1){
 let len=[5,6,12,13,18].includes(i)?20:10;
 let idx=phase===null?Math.floor(t*(i===12?14:i===18?7:len/(2.3+i%3*.4))+i*2)%len:Math.floor((phase%1)*24);
 sprite('n'+i+'_'+idx,x,y,w,f,.406,alpha);
}
function animal(id,x,y,w,f=1,rate=1,flying=false){
 if(x<cam-w||x>cam+W+w||y+liftView<-padY-w||y+liftView>755+w)return;
 const j=Math.round(5+5*sin(t*rate+x*.051));
 if(flying&&!demo){
  birdLayer(x-w,y-w,2*w,2*w,()=>{
   sprite(id+(j||''),x,y,w,f,0,.86,false);
   StreetLight.feather(x-w,y-w,2*w,2*w,true)
  })
 }else sprite(id+(j||''),x,y,w,f,flying?0:.385,c.globalAlpha*(flying?.86:1),!flying);
}
const ca7=Math.cos(7*Math.PI/180),sa7=Math.sin(7*Math.PI/180);
const spoutX=.542,spoutZ=.803,spoutV=.046,g0=9.81,hitTime=h=>(Math.sqrt(.56**2+2*g0*(spoutZ-h))-.56)/g0;
const departure=7.28,pivotTime=8.70,returnTime=departure+pivotTime,interval=30.6;
let demo='',demoT=0;
function carrier(i,clock){
 let z=clock-departure,home=z>=pivotTime,Gita=i===8,mode=home?'home':z<0?'out':'act';
 let pace=Gita?1.38:1.445,len=Gita?.88:.85,turn=0,idx=0,x;
 if(z<0){
  let p=clock/1.04;
  x=1.115*(p-7-.085);idx=loopIndex(p*36+.5,36)
 }else if(!home){
  x=-.085*1.115*(1-smooth(z/.36))-.085*len*smooth((z-8.31)/.39);
  idx=Math.round(z*20)
 }else{
  let p=(z-pivotTime)/pace;
  x=-len*(p+.085);idx=loopIndex(p*40+.5,40)
 }
 let tag='draw'+i+mode+'_',[frame,rx,depth,top]=paths[tag][idx],mouth=x+rx;
 const hz=top*ca7+depth*sa7;
 let inStream=mode==='act'&&top<spoutZ&&Math.abs(mouth-(spoutX-spoutV*hitTime(top)))<(Gita?.065:.056)&&Math.abs(depth)<.04;
 return {i,clock,z,key:tag+frame,x,top,hz,mouth,inStream,mode,load:smooth((z-1.69)/3.11),pace}
}
function spring(x,y,u,state,sec){
 const hit=state.inStream,z=hit?state.top:(.041),len=hitTime(z),wx=hit?state.mouth:spoutX-spoutV*len,wy=hit?state.hz:z*ca7;
 c.save();c.translate(x,y);c.scale(u,u);
 function arc(q,offset,wiggle){
  let time=q*len,drift=(.0009+.002*q)*sin(52*(sec-time)+wiggle*1.2);
  return [lerp(spoutX,wx,q)+offset*(1-.33*q)+drift,-lerp(ca7*spoutZ,wy,.21*q+.79*q*q)]
 }
 function strand(color,width,offset,p0,p1,v){
  c.beginPath();c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;
  for(let i=0;i<15;i++){let p=arc(lerp(p0,p1,i/14),offset,v);if(!i)c.moveTo(...p);else c.lineTo(...p)}c.stroke()
 }
 if(!hit){
  for(let j=0;j<4;j++){
   let age=(sec*1.43+j*.25)%1;
   c.beginPath();c.ellipse(wx,-wy+(0),.022+.185*age,.005+.024*age,0,0,2*pi);
   c.strokeStyle='rgba(165,232,228,'+(.72*(1-age))+')';c.lineWidth=.005;c.stroke()
  }
 }
 strand('#495a6887',.046,.002,0,1,0);strand('#b0c5ccc4',.037,0,0,1,1);
 strand('#e9ffffcb',.008,-.017,.01,1,1);strand('#b6e5eee5',.006,.016,.02,.99,2);
 for(let i=0;i<17;i++){
  let h=(sec*(1+.038*sin(i))+.1227*i)/len%1;
  strand(i%2?'#faffffe3':'#effdffa8',.0024+.003*(i%4)/3,.02*sin(i*13.5),h,Math.min(1,h+.046+.121*h),i)
 }
 if(hit){
  c.beginPath();c.ellipse(state.mouth,-state.hz+.003,.046*sat(state.load*2),.007*state.load,0,0,2*pi);c.fillStyle='#87ccd9c0';c.fill()
 }
 // Drops follow ballistic paths. The lip confines most of their spray.
 for(let j=0;j<(hit?13:28);j++){
  let age=(sec+j*.15453)%(.25+.079*cos(j*.91)),speed=(hit?.49:1.01)*(.74+.5*sin(j*7.91)),pos=(hit?.4:.87)*sin(4.12*j)*age;
  let rise=speed*age-4.905*age*age;
  if(rise<-.012)continue;
  dot(wx+pos,-wy-rise,.0019+.0048*(.5+.5*cos(j)),j%4?'#e8ffffec':'#8de0e1bf')
 }
 c.restore()
}

function catchment(x,y,u){
 let cx=x+.47*u,cy=y-.184*u;
 c.save();c.translate(cx,cy);c.scale(u,u);
 shadow(.046,.085,.56,.068,.64);
 let slab=c.createLinearGradient(0,-.011,0,.108);
 slab.addColorStop(0,'#a7957e');slab.addColorStop(.06,'#665448');slab.addColorStop(.66,'#423c37');slab.addColorStop(.81,'#735f51');slab.addColorStop(1,'#322a28');
 c.fillStyle=slab;c.beginPath();c.moveTo(-.267,.047);c.lineTo(.353,.047);c.lineTo(.433,-.03);c.lineTo(.433,.043);c.lineTo(.353,.114);c.lineTo(-.267,.114);c.fill();
 c.fillStyle='#837c6c';c.beginPath();c.moveTo(-.267,.046);c.lineTo(.353,.046);c.lineTo(.433,-.03);c.lineTo(-.207,-.03);c.fill();
 c.fillStyle='#243337';c.beginPath();c.ellipse(.049,.002,.284,.038,0,0,2*pi);c.fill();
 c.strokeStyle='#c8b595';c.lineWidth=.004;c.stroke();
 let water=c.createRadialGradient(0,0,.01,0,0,.261);
 water.addColorStop(0,'#7f9a92');water.addColorStop(1,'#263635');
 c.fillStyle=water;c.beginPath();c.ellipse(.049,.009,.266,.027,0,0,2*pi);c.fill();
 let clock=demo?demoT:t;
 for(let j=0;j<12;j++){let x=.049+.212*sin(j*17.7+clock*.45),z=.008+.015*cos(clock*5.6+j);line(x,z,x+.028,z+.001,'#ffeac269',.0021)}

 for(let i=0;i<72;i++)dot(-.26+.60*((i*1.379)%1),.052+.049*((i*1.761)%1),.001+.002*(i%4)/3,i%2?'#cebea344':'#231c1f66');
 c.restore()
}
function drawWell(x,y,u,s,sec,bg=false){
 shadow(x+s.x*u,y,.32*u,.041*u,.57);
 Motion.waterRig(s,x+s.x*u,y,u,sec,bg?0:wellLook);
 spring(x,y,u,s,sec)
}
let wellLook=0;
// A continuous tread below the retaining wall. Project the lower strip of the
// stone floor, not the brick painted on the front of the old overlay.
const hiti={x:501,y:536,u:54};
function village(){
 const {x,y,u}=hiti;
 if(cam>x+205)return;
 const sec=play.wellAge%interval,i=Math.floor(play.wellAge/interval)%2?16:8;
 drawWell(x,y,u,play.wellEmpty?{inStream:false}:carrier(i,sec),t)
}
function detail(kind){
 demo=kind;demoT=(kind==='run'||kind==='dance'||kind==='portrait')?0:1.98;clearInput();
 $('player').classList.toggle('study',!!demo);
 $('studyBar').hidden=!demo;$('scene').hidden=!demo;
 if(demo)for(let n of ['gita','sita','run','portrait','dance'])$(n).classList.toggle('selected',demo===n);
}
function studyView(){
 if(demo==='dance')return danceView();
 if(demo==='portrait'){
  c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
  const gradient=c.createRadialGradient(738,356,40,650,355,770);
  gradient.addColorStop(0,'#977963');gradient.addColorStop(.68,'#4f3d35');gradient.addColorStop(1,'#1a171d');
  c.fillStyle=gradient;c.fillRect(0,0,1280,720);
  c.fillStyle='#170f1270';c.fillRect(547,0,2,720);
  shadow(276,653,114,12,.69);
  const q=demoT/9,angle=22+360*q-22*sin(TAU2*q);
  Motion.human('Nayan',{phase:.136,yaw:angle,look:2*sin(2*demoT),nod:1.3*sin(demoT*1.6)},276,653,340,demoT);
  assign('stage','Nayan   /   Daura suruwal');return
 }
 let running=demo==='run',s=carrier(demo==='gita'?8:16,1.98+(demoT-1.98)%23.65);
 let u=running?261:288,center=running?-.78:clamp(s.x*.82+.27,-1.35,.17);
 let xx=640-u*center,yy=638;
 c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
 court(xx,yy,u,false);
 let state='';
 if(!running){
  drawWell(xx,yy,u,s,demoT,true);
  state=s.z<.36?'To the hiti':s.z<1.64?'Lowering the pot':s.z<4.84?'Filling with water':s.z<7.09?'Lifting the full pot':s.x< -3.75?'Home':'Carrying water home';
 }else{
  spring(xx,yy,u,{inStream:false},demoT);
  const cycle=demoT%6.6,stage=Math.floor(cycle/2.2),q=cycle%2.2;
  const burst=q-1,airborne=stage===2,press=stage===1?smooth(burst/.033)*(1-smooth((burst-.14)/.114)):0;
  const j=airborne?sat((q-.52)/1.08):0;
  let extra=airborne?4*j*(1-j):0;
  const scale=airborne?184:stage===1?226:249,runPx=airborne?777:stage===1?850:1050;
  const bp=sat(burst/.155);
  const advance=stage===1?(scale*.155*(780*(bp-.5)-182*sin(TAU2*bp)/TAU2)/size()-runPx*.155*(bp-.5)):0;
  const xx0=640+runPx*(q-1.0775)+advance,height=extra*222;
  shadow(xx0,yy,.49*scale,.049*scale,.67-.37*extra);
  let phase=((q*runPx+advance+110)/scale/Motion.stride(5.14))%1;
  if(stage===1)phase=burst<0?(.73+burst*runPx/scale/2.67+3)%1:burst<.155?.73+.27*bp:((burst-.155)*runPx/scale/2.67)%1;
  Motion.human('Nayan',{phase,dashAge:stage===1?burst:5,move:1,run:1,speed:5.14,yaw:78,runJump:true,launch:sat(j*5),swing:1,
    dashT:sat(burst/.155),dashPose:press,cloth:press,airPose:smooth(extra/.34),
    fall:airborne&&extra>0?940*(2*j-1):0,arrive:smooth((j-.84)/.16),
    bend:airborne?.69*(windowed(q,.39,.5,.11)+windowed(q,1.58,1.72,.16)):0},xx0,yy-height,scale,demoT);
  state='Nayan   /   '+['Sprint','Dash','Running jump'][stage];
 }
 assign('stage',state);
 let haze=c.createLinearGradient(0,0,0,720);haze.addColorStop(0,'#13101a7c');haze.addColorStop(.19,'#13101a00');haze.addColorStop(.9,'#13101a00');haze.addColorStop(1,'#13101a62');
 c.fillStyle=haze;c.fillRect(0,0,1280,720)
}

$('visits').onclick=()=>detail('gita');
for(let n of ['sita','gita','run','portrait','dance'])$(n).onclick=()=>detail(n);
$('exitScene').onclick=()=>detail('');
$('speed').onclick=$('pace').onclick=toggleRate;
const loopIndex=(n,len)=>(Math.floor(n)%len+len)%len;
function body(tag,i,x,y,u,f=1,alpha=1){
 sprite(tag+i,x,y,2.36*u,f,.364,alpha);
 let hand=bindings[tag]?.[i]||[0,0];return [x+u*hand[0]*f,y-u*(.858+hand[1])]
}
function still(i,x,y,u,f=1){
 if(x<cam-2*u||x>cam+W+2*u)return;
 let tag=i===12?'forge12_':'idle'+i+'_';
 let n=bindings[tag].length,j=i===12?loopIndex(15*t,60):loopIndex(t*n/(3.1+i%4*.41)+i*11,n);
 body(tag,j,x,y,u,f);
 if(i===12){
  let a=t*15%60;
  for(let strike of [16,26,39]){
   let dt=a-strike;if(dt<0||dt>3.6)continue;
   for(let l=0;l<6;l++)dot(x+u*(.5+sin(l*9)*dt*.107),y-u*(.852+dt*.12*(.6+cos(l*4))-.035*dt*dt),1.5-dt*.33,'#ffd176')
  }
 }
}
function dot(x,y,r,col){c.beginPath();c.arc(x,y,r,0,pi*2);c.fillStyle=col;c.fill()}
function line(x,y,xx,yy,col,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function string(x,y,x2,y2,sag,col){
 c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+x2)*.5,(y+y2)*.5+sag,x2,y2);c.lineWidth=1.12;c.strokeStyle=col;c.stroke();
}
function flying(x,y,reel=0){
 let gust=sin(t*.81)+.28*sin(2.4*t),pull=sin(t*2.02),ang=1.16+.164*gust-.042*pull;
 let l=(402+14*sin(t*.47)+6*pull)*(1-reel),kx=x+l*cos(ang)+reel*4,ky=y-l*sin(ang)-reel*4;
 if(reel<.98)string(x,y,kx,ky,(7-5*pull)*(1-reel),'#482913cc');
 c.save();c.translate(kx,ky);c.rotate(lerp(.54+.26*cos(t*.8)+.18*sin(t*3.26),-.28,reel));c.scale(1-.43*reel,1-.43*reel);
 let px=0,py=17;
 for(let j=1;j<=28-23*reel;j++){
  let xx=.46*j+(.7*j)*sin(4.05*t-.37*j),yy=17+j*2.6;
  line(px,py,xx,yy,'#813618',1.1);
  if(j%6===0){line(xx-5,yy-2,xx+4,yy+3,'#b82810',3);line(xx-3,yy+2,xx+4,yy-3,'#ffce58',2)}
  px=xx;py=yy
 }
 sprite('paper-kite',0,0,81,1,0,1-.61*night-.16*rain.cover,false);c.restore()
}
const TAU2=2*Math.PI;
// The children hold the next throw when a pedestrian enters their lane.
// Complete a volley or a marble flick before waiting for a clear path.
function crossingPlay(v){
 const l=v.kids[0].x-12,r=v.kids[1].x+12;
 const crosses=(x,y,s)=>x>l&&x<r&&Math.abs(y-626)<49&&Math.abs(s)>19;
 return crosses(hero.x,hero.y,hero.vx)||people.some(a=>!a.hidden&&crosses(a.x,a.y+a.dy,a.v))||
        crosses(hunt.dog,hunt.canine.floor,hunt.dv)
}
function setGame(v,id){
 v.game=id;v.elapsed=v.gameWeight=v.turn=v.slice=v.pause=v.holdTo=0;v.clock=0;v.origin=v.last=null;v.heldPlay=false;
 for(const a of v.kids){a.playKick=a.marbles=a.low=a.bend=a.flick=a.nod=a.airPose=a.leap=0;a.playHand=null}
}
function gameStep(v,dt){
 const kicking=v.game==='Chungi',dur=kicking?10.2:13.8;
 const stride=kicking?.75:2.42;
 const elapsed=v.elapsed,beat=Math.max(0,elapsed-1.6)%stride;
 if(!rain.alert&&night<.38&&crossingPlay(v))v.holdTo=t+.23;
 if(rain.alert||night>.38)v.holdTo=0;
 v.heldPlay=t<v.holdTo&&elapsed>1.6&&elapsed<dur-1.6&&(kicking?beat<.022:beat<.43);
 damp(v,'pause',v.heldPlay?1:0,16,dt);
 if(!v.heldPlay&&(!kicking||v.pause<.18))v.elapsed+=dt;
 const a=v.elapsed,approach=smooth(a/1.31)*(1-smooth((a-dur+1.31)/1.31));
 const stand=windowed(a,1.1,dur-1.68,.52),time=Math.max(0,a-1.6);
 const turn=Math.floor(time/stride),phase=time/stride-turn;
 v.turn=turn;v.slice=phase;v.gameWeight=stand;
 for(let i=0;i<2;i++){
  const b=v.kids[i],dx=kicking?41:91;
  const target=b.home+b.f*dx*approach;
  stepKid(b,target,dt,b.f);
  const foot=(Math.floor(turn/2)%2===i?1-smooth(phase/.34):0)+
    (Math.floor((turn+1)/2)%2===i?smooth((phase-.68)/.32):0);
  b.playKick=kicking?stand*foot*(1-v.pause):0;
  b.marbles=kicking?0:stand;
  b.flick=turn%2===i?windowed(phase,.35,.53,.18)*b.marbles:0;
  b.nod=stand*(kicking?9+16*foot-18*sin(pi*phase):22);
  b.bend=.19*b.playKick+.79*b.marbles;b.low=.78*b.marbles;
  b.playHand=null;b.leap=b.airPose=0
 }
 if(a>dur)setGame(v,kicking?'Guccha':'Bhakundo')
}
function playProps(v){
 const [a,b]=v.kids,high=Math.max(a.y+a.dy,b.y+b.dy);
 if(!(v.gameWeight>=.01))return;
 const q=v.slice,n=v.turn;
 if(v.game==='Chungi'){
  // A pair of instep taps, then a longer pass across the courtyard.
  const toe=i=>{
   const p=v.kids[Math.floor(i/2)%2];
   return [p.x+p.dx+p.f*21,p.y+p.dy-18+14*v.pause]
  };
  const [x0,y0]=toe(n),[x1,y1]=toe(n+1),cross=n%2;
  const x=lerp(x0,x1,q)+(cross?0:4*sin(pi*q)),y=lerp(y0,y1,q)-4*q*(1-q)*(cross?76:47);
  layer(high+1,x,30,'Chungi',()=>{
   shadow(x,high,5,1.3,.42);
   flat(x-10,y-10,20,20,()=>{
    c.save();c.globalAlpha=v.gameWeight;c.translate(x,y);c.rotate(q*TAU2);
    // Bent strips of inner tube, cinched at a narrow centre.
    c.scale(.731,.65+.071*cos(q*12));c.lineCap='round';
    for(let j=0;j<10;j++){
     const h=4.5+1.25*sin(j*7.51),r=1.42+.44*cos(j*1.521);
     c.rotate(2.416);
     c.beginPath();c.moveTo(-.34,.64);c.bezierCurveTo(-r,-h*.7,-r*1.52,-h,.46,-h);
     c.bezierCurveTo(1.39*r,-h*.91,r*.58,-h*.4,.28,0);
     c.strokeStyle=j%3?'#121319':'#27282c';c.lineWidth=1.35;c.stroke();
     c.strokeStyle=j%2?'#a4a4a7':'#69717a';c.lineWidth=.49;c.beginPath();
     c.moveTo(-r,-h*.71);c.quadraticCurveTo(-r,-h*1.07,.4,-h);c.stroke()
    }
    line(-1,-1.1,1.3,.7,'#09090b',2);line(-1,-1.52,1.45,.3,'#82807b',.59);
    c.restore()
   })
  })
 }else{
  const x=(a.x+b.x)/2,y=(a.y+a.dy+b.y+b.dy)/2-1,f=n%2?-1:1;
  layer(high+.4,x,64,'Guccha',()=>{
   flat(x-62,y-22,124,42,()=>{
    c.save();c.globalAlpha=v.gameWeight;
    const glass=(u,h,color)=>{
     shadow(u+1,h+2,3,1.23,.85);dot(u,h,2.72,'#261f27');dot(u,h-.4,2.22,color);dot(u-.72,h-1.4,.81,'#f6f4df')
    };
    const hit=smooth((q-.445)/.142),escape=smooth((q-.573)/.263);
    for(let j=0;j<4;j++)glass(x-10+j*6.4,y+(j%2?2:-3),['#3f8b83','#b67635','#406689','#9b3e2d'][j]);
    glass(x+f*(4+26*escape),y-escape*6,'#5bafa2');
    glass(x+f*(-23+25*hit),y,'#b73d35');
    c.restore()
   })
  })
 }
}

function newPlay(){
 const kid=(x,f,name,seed,u)=>({x,home:x,f,name,seed,u,yaw:64*f,move:0,run:0,phase:0,speed:0});
 return {game:"Bhakundo",elapsed:0,clock:0,pass:0,owner:0,nextMiss:3,kids:[kid(629,1,'CatchWest',4,42),kid(892,-1,'CatchEast',7,45)],
   reel:0,kite:kid(393,1,'KiteHome',6,44),wellAge:wellStart,wellEmpty:false,wellWait:0,trip:0,walkers:[],nextLamp:0,batTime:0,flight:null}
}
function stepKid(a,x,dt,f){
 let dx=Math.abs(x-a.x);a.x=x;a.speed=dx/(dt*a.u);
 a.phase=(a.phase+dx/(a.u*Motion.stride(a.speed,true)))%1;
 damp(a,'move',smooth(a.speed/.94),19,dt);damp(a,'run',smooth((a.speed-1.31)/1.96),15,dt);
 damp(a,'yaw',f*68,10,dt)
}
function childStep(dt){
 const v=play;
 waterVisit(v,dt);

 const inside=night>.38||rain.alert;
 if(inside&&v.returnKite){v.returnKite=false;v.reel=Math.min(4.39,v.reel)}
 if(inside||v.reel>0&&!v.returnKite)v.reel+=dt;
 if(!rain.alert&&night<.27&&v.kite.x<=WEST_EXIT)v.returnKite=true;
 if(v.returnKite){
  if(v.kite.x<393)stepKid(v.kite,Math.min(393,v.kite.x+76*dt),dt,1);
  else {stepKid(v.kite,393,dt,1);v.reel=Math.max(0,Math.min(4.39,v.reel)-dt);if(!v.reel)v.returnKite=false}
 }

 if(v.exit>12.5&&night<.29&&!rain.alert){v.entering=true;setGame(v,'Bhakundo');v.clock=0;v.origin=null;v.last=null;delete v.exitOwner;delete v.exit}
 if(v.entering){
  for(const a of v.kids)stepKid(a,Math.min(a.home,a.x+155*dt),dt,a.x<a.home?1:a.f);
  if(v.kids[1].x>=v.kids[1].home)v.entering=false;
  nightStep(dt);return
 }
 if(!v.returnKite&&v.reel>4.43&&v.reel<=5.24)v.kite.yaw=64-132*smooth((v.reel-4.43)/.81);
 if(!v.returnKite&&v.reel>5.24&&v.kite.x>WEST_EXIT){
  let a=v.kite;stepKid(a,a.x-(rain.alert?143:77)*dt*smooth((v.reel-5.24)/.54),dt,-1)
 }
 if(v.exit===undefined&&(night>.46||rain.alert)&&(v.clock<.18||v.clock>=(v.pass===v.nextMiss?3.95:2.28))){
  v.exit=0;v.leftGame=v.game;
  for(let a of v.kids){a.depart=a.x;a.playKick=a.marbles=a.flick=0}
 }
 if(v.exit!==undefined){
  v.exit+=dt;
  for(let i=0;i<2;i++){
   const a=v.kids[i],s=v.exit-i*.42;
   if(s>0&&a.x>WEST_EXIT)stepKid(a,a.x-dt*191*smooth(s/.48),dt,-1)
  }
 }else if(v.game!=='Bhakundo'){
  gameStep(v,dt)
 }else{
  const safe=v.clock<.24||v.clock>(v.pass===v.nextMiss?3.91:2.16);
  if(!inside&&crossingPlay(v))v.holdTo=t+.23;
  v.heldPlay=!inside&&safe&&t<v.holdTo;
  if(v.heldPlay){nightStep(dt);return}
  // A low toss rolls past the receiver occasionally. Chase, scoop, return.
  v.clock+=dt;
  const a=v.kids[1-v.owner],s=v.clock,miss=v.pass===v.nextMiss;
  const turn=miss?smooth((s-1.4)/.37)-smooth((s-2.76)/.42):0;
  const run=miss?smooth((s-1.7)/.96)-smooth((s-2.96)/1.0):0;
  stepKid(a,a.home-93*a.f*run,dt,a.f*(1-2*turn));
  if(!miss&&s>=1.65&&s-dt<1.65&&Math.abs(hero.x-a.x)<408&&liftView<198)sound.event('catch',v.pass);
  if(s>=(miss?4.33:2.69)){
   v.clock=0;v.owner=1-v.owner;v.pass++;v.origin=null;
   if(miss)v.nextMiss+=3+Math.floor(3*Math.random());
   if(v.pass%3===0&&!inside)setGame(v,'Chungi')
  }
 }
 nightStep(dt)
}
function catchChild(a,i,s,miss){
 const pass=i===play.owner,leave=play.exit===undefined?0:smooth((play.exit-.42*i)/.4);
 const catchUp=pass||miss?0:smooth((s-1.26)/.39)*(1-smooth((s-1.72)/.45));
 const jump=pass||miss?0:sat((s-1.37)/.52);
 a.leap=4*jump*(1-jump)*(1-leave);
 const dip=miss&&!pass?smooth((s-2.3)/.38)*(1-smooth((s-2.77)/.47)):0;
 const wind=pass?smooth(s/.33)*(1-smooth((s-.33)/.26)):0;
 const release=pass?smooth((s-.32)/.28)*(1-smooth((s-.68)/.39)):0;
 const clap=pass?smooth((s-1.32)/.26)*(1-smooth((s-2.31)/.33)):0;
 const take=!pass&&!miss?smooth((s-.98)/.54):0;
 const ready=!pass?smooth((s-(miss?2.37:1.51))/.21):0;
 const arms=(pass?1-smooth((s-.77)/.42):Math.max(take,ready))+clap;
 const tuck=leave*(i===(s<1.11?play.owner:1-play.owner)?1:0);
 const hold=(1-leave)*sat(arms+dip)+tuck*.93;
 a.low=.91*dip*(1-leave);
 a.bend=(.44*wind+.46*(1-a.leap)*catchUp+.31*(1-Math.abs(2*sat((s-1.78)/.28)-1))*(pass?0:1)+.15*clap*(1+sin(15*s)))*(1-leave);
 a.airPose=.38*a.leap;
 a.nod=(-19*Math.sin(pi*sat((s-.53)/1.23))+16*dip-11*clap+clap*6*sin(28*s))*(1-leave);
 a.playHand={w:hold,gap:.085+.072*catchUp+clap*(.15*sin(9.8*(s-1.55))**2-.031),
  forward:.303+.142*(catchUp+release)+.115*dip-.04*wind,
  z:1.015+.048*sin(t*4+i)-.21*wind+.26*release+.323*catchUp-.795*dip+.164*clap,
  angle:70+39*(release+catchUp)+65*clap-52*dip,grip:.8-.58*(catchUp+clap+release)};
 if(play.game!=='Bhakundo'){
  a.playHand=null;a.airPose=a.leap=0;
  const w=play.exit===undefined?play.gameWeight:0;
  a.bend=.19*a.playKick+.79*a.marbles;a.low=.78*a.marbles;
  a.nod=w*(play.game==='Guccha'?22:6+19*a.playKick-20*sin(pi*play.slice))
 }
 let y=a.y+(a.dy||0)-17*a.leap;
 if(a.x<cam-75||a.x>cam+W+75)return [a.x+a.f*17,y-45];
 if(!a.skin){
  Motion.get('Nima',a.name);
  a.skin=true
 }
 shadow(a.x+(a.dx||0),y+17*a.leap,19-4*a.leap,2.6,.56-.27*a.leap);
 const [l,r]=Motion.human(a.name,a,a.x+(a.dx||0),y,a.u,t);
 return [(l[0]+r[0])*.5,(l[1]+r[1])*.5-2]
}
function clothBall(x,y){
 shadow(x,628,7,1.5,.34);flat(x-8,y-8,16,16,()=>paintBall(x,y))}
function paintBall(x,y){
 c.save();c.translate(x,y);c.rotate(7*t);
 const grad=c.createRadialGradient(-1,-2,.3,0,0,5.3);
 grad.addColorStop(0,'#e7c19a');grad.addColorStop(.55,'#ac6e48');grad.addColorStop(1,'#522f24');
 dot(0,0,4.94,grad);c.beginPath();c.arc(0,0,4.96,0,TAU2);c.clip();
 for(let j=0;j<4;j++){
  c.rotate(1.91);c.beginPath();c.moveTo(-5,-.8);c.quadraticCurveTo(0,2.7,5,-.4);
  c.lineWidth=j===0?1.81:.77;c.strokeStyle=['#87352b','#e2c7a1','#b59a71','#503225'][j];c.stroke()
 }
 c.restore()
}
function children(){
 const v=play,s=v.clock,miss=v.pass===v.nextMiss;
 if(cam<895&&v.kite.x>WEST_EXIT){
  const a=v.kite;a.reeling={tuck:smooth((v.reel-3.64)/1.18)};
  a.nod=-23*(1-a.reeling.tuck);
  Motion.get('Nima',a.name);
  const y=(a.y||579)+(a.dy||0);layer(y,a.x,322,'kite',()=>{
  shadow(a.x+(a.dx||0),y,16,2.5,.48);
  const p=Motion.human(a.name,a,a.x+(a.dx||0),y,a.u,t)[1];
  flying(...p,smooth(v.reel/4.78))})
 }
 if(liftView>357||cam>1100||v.exit>12.5)return;
 const hands=v.kids.map(a=>[a.x+a.f*17,578]);
 v.kids.forEach((a,i)=>layer((a.y||625)+(a.dy||0),a.x,68,a.name,()=>{hands[i]=catchChild(a,i,s,miss)}));
 if(v.game!=='Bhakundo'){if(v.exit===undefined)playProps(v);return}
 layer(Math.max(...v.kids.map(a=>(a.y||625)+(a.dy||0)))+.9,780,470,'ball',()=>{
 const from=hands[v.owner],to=hands[1-v.owner],b=v.kids[1-v.owner];
 if(v.exit!==undefined){
  // Gather the ball without teleporting it during an interrupted throw.
  const k=v.exitOwner??=s<1.11?v.owner:1-v.owner;
  if(!v.last)v.last=hands[k];
  const f=smooth(v.exit/.29);
  clothBall(lerp(v.last[0],hands[k][0],f),lerp(v.last[1],hands[k][1],f));return
 }
 let x=from[0],y=from[1];
 if(s<.59)v.origin=from;
 else{
  const p=sat((s-.59)/(miss?1.34:1.06)),origin=v.origin??[v.kids[v.owner].x+v.kids[v.owner].f*23,570];
  const f=smooth((p-.76)/.24),roll=miss?smooth((s-1.93)/.65):0;
  const endX=miss?b.home-b.f*(75+29*roll):lerp(b.home+20*b.f,to[0],f);
  const endY=miss?622:lerp(548,to[1],f);
  x=lerp(origin[0],endX,p);y=lerp(origin[1],endY,p)-4*(miss?92:112)*p*(1-p);
  if(miss){let u=smooth((s-2.59)/.21);x=lerp(x,to[0],u);y=lerp(y,to[1],u)}
 }
 v.last=[x,y];clothBall(x,y)})
}
function nightStep(dt){townStep(dt)}
function proximity(x,l,r,approach){
 return smooth((x-l+approach)/approach)*smooth((r+approach-x)/approach)
}
// On the western footway one pedestrian has right of way through the throat of
// the lane. The eastern pair enter from beyond the far edge of the painting.
const alleyX=X(1042);
let chorus=[],procession=0;
const performanceClock={elapsed:0,waiting:0,playing:false,fade:1};
function danceStep(dt){
 const run=performanceClock,depart=night>.42||rain.alert;
 const inView=cam<=2216&&cam+W>=2455&&liftView<115;
 run.seen=inView&&!depart&&!procession?Math.min(3,run.seen+dt):0;
 if(run.playing){
  run.elapsed+=dt;
  if(depart||run.fade<1)run.fade=Math.max(0,run.fade-dt*3);
  if(run.elapsed>=7.68||!run.fade){
   for(const a of chorus)a.lastDance=lifeAge;
   run.playing=false;
   // Interrupted dances can resume sooner. Completed dances have a real
   // intermission, including the time the player spends away from the gate.
   run.waiting=run.fade<1?3+Math.random()*4:32+Math.random()*32;run.seen=0;
   run.breakLength=run.waiting;
   // Split into pairs, visit the falcha and east house, then return before
   // the downbeat. Stagger arrivals so the middle of the street stays open.
   for(const [i,a] of chorus.entries()){
    a.excursion=[-413,-314,182,262][i]+26*sin(run.shows*3+i);
    a.pause=1.1+Math.random()*2.7
   }
  }
 }
 if(!run.playing){
  procession=clamp(procession+(depart?rain.alert?1.46:1:-1)*dt,0,8.8);
  if(!depart&&!procession){
   if(run.shows||inView)run.waiting=Math.max(0,run.waiting-dt);
   if(run.waiting<=0&&run.seen>=1.1){
    run.elapsed=0;run.playing=true;run.fade=1;run.shows++;run.breakLength=0
   }
  }
 }
 for(let i=0;i<4;i++){
  const a=chorus[i],w=procession;
  const elapsed=run.breakLength-run.waiting;
  const visit=run.breakLength>28?smooth((elapsed-a.pause)/8)*smooth((run.waiting-.85-i*.25)/8):0;
  const leave=smooth(w/8.8);
  const dx=visit*(a.excursion||0),stride=visit*(18+11*(i%2));
  const home=2256+53*i,ground=561+Math.abs(1.5-i)*4;
  gait(a,home+dx*(1-leave)+leave*670,ground+stride*(1-leave)+smooth(w/1.5)*17,dt);
  if(!w){
   const talk=run.playing?0:(1-smooth(run.seen/.90)*(1-smooth(run.waiting)))*smooth((lifeAge-a.lastDance)/.55)*(1-a.move);
   const away=visit>.92;
   a.activity=run.playing?'dance':a.move>.19?'walk':away?(i%2?'watch':'greet'):'talk';
   if(a.move<.22)damp(a,'yaw',talk*(i%2?-1:1)*(37+15*sin(.63*t+i)),6,dt);
   a.look=talk*22*sin(.78*t+i);a.nod=talk*5*cos(t*1.11+i);
   a.wave=talk*windowed((t+i*6)%17,1,2,.44);
   if(away&&i%2)watchPlayer(a,a.x,a.y,dt)
  }else a.activity='shelter'
 }
}
function festival(close=false){
 const run=performanceClock,sec=close?demoT%7.68:run.elapsed;
 const weight=smooth(sec/.27)*smooth((7.68-sec)/.30)*(close?1:run.fade);
 for(let i=0;i<4;i++){
  const a=chorus[i],u=55*[1.023,.986,1,1.04][i];
  if(close)Motion.dancer(i,2256+53*i,561+Math.abs(1.5-i)*4,u,sec,weight);
  else if(run.playing){
   // Alternate a unison set with two answering pairs. The time warp
   // vanishes at the endpoints so every set settles on the same count.
   const flow=sin(pi*sec/7.68)**2;
   const offset=[0,.21*(i<2?-1:1),.16*(i-1.5)][(run.shows-1)%3];
   const beat=sec+flow*offset;
   a.activity='dance';a.beat=beat;
   layer(a.y,a.x,63,'dance '+i,()=>Motion.dancer(i,a.x,a.y,u,beat,weight))
  }
  else{a.u=u;layer(a.y,a.x,63,'circle '+i,()=>humanAt(a))}
 }
}
function danceView(){
 const z=3.52,ox=640-z*2336,oy=548-z*564;
 c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
 c.translate(ox,oy);c.scale(z,z);c.drawImage(world,WEST,high,span,750-high);
 dusk();festival(true);assign('stage','Dhime  /  Gate courtyard')
}
// Off-camera staging. Curbs are in front of the shop footprint at y=537.
let hunt,feed,play,lifeAge=0;
function initStreet(){liftView=0;lifeAge=0;hunt=newHunt();feed=makeFeed();play=newPlay()}
function makeFeed(){
 const ledges=[[565,447],[720,346],[854,425],[955,221],[1180,252]];
 return {crows:[[240,207],[1520,186],[2126,296],[2631,188]].map(([x,y],i)=>({id:"crow",i,x,y,home:[x,y],mode:"perch",phase:2*i,f:i%2?1:-1,age:0})),grain:[],landed:null,birds:ledges.map(([x,y],i)=>({id:'pigeon',i,home:[X(x),Y(y)],x:X(x),y:Y(y),f:i%2?1:-1,age:0,mode:'perch',peck:0,phase:2*i}))}
}
function watchPlayer(a,x,y,dt){
 let dx=hero.x-x,dy=hero.y-y,w=(1-smooth((Math.abs(dx)-43)/202))*(1-smooth((Math.abs(dy)-40)/152));
 damp(a,'look',w*clamp((Math.atan2(dx,80)*180/pi-a.yaw)*.62,-34,34),5.1,dt);
 damp(a,'nod',w*clamp(dy*.29,-19,12),5.6,dt)
}
function scatter([x,y],f){
 feed.landed=null;
 for(let i=0;i<20;i++){
  let band=i%5;
  feed.grain.push({i,x,y,vx:f*(69+band*34+23*Math.random()),vy:-57-54*Math.random(),floor:557+Math.random()*16,rest:false,owner:null})
 }
}
function birdStart(b,mode,to,duration){
 b.mode=mode;b.age=0;b.start=[b.x,b.y];b.to=to;b.duration=duration;b.f=to[0]>=b.x?1:-1;
}
function birdTarget(b){
 let best=feed.grain.filter(g=>g.rest&&!g.owner).sort((a,c)=>{
  let cost=g=>Math.abs(g.i%5-b.i)*83+Math.hypot(g.x-b.x,g.y-b.y)*.21;
  return cost(a)-cost(c)
 })[0];
 if(!best)return false;
 best.owner=b;b.pick=best;
 let f=best.x<b.x?-1:1;
 birdStart(b,b.mode==='perch'?'dive':'hop',[best.x-f*12,best.y-1],b.mode==='perch'?1.46+.091*b.i:.24+Math.min(.28,Math.abs(b.x-best.x)/175));
 return true
}
function flyHome(b){
 if(b.pick)b.pick.owner=null;b.pick=null;
 birdStart(b,'rise',b.home,1.36+.13*b.i)
}
function catThreat(x,y){
 const h=hunt;
 if(Math.hypot(h.cat-x,(h.cy-y)*.82)<117)return true;
 if(h.mode==='leap'&&h.time>.28){
  const [px,py]=h.landing;
  return Math.hypot(px-x,py-y)<100
 }
 return false
}
function birdLife(b,dt){
 const late=night>.42+b.i*.026;
 if(b.trip&&b.trip.local){
  const f=b.trip,q=sat((f.age+=dt)/f.length),p=.52*q+.48*smooth(q);
  b.x=lerp(f.x,f.tx,p);b.y=lerp(f.y,f.ty,p)-sin(pi*q)*f.arch;
  b.phase+=dt*(17+15*Math.abs(cos(pi*q)));b.fade=1;
  if(q>=1){b.trip=null;b.mode='perch';b.age=0}
  return true
 }
 if(b.trip){
  const f=b.trip,p=sat((f.age+=dt)/f.length);
  b.phase+=dt*(f.returning?13:17);
  b.x=lerp(f.x,f.tx,p);b.y=lerp(f.y,f.ty,p)-Math.sin(pi*p)*f.arch;
  b.fade=f.returning?smooth(p/.36):1-smooth((p-.5)/.5);
  if(p===1){
   b.gone=!f.returning;b.mode='perch';b.age=0;b.trip=null;
   b.wait=t+5+Math.random()*6
  }
  return true
 }
 if(b.gone){
  if(!late&&night<.29&&!rain.alert&&t>b.wait&&!catThreat(...b.home)){
   b.trip={returning:true,x:b.x,y:b.y,tx:b.home[0],ty:b.home[1],age:0,length:2.36+b.i*.084,arch:45};
   b.f=b.x>b.home[0]?-1:1
  }
  return true
 }
 if(!late&&!rain.alert&&b.id==='crow'){
  b.until??=t+3.45+b.i*2.46;
  if((t>b.until||landedNear(b.x,b.y,147)||catThreat(b.x,b.y))&&changePerch(b))return true
 }
 if(late||catThreat(b.x,b.y)||landedNear(b.x,b.y,138)||rain.wet>.38){
  if(b.pick)b.pick.owner=null;
  b.pick=null;
  b.f=catThreat(b.x,b.y)?(hunt.cat>b.x?-1:1):(b.i%2?1:-1);
  b.trip={x:b.x,y:b.y,tx:b.x+b.f*(325+Math.random()*138),ty:b.y-169-b.i*12,age:0,length:1.91+.117*b.i,arch:46};
  b.fade=1;return true
 }
 return false
}
function flightArt(b){
 const x=b.x,y=b.y,w=b.id==='crow'?28:29;
 layer(y,x,w,'bird in flight',()=>birdLayer(x-w,y-w,2*w,2*w,()=>{
  c.save();c.translate(x,y);c.rotate(-.29*b.f*cos(pi*sat(b.trip.age/b.trip.length)));c.scale(b.f,1);
  const f=loopIndex(b.phase,12);
  if(b.id==='crow'){
   stampCrowWing(f,b.fade,w)
  }else sprite('wingpigeon'+f,0,0,w,1,.18,b.fade,false);
  c.restore();StreetLight.feather(x-w,y-w,2*w,2*w,true)
 }))
}
const crowWings=[];
function stampCrowWing(f,alpha,w){
 if(!crowWings[f]){
  const s=mistSheet(108,96);
  s.drawImage(images['wingpigeon'+f],0,0,108,96);
  s.globalCompositeOperation='source-atop';s.fillStyle='#0d1b2bec';s.fillRect(0,0,108,96);
  crowWings[f]=s.canvas
 }
 c.globalAlpha=alpha;c.drawImage(crowWings[f],-w*.49,-w*.54,w,w*.84)
}
function renderCrow(b){
 if(b.trip){flightArt(b);return}
 if(b.gone)return;
 const x=b.x,y=b.y;
 layer(y,x,26,'crow',()=>birdLayer(x-17,y-27,34,32,()=>{
  shadow(x,y,7,1.1,.56);
  c.save();c.translate(x,y);c.rotate(.031*sin(t*1.39+x)+.018*breeze.force);
  sprite(sin(t*1.26+x)>.68?'g3-crow1':'g3-crow2',0,0,22.5,b.f,.438,1,false);
  c.restore();StreetLight.feather(x-17,y-27,34,32)
 }))
}

function flockStep(dt){
 for(let g of feed.grain)if(!g.rest){
  g.x+=g.vx*dt;g.y+=g.vy*dt+.5*589*dt*dt;g.vy+=589*dt;
  if(g.y>=g.floor){
   g.y=g.floor;g.vx=g.vy=0;g.rest=true;
   if(feed.landed===null)feed.landed=t
  }
 }
 for(let b of feed.crows)birdLife(b,dt);
 for(let b of feed.birds){
  if(birdLife(b,dt))continue;
  b.age+=dt;let p=sat(b.age/(b.duration||1)),[x,y]=b.start||b.home,[tx,ty]=b.to||b.home,mode=b.mode;
  let scare=Math.abs(hero.x-b.x)<105&&hero.y>475&&hero.rate>128&&b.y>422;
  if((scare)&&mode!=='perch'&&mode!=='rise'){flyHome(b);b.wait=t+1.42+.17*b.i;continue}
  let air=mode==='dive'||mode==='rise';
  b.phase+=dt*(air?32+6*sin(pi*p):6);
  damp(b,'flare',mode==='dive'?smooth((p-.76)/.17):0,23,dt);
  if(mode==='perch'){
   if(night<.49&&!rain.alert&&feed.landed!==null&&t>=feed.landed+.14+.306*b.i&&t>(b.wait||0)&&feed.grain.length)birdTarget(b)
  }else if(air){
   let h=smooth(p),dive=mode==='dive',arc=Math.sin(pi*p);
   b.x=lerp(x,tx,h)+b.f*arc*(dive?37:-26)*(1-p);
   b.y=lerp(y,ty,dive?h*h*(2-h):1-(1-p)**2.38)-(dive?12:23)*arc+3*arc*sin(14*p+b.i);
   if(p===1){b.x=tx;b.y=ty;b.mode=dive?'peck':'perch';b.age=0;b.peck=0}
  }else if(mode==='hop'){
   b.x=lerp(x,tx,smooth(p));b.y=lerp(y,ty,p)-9*sin(pi*p);
   if(p===1){b.mode='peck';b.age=0}
  }else if(mode==='peck'){
   b.peck=Math.max(0,sin((b.age-.067)*13))**1.6;
   if(b.peck>.94&&b.pick){feed.grain=feed.grain.filter(g=>g!==b.pick);b.pick=null}
   if(b.age>.37+b.i*.027&&!b.pick&&!birdTarget(b))flyHome(b)
  }
 }
}
function flock(){
 c.save();c.globalAlpha=1-smooth((night-.53)/.16);
 for(let g of feed.grain){
  c.fillStyle=g.i%2?'#dfb86d':'#eed291';c.beginPath();c.ellipse(g.x,g.y,1.31,.84,g.i,0,2*pi);c.fill()
 }
 c.restore();
 for(let b of feed.birds){
  if(b.gone||b.trip){if(b.trip)flightArt(b);continue}
  if(b.x<cam-45||b.x>cam+W+45||b.y+liftView>787)continue;
  let air=b.mode==='dive'||b.mode==='rise',w=(b.mode==='perch'?31:36)+b.i%3*1.15;
  layer(b.mode==='hop'?(b.to?.[1]||b.y):b.y,b.x,w,'pigeon',()=>{
  birdLayer(b.x-w,b.y-w,w*2,w*2,()=>{
  if(air){
   const glide=.65+.23*sin(2.1*t+b.i);let j=loopIndex(b.phase,12);
   if(b.mode==='dive'&&b.age/b.duration>.27&&b.age/b.duration<glide)j=2;
   if(b.flare>.05)j=Math.round(lerp(2,0,b.flare));
   c.save();c.translate(b.x,b.y);c.rotate(b.f*(b.mode==='rise'?-.29:.16-.48*b.flare));
   sprite('wing'+b.id+j,0,0,w,b.f,.18,1,false);c.restore()
  }else{
   let rest=b.mode==='perch',p=rest?.19*Math.max(0,cos(t*2.5+b.i*4)):b.peck;
   if(b.mode!=='hop'||b.age<.036)shadow(b.x,b.y+.55,rest?7:9,1.7,rest?.42:.61);
   const settle=b.age<.28?sin(pi*b.age/.28):0;
   c.save();c.translate(b.x,b.y);c.scale(1,1-.09*settle+.018*sin(3*t+b.i));sprite('eat'+b.id+Math.round(11*p),0,0,w,b.f,.20,1,false);c.restore()
  }
  StreetLight.feather(b.x-w,b.y-w,w*2,w*2,air)
  })})
 }
}
function street(dt){
 lifeAge+=dt;sunStep(dt);StreetLife.step(dt);Court.step(dt);childStep(dt);animalAI(dt);flockStep(dt);separate(dt)
}
function animalPose(){return {run:0,phase:0,stroke:0,pitch:0,climb:0,yaw:78,crouch:0,head:0,tail:0,ears:0,growl:0,bark:0,hop:0,lock:0}}
// Coordinates measured in the same unzoomed space as the painting.
// Roof routes and bark contacts share the same projection as the paving.
// Allow the nose and tail to extend beyond the animal's centre even in a gallop.
const dogTurn=215,dogHome=436,dogStop=657;
const catBranch={x:699,y:287};
const barkEdge=[[280,735],[302,732],[318,728],[334,722],[349,718],[366,719],[382,727],[401,723],[422,721],[443,717],[460,709],[475,695],[490,682]];
function barkAt(y){
 let i=1;
 while(i<barkEdge.length-1&&y>barkEdge[i][0])i++;
 const a=barkEdge[i-1],b=barkEdge[i];
 return lerp(a[1],b[1],smooth((y-a[0])/(b[0]-a[0])))
}
// Each link begins and ends on a visible coping, awning or bough.
// [resting spot, tile/contact line, first safe paw centre, last safe paw centre]
// Each interval is one continuous ledge. The links between them are airborne.
const runs=[
 [232,113,177,345],[292,207,176,315],[365,393,195,376],
 [478,181,464,504],[590,170,550,618],[695,285,664,711],[811,202,791,836],
 [928,137,839,1115],[997,247,924,1050],[1253,247,1175,1348],
 [1301,149,1166,1364],[1214,10,1120,1390],[1514,74,1454,1700],[1572,186,1501,1655],
 [1608,390,1478,1657],[1949,346,1665,2222],[2337,255,2199,2481],
 [2693,302,2614,2784],[2652,190,2597,2785],[2732,151,2604,2783],
 [2683,4,2555,2785]
];
function roofWalk(h,b,dt,to){
 const gap=to-h.cat,amount=Math.abs(gap);
 const intent=Math.sign(gap);
 if(amount>1)h.cf=intent;
 const ready=smooth((h.cf*b.yaw+4)/58);
 const v=ready*Math.min(h.bed?93:69,Math.sqrt(550*amount),5.9*amount);
 const dx=intent*Math.min(amount,v*dt);
 h.cat+=dx;h.walked=Math.abs(dx)/dt;
 return amount<.68
}

function newHunt(){
 const dog=animalPose(),cat=animalPose();
 Object.assign(dog,{floor:572,action:'sniff',wait:2,pace:120});
 Object.assign(cat,{floor:137,action:'listen'});
 return {mode:'roof',time:0,next:22+Math.random()*14,dog:1166,cat:854,df:-1,cf:1,cy:137,dv:0,cv:0,canine:dog,tabby:cat,bed:false,node:7,target:9,pauseAtEdge:1.19,pause:1.4,bedNode:5}
}
function petSteer(x,target,speed){
 const dx=target-x;
 return Math.sign(dx)*Math.min(speed,Math.abs(dx)*3.8,Math.sqrt(565*Math.abs(dx)))
}
function meander(a,x,dt,dog){
 if(a.action!=='travel'){
  a.wait-=dt;
  if(a.wait>0)return 0;
  // Vary both the stop and the destination. Long visits cross the gate.
  const zones=[234,317,418,536,684,827,1113,1398,1658,1879,2130,2322,2536,2697];
  let options=zones.filter(z=>Math.abs(z-x)>160&&z!==a.lastZone);
  a.lastZone=options[Math.floor(Math.random()*options.length)];
  a.target=clamp(a.lastZone+(Math.random()-.5)*78,224,2746);
  a.pace=(Math.abs(x-a.target)>970?114:64)+Math.random()*55;
  a.action='travel'
 }
 if(Math.abs(x-a.target)<1.2){
  const list=['sniff','sit','scratch','listen'].filter(k=>k!==a.last);
  a.last=a.action=(Math.abs(a.target-827)<110&&a.last!=='sniff')?'sniff':list[Math.floor(Math.random()*list.length)];
  a.wait=1.6+Math.random()*3.7;return 0
 }
 return petSteer(x,a.target,a.pace)
}

function animalAI(dt){
 const h=hunt,d=h.canine,b=h.tabby,ox=h.dog,cx=h.cat;
 h.time+=dt;h.next-=dt;b.flight=null;
 rainDen(h,d,dt);
 if(h.sheltered){h.outing=false;h.next=20;if(h.mode==='descend'&&h.time>.82)h.bedNode=5}
 const alarm=landedNear(h.cat,h.cy,160),near=hero.rate>92&&Math.abs(hero.x-h.cat)<116&&Math.abs(hero.y-h.cy)<71;
 if(!h.bed&&(alarm||near)&&t>(h.startledAt??-5)+1.15){
  h.startledAt=t;
  if(h.mode==='roof'&&!h.outing&&alarm){h.target=clamp(h.node+(hero.x<h.cat?1:-1),0,runs.length-1);h.departSide=null}
 }
 const change=m=>{h.time=0;h.mode=m};
 if(!h.bed&&night>.51){
  h.bed=true;h.departSide=null;const nests=[0,5,7,11,12,15,16,20].filter(n=>Math.abs(n-h.node)<=3);
  h.bedNode=nests[Math.floor(Math.random()*nests.length)];
  h.target=h.bedNode;h.outing=false;h.departSide=null;h.pause=.15;
  if(h.mode==='meet'||h.mode==='growl'||h.mode==='gallop')change('home')
 }
 if(h.bed&&night<.36){h.bed=false;h.departSide=null;h.next=22+Math.random()*45;h.pause=1.25;d.wait=1;d.action='listen'}
 const s=h.time,mode=h.mode;
 let go=0,catV=0,pitch=0,climb=0,rest=0,head=0,crunch=0,up=0,contact=0;
 let ground=false;
 switch(mode){
 case 'roof':{
  const [spot,y,L,R]=runs[h.node];h.cy=y;h.walked=0;

  if(!h.bed&&h.next<0){h.target=2;h.outing=true}
  if(h.outing&&h.node===2){
   go=petSteer(h.dog,391,186);
   if(roofWalk(h,b,dt,R)&&Math.abs(h.dog-391)<5){
    h.jumpFrom=h.cat;h.cf=1;change('descend')
   }
   break
  }
  if(h.node===h.target){
   const atRest=roofWalk(h,b,dt,h.bed?spot:(h.halt??spot));
   if(atRest){
    rest=.25+.1*sin(2*t);head=.14*sin(t*2.47)-.12;
    h.watch=(h.watch||0)+dt;
    if(!h.bed&&h.watch>h.pause){
     h.watch=0;h.halt=null;
     const distance=2+Math.floor(Math.random()*5);
     h.target=clamp(h.node+(h.node<3?1:h.node>16?-1:Math.random()<.5?1:-1)*distance,0,runs.length-1)
    }
   }
  }else{
   const dir=Math.sign(h.target-h.node),to=h.node+dir;
   const [next,ny,l,r]=runs[to];
   // Approach the nearer lip when a link doubles back. Even here, take
   // a walk around the landing before coming back to the launch point.
   if(h.departSide==null||h.link!==to){
    h.link=to;h.edgeWait=0;h.turnWait=0;
    h.departSide=h.cat<(L+R)*.5?1:-1;
    if(R<l)h.departSide=1;else if(L>r)h.departSide=-1;
    const gap=h.departSide>0?R-h.cat:h.cat-L;
    h.patrol=gap<Math.min(.5*(R-L),66)?lerp(h.cat,h.departSide>0?L:R,.74):null
   }
   const side=h.departSide;
   if(h.patrol!=null){
    if(roofWalk(h,b,dt,h.patrol)){
     h.turnWait+=dt;head=.15*sin(t*2.8);
     if(h.turnWait>(h.outing||h.bed?.29:1.14))h.patrol=null
    }
    if(!h.bed)go=meander(d,h.dog,dt,true);
    break
   }
   if(roofWalk(h,b,dt,side>0?R:L)){
    h.edgeWait=(h.edgeWait||0)+dt;
    const tx=Math.abs(l-h.cat)<Math.abs(r-h.cat)?l:r;
    h.cf=tx>h.cat?1:-1;
    head=.28*clamp((y-ny)/90,-1,1);
    if(h.edgeWait>h.pauseAtEdge&&h.cf*b.yaw>57){
     h.from=[h.cat,y];h.landing=[tx,ny];h.to=to;h.edgeWait=0;
     h.duration=.34+Math.hypot(tx-h.cat,ny-y)/493;
     change('leap')
    }
   }
  }
  if(h.bed||h.outing&&h.node===2)break;
  go=meander(d,h.dog,dt,true);break
 }

 case 'leap':{
  let [x,y]=h.from,[tx,ty]=h.landing;
  const p=sat((s-.245)/h.duration),arc=4*p*(1-p);
  const coil=windowed(s,0,.146,.096)+windowed(s,h.duration+.19,h.duration+.32,.105);
  b.flight={p,weight:windowed(p,0,.90,.10),coil};
  rest=coil*.66;
  h.cat=lerp(x,tx,p);h.cy=lerp(y,ty,p)-arc*(39+.09*Math.abs(tx-x)+.44*Math.abs(ty-y));
  pitch=sin(pi*p)*(45*cos(pi*p)+clamp((y-ty)*.23,-31,31));
  head=-.13;
  if(s>h.duration+.48){h.node=h.to;h.walkStart=tx;h.departSide=null;h.halt=null;h.watch=0;
    h.pause=2.2+Math.random()*4;h.pauseAtEdge=(h.outing||h.bed)?.34:.77+Math.random()*1.95;change('roof')}
  go=meander(d,h.dog,dt,true);break
 }
 case 'descend':{
  const p=sat((s-.22)/.93);
  b.flight={p,coil:windowed(s,0,.125,.09),weight:windowed(p,0,.89,.11)};
  h.cf=1;h.cat=lerp(h.jumpFrom,540,p);h.cy=370+213*p*p-59*sin(pi*p);pitch=-42*sin(pi*p);
  if(p===1){h.outing=false;h.dock=390;h.lure=543;h.stalk=1.22;h.perch=2.47;h.cf=-1;change(h.bed||h.sheltered?'home':'meet')}
  break
 }
 case 'meet':{
  go=petSteer(h.dog,h.dock,139);catV=petSteer(h.cat,h.lure,151);
  if(Math.abs(h.cat-h.lure)<2&&Math.abs(h.dog-h.dock)<3){
   h.df=1;h.cf=-1;change('growl')
  }
  break
 }
 case 'growl':
  crunch=1;head=.05;rest=smooth((s-.27)/.49)*.5;h.df=1;
  if(s>h.stalk-.37)h.cf=1;
  if(s>h.stalk)change('gallop');break;
 case 'gallop':
  go=288;catV=s>.095?326:0;
  if(h.cat>612){h.launch=h.cat+h.cv*dt;change('spring')}
  break;
 case 'home':
  catV=petSteer(h.cat,624,181);
  if(Math.abs(h.cat-624)<1.7){h.cf=1;h.cv=0;if((h.turn=(h.turn||0)+dt)>.36){h.launch=h.cat;change('spring')}}
  break;
 case 'spring':{
  ground=false;go=petSteer(h.dog,dogStop,269);
  const p=sat(s/.38);b.flight={p,coil:0,weight:windowed(p,0,.59,.31)};
  pitch=88*smooth(p);head=.13;
  h.cy=583-116*p-17*sin(pi*p);
  h.cat=lerp(h.launch,barkAt(467)+1,1-(1-p)**2);
  climb=smooth(p);contact=smooth((p-.68)/.32);
  if(p===1)change('climb');break
 }
 case 'climb':{
  ground=false;go=petSteer(h.dog,dogStop,130);up=.52;head=.13;climb=1;contact=1;
  const p=sat(s/1.68),j=p*6;
  b.stroke=j-.109*sin(2*pi*j);b.phase=b.stroke%1;
  h.cy=467-166*b.stroke/6;h.cat=barkAt(h.cy)+1;
  pitch=90+Math.atan2(barkAt(h.cy+11)-barkAt(h.cy-11),22)*180/pi;
  if(p===1)change('perch');break
 }
 case 'perch':{
  ground=false;const p=sat(s/.55);
  up=1;climb=1-smooth(p);pitch=90*(1-smooth(p));h.cf=-1;contact=1-smooth(p/.27);
  h.cat=lerp(barkAt(301)+1,catBranch.x,smooth(p));h.cy=lerp(301,catBranch.y,smooth(p))-22*sin(pi*p);
  head=-.63*smooth(p);rest=smooth(p);
  if(p===1)change('bark');break
 }

 case 'bark':
  up=1;head=-.5;rest=1;
  if(s>h.perch||h.bed){
   h.node=5;h.walkStart=undefined;h.departSide=null;h.pause=.59;h.target=h.bed?h.bedNode:7;h.next=67+Math.random()*76;
   d.action='listen';d.wait=1.3;change('roof')
  }break
 }
 ground=['meet','growl','gallop','home'].includes(mode);
 if(h.bed){go=petSteer(h.dog,739,Math.abs(h.dog-739)>225?174:70);crunch=up=0}
 if(h.sheltered){
  go=h.awakeIn>0?0:petSteer(h.dog,dryBed,243);crunch=up=0;
  d.jumpClock=0;d.action='listen';d.wait=1.4
 }
 if(h.leaving){
  h.stand=Math.max(0,h.stand-dt);
  go=h.stand?0:petSteer(h.dog,dryBed-207,118);
  d.jumpClock=0;d.action='listen';d.wait=.8;
  if(h.dog<dryBed-161)h.leaving=false
 }
 if(Math.abs(go)>8)h.df=Math.sign(go);
 if(Math.abs(catV)>8)h.cf=Math.sign(catV);
 h.dog=clamp(ox+damp(h,'dv',go,Math.abs(go)>200?14:10,dt)*dt,dogTurn,2750);
 if(ground){
  h.cat=clamp(cx+damp(h,'cv',catV,14,dt)*dt,401,2750);
  h.cy=583
 }else h.cv=0;
 const ramp=smooth((161-Math.abs(h.dog-dryBed))/136);
 d.fixed=!!(h.sheltered||h.leaving)&&ramp>.015;
 const lane=h.sheltered||h.leaving?(h.awakeIn>0?d.floor:lerp(608,490,ramp)):h.bed?550+64*smooth(Math.abs(h.dog-739)/123):571+50*proximity(h.dog,850,1351,125)+47*proximity(h.dog,2120,2530,147)+
  45*(1-smooth((Math.abs(h.cat-h.dog)-32)/113))*smooth((h.cy-507)/54);
 damp(d,'floor',lane,5,dt);b.floor=h.cy;
 if(!ground){damp(b,'dx',0,18,dt);damp(b,'dy',0,18,dt)}
 b.barkGrip=contact;
 let speed=Math.abs(h.dog-ox)/dt,cs=Math.abs(h.cat-cx)/dt;
 d.phase=(d.phase+Math.abs(h.dog-ox)/(59*1.55))%1;
 if(!climb)b.phase=(b.phase+Math.abs(h.cat-cx)/(32*1.55))%1;
 for(let a of [d,b]){
  const idle=!h.bed&&!(h.sheltered&&a===d)&&(mode==='roof'||mode==='leap')&&a.action!=='travel'&&(a!==d||speed<9);
  const sleeping=h.sheltered&&a===d?Math.abs(h.dog-dryBed)<2&&h.awakeIn===0:h.bed&&(a===d?Math.abs(h.dog-739)<2:mode==='roof'&&h.node===h.bedNode&&Math.abs(h.cat-runs[h.node][0])<1.5);
  damp(a,'sleep',+sleeping,2.55,dt);
  damp(a,'sit',+(idle&&(a.action==='sit'||a.action==='scratch')),5,dt);
  damp(a,'scratch',+(idle&&a.action==='scratch'&&a.sit>.73),8,dt);
  damp(a,'sniff',+(idle&&a.action==='sniff'),6,dt);
  const v=a===d?speed:cs;
  damp(a,'trot',smooth((v-114)/103),11,dt);
  damp(a,'run',smooth(v/100)*(.61+.39*a.trot)*(a===d?1:ground||mode==='roof'?1:.18*climb),16,dt);
  a.tail+=dt*(1-.16*rain.wet)*(2.13+6*a.run+6*a.bark+2.1*a.climb)*(1-.97*a.sleep);
  damp(a,'ears',a.run*(.74+.33*sin(2*pi*a.phase-.59))-.46*a.growl+.14*sin(6*t),14,dt)
 }
 damp(d,'growl',crunch,10,dt);dogExpression(d,h,speed,up,dt);
 damp(d,'yaw',h.df*(76-21*d.scratch),9,dt);damp(d,'head',-.66*crunch+up*.37+.31*d.bark-.28*d.run-.062*rain.wet+.064*sin(2.3*t),13,dt);
 d.hop=d.bark*.33;
 const alert=windowed(t-(h.startledAt??-4),0,.22,.33);
 head+=alert*.53;rest+=.73*alert;b.ears+=.021*alert-.09*rain.wet;
 damp(b,'crouch',rest,11,dt);
 damp(b,'pitch',pitch,29,dt);damp(b,'climb',climb,18,dt);damp(b,'head',head-.36*b.run+.064*sin(3.7*t),14,dt);damp(b,'yaw',h.cf*76,10,dt)
}

function dogExpression(d,h,speed,tree,dt){
 d.jumpDelay=(d.jumpDelay??4.1)-dt;
 d.barkDelay=(d.barkDelay??7)-dt;
 d.woofAge=(d.woofAge??20)+dt;
 if(!h.bed&&!h.sheltered&&!h.leaving&&!d.jumpClock){
  if(speed>83&&d.jumpDelay<=0&&(h.mode==='gallop'||Math.abs((d.target??0)-h.dog)>135)){
   d.jumpClock=.0001;d.jumpDelay=10+Math.random()*15
  }else if(tree&&speed<33&&d.barkDelay>1.5&&d.woofAge>1.3)d.barkDelay=.08;
  if(speed<33&&d.barkDelay<=0&&d.sit<.1&&d.sleep<.1){
   d.woofAge=0;d.barkDelay=14+Math.random()*21;
   if(Math.abs(hero.x-h.dog)<610)sound.event('woof')
  }
 }
 if(!tree&&d.woofAge>.38&&d.woofAge-dt<=.38&&Math.abs(hero.x-h.dog)<610)sound.event('woof');
 d.bark=windowed(d.woofAge,0,.109,.080)+.84*windowed(d.woofAge,.38,.48,.077);
 d.flight=null;d.alt=0;
 if(d.jumpClock){
  const q=d.jumpClock+=dt,p=sat((q-.113)/.398);
  d.alt=4*p*(1-p)*21;
  d.flight={weight:windowed(p,0,.85,.15)*.79,p,coil:windowed(q,0,.058,.055)+.8*windowed(q,.46,.565,.075)};
  d.pitch=sin(2*pi*p)*12;
  if(q>.66){d.jumpClock=0;d.pitch=0}
 }
}

function pets(){
 const h=hunt,d=h.canine,b=h.tabby;
 const x=h.dog+(d.dx||0),y=d.floor+(d.dy||0),cx=h.cat+(b.dx||0),cy=h.cy+(b.dy||0);
 layer(y,x,77,'dog',()=>{
  shadow(x,y+1,30-9*d.sleep,3.4,.61-.013*d.alt);Motion.quadruped('dog',d,x,y-d.alt,59,t)
 });
 layer(cy,cx,62,'cat',()=>{
  if(b.flight&&h.mode==='leap'){
   const end=b.flight.p>.5,[sx,sy]=end?h.landing:h.from;
   shadow(sx,sy+1,18,2.5,.54*(1-smooth(Math.abs(b.flight.p-(end?1:0))*3)))
  }else if(cy>554||h.mode==='roof')shadow(cx,cy+1,16,2.3,.59);
  Motion.quadruped('cat',b,cx,cy,63,t)
 })
}

let night=0,freeze=0,flash=0,bursts=[];
function finishFrame(){
 if(!graphics&&!demo&&rain.wet<.13)airMotes();
 if(graphics){
  try{
   if(movingLights.length>2){
    const px=(hero.x-cam)*zoom*1.25;
    movingLights.sort((a,b)=>Math.abs(a[0]-px)-Math.abs(b[0]-px))
   }
   const f=waterFrame;
   if(!demo){
    const m=c.getTransform(),s=1600/canvas.width;
    f.scale=m.a*s;f.left=m.e*s;f.top=m.f*s;f.x=cam;f.lift=liftView;
    f.rain=rain.wet;f.forging=prop?.id==='anvil'||prop?.id==='person12';
    f.forgeX=f.forging?prop.x+(prop.id==='person12'?prop.f*27:0):0;
    f.forgeY=f.forging?prop.y-prop.w*prop.scale*.34:0;
   }
   graphics.render(night,t,movingLights,demo?0:rain.cover*.62,demo?null:f)
  }catch(e){console.warn(e);graphics.dispose();graphics=null;resizeScene()}
 }
}
function halo(x,y,r,k,col){
 let g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,col);g.addColorStop(.47,col+'4f');g.addColorStop(1,col+'00');c.save();c.globalAlpha=k;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function resizeScene(){
 const width=canvas.getBoundingClientRect().width;
 if(width<1)return;
 const ratio=Math.min(window.devicePixelRatio||1,1.5);
 const w=Math.max(16,16*Math.floor(Math.min(1600,width*ratio)/16));
 if(canvas.width!==w||canvas.height!==w*9/16){canvas.width=w;canvas.height=w*9/16}
 graphics?.resize()
}
let lastPaint=0,frameTimer=0,measureFrames=0,frameTime=0,seenFPS=0,frameMax=0;
function meter(show){
 $('monitor').hidden=!show;
 $('meter').setAttribute('aria-pressed',String(show));
 assign('meter',show?'Hide frame rate':'Show frame rate');
 measureFrames=frameTime=frameMax=0
}
function budget(delta){
 if(delta<=0||delta>.48||document.hidden)return;
 measureFrames++;frameTime+=delta;frameMax=Math.max(frameMax,delta);
 if(frameTime>=1){
  seenFPS=measureFrames/frameTime;
  if(!$('monitor').hidden)assign('monitor',seenFPS.toFixed(1)+' fps  ·  '+(1000/seenFPS).toFixed(1)+' ms  ·  '+(graphics?'WebGL 2':'Software'));
  measureFrames=frameTime=frameMax=0
 }
}

function feedback(x,y,kind,f=1){
 if(kind==='lamp')return;
 let n=kind==='joy'?22:8;
 for(let i=0;i<(n);i++){
  let r=Math.random(),light=['joy','festival'].includes(kind),ttl=light?.65+.56*r:.21+r*.23;
  bursts.push({x,y,vx:(Math.random()-.5)*(light?183:101)+f*(light?0:31),vy:-24-(light?161:52)*r,ttl,life:ttl,col:light?'#ffcd69':'#cd875d',size:light?1.24+1.41*r:1.84+2.9*r,light})
 }
}
function events(dt){
 flash=Math.max(0,flash-dt);
 for(let b of bursts){b.vy+=dt*(b.lift?-13:b.light?125:147);b.x+=dt*(b.vx+9*breeze.force);b.y+=dt*b.vy;b.ttl-=dt}
 if(bursts.length)bursts=bursts.filter(b=>b.ttl>0);
}
// All buffers, pitched partials and envelopes are synthesized locally after a user gesture.
const sound=(()=>{
 let ac,master,noise,streams=[],muted=false,note=0,bell=9,phrase=2,oldPhase=0,lastStep=-1;
 const pitch=()=>Math.sqrt(timeScale);
 function init(){
  if(!ac){
   let Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
   ac=new Audio();master=ac.createGain();master.gain.value=muted?0:.53;
   let limiter=ac.createDynamicsCompressor();limiter.threshold.value=-12;master.connect(limiter);limiter.connect(ac.destination);
   noise=ac.createBuffer(1,Math.round(ac.sampleRate*2),ac.sampleRate);
   let a=noise.getChannelData(0);for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1;
   for(let f of [176,1850,622,3300]){
    let s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();
    b.type='bandpass';b.frequency.value=f;b.Q.value=.69;s.buffer=noise;s.loop=true;s.playbackRate.value=pitch();s.connect(b);b.connect(g);g.gain.value=0;g.connect(master);s.start(0,Math.random());streams.push({g,s,b})
   }
   for(let f of [130.813,196.12]){
    let s=ac.createOscillator(),g=ac.createGain();s.frequency.value=f*pitch();s.connect(g);g.gain.value=.016;g.connect(master);s.start();streams.push({g,s,f})
   }
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{})
 }
 function env(src,volume,sec,attack=.009,delay=0,filter=null){
  let begin=ac.currentTime+delay/timeScale,end=begin+sec/timeScale,g=ac.createGain();
  g.gain.setValueAtTime(.00001,begin);g.gain.exponentialRampToValueAtTime(volume,begin+attack/timeScale);
  g.gain.exponentialRampToValueAtTime(.00001,end);
  if(filter){src.connect(filter);filter.connect(g)}else src.connect(g);
  g.connect(master);src.start(begin);src.stop(end+.02)
 }
 function tone(f,v,sec,d=0,up=0){
  if(!ac||muted)return;
  let o=ac.createOscillator();o.frequency.value=f*pitch();
  if(up)o.frequency.exponentialRampToValueAtTime(up*pitch(),ac.currentTime+sec/timeScale);
  env(o,v,sec,sec>2?.057:.006,d)
 }
 function metal(f,v,l){
  [1,2.013,2.78,4.07,5.37].forEach((p,i)=>tone(p*f,v/(1+i*1.31),l/(1+.47*i),.0018*i))
 }
 function rush(low,hi,amp,l){
  if(!ac||muted)return;
  let s=ac.createBufferSource(),f=ac.createBiquadFilter();s.buffer=noise;s.playbackRate.value=pitch()*(.93+.14*Math.random());
  f.type='bandpass';f.frequency.setValueAtTime(low*pitch(),ac.currentTime);f.frequency.exponentialRampToValueAtTime(hi*pitch(),ac.currentTime+l/timeScale);f.Q.value=.78;
  env(s,amp,l,.013,0,f)
 }
 function event(id,kind){
  if(!ac||muted)return;
  if(id==='thunder'){rush(163,45,.52,2.9);rush(368,79,.27,1.48);rush(91,38,.43,3.8);return}
  if(id==='crack'){rush(2700,375,.24,.24);metal(681,.079,.28);for(let j=0;j<6;j++)tone(568+127*j,.023,.12,.057*j)}
  if(id==='sweep')rush(2170,860,.055,.41);
  if(id==='woof'){
   rush(520,195,.137,.165);tone(216,.053,.156,0,112);tone(392,.034,.148,.008,161)
  }
  if(id==='hinge'){rush(328,183,.071,.86);tone(168,.019,.36,0,135)}
  if(id==='bolt'){rush(1570,290,.085,.19);metal(492,.024,.23)}
  if(id==='spill'){rush(960,180,.17,.24);metal(kind?475:321,.043,.51)}
  if(id==='return'){tone(382,.032,.22,0,296);if(kind)rush(340,854,.05,.3)}
  if(id==='jump'){rush(310,2300,.145,.216);tone(162,.024,.124,0,490)}
  if(id==='catch'){
   rush(1280,390,.042,.083);
   // Breathy, short voiced chuckles on alternating catches.
   if(kind%3!==1)for(let j=0;j<3;j++){
    const v=ac.createOscillator(),r=ac.createBiquadFilter(),start=.129+j*.119;
    const at=ac.currentTime+start/timeScale,p=(378+(kind%2)*61+26*Math.random()-j*27)*pitch();
    v.type='triangle';v.frequency.setValueAtTime(.86*p,at);v.frequency.linearRampToValueAtTime(1.16*p,at+.026/timeScale);
    v.frequency.exponentialRampToValueAtTime(p*.74,at+.098/timeScale);
    r.type='bandpass';r.frequency.value=950+132*Math.random();r.Q.value=.66;
    env(v,.036-.005*j,.118,.022,start,r)
   }
  }
  if(id==='dash'){rush(170,3880,.28,.31);tone(100,.043,.256,0,307)}
  if(id==='land'){rush(636,98,.23,.196);tone(102,.106,.11,0,57)}
  if(id==='pickup'){if(kind==='bell')metal(742,.126,1.72);else if(kind==='gagri'){metal(334,.089,.69);tone(196,.086,.255)}else rush(1560,535,.066,.16)}
  if(id==='joy'){[523.25,659.25,783.99,1174.66].forEach((n,j)=>tone(n,.075/(1+j*.31),1.42,.049*j));metal(1046,.021,2.9)}
 }
 function tick(dt,a){
  if(!ac||ac.state!=='running'||muted)return;
  let m=a.motion||{},p=m.phase||0,water=demo?1:1-smooth(Math.abs(a.x-X(289))/437);
  const quiet=demo?1:1-.73*smooth((night-.4)/.54);
  let levels=[(.048+.138*breeze.force)*quiet,.001+.082*water*quiet,a.wall?.128:0,demo?0:rain.wet*.115];
  streams.forEach(({g,s,b,f},i)=>{
   if(i<4){g.gain.setTargetAtTime(levels[i],ac.currentTime,.064);s.playbackRate.setTargetAtTime(pitch(),ac.currentTime,.09);b.frequency.setTargetAtTime([160+155*breeze.force,1650+77*sin(t*7),681+122*sin(t*32),3200][i],ac.currentTime,.071)}
   else {g.gain.setTargetAtTime(.016*quiet,ac.currentTime,.28);s.frequency.setTargetAtTime(f*pitch(),ac.currentTime,.097)}
  });
  if(!demo&&a.ground&&!a.dash&&m.move>.46&&(p<oldPhase||p>=.5&&oldPhase<.5)&&t-lastStep>.118){
   let wood=!!a.ledge,amp=.041+.051*(m.run||0);
   rush((wood?1120:1560)*(1+Math.random()*.19),wood?211:270,amp,.135);
   tone((wood?163:106)*(1+.154*Math.random()),.048,.084);
   if(a.held?.id==='bell'&&p<.5)metal(774,.023,.65);lastStep=t
  }
  if(t<lastStep)lastStep=-1;
  oldPhase=p;
  if((phrase-=dt)<0){if(night<.45)tone([261.626,293.665,329.628,392,440][Math.floor(Math.random()*5)]*(note++%4?1:.5),.023*quiet,4.58);phrase=2.7+Math.random()*3.44}
  if((bell-=dt)<0){
   if(night>.6){rush(186,61,.116,3.8);tone(76,.053,3,.83,45);tone(144,.037,1.83,1.44,123);tone(96,.046,.124,3.12,63);tone(83,.044,.16,3.54,63)}
   else metal(222,.066,6.34);
   bell=night>.6?9+Math.random()*16:17+Math.random()*16
  }
 }
 function silence(b){if(ac)master.gain.setTargetAtTime(b||muted?0:.53,ac.currentTime,.034)}
 for(let name of ['pointerdown','keydown','click'])window.addEventListener(name,init,{passive:true,capture:true});
 document.addEventListener('visibilitychange',()=>silence(document.hidden));
 $('sound').onclick=()=>{init();muted=!muted;silence(false);$('slash').style.display=muted?'':'none';$('sound').setAttribute('aria-label',muted?'Unmute':'Mute')};
 return {tick,event,silence}
})();

const breeze={age:0,duration:14.1,force:0,peak:5.9,angle:1};
let graphics=null;
function windStep(dt){
 const b=breeze;b.age+=dt;
 if(b.age>=b.duration){b.age-=b.duration;b.duration=12+8*Math.random();b.peak=5.4+1.1*Math.random()}
 let k=b.age-b.peak;b.force=smooth((k+2.33)/2.33)*(1-smooth((k-1.63)/2.2));
 skyWind.elapsed+=dt*(1+.32*b.force+.34*rain.cover);b.angle+=dt*(.29+b.force*2.32)
}
// The street and skyline share one world coordinate system. Only the distant
// valley has a second depth-dependent camera transform.
const high=-544,span=X(2172)-WEST;
let world,garland;
// Painted skyline in world coordinates. Only the translucent cloud band ever moves.
const skyWind={elapsed:0,bank:[],tint:-1};
const streams=[
 // shape, initial centre, altitude, width, height, opacity, speed
 [3,-610,-45,690,142,.41,6.7],[0,-464,-210,820,165,.42,5.5],
 [0,478,-377,910,139,.29,3.1],[3,1853,-351,820,140,.31,3.7],
 [2,949,-235,809,183,.39,5.1],[0,2445,-196,883,172,.36,5.6],
 [1,225,-78,731,187,.50,8.6],[2,1385,-62,740,154,.46,7.8],
 [1,2170,8,850,198,.50,9.5],[3,762,12,791,122,.39,9.9],
 [3,638,187,880,141,.66,4.2],[0,2475,135,710,127,.49,5.8],
 [0,-472,108,776,94,.50,8.4],[1,1596,96,544,132,.58,5.2],
 [2,1318,-184,905,169,.58,6.5],[0,-45,-299,1055,132,.44,8.7],
 [3,2748,-343,1130,126,.49,7.5],[2,2583,-95,710,171,.48,7.2]
];
function mistSheet(w,h,read=false){
 const sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;
 return sheet.getContext('2d',{willReadFrequently:read})
}
function bakeMist(n){
 // Rotated gradient noise with decorrelated octaves. Repeatable between resets.
 let seed=(n+3)*99371;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const gx=new Float32Array(4096),gy=new Float32Array(4096);
 for(let i=0;i<gx.length;i++){let a=rand()*2*pi;gx[i]=cos(a);gy[i]=sin(a)}
 function perlin(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  const a=(i&63)+((j&63)<<6),b=((i+1)&63)+((j&63)<<6),d=(a+64)&4095,e=(b+64)&4095;
  const s=u*u*u*(10+u*(6*u-15)),f=v*v*v*(10+v*(6*v-15));
  return lerp(lerp(u*gx[a]+v*gy[a],(u-1)*gx[b]+v*gy[b],s),
   lerp(u*gx[d]+(v-1)*gy[d],(u-1)*gx[e]+(v-1)*gy[e],s),f)
 }
 function fbm(x,y){
  let f=0,amp=.62;
  for(let i=0;i<6;i++){
   f+=amp*perlin(x,y);
   const t=1.81*x-1.007*y+8.77;y=1.007*x+1.81*y+5.2;x=t; amp*=.537
  }
  return f
 }
 const w=448,h=144,base=mistSheet(w,h,true),day=mistSheet(w,h),dusk=mistSheet(w,h);
 // Vary the ascent, clumps and the wispy skirt before eroding with noise.
 const peaks=[.34,.57,.42,.66],cirrus=n===0||n===3;
 for(let p=0;p<39;p++){
  let a=.084+.832*rand(),lift=Math.exp(-(((a-peaks[n])/.204)**2));
  let x=w*a,y=h*(.589+.06*sin(a*11+n)+.12*(rand()-.5)-lift*.206*rand());
  let rw=w*(.055+rand()*(cirrus?.22:.129)),rh=h*(.056+.168*rand()+lift*.222*rand())*(cirrus?.69:1.08);
  base.save();base.translate(x,y);base.scale(rw,rh);
  let g=base.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'rgba(255,255,255,.76)');g.addColorStop(.45,'rgba(255,255,255,.46)');g.addColorStop(1,'rgba(255,255,255,0)');
  base.fillStyle=g;base.fillRect(-1,-1,2,2);base.restore()
 }
 const buf=base.getImageData(0,0,w,h).data,rho=new Float32Array(w*h);
 const sun=day.createImageData(w,h),moon=dusk.createImageData(w,h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x,X=x/w,Y=y/h,dist=(X-.5)**2*4+(Y-.5)**2*4;
  if(dist>=.846)continue;
  const fade=1-smooth((dist-.406)/.44),sx=X*9,sy=Y*(cirrus?7.7:3.56);
  let v=perlin(1.3+sx*.55,sy*.48),j=fbm(sx+v*.84,sy+.81*v+2*X);
  const ix=clamp(Math.floor(x+j*19),0,w-1),iy=clamp(Math.floor(y+v*18+j*21),0,h-1);
  let mass=buf[(iy*w+ix)*4+3]/255;
  const fleece=mass*(.88+.58*j)+j*.61+.14*v;
  rho[i]=fade*(.21*mass+.84*smooth((fleece-.11)/.87))
 }
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const i=y*w+x,a=rho[i]; if(!a)continue;
  // Optical density along a short ray towards the upper-left light source.
  const cover=.52*(rho[i-3*w-4]||0)+.30*(rho[i-8*w-11]||0)+.18*(rho[i-14*w-21]||0);
  const edge=sat((a-cover)*2.33),light=sat(.78-(y/h-.3)*1.06-.44*cover+.82*edge);
  const q=smooth(light*1.73),r=smooth((light-.53)*2.1);
  let k=i*4;
  sun.data[k]=128+86*q+41*r;sun.data[k+1]=156+65*q+34*r;sun.data[k+2]=201+32*q+22*r;
  moon.data[k]=8+17*q+13*r;moon.data[k+1]=13+18*q+13*r;moon.data[k+2]=23+21*q+14*r;
  sun.data[k+3]=moon.data[k+3]=Math.round(252*sat(a))
 }
 day.putImageData(sun,0,0);dusk.putImageData(moon,0,0);
 return {sun:day.canvas,moon:dusk.canvas,mix:mistSheet(w,h)}
}
// The lower bounds are outside the visible sky. Within each bound sample
// the original plate to separate the exact pixels of leaves, flags, finials,
// snow line and roof edges. Only the silhouette is retained, never its RGB.
const heavens={stars:[],visibility:0,x:0,y:0};
function buildHeavens(){
 const h=heavens,w=world.width,rows=906,g=mistSheet(w,rows,true);
 g.drawImage(world,0,0);const px=g.getImageData(0,0,w,rows),b=px.data;
 const ridge=[
  [348,208],[378,234],[388,309],[400,318],[520,329],[575,331],[715,329],[841,324],[855,150],
  [955,137],[1036,118],[1050,75],[1082,66],[1095,50],[1210,15],
  [1369,27],[1391,68],[1395,116],[1400,240],[1435,245],[1442,164],[1457,84],
  [1462,73],[1652,71],[1692,124],[1741,145],[1812,157],[1840,221],
  [1874,242],[1940,212],[1955,199],[2086,194],[2123,188],
  [2136,199],[2212,136],[2304,160],[2320,199],[2446,195],
  [2450,104],[2494,75],[2526,38],[2620,3],[2810,28]
 ];
 let index=1;
 for(let x=0;x<w;x++){
  const wx=WEST+x*span/w;
  while(index<ridge.length-1&&wx>ridge[index][0])index++;
  const [a,r]=ridge[index-1],[d,v]=ridge[index],end=lerp(r,v,(wx-a)/(d-a));
  for(let y=0;y<rows;y++){
   const j=4*(y*w+x),wy=y+high;
   let alpha=1;
   if(wx<348)alpha=Landmarks.skyAlpha(wx,wy);
   else if(wy>end)alpha=0;
   else if(wy>(wx<1040?-190:-95)){
    const B=b[j+2],R=b[j],G=b[j+1];
    // Cool blue sky and warm, low clouds behind the canopy. A fixed
    // vertical fade here exposes the original daylight at the horizon.
    const blue=smooth((B-114)/43)*smooth((B-G+16)/22);
    const warm=smooth((B-111)/29)*smooth((G-120)/32)*smooth((B-G+76)/23);
    alpha=Math.max(blue,warm);
    // At the peepal the snow-free ridge is blue, the setting sky rose.
    // Follow this colour transition all the way down to the last gap.
    if(wx<852&&wy>266)alpha*=1-smooth((wy-266)/18)*(1-smooth((R-174)/30));
    if(wx>1040&&alpha>0&&wy<end-18&&G>135&&B>133)alpha=1;
   }
   b[j+3]=Math.round(alpha*255)
  }
 }
 // The eastern terracotta glints can have the same colour as the sky.
 // Keep only openings connected to the space above the rooftops here.
 // The peepal canopy and western railings retain their enclosed gaps.
 const lo=Math.ceil((1050-WEST)*w/span),top=-95-high,cols=w-lo;
 const pending=new Uint32Array(cols*(rows-top));
 let head=0,tail=0;
 function visit(n){
  const j=n*4;
  if(b[j+3]>24&&b[j+1]){b[j+1]=0;pending[tail++]=n}
 }
 for(let x=lo;x<w;x++)visit(top*w+x);
 while(head<tail){
  const n=pending[head++],x=n%w;
  if(x>lo)visit(n-1);
  if(x+1<w)visit(n+1);
  if(n>=(top+1)*w)visit(n-w);
  if(n+w<w*rows)visit(n+w)
 }
 for(let y=top;y<rows;y++)for(let x=lo;x<w;x++){
  const j=(y*w+x)*4;
  if(b[j+1])b[j+3]=0
 }
 g.putImageData(px,0,0);h.mask=g.canvas;
 let state=313;
 const rand=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 h.stars=Array.from({length:485},()=>[WEST+rand()*span,rand()*870-611,rand()**3,rand()*7,rand()*1.8+.9]);
 const disk=mistSheet(128,128),r=disk.createRadialGradient(37,31,8,62,62,62);
 r.addColorStop(0,'#fffef0');r.addColorStop(.78,'#e7eced');r.addColorStop(1,'#abbcce');
 disk.fillStyle=r;disk.beginPath();disk.arc(64,64,60,0,TAU2);disk.fill();disk.clip();
 for(let i=0;i<135;i++){
  disk.fillStyle='rgba(64,93,119,'+(.026+rand()*.097)+')';disk.beginPath();
  disk.arc(rand()*128,rand()*128,1+rand()**3*13,0,TAU2);disk.fill()
 }
 h.disk=disk.canvas;
 // Sample the same alpha field that is displayed over the disc.
 for(const bank of skyWind.bank){
  const pixels=bank.moon.getContext('2d').getImageData(0,0,448,144).data;
  bank.opacity=new Uint8Array(448*144);
  for(let i=0;i<bank.opacity.length;i++)bank.opacity[i]=pixels[4*i+3]
 }
 const scale=h.scale=graphics?zoom:.684,mini=mistSheet(Math.ceil(span*scale),Math.ceil(rows*scale));
 mini.imageSmoothingQuality='high';mini.drawImage(h.mask,0,0,span*scale,rows*scale);h.mask=mini.canvas;
 h.layer=mistSheet(Math.ceil(W*scale)+5,Math.ceil(rows*scale))
}
// The period is longer than the full street plus a whole sprite. Both
// endpoints of the wrap are beyond the visible world, even at its limits.
function cloudLeft(center,width,speed,elapsed=skyWind.elapsed){
 const period=span+width+130;
 return WEST-width-65+(center-WEST+width*.5+65+elapsed*speed)%period
}
function drawBanks(k,top,bottom,light){
 const tint=Math.round(100*(night+(1-night)*rain.cover*.56));
 if(skyWind.tint!==tint){
  for(const {sun,moon,mix} of skyWind.bank){
   mix.globalCompositeOperation='copy';mix.globalAlpha=1-tint/100;mix.drawImage(sun,0,0);
   mix.globalCompositeOperation='lighter';mix.globalAlpha=tint/100;mix.drawImage(moon,0,0);
   mix.globalAlpha=1
  }
  skyWind.tint=tint
 }
 for(const [n,x0,cy,w,z,alpha,speed] of streams){
  const bank=skyWind.bank[n],left=cloudLeft(x0,w,speed),y=cy-z/2;
  const strength=sat(alpha*(1.27+.45*night+.29*rain.cover));
  if(left<cam+W+3&&left+w>cam-3&&y<bottom&&y+z>top){
   k.globalAlpha=strength;k.drawImage(bank.mix.canvas,left,y,w,z)
  }
  if(!light)continue;
  for(let i=-2;i<=2;i++){
   const u=Math.floor((heavens.x+9*i-left)*448/w),v=Math.floor((heavens.y-y)*144/z);
   if(u>=0&&u<448&&v>=0&&v<144)light*=1-strength*bank.opacity[u+448*v]/1275
  }
 }
 k.globalAlpha=1;return light
}
// Altitude, midday, twilight, rain and moonlight. Use one world gradient
// from behind Kasthamandap to the eastern roofs throughout the whole cycle.
const airStops=[
 [0,[40,100,176],[66,78,125],[46,57,80],[1,2,6]],
 [.45,[73,139,220],[95,104,151],[65,77,100],[2,4,10]],
 [.64,[100,160,235],[164,129,146],[86,98,121],[5,11,23]],
 [.82,[156,191,240],[232,154,120],[112,122,144],[12,22,40]],
 [1,[232,218,219],[244,184,137],[135,142,161],[19,30,48]]
];
function skyGradient(k){
 const sky=k.createLinearGradient(0,high,0,330);
 const warm=smooth(night/.43),dark=smooth((night-.31)/.69);
 for(const [pos,day,evening,gray,moon] of airStops){
  const rgb=day.map((v,i)=>Math.round(lerp(lerp(lerp(v,evening[i],warm),gray[i]*(1-.41*night),rain.cover),moon[i],dark)));
  sky.addColorStop(pos,'rgb('+rgb.join(',')+')')
 }
 return sky
}
// Deepen the painted distance behind the skyline without burying the
// foreground masonry in the same night shadow. These two windows contain
// only the distant landscape, with a feather toward the town and roofline.
function valleyAir(){
 const depth=smooth((night-.15)/.85);
 if(!depth)return;
 c.save();c.globalAlpha=depth;
 for(const [x,top,w,h,r] of [[-646,151,615,303,48],[371,212,474,198,22]]){
  if(x>cam+W||x+w<cam)continue;
  const key=x<0?'himalaya':'peepal';
  if(!heavens[key]){
   const v=mistSheet(w,h),tone=v.createLinearGradient(0,0,0,h);
   tone.addColorStop(0,'#06132a00');
   tone.addColorStop(.19,x<0?'#09142c55':'#06132a39');
   tone.addColorStop(.48,x<0?'#08152c68':'#0411279a');
   tone.addColorStop(.79,x<0?'#06132744':'#0713286e');
   tone.addColorStop(1,'#07152a00');
   v.fillStyle=tone;v.fillRect(0,0,w,h);
   const edge=v.createLinearGradient(0,0,w,0);
   edge.addColorStop(0,'#0000');edge.addColorStop(r/w,'#000');edge.addColorStop(1-r/w,'#000');edge.addColorStop(1,'#0000');
   v.globalCompositeOperation='destination-in';v.fillStyle=edge;v.fillRect(0,0,w,h);
   heavens[key]=v.canvas
  }
  c.drawImage(heavens[key],x,top)
 }
 c.restore()
}
function nightSky(){
 const h=heavens,f=waterFrame;
 h.visibility=f.moonlight=0;
 const cover=smooth(rain.cover);
 valleyAir();
 // Align the crop, mask, stars and gradient to one world pixel grid.
 const b=h.scale,k=h.layer,x=-337,y=-18;
 h.x=f.moonX=x;h.y=y;
 const sx=Math.max(0,Math.round((cam-WEST)*b)-2);
 const sy=Math.max(0,Math.floor((-padY-liftView-high-4)*b));
 const left=WEST+sx/b,top=high+sy/b;
 const end=cam<847&&cam+W>350?332:249;
 const pixelW=Math.min(k.canvas.width,h.mask.width-sx),pixelH=Math.min(h.mask.height-sy,Math.ceil((end-top)*b),Math.ceil(855*b));
 if(pixelH<=0)return;
 const key=[Math.floor(t*(graphics?30:cover>.95?15:18)),sx,sy,pixelH,night,cover].join('/');
 if(key!==h.frameKey){
 h.frameKey=key;h.power=0;
 k.save();k.beginPath();k.rect(0,0,pixelW,pixelH);k.clip();

 k.setTransform(b,0,0,b,-b*left,-b*top);
 k.fillStyle=skyGradient(k);k.fillRect(left-2,top-2,W+12,pixelH/b+5)
 if(cover<.999&&night>.46){
  for(const [sx,sy,r,j,speed] of h.stars){
   const xx=sx,yy=sy;
   if(xx<cam||xx>cam+W||yy<top||yy>298)continue;
   const show=smooth((night-.64+.43*r)/.28)*(1-cover);
   if(show<.001)continue;
   k.globalAlpha=show*(.64+.19*sin(t*speed+j)+.08*sin(3.12*t+j))*(.43+.56*r);
   k.fillStyle=j>5?'#ffe9bc':'#ebf6ff';k.beginPath();k.arc(xx,yy,.67+.87*r,0,TAU2);k.fill();
   if(r>.77){k.globalAlpha*=.29;k.fillRect(xx-3.5,yy-.47,7,.94);k.fillRect(xx-.45,yy-3.5,.90,7)}
  }
  const phase=smooth((night-.46)/.48)*(1-cover);
  k.globalAlpha=phase;
  const halo=k.createRadialGradient(x,y,19,x,y,53);
  halo.addColorStop(0,'#dbebff30');halo.addColorStop(.23,'#7399d219');halo.addColorStop(1,'#3f6faa00');
  k.fillStyle=halo;k.fillRect(x-75,y-75,150,150);
  k.drawImage(h.disk,x-25,y-25,50,50);
  h.power=phase
 }
 h.power=drawBanks(k,top,top+pixelH/b,h.power);
 k.globalCompositeOperation='destination-in';k.resetTransform();
 k.drawImage(h.mask,sx,sy,pixelW,pixelH,0,0,pixelW,pixelH);k.restore()
 }
 h.visibility=f.moonlight=h.power;
 c.save();
 if(flash>0)c.drawImage(k.canvas,0,0,pixelW,pixelH,left,top,pixelW/b,pixelH/b);
 else{
  const scale=c.getTransform().a;
  c.resetTransform();
  c.drawImage(k.canvas,0,0,pixelW,pixelH,Math.round((WEST-cam)*scale)+sx*scale/b,
   Math.round((high+Math.round(liftView)+padY)*scale)+sy*scale/b,pixelW*scale/b,pixelH*scale/b)
 }
 c.restore();
 if(h.visibility*rain.damp>.01){
  c.save();c.globalCompositeOperation='screen';c.strokeStyle='#c6deff';c.lineWidth=.94;
  for(const r of surfaces){
   if(!cueRows.has(r.name)||r.l>cam+W||r.r<cam)continue;
   c.globalAlpha=.41*rain.damp*h.visibility*(1-(r.light||0));c.beginPath();
   for(let xx=r.l;xx<r.r-4;xx+=9.4){if(cos(xx*2.76)<-.29)continue;
    c.moveTo(xx,r.y-2);c.lineTo(xx+1.9,r.y-6-3*sin(xx*.6))}
   c.stroke()
  }
  c.restore()
 }
}

function startSky(){

 skyWind.bank=Array.from({length:4},(_,i)=>bakeMist(i));

}
function paintBackground(){
 world=Landmarks.compose(images.courtyard);startSky();buildHeavens();
 garland=document.createElement('canvas');
 garland.width=30;garland.height=208;
 const g=garland.getContext('2d');
 g.fillStyle='#77412b';g.fillRect(14,0,2,201);
 for(let j=0;j<14;j++){
  const x=15+1.35*cos(7*j),y=8+j*14.4;
  const bloom=g.createRadialGradient(x-3,y-4,0,x,y,10);
  bloom.addColorStop(0,j%3?'#ffd361':'#ffbd3a');bloom.addColorStop(.56,j%3?'#d87912':'#ce580e');bloom.addColorStop(1,'#7e3517');
  g.fillStyle=bloom;g.beginPath();
  for(let i=0;i<20;i++){
   const a=i*pi*.1,r=i%2?8:10.8;
   g.lineTo(x+r*cos(a),y+r*sin(a))
  }
  g.closePath();g.fill()
 }
}
let backdrop=null;
function drawPlate(scale,pan){
 if(!backdrop||backdrop.scale!==scale){
  const plate=document.createElement('canvas');
  plate.width=Math.ceil(span*scale);plate.height=Math.ceil((750-high)*scale);
  const g=plate.getContext('2d',{alpha:false});
  g.imageSmoothingQuality='medium';
  g.drawImage(world,0,0,plate.width,plate.height);
  g.save();g.setTransform(scale,0,0,scale,-WEST*scale,-high*scale);
  court(hiti.x,hiti.y,hiti.u,true,g);g.restore();
  backdrop={plate,scale}
 }
 if(flash>0){const p=backdrop.plate;c.drawImage(p,WEST,high,p.width/scale,p.height/scale);return}
 c.save();c.resetTransform();
 c.drawImage(backdrop.plate,Math.round((WEST-cam)*scale),Math.round((high+pan+padY)*scale));
 c.restore()
}
function marketWind(){
 const v=breeze.force,x=X(737),y=Y(467);
 if(cam<x+80&&cam+W>x-26){
  // Individual foreground strands pivot at the nail. No sampling of the wall, roof or tree.
  const wake=hero.interact*(1-smooth(Math.hypot(hero.x-x,hero.y-y)/140));
  for(let j=0;j<8;j++){
   const len=[35,43,56,65,68,61,55,42][j];
   c.save();c.translate(x+7*j,y+.9*sin(2*j));
   c.rotate(-(.015+.101*v+.17*wake)*(.8+.51*sin(2.6*t-.51*j)+.2*cos(4.2*t-.35*j)));
   c.globalAlpha*=1-.57*rain.cover;c.drawImage(garland,-3.9,0,7.8,len);c.restore()
  }
 }
}
function airMotes(){
 c.save();c.fillStyle='#ffe9ab';
 for(let i=0;i<(40);i++){
  const x=WEST+((i*317.48+t*(5+i%6)+32*breeze.angle+18*sin(t*1.3+i))%span);
  if(x<cam||x>=cam+W)continue;
  const y=32+(i*38.48)%556+20*sin(t*.69+i);
  c.globalAlpha=.36+.27*cos(i*4+2*t);c.beginPath();c.arc(x,y,.64+.68*(i%4)/3,0,pi*2);c.fill()
 }
 c.restore()
}

// In the software fallback a stationary night view can reuse the opaque
// painted buildings and dusk wash. Mobile props and the sky remain live.
let useBase=false;
function nightBase(scale,pan){
 const key=[cam,pan,Math.round(hero.x/3),Math.round(hero.y/3),scale,night,rain.cover,...stalls.map(doorOnHouse)].join('/');
 let sheet=nightBase.sheet;
 if(!sheet||sheet.canvas.width!==canvas.width||sheet.canvas.height!==canvas.height){
  sheet=nightBase.sheet=mistSheet(canvas.width,canvas.height)
 }
 const main=c;
 if(sheet.key!==key){
  c=sheet;c.setTransform(main.getTransform());
  try{
   drawPlate(scale,pan);
   if(rain.cover>.99)overcast();
   closedShops();Landmarks.view();dusk();sheet.key=key
  }finally{c=main}
 }
 c.save();c.resetTransform();c.drawImage(sheet.canvas,0,0);c.restore();
 c.save();c.globalAlpha=.34;marketWind();c.restore()
}

function draw(){
 movingLights.length=0;if(graphics)graphics.start();
 if(demo){studyView();finishFrame();return}
 let pan=Math.round(liftView);
 const scale=canvas.width/1280*zoom;c.setTransform(scale,0,0,scale,-cam*scale,(pan+padY)*scale);
 if((750+padY+pan)*scale<canvas.height){
  c.fillStyle='#151321';c.fillRect(cam,749,W+2,720/zoom-748-padY-pan)
 }
 if(flash>0){
  let scale=1+.022*sin(pi*flash/.41);c.translate(hero.x,hero.y-67);c.scale(scale,scale);c.translate(-hero.x,67-hero.y)
 }
 useBase=!graphics&&(night===1&&rain.cover===0||rain.cover===1&&!!sceneWeather)&&
  flash<=0&&Math.abs(hero.vx)<.1&&hero.ground&&Math.abs(cam-(nightBase.lastCam??cam))<.0001;
 nightBase.lastCam=cam;
 if(useBase)nightBase(scale,pan);
 else{
  if(rain.cover<.999||!backdrop||backdrop.scale!==scale){drawPlate(scale,pan)}
  overcast();closedShops();Landmarks.view();marketWind()
 }
 worldFrame();
 drawContact();
 c.save();c.globalAlpha=(1-.84*night)*(1-.61*rain.cover);
 for(let j=0;j<(14);j++){
  let x=WEST+(175*j+t*(23+j*.6)+breeze.angle*18+30*sin(j+t))%span,y=(j*193+t*(19+j*.36))%732-184;
  c.save();c.translate(x,y);c.rotate(j+t*1.6);c.fillStyle=j%2?'#d98138c4':'#dca345cc';c.beginPath();c.ellipse(0,0,4+sin(t+j),1+Math.abs(.7*sin(t*.6+j)),0,0,2*pi);c.fill();c.restore()
 }
 c.restore();StreetLife.air();StreetLife.lightning();finishFrame();hud();
}
function paused(){return !ready||document.hidden||!$('archive').hidden||!$('help').hidden||!$('inspect').hidden}
function show(id){clearInput();$(id).hidden=false}
function closeTop(){for(let id of ['inspect','archive','help'])if(!$(id).hidden){$(id).hidden=true;break}}
function resume(){
 if(original){cam=original.cam;liftView=original.liftView;hero=original.hero;items=original.items;original=null;practice=false;toast=0;$('status').hidden=true;clearInput()}
}
function tryIt(id){
 if(!practice)original={hero,items,cam,liftView};
 practice=true;cam=160;liftView=0;hero=spawn();hero.x=750;items=[{id,x:750+reach(G),y:G,i:0}];clearInput();
 $('archive').hidden=$('inspect').hidden=true;$('status').hidden=true;toast=0;
}
let tab=-1;
const groups=['Residents','Animals','Carryable','Market','Scenery'];
function inspect(row){
 const [id,name,role,g,url,src]=row;
 $('modelPicture').src=sources[id];$('modelPicture').alt=name;assign('modelName',name);
 assign('category',groups[g]+(g===0?'  ·  '+role:''));
 const d=[
  'Shared body rig with a fitted portrait, Newar clothing and a movement cycle.',
  'Animal study for the streets, rooftops and skies over Maru.',
  'Practice lifting, walking and setting down this item. A shared two-handed pose holds the load. Small goods travel in a basket.',
  'A market object you can place, move and resize in the square.',
  'Part of the Blender environment collection. The tablet scene uses a painted backdrop.'
 ][g];
 assign('descr',d+(!url?' Modeled for HITI.':''));
 $('ref').hidden=!url;
 if(url){$('ref').href='https://grab3d.com/models/'+url+'/';assign('ref',(g===0?'Grab3D portrait base · ':'Grab3D · ')+src+' ↗')}
 $('try').hidden=g!==2;$('try').onclick=()=>tryIt(id);
 $('place').onclick=()=>{closeTop();closeTop();placeModel(id)};
 show('inspect');document.querySelector('.detail').scrollTop=0;
}
function renderCards(){
 $('tabs').replaceChildren();$('cards').replaceChildren();
 ['All',...groups].forEach((name,i)=>{
  let el=document.createElement('button');el.textContent=name+'  '+catalog.filter(r=>!i||r[3]===i-1).length;el.className=i-1===tab?'on':'';
  el.onclick=()=>{tab=i-1;renderCards()};$('tabs').append(el);
 });
 let q=$('search').value.toLowerCase().trim();
 for(let r of catalog){
  if(tab!==-1&&r[3]!==tab||!r.join(' ').toLowerCase().replaceAll('-',' ').includes(q.replaceAll('-',' ')))continue;
  let b=document.createElement('button');b.className='card';b.dataset.id=r[0];
  let im=new Image();im.alt='';im.src=sources[r[0]];let n=document.createElement('span'),line=document.createElement('small');
  n.textContent=r[1];line.textContent=r[2];b.append(im,n,line);b.onclick=()=>inspect(r);$('cards').append(b);
 }
 if(!$('cards').children.length)assign('cards','No matches. Try another name or choose All.');
 $('cards').scrollTop=0;
}
function book(){renderCards();show('archive')}
$('open').onclick=book;$('search').oninput=renderCards;$('how').onclick=()=>{show('help');$('guidepanel').scrollTop=0};
document.querySelectorAll('.close,#back').forEach(b=>b.onclick=closeTop);
$('restart').onclick=()=>{reset();closeTop()};
$('resume').onclick=resume;
$('act').onclick=act;$('drop').onclick=put;
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',clearInput);
function press(k){
 keys[k]=true;if(k==='v'){toggleRate();return}
 if(k==='arrowdown'||k==='s'){
  if(hero.climb)leaveLip(hero,false);
  else if(hero.ledge)launch()
 }else if([' ','arrowup','w','z'].includes(k))launch();
 else if(['shift','c'].includes(k))boost();
 else if(k==='e')act();else if(k==='q')put();else if(k==='m')book()
}
window.addEventListener('keydown',e=>{
 let k=e.key.toLowerCase();
 if(k==='f3'){e.preventDefault();if(!e.repeat)meter($('monitor').hidden);return}
 if(demo){if(k==='escape')detail('');return}
 if(k==='escape'){if(editing&&!paused())endEdit();else closeTop();return}
 if(paused()||editing||e.ctrlKey||e.altKey||e.metaKey)return;
 if(!['arrowup','arrowleft','arrowright','arrowdown','a','d','w','s','e',' ','q','m','z','c','shift','v'].includes(k))return;
 e.preventDefault();if(!e.repeat)press(k)
});
window.addEventListener('keyup',e=>delete keys[e.key.toLowerCase()]);
const touches=new Map();
function releasePointer(e){
 let touch=touches.get(e.pointerId);if(!touch)return;
 let {k,b}=touch;touches.delete(e.pointerId);
 if(![...touches.values()].some(a=>a.k===k)){
  delete keys[k];b.classList.remove('pressed')
 }
}
for(let [id,k] of [['down','s'],['goL','a'],['goR','d'],['jump',' '],['fast','c'],['act','e'],['drop','q']]){
 let b=$(id);
 b.onpointerdown=e=>{
  if(paused()||editing||demo)return;e.preventDefault();b.setPointerCapture(e.pointerId);
  touches.set(e.pointerId,{k,b});b.classList.add('pressed');
  press(k);

 };
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=releasePointer;
 b.onclick=e=>{if(!e.detail&&!paused()){press(k);delete keys[k]}};
 b.oncontextmenu=e=>e.preventDefault()
}
window.addEventListener('blur',()=>{for(let {b}of touches.values())b.classList.remove('pressed');touches.clear();clearInput()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();for(let {b}of touches.values())b.classList.remove('pressed');touches.clear()}});
$('meter').onclick=()=>meter($('monitor').hidden);
window.addEventListener('resize',resizeScene);
$('weather').onclick=()=>{
 if(sceneWeather){selectWeather('');notify('Weather · Auto',1.15);return}
 rain.mode=(rain.mode+1)%3;
 if(rain.mode===1)rain.until=0;
 if(!rain.mode&&rain.age<0)rain.until=40+Math.random()*46;
 const mode=['Auto','Rain','Clear'][rain.mode];
 $('weather').title='Weather · '+mode;
 $('weather').setAttribute('aria-label','Weather '+mode);
 $('weather').dataset.mode=mode;notify('Weather · '+mode,1.15)
};
for(const [label,value] of [['day',0],['night',1]])$(label).onclick=()=>{
 if(sceneWeather)selectWeather('');setTime(value)
};
canvas.onpointerdown=e=>{if(demo)return;
 if(paused())return;
 if(editing){drag=e.pointerId;canvas.setPointerCapture(drag);dragged(e);return}
 if(hero.action)return;
 const r=canvas.getBoundingClientRect(),x=cam+(e.clientX-r.x)*W/r.width,y=(e.clientY-r.y)*720/zoom/r.height-Math.round(liftView)-padY;
 if(!hero.held&&x>435&&x<642&&y>392&&y<502){detail('gita');return}
 if(!hero.held){
  const o=items.filter(o=>!o.done&&Math.abs(y-o.y+32)<62&&Math.abs(o.x-x)<49).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
  if(o){pick(o);return}
 }
 if(canHelp()&&Math.abs(x-incident.x)<65){lendHand();return}
 if(y>392&&onSquare())order(x,y);
};
const smallGoods={'butter-lamp':[.23,.084],bell:[.29,.105],lantern:[.28,.103],hammer:[.365,.043],carrot:[.26,.04],'chili-pepper':[.24,.036],onion:[.212,.052],radish:[.25,.04],tomato:[.23,.047],'oil-lamp':[.26,.086],teapot:[.208,.052],cabbage:[.239,.08]};
// Derive the lit edge from the flower silhouette, leaving transparent petals intact.
function flowerRim(im){
 if(flowerRim.tile)return flowerRim.tile;
 const tile=flowerRim.tile=document.createElement('canvas');tile.width=tile.height=256;
 const g=tile.getContext('2d');
 g.drawImage(im,0,0,256,256);g.globalCompositeOperation='destination-out';g.drawImage(im,6,8,256,256);
 g.globalCompositeOperation='source-in';g.fillStyle='#ffdb89bf';g.fillRect(0,0,256,256);
 g.globalCompositeOperation='destination-over';g.drawImage(im,0,0,256,256);
 return tile
}
function cargo(id,x,y,u){
 if(id==='flowers'){
  halo(x-2,y-3,20,.16,'#ffb958');c.drawImage(flowerRim(images[id]),x-.19*u,y-.19*u,.38*u,.38*u);return
 }
 if((id==='gagri'||id==='bell')&&u<140){
  halo(x-3,y-6,20,.17,'#ffb146');Motion.objectMetal(id,x,y,id==='gagri'?u*.96:u*.912);return
 }
 const mini=smallGoods[id];
 if(!mini){c.drawImage(images[id],x-.19*u,y-.19*u,.38*u,.38*u);return}
 let h=.4*u,w=mini[0]*u,im=images.basket;
 c.drawImage(im,x-h*.5,y-h*.465,h,h);
 c.drawImage(images[id],x-w/2,y-w/2-mini[1]*u,w,w);
 c.drawImage(im,0,im.height*.34,im.width,im.height*.66,x-h*.5,y-h*.125,h,h*.66);
}
function placeModel(id){
 const g=byId[id][3],air=['swallow','black-kite','bat','cloud','paper-kite','kite','paper-flags'].includes(id);
 const w=({dog:140,cat:97,rat:48,anvil:121,'oak-tree':538,'maple-tree':500,'market-stall':398,'market-cart':305,'paper-flags':555,'cloud':438,'leaf':45,'pati':600,'torana':488,'basket':59,'paper-kite':103,'kite':115,'bamboo-stalk':308,'garland':162,'marbles':40,'brick-wall':365,'ball':49})[id]||[253,68,63,154,236][g];
 prop={id,g,w,air,scale:1,x:cam+846,y:air?209:G-Math.round(liftView),f:1};
 editModel();
}
function drawProp(){
 const a=prop,w=a.w*a.scale;
 if(editing)ring(a.x,a.y,Math.min(104,w*.31+13),.9);
 if(a.g===0&&a.id==="person12")still(12,a.x,a.y,w/2.36,a.f);else if(a.g===0)person(+a.id.slice(6),a.x,a.y,w,a.f);
 else if(a.g===1)animal(a.id,a.x,a.y,w,a.f,a.air?4.8:2.2,a.air);
 else sprite(a.id,a.x,a.y,w,a.f,a.air?0:.367,1,!a.air);
}
function editModel(){
 clearInput();editing=true;drag=null;$('status').hidden=true;
 $('player').classList.add('editing');$('editor').hidden=false;assign('edtitle',byId[prop.id][1]);resizeProp(0);
}
function endEdit(){
 editing=false;drag=null;clearInput();$('player').classList.remove('editing');$('editor').hidden=true;
}
function resizeProp(n){
 prop.scale=clamp(Math.round((prop.scale+n)*10)*.1,.3,Math.min(3,Math.floor(6650/prop.w)*.1));
 assign('percent',Math.round(prop.scale*100)+'%');
}
function dragged(e){
 if(!editing||e.pointerId!==drag)return;
 const r=canvas.getBoundingClientRect();
 prop.x=cam+clamp(W*(e.clientX-r.x)/r.width,32,W-32);
 prop.y=clamp(-Math.round(liftView)-padY+720/zoom*(e.clientY-r.y)/r.height,prop.air?62:465,prop.air?520:606);
}
canvas.onpointermove=dragged;
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null;
$('edit').onclick=editModel;$('endEdit').onclick=endEdit;
$('grow').onclick=()=>resizeProp(.1);$('shrink').onclick=()=>resizeProp(-.1);$('flip').onclick=()=>{prop.f*=-1};$('wipe').onclick=()=>{endEdit();prop=null};

let nextPaint=0;
function loop(ms){
 if(!paused()){
  const delta=(ms-prev)/1000;
  if(delta>0)update(clamp(delta,.0001,.094));
  if(ms+.65>=nextPaint){
   budget(lastPaint?(ms-lastPaint)/1000:0);lastPaint=ms;
   draw();
   nextPaint=nextPaint&&ms-nextPaint<16?nextPaint+1000/60:ms+1000/60
  }
 }else nextPaint=lastPaint=0;
 prev=ms;requestAnimationFrame(loop)
}
window.addEventListener('pagehide',e=>{if(!e.persisted){graphics?.dispose();graphics=null}});
reset();

let nLoaded=0,total=Object.keys(sources).length;
for(let id in sources){
 let im=new Image();images[id]=im;
 im.onload=()=>{$('load').value=100*++nLoaded/total;
 if(nLoaded===total){ready=true;paintBackground();
 resizeScene();drawPlate(canvas.width/1280*zoom,0);stormPlate();floorMaps();
 try{graphics=MaruRenderer.create(canvas,location.hash==='#gpu')}catch(e){console.warn('Canvas renderer',e);$('film')?.remove()}
 resizeScene();draw();$('boot').hidden=true;prev=performance.now();requestAnimationFrame(loop)}};
 im.onerror=()=>{$('boot').textContent='Unable to open '+id+'. Open the full HTML file in your browser.'};
 im.src=sources[id];
}
