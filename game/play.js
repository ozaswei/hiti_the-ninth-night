(() => {
'use strict';
const el=id=>document.getElementById(id),canvas=document.querySelector('canvas');
let audio,quiet=false,shake=!matchMedia('(prefers-reduced-motion: reduce)').matches,paused=false,game,draw,usingPad=false;
const sounds={wood:[202,81,.105,.044],splash:[273,39,.139,.041],thud:[94,28,.18,.115],snap:[890,161,.093,.06],break:[1300,139,.14,.08],dent:[1043,586,.49,.06],brush:[178,43,.18,.04],step:[118,58,.065,.038],jump:[220,580,.125,.05],land:[180,48,.11,.062],gate:[175,87,.64,.088],
 backcut:[780,112,.18,.05],heavy:[650,43,.24,.08],spill:[275,70,.23,.073],pickup:[380,450,.072,.03],blade:[1170,91,.148,.05],lit:[456,904,.34,.042],off:[501,266,.2,.03],hook:[173,485,.15,.06],hurt:[179,48,.38,.09],
 warn:[810,630,.23,.08],slam:[113,29,.65,.15],wick:[740,1210,.49,.045],cut:[1380,775,.26,.066],parry:[880,1730,.33,.054],
 lost:[260,64,1.13,.08],win:[350,700,1.1,.057]};
function unlock(){
 try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function sound(key){
 if(!audio||quiet)return;
 const [start,end,dur,amp]=sounds[key],now=audio.currentTime;
 const hit=['warn','parry','cut','gate','win','wick','lit'].includes(key);
 for(const multiple of hit?[1,2.64,4.12]:[1]){
  const osc=audio.createOscillator(),gain=audio.createGain();
  osc.type=hit?'sine':'triangle';osc.frequency.setValueAtTime(start*multiple,now);
  osc.frequency.exponentialRampToValueAtTime(end*multiple,now+dur);
  gain.gain.setValueAtTime(.00001,now);gain.gain.exponentialRampToValueAtTime(amp/multiple,now+.006);
  gain.gain.exponentialRampToValueAtTime(.00001,now+dur);
  osc.connect(gain).connect(audio.destination);osc.start(now);osc.stop(now+dur+.02)
 }
}
const labels={
 kb:{sword:'LMB',lamp:'Q',rope:'RMB',use:'E',help:'A D   Move     Space   Jump     Shift   Dash     LMB   Sword     F   Parry     Q   Lamp     RMB   Rope     E   Use     Esc   Encounters'},
 pad:{sword:'X',lamp:'Y',rope:'RB',use:'B',help:'Stick / D-pad    Move      A    Jump      X    Sword      Y    Lamp      RB    Rope      B    Use      Start    Menu'},
 touch:{sword:'Sword',lamp:'Lamp',rope:'Rope',use:'Enter',touch:true}
};
const fixed={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',ControlRight:'walk',ShiftRight:'dash'};
const defaults={left:'KeyA',right:'KeyD',up:'KeyW',down:'KeyS',jump:'Space',walk:'ControlLeft',dash:'ShiftLeft',sword:'KeyV',parry:'KeyF',lamp:'KeyQ',rope:'KeyG',use:'KeyE',special:'KeyR',heal:'KeyC',ultimate:'KeyX'};
const bindings={...defaults};
const display=code=>code.replace(/^Key/,'').replace('Left','').replace('Control','Ctrl');
let tab='',rebind='',changeNote='',tool=0;
let storyGame=null,previous=null,single=false;
let camera=shake,outfit=0,closeView=false;
try{
 const pref=JSON.parse(localStorage.getItem('hiti.appearance'));
 if(pref){camera=shake&&!!pref.camera;closeView=!!pref.closeView;outfit=[0,1,2].includes(pref.outfit)?pref.outfit:0}
}catch{}
function appearance(){
 game.camera=camera;game.closeView=closeView;game.outfit=outfit;
 try{localStorage.setItem('hiti.appearance',JSON.stringify({camera,outfit,closeView}))}catch{}
}
const tools=['special','heal','ultimate'];
try{
 const saved=JSON.parse(localStorage.getItem('hiti.controls'));
 if(saved&&Object.keys(defaults).every(x=>typeof saved[x]==='string'&&/^[a-z0-9]+$/i.test(saved[x])))Object.assign(bindings,saved)
}catch{}
function sync(){
 const k=labels.kb;
 k.lamp=display(bindings.lamp);k.use=display(bindings.use);
 k.help=display(bindings.left)+' '+display(bindings.right)+'  Move     '+display(bindings.jump)+'  Jump     '+display(bindings.dash)+'  Dash     LMB  Sword     '+display(bindings.parry)+'  Parry     '+k.lamp+'  Lamp     RMB  Rope     '+k.use+'  Use     Esc  Encounters'
}
sync();
const touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
const held=new Map(),buttons=[...document.querySelectorAll('[data-key]')];
let down={},lastMode='play',oldPad={},last=0,lag=0;
function current(){return usingPad?'pad':document.body.classList.contains('touch')?'touch':'kb'}
function change(type){
 usingPad=type==='pad';document.body.classList.toggle('touch',type==='touch')
}
change(touch?'touch':'kb');
function clear(){held.clear();down={};if(game)game.aim=game.pointer=game.cursor=null;buttons.forEach(b=>b.classList.remove('active'))}
function press(id,action){
 if(!game||paused||game.mode!=='play'||!action)return;
 if(!held.has(id))down[action]=true;held.set(id,action);
 el('place').style.opacity='0'
}
function menu(){
 if(!game)return;
 const state=game.mode,won=state==='won',lost=state==='lost',boss=game.shop,a=game.arena;
 clear();el('veil').hidden=state==='play'&&!paused;
 if(el('veil').hidden){el('primary').blur();tab=rebind=changeNote='';return}
 el('options').hidden=false;
 el('title').textContent=won?(a?'Memory restored':'The bowl is safe'):lost?'The wick went out':
  ({memories:'Kathmandu',market:'Maru shops',bindings:'Controls'})[tab]||(game.practice?'Practice courtyard':'Paused');
 const ui=labels[current()];
 const kb=current()==='kb';
 const controls=kb?Object.keys(bindings).map(x=>[x,display(bindings[x])+(x==='sword'?' / LMB':x==='rope'?' / RMB':'')]):
  ['Move','Jump','Sword','Lamp','Rope','Use','Dash','Parry'].map((x,i)=>[x,(ui.touch?['◀ ▶','Jump','Sword','Lamp','Rope','Talk','Dash','Parry']:['Stick','A','X','Y','RB','B','RT','LB'])[i]]);
 el('keys').innerHTML=controls.map(([x,y])=>'<div>'+x+'<kbd>'+y+'</kbd></div>').join('');
 const hint=game.practice?'All techniques are available here. Hold down and attack over a bronze target to rebound. Freeze the action to examine a pose one frame at a time.':
  won?Maru.book[game.latest][3]+'  ·  '+(game.learned?'Learned '+game.learned.join(' — '):'Return to the square to meet the neighbours.'):
  a?a.hint||Maru.book[a.id][0]:game.trial?game.trialHint(ui):boss?'Parry the slam or dodge. Light the lamp and cut the exposed knot twice. Hold rope to catch the last bowl.':
  'Go left to the workshop or try a memory. Hold down and attack in the air to rebound off the bronze bell in the square.';
 el('hint').textContent=hint;
 el('primary').textContent=won?'Return to Maru':lost?'Retry fight':'Resume';
 el('exit').textContent=game.practice?'Return to Maru':won?'Rematch':a||boss||game.trial?'Leave encounter':'Reset position';
 const show=paused&&!game.story&&!game.trial&&!boss&&!a&&!game.practice;
 el('training').hidden=!game.practice;
 el('speed').textContent='Speed '+(game.speed||game.resumeSpeed||1)+'×';
 el('freeze').textContent=game.speed?'Freeze':'Unfreeze';
 el('outfit').selectedIndex=outfit;
 el('lens').textContent=closeView?'View · Close':'View · Wide';
 el('lens').hidden=!!(game.shop||game.arena||game.trial);
 el('camera').textContent=camera?'Camera follow':'Steady camera';
 el('tabs').hidden=!show;
 el('list').hidden=!tab;el('list').innerHTML='';
 el('keys').hidden=won||lost||!!tab;
 el('cycle').hidden=(!show&&!game.practice)||!!tab;
 el('journal').hidden=!show||!!tab;
 el('journal').textContent=game.journal()+(game.volatile?'  ·  Progress lasts for this session.':'');
 if(tab==='memories'){
  el('hint').textContent='Seven core memories open the last crossing. The other three and the festival trial are optional. Each core victory teaches a technique.';
  const core=game.clears.filter(x=>x<7).length;
  el('list').innerHTML=Maru.book.slice(0,11).map(([name,place],i)=>
   '<button data-fight="'+i+'" '+(i===10&&core<7?'disabled':'')+'><span>'+place+(i>=7&&i<10?' · Optional':'')+'</span>'+name+(game.clears.includes(i)?'  ✓':i===10&&core<7?'  '+core+'/7':'')+(Maru.lessons[i]?'<small>'+Maru.lessons[i][0]+'</small>':'')+'</button>').join('')+'<p>'+game.journal()+'</p>'
 }
 if(tab==='market'){
  el('hint').textContent=game.coins+' copper  ·  '+game.clears.length+' victories. Each first win earns copper. Prices fall as word spreads.';
  el('list').innerHTML=Maru.stock.map(([seller,name,price,tip,gate],i)=>{
   const owned=game.gear.includes(i),cost=game.price(i),hidden=gate&&!game.clears.includes(gate);
   return '<button data-buy="'+i+'" '+(hidden||owned||cost>game.coins?'disabled':'')+'><span>'+seller+'</span>'+(hidden?'Secret stock · Earn a festival blessing':name+' · '+(owned?'Owned':(cost<price?'<s>'+price+'</s> ':'')+cost+' copper')+'<small>'+tip+'</small>')+'</button>'
  }).join('')+'<p>'+changeNote+'</p>'
 }
 if(tab==='bindings'){
  el('hint').textContent=rebind?'Press a new key for '+rebind+'. Escape cancels.':'Choose a keyboard binding to change it. Mouse buttons always attack and cast.';
  el('list').innerHTML=Object.keys(bindings).map(x=>'<button data-bind="'+x+'">'+x+'<kbd>'+display(bindings[x])+'</kbd></button>').join('')+
   '<p>'+Maru.lessons.map(([name,how],i)=>(game.has(i)?'✓ '+name+' — '+how:name+' · Earn in '+Maru.book[i][1])).join('<br>')+'</p>'+
   '<p>Hold attack to chain three cuts. Down + attack charges on the ground and dives in the air. Down + jump drops through a ledge. Hold down on the street, then jump for extra height. Hold up to glide or run up a wall. Jump away to kick off.</p><p>Jump first. Let your feet clear the ground before casting. Steer toward the bright ring or point directly at it. Tap rope to pull past it. Hold to swing. Up and down change length. Hold a direction and rope as you jump to chain the next ring. Release to coast, or dash to launch. On a controller use RT for dash and LB for parry.</p><p>Rebounds, parries and workshop cuts build embers. Spend one on a flare, two to heal or five on a protective burst. Scroll to choose one and middle-click to use it. On gamepad use LT, left stick click or right stick click. Press Tab for encounters, I for shops or M for clues.</p>'
 }
 el('hour').selectedIndex=game.street.fast&&game.street.timeChoice<0?5:game.street.timeChoice+1;
 el('sky').selectedIndex=game.street.skyChoice+1;
 el('mute').textContent=quiet?'Sound off':'Sound on';el('motion').textContent=shake?'Shake on':'Shake off';
 el('full').hidden=!document.fullscreenEnabled;
}
for(const id of ['memories','market','bindings'])el(id).onclick=()=>{tab=tab===id?'':id;changeNote=rebind='';menu()};
el('list').onclick=e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const {fight,buy,bind}=b.dataset;
 if(fight!==undefined){
  game.startMemory(+fight);paused=false;lastMode='play';el('place').style.opacity=0
 }else if(buy!==undefined&&game.buy(+buy))changeNote=Maru.stock[buy][1]+' equipped.';
 else if(bind)rebind=bind;
 menu()
};
function pause(){if(!game||game.mode!=='play')return;paused=!paused;menu()}
function primary(){
 unlock();if(!game)return;
 if(game.mode==='lost'&&game.arena)game.startMemory(game.arena.id);
 else if(game.mode!=='play')game.enter(game.mode==='lost');
 paused=false;lastMode=game.mode;menu()
}
function exit(){
 if(!game)return;
 if(game.practice){
  game=storyGame;storyGame=null;game.camera=camera;game.closeView=closeView;game.outfit=outfit;
  previous=null;single=false;lag=0;paused=false;lastMode='play';menu();return
 }
 game.intro=false;if(game.mode==='won'&&game.arena)game.startMemory(game.arena.id);else game.enter(game.mode==='won');paused=false;lastMode='play';menu()
}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
}
el('practice').onclick=()=>{
 if(game.practice)return;
 storyGame=game;
 game=new Maru(sound);
 game.street.timeChoice=storyGame.street.timeChoice;game.street.skyChoice=storyGame.street.skyChoice;
 game.camera=camera;game.closeView=closeView;game.outfit=outfit;game.speed=1;game.resetYard();
 el('place').style.opacity=0;lag=0;previous=null;paused=false;menu()
};
function adjust(which){
 if(!game?.practice)return;
 if(which==='reset'){game.speed=game.speed||game.resumeSpeed||1;game.resetYard();previous=null}
 if(which==='speed'){
  const speed=game.speed||game.resumeSpeed||1;
  game.speed=speed===1 ? .5 : speed===.5 ? .25 : 1;
  game.say('Practice   ·   '+game.speed+'×',.78)
 }
 if(which==='freeze'){
  if(game.speed){game.resumeSpeed=game.speed;game.speed=0}
  else game.speed=game.resumeSpeed||1;
  game.noteTime=0
 }
 if(which==='step'){
  if(game.speed)game.resumeSpeed=game.speed;
  game.speed=0;single=true;game.noteTime=0
 }
 if(paused){paused=false;menu()}
 previous=null;lag=0
}
for(const id of ['reset','speed','freeze','step'])el(id).onclick=()=>adjust(id);
el('outfit').onchange=()=>{outfit=el('outfit').selectedIndex;appearance()};
el('lens').onclick=()=>{closeView=!closeView;appearance();menu()};
el('camera').onclick=()=>{camera=!camera;appearance();menu()};
el('hour').onchange=()=>{
 const v=el('hour').selectedIndex;
 game.street.fast=v===5;game.street.timeChoice=v===5?-1:v-1
};
el('sky').onchange=()=>game.street.skyChoice=el('sky').selectedIndex-1;
el('pause').onclick=pause;el('primary').onclick=primary;el('exit').onclick=exit;
el('full').onclick=fullscreen;
el('mute').onclick=()=>{quiet=!quiet;unlock();sound('lit');menu()};
el('motion').onclick=()=>{shake=!shake;menu()};
document.addEventListener('fullscreenchange',()=>el('full').textContent=document.fullscreenElement?'Window':'Fullscreen');
window.addEventListener('keydown',e=>{
 if(!game||e.altKey||e.metaKey||e.ctrlKey&&!e.code.startsWith('Control')&&!held.has('ControlLeft')&&!held.has('ControlRight'))return;
 const k=e.code;
 if(rebind){
  e.preventDefault();
  if(k!=='Escape'){
   if(!/^(Key[A-Z]|Digit[0-9]|Space|ShiftLeft|ControlLeft)$/.test(k)||k==='KeyP')return;
   const old=Object.keys(bindings).find(x=>bindings[x]===k);
   if(old)bindings[old]=bindings[rebind];bindings[rebind]=k;sync();
   try{localStorage.setItem('hiti.controls',JSON.stringify(bindings))}catch{}
  }
  rebind='';menu();return
 }
 if(game.practice&&!paused&&['Period','BracketLeft','BracketRight'].includes(k)){
  e.preventDefault();if(!e.repeat)adjust(k==='Period'?'step':k==='BracketLeft'?'speed':'freeze');return
 }
 const action=fixed[k]||Object.keys(bindings).find(x=>bindings[x]===k);
 if(paused&&k==='Tab')return;
 if(e.target.tagName==='SELECT'&&paused&&k!=='Escape')return;
 if(!action&&!['Escape','KeyP','Enter','Tab','KeyI','KeyM'].includes(k))return;
 if(e.target.tagName==='BUTTON'&&(k==='Space'||k==='Enter')&&!el('veil').hidden)return;
 e.preventDefault();if(e.repeat)return;change('kb');unlock();
 if(k==='Escape'||k==='KeyP'){pause();return}
 if(!action&&['Tab','KeyI','KeyM'].includes(k)){
  if(!paused&&!game.practice&&!game.shop&&!game.arena&&!game.trial&&!game.story){
   tab=k==='Tab'?'memories':k==='KeyI'?'market':'';pause()
  }
  return
 }
 if(k==='Enter'&&(paused||game.mode!=='play')){primary();return}
 if(action==='rope')game.aim=game.pointer=game.cursor=null;
 press(k,action)
});
window.addEventListener('keyup',e=>held.delete(e.code));
function blur(){clear();if(game&&!game.intro&&!paused&&game.mode==='play')pause();last=0}
window.addEventListener('blur',blur);
document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()});
document.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('pointerdown',e=>{unlock();if(e.pointerType==='touch')change('touch')},{capture:true});
buttons.forEach(b=>{
 b.onpointerdown=e=>{
  e.preventDefault();b.setPointerCapture(e.pointerId);
  press('pt'+e.pointerId,b.dataset.key);b.classList.add('active')
 };
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=e=>{held.delete('pt'+e.pointerId);b.classList.remove('active')}
});
canvas.onwheel=e=>{
 if(!game||paused||game.mode!=='play')return;
 e.preventDefault();tool=(tool+Math.sign(e.deltaY)+3)%3;
 game.say('Middle click   ·   '+['Flare   /   1 ember','Heal   /   2 embers','Burst   /   5 embers'][tool],1.25)
};
function cursorWorld(){
 const a=game.cursor;
 return a&&{x:game.camX+720+(a.x-720)/game.zoom,y:game.camY+405+(a.y-405)/game.zoom}
}
canvas.onmousemove=e=>{
 if(!game||paused)return;
 const b=canvas.getBoundingClientRect();
 game.cursor={x:1440*(e.clientX-b.left)/b.width,y:810*(e.clientY-b.top)/b.height}
};
canvas.onmouseleave=()=>{if(game)game.pointer=game.cursor=null};
canvas.onmousedown=e=>{
 if(!game||paused||game.mode!=='play')return;
 e.preventDefault();change('kb');unlock();
 if(e.button===2){
  canvas.onmousemove(e);
  game.aim=cursorWorld();down.point=game.aim
 }
 press('mouse'+e.button,['sword',tools[tool],'rope','dash','parry'][e.button])
};
canvas.onpointerdown=e=>{if(e.pointerType==='touch')e.preventDefault()};
window.addEventListener('mouseup',e=>{held.delete('mouse'+e.button);if(e.button===2&&game)game.aim=null});
canvas.onpointercancel=()=>clear();
function controller(){
 let pad;try{pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean)}catch{}
 const on=i=>!!pad?.buttons?.[i]?.pressed;
 const a=pad?.axes[0]||0,next={walk:Math.abs(a)>.34&&Math.abs(a)<.69,left:on(14)||a<-.34,right:on(15)||a>.34,down:on(13)||(pad?.axes[1]||0)>.5,
  up:on(12)||(pad?.axes[1]||0)<-.5,dash:on(7),parry:on(4),special:on(6),heal:on(10),ultimate:on(11),jump:on(0),sword:on(2),lamp:on(3),rope:on(5),use:on(1),start:on(9)};
 for(const [key,val] of Object.entries(next)){
  if(val&&!oldPad[key]){
   change('pad');unlock();
   if(key==='start')pause();
   else if(paused||game.mode!=='play'){
    if(key==='jump'){
     if(document.activeElement?.tagName==='BUTTON'&&el('veil').contains(document.activeElement))document.activeElement.click();
     else primary()
    }else if(key==='use')exit();
    else if(['left','right','up','down'].includes(key)){
     const choices=[...el('veil').querySelectorAll('button')].filter(b=>b.offsetWidth&&!b.disabled);
     const dir=key==='up'||key==='left'?-1:1;
     choices[(choices.indexOf(document.activeElement)+dir+choices.length)%choices.length]?.focus()
    }
   }
   else press('gp'+key,key)
  }
  if(!val)held.delete('gp'+key)
 }
 if(!pad&&usingPad)change(touch?'touch':'kb');
 oldPad=next
}
function update(now){
 controller();
 const dt=last?Math.min(.085,(now-last)/1000):0;last=now;
 if(!paused&&game.mode==='play'){
  game.pointer=current()==='kb'?cursorWorld():null;
  const keys={};for(const k of held.values())keys[k]=true;
  if(down.use&&game.interaction?.kind==='store'){tab='market';pause();requestAnimationFrame(update);return}
  const frozen=game.practice&&!game.speed;
  lag+=single?1/120:dt*(game.practice?game.speed:1);
  single=false;
  while(lag>=1/120){
   if(lag<2/120)previous=game.viewState();
   game.step(1/120,keys,down);down={};lag-=1/120
  }
  if(!shake)game.shake=0;
  const ui={...labels[current()]};
  if(ui.touch){
   ui.use=game.interaction?.label||'Talk';
   const b=buttons.find(b=>b.dataset.key==='use');
   b.textContent=ui.use.startsWith('Wait')?'Wait':ui.use==='Light lamp'?'Light':ui.use==='Call boy'?'Call':ui.use==='Apologise'?'Sorry':ui.use;b.style.visibility=game.interaction?'visible':'hidden';
   buttons.find(b=>b.dataset.key==='lamp').classList.toggle('lit',game.p.lit)
  }
  if(game.has(0)&&!ui.touch)ui.help=ui.help.replace('Jump ','Jump ×2 ');
  const view=frozen?game:game.interpolate(previous,lag*120);
  draw(view,ui);
  if(lastMode!==game.mode){lastMode=game.mode;menu()}
 }
 requestAnimationFrame(update)
}
// Keep gameplay coordinates at 1440 × 810. Rasterize directly into the
// physical display pixels through 4K instead of stretching a low-res bitmap.
function fitDisplay(){
 const width=canvas.getBoundingClientRect().width*(window.devicePixelRatio||1);
 const unit=Math.max(90,Math.min(240,Math.ceil(width/16)));
 if(canvas.width===unit*16&&canvas.height===unit*9)return;
 canvas.width=unit*16;canvas.height=unit*9;
 const ctx=canvas.getContext('2d',{alpha:false});
 ctx.setTransform(unit/90,0,0,unit/90,0,0);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 if(draw&&game)draw(game,labels[current()])
}
async function boot(){
 const art={};
 await Promise.all(['maru','workshop','attire','hands','guardians','echoes','cast','fauna','valley'].map(async name=>{
  const image=new Image();image.src='art/'+name+(['maru','cast','fauna','attire','valley'].includes(name)?'.webp':'.png');await image.decode();art[name]=image
 }));
 fitDisplay();
 game=new Maru(sound);game.camera=camera;game.closeView=closeView;game.outfit=outfit;draw=makePainter(canvas,art);
 window.addEventListener('resize',fitDisplay);
 if(window.ResizeObserver)new ResizeObserver(fitDisplay).observe(canvas);
 el('veil').hidden=true;draw(game,labels[current()]);requestAnimationFrame(update)
}
boot().catch(error=>{el('veil').hidden=false;el('title').textContent='Maru could not load';el('hint').textContent='Open the complete HTML file in your browser. '+error.message});
})();
