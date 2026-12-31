(() => {
'use strict';
const {sin,cos,min,max,abs,PI}=Math,tau=PI*2;
const clamp=t=>max(0,min(t,1));
const dark='#201827',gold='#ffd183',skin='#d58c57',ivory='#f8e6bf';
const dye=['#992f32','#135963','#be6331','#e49c2c','#62446a','#b22326','#206059','#ad5229',
 '#693248','#284975','#a82924','#415751','#753221','#a41e28','#087876','#42589b','#1f737c','#943428','#903b27'];
function square(kit,body){
 const {art,c,box,grad,glow,path,line,oval,lantern}=kit;
 const {sash}=body;
 const scene=window.makePanorama(kit),garden=window.makeGarden(kit),wares=window.makeWares(kit);
 const {bird,animal}=window.makeWildlife(kit);
 const models=window.makeMaterials(kit),{arm,legs}=models;
 const items=window.makeItems(kit),{pot,handLight,broom,goods}=items;
 // A small repeating noise tile gives the high cloud bank a continuous edge.
 // Build this once rather than synthesizing hundreds of puffs each frame.
 let clouds;
 if(typeof document!=='undefined'&&document.createElement){
  clouds=document.createElement('canvas');
  const w=clouds.width=512,h=clouds.height=144,cc=clouds.getContext('2d');
  const data=cc.createImageData(w,h),field=new Float32Array(w*h);
  let seed=283;
  const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5};
  const cubic=x=>x*x*(3-2*x);
  for(let octave=0;octave<6;octave++){
   const nx=6<<octave,ny=3<<octave,amp=.58**octave;
   const rand=Float32Array.from({length:nx*(ny+1)},noise);
   for(let y=0;y<h;y++){
    const b=y*ny/h,iy=Math.floor(b),v=cubic(b-iy);
    for(let x=0;x<w;x++){
     const a=x*nx/w,ix=Math.floor(a),u=cubic(a-ix),l=iy*nx+ix,r=iy*nx+(ix+1)%nx;
     field[y*w+x]+=amp*((rand[l]*(1-u)+rand[r]*u)*(1-v)+(rand[l+nx]*(1-u)+rand[r+nx]*u)*v)
    }
   }
  }
  for(let i=0;i<field.length;i++){
   const y=Math.floor(i/w),d=field[i],edge=d-field[max(0,i-w*6)],tint=165+edge*157+45*d;
   data.data[4*i]=tint-18;data.data[4*i+1]=tint;data.data[4*i+2]=tint+23;
   data.data[4*i+3]=255*cubic(clamp(.5+d*1.65))*cubic(clamp(y/31))*cubic(clamp((h-1-y)/51))
  }
  cc.putImageData(data,0,0)
 }

 function ground(s){
  for(const b of s.pools){
   c.save();c.globalAlpha=clamp(b.life*2);const w=(1-Math.exp(-b.age*2))*84*b.life;
   oval(b.x,b.y,w,7,'#2c5475a6','#b0eeff9f',1.2);
   for(let j=0;j<6;j++)oval(b.x+cos(5*j+b.age)*w*.66,b.y+4*sin(8*j),w*.13,1,'#defdffb3');
   c.restore()
  }
  for(const b of s.tracks){c.save();c.globalAlpha=b.life*.69;oval(b.x,b.y,7,2.5,'#123e56');c.restore()}
  for(const r of s.events){
   if(r.done||r.spill)continue;
   if(r.broken&&r.state!=='flinch'){
    for(const v of r.goods){
     c.save();c.translate(v.x,v.y);c.rotate(v.angle);
     path([[-6,-4],[5,-6],[2,4],[-6,-4]],r.kind==='clay'?'#d56d48':'#caedee',dark);c.restore()
    }
   }else if(r.kind==='lantern')handLight(r.x,r.y,r.flame,.65,r.rotation);
   else pot(r.x,r.y,r.kind,.91,r.rotation)
  }
 }
 function activity(a,s){
  const k=a.action,t=s.clock,m=sin(t*6+a.id),r=a.reaction;
  if(a.emotion==='angry'){
   for(let j=0;j<4;j++){const x=-8+(j%2)*9,y=-105+Math.floor(j/2)*8;
    line([[x+(j%2?-4:4),y],[x,y],[x,y+(j<2?4:-4)]],'#ff6245',2.6)}
  }
  if(a.emotion==='sad')oval(12,-79+5*sin(t*5),2.4,4,'#a6ecff');
  if(a.emotion==='relieved')oval(0,-103+3*m,4,4,gold);
  if(a.shakeOff>0)for(let i=0;i<5;i++)oval(8*i-21,-57+((5*t+i/5)%1)*51,1,3,'#96d5f2');
  if(k==='wary')line([[6,-84],[10,-82]],dark,1.8);
  const bob=a.body?.carry||0,tilt=a.body?.tilt||0;
  if(a.carry)handLight(20+tilt*10,-37+bob,true,.7,tilt*1.8);
  else if(a.vessel){
   pot(16,-42+bob,a.vessel,1.15,tilt);
   c.save();c.translate(16+tilt*19,-61.5+bob);
   c.rotate(-tilt*.63);oval(0,0,7,1.4,'#8cdadd');
   line([[-5,0],[.8,-.5]],'#d9fffc',.84);c.restore()
  }
  if(a.job?.type==='smith')pot(17,-40,'copper');
  if(['sweep','fetch','drain'].includes(k))broom(24+13*m,-2,.28-.4*m);
  if(k==='collect'||k==='garland')goods(18,-34+8*m,a.id%3,k==='garland'||a.job?.event?.cart);
  if(k==='music'||k==='perform'){
   line([[-5,-68],[21,-43]],'#652a17',3);
   c.save();c.translate(11,-45+1.5*m);c.rotate(-.15+.05*m);
   const drum=grad(-13,14,'#4b261e','#c17b42','#8d3f21','#45251d','#221716');
   box(-18,-12,36,24,drum);
   for(let i=-17;i<=15;i+=6){
    const j=i+3;
    line([[i,-11],[j,12],[j+3,-11]],'#e1b16f',1)
   }
   for(const j of [-18,18]){
    oval(j,0,5,12,grad(-12,12,'#fee0ad','#d39557','#6f331c'),dark,1.3);
    if(j>0)oval(j+1,0,2.5,5,'#472425')
   }
   c.restore()
  }
  if(k==='torch'){line([[18,-34],[19,-105]],dark,5);glow(19,-111,53,'#ffac42',.52);
   path([[10,-105],[12,-116],[19,-134-m*4],[27,-111],[24,-104]],'#ff9b1e');oval(19,-111,5,9,'#fff6aa')}
  if(k==='drink'){
   const d=clamp((a.stride-1)*2)*clamp((3-a.stride)*2);
   const z=-47-26*d;
   oval(15,z,7,6,grad(z-5,z+6,'#c66936','#ffdc88','#773521'),dark,.86);
   oval(15,z-4,7,2,'#4c2821',gold,.8)
  }
  if(k==='topi')partHat(25+30*m,-105-19*sin(t*2),t);
  if(k==='marbles'||k==='feed'||k==='cards')for(let j=0;j<10;j++){
   if(k==='cards')box(17+j*5,-7+sin(4*j)*4,5,8,ivory);
   else{
    const x=14+6*j,y=-3+3*sin(j);
    oval(x+.6,y+1.6,3,1,'#1f142e77');
    oval(x,y,k==='marbles'?2.75:1.7,2,grad(y-2,y+2,ivory,j%2?'#de9443':'#396e7e',dark));
    oval(x+.9,y-1,.64,.5,'#fff9cf')
   }
  }
  if(k==='ball'&&a.id===7){
   const x=16+83*(1+sin(t*3)),y=-10-62*abs(cos(t*3));
   oval(x,-1,10+y*.08,1.8,'#2311106f');
   c.save();c.translate(x,y);c.rotate(4*sin(t*3));
   oval(0,0,10,10,grad(-10,10,'#eca149','#ac3922','#4e161f'),'#4e1e12');
   oval(0,0,6,10,null,'#fda951',.9);line([[-10,0],[10,0]],'#542217',.87);c.restore()
  }
  if(k==='cover'||k==='laundry'){
   const hem=s.wind*.055*a.face;
   for(let i=0;i<9;i++){
    const x=12+i*4.7,y=-56+sin(m+i*.69)*2.7,dy=22+sin(m+1.34*i)*3;
    const hue=i%2?'#9d3521':'#bb482e';
    path([[x,y],[x+5.2,y-1.1],[x+5.2+hem,y+dy],[x+hem,y+dy+1]],grad(y,y+dy,hue,i%2?'#cd6746':'#de824c',hue));
    line([[x+hem,y+dy-2],[x+hem+5,y+dy-1]],'#ffd396',1)
   }
  }
  if(k==='weigh'){
   const y=-68+4*m;
   line([[5,-68],[47,y],[57,-43],[37,-43],[47,y]],gold,1.4);
   goods(47,-47,2);
   oval(47,-43,13,3.7,grad(-46,-39,'#edc477','#7d4019','#3c1811'),gold,.85)
  }
  if(k==='share'||k==='count'||k==='bargain')for(let i=0;i<4;i++){
   const y=-45+2*m-i;
   oval(21+i*3,y,3.8,1.8,grad(y-2,y+2,'#ffe695','#cc7c2c','#583321'),'#623017',.51)
  }
  if(k==='monkey'&&a.id===13){
   const x=71+10*m,y=-132-8*abs(m);
   oval(x,y,16,23,'#845032',dark,2);oval(x,y-20,14,12,'#ae6c3f',dark,2);
   oval(x,y-17,10,7,'#f4be83');oval(x-5,y-22,2,2,dark);oval(x+5,y-22,2,2,dark);
   line([[x+9,y+15],[x+33,y+23],[x+44,y+39+m*6],[x+28,y+43]],'#764124',5);goods(x-14,y-5,0)
  }
 }
 function partHat(x,y,t){
  c.save();c.translate(x,y);c.rotate(t*3);path([[-9,0],[-11,-10],[6,-14],[10,0]],'#23172a',gold,1);c.restore()
 }
 function scattered(s){
  for(const a of s.people){
   const r=a.reaction;if(!r?.spill)continue;
   for(const b of r.goods){
    oval(b.x,b.ground+6,8,2.6,'#1b0c1699');goods(b.x,b.y,b.index,r.cart)
   }
   if(r.collected&&r.state==='gather'&&r.stage>=.26){
    const v=clamp((r.stage-.26)/.25);
    goods(a.x+a.face*14,a.y+10-48*v,r.collected-1,r.cart)
   }
   if(r.cart&&r.collected&&r.state!=='resume')for(let j=0;j<r.collected;j++)goods(a.x-a.face*(8+j*3),a.y-32-j*2,j,true,.85)
  }
 }
 function villager(a,s){
  if(a.alpha<.025)return;
  const b=a.body,t=s.clock,id=a.id,q=b?.phase??a.stride,k=a.action,speed=b?.pace??clamp(abs(a.v)/55),f=a.face;
  const dancing=k==='dance',talk=['talk','shop','seller','bargain','story','share','music','perform','garland','count','watch','weigh','wheel','drain'].includes(k),bow=['pray','prayer','listen'].includes(k),run=k==='run';
  const skirt=[0,2,4,5,6,8,10,13,15].includes(id),angle=t*(dancing?4.5:2.35)+id;
  const r=a.reaction,duck=b?.drop||0,fear=b?.scare||0,porter=id===9;
  const pray=b?.bow??Number(bow),shift=b?.balance??(run?8:talk?3:1);
  const turn=b?abs(b.turn):1;
  const step=dancing?sin(angle):b?.arm??sin(q)*speed;
  const danceBeat=.5-.5*cos(angle*2),downbeat=dancing?4*danceBeat:0;
  const y=-40+duck*18-fear*4+(b?.load||0)*2+2.2*sin(2*q+.52)*speed+sin(angle)+downbeat+5*pray;
  const x=shift+pray*5*sin(angle)+2.8*(b?.twist||0)+1.5+(talk?1.2*sin(angle):0);
  const color=dye[id],trim=id%2?'#ffba5c':'#eddab5';
  const pants=skirt?'#412534':id%2?'#d7b588':'#e7d7bc';
  const soak=a.fabric?.wet||0,cloud=s.night*.26+soak*.36;
  const sweep=a.fabric?sin(a.fabric.links.at(-1).angle)*f:sin(t*3+id)*.29;
  const billow=sweep*(8-3*soak)+step*2+(dancing?5*cos(angle):0);
  const coat=color;
  c.save();c.globalAlpha=a.alpha;c.translate(a.x,a.y);c.scale(a.scale*f*(.84+.16*turn),a.scale);
  c.lineJoin='round';c.lineCap='round';
  oval(0,0,25,4,'#1514245e');
  if(s.damp>.12){
   c.save();c.globalAlpha*=s.damp*.25;
   for(let j=0;j<7;j++)oval(5*sin(j+t*3),3+j*4,12-j,1.5,color);c.restore()
  }
  if(fear>.05){
   c.save();c.globalAlpha*=fear;
   for(const j of [-1,0,1])line([[j*10,-101+abs(j)*3],[j*17,-120+abs(j)*8]],gold,4);
   c.restore()
  }

  for(const j of [-1,1]){
   const cycle=(q/tau+(j>0?.5:0))%1;
   const foot=Maru.footPose(cycle,b?.run||0,b?.step||42);
   const reach=dancing?j*(5+step*17):j*7*(1-speed)+foot.x*speed;
   const lift=dancing?max(0,cos(angle)*j)*15:foot.lift*speed*.81;
   legs([j*2,y],[reach,-4-lift],1,1,'#955c45',j===1,foot.pitch*speed,pants)
  }
  if(skirt)models.skirt(a,y,step,billow,dancing,soak,color,trim);
  const headY=y-29+duck*14+(bow?5+sin(angle)*3:0);
  const clap=k==='clap'?sin(16*t+id):0;
  const handY=k==='clap'?-66+clap*3:duck?(-40+duck*37):fear?-85:dancing?-86+sin(angle)*11:bow?-72:talk?-54+cos(angle)*9:-45+8*step;
  const loaded=b?.load>.37&&!r;
  const back=k==='clap'?[x+16+6*(1-clap),handY]:loaded?[20,-44+b.carry]:
   speed>.18&&!talk&&!dancing&&!bow?[x+7-15*step,-43-abs(step)*5]:[x+(bow?15:21),handY];
  arm([x+5,y-22],back,-1,false,coat,skin);
  models.coat(a,x,y,headY,skirt,billow,coat,cloud);
  if(a.raincoat>.015){
   c.save();c.globalAlpha*=a.raincoat;
   path([[x-9,headY],[x+10,headY-1],[x+16,y-18],[x-2,y-9],[-14+billow,y+5],[-17+billow*.35,y-11]],dye[(id+3)%16],dark,1);
   line([[x+12,y-22],[-11,y]],trim,2);c.restore()
  }
  if(a.fabric){
   c.save();c.scale(f,1);
   body.streamer(a.fabric,-9*f,y-2,dancing?37:a.child?18:26,dancing?4:3,
    id%2?'#a8241e':color,trim,0,-.35*f,-3,s.night);c.restore()
  }else if(dancing||id%4===0)sash(0,y,1,0,t,clamp(.24+s.wind*.0014*f-speed*.25)*2-1,'#c32f22',trim,26);
  models.head(a,x,headY,skirt,angle,pray,duck,fear);
  const hammer=b?.hammer||0;
  let hand=[x-2+17*step,-39-speed*3-abs(step)*6];
  if(dancing)hand=[x-22+sin(angle)*7,-77-cos(angle)*14];
  else if(bow)hand=[x+14,-71];
  else if(k==='greet')hand=[x+11+cos(8*t)*6,-87];
  else if(talk)hand=[x+11+sin(angle)*6,-57+sin(angle*2)*7];
  else if(k==='smith'||k==='repair')hand=[x+12-15*hammer,-47-34*hammer];
  if(k==='music'||k==='perform')hand=[24+6*sin(7*t),-44+6*cos(7*t)];
  if(k==='laundry'||k==='cover')hand=[13,-55];
  if(a.carry||a.vessel||k==='torch')hand=[a.vessel?10:20,-48+(b?.carry||0)];
  if(k==='drink')hand=[14,-45-26*clamp((q-1)*2)*clamp((3-q)*2)];
  if(k==='wary')hand=[-10,-51];
  if(k==='copy')hand=[22*cos(t*5),-54+26*sin(t*5)];
  if(k==='wheel')hand=[21+9*(b?.push||0),-48+6*(b?.push||0)];
  if(fear)hand=[x+8,-72-12*fear];
  if(duck)hand=[16,-39+duck*44];
  const umbrella=k==='shareCover'||a.cover>.04&&!r&&!porter&&!a.job&&!a.carry&&!a.vessel;
  if(umbrella){
   hand=[x+10,-64];
   const tx=x+8-s.wind*.044*f,ty=-112;
   line([hand,[tx,ty]],'#441f22',2.8);
   items.umbrella(tx,ty,-s.wind*.00045*f,k==='shareCover'?1.53:a.cover,dye[(id+4)%16]);
  }else if((porter||a.role==='shop')&&!a.job){
   if(!r)hand=[17+(b?.tilt||0)*9,-47+(b?.carry||0)];
   const bx=r||k==='wary'?-12:hand[0],by=r?y-6:hand[1];
   const count=r?.spill?r.collected:4;
   items.basket(bx,by,-fear*.77+(b?.tilt||0)*.86,count);
  }else if(k==='smith'||k==='repair'){
   items.hammer(...hand,1.53-hammer*2.09);
  }
  activity(a,s);
  if(k==='clap'){
   hand=[x+14-6*(1-clap),-66+clap*3];
   if(clap>.65)for(const i of [-1,0,1])line([[x+23,-70+i*6],[x+31,-73+i*11]],gold,2)
  }
  if(b&&b.change<1&&!a.vessel&&!a.carry&&!porter&&!r){
   const u=b.change*b.change*(3-2*b.change);
   hand=[(1-u)*(x-2)+u*hand[0],(1-u)*(-40)+u*hand[1]]
  }
  if(id===18&&!umbrella&&!a.job&&!r&&k!=='clap'&&k!=='greet'){
   hand=[x+13+3*step,y-4+sin(angle)*.65];
   models.cane(hand,step)
  }
  if(k==='kite'&&!umbrella){hand=[x+17,-51+3*sin(t*2.4+id)];garden.kite(s,a,hand)}
  arm([x-6,y-22],hand,-1,true,coat,skin);
  if(bow)line([[x+14,-72],[x+14,-80]],skin,4);
  if(a.action==='greet'&&s.wet<.2){
   for(let k=0;k<3;k++)oval(x-6+k*7,-103+sin(t*6+k)*2,1.8,1.8,ivory)
  }
  c.restore()
 }
 function flags(x,y,x2,y2,n,s,p){
  const at=q=>[x+(x2-x)*q,y+(y2-y)*q+40*sin(q*PI)+3*cos(7*q+s.clock*3)];
  const chain=[];
  for(let i=0;i<=n;i++){
   const q=i/n,pt=at(q);
   chain.push(pt);
   if(i===n)continue;
   const [a,b]=at(q+.68/n),mid=(pt[0]+a)/2;
   const j=sin(5*q+s.clock*5);
   const close=clamp(1-Math.hypot(mid-p.x,b-p.y+53)/148);
   const gust=s.wind*.055+close*(p.dx*.061+(p.attack?p.face*30:0));
   const tip=[mid+gust+4*j,b+24+j*5-min(18,abs(gust)*.61)];
   const color=['#8a2e2a','#c77827','#235d60','#e6ca99','#ad4521'][i%5];
   path([pt,[a,b],tip],grad(b-4,b+24,'#421c14',color,color),'#3b1a1845',.65);
   path([pt,[(pt[0]+a)*.5,b],tip],'#fff6b118');
   line([pt,tip],'#ffd79a6e',.72)
  }
  line(chain,'#39202b',2.2);line(chain,gold,.75)
 }
 function sky(g){
  const s=g.street,t=s.clock,n=s.night;
  scene.sky(g,clouds);
  flags(391,294,1493,244,29,s,g.p);
  garden.plants(s,g);
  if(s.damp>.01){
   c.save();c.globalAlpha=s.damp*.75;
   box(0,806,1860,86,grad(806,892,'#10274800','#132952ad'));
   for(let k=0;k<105;k++){
    const y=810+(k*17)%76,x=(k*151)%1860;
    oval(x+4*sin(4*t+k),y,13+k%27,1.2,k%5===0?'#efb77080':'#a4dbff68')
   }
   c.restore()
  }
  if(g.trial||g.arena||g.practice)return;
  ground(s);wares.pottery(s);
  if(s.wet<.25&&s.night>.49)for(let j=0;j<16;j++){
   const x=285+j*88+sin(t*.6+j)*42,y=732-57*sin(.7*t+j*41);
   glow(x,y,8,'#efe266',.42);oval(x,y,1.5,1.6,'#ffe99a')
  }
  if(s.light>.55&&s.wet<.2)for(let j=0;j<5;j++){
   const x=1554+51*sin(t*.84+j*17),y=770+25*cos(t*2.1+j);
   for(const side of [-1,1])oval(x+side*3,y,1.4+1.2*sin(15*t+j),3,j%2?'#ffd275':'#fff4c4')
  }
  for(const a of s.birds)bird(a,s);
  // Paint each object at its contact patch on the paving, including
  // residents crossing in front of the basin and behind the wheels.
  const queue=[...s.people,...s.animals,
   {y:846,draw:()=>wares.fountain(s)},{y:865,draw:()=>wares.stall(s)},{y:879,draw:()=>wares.bell(g)}];
  for(const a of queue.sort((a,b)=>a.y-b.y)){
   if(a.draw)a.draw();
   else if(a.kind)animal(a,s);
   else if(!a.indoors&&a.alpha>.02){
    c.save();scene.threshold(a);villager(a,s);c.restore()
   }
  }
  scattered(s);
  if(s.fog>.02){
   c.save();c.globalAlpha=s.fog*.72;
   box(0,300,1860,600,grad(300,900,'#c5e7fb00','#bbdaeea6','#dee9f100'));c.restore()
  }
 }
 function rain(g){
  const s=g.street;
  c.save();
  if(clouds){
   for(let k=0;k<2;k++){
    const offset=((s.drift*(k?.39:.21)+k*652)%2000+2000)%2000;
    c.globalAlpha=(.065+s.cloud*(k?.22:.31))*(1-s.night*.51);
    for(let j=-1;j<=0;j++)c.drawImage(clouds,offset+j*2000,-263+76*k+23*sin(s.clock*.44+k),2001,634-k*74)
   }
   c.globalAlpha=1
  }
  garden.leaves(g);
  c.lineCap='round';
  for(let k=0;k<2;k++){
   c.beginPath();
   for(const a of s.drops){
    if((a.lane>.7)!==!!k)continue;
    const length=k?.026:.015;c.moveTo(a.x,a.y);c.lineTo(a.x-s.wind*length,a.y-a.dy*length)
   }
   c.lineWidth=k?1.5:.97;c.strokeStyle=k?'#d5eaff98':'#cfdeff6a';c.stroke()
  }
  c.beginPath();
  for(const a of s.spray){c.moveTo(a.x,a.y);c.lineTo(a.x-.016*a.dx,a.y-.018*a.dy)}
  c.strokeStyle='#daf6ffb3';c.lineWidth=1.55;c.stroke();
  for(const a of s.ripple){c.globalAlpha=clamp(1-2*a.age);oval(a.x,a.y,2+a.age*31,.5+5*a.age,null,'#d2faffbe',1.25)}
  c.restore()
 }
 return {sky,rain,villager,handLight}
}
window.makeSquare=square
})();
