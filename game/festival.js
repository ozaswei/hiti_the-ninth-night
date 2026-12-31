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
  const elder=s.people[18];
  if(!g.story&&p.y>711){
   for(const [i,a] of [elder].entries())if(a.alpha>.7&&!a.reaction&&!g.lore[i]){
    mark(a.x,a.y-122+4*sin(g.time*3),10,ink,gold,1.7);oval(a.x,a.y-122+4*sin(g.time*3),3,3,gold)
   }
   if(!g.lore[0]&&abs(p.x-elder.x)<323&&!(s.speech?.until>s.clock))tag('Aju  ·  Story',elder.x,681,gold)
  }
  for(let i=0;i<gates.length;i++)if(g.lore[i]){
   const x=gates[i],y=794;
   ribbon(x,y,g.time);
   const power=g.seals[i];
   c.save();c.globalAlpha=power;
   glow(x,y-18,102,blue,.55);oval(x,y-26,44,62,null,blue,1.5);
   for(let j=0;j<16;j++)mark(x+43*cos(j*.393+g.time),y-26+62*sin(j*.393+g.time),2,blue);
   figure(6,x,y+7,87,1);
   c.restore();
   if(abs(p.x-x)<175&&p.y>766)tag('Blue ribbons  ·  Dusk',x,638,blue)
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
 function circle(x,t,v){
  const hue=v>=1?gold:blue;
  glow(x,850,108,hue,.32);oval(x,878,92,12,'#23cabb3f',hue,2);
  for(let i=0;i<12;i++)mark(x+85*cos(t+PI*i/6),878+10*sin(t+PI*i/6),4,hue);
  lantern(x,797+7*sin(4*t),1.28);
  meter(x-39,758,78,6,min(1,v),[gold,'#d85922'],1)
 }
 function vision(g){
  const t=g.trial,time=t.clock;
  box(0,0,1860,1047,grad(0,945,'#271531dc','#0a0e23a1','#06132457'));
  const wind=-1;
  for(let j=0;j<82;j++){
   const x=230+((j*391+time*wind*93+77000)%1420),y=252+((149*j+time*68)%620);
   oval(x,y+4*sin(time+j),3,1.5,'#ff9f4bd1')
  }
  for(let j=0;j<14;j++){
   const x=275+j*101,y=730-22*cos(j);
   glow(x,y,42,'#ffac3a',.5);lantern(x,y,.53)
  }
  for(const j of [0,1,2,3,4,5,6,7]){
   const side=j<4?-1:1;
   attendant(g.street,j%4,930+side*(430+j%4*48+11*sin(j+time)),828,'talk',time,-side,.72)
  }
  {
   const chase=t.phase==='trail',x=t.dancer?.x??552;
   const step=t.dancer?.step||0,leap=abs(sin(step));
   const testing=t.phase==='test'&&t.action;
   const q=testing?cap((t.time-t.hit+.5)/.5):0;
   const recovery=testing?cap((t.time-t.hit)/.4):0;
   const rise=4*q*(1-q),brace=sin(PI*recovery);
   const y=877-(testing?rise*(t.action==='jump'?110:64):leap*23);
   glow(x,747,189,'#bd2916',.59);oval(x,880,100-rise*42,10,'#00091b9f');
   body.streamer(t.fabric,x-19,y-93,128,10,'#af2719','#ffb957',-.29,-1,881,g.street.night);
   body.streamer(t.fabric,x-14,y-95,99,7,'#391b32','#eead4d',-.13,-.55,881,g.street.night);
   const accent=testing?rise:leap;
   const frame=t.result?0:accent>.73?2:accent>.31?1:0;
   figure(frame,x+rise*39,y,234,1,sin(step)*.049+.14*rise-.16*brace);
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
   ribbon(x,778,time);c.restore();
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
  const hue=gold;
  panel(396,23,650,125,'#081526f2',hue);
  label('MAJIPA    /    MEMORY OF THE DANCE',721,49,15,hue);
  label(t.name,720,86,33,pale,true,true);
  const target=4;
  if(t.phase==='trail')label('Follow the lamp trail    ·    '+Math.ceil(22-t.time)+' s',720,124,19,pale);
  else{
   label('Recognition',646,122,18,pale);
   for(let i=0;i<target;i++)mark(744+i*29,122,9,i<t.score?gold:ink,gold,1)
  }
  if(t.result){
   panel(383,207,674,163,ink,hue);
   const won=t.result==='won';label(won?rewards[t.i]:'The vision fades',720,262,35,gold,true,true);
   label(won?('Your parry now protects you for longer.'):'Your clue stays with you. The trial can be repeated.',720,317,20,pale)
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
