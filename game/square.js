(() => {
'use strict';
const {sin,cos,min,max,abs,PI}=Math,tau=PI*2;
const clamp=t=>max(0,min(t,1));
const dark='#201827',gold='#ffd183',skin='#d58c57',ivory='#f8e6bf';
const dye=['#992f32','#135963','#be6331','#e49c2c','#62446a','#b22326','#206059','#ad5229',
 '#693248','#284975','#a82924','#415751','#753221','#a41e28','#087876','#42589b','#1f737c','#943428','#903b27'];
function square(kit,body){
 const {art,c,box,grad,glow,path,line,oval,lantern}=kit;
 const {legs,arm,sash}=body;
 // A small repeating noise tile gives the high cloud bank a continuous edge.
 // Build this once rather than synthesizing hundreds of puffs each frame.
 let clouds,valley;
 if(typeof document!=='undefined'&&document.createElement){
  clouds=document.createElement('canvas');
  valley=document.createElement('canvas');valley.width=1164;valley.height=204;
  const layer=valley.getContext('2d');
  layer.drawImage(art.square,-335,-345,1860,1047);
  layer.globalCompositeOperation='destination-in';
  for(const [x,y] of [[1164,0],[0,204]]){
   const fade=layer.createLinearGradient(0,0,x,y);
   for(const u of [0,.15,.78,1])fade.addColorStop(u,u>0&&u<1?'#fff':'#fff0');
   layer.fillStyle=fade;layer.fillRect(0,0,1164,204)
  }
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

 function pot(x,y,kind,scale=1,turn=0){
  const metal=kind==='copper';
  c.save();c.translate(x,y);c.rotate(turn);c.scale(scale,scale);
  const col=metal?'#e88447':'#b65730';
  oval(0,0,13,12,col,dark,1.7);
  path([[-10,-7],[-5,-11],[-7,-18],[7,-18],[5,-11],[10,-7]],col,dark,1.4);
  oval(0,-17,8,2.6,'#5d3023',gold,1.3);oval(-5,-3,3,5,metal?'#fffab2':'#e78a5b');
  line([[-10,5],[0,7],[10,5]],metal?gold:'#793934',2);c.restore()
 }
 function handLight(x,y,lit,scale=.66,angle=0){
  c.save();c.translate(x,y);c.rotate(angle);
  if(lit){glow(0,0,65,'#ff9423',.37);lantern(0,0,scale);glow(0,0,16,'#ffb438',.52)}
  else{oval(0,-10,5,6,null,gold,1);box(-6,-7,12,14,dark);box(-5,-4,10,8,'#72544a');box(-7,6,14,2,gold)}
  c.restore()
 }
 function broom(x,y,a){
  c.save();c.translate(x,y);c.rotate(a);
  line([[0,-51],[0,-10]],'#53291c',4);line([[0,-51],[0,-10]],gold,1.5);
  for(let j=-4;j<=4;j++)line([[0,-15],[j*2,1]],j%2?'#b46534':gold,2);
  c.restore()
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
   box(-6,-57,40,24,'#873525');oval(-6,-45,7,12,ivory,dark,1.6);oval(34,-45,7,12,ivory,dark,1.6);
   for(let i=0;i<5;i++)line([[i*7,-57],[i*7+7,-33]],gold,1.4)
  }
  if(k==='torch'){line([[18,-34],[19,-105]],dark,5);glow(19,-111,53,'#ffac42',.52);
   path([[10,-105],[12,-116],[19,-134-m*4],[27,-111],[24,-104]],'#ff9b1e');oval(19,-111,5,9,'#fff6aa')}
  if(k==='drink'){
   const d=clamp((a.stride-1)*2)*clamp((3-a.stride)*2);
   oval(15,-47-26*d,9,6,'#bf663b',gold,1)
  }
  if(k==='topi')partHat(25+30*m,-105-19*sin(t*2),t);
  if(k==='kite'){
   const x=145+45*sin(t)+s.wind*.37,y=-222+24*m;
   line([[14,-50],[x*.4,-80],[x,y]],ivory,1.6);
   path([[x,y-22],[x+20,y],[x,y+27],[x-20,y]],a.id===7?'#ed5139':'#3374a4',gold,2);
   line([[x,y-22],[x,y+27],[x+8*m,y+45],[x-7*m,y+58]],gold,1.5)
  }
  if(k==='marbles'||k==='feed'||k==='cards')for(let j=0;j<10;j++){
   if(k==='cards')box(17+j*5,-7+sin(4*j)*4,5,8,ivory);
   else oval(14+6*j,-3+3*sin(j),k==='marbles'?3:1.7,2,j%2?gold:ivory)
  }
  if(k==='ball'&&a.id===7)oval(16+83*(1+sin(t*3)),-7-62*abs(cos(t*3)),10,10,'#b6382a',gold,2);
  if(k==='cover'||k==='laundry')path([[12,-59],[56,-55+6*m],[62,-27],[11,-32]],'#cb3c34',gold,1.5);
  if(k==='weigh'){
   line([[5,-68],[47,-68+m*4],[57,-43],[37,-43],[47,-68+m*4]],gold,1.8);goods(47,-47,2)
  }
  if(k==='share'||k==='count'||k==='bargain')for(let i=0;i<4;i++)oval(21+i*3,-45+2*m-i,4,2,gold,dark);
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
 function goods(x,y,i,flower=false,size=1){
  c.save();c.translate(x,y);c.scale(size,size);
  oval(0,0,7.5,7.5,'#5a2617');
  if(flower){
   const hue=i%2?'#ffc51e':'#ff7811';
   for(let j=0;j<8;j++)oval(cos(j*.785)*4,sin(j*.785)*4,3,3,hue);
   oval(0,0,4,4,'#c6540e');oval(-1,-1,2.5,2.5,gold)
  }else{
   oval(0,0,6.6,6.6,['#e3431c','#ffae1d','#99b338','#ff6824'][i%4]);
   oval(-2,-2,2.4,1.8,'#ffe997');
   line([[0,-5],[2,-9]],dark,1.4);oval(3,-7,3,1.6,'#69802d')
  }
  c.restore()
 }
 function stall(s){
  const seller=s.people[13],r=seller.reaction;
  c.save();c.globalAlpha=seller.alpha;c.translate(1584+(s.cart||0),855);
  c.rotate(r?.spill?.078*sin(r.time*25)*Math.exp(-r.time*3):0);
  oval(0,5,62,6,'#110a1b66');
  for(const x of [-37,37]){
   oval(x,-11,17,17,'#3d2027','#241520',3);
   for(let j=0;j<8;j++)line([[x,-11],[x+15*cos(j*.785+(s.cart||0)/17),-11+15*sin(j*.785+(s.cart||0)/17)]],'#cd8646',1.8);
   oval(x,-11,4,4,gold);oval(x,-11,15,15,null,'#a85e26',2)
  }
  box(-56,-39,112,18,'#5e2e24');
  for(const y of [-39,-31,-23])line([[-56,y],[56,y]],'#be7343',3);
  line([[-57,-41],[58,-41],[76,-35]],dark,6);
  for(let j=0;j<13;j++){
   goods(j*8-48,-46+2*sin(j),j,true,.92);
   oval(j*8-48,-42,5,2,'#486429')
  }
  const count=r?.spill&&r.state!=='resume'?0:5;
  for(let j=0;j<count;j++)goods(-32+j*15,-54,j,true,1.2);
  for(const x of [-52,0,52]){
   for(let j=0;j<5;j++)goods(x+sin(j+s.clock)*2,-39+j*5,j,true,.55)
  }
  c.restore()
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
  if(skirt){
   const w=17+abs(step)*6+(dancing?10:0);
   const hem=y+30+soak*2-abs(billow)*.17;
   const edge=hem-4-abs(billow)*.23;
   path([[-9,y-5],[12,y-5],[w+billow,edge],[3+billow,hem],[-w+billow,edge],[-9,y-5]],id%3?'#331f32':color,dark,1.5);
   path([[-8,y],[-w+billow,edge],[1+billow,hem],[-2,y]],'rgba(3,9,35,'+(.25+cloud*.48)+')');
   path([[6,y],[3+billow,hem],[w*.56+billow,hem-3]],'#ffd89926');
   for(const z of [4,8])line([[-w+3+billow,edge-z+2],[3+billow,hem-z+1],[w-3+billow,edge-z+2]],z===4?'#eb5030':trim,1.7);
   line([[-7,y],[-11,hem-12]],'#edb970',2)
  }
  const headY=y-29+duck*14+(bow?5+sin(angle)*3:0);
  const clap=k==='clap'?sin(16*t+id):0;
  const handY=k==='clap'?-66+clap*3:duck?(-40+duck*37):fear?-85:dancing?-86+sin(angle)*11:bow?-72:talk?-54+cos(angle)*9:-45+8*step;
  const loaded=b?.load>.37&&!r;
  const back=k==='clap'?[x+16+6*(1-clap),handY]:loaded?[20,-44+b.carry]:
   speed>.18&&!talk&&!dancing&&!bow?[x+7-15*step,-43-abs(step)*5]:[x+(bow?15:21),handY];
  arm([x+5,y-22],back,-1,false,coat,skin);
  path([[-12,y+5],[x-11,y-22],[x+2,headY-2],[x+10,y-23],[13,y+5]],coat,dark,1.7);
  path([[x-10,y-21],[x+2,headY],[x+10,y-23],[13,y+5],[-12,y+5]],'rgba(21,25,56,'+cloud+')');
  path([[x-10,y-21],[x-1,y-10],[1,y+5],[-12,y+5]],'#2213224f');
  line([[x+8,y-23],[-6,y-4]],ivory,2.3);
  if(!skirt){
   path([[-12,y-3],[11,y-3],[13+billow*.43,y+9],[billow,y+11],[-13+billow,y+8]],coat,dark,1);
   line([[-11+billow,y+6],[billow,y+9],[10+billow*.43,y+7]],trim,1)
  }
  line([[-11,y-3],[11,y-3]],id%2?'#d33b22':'#ffcd78',5);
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
  if(a.child){c.save();c.translate(x,headY);c.scale(1.22,1.22);c.translate(-x,-headY)}
  oval(x,headY-6,9.8,12,skin,dark,1.6);
  oval(x-3,headY-12,10,8,'#271923');
  if(skirt){
   oval(x-11,headY-9,5,7,dark);oval(x-6,headY-11,2.6,3,'#ef5d2a');oval(x-5,headY-3,1.7,2.4,gold)
  }else{
   path([[x-10,headY-12],[x-10,headY-22],[x+5,headY-25],[x+10,headY-14]],id%3?'#231e2a':'#8d4c3d',dark,1.6);
   line([[x-8,headY-14],[x+8,headY-16]],'#8e664a',1.3)
  }
  const blink=(t+id*.754)%4.5<.12;
  oval(x+6*turn,headY-7,1.25,blink?.34:1.75,dark);
  if(turn<.48)oval(x-5,headY-7,1.15,blink?.34:1.6,dark);
  line([[x+2,headY-10-fear],[x+7,headY-10+Number(a.emotion==='angry')*2]],dark,1.25);
  if(!fear&&!talk)line([[x+4,headY-1],[x+7,headY-(a.emotion==='sad'?0:1.4)]],'#883629',1);
  if(fear||talk&&sin(angle*4)>.1)oval(x+6,headY-1,1.5,1.2,'#612529');
  if(a.child)c.restore();
  const hammer=b?.hammer||0;
  let hand=[x-2+17*step,-39-speed*3-abs(step)*6];
  if(dancing)hand=[x-22+sin(angle)*7,-77-cos(angle)*14];
  else if(bow)hand=[x+14,-71];
  else if(k==='greet')hand=[x+11+cos(8*t)*6,-87];
  else if(talk)hand=[x+11+sin(angle)*6,-57+sin(angle*2)*7];
  else if(k==='smith'||k==='repair')hand=[x+12-15*hammer,-47-34*hammer];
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
   c.save();c.translate(tx,ty);c.rotate(-s.wind*.00045*f);c.scale(k==='shareCover'?1.53:a.cover,1);
   const hue=dye[(id+4)%16];
   c.beginPath();c.moveTo(-43,10);c.quadraticCurveTo(-35,-10,0,-12);
   c.quadraticCurveTo(35,-10,43,10);
   for(let j=0;j<4;j++)c.quadraticCurveTo(32-j*21.5,4,21.5-j*21.5,10);
   c.fillStyle=hue;c.fill();c.strokeStyle=dark;c.lineWidth=2;c.stroke();
   for(let j=-1;j<=1;j++)line([[0,-13],[j*16,-4],[j*21.5,9]],'#ffe2a8aa',1.4);
   oval(0,-14,2,3,gold);c.restore()
  }else if((porter||a.role==='shop')&&!a.job){
   if(!r)hand=[17+(b?.tilt||0)*9,-47+(b?.carry||0)];
   const bx=r||k==='wary'?-12:hand[0],by=r?y-6:hand[1];
   const count=r?.spill?r.collected:4;
   c.save();c.translate(bx,by);c.rotate(fear*-.77+(b?.tilt||0)*.86);
   oval(0,-2,14,16,null,'#663117',3);
   for(let z=0;z<count;z++)goods(-11+z*7,-4+sin(z*4)*3,z,false,.94);
   path([[-20,-2],[20,-2],[14,16],[-14,16]],'#be8037',dark,1.6);
   for(let z=0;z<7;z++)line([[-16+5*z,0],[-12+4*z,15]],'#ffcd72',1.5);
   for(let z=0;z<4;z++)line([[-19+z,4*z],[19-z,4*z]],'#79401e',1.5);
   c.restore()
  }else if(k==='smith'||k==='repair'){
   c.save();c.translate(...hand);c.rotate(1.53-hammer*2.09);
   line([[0,0],[6,-15]],dark,3);
   line([[0,-17],[14,-12]],'#ac7540',6);c.restore()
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
  arm([x-6,y-22],hand,-1,true,coat,skin);
  if(bow)line([[x+14,-72],[x+14,-80]],skin,4);
  if(a.action==='greet'&&s.wet<.2){
   for(let k=0;k<3;k++)oval(x-6+k*7,-103+sin(t*6+k)*2,1.8,1.8,ivory)
  }
  c.restore()
 }
 function animal(a,s){
  if(a.alpha<.02)return;
  const cat=a.kind==='cat',rat=a.kind==='rat',q=a.phase,t=s.clock,active=clamp(abs(a.v)/80);
  const coat=rat?'#705348':cat?'#f29d48':a===s.animals[0]?'#d49249':'#d9c4a2';
  const y=(a.rest?-9:-20)+(cos(q*2)*active),tail=sin(t*5+q*.23);
  c.save();c.globalAlpha=a.alpha;c.translate(a.x,a.y);if(a.shake>0)c.rotate(.12*sin(t*38));const z=cat?.82:rat?.44:1;c.scale(a.face*z,z);
  c.lineJoin='round';c.lineCap='round';oval(0,0,29,4,'#0a101c66');
  c.beginPath();c.moveTo(-14,y);
  c.bezierCurveTo(-34,y+8,-35+tail*8,y-(rat?-18:31),-42+sin(t*3)*6,y-(rat?-14:21)-tail*7);
  c.strokeStyle=dark;c.lineWidth=rat?3:6;c.stroke();c.strokeStyle=coat;c.lineWidth=rat?2:4;c.stroke();
  for(let i=0;i<4;i++){
   const x=i<2?-13:13,v=q+i*PI+(i>1?2.3:0),toe=x+10*active*sin(v),h=-2-max(0,cos(v))*active*11;
   line([[x,y],[x+(i<2?-3:2),y*.5],[toe,h],[toe+4,h]],dark,6);line([[x,y],[x+(i<2?-3:2),y*.5],[toe,h],[toe+4,h]],coat,3.5)
  }
  oval(0,y,22,10,coat,dark,1.6);oval(9,y+2,9,7,rat?coat:ivory);
  if(cat)for(let k=-1;k<=1;k++)path([[k*7-5,y-9],[k*7-2,y-2],[k*7+1,y-9]],'#a85429');
  else if(!rat)oval(-8,y-5,9,5,'#623724');
  const x=18,h=y+(a.drinking?12:a.rest?-2:-10)+2*sin(t*3);
  oval(x,h,10,10,coat,dark,1.6);
  if(rat)oval(x-6,h-9,5,5,'#b17a64',dark,2);
  else if(cat)for(let j of [-6,5])path([[x+j-4,h-5],[x+j-2,h-15],[x+j+4,h-5]],coat,dark,1.6);
  else path([[x-9,h-6],[x-4,h-10],[x-1,h-4],[x-10,h+6]],'#522e24',dark,1.6);
  oval(x+9,h+3,cat?4:8,4,rat?coat:ivory,dark,1);
  oval(x+(cat?12:16),h+1,2,2,dark);oval(x+5,h-3,1.5,a.rest?.4:1.8,dark);
  if(cat)for(let j=-1;j<=1;j++)line([[x+4,h+3],[x-5,h+3+j*3]],ivory,.8);
  c.restore()
 }
 function bird(a,s){
  if(a.alpha<.015)return;
  const t=s.clock,bat=a.kind==='bat',large=a.kind==='kite',pigeon=a.kind==='pigeon';
  const span=large?26:bat?16:pigeon?14:10,wing=sin(a.phase)*span*.79,face=Math.sign(a.v)||1;
  c.save();c.globalAlpha=a.alpha;c.translate(a.x,a.y);c.scale(face,1);
  if(a.flying){
   c.rotate(.14*cos(t*1.9+a.i));
   for(const side of [-1,1]){
    const x=side*span,tip=wing+(large?-10:0);
    const points=bat?[[0,0],[x*.44,tip*.54-5],[x,tip-4],[x*.84,tip*.63+3],[x*.63,tip*.62],[x*.54,tip*.42+5],[x*.34,tip*.38+3],[0,5]]:
     [[0,0],[x*.48,tip*.45-5],[x,tip],[x*.56,tip*.5],[0,5]];
    path(points,pigeon?'#9598a2':dark,dark,1.2)
   }
   oval(0,2,3,4,bat?'#462e36':dark)
  }else{
   oval(0,0,12,3,'#17223655');
   line([[-2,-6],[-2,0],[1,0],[4,-6]],'#9c4e21',1.6);
   oval(0,-8,10,6,'#8191a1',dark,1);
   path([[-13,-6],[-5,-12],[6,-11],[-6,-5]],'#36475f',dark,1);
   const h=sin(t*4+a.i)>.59?-7:-15;
   oval(7,h,5,5,'#314259',dark,1);oval(9,h-1,1,1,ivory);path([[11,h],[15,h+2],[11,h+2]],gold)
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
   path([pt,[a,b],[mid+gust+4*j,b+25+j*5-min(18,abs(gust)*.61)]],['#932838','#e19125','#267e80','#efe1be','#c94730'][i%5],'#4c2824',.85)
  }
  line(chain,'#39202b',2.2);line(chain,gold,.75)
 }
 function sky(g){
  const s=g.street,t=s.clock,n=s.night;
  // The extension above the plate leaves room for jumps on the roof ridges.
  box(0,-245,1860,260,grad(-245,0,'#215697','#348af2'));
  c.drawImage(art.square,0,0,1860,1047);
  // The valley moves in depth behind a fixed silhouette of the near roofs.
  c.save();
  const off=(g.camX-210)*.2,rise=(g.camY-192)*.052;
  if(valley)c.drawImage(valley,335+off,345+rise);
  for(let i=0;i<5;i++){
   const x=458+((s.drift*.15+i*226)%1100+1100)%1100;
   c.save();c.translate(x,530+i*12+rise);c.scale(1,.16);
   glow(0,0,221,'#d1e9ff',.1+s.fog*.31);c.restore()
  }
  c.restore();
  for(let i=0;i<3;i++){
   const x=(s.drift*.29+733*i+2700)%2600-370;
   const shade=c.createRadialGradient(x,575,0,x,575,492);
   shade.addColorStop(0,'rgba(19,35,71,'+(.07+s.cloud*.16)+')');shade.addColorStop(1,'#18284500');
   box(x-500,76,1000,999,shade)
  }
  for(const [x,y] of [[136,302],[1614,447],[230,594],[1692,306]]){
   const dx=g.p.x-x,near=clamp(1-Math.hypot(dx,g.p.y-60-y)/166);
   const open=clamp(.28+.42*sin(t*.42+x)+near*.63-s.wet*.39);
   box(x,y,33,46,'#211421');box(x+3,y+3,27,40,s.night>.31?'#e5a653':'#664033');
   if(open>.28){
    const u=x+15+6*cos(t+x);
    oval(u,y+19,6,7,'#291723');oval(u,y+36,10,11,'#4c2426')
   }
   for(const j of [0,1]){
    const w=16-13*open,xx=x+j*(33-w);
    box(xx,y,w,46,'#4d271b');for(let i=0;i<7;i++)box(xx,y+4+i*6,w,1,'#ac623b')
   }
  }
  for(const [x,y] of [[579,646],[1170,714],[1307,615]]){
   for(let i=0;i<9;i++){
    const u=(i/9+t*.22)%1;
    c.save();c.translate(x+s.wind*.4*u*u+sin(t+i)*6,y-u*120);c.scale(1,1.6);
    glow(0,0,10+26*u,'#efeadc',.14*(1-u));c.restore()
   }
  }
  box(0,-5,1860,100,grad(-5,95,'#348af2','#348af200'));
  c.save();
  c.globalAlpha=.76*s.sunset+.51*s.dawn;
  box(0,-235,1860,1170,grad(-235,896,'#2d1a5a','#855072','#ff985f','#c8532022'));
  c.globalAlpha=n;
  box(0,-245,1860,1300,grad(-245,995,'#000929f8','#06143beb','#0b224ac2','#04102994'));
  for(let i=0;i<70;i++){
   const x=405+(i*313)%1032,y=-152+(i*173)%505;
   c.globalAlpha=n*(.45+.38*cos(t*1.8+i));oval(x,y,i%3?.95:1.6,1.1,'#e1f6ff')
  }
  const hour=s.hour<6?s.hour+24:s.hour;
  const arc=clamp((hour-18)/12),mx=495+881*arc,my=455-235*sin(PI*arc);
  const sun=clamp((s.hour-5.5)/13.5),xx=430+sun*995,yy=486-270*sin(PI*sun);
  c.globalAlpha=(1-n)*clamp(1.5-s.cloud*1.6);
  glow(xx,yy,136,'#ffd067',.49);oval(xx,yy,22,22,'#fff6bd');
  c.globalAlpha=n;glow(mx,my,116,'#b6e4ff',.35);oval(mx,my,24,24,'#f9faff');
  c.globalAlpha=(1-n)*.89;glow(810,237,155,'#ffdb93',.25);
  c.restore();
  // Drifting banks with several speeds, crossing the full width.
  c.save();c.globalAlpha=.14+.6*s.cloud;
  for(let i=0;i<16;i++){
   const x=((i*257+s.drift*(.14+.019*i)+9000)%2770)-430;
   const y=-20+i*21+26*sin(.38*t+i);
   c.save();c.translate(x,y);c.scale(1,.245);
   const g0=c.createRadialGradient(0,0,8,0,0,358);
   g0.addColorStop(0,s.cloud>.6?'#304467ab':n>.56?'#90a6d463':'#ffffff88');g0.addColorStop(1,'#889bd000');
   box(-360,-360,720,720,g0);c.restore()
  }
  c.restore();
  box(0,-221,1860,1276,'rgba(10,27,55,'+s.cloud*.39+')');
  if(s.flash)box(0,-221,1860,1276,'rgba(211,231,255,'+s.flash*.23+')');
  c.save();c.globalAlpha=clamp(n*1.35+s.cloud*.4+.04);
  for(const x of [107,184,239,1604,1672,1730]){
   for(const y of [314,468,602]){
    for(let j=0;j<4;j++)box(x+j*7,y,3.4,23,'#ffe1a5bd');
    glow(x+12,y+11,49,'#ff8c21',.38+.05*sin(t*4+x))
   }
  }
  for(let i=0;i<59;i++){
   const x=395+i*18,y=630+i*31%121;
   box(x,y,3,5,'#ffcd70');glow(x,y,14,'#ffac3a',.31)
  }
  c.restore();
  for(const [x,y] of [[373,450],[1480,309],[302,740],[1582,773]]){
   const dx=s.wind*.038+4*cos(t*3+x)+s.porch*9;
   line([[x,y-38],[x+dx,y-13]],dark,2);lantern(x+dx,y,.83);glow(x+dx,y,52,'#ff9716',.15+n*.37)
  }
  flags(395,292,1478,255,29,s,g.p);
  for(const [x,y] of [[45,357],[362,511],[1508,502],[1757,682],[103,830]]){
   for(let j=0;j<11;j++){
    const z=(j+2)*1.75,near=clamp(1-Math.hypot(x-g.p.x,y-g.p.y+39)/122);
    const bend=(s.wind/240+near*(g.p.dx*.004+(g.p.attack?2*g.p.face:0)))*z*.78;
    const xx=x+13*sin(j*3.55)+bend+3*cos(t*2.3+j);
    line([[x,y],[xx,y-z]],'#24331c',1.7);oval(xx,y-z,5,2,j%3?'#61712c':'#98a045');if(j%4===0)oval(xx,y-z-3,4,3,'#fb9044')
   }
  }
  // Tapered stems, alternate leaves and small flowers. Contact and gusts
  // change the bend progressively, leaving the roots anchored.
  for(const [x,y,h] of [[43,539,140],[1772,683,138],[1596,873,49],[310,881,32],[1503,518,41],[295,505,48],[1746,874,64]]){
   const p=g.p,dx=p.x-x;
   const contact=clamp(1-Math.hypot(dx,p.y-40-y+h*.5)/(p.cutting?149:84));
   const bend=contact*(p.cutting?34*p.face:p.dx*.059)+h*(.04*sin(2*t+x)+s.wind*.00049);
   for(let i=-2;i<=2;i++){
    const len=h*(1-.11*abs(i)+.09*sin(x+i)),lean=i*(h*.081+3);
    const point=u=>[x+lean*u+u*u*(bend+sin(t*2+i+x)*3),y-len*u];
    line([point(0),point(.34),point(.7),point(1)],'#323124',1.7);
    for(let j=1;j<7;j++){
     const u=j/7,dir=j%2?1:-1,[xx,yy]=point(u);
     const w=(.6+len*.047)*(1.26-u*.6),tip=xx+dir*w*2.7;
     const high=yy-w*1.7+sin(t*2+i)*1.7+s.wet*1.8;
     path([[xx,yy],[tip-dir*w,high-w*.3],[tip,high],[tip-dir*w*.56,yy],[xx,yy]],j%3?'#304435':'#4e6032');
     path([[xx,yy],[tip-dir*w,high-w*.3],[tip,high]],n>.5?'#57744d':'#859550')
    }
    if((i+x)%2){
     const [xx,yy]=point(1);oval(xx,yy,4.7,3.7,'#bc4622');
     for(let j=0;j<4;j++)oval(xx+2.7*cos(j*1.57),yy+2*sin(j*1.57),2,2,'#ffaf35')
    }
   }
  }
  for(const [x,y] of [[301,395],[1549,543]]){
   for(let i=0;i<3;i++){
    const u=x+i*24,v=y+5*sin(i);
    const f=s.wind*.045+sin(t*5+i*2)*5;
    path([[u,v],[u+20,v+1],[u+21+f,v+38+i*4],[u+f,v+37+i*4]],['#9e332d','#f9d094','#235267'][i],dark);
    line([[u+4,v+2],[u+4+f,v+34]],'#ffdea771',2)
   }
  }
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
  ground(s);
  if(s.wet<.25&&s.night>.49)for(let j=0;j<16;j++){
   const x=285+j*88+sin(t*.6+j)*42,y=732-57*sin(.7*t+j*41);
   glow(x,y,8,'#efe266',.42);oval(x,y,1.5,1.6,'#ffe99a')
  }
  if(s.light>.55&&s.wet<.2)for(let j=0;j<5;j++){
   const x=1554+51*sin(t*.84+j*17),y=770+25*cos(t*2.1+j);
   for(const side of [-1,1])oval(x+side*3,y,1.4+1.2*sin(15*t+j),3,j%2?'#ffd275':'#fff4c4')
  }
  for(const a of s.birds)bird(a,s);
  const gathering=s.people[13].reaction?.spill;
  for(const a of [...s.people].sort((a,b)=>a.y-b.y)){
   if(!gathering||a.id!==13)villager(a,s)
  }
  stall(s);
  if(gathering)villager(s.people[13],s);
  for(const a of s.animals)animal(a,s);
  scattered(s);
  // A loose fringe at the stalls moves under gusts and when Nayan lands.
  for(const [x,y,w,dy] of [[88,696,262,7],[1575,747,183,-41]]){
   for(let i=0;i<17;i++){
    const z=x+i*w/17,h=y+dy*i/17;
    const lift=sin(t*4+i*.7)*(1.4+abs(s.wind)*.008+s.porch*4);
    path([[z,h],[z+w/17,h+dy/17],[z+12+s.wind*.012,h+9+lift],[z+s.wind*.01,h+10+lift]],i%2?'#a03a22':'#dc7832','#612823',1)
   }
  }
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
  for(const a of s.leaves){
   c.save();c.translate(a.x,a.y);c.globalAlpha=min(1,a.age*4,(a.life-a.age)*3);
   c.rotate(a.ground?a.spin*.17:s.clock*4+a.spin);
   path([[-7,0],[1,-3],[7,-.8],[2,3]],a.spin<PI?'#ffbe57':'#bc5425','#7e3925',.6);c.restore()
  }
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
