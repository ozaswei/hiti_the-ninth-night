(()=>{const routes=[{"name": "Maru square", "site": "Free exploration", "steps": [["Dawn", "Mist", "Mist sits low in the lanes. Follow the hanging rope to the upper balconies."], ["Day", "Clear", "The workshop and flower stall are open. The dry stones hide the spirit trail."], ["Day", "Cloud", "Cloud shadows cross the rooftops before the weather turns."], ["Dusk", "Wind", "Leaves blow across the square. The first three footprints glimmer by the gateway."], ["Dusk", "Rain", "Rain gathers in the paving stones. The copper lamp picks out a trail."], ["Night", "Storm", "The market shutters close. The light in the passage is a guide through the storm."], ["Night", "Clear", "The square falls quiet. Follow the turquoise footprints through the gateway."]]}, {"name": "The Hollow Hands", "site": "Maru", "steps": [["Dusk", "Clear", "Two bowl rims glow. Mark the answering tap."], ["Night", "Rain", "Rain on the roof hides the sound. Look for rings in the water and cut the threads."], ["Night", "Clear", "The rain stops. Catch the last copper bowl."]]}, {"name": "The Fish Above the Roofs", "site": "Asan", "steps": [["Day", "Wind", "Awnings lift towards the clouds. Stand under the loose beam."], ["Dusk", "Rain", "The rain reverses. Grab the beam and swing above the fish."], ["Night", "Clear", "Moonlight reveals the empty outline. Drop onto it."]]}, {"name": "The Weight of Gold", "site": "Itum Bahal", "steps": [["Dawn", "Mist", "One pair of bare hands appears through the kitchen smoke."], ["Day", "Clear", "A golden glint marks the plate to pass."], ["Dusk", "Cloud", "The glare fades, revealing the next carrier’s outline."]]}, {"name": "The Mouth Beneath the Field", "site": "Tundikhel", "steps": [["Dusk", "Cloud", "Watch where the first cracks in the field appear."], ["Night", "Storm", "A distant glow warns of each coming footfall."], ["Night", "Wind", "Dust rings expand from the breach. Jump the gap on the beat."]]}, {"name": "The Unpaired Step", "site": "Swayambhunath", "steps": [["Night", "Mist", "The false stair grows with every leap."], ["Dawn", "Wind", "The feather blows past the guardian without a partner."], ["Day", "Clear", "A single shadow gives away the false landing. Vault and cut."]]}, {"name": "The Drowned Reflection", "site": "Rani Pokhari", "steps": [["Dusk", "Clear", "The elephant casts two shadows across the pond."], ["Night", "Mist", "The first sweep travels low. Read its wake in the water."], ["Night", "Rain", "The rope casts a solid shadow. Pull the boy out before the return sweep."]]}, {"name": "The Empty Load", "site": "Bhimsensthan", "steps": [["Day", "Cloud", "A long pole appears to move by itself."], ["Dusk", "Wind", "Loose cloth traces the reach of the sweeping pole."], ["Night", "Rain", "Water outlines the copper repair. Pass the last parcel and release the knot."]]}, {"name": "The Unread Line", "site": "Makhan", "steps": [["Night", "Clear", "Moonlight picks out the ink on the curling page."], ["Dawn", "Wind", "The paper flutters three times. Parry the lunges."], ["Day", "Mist", "Damp ink runs. Raise the lamp so the readers can finish the sentence."]]}, {"name": "The Backward Customer", "site": "Thahiti", "steps": [["Dusk", "Rain", "Wet prints move while the girl stands still."], ["Night", "Cloud", "The trail doubles back. Climb above the shutter."], ["Dawn", "Clear", "Follow the last marks in reverse and light the lamps."]]}, {"name": "The Boy Without a Drum", "site": "Majipa", "steps": [["Day", "Clear", "The runner leaves his shadow behind."], ["Dusk", "Wind", "A fluttering sash signals the charge. Swing overhead."], ["Night", "Mist", "Pause at the corner until the shadow recovers its rhythm."]]}, {"name": "Kichkandi of Rani Pokhari", "site": "Final boss", "steps": [["Dawn", "Clear", "I · The kitchen   /   Aji offers him breakfast. The wrong sunrise is the first clue."], ["Day", "Cloud", "I · The kitchen   /   The first false wick breaks. The bowls reveal the safe lane."], ["Dusk", "Wind", "II · Flooded roofs   /   The second wick breaks. The gust lifts the feather over the false roof."], ["Dusk", "Rain", "II · Flooded roofs   /   After the first rescue, read her reversed feet in the water."], ["Night", "Storm", "III · The crossing   /   After the third rescue, knot the rope. Follow the pulse across the chain."], ["Night", "Mist", "III · The crossing   /   Cut the two flickering threads. The fog leaves one steady line. Take the hand."]]}];
const by=id=>document.getElementById(id), sky=by('sky'),scene=by('weatherScene'),cv=by('skyfx'),ctx=cv.getContext('2d'),pick=by('skyProfile'),sun=by('skyWhen'),wx=by('skyWhat'),calm=by('skyCalm'),steps=by('skySteps'),play=by('playSky'),next=by('skyNext'),big=by('skyBig');
const looks=['Dawn','Day','Dusk','Night'];
routes.forEach((r,i)=>pick.add(new Option((i===0?'':i===11?'Final · ':String(i).padStart(2,'0')+' · ')+r.name,String(i))));
pick.selectedIndex=0;
let route=0,part=0,live=false,inside=true,elapsed=0,frame=0,then=0,frac=0,layer=1,current=2,manual=true;
calm.checked=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const w=cv.width=1440,h=cv.height=810;
const clamp=x=>Math.max(0,Math.min(1,x)),curve=x=>x*x*(3-2*x),mix=(a,b,u)=>a+(b-a)*u,TAU=2*Math.PI;
let seed=5063;
function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const sparks=Array.from({length:860},()=>[rnd(),rnd(),rnd(),rnd()]);
// Periodic cloud fields, calculated just once. Their horizontal edges join exactly.
function cloudTile(cols,tint,thickness){
 const tile=document.createElement('canvas'),W=tile.width=768,H=tile.height=192;
 const c=tile.getContext('2d'),img=c.createImageData(W,H),p=img.data,field=new Float32Array(W*H);
 for(let n=0;n<6;n++){
  const nx=cols<<n,ny=3<<n,g=Float32Array.from({length:nx*(ny+1)},()=>rnd()-.5),amt=.93*Math.pow(.57,n);
  for(let y=0;y<H;y++){
   const v=y*ny/H,iy=Math.floor(v),dy=curve(v-iy);
   for(let x=0;x<W;x++){
    const u=x*nx/W,ix=Math.floor(u),dx=curve(u-ix),a=iy*nx+ix,b=iy*nx+(ix+1)%nx;
    field[y*W+x]+=amt*mix(mix(g[a],g[b],dx),mix(g[a+nx],g[b+nx],dx),dy)
   }
  }
 }
 for(let j=0;j<field.length;j++){
  const y=Math.floor(j/W),d=field[j],ridge=field[Math.max(j-7*W,0)],soft=curve(clamp(.54+1.65*d)),edge=clamp((d-ridge)*2.3);
  const light=24*d+edge*67-14*soft;
  p[4*j]=tint[0]+light;p[4*j+1]=tint[1]+light;p[4*j+2]=tint[2]+.83*light;
  p[4*j+3]=255*curve(clamp(y/26))*curve(clamp((H-1-y)/69))*clamp(thickness+soft*.87)
 }
 c.putImageData(img,0,0);return tile
}
const cirrus=cloudTile(9,[209,222,235],0),banks=cloudTile(7,[111,138,170],.04),squall=cloudTile(11,[37,54,86],.08);
const gradient=ctx.createLinearGradient(0,0,0,550);
gradient.addColorStop(0,'#101d3870');gradient.addColorStop(.52,'#344968bf');gradient.addColorStop(1,'#354e6300');
// High clouds, low clouds, storm front, shade, fog, rain, leaves, storm strength, wind speed.
const weather={
 Clear:[.12,.026,0,0,0,0,0,0,16],Cloud:[.36,.42,.09,.14,.06,0,.065,0,33],
 Wind:[.25,.25,.06,.075,.035,0,1,0,64],Rain:[.19,.32,.31,.28,.18,.67,.12,0,41],
 Storm:[.14,.27,.50,.39,.24,1,.72,1,78],Mist:[.23,.23,.06,.13,.83,0,.045,0,21]
};
let state,travel=0,breeze=0;
function veil(tex,x,y,wide,high,opacity){
 if(opacity<.001)return;
 ctx.globalAlpha=opacity;
 const offset=(x%wide+wide)%wide;
 ctx.drawImage(tex,offset-wide,y,wide+.6,high);
 ctx.drawImage(tex,offset,y,wide+.6,high)
}
function glow(x,y,rx,ry,color,alpha){
 ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);
 const g=ctx.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');
 ctx.globalAlpha=alpha;ctx.fillStyle=g;ctx.fillRect(-rx,-rx,rx*2,rx*2);ctx.restore()
}
function birds(t,alpha){
 if(alpha<.01)return;
 ctx.strokeStyle='#10233b';ctx.lineWidth=1.45;ctx.lineCap='round';
 for(let i=0;i<9;i++){
  const [a,b,f]=sparks[430+i],x=((t*69+704)%1910)-200-i*19+11*b,y=173+Math.abs(i-3)*10+24*Math.sin(t*.83+a)+10*f;
  const wing=Math.sin(t*(7+a*1.5)+i*5)*4.5,span=5+f*3;
  ctx.globalAlpha=alpha*(.5+.38*f)*clamp((x-255)/100)*clamp((1180-x)/100);
  ctx.beginPath();ctx.moveTo(x-span,y-wing);ctx.quadraticCurveTo(x-span*.42,y-2-wing*.5,x,y+1);ctx.quadraticCurveTo(x+span*.4,y-2-wing*.5,x+span,y-wing);ctx.stroke()
 }
}
function rainStreaks(t,rain,storm){
 const gust=.16+.23*storm+.062*Math.sin(t*1.57)+.026*Math.sin(t*3.1);
 ctx.lineCap='round';ctx.strokeStyle='#d4edff';
 for(let k=0;k<3;k++){
  const count=[320,224,123][k],start=[0,320,544][k];
  ctx.lineWidth=[.78,1.11,1.65][k];ctx.globalAlpha=rain*[.32,.47,.57][k];ctx.beginPath();
  for(let i=start;i<start+count;i++){
   const [a,b,f,q]=sparks[i],len=(7+k*7+q*10),speed=365+k*222+f*201,
    y=(b*(h+100)+t*speed)%(h+100)-50,
    x=((a*(w+100)+y*(.16+storm*.23)+breeze*.21+Math.sin(t*1.57)*20)%(w+100))-50;
   ctx.moveTo(x,y);ctx.lineTo(x+gust*len,y+len)
  }ctx.stroke()
 }
 for(let i=667;i<771;i++){
  const [a,b,f,q]=sparks[i],u=(a+t*(1.1+f*1.5))%1,x=(i%4?310+b*765:w*b),y=i%4?627+q*53:676+q*20;
  ctx.lineWidth=1;ctx.globalAlpha=rain*.82*(1-u);ctx.beginPath();ctx.ellipse(x,y,1+u*(7+6*f),.4+u*2,0,0,TAU);ctx.stroke();
  if(u<.52){ctx.beginPath();for(let j=-1;j<=1;j+=2){const sx=x+j*u*11,sy=y-u*(.52-u)*95;ctx.moveTo(sx,sy);ctx.lineTo(sx+j,sy-1.4)}ctx.stroke()}
 }
}
function leaves(t,amount){
 // A full-height stream passes across the portrait, bars, map and item row.
 for(let i=0;i<88;i++){
  const [a,b,f,q]=sparks[771+i],z=.42+.84*f,cycle=(b+breeze*(.72+z*.48)/1680)%1,
   x=cycle*1680-120+Math.sin(t*2+a*10)*15,
   y=(i+.5)*h/88+Math.sin(t*1.7+q*TAU+x*.006)*29+Math.sin(t*2.58+x*.013)*11,
   angle=.25+.52*Math.sin(3*t+q*12)+Math.cos(t*1.4+a*5)*.6+t*(f-.5)*1.9;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(z,z*(.16+.84*Math.abs(Math.cos(q*TAU+t*(2.3+2*f)))));
  ctx.globalAlpha=clamp((amount-a*.75)*4)*(.57+f*.4);
  ctx.fillStyle=['#ee9e34','#e06128','#ffd36a','#d4802b','#bc4626'][i%5];
  ctx.beginPath();ctx.moveTo(-8,.6);ctx.bezierCurveTo(-3,-5,2,-4.9,8,-.7);ctx.bezierCurveTo(4,1,-1,5,-8,.6);ctx.fill();
  ctx.strokeStyle='#713720';ctx.lineWidth=.76;ctx.stroke();
  ctx.beginPath();ctx.moveTo(-9.7,1.2);ctx.quadraticCurveTo(-2,-.6,5,-.4);ctx.strokeStyle='#ffe898';ctx.stroke();ctx.restore()
 }
}
function draw(t,dt=0){
 const target=weather[wx.value];
 if(!state||calm.checked)state=target.slice();
 else for(let i=0;i<target.length;i++)state[i]=mix(state[i],target[i],1-Math.exp(-dt*3.1));
 const [high,low,front,shade,fog,rain,leaf,storm,speed]=state;
 travel+=dt*speed*(1+.16*Math.sin(t*1.32));
 breeze+=dt*(132+speed*2.75)*(1+.31*Math.sin(t*1.78)+.13*Math.cos(3.9*t));
 const shift=calm.checked?240:travel,night=sun.value==='Night',dusk=sun.value==='Dusk',dim=night?.55:dusk?.85:1;
 ctx.clearRect(0,0,w,h);ctx.save();
 // One continuous translucent atmosphere across the full scene, without HUD masks.
 ctx.globalAlpha=shade*.34;ctx.fillStyle='#102442';ctx.fillRect(0,0,w,h);
 ctx.globalAlpha=shade*.50;ctx.fillStyle=gradient;ctx.fillRect(0,0,w,560);
 veil(banks,shift*.59+356,-153+13*Math.sin(t*.29),1760,547,low*dim*.80);
 veil(cirrus,shift*.92,-86+12*Math.sin(t*.45),1580,413,high*dim*.88);
 veil(squall,shift*1.37+860,-147+24*Math.cos(t*.4),1680,532,front*.78);
 // Keep the contrast in the top strip even under a dense storm.
 // The same vertical falloff applies at every horizontal position.
 birds(t,night?0:1-rain);
 if(fog>.004){
  veil(cirrus,shift*.53+423,193+24*Math.sin(t*.4),1510,409,fog*.53*dim);
  veil(cirrus,shift*1.29+834,393+16*Math.cos(t*.54),1780,294,fog*.62*dim);
  veil(banks,shift*1.76,427,1584,340,fog*.41)
 }
 if(storm>.12&&!calm.checked){
  const u=(t+.42)%6.2,index=Math.floor((t+.42)/6.2);
  if(u<1.4){
   const a=storm*Math.sin(Math.PI*u/1.4),x=600+sparks[index%600][0]*378;
   glow(x,115,544,295,'#d9eaff',.52*a);
   ctx.globalAlpha=a*.86;ctx.strokeStyle='#e1f2ff';ctx.lineWidth=1.55;
   ctx.beginPath();ctx.moveTo(x,0);
   for(let [dx,dy] of [[-17,42],[-10,47],[-41,82],[-21,80],[-25,94],[-88,157],[-58,149],[-73,178],[-119,228]])ctx.lineTo(x+dx,dy);
   ctx.moveTo(x-41,82);ctx.lineTo(x-81,97);ctx.lineTo(x-75,101);ctx.lineTo(x-130,133);ctx.stroke()
  }
 }
 if(dusk||night){
  for(const [x,y,r] of [[529,646,43],[291,351,18],[1151,240,16],[159,565,20]]){
   glow(x,y,r,r,'#ffb43d',(.33+.09*Math.sin(8.3*t+x)+.057*Math.cos(13*t+y))*(1-.31*rain))
  }
 }
 if(rain>.005)rainStreaks(t,rain,storm);
 if(leaf>.003)leaves(t,leaf);
 ctx.restore()
}
function switchLight(){
 const target=looks.indexOf(sun.value);
 if(target===current)return;
 const front=by('light'+target);front.style.zIndex=String(++layer);front.style.opacity='1';by('skyfx').style.zIndex=String(layer+1);
 const last=by('light'+current);current=target;
 setTimeout(()=>{if(last!==by('light'+current))last.style.opacity='0'},1250)
}
function repaint(){
 const r=routes[route],q=r.steps[part];
 switchLight();draw(calm.checked?3:elapsed);
 by('skyState').textContent=sun.value+'  ·  '+wx.value;
 by('skyNote').textContent=manual?'Explore Maru at any hour. Choose a sequence or press Play to follow the changing sky.':(route?r.site+'  /  ':'')+q[2];
 [...steps.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(!manual&&part===i)));
 play.textContent=live?'Pause':'Play cycle';play.setAttribute('aria-pressed',String(live));
 stepLoop()
}
function jump(n){part=n%routes[route].steps.length;manual=false;frac=0;let q=routes[route].steps[part];sun.value=q[0];wx.value=q[1];repaint()}
function setRoute(preview=false){
 route=pick.selectedIndex;steps.replaceChildren();
 routes[route].steps.forEach(([hour,weather],i)=>{
 const b=document.createElement('button');b.type='button';b.innerHTML='<span>'+String(i+1).padStart(2,'0')+' · '+hour+'</span>'+weather;
 b.onclick=()=>{live=false;jump(i)};steps.append(b)
 });if(!preview)jump(0)
}
function stepLoop(){
 if(frame||!inside||document.hidden||(!live&&calm.checked))return;
 frame=requestAnimationFrame(tick)
}
function tick(now){
 frame=0;
 if(!inside||document.hidden){then=0;return}
 const delta=then?Math.min(.1,(now-then)/1000):0;
 if(then&&delta<.032){stepLoop();return}
 then=now;
 if(live){frac+=delta;if(frac>=6)jump(part+1)}
 if(!calm.checked){elapsed+=delta;draw(elapsed,delta)}
 stepLoop()
}
pick.onchange=()=>setRoute();
next.onclick=()=>{live=false;jump(manual?0:part+1)};
play.onclick=()=>{live=!live;if(manual)jump(0);else repaint()};
sun.onchange=wx.onchange=()=>{manual=true;live=false;repaint()};
calm.onchange=()=>{sky.classList.toggle('calm',calm.checked);repaint()};
function enlarge(){const wide=sky.classList.toggle('large');big.textContent=wide?'Restore':'Enlarge';document.body.style.overflow=wide?'hidden':'';sky.scrollTop=0;if(!wide)sky.scrollIntoView({block:'start'})}
big.onclick=enlarge;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sky.classList.contains('large'))enlarge()});
document.addEventListener('visibilitychange',()=>{then=0;stepLoop()});
if('IntersectionObserver' in window)new IntersectionObserver(rows=>{inside=rows[0].isIntersecting;then=0;stepLoop()}).observe(sky);
sky.classList.toggle('calm',calm.checked);setRoute(true);manual=true;sun.value='Dusk';wx.value='Clear';by('light2').style.zIndex='1';cv.style.zIndex='2';repaint()

})();