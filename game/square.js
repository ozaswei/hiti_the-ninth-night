(() => {
'use strict';
const {sin,cos,min,max,abs,PI}=Math,tau=PI*2;
const clamp=t=>max(0,min(t,1));
const dark='#201827',gold='#ffd183',skin='#d58c57',ivory='#f8e6bf';
const dye=['#992f32','#135963','#be6331','#e49c2c','#62446a','#b22326','#206059','#ad5229',
 '#693248','#284975','#a82924','#415751','#753221','#a41e28','#087876','#42589b'];
function square(kit,body){
 const {art,c,box,grad,glow,path,line,oval,lantern}=kit;
 const {legs,arm,sash}=body;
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
  c.save();c.globalAlpha=seller.alpha;c.translate(1584,855);
  c.rotate(r?.spill?.078*sin(r.time*25)*Math.exp(-r.time*3):0);
  oval(0,5,62,6,'#110a1b66');
  for(const x of [-37,37]){
   oval(x,-11,17,17,'#3d2027','#241520',3);
   for(let j=0;j<8;j++)line([[x,-11],[x+15*cos(j*.785),-11+15*sin(j*.785)]],'#cd8646',1.8);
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
  const t=s.clock,id=a.id,q=a.stride,k=a.action,speed=clamp(abs(a.v)/55),f=a.face;
  const dancing=k==='dance',talk=k==='talk'||k==='shop'||k==='seller',bow=k==='pray',run=k==='run';
  const skirt=[0,2,4,5,6,8,10,13,15].includes(id),angle=t*(dancing?4.5:2.35)+id;
  const r=a.reaction,duck=r?.duck||0,fear=r?.scare||0,porter=id===9;
  const lean=run?8:bow?6+6*sin(angle):k==='smith'?9:talk?3+sin(angle):2;
  const y=-40+duck*19-fear*3+2*cos(2*q)*speed+sin(angle)*(dancing?4:1),x=lean+duck*15-fear*10;
  const color=dye[id],trim=id%2?'#ffba5c':'#eddab5';
  const pants=skirt?'#412534':id%2?'#d7b588':'#e7d7bc';
  const coat=color;
  c.save();c.globalAlpha=a.alpha;c.translate(a.x,a.y);c.scale(a.scale*f,a.scale);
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
  const step=dancing?sin(angle):sin(q)*speed;
  for(const j of [-1,1]){
   const len=(run?22:14)*step;
   legs([j*2,y],[j*(6+len),-4-(dancing?max(0,cos(angle)*j)*13:max(0,j*cos(q))*speed*(run?17:8))],1,1,'#955c45',j===1,0,pants)
  }
  if(skirt){
   const w=17+abs(step)*6+(dancing?10:0);
   const hem=y+30;
   path([[-9,y-5],[12,y-5],[w,hem-3],[3,hem],[-w,hem-4],[-9,y-5]],id%3?'#331f32':color,dark,1.5);
   for(const z of [4,8])line([[-w+3,hem-z-2],[3,hem-z+1],[w-3,hem-z-2]],z===4?'#eb5030':trim,1.7);
   line([[-7,y],[-11,hem-12]],'#edb970',2)
  }
  const headY=y-29+duck*14+(bow?5+sin(angle)*3:0);
  const handY=duck?(-40+duck*37):fear?-85:dancing?-86+sin(angle)*11:bow?-72:talk?-54+cos(angle)*9:-45+8*step;
  arm([x+5,y-22],[x+(bow?15:21),handY],-1,false,coat,skin);
  path([[-12,y+5],[x-11,y-22],[x+2,headY-2],[x+10,y-23],[13,y+5]],coat,dark,1.7);
  line([[x+8,y-23],[-6,y-4]],ivory,3);
  line([[-11,y-3],[11,y-3]],id%2?'#d33b22':'#ffcd78',5);
  if(a.raincoat>.015){
   c.save();c.globalAlpha*=a.raincoat;
   path([[x-9,headY],[x+10,headY-1],[x+16,y-18],[x-2,y-9],[-14,y+5],[-17,y-11]],dye[(id+3)%16],dark,1);
   line([[x+12,y-22],[-11,y]],trim,2);c.restore()
  }
  if(dancing||id%4===0)sash(0,y,1,0,t,clamp(.24+s.wind*.0014*f-speed*.25)*2-1,'#c32f22',trim,26);
  if(a.child){c.save();c.translate(x,headY);c.scale(1.22,1.22);c.translate(-x,-headY)}
  oval(x,headY-6,9.8,12,skin,dark,1.6);
  oval(x-3,headY-12,10,8,'#271923');
  if(skirt){
   oval(x-11,headY-9,5,7,dark);oval(x-6,headY-11,2.6,3,'#ef5d2a');oval(x-5,headY-3,1.7,2.4,gold)
  }else{
   path([[x-10,headY-12],[x-10,headY-22],[x+5,headY-25],[x+10,headY-14]],id%3?'#231e2a':'#8d4c3d',dark,1.6);
   line([[x-8,headY-14],[x+8,headY-16]],'#8e664a',1.3)
  }
  oval(x+6,headY-7,1.2,1.7,dark);
  if(fear||talk&&sin(angle*4)>.1)oval(x+6,headY-1,1.5,1.2,'#612529');
  if(a.child)c.restore();
  let hand=[x-6-18*step,-40-speed*7];
  if(dancing)hand=[x-22+sin(angle)*7,-77-cos(angle)*14];
  else if(bow)hand=[x+14,-71];
  else if(k==='greet')hand=[x+11+cos(8*t)*6,-87];
  else if(talk)hand=[x+11+sin(angle)*6,-57+sin(angle*2)*7];
  else if(k==='smith')hand=[x+12,-54+sin(6*t)*14];
  if(fear)hand=[x+8,-72-12*fear];
  if(duck)hand=[16,-39+duck*44];
  const umbrella=a.cover>.04&&!r&&!porter;
  if(umbrella){
   hand=[x+10,-64];
   const tx=x+8-s.wind*.044*f,ty=-112;
   line([hand,[tx,ty]],'#441f22',2.8);
   c.save();c.translate(tx,ty);c.rotate(-s.wind*.00045*f);c.scale(a.cover,1);
   const hue=dye[(id+4)%16];
   c.beginPath();c.moveTo(-43,10);c.quadraticCurveTo(-35,-10,0,-12);
   c.quadraticCurveTo(35,-10,43,10);
   for(let j=0;j<4;j++)c.quadraticCurveTo(32-j*21.5,4,21.5-j*21.5,10);
   c.fillStyle=hue;c.fill();c.strokeStyle=dark;c.lineWidth=2;c.stroke();
   for(let j=-1;j<=1;j++)line([[0,-13],[j*16,-4],[j*21.5,9]],'#ffe2a8aa',1.4);
   oval(0,-14,2,3,gold);c.restore()
  }else if(porter||a.role==='shop'){
   if(!r)hand=[18,-47+step*2];
   const bx=r?-12:hand[0],by=r?y-6:hand[1];
   const count=r?.spill?r.collected:4;
   c.save();c.translate(bx,by);c.rotate(fear*-.77);
   oval(0,-2,14,16,null,'#663117',3);
   for(let z=0;z<count;z++)goods(-11+z*7,-4+sin(z*4)*3,z,false,.94);
   path([[-20,-2],[20,-2],[14,16],[-14,16]],'#be8037',dark,1.6);
   for(let z=0;z<7;z++)line([[-16+5*z,0],[-12+4*z,15]],'#ffcd72',1.5);
   for(let z=0;z<4;z++)line([[-19+z,4*z],[19-z,4*z]],'#79401e',1.5);
   c.restore()
  }else if(k==='smith'){
   line([hand,[hand[0]+7,hand[1]-14]],dark,3);
   line([[hand[0]+1,hand[1]-16],[hand[0]+14,hand[1]-12]],'#ac7540',6)
  }else if(s.night>.48&&a.action==='walk')lantern(...[hand[0],hand[1]+12,.54]);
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
  c.save();c.globalAlpha=a.alpha;c.translate(a.x,a.y);const z=cat?.82:rat?.44:1;c.scale(a.face*z,z);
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
  const x=18,h=y+(a.rest?-2:-10)+2*sin(t*3);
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
  const mx=1070+140*cos(t*.045),my=230+66*sin(t*.076);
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
  if(s.damp>.01){
   c.save();c.globalAlpha=s.damp*.75;
   box(0,806,1860,86,grad(806,892,'#10274800','#132952ad'));
   for(let k=0;k<105;k++){
    const y=810+(k*17)%76,x=(k*151)%1860;
    oval(x+4*sin(4*t+k),y,13+k%27,1.2,k%5===0?'#efb77080':'#a4dbff68')
   }
   c.restore()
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
 return {sky,rain}
}
window.makeSquare=square
})();
