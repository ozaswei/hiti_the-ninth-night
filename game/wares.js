// The street's small objects are painted in local coordinates and cached at
// twice scene resolution. Moving parts use the same origins as the
// strike, spill and refill interactions in chapter.js and community.js.
(()=>{
'use strict';
const {sin,cos,PI,exp,abs,min,max}=Math,turn=2*PI;
const clamp=n=>min(1,max(0,n));
const shade='#21131a',edge='#ffe09b';
const bronze=['#442921','#ab5a25','#57301e','#c88637','#ffde88','#9a531f','#51251c','#d48836','#452923'];
const copper=['#71301a','#ffb977','#ae451b','#582018','#a8421e','#f28844','#ffdfaa','#c65620','#5f2920'];
const stone=['#37303b','#65535a','#42383d','#706064','#504445','#393546'];
const wood=['#351a19','#823f20','#512316','#b36b39','#4a251b'];
function makeWares(kit){
 const scene=kit.c;
 let c=scene,seed=668;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const slab=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 function fade(x,y,X,Y,colors){
  const g=c.createLinearGradient(x,y,X,Y);
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 const across=(x,w,palette=bronze)=>fade(x,0,x+w,0,palette);
 const down=(y,h,...colors)=>fade(0,y,0,y+h,colors);
 function finish(fill,ink,width){
  if(fill){c.fillStyle=fill;c.fill()}
  if(ink){c.strokeStyle=ink;c.lineWidth=width;c.stroke()}
 }
 function shape(pts,fill,ink,width=.68){
  c.beginPath();c.moveTo(...pts[0]);
  for(let i=1;i<pts.length;i++){
   const v=pts[i];
   if(v.length===2)c.lineTo(...v);
   else if(v.length===4)c.quadraticCurveTo(...v);
   else c.bezierCurveTo(...v)
  }
  if(fill)c.closePath();
  finish(fill,ink,width)
 }
 const line=(pts,color,width)=>shape(pts,null,color,width);
 function oval(x,y,w,h,fill,ink,width=.8,a=0){
  c.beginPath();c.ellipse(x,y,w,h,a,0,turn);finish(fill,ink,width)
 }
 function patina(x,y,w,h,count){
  for(let i=0;i<count;i++){
   slab(x+w*rnd(),y+h*rnd(),.2+rnd()*1.7,.2+rnd()*.6,i%2?'#fff9cd50':'#160d2445')
  }
 }
 function shadow(x,y,w,h){
  c.save();c.translate(x,y);c.scale(w,h);
  const g=c.createRadialGradient(0,0,.02,0,0,1);
  g.addColorStop(0,'#130f19ea');g.addColorStop(.58,'#22152489');g.addColorStop(1,'#20172800');
  slab(-1,-1,2,2,g);c.restore()
 }
 // Keep the material texture fixed to the object when the camera moves.
 // Two baked layers give the whole item the same evening cast as the square.
 const surface=globalThis.document?.createElement?()=>document.createElement('canvas'):
  typeof OffscreenCanvas==='function'?()=>new OffscreenCanvas(1,1):null;
 function cache(w,h,draw){
  let day,dusk;
  if(surface){
   day=surface();dusk=surface();
   day.width=w*2;day.height=h*2;dusk.width=w;dusk.height=h;
   c=day.getContext('2d');c.scale(2,2);c.translate(w/2,h-6);c.lineJoin='round';c.lineCap='round';
   draw();
   // A little reflected colour and stone grain sampled from the square
   // stops the metal, masonry and woven cane looking perfectly smooth.
   if(kit.art?.maru){
    c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=.137;
    c.drawImage(kit.art.maru,580,754,241,108,-w/2,6-h,w,h);
    c.restore()
   }
   const ctx=dusk.getContext('2d');ctx.drawImage(day,0,0,w,h);
   ctx.globalCompositeOperation='source-atop';ctx.fillStyle='#0d204788';ctx.fillRect(0,0,w,h);
   c=scene
  }
  return (s,x=0,y=0,reflected=false)=>{
   if(!day){
    c.save();c.translate(x,y);seed=668;draw();c.restore();return
   }
   const tint=min(.93,s.night+.32*s.cloud);
   c.drawImage(day,x-w/2,y-h+6,w,h);
   if(!reflected&&tint>.05){
    c.save();c.globalAlpha*=tint;c.drawImage(dusk,x-w/2,y-h+6,w,h);c.restore()
   }
  }
 }
 function reflected(s,picture,x,y,intensity=.28){
  if(s.damp<.1||!surface)return;
  c.save();c.translate(x,y);c.scale(1,-.29);
  c.globalAlpha*=s.damp*intensity*(1-.5*s.night);
  c.transform(1,0,sin(4*s.clock+x)*.046,1,0,0);
  picture(s,0,0,true);c.restore()
 }
 // Hammered rims are elliptical in the shop window. A second, offset rim
 // catches the reflection of the street under the bright lip of each bowl.
 function rim(x,y,r,h,palette,open=false){
  const color=across(x-r,r*2,palette);
  oval(x,y+1,r,h,color,shade);
  oval(x,y,r,h,open?'#32191b':color,color,1.65);
  line([[x-r,y],[x-r,y+h*1.3,x+r,y+h*1.3,x+r,y]],'#ffe5a6be',.55)
 }
 function vessel(x,y,r,tall,palette=copper){
  c.save();c.translate(x,y);c.scale(r/20,tall/53);
  const g=across(-20,40,palette);
  shape([[-11,0],[-19,-8,-25,-24,-13,-30],[-7,-33,-7,-39,-12,-47],
   [12,-47],[7,-39,7,-33,13,-30],[25,-24,19,-8,11,0],[4,3,-7,3,-11,0]],g,shade);
  c.save();c.clip();
  slab(-22,-49,44,54,down(-49,53,'#24151b35','#37170f61','#fff1ab4d','#f7852c03','#1b0e14a6'));
  patina(-21,-47,42,52,245);
  for(const [yy,r] of [[-33,12],[-29,16],[-27,18],[-10,19],[-8,17]]){
   line([[-r,yy],[0,yy+5,r,yy]],'#562515',1.25);
   line([[-r,yy-1],[0,yy+4,r,yy-1]],'#ffa957',.75)
  }
  for(let j=-7;j<=7;j++){
   const xx=Math.sin(j*.19)*19;
   line([[xx*.77,-26],[xx*1.1,-20,xx*.91,-11]],j%2?'#fff3cf6f':'#451c163d',.9)
  }
  oval(8,-23,2.8,1.85,'#fff7c9c5');oval(8,-20,1,1,'#fff2ca');c.restore();
  rim(0,-46,12,2.8,palette);rim(0,-49,13.3,2.6,palette,true);
  rim(0,0,12,1.6,palette);c.restore()
 }
 function tray(x,y,r,count){
  for(let i=0;i<count;i++){
   const v=y-i*3;
   shape([[x-r,v-5],[x-r*.64,v+1],[x+r*.64,v+1],[x+r,v-5]],across(x-r,2*r),shade);
   rim(x,v-5,r,2.5,bronze,i===count-1)
  }
 }
 function bead(x,y,r){
  oval(x,y,r,r,'#733f21',shade,.46);oval(x+.26*r,y-.29*r,.63*r,.63*r,'#f9c976');
  oval(x+.32*r,y-.4*r,.25*r,.25*r,'#fff1af')
 }
 const pots=cache(150,86,()=>{
  vessel(-11,-9,19,62,bronze);vessel(21,-4,24,53);
  tray(-44,-2,22,6);vessel(-12,0,12,29);tray(47,1,18,3)
 });
 const tools=cache(102,59,()=>{
  tray(-17,-5,26,4);vessel(16,-4,14,40,bronze);vessel(32,-2,10,23);tray(-3,1,17,2)
 });

 // A stepped stone hiti. The back panel, recessed niche and bronze spout
 // sit behind the water, and the final coping stones cast a lip over it.
 function ledge(w,y,h){
  shape([[-w+9,y-6],[w-9,y-6],[w,y],[-w,y]],down(y-6,6,'#897168','#baa285','#584a4e'),shade);
  slab(-w,y,w*2,h,down(y,h,'#957869','#5c4c4d','#40313a','#271f27'));
  for(let x=-w+8;x<w;x+=23){
   line([[x-4,y-5],[x,y],[x+.5,y+h]],'#2a2129',.9);
   line([[x+1,y],[x+1.5,y+h]],'#c5a78161',.8)
  }
  patina(-w,y-2,w*2,h+2,w*1.45)
 }
 function medallion(x,y,r){
  oval(x,y,r,r,'#472725','#c98640',.9);
  for(let i=0;i<10;i++){
   const v=i*turn/10;
   oval(x+.56*r*cos(v),y+.56*r*sin(v),.32*r,.105*r,'#dda35e',null,0,v)
  }
  bead(x,y,.31*r)
 }
 function spout(){
  c.save();c.translate(-18,-48);
  // Pushed-out bronze cheek, curled crest, raised eye and projecting jaw.
  shape([[-17,13],[-15,-5,-24,-19,-13,-17],[-8,-15,-14,-7,-5,-10],
   [0,-17,6,-16,7,-9],[14,-7,11,-1,20,-3],[24,-6,17,-7,21,-11],
   [30,-10,29,1,22,4],[25,13,16,10,10,11],[0,20,-9,8,-17,13]],
   down(-13,28,'#efb865','#6d3419','#b47038','#55261e','#926244'),shade,1.3);
  medallion(-9,1,7);
  line([[-13,-12],[-7,-4,-2,-14,3,-11]],'#663126',2);
  line([[-12,-13],[-6,-5,-2,-15,3,-12]],'#ffe496',.83);
  for(let i=0;i<6;i++)oval(-17+sin(i*1.5)*1.6,-10+4*i,1.2,1.9,'#f4b870','#672f24',.55);
  for(let i=0;i<4;i++)line([[-14+i*5,-9],[-7+i*4,-11,-6+i*4,-4]],'#ffca75',.94);
  oval(5,-4,4,3.4,'#372320','#f0bd68',1);oval(6,-4,1.2,1.5,'#ffe8ab');
  line([[10,-3],[18,3,25,-2,22,-8]],'#ffd58c',1.6);
  oval(16,6,7.5,3.4,'#100f18','#bb7540',1.4);
  for(const x of [10,18])shape([[x,3],[x+.5,8],[x+3,3]],'#f6cc8d');
  bead(0,7,2);bead(5,9,1.75);
  line([[-14,12],[-4,3,-2,16,5,11],[11,8,12,14,17,10]],'#63412e',1.9);
  line([[-14,11],[-4,2,-2,15,5,10],[11,7,12,13,17,9]],'#eca75e',.8);c.restore()
 }
 const basin=cache(176,109,()=>{
  ledge(78,-6,6);ledge(71,-12,6);
  shape([[-56,-24],[-50,-44],[-31,-47],[-27,-69],[0,-83],[27,-69],[32,-47],
   [52,-44],[56,-24]],across(-55,110,stone),shade,1.25);
  c.save();c.clip();patina(-56,-82,112,61,548);c.restore();
  shape([[-39,-24],[-31,-64],[0,-89],[29,-64],[34,-24]],across(-39,73,stone),shade);
  for(let i=0;i<4;i++){
   const w=37-i*3;
   line([[-w,-25],[-w+3,-64],[0,-88+i*4],[w-3,-64],[w,-25]],i%2?'#967660':'#302532',2)
  }
  shape([[-26,-27],[-24,-60],[0,-76],[24,-60],[26,-26]],down(-73,45,'#24191f','#36313c','#5b493f'),shade,1.3);
  medallion(0,-73,5);
  for(const side of [-1,1]){
   const x=side*42;medallion(x,-36,5);
   for(let i=0;i<4;i++)bead(x-side*(15-i),-60+i*7,1.6)
  }
  shape([[-68,-17],[-50,-30],[50,-30],[68,-17],[58,-11],[-58,-11]],'#86695d',shade);
  shape([[-59,-17],[-48,-26],[48,-26],[59,-17],[47,-13],[-47,-13]],
   down(-26,14,'#152333','#30505d','#759098','#363b4a'),'#302632');
  spout();
  for(let i=0;i<58;i++){
   const x=90*rnd()-45;
   slab(x,-25+10*rnd(),1+rnd()*6,.6,i%5?'#b4dedc70':'#ffc378b3')
  }
  line([[-67,-17],[-58,-12],[58,-12],[67,-17]],'#e4ba88',1.4)
 });
 function fountain(s){
  const t=s.clock,water=s.wet;
  shadow(552,846,94,9);reflected(s,basin,553,846,.25);
  c.save();c.translate(553,846);basin(s);
  const drift=s.wind*.008;
  for(let i=0;i<5;i++){
   const x=-4.2+i;
   line([[x,-41],[x+3,-40,x+drift+3,-18]],['#385569','#8db4c6','#f4fffa','#c4eef9','#5999ad'][i],1+water*.44)
  }
  for(let j=0;j<13;j++){
   const k=(t*2.4+j*.37)%1,x=drift+1+sin(9*j)*k*(8+water*5);
   oval(x,-18-14*k*(1-k),.45+k*.45,.55,'#e3fcffb9')
  }
  for(let j=0;j<3;j++){
   const u=(t*1.75+j/3)%1;
   c.save();c.globalAlpha*=1-u;
   oval(drift+1,-18,3+u*18,1+3*u,null,'#ddfbff',.91);c.restore()
  }
  if(water>.06)for(let j=0;j<8;j++){
   const a=(t*2+j*.407)%1;
   c.save();c.globalAlpha*=water*(1-a);
   oval(sin(71*j)*42,-19+cos(j*19)*3,2+6*a,1.6*a,null,'#d6f5fc',.8);c.restore()
  }
  c.restore()
 }

 function wheel(x,y){
  c.save();c.translate(x,y);
  oval(0,0,17,18,null,shade,6);oval(0,0,17,18,null,'#ac6438',3);
  for(let i=0;i<12;i++){
   const u=i*turn/12;
   line([[0,0],[16*cos(u),17*sin(u)]],'#341819',3);
   line([[0,-1],[16*cos(u),17*sin(u)-1]],'#aa5f2c',1.4)
  }
  oval(0,0,5,5,'#59271a',shade);bead(0,0,3.4);
  oval(0,0,18,19,null,'#e29c5f',.6);c.restore()
 }
 function basket(x,y,r,h){
  c.save();c.translate(x,y);
  shape([[-r,-h],[r,-h],[r*.82,0],[0,4,-r*.82,0]],across(-r,2*r,['#39211e','#ad6531','#81401d','#d99549','#4d271d']),shade);
  c.save();c.clip();
  for(let i=-10;i<=10;i++){
   const v=i*r*.1;
   line([[v,-h],[v*.79,3]],'#2c1713',1.9);
   line([[v+.67,-h],[v*.79+.67,3]],'#e9a15f',.83)
  }
  for(let j=-h;j<0;j+=2.8){
   line([[-r,j],[0,j+5,r,j]],'#2c171588',1.55);
   line([[-r,j-.8],[0,j+4.2,r,j-.8]],'#ffd084a1',.89)
  }
  patina(-r,-h,r*2,h,r*2);c.restore();
  rim(0,-h,r,2.6,['#994e25','#e49a40','#ad672c','#eeb469','#623e29'],true);
  c.restore()
 }
 // Marigold heads have dark centres and irregular rings of petals.
 function bloom(x,y,r){
  const hot=rnd()>.57;
  oval(x,y+r*.33,r,r,'#5922098a');
  oval(x,y,r,r,hot?'#b84708':'#a33a00','#672616',.45);
  for(let i=0;i<14;i++){
   const a=i*turn/14;
   oval(x+cos(a)*r*.64,y+sin(a)*r*.65,(.25+rnd()*.22)*r,.38*r,
    sin(a)>.12?(i%3?'#c74c09':'#9f2b01'):hot?'#ffc221':'#ff8b0b')
  }
  oval(x-.36,y-.42,r*.57,r*.5,hot?'#ff9714':'#f5750b');
  for(let i=0;i<8;i++)oval(x+(rnd()-.5)*r,y-.85+(rnd()-.5)*r,r*.1,r*.16,i%4?'#ffe67d':'#9b3604')
 }
 function mound(x,y,n){
  for(let j=0;j<n;j++){
   const k=7+j;
   for(let i=0;i<k;i++)bloom(x+(i-(k-1)*.5)*8.4,y+(j-n+1)*6+rnd()*2,4.7+rnd())
  }
 }
 function greens(x,y,n){
  for(let i=0;i<n;i++){
   const root=x+(i-(n-1)*.5)*9+rnd()*4;
   const dx=(rnd()-.5)*26;
   const top=y-9-rnd()*15;
   shape([[root-4,y+5],[root-7,y-14,root+dx,top],[root+dx+12,top+4,root+5,y+5]],
    down(top,y-top,'#b8aa31','#58812b','#344519'),'#242e17',.8);
   line([[root,y+5],[root+dx*.28,y-8,root+dx,top]],'#aec855',.8);
   c.save();c.translate(root,y+rnd()*6);c.rotate(.29+rnd()*.61);
   shape([[-4,-6],[-3,-12,4,-12,5,-6],[5,3,1,4,1,13],[-4,4,-6,0,-4,-6]],
    across(-4,8,['#85563b','#f7cf88','#fff3bc','#9a8b50']),'#432010',.6);
   for(let j=0;j<3;j++)line([[-3,-2+j*2],[0,-1+j*2]],'#84623684',.49);
   c.restore()
  }
 }
 const vegetables=cache(132,91,()=>{
  basket(-20,-6,38,26);greens(-20,-34,7);
  basket(27,0,29,17);mound(27,-19,1);
  for(let j=0;j<4;j++)bloom(j*10-54,2-rnd()*3,2.8)
 });
 function pottery(s){
  for(const [spr,x,y,w] of [[pots,78,874,82],[tools,310,858,54],[vegetables,1768,872,66]]){
   shadow(x,y,w,8);reflected(s,spr,x,y);spr(s,x,y)
  }
  c.save();c.globalAlpha*=.46+.25*sin(3*s.clock);
  for(const [x,y] of [[86,851],[66,833],[328,843]])oval(x,y,.84+s.damp,.9,'#fff6c4');
  c.restore()
 }
 const barrow=cache(172,99,()=>{
  wheel(-40,-17);wheel(37,-17);
  line([[-69,-38],[61,-39],[79,-36]],'#281a1a',6);
  line([[-69,-39],[61,-40],[79,-37]],'#a65e30',2);
  for(let j=0;j<3;j++){
   const y=-54+j*6;
   slab(-59,y,116,6,down(y,6,'#c17942','#753718','#48201d'));
   patina(-59,y,116,6,64)
  }
  for(const x of [-56,-37,0,37,55]){
   slab(x-2,-54,5,18,across(x-2,5,wood));bead(x,-50,1.5);bead(x,-40,1.5)
  }
  basket(1,-54,52,12);
  for(let j=0;j<11;j++)bloom(9*j-44,-66+rnd()*1.5,4.9);
  for(let j=0;j<6;j++)bloom(-49,-62+j*6,3.9)
 });
 const garlands=cache(150,106,()=>{
  mound(0,-68,4);
  for(const x of [-28,26])for(let j=0;j<11;j++){
   const a=j*PI/10;bloom(x-15*cos(a),-61+15*sin(a),3.65)
  }
 });
 function stall(s){
  const seller=s.people[13],r=seller.reaction;
  if(seller.alpha<.01)return;
  c.save();c.globalAlpha*=seller.alpha;
  const x=1584+(s.cart||0);
  shadow(x,866,84,10);reflected(s,barrow,x,866);
  c.translate(x,866);
  const dropped=r?.spill&&r.state!=='resume';
  if(dropped)c.rotate(.078*sin(r.time*25)*exp(-r.time*3));
  barrow(s);if(!dropped)garlands(s);
  if(s.wet>.1)for(let i=0;i<5;i++){
   const u=(s.clock*1.68+i*.29)%1;
   c.save();c.globalAlpha*=s.wet*(1-u);
   oval(i*24-49+u*s.wind*.023,-35+37*u*u,.63,1.25,'#e7f8ff');c.restore()
  }
  c.restore()
 }
 const rack=cache(122,92,()=>{
  for(const d of [-1,1]){
   const x=d*40;
   shape([[x-6,0],[x-3,-71],[x+4,-71],[x+6,0]],across(x-6,12,wood),shade);
   line([[x,-69],[d*20,-53]],'#2e1c1d',6);
   line([[x,-70],[d*20,-54]],'#bc7741',1.3);
   slab(x-9,-6,18,7,down(-6,7,'#c39e68','#685254','#241521'));
   for(const y of [-69,-53,-9])bead(x,y,2.1)
  }
  shape([[-55,-74],[-41,-72],[42,-72],[55,-74],[49,-65],[-49,-65]],
   down(-74,9,'#e29b50','#6f341c','#48201c'),shade,1);
  line([[-51,-72],[0,-68,51,-72]],'#ffc26d',1);
  patina(-52,-71,104,6,70)
 });
 const gong=cache(84,84,()=>{
  oval(0,-59,6,8,null,'#381a14',6);oval(0,-59,6,8,null,'#e4a252',2.8);
  const metal=across(-36,72);
  shape([[-9,-56],[-30,-52,-18,-28,-35,-13],[-25,-4,23,-4,35,-13],[18,-28,30,-52,9,-56]],
   metal,shade,1.1);
  c.save();c.clip();
  slab(-37,-57,74,52,down(-57,52,'#ec935e88','#00000000','#34191352','#cb854327','#37171238'));
  patina(-37,-56,74,49,414);
  for(let i=-7;i<=7;i++){
   const x=23*sin(i*.21);
   line([[x*.85,-52],[x*1.4,-49,x,-43]],'#f8c8788a',.9);
   bead(x,-38+2*cos(i*.21),1.05)
  }
  c.restore();
  rim(0,-54,11,2,bronze);
  for(const [r,y] of [[22,-42],[24,-39],[30,-19],[32,-17],[36,-12]]){
   line([[-r,y],[0,y+8,r,y]],'#482519',2.5);
   line([[-r,y-1],[0,y+7,r,y-1]],metal,1.8)
  }
  medallion(0,-27,7.3);
  oval(0,-10,35,4.4,down(-14,8,'#1c1216','#70361d'),metal,2.6);
  oval(0,-8,4.5,8,across(-5,10),shade);
  line([[-31,-8],[0,-2,31,-8]],edge,.69)
 });
 function bell(g){
  const s=g.street,elapsed=g.bellTime==null?Infinity:g.time-g.bellTime;
  const hit=elapsed>=0&&elapsed<2.4?exp(-3.5*elapsed):0;
  shadow(958,879,64,8);reflected(s,rack,958,879);rack(s,958,879);
  c.save();c.translate(958,811);
  c.rotate((hit?.24*hit*sin(24*elapsed):0)+s.wind*.000035);
  gong(s,0,68);
  if(hit){
   c.globalAlpha*=hit;
   oval(0,59,37,5,null,'#fff1a7',2);
   for(const d of [-1,1])line([[d*26,23],[d*28,42,d*34,53]],'#ffcc66',2)
  }
  c.restore()
 }
 return {pottery,fountain,stall,bell}
}
window.makeWares=makeWares
})();
