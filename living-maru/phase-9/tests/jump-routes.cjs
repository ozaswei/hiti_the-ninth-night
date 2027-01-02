// CHROMIUM=/path/to/chromium node tests/jump-routes.cjs [--portable] [--gpu]
// Also usable with Playwright page.evaluate(require('./jump-routes.cjs')).
// Landing data is deliberately independent of game collision data.
module.exports=function checkRoutes(){
 const assert=(v,label)=>{if(!v)throw Error(label)};
 const H=224;
 const decks={
  street:[min,max,G],
  home:[-851,-609,396], porch:[-659,-574,372],middle:[-660,-583,290],high:[-650,-554,158],homeRoof:[min,-601,84],
  copper:[-104,373,392],loft:[-98,3,302],rail:[-107,3,205],copperRoof:[-81,371,112],
  seat:[637,814,483],
  basket:[821,1121,381],basketRoof:[814,1123,141],ledge:[1135,1389,357],tower:[1092,1430,14],
  flower:[1470,1656,390],gallery:[1490,1676,186],shopRoof:[1439,1726,76],
  bench:[1696,2210,491],falcha:[1644,2246,347],peak:[1889,2012,256],
  gate:[2170,2501,258],cap:[2265,2377,219],
  veranda:[2576,max,304],east:[2576,max,190],eastRoof:[2524,max,8]
 };
 const walls=[
  [-842,396,518],[-615,396,518],[-672,84,396],
  [-70,392,518],[359,112,518],[3,112,392],
  [850,141,518],[1119,141,381],
  [1389,14,518],[1468,76,518],
  [2576,8,518]
 ];
 // Replay one or two actual jumps. Each trace starts on its own supporting
 // surface. A wall contact is always earned in the preceding jump.
 // [support, launch x, target, target x, hold direction from/to (120 Hz ticks),
 //  sprint run-up]. Tick zero is the first airborne step after compression.
 const paths=[
  ['street',-676,'home',-756,30,73],
  ['street',-418,'porch',-612,0,57,true],
  ['home',-814,'middle',-641,-3,87],
  ['middle',-608,'high',-563,30,55],
  ['high',-630,'homeRoof',-818,0,101],
  ['street',323,'copper',177,-4,79],
  ['copper',132,'loft',-16,18,98],
  ['copper',-87,'rail',-20,30,66],
  ['rail',-89,'copperRoof',120,-7,112],
  ['street',453,'seat',712,0,77,true],
  ['street',778,'basket',940,0,44,true],
  ['basket',1035,'westWall',850,-6,120],
  ['westWall',850,'basketRoof',957,0,36],
  ['basket',1082,'ledge',1275,3,107],
  ['basketRoof',1060,'tower',1279,0,62,true],
  ['street',1682,'flower',1574,14,72],
  ['flower',1510,'gallery',1648,-4,74],
  ['gallery',1533,'shopRoof',1690,9,94],
  ['street',1732,'bench',1875,19,96],
  ['bench',1926,'falcha',2023,30,82],
  ['falcha',2065,'peak',1913,15,97],
  ['falcha',2116,'gate',2250,25,97],
  ['gate',2473,'cap',2311,18,105],
  ['street',2740,'eastWall',2576,7,125],
  ['eastWall',2576,'veranda',2691,0,41],
  ['veranda',2737,'east',2650,30,77],
  ['east',2605,'eastRoof',2692,30,77]
 ];
 const contacts={westWall:[850,228],eastWall:[2576,451]};
 const surfacesById=new Map(surfaces.map(s=>[s.id,s]));
 const tick=()=>{
  const u=cam,v=liftView;
  update(1/120);
  assert(Math.abs(u-cam)<10&&Math.abs(v-liftView)<10,'camera step');
  const sx=(hero.x-cam)*zoom,sy=(hero.y+liftView+padY)*zoom;
  assert(sx>10&&sx<1270&&sy>80&&sy<710,'offscreen player');
 };
 function start(from,x,dir){
  clearInput();freeze=accumulator=0;
  const [l,r,y]=decks[from],ledge=surfacesById.get(from)||null;
  assert(l<=x&&x<=r,'start is off '+from);
  hero=Object.assign(spawn(),{x,y,f:dir,ledge,anchor:Math.max(0,309-y)});
  cam=clamp(x-W*.5,WEST,camEnd);
  liftView=hero.anchor;
 }
 const state=()=>JSON.stringify({ground:hero.ground,support:hero.ledge?.id,wall:hero.face?.x,hang:hero.climb?.goal?.id,x:hero.x,y:hero.y});
 const outcomes=[];
 function fly([from,x,to,X,on,off,run],hold,chain=false){
  const name=(chain?'chain ':hold?'held ':'tap ')+from+' -> '+to;
  const dir=Math.sign(X-x),button=dir<0?'a':'d',fromWall=contacts[from],toWall=contacts[to];
  if(fromWall){
   assert(hero.wall===-1&&hero.face.x===fromWall[0],name+' no live wall');
   const old=hero.y;
   for(let i=0;i<60&&hero.y<fromWall[1];i++)tick();
   assert(hero.wall===-1&&hero.y>old&&hero.y<fromWall[1]+6,name+' slide');
   delete keys[' '];
  }else{
   const begin=x-(run?dir*200:0);
   if(chain&&from!=='street')walk(from,begin);
   else start(from,begin,dir);
   if(run){
    press(button);press('shift');
    for(let i=0;i<90&&(x-hero.x)*dir>23;i++)tick();
    assert(!hero.dash&&hero.ground&&Math.abs(hero.vx)>300,name+' sprint');
   }
  }
  const y=hero.y;
  press(' ');
  let frame=0;
  while((hero.ground||hero.wall||hero.squat)&&frame<16){
   if(on<0&&frame===8+on)press(button);
   if(fromWall&&frame===1)delete keys.a;
   tick();frame++;
   if(!hold)delete keys[' '];
  }
  assert(!hero.ground&&hero.vy<0,name+' never launched');
  if(fromWall)assert(hero.vx>0,name+' kick did not reverse');
  const takeoff=hero.x;
  let apex=hero.y;
  for(let j=0;j<180;j++){
   if(j===on)press(button);
   if(j===off)delete keys[button];
   tick();
   apex=Math.min(apex,hero.y);
   if(hero.climb||hero.wall||hero.ground)break;
  }
  const height=y-apex;
  const trace={name,launch:takeoff,land:hero.x,level:hero.y,height};
  outcomes.push(trace);
  assert(Math.abs(takeoff-(fromWall?x+radius:x))<6&&Math.abs(hero.x-(toWall?X+radius:X))<16,name+' arc coordinates');
  assert(Math.abs(height-H)<.02,name+' height '+height);
  if(toWall){
   assert(hero.wall===-1&&hero.face.x===toWall[0],name+' wall missed');
  }else{
   const [l,r,h]=decks[to];
   assert(hero.ground&&hero.ledge?.id===to&&hero.y===h&&hero.x>=l&&hero.x<=r,name+' wrong landing');
  }
 }
 reset();selectWeather('sun');
 for(const hold of [false,true])for(const path of paths){
  try {fly(path,hold)}
  catch(e){throw Error(e.message+' '+state())}
 }
 // Also chain entire routes. Position the player only once per street
 // entrance. Walk between jumps, allowing for the stopping distance.
 function walk(from,x){
  clearInput();
  for(let i=0;i<440;i++){
   const delta=x-hero.x;
   const aim=delta-hero.vx*Math.abs(hero.vx)/(2*1890);
   if(Math.abs(delta)<.65&&hero.vx===0)break;
   delete keys.a;delete keys.d;
   if(Math.abs(aim)>.6)press(aim<0?'a':'d');
   tick();
   assert(hero.ground&&hero.ledge?.id===from,'fell from '+from+' walking to '+x);
  }
  clearInput();
  for(let i=0;i<20;i++)tick();
  assert(Math.abs(x-hero.x)<1,'could not walk to '+x+' on '+from);
 }
 const terminals=paths.filter(p=>!paths.some(q=>q[0]===p[2]));
 const singles=outcomes.length;
 for(const last of terminals){
  const chain=[last];
  while(chain[0][0]!=='street'){
   const previous=paths.find(p=>p[2]===chain[0][0]);
   assert(previous&&chain.length<paths.length,'broken chain to '+last[2]);
   chain.unshift(previous);
  }
  for(const step of chain)fly(step,false,true);
 }
 // Test against the approved map even if a future edit leaves all the
 // replayed trajectories reachable but revives an illegal window or wall.
 assert(surfaces.length===25&&surfacesById.size===25,'unexpected deck count');
 for(const [id,[l,r,y]] of Object.entries(decks))if(id!=='street'){
  const s=surfacesById.get(id);
  assert(s&&l===s.l&&r===s.r&&y===s.y,'changed deck '+id);
 }
 assert(walls.length===faces.length,'unexpected wall count');
 const ticks=n=>{for(let i=0;i<n;i++)tick()};
 function enterWall(x,y,f){
  start('street',x-f*(radius+1),f);
  Object.assign(hero,{ground:false,y,vx:f*180,vy:150,grace:0});
  press(f===1?'d':'a');tick();
 }
 for(const [x,top,base] of walls){
  const face=faces.find(w=>w.x===x&&w.top===top&&w.base===base);
  assert(face,'changed wall '+x);
  const y=(top+base)/2;
  enterWall(x,y,face.f);ticks(17);
  assert(hero.wall===face.f&&hero.face===face&&hero.y>y&&hero.y<y+20,'must slide at '+x);
  clearInput();tick();
  assert(!hero.wall&&!hero.climb&&hero.vy>0,'must fall on release at '+x);
 }
 // The red-marked strips (including the lower part of the basket wall)
 // must not respond with a grip in either approach direction.
 const exclusions=[77,1119,1223,1650,2761,...walls.filter(w=>w[2]===518).map(w=>w[0])];
 let denied=0;
 for(const [i,x] of exclusions.entries())for(const f of [-1,1]){
  if(x-f*(radius+1)>max)continue;
  enterWall(x,i<5?470:550,f);
  assert(!hero.wall,'forbidden contact at '+x);denied++;
 }
 const formerLandings=[[694,286],[2670,153],[120,305],[1001,280],[1250,237],[1250,155],[1572,278]];
 for(const [x,y]of formerLandings){
  start('street',x,1);
  Object.assign(hero,{y:y-3,ground:false,vy:150,grace:0});
  ticks(6);
  assert(!hero.ground&&!hero.climb&&hero.y>y,'stood on excluded trim at '+[x,y]);
 }
 // The eastern veranda is above the feet at the apex. Earn the catch from
 // below with a normal jump and test all choices after the same input prefix.
 for(const choice of ['s',' ','d']){
  start('street',2453,1);
  press(' ');ticks(9);delete keys[' '];press('d');
  for(let i=0;i<140&&!hero.climb;i++)tick();
  assert(hero.climb?.state==='hang'&&hero.climb.goal.id==='veranda','failed live catch');
  clearInput();ticks(32);
  const {x,y}=hero;
  assert(hero.climb?.state==='hang'&&x<2576&&y>304,'must wait for input');
  press(choice);
  if(choice==='s'){
   ticks(80);assert(hero.ground&&!hero.ledge&&hero.y===G,'drop from hang');
  }else if(choice===' '){
   tick();delete keys[' '];
   let apex=hero.y;
   for(let i=0;i<75;i++){tick();apex=Math.min(hero.y,apex)}
   assert(!hero.climb&&hero.x<x-25&&Math.abs(y-apex-H)<.02,'ledge jump away');
  }else{
   ticks(110);assert(hero.ledge?.id==='veranda'&&hero.ground&&hero.y===304,'live pull-up');
  }
 }
 // Vary render cadence independently of fixed steps. A single sampled
 // frame at 30 Hz can miss the real apex by up to 0.28 map units.
 const rates=[30,60,90,120,144,240];
 for(const hz of rates)for(const held of [false,true]){
  start('street',-330,1);press(' ');let rise=0;
  for(let i=0;i<2*hz;i++){
   update(1/hz);
   if(!held)delete keys[' '];
   rise=Math.max(rise,G-hero.y);
  }
  assert(Math.abs(rise-H)<.3&&hero.ground&&hero.y===G,'jump at '+hz+' Hz, held='+held);
 }
 const reached=new Set(['street']);
 for(const [from,,target]of paths){
  assert(reached.has(from)&&!reached.has(target),'broken or duplicate sequence '+target);
  reached.add(target)
 }
 assert(reached.size===28,'incomplete reachability graph');
 for(let i=0;i<paths.length;i++){
  const a=outcomes[i],b=outcomes[paths.length+i];
  assert(Math.abs(a.height-b.height)<.001&&Math.abs(a.land-b.land)<.001,'tap/hold mismatch '+a.name);
 }
 reset();
 return {paths:paths.length,replays:singles,chains:terminals.length,chainedJumps:outcomes.length-singles,landings:surfaces.length,wallJumps:2,
  slideWalls:walls.length,denied,excludedLandings:formerLandings.length,hangChoices:3,rates,
  minRise:Math.min(...outcomes.map(q=>q.height)),maxRise:Math.max(...outcomes.map(q=>q.height))};
};
if(require.main===module){
 const {chromium}=require('playwright'),{resolve}=require('node:path'),{pathToFileURL}=require('node:url');
 (async()=>{
  const gpu=process.argv.includes('--gpu'),portable=process.argv.includes('--portable');
  const file=portable?'../../dist/HITI-Living-Maru-Phase9.5.html':'index.html';
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
  try{
   const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.context().setOffline(true);
   await p.addInitScript(()=>{window.requestAnimationFrame=()=>1});
   await p.goto(pathToFileURL(resolve(__dirname,'..',file)).href+(gpu?'#gpu':''));
   await p.waitForFunction(()=>document.getElementById('boot').hidden,null,{timeout:45000,polling:100});
   const results=await p.evaluate(module.exports);
   if(gpu&&!await p.evaluate(()=>!!graphics))errors.push('WebGL unavailable');
   if(errors.length)throw Error(errors.join('\n'));
   console.log(file,results);
  }finally{await browser.close()}
 })().catch(e=>{console.error(e);process.exitCode=1});
}
