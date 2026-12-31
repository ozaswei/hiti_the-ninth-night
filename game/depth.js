// The street stays at z = 0. The camera projects each timber, coping and
// course of tiles from its own depth, keeping the top edge on its collider.
(()=>{
'use strict';
const {abs,max,min,sin,cos,PI}=Math;
function depth(kit){
 const {art,c,oval,line,path,glow,grad,lantern}=kit;
 let cx,cy,night,wet,west;
 function project(x,y,z){
  const k=1480/(1480-z);
  return [cx+(x-cx)*k,cy+(y-cy)*k]
 }
 function view(g){
  cx=g.camX+720;cy=g.camY+405;
  night=g.shop?g.ambience*.54:g.arena?g.arena.light:g.street.night;
  wet=g.shop?g.ambience:g.arena?g.arena.wet:g.street.damp;
  west=g.street.hour>12
 }
 // Solid wedge with a raked top and bottom, a bevel and a shaded return.
 function beam(l,r,y,rise,h,z,d,face,top,end){
  const q=project(l,y,z),w=project(r,y+rise,z),a=project(l,y,z-d),b=project(r,y+rise,z-d);
  const e=project(l,y+h,z),f=project(r,y+rise+h,z);
  if(y<cy)path([e,f,project(r,y+rise+h,z-d),project(l,y+h,z-d)],'#231525');
  if(cx>r)path([w,b,project(r,y+rise+h,z-d),f],end);
  if(cx<l)path([q,a,project(l,y+h,z-d),e],end);
  if(y>cy)path([q,w,b,a],top,'#302033a8',.8);
  path([q,w,f,e],face,'#22131e',1);
  line([q,w],'#ffcd945e',1.6)
 }
 function post(x,y,z,bottom){
  beam(x-11,x+11,y,0,bottom-y,z,26,'#492329','#a05a34','#281722');
  const sign=west?1:-1;
  for(const d of [-8,-5,0,7])line([project(x+d*sign,y,z),project(x+d*sign,bottom,z)],d<0?'#2e1521':'#995432',d===0?4:1.5);
  for(const [at,w,h] of [[y,28,8],[y+9,21,10],[y+20,17,6],[bottom-23,15,7],[bottom-16,23,16]]){
   beam(x-w,x+w,at,0,h,z+5,35,'#562628','#d98c4c','#261726')
  }
 }
 function eave([l,r,y,,slope=0],yard){
  const width=r-l,at=x=>y+slope*(x-l)/width;
  if(l>cx+777||r<cx-777||y>cy+490||y<cy-510)return;
  const h=yard?20:12;
  if(yard){
   for(const x of [l+width*.19,r-width*.19]){
    const base=at(x)+13;
    post(x,base,-72,884);
    for(const i of [-1,1]){
     const pt=project(x+i*min(46,width*.25),base+3,-69);
     line([project(x,base+57,-69),pt],'#26151e',12);
     line([project(x,base+57,-69),pt],'#a45430',4)
    }
   }
  }
  if(!yard){
   // Mortised struts prevent a short projecting eave from reading as an
   // unattached ledge. Its top remains exactly on the one-way collider.
   const dir=l<930?-1:1,x=dir<0?r-10:l+10;
   const d=width<170?52:31;
   const foot=[x+dir*d,at(x)+d*.94+4];
   const inner=[x+dir*5,at(x)+8];
   line([inner,foot],'#241416',12);line([inner,foot],'#794328',6);
   line([[inner[0]+dir*2,inner[1]+3],[foot[0],foot[1]-3]],'#e5a46e92',1.65);
   if(l===1416){
    post(1524,385,-12,434);
    line([[1480,387],[1544,430]],'#3d231c',11)
   }
  }
  beam(l+4,r-4,y+5,slope,h,-1,76,'#452432','#9d4a38','#231422');
  beam(l,r,y,slope,7,0,53,'#a1583e',wet>.48?'#848288':'#bc7752','#4b2530');
  const n=Math.ceil(width/19);
  for(let i=0;i<n;i++){
   const x=l+width*(i+.5)/n,yy=at(x);
   if(y>cy)line([project(x,yy,0),project(x,yy,-53)],'#45252a94',1.3);
   const dark=(i+Math.floor(y))%3;
   oval(x,yy+6,width/n*.46,4.9,dark?'#683631':'#914739','#301b25',1);
   oval(x,yy+5,width/n*.37,2.7,dark?'#9c5537':'#bb6744');
   if(yard||!(i%3))oval(x,yy+6,1.7,1.8,'#ffd381')
  }
  if(!yard&&art.maru){
   c.save();c.translate(l,y);c.transform(1,slope/width,0,1,0,0);
   const n=Math.ceil(width/148);
   for(let i=0;i<n;i++){
    c.drawImage(art.maru,795,571,99,14,i*width/n,-2,width/n+.45,17)
   }
   c.globalAlpha=wet*.46;line([[0,1],[width,1]],'#b2dafc',1.65);
   c.restore()
  }
  if(yard)line([[l+6,y+15],[r-6,y+slope+15]],'#c58548',1.7);
  if(night>.04)path([[l,y],[r,y+slope],[r,y+slope+h+5],[l,y+h+5]],'rgba(6,17,45,'+night*.48+')')
 }
 function landing(g){
  view(g);
  const y=g.floor;
  if(cy+458<y)return;
  const sun=cos(g.street.hour*PI/12),warm=night<.46&&wet<.3;
  // Front course displaces more than the walkable edge as the camera pans.
  const front=g.shop?49:108,width=g.shop?1440:1860;
  if(!g.shop)beam(-40,width+40,y,0,128,front,front,'#291e2b','#796358','#302333');
  const shade=night>.53?'#303145':warm?'#997965':'#656376';
  for(let i=-1;i<Math.ceil(width/88)+1;i++){
   const a=i*88+sin(i*88)*7,b=(i+1)*88+sin((i+1)*88)*7;
   if(b<cx-755||a>cx+755)continue;
   const L=project(a,y,0),R=project(b,y,0),A=project(a,y,front),B=project(b,y,front);
   const stone=grad(L[1],A[1],warm?'#ba9170':shade,shade,night>.53?'#2b2a38':'#675558');
   path([L,R,B,A],stone,'#291b29',1.3);
   for(let j=0;j<4;j++){
    const x0=a+8+((i*17+j*31+925)%38),z=front*(.15+.21*j);
    line([project(x0,y,z),project(x0+11+(i*j)%12,y,z+2)],j%2?'#f8cf9438':'#1d102c2b',1.4)
   }
   path([L,R,B,A],i%3===1?'#0605251f':'#f7d5b012');
   line([L,A,B],'#ffd9a973',1.2);
   if(!g.shop){
    const h=A[1],base=project(a,y+21,front),end=project(b,y+21,front);
    path([A,B,end,base],grad(h,h+24,'#62545a','#362739','#171425'),'#190f1d',1);
    for(let k=0;k<4;k++){
     const x=A[0]+(B[0]-A[0])*(k+.5)/4;
     line([[x-5,h+4],[x,h+12],[x+5,h+4]],'#a6816959',1.65)
    }
   }
  }
  if(!g.shop){
   const h=project(0,y+21,front)[1];
   for(const offset of [1,5,27,34,38])line([[-80,h+offset],[1950,h+offset]],offset%2?'#b272454d':'#100f1e',offset===34?9:2);
   for(let i=0;i<22;i++){
    const x=project(i*91,y,front)[0];
    path([[x-12,h+5],[x+12,h+5],[x+5,h+24],[x-5,h+24]],'#1a131f','#684739',1)
   }
  }
  if(!g.shop&&art.maru){
   const h=project(0,y,front)[1]-y;
   c.save();c.globalAlpha=(1-.38*night)*.71;
   c.drawImage(art.maru,401,843,861,72,-80,y+.1,2020,h);
   c.globalAlpha=night>.45?.16:.34;
   for(let x=0;x<=1860;x+=68){
    const frontX=project(x,y,front)[0],endX=project(x+68,y,front)[0];
    if(frontX>cx+762||endX<cx-762)continue;
    c.drawImage(art.maru,1,384,36,65,frontX,y+h+2,endX-frontX+.6,96)
   }
   c.restore()
  }
  if(wet>.03){
   c.save();c.globalAlpha*=wet*.48;
   for(let j=0;j<32;j++){
    const u=project((91*j)%width,y,20+65*(j%5)/5);
    oval(...u,14+9*sin(j),1.1,j%4?'#afdcff':'#ffbc76')
   }
   c.restore()
  }
  const p=g.p;
  if(p.y>y-235){
   const alpha=.45*(1-(y-p.y)/235);
   c.save();c.globalAlpha*=max(0,alpha);
   oval(p.x+sun*6,y+3,33+abs(p.dx)*.016,5,'#160e26');
   if(p.on&&!g.shop){
    const cast=(west?-1:1)*(49+31*sun);
    line([[p.x,y+2],[p.x+cast*.5,y+7],[p.x+cast,y+13]],'#251630a6',9);
    oval(p.x+cast,y+13,12,4,'#251630ac')
   }
   c.restore()
  }
 }
 function roofs(g){
  view(g);
  if(g.shop||g.trial||g.arena)return;
  const beamWithLoad=(s,practice)=>{
   let offset=0;
   for(const wave of g.impulses)if(wave.roof===s)offset+=3*wave.power*sin(wave.t*27)*Math.exp(-wave.t*7);
   c.save();c.translate(0,offset);eave(s,practice);c.restore()
  };
  if(g.practice){
   for(const s of g.surfaces)beamWithLoad(s,true);
   for(const [x,y] of g.rings){
    const pt=project(x,y-101,-87);
    line([project(x,-247,-87),pt],'#4b2115',3);
    line([pt,[x,y-12]],'#2c1924',4);line([pt,[x,y-12]],'#e99b51',1.1)
   }
   for(const h of g.targets){
    const {x,y}=h,age=g.time-(h.hit??-9);
    const u=(h.dir||1)*(h.force||1)*sin(age*19)*Math.exp(-age*4);
    const floor=y===634?693:g.floor;
    beam(x-6,x+6,y,0,floor-y,-2,15,'#521c1c','#b96244','#321c21');
    beam(x-29,x+29,floor-9,0,9,0,29,'#391c21','#79413a','#170d19');
    c.save();c.translate(x,y);c.rotate(u*.28);
    oval(0,4,33,34,'#4f1e19','#271723',3);
    oval(0,0,32,32,grad(-32,32,'#ffc87a','#a54825','#d1884c'),'#ffdc92',2);
    for(const r of [27,23,15])oval(0,0,r,r,null,'#4e241d',1.9);
    oval(0,0,12,12,'#84331e','#f9b857',3);oval(-3,-4,5,4,'#ffc261');
    if(age<.47)glow(0,0,62,'#ffc969',1-age/.47);
    c.restore()
   }
  }else{
   for(const i of [0,1,2,3,4,5,6,7,11,14])beamWithLoad(g.surfaces[i],false)
  }
 }
 function foreground(g){
  if(g.shop||g.arena||g.trial)return;
  view(g);
  for(const side of [-1,1]){
   const x=side<0?76:1784;
   const [lx]=project(x,465,195);
   if(lx<cx-824||lx>cx+824)continue;
   c.save();
   c.globalAlpha*=min(1,max(.12,abs(g.p.x-lx)/130));
   post(x,274,194,923);
   const b=project(x-side*60,392,195);
   line([[lx,b[1]+42],b,[lx,b[1]]],'#311827',14);
   line([[lx,b[1]+42],b,[lx,b[1]]],'#905439',3);
   const drift=g.street.wind*.072+6*sin(g.time*2+x);
   line([b,[b[0]+drift,b[1]+62]],'#311417',3);
   lantern(b[0]+drift,b[1]+76,1.53);
   glow(b[0]+drift,b[1]+76,83,'#ffa235',.25+night*.38);
   c.restore()
  }
 }
 return {landing,roofs,foreground}
}
window.makeDepth=depth
})();
