// Animated bodies in local shoe coordinates. Legs articulate to a foot target.
// The draw order separates far limbs, torso, near limbs, equipment and cloth.
(() => {
'use strict';
const {cos,sin,PI,abs,max,min,hypot}=Math,TAU=2*PI;
const clamp=t=>max(0,min(1,t)),blend=(x,y,t)=>x+(y-x)*t;
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const outline='#241723',linen='#fff0ca',skin='#df8952',deep='#ab532a';
function rig(kit){
 const {c,art,oval,line,path,glow,lantern}=kit;
 function limb(a,b,w,v,fill,shade,edge=outline){
  const x=b[0]-a[0],y=b[1]-a[1],r=max(.1,hypot(x,y)),nx=-y/r,ny=x/r;
  const at=(p,k)=>[p[0]+nx*k,p[1]+ny*k];
  path([at(a,w),at(a,-w),at(b,-v),at(b,v),at(a,w)],fill,edge,1.35);
  path([at(a,w*.95),at(b,v*.95),at(b,v*.28),at(a,w*.59)],shade);
 }
 function joint(a,b,r,l,bend){
  let x=b[0]-a[0],y=b[1]-a[1],d=max(.01,hypot(x,y));
  const k=min(r,(r*r+d*d-l*l)/(2*d)),h=Math.sqrt(max(0,r*r-k*k))*bend;
  return [a[0]+(k*x+h*y)/d,a[1]+(k*y-h*x)/d]
 }
 function legs(hip,foot,bend,facing,shade,near,heel=0,pants=linen){
  const knee=joint(hip,foot,22.5,22.5,bend),col=near?pants:shade;
  limb(hip,knee,7,5.5,col,shade);
  limb(knee,foot,5.6,3.6,col,shade);
  oval(...knee,4.9,4.6,col);
  line([[foot[0]-3,foot[1]-3],[foot[0]+2,foot[1]-5]],'#a6683c',1);
  line([[knee[0]-4,knee[1]-3],[knee[0]+2,knee[1]]],shade,1.35);
  c.save();c.translate(...foot);c.rotate(heel*facing);c.scale(facing||1,1);
  path([[-5,-2],[3,-2],[10,1],[10,4],[-5,4],[-5,-2]],'#191927','#180f1b',1.1);
  line([[-5,4],[9,4],[11,3]],'#d7a25e',1.4);c.restore()
 }
 function arm(a,b,bend,near=true,jacket=linen,cuff=skin){
  const elbow=joint(a,b,15.8,16.5,bend);
  limb(a,elbow,5.8,4.2,jacket,'#8e5c47');
  limb(elbow,b,3.8,2.6,cuff,deep);oval(...elbow,3.4,3.1,cuff);
  oval(...b,3.5,3.6,near?cuff:deep,outline,1)
 }
 function sash(x,y,dir,air,t,cloth,hue,trim,length=50){
  const s=[],e=[];
  for(let i=0;i<=11;i++){
   const q=i/11,dx=cloth*q*length;
   const dy=(1-abs(cloth))*(length*.79*q)+q*(sin(8*q-7*t+dir)*5+4-air*15);
   s.push([x+dx+3*sin(5*q+2*t)*q,y+dy]);e.push([x+dx-5*(1-abs(cloth)),y+dy+7-3*q]);
  }
  path(s.concat(e.reverse()),hue,outline,1);line(s,trim,1);
 }
 // Transparent costume atlas. Part pivots are in local shoe-space units.
 const parts=[[13,1,286,310],[329,2,285,309],[644,1,277,310],[941,2,303,310],
  [40,318,236,307],[331,322,273,296],[630,336,303,280],[945,321,296,299],
  [48,637,188,285],[364,633,209,304],[708,637,141,296],[946,733,299,118],
  [72,940,177,313],[426,940,98,311],[655,1003,221,187],[930,1001,318,244]];
 function sprite(i,x,y,w,h){c.drawImage(art.rig,...parts[i],x,y,w,h)}
 function part(i,x,y,w,h,turn=0,side=1,anchor=.5){
  c.save();c.translate(x,y);c.rotate(turn);c.scale(side,1);sprite(i,-w*.5,-h*anchor,w,h);c.restore()
 }
 function segment(i,a,b,w,top,end,side,offset=0){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  c.save();c.translate(...a);c.rotate(Math.atan2(-dx,dy)+offset*side);
  c.scale(side,1);sprite(i,-w/2,-top,w,hypot(dx,dy)+top+end);c.restore()
 }
 function sleeve(a,b,side,far){
  const elbow=joint(a,b,17,17,-side);
  limb(elbow,b,4.6,2.8,far?'#c4713b':'#f6a25c','#a04a2a','#482620');
  oval(...elbow,4,4,'#d98048');
  segment(8,a,elbow,15,6,3,side,-.19);
  part(14,...b,11,9,Math.atan2(b[1]-elbow[1],(b[0]-elbow[0])*side)*side,side)
 }
 function streak(p,t){
  const strip=p.ribbon;if(strip.length<2)return;
  c.save();c.globalCompositeOperation='lighter';
  let prev;
  for(const r of strip){
   if(prev&&prev.id===r.id){
    const life=clamp(1-(t-r.born)/.118),tint=r.id.kind==='counter';
    const pt=(a,n)=>[blend(a.x,a.tx,n),blend(a.y,a.ty,n)];
    for(const [span,col,alpha] of [[.72,tint?'#199288':'#ae3412',.47],[.29,tint?'#54b7eb':'#fe8b1f',.76],[.065,'#ffefb1',1]]){
     c.globalAlpha=alpha*life;
     const inner=1-span*life;
     path([pt(prev,inner),pt(prev,1),pt(r,1),pt(r,inner)],col)
    }
    c.globalAlpha=life*.9;line([pt(prev,1),pt(r,1)],'#fff7ce',2.3);
    c.globalAlpha=life*.51;line([pt(prev,1.07),pt(r,1.07)],tint?'#5ffff1':'#ff9c2a',1)
   }
   prev=r
  }
  c.restore()
 }
 function hero(g){
  const p=g.p,t=g.time,f=p.turn,side=f<0?-1:1,wind=g.shop?0:g.street.wind;
  const a=p.gait,s=p.pace,air=p.air,run=s*(1-air),walk=clamp(s*2.3)*(1-air);
  const m=p.motion,w=m?.weight||0,dir=m?.dir||side;
  const [,,,shift,pitch,sink]=m?.pose||[0,0,0,0,0,0];
  const slash=p.cutting,hang=p.swing,climb=p.mantle,up=clamp(-p.dy/810),fall=clamp(p.dy/810);
  const help=sin(PI*g.helpTime/.56),land=sin(PI*p.land/.17)+help*1.4,pull=climb?sin(PI*climb.t/.205):0;
  const breath=sin(t*3.26),lift=cos(a*2)*run*2.7;
  const idle=p.idleWeight,pose=name=>p.idleKind===name?idle:0;
  const sit=pose('sit')+pose('dangle'),look=pose('look')+pose('fold');
  const roll=p.spin?smooth(1-p.spin/p.duration):0;
  const twirl=m?.kind==='air'?smooth(m.elapsed/.293):m?.kind==='dive'?smooth(m.elapsed/.143):0;
  const tuck=sin(PI*(roll||twirl));
  const toss=clamp((p.beat-.72)/1.14),liftHand=pose('toss')*sin(PI*toss);
  const hip=[dir*shift*w-p.lean*3,-52+lift+land*10+p.coil*14+sit*29+pose("dog")*22+tuck*6+pull*6+.52*breath+w*sink];
  const lean=f*(pose("dog")*14-pose("lean")*11+pose("wound")*10+pose("pray")*7+pose("lamp")*6)+help*f*12+dir*pitch*w+(f*(run*9+air*(up*5+fall*2)+pull*10)+p.lean*6)*(1-.71*w)-(p.hurt?12*f:0);
  const top=[hip[0]+lean,hip[1]-27+3*run+3*land+breath*.67];
  const [x,y]=hip,[sx,sy]=top;
  const angle=Math.atan2(lean,y-sy),lag=wind*.0016-p.dx*.0015;
  const cloth=clamp(.5+(lag-.46*f-w*dir*.33)*.5)*2-1;
  if(p.on)oval(p.x,p.y-1,33+7*s,5,'#160e20a6');
  if(!g.shop&&g.street.damp>.12&&p.on&&p.y>870){
   c.save();c.globalAlpha*=g.street.damp*.36;
   for(let j=0;j<9;j++)oval(p.x+sin(4*j+t*3)*5,p.y+3+3*j,15-j,1.8,j<5?'#482b37':'#ffc068');c.restore()
  }
  const rot=(p.arc*roll+dir*twirl)*TAU+(hang?-hang.a*.76+hang.v*.057:0);
  const pivot=hang?-96:-54;
  if(hang||p.cast){
   const r=hang||p.cast,u=hang?1:clamp(r.t/r.duration);
   const x=p.x+(hang?0:26*f),y=p.y-(hang?96:91);
   const pts=Array.from({length:23},(_,i)=>{
    const q=i/22;
    return [blend(x,r.x,q*u),blend(y,r.y,q*u)-103*q*sin(u*PI)+(hang?0:28*sin(q*PI)*sin(PI*u))]
   });
   line(pts,'#371d16',5);line(pts,'#f4c078',2.8);
   c.setLineDash([3,6]);line(pts,'#895126',1.8);c.setLineDash([]);
   if(!hang)oval(...pts.at(-1),9,6,null,'#ffd084',3)
  }
  if(p.dash)for(let i=0;i<8;i++){
   const x=p.x-f*(24+72*i/8),y=p.y-25-i*9;
   line([[x,y],[x+f*54,y-2]],'#a1fffeaf',2)
  }
  streak(p,t);
  c.save();c.translate(p.x,p.y+pivot);c.rotate(rot);c.translate(0,-pivot);
  if(p.glide&&!hang){
   for(const j of [-1,1])sash(0,-67,j,1,t,j*.95,'#c03a24','#ffdf86',63)
  }
  if(p.inv)c.globalAlpha=.8+.2*cos(25*t);
  c.lineJoin='round';c.lineCap='round';
  function leg(i){
   const q=(a/TAU+i*.5)%1,sign=i?1:-1;
   const phase=q<.5?.5-2*q:smooth((q-.5)*2)-.5;
   const lift=q<.5?0:sin((q-.5)*PI*2);
   const step=phase*(39+29*s),stride=lift*(9+16*s);
   const legSide=sign*(9+4*(1-abs(f)));
   const plant=w*(1-run);
   const lunge=w*(1-run)*sin(PI*smooth(((m?.elapsed||0)-.04)/.32));
   const footX=blend(legSide*f,step*f,walk)+dir*sign*plant*(i?10:5)+dir*lunge*(i?7:1);
   const airX=f*(sign*(hang?12:17)-6-11*up-4*fall);
   const airY=(i?-10:-22)-(i?22:6)*up-(i?1:8)*fall;
   const ankle=[blend(footX,airX,air),blend(-5-stride,airY,air)-(climb&&i?16*pull:0)];
   if(hang){ankle[0]-=hang.v*(i?8:12);ankle[1]-=abs(hang.v)*(i?2:5)}
   ankle[0]=blend(ankle[0],f*(i?19:-2),tuck);
   ankle[1]=blend(ankle[1],i?-43:-35,tuck);
   ankle[0]+=sit*f*(22+sign*7)+pose('dangle')*sin(5*t+sign)*7;
   ankle[1]+=pose('dangle')*(19+6*cos(5*t+sign));
   const root=[x+sign*3*f,y+3],knee=joint(root,ankle,24,24,f);
   segment(10,knee,ankle,13.5,5,1,side,-.045);
   segment(9,root,knee,20,5,5,side,.13);
   const heel=side*(lift*.82*walk+air*(i?.16:.8)+w*(i?0:.26));
   part(11,ankle[0]+3*side,ankle[1]+2,17,7,heel,side)
  }
  const near=[sx-6*f,sy],far=[sx+6*f,sy];
  const pend=-cos(a-.14)*run,grip=p.grip;
  const hold=[far[0]+f*(10+19*grip-16*pend*(1-grip)-w*(18+7*grip)),far[1]+24-26*grip+2*breath-9*w];
  const adjust=(pt,x,y,n)=>{pt[0]=blend(pt[0],x,n);pt[1]=blend(pt[1],y,n)};
  adjust(hold,18*f,sy-7,pose('lamp')+pose('warm'));
  adjust(hold,-7*f,sy+12,pose('fold'));
  adjust(hold,12*f,sy+4,pose('pray')+pose('hands'));
  adjust(hold,25*f,sy-12,pose('stretch'));
  if(p.cast)adjust(hold,26*f,-91,1);
  if(w>.1&&p.on&&!p.lit)adjust(hold,-21*dir,sy+10,w*.86);
  const raised=climb?[clamp((climb.tx-p.x+29)/58)*58-29,min(-24,climb.ty-p.y)]:hang?[0,-96]:hold;
  leg(0);sleeve(far,raised,side,true);leg(1);
  // Two brocade tails, trailing the waist, swing down in still air.
  c.save();c.translate(x-6*f,y);c.scale(side,1);
  const tail=min(1,abs(cloth)+.08);
  const trailing=cloth*side>0?-1:1;
  c.scale(trailing*min(1,.14+abs(cloth)*3),1);c.rotate(-.86*(1-tail)+.1*sin(6*t)+.18*up-.24*fall);
  sprite(15,-42-tail*17,-7,44+tail*17,32+5*sin(5*t));c.restore();
  part(6,x,y+3,36,26,-lean*.012,side);
  const front=1-smooth((abs(f)-.13)/.68);
  segment(front>.5?5:4,top,hip,30+5*front,7,3,side);
  part(7,sx-f*(12+4*run),sy+10,26,35,angle-.25*f+.1*pend,side);
  const face=front>.78?2:slash&&['finish','flare','counter'].includes(m.kind)?3:
    front>.03||run<.12&&air<.15&&w<.15?1:0;
  part(face,sx+3*f+lean*.19,sy-4,26,28,angle*.46+f*(-.25*look+.26*(pose("lamp")+pose("hands"))-.32*liftHand)+.04*breath+.065*pend-.15*up+.1*fall,side,.91);
  const stow=hang||climb||p.cast?1:max(w*(1-grip),idle-pose('lamp')-pose('warm'));
  const lp=[blend(hold[0],x+f*11,stow),blend(hold[1],y-1,stow)];
  c.save();c.translate(...lp);c.rotate(-.27*pend+wind*.00047-.19*p.lean+.13*sin(t*5));
  glow(0,14,24+104*p.reveal,'#ff9d21',.33+.27*p.reveal);
  part(12,0,11,14.8,26,0,1);glow(0,13,10,'#ffb727',.4);c.restore();
  let hand=[near[0]+f*(5+pend*25),near[1]+27-run*(12+9*sin(a))];
  if(help>.05)hand=[22*f,sy+25+help*8];else if(climb)hand=raised;
  else if(p.wall)hand=[p.wall*20,sy+4];
  else if(hang)hand=[-6*f,-90];
  else if(air>0)hand=[blend(hand[0],near[0]-f*19,air),blend(hand[1],near[1]+17,air)];
  if(p.glide&&!hang)hand=[-29*f,sy+5];
  if(hang)hand=abs(hang.v)<.65?[-21*f,sy+20]:[0,-90];
  if(p.cast)hand=[24*f,sy-13+17*clamp(p.cast.t/p.cast.duration)];
  adjust(hand,15*f,sy+9,pose('fold')+pose('wound'));
  adjust(hand,12*f,sy+4,pose('pray')+pose('hands')+pose('warm'));
  adjust(hand,-22*f,sy-19,pose('stretch'));
  adjust(hand,10*f,sy-21,pose('rain')+pose('hat'));
  adjust(hand,10*f,sy-5,pose('yawn'));
  adjust(hand,-18*f,sy+12,pose('rope'));
  adjust(hand,24*f,sy+18+4*sin(t*8),pose('dog'));
  adjust(hand,19*f,sy+6,pose('coin'));
  if(pose('coin'))oval(hand[0],hand[1]-6,4,5,'#d37333','#ffde8a',1.3);
  if(pose('wipe')||pose('toss')){
   adjust(hand,22*f,sy+18-liftHand*20,pose('wipe')+pose('toss'));
   c.save();c.globalAlpha*=idle;c.translate(hand[0],hand[1]-21-76*liftHand);
   c.rotate(f*(pose('toss')?TAU*2*toss+.35:1.27+.15*sin(t*5)));
   sprite(13,-7,-31,14,62);c.restore()
  }
  if(p.blade){
   const dx=p.blade.x-p.x,dy=p.blade.y-p.y-pivot;
   hand=[blend(hand[0],dx*cos(rot)+dy*sin(rot),w),blend(hand[1],pivot+dy*cos(rot)-dx*sin(rot),w)];
   const b=p.blade;
   c.save();c.translate(...hand);c.rotate(-rot);c.scale(dir,1);c.rotate(b.angle+PI/2);
   c.globalAlpha*=smooth(w*1.45);
   // The blade stays at full length through contact. The fist covers the grip.
   const length=b.span*(.86+.14*w);
   glow(0,-length*.53,47,'#ff8f10',.24+.15*w);
   c.drawImage(art.rig,426,940,98,203,-9,-length,21,length-13);
   c.drawImage(art.rig,426,1143,98,108,-9,-14,19,24);
   line([[0,-length+7],[1,-length*.55],[1,-14]],m.kind==='counter'?'#bbffff':'#fff7bb',2.1);
   glow(0,-length+2,11,'#ffe291',.63);c.restore()
  }
  sleeve(near,hand,side,false);
  if(p.charge){
   const charge=clamp(p.charge/.42);
   glow(...hand,24+17*charge,'#ff9932',charge*.6);
   for(let i=0;i<6;i++){
    const q=i*TAU/6+t*6,r=14+7*(1-charge);
    oval(hand[0]+cos(q)*r,hand[1]+sin(q)*r,1.6,1.6,charge===1?'#fff9cd':'#ff922d')
   }
  }
  c.restore()
 }
 return {hero,arm,legs,limb,sash}
}
window.makeRig=rig
})();
