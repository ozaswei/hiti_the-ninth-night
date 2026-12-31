// Maru's courtyards, roofline and open sky. Footfalls, wingbeats, banking,
// wet fur and attention advance with the simulation, never the draw rate.
(()=>{
'use strict';
const {PI,sin,cos,exp,min,max,abs,hypot}=Math,TAU=2*PI;
const clamp=(x,l=0,h=1)=>min(h,max(l,x));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=u=>{u=clamp(u);return u*u*(3-2*u)};
const approach=(a,b,n)=>a+clamp(b-a,-n,n);
const sizes=[1,.82,.34,.88,.84,.32];
// Species, body length scale, wingbeat radians/sec, plumage and secondary
// colours. Kites ride thermals, swallows skim, and bats dart at dusk.
const plumage={
 pigeon:[1.05,29,'#747685','#c9c8be','#303247','#37636b','#933f2d'],
 myna:[.87,32,'#744225','#c39869','#251e21','#201b20','#ffba24'],
 sparrow:[.57,51,'#8f5a34','#efcf9d','#473024','#8d5c3f','#ae7342'],
 crow:[1.36,20,'#252633','#71717b','#10111e','#67626a','#141421'],
 bulbul:[.8,34,'#754933','#e8daba','#2f2024','#281e1c','#110f15'],
 kite:[1.23,6,'#533422','#a67d5c','#2e2222','#65452f','#e59842'],
 swallow:[.61,35,'#222e44','#ebe4ce','#152441','#8e4031','#171e2c'],
 bat:[.67,54,'#37252f','#5d3d48','#18152b','#3c2635','#1d1727']
};
const stations=[
 ['pigeon',397,869],['pigeon',440,873],['pigeon',575,839],
 ['pigeon',1130,848],['pigeon',1156,837],['myna',732,846],
 ['myna',1274,860],['sparrow',701,831],['sparrow',786,826],
 ['crow',272,584],['crow',1443,440],['bulbul',309,548],
 ['swallow'],['swallow'],['swallow'],['swallow'],['kite'],['kite']
];
function startBird(b){
 const i=b.i, [kind,x,y]=stations[i]||['bat'];
 b.kind=kind;b.station=x;b.base=y;b.wild=true;
 if(x!=null){b.x=b.perch=x;b.y=y;b.v=i%2?-8:8}
 b.glide=0;b.flight=b.flight||0;b.peck=0;b.lean=0;
 b.twitch=0;b.loft=0;b.wind=0;b.feet=0
}
function birdStep(b,p,s,dt){
 if(!b.wild)startBird(b);
 const {i,kind}=b,t=s.clock,bat=kind==='bat',kite=kind==='kite';
 const sun=bat?smooth((s.night-.58)*4):smooth((s.light-.15)*2.5);
 const active=sun*(1-smooth((s.wet-.29)*1.45));
 b.alpha=mix(b.alpha,active,min(1,dt*1.34));
 const prevY=b.y,prevX=b.x;
 if(b.station){
  // Flight uses an explicit takeoff / cruise / approach. The perch stays
  // fixed during a scare, so a flock does not drift through a building.
  const ground=b.base>790,foot=clamp(b.perch,360,1450);
  const danger=hypot(p.x-b.x,p.y-49-b.y)<(p.cutting?187:abs(p.dx)>135?118:71);
  const bounds=ground?[361,1453]:[100,1770];
  // Repeated impacts must not rewind an arc or make its height undefined.
  if(b.flying){b.flight=b.remaining;b.flee=0}
  if(!b.flight&&danger)b.flight=2.8+(i%4)*.27;
  if(b.flight>0&&!b.flying){
   const sign=b.flee||Math.sign(b.x-p.x)||1;
   let end=b.x+sign*(225+24*(i%4));
   if(end<418||end>1445)end=b.x-sign*285;
   b.depart=b.x;b.fromY=b.y;b.endX=clamp(end,372,1450);
   b.take=b.flight;b.v=sign*180;b.flee=0
  }
  if(b.flight>0){
   b.flight=max(0,b.flight-dt);b.remaining=b.flight;
   const u=clamp(1-b.flight/b.take);
   const bound=ground?foot:b.station;
   const back=smooth((u-.43)/.57),go=1-(1-clamp(u/.56))**2;
   b.x=mix(mix(b.depart,b.endX,go),bound,back);
   b.y=mix(b.fromY,b.base,back)-(ground?271+21*(i%5):124)*sin(PI*u)**.89
      +12*sin(i+9*u)*sin(PI*u);
   b.flying=b.flight>0;b.loft=sin(PI*u);b.peck=0;
   b.glide=smooth((u-.17)/.12)*(1-smooth((u-.57)/.12))
  }else{
   const small=kind==='sparrow'||kind==='bulbul',beat=t*(small?6.9:2.7)+i*3.11;
   const seek=ground?foot+sin(.71*t+i*11)*15:b.station;
   const moving=abs(seek-b.x)>1.7,hop=small&&moving?max(0,sin(beat)):0;
   const walk=(small?42*hop:kind==='myna'?27:17)*dt;
   if(moving)b.x=clamp(approach(b.x,seek,walk),...bounds);
   b.y=b.base-hop*(small?5:2);
   b.peck=ground?smooth((sin(beat*1.42)-.27)*2.4)*(1-hop):0;
   b.feet+=abs(b.x-prevX)*.64;b.loft=0;b.glide=0;b.flying=false;
   if(!ground&&sin(beat*.42)>.995)b.v=cos(beat*.2)>0?1:-1
  }
  if(abs(b.x-prevX)>dt*2)b.v=(b.x-prevX)/dt;
  else if(!b.flying)b.v=Math.sign(b.v)||1
 }else{
  const speed=kite?44:bat?135:166;
  const a=1+i*.63,loop=t*(bat?2.6:kite?.32:1.04)+i*1.8;
  b.wind=mix(b.wind,s.wind*(bat?.085:.14),min(1,dt*2.5));
  const target=(i%2?-1:1)*speed*(1+.17*cos(loop))+b.wind;
  b.v=mix(b.v,target,min(1,dt*2.7));
  b.x=(b.x+dt*b.v+2150)%2050-100;
  const height=kite?208+(i%2)*80:bat?322+i%6*46:300+(i%4)*41;
  b.y=height+(bat?36:kite?26:68)*sin(loop)+12*cos(a+loop*2.4);
  b.glide=bat?0:kite?.9+.1*cos(loop):smooth(1.7*sin(t*2.15+i));
  b.flying=true;b.loft=1
 }
 b.lean=mix(b.lean,clamp((b.y-prevY)/max(1,dt*170),-.44,.53),min(1,dt*13));
 b.twitch=sin(i+t*3.47)*.085;
 b.phase+=dt*plumage[kind][1]*(1+.05*sin(i*12)+.07*s.gust)
}
if(window.Street)window.Street.prototype.flock=function(p,dt){
 for(const b of this.birds)birdStep(b,p,this,dt);
 for(let i=0;i<this.animals.length;i++){
  const a=this.animals[i],v=abs(a.v),z=sizes[i],speed=v/z;
  const m=a.bodyMotion??={q:i*.47,top:0,rest:0,drink:0,yaw:a.face,wag:i,breathe:i,pace:0,lastY:a.y,tilt:0};
  const spring=1-exp(-dt*12),urgent=smooth((speed-105)/170);
  m.pace=mix(m.pace,smooth(v/48),spring);
  m.top=mix(m.top,urgent,spring);
  m.stride=43+39*m.top;
  m.q+=v*dt/(z*m.stride);
  m.wag+=dt*(a.panic?13:abs(a.x-p.x)<132?10:4.2);
  m.rest=mix(m.rest,a.rest?1:0,1-exp(-dt*4));
  m.drink=mix(m.drink,a.drinking?1:0,1-exp(-dt*6.4));
  m.tilt=mix(m.tilt,clamp((a.y-m.lastY)/max(.001,dt*260),-.72,.72),spring);
  m.lastY=a.y;
  m.yaw=approach(m.yaw,a.face,dt*11);
  m.breathe+=dt*(3.5+2.9*m.pace)
 }
};

// Fur and feather albedo. The atlas gives each rigid segment an independent
// texture. Origins are joint sockets in the original 1774 x 887 coordinates.
// Feet, lower limbs, flight feathers and membranes are built at their joints.
const pelts={
 dog:{cx:293,cy:236,unit:.111,base:26.1,leg:14.8,
  hide:['#f1c388','#b97a40','#74422a','#f4e6cf','#ae8a65'],
  body:[82,214,126,173,219,153,357,134,408,139,475,152,533,174,486,288,460,310,402,322,307,342,233,280,197,295,154,315,124,313,96,294,85,271],
  head:[391,149,457,69,456,12,641,14,647,180,547,178,521,259,477,254,417,192],joint:[465,173],
  tail:[30,26,264,15,261,153,178,156,172,114,155,117,135,155,168,182,137,227,36,242],root:[126,190]},
 cat:{cx:931,cy:282,unit:.106,base:20.3,leg:11.7,
  hide:['#e4a066','#bb682d','#6f361f','#fff1de','#af8a72'],
  body:[736,263,777,210,872,184,1019,204,1073,194,1123,258,1090,350,1052,360,968,368,872,361,829,335,801,341,770,334,744,314],
  head:[1023,208,1072,155,1102,105,1210,112,1210,253,1132,271,1114,310,1080,301,1052,235],joint:[1098,228],
  tail:[671,4,834,4,832,95,762,95,755,135,784,193,816,219,787,262,674,227],root:[768,227]},
 rat:{cx:1555,cy:389,unit:.117,base:9.5,leg:8.8,
  hide:['#997151','#74523a','#472f27','#ddaa86','#82584c'],
  body:[1407,375,1476,309,1604,303,1665,348,1666,394,1636,439,1535,458,1454,455,1427,440],
  head:[1605,344,1644,309,1758,326,1758,423,1675,423,1642,440,1606,419],joint:[1640,391],
  tail:[1200,451,1337,426,1411,410,1448,413,1449,448,1368,464,1200,487],root:[1434,432]}
};
// Left side, crown, right side, sole, breast pivot, throat pivot and nape.
const perches={
 pigeon:[3,588,322,843,184,746,253,671,214,663],
 myna:[303,576,616,843,460,733,530,670,491,652],
 crow:[588,576,922,843,750,740,821,654,766,643],
 sparrow:[867,638,1153,839,1020,755,1083,704,1031,686],
 bulbul:[1132,578,1411,849,1285,738,1340,684,1290,686],
 kite:[1403,536,1774,844,1609,722,1693,630,1641,630]
};
function textures(source){
 if(!source?.width||!window.document?.createElement)return null;
 const out={},d=.6;
 function piece(points,cx,cy){
  let x=1774,y=887,r=0,b=0;
  for(let i=0;i<points.length;i+=2){
   x=min(x,points[i]);r=max(r,points[i]);y=min(y,points[i+1]);b=max(b,points[i+1])
  }
  const w=r-x,h=b-y;
  const tile=document.createElement('canvas');tile.width=Math.ceil(w*d);tile.height=Math.ceil(h*d);
  const t=tile.getContext('2d');
  t.imageSmoothingQuality='high';
  t.setTransform(tile.width/w,0,0,tile.height/h,-x*tile.width/w,-y*tile.height/h);
  t.beginPath();t.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)t.lineTo(points[i],points[i+1]);
  t.closePath();t.clip();t.drawImage(source,0,0,1774,887);
  return {tile,x:x-cx,y:y-cy,w,h}
 }
 // Tapered, prelit material samples. Only their bones move each frame.
 function strip(x,y,w,h,narrow,dim){
  const tile=document.createElement('canvas');tile.width=44;tile.height=74;
  const t=tile.getContext('2d'),l=22*narrow;
  t.beginPath();t.moveTo(0,22);t.quadraticCurveTo(0,0,22,0);t.quadraticCurveTo(44,0,44,22);
  t.lineTo(22+l,59);t.quadraticCurveTo(22+l,74,22,74);
  t.quadraticCurveTo(22-l,74,22-l,59);t.closePath();t.clip();
  t.drawImage(source,x*source.width/1774,y*source.height/887,w*source.width/1774,h*source.height/887,0,0,44,74);
  const shade=t.createLinearGradient(0,0,44,0);
  shade.addColorStop(0,'#1607166b');shade.addColorStop(.54,'#2f100100');shade.addColorStop(1,'#ffcb7910');
  t.fillStyle=shade;t.fillRect(0,0,44,74);
  if(dim){t.fillStyle='#220d1c61';t.fillRect(0,0,44,74)}
  return tile
 }
 for(const [k,o] of Object.entries(pelts)){
  out[k]={body:piece(o.body,o.cx,o.cy),head:piece(o.head,...o.joint),
   tail:o.tail&&piece(o.tail,...o.root)}
  if(k!=='rat'){
   const shin=k==='dog'?[405,286,39,158]:[1002,330,48,114];
   const thigh=k==='dog'?[115,186,86,124]:[763,236,79,112];
   const pastern=k==='dog'?[406,366,38,89]:[1005,385,46,65];
   out[k].limbs=[false,true].map(dim=>[strip(...thigh,.53,dim),strip(...shin,.62,dim),strip(...pastern,.85,dim)]);
   out[k].foot=k==='dog'?piece([399,449,445,444,480,470,470,488,399,488],421,463):
    piece([997,442,1044,447,1062,471,1061,486,999,486],1019,462)
  }
 }
 for(const [k,[l,t,r,b,x,y,u,v,n,j]] of Object.entries(perches)){
  const base=b-(k==='sparrow'?28:36);
  out[k]={body:piece([l,base,l,j-2,n,j-2,u+36,v+5,u+26,base,x+57,base,x+29,base-8,x-38,base-3,l,b],x,y),
   head:piece([n-19,t,r,t,r,v+18,u+27,v+30,u-12,v+42,n-24,j+22],u,v)}
 }
 return out
}
const cache=new WeakMap();
// Prepare a few small light passes the first time they are needed. Canvas
// filters on individually moving limbs would be expensive on mobile.
function material(tile,light){
 if(!light)return tile;
 const key='coat'+light;
 if(tile[key])return tile[key];
 const other=document.createElement('canvas');
 other.width=tile.width;other.height=tile.height;
 const ctx=other.getContext('2d');
 ctx.drawImage(tile,0,0);ctx.globalCompositeOperation='source-atop';
 if(light&8){
  const cream=ctx.createLinearGradient(0,0,0,tile.height);
  cream.addColorStop(0,'#fff1cb58');cream.addColorStop(.8,'#ffdda31c');
  ctx.fillStyle=cream;ctx.fillRect(0,0,tile.width,tile.height)
 }else if(light&4){
  ctx.fillStyle='#25222c75';ctx.fillRect(0,0,tile.width,tile.height)
 }
 if(light&3){
  const tint=ctx.createLinearGradient(0,0,0,tile.height);
  tint.addColorStop(0,['','#12274914','#10224b3b','#11284d50'][light&3]);
  tint.addColorStop(1,['','#1f132828','#211d345c','#0f152987'][light&3]);
  ctx.fillStyle=tint;ctx.fillRect(0,0,tile.width,tile.height)
 }
 tile[key]=other;
 return other
}
function makeWildlife(kit){
 const {c,oval,path,line,grad,art}=kit;
 const fur=art?.fauna;
 const atlas=cache.get(fur)||textures(fur);
 if(fur&&atlas)cache.set(fur,atlas);
 let lighting=0;
 function place(part,x,y,size,angle){
  c.save();c.translate(x,y);c.rotate(angle);
  c.drawImage(material(part.tile,lighting),part.x*size,part.y*size,part.w*size,part.h*size);c.restore()
 }
 function band(u,v,r,s,col){
  const dx=v[0]-u[0],dy=v[1]-u[1],len=max(.01,hypot(dx,dy));
  const a=dy/len,b=-dx/len;
  path([[u[0]+a*r,u[1]+b*r],[v[0]+a*s,v[1]+b*s],[v[0]-a*s,v[1]-b*s],[u[0]-a*r,u[1]-b*r]],col)
 }
 function bone(tile,a,b,width,offset){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  c.save();c.translate(...a);c.rotate(Math.atan2(-dx,dy));
  c.drawImage(material(tile,lighting),-width*.5,-offset,width,hypot(dx,dy)+offset+width*.32);
  c.restore()
 }
 function paw(root,foot,front,far,hide,bend,rat,cat,skin,pace){
  // Solve the elbow or stifle from the shoulder–carpus / hip–hock axis.
  // A separate third bone rolls the paw over its toes during push-off.
  const [light,coat,shade,sock,muted]=hide;
  const [fx,fy]=foot,hock=[fx-(front?.7:4.9)*(rat?.4:1)-bend*2,fy-(rat?2:front?4:6)];
  const dx=hock[0]-root[0],dy=hock[1]-root[1],u=hypot(dx,dy);
  const half=rat?3.5:cat?8.65:10.95;
  const arc=(front?-1:1)*min((front?1.1:3.4)+2*bend+1.6*pace,Math.sqrt(max(0,half*half-u*u*.25))*.83);
  const joint=[root[0]+dx*.5+arc*dy/(u||1),root[1]+dy*.5-arc*dx/(u||1)];
  const base=far?shade:coat,tip=far?muted:sock,w=rat?.54:cat?.87:1;
  if(skin?.limbs){
   const [thigh,calf,ankle]=skin.limbs[Number(far)];
   bone(thigh,root,joint,w*(front?7.7:12.6)*(far?.81:1),front?4:6);
   bone(calf,joint,hock,5.4*w,2.3);
   bone(ankle,hock,foot,4*w,1.9);
   place(skin.foot,fx,fy,.093*w,bend*.69);
   return
  }
  const radius=(front?3.2:4.55)*w,elbow=2.74*w;
  band(root,joint,radius,elbow,base);oval(...joint,elbow,elbow,base);
  band(joint,hock,elbow,1.55*w,base);
  oval(...hock,1.55*w,1.6*w,base);
  band(hock,foot,1.5*w,1.85*w,tip);
  if(!far){
   band([root[0]+1.2,root[1]], [joint[0]+w,joint[1]],radius*.48,.94,light);
   band([joint[0]+w,joint[1]], [hock[0]+w,hock[1]],.91,.39,light)
  }
  oval(fx+1.05,fy,2.95*w,1.42*w,tip);
  if(!far)line([[fx+2,fy-.3],[fx+2.5,fy+.9]],muted,.5)
 }
 function animal(a,s){
  if(a.alpha<.018)return;
  const i=s.animals.indexOf(a),id=max(0,i),rat=a.kind==='rat',cat=a.kind==='cat';
  lighting=Math.round(3*max(s.night||0,(s.wet||0)*.54))+(id===3?4:id===4?8:0);
  const z=sizes[id]||1,m=a.bodyMotion||{yaw:a.face,pace:0,q:0,top:0,stride:42,rest:0,wag:0,drink:0,breathe:0,tilt:0};
  const {pace,top,rest,drink}=m,dir=Math.sign(m.yaw)||a.face;
  const q=m.q*TAU,o=pelts[a.kind],skin=atlas?.[a.kind];
  const bob=(1.5*cos(2*q+.33)+1.94*top*cos(q))*(rat?.55:1)*pace;
  const y=-o.base+bob+.47*sin(m.breathe)+rest*(rat?1:cat?10:14)+4*drink;
  const shaking=(a.shake>0?sin(a.shake*PI):0);
  const pitch=m.tilt*.74+pace*(top*.13*sin(q)+.046*sin(q*2-.65))+drink*.27+shaking*.13*sin(42*s.clock);
  const turn=abs(m.yaw),side=.69+.31*turn;
  c.save();c.globalAlpha*=a.alpha;c.translate(a.x,a.y);
  c.scale(dir*z,z);c.lineCap=c.lineJoin='round';
  const leaping=cat&&a.climb>0&&a.climb<1;
  if(!leaping){
   oval(0,-.7,30*side,3.4,'#160f1d49');oval(0,-1,22*side,2.2,'#11091247')
  }
  const local=(x,v)=>[side*(x*cos(pitch)-v*sin(pitch)),y+x*sin(pitch)+v*cos(pitch)];
  // Overlapping diagonal beats turn into paired leads at gallop.
  function legs(far){
   for(let j=0;j<2;j++){
    const front=j===1,sign=front?1:-1;
    const phase=(m.q+(far?.5:0)*(1-top*.67)+(front?.5:0)+.082*top*j)%1;
    const support=.59-.30*top,load=min(1,phase/support);
    const raised=max(0,(phase-support)/(1-support));
    const travel=phase<support? .5-load :smooth(raised)-.5;
    const arc=leaping?sin(PI*a.climb):0;
    const bend=max(sin(PI*raised)*pace,arc*.7);
    const depth=sign*(far?1:-1)*(1.3+2.2*(1-turn));
    const root=local(sign*o.leg+depth*.4,1.5);
    const foot=[root[0]+sign*(1.2+rest*4+arc*8)+1.52*depth+travel*m.stride*support*pace*(1-arc),
     -1.36-(far?.65:0)-bend*(rat?3:6+top*7)+sign*arc*m.tilt*4];
    paw(root,foot,front,far,o.hide,bend,rat,cat,skin,pace);
    if(!far&&bend<.06&&!leaping)oval(foot[0],-.55,4.2,1.1,'#1c112071')
   }
  }
  legs(true);
  const tail=local((o.root?o.root[0]-o.cx:-125)*o.unit,o.root?(o.root[1]-o.cy)*o.unit:4.5);
  if(skin?.tail){
   const wag=cat?.39*sin(m.wag*.59):.23*sin(m.wag);
   place(skin.tail,...tail,o.unit,rat?.052*sin(m.wag):
    pitch+wag-(cat?.73:.49)*(rest+top*.45)-.11*abs(s.wind)/240)
  }else{
   c.beginPath();c.moveTo(...tail);
   c.bezierCurveTo(tail[0]-13,rat?-4:y-8,-34,rat?-2:y-34,-43+4*sin(m.wag),rat?-2+sin(q):y-17);
   c.lineWidth=rat?1.7:5;c.strokeStyle=rat?'#c99580':o.hide[1];c.stroke()
  }
  if(skin)place(skin.body,0,y,o.unit,pitch);
  else oval(0,y,21,8,grad(y-8,y+8,o.hide[0],o.hide[1],o.hide[2]));
  legs(false);
  const neck=local((o.joint[0]-o.cx)*o.unit,(o.joint[1]-o.cy)*o.unit);
  const shake=shaking*.32*sin(s.clock*42+1);
  const gaze=pitch*.7+.047*sin(m.breathe+1)+.08*cos(q)*pace+shake+drink*.62;
  const hy=neck[1]+3*rest+10*drink;
  if(skin){
   place(skin.head,neck[0],hy,o.unit,gaze);
   if(drink>.8){
    const reach=1+2*max(0,sin(s.clock*15));
    line([[neck[0]+12,hy+9],[neck[0]+10,hy+11+reach]],'#c57464',1.37)
   }
  }else{
   oval(neck[0]+4,hy-3,7,7,o.hide[0]);oval(neck[0]+8,hy-3,1,1,'#130e14')
  }
  c.restore()
 }
 // The two wingbones fold on the upstroke. A depth offset foreshortens
 // the far wing and fans the primaries at a different angle on each bank.
 function wing(b,side,feather){
  const k=b.kind,bat=k==='bat',kite=k==='kite',swift=k==='swallow',q=b.phase;
  const glide=b.glide||0,bank=.25*sin(.94*b.i+q*.054);
  const span=kite?31:swift?24:bat?18:20;
  const rise=(1-glide)*sin(q)+glide*.12+side*bank;
  const fold=(1-glide)*max(0,cos(q)),reach=1-fold*.38;
  const jointRise=rise-.21*cos(q)*(1-glide);
  const dx=side*(.77+.17*glide-.15*abs(rise));
  const root=[2,-1.7],wrist=[2+span*dx*.39,-span*(.45*rise+.12)];
  const outer=[span*(dx*reach-(swift?.47:kite?.10:.17)-.28*fold),-span*jointRise*reach];
  const color=side>0?feather[2]:feather[4];
  const edge=side>0?feather[4]:'#1c1825';
  const inner=[wrist[0]-4.5-side*2,wrist[1]+2.4];
  if(bat){
   c.beginPath();c.moveTo(...root);c.lineTo(...wrist);c.lineTo(...outer);
   for(let i=1;i<=3;i++){
    const f=i/3;
    c.quadraticCurveTo(mix(outer[0],-7,f-.17)+2,mix(outer[1],2,f-.17)-1,
      mix(outer[0],-7,f)-2*sin(PI*f),mix(outer[1],2,f)+sin(PI*f)*.8)
   }
   c.closePath();c.fillStyle=edge;c.fill();
   line([root,wrist,outer],color,.8);return
  }
  const count=kite?7:swift?2:5;
  const shade=c.createLinearGradient(...root,...outer);
  shade.addColorStop(0,color);shade.addColorStop(.38,feather[2]);
  shade.addColorStop(.62,feather[4]);shade.addColorStop(1,edge);
  const bendX=mix(wrist[0],outer[0],.44)+side*1.4;
  const bendY=mix(wrist[1],outer[1],.44)-1.3;
  c.beginPath();c.moveTo(...root);
  c.quadraticCurveTo(wrist[0]-side*1.5,wrist[1]-1,...wrist);
  c.quadraticCurveTo(bendX,bendY,...outer);
  c.quadraticCurveTo(outer[0]-2,outer[1]*.86+1.2,inner[0],inner[1]+1.6);
  c.quadraticCurveTo(inner[0]-1.3,inner[1]+2.4,-4,1.5);
  c.closePath();c.fillStyle=shade;c.fill();
  c.strokeStyle=edge;c.lineWidth=.31;c.stroke();
  // The long primaries rotate around the wrist, with shorter inner tips.
  // Their curved edges overlap on the thrust and separate on a glide.
  for(let i=0;i<count;i++){
   const u=i/count,fan=kite?8.5:swift?2.4:5.7;
   const tx=outer[0]-fan*u*abs(rise)-side*(kite?9:4)*u*u;
   const ty=outer[1]*(1-u*u*.31)+u*fan*(.46+glide*.55);
   const x=wrist[0]-4*u,y=wrist[1]+2*u;
   const len=max(1,hypot(tx-x,ty-y)),dx=(ty-y)/len,dy=(x-tx)/len;
   const cx=mix(x,tx,.58),cy=mix(y,ty,.58);
   c.beginPath();c.moveTo(x+dx,y+dy);
   c.quadraticCurveTo(cx+1.3*dx,cy+1.3*dy,tx,ty);
   c.quadraticCurveTo(cx-1.6*dx,cy-1.6*dy,x-dx,y-dy);
   c.closePath();c.fillStyle=i%2?edge:shade;c.fill()
  }
  if(k==='myna')band([wrist[0]-.45,wrist[1]],[inner[0]+.44,inner[1]],1.18,.54,'#e7e2d7');
  else if(k==='pigeon')band([wrist[0]-.48,wrist[1]],[inner[0]+.55,inner[1]],1.26,.65,'#bcc2d1');
  if(side>0)line([root,wrist],feather[3],.42)
 }
 function air(b,colors){
  const k=b.kind,bat=k==='bat',swift=k==='swallow',kite=k==='kite';
  c.rotate(b.lean||0);
  wing(b,-1,colors);
  if(atlas?.[k]){
   const [,,,,x,y,u,v]=perches[k],skin=atlas[k];
   const angle=kite?.66:.55,size=kite?.069:k==='sparrow'?.085:.068;
   const dx=(u-x)*size,dy=(v-y)*size;
   place(skin.body,0,0,size,angle);
   place(skin.head,cos(angle)*dx-sin(angle)*dy,sin(angle)*dx+cos(angle)*dy,size,.24);
  }else if(!bat){
   const tail=kite?17:swift?18:12,fan=kite?4.7:swift?5:3.1;
   path([[-4,-1.5],[-tail,-fan],[-tail+(swift?9:kite?3:0),0],[-tail,fan],[-4,1.5]],colors[4]);
   oval(0,0,7.5,2.52,colors[2]);oval(1,.75,5.8,1.9,colors[3]);
   oval(6,-.8,3,2.44,colors[5]);path([[7,-2],[11,0],[7,.2]],colors[6])
  }else{
   oval(0,0,6.5,2.65,colors[2]);oval(5,-.8,2.7,2.4,colors[5]);
   for(const x of [4,7])path([[x-1,0],[x-.5,-5],[x+2,-1]],colors[4]);
  }
  wing(b,1,colors)
 }
 function bird(b,s){
  if(b.alpha<.02)return;
  lighting=Math.round(3*max(s.night||0,(s.wet||0)*.54));
  const k=b.kind,h=plumage[k],birdSkin=atlas?.[k];
  if(!h)return;
  const face=Math.sign(b.v)||1;
  const z=h[0]*(b.flying?1-.37*(b.loft||0):1);
  c.save();c.translate(b.x,b.y);c.scale(face*z,z);c.globalAlpha*=b.alpha;
  c.lineJoin=c.lineCap='round';
  if(b.flying||!perches[k])air(b,h);
  else{
   const stride=abs(b.v)>3?1:0,peck=b.peck||0,phase=b.feet||0;
   const [, , ,bottom,x,y,u,v]=perches[k];
   const unit=k==='crow'?.093:k==='sparrow'?.126:.099;
   const hip=-(bottom-y)*unit+1.3*peck-.51*cos(phase*2)*stride;
   oval(0,0,11,1.65,'#21141d50');
   for(const d of [-1,1]){
    const step=sin(phase)*d*stride,foot=[3.7*step+1.3*d,-.5-2.2*max(0,d*cos(phase))*stride];
    if(foot[1]>-1.1)oval(foot[0],-.3,2.3,.72,'#160d16aa');
    line([[2*d,hip+2],[d-1,hip+5],foot,[foot[0]+2.6,foot[1]]],h[6],.84);
    line([[foot[0]-1.4,foot[1]+.36],foot,[foot[0]+2,foot[1]+.54]],h[6],.57)
   }
   const yaw=.88*peck+stride*sin(phase*2)*.066;
   if(birdSkin){
    place(birdSkin.body,0,hip,unit,yaw);
    const dx=(u-x)*unit,dy=(v-y)*unit;
    place(birdSkin.head,cos(yaw)*dx-sin(yaw)*dy,hip+sin(yaw)*dx+cos(yaw)*dy,unit,
     yaw+peck*.76+(b.twitch||0));
   }else{
    oval(0,hip,9,6,h[2]);oval(7,hip-6+peck*7,4,4,h[5]);
    path([[-13,hip+5],[3,hip-4],[6,hip],[-10,hip+6]],h[4]);
    path([[9,hip-6+peck*7],[14,hip-4+peck*7],[9,hip-3+peck*7]],h[6])
   }
  }
  c.restore()
 }
 return {bird,animal}
}
window.makeWildlife=makeWildlife
})();
