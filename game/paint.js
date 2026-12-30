(() => {
'use strict';
const tau=Math.PI*2, gold='#ffcc78',white='#fff1d0',ink='#071425',teal='#89fff1';
const rects=[[32,8,393,390,237],[513,5,250,412,650],[909,10,391,396,1103],[1397,7,265,406,1539],
 [98,448,192,432,216],[488,448,277,330,622],[900,453,437,422,1095],[1394,449,310,431,1528]];
const handFrames=[[380,3,810,504],[293,518,863,504]];
const cap=x=>Math.max(0,Math.min(1,x));
function painter(cv,art){
 const c=cv.getContext('2d',{alpha:false});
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
 function hero(g){
  const p=g.p,t=g.time,moving=Math.abs(p.dx)>35;
  let k=p.attack?6:p.swing?5:!p.on?5:p.raise||(!moving&&p.lit)?7:moving?Math.floor(p.walk/31)%4:4;
  const [sx,sy,w,h,pivot]=rects[k],s=.232;
  const foot=p.y+(k===4||k===7?0:k===5?0:-2);
  if(!p.on&&!p.swing&&Math.abs(p.dy)>25&&p.y<g.floor-25){
   oval(p.x,g.floor-1,Math.max(10,34-(g.floor-p.y)*.035),4,'#06142558')
  }
  if(p.on)oval(p.x,p.y-1,39,5,'#110c1baa');
  if(p.swing){
   const r=p.swing;line([[r.x,r.y],[p.x,p.y-53]],'#3e1b0e',6);
   line([[r.x,r.y],[p.x,p.y-53]],gold,3);
   c.setLineDash([4,5]);line([[r.x,r.y],[p.x,p.y-53]],'#ae5f23',2);c.setLineDash([])
  }
  c.save();c.translate(p.x,foot);c.scale(p.face,1);
  if(p.inv&&Math.floor(p.inv*14)%2===0)c.globalAlpha=.52;
  if(p.hurt)c.rotate(-.17);
  if(k===4||k===7)c.scale(1,1+.011*Math.sin(t*4));
  if(p.lit){
   const x=k===7?31:4,y=k===7?-60:-37;
   glow(x,y,148,'#ff8618',.24);glow(x,y,59,'#ffb427',.35)
  }
  c.drawImage(art.nayan,sx,sy,w,h,(sx-pivot)*s,-h*s,w*s,h*s);
  if(p.attack){
   const u=cap((.29-p.attack)/.29),q=p.combo?1:-1;
   c.save();c.translate(4,-50);c.scale(1,q);c.globalAlpha=1-u*u;
   const a=-1.48+2.72*Math.min(1,u*1.7);
   for(let i=0;i<16;i++){
    const f=i/16,an=a-f*1.55;
    c.beginPath();c.arc(0,0,121-i*.9,an-.144,an+.02);c.strokeStyle='rgba(255,143,16,'+(.8-f*.8)+')';c.lineWidth=14*(1-f);c.stroke();
    c.beginPath();c.arc(0,0,122-i*.75,an-.142,an+.015);c.strokeStyle='rgba(255,253,202,'+(1-f)+')';c.lineWidth=5*(1-f);c.stroke()
   }
   glow(120*Math.cos(a),120*Math.sin(a),49,'#ffbc45',.67);c.restore()
  }
  c.restore()
 }
 function ring(x,y,t,active){
  const col=active?teal:gold;
  glow(x,y,35,active?'#42ffef':'#ffbd47',.55+.17*Math.sin(t*4));
  oval(x,y,15,15,'#170e1ccc','#35190a',7);oval(x,y,15,15,null,col,3);
  oval(x,y,10,10,null,'#da8730',1.8);mark(x,y,4,col,col);mark(x,y-19,5,ink,col);
  for(let i=-1;i<2;i++)line([[x+i*3,y+15],[x+i*4+3*Math.cos(3*t),y+27-Math.abs(i)*4]],'#ed6044',2)
 }
 function street(g,ui){
  const p=g.p,t=g.time;
  c.drawImage(art.square,0,0,1860,1047);
  const night=.5-.5*Math.cos(g.streetTime*.078);
  box(0,0,1860,1047,'rgba(5,9,47,'+(.36*night)+')');
  for(const [x,y] of [[200,740],[375,456],[1487,313],[1660,794]])glow(x,y,52,'#ff8a16',.22+.08*Math.cos(t*7+x)+night*.2);
  for(const [x,x2,y,secret] of Maru.balconies){
   if(secret){
    if(!p.lit)continue;
    const v=grad(y,y+22,'#9affef99','#56e5ef00');
    box(x,y,x2-x,22,v);
    for(let n=x+6;n<x2;n+=15)line([[n,y],[n-7,y+10]],'#98fff395',1);
    for(let n=0;n<7;n++)oval(x+11+22*n,y-5-6*Math.sin(n+t*3),1.6,1.6,teal);
   }
   const col=secret?teal:'#ffd380c2';
   line([[x,y],[x2,y]],col,secret?3:2);
   mark(x,y,4,ink,col,1.4);mark(x2,y,4,ink,col,1.4)
  }
  for(const [x,y] of g.rings){
   const yy=y-52;
   c.save();c.translate(x,yy);c.rotate(Math.sin(t*2+x)*.07);
   line([[-25,0],[25,0]],'#44220e',10);line([[-25,-3],[25,-3]],gold,2);
   line([[-19,2],[0,40],[19,2]],'#f0b964',2);
   lantern(0,12,1.1);c.restore();ring(x,y,t,p.swing?.x===x)
  }
  Maru.wicks.forEach(([x,y],i)=>{
   if(g.found[i])return;
   y+=6*Math.sin(t*3+i);
   if(p.lit){
    glow(x,y,49,'#48ffef',.54);oval(x,y,17,20,null,teal,1);
    path([[x,y-16],[x+8,y],[x+5,y+8],[x,y+10],[x-6,y+8],[x-8,y+2]],teal);oval(x,y+3,4,6,'#fff')
   }else{for(let j=0;j<6;j++)oval(x+11*Math.cos(j+t),y+9*Math.sin(j+t*2),1.9,1.9,'#aefcefaa')}
  });
  if(p.lit)for(let i=0;i<31;i++){
   const x=315+42*i,y=865+Math.sin(i*2)*6;const a=cap(1-Math.abs(x-p.x)/467);
   if(!a)continue;c.save();c.globalAlpha=a;glow(x,y,24,'#5adacc',.55);oval(x,y,9,3,teal);oval(x+13,y,2,2,teal);c.restore()
  }
  const door=g.atDoor;
  if(p.y>785&&p.x<810){
   mark(212,635+4*Math.sin(t*3),12,ink,gold);
   tag(door?ui.use+'  ·  '+(g.won?'Rematch':'Enter workshop'):'Copper workshop',212,589,door?teal:gold)
  }
  if(g.atMarket)tag(ui.use+'  ·  Talk',1667,656,white)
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
  for(const [x,y] of g.rings)ring(x,y,t,p.swing?.x===x);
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
   const visible=(p.lit||p.echo)&&b.left>0;
   const width=open?241:active?229:194,height=width*.59;
   oval(x,621,width*.39,11,'#0104116b');
   if(b.left){
    for(const j of [-1,0,1]){
     const x1=x+j*66,y1=y-22;
     line([[x+j*92+26,0],[x1,y1]],'#070e1cba',3.8);
     if(visible&&!cut){
      c.setLineDash([14,6]);c.lineDashOffset=-t*27;
      line([[x+j*92+26,0],[x1,y1]],open?teal:'#ace4e6b8',2.2);c.setLineDash([])
     }
    }
   }
   const [sx,sy,w,hg]=handFrames[open?1:0];
   c.save();c.translate(x,y);
   if(!i)c.scale(-1,1);
   if(!open)c.rotate(.09*Math.sin(t*3.2+i));
   if(!b.left)c.globalAlpha=.28;
   c.drawImage(art.hands,sx,sy,w,hg,-width/2,-height/2,width,height);
   c.restore();
   if(open&&!cut&&visible){
    const r=20+Math.sin(t*9)*3;
    glow(x,y-16,70,'#32efdf',.78);mark(x,y-16,r,'#081825c9',teal,3);
    line([[x-7,y-8],[x+7,y-24]],white,4);line([[x-7,y-24],[x+7,y-8]],white,3);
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
  c.drawImage(art.nayan,1440,445,153,153,23,23,94,94);c.restore();
  mark(70,16,8,ink,gold);mark(70,120,7,ink,gold);
  meter(143,39,229,17,p.hp/g.maxHP,['#ff9a7a','#eb4333','#891526'],g.maxHP);
  meter(144,75,189,11,p.oil,['#fff4ac','#ffb929','#cd6224'],4);
  mark(131,48,17,'#330d13',gold);label('♥',131,48,22,'#ff5946');
  mark(131,81,12,ink,p.lit?teal:gold);lantern(131,81,.55);
  if(!g.shop){
   for(let j=0;j<3;j++)mark(154+j*25,109,7,g.found[j]?teal:ink,g.found[j]?teal:gold);
   label('SPIRIT WICKS',226,110,13,white,false)
  }
  panel(1144,24,188,83,'#07172cd9','#c69556');
  const x=1159,scale=155/(g.shop?1440:1860);
  line([[x,88],[x+155,88]],gold,2);
  if(!g.shop){
   for(const [l,r,y,h] of Maru.balconies)if(!h||p.lit)line([[x+l*scale,88-(884-y)*.058],[x+r*scale,88-(884-y)*.058]],h?teal:gold,2);
   mark(x+15,82,5,teal,teal)
  }else{
   b.hands.forEach(h=>mark(x+h.x*scale,88-(622-h.y)*.083,5,'#fd6d46',gold,1))
  }
  const hx=x+p.x*scale,hy=85-(g.floor-p.y)*(g.shop?.083:.058);
  glow(hx,hy,13,'#ffaf1b');oval(hx,hy,4.8,4.8,white);
  label(g.shop?'WORKSHOP':'M A R U',1238,41,13,white);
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
  const hint=guide(g,ui);
  const left=mobile?0:277,right=mobile?1440:1415,mid=(left+right)/2;
  if(!g.shop){

   label(hint,mid,750,mobile?24:22,g.noteTime>0?teal:white);
   if(!mobile)label(ui.help,mid,783,16,'#efcd99');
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
  if(b?.phase==='bowl')return 'Hold '+ui.rope+' now  ·  Catch the falling bowl!';
  if(b?.phase==='catch')return 'Hold tight…';
  if(g.noteTime>0)return g.note;
  if(!b){
   if(g.atDoor)return ui.use+'  ·  '+(g.won?'Fight the Hollow Hands again':'Enter the copper workshop');
   if(g.atMarket)return ui.use+'  ·  Speak to the flower seller';
   if(p.swing)return 'Steer the swing. Release '+ui.rope+' to leap.';
   if(g.count===3)return g.won?'Maru is safe.  ·  Return to the workshop for a rematch.':'All wicks found  ·  Enter the copper workshop on the left.';
   if(p.lit)return 'Collect the blue wicks  ·  Hold '+ui.rope+' below a gold ring to swing.';
   if(g.won)return 'The bowl is safe.  ·  Use '+ui.lamp+' to find spirit wicks.';
   return '←  Enter the copper shop to fight, or raise your lamp with '+ui.lamp+' to explore.'
  }
  if(b.phase==='intro')return 'Two knocks. Listen for the crash.';
  if(b.phase==='open'&&b.hit<2)return p.lit||p.echo?'Move close  ·  '+ui.sword+' cuts the glowing knot. Strike twice!':'Raise the lamp with '+ui.lamp+' to expose the knot!';
  if(b.phase==='warn'||b.phase==='fall')return 'Leave the red circle or parry with '+ui.sword+' just before impact.';
  return b.left<=3?'Jump over the shockwaves  ·  Cut the knot after the slam.':'Watch for two taps. Dodge, then reveal the knot with '+ui.lamp+'.'
 }
 function weather(g){
  const t=g.time,wet=g.shop?g.ambience:(.5-.5*Math.cos(t*.165))**4*.68;
  if(!g.shop){
   for(let j=0;j<15;j++){
    const x=(j*753+t*(16+j%5))%2400-460,y=20+j%4*48;
    c.save();c.translate(x,y);c.scale(1,.32);glow(0,0,379,'#a5bde6',.08+.05*wet);c.restore()
   }
   for(let i=0;i<32;i++){
    const x=(t*(138+11*(i%8))+i*451)%1590-65,y=16+(i*231.72)%694+31*Math.cos(t*2.2+i*3.7);
    c.save();c.translate(x,y);c.rotate(t*(i%4+1)+i);c.scale(1,.6+.4*Math.sin(i+t*5));
    path([[-6,0],[1,-2.6],[6,0],[-1,2.6]],i%3?'#ffbd66bb':'#ec744fcc');c.restore()
   }
  }
  if(wet>.01){
   c.save();c.globalAlpha=.51*wet;
   c.beginPath();for(let i=0;i<515;i++){
    const y=(t*(478+61*(i%8))+i*457)%855-27,x=(i*401+15*t+.15*y)%1490-30;
    c.moveTo(x,y);c.lineTo(x+2+i%4,y+9+2*(i%9))
   }
   c.lineWidth=1.2;c.strokeStyle='#c5e7ff';c.stroke();
   for(let i=0;i<71;i++){
    const f=(t*2.1+i*.678)%1;oval((i*368)%1440,(g.shop?584:658)+i%39,10*f,2*f,null,'#ccecfa',1)
   }c.restore()
  }
 }
 return (g,ui)=>{
  c.save();c.translate(-Math.round(g.camX)+Math.sin(g.time*91)*g.shake,-Math.round(g.camY)+Math.cos(g.time*77)*g.shake);
  if(g.shop)fight(g);else street(g,ui);
  hero(g);
  for(const e of g.effects){c.globalAlpha=cap(e.life*4);line([[e.x,e.y],[e.x-e.vx*.027,e.y-e.vy*.027]],e.color,2.7)}
  c.restore();hud(g,ui);weather(g);
  if(g.flare)box(0,0,1440,810,'rgba(211,35,12,'+g.flare+')');
  if(g.fade)box(0,0,1440,810,'rgba(4,11,23,'+g.fade*1.9+')')
 }
}
window.makePainter=painter;
})();
