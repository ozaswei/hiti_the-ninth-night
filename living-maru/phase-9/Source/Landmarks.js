// Coordinates in the artist's western texture. The same transform is used for
// surfaces, hinges, lamps, the valley and the ground plane.
const Landmarks=(()=>{
 const sx=.876,sy=.805,base=-89;
 const wx=u=>-940+sx*u,wy=v=>base+sy*v;
 const east=u=>160+u*(1.22*2172/2715);
 // Sky at the eaves, as well as the triangular gaps between the prayer flags.
 const profile=[[0,116],[52,118],[189,76],[210,144],[333,179],[348,388],
  [406,379],[452,372],[512,347],[535,354],[581,343],[615,330],[667,352],[714,331],
  [760,350],[803,355],[837,366],[880,365],[954,381],[1028,394],[1035,255],[1038,204],[1242,96],[1482,201],[1497,240],[1516,329]];
 function skyline(x){
  const u=(x+940)/sx;
  for(let i=1;i<profile.length;i++){
   const [a,b]=profile[i-1],[l,h]=profile[i];
   if(u<=l)return wy(lerp(b,h,(u-a)/(l-a)))
  }
  return 220
 }
 // Only the distant view has a camera offset. The frontages keep their exact
 // coordinates even during a dash, a climb or a change in screen resolution.
 let relief,westSky;
 function westLayer(){
  const img=images.westSquare,g=mistSheet(img.width,img.height,true);
  g.drawImage(img,0,0);
  const imgData=g.getImageData(0,0,img.width,img.height),p=imgData.data;
  westSky=new Uint8Array(img.width*500);
  for(let u=0;u<img.width;u++){
   const h=(skyline(wx(u))-base)/sy;
   for(let v=0;v<img.height;v++){
    const i=v*img.width+u,k=4*i,r=p[k],b=p[k+2],green=p[k+1];
    const air=v<332||v<415&&u>325&&u<1050;
    let sky=air?smooth((b-r-8)/53)*smooth((b-110)/65):0;
    if(v<h-3)sky=Math.max(sky,smooth((b-143)/44));
    if(v>310&&u>325&&u<1050)sky*=1-smooth((v-h+6)/10);
    if(u>1498&&v>252)sky=1;
    if(v<500)westSky[i]=255*sky;
    // Match the neighbouring masonry's exposure, including the bright metal.
    const wall=1-sky;
    p[k]=r*(1-.082*wall)+wall*4;
    p[k+1]=green*(1-.075*wall)+wall*4;
    p[k+2]=b*(1-.025*wall)+wall*6;
    const fadeSky=sky*Math.max(1-smooth(v/98),smooth((u-1220)/277));
    const edge=smooth((u-1498)/5);
    const ground=smooth((v-778)/135)*smooth((u-1220)/249);
    p[k+3]=255*(1-fadeSky)*(1-edge)*(1-ground)*(1-smooth((v-943)/77));
   }
  }
  g.putImageData(imgData,0,0);
  Court.fittings(g,img);
  makeValley(g.canvas);
  return g.canvas
 }
 function skyAlpha(x,y){
  const u=Math.round((x+940)/sx),v=Math.round((y-base)/sy);
  if(v<0)return 1;
  if(v>=500||u<0||u>=1536)return 0;
  return westSky[v*1536+u]/255
 }
 function compose(img){
  const width=1.22*2172,extra=Math.round((160-WEST)*img.width/width);
  const frame=mistSheet(img.width+extra,img.height);
  const out=frame.canvas;
  Object.assign(out,{naturalWidth:out.width,naturalHeight:out.height,extra,east:img.width});
  frame.setTransform(out.width/span,0,0,1,-WEST*out.width/span,-high);
  frame.drawImage(img,160,high,width,img.height);
  // Both paintings extend behind the copper roof. Feather only the sky in
  // this overlap, so there is no fixed vertical line when the camera rises.
  const air=mistSheet(1490,692);
  air.drawImage(img,1376,0,1230,441,0,0,1490,692);
  air.globalCompositeOperation='destination-in';
  const fade=air.createLinearGradient(1250,0,1406,0);
  fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
  air.fillStyle=fade;air.fillRect(0,0,1490,692);
  const baseFade=air.createLinearGradient(0,641,0,692);
  baseFade.addColorStop(0,'#000');baseFade.addColorStop(1,'#0000');
  air.fillStyle=baseFade;air.fillRect(0,0,1490,692);
  frame.drawImage(air.canvas,WEST,high,1453,692);
  frame.drawImage(img,525,1083,1130,211,WEST,532,1101,218);
  const west=westLayer();
  frame.drawImage(west,WEST,base,west.width*sx,west.height*sy);
  // Local courses on the existing eastern plate. Never stamp across an opening.
  function material(x,y,w,h,fromX,fromY=y){
   frame.drawImage(img,fromX,fromY,w,h,east(x),y+high,w*.976,h)
  }
  // Continue the backdrop between the two nearest intact edges of a
  // roof detail. Follow the height of each side of the ridge independently.
  function clearSpire(u,v,r,left,right,depth=0){
   for(let j=-r;j<r;j++){
    const f=(j+r)/(2*r),x=u+j,h=lerp(left,right,f)-v;
    frame.save();
    frame.drawImage(img,u-r-3,v,2,left-v,east(x),v+high,1.35,h);
    frame.globalAlpha=smooth(f);
    frame.drawImage(img,u+r+2,v,2,right-v,east(x),v+high,1.35,h);
    frame.restore();
    if(depth){
     frame.drawImage(img,u+r+2+(j+r)%12,right,1,depth,east(x),h+v+high,1.3,depth)
    }
   }
  }
  clearSpire(856,595,17,632,632,11);
  clearSpire(1360,538,17,571,571,9);
  clearSpire(1858,694,10,713,712,4);
  clearSpire(1899,700,7,715,715,5);
  clearSpire(2147,624,11,641,643,4);
  // The front falcha has a bare ridge. Continue the brick courses behind
  // the centre, the top of the gate, and the rightmost roof.
  material(1812,748,34,46,1778);
  material(1812,794,38,6,1849);
  material(2214,729,28,31,2249);
  material(2214,760,28,6,2249);
  clearSpire(2582,484,18,518,518,8);
  return out
 }
 function seat(g){
  // Stone from the hiti retaining wall, with an unbroken cap under the roots.
  const a=images.approved;
  g.save();
  const ledge=(x,y,w,h)=>{
   g.drawImage(a,1116,749,90,35,x,y,w,h);
   g.fillStyle='#28191858';g.fillRect(x,y+h-2,w,2)
  };
  ledge(663,488,169,23);ledge(654,496,36,10);ledge(646,505,39,9);
  g.restore()
 }
 // A perspective relief in camera space. Each course of tiles and each dome
 // sample carries a depth. Reprojection is limited to the opening between houses.
 function makeValley(texture){
  const l=344,top=263,w=690,h=482;
  const g=mistSheet(w,h,true);g.drawImage(texture,-l,-top);
  const src=g.getImageData(0,0,w,h),dst=g.createImageData(w,h),parallax=new Float32Array(w*h);
  // Heights, widths and depth of the three hipped roofs, from the eaves upward.
  const roofs=[[609,168,568,94,1],[549,122,521,65,.83],[506,81,477,7,.63]];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const u=l+i,v=top+j,k=j*w+i,dx=Math.abs(u-709);
   const opening=smooth((u-(v<350?454:v<577?423:441))/31)*smooth(((v>655?922:941)-u)/31);
   const edge=opening*smooth((v-268)/42)*(1-smooth((v-684)/51));
   let z=lerp(1,.54,smooth((v-375)/220));
   // The wooded hill, stupa dome and spire lie between the snow and the town.
   const dome=1-((u-890)/29)**2-((v-464)/18)**2;
   if(dome>0&&v<=464)z=.74-.04*Math.sqrt(dome);
   else if(v>407&&v<460&&Math.abs(u-890)<11)z=.74;
   else if(v>450&&Math.abs(u-890)<94)z=.76;
   for(const [y0,r0,y1,r1,depth] of roofs){
    if(v<y1||v>y0+67)continue;
    const t=sat((y0-v)/(y0-y1)),r=lerp(r0,r1,t);
    const front=v>y0?r0*.83:r;
    const weight=1-smooth((dx-front+3)/12);
    z=lerp(z,.41-.16*depth+.036*t+.037*smooth((dx-r*.72)/(r*.28)),weight)
   }
   parallax[k]=edge*z;
   dst.data[k*4+3]=Math.round(255*edge);
  }
  // Pre-grade the two endpoints once. During movement only the projected
  // samples and the amount of cloud change.
  const cloud=new Uint8ClampedArray(src.data.length),a=src.data;
  for(let n=0;n<w*h;n++){
   const i=n*4,red=a[i],green=a[i+1],blue=a[i+2];
   const far=smooth((360-wy(top+Math.floor(n/w)))/118);
   const sky=far*Math.max(smooth((blue-red+9)/30)*smooth((blue-94)/80),smooth((Math.min(green,blue)-146)/56));
   const m=.49+.48*sky,L=(.22*red+.68*green+.1*blue)*m,shade=.76-.08*sky;
   cloud[i]=(red*(1-m)+L)*shade+6;
   cloud[i+1]=(green*(1-m)+L)*shade+12;
   cloud[i+2]=(blue*(1-m)+L)*shade+23
  }
  relief={l,top,w,h,src,dst,g,parallax,cloud,viewKey:''}
 }
 function view(){
  if(cam>0)return;
  const r=relief,travel=sat((cam-WEST)/830);
  const shift=travel*15;
  if(shift<.05)return;
  const key=[Math.round(shift*4),Math.round(rain.cover*80)].join(':');
  if(key!==r.viewKey){
   r.viewKey=key;
   const cover=rain.cover,b=r.dst.data,cloud=r.cloud;
   const a=cover>.995?cloud:r.src.data,blend=cover>=.005&&cover<=.995;
   for(let i=0;i<r.parallax.length;i++){
    const j=i*4;if(!b[j+3])continue;
    const d=r.parallax[i]*shift,k=Math.floor(d),p=j-4*k,q=d-k;
    for(let ch=0;ch<3;ch++){
     const u=p+ch,value=lerp(a[u],a[u-4],q);
     b[j+ch]=blend?lerp(value,lerp(cloud[u],cloud[u-4],q),cover):value
    }
   }
   r.g.putImageData(r.dst,0,0)
  }
  c.drawImage(r.g.canvas,wx(r.l),wy(r.top),r.w*sx,r.h*sy)
 }
 function lamps(){
  if(cam>0||night<.15)return;
  const r=relief,shift=15*sat((cam-WEST)/830);
  c.save();c.globalAlpha=night*.88;c.fillStyle='#ffc476';
  for(const [u,v] of [...Court.lights,[881,462],[899,461],[526,632],[916,625]]){
   const x=u-r.l,y=v-r.top;
   const dx=wx(u+r.parallax[y*r.w+x]*shift),dy=wy(v);
   if(u<790&&u>590)halo(dx,dy,10,.45*night,'#ff8a13');
   c.fillRect(dx-1,dy-1,1.95,2.2)
  }
  c.restore()
 }
 return {compose,seat,skyline,skyAlpha,view,lamps,wx,wy,east}
})();
