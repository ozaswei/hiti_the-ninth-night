// This clock advances in simulation time, independent of visibility and refresh rate.
const StreetLife=(()=>{
 const rooms=[],bikes=[];
 const storm={};
 let wasNight=false,evening=0;
 // The four coordinates describe the glass/opening, not the outer frame.
 // An explicit fifth value is the only way to give a bay hinges.
 function room(...panes){
  const id=rooms.length;
  const windows=panes.map(([x,y,w,h,paired=false],index)=>({x,y,w,h,paired,id,index}));
  rooms.push({windows,light:0,visits:[],bay:windows.find(p=>p.paired)})
 }
 room([-1004,80,39,42,true]);
 room([-1058,215,34,37],[-1007,215,34,37],[-950,215,35,37]);
 room([-1009,373,33,37]);
 for(const side of [-1,1]){
  room([160+side*90,150,43,36,true]);
  room([160+side*48,260,22,36],[160+side*92,260,24,36],[160+side*132,260,24,36]);
 }
 room([941,192,25,27],[988,190,27,29],[1037,192,25,27]);
 room([974,284,24,32],[1016,284,24,32]);
 room([1201,87,29,33],[1259,85,41,36,true],[1319,87,29,33]);
 room([1201,182,29,34],[1259,180,42,36],[1320,182,30,34]);
 room([1560,116,39,36,true]);
 room([1540,220,23,34],[1578,219,22,35],[1616,220,23,34]);
 room([2693,80,38,41,true]);
 room([2639,215,34,36],[2693,215,34,36],[2749,215,34,36]);
 room([2696,373,34,37]);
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
 function step(dt){
  const dark=clockFraction>=.6;
  if(dark&&(!wasNight||evening>=128&&clockFraction===1))schedule();
  wasNight=dark;if(dark)evening+=dt;
  for(const r of rooms){
   const occupied=dark&&r.visits.some(([a,b])=>evening>=a&&evening<b);
   r.light=clamp(r.light+(occupied?2.8:-2.15)*dt,0,1);
   if(!r.bay)continue;
   if(r.visit>=0){
    r.visit+=dt;
    if(r.visit>=14.6){r.visit=-1;r.wait=range(61,174)}
   }else if((r.wait-=dt)<=0){
    if(rain.alert||dark&&!occupied||rooms.some(o=>o.visit>=0&&o.visit<5)){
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
 function air(){
  const sunset=sceneWeather==='wind'?1:!sceneWeather&&timeGoal===1?sin(pi*clockFraction)**3:0;
  const mist=sceneWeather==='mist'?1:!sceneWeather&&!timeGoal?sin(pi*clockFraction)**3:0;
  if(Math.max(mist,sunset)<.02)return;
  c.save();
  if(sunset){
   const sky=c.createLinearGradient(0,-415,0,659);
   sky.addColorStop(0,'#9d517e');sky.addColorStop(.51,'#ff9053');sky.addColorStop(1,'#ee592500');
   c.globalAlpha=.32*sunset;c.globalCompositeOperation='screen';c.fillStyle=sky;c.fillRect(cam,-670,W,1480)
  }
  if(mist){
   c.globalAlpha=mist*.22;c.fillStyle='#d9e9f3';c.fillRect(cam,-670,W,1480);
   for(let i=0;i<11;i++){
    const bank=skyWind.bank[i%4].moon;
    c.globalAlpha=mist*.35;c.drawImage(bank,cam-691+(571*i+skyWind.elapsed*(13+i))%(W+778),-134+48*i,850,312)
   }
  }
  c.restore()
 }
 function lightning(){
  if(!storm.flash)return;
  const e=.41-storm.flash,f=(1-Math.exp(-e*65))*Math.exp(-e*9)*smooth(storm.flash/.12);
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
 function oval(x,y,w,h,col){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fillStyle=col;c.fill()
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
  const scale=.77+.23*lean,skin='#df9967';
  c.save();c.globalAlpha*=appear*(.57+.43*lean);
  c.lineCap='round';
  c.save();c.translate(x,y);c.scale(scale,scale);
  const shirt=c.createLinearGradient(-.29,.36,.24,.5);
  shirt.addColorStop(0,'#6a1422');shirt.addColorStop(.55,'#cd2836');shirt.addColorStop(1,'#73162c');
  oval(0,.55,.307,.385,shirt);stroke(-.18,.592,.196,.253,.058,'#fee3b5');
  stroke(0,.12,0,.199,.14,'#b2623f');oval(0,.209,.125,.023,'#e7a749');
  oval(-.05*look,-.154,.132,.114,'#1e111c');oval(0,-.025,.169,.195,'#231320');
  oval(.025*look,.027,.144,.163,skin);
  oval(-.04*look,-.1,.153,.068,'#201420');
  oval(-.155,-.092,.027,.029,'#e7a73c');
  for(const s of [-1,1]){
   const xx=.062*s+.077*look;
   oval(xx,.02,.036,.016,'#fff2d2');oval(xx+look*.012,.02,.019,.019,'#1e0f19');
   stroke(xx-.034,-.019,xx+.028,-.027,.015,'#441a11');
   oval(s*.142,.128,.019,.029,'#ffcb53')
  }
  oval(.078*look,-.042,.016,.017,'#9b1114');
  oval(.075*look,.112,.046,.016,'#9b2433');c.restore();
  for(let i=0;i<2;i++){
   const sign=i?1:-1,arm=s(3.43-i*.14,4.54-i*.16)*(1-s(10.06+i*.16,11.09+i*.18));
   const angle=leaves[i]*pi/180,a=sign*(.5-handleX*cos(angle));
   const hx=lerp(a,sign*.133,arm),hy=lerp(handleY+hingeDepth*handleX*sin(angle),.776+.199*lean,arm);
   const ex=sign*(.28+.08*arm);
   stroke(x+sign*.19,y+.226,ex,hy+.04,.145,'#a12330');
   stroke(ex,hy+.04,hx,hy,.086,skin);oval(hx+sign*.044,hy,.03,.057,'#ffc750');
   oval(hx,hy,.056,.04,skin);
   for(let f=0;f<4;f++)stroke(hx+.022*(f-1.5),hy,hx+.022*(f-1.5)-sign*.012,hy+.054,.014,'#f7c08a')
  }
  c.restore()
 }
 // Draw the carved pattern in two passes, even when several houses are visible.
 const cutwork=new Map();
 function wood(side,angle,paired,bright){
  c.save();
  const a=angle*pi/180;
  if(paired){
   // Y remains vertical. The width decreases with the cosine of rotation
   // around the jamb, never about the centre of the opening.
   c.translate(side*.5,0);c.transform(-side*cos(a),hingeDepth*sin(a),0,1,0,0);
  }else c.translate(-.5,0);
  const width=paired?.5:1;
  c.beginPath();c.rect(0,-.12,width,1.16);c.clip();
  const edge=bright?'#75412c':'#3d211b';
  if(!cutwork.has(width)){
   const bars=new Path2D();
   for(const f of [-1,1])for(let j=-5;j<11;j++){
    const y=j*.213;
    bars.moveTo(0,y);bars.lineTo(width,y+f*width)
   }
   cutwork.set(width,bars)
  }
  const bars=cutwork.get(width);
  c.strokeStyle='#251515';c.lineWidth=.043;c.stroke(bars);
  c.save();c.translate(0,-.012);c.strokeStyle=edge;c.lineWidth=.013;c.stroke(bars);c.restore();
  if(paired){
   c.fillStyle=edge;c.fillRect(width-.085,-.1,.085,1.1);c.fillRect(0,.82,width,.18);
   stroke(width-.084,0,width-.084,1,.015,'#c48145');
   stroke(0,.83,width,.83,.02,'#c58445');
   for(let h of [.28,handleY])oval(handleX,h,.023,.021,'#ffc772')
  }
  c.restore()
 }
 function windows(){
  for(const r of rooms)for(const p of r.windows){
   const {x,y,w,h,paired}=p;
   if(x<cam-65||x>cam+W+65||y+liftView>750)continue;
   const glow=smooth(r.light)*night;
   const open=paired&&r.visit>=0;
   const lattice=y>=180&&y<282&&x<2000;
   if(!night&&!paired&&!lattice)continue;
   const lum=(1-night)*(.94-.48*rain.cover)+glow;
   // A closed pane needs repainting only when its light or silhouette changes.
   // Clip the woodwork into a small local texture, never into the whole street.
   const pass=sin(1.17*evening+r.windows[0].x)*1.6;
   const passing=lattice&&glow>.2&&Math.abs(pass)<.7&&cos(evening*.39+r.windows[0].x)>.82;
   const tile=p.art??=mistSheet(96,96);
   const key=open||passing?null:Math.round(lum*255);
   if(key===null||tile.light!==key){
    const main=c;c=tile;
    try{
     pane(r,open,paired,lattice,lum,passing,pass);
     tile.light=key
    }finally{c=main}
   }
   c.drawImage(tile.canvas,x-.5*w,y,w,h);
   if(glow>.01){
    c.save();c.globalCompositeOperation='screen';halo(x,y+h*.53,1.06*w,.235*glow,'#ff9834');c.restore()
   }
  }
 }
 function pane(r,open,paired,lattice,lum,passing,pass){
  c.save();c.clearRect(0,0,96,96);c.setTransform(96,0,0,96,48,0);arch();c.clip();
  const gradient=c.createRadialGradient(.08,.64,.04,0,.55,.78);
  gradient.addColorStop(0,'#ffd478');gradient.addColorStop(.62,'#d77529');gradient.addColorStop(1,'#63311e');
  c.fillStyle='#0f0d18';c.fillRect(-.5,0,1,1);const shadow=open?smooth((r.visit-.3)/2.5)*(1-smooth((r.visit-11.6)/2.8)):0;
  c.globalAlpha=lum*(paired?.78-.46*shadow:.92);
  c.fillStyle=gradient;c.fillRect(-.5,0,1,1);c.globalAlpha=.98;
  if(paired){
   const leaves=angles(r.visit);
   if(open)resident(r,leaves);
   wood(-1,leaves[0],true,lum>.42);wood(1,leaves[1],true,lum>.42)
  }else if(lattice){
   if(passing){
    oval(pass,.4,.19,.21,'#6e3723');oval(pass,.98,.33,.43,'#64331f')
   }
   wood(1,0,false,lum>.42)
  }else{
   for(const k of [-.24,0,.24])stroke(k,0,k,1,.048,'#431f1c')
  }
  c.restore();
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
 return {rooms,bikes,air,storm,step,reset,windows,angles,glints,lightning,ride}
})();
