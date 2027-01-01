// Run with Node and Playwright for Chromium. Set CHROMIUM to use a local executable.
// Use --gpu to exercise the optional WebGL renderer or --portable for the offline build.
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function test(){
 const gpu=process.argv.includes('--gpu');
 const file=process.argv.includes('--portable')?'../../dist/HITI-Living-Maru-Phase9.html':'index.html';
 const url=pathToFileURL(resolve(__dirname,'..',file)).href+(gpu?'#gpu':'');
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:720}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
  await p.context().setOffline(true);
  await p.addInitScript(()=>{
   // Use simulation time, independent of the browser's frame rate.
   window.requestAnimationFrame=()=>1;
   let seed=98579;
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  });
  await p.goto(url);
  await p.waitForFunction(()=>document.getElementById('boot').hidden,null,{timeout:30000,polling:100});
  if(gpu)assert(await p.evaluate(()=>!!graphics),'WebGL initialization failed');
  await p.click('#how');
  await p.selectOption('#conditions','sun');
  await p.click('#back');
  const results=await p.evaluate(()=>{
   let checks=0;
   function ok(condition,msg){if(!condition)throw Error(msg);checks++}
   function ticks(n,fn=fixed){for(let i=0;i<n;i++)fn(1/120)}
   function putHero(x,on=null,f=1){
    clearInput();freeze=0;
    hero=Object.assign(spawn(),{x,y:on?.y??G,ledge:on,f});
    cam=clamp(x-W*.5,WEST,camEnd);
   }
   ok(sceneWeather==='sun','weather selection');
   ok(surfaces.length===30&&new Set(surfaces.map(s=>s.name)).size===30,'ledge list');
   for(const edge of surfaces){
    const {l,r,y,name}=edge;
    ok(WEST<=l&&l<r&&r<=camEnd+W&&y>0&&y<G,name+' bounds');
    for(const x of [Math.max(min,l+2),(l+r)/2,Math.min(max,r-2)]){
     putHero(x);
     Object.assign(hero,{y:y-1,ground:false,vy:170,grace:0});
     ticks(1);
     ok(hero.ground&&hero.ledge===edge&&hero.y===y,name+' landing at '+x);
     press('s');ticks(2);
     ok(!hero.ground&&hero.y>y,name+' drop');
    }
   }
   for(const wall of faces)ok(wall.top<wall.base&&Math.abs(wall.f)===1&&wall.x>=min&&wall.x<=max,'wall');
   for(const sign of [-1,1]){
    const key=sign===1?'d':'a';
    putHero(sign===1?min:max,null,sign);press(key);
    let error=0,distance=0;
    for(let i=0;i<2600;i++){
     const old=cam,x=hero.x;
     ticks(1);
     error=Math.max(error,Math.abs(cam-old));
     distance+=(hero.x-x)*sign;
    }
    ok(Math.abs(distance-(max-min))<.01&&hero.ground,'end to end '+distance);
    ok(error<9&&cam>=WEST&&cam<=camEnd,'camera jump '+error);
    for(const lip of [null,...surfaces.filter(s=>s.l<160&&s.r>160)]){
     putHero(160-58*sign,lip,sign);press(key);
     for(let i=0;i<130&&(hero.x-160)*sign<57;i++)ticks(1);
     ok((hero.x-160)*sign>55&&hero.ground&&hero.ledge===lip,'crossing '+lip?.name);
     putHero(160-58*sign,lip,sign);press(key);press('c');ticks(18);
     ok(Math.abs((hero.x-160)*sign-59.91)<.1&&hero.ledge===lip,'dash '+lip?.name);
    }
    putHero(160-sign*132,null,sign);press(key);ticks(48);press(' ');ticks(46);
    ok(hero.y<G-60&&!hero.ground,'jump');ticks(26);clearInput();ticks(154);
    ok(hero.ground&&(hero.x-160)*sign>0,'landing '+[sign,hero.x,hero.y,hero.vy]);
    const s=surfaces.find(l=>l.name==='copper awning');
    putHero(sign>0?s.l-12:s.r+12,null,sign);
    Object.assign(hero,{y:s.y+85,vy:180,ground:false});tryLip(hero,sign);
    ok(hero.climb?.goal===s,'auto grip');ticks(130);
    ok(hero.ground&&hero.ledge===s,'auto pull');
   }
   putHero(105);press('f');ticks(480);
   ok(hero.ledge?.name==='copper awning','ground climb');
   const geometry=()=>JSON.stringify([surfaces.map(({l,r,y})=>[l,r,y]),faces.map(({x,top,base})=>[x,top,base])]);
   const baseline=geometry();
   for(const key of Object.keys(weatherViews)){
    selectWeather(key);ticks(4);
    for(const x of [WEST,-340,500,camEnd]){
     cam=x;draw();
     ok(geometry()===baseline&&overflow===0,key+' geometry or layer overflow');
    }
   }
   reset();selectWeather('sun');ticks(18);
   const elder=errands.find(e=>e.role==='tree');
   ok(elder.sit===1&&elder.y===509&&elder.x===754,'Aju seat');
   const clock=performanceClock;
   ok(chorus.map(a=>a.model).join() === 'Sujan,Rupa,Bina,Suraj','festival order');
   clock.waiting=.01;ticks(3);
   ok(clock.playing,'offscreen start');cam=camEnd;ticks(240);draw();
   ok(Math.abs(clock.elapsed-2)<.02,'camera-independent dance');
   for(const sec of [2.88,3.36,6.72,7.20]){
    for(const d of [-.14,0,.14]){
     detail('dance');demoT=sec+d;draw();
     for(const [i,a] of chorus.entries()){
      const m=Motion.get(a.model,'Festival'+i);
      const l=m.j.LeftHand.O,r=m.j.RightHand.O;
      const gap=Math.hypot(...Array.from(l,(v,k)=>v-r[k]));
      ok(m.T.every(Number.isFinite),'dance rig');
      ok(d?gap>.18:gap>.062&&gap<.065,'hand spacing '+a.model+' at '+(sec+d)+' = '+gap);
     }
    }
   }
   detail('run');for(const sec of [0,.41,1.82,3.26,4.1]){demoT=sec;draw()}
   detail('');ticks(683);
   ok(!clock.playing&&clock.waiting>119&&clock.waiting<=240,'rest after 16 counts');
   ticks(Math.ceil(clock.waiting*120)+2,danceStep);ok(clock.playing,'second dance');
   selectWeather('heavy');ticks(850);
   ok(!clock.playing&&procession===8.8,'rain exit');
   selectWeather('sun');ticks(1100);
   ok(!clock.playing&&procession===0,'no catch-up burst');
   const {rooms,bikes,angles,storm}=StreetLife;
   ok(rooms.length===16&&rooms.filter(r=>r.bay).length===6,'window inventory');
   ok(angles(0).every(v=>!v)&&angles(14.6).every(v=>!v)&&angles(5).every(v=>v>82&&v<90),'hinges');
   ok(angles(2)[1]>angles(2)[0],'leading shutter');
   for(const r of rooms){r.visit=-1;r.wait=40}
   const home=rooms[3];home.wait=0;
   ticks(300);cam=WEST;draw();ticks(456);cam=camEnd;draw();
   ok(Math.abs(home.visit-6.3)<.02,'visit progressed off camera');
   cam=WEST;draw();ticks(1004);
   ok(home.visit===-1&&home.wait>60&&rooms.every(r=>r.bay||r.visit===-1),'closed seam and fixed lattices');
   reset();selectWeather('sun');ticks(360);
   const b=bikes[0],wheel=b.wheel,x=b.x;
   ticks(1);ok(b.rolling&&Math.abs((b.x-x)/(.346*b.u)-(b.wheel-wheel+2*pi)%(2*pi))<1e-6,'rolling contact');
   ticks(220);const crank=b.crank; ticks(20);
   ok(b.coast===1&&b.crank===crank&&b.x>x,'coasting');
   // Record what is actually drawn through a dropped lamp, the hand-off and recovery.
   reset();selectWeather('moon');startSpill();
   const spill=incident;
   const lampFrames=[];
   const drawLamp=lanternAt;
   lanternAt=(x,y,w,light,floor,angle)=>{
    if(spill===incident&&floor===spill.y)lampFrames.push([spill.stage,w,light]);
    drawLamp(x,y,w,light,floor,angle)
   };
   try{
    for(let j=0;j<180;j++){
     ticks(30);
     if(incident===spill&&j%2===0){
      cam=clamp(spill.owner.x-W/2,WEST,camEnd);draw()
     }
    }
   }finally{lanternAt=drawLamp}
   ok(spill.thanks&&spill.stage==='leave','lamp handed back');
   ok(lampFrames.length>4&&lampFrames.every(f=>f[1]===16),'handheld size');
   ok(lampFrames.some(([s,w,k])=>s==='wait'&&!k)&&lampFrames.some(([s,w,k])=>s==='give'&&k===1),'lamp extinguish and relight');
   cam=WEST;draw();
   const plan=()=>JSON.stringify(rooms.map(r=>r.visits));
   const first=plan();
   ok(rooms.filter(r=>r.visits.length).length===13,'occupancy');
   ok(rooms.some(r=>r.light===0)&&rooms.some(r=>r.light===1),'independent lights');
   ok(rooms.every(r=>r.visits.every(([a,b])=>b-a>=15&&b-a<=45)),'light durations');
   const bowls=hooks.flatMap(h=>h.bowls);
   ok(hooks.every(h=>h.lit)&&bowls.length===10&&bowls.every(b=>b.lit),'keeper routes');
   rain.wet=1;ticks(2,dt=>keepers.forEach(a=>attendOil(a,dt)));
   ok(bowls.every(b=>b.roof?b.lit:!b.lit&&b.smoke>=t-.03),'shelter and smoke');
   selectWeather('sun');ticks(150);ok(rooms.every(r=>!r.light),'lights off');
   selectWeather('moon');ticks(120);
   ok(first!==plan(),'different second night');
   ticks(124*120,StreetLife.step);
   const atDawn=plan();clockFraction=.99;
   ticks(6*120,StreetLife.step);
   ok(atDawn===plan()&&rooms.every(r=>!r.light),'no second schedule during dawn');
   selectWeather('storm');ticks(179);
   ok(storm.pulses===1&&storm.flash>0&&storm.delay>1&&storm.thunders===0,'flash before thunder');
   draw();ticks(560);ok(!storm.flash&&storm.thunders===1,'delayed thunder');
   selectWeather('');ticks(20);
   ok(!sceneWeather&&rain.mode===0,'auto weather');
   ok([hunt.dog,hunt.cat,play.clock,lifeAge].every(Number.isFinite)&&stalls.every(s=>s.a),'street simulation');
   return {checks,ledges:surfaces.length,weather:Object.keys(weatherViews).length,rooms:rooms.length};
  });
  if(gpu)assert(await p.evaluate(()=>!!graphics),'WebGL fell back during the run');
  for(const [width,height] of [[844,390],[412,915],[1920,1080]]){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{window.dispatchEvent(new Event('resize'));draw()});
   const rect=await p.locator('#square').boundingBox();
   assert(rect&&rect.width>0&&rect.height>0&&rect.width<width+2&&rect.height<height+2);
  }
  assert.deepEqual(errors,[]);
  console.log(file,gpu?'WebGL':'default',results);
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
