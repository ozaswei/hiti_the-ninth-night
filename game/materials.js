// Actors use local coordinates from the pavement up. Each garment is built
// from elliptical sections with a moving centre, taper, hem and roll.
(()=>{
'use strict';
const {abs,min,max,sin,cos,PI,hypot}=Math;
const clamp=v=>max(0,min(1,v));
function materials(kit){
 const {art,c,oval,path,line,grad}=kit;
 const map=new Map();
 // Repeatedly filtering the whole costume for a six-pixel shoe is
 // particularly expensive on software renderers and mobile devices.
 function mip(src,x,y,w,h,dw,dh){
  if(!globalThis.document?.createElement)return [src,x,y,w,h];
  const mini=document.createElement('canvas');mini.width=dw;mini.height=dh;
  const ctx=mini.getContext('2d');ctx.imageSmoothingQuality='high';
  ctx.drawImage(src,x,y,w,h,0,0,dw,dh);return [mini]
 }
 const shoe=mip(art.attire,942,733,309,115,70,30);
 const grip=mip(art.attire,568,1022,226,155,42,31);
 const faces=Array.from({length:12},(_,i)=>mip(art.cast,i%4*217,Math.floor(i/4)*217,217,217,94,94));
 function palette(base){
  if(!map.has(base)){
   const v=parseInt(base.slice(1),16);
   map.set(base,[.4,.68,1,1.19,.84,.54].map(f=>{
    const channel=u=>min(255,Math.round(6+(u&255)*f));
    return 'rgb('+[channel(v>>16),channel(v>>8),channel(v)].join(',')+')'
   }))
  }
  return map.get(base)
 }
 function fabric(x,w,color){
  const g=c.createLinearGradient(x-w,0,x+w,0);
  palette(color).forEach((v,i)=>g.addColorStop([0,.17,.48,.67,.83,1][i],v));return g
 }
 function wrap(rows,color,swing,pleats=0){
  const mid=rows[rows.length>>1];
  const at=([x,y,r],q)=>{
   const theta=q*PI-PI/2,z=cos(theta)*r*.52;
   const fold=pleats?cos(theta*pleats+swing)*.055:0;
   return [x+r*sin(theta)*(1+fold),y+z*.23+fold*z+swing*sin(theta)]
  };
  const low=rows.at(-1),steps=12;
  const outline=rows.map(v=>at(v,0));
  for(let k=1;k<steps;k++)outline.push(at(low,k/steps));
  outline.push(...rows.slice().reverse().map(v=>at(v,1)));
  path(outline,fabric(mid[0],mid[2],color),'#251623b8',.79);
  if(pleats)for(let i=1;i<8;i++){
   const u=i/8;
   path([at(rows[0],u-.06),at(mid,u),at(low,u),at(low,u+.052),at(mid,u+.03)],i%2?'#230e2060':'#ffdc9438')
  }
  return Array.from({length:9},(_,k)=>at(low,k/8))
 }
 function hinge(a,b,length,sign){
  const x=b[0]-a[0],y=b[1]-a[1],d=hypot(x,y);
  const h=sign*min(length*.83,Math.sqrt(max(0,length**2-d*d*.25)))/max(d,6);
  return [(a[0]+b[0])*.5+y*h,(a[1]+b[1])*.5-x*h]
 }
 function span(a,b,r1,r2,col,roll){
  const dx=b[0]-a[0],dy=b[1]-a[1],h=hypot(dx,dy);
  c.save();c.translate(...a);c.rotate(Math.atan2(-dx,dy));
  const wall=fabric(0,r1,col);
  c.beginPath();c.moveTo(-r1,0);c.quadraticCurveTo(-r1*.86,-1.65*r1,r1,0);
  c.lineTo(r2,h);c.quadraticCurveTo(0,h+r2*.82,-r2,h);
  c.closePath();c.fillStyle=wall;c.fill();c.strokeStyle='#25122263';c.lineWidth=.75;c.stroke();
  if(roll){
   for(let k=0;k<3;k++)line([[-r2,h-1-2.2*k],[0,h-3.3*k],[r2,h-2-1.7*k]],k===0?'#ffdfa267':'#3e17153d',1.24)
  }
  c.restore()
 }
 function legs(a,b,dir,facing,shade,near,heel,pants){
  const knee=hinge(a,b,18.8,dir),tone=near?pants:pants[1]==='4'?'#39232c':'#ae7854';
  span(a,knee,6.3,5.4,tone,true);span(knee,b,5.3,3.1,tone,true);
  c.save();c.translate(...b);c.rotate(heel);c.drawImage(...shoe,-4.2,-2.5,13.7,6.7);c.restore()
 }
 function arm(a,b,bend,near,jacket,skin){
  const e=hinge(a,b,15.5,bend);
  span(a,e,5.25,3.98,jacket,true);
  span(e,b,3.25,1.97,near?'#bf7745':'#90502e',false);
  c.save();c.translate(...b);c.rotate(Math.atan2(b[1]-e[1],b[0]-e[0]));
  c.drawImage(...grip,-4,-3.2,8.6,6.35);c.restore()
 }
 function skirt(a,y,step,sweep,dance,soak,base,trim){
  const w=13+abs(step)*4+(dance?9:0),hem=y+30+soak-abs(sweep)*.16;
  const edge=wrap([[0,y-6,9],[1,y+3,12],[sweep*.55,y+16,w*.92],[sweep,hem,w]],
    a.id%3?'#28202a':base,sweep*.19,11);
  for(const [d,hue] of [[1,'#c03623'],[3.1,'#d69e50'],[5,'#933b28']])line(edge.map(([x,y])=>[x,y-d]),hue,d===1?2:1)
 }
 function coat(a,x,y,neck,skirt,sweep,base,cloud){
  const elder=a.id===18,smith=a.id===12,back=(a.body?.depthTurn||0)<-.55;
  const linen=elder||smith?'#d6b385':base;
  const r=10+1.6*abs(a.body?.depthTurn||0),roll=(a.body?.twist||0)*1.4;
  if(!skirt){
   const edge=wrap([[0,y-7,9],[0,y,11],[sweep*.5,y+9,12]],linen,sweep*.15,6);
   line(edge,'#fccf8e88',.8)
  }
  wrap([[x,neck-1,4.5],[x,y-22,r],[x*.7,y-14,r*.97],[0,y-1,9]],linen,roll,5);
  if(!back){
   line([[x+6,neck+4],[x*.65,y-18],[-6,y-5]],'#3419158e',2.1);
   line([[x+6,neck+4],[x*.65+1,y-18],[-5,y-5]],'#f8d39c',1.1)
  }
  wrap([[0,y-5,9],[0,y-3,10],[.3,y-1,10]],skirt?'#d8af71':'#8b2116',roll*.6);
  if(smith||elder){
   const pts=[[x-6,neck],[x-12,y-21],[-12,y+3],[-1,y+8],[x-2,y-18]];
   path(pts,fabric(x-7,8,smith?'#603528':'#733728'),'#361a17',.7);
   for(let j=0;j<3;j++)oval(x-4-j*.65,y-15+j*6,.75,.8,'#d6a663')
  }
  if(elder){
   const drift=sweep*.85;
   wrap([[x-7,neck,3.7],[x-6,y-24,9],[x-8,y-18,8],[-9,y,6],[-13+drift,y+14,5]],'#b67935',-1,6);
   for(let i=0;i<5;i++)line([[-17+drift+i*2,y+12+i*.35],[-18+drift+i*2,y+17+i%2]],'#eeb764',.77);
   line([[x-10,neck+1],[x-8,y-21],[-11,y-9],[-16+drift,y+11]],'#efd080',1.1)
  }
  if(cloud>.06)path([[x-9,neck+5],[x+7,neck+5],[9,y-5],[-9,y]],'rgba(16,24,52,'+cloud*.45+')')
 }
 function head(a,x,y,skirt,phase,bow,duck,fear){
  const i=[8,11,5,6,10,5,8,9,8,7,10,11,6,5,9,10,11,7,4][a.id]??11;
  const away=clamp((-(a.body?.depthTurn||0)-.37)*2.3);
  c.save();c.translate(x+1.7,y+1);
  c.rotate(.04*sin(phase)+.31*bow+.36*duck-.21*fear+(a.emotion==='sad'?.25:0));
  const w=a.child?24:20,h=a.child?24:i===4?23:21;
  const a0=c.globalAlpha;
  c.drawImage(...faces[i],-w*.49,-h+2,w,h);
  if(away>.01){
   c.globalAlpha=a0*away;
   oval(0,-9,8.9,9.1,fabric(0,10,'#231b1b'));
   if(skirt)oval(-3,-7,6.3,5.7,fabric(-3,6,'#36201d'));
   else if(!a.child)path([[-9,-13],[-9,-20],[6,-21],[9,-13]],fabric(0,9,'#31242b'),'#20171b')
  }
  c.restore()
 }
 function cane([x,y],step){
  const toe=x+6+step*6;
  line([[x,y],[toe,0]],'#3b170f',3);line([[x+1,y+2],[toe+1,-1]],'#d29750',.85);
  oval(x,y,3,2.5,'#c49453','#552911',.8);oval(toe,-1,2.2,1.3,'#421f12')
 }
 return {arm,legs,skirt,coat,head,cane}
}
window.makeMaterials=materials
})();
