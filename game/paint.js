(() => {
'use strict';
const tau=Math.PI*2, gold='#ffcc78',white='#fff1d0',ink='#071425',teal='#89fff1';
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
 const kit={c,art,oval,line,path,glow,lantern,box,grad};
 const body=window.makeRig(kit),town=window.makeSquare(kit,body);
 const festival=window.makeFestival(kit,town,body,{label,mark,panel,meter,tag});
 function ring(x,y,t,active){
  const col=active?teal:gold;
  glow(x,y,35,active?'#42ffef':'#ffbd47',.55+.17*Math.sin(t*4));
  oval(x,y,15,15,'#170e1ccc','#35190a',7);oval(x,y,15,15,null,col,3);
  oval(x,y,10,10,null,'#da8730',1.8);mark(x,y,4,col,col);mark(x,y-19,5,ink,col);
  for(let i=-1;i<2;i++)line([[x+i*3,y+15],[x+i*4+3*Math.cos(3*t),y+27-Math.abs(i)*4]],'#ed6044',2)
 }
 function street(g,ui){
  const p=g.p,t=g.time;
  town.sky(g);
  if(g.trial){festival.signs(g,ui);return}
  Maru.balconies.forEach((ledge,i)=>{
   const [x,x2,y,secret]=ledge;
   const end=Maru.heightAt(ledge,x2);
   c.save();
   if(secret){
    c.globalAlpha=g.lights[i];
    box(x,y,x2-x,22,grad(y,y+22,'#9affef99','#56e5ef00'));
    for(let n=x+6;n<x2;n+=15)line([[n,y],[n-7,y+10]],'#98fff395',1);
    for(let n=0;n<7;n++)oval(x+11+22*n,y-5-6*Math.sin(n+t*3),1.6,1.6,teal)
   }
   const col=secret?teal:'#ffd380ad';
   line([[x,y],[x2,end]],col,secret?3:1.8);
   mark(x,y,3.5,ink,col,1.35);mark(x2,end,3.5,ink,col,1.35);
   c.restore()
  });
  for(const [x,y] of g.rings){
   const yy=y-52;
   c.save();c.translate(x,yy);c.rotate(Math.sin(t*2+x)*.07-g.street.wind*.00034);
   line([[-25,0],[25,0]],'#44220e',10);line([[-25,-3],[25,-3]],gold,2);
   line([[-19,2],[0,40],[19,2]],'#f0b964',2);
   lantern(0,12,1.1);c.restore();ring(x,y,t,p.swing?.x===x)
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
  const door=g.atDoor;
  if(p.y>785&&p.x<810){
   mark(212,635+4*Math.sin(t*3),12,ink,gold);
   tag(door?ui.use+'  ·  '+(g.won?'Rematch':'Enter workshop'):'Copper workshop',212,589,door?teal:gold)
  }
  festival.signs(g,ui);
  if(g.street.people[13].reaction)return;
  if(g.atMarket)tag(ui.use+'  ·  Talk',1667,656,white);
  else if(p.x>1560&&p.y>810)tag('Market closed',1667,656,gold)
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
  for(const [l,r,y] of g.surfaces)line([[l,y],[r,y]],'#ffdb9e98',2);
  workshopRain(g);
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
   const [sx,sy,w,hg]=handFrames[open?1:0];
   c.save();c.translate(x,y);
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
  c.drawImage(art.rig,328,4,288,307,19,16,100,108);c.restore();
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
   Maru.balconies.forEach(([l,r,y,h],i)=>{
    c.save();if(h)c.globalAlpha=g.lights[i];
    line([[x+l*scale,88-(884-y)*.058],[x+r*scale,88-(884-y)*.058]],h?teal:gold,2);c.restore()
   });
   const hour=g.street.hour;
   const clock=String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour%1*60)).padStart(2,'0');
   label(clock+'   ·   '+g.street.title,1238,123,17,white);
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
   const pos=mobile?720:mid;
   c.save();c.font='600 24px system-ui,sans-serif';
   const size=mobile?Math.min(26,24*682/Math.max(1,c.measureText(hint).width)):22;
   if(mobile)panel(351,716,738,57,'#070e21dd','#c69451');
   label(hint,pos,mobile?745:750,size,g.noteTime>0?teal:white);c.restore();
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
  if(g.trial)return g.trialHint(ui);
  if(g.story)return 'Maru stories    ·    '+(ui.touch?'Next':ui.use)+' to continue';
  if(b?.phase==='bowl')return 'Hold '+ui.rope+' now  ·  Catch the falling bowl!';
  if(b?.phase==='catch')return 'Hold tight…';
  if(g.noteTime>0)return g.note;
  if(p.charge)return p.charge>=.42?'Release for a charged cut':'Keep holding for a charged cut';
  if(!g.shop&&g.street.people[13].reaction&&g.p.x>1500)return 'Give the seller a moment.';
  if(!b){
   const u=g.interaction,button=ui.touch?'Tap':ui.use;
   if(u?.kind==='help')return button+'  ·  '+u.label+'   /   '+u.actor.owner.name;
   if(u?.kind==='tale')return button+'  ·  Hear '+u.actor.name+'’s story';
   if(u?.kind==='begin'||u?.kind==='wait')return button+'  ·  '+u.label;
   if(u?.kind==='reveal')return p.lit?'Let the light settle around the sign…':ui.lamp+'  ·  Light your lamp here';
   if(u?.kind==='chat')return button+'  ·  Talk to '+u.actor.name;
   if(g.atDoor)return ui.use+'  ·  '+(g.won?'Fight the Hollow Hands again':'Enter the copper workshop');
   if(g.atMarket)return ui.use+'  ·  Speak to the flower seller';
   if(p.wall)return 'Jump to kick off the wall.';
   if(p.swing)return 'Steer the swing. Release '+ui.rope+' to leap.';
   if(g.count===3)return g.won?'Maru is safe.  ·  Return to the workshop for a rematch.':'All wicks found  ·  Enter the copper workshop on the left.';
   if(p.lit&&p.reveal<.8)return 'Hold the light steady…';
   if(p.lit)return 'Collect the blue wicks  ·  Hold '+ui.rope+' below a gold ring to swing.';
   if(g.won)return 'The bowl is safe.  ·  Use '+ui.lamp+' to find spirit wicks.';
   if(!g.lore[0]&&p.x<975)return 'Find Aju beneath the gold diamond to hear a story.    ·    Workshop  ←';
   if(!g.lore[1])return 'Find Tara at the flower cart before nightfall.    →';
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
  c.save();c.translate(-Math.round(g.camX)+Math.sin(g.time*91)*g.shake,-Math.round(g.camY)+Math.cos(g.time*77)*g.shake);
  if(g.shop)fight(g);else street(g,ui);
  body.hero(g);
  if(!g.shop){
   const s=g.street,b=s.speech;
   if(!g.trial&&!g.story&&b&&b.until>s.clock&&Math.abs(b.a.x-g.camX-720)<789){
    const x=b.a.x,y=b.a.y-167;
    c.save();c.globalAlpha=cap((b.until-s.clock)*5);
    c.font='600 21px system-ui,sans-serif';
    const width=c.measureText(b.text).width+36,mid=Math.max(g.camX+width/2+8,Math.min(x,g.camX+1432-width/2));
    panel(mid-width/2,y-23,width,46,'#201420f5',gold);
    const tip=Math.max(mid-width/2+18,Math.min(mid+width/2-18,x));
    path([[tip-10,y+22],[tip,y+37],[tip+10,y+22]],'#201420',gold,1.5);
    label(b.text,mid,y,21);c.restore()
   }
  }
  for(const e of g.effects){c.globalAlpha=cap(e.life*4);line([[e.x,e.y],[e.x-e.vx*.027,e.y-e.vy*.027]],e.color,2.7)}
  c.restore();hud(g,ui);
  if(!g.shop){c.save();c.translate(-g.camX,-g.camY);town.rain(g);c.restore()}
  festival.overlay(g,ui);
  if(g.flare)box(0,0,1440,810,'rgba(211,35,12,'+g.flare+')');
  if(g.fade)box(0,0,1440,810,'rgba(4,11,23,'+g.fade*1.9+')')
 }
}
window.makePainter=painter;
})();
