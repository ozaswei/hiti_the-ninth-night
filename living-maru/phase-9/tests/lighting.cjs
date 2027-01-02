// Run in the same offline page as phase9.cjs, with simulation time frozen.
// These checks inspect rendered pixels as well as the authored cutouts.
module.exports=function lightingChecks(){
 const check=(value,message)=>{if(!value)throw Error(message)};
 const h=heavens,scale=canvas.width/1280*zoom;
 const sky=[[403,272],[510,288],[530,300],[580,307],[580,312],[600,303],
  [1424,81],[1722,104],[1882,179],[2400,130],[1810,-28],[1460,-38],[2552,-38]];
 const solid=[[380,220],[492,310],[550,330],[750,300],[660,228],
  [990,155],[1363,201],[1584,83],[1306,77],[1419,41]];
 const mask=h.mask.getContext('2d').getImageData(0,0,h.mask.width,h.mask.height).data;
 const at=(x,y)=>mask[3+4*(Math.round((x-WEST)*h.scale)+h.mask.width*Math.round((y-high)*h.scale))];
 for(const p of sky)check(at(...p)>=245,'Daylight gap at '+p);
 for(const p of solid)check(at(...p)<=15,'Sky painted across solid surface at '+p);
 // Inspect a clear sky in isolation so stars, character lanterns and the
 // moving kite never count as residual daylight. Restore them for scene tests.
 reset();selectWeather('moon');
 for(let i=0;i<180;i++)fixed(1/120);
 const stars=h.stars,read=mistSheet(canvas.width,canvas.height,true),values=sky.map(()=>[]);
 let samples=0,views=0,peak=0;
 try{
  h.stars=[];h.frameKey=null;
  for(const x of [WEST,-676,-447,-169,0,216,520,851,1194,camEnd]){
   for(const [pan,speed] of [[0,90],[0,0],[150,90],[366,90]]){
    cam=x;hero.x=cam+W/2;liftView=pan;hero.vx=speed;
    c.setTransform(scale,0,0,scale,-cam*scale,(pan+padY)*scale);
    drawPlate(scale,pan);Landmarks.view();dusk();nightSky();views++;
    read.drawImage(canvas,0,0);
    const data=read.getImageData(0,0,canvas.width,canvas.height).data;
    function green(wx,wy){
     const u=Math.round((wx-cam)*scale),v=Math.round((wy+pan+padY)*scale);
     if(u<5||u>=canvas.width-5||v<5||v>=canvas.height-5)return null;
     let total=0;
     for(let j=v-2;j<=v+2;j++)for(let i=u-2;i<=u+2;i++)total+=data[4*(j*canvas.width+i)+1];
     return total/25
    }
    sky.forEach(([wx,wy],i)=>{const g=green(wx,wy);if(g!==null)values[i].push(g)});
    for(let wx=Math.ceil(cam/10)*10;wx<cam+W;wx+=10)for(let wy=-479;wy<324;wy+=9){
     if(Math.hypot(wx+337,wy+18)<44||at(wx,wy)<254||
        at(wx-3,wy-3)<252||at(wx-3,wy+3)<252||at(wx+3,wy-3)<252||at(wx+3,wy+3)<252)continue;
     const g=green(wx,wy);if(g===null)continue;
     samples++;peak=Math.max(peak,g);
     if(g>42)throw Error('Bright night patch at '+[wx,wy,g])
    }
   }
  }
 }finally{h.stars=stars;h.frameKey=null}
 check(samples>140000,'Insufficient sky coverage');
 for(const series of values)check(series.length>1&&Math.max(...series)<36&&Math.max(...series)-Math.min(...series)<5,'Sky shifts while panning '+series);
 // The hiti stone course has to meet the tree base through this entire strip.
 const joint=basinArtwork().getContext('2d').getImageData(1020,622,625,86).data;
 for(let i=3;i<joint.length;i+=4)if(joint[i]!==255)throw Error('Transparent hiti joint at '+((i-3)/4));
 reset();selectWeather('sun');fixed(1/120);cam=52;hero.x=749;hero.vx=0;liftView=0;
 const tones={},interior=[];
 for(const sky of Object.keys(weatherViews)){
  selectWeather(sky);
  for(const [a,b,hidden] of [[0,0,false],[.34,0,false],[1,.79,false],[1,1,false],[1,1,true],[0,0,false],[1,1,true]]){
   for(const s of stalls){
    s.panels=[a,b];s.door=(a+b)/2;s.latched=b===1;s.a.hidden=hidden;
    for(const item of s.stock)item.where='stored'
   }
   draw();
   check(layers.filter(l=>l.label==='timber shutters').length===(!a||hidden?0:2),'Incorrect shutter depth '+sky);
   for(const s of stalls){
    const k=s.shutterCanvas;
    if(!a){check(!k,'Shutter persisted after opening');continue}
    check(k&&k.canvas.width===2*s.w,'Shutter width '+s.id);
    if(!hidden)continue;
    for(const fx of [.09,.3,.58,.86])for(const fy of [.11,.42,.68,.93]){
     const px=Math.floor(fx*k.canvas.width),py=Math.floor(fy*k.canvas.height);
     check(k.getImageData(px,py,1,1).data[3]>246,'Missing panel '+[s.id,sky,fx,fy])
    }
   }
  }
  read.drawImage(canvas,0,0);
  tones[sky]=stalls.map(s=>{
   const x=Math.round((s.left+.36*s.w-cam)*scale),y=Math.round((s.top+.56*(s.bottom-s.top)+padY)*scale);
   const d=read.getImageData(x-6,y-6,13,13).data;
   let level=0;for(let i=0;i<d.length;i+=4)level+=.22*d[i]+.68*d[i+1]+.1*d[i+2];
   return level/169
  });
  const l=StreetLight.sample(520,G,80),r=StreetLight.sample(675,495,80);
  check([l.red,l.green,l.blue,l.gain,l.heat].every(Number.isFinite),'Bad lighting '+sky);
  check(r.gain<l.gain,'No canopy shade '+sky);
  interior.push(l.gain)
 }
 for(let i=0;i<2;i++){
  check(tones.moon[i]<tones.sun[i]*.76,'Shutter ignores night '+JSON.stringify(tones));
  check(Math.abs(tones.heavy[i]-tones.sun[i])>2,'Shutter ignores cloud '+i)
 }
 check(Math.max(...interior)>2*Math.min(...interior),'Missing change of exposure');
 check(Motion.get('Nayan').streetMaterial===StreetLight.material,'Player lighting');
 for(const id of ['dog','cat','Sujan','Rupa'])check(Motion.get(id).streetMaterial===StreetLight.material,'Lighting '+id);
 const gray=()=>new Uint8ClampedArray([120,120,120,255,255,255,255,0]);
 const a=gray(),b=gray();StreetLight.raster(a,2,1,0,0,1,40,G,50,Motion.get('Nayan'));
 StreetLight.emit(40,G-40,65,.9);StreetLight.raster(b,2,1,0,0,1,40,G,50,Motion.get('Nayan'));
 check(b[0]>a[0]+6&&b[0]-a[0]>b[2]-a[2]&&b[7]===0,'Lantern warmth or coverage');
 reset();draw();
 return {views,samples,peak,stonePixels:joint.length/4,shutterWeather:Object.keys(tones).length}
};
