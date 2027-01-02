// Run with Node and Playwright for Chromium. Set CHROMIUM to use a local executable.
// Use --gpu to exercise the optional WebGL renderer or --portable for the offline build.
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');

async function test(){
 const gpu=process.argv.includes('--gpu');
 const file=process.argv.includes('--portable')?'../../dist/HITI-Living-Maru-Phase9.4.html':'index.html';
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
   // The movement contact plane, not the cap, defines the player's height.
   for(const f of [-1,1])for(const weather of ['steady','sun']){
    reset();selectWeather(weather);putHero(20,null,f);const key=f===1?'d':'a';
    press(key);ticks(84);press('c');
    ok(effects.length>0&&effects.every(e=>e.wet===(weather==='steady')),'dash contact material');
    const start=hero.x;
    for(let h=0;h<46;h++){
     ticks(1);
     if(!(h%5))draw();
     ok(!hero.motion.ghosts&&Number.isFinite(hero.motion.phase),'single figure during dash');
     if(h===17)ok(Math.abs((hero.x-start)*f-117.91)<.12,'dash distance')
    }
    ok(!hero.dash,'dash completed')
   }
   reset();selectWeather('sun');ticks(24);draw();
   const meshCheck=(m,lo,hi)=>{
    const n=m.p.length/3,count=m.i.length/3;
    ok(count>=lo&&count<=hi&&m.m.length===4*count,'triangle budget '+m.name+' '+count);
    ok(m.i.every(i=>i<n)&&m.n.length===3*n&&m.v.length===4*n&&m.w.length===5*n,'attribute and index range');
    ok(m.p.every(Number.isFinite)&&m.v.every(Number.isFinite)&&m.T.every(Number.isFinite),'finite mesh '+m.name);
    const faces=new Set();
    for(let k=0;k<3*count;k+=3){
     const a=m.i[k],b=m.i[k+1],c=m.i[k+2],l=Math.min(a,b,c),r=Math.max(a,b,c);
     if(a===b||b===c||c===a)throw Error('collapsed face in '+m.name);
     const v=m.p,x=v[3*b]-v[3*a],y=v[3*b+1]-v[3*a+1],z=v[3*b+2]-v[3*a+2];
     const X=v[3*c]-v[3*a],Y=v[3*c+1]-v[3*a+1],Z=v[3*c+2]-v[3*a+2];
     if((y*Z-z*Y)**2+(z*X-x*Z)**2+(x*Y-y*X)**2===0)throw Error('zero area in '+m.name+' face '+k/3);
     faces.add(l*2**34+(a+b+c-l-r)*2**17+r)
    }
    ok(faces.size===count,'unique faces');
    for(let k=0;k<m.w.length;k+=5){
     if(m.w[k]>=m.b.length||m.w[k+1]>=m.b.length||m.w[k+2]>=m.b.length||m.w[k+3]+m.w[k+4]>255)throw Error('invalid skin weight')
    }
    return count
   };
   // Remove collapsed faces from the source rigs before caching palettes.
   for(const id of Object.keys(library3D)){
    if(!library3D[id].w||id==='Nayan')continue;
    const actor=Motion.get(id);
    meshCheck(actor,8000,26000);
    ok(actor.t.length===actor.i.length*2,'UV alignment '+id)
   }
   for(const id of ['dog','cat']){
    const m=Motion.get(id);
    ok(m.p.every(Number.isFinite)&&m.n.length===m.p.length&&m.i.every(i=>3*i<m.p.length),'animal geometry '+id);
    ok(m.t.length===m.i.length*2&&m.m.length===m.i.length*4/3,'animal materials '+id)
   }
   const modelSizes=[];
   for(const [mode,key,lo,hi] of [['','Nayan',35000,60000],['run','KayanNear',80000,120000],['portrait','KayanPortrait',226034,226034]]){
    detail(mode);demoT=1.03;draw();
    const m=Motion.get('Nayan',key);
    ok(m.b.length===85&&m.b[76][0]==='Sash.2.12'&&m.hem.length>0,'Kayan joints and clothing');
    modelSizes.push(meshCheck(m,lo,hi));
   }
   detail('');draw();
   const actorHeight=m=>{
    let y=-1e9;for(let i=2;i<m.p.length;i+=3)y=Math.max(y,m.p[i]);return y
   };
   const height=actorHeight(Motion.get('Nayan'))*size();
   for(const model of ['Bina','Rupa','Sujan','Suraj']){
    const m=Motion.get(model,'Court-'+model);
    meshCheck(m,1000,5000);ok(height<actorHeight(m)*54,'teen stature '+model+' '+height+' vs '+actorHeight(m)*54)
   }
   const startPositions=Court.people.map(p=>p.x);
   ticks(720);
   ok(Court.people.filter((a,i)=>Math.abs(a.x-startPositions[i])>6).length>=3,'moving background characters');
   for(let n=0;n<12000;n++){
    Court.step(1/120);
    if(n%120===0)ok(Court.people.every(a=>a.x>=-627&&a.x<=-85&&a.y>=480&&a.y<=533),'courtyard routes')
   }
   for(const [roof,count] of [['home gallery',1],['western eave',2],['basket awning',2],['copper awning',2],['falcha eave',3],['low veranda',3]]){
    const pts=fixtures.filter(f=>f.roof===roof);
    const edge=surfaces.find(s=>s.name===roof);
    ok(pts.length===count&&pts.every(f=>f.x>=edge.l&&f.x<=edge.r&&f.y-f.top<=16),'lamp anchoring '+roof);
    if(count===3)ok(Math.abs(pts[1].x-(pts[2].x+pts[0].x)*.5)<1,'middle of '+roof)
   }
   selectWeather('moon');ticks(160);ok(fixtures.every(f=>hooks[f.circuit].power>.8),'all lamps light at night');
   selectWeather('sun');ticks(175);ok(fixtures.every(f=>hooks[f.circuit].power<.02),'no daytime fire');
   const grips=new Set();
   for(const [id,poses] of Object.entries(gripsByLoad))for(const [i,grip] of poses.entries()){
    for(const f of [1,-1]){
     const a=Object.assign(actor(70,550,'CheckLoad',54),{f,yaw:76*f,move:1,speed:1.4,load:id});
     setLoad(a,id,i);grips.add(a.grip);
     const rig=Motion.get('Rupa',a.name);
     for(let k=0;k<16;k++){
      a.phase=k/16;Motion.human(a.name,a,70,550,54,k/16,false);
      const pos=handsOf(a);
      ok(a.grip===grip&&pos.every(Number.isFinite)&&rig.T.every(Number.isFinite)&&pos[1]<550,'load '+id+' '+grip);
      if(grip==='head')ok(pos[1]<550-85,'head support');
      else if(grip==='back')ok((pos[0]-70)*f<0,'back support');
      else ok(a.hand.some(([x,y])=>Math.hypot(a.anchor[0]-x,a.anchor[1]-y)<.25),'hand contact '+grip)
     }
    }
   }
   ok(grips.size===6,'six carrying styles');
   reset();selectWeather('sun');ticks(12);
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
   ok(elder.sit===1&&elder.y===511&&elder.x===742,'Aju seat');
   const clock=performanceClock;
   ok(chorus.map(a=>a.model).join() === 'Sujan,Rupa,Bina,Suraj','festival order');
   ticks(480);
   ok(!clock.playing&&clock.shows===0,'no missed dance before arriving');
   putHero(2336);cam=camEnd;
   for(let i=0;i<420&&!clock.playing;i++)ticks(1);
   ok(clock.playing,'start at the gate');ticks(240);draw();
   ok(layers.filter(l=>l.label.startsWith('dance ')).length===4,'all four on screen');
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
   ok(!clock.playing&&clock.waiting>31&&clock.waiting<=64,'rest after 16 counts');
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
   // Staged visits must use the building's original pixels. Test the actual
   // drawing path with a transparent canvas, including instant weather changes.
   const panePass=()=>{
    const main=c,k=mistSheet(Math.ceil(W),710,true);
    k.translate(-cam,0);c=k;
    try{StreetLife.windows()}finally{c=main}
    return k
   };
   const empty=(k,x,y,w,h)=>!k.getImageData(x-cam,y,w,h).data.some(v=>v);
   for(const room of rooms){
    for(const p of room.windows){
     ok(p.x-p.w/2>WEST&&p.x+p.w/2<camEnd+W&&p.y>0&&p.y+p.h<=(room===rooms[12]?452:420),'window inside facade '+[p.x,p.y]);
     ok(p.x<2650||p.y+p.h<340,'window registered above eastern door')
    }
    if(!room.bay)continue;
    const {x,y,w,h}=room.bay;cam=clamp(x-W/2,WEST,camEnd);
    ok(empty(panePass(),x-w/2,y,w,h),'original closed daytime artwork');
    room.visit=5.8;
    const view=panePass();
    ok(!empty(view,x-4,y+5,8,h-9),'visible neighbour');
    ok(empty(view,x-w/2-6,y,4,h)&&empty(view,x+w/2+2,y,4,h),'visitor clipped to opening');
    room.visit=-1
   }
   home.visit=5;selectWeather('moon');
   ok(rooms.every(r=>r.visit===-1),'immediate night cancels visitors');
   for(let i=0;i<140;i++){
    for(const r of rooms)r.wait=0;
    ticks(120,StreetLife.step);
    ok(rooms.every(r=>r.visit<0),'no night resident at '+i)
   }
   cam=camEnd;
   for(const room of rooms)room.light=1;
   ok(empty(panePass(),2676,378,66,83),'unobstructed door even with all lights on');
   selectWeather('wind');ticks(60,StreetLife.step);
   ok(rooms.every(r=>r.visit<0),'no sunset visits');
   selectWeather('sun');ticks(240,StreetLife.step);
   ok(rooms.some(r=>r.visit>=0),'daytime visits resume');
   selectWeather('');setTime(1);clockFraction=.14;
   rooms.forEach(r=>{r.visit=-1;r.wait=0});ticks(240,StreetLife.step);
   ok(rooms.every(r=>r.visit<0),'a visit cannot start too late to close before dusk');
   reset();selectWeather('sun');ticks(60);
   for(const s of stalls){
    cam=clamp(s.home-W/2,WEST,camEnd);draw();
    ok(s.door===0&&!s.shutterCanvas&&!layers.some(l=>l.label==='timber shutters'),'no frame over open shops');
    for(const open of [0,.11,.5,.87,1]){
     s.panels=[open,open];s.door=open;draw();
     ok(Math.abs(panelTip(s,0)-s.left-s.w*open/2)<.001&&
        Math.abs(panelTip(s,1)-s.left-s.w*(1-open/2))<.001,'hinge anchors');
     if(!open)continue;
     const tile=s.shutterCanvas;
     ok(tile.canvas.width===s.w*2&&tile.canvas.height===2*(s.bottom-s.top),'leaf bounds');
     const gap=tile.getImageData(s.w,s.bottom-s.top,1,1).data[3];
     ok(open===1?gap>190:gap===0,'closing panels meet only at the centre')
    }
    s.panels=[0,0];s.door=0;draw();
    ok(!s.shutterCanvas,'no stale timber after reopening')
   }
   ok(rain.court.every(a=>porticoPosts.every(px=>Math.abs(px-a.spot)>31)),'shelter between pillars');
   const rightBowls=hooks[4].bowls;
   ok(rightBowls.length===2&&rightBowls.every(p=>p.y===474&&p.x>2656&&p.x<2764&&Math.abs(p.x-2711)>36),'paalcha on landing corners');
   const canopy=canopyShape({u:55},1);
   ok(96*canopy.sx<55&&canopy.sy*41.14<27&&canopy.top+36*canopy.sy<=-32,'umbrella hand and head clearance');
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
   // A door, tree, gate or background wall must never offer a grab. Scan
   // every street coordinate and simulate each positive route to completion.
   reset();selectWeather('sun');putHero(0);
   const blocked=[[-838,-640],[-48,66],[195,344],[372,827],[845,1095],
    [1156,1214],[1240,1361],[1387,1474],[1496,1641],[1658,2580],[2610,2755]];
   for(let x=min;x<=max;x++){
    hero.x=x;const choice=climbSpot(hero);
    if(blocked.some(([l,r])=>x>=l&&x<=r))ok(!choice,'no climb at '+x);
    if(choice)ok(groundEaves.has(choice.goal.name),'ground wall '+x)
   }
   for(const x of [8,248,527,745,923,1284,1425,1565,2000,2336,2688]){
    putHero(x);hud();press('f');
    ok($('climb').hidden&&!hero.climb,'no door prompt or keyboard grab at '+x)
   }
   for(const [target,lanes] of climbs){
    for(const [l,r] of lanes){
     const x=(l+r)/2;
     const source=groundEaves.has(target.name)?null:surfaces.filter(s=>s.l<=x&&s.r>=x&&s.y>target.y)
      .sort((a,b)=>a.y-b.y).find(s=>climbs.has(s));
     putHero(x,source);hud();
     ok(!$('climb').hidden&&climbSpot(hero)?.goal===target,'wall to '+target.name+' at '+x);
     press('f');
     for(let i=0;i<850&&hero.climb;i++)climbStep(hero,1/120);
     ok(hero.ground&&hero.ledge===target&&hero.y===target.y,'completed '+target.name)
    }
   }
   for(const target of surfaces.filter(g=>!climbs.has(g))){
    for(const dir of [-1,1]){
     putHero(dir>0?target.l-12:target.r+12,null,dir);
     Object.assign(hero,{y:target.y+72,vy:80,ground:false});
     tryLip(hero,dir);ok(hero.climb?.goal!==target,'no decorative pull '+target.name)
    }
   }
   putHero(-347);press(' ');let apex=0;
   for(let j=0;j<154;j++){ticks(1);apex=Math.max(apex,G-hero.y)}
   ok(apex>116&&apex<125&&hero.ground,'jump apex and landing '+apex);
   clearInput();
   // Check the actual night layer at the same world coordinates through
   // sideways motion, the first idle frame, alley crossings and camera lifts.
   reset();selectWeather('moon');ticks(150);
   const h=heavens,mask=h.mask.getContext('2d'),skyScale=h.scale;
   const alpha=(x,y)=>mask.getImageData(Math.round((x-WEST)*skyScale),Math.round((y-high)*skyScale),1,1).data[3];
   for(const [x,y] of [[1424,81],[1722,104],[1882,179],[2400,130],[1810,-28]]){
    ok(alpha(x,y)>239,'sky gap '+[x,y,alpha(x,y)])
   }
   for(const [x,y] of [[990,155],[1363,201],[1584,83],[1306,77]]){
    ok(alpha(x,y)<15,'roof occludes sky '+[x,y])
   }
   const read=mistSheet(9,9,true),skyValues=[];
   for(const [x,l,v] of [[540,0,90],[540,0,0],[740,0,90],[855,0,90],[856,0,90],[856,0,0],[856,165,90],[856,330,90],[856,330,0]]){
    cam=x;liftView=l;hero.x=x+690;hero.vx=v;draw();
    const scale=zoom*canvas.width/1280;
    read.drawImage(canvas,Math.round((1810-cam)*scale)-4,Math.round((-28+padY+l)*scale)-4,9,9,0,0,9,9);
    const data=read.getImageData(0,0,9,9).data;
    skyValues.push(data.reduce((s,n,i)=>s+(i%4===1?n:0),0)/81);
    ok(h.x===-337&&h.y===-18&&waterFrame.moonX===h.x,'fixed moon and reflection')
   }
   ok(Math.max(...skyValues)<19&&Math.max(...skyValues)-Math.min(...skyValues)<4,'consistent night '+skyValues);
   const testSky=streams.map(([,x,,w,,,v])=>cloudLeft(x,w,v));
   for(const key of Object.keys(weatherViews)){
    selectWeather(key);draw();
    streams.forEach(([,x,,w,,,v],i)=>ok(cloudLeft(x,w,v)===testSky[i],'no cloud jump in '+key))
   }
   for(const [,x,,w,,,v] of streams){
    const wrap=(span+65+w*.5-x+WEST)/v;
    ok(cloudLeft(x,w,v,wrap-.001)>WEST+span&&cloudLeft(x,w,v,wrap+.001)+w<WEST,'cloud wraps offstage')
   }
   reset();selectWeather('sun');putHero(2336);cam=camEnd;
   ticks(4*120);draw();ok(performanceClock.playing,'first dance');
   ticks(20*120);draw();
   ok(chorus.every((a,i)=>Math.abs(a.x-2256-53*i)>130),'quartet leaves gate');
   const count=performanceClock.shows;
   ticks(Math.ceil(performanceClock.waiting*120)+322);draw();
   ok(performanceClock.shows===count+1&&Math.abs(chorus[0].beat-chorus[3].beat)>.12,'second set answers in pairs');
   const outfits=errands.map(a=>Motion.get(a.model,a.name).wardrobe);
   ok(new Set(outfits).size>=6,'resident costumes');
   for(const k of ['cloud','heavy','sun','wind','moon']){
    selectWeather(k);ticks(48);draw();
    ok(errands.every((a,i)=>Motion.get(a.model,a.name).wardrobe===outfits[i]),'persistent dyes in '+k)
   }
   reset();selectWeather('sun');ticks(200);selectWeather('heavy');
   for(let j=0;j<1640;j++){
    ticks(1);
    const elder=errands.find(a=>a.role==='tree');
    if(!elder.hidden&&elder.x>370&&elder.x<662)ok(elder.y>=560,'Aju stays clear of spout');
    if(passage&&!passage.hidden)ok(passage.u>=27&&passage.u<=54,'alley scale');
    if(j%50===0)draw()
   }
   ok(!Court.lights,'no artificial temple lamps');
   return {checks,apex,modelSizes,ledges:surfaces.length,weather:Object.keys(weatherViews).length,rooms:rooms.length};
  });
  results.lighting=await p.evaluate(require('./lighting.cjs'));
  if(gpu)assert(await p.evaluate(()=>!!graphics),'WebGL fell back during the run');
  assert(await p.evaluate(()=>{const ids=[...document.querySelectorAll('[id]')].map(v=>v.id);
    return ids.length===new Set(ids).size}),'unique controls');
  await p.click('#open');
  await p.locator('#cards .card').first().click();
  assert(await p.evaluate(async()=>{const img=document.getElementById('modelPicture');await img.decode();return img.naturalWidth>0}),'model gallery preview');
  await p.click('#inspect .close');await p.click('#archive .close');
  const sizes=[[844,390],[412,915],[320,568],[1024,768],[1920,1080]];
  for(const [width,height] of sizes){
   await p.setViewportSize({width,height});
   await p.evaluate(()=>{window.dispatchEvent(new Event('resize'));draw()});
   const rect=await p.locator('#square').boundingBox();
   assert(rect&&rect.width>0&&rect.height>0&&rect.width<width+2&&rect.height<height+2);
   const checkButtons=ids=>p.evaluate(ids=>ids.filter(id=>{
    const el=document.getElementById(id),r=el.getBoundingClientRect(),target=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    const min=['goR','goL','jump','fast'].includes(id)?44:20;
    return r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth||!el.contains(target)||r.width<min||r.height<min
   }),ids);
   assert.deepEqual(await checkButtons(['goL','goR','jump','fast','open','visits','day','night','weather','how']),[],width+' street targets');
   await p.click('#visits');
   assert.deepEqual(await checkButtons(['gita','sita','run','portrait','dance','exitScene','speed']),[],width+' study buttons');
   for(const id of ['run','portrait','dance']){
    await p.click('#'+id);assert.equal(await p.evaluate(()=>demo),id)
   }
   await p.click('#exitScene');assert.equal(await p.evaluate(()=>demo),'')
  }
  results.viewports=sizes.length;
  assert.deepEqual(errors,[]);
  console.log(file,gpu?'WebGL':'default',results);
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
