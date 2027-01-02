// This clock advances in simulation time, independent of visibility and refresh rate.
const StreetLife=(()=>{
 const rooms=[],bikes=[];
 const storm={};
 let wasNight=false,evening=0;
 // The four coordinates describe the glass/opening, not the outer frame.
 // An explicit fifth value is the only way to give a bay hinges.
 function room(...panes){
  const id=rooms.length;
  const windows=panes.map(([x,y,w,h,paired=false,rounded=false],index)=>({x,y,w,h,paired,rounded,id,index}));
  rooms.push({windows,light:0,visits:[],bay:windows.find(p=>p.paired)})
 }
 // Coordinate origins are the upper corners of the source art crops. The
 // same transform places the opening, its two leaves and the light inside.
 const west=(u,v,w,h,...flags)=>[Landmarks.wx(u),Landmarks.wy(v),w*.876,h*.805,...flags];
 const house=(u,v,w,h,...flags)=>[Landmarks.east(679+u),v-52,w*.976,h,...flags];
 const right=(u,v,w,h,...flags)=>[Landmarks.east(2379+u),v-68,w*.976,h,...flags];
 room(west(161,254,35,48),west(237,261,37,45));
 room(west(157,384,34,44),west(217,388,31,41),west(270,391,24,40));
 room(west(165,506,42,38),west(238,508,37,38));
 room(west(1132,300,30,35),west(1193,297,31,39),west(1351,292,51,40,true,true));
 room(west(1192,415,39,39),west(1314,412,32,42,false,true),west(1352,411,31,43,false,true),west(1399,411,30,43,false,true));
 room(west(1121,521,15,36),west(1150,521,19,37),west(1193,521,31,38));
 room(house(122,245,25,26,false,true),house(168,242,30,28,false,true),house(222,245,25,26,false,true));
 room(house(154,335,25,33),house(198,335,23,32));
 room(house(388,137,31,35,false,true),house(448,135,40,37,true,true),house(509,137,30,35,false,true));
 room(house(388,237,30,31,false,true),house(448,232,42,36,true,true),house(510,237,30,31,false,true));
 room(house(758,175,19,30),house(787,175,19,30));
 room(house(735,279,21,29,false,true),house(773,278,23,30,true,true),house(813,279,21,29,false,true));
 room(house(818,470,32,34,true));
 room(right(216,149,35,38,true,true));
 room(right(157,294,36,30),right(215,294,36,30),right(275,294,36,30));
 room(right(134,449,37,37));
 const range=(lo,hi)=>lo+(hi-lo)*Math.random();
 function schedule(){
  evening=0;
  const shuffled=rooms.slice();
  for(let i=shuffled.length-1;i>0;i--){
   const j=Math.floor(range(0,i+1));
   [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]
  }
  // The evening transition starts at 60% of the clock, 18 s before full night.
  // A room can remain dark, including on consecutive nights.
  shuffled.forEach((r,i)=>{
   r.visits=[];
   if(i>=Math.round(.8*rooms.length))return;
   const start=1+i*3.1+range(0,2.5),end=start+range(15,45);
   r.visits.push([start,end]);
   if(end<79&&Math.random()<.64){
    const again=end+range(10,28);
    r.visits.push([again,Math.min(127,again+range(15,35))])
   }
  })
 }
 function reset(){
  wasNight=false;evening=0;
  rooms.forEach((r,i)=>{
   r.visits=[];r.light=0;r.visit=-1;
   r.wait=i===3?range(2,7):range(14,58)+i*1.8
  });
  bikes.length=0;
  for(let i=0;i<2;i++)bikes.push({key:'Cycle'+i,model:i?'Suraj':'Sujan',f:i?-1:1,
    x:i?max+164:WEST_EXIT,y:i?675:618,u:i?55:50,delay:i?21:2.2,rolling:false,
    crank:0,wheel:0,coast:0,age:0});
  Object.assign(storm,{x:.5,wait:range(3,8),flash:0,delay:0,pulses:0,thunders:0});
 }
 // A natural dusk has enough time to let the last visitor step back.
 // An instant preset change cancels the visit before its first night frame.
 const daylight=()=>clockFraction<.36&&sceneWeather!=='wind';
 function checkDaylight(){
  if(daylight())return;
  for(const r of rooms)if(r.visit>=0){r.visit=-1;r.wait=range(18,74)}
 }
 function step(dt){
  checkDaylight();
  const dark=clockFraction>=.6;
  if(dark&&(!wasNight||evening>=128&&clockFraction===1))schedule();
  wasNight=dark;if(dark)evening+=dt;
  for(const r of rooms){
   const occupied=dark&&r.visits.some(([a,b])=>evening>=a&&evening<b);
   r.light=clamp(r.light+(occupied?2.8:-2.15)*dt,0,1);
   if(!r.bay||!daylight())continue;
   if(r.visit>=0){
    r.visit+=dt;
    if(r.visit>=14.6){r.visit=-1;r.wait=range(61,174)}
   }else if((r.wait-=dt)<=0){
    if(rain.alert||(!sceneWeather&&timeGoal&&clockFraction+14.6/45>=.36)||rooms.some(o=>o.visit>=0&&o.visit<5)){
     r.wait=range(6,22);
    }else r.visit=0;
   }
  }
  for(const a of bikes){
   if(!a.rolling){
    if(rain.alert||night>.35||(a.delay-=dt)>0)continue;
    a.rolling=true;a.age=0;a.x=a.f===1?WEST_EXIT:max+164
   }
   a.age+=dt;
   a.coast=1-smooth((cos(a.age*.77+.5)-.27)/.51);
   const distance=(177+16*sin(.71*a.age)-a.coast*14+(rain.alert?35:0))*dt;
   a.x+=a.f*distance;
   const delta=distance/(.346*a.u);
   a.wheel=(a.wheel+delta)%(2*pi);
   a.crank=(a.crank+(1-a.coast)*delta/(4*pi))%1;
   if(a.x>max+175||a.x<WEST_EXIT-18){a.rolling=false;a.delay=range(22,51)}
  }
  storm.flash=Math.max(0,storm.flash-dt);
  if(storm.delay>0&&(storm.delay-=dt)<=0){sound.event('thunder');storm.thunders++}
  if((!sceneWeather||sceneWeather==='storm')&&rain.alert&&rain.wet>.28&&(storm.wait-=dt)<=0){
   storm.flash=.41;storm.wait=range(10,24);storm.delay=range(1.35,4.3);
   storm.x=range(.12,.89);storm.pulses++
  }
 }
 function atmosphere(){
  const sunset=sceneWeather==='wind'?1:!sceneWeather&&timeGoal===1?sin(pi*clockFraction)**3:0;
  const mist=sceneWeather==='mist'?1:!sceneWeather&&!timeGoal?sin(pi*clockFraction)**3:0;
  return {mist,sunset}
 }
 function air(){
  const {mist,sunset}=atmosphere();
  if(Math.max(mist,sunset)<.02)return;
  c.save();
  if(sunset){
   const sky=c.createLinearGradient(0,-415,0,659);
   sky.addColorStop(0,'#805666');sky.addColorStop(.51,'#ff9053');sky.addColorStop(1,'#ee592500');
   c.globalAlpha=.25*sunset;c.globalCompositeOperation='screen';c.fillStyle=sky;c.fillRect(cam,-670,W,1480)
  }
  if(mist){
   // Soft dawn haze stays in world space, without opaque purple patches.
   const fog=c.createLinearGradient(0,-100,0,685);
   fog.addColorStop(0,'#c9dbea21');fog.addColorStop(.56,'#d9e4ee36');fog.addColorStop(1,'#eee4d613');
   c.globalAlpha=mist;c.fillStyle=fog;c.fillRect(cam-4,-670,W+8,1480);
  }
  c.restore()
 }
 function flashPower(){
  if(!storm.flash)return 0;
  const e=.41-storm.flash;
  return (1-Math.exp(-e*65))*Math.exp(-e*9)*smooth(storm.flash/.12)
 }
 function lightning(){
  const f=flashPower();if(!f)return;
  c.save();c.resetTransform();c.globalCompositeOperation='screen';
  const w=canvas.width,h=canvas.height;
  const a=c.createRadialGradient(w*storm.x,-.2*h,3,w*storm.x,-.2*h,1.29*w);
  a.addColorStop(0,'#e4f3ff');a.addColorStop(.7,'#79a6dd');a.addColorStop(1,'#353b6c');
  c.globalAlpha=f*.62;c.fillStyle=a;c.fillRect(0,0,w,h);
  c.restore();c.save();c.globalCompositeOperation='screen';
  c.fillStyle='#cfebff';c.globalAlpha=f*.32*rain.damp;
  for(const l of surfaces)if(cueRows.has(l.name))c.fillRect(l.l,l.y-2,l.r-l.l,3);
  for(const [x,y,r] of basins)c.fillRect(x-r*.71,y,r*1.42,1.7);
  c.fillRect(486,519,84,2);c.restore()
 }
 function glints(){
  for(const r of rooms)if(r.light>.01)for(const {x,y}of r.windows){
   if(y>155)poolGlint(x,549+(533-y)*.43,.19*r.light*night)
  }
 }
 // Angles in degrees, advancing with the two grips in the 14.6 s study.
 function angles(t){
  const phase=(a,b)=>smooth((t-a)/(b-a));
  return [85.8*phase(1.86,3.37)*(1-phase(11.14,12.67)),84.1*phase(1.62,3.21)*(1-phase(11.37,12.91))]
 }
 function arch(){
  c.beginPath();c.moveTo(-.5,1);c.lineTo(-.5,.28);c.quadraticCurveTo(-.48,.068,0,0);
  c.quadraticCurveTo(.48,.068,.5,.28);c.lineTo(.5,1);c.closePath()
 }
 function stroke(x,y,a,b,w,color){
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 const handleX=.452,handleY=.61,hingeDepth=.049;
 function resident(r,leaves){
  const sec=r.visit;
  const s=(a,b)=>smooth((sec-a)/(b-a));
  const appear=s(.18,1.55)*(1-s(13.05,14.46));
  if(appear<.002)return;
  const lean=s(3.71,5.18)*(1-s(9.69,10.90));
  const look=(s(2.61,3.65)-s(4.36,5.48))*.51-(s(5.1,6.12)-s(6.76,7.32))+
   s(6.91,7.84)-s(8.22,8.93)-.52*(s(9.15,9.67)-s(10,10.66));
  const x=(1-appear)*.64+.072*look,y=.392-.037*lean+.051*(s(8.23,8.82)-s(9.04,9.48))+.007*sin(sec*3.1);
  const {w,h,id}=r.bay;
  // Use the town's skeleton and clothing inside the reveal. Both hands follow
  // their own shutter edge before settling on the sill. The hips stay inside.
  const u=Math.min(58,1.55*h,1.55*w)*(.87+.13*lean);
  const palms=leaves.map((deg,i)=>{
   const side=i?1:-1,angle=deg*pi/180;
   const rest=s(3.43-i*.14,4.54-i*.16)*(1-s(10.06+i*.16,11.09+i*.18));
   return {x:side*w*lerp(.5-handleX*cos(angle),.19,rest),
    y:h*lerp(handleY+hingeDepth*handleX*sin(angle),.966,rest),
    angle:lerp(86,34,rest),depth:lerp(.28,.19,rest),grip:lerp(.65,.21,rest)}
  });
  c.save();c.scale(1/w,1/h);c.globalAlpha*=appear*(.78+.22*lean);
  Motion.neighbour(id%2?'Rupa':'Sujan',x*w,y*h,u,sec,look,lean,palms);
  c.restore()
 }
 // Keep the original lattice and highlights, including the grain of the
 // shutters. A closed, unlit daytime window contributes no extra pixels.
 function texture(p){
  if(!p.face){
   const g=mistSheet(96,96),scale=world.width/span;
   g.drawImage(world,(p.x-p.w/2-WEST)*scale,p.y-high,p.w*scale,p.h,0,0,96,96);
   p.face=g.canvas
  }
  return p.face
 }
 function drawLeaf(p,side,deg){
  const a=deg*pi/180;
  c.save();
  c.translate(side*.5,0);
  c.transform(cos(a),-side*hingeDepth*sin(a),0,1,0,0);
  c.drawImage(texture(p),side<0?0:48,0,48,96,side<0?0:-.5,0,.5,1);
  if(a>.05){
   const x=-side*.5;
   c.fillStyle='rgba(45,21,13,'+.5*sin(a)+')';c.fillRect(Math.min(x,0),0,.5,1);
   stroke(x,0,x,1,.021,'#553520')
  }
  c.restore()
 }
 function windows(){
  for(const r of rooms)for(const p of r.windows){
   const {x,y,w,h}=p;
   if(x<cam-65||x>cam+W+65||y+liftView>750)continue;
   const light=smooth(r.light),glow=light*night;
   const open=p.paired&&daylight()&&r.visit>1.62&&r.visit<12.91;
   if(night<.001&&!open)continue;
   c.save();c.translate(x,y);c.scale(w,h);
   if(p.rounded)arch();else{c.beginPath();c.rect(-.5,0,1,1)}
   c.clip();
   if(open){
    const leaves=angles(r.visit);
    const recess=c.createLinearGradient(0,0,0,1);
    recess.addColorStop(0,'#1c1215');recess.addColorStop(1,'#583021');
    c.fillStyle=recess;c.fillRect(-.5,0,1,1);
    resident(r,leaves);drawLeaf(p,-1,leaves[0]);drawLeaf(p,1,leaves[1])
   }else{
    c.globalAlpha=.52*night*(1-light);c.fillStyle='#100f1d';c.fillRect(-.5,0,1,1);
    if(glow>.001){
     c.globalAlpha=.93*glow;c.drawImage(texture(p),-.5,0,1,1);
     c.globalCompositeOperation='screen';c.globalAlpha=.21*glow;
     c.fillStyle='#f28318';c.fillRect(-.5,0,1,1)
    }
   }
   c.restore();
   if(glow>.01){
    c.save();c.globalCompositeOperation='screen';
    halo(x,y+.52*h,w*.95,.16*glow,'#ff9c37');c.restore()
   }
  }
 }
 function oval(x,y,w,h,col){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fillStyle=col;c.fill()
 }
 function cycle(a){
  const {x,y,u,f}=a;
  shadow(x,y,.96*u,.058*u,.56);
  flat(x-u*1.12,y-u*1.22,u*2.24,u*1.33,()=>{
   c.save();c.translate(x,y);c.scale(u*f,-u);c.lineCap='round';
   const enamel=a.f>0?'#163930':'#40272c';
   const rod=(x,y,a,b,d=.024,color=enamel)=>{
    stroke(x,y,a,b,d+.01,'#19161d');stroke(x,y,a,b,d,color);
    stroke(x,y+.005,a,b+.005,.006,'#b6a687')
   };
   for(const h of [-.454,.624]){
    for(let [rad,col,w] of [[.327,'#19161c',.046],[.304,'#c6b69c',.014]]){
     c.beginPath();c.arc(h,.346,rad,0,2*pi);c.lineWidth=w;c.strokeStyle=col;c.stroke()
    }
    for(let j=0;j<18;j++){
     const z=j*pi/9-a.wheel;stroke(h,.346,h+.304*cos(z),.346+.304*sin(z),.007,'#927b66')
    }
    oval(h,.346,.036,.036,'#3a2b25')
   }
   rod(-.454,.346,-.186,.798);rod(-.454,.346,0,.294);
   rod(-.186,.798,0,.294);rod(0,.294,.43,.735);rod(-.186,.767,.43,.74);
   rod(.624,.346,.402,.915);rod(.415,.87,.443,1.01,.021,'#887365');
   rod(.446,1.01,.366,1.08);rod(.32,1.08,.41,1.08,.027);
   rod(-.728,.741,-.21,.741,.025);rod(-.59,.741,-.454,.346,.014);
   oval(-.202,.806,.126,.041,'#43231e');oval(0,.294,.087,.087,'#48332c');
   for(const sign of [-1,1]){
    const p=sign*.166*sin(2*pi*a.crank),z=.294+sign*.166*cos(2*pi*a.crank);
    rod(0,.294,p,z,.018,'#dbaf76');rod(p-.056,z,p+.056,z,.018)
   }
   c.restore()
  });
  Motion.rider(a,x,y,u);
  mirrorObject(x,y-38,59,72,y,'#372531')
 }
 function ride(){for(const a of bikes)if(a.rolling)layer(a.y,a.x,66,a.key,()=>cycle(a))}
 return {rooms,bikes,air,atmosphere,flashPower,storm,step,checkDaylight,reset,windows,angles,glints,lightning,ride}
})();
