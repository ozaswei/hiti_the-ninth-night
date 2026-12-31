// Animated courtyard planting and paper kites. One wind field drives the
// leaf stalks, sail and tail. Roots and the bamboo spar endpoints stay put.
(()=>{
'use strict';
const {sin,cos,abs,min,max,PI,hypot}=Math,tau=2*PI;
const clamp=x=>max(0,min(x,1));
const mix=(a,b,x)=>a+(b-a)*x;
const grain=(i)=>{const x=sin(i*93.55+7.13)*14883.4;return x-Math.floor(x)};
const leafDyes=[
 ['#131b10','#354321','#657638','#bda742'],['#1e250d','#596316','#9ca033','#ebc34d'],
 ['#242a13','#7b741a','#d6b132','#fff0a2'],['#152316','#2a451d','#60922e','#c6cf65'],
 ['#431b10','#ac4214','#e08826','#ffcc77'],['#382212','#8f5326','#e6a335','#ffe39a']
];
// The surface of each blade has two differently lit halves, branching
// veins and a small terminal drip tip. Cache the material before posing it.
function surface(w,h,paint){
 if(!globalThis.document?.createElement)return;
 const tile=document.createElement('canvas');
 tile.width=w;tile.height=h;paint(tile.getContext('2d'));return tile
}
function blade(i){
 return surface(110,82,c=>{
  c.translate(6,42);
  const [dark,middle,light,rim]=leafDyes[i],size=i%3===0?20:i===4?24:31;
  c.beginPath();c.moveTo(-5,1);c.quadraticCurveTo(8,-1,19,-3);
  c.strokeStyle=middle;c.lineWidth=2;c.stroke();
  for(const f of [-1,1]){
   c.save();c.scale(1,f);
   const g=c.createLinearGradient(30,0,45,size);
   g.addColorStop(0,f===1?dark:middle);g.addColorStop(.72,f===1?middle:light);
   g.addColorStop(1,f===1?light:rim);
   c.beginPath();c.moveTo(10,0);
   c.bezierCurveTo(13,size*1.4,45,size*.96,65,size*.48);
   c.quadraticCurveTo(85,size*.06,101,5*f);
   c.quadraticCurveTo(54,-7*f,10,0);c.closePath();
   c.fillStyle=g;c.fill();c.clip();
   for(let j=0;j<9;j++){
    const x=12+j*7.55;
    c.beginPath();c.moveTo(x,-4*f);c.quadraticCurveTo(x+6,15,x+33,18-1.4*j);
    c.strokeStyle=j%2?'#e4cd6859':'#fff8b83b';c.lineWidth=.95;c.stroke()
   }
   for(let j=0;j<51;j++){
    c.fillStyle=j%5?'#21230832':'#fff7b348';
    c.fillRect(grain(i+j)*93,grain(j*3.81)*size,1.3,.84)
   }
   c.restore()
  }
  c.beginPath();c.moveTo(7,0);c.quadraticCurveTo(53,-7,99,5);
  c.strokeStyle=rim+'aa';c.lineWidth=1.45;c.stroke()
 })
}
function blossom(pink){
 return surface(76,76,c=>{
  const dyes=pink?['#480f22','#b41e50','#f1768a','#ffe9c0']:['#732509','#d65309','#ffac18','#fff195'];
  c.translate(38,38);
  for(let i=0;i<41;i++){
   const a=i*2.4,d=(1-i/41)**.62*25,x=cos(a)*d,y=sin(a)*d;
   const j=clamp((sin(a)*-1+.45)*.75);
   const g=c.createLinearGradient(x,y+10,x,y-8);
   g.addColorStop(0,dyes[0]);g.addColorStop(.62,dyes[j>.5?2:1]);g.addColorStop(1,dyes[j>.7?3:2]);
   c.fillStyle=g;c.beginPath();c.ellipse(x,y,5+grain(i)*4,10.4,a-1.57,0,tau);c.fill()
  }
 })
}
// Turned clay. The rings follow the projected cross sections of the pot.
function pottery(){
 return surface(144,150,c=>{
  c.translate(72,130);
  const body=c.createLinearGradient(-56,0,56,0);
  for(const [u,col] of [[0,'#321a16'],[.17,'#7e3926'],[.4,'#b96539'],[.7,'#6e301e'],[.96,'#331615'],[1,'#c47443']])
   body.addColorStop(u,col);
  c.beginPath();c.moveTo(-42,-98);c.bezierCurveTo(-32,-79,-73,-70,-37,-6);
  c.bezierCurveTo(-31,3,31,3,37,-6);c.bezierCurveTo(73,-70,32,-79,42,-98);c.closePath();
  c.fillStyle=body;c.fill();c.save();c.clip();
  for(let i=0;i<1730;i++){
   c.fillStyle=i%3?'#280e1060':'#ffc98e69';
   c.fillRect(grain(i)*110-55,grain(i+21)*100-100,1+grain(83*i)*3,.8)
  }
  for(const y of [-86,-79,-74,-58,-51,-23,-17,-12]){
   c.beginPath();c.ellipse(0,y,56,11,0,0,PI);c.lineWidth=2.6;c.strokeStyle='#3213108f';c.stroke();
   c.beginPath();c.ellipse(0,y-2,56,11,0,0,PI);c.lineWidth=1.2;c.strokeStyle='#f9b367a0';c.stroke()
  }
  for(let i=-7;i<=7;i++){
   const x=50*sin(i*.2),y=-65+10*cos(i*.2);
   c.beginPath();c.ellipse(x,y,3.1*cos(i*.2),4.7,0,0,tau);
   c.fillStyle='#3f1d19';c.fill();c.strokeStyle='#dd9959';c.lineWidth=1.3;c.stroke()
  }
  c.restore();
  c.fillStyle=body;c.beginPath();c.roundRect?.(-51,-104,102,17,5);c.fill();
  for(const [r,col] of [[51,'#c6814e'],[46,'#53251c'],[43,'#2e1815'],[35,'#160e13']]){
   c.beginPath();c.ellipse(0,-103,r,r*.21,0,0,tau);c.fillStyle=col;c.fill()
  }
 })
}
// Individual shoots are late-bound to a curved branch. Their angular
// offsets model the spiral of alternate leaves. Values are world units.
const planting=[
 // root x, y, length, spread, stems, character, scale
 [326,805,27,22,4,'basil',1],[363,797,61,23,5,'bush',1],
 [41,769,50,28,6,'pink',.94],[1655,824,66,29,5,'bush',1.16],
 [1425,744,42,17,4,'basil',.70],[1819,812,48,32,5,'basil',0],
 [141,465,32,32,5,'pink',0],[151,463,116,32,4,'vine',0],
 [378,492,57,22,4,'bush',.59],[336,678,48,17,3,'vine',0],
 [15,600,85,30,4,'vine',0],[1853,398,98,35,4,'vine',0],
 [1809,445,82,45,5,'vine',0],[1807,449,37,25,4,'pink',0],
 [1433,557,66,24,3,'vine',0],
 [419,409,34,17,4,'gold',.66],[1408,524,28,12,3,'pink',.6],
 [419,410,46,20,3,'vine',0],[1408,524,42,18,2,'vine',0]
];
const branches=[
 [-10,42,212,-43,343,97,515,153,10],
 [-15,-87,210,-38,396,5,703,40,11],
 [-11,-102,96,81,15,159,-12,347,13],
 [-22,-66,177,-128,445,-3,627,-41,15],
 [1887,277,1818,296,1815,378,1726,411,7],
 [1882,412,1867,410,1789,454,1746,530,4]
];
function makeGarden(kit){
 const {c,line,path,oval}=kit;
 const blades=leafDyes.map((_,i)=>blade(i)),flowers=[blossom(false),blossom(true)],pot=pottery();
 const colors=new WeakMap();
 let left=-Infinity,right=Infinity,top=-Infinity,bottom=Infinity;
 function bounds(g){
  const z=g?.zoom||1,x=(g?.camX||0)+720,y=(g?.camY||0)+405;
  left=x-740/z-40;right=x+740/z+40;
  top=y-420/z-40;bottom=y+420/z+40
 }
 // Direct and diffuse components of the weather are baked into a few
 // small swatches, avoiding a screen-sized overlay on every moving leaf.
 let hour=0;
 function shade(tile){
  if(!hour||!tile)return tile;
  let levels=colors.get(tile);
  if(!levels){levels=[];colors.set(tile,levels)}
  return levels[hour]??=surface(tile.width,tile.height,h=>{
   h.drawImage(tile,0,0);h.globalCompositeOperation='source-atop';
   const tint=h.createLinearGradient(0,0,0,tile.height);
   tint.addColorStop(0,'rgba(24,44,82,'+hour*.11+')');
   tint.addColorStop(1,'rgba(8,16,39,'+hour*.156+')');
   h.fillStyle=tint;h.fillRect(0,0,tile.width,tile.height)
  })
 }
 // A leaf cluster is a single rigid shoot. Cache its branching veins and
 // overlaps once, then animate its angle around the live attachment point.
 function spray(i,tree){
  const scale=c.canvas?.width>1800?2:1.5;
  return surface(90*scale,78*scale,h=>{
   h.translate(45*scale,10*scale);h.scale(scale,scale);
   h.beginPath();h.moveTo(0,0);h.quadraticCurveTo(i%2?6:-6,18,0,tree?19:41);
   h.strokeStyle='#382713';h.lineWidth=1.66;h.stroke();
   h.strokeStyle='#818543';h.lineWidth=.54;h.stroke();
   const n=tree?6:8;
   for(let j=0;j<n;j++){
    const q=(j+1)/n,b=j%2?1:-1,id=i*21+j;
    const x=(i%2?1:-1)*12*q*(1-q),y=(tree?19:41)*q;
    const angle=tree?.13+j*.51+.3*grain(id):(j%2?0:PI)+b*(.48+.46*grain(id));
    const len=(.63+.53*grain(id+9))*(tree?33:21);
    const height=len*(.37+.37*grain(id+35));
    const tile=blades[j<2?0:grain(id+24)>.73?2:i%2?1:3];
    h.save();h.translate(x,y);h.rotate(angle);
    h.drawImage(tile,-len*.052,-height*.51,len,height);h.restore()
   }
  })
 }
 const sprays=Array.from({length:12},(_,i)=>spray(i,i<6));
 let leavesLit,petalsLit,clay,groups;
 function light(s){
  const level=Math.round(5*clamp(.85*s.night+.19*s.cloud+.09*s.wet-.21*s.flash));
  if(hour===level&&leavesLit)return;
  hour=level;leavesLit=blades.map(shade);petalsLit=flowers.map(shade);clay=shade(pot);
  groups=sprays.map(shade)
 }
 function leaf(x,y,w,a,r,i){
  if(x<left||x>right||y<top||y>bottom)return;
  const tile=leavesLit[i],hh=w*(.3+.45*abs(cos(r)));
  if(!tile){oval(x,y,w*.44,hh*.3,leafDyes[i][1]);return}
  c.save();c.translate(x,y);c.rotate(a);
  c.drawImage(tile,-.054*w,-.51*hh,w,hh);c.restore()
 }
 function bloom(x,y,size,pink,tilt){
  const tile=petalsLit[+pink];
  if(!tile){oval(x,y,size*.5,size*.4,pink?'#d84370':'#ffb724');return}
  c.save();c.translate(x,y);c.rotate(tilt);c.drawImage(tile,-size*.5,-size*.45,size,size*.87);c.restore()
 }
 function disturbance(g,x,y){
  if(!g)return 0;
  const p=g.p;
  let j=clamp(1-hypot(x-p.x,y-p.y+53)/142)*(p.dx*.0009+(p.cutting?p.face*1.1:0));
  for(const a of g.impulses||[]){
   const d=hypot(a.x-x,a.y-y);
   if(d<255)j+=Math.sign(x-a.x)*a.power*(1-d/255)*sin(18*a.t)*Math.exp(-6*a.t)
  }
  return max(-1,min(1,j))
 }
 function trunk(s,g,b){
  const [x,y,u,v,a,d,l,h,r]=b,t=s.clock;
  if(max(x,u,a,l)<left-150||min(x,u,a,l)>right+150||
     max(y,v,d,h)<top-100||min(y,v,d,h)>bottom+100)return;
  const wind=s.wind*.00083,shift=wind*75+4*cos(t*1.6+l)+28*disturbance(g,l,h);
  const point=k=>{
   const j=1-k;
   return [j*j*j*x+3*j*j*k*u+3*j*k*k*a+k**3*(l+shift),j**3*y+3*j*j*k*v+3*j*k*k*d+k**3*(h+sin(t*1.4+x)*6+shift*.28)]
  };
  let prev=[x,y];
  const n=Math.ceil(hypot(l-x,h-y)/34);
  for(let i=1;i<=n;i++){
   const q=(i===n?1:(i+grain(i+x)*.69)/n),root=point(q),w=r*(1-q)+1;
   line([prev,root],hour>=3?'#0e1420':'#27170f',w);
   line([[prev[0],prev[1]-w*.21],[root[0],root[1]-w*.2]],hour>=3?'#392837':'#714328',w*.18);
   prev=root;
   if(root[0]<left-100||root[0]>right+100||root[1]<top-97||root[1]>bottom+97)continue;
   const id=i*7+x,reach=17+45*grain(id);
   const angle=(i%2?2.08:.55)+grain(id+2)*.64+.11*sin(t*1.76+id)-wind;
   const tx=root[0]+cos(angle)*reach,ty=root[1]+sin(angle)*reach;
   line([root,[mix(root[0],tx,.61),mix(root[1],ty,.32)],[tx,ty]],hour>=3?'#101525':'#372617',1.84);
   const flutter=sin(t*2.31+id),z=(r>8?1:.75)*(.66+.48*grain(id+9));
   const tile=groups[abs(id)%6];
   if(!tile)continue;
   c.save();c.translate(tx,ty);c.rotate(.19*flutter-wind+.22*(angle-1.3));
   c.drawImage(tile,-45*z,-10*z,90*z,78*z);c.restore()
  }
 }
 function planter(s,g,b){
  const [rx,ry,h,r,count,style,scale]=b,t=s.clock;
  if(rx<left-94||rx>right+94||ry<top-h-32||ry>bottom+h+32)return;
  const suspended=rx===419||rx===1408,trailing=style==='vine',sign=trailing?1:-1;
  const near=disturbance(g,rx,ry+sign*h*.68);
  const gust=s.wind*.00069,roll=sin(t*2.14+rx);
  // Cords pivot about iron hooks. Both the trailing and upright shoots
  // on a suspended pot inherit its pendulum displacement.
  const swing=suspended?gust*.62+.052*roll+near*.22:0;
  const x=rx+52*sin(swing),y=ry+52*(cos(swing)-1);
  if(scale){
   if(suspended){
    for(const f of [-1,1]){
     line([[rx,ry-52],[x+f*scale*20,y+3],[x+f*scale*15,y+24*scale]],'#2d1b13',2.1);
     line([[rx+.6,ry-52],[x+f*scale*20+.6,y+3]],'#d29961',.65)
    }
    oval(rx,ry-52,2.5,2.5,'#8e5537','#281c19',1)
   }else oval(x,y+40*scale,25*scale,5*scale,'#1b0c138a');
   if(clay)c.drawImage(clay,x-28*scale,y-10.5*scale,56*scale,58*scale)
  }
  const bloomType=style==='pink'||style==='gold';
  const roots=trailing?r*.55:r*.24;
  for(let i=0;i<count;i++){
   const side=2*i/(count-1)-1,id=i*2.73+rx+ry;
   const height=h*(.65+grain(id)*.39)*(1-.19*abs(side));
   const wave=sin(2.31*t+id*.13),tilt=wave*.095+gust+near*.53;
   const m=height>56?2:1,reach=hypot(height,r*side)/m;
   let px=x+side*roots,py=y;
   for(let j=0;j<m;j++){
    const theta=Math.atan2(side*r,height)+tilt*(.8+.4*j)+j*.18*sin(t+id);
    const tile=groups[6+(rx+i+j)%6];
    const w=clamp(.26+reach/89+.08*cos(id+t))*1.12;
    if(tile){
     c.save();c.translate(px,py);c.rotate(-sign*theta);c.scale(w,sign*reach/41);
     c.drawImage(tile,-45,-10,90,78);c.restore()
    }
    px+=sin(theta)*reach;py+=sign*cos(theta)*reach
   }
   if(bloomType)bloom(px,py,10+5*grain(id+11),style==='pink',side*.63+tilt);
   if(s.wet>.28&&i===1){
    const drop=(t*.94+grain(id))%1;
    oval(px+s.wind*.026*drop,py+37*drop**3,1.05,1.4+drop,'#f2faff95')
   }
  }
 }
 // Bowed split bamboo and paper. The ridge is closer to the camera than
 // the tips of the cross spar. Sail edges flex between all four corners.
 function paper(s,x,y,size,turn,phase,blue){
  const t=s.clock,wind=s.wind/250;
  const bank=.6*sin(phase*1.08)+.2*wind;
  const billow=1.4*sin(phase*5)+wind*2;
  const dye=blue?['#0d384b','#247a90','#8bdacd']:['#8d1817','#ce381b','#ff8d32'];
  const top=[0,-28],base=[-.84,31],axis=[4.2*sin(bank),-.83];
  c.save();c.translate(x,y);c.rotate(turn);c.scale(size,size);
  for(const f of [-1,1]){
   const corner=[f*(24+f*bank*4)*cos(bank),-3+billow*f];
   const bow=[corner[0]*.52,-7+billow*.61];
   const middle=[corner[0]*.52+base[0]*.5,mix(corner[1],base[1],.48)];
   const light=c.createLinearGradient(0,5,...corner);
   light.addColorStop(0,dye[f<0?2:1]);light.addColorStop(.72,dye[f<0?1:0]);light.addColorStop(1,dye[1]);
   path([axis,top,corner,middle,base],light,'#611f16',.8);
   path([axis,top,corner],f<0?'#ffbf38':'#fe8d23','#7b3428',.6);
   path([axis,bow,corner,[corner[0]*.69,corner[1]*.4+1]],'#ffeac1ad');
   path([[corner[0]*.3,13],middle,base],f<0?'#eea531':'#cc510b');
   line([axis,bow,corner],'#48231a',1.5);line([axis,bow,corner],'#fcd372',.7);
   for(let j=1;j<5;j++)line([axis,[mix(top[0],corner[0],j/5),mix(top[1],corner[1],j/5)]],'#ffedb63b',.5)
  }
  line([top,axis,base],'#592913',1.8);line([top,axis,base],'#ffcf85',.78);
  oval(...axis,1.5,1.7,'#fbefd0');
  let u=base[0],v=base[1];
  for(let i=0;i<9;i++){
   const wave=phase+2.51*t-i*.7,angle=turn+wind*.62+sin(wave)*.7;
   const dx=sin(angle)*5,dy=cos(angle)*5;
   line([[u,v],[u+dx,v+dy]],'#763e23',1.23);
   if(i%3===0){
    const w=4.5*cos(wave);
    path([[u-w,v-2],[u+w,v+2],[u+w,v-2],[u-w,v+2]],dye[2],'#83331e',.5)
   }
   u+=dx;v+=dy
  }
  c.restore()
 }
 function kite(s,a={},hand=[14,-50]){
  const t=s.clock,blue=a.id===14,q=t*1.6+(a.id||0);
  const wind=(a.face||1)*s.wind/240;
  const x=143+wind*66+42*cos(q*.6);
  const y=-224+26*sin(q)-.09*abs(s.wind)+14*sin(t*.71);
  const taut=clamp(.62+abs(wind)*.37+.13*sin(q));
  const thread=[];
  for(let i=0;i<=16;i++){
   const u=i/16,sag=4*u*(1-u);
   thread.push([mix(hand[0],x,u)+sag*wind*10,mix(hand[1],y,u)+sag*(37*(1-taut)+4*sin(q-u*3))])
  }
  line(thread,'#40221fb0',1.85);line(thread,'#fff0c7e0',.9);
  c.save();c.translate(...hand);c.rotate(.38);
  for(const j of [-7,7])oval(j,0,2,6,'#a65821','#492313',.78);
  line([[-6,0],[6,0]],'#c48142',6);line([[-6,-1],[6,-1]],'#ffdc94',1.7);c.restore();
  paper(s,x,y,1,.22+sin(q)*.21+wind*.17,q,blue)
 }
 function plants(s,g){
  bounds(g);light(s);
  c.save();c.lineJoin=c.lineCap='round';
  const t=s.clock;
  if(s.light>.24&&s.wet<.56&&!g?.arena&&!g?.trial&&!g?.practice){
   c.save();c.globalAlpha*=.8*clamp((s.light-.24)*2.2)*clamp((.56-s.wet)*3);
   paper(s,931+104*sin(t*.18)+s.wind*.25,335+35*cos(t*.43),.49,.27*sin(t*.97),t*1.19,false);
   c.restore()
  }
  for(const b of branches)trunk(s,g,b);
  for(const b of planting)planter(s,g,b);
  c.restore()
 }
 function leaves(g){
  const s=g.street,t=s.clock;
  bounds(g);light(s);c.save();const alpha=c.globalAlpha;
  for(const a of s.leaves){
   const u=a.spin,z=.71+grain(u)*.58;
   const phase=a.ground?1.2+s.wind*.00032:t*4.68+u;
   const pitch=a.ground?.18*sin(u)+PI*(u>PI):u+t*1.87+.55*sin(phase);
   c.globalAlpha=alpha*clamp(min(a.age*4,(a.life-a.age)*3));
   if(a.ground)oval(a.x+cos(pitch)*6,a.y+1,8*z,1.7,'#24151e80');
   leaf(a.x,a.y,16*z,pitch,phase,u<1.7?1:u<3?2:u<4.5?4:5)
  }
  c.restore()
 }
 return {plants,leaves,kite}
}
window.makeGarden=makeGarden
})();
