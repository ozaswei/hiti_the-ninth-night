(() => {
'use strict';
const el=id=>document.getElementById(id),canvas=document.querySelector('canvas');
let audio,quiet=false,shake=!matchMedia('(prefers-reduced-motion: reduce)').matches,paused=false,game,draw,usingPad=false;
const sounds={break:[1300,139,.14,.08],dent:[1043,586,.49,.06],brush:[178,43,.18,.04],step:[118,58,.065,.038],jump:[220,580,.125,.05],land:[180,48,.11,.062],gate:[175,87,.64,.088],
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
 kb:{sword:'J',lamp:'K',rope:'L',use:'E',help:'A D   Move      Shift   Walk      Space   Jump      J   Sword      K   Lamp      L   Rope      E   Use      Esc   Menu'},
 pad:{sword:'X',lamp:'Y',rope:'RB',use:'B',help:'Stick / D-pad    Move      A    Jump      X    Sword      Y    Lamp      RB    Rope      B    Use      Start    Menu'},
 touch:{sword:'Sword',lamp:'Lamp',rope:'Rope',use:'Enter',touch:true}
};
const mapping={ShiftLeft:'walk',ShiftRight:'walk',ArrowLeft:'left',ArrowRight:'right',KeyA:'left',KeyD:'right',ArrowDown:'down',KeyS:'down',Space:'jump',ArrowUp:'jump',KeyW:'jump',KeyJ:'sword',KeyK:'lamp',KeyL:'rope',KeyE:'use'};
const touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0;
const held=new Map(),buttons=[...document.querySelectorAll('[data-key]')];
let down={},lastMode='play',oldPad={},last=0,lag=0;
function current(){return usingPad?'pad':document.body.classList.contains('touch')?'touch':'kb'}
function change(type){
 usingPad=type==='pad';document.body.classList.toggle('touch',type==='touch')
}
change(touch?'touch':'kb');
function clear(){held.clear();down={};buttons.forEach(b=>b.classList.remove('active'))}
function press(id,action){
 if(!game||paused||game.mode!=='play'||!action)return;
 if(!held.has(id))down[action]=true;held.set(id,action);
 el('place').style.opacity='0'
}
function menu(){
 if(!game)return;
 const state=game.mode,won=state==='won',lost=state==='lost',boss=game.shop;
 clear();el('veil').hidden=state==='play'&&!paused;
 if(el('veil').hidden){el('primary').blur();return}
 el('options').hidden=false;
 el('title').textContent=won?'The bowl is safe':lost?'The wick went out':'Paused';
 el('hint').textContent=won?'The last copper bowl settles into Nayan’s loop. The workshop falls quiet. The Hollow Hands are free.':lost?'Step clear of the red ring. When the hand lands, light the lamp and slash the knot twice. Jump over the ripples.':boss?'Dodge the slam or strike just before it lands to parry. Light the lamp and attack close to the grounded hand. Cut six threads, then hold the rope to save the bowl.':'Head left to the copper workshop and enter at the sign. Let the lamp shine to reveal footholds. Hold toward an edge to climb up, or jump off the side walls. Collect all three wicks for an extra heart.';
 el('primary').textContent=won?'Return to Maru':lost?'Retry fight':'Resume';
 el('exit').textContent=won?'Rematch':boss?'Leave workshop':'Reset position';
 const keys=current()==='pad'?['Stick','A','X','Y','RB','B','↓ + A','Start']:current()==='touch'?['◀ ▶','Jump','Sword','Lamp','Rope','Enter / Talk','↓ + Jump','Ⅱ']:['A D / ← →','Space / W','J','K','L','E','↓ + Space','Esc / P'];
 el('keys').innerHTML=['Move','Jump','Sword / parry','Toggle lamp','Hold rope','Interact','Drop through','Pause'].map((v,i)=>'<div>'+v+'<kbd>'+keys[i]+'</kbd></div>').join('');
 if(!won&&!lost){
  const [hit,low]=current()==='touch'?['Sword','↓']:current()==='pad'?['X','↓']:['J','S'];
  el('keys').innerHTML+='<div>Three cuts<kbd>Hold '+hit+'</kbd></div><div>Rise / dive<kbd>'+low+' + '+hit+'</kbd></div>';
  el('hint').textContent+=' Hold '+low+' + '+hit+' on the ground until the sparks brighten, then release for a charged cut.';
 }
 el('keys').hidden=won;
 el('cycle').hidden=boss;
 el('journal').hidden=boss;
 el('journal').textContent=game.journal();
 if(game.trial){el('cycle').hidden=true;el('hint').textContent=game.trialHint(labels[current()]);el('exit').textContent='Leave trial'}
 el('hour').selectedIndex=game.street.fast&&game.street.timeChoice<0?5:game.street.timeChoice+1;
 el('sky').selectedIndex=game.street.skyChoice+1;
 el('mute').textContent=quiet?'Sound off':'Sound on';el('motion').textContent=shake?'Shake on':'Shake off';
 el('full').hidden=!document.fullscreenEnabled;
}
function pause(){if(!game||game.mode!=='play')return;paused=!paused;menu()}
function primary(){
 unlock();if(!game)return;
 if(game.mode!=='play')game.enter(game.mode==='lost');
 paused=false;lastMode=game.mode;menu()
}
function exit(){
 if(!game)return;
 game.intro=false;game.enter(game.mode==='won');paused=false;lastMode='play';menu()
}
async function fullscreen(){
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}
}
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
 if(!game||e.ctrlKey||e.altKey||e.metaKey)return;
 const k=e.code,action=mapping[k];
 if(e.target.tagName==='SELECT'&&paused&&k!=='Escape')return;
 if(!action&&!['Escape','KeyP','KeyR','Enter','KeyF','KeyM'].includes(k))return;
 if(e.target.tagName==='BUTTON'&&(k==='Space'||k==='Enter')&&!el('veil').hidden)return;
 e.preventDefault();if(e.repeat)return;change('kb');unlock();
 if(k==='KeyF'){fullscreen();return}
 if(k==='KeyM'){quiet=!quiet;game.say(quiet?'Sound off':'Sound on',1);if(paused)menu();return}
 if(k==='Escape'||k==='KeyP'){pause();return}
 if((k==='Enter'||k==='KeyR')&&(paused||game.mode!=='play')){primary();return}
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
function controller(){
 let pad;try{pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean)}catch{}
 const on=i=>!!pad?.buttons?.[i]?.pressed;
 const a=pad?.axes[0]||0,next={walk:Math.abs(a)>.34&&Math.abs(a)<.69,left:on(14)||a<-.34,right:on(15)||a>.34,down:on(13)||(pad?.axes[1]||0)>.5,
  jump:on(0),sword:on(2),lamp:on(3),rope:on(5),use:on(1),start:on(9)};
 for(const [key,val] of Object.entries(next)){
  if(val&&!oldPad[key]){
   change('pad');unlock();
   if(key==='start')pause();
   else if(paused||game.mode!=='play'){if(key==='jump')primary();else if(key==='use')exit()}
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
  const keys={};for(const k of held.values())keys[k]=true;
  lag+=dt;
  while(lag>=1/120){
   game.step(1/120,keys,down);down={};lag-=1/120
  }
  if(!shake)game.shake=0;
  const ui={...labels[current()]};
  if(ui.touch){
   ui.use=game.interaction?.label||'Talk';
   const b=buttons.find(b=>b.dataset.key==='use');
   b.textContent=ui.use.startsWith('Wait')?'Wait':ui.use==='Light lamp'?'Light':ui.use==='Lift flower'?'Lift':ui.use==='Call boy'?'Call':ui.use==='Apologise'?'Sorry':ui.use;b.style.visibility=game.interaction?'visible':'hidden';
   buttons.find(b=>b.dataset.key==='lamp').classList.toggle('lit',game.p.lit)
  }
  draw(game,ui);
  if(lastMode!==game.mode){lastMode=game.mode;menu()}
 }
 requestAnimationFrame(update)
}
async function boot(){
 const art={};
 await Promise.all(['square','workshop','rig','hands','guardians'].map(async name=>{
  const image=new Image();image.src='art/'+name+'.png';await image.decode();art[name]=image
 }));
 game=new Maru(sound);draw=makePainter(canvas,art);
 el('veil').hidden=true;draw(game,labels[current()]);requestAnimationFrame(update)
}
boot().catch(error=>{el('veil').hidden=false;el('title').textContent='Maru could not load';el('hint').textContent='Open the complete HTML file in your browser. '+error.message});
})();
