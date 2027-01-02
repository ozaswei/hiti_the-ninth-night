// Kasthamandap. Details are in the source plate's coordinates, so the steps,
// roof and inner timber recess share the same valley projection.
const Court=(()=>{
 function fittings(g,texture){
  g.save();
  // Recessed doors between the original carved columns.
  for(let [x,w] of [[614,22],[647,23],[681,26],[715,25],[749,14]]){
   g.save();g.beginPath();g.moveTo(x,672);g.lineTo(x,630);
   g.quadraticCurveTo(x+w*.5,620,x+w,630);g.lineTo(x+w,672);g.clip();
   g.drawImage(texture,289,639,56,105,x,624,w,48);
   const shade=g.createLinearGradient(0,624,0,672);
   shade.addColorStop(0,'#130f1bf5');shade.addColorStop(.5,'#180f1982');shade.addColorStop(1,'#29131453');
   g.fillStyle=shade;g.fillRect(x,624,w,48);g.restore()
  }
  // Cut-stone guardian pairs flanking the raised central stair.
  for(let s of [-1,1]){
   g.save();g.translate(692+s*55,688);g.scale(-s,1);
   function stone(x,y,rx,ry,bias=0){
    const shade=g.createLinearGradient(x-rx*s,y-ry,x+s*rx,y+ry);
    shade.addColorStop(0,'#fff0c6');shade.addColorStop(.42,'#d5bf9d');shade.addColorStop(1,'#604d4b');
    g.fillStyle=shade;g.strokeStyle='#3c2930';g.lineWidth=.58;
    g.beginPath();g.ellipse(x,y,rx,ry,bias,0,Math.PI*2);g.fill();g.stroke()
   }
   g.fillStyle='#3621259e';g.fillRect(-10,-1,22,3);
   g.fillStyle='#b39175';g.fillRect(-9,-5,19,5);
   g.fillStyle='#f9deaa';g.fillRect(-10,-5,20,1.6);
   stone(-.5,-14,5.5,11,.28);stone(-4,-10,5,5);
   stone(4,-12,2.2,7,-.07);stone(.6,-11,1.8,6,-.12);
   stone(1,-21,6.2,6.1);stone(.8,-25.4,2.2,2.3);
   stone(3,-22,4.1,4.7);stone(5,-20.7,3.6,2.3);
   stone(5,-6,2.9,1.65);stone(1,-6,2.5,1.66);
   g.fillStyle='#442c25';g.fillRect(5,-23.7,1.1,1.6);g.fillRect(7,-21,1.1,.8);
   g.restore()
  }
  g.restore()
 }
 // Keep the 3-D rig and merge adjacent points only within the same
 // dominant bone. Each surviving face retains its original material. This mesh never supplies a close-up or a street character.
 function distant(m){
  const slots=new Map(),v=[],map=[],idx=[],uv=[],mat=[],groups=new Set();
  for(let j=0,k=0;j<m.p.length;j+=3,k+=5){
   const key=[m.w[k],Math.round(m.p[j]*31),Math.round(m.p[j+1]*31),Math.round(m.p[j+2]*31)].join('/');
   let p=slots.get(key);
   if(!p){p={i:v.length,j,k};slots.set(key,p);v.push(p)}
   map.push(p.i)
  }
  for(let j=0,k=0;j<m.i.length;j+=3,k+=4){
   const a=map[m.i[j]],b=map[m.i[j+1]],d=map[m.i[j+2]];
   if(a===b||a===d||b===d)continue;
   const key=[a,b,d].sort((a,b)=>a-b).join(',');
   if(groups.has(key))continue;
   groups.add(key);idx.push(a,b,d);
   for(let n=0;n<6;n++)uv.push(m.t[2*j+n]);
   for(let n=0;n<4;n++)mat.push(m.m[k+n])
  }
  const copy=(array,k,n)=>{const data=new array.constructor(n*v.length);
   for(const pt of v)for(let d=0;d<n;d++)data[n*pt.i+d]=array[pt[k]+d];
   return data
  };
  Object.assign(m,{p:copy(m.p,'j',3),n:copy(m.n,'j',3),w:copy(m.w,'k',5),
   i:new Uint16Array(idx),m:new Uint8Array(mat),t:new Int16Array(uv),
   v:new Float32Array(v.length*4),cap:null,bindHat:null,distant:true,prototypeId:'court-'+m.prototypeId})
 }
 const atlas=new Map(),people=[];
 // Each person owns a lane or a conversation spot. Walkers enter behind
 // either building. The visitor turns on the paving before the bottom step.
 function reset(){
  people.length=0;
  for(const [model,x,y,dir,role] of [
   ['Bina',-564,512,1,'talk'],['Rupa',-543,512,-1,'talk'],
   ['Suraj',-203,514,1,'talk'],['Bina',-182,514,-1,'talk'],
   ['Sujan',-490,489,1,'walk'],['Rupa',-466,489,1,'walk'],
   ['Suraj',-265,531,-1,'walk'],['Bina',-372,500,1,'visit'],
   ['Rupa',-157,486,-1,'visit']]){
   people.push({model,x,y,dir,role,u:17+(y-480)*.165,start:x,phase:Math.abs(x*.43)%1,alpha:1,wait:0,age:role==='talk'?Math.abs(x*.49)%3:0})
  }
  people.sort((a,b)=>a.y-b.y)
 }
 function step(dt){
  const quiet=rain.alert||night>.48;
  for(const a of people){
   a.age+=dt;
   const active=!quiet||!rain.alert&&a.role==='walk'&&night<.87;
   a.alpha=clamp(a.alpha+(active?dt*.65:-dt*.46),0,1);
   if(!a.alpha||a.role==='talk')continue;
   if(a.wait>0){
    a.wait=Math.max(0,a.wait-dt);
    if(!a.wait)a.dir*=-1;
    continue
   }
   const speed=a.role==='visit'?21:24+(a.y-480)*.31;
   const dx=dt*speed;
   a.phase=(a.phase+dx/(a.u*Motion.stride(speed/a.u,true)))%1;
   a.x+=dx*a.dir;
   if(a.role==='visit'){
    const end=a.start<-320?-329:-291;
    if(Math.abs(a.x-end)<=dx||Math.abs(a.x-a.start)<=dx&&a.age>1){
     a.wait=3.6+2*Math.abs(Math.sin(a.age));a.age=0
    }
   }else if(a.x<-626||a.x>-86)a.x=a.dir>0?-626:-86
  }
 }
 // Keep the atlas neutral. A single reusable tile gives distant pedestrians
 // the same weather exposure as the street without multiplying cached poses.
 let airTile;
 function distanceColour(img,x,y){
  const {gain,red,green,blue}=StreetLight.sample(x,y,29);
  const shade=1-gain*.88,pen=airTile??=mistSheet(80,80);
  pen.globalCompositeOperation='copy';pen.drawImage(img,0,0);
  pen.globalCompositeOperation='source-atop';
  pen.fillStyle='rgba('+[red/shade,green/shade,blue/shade,shade].join(',')+')';
  pen.fillRect(0,0,80,80);
  return pen.canvas
 }
 function view(){
  if(cam>-92||liftView>303)return;
  c.save();c.beginPath();c.rect(-599,415,477,125);c.clip();
  const shift=15*sat((cam-WEST)/830)*.14;
  for(const a of people){
   const x=a.x+shift;
   if(x<cam-14||x>cam+W+14||!a.alpha)continue;
   const pose=a.role==='talk'?'talk':a.wait?'pause':'walk';
   const step=pose==='walk'?Math.floor(a.phase*18):Math.floor((a.age*2.4)%8);
   const key=a.model+pose+step;
   let img=atlas.get(key);
   if(!img){
    img=Motion.pedestrian(a.model,pose,step);atlas.set(key,img)
   }
   c.save();c.globalAlpha=a.alpha*(.94-night*.11-rain.cover*.08);
   shadow(x,a.y,.42*a.u,.064*a.u,.75);
   c.translate(x,a.y);c.scale(a.dir,1);
   c.drawImage(distanceColour(img,x,a.y),-a.u,-1.8*a.u,2*a.u,2*a.u);c.restore()
  }
  c.restore()
 }
 return {people,step,reset,view,distant,fittings}
})();
