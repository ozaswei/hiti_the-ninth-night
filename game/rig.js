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
 // Animation cels. A short, filtered resolution pyramid avoids sampling
 // the entire painted source for a 12-pixel cuff on a standard display.
 const parts=[[28,12,263,293],[343,6,255,290],[661,7,257,292],[950,15,294,285],
  [79,321,186,282],[342,320,245,284],[630,347,308,267],[994,316,219,300],
  [79,639,143,279],[374,640,169,286],[705,638,153,292],[943,728,300,118],
  [76,943,160,311],[388,945,123,301],[568,1023,216,140],[812,989,422,238]];
 const levels=[art.rig];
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
 function sleeve(a,b,side,far){
  const elbow=joint(a,b,19,19,-side);
  const hue=far?'#b9673b':'#db8346';
  limb(elbow,b,4.45,2.85,hue,far?'#8f4429':'#bb5c33','#432317');
  oval(...elbow,4,4,hue);
  segment(8,a,elbow,14.6,6,3,side,-.095);
  // The wrist is set back from the palm centre. Keep the palm on the grip.
  const turn=Math.atan2(b[1]-elbow[1],b[0]-elbow[0]);
  part(14,b[0]-1.9*cos(turn),b[1]-1.9*sin(turn),13.5,8.7,turn,1);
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
 function hero(g){
  const p=g.p,t=g.time,j=p.joints,r=p.swing,cast=p.cast,release=p.release;
  const m=p.motion,w=m?.weight||0,dir=m?.dir||p.face;
  const [,,,shift,pitch,sink]=m?.pose||[0,0,0,0,0,0];
  const f=p.turn,side=f<0?-1:1,a=p.gait,s=p.pace;
  const front=1-smooth((abs(f)-.13)/.72),stride=clamp(s*2.74)*(1-p.air);
  const run=s*(1-p.air),wall=abs(j.wall),dash=clamp(j.dash);
  const climb=p.mantle,pull=climb?sin(PI*climb.t/.205):0;
  const help=sin(PI*g.helpTime/.56),up=clamp(-j.fall),drop=clamp(j.fall);
  const idle=clamp(j.rest),pose=name=>j.kind===name?idle:0;
  const sit=pose('sit')+pose('dangle'),look=pose('look')+pose('fold');
  const breath=sin(t*3.36),breeze=(g.shop?0:g.street.wind)*.001;
  const roll=p.spin?smooth(1-p.spin/p.duration):0;
  const twirl=r?0:m?.kind==='air'?smooth(m.elapsed/.293):m?.kind==='dive'?smooth(m.elapsed/.143):0;
  const tuck=sin(PI*(roll||twirl));
  const thrown=cast?clamp(cast.t/cast.duration):0;
  const toss=clamp((j.beat-.66)/1.22),lift=pose('toss')*sin(PI*toss);
  const catching=r?smooth(r.t/.145):release?1:0;
  const releaseWeight=release?1-smooth(release.t/.235):0;
  const hanging=r?1:releaseWeight;
  const pivot=-54-4*hanging,angle=r?-r.a:release?release.angle*releaseWeight:0;
  const rot=(p.arc*roll+dir*twirl)*TAU+angle;
  const scale=c.getTransform?.();density=scale?hypot(scale.a,scale.b):1;
  const land=clamp(j.lower),sinkIdle=pose('dog')*22+sit*35;
  const shiftX=dir*shift*w-p.lean*3.5+f*7*dash;
  const shiftY=2.25*run*cos(2*a)-3.2*run+land*14+p.coil*16+help*11+tuck*5+pull*9+.65*breath+w*sink+sinkIdle+dash*8;
  // Sling the waist behind the gripping arm. Flex through impact, extend
  // under load, then bring the pelvis forward on the upswing.
  const hip=[blend(shiftX,-11*f+9*j.hips+5*w*dir,hanging),
   blend(-58+shiftY,-58+6*(1-catching)-3*cos((r?.steps||0)*2)*(r?.climb||0),hanging)];
  const lean=f*(pose('dog')*15-pose('lean')*11+pose('wound')*12+pose('pray')*9+pose('lamp')*6+
   help*13+dash*14+run*10+p.air*(up*5+drop*2)+pull*10-j.recoil*13+sit*4)+p.lean*4+dir*pitch*w+6*j.wall;
  const top=[blend(hip[0]+lean,-14*f+3*j.hips+dir*pitch*w*.45,hanging),
   hip[1]-32+min(11,.011*lean*lean)+land*2+breath*.55];
  const [x,y]=hip,[sx,sy]=top;
  const tilt=Math.atan2(sx-x,y-sy);
  const near=[sx-3*f-7*front,sy+3],far=[sx+4*f+7*front,sy+2];
  const pend=cos(a-.12)*stride,grip=p.grip;
  const armSwing=pend*(14+9*s);
  let hold=[far[0]+f*(11+21*grip-armSwing*(1-grip)),far[1]+31-33*grip-abs(armSwing)*.33+1.4*breath];
  let hand=[near[0]+f*(6+armSwing),near[1]+33-run*(10+5*sin(a))-armSwing*.36];
  const toward=(pt,x,y,n)=>{pt[0]=blend(pt[0],x,n);pt[1]=blend(pt[1],y,n)};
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
  if(p.on)oval(p.x,p.y-1,31+8*s,5,'#160e208b');
  if(!g.shop&&g.street.damp>.12&&p.on&&p.y>870){
   c.save();c.globalAlpha*=g.street.damp*.36;
   for(let i=0;i<9;i++)oval(p.x+sin(4*i+t*3)*5,p.y+3+3*i,15-i,1.8,i<5?'#482b37':'#ffc068');c.restore()
  }
  let second=0;
  if(cast){
   // Overhand windup followed by a weighted loop on a ballistic arc.
   const u=smooth((thrown-.17)/.83),dx=cast.x-p.x,dy=cast.y-p.y+87;
   const len=max(1,hypot(dx,dy));
   toward(hold,sx+blend(-19*f,dx*31/len+7*f,u),sy+blend(-15,dy*31/len,u),smooth(thrown/.22));
   toward(hand,sx+f*24,sy+20-31*sin(PI*u),smooth(thrown/.3));
   // Reach toward the eventual grip instead of snapping as the rope bites.
   const reach=Math.atan2(p.x-cast.x,p.y-58-cast.y);
   toward(hold,...local(p.x-57*sin(reach),p.y-58-57*cos(reach)),smooth((u-.58)/.42));
   const root=world(hold),tip=mixPoint(root,[cast.x,cast.y],u);
   tip[1]-=sin(PI*u)*73;
   braid(root,tip,19*f*sin(u*PI),57*sin(PI*u),t);
   oval(...tip,7+6*sin(PI*u),7,null,'#efb968',2)
  }else if(r||release){
   const phase=r?.steps||0,lift=r?.climb||0;
   const reach=blend(57,68,catching)-7*lift;
   const y0=pivot-reach,dy=lift*sin(phase)*10;
   const swap=lift*smooth((sin(phase)-.36)/.5);
   const upper=[0,y0+dy],lower=[0,y0+12-dy];
   second=clamp(j.grasp)*(1-w);
   toward(hold,upper[0],upper[1],hanging);
   toward(hand,-28*f,sy+19,hanging);
   toward(hand,lower[0],lower[1],second*hanging);
   if(r){
    // One hand stays rooted while the other slides by during a climb.
    if(second>.93){hold[0]=5*f*swap;hand[0]-=5*f*lift*smooth((-sin(phase)-.38)/.5)}
    const start=world([0,upper[1]+3+smooth((second-.65)/.35)*max(0,lower[1]-upper[1])]);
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
  c.save();c.translate(p.x,p.y+pivot);c.rotate(rot);c.translate(0,-pivot);
  if(p.inv)c.globalAlpha=.81+.19*cos(25*t);
  c.lineJoin='round';c.lineCap='round';
  function leg(i){
   const q=(a/TAU+i*.5)%1,sign=i?1:-1;
   // Contact follows actual stride distance. A short flight separates
   // toe-off and heel strike at a sprint.
   const contact=.5-.116*s;
   const phase=q<contact?contact-2*q:contact*(2*smooth((q-contact)/(1-contact))-1);
   const raised=q<contact?0:sin((q-contact)/(1-contact)*PI),swing=phase*(39+29*s);
   const step=blend(sign*10*f+sign*front*9,swing*f,stride);
   const lunge=w*(1-run)*sin(PI*smooth(((m?.elapsed||0)-.04)/.32));
   const root=[x+sign*(3*f+front*6),y+3];
   const ankle=[step+dir*(sign*w*(1-run)*(i?11:6)+lunge*(i?6:1)),-5-raised*(10+23*s)*stride];
   toward(ankle,f*(sign*18-6-10*up+5*drop),i?-10-23*up:-28-5*up+10*drop,p.air);
   toward(ankle,sign*f*14-9*f,i?-27:-44,clamp(dash+pull));
   toward(ankle,j.wall*(i?19:6),i?-34:-5,wall);
   toward(ankle,x+f*(i?19:-1),y+(i?8:19),tuck);
   toward(ankle,x+f*(i?38:17),-5,sit);
   toward(ankle,x+f*(19+sign*4+7*sin(t*4+sign)),23+5*sin(t*4+sign),pose('dangle'));
   let heel=side*(raised*.98*stride+p.air*(i?.18:.74)+w*(i?0:.26));
   let knee=joint(root,ankle,27,27,side);
   if(hanging){
    // The thigh leads the ankle. The leading leg extends through the
    // bottom, the trailing knee folds as the player builds momentum.
    const pump=clamp(abs(j.hips)+abs(j.feet)*.6);
    const pedal=(r?.climb||0)*sin(r?.steps||0)*sign;
    const thigh=side*max(-.48,min(1.41,
     side*(.46*j.hips+.22*j.feet)+.15+.28*pump+sign*(.11+.26*pump)+pedal*.62+.033*sin(t*4+sign)));
    const bend=.17+(.48-.27*sign)*pump+abs(pedal)*.78+.3*(1-catching);
    const shin=side*max(-1.08,min(1.1,.28*side*j.feet+.72*side*thigh-bend));
    const k=move(root,27,thigh),foot=move(k,27,shin);
    knee=mixPoint(knee,k,hanging);toward(ankle,...foot,hanging);
    heel=blend(heel,.43*f-.36*j.feet+sign*.12,hanging)
   }
   part(11,ankle[0]+4*side,ankle[1]+2,19.5,7.3,heel,side);
   segment(10,knee,ankle,15,6,2,side,-.08);
   segment(9,root,knee,18,5,5,side,-.105)
  }
  leg(0);sleeve(far,hold,side,true);leg(1);
  // Flowing fabric follows acceleration with its own delayed response.
  const wind=j.silk;
  const flow=clamp(.24+abs(wind)*.8+abs(j.fall)*.26);
  // Sweep through vertical when the wind changes direction instead of
  // mirroring the tail instantly. Keep the knot rooted behind the belt.
  const fabric=Math.atan2(.47-.21*drop+.20*up,wind-.42*f)-PI+.23+.071*sin(t*5)-.73*angle;
  c.save();c.translate(x-9*f,y-2);c.rotate(fabric);
  sprite(15,-39-28*flow,-5,42+28*flow,23+flow*9+2*sin(t*7));c.restore();
  if(j.glide>.04)for(const z of [-1,1])sash(x,y,z,1,t,z*clamp(j.glide)*.97,'#ae301d','#ffb560',65);
  const ropeOut=max(hanging,thrown);
  part(7,sx-f*(13+3*run),sy+13,23-5*ropeOut,33-7*ropeOut,tilt-.29*f+.038*pend,side);
  segment(front>.47?5:4,top,hip,26+front*7,7,3,side);
  part(6,x,y+5,35,24,-lean*.009,-side);
  const face=front>.76?2:front>.14||pose('look')>.8?1:p.cutting||dash>.6||run>.74?3:0;
  const gaze=f*(-.19*look+.27*(pose('lamp')+pose('hands'))-.27*lift-.21*hanging+.24*j.recoil);
  part(face,sx+2*f+lean*.085,sy-1,face===3?29:25.6,28.5,tilt*.47+gaze+.026*breath+.032*pend+f*(.15*drop-.08*up),side,.93);
  const stow=clamp(max(hanging,pull,thrown*2,w*(1-grip),idle-pose('lamp')-pose('warm'),dash,tuck,wall));
  const lp=mixPoint(hold,[x+f*11,y+1],stow);
  c.save();c.translate(...lp);c.rotate(j.lamp+breeze*.22-.09*pend-.18*p.lean+.055*sin(t*5)-.57*angle-.3*sin(rot));
  glow(0,17,21+87*p.reveal,'#ff9d21',.20+.18*p.reveal);
  part(12,0,10,14.5,28,0,1);glow(0,16,10,'#ffc241',.5);
  if(stow<.45)part(14,-1*f,0,11,7,0,side);
  c.restore();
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
   c.save();c.translate(...hand);c.rotate(-rot);c.scale(dir,1);c.rotate(b.angle+PI/2);
   c.globalAlpha*=smooth(w*1.45);
   const length=b.span*(.86+.14*w);
   glow(0,-length*.53,38,'#ff8f10',.24+.15*w);
   sprite(13,-10,-length,20,length+17);
   line([[0,-length+7],[1,-length*.55],[1,-15]],m.kind==='counter'?'#bbffff':'#fff7bb',1.5);
   glow(0,-length+2,10,'#ffe291',.6);c.restore()
  }
  sleeve(near,hand,side,false);
  if(p.charge){
   const charge=clamp(p.charge/.42);glow(...hand,24+17*charge,'#ff9932',charge*.6);
   for(let i=0;i<6;i++){
    const q=i*TAU/6+t*6,z=14+7*(1-charge);
    oval(hand[0]+cos(q)*z,hand[1]+sin(q)*z,1.6,1.6,charge===1?'#fff9cd':'#ff922d')
   }
  }
  c.restore()
 }
 return {hero,arm,legs,limb,sash}
}
window.makeRig=rig
})();
