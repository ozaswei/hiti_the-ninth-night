// Separate the contribution from the lane and verify occlusion, lighting of
// passersby, and the two local light pools as the camera moves.
module.exports=function galliChecks(){
   if(!StreetLight.galli)throw Error('Scope');
   const assert=(v,why)=>{if(!v)throw Error(why)};
   const s=canvas.width/1280*zoom,read=mistSheet(canvas.width,canvas.height,true);
   const vals={}; reset(); const orig=StreetLight.galli;
   try{
   const px=(x,y,w,h)=>{
     let sx=Math.round((x-cam)*s),sy=Math.round((y+padY+Math.round(liftView))*s),z=read.getImageData(sx,sy,w,h).data,R=0,G=0,B=0;
     for(let k=0;k<z.length;k+=4){R+=z[k];G+=z[k+1];B+=z[k+2]};
     return [R,G,B,.22*R+.68*G+.10*B].map(a=>+(a/w/h).toFixed(2))
   };
   function shots(q){
    StreetLight.galli=q?orig:()=>{};draw();read.drawImage(canvas,0,0);
    return {gap:px(1412,265,14,49),lamp:px(1435,382,4,4),step:px(1419,444,18,14),wall:px(1442,378,9,21),outside:px(1375,305,8,28),npc:StreetLight.sample(1426,438,62,.7)}
   }
   let diff=[];
   for(let weather of Object.keys(weatherViews)){
    selectWeather(weather);cam=650;hero.x=1372;hero.vx=0;liftView=0;
    for(let person of people)person.hidden=true;
    const a=shots(false),b=shots(true); vals[weather]={gap:[a.gap[3],b.gap[3]],lamp:b.lamp,step:b.step,passer:[b.npc.heat,b.npc.gain]};
    assert(JSON.stringify(a.outside)===JSON.stringify(b.outside),'unwanted shade '+weather);
    assert(a.gap[3]>b.gap[3],'distant lane '+weather);
    if(weather==='moon'){
     assert(b.gap[3]<a.gap[3]*.70,'night dimming');
     assert(b.step[0]>a.step[0]+10&&b.wall[0]>a.wall[0]+10,'warm bounce missing');
     assert(b.npc.heat>a.npc.heat+.05,'resident lamp');
     assert(b.lamp[0]>120,'night lamp core');
    }
    if(weather==='sun'){
     assert(b.step[0]<=a.step[0]+1&&b.wall[0]<=a.wall[0]+1,'daylight leak');
     assert(b.npc.heat===a.npc.heat,'resident daytime source')
    }
   }
   selectWeather('moon');
   for(let dx of [260,433,665,981,1260])for(let pan of [0,90,151]){
    cam=dx;liftView=pan;hero.vx=25;
    let a=shots(true);
    assert(a.gap[3]<28,'daylight panning '+JSON.stringify({dx,pan,a}));
    assert(a.lamp[0]>100,'lantern panning');
    diff.push(a.gap[3]);
   }
   cam=650;liftView=0;
   for(let y of [0,.5,1])for(let rate of [0,.1,.31,.5,.8,1]){
    night=rate;rain.cover=y;rain.wet=y;
    let a=shots(false),b=shots(true);
    assert(b.gap[3]<a.gap[3],'weather transition');
    assert(Number.isFinite(b.npc.gain+b.npc.heat),'transition lighting')
   }
   return {cameraViews:diff.length,weather:Object.keys(vals).length,transitions:18,night:vals.moon.gap}
   }finally{StreetLight.galli=orig;reset()}
}
