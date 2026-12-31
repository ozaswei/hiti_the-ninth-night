// Handheld objects are drawn in the resident's local space. The same
// shapes follow dropped items through the air and onto the paving.
(()=>{
'use strict';
const {sin,cos,max,PI}=Math,ink='#361c19',gold='#ffc672';
window.makeItems=function makeItems(kit){
 let c;
 const tiles=new Map();
 function begin(x,y,angle=0,size=1){
  c=kit.c;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size);
  c.lineJoin=c.lineCap='round'
 }
 function finish(fill,edge,w){
  if(fill){c.closePath();c.fillStyle=fill;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 // Points can include a quadratic control or a pair of cubic controls.
 function shape(fill,edge,w,...p){
  c.beginPath();c.moveTo(...p[0]);
  for(let i=1;i<p.length;i++){
   const v=p[i];
   if(v.length===2)c.lineTo(...v);
   else if(v.length===4)c.quadraticCurveTo(...v);
   else c.bezierCurveTo(...v)
  }
  finish(fill,edge,w)
 }
 const line=(col,w,...p)=>shape(null,col,w,...p);
 function oval(x,y,r,h,col,edge=null,w=1,angle=0){
  c.beginPath();c.ellipse(x,y,r,h,angle,0,2*PI);finish(col,edge,w)
 }
 function ramp(g,colors){
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
 }
 const lin=(x,y,u,v,...colors)=>ramp(c.createLinearGradient(x,y,u,v),colors);
 const rad=(x,y,r,...colors)=>ramp(c.createRadialGradient(x,y,0,x,y,r),colors);
 const metal=(l,r)=>lin(l,0,r,0,'#743415','#df7826','#ffdf92','#ce6b22','#743111','#9e461b','#ffb751');
 // Cache repeated fine details at four times display size. Rims, swinging
 // highlights, bending bristles and the flame still move independently.
 function detail(key,l,t,width,height,draw){
  if(!globalThis.document?.createElement){draw();return}
  let tile=tiles.get(key);
  if(!tile){
   tile=document.createElement('canvas');
   tile.width=width*4;tile.height=height*4;
   const scene=c;
   c=tile.getContext('2d');c.scale(4,4);c.translate(-l,-t);c.lineCap=c.lineJoin='round';
   draw();c=scene;tiles.set(key,tile)
  }
  c.drawImage(tile,l,t,width,height)
 }
 function pot(x,y,kind,scale=1,turn=0){
  begin(x,y,turn,scale);
  const copper=kind==='copper';
  const glint=-4.6+2.4*sin(turn);
  const body=copper?
   lin(-13,-2,13,2,'#6d2a12','#bd531e','#ffad49','#ffdb8d','#dc671d','#a33d13','#652313','#b1501d','#ff9e39'):
   rad(glint,-6,19,'#f6b97b','#d37a49','#a34a2d','#72331e','#4a231d');
  oval(0,10,7.5,2.4,copper?metal(-7,7):'#82361f',ink,.8);
  shape(body,ink,1.08,[-7,-17],[-4,-11.5,-6,-9.8],[-16,-6,-15,6,-6.5,10.4],
   [-4,11.6,4,11.6,6.5,10.4],[15,6,16,-6,6,-9.8],[4,-11.5,7,-17]);
  // The lower bowl catches the dark street and a narrow band of warm light.
  shape(lin(0,-1,0,11,'#581a0c00','#61210d60','#330d10b3','#ffc37c45'),null,0,
   [-13,-1],[0,1.5,13,-1],[13.4,6,8.7,11.2,0,11.2],[-8.7,11.2,-13.4,6,-13,-1]);
  for(const z of [-13,-10,6,8]){
   const r=z<0?(z===-13?5:6.1):z===6?11:9.3;
   line(copper?'#5d240e':'#62261b',1.5,[-r,z],[0,z+3.2,r,z]);
   line(copper?metal(-r,r):'#da7d49',.75,[-r,z-.5],[0,z+2.65,r,z-.5])
  }
  if(copper){
   line('#fff4bdcc',1.2,[glint-2,-8],[glint-6,-5,glint-5,-2,glint-5,.5]);
   line('#ffda98',.8,[6,-7],[11,-4,10,1]);
   oval(glint,-4.3,1.2,2.9,'#fff8cecf',null,0,.21);
   for(let j=-3;j<=3;j++)oval(j*3.05,3.6-.15*j*j,.62,.75,'#ffd67b')
  }else{
   for(let j=0;j<26;j++){
    const dx=10*sin(83*j),dy=5.2*cos(19*j);
    oval(dx,dy,.42,.22,j%3?'#f5a37980':'#57231f8a')
   }
   line('#fff3bd88',1.15,[-9,-5],[-11,-2,-10,1])
  }
  oval(0,-17,8.5,2.9,copper?metal(-8,8):'#ce7641',ink,.86);
  oval(0,-17,6.9,1.65,lin(0,-18,0,-15,'#24151c','#8c4224'));
  line(copper?'#ffe69c':'#fdb479',.92,[-7,-16.1],[-3,-14.3,2,-14.7]);
  c.restore()
 }
 function handLight(x,y,lit,scale=.66,angle=0){
  begin(x,y,angle,scale);
  const lean=sin(angle),lift=sin(36*angle+.24*y);
  if(lit)kit.glow(0,1,60,'#ff8518',.29+.04*lift);
  oval(0,-16.6,4.75,5,null,ink,2.5);oval(0,-16.6,4.75,5,null,metal(-5,5),1.4);
  oval(0,-12.4,3,2.3,metal(-3,3),ink,.8);
  shape(lit?rad(-1,2,12,'#fffbd3','#ffbd3c','#eb610c','#69220e'):
   lin(-9,0,9,0,'#2b2028','#80716b','#47373b','#211d2b'),ink,1.4,
   [-10,-7],[10,-7],[8.7,10],[-8.7,10]);
  if(lit){
   // The wick stays in the oil cup while the flame leans opposite a swing.
   const tip=-3.2*lean,top=-5.4+lift;
   shape(lin(0,-5,0,8,'#fffcdc','#fffac5','#fff2a4','#ef7720'),null,0,
    [0,8],[-6,5,-1,1,tip,top],[tip+3,-.8,6,6,0,8]);
   oval(0,4,2.5,3.6,'#ffffdc');kit.glow(0,1,19,'#ffbe51',.34)
  }
  oval(0,9,5,1.9,metal(-5,5),ink,.85);
  for(const sign of [-1,1]){
   line('#fffaed77',1.1,[sign*6.4,-4],[sign*6,5]);
   for(const d of [4,9.5]){
    const v=[[sign*d,-8],[sign*d*.91,11]];
    line(ink,2.1,...v);line(sign<0?'#fcb54d':'#bc6223',1,...v)
   }
  }
  shape(metal(-12,12),ink,1.23,[-12,-7],[-6,-8,-4,-13],[4,-13],[6,-8,12,-7],[11,-5],[-11,-5]);
  for(let i=-2;i<=2;i++)oval(i*2.9,-8.1,.77,.75,lit?'#ffe49a':ink);
  shape(metal(-11,11),ink,1.2,[-9,9.2],[9,9.2],[11.5,14],[0,16,-11.5,14]);
  line(gold,.97,[-10,12],[0,13.5,10,12]);c.restore()
 }
 function broom(x,y,a){
  begin(x,y,a);
  const bend=-5*sin(a);
  oval(bend,1,11.5,2.15,'#32171066');
  line(ink,3.8,[0,-52],[0,-12]);line('#ac602e',2.6,[0,-52],[0,-12]);
  line('#f7c577',.75,[-.66,-52],[-.66,-12]);
  for(const z of [-49,-37,-25])line('#693317',1,[-1.5,z],[1.5,z+.5]);
  shape(lin(-9,0,9,0,'#81401b','#f5be63','#bd8034','#703615'),ink,.72,[-2,-19],[2,-19],
   [3,-11,8+bend,1],[bend,3,bend-8,1],[-3,-10,-2,-19]);
  for(let j=-9;j<=9;j++){
   line(['#dba853','#ffd886','#a45e25','#ba752d'][(j+9)%4],.86,
    [j*.2,-16],[j*.35,-6,bend+j,.7+1.5*cos(j*15)])
  }
  for(let n=0;n<4;n++)line(n===0?ink:n%2?'#8b2716':'#e96625',1.4,[-3,-18+n],[3,-17+n]);
  c.restore()
 }
 const fruit=[
  ['#ffe88c','#fc7e32','#be311a','#690f15'],
  ['#fff09d','#ffbe34','#ed7511','#94370b'],
  ['#fff7a5','#bcce56','#769433','#424917'],
  ['#ffb983','#ef6443','#a82226','#620e18']
 ];
 function goods(x,y,i,flower=false,size=1){
  begin(x,y,0,size);
  const kind=Math.abs(i|0)%4;
  detail((flower?'bloom':'fruit')+kind,-10,-12,20,22,()=>{
   if(flower){
    const warm=kind%2;
    oval(0,0,7,7,warm?'#ae5111':'#9c3110','#74250b',1);
    for(let layer=0;layer<3;layer++){
     const n=12-3*layer;
     for(let k=0;k<n;k++){
      const a=2*PI*k/n+.25*layer+.25*kind,u=(5.42-1.83*layer)*cos(a),v=(5.42-1.83*layer)*sin(a);
      const col=(warm?['#eca010','#ffc427','#ffeb87']:['#dc5108','#ff8714','#ffbf37'])[layer];
      oval(u,v,2+.46*cos(11*k),1.53,col,'#af46089a',.52,a);
      oval(u-.38,v-.65,1.26,.45,'#ffe79fc0',null,0,a)
     }
    }
    oval(0,0,7.4,7.4,rad(-2,-4,11,'#ffea7b66','#ffbf0e00','#b84d0080','#532307b0'));
    oval(-.4,-.8,1.45,1.1,'#ffe59a')
   }else{
    const color=rad(-3,-3.6,10.7,...fruit[kind]);
    if(kind===1)oval(0,.15,6.7,6.46,color,'#733615',.75);
    else shape(color,'#5a2617',.85,[0,-5.2],[-7.8,-9.7,-8.5,.8,-4.6,5.2],
     [-2.6,7.5,0,5.8],[3,7.6,5,4.5],[9,-1,6.2,-9.5,0,-5.2]);
    for(let j=0;j<15;j++)oval(5*cos(51*j),3.4*sin(21*j),.19,.23,'#fdf39d8a');
    oval(-3.25,-2.85,1.63,.89,'#fff6b7d1',null,0,-.86);
    line(ink,1.34,[0,-4.6],[.27,-8,-1.5,-10]);
    shape(lin(1,-10,1,-6,'#c2cd54','#577629','#233719'),'#34431a',.65,
     [0,-7],[2.35,-11,7,-8.5],[4.6,-5.6,0,-7])
   }
  });
  c.restore()
 }
 function basket(x,y,angle,count){
  begin(x,y,angle);
  const cane=lin(-20,0,20,0,'#6d3619','#d19451','#e4ab5c','#af6d2c','#80401a','#492117');
  const hoop=[[-16,0],[-16,-24,16,-24,16,0]];
  line(ink,4.2,...hoop);line(cane,2.96,...hoop);line('#ffce75',.72,[-15,-3],[-13,-18,-1,-18]);
  oval(0,-2,20,4.2,'#522a15',cane,1.85);
  c.restore();
  // Use the same produce during collection. The contents settle slightly
  // toward the low side of the basket, within the walls of the rim.
  for(let j=0;j<count;j++){
   const u=count<4?(j-(count-1)/2)*9:(j%4-1.5)*8.8;
   const dx=u+1.8*sin(angle),dy=-5+1.9*sin(j*4)-7*Math.floor(j/4);
   goods(x+dx*cos(angle)-dy*sin(angle),y+dx*sin(angle)+dy*cos(angle),j,false,.91)
  }
  begin(x,y,angle);
  detail('weave',-23,-5,46,25,()=>{
   shape(lin(-19,0,19,0,'#5b2a13','#995520','#c17936','#8e491f','#512519'),ink,1.24,
    [-20,-2],[0,2,20,-2],[14,15],[0,18,-14,15]);
   for(let j=-5;j<=5;j++)line('#5a2915',1.88,[j*3.55,-1],[j*2.63,15.57]);
   for(let j=0;j<6;j++)for(let k=-5;k<=5;k++){
    const stride=(18-j*.9)/5.5,u=k*stride,v=1.1+j*2.48+2*(1-k*k/25);
    line((j+k)%2?'#86451e':'#e1a055',1.83,[u-.61*stride,v],[u,v-.56,u+.54*stride,v-.19]);
    line('#ffe6a780',.52,[u-.53*stride,v-.54],[u+.32*stride,v-.9])
   }
   for(const [r,v] of [[20,-2],[14.4,14.8]]){
    line(ink,3.75,[-r,v],[0,v+3.6,r,v]);
    line(lin(-r,0,r,0,'#8b451b','#edb367','#b37031','#703617'),2.6,[-r,v],[0,v+3.6,r,v]);
    for(let n=-r+1;n<r-1;n+=3.47){
     const h=v+1.8*(1-n*n/(r*r));line('#fde2949a',.91,[n-1,h+.9],[n,h-1])
    }
   }
  });
  c.restore()
 }
 function umbrella(x,y,angle,scale,hue){
  begin(x,y,angle);
  c.scale(max(.02,scale),1);
  detail('canopy'+hue,-46,-19,92,33,()=>{
   const edges=[-43,-26,0,26,43],ridge=[-38,-16,0,16,38];
   oval(0,8,42.5,3,'#24151ecc');
   for(let j=0;j<4;j++){
    const left=edges[j],right=edges[j+1],mid=(left+right)*.5;
    const panel=[[0,-13],[ridge[j],-11,left,10],[mid,4,right,10],[ridge[j+1],-11,0,-13]];
    shape(hue,ink,1.35,...panel);
    shape(lin(0,-13,mid*.5,9,'#ffefc589','#ffdabb2f','#41152712','#13092067','#0a0a229f'),null,0,...panel);
    line('#ffde9bd1',.91,[left,9],[mid,3.2,right,9]);
    line('#fff4c592',.74,[0,-12],[ridge[j],-10,left,9]);
    line('#ffedd447',1.43,[0,-12],[(ridge[j]+ridge[j+1])*.5,-10,mid,4]);
    oval(left,10,1.12,1.45,'#f6c375',ink,.55)
   }
   oval(43,10,1.12,1.45,'#f6c375',ink,.55);
   oval(0,-13.9,2.3,3.2,metal(-2,2),ink,.79);
   line('#fcde9a',.98,[-4,-12],[4,-12])
  });
  for(let i=-2;i<3;i++){
   const u=i*15+6*sin(angle*29+i),v=-6+u*u*.0058;
   oval(u,v,1.38,.45,'#ebf5ff94',null,0,u*.021)
  }
  c.restore()
 }
 function hammer(x,y,angle){
  begin(x,y,angle+.31);
  line(ink,5.25,[0,6],[0,-21]);line('#a75424',3.7,[0,6],[0,-21]);
  line('#ffbc66',1,[-1.1,6],[-1.1,-19]);
  for(let j=0;j<3;j++)line('#672c15',1,[-1.6,-6-j*1.6],[1.7,-5.5-j*1.6]);
  const glint=-16+2.3*sin(angle);
  shape(lin(-9,0,9,0,'#566065','#ffdec2','#9b765b','#6c4b3d','#4b4745','#e1a571'),ink,1.16,
   [-9,-19],[-7,-20],[4,-20],[5,-19],[10,-19.5],[10,-12],[5,-12.5],[3,-12],[-5,-12.5],[-9,-14]);
  shape(lin(0,glint-3,0,glint+3,'#ffdf9955','#ffffff00','#1c1216aa'),null,0,
   [-8,-19],[9,-19],[9,-12.6],[-8,-14]);
  line('#fff3c9',.84,[-7,-19],[3,-19]);line('#ffe3bc',1,[9,-19],[9,-13]);
  oval(0,-16,1.3,1.3,gold,ink,.48);c.restore()
 }
 return {pot,handLight,broom,goods,basket,umbrella,hammer}
};
})();
