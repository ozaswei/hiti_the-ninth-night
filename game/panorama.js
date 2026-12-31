// Maru, layered in camera space. The very distant ridge has a separate
// vanishing point. Camera damping and vertical tracking stay on the street.
(()=>{
'use strict';
const {min,max,abs,sin,cos,PI}=Math;
const clamp=n=>min(1,max(0,n));
const lerp=(a,b,k)=>a+(b-a)*k;
const rim=[[0,0],[32,0],[181,101],[274,162],[284,155],[283,173],[274,185],[252,183],
 [249,227],[401,331],[410,324],[412,338],[400,359],[359,355],[333,387],[320,411],
 [346,465],[371,479],[376,554],[456,562],[516,580],[540,558],[558,553],[574,525],[590,551],[626,568],
 [662,546],[677,573],[717,578],[761,563],[776,544],[763,542],[764,535],[829,507],[843,478],[858,509],
 [921,537],[919,546],[904,547],[918,562],[955,583],[981,574],[1017,569],[1034,558],
 [1077,570],[1095,553],[1122,578],[1175,564],[1191,550],[1226,578],[1278,550],[1276,514],
 [1252,470],[1230,459],[1226,443],[1239,448],[1426,374],[1419,341],[1404,337],[1401,330],[1425,318],
 [1414,272],[1396,252],[1368,250],[1357,224],[1365,210],[1374,219],[1491,164],[1473,157],[1467,139],
 [1561,99],[1558,78],[1516,75],[1507,34],[1513,20],[1518,28],[1626,0],[1672,0],[1672,941],[0,941]];
function panorama(kit){
 const {c,art,glow,path,box,line,oval,grad}=kit,atlas=art.maru;
 let town,canopy,cloudDeck;
 if(globalThis.document?.createElement){
  town=document.createElement('canvas');town.width=1672;town.height=941;
  const h=town.getContext('2d');
  h.beginPath();for(const v of rim)h.lineTo(...v);
  h.closePath();h.clip();h.drawImage(atlas,0,0);
  // Feather the distant tree canopy into the valley. Keep the entire
  // three-tier shrine and the buildings at either end crisply in front.
  const strip=h.getImageData(390,510,856,99);
  if(strip?.data){
   for(let i=0;i<strip.data.length;i+=4){
    const local=i/4,x=390+local%856,y=510+Math.floor(local/856);
    if(x>742&&x<937)continue;
    const r=strip.data[i],b=strip.data[i+2],green=strip.data[i+1];
    const roof=clamp((r-b+12)/21)+clamp((107-green)/34);
    const edge=clamp((y-545)/55);
    strip.data[i+3]*=clamp(edge*edge*(3-2*edge)+roof*clamp((y-516)/18))
   }
   h.putImageData(strip,390,510)
  }
  // Cumulus layer uses the actual colour and silver edges of the clouds
  // over Maru. Sky blue fades away, leaving warm light on the leading rim.
  cloudDeck=document.createElement('canvas');cloudDeck.width=456;cloudDeck.height=168;
  const band=cloudDeck.getContext('2d');band.drawImage(atlas,851,247,456,168,0,0,456,168);
  const px=band.getImageData(0,0,456,168);
  if(px?.data){
   for(let j=0;j<px.data.length;j+=4){
    const x=j/4%456,y=Math.floor(j/1824);
    const edge=clamp(Math.min(x,456-x,y*2,336-2*y)/47);
    px.data[j+3]=255*edge*clamp((px.data[j]-px.data[j+2]+19)/52)
   }
   band.putImageData(px,0,0)
  }
  canopy=document.createElement('canvas');canopy.width=660;canopy.height=165;
  const a=canopy.getContext('2d');
  a.drawImage(atlas,0,0);
  const d=a.getImageData(0,0,660,165);
  if(d?.data){
   for(let k=0;k<d.data.length;k+=4){
    const x=k/4%660,y=Math.floor(k/2640),red=d.data[k],blue=d.data[k+2];
    d.data[k+3]=255*clamp((red+4-blue)/22)*clamp((159-y)/32)*clamp((x*.6+5-y)/14);
   }
   a.putImageData(d,0,0)
  }
 }
 function sky(g,clouds){
  const s=g.street,t=s.clock,z=g.zoom;
  // Compensate the inverse camera transform. A 100 px pan shifts the
  // summit by 1.8 px, never by the velocity of the foreground or its zoom.
  const mid=g.camX+720-(g.camX-210)*.018/z;
  const sy=g.camY+405-(165+(g.camY-192)*.038)/z;
  const left=mid-802/z,top=sy-260/z;
  c.drawImage(art.valley,left,top,1604/z,916/z);
  // The lower edge of the vista meets the temple as the camera climbs.
  box(left,sy+56/z,1604/z,540/z,grad(sy+56/z,sy+550/z,'#bed8ff00','#92a3c454','#7483ae1a'));
  if(cloudDeck){
   c.save();
   for(let i=0;i<3;i++){
    const size=[1,.72,1.28][i],u=s.drift*(.25+i*.047)+i*654;
    c.globalAlpha=(.24+.18*s.cloud)*(1-s.night*.8);
    const dx=((u%2700+2700)%2700)-1460;
    c.drawImage(cloudDeck,mid+dx/z,sy+(-216+i*37+6*sin(.18*t+i))/z,841*size/z,217*size/z)
   }
   c.restore()
  }
  if(clouds){
   c.save();
   for(let i=0;i<2;i++){
    c.globalAlpha=(.16+s.cloud*.47)*(1-s.night*.52);
    const dx=((s.drift*(.26+i*.19)+i*971)%1750+1750)%1750;
    for(let k=-1;k<=0;k++)c.drawImage(clouds,left+(dx+1750*k)/z,sy+(-315+67*i)/z,1751/z,260/z)
   }
   c.restore()
  }
  if(s.dawn+s.sunset>.01)box(left,-320,1604/z,1390,'rgba(246,133,62,'+.14*(s.dawn+s.sunset)+')');
  const sun=clamp((s.hour-5.5)/13.5);
  const hour=s.hour<6?s.hour+24:s.hour;
  const arc=clamp((hour-18)/12);
  c.save();c.globalAlpha=(1-s.night)*(1-.9*s.cloud);
  const xx=mid+(sun-.5)*1150/z,yy=sy+(6-125*sin(PI*sun))/z;
  glow(xx,yy,174,'#ffc776',.61);glow(xx,yy,65,'#ffbd5d',.48);oval(xx,yy,14,14,'#fff3c1');
  c.restore();
  // Evening fog drifts behind all the stepped tile silhouettes.
  for(let i=0;i<5;i++){
   const x=mid+((s.drift*.12+i*342)%1770+1770)%1770-885;
   c.save();c.translate(x,sy+90+i*10);c.scale(1,.105);glow(0,0,253,'#ffead0',.12+.25*s.fog);c.restore()
  }
  if(s.night>.01){
   c.save();c.globalAlpha=s.night;
   for(let i=0;i<112;i++)oval(mid+(i*569%1600)-800,sy-310+(i*233%301),i%3?.7:1.2,1,'#fff7e2');
   c.restore()
  }
  // Continue the right-hand roof past the frame when the camera climbs.
  if(g.camY<24){
   c.save();c.beginPath();c.moveTo(1804,2);c.lineTo(1864,-26);c.lineTo(1864,2);c.closePath();c.clip();
   c.drawImage(atlas,1566,16,98,58,1782,-33,113,57);c.restore()
  }
  c.drawImage(town||atlas,0,0,1860,975);
  // Real paving in rain. Diffuse reflections are progressively suppressed
  // in sunshine. Width of the courses increases towards the viewer.
  c.save();
  c.globalAlpha=(1-s.damp)*.36;
  box(0,741,1860,145,grad(741,880,'#754e4000','#785440','#89614f'));
  c.restore();
  if(canopy){
   c.save();c.translate(12,0);c.rotate(sin(t*1.7)*.005+s.wind*.00004);
   c.drawImage(canopy,0,0,735,172);c.restore()
  }
  c.save();
  c.globalAlpha=clamp(s.dawn+s.sunset);
  box(0,-245,1860,1270,grad(-245,894,'#9e455108','#eb773624','#ffbe5910'));
  c.globalAlpha=s.night;
  box(0,-270,1860,1300,grad(-270,955,'#06102bf9','#07132edc','#122658ce','#091c39a8'));
  const mx=mid+(arc-.5)*890/z,my=sy-(8+132*sin(PI*arc))/z;
  glow(mx,my,92,'#a4ccff',.43*s.night);
  if(mx>462&&mx<1352&&my<491)oval(mx,my,18,18,'#e9f2ff');
  c.restore();
  box(0,-290,1860,1370,'rgba(24,44,70,'+s.cloud*.34+')');
  if(s.flash)box(0,-250,1860,1220,'rgba(210,229,255,'+s.flash*.2+')');
  windows(g);veranda(g);
 }
 function windows(g){
  const s=g.street,t=s.clock,n=s.night;
  for(const [x,y,w,h] of [[100,367,38,78],[213,393,34,72],[1563,291,34,78],[1697,278,38,82],[1792,285,29,66]]){
   const near=clamp(1-Math.hypot(g.p.x-x,g.p.y-y-60)/158);
   const a=clamp(.45+.42*sin(t*.39+x)+.49*near-.48*s.wet);
   const light=clamp(n*1.23+.07+.1*sin(t*.31+x));
   c.save();c.translate(x,y);
   box(0,0,w,h,grad(0,h,'#23151a','#713621','#bf602d'));
   c.globalAlpha=light;box(3,6,w-6,h-8,grad(0,h,'#592b20','#ffc359','#d35a21'));c.globalAlpha=1;
   if(a>.35){
    const u=w/2+6*cos(.6*t+x);
    oval(u,h*.49,5.3,7,'#392124');oval(u+2,h*.78,9,15,'#40262a')
   }
   // Two hinges rotate around their exterior vertical jambs, so their
   // thickness becomes visible as the lattice opens.
   for(const side of [-1,1]){
    const u=side<0?0:w,dx=-side*w*.5*cos(a*1.86),dz=sin(a*1.86)*5;
    const pts=[[u,0],[u+dx,-dz],[u+dx,h+dz],[u,h]];
    path(pts,'#4b281d','#28181a',1.3);
    for(let j=1;j<12;j++){
     const v=j/12;line([[u,h*v],[u+dx,(h+2*dz)*v-dz]],j%2?'#241618':'#7a4229',1.7)
    }
    line([[u+dx,-dz],[u+dx,h+dz]],'#a36036',2)
   }
   c.restore();glow(x+w/2,y+h*.7,69,'#ff9a38',.26*light)
  }
  for(const [x,y,r] of [[119,674,113],[220,665,92],[946,680,128],[1808,673,127],[1760,758,94]]){
   const power=(.08+n*.48)*(.96+.04*sin(t*7+x));
   glow(x,y,r,'#ff8c23',power);
   c.save();c.translate(x,814);c.scale(.22,1);glow(0,0,100,'#ed9447',power*(.3+s.damp));c.restore()
  }
  if(n>.05){
   c.save();c.globalAlpha=n*.88;
   for(const [x,y] of [[611,680],[721,681],[924,692],[971,696],[1231,693],[1276,664],[517,680],[1148,689],[748,629]]){
    for(let i=0;i<3;i++)box(x+i*5,y,2,8,'#ffd49b');
    glow(x+6,y+5,26,'#ff9a42',.28)
   }
   c.restore()
  }
 }
 function veranda(g){
  const s=g.street,t=s.clock;
  // Cloth canopy with fixed seam and free hem. Each strip carries the
  // same incoming wave from the wind simulation.
  for(const [x,y,width,sign] of [[1618,621,244,1],[58,632,204,-1]]){
   const near=clamp(1-Math.hypot(g.p.x-x-width/2,g.p.y-60-y)/192);
   const kick=near*(g.p.cutting?7:abs(g.p.dx)*.008);
   for(let i=0;i<18;i++){
    const u=i/18,xx=x+width*u,yy=y-sign*27*u;
    const move=(4+abs(s.wind)*.035+kick)*sin(4*u+3*t)+3*sin(8*u-1.6*t);
    const ox=move*.48+s.wind*.045,w=width/18+.6;
    const dye=i%2?'#9a4023':'#dea459';
    path([[xx,yy],[xx+w,yy-1],[xx+w+ox,yy+14+move],[xx+ox,yy+16+move]],dye,'#542818',.65)
   }
  }
  // Garland, lanterns and two free lengths of drying cloth.
  for(const [x,y,w,h,hue] of [[208,500,34,74,'#d18437'],[245,504,32,58,'#7d3232'],[1586,366,32,67,'#a4512d']]){
   line([[x-5,y-2],[x+w+7,y-2]],'#49271e',2);
   let a=x;
   const cloth=c.createLinearGradient(x-4,y,x+w+6,y+3);
   [hue,'#edc08d',hue,'#642116',hue].forEach((t,k)=>cloth.addColorStop(k/4,t));
   for(let j=0;j<9;j++){
    const v=j/9,dx=x+(s.wind*.14+12*sin(t*2+x-4*v))*v;
    path([[a,y+j*h/9],[a+w,y+j*h/9],[dx+w,y+(j+1)*h/9+1],[dx,y+(j+1)*h/9+1]],cloth);
    line([[a+4,y+j*h/9],[dx+4,y+(j+1)*h/9]],'#ffd59795',1);
    if(j===8||j===6)line([[dx,y+(j+1)*h/9],[dx+w,y+(j+1)*h/9]],'#f2d891a4',1.4);
    a=dx
   }
  }
  if(s.damp>.05)for(const [x,y] of [[447,358],[397,580],[1374,475],[1421,471],[1716,610],[368,622]]){
   const u=(t*1.45+x*.13)%1;
   line([[x+u*s.wind*.023,y+u*u*128],[x+u*s.wind*.023,y+3+u*u*134]],'#fef6cd8d',1.25)
  }
 }
 function threshold(a){
  if(!a.threshold||a.indoors)return;
  const r=a.x>900;
  const x=r?1562:224,y=r?823:832,w=r?59:73;
  const d=clamp((a.y-y)/49);
  const slit=w*(.08+.92*Math.sqrt(d));
  box(x-w*.5,y-129,w,130,grad(y-129,y,'#140f10','#43281b','#985028'));
  for(const f of [-1,1]){
   const u=x+(f<0?-w*.5:slit*.5),length=(w-slit)*.5;
   if(length<1)continue;
   box(u,y-127,length,127,grad(y-127,y,'#3d2118','#853f26','#502717'));
   line([[u,y-128],[u,y]],'#d3914a',1)
  }
  // Clip the upper silhouette at the jamb before the actor goes indoors.
  c.beginPath();c.rect(x-slit/2,y-132,slit,132);c.rect(x-140,y,280,150);c.clip()
 }
 return {sky,threshold}
}
window.makePanorama=panorama
})();
