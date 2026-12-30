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
 function portrait(x,y,turn,tilt){
  c.save();c.translate(x,y);c.rotate(tilt);
  // Front-facing passing pose as the shoulders switch sides.
  const profile=smooth((abs(turn)-.06)/.46);
  if(profile<1){
   oval(0,-9,11,12,'#20191c');
   oval(turn*4,-6,8.5,10,skin,outline,1.3);
   for(const i of [-1,1]){oval(turn*6+i*4,-7,1,1.4,outline);line([[turn*5+i*2,-10],[turn*5+i*7,-11]],outline,1.2)}
   path([[-11,-14],[-11,-3],[-7,-6],[-5,-11],[-2,-8],[1,-13],[9,-10],[11,-15]],'#23191b');
   line([[-2,-2],[2,-2]],'#672d20',1);
   path([[-10,-14],[-9,-23],[4,-25],[11,-15],[7,-12],[-10,-14]],'#2e2423',outline,1.3)
  }
  c.globalAlpha*=profile;c.scale(turn<0?-1:1,1);
  path([[-16,-24],[13,-25],[15,-6],[8,1],[1,2],[0,5],[-8,4],[-10,-1],[-16,-8]],null);
  c.closePath();c.clip();c.drawImage(art.nayan,1470,450,114,104,-16,-25,31,29);
  c.restore()
 }
 function hero(g){
  const p=g.p,t=g.time,f=p.turn,side=f<0?-1:1,wind=g.shop?0:g.street.wind;
  const speed=p.pace,air=p.air,drive=speed*(1-air),land=sin(PI*p.land/.17);
  const a=p.gait,hang=p.swing,climb=p.mantle,up=clamp(-p.dy/720);
  const angle=hang?hang.a:0,sway=sin(t*3.6);
  const slashing=p.attack>0,u=slashing?clamp(1-p.attack/.29):0;
  const windup=smooth(u/.23),cut=smooth((u-.18)/.46),recover=smooth((u-.63)/.37);
  const reach=sin(PI*cut)*(1-recover),stretch=(windup-recover);
  const press=climb?sin(PI*climb.t/.205):0;
  const hipY=-46+cos(a*2)*2.4*drive+land*8+press*7+sin(t*3.6)*.8+3*stretch;
  const hipX=reach*f*7-p.lean*3;
  const lean=drive*f*7+up*f*4+6*p.lean+(cut*12-5)*stretch*f+press*f*12-(p.hurt?10*f:0);
  const shoulder=[hipX+lean,hipY-26+3*drive+2*land];
  const cloth=clamp(.5+(wind*.0022-p.dx*.0022-.38*f)*.5)*2-1;
  if(p.on)oval(p.x,p.y-1,32+7*speed,5,'#1c101c6c');
  if(!g.shop&&g.street.damp>.12&&p.on&&p.y>870){
   c.save();c.globalAlpha=g.street.damp*.48;
   for(let j=0;j<7;j++)oval(p.x+sin(4*j+g.time*4)*5,p.y+3+2*j,14-j,1,j%2?'#e9a462':'#312824');
   c.restore()
  }
  if(p.swing){
   line([[hang.x,hang.y],[p.x+5*f,p.y-85]],'#3e1b0e',6);
   line([[hang.x,hang.y],[p.x+5*f,p.y-85]],'#ffcf73',3);
   c.setLineDash([4,5]);line([[hang.x,hang.y],[p.x+5*f,p.y-85]],'#ae5f23',2);c.setLineDash([])
  }
  c.save();c.translate(p.x,p.y);
  if(p.inv)c.globalAlpha=.76+.24*cos(25*p.inv);
  c.lineJoin='round';c.lineCap='round';
  if(hang){c.translate(0,-84);c.rotate(-angle*.55);c.translate(0,84)}
  const foot=i=>{
   const q=(a/TAU+i*.5)%1,sign=i?1:-1;
   // Contact half travels back at the same speed as the street.
   const span=39+29*speed;
   const phase=q<.5?.5-2*q:smooth((q-.5)*2)-.5;
   const lift=q<.5?0:sin((q-.5)*TAU);
   let x=blend(sign*8,phase*f*span,clamp(speed*2.3))+3*sign*(1-abs(f));
   let y=-4-lift*(8+17*speed);
   x=blend(x,f*(sign*(hang?11:16)-6-12*up),air);
   y=blend(y,(i?-8:-18)-(i?19:8)*up,air);
   if(climb&&i)y-=15*press;
   const rx=reach*(i?12:-9)*f;
   legs([hipX+sign*2,hipY],[x+rx,y],f,side,'#c2885f',i,lift*.66+air*.27)
  };
  const near=[shoulder[0]-2*f,shoulder[1]],far=[shoulder[0]+4*f,shoulder[1]+1];
  const lamp=[far[0]+f*(8+22*p.grip-16*drive*cos(a)*(1-p.grip)),far[1]+24-28*p.grip+2*sway];
  const handle=hang?[5*f,-85]:lamp;
  const lift=climb?[climb.tx-p.x,climb.ty-p.y]:handle;
  foot(0);
  arm(far,lift,-f,false,'#d8b184');
  foot(1);
  const x=hipX,y=hipY;
  sash(x,y,t,air,t,cloth,'#ad2628','#ec834b',52);
  sash(x-2,y+2,-1,air,t+.3,cloth*.77,'#cd3826','#ffac65',44);
  path([[x-11,y+1],[x-16,y+11],[x-5,y+4],[x-7,y+10],[x+8,y+1]],'#d19760');
  path([[x-12,y-5],[x+11,y-4],[x+16,y+10],[x+1,y+7],[x-15,y+11],[x-12,y-5]],linen,outline,1.35);
  const [sx,sy]=shoulder;
  path([[sx-10,sy-4],[sx+8,sy-4],[sx+12,sy+4],[x+11,y],[x-12,y],[sx-11,sy+4]],'#192844',outline,1.5);
  path([[sx-f*6,sy-4],[sx+f*8,sy-4],[sx+10*f,sy+4],[x+7*f,y],[x+f,y]],linen);
  line([[sx+9*f,sy+2],[x+2*f,y-4]],'#bc8657',1.5);
  path([[x-12,y-5],[x+12,y-6],[x+12,y],[x-12,y+2],[x-12,y-5]],'#ca3429',outline,1.2);
  line([[x-11,y-4],[x+11,y-5]],'#ffa24d',1);
  line([[x-10,y],[x+10,y-2]],'#6e2024',1.1);
  line([[sx-9,sy-3],[x-8,y-6]],'#58617b',1);
  line([[sx+f,sy-1],[sx+7*f,sy+5],[x+f,y-7]],'#a56039',1);
  for(let j=0;j<4;j++)line([[x-8+5*j,y-4],[x-10+5*j,y-1]],'#ffb056',.8);
  c.save();c.translate(sx-10*f,sy+8);c.rotate(f*.42);
  for(let i=0;i<4;i++)oval(0,0,6+i*1.9,9+i*1.86,null,i%2?'#582f17':'#edb352',2.45);
  for(let j=0;j<18;j++){const a=j*TAU/18;
   line([[9*cos(a),12*sin(a)],[12*cos(a+.16),15*sin(a+.16)]],'#a46120',1)}
  line([[-9,6],[-6,12]],'#ffcd67',3);c.restore();
  portrait(sx+f*2,sy-4,f,lean*.014+sway*.025);
  const lp=hang||climb?[x+f*10,y-2]:handle;
  c.save();c.translate(...lp);c.rotate(.14*sin(2*a)*drive+clamp(wind*.0006+.5)-.5);
  lantern(0,10,.46);glow(0,10,21+104*p.reveal,'#ff9621',.24+.21*p.reveal);c.restore();
  let hand=[near[0]+f*(3+cos(a)*drive*24),near[1]+26-drive*(12+7*cos(a))];
  const sign=p.combo?1:-1;
  const theta=sign===1?blend(-2.05,.56,cut):blend(.56,-2.05,cut);
  if(slashing){
   const m=smooth(u/.18)*(1-recover);
   hand=[blend(hand[0],near[0]+f*(12+19*cos(theta)),m),blend(hand[1],near[1]+5+22*sin(theta),m)];
  }else if(climb)hand=lift;
  else if(p.wall)hand=[p.wall*20,sy+6];
  else if(hang)hand=[-6*f,-81];
  else if(air>0)hand=[blend(hand[0],near[0]-f*17,air),blend(hand[1],near[1]+15,air)];
  arm(near,hand,-f);
  if(slashing){
   c.save();c.translate(...hand);c.scale(side,1);c.rotate(theta);
   c.globalAlpha*=smooth(u/.09)*(1-smooth((u-.78)/.22));
   const n=(80+11*reach)*(1-.74*recover);
   glow(n*.55,0,n*.58,'#ff8a18',.43);
   path([[3,-4],[n-16,-3],[n,-7],[n-9,0],[4,4]],'#fffaaf','#ff9f20',2);
   line([[7,0],[n-9,-3]],'#fff',2);line([[4,-8],[4,8]],'#e27e25',3);c.restore();
   if(cut>.01){
    c.save();c.translate(...near);c.scale(side,sign);
    const end=theta*sign;
    for(let j=0;j<19;j++){
     const f0=j/19,ang=end-f0*min(1.8,cut*2.65);
     c.globalAlpha=(1-f0)*(1-recover);
     c.beginPath();c.arc(7,5,107-j*.65,ang-.14,ang+.04);c.lineWidth=12-10*f0;c.strokeStyle='#ff9e24';c.stroke();
     c.lineWidth=4*(1-f0);c.strokeStyle='#fff4ad';c.stroke()
    }
    c.restore()
   }
  }
  c.restore()
 }
 return {hero,arm,legs,limb,sash}
}
window.makeRig=rig
})();
