// Browser input integration. Simulated time is frozen between native key and
// touch events so the same wall and ledge contacts can be repeated precisely.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{resolve}=require('node:path');
const gpu=process.argv.includes('--gpu');
const portable=process.argv.includes('--portable');
const source=portable?'../../dist/HITI-Living-Maru-Phase9.5.html':'index.html';
const url=pathToFileURL(resolve(__dirname,'..',source)).href+(gpu?'#gpu':'');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,
  args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 try{
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.context().setOffline(true);
  await page.addInitScript(()=>window.requestAnimationFrame=()=>1);
  await page.goto(url);
  await page.waitForFunction(()=>document.getElementById('boot').hidden,null,{timeout:45000,polling:100});
  const touch=await page.context().newCDPSession(page);
  let active=[];
  const dispatch=async type=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:active});
  async function down(key,id){
   if(!id)return page.keyboard.down(key);
   const r=await page.locator('#'+id).boundingBox();assert(r,'missing button '+id);
   const point={x:r.x+r.width/2,y:r.y+r.height/2,id:active.length+1};
   assert(await page.evaluate(({x,y,id})=>document.elementFromPoint(x,y)?.closest('button')?.id===id,{...point,id}),'obscured '+id);
   active.push(point);await dispatch('touchStart')
  }
  async function up(key,id){
   if(!id)return page.keyboard.up(key);
   await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[active.pop()]})
  }
  async function tap(key,id){await down(key,id);await up(key,id)}
  const setup=x=>page.evaluate(x=>{
   reset();selectWeather('sun');hero.x=x;cam=clamp(x-W/2,WEST,camEnd);draw()
  },x);
  const ticks=n=>page.evaluate(n=>{
   let minY=Infinity,maxY=-Infinity;
   for(let i=0;i<n;i++){
    fixed(1/120);
    const screen=(hero.y+padY+liftView)*zoom;
    minY=Math.min(minY,screen);maxY=Math.max(maxY,screen)
   }
   if(minY<74||maxY>710)throw Error('camera lost hero '+[minY,maxY]);
   draw();
   return {y:hero.y,x:hero.x,ledge:hero.ledge?.id,hang:hero.climb?.state,
    wall:hero.wall,vy:hero.vy,dir:direction(),down:!$('down').hidden}
  },n);
  for(const mode of ['keyboard','phone','tablet']){
   const t=mode!=='keyboard';
   if(t)await page.setViewportSize(mode==='phone'?{width:412,height:915}:{width:1024,height:768});
   await setup(2453);
   await page.keyboard.press('f');
   assert.equal(await page.locator('#climb').count(),0);
   await tap('Space',t&&'jump');await ticks(9);
   await down('ArrowRight',t&&'goR');
   let a=await ticks(72);await up('ArrowRight',t&&'goR');
   a=await ticks(35);
   assert.equal(a.hang,'hang','neutral '+mode+' '+JSON.stringify(a));
   assert(a.down&&a.y>304&&a.dir===0);
   await down('ArrowRight',t&&'goR');a=await ticks(110);await up('ArrowRight',t&&'goR');
   assert.equal(a.ledge,'veranda','pull '+mode);
   assert.equal(a.y,304);
   await tap('ArrowDown',t&&'down');a=await ticks(78);
   assert.equal(a.y,589,'down from balcony '+mode);
   await setup(1428);await down('a',t&&'goL');await tap('Space',t&&'jump');
   a=await ticks(80);assert.equal(a.wall,-1,'slide '+mode+' '+JSON.stringify(a));
   const y=a.y;
   a=await ticks(19);assert(a.y>y&&a.y-y<16,'slide speed');
   await tap('Space',t&&'jump');a=await ticks(77);
   assert.equal(a.wall,-1,'second contact '+JSON.stringify(a));
   await tap('Space',t&&'jump');a=await ticks(106);
   await up('a',t&&'goL');assert.equal(a.ledge,'tower','wall chain '+mode);
   assert(await page.evaluate(()=>!touches.size&&Object.keys(keys).length===0),'release '+mode);
   console.log(mode,'catch / hang / mantle / drop / wall slide / two kicks / roof passed')
  }
  if(gpu)assert(await page.evaluate(()=>!!graphics),'WebGL unavailable');
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
