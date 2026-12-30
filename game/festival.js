// Festival visions seen through Nayan's lamp. All coordinates are in Maru.
(()=>{
'use strict';
const {abs,sin,cos,PI,min,max}=Math;
const cap=n=>min(1,max(0,n)),mix=(a,b,u)=>a+(b-a)*cap(u);
const pale='#fff0cd',gold='#ffcb70',blue='#84fff2',ink='#071627',red='#fa5943';
const {gates,names,rewards,route}=window.Maru.festival;
function makeFestival(kit,town,body,uiKit){
 const {c,oval,line,box,glow,grad,path,art,lantern}=kit;
 const {label,mark,panel,meter,tag}=uiKit;
 function blossom(x,y,s=1){
  c.save();c.translate(x,y);c.scale(s,s);glow(0,0,43,'#83e8fd',.42);
  for(let j=0;j<7;j++){c.rotate(PI*2/7);oval(0,-9,5.1,10.2,'#fffcec','#7cb9c3',.7)}
  oval(0,0,5,5,'#f88527');c.restore()
 }
 function ribbon(x,y,t){
  line([[x-14,y-9],[x+14,y-9]],gold,3);
  for(const side of [-1,1]){
   const pts=[];
   for(let j=0;j<8;j++)pts.push([x+side*6+sin(t*4-j*.62)*j,y-8+5*j]);
   line(pts,'#122c68',9);line(pts,'#6bcfff',5);line(pts,'#daffff',1)
  }
 }
 function signs(g,ui){
  const s=g.street,p=g.p;
  if(g.trial){vision(g);return}
  // A stepped stone basin and a continuous stream beside the water route.
  c.save();c.globalAlpha=.91;
  for(let i=0;i<3;i++)box(487+i*6,840-i*7,132-i*12,7,i===1?'#625b62':'#302b39');
  oval(553,828,50,6,'#4b8d9c','#cda87a',2);
  box(538,785,28,41,'#594d4a');oval(552,786,17,16,'#8c7461','#433641',2);
  for(const v of [-1,1]){oval(552+v*6,784,4,4,'#cfb289');oval(552+v*6,784,2,2,ink)}
  oval(552,792,6,4,ink);line([[552,793],[552,820],[553,828]],'#a4e9fc',3);
  oval(553,828,9+5*sin(g.time*8),2.4,null,'#c8f7ff');c.restore();
  if(p.reveal){
   c.save();c.globalAlpha=p.reveal;
   glow(p.x+p.face*16,p.y-44,78+g.spectral*167,'#ffb438',.22);
   oval(p.x,p.y,66+g.spectral*111,11,'#fca63728');
   c.restore()
  }
  if(g.ghost>.01){
   c.save();c.globalAlpha=.68*g.ghost;const y=790+7*sin(g.time*2);
   glow(1040,y-36,87,'#5edcd9',.6);
   path([[1011,y],[1028,y-52],[1033,y-73],[1047,y-73],[1052,y-38],[1070,y],[1043,y-12]],'#14243d');
   oval(1040,y-68,12,16,'#88cbd7');oval(1044,y-70,2,2,ink);
   for(let i=0;i<8;i++)oval(1040-18*i,y+7*i,7,2,'#acfef9');
   c.restore()
  }
  const elder=s.people[18],seller=s.people[13];
  if(!g.story&&p.y>711){
   for(const [i,a] of [elder,seller].entries())if(a.alpha>.7&&!a.reaction&&!g.lore[i]){
    mark(a.x,a.y-122+4*sin(g.time*3),10,ink,gold,1.7);oval(a.x,a.y-122+4*sin(g.time*3),3,3,gold)
   }
   if(!g.lore[0]&&abs(p.x-elder.x)<323&&!(s.speech?.until>s.clock))tag('Aju  ·  Story',elder.x,681,gold)
  }
  for(let i=0;i<2;i++)if(g.lore[i]){
   const x=gates[i],y=794;
   i?blossom(x,y,.68):ribbon(x,y,g.time);
   const power=g.seals[i];
   c.save();c.globalAlpha=power;
   glow(x,y-18,102,blue,.55);oval(x,y-26,44,62,null,blue,1.5);
   for(let j=0;j<16;j++)mark(x+43*cos(j*.393+g.time),y-26+62*sin(j*.393+g.time),2,blue);
   if(!i)figure(6,x,y+7,87,1);else blossom(x,y-24,1.46);
   c.restore();
   if(abs(p.x-x)<175&&p.y>766)tag(i?'White parijat  ·  Night':'Blue ribbons  ·  Dusk',x,638,blue)
  }
 }
 const rects=[[8,9,404,410],[427,11,384,407],[833,0,396,420],
  [9,473,375,351],[396,474,437,347],[836,414,382,382],
  [34,848,328,406],[437,849,348,405],[852,849,380,405]];
 function figure(i,x,y,h,face,tilt=0){
  const [sx,sy,sw,sh]=rects[i],w=h*sw/sh;
  c.save();c.translate(x,y);c.rotate(tilt);c.scale(face,1);
  c.drawImage(art.guardians,sx,sy,sw,sh,-w/2,-h,w,h);c.restore()
 }
 function attendant(s,id,x,y,role,step,face=1,scale=1){
  town.villager({id,x,y,stride:step,action:role,alpha:1,v:role==='walk'?65:0,scale,face,raincoat:0,cover:0},s)
 }
 function entry(g){
  const t=g.trial.time,s=g.street,b=cap((t-2.9)/1.82),under=cap((t-4.7)/.86);
  const x=900,y=871;
  // Lift from a timber cradle as the carriers duck under the frame.
  if(under<.96){
   c.save();c.globalAlpha=1-under;
   for(const dx of [-97,97]){
    line([[x+dx,y-2],[x+dx,671],[x+dx-14,654]],'#371e20',11);
    line([[x+dx+3,y-2],[x+dx+3,671]],'#b47b42',3);
    line([[x+dx-17,y],[x+dx+17,y]],'#814734',10)
   }
   line([[x-107,701],[x+107,701]],'#61351f',10);
   line([[x-107,697],[x+107,697]],gold,2);c.restore()
  }
  oval(x,y,227,12,'#040c1fad');
  // Friends accompany the carriers from the cup to the raised frame.
  for(const side of [-1,1]){
   const a=x+side*mix(202,47,b);
   attendant(s,side===1?1:11,a+side*mix(43,80,b),y-5,b?'walk':'talk',t*7,-side,1.16);
   if(under<.94)attendant(s,side===1?1:12,a+5*sin(5*t),y+6*under,b?'walk':'drink',b?t*7:t,-side,1.22)
  }
  const e=g.trial.elephant;
  costume({...e,x,phase:t,backPhase:t-.3},t,-152*(1-under),under);
  label(t<2.9?'“They had been drinking that night,” Tara remembers.':'“Their friends held the cloth up for them.”',930,491,24,pale,true,true)
 }
 function costume(e,t,raise=0,feet=1){
  const dir=e.turn<.5?-e.dir:e.dir;
  const speed=cap(abs(e.v)/330),yaw=abs(cos(PI*e.turn));
  c.save();c.translate(e.x,879);c.scale(dir,1);
  oval(0,1,105,10,'#050a20a8');
  // Four human legs. Each planted foot travels backwards at carrier speed.
  const lean=e.tilt*39;
  for(const front of [false,true]){
   const phase=front?e.phase:e.backPhase+.76;
   const center=(front?45:-49)*(.6+.4*yaw);
   const pelvisY=-51+e.sway*.5+(front?lean:-lean)+1.8*sin(phase*2);
   if(feet>0)for(const j of [0,1]){
    const f=(phase/(2*PI)+.5*j)%1;
    const stride=(f<.5?.5-2*f:(1-cos((f-.5)*2*PI))*.5-.5);
    const lift=f<.5?0:sin(2*PI*f);
    const x=center+stride*(12+34*speed)+(j*2-1)*7;
    const y=-3-lift*(3+14*speed);
    const knee=[mix(center,x,.43)+9+lift*5,(y+pelvisY)/2-4*lift];
    const pts=[[center,pelvisY],knee,[x,y],[x+8,y]];
    line(pts,'#301927',11);line(pts,j?'#e09b59':'#ac603a',7);
    line([[center,pelvisY],knee],'#f3ddb4',13)
   }
  }
  c.translate(0,-26+e.sway+raise);c.rotate(e.tilt);
  c.scale(.76+.24*yaw,1);
  const wave=sin(t*3.5-e.backPhase*.4);
  line([[-86,-59],[-105,-34],[-114-9*wave,-9],[-122-14*wave,-5]],'#ffdfa2',3);
  oval(-122-14*wave,-5,5,9,'#64221c');
  // Clip out the atlas feet so only the two pairs above touch the stones.
  c.save();c.beginPath();c.rect(-123,-218,255,1+218);c.clip();
  c.drawImage(art.guardians,11,476,365,301,-106,-176,213,178);c.restore();
  // Embroidered hem and tassels follow the weight transfer between partners.
  const hem=[];
  for(let j=0;j<=21;j++)hem.push([-98+j*8.15,-9+3*sin(j*.72+t*4)]);
  line(hem,'#f8e3be',12);line(hem,'#af3624',6);line(hem,gold,2);
  for(let j=1;j<21;j+=4)oval(hem[j][0],hem[j][1]+6,3,5,gold,ink,.7);
  oval(75,-149,4,6,'#fbebb6','#8f3025');oval(75,-149,1.7,3.7,ink);
  const swing=4*sin(t*3.7)+e.tilt*37;
  const trunk=[[95,-94],[98,-79],[100+swing*.55,-64],[95+swing,-53],[89+swing*1.7,-55-wave*7]];
  c.lineJoin='round';c.lineCap='round';
  line(trunk,'#9a6244',12);line(trunk,'#fcdfbf',10);line(trunk,'#fff1d9',4);c.restore()
 }
 function procession(g){
  const t=g.trial,e=t.elephant,s=g.street;
  if(t.phase==='entry'){entry(g);return}
  if(t.phase==='trail'){attendant(s,12,465,863,'torch',0);return}
  const face=e.turn<.5?-e.dir:e.dir,step=e.phase;
  attendant(s,11,e.x+face*146,868,'torch',step,face,1.03);
  attendant(s,3,e.x-face*157,866,'perform',step-.4,face,.92);
  costume(e,t.clock);
  if(t.phase==='test'&&t.beacon)circle(t.beacon,t.clock,t.focus/.45,true)
 }
 function circle(x,t,v,white=false){
  const hue=v>=1?gold:blue;
  glow(x,850,108,hue,.32);oval(x,878,92,12,'#23cabb3f',hue,2);
  for(let i=0;i<12;i++)mark(x+85*cos(t+PI*i/6),878+10*sin(t+PI*i/6),4,hue);
  if(white)blossom(x,797+7*sin(4*t),1.35);else lantern(x,797+7*sin(4*t),1.28);
  meter(x-39,758,78,6,min(1,v),[gold,'#d85922'],1)
 }
 function vision(g){
  const t=g.trial,time=t.clock;
  box(0,0,1860,1047,grad(0,945,t.i?'#070e39da':'#271531dc','#0a0e23a1','#06132457'));
  const wind=t.i?1:-1;
  for(let j=0;j<82;j++){
   const x=230+((j*391+time*wind*93+77000)%1420),y=252+((149*j+time*68)%620);
   oval(x,y+4*sin(time+j),3,1.5,t.i?'#a2f9faad':'#ff9f4bd1')
  }
  for(let j=0;j<14;j++){
   const x=275+j*101,y=730-22*cos(j);
   glow(x,y,42,'#ffac3a',.5);lantern(x,y,.53)
  }
  for(const j of [0,1,2,3,4,5,6,7]){
   const side=j<4?-1:1;
   attendant(g.street,j%4,930+side*(430+j%4*48+11*sin(j+time)),828,'talk',time,-side,.72)
  }
  if(t.i)procession(g);
  else{
   const chase=t.phase==='trail',x=chase?Math.max(354,t.runner-214):t.phase==='ready'?mix(1126,552,t.time/2.1):552;
   const leap=abs(sin(time*5.4)),q=t.phase==='test'?cap((t.time-(t.hit-.48))/.48):0;
   const action=t.phase==='test'&&abs(t.time-t.hit)<.36;
   const y=879-(chase?leap*25:action?82*sin(q*PI):3*sin(time*4));
   glow(x,747,189,'#bd2916',.59);oval(x,880,100,10,'#00091b9f');
   figure(t.result?0:chase?1+(leap>.77):action?2:leap>.61?1:0,x,y,234,1,sin(time*4)*.049);
   const boy=chase?Math.max(491,t.runner):1434;
   figure(chase&&abs(t.runner-route[0][t.steps])>4?1+6+(sin(time*17)>0):6,boy,874-abs(sin(time*9))*10,112,chase?1:-1);
   if(t.action==='guard')circle(t.beacon,time,t.focus/.26);
   if(t.phase==='test'&&t.action!=='guard'&&t.time>=t.hit-.1){
    const size=cap((t.time-t.hit+.1)*3);
    line([[572,865],[572+size*1120,865]],t.success?blue:red,6);
    glow(576+size*1112,865,57,'#ff6937',.6)
   }
  }
  if(t.phase==='trail')for(let j=t.steps;j<3;j++){
   const x=route[t.i][j];c.save();c.globalAlpha=j===t.steps?1:.3;
   if(t.i)blossom(x,811,1.2);else ribbon(x,778,time);c.restore();
   if(j===t.steps)oval(x,876,75,9,null,blue,2)
  }
 }
 function overlay(g,ui){
  const t=g.trial,d=g.story;
  if(d){
   const l=d.lines;
   box(0,0,1440,810,'#00081762');
   panel(232,173,976,352,'#091425fa',gold);
   label(l[0].toUpperCase()+'     /     '+(d.page-1)+' OF 4',720,219,18,gold);
   label(l[1],720,271,36,pale,true,true);
   const words=l[d.page].split(' ');let row='',y=335;
   c.font='600 24px system-ui,sans-serif';
   for(const word of words){
    if(c.measureText(row+word).width>864){label(row.trim(),720,y,24);row='';y+=37}
    row+=word+' '
   }
   label(row.trim(),720,y,24);
   label((ui.touch?'Next':ui.use)+'   ·   '+(d.page===5?'Remember the clue':'Continue'),720,481,20,blue);
   return
  }
  if(!t)return;
  const hue=t.i?blue:gold;
  panel(396,23,650,125,'#081526f2',hue);
  label(t.i?'KILAGAL    /    MEMORY OF THE PROCESSION':'MAJIPA    /    MEMORY OF THE DANCE',721,49,15,hue);
  label(t.name,720,86,33,pale,true,true);
  const target=t.i?3:4;
  if(t.phase==='trail')label('Follow the lamp trail    ·    '+Math.ceil(22-t.time)+' s',720,124,19,pale);
  else{
   label('Recognition',646,122,18,pale);
   for(let i=0;i<target;i++)mark(744+i*29,122,9,i<t.score?gold:ink,gold,1)
  }
  if(t.result){
   panel(383,207,674,163,ink,hue);
   const won=t.result==='won';label(won?rewards[t.i]:'The vision fades',720,262,35,gold,true,true);
   label(won?(t.i?'Jump a second time in the air to dash.':'Your parry now protects you for longer.'):'Your clue stays with you. The trial can be repeated.',720,317,20,pale)
  }else if(t.phase==='test'&&!t.i&&t.action){
   const n=cap((t.hit-t.time)/1.1);
   oval(720,259,57,57,'#0d1429e6',t.success?gold:blue,2);
   oval(720,259,57+63*n,57+63*n,null,gold,3);
   label(t.success?'✓':t.action.toUpperCase(),720,259,21,t.success?gold:pale)
  }
 }
 return {signs,overlay}
}
window.makeFestival=makeFestival
})();
