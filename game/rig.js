// Animated bodies in local shoe coordinates. Legs articulate to a foot target.
// The draw order separates far limbs, torso, near limbs, equipment and cloth.
(() => {
'use strict';
const {cos,sin,PI,abs,max,min,hypot}=Math,TAU=2*PI;
const clamp=t=>max(0,min(1,t)),blend=(x,y,t)=>x+(y-x)*t;
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const outline='#241723',linen='#fff0ca',skin='#df8952',deep='#ab532a';
function rig(kit){
 const {art,oval,line,path,glow,lantern}=kit;
 let c=kit.c;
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
  const angle=Math.atan2(b[1]-elbow[1],b[0]-elbow[0]);
  c.save();c.translate(...b);c.rotate(angle);c.scale(.78,.78);
  palm([0,0],0,1,!near,'run');c.restore()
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
 // Animation cels. A short, filtered resolution pyramid avoids sampling
 // the entire painted source for a 12-pixel cuff on a standard display.
 const parts=[[33,3,253,301],[344,2,243,304],[660,1,241,305],[946,5,291,297],
  [77,316,199,298],[338,318,252,303],[625,338,319,288],[992,319,224,309],
  [82,640,142,286],[375,642,190,291],[697,639,153,296],[942,733,309,115],
  [80,943,155,308],[383,938,123,311],[568,1022,226,155],[803,990,440,248]];
 const levels=[art.attire||art.rig];
 if(typeof document!=='undefined'&&document.createElement){
  for(const width of [627,314,157,79]){
   const tile=document.createElement('canvas');tile.width=tile.height=width;
   const ctx=tile.getContext('2d');
   ctx.imageSmoothingEnabled=true;
   ctx.drawImage(levels.at(-1),0,0,width,width);levels.push(tile)
  }
 }
 let density=1;
 function sprite(i,x,y,w,h){
  const [sx,sy,sw,sh]=parts[i];
  let level=0;
  while(level+1<levels.length&&Math.min(sw/w,sh/h)*levels[level+1].width/1254>=density*1.1)level++;
  const scale=level?levels[level].width/1254:1;
  c.drawImage(levels[level],sx*scale,sy*scale,sw*scale,sh*scale,x,y,w,h)
 }
 function part(i,x,y,w,h,turn=0,side=1,anchor=.5){
  c.save();c.translate(x,y);c.rotate(turn);c.scale(side,1);
  sprite(i,-w*.5,-h*anchor,w,h);c.restore()
 }
 function segment(i,a,b,w,top,end,side,offset=0){
  const dx=b[0]-a[0],dy=b[1]-a[1];
  c.save();c.translate(...a);c.rotate(Math.atan2(-dx,dy)+offset*side);
  c.scale(side,1);sprite(i,-w/2,-top,w,hypot(dx,dy)+top+end);c.restore()
 }
 // Solve a bent chain in 3D between a socket and its goal. The pole
 // rotates with the chest. Only the elbow/knee is projected back, so
 // a planted foot or a hand on a moving rope never slips off its target.
 function hinge(a,b,segmentLength,bend,z0,z1,depthBend){
  const x=b[0]-a[0],y=b[1]-a[1],z=z1-z0;
  const d=max(.01,hypot(x,y,z)),planar=max(.01,hypot(x,y));
  // Ease into extension. A hard square-root cutoff makes knees pop.
  const delta=segmentLength*segmentLength-d*d*.25;
  const arc=Math.sqrt((delta+hypot(delta,35))*.5);
  const sideways=cos(depthBend)*bend,forward=sin(depthBend);
  const tilt=forward*z/d;
  const k=306/(306-(z0+z1)*.5-arc*forward*planar/d);
  return [(a[0]+b[0])*.5+arc*k*(y*sideways-x*tilt)/planar,
          (a[1]+b[1])*.5-arc*k*(x*sideways+y*tilt)/planar]
 }
 // Local +X runs from wrist to knuckles. Mirror the thumb independently
 // for the two palms. Props pass behind the curled fingers only once.
 function palm(b,angle,side,far,pose,flex=0,curlTarget=null){
  c.save();c.translate(...b);c.rotate(angle);c.scale(1,side*(far?-1:1));
  const fill=far?'#cb7040':'#ea955b',shade=far?'#994026':'#b75d36',rim='#492222';
  const closed=['lamp','rope','sword','fist'].includes(pose);
  const curl=clamp(curlTarget??(closed?1:pose==='reach'?.03:pose==='brace'?.16:pose==='run'?.67:.32+flex*.13));
  const spread=(pose==='brace'?1.32:.86)*(1-.54*curl);
  path([[-5,-2.4],[-1.1,-3.35],[2.4,-2.6],[3.4,.8],[2.4,2.95],[-.8,3.2],[-5,2.4]],fill,rim,.82);
  line([[-4,2],[0,2.6],[2,2]],shade,1);
  for(let i=3;i>=0;i--){
   // The index leads a reach, the last two fingers close around
   // the hilt first. Preserve the outline of the bent knuckles.
   const bend=clamp(curl+(i-1.5)*.36*curl*(1-curl)+flex*(i-2)*.04);
   const y=-2+i*1.34,len=[4.9,5.4,4.56,3.5][i],x=1.3+len*(1-bend*.65);
   const tip=y+(i-1.4)*spread*(1-bend)+bend*.72;
   const points=[[1.1,y],[x,y+(i-1.5)*spread*.48],[x+1.35-3.24*bend,tip]];
   line(points,rim,2.03);line(points,i===3?shade:fill,1.32)
  }
  const thumb=pose==='lamp'?[[-2,-2.4],[.3,-3.9],[2.8,-2.1]]:closed?
    [[-2,-2.3],[.9,-3],[2.7,-1.2],[1.7,.25]]:[[-2,-2],[.55,-4.05],[3.15,-4.4+curl]];
  line(thumb,rim,2.7);line(thumb,fill,1.72);
  line([[-1.9,-2.2],[-.4,-2.9]],'#ffc488',.65);
  c.restore()
 }
 // Lift the clavicle toward an overhead grip instead of stretching
 // the forearm. A maximum length also protects fast aerial blends.
 function reachLimit(a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1],length=hypot(dx,dy);
  if(length<34)return;
  const slide=min(8,(length-34)*.76)/length;
  a[0]+=dx*slide;a[1]+=dy*slide;
  const shorten=max(0,1-slide-37.5/length);
  b[0]-=dx*shorten;b[1]-=dy*shorten
 }
 function sleeve(a,b,side,far,pose,drag,f,curl){
  const depth=far?-1:1;
  // Passing through a short, end-on projection used to mirror the
  // elbow instantaneously. Keep a continuous elbow pole during turns.
  const d=hypot(b[0]-a[0],b[1]-a[1]);
  const elbow=hinge(a,b,19,-f,depth*7,depth*12,depth*(.64+.2*sin(b[1]*.04)));
  const tuck=1-smooth((d-6)/12);
  elbow[0]=blend(elbow[0],a[0]-f*13,tuck);
  elbow[1]=blend(elbow[1],a[1]+11,tuck);
  const hue=far?'#b9673b':'#db8346';
  const turn=Math.atan2(b[1]-elbow[1],b[0]-elbow[0]);
  const wrist=[b[0]-3.4*cos(turn),b[1]-3.4*sin(turn)];
  limb(elbow,wrist,4.34,2.45,hue,far?'#8f4429':'#bb5c33','#432317');
  oval(...elbow,3.93,3.9,hue);
  segment(8,a,elbow,13.8,3.5,3,side,-.065);
  const angle=turn+drag*f;
  if(pose!=='hidden')palm(b,angle,side,far,pose,drag,curl);
  return angle
 }
 const mixPoint=(a,b,t)=>[blend(a[0],b[0],t),blend(a[1],b[1],t)];
 const move=(a,d,angle)=>[a[0]+sin(angle)*d,a[1]+cos(angle)*d];
 function braid(start,end,bow,arc,t){
  const d=hypot(end[0]-start[0],end[1]-start[1]);
  const pts=Array.from({length:29},(_,i)=>{
   const u=i/28,curve=sin(PI*u);
   return [blend(start[0],end[0],u)+curve*(bow+arc*.14*sin(8*u-t*18)),blend(start[1],end[1],u)+curve*arc]
  });
  line(pts,'#321e15',5.1);line(pts,'#b5753d',3.75);line(pts,'#ffdc91',1.45);
  c.save();c.setLineDash([1.65,4.2]);line(pts,'#754128',3);c.restore();
  if(d>14)oval(...end,4,4,'#c1904b','#352013',1.2)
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
 // Sweep a two-sided strip along the links. z controls foreshortening
 // and turns the embroidered edge into and away from the key light.
 function streamer(fabric,x,y,length,width,color,thread,offset=0,base=0,floor=Infinity,night=0){
  if(!fabric)return;
  const {links,wet}=fabric;
  const right=[],left=[],seam=[];
  let z=0;
  for(let i=0;i<=links.length;i++){
   const u=i/links.length,l=links[min(i,links.length-1)];
   const a=l.angle+offset*(1-.33*u)+base*max(0,1-u*1.7);
   const w=width*(1-u*.34)*(.98-.45*abs(l.z));
   const scale=280/(280+z);
   const nx=cos(a)*w*scale,ny=-sin(a)*w*scale;
   left.push([x-nx,min(floor,y-ny)]);right.push([x+nx,min(floor,y+ny)]);
   seam.push([x+nx*.7,min(floor,y+ny*.7)]);
   const step=length*scale/links.length;
   z+=step*l.z;x+=step*sin(a);y=min(floor-1,y+step*cos(a))
  }
  const shape=left.concat(right.slice().reverse());
  path(shape,color,'#271521c4',min(1.3,width*.34));
  if(wet+night>.04){
   c.save();c.globalAlpha*=min(.49,wet*.32+night*.24);
   path(shape,'#0b1831');c.restore()
  }
  for(let i=1;i<right.length;i++){
   const l=links[i-1];
   if(abs(l.z)<.12)continue;
   path([left[i-1],left[i],right[i],right[i-1]],l.z>0?'#ffd39d26':'#130d2644')
  }
  line(seam,thread,min(1.24,width*.28));
  if(width>4)line([left.at(-2),right.at(-2)],thread,1)
 }
 // Model the near and far joint sockets around a vertical axis. The
 // projection keeps the world-space sole targets and sword hit boxes fixed.
 function socket(point,turn,side,radius,offset){
  const yaw=Math.asin(max(-1,min(1,turn))),z=side*radius*sin(yaw),k=268/(268-z);
  return [point[0]+side*(radius*cos(yaw)+offset*sin(yaw))*k,point[1]+z*.117,k]
 }
 function hero(g){
  const p=g.p,t=g.time,j=p.joints,r=p.swing,cast=p.cast,release=p.release;
  const m=p.motion,w=m?.weight||0,dir=m?.dir||p.face;
  const [,,,shift,pitch,sink]=m?.pose||[0,0,0,0,0,0];
  const f=p.turn,side=f<0?-1:1,a=p.gait,s=p.pace;
  const front=1-smooth((abs(f)-.13)/.72),stride=s*(1-p.air);
  const run=p.sprint*stride,wall=abs(j.wall),dash=clamp(j.dash);
  const brace=j.braceKnee||0,shock=j.absorb||0,recoil=j.coilBack||0;
  const climb=p.mantle,pull=climb?sin(PI*climb.t/.205):0;
  const help=sin(PI*g.helpTime/.56),up=clamp(-j.fall),drop=clamp(j.fall);
  const idle=clamp(j.rest),pose=name=>j.kind===name?idle:0;
  const sit=pose('sit')+pose('dangle'),look=pose('look')+pose('fold');
  const breath=sin(t*(3.36+1.92*j.heave))*(1+.7*j.heave),breeze=(g.shop?0:g.street.wind)*.001;
  const night=g.shop?g.ambience:g.arena?g.arena.light:g.street.night;
  const tumble=p.roll?smooth(1-p.roll/.31):0;
  const fold=sin(PI*tumble);
  const festival=g.outfit===1,indigo=g.outfit===2;
  const roll=p.spin?smooth(1-p.spin/p.duration):0;
  const twirl=r?0:m?.kind==='spin'?smooth(m.elapsed/.293):0;
  const tuck=max(fold,sin(PI*(roll||twirl))),listen=clamp(j.listen||0);
  const thrown=cast?clamp(cast.t/cast.duration):0;
  const toss=clamp((j.beat-.66)/1.22),lift=pose('toss')*sin(PI*toss);
  const catching=r?smooth(r.t/.145):release?1:0;
  const releaseWeight=release?1-smooth(release.t/.235):0;
  // Reach with the ribcage before the rope tightens. During an aerial
  // transfer blend from the outgoing angle through the throw, then let
  // the thighs keep trailing until the new hand actually bears the load.
  const preload=cast&&!cast.tap?smooth(thrown)*(.42+.58*p.air):0;
  const letGo=releaseWeight*(1-preload);
  const hanging=r?1:letGo+preload;
  const nextAngle=cast?Math.atan2(cast.x-p.x,p.y-58-cast.y):0;
  const pivot=-54-4*hanging+fold*21;
  const ahead=release?.ahead;
  const aim=ahead?Math.atan2(ahead.x-p.x,p.y-58-ahead.y):0;
  const arrive=ahead&&cast?release.t+cast.duration-cast.t:ahead?.duration;
  const angle=r?-r.a:ahead?blend(release.angle,aim,smooth(release.t/arrive)):
   (release?.angle||0)*letGo+nextAngle*preload;
  const rot=(p.arc*roll+dir*twirl+p.rollSide*tumble)*TAU+angle;
  const scale=c.getTransform?.();density=scale?hypot(scale.a,scale.b):1;
  const land=clamp(j.lower),sinkIdle=pose('dog')*22+sit*35;
  const weightShift=sin(2*a+.68)*stride;
  const shiftX=dir*shift*w+listen*f*1.1*sin(1.9*t)-p.lean*2+f*7*dash+3*j.brake-f*(3.6*shock+6*recoil)+1.8*f*weightShift;
  const shiftY=3.9*stride+2.7*weightShift+run*(1.4*sin(a*2-.7)-1.8)+brace*7+6*shock+land*14+j.push*4+fold*14+p.coil*16+help*11+tuck*5+pull*9+.65*breath+w*sink+sinkIdle+dash*8;
  // Sling the waist behind the gripping arm. Flex through impact, extend
  // under load, then bring the pelvis forward on the upswing.
  const hip=[blend(shiftX,-10*f+14*j.hips-5*j.drag+5*w*dir,hanging),
   blend(-58+shiftY,-58+7*(1-catching)-4*j.stretch-3*cos((r?.steps||0)*2)*(r?.climb||0),hanging)];
  const lean=f*(pose('dog')*15-pose('lean')*11+pose('wound')*12+pose('pray')*9+pose('lamp')*6+
   help*13+dash*14+stride*2+run*9-3*brace+listen*(1.3+1.5*sin(t*3.1))-7*recoil-3*shock+p.air*(up*5+drop*2)+pull*10-j.recoil*13+sit*4)+p.lean*5-3*j.brake+dir*pitch*w+6*j.wall+f*(j.heave*2+j.look*5+land*7)+6*j.slope;
  const top=[blend(hip[0]+lean,-14*f+2*j.hips-5*j.pump+dir*pitch*w*.45,hanging),
   hip[1]-32+min(11,.011*lean*lean)*(1-hanging)+land*2+breath*.55];
  const [x,y]=hip,[sx,sy]=top;
  const tilt=Math.atan2(sx-x,y-sy);
  const shoulder=socket(top,j.twist,-1,8,4),other=socket(top,j.twist,1,8,4);
  const near=[shoulder[0],shoulder[1]+3],far=[other[0],other[1]+2];
  const pend=(j.shoulders||0),grip=p.grip;
  const follow=j.trailing||0;
  const armSwing=(pend*.48+follow*.52)*(15+9*run);
  const swingDelay=sin(a-.77)*stride,resting=(1-stride)*(1-p.air);
  // Opposition to the forward knee. The lamp hand carries its load in a
  // short arc. The free wrist follows the elbow further through each beat.
  let hold=[far[0]+f*(13+16*grip-armSwing*(.52-.42*grip)+swingDelay*2),
   far[1]+26-29*grip-abs(armSwing)*.21+1.4*breath-4*run-1.5*swingDelay];
  const elbowFlick=run*max(0,pend)*max(0,follow);
  let hand=[near[0]+f*(3+armSwing+4*run+resting*(1.1*breath+1.5*sin(t*2.6))),
   near[1]+34-run*11-abs(armSwing)*.18-armSwing*(.1+.32*run)-3*brace-4*elbowFlick+1.6*swingDelay+resting*breath];
  const toward=(pt,x,y,n)=>{pt[0]=blend(pt[0],x,n);pt[1]=blend(pt[1],y,n)};
  const gestureBeat=.5-.5*cos(t*3.2);
  toward(hand,near[0]+f*(22+4*gestureBeat),sy+12+6*gestureBeat,listen*(.22+.78*gestureBeat));
  toward(hand,sx+5*f,sy-19,clamp((abs(p.dx)-515)/380)*p.air*(1-dash)*(1-hanging)*(1-w));
  toward(hand,near[0]-f*(21+10*up),near[1]+18-25*drop,p.air);
  toward(hold,far[0]+f*24,far[1]+11-21*drop,p.air*(1-grip));
  toward(hand,near[0]-f*30,sy+3,clamp(j.glide+dash));
  toward(hold,far[0]+f*31,sy+3,clamp(j.glide));
  toward(hand,j.wall*23,sy+5,wall);toward(hold,j.wall*23,sy-14,wall);
  toward(hand,sx+17*f,sy+16,tuck);toward(hold,sx+18*f,sy+11,tuck);
  toward(hand,22*f,sy+27,help);toward(hold,18*f,sy+21,help);
  toward(hold,sx-23*dir,sy+13,w*(1-grip));
  toward(hold,sx+f*(28+3*sin(t*3)),sy-4+2*cos(t*2),pose('lamp')+pose('warm'));
  toward(hold,sx-7*f,sy+16,pose('fold'));
  toward(hold,sx+17*f,sy+3,pose('pray')+pose('hands'));
  toward(hold,sx+f*(30+6*cos(t*6)),sy+4+2*sin(t*6),pose('wipe'));
  toward(hold,23*f,sy-19,pose('stretch'));
  toward(hand,17*f,sy+10,pose('fold')+pose('wound'));
  toward(hand,sx+16*f,sy+3,pose('pray')+pose('hands')+pose('warm'));
  toward(hand,sx+23*f,sy+16+cos(t*3)*2,pose('lamp'));
  toward(hand,-23*f,sy-19,pose('stretch'));
  toward(hand,11*f,sy-23,pose('rain')+pose('hat'));
  toward(hand,11*f,sy-7,pose('yawn'));
  toward(hand,-19*f,sy+12,pose('rope'));
  toward(hand,sx+26*f,sy+27+4*sin(t*8),pose('dog'));
  toward(hand,19*f,sy+6,pose('coin'));
  toward(hand,sx+22*f,sy+16-lift*23,pose('toss'));
  toward(hand,sx+16*f,sy+25+3*sin(t*6),pose('wipe'));
  toward(hand,x+f*22,sy+24+3*sin(t*2),sit);
  toward(hand,sx+19*f,sy+11,j.recoil);
  if(climb){
   const tx=clamp((climb.tx-p.x+29)/58)*58-29;
   toward(hold,tx,min(sy+25,climb.ty-p.y),pull);
   toward(hand,tx-8*f,min(sy+26,climb.ty-p.y),pull)
  }
  const world=([xx,yy])=>[p.x+xx*cos(rot)-(yy-pivot)*sin(rot),p.y+pivot+xx*sin(rot)+(yy-pivot)*cos(rot)];
  const local=(xx,yy)=>[(xx-p.x)*cos(rot)+(yy-p.y-pivot)*sin(rot),pivot+(yy-p.y-pivot)*cos(rot)-(xx-p.x)*sin(rot)];
  if(p.on)oval(p.x,p.y-1,28+7*s,4.6,'#160e207c');
  if(!g.shop&&g.street.damp>.12&&p.on&&p.y>870){
   c.save();c.globalAlpha*=g.street.damp*.36;
   for(let i=0;i<9;i++)oval(p.x+sin(4*i+t*3)*5,p.y+3+3*i,15-i,1.8,i<5?'#482b37':'#ffc068');c.restore()
  }
  // Sweep the free arm forward in a curved reach. Its wrist should
  // pass in front of the chest, never backwards through the shoulder.
  let second=0;
  const freeArm=(target,grasp)=>{
   const back=[near[0]-f*14-7*j.drag,near[1]+23-7*j.pump*f];
   const u=clamp(grasp)*(1-w);
   const arc=sin(PI*u);
   const xy=mixPoint(back,target,u);
   xy[0]+=arc*f*24;
   // Keep the grip above the elbow as the torso turns through front view.
   xy[1]+=arc*(8-21*(1-f*f));
   toward(hand,...xy,hanging);
   second=u*hanging
  };
  if(p.zip){
   const z=p.zip,u=z.t/z.duration;
   const dx=z.x-sx-p.x,dy=z.y-sy-p.y,n=max(1,hypot(dx,dy));
   toward(hold,sx+31*dx/n,sy+31*dy/n,1);
   toward(hand,sx-26*f,sy+15+9*sin(PI*u),.84);
   braid(world(hold),[z.x,z.y],0,0,t)
  }else if(cast){
   // Overhand windup followed by a weighted loop on a ballistic arc.
   const u=smooth((thrown-.17)/.83);
   // The throw rolls up the outside of the shoulder. Never interpolate
   // between a low hand and an overhead hand straight through its socket.
   const pass=release||p.lastHook!=null;
   const pivotGrip=release?blend(66,57,thrown):57;
   const extend=release?blend(releaseWeight,1,smooth(thrown)):smooth(thrown/.91);
   const curve=sin(PI*extend);
   toward(hold,0,pivot-pivotGrip,extend);
   hold[0]+=f*19*curve;
   hold[1]+=3*curve;
   if(!pass)toward(hand,near[0]-f*19,near[1]+17+8*sin(PI*u),smooth(thrown/.3));
   freeArm([0,pivot-45],j.grasp);
   const root=world(hold),tip=mixPoint(root,[cast.x,cast.y],u);
   tip[1]-=sin(PI*u)*73;
   braid(root,tip,19*f*sin(u*PI),57*sin(PI*u),t);
   oval(...tip,7+6*sin(PI*u),7,null,'#efb968',2)
  }else if(r||release){
   const phase=r?.steps||0,lift=r?.climb||0;
   const reach=blend(57,66,catching)-7*lift+3*j.stretch;
   const y0=pivot-reach,dy=lift*sin(phase)*10;
   const swap=lift*smooth((sin(phase)-.36)/.5);
   const upper=[0,y0+dy],lower=[0,y0+12-dy];
   toward(hold,upper[0],upper[1],hanging);
   if(!r)hold[0]+=f*19*sin(PI*hanging);
   freeArm(lower,j.grasp);
   if(r){
    // One hand stays rooted while the other slides by during a climb.
    const slide=smooth((second-.8)/.16);
    hold[0]=3*f*swap*slide;
    hand[0]-=3*f*lift*smooth((-sin(phase)-.38)/.5)*slide;
    const start=world([0,min(upper[1],second>.86?lower[1]:upper[1])]);
    braid(start,[r.x,r.y],0,0,t);
    const tail=world([4*f+4*f*sin(6*t)+j.feet*6,upper[1]+23]);
    braid(start,tail,2*f,0,t)
   }else{
    const root=world(hold),tip=mixPoint(root,[release.x,release.y],releaseWeight**2);
    braid(root,tip,39*f*sin(PI*releaseWeight),36*(1-releaseWeight),t)
   }
  }
  if(p.dash)for(let i=0;i<8;i++){
   const xx=p.x-f*(24+72*i/8),yy=p.y-25-i*9;
   line([[xx,yy],[xx+f*54,yy-2]],'#a1fffeaf',2)
  }
  streak(p,t);
  // Render a small transparent actor pass at greater than screen
  // resolution. Rope and trails remain in world space at native resolution.
  const surface=kit.beginActor?.(p.x,p.y-65,density);
  if(surface){c=surface.ctx;density=surface.density}
  c.save();c.translate(p.x,p.y+pivot);c.rotate(rot);c.translate(0,-pivot);
  if(p.inv)c.globalAlpha=.81+.19*cos(25*t);
  c.lineJoin='round';c.lineCap='round';
  function leg(i){
   const q=(a/TAU+i*.5)%1,sign=i?1:-1;
   const foot=Maru.footPose(q,p.sprint,p.stepLength);
   const raised=foot.lift/32;
   const contact=p.soles?.[i];
   const step=contact?.x??blend(sign*10*f+sign*front*9,foot.x*f+sign*front*9,stride);
   const lunge=w*(1-run)*sin(PI*smooth(((m?.elapsed||0)-.04)/.32));
   const pelvis=socket(hip,f,sign,5.7,2+3*stride*cos(a));
   const root=[pelvis[0],pelvis[1]+3];
   const ankle=[step+dir*(sign*w*(1-run)*(i?11:6)+lunge*(i?6:1)),-5-(contact?.h??foot.lift*stride)];
   if(p.ground){
    const roof=p.ground;
    ankle[1]+=Maru.heightAt(roof,p.x+ankle[0])-Maru.heightAt(roof,p.x)
   }
   toward(ankle,f*(sign*18-6-10*up+5*drop+sign*9*j.bend),i?-10-21*up-23*j.bend:-28-5*up+10*drop,p.air);
   toward(ankle,sign*f*14-9*f,i?-27:-44,clamp(dash+pull));
   toward(ankle,j.wall*(i?19:6),i?-34:-5,wall);
   toward(ankle,x+f*(i?19:-1),y+(i?8:19),tuck);
   toward(ankle,x+f*(i?38:17),-5,sit);
   toward(ankle,x+f*(19+sign*4+7*sin(t*4+sign)),23+5*sin(t*4+sign),pose('dangle'));
   let heel=j.slope*(1-p.air)+side*((contact?.angle??foot.pitch*stride)+p.air*(i?.18:.74)+w*(i?0:.26));
   let knee=hinge(root,ankle,27,side,sign*6,sign*(7+4*raised),sign*(.13+front*1.29+.27*tuck));
   if(hanging){
    // The thigh leads the ankle. The leading leg extends through the
    // bottom, the trailing knee folds as the player builds momentum.
    const pump=clamp(abs(j.hips)+abs(j.feet)*.6);
    const pedal=(r?.climb||0)*sin(r?.steps||0)*sign;
    const thigh=side*max(-.48,min(1.41,
     side*(.34*j.hips+.13*j.feet+.23*j.pump)+.08+.3*pump+sign*(.18+.34*pump)+pedal*.62+.033*sin(t*4+sign)));
    const bend=.22+(.56-.33*sign)*pump+abs(pedal)*.78+.34*(1-catching);
    const shin=side*max(-1.08,min(1.1,.43*side*j.feet+.24*side*j.drag+.61*side*thigh-bend));
    const k=move(root,27,thigh),foot=move(k,27,shin);
    knee=mixPoint(knee,k,hanging);toward(ankle,...foot,hanging);
    heel=blend(heel,.43*f-.36*j.feet+sign*.12,hanging)
   }
   part(11,ankle[0]+4*side,ankle[1]+2,19.5*pelvis[2],7.3,heel,side);
   segment(10,knee,ankle,15*pelvis[2],6,2,side,-.08);
   if(p.mud>.08){
    c.save();c.globalAlpha*=p.mud*.58;
    for(let n=0;n<5;n++)oval(ankle[0]+side*(n-2),ankle[1]-n*1.6,1.5,.9,'#713c28');
    c.restore()
   }
   segment(9,root,knee,18*pelvis[2],5,5,side,-.105);
   if(!i){line([root,knee,ankle],'#24173235',6)}
  }
  const stow=clamp(max(hanging,thrown*1.45,p.zip?1:0,j.lanternGrip||0));
  const carry=stow<.38;
  reachLimit(far,hold);
  const backPose=carry?'hidden':r||p.zip?'rope':cast||pull?'reach':wall>.4?'brace':'rest';
  const farCurl=cast?smooth((thrown-.64)/.31):r||p.zip?1:1-.68*stow;
  leg(0);const lampWrist=sleeve(far,hold,side,true,backPose,(pend-follow)*.33,f,farCurl);leg(1);
  // Flowing fabric follows acceleration with its own delayed response.
  const sashDye=indigo?'#2c4984':festival?'#c62326':'#b52b17';
  c.save();c.translate(x-9*f,y-1);c.rotate(-rot);
  const hem=p.on&&!p.roll?max(4,-y):Infinity;
  streamer(p.fabric,0,0,61,5.4,indigo?'#1a294e':'#861919','#e7904c',-.19*f,-.82*f,hem,night);
  streamer(p.fabric,1,1,54,6.1,sashDye,'#ffbd64',.09*f,-.65*f,hem,night);
  c.restore();
  if(j.glide>.04)for(const z of [-1,1])sash(x,y,z,1,t,z*clamp(j.glide)*.97,'#ae301d','#ffb560',65);
  const ropeOut=max(hanging,thrown,p.zip?1:0);
  part(7,sx-f*(13+3*run),sy+13,23-5*ropeOut,33-7*ropeOut,tilt-.29*f+.038*pend,side);
  if(g.has(1)&&!p.blade){
   const end=[x-f*29,y+19];
   line([[x+f*8,y-8],end],'#1b151c',6);
   line([[x+f*8,y-9],end],'#804423',3);
   oval(...end,2.7,3,'#eeae5b')
  }
  const facing=1-smooth((abs(j.twist)-.12)/.78);
  segment(facing>.5?5:4,top,hip,27+facing*6,7,4,side);
  if(festival||indigo){
   const hue=indigo?'#12395a':'#861920';
   path([[sx-7*f,sy-3],[sx+3*f,sy+3],[x-3*f,y-1],[x-11*f,y+1]],hue,outline,.87);
   line([[sx+2*f,sy+2],[x-3*f,y]],'#ffc270',1.35);
   for(let k=1;k<4;k++)oval(blend(sx,x,k/4)-4*f,blend(sy,y,k/4),1.4,1.4,'#ffc66b')
  }
  // Overlapping linen panels move separately from the woven belt.
  const sweep=(7*j.silk+2*pend+3*sin(6*t)*abs(breeze))*(1-.61*p.feetWet);
  const length=14+2*p.feetWet-2*tuck;
  path([[x-11,y],[x+10,y],[x+13+sweep*.6,y+length-1],[x+sweep,y+length+2],
   [x-14+sweep,y+length-1]],'#e6ba89','#482832',.92);
  path([[x+2,y+4],[x+sweep-3,y+length],[x+sweep+3,y+length]],'#926046');
  part(6,x,y+5,35,24,-lean*.009-.021*sweep,-side);
  if(festival||indigo)line([[x-12,y+2],[x+10,y-3]],indigo?'#204178':'#ffbf54',3.5);
  if(g.gear.includes(0)||g.gear.includes(2)){
   const charm=x-10*f+4*j.lamp;
   line([[x-10*f,y],[charm,y+13]],'#f09b39',1.8);
   oval(charm,y+14,3.5,4,g.gear.includes(2)?'#ffe486':'#ff9324',outline,.9)
  }
  const face=front>.76?2:front>.14||pose('look')>.8?1:p.cutting||dash>.6||run>.74?3:0;
  const gaze=f*(-.19*look+.27*(pose('lamp')+pose('hands'))-.27*lift-.21*hanging+.24*j.recoil+.37*j.look+land*.19);
  part(face,sx+2*f+lean*.085,sy-1,face===3?28.6:24.3,29.4,tilt*.47+gaze-.19*angle+.026*breath+.032*pend+f*(.15*drop-.08*up),side,.93);
  const lp=mixPoint(hold,[x+f*11,y+1],smooth((stow-.05)/.64));
  c.save();c.translate(...lp);c.rotate(j.lamp+breeze*.22-.09*pend-.18*p.lean+.055*sin(t*5)-.57*angle-.3*sin(rot));
  glow(0,17,21+87*p.reveal,'#ff9d21',.20+.18*p.reveal);
  part(12,0,10,g.gear.includes(1)?18:15.4,28,0,1);
  if(g.has(6))oval(0,15,4.5,5.6,'#a8ffff8a','#adfff4',.86);
  glow(0,16,10,'#ffc241',.5);
  c.restore();
  if(carry)palm(hold,lampWrist,side,true,'lamp');
  if(pose('coin'))oval(hand[0],hand[1]-6,4,5,'#d37333','#ffde8a',1.3);
  if(pose('wipe')||pose('toss')){
   const theta=f*(pose('toss')?TAU*2*toss+.22:.56+.14*sin(t*6));
   const centre=pose('toss')?17:0;
   c.save();c.globalAlpha*=idle;
   c.translate(hand[0]+centre*sin(.22*f),hand[1]-centre*cos(.22)-79*lift);
   c.rotate(theta);sprite(13,-11,-48+centre,22,62);c.restore()
  }
  if(p.blade){
   const b=p.blade;hand=mixPoint(hand,local(b.x,b.y),w);
   reachLimit(near,hand);
   c.save();c.translate(...hand);c.rotate(-rot);c.scale(dir,1);c.rotate(b.angle+PI/2);
   c.globalAlpha*=smooth(w*1.45);
   const length=b.span*(.86+.14*w);
   glow(0,-length*.53,38,'#ff8f10',.24+.15*w);
   const width=20+(b.depth||0)*.088;
   sprite(13,-width/2,-length,width,length+17);
   line([[-5,0],[0,-2],[6,0]],m.kind==='spin'?'#aafffd':'#ffc563',1.65);
   line([[0,-length+7],[1,-length*.55],[1,-15]],m.kind==='counter'?'#bbffff':'#fff7bb',1.5);
   glow(0,-length+2,10,'#ffe291',.6);c.restore()
  }
  if(!p.blade)reachLimit(near,hand);
  const grasp=second>.84;
  const gesture=p.blade&&w>.1?'sword':grasp?'rope':wall>.35||land>.4||sit>.3?'brace':
   pull||tuck||p.air>.3||lift>.35||pose('stretch')?'reach':run>.55?'run':pose('coin')?'fist':'rest';
  const loose=clamp((j.fingers||0)+.14*pend+.07*breath);
  const curl=max(smooth((second-.56)/.42),w,loose*(1-hanging)*(1-listen));
  sleeve(near,hand,side,false,gesture,(pend-follow)*.38+.12*swingDelay+.09*breath*resting,f,curl);
  if(p.hp<=2)line([mixPoint(near,hand,.39),mixPoint(near,hand,.53)],'#8a3d32',4);
  if(p.feetWet>.1){
   c.save();c.globalAlpha*=p.feetWet*.78;
   for(let i=0;i<3;i++)oval(sx-5*f+5*i,sy-25+((t*17+i*5)%9),.71,1.43,'#bfe6ff');
   c.restore()
  }
  if(p.charge){
   const charge=clamp(p.charge/.42);glow(...hand,24+17*charge,'#ff9932',charge*.6);
   for(let i=0;i<6;i++){
    const q=i*TAU/6+t*6,z=14+7*(1-charge);
    oval(hand[0]+cos(q)*z,hand[1]+sin(q)*z,1.6,1.6,charge===1?'#fff9cd':'#ff922d')
   }
  }
  c.restore();
  if(surface){kit.endActor(surface,p,night,g.shop?null:g.street);c=kit.c}
 }
 return {hero,arm,legs,limb,sash,streamer}
}
window.makeRig=rig
})();
