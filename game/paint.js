(() => {
'use strict';
const {sin,cos,abs}=Math;
const tau=Math.PI*2, gold='#ffcc78',white='#fff1d0',ink='#071425',teal='#89fff1';
const handFrames=[[380,3,810,504],[293,518,863,504]];
const cap=x=>Math.max(0,Math.min(1,x));
function painter(cv,art){
 let c=cv.getContext('2d',{alpha:false});
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
 function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
 function path(pts,fill,stroke,width=1){
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 const line=(pts,col,width)=>path(pts,null,col,width);
 function oval(x,y,r,h,color,border,lw=1){
  c.beginPath();c.ellipse(x,y,r,h,0,0,tau);
  if(color){c.fillStyle=color;c.fill()}
  if(border){c.strokeStyle=border;c.lineWidth=lw;c.stroke()}
 }
 function mark(x,y,r,fill,stroke,width=2){path([[x,y-r],[x+r,y],[x,y+r],[x-r,y],[x,y-r]],fill,stroke,width)}
 function glow(x,y,r,col,opacity=1){
  c.save();c.globalAlpha*=opacity;c.globalCompositeOperation='lighter';
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');
  box(x-r,y-r,2*r,2*r,g);c.restore()
 }
 function grad(y,y2,...colors){
  const g=c.createLinearGradient(0,y,0,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
 }
 function label(s,x,y,size,col=white,center=true,serif=false){
  c.save();c.textAlign=center?'center':'left';c.textBaseline='middle';
  c.font=(serif?'bold ':'600 ')+size+'px '+(serif?'Georgia,serif':'system-ui,sans-serif');
  c.shadowBlur=5;c.shadowColor='#010610';c.shadowOffsetY=2;
  c.fillStyle=col;c.fillText(s,x,y);c.restore()
 }
 function panel(x,y,w,h,col='#041223e8',border='#cf9857'){
  const a=9;path([[x+a,y],[x+w-a,y],[x+w,y+a],[x+w,y+h-a],[x+w-a,y+h],[x+a,y+h],[x,y+h-a],[x,y+a],[x+a,y]],col,border,1.5)
 }
 function tag(str,x,y,col=white){
  c.font='600 18px system-ui,sans-serif';const w=c.measureText(str).width+32;
  x=Math.max(w/2+6,Math.min(1434-w/2,x));panel(x-w/2,y-18,w,36,'#081728ed',col);
  label(str,x,y,18,col);mark(x,y+19,4,col,col)
 }
 function blade(x,y,s=1){
  c.save();c.translate(x,y);c.rotate(.76);c.scale(s,s);
  path([[-3,9],[-3,-13],[0,-21],[3,-13],[3,9]],white,'#ffac34',2);
  line([[-8,7],[0,10],[8,7]],gold,3);line([[0,10],[0,19]],gold,4);c.restore()
 }
 function lantern(x,y,s=1){
  c.save();c.translate(x,y);c.scale(s,s);oval(0,-15,4,5,null,gold,2);
  path([[-11,-8],[0,-15],[11,-8],[9,11],[12,15],[-12,15],[-9,11],[-11,-8]],'#b75410',gold,1.7);
  box(-7,-6,14,16,'#ffc949');oval(0,2,4,7,white);line([[-11,-7],[11,-7]],ink,1.5);
  glow(0,1,25,'#ff991d',.52);c.restore()
 }
 function coil(x,y){
  c.save();c.translate(x,y);c.rotate(.7);
  for(let j=0;j<3;j++)oval(0,0,10+j*3,14+j*3,null,j===1?'#ce7224':gold,2);
  line([[0,13],[13,12],[19,17]],gold,2);line([[-5,10],[3,21]],gold,3);c.restore()
 }
 let actor;
 function beginActor(x,y,density){
  if(!globalThis.document?.createElement)return;
  const ratio=Math.min(4,Math.max(2.5,Math.ceil(density*1.45)));
  if(!actor||actor.density!==ratio){
   const tile=document.createElement('canvas');
   tile.width=tile.height=284*ratio;
   const ctx=tile.getContext('2d');
   ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
   actor={tile,ctx,density:ratio}
  }
  actor.scene=c;actor.x=x;actor.y=y;c=actor.ctx;
  c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,284,284);
  c.translate(142-x,142-y);return actor
 }
 function endActor(layer,p,night){
  const {scene,tile,x,y,density}=layer;
  c.save();c.setTransform(density,0,0,density,0,0);
  c.globalCompositeOperation='source-atop';
  const shade=c.createLinearGradient(139-26*p.turn,110,148+20*p.turn,156);
  const dark=.05+.24*p.feetWet+.12*night;
  shade.addColorStop(0,'rgba(31,33,72,'+dark+')');
  shade.addColorStop(.54,'rgba(14,31,62,'+(.035+p.feetWet*.16)+')');
  shade.addColorStop(1,'rgba(24,17,43,'+dark+')');box(0,0,284,284,shade);
  if(p.reveal>.04){
   const pool=c.createRadialGradient(142+p.turn*37,129,1,142+p.turn*37,129,61);
   pool.addColorStop(0,'rgba(255,188,71,'+p.reveal*.29+')');pool.addColorStop(1,'#ff981300');
   box(0,0,284,284,pool)
  }
  c.restore();c=scene;
  c.save();c.shadowColor=night>.5?'#ffa34eb8':'#130d25b0';c.shadowBlur=3;
  c.drawImage(tile,x-142,y-142,284,284);c.restore()
 }
 const kit={get c(){return c},beginActor,endActor,art,oval,line,path,glow,lantern,box,grad};
 const body=window.makeRig(kit),town=window.makeSquare(kit,body);
 const geometry=window.makeDepth(kit);
 const festival=window.makeFestival(kit,town,body,{label,mark,panel,meter,tag});
 function ring(x,y,t,p){
  const active=p.swing?.x===x||p.zip?.x===x;
  const chosen=p.focus===x&&!active;
  const recent=p.lastHook===x&&p.rehook>0&&!active&&!chosen;
  const col=active?'#fffbdc':chosen?teal:recent?'#796455':'#d49957';
  c.save();c.translate(x,y);
  if(active)c.rotate(.115*sin(22*t+x)*Math.exp(-4*(p.swing?.t||0))+.11*(p.swing?.a||0));
  if(chosen||active)glow(0,0,43,'#42ffef',.48+.14*sin(t*5));
  oval(0,0,15,15,'#170e1ccc','#35190a',7);oval(0,0,15,15,null,col,3);
  oval(0,0,10,10,null,chosen?'#c0ffff':'#da8730',1.8);mark(0,0,4,col,col);mark(0,-19,5,ink,col);
  if(chosen){
   for(let i=0;i<3;i++){
    const u=t*2.5+i*tau/3;
    mark(23*cos(u),23*sin(u),2.8,'#f4fff4',teal,1)
   }
  }
  for(let i=-1;i<2;i++)line([[i*3,15],[i*4+3*cos(3*t)+5*(p.swing?.x===x?p.swing.a:0),27-Math.abs(i)*4]],'#ed6044',2);
  c.restore()
 }
 function street(g,ui){
  const p=g.p,t=g.time;
  town.sky(g);
  geometry.roofs(g);
  if(g.practice){
   if(p.reveal){
    const halo=c.createRadialGradient(p.x,p.y-55,30,p.x,p.y-55,158+g.spectral*362);
    halo.addColorStop(0,'#ffba5520');halo.addColorStop(1,'#05152c87');
    c.save();c.globalAlpha=p.reveal;box(0,-240,1860,1330,halo);c.restore()
   }
   for(const [x,y] of g.rings)ring(x,y,t,p);
   return
  }
  if(g.trial){festival.signs(g,ui);return}
  if(g.arena){visions(g);return}
  if(p.reveal){
   const shade=c.createRadialGradient(p.x,p.y-68,30,p.x,p.y-68,579);
   shade.addColorStop(0,'#ffcf6b12');shade.addColorStop(.43,'#2c1a310c');shade.addColorStop(1,'#01153687');
   c.save();c.globalAlpha=p.reveal;box(0,-260,1860,1400,shade);c.restore()
  }
  Maru.balconies.forEach(([x,r,y,secret],i)=>{
   if(!secret||!g.lights[i])return;
   c.save();c.globalAlpha=g.lights[i]*.9;
   // Old carved eaves appear piece by piece in the copper light.
   for(let n=0;n<10;n++){
    const u=(r-x)/10,m=x+n*u;
    c.globalAlpha=cap(g.lights[i]*1.95-Math.abs(n-4.5)*.2)*.91;
    const h=8+3*cos(t*2+n);
    path([[m+3,y+1],[m+u,y],[m+u+2,y+14],[m-3,y+14]],'#27465b','#82c7bd',1);
    oval(m+u*.5,y+14,u*.48,5,'#172735','#8adad9',1);
    oval(m+u*.5,y+13,2,2,teal);
    if(n%3===0)path([[m,y+19],[m+13,y+19],[m+5,y+30+h]],'#934935','#e9b66a');
    glow(m,y-h,17,'#80ffff',.3)
   }
   c.restore()
  });
  c.save();c.translate(958,811);c.rotate(g.bellTime?.16*sin((t-g.bellTime)*25)*Math.exp(-(t-g.bellTime)*3):0);
  oval(0,71,58,8,'#321d25a6');
  for(const j of [-1,1])line([[21*j,31],[33*j,70]],'#4c2116',10);
  path([[-29,6],[-27,38],[-38,53],[38,53],[27,38],[29,6]],grad(5,53,'#ffb867','#a23f1c','#ffc56c'),'#4a221a',3);
  oval(0,6,30,8,'#b5541c',gold,3);oval(0,5,22,4,'#542417');mark(0,28,10,'#642616',gold);c.restore();
  for(const [x,y] of g.rings){
   const yy=y-52;
   const twitch=g.impulses.find(v=>v.kind==='hook'&&v.x===x);
   c.save();c.translate(x,yy);c.rotate(Math.sin(t*2+x)*.07-g.street.wind*.00034+
    (twitch?.power||0)*.21*sin(24*(twitch?.t||0))*Math.exp(-5*(twitch?.t||0)));
   line([[-25,0],[25,0]],'#44220e',10);line([[-25,-3],[25,-3]],gold,2);
   line([[-19,2],[0,40],[19,2]],'#f0b964',2);
   lantern(0,12,1.1);c.restore();ring(x,y,t,p)
  }
  Maru.wicks.forEach(([x,y],i)=>{
   if(g.found[i])return;
   y+=6*Math.sin(t*3+i);
   if(g.wickLight[i]>0){
    c.save();c.globalAlpha=g.wickLight[i];glow(x,y,49,'#48ffef',.54);oval(x,y,17,20,null,teal,1);
    path([[x,y-16],[x+8,y],[x+5,y+8],[x,y+10],[x-6,y+8],[x-8,y+2]],teal);oval(x,y+3,4,6,'#fff');c.restore()
   }
  });
  for(let i=0;i<31;i++){
   const x=315+42*i,y=865+Math.sin(i*2)*6;const a=g.trail[i];
   if(!a)continue;c.save();c.globalAlpha=a;glow(x,y,24,'#5adacc',.55);oval(x,y,9,3,teal);oval(x+13,y,2,2,teal);c.restore()
  }
  if(g.clears.length&&p.y>808){
   const x=p.x<930?131:1510;
   if(Math.abs(p.x-x)<195)tag('Shop',x,736,teal)
  }
  const door=g.atDoor&&g.interaction?.kind!=='store';
  if(p.y>785&&p.x<810){
   mark(212,635+4*Math.sin(t*3),12,ink,gold);
   tag(door?ui.use+'  ·  '+(g.won?'Rematch':'Enter workshop'):'Copper workshop',212,589,door?teal:gold)
  }
  festival.signs(g,ui);
  if(g.street.people[13].reaction)return;
  if(g.atMarket)tag(ui.use+'  ·  Talk',1667,656,white);
  else if(p.x>1560&&p.y>810)tag('Market closed',1667,656,gold)
 }
 function visions(g){
  const a=g.arena,id=a.id,t=a.t,p=g.p;
  const epoch=id===10?a.phase:0;
  const index=id-1+epoch;
  const hues=['#085474','#502e18','#4d1933','#573431','#0b3855','#531625','#311435','#123735','#311822','#4b2524','#082448','#100f25'];
  box(205,180,1460,840,grad(180,1004,hues[index]+'de','#07182893','#00091aed'));
  box(205,180,1460,840,'rgba(0,4,33,'+a.light*.42+')');
  if(a.sky.includes('Storm'))box(205,180,1460,840,'rgba(185,223,255,'+Math.max(0,1-(t%4)*3)*.14+')');
  for(let j=0;j<6;j++){
   c.save();c.translate(350+j*220+sin(t+j)*91,737+32*cos(j+t));c.scale(1,.38);
   glow(0,0,302,'#90cbe4',a.fog*.27);c.restore()
  }
  const rain=a.wet>.08;
  for(let i=0;i<101;i++){
   const v=(t*(rain?446:24)+i*109)%690;
   const y=id===1?887-v:202+v,x=234+(i*269+sin(t*2+i)*19+t*195*a.wind)%1400;
   if(rain)line([[x,y],[x-3,y+16]],'rgba(200,237,255,'+a.wet*.58+')',1.5);
   else oval(x,y,1.3,1.3,'#ffcc7e7d')
  }
  for(const [x,y] of g.rings)ring(x,y,t,p);
  const sprite=(i,x,y,size,alpha=1,rot=0)=>{
   const cellW=362,cellH=i<4?352:i<8?354:370;
   c.save();c.globalAlpha*=alpha;c.translate(x,y);c.rotate(rot);
   c.drawImage(art.echoes,i%4*cellW,[0,354,716][Math.floor(i/4)],cellW,cellH,-size/2,-size/2,size,size);c.restore()
  };
  if(id===10&&!epoch)for(const j of [-1,1])sprite(9,a.x+j*193,a.y+23*sin(t*3+j),214,.36);
  if(id===4)for(const x of [528,1100,1430])sprite(3,x,743,91,.45-p.reveal*.42);
  if(id===5||epoch===1)box(210,845+sin(t)*18,1440,177,grad(810,972,'#25beed66','#111f3a'));
  glow(a.x,a.y,251,a.flash?'#60f9ff':'#ffa153',.38+a.flash);
  // Attach silk, fins, hanging roots, procession cords and hair to
  // the silhouette of each memory. The last three use separate anchors.
  const fittings=[
   [-.34,-.26,76,4,'#187879','#96f9d7'],[.21,-.16,83,4,'#89371e','#ffc767'],
   [-.24,.13,95,3,'#43382c','#7f8b41'],[.23,-.14,99,5,'#7f3225','#ffc870'],
   [-.18,-.12,138,8,'#16486d','#67d4df'],[.09,.01,130,10,'#9e221b','#ffaf57'],
   [.25,-.22,104,7,'#9e6637','#ffe3a1'],[.22,.11,114,5,'#163635','#6ce9bd'],
   [.03,-.04,129,7,'#a42f1e','#ffc068'],[-.19,-.02,124,12,'#751425','#f2a455'],
   [.18,-.25,181,6,'#141828','#51627d'],[-.13,-.04,164,14,'#811824','#ff9b4c']
  ];
  const actor=a.body||{},pre=actor.load||0,drive=actor.hit||0;
  const size=(id===10?355:284)+(index===11?53:7)*drive-6*pre;
  const rotation=actor.angle||0;
  const shadow=cap((a.y-338)/392);
  oval(a.x,877,59+shadow*64,5+shadow*9,'rgba(12,6,22,'+(.12+.3*shadow)+')');
  if(pre>.04){
   const hot=a.hidden?'#ff6554':'#ffce71';
   glow(a.x,a.y,189,hot,.21*pre);
   for(let j=0;j<9;j++){
    const q=t*1.8+j*tau/9;
    const reach=size*(.68-.23*pre);
    mark(a.x+reach*cos(q),a.y+reach*sin(q),3.7*pre,hot,hot)
   }
  }
  const [u,v,len,width,dye,trim]=fittings[index];
  const anchorX=a.x+size*(u*cos(rotation)-v*sin(rotation)),anchorY=a.y+size*(u*sin(rotation)+v*cos(rotation));
  const side=id===1||id===5||id===10?-1:1;
  body.streamer(a.fabric,anchorX,anchorY,len*1.26,width,dye,trim,.34*side,side*.8,880,a.light);
  sprite(index,a.x,a.y,size,.96,rotation);
  // Small props and trailing parts have their own trajectories.
  c.save();c.translate(a.x,a.y);c.rotate(rotation);c.scale(size/290,size/290);
  const ripple=(x,y,n,bias,col)=>{
   for(let i=0;i<n;i++){
    const u=(t*1.43+i/n)%1,dx=bias*u+9*sin(4*u+i);
    oval(x+dx,y+u*(65+91*drive),3*(1-u)+.45,4.1*(1-u)+.74,col)
   }
  };
  if(index===0){
   const tail=sin(6*t)*15;
   for(let j=0;j<3;j++){
    const silk=Array.from({length:14},(_,i)=>[-103+i*8, -51+j*7+sin(i*.27)*31+tail*i/12+8*sin(t*5-i*.53+j)]);
    line(silk,'#174749',3);line(silk,'#b4efd0',1)
   }
   ripple(83,56,9,63,'#9cedfaad')
  }else if(index===1){
   for(let i=0;i<5;i++){
    const u=(t*.88+i/5)%1;
    const x=-87+56*cos(i*5)-35*u*drive,y=-117+220*u*u;
    oval(x,y,2.7+6*abs(sin(i+t*7)),7,'#b37326',gold,1.7)
   }
  }else if(index===2){
   for(let j=0;j<8;j++){
    const x=-79+22*j,y=23+20*cos(j*.84);
    path([[x,y],[x+7,y-9-pre*15+4*sin(j+t*3)],[x+12,y+2]],'#caaa76','#39261a',1.65)
   }
  }else if(index===3){
   for(let j=0;j<4;j++)glow(88-28*j,-32-25*j,19+16*pre,'#ff8939',.36+.32*sin(t*4+j))
  }else if(index===4)ripple(-91,94,17,-68,'#8ee8ffbe');
  else if(index===5){
   const x=33-42*pre+54*drive;
   line([[35,15],[x,76]],'#452120',4);line([[35,15],[x,76]],gold,1);
   oval(x,80,9,10,'#b86b2b',gold,2)
  }else if(index===6)ripple(-90,-52,11,-72*drive,'#0d1024');
  else if(index===7)for(const d of [-1,1])glow(56*d,5+33*sin(t*5+d),47,'#92ffd1',.45+.4*d*sin(t*5));
  else if(index===8)ripple(32,-49,8,81,'#ffa750af');
  else if(index===9)oval(-24,83,19+19*pre,3+4*pre,null,'#ffe58d',1.5);
  else if(index===10)ripple(-62,-35,13,-53,'#c4f6ff9e');
  else if(!a.safe){
   for(let j=0;j<4;j++)line([[5+11*j,85],[8+10*j+17*sin(t*3+j),104],[72*cos(t+j),151]],'#fb5d587a',1.2);
   glow(19,70,37+39*drive,'#ff4039',pre*.76)
  }
  c.restore();
  body.streamer(a.fabric,anchorX,anchorY,len,width*.83,dye,trim,.19*side,.36*side,880,a.light);
  if(a.wet>.1){
   c.save();c.globalAlpha*=a.wet*.8;
   for(let j=0;j<12;j++){
    const dx=sin(j*147)*size*.29,dy=(t*240+31*j)%105;
    const y=a.y-size*.25+dy;
    line([[a.x+dx,y],[a.x+dx+2*a.wind,y+6]],'#c3f7ff8c',1.65)
   }
   c.restore()
  }
  if(a.hidden&&t-a.at<.78){
   const v=(t-a.at)/.78;oval(a.x,a.y,91+126*v,36+67*v,null,'rgba(255,113,75,'+(1-v)+')',4)
  }
  if(a.target){
   const x=a.target,y=a.ty;
   const color=['thread','wick'].includes(a.kind)?'#ff715f':a.safe?gold:teal;
   c.save();if(a.sealed)c.globalAlpha=.33;if(id===4)c.globalAlpha*=.12+.88*p.reveal;
   glow(x,y,94,color,.61);oval(x,881,71,10,'#1c4253b2',color,2);
   if(a.kind==='give'||a.kind==='loop'){
    oval(x,y-21,12,13,'#112331',color,2);oval(x,y+10,18,21,'#112331',color,1);
    oval(x,y,34,39,null,color,2)
   }else if(a.kind==='foot')sprite(7,x,y,69);
   else if(a.kind==='plate')oval(x,y,27,9,'#b25614',gold,4);
   else if(a.kind==='step')sprite(3,x,y,91);
   else if(a.kind==='parcel'){box(x-25,y-21,50,42,'#ba6930');line([[x,y-21],[x,y+21]],gold,5)}
   else if(a.kind==='wick'||a.kind==='thread'){
    line([[a.x,a.y+78],[x+8*sin(t*9),y-63],[x,y]],color,2+sin(t*17));
    mark(x,y,17,ink,color,4);glow(x,y,47,color,.8)
   }else if(a.kind==='pool'){oval(x,y,68,8,'#71ececf0',white,2)}
   else {oval(x,y,22,22,null,color,3);mark(x,y,9,color,color)}
   if(a.hold)oval(x,y,23+50*a.hold,23+50*a.hold,null,white,2);
   mark(x,y-56+6*sin(t*5),7,ink,color);c.restore()
  }
  if(a.carry){glow(p.x,p.y-127,34,gold,.7);mark(p.x,p.y-127,12,ink,gold)}
  for(const q of a.shots){
   const {x,y,r}=q;
   if(q.delay>0){
    const mx=q.vy?x:x+Math.sign(q.vx)*31;
    oval(mx,q.vy?882:y,34+q.delay*29,q.vy?9:35,null,'#ff8169',2);
    label(q.vy?'↓':q.vx>0?'›':'‹',mx,q.vy?764:y,39,'#ffb598');
    if(q.vy)box(x-36,356,72,527,grad(356,885,'#e8252900','#ff302747'));
    continue
   }
   glow(x,y,73,'#ff301c',.68);
   if(q.kind==='pole')line([[930,391],[x,y]],'#ffb560',8);
   if(q.kind==='runner')sprite(8,x,y-26,105);
   else if(q.kind==='ink'||q.kind==='blot')oval(x,y,r+18,r,'#201726','#ff896d',3);
   else if(q.kind==='tide'||q.kind==='wave')path([[x-r,y+r],[x,y-r],[x+r,y+r]],'#2a9dad','#ffbbaa',3);
   else if(q.kind==='coin')oval(x,y,r,r,'#af4e13',gold,4);
   else{mark(x,y,r,'#991e1f','#ffd7bb',3);mark(x,y,r*.48,'#ff8962',white)}
  }
 }
 function bowl(x,y){
  glow(x,y,80,'#ffac24',.67);
  c.save();c.translate(x,y);c.beginPath();c.arc(0,0,33,0,Math.PI);
  c.fillStyle=grad(0,30,'#ffb55a','#8d3811','#e27123');c.fill();c.strokeStyle=gold;c.lineWidth=2;c.stroke();
  oval(0,0,34,8,'#a64218',gold,3);oval(0,-1,28,5,'#ffb043');c.restore()
 }
 function fight(g){
  const b=g.boss,p=g.p,t=g.time,k=b.phase;
  c.drawImage(art.workshop,0,0,1440,810);
  box(0,0,1440,810,'rgba(4,12,42,'+(.22*g.ambience)+')');
  glow(1335,536,108,'#ff6c17',.45+.13*Math.sin(t*14));glow(532,280,80,'#7fbdff',.19);

  workshopRain(g);
  for(const [x,y] of g.rings)ring(x,y,t,p);
  if(k==='intro'){
   c.save();c.globalAlpha=cap((b.limit-b.t)*2);
   label('M A R U   /   T A M R A K A R   W O R K S H O P',720,215,17,gold);
   label('The Hollow Hands',720,268,47,white,true,true);
   c.restore()
  }
  if(k==='warn'||k==='fall'){
   const a=k==='fall'?1:b.t/b.limit;
   box(b.mark-110,220,220,403,grad(220,623,'#ff512000','rgba(255,44,19,'+(.13+a*.32)+')'));
   oval(b.mark,621,112,12,'#ff3a3040','#ff6755',3);
   oval(b.mark,621,112*(1-a),10,null,'#fff0bc',2.5);
   for(let j=-1;j<=1;j+=2)line([[b.mark+j*112,578],[b.mark+j*112,618]],'#ffbe82',3);
   tag('!',b.mark,435,'#ffb894')
  }
  for(const a of g.waves){
   const x=a.x,y=620;c.save();c.translate(x,y);c.scale(Math.sign(a.v),1);
   path([[-71,0],[-23,-10],[-33,-18],[-6,-11],[6,-39],[15,-17],[24,-2]],'#f84e1c','#ffdfa1',2);
   glow(0,-9,46,'#ff5924',.85);c.restore()
  }
  for(const i of [1-b.i,b.i]){
   const active=i===b.i,h=b.hands[i],x=h.x,y=h.y,open=active&&k==='open',cut=open&&b.hit===2;
   const visible=b.left>0?Math.max(p.reveal,cap(p.echo*4)):0;
   const width=open?241:active?229:194,height=width*.59;
   oval(x,621,width*.39,11,'#0104116b');
   if(b.left){
    for(const j of [-1,0,1]){
     const x1=x+j*66,y1=y-22;
     line([[x+j*92+26,0],[x1,y1]],'#070e1cba',3.8);
     if(visible&&!cut){
      c.save();c.globalAlpha=visible;
      c.setLineDash([14,6]);c.lineDashOffset=-t*27;
      line([[x+j*92+26,0],[x1,y1]],open?teal:'#ace4e6b8',2.2);c.setLineDash([]);c.restore()
     }
    }
   }
   body.streamer(h.fabric,x+(i?-1:1)*width*.28,y-32,105,6,'#922918','#ffd170',i?-.1:.1,0,617,g.ambience);
   const [sx,sy,w,hg]=handFrames[open?1:0];
   const since=Math.max(0,g.time-(h.crash??-10)),strike=Math.max(0,g.time-(h.lastCut??-10));
   const snap=(h.punch||0)*Math.exp(-strike*11)*sin(strike*30);
   const settle=sin(since*29)*Math.exp(-since*9);
   c.save();c.translate(x+snap*15*(h.side||1),y-Math.abs(settle)*13-6*snap);
   c.rotate(.13*snap+.05*settle);
   if(!i)c.scale(-1,1);
   if(!open)c.rotate(.09*Math.sin(t*3.2+i));
   if(!b.left)c.globalAlpha=.28;
   c.drawImage(art.hands,sx,sy,w,hg,-width/2,-height/2,width,height);
   c.restore();
   if(open&&!cut&&visible){
    c.save();c.globalAlpha=visible;const r=20+Math.sin(t*9)*3;
    glow(x,y-16,70,'#32efdf',.78);mark(x,y-16,r,'#081825c9',teal,3);
    line([[x-7,y-8],[x+7,y-24]],white,4);line([[x-7,y-24],[x+7,y-8]],white,3);c.restore();
   }
   if(open&&b.glint)glow(x,y,138,'#d5ffff',b.glint*3.3)
  }
  if(b.bowl){
   const a=b.bowl;
   if(k==='catch'){line([[p.x,p.y-55],[a.x,a.y+22]],gold,5);oval(a.x,a.y+18,39,9,null,gold,4)}
   bowl(a.x,a.y);
   if(k==='bowl')tag('Catch!',a.x,a.y-45,gold)
  }
 }
 function meter(x,y,len,h,fraction,colors,n){
  panel(x-3,y-3,len+6,h+6,'#060f1b',gold);
  if(fraction>0)box(x,y,len*fraction,h,grad(y,y+h,...colors));
  for(let i=1;i<n;i++){const u=x+i*len/n;box(u-1,y,3,h,'#210e0da6')}
 }
 function hud(g,ui){
  const p=g.p,t=g.time,b=g.boss;
  box(0,0,1440,157,grad(0,157,'#030914a6','#020c1a00'));
  oval(70,68,51,51,ink,'#986139',4);oval(70,68,47,47,'#192634',gold,2);
  c.save();c.beginPath();c.arc(70,68,44,0,tau);c.clip();
  c.drawImage(art.rig,343,6,255,290,19,18,100,113);c.restore();
  mark(70,16,8,ink,gold);mark(70,120,7,ink,gold);
  meter(143,39,229,17,p.hp/g.maxHP,['#ff9a7a','#eb4333','#891526'],g.maxHP);
  meter(144,75,189,11,p.oil,['#fff4ac','#ffb929','#cd6224'],4);
  mark(131,48,17,'#330d13',gold);label('♥',131,48,22,'#ff5946');
  mark(131,81,12,ink,p.lit?teal:gold);lantern(131,81,.55);
  if(g.practice){label('COURTYARD   /   '+g.hits+' HITS',145,110,13,teal,false)}else if(!g.shop){
   for(let j=0;j<3;j++)mark(154+j*25,109,7,g.found[j]?teal:ink,g.found[j]?teal:gold);
   label('SPIRIT WICKS',226,110,13,white,false)
  }
  for(let j=0;j<5;j++)mark(151+j*20,137,5,p.embers>j?gold:ink,gold,1);
  panel(1144,24,188,83,'#07172cd9','#c69556');
  const x=1159,scale=155/(g.shop?1440:1860);
  line([[x,88],[x+155,88]],gold,2);
  if(!g.shop&&!g.arena){
   g.surfaces.forEach(([l,r,y,h],i)=>{
    c.save();if(h)c.globalAlpha=g.lights[i];
    line([[x+l*scale,88-(884-y)*.058],[x+r*scale,88-(884-y)*.058]],h?teal:gold,2);c.restore()
   });
   const hour=g.street.hour;
   const clock=String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0');
   label(clock+'   ·   '+g.street.title,1238,123,17,white);
   mark(x+15,82,5,teal,teal)
  }else{
   b?.hands.forEach(h=>mark(x+h.x*scale,88-(622-h.y)*.083,5,'#fd6d46',gold,1))
  }
  const hx=x+p.x*scale,hy=85-(g.floor-p.y)*(g.shop?.083:.058);
  glow(hx,hy,13,'#ffaf1b');oval(hx,hy,4.8,4.8,white);
  label(g.shop?'WORKSHOP':g.arena?'MEMORY':g.practice?'PRACTICE':'M A R U',1238,41,13,white);
  const mobile=ui.touch;
  if(!g.shop)box(0,698,1440,112,grad(698,806,'#04102200','#030b18cb'));
  if(!mobile){
   ['sword','lamp','rope'].forEach((key,i)=>{
    const x=63+i*86,y=734,hot=[p.attack,p.lit,p.swing||g.boss?.phase==='catch'][i];
    mark(x,y,39,hot?'#75391e':'#071427eb',hot?teal:gold,2);
    mark(x,y,33,null,'#915630',1);
    [blade,lantern,coil][i](x,y);
    oval(x,y+41,15,14,ink,gold,1.5);label(ui[key],x,y+41,14,white);
   })
  }
  if(g.arena){
   const a=g.arena,r=Maru.book[a.id];
   panel(430,24,580,84);
   label(r[0],720,51,26,white,true,true);
   label((a.hidden?r[2]:r[1]+'  ·  '+a.sky)+'    ·    '+a.progress+' / '+a.quota,720,84,17,a.hidden?'#ff9874':teal)
  }else if(g.clears.length&&!g.shop&&!g.trial)label('Maru   ✦ '+g.clears.length+'     ·     '+g.coins+' copper',1238,154,15,gold);
  const hint=guide(g,ui);
  const left=mobile?0:277,right=mobile?1440:1415,mid=(left+right)/2;
  if(!g.shop){
   const pos=mobile?720:mid;
   c.save();c.font='600 24px system-ui,sans-serif';
   const size=mobile?Math.min(26,24*682/Math.max(1,c.measureText(hint).width)):22;
   if(mobile)panel(351,716,738,57,'#070e21dd','#c69451');
   label(hint,pos,mobile?745:750,size,g.noteTime>0?teal:white);c.restore();
   if(!mobile)label(g.practice?'[   Speed      ]   Freeze or resume      .   One frame      Esc   Practice menu':ui.help,mid,783,16,'#efcd99');
  }else{
   label(hint,mid,684,22,g.noteTime>0?teal:white);
   label('T H E   H O L L O W   H A N D S',mid,729,22,white,true,true);
   const width=mobile?624:702;
   meter(mid-width/2,758,width,17,b.left/6,['#ffa17a','#eb3d28','#71121e'],6);
   for(const f of [-1,1])mark(mid+f*(width/2+8),766,12,ink,gold)
  }
 }
 function guide(g,ui){
  const p=g.p,b=g.boss;
  if(g.practice)return g.noteTime>0?g.note:p.swing?'Steer with left and right. Climb with up, descend with down or dash to launch.':
   'All skills   ·   '+(g.speed?g.speed+'×':'Frozen')+'    /    Down + attack to rebound    /    Esc for speed, weather and exit';
  if(g.arena)return g.noteTime>0?g.note:g.arena.hint||Maru.book[g.arena.id][0];
  if(g.trial)return g.trialHint(ui);
  if(g.story)return 'Maru stories    ·    '+(ui.touch?'Next':ui.use)+' to continue';
  if(b?.phase==='bowl')return 'Hold '+ui.rope+' now  ·  Catch the falling bowl!';
  if(b?.phase==='catch')return 'Hold tight…';
  if(g.noteTime>0)return g.note;
  if(p.charge)return p.charge>=.42?'Release for a charged cut':'Keep holding for a charged cut';
  if(!g.shop&&g.street.people[13].reaction&&g.p.x>1500)return 'Give the seller a moment.';
  if(!b){
   if(p.swing)return 'Jump + steer to chain. Release '+ui.rope+' to coast, jump for lift.';
   if(p.y>715&&Math.abs(p.x-958)<126)return 'Practice bell    ·    Jump, then hold ↓ + '+ui.sword+' to rebound.';
   const u=g.interaction,button=ui.touch?'Tap':ui.use;
   if(u?.kind==='store')return button+'  ·  Browse '+(p.x<930?'the coppersmith’s goods':'Tara’s stock');
   if(u?.kind==='help')return button+'  ·  '+u.label+'   /   '+u.actor.owner.name;
   if(u?.kind==='tale')return button+'  ·  Hear '+u.actor.name+'’s story';
   if(u?.kind==='begin'||u?.kind==='wait')return button+'  ·  '+u.label;
   if(u?.kind==='reveal')return p.lit?'Let the light settle around the sign…':ui.lamp+'  ·  Light your lamp here';
   if(u?.kind==='chat')return button+'  ·  Talk to '+u.actor.name;
   if(g.atDoor)return ui.use+'  ·  '+(g.won?'Fight the Hollow Hands again':'Enter the copper workshop');
   if(g.won&&!g.has(1))return 'Asan   ·   Defeat the Fish Above the Roofs to learn Spin Blade.';
   if(p.wall)return 'Jump to kick off the wall.';
   if(g.count===3)return g.won?'Maru is safe.  ·  Return to the workshop for a rematch.':'All wicks found  ·  Enter the copper workshop on the left.';
   if(p.lit&&p.reveal<.8)return 'Hold the light steady…';
   if(p.lit)return 'Collect the blue wicks  ·  Hold '+ui.rope+' near a glowing ring to swing.';
   if(g.won)return 'The bowl is safe.  ·  Use '+ui.lamp+' to find spirit wicks.';
   if(!g.lore[0]&&p.x<975)return 'Find Aju beneath the gold diamond to hear a story.    ·    Workshop  ←';
   return '←  Enter the copper shop to fight, or raise your lamp with '+ui.lamp+' to explore.'
  }
  if(b.phase==='intro')return 'Two knocks. Listen for the crash.';
  if(b.phase==='open'&&b.hit<2)return p.reveal>.38||p.echo?'Move close  ·  '+ui.sword+' cuts the glowing knot. Strike twice!':'Raise the lamp with '+ui.lamp+' to expose the knot!';
  if(b.phase==='warn'||b.phase==='fall')return 'Leave the red circle or parry with '+ui.sword+' just before impact.';
  return b.left<=3?'Jump over the shockwaves  ·  Cut the knot after the slam.':'Watch for two taps. Dodge, then reveal the knot with '+ui.lamp+'.'
 }
 function workshopRain(g){
  const t=g.time,wet=g.ambience;if(wet<.01)return;
  c.save();c.globalAlpha=.5*wet;c.beginPath();
  for(let i=0;i<410;i++){
   const y=223+(t*(478+53*(i%8))+i*457)%351,x=253+(i*401+.14*y)%917;
   c.moveTo(x,y);c.lineTo(x+2+i%3,y+8+i%8)
  }
  c.lineWidth=1.2;c.strokeStyle='#c5e7ff';c.stroke();
  for(let i=0;i<52;i++){const f=(t*2.1+i*.678)%1;oval(235+(i*359)%960,576+i%9,10*f,2*f,null,'#ccecfa',1)}
  c.restore()
 }
 return (g,ui)=>{
  const camera=()=>{
   c.save();c.translate(720+Math.sin(g.time*91)*g.shake,405+Math.cos(g.time*77)*g.shake);
   c.scale(g.zoom,g.zoom);c.translate(-720-g.camX,-405-g.camY)
  };
  camera();
  if(g.shop)fight(g);else street(g,ui);
  geometry.landing(g);
  for(const v of g.impulses){
   const u=v.t/.7,fade=(1-u)**2;
   c.save();c.globalAlpha=fade;
   if(['slam','land','floor'].includes(v.kind)){
    const width=(22+114*Math.sqrt(u))*v.power;
    oval(v.x,v.y,width,width*.099,null,g.street.damp>.26?teal:'#f6d6a192',2*fade);
    if(v.kind==='slam')for(let j=-5;j<=5;j++){
     const x=v.x+j*width*.22;
     oval(x,v.y-54*v.power*u*(1-u)*(1+.35*cos(j*9)),6+11*u,6+4*u,'#efb88753')
    }
   }else if(v.kind==='hook'){
    oval(v.x,v.y,17+39*u,17+39*u,null,teal,2.4*fade)
   }else if(v.kind==='pulse'){
    oval(v.x,v.y,17+140*u,17+140*u,null,'#e1c68d95',2.5*fade)
   }else if(u<.36){
    const parry=v.kind==='parry';
    c.globalAlpha=1-u/.36;
    glow(v.x,v.y,37*v.power,parry?teal:gold,.6);
    for(let i=0;i<7;i++){
     const a=i*tau/7+.4,r=v.power*(24+72*u)*(1+.28*sin(i*49));
     line([[v.x+u*r*cos(a),v.y+u*r*sin(a)],[v.x+r*cos(a),v.y+r*sin(a)]],parry?teal:white,2.4-6*u)
    }
   }
   c.restore()
  }
  body.hero(g);
  if(g.p.nova){
   const r=255*(1-g.p.nova/.5);
   glow(g.p.x,g.p.y-41,r+4,'#ffaa31',g.p.nova*.85);
   oval(g.p.x,g.p.y-41,r,r*.8,null,'rgba(255,213,128,'+g.p.nova*1.9+')',4)
  }
  if(!g.shop){
   const s=g.street,b=s.speech;
   if(!g.practice&&!g.arena&&!g.trial&&!g.story&&b&&b.until>s.clock&&Math.abs(b.a.x-g.camX-720)<789){
    const x=b.a.x,y=b.a.y-167;
    c.save();c.globalAlpha=cap((b.until-s.clock)*5);
    c.font='600 21px system-ui,sans-serif';
    const width=c.measureText(b.text).width+36,margin=720*(1-1/g.zoom);
    const mid=Math.max(g.camX+margin+width/2+8,Math.min(x,g.camX+1432-margin-width/2));
    panel(mid-width/2,y-23,width,46,'#201420f5',gold);
    const tip=Math.max(mid-width/2+18,Math.min(mid+width/2-18,x));
    path([[tip-10,y+22],[tip,y+37],[tip+10,y+22]],'#201420',gold,1.5);
    label(b.text,mid,y,21);c.restore()
   }
  }
  for(const e of g.effects){c.globalAlpha=cap(e.life*4);line([[e.x,e.y],[e.x-e.vx*.027,e.y-e.vy*.027]],e.color,2.7)}
  c.globalAlpha=1;geometry.foreground(g);
  c.restore();hud(g,ui);
  if(!g.shop&&!g.arena){camera();town.rain(g);c.restore()}
  festival.overlay(g,ui);
  if(g.flare)box(0,0,1440,810,'rgba(211,35,12,'+g.flare+')');
  if(g.fade)box(0,0,1440,810,'rgba(4,11,23,'+g.fade*1.9+')')
 }
}
window.makePainter=painter;
})();
