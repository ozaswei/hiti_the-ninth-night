// Western Maru. All coordinates are in the same orthographic street space as
// the playable eaves. The static masonry and distant 3D geometry are cached.
const Landmarks=(()=>{
 const join=160;
 const skyProfile=[[-1120,-13],[-995,-26],[-849,-3],[-847,12],[-819,37],[-813,86],[-812,171],[-786,218],[-785,355],[-52,355],[-50,102],[160,20],[371,102],[392,143],[401,265]];
 const opening=[[-853,46],[-831,62],[-822,101],[-822,169],[-784,217],[-812,236],[-812,383],[-774,397],[-773,532],[-65,532],[-65,393],[-88,373],[-60,342],[-60,273],[-77,258],[-60,233],[-60,155],[-42,122],[-51,107],[1,86],[2,-40],[-860,-40]];
 function aperture(g){g.beginPath();for(const [x,y]of opening)g.lineTo(x,y);g.closePath();g.clip()}
 function skyline(x){
  const a=skyProfile;
  for(let k=1;k<a.length;k++)if(x<=a[k][0]){
   const [l,h]=a[k-1],[r,j]=a[k];return h+(j-h)*(x-l)/(r-l)
  }
  return 240;
 }
 let seed=7821;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function path(g,p,fill,stroke,w=1){
  g.beginPath();for(const [x,y] of p)g.lineTo(x,y);
  if(fill){g.closePath();g.fillStyle=fill;g.fill()}
  if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
 }
 function rect(g,x,y,w,h,col){g.fillStyle=col;g.fillRect(x,y,w,h)}
 function arc(g,x,y,rx,ry,col){
  g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=col;g.fill()
 }
 function wire(g,x,y,x1,y1,col,w=1){path(g,[[x,y],[x1,y1]],null,col,w)}
 function flags(g,x,y,X,Y,n,bend){
  const at=q=>[x+(X-x)*q,y+(Y-y)*q+4*bend*q*(1-q)];
  const step=Math.hypot(Y-y,X-x)/n;
  const cloth=['#c53724','#247799','#fff1bf','#328053','#ffb039'];
  for(let i=0;i<n;i++){
   const a=at(i/n),b=at((i+1)/n),d=at((i+.8)/n);
   wire(g,...a,...b,'#5d3720',Math.max(.35,step*.086));
   path(g,[a,d,[d[0]+step*.1,d[1]+step*.94],[a[0]+step*.17,a[1]+step*.87]],cloth[i%5])
  }
 }
 function finial(g,x,y,h){
  g.save();g.translate(x,y);g.scale(h/35,h/35);
  for(const [a,r,b] of [[2,10,4],[6,8,3],[11,6,5],[16,6,2],[20,4,3],[24,3,2],[29,1.6,6]]){
   arc(g,0,-a,r,b,'#482019');arc(g,-.5,-a-.85,r*.86,b*.69,'#e89a37');arc(g,-r*.32,-a-1,r*.3,b*.61,'#ffe388')
  }g.restore()
 }
 // Build a textured hipped roof. Front and side rafters share ridge and eave vertices.
 function copperRoof(g,source){
  const x=join,cap=30,eave=105,edge=213,crest=57;
  const p=[[x-edge,eave],[x-crest,cap],[x+crest,cap],[x+edge,eave]];
  g.save();path(g,p,'#6d3121');g.clip();
  for(let tile=0;tile<3;tile++){
   g.drawImage(source,1755,814,141,66,x-edge+tile*142,cap,142.3,eave-cap)
  }
  for(let i=0;i<2;i++){
   const d=i?-1:1;
   path(g,[[x+d*crest,cap],[x+d*edge,eave],[x+d*crest*1.75,eave]],i?'#fbc26626':'#4914105e');
   wire(g,x+d*crest,cap,x+d*crest*1.75,eave,'#74381c',4);
   wire(g,x+d*crest,cap,x+d*crest*1.75,eave,'#efb979',1);
  }
  g.restore();path(g,p,null,'#633321',5);path(g,p,null,'#edb478',1.4);
  for(const s of [-1,1]){
   flags(g,x,cap-22,x+s*205,94,19,12);
   finial(g,x+s*205,103,16)
  }
  rect(g,x-edge,eave,edge*2,6,'#421f19');rect(g,x-edge,eave,edge*2,1.8,'#d29261');
  for(let i=x-210;i<x+212;i+=12)arc(g,i,eave+2,4.3,2.3,'#8f4a30');
  finial(g,x,cap+1,32)
 }
 function compose(img){
  const height=img.height,extra=Math.round((join-WEST)*img.width/(span+WEST-join));
  const out=document.createElement('canvas');out.width=img.width+extra;out.height=height;
  Object.assign(out,{naturalWidth:out.width,naturalHeight:height,extra,east:img.width});
  const g=out.getContext('2d',{alpha:false});
  g.setTransform(out.width/span,0,0,1,-WEST*out.width/span,-high);
  const width=span+WEST-join;
  g.drawImage(img,join,high,width,height);
  // Same sky rows and brick courses on either side of the new street.
  g.save();g.translate(2*join,0);g.scale(-1,1);g.drawImage(img,join,high,width,height);g.restore();
  // Reuse a cloud bank from above the ridge, with sky continuing to the
  // existing eastern skyline. Cut around the house and projecting balconies.
  const dome=mistSheet(1430,1080);
  dome.drawImage(img,1386,0,964,525,0,0,1430,1080);
  const warmth=dome.createLinearGradient(0,330,0,1054);
  warmth.addColorStop(0,'#6baef300');warmth.addColorStop(.56,'#bfdeff35');warmth.addColorStop(.88,'#ffe0bcaa');
  rect(dome,0,0,1430,1080,warmth);
  const fade=dome.createLinearGradient(1120,0,1280,0);
  fade.addColorStop(0,'#000');fade.addColorStop(1,'#0000');
  dome.globalCompositeOperation='destination-in';rect(dome,0,0,1430,1080,fade);
  g.save();g.beginPath();g.rect(WEST,high,1280,high*-1+112);g.clip();g.drawImage(dome.canvas,WEST,high);g.restore();
  g.save();aperture(g);g.drawImage(dome.canvas,WEST,high);g.restore();

  g.save();
  path(g,[[WEST,-12],[-994,-27],[-846,-4],[-819,37],[-813,88],[-823,155],[-786,218],[-811,240],[-811,342],[-781,391],[-776,528],[WEST,529]],'#6c3829');g.clip();
  g.translate(WEST,0);g.scale(-1,1);g.drawImage(img,-width,high,width,height);g.restore();
  // Match the shop silhouette as the previous painting continues east.
  g.save();g.beginPath();g.moveTo(-54,105);g.lineTo(160,34);g.lineTo(160,377);g.lineTo(-53,377);g.closePath();g.clip();
  g.translate(2*join,0);g.scale(-1,1);g.drawImage(img,join,high,width,height);g.restore();
  // The copper shop joins on a single timber frame. Use a carved central gateway
  // instead of two identical copies of half a merchandise display.
  g.drawImage(img,2126,888,211,179,join-63,344,126,184);
  // Continuous courses over the entrance, including the two load-bearing lips.
  g.drawImage(img,38,862,113,14,join-58,318,116,14);
  g.drawImage(img,36,886,158,38,join-85,342,170,38);
  rect(g,-58,375,436,2,'#482319');
  // This corner is under the same fascia as the rest of the shopfront.
  for(const s of [-1,1]){
   rect(g,join+s*145-5,101,10,11,'#55321c');
   rect(g,join+s*145-4,102,2,11,'#b56935')
  }
  copperRoof(g,img);
  // Replace the specific extra gajurs with their adjacent sky/roof materials.
  const copy=(l,y,w,h,x,Y)=>g.drawImage(img,(l-join)*img.width/width,y-high,w*img.width/width,h,x,Y,w,h);
  copy(947,51,37,38,976,51);
  copy(1511,-13,42,39,1466,-13);
  copy(2033,144,66,25,1951,144);
  copy(2191,64,24,36,2242,64);
  // Centre the falcha ornament directly over the stairs.
  copy(1905,199,32,53,1931,199);finial(g,1950,255,43);
  seed=7821;prepareValley();

  // Preserve a clear sky behind the moving panorama.
  return out
 }
 function seat(g){
  g.save();
  const blocks=['#987455','#a98261','#8e674f','#987052'];
  for(let k=0;k<2;k++)for(let i=0;i<6;i++){
   const x=664+i*28;
   rect(g,x,489+11*k,28,11,'#553d32');
   rect(g,x+.8,489+11*k,26.6,9.9,blocks[(i+3*k)%4]);
   rect(g,x+1,489+11*k,26,1,'#d4ac83');
   rect(g,x+2,495+11*k,14,2,'#452b1b1f')
  }
  path(g,[[664,488],[679,478],[828,478],[832,488]],'#c19c74','#503829',1);
  for(let j=0;j<6;j++){
   const x=664+j*28;rect(g,x,488,27.6,3.5,'#b18e6e');rect(g,x,488,27,1,'#f7d297')
  }
  for(let i=0;i<2;i++){
   rect(g,664-9*i,497+i*8,37,10,'#806049');
   rect(g,664-9*i,497+i*8,37,2.5,'#d6b58f')
  }
  g.save();g.globalCompositeOperation='soft-light';g.globalAlpha=.44;
  g.drawImage(images.courtyard,510,1032,164,21,665,488,167,22);g.restore();
  for(let i=0;i<5;i++)path(g,[[741+6*i,469],[730+14*i,479],[694+25*i,482],[733+14*i,481]],'#714427','#482919',.9);
  g.restore()
 }
 // Solids use metres in local X (across), Y (away) and Z (up).
 // The same oblique projection is used for the colonnade, its rails and roof hips.
 function model(g,x,y,scale,angle){
  const co=cos(angle),sn=sin(angle);
  const project=([a,b,z])=>[x+scale*(a*co-b*sn),y-scale*(z+.116*(a*sn+b*co))];
  const face=(p,color,border,w=.036)=>path(g,p.map(project),color,border,w*scale);
  const beam=(a,b,col,d=.08)=>wire(g,...project(a),...project(b),col,d*scale);
  function box(l,r,b,h,z,t,front,side,top){
   const near=[[l,b,z],[r,b,z],[r,b,t],[l,b,t]];
   face([[l,b,z],[l,h,z],[l,h,t],[l,b,t]],side);
   face(near,front);
   if(top)face([[l,b,t],[r,b,t],[r,h,t],[l,h,t]],top)
  }
  function roof(w,d,z,t,r,k){
   const a=[-w,-d,z],b=[w,-d,z],c=[-w,d,z],e=[-r,-k,t],f=[r,-k,t],h=[-r,k,t];
   face([a,c,h,e],'#773324','#43212a');
   face([a,b,f,e],'#b95937','#54212a');
   g.save();g.clip();
   const l=project(a),right=project(b),m=project(e);
   g.globalAlpha=.63;
   g.drawImage(images.courtyard,1756,807,154,66,l[0]-2,m[1]-4,right[0]-l[0]+4,l[1]-m[1]+6);g.restore();
   for(const [u,v,j,n,N]of [[a,b,e,f,Math.floor(17*w)],[a,c,e,h,Math.floor(d*14)]]){
    const lineAt=(a,b,t)=>a.map((x,i)=>lerp(x,b[i],t));
    for(let i=0;i<12;i++){
     const q=i/12;beam(lineAt(u,j,q),lineAt(v,n,q),'#5c2926',.05);
     beam(lineAt(u,j,q+.013),lineAt(v,n,q+.013),'#ef9c60',.027)
    }
    for(let i=0;i<N;i++){
     const q=i/N;
     beam(lineAt(u,v,q),lineAt(j,n,q),i%2?'#733325':'#9e4c34',.041);
     const at=lineAt(u,v,q),end=at.slice();end[2]-=.23+.06*sin(i*2.1);
     beam(at,end,i%3?'#b51426':'#f74425',.13)
    }
    beam(u,v,'#36151a',.16);beam(u,v,'#f1ac70',.053)
   }
   for(const [s,q] of [[a,e],[b,f],[c,h]]){
    beam(s,q,'#59291b',.22);beam(s,q,'#f6b470',.067);
    beam(s,[s[0]*1.016,s[1]*1.02,z+.28],'#a56b3b',.13);
   }
   beam(e,f,'#d88951',.15)
  }
  return {project,face,beam,box,roof}
 }
 function kastha(g,x,y,k){
  const {box,roof,beam,project}=model(g,x,y,k,.165);
  for(let j=0;j<4;j++){
   const z=j*.17,r=7.28-j*.16;
   box(-r,r,-r*.72,r*.72,z,z+.17,'#846652','#493b3a','#d4a681')
  }
  for(const [w,d,b,t,r,h] of [[6.79,4.82,.68,4.6,4.88,6.3],[5.05,3.48,7.24,9.72,2.7,11.13],[2.76,2,11.21,12.78,.26,14.1]]){
   const num=b<1?12:8;
   box(-w,w,-d,d,b,b+.22,'#4c261f','#35202a','#8a4728');
   box(-w+.32,w-.32,-d*.5,d,b+.22,t,'#39222a','#211c29','#362328');
   if(b<1){
    box(-1.32,1.32,-d*.53,-d*.49,b+.24,t-.27,'#170f18','#25100e');
    box(-.79,.79,-d*.55,-d*.53,b+.24,t-.84,'#867562','#371416','#b79674');
    box(-.79,.79,-d*.58,-d*.56,b+.24,b+1.02,'#d39a6a','#524134','#d6b18a');
    for(const s of [-1,1])beam([s*.34,-d*.64,b+.22],[s*.34,-d*.64,t-.68],'#491e17',.14)
   }
   for(let i=0;i<=num;i++){
    const u=w*(i*2/num-1);
    if(b<1&&i===num/2)continue; // Leave the through passage open.
    box(u-.1,u+.1,-d-.08,-d+.18,b,t,'#713b28','#30151d');
    beam([u,-d-.11,b+.2],[u,-d-.11,t],'#e39351',.045);
    for(const f of [-1,1])beam([u,-d,t-.54],[u+.28*f,-d-.37,t],'#54251c',.11);
    if(b<1){
     for(const z of [b+.24,b+.45,t-.32])box(u-.15,u+.15,-d-.15,-d+.19,z,z+.09,'#ae6a3e','#512c21','#cd925e')
    }
    if(i===num||b<1)continue;
    const a=u+.25,c=u+2*w/num-.25;
    box(a,c,-d+.56,-d+.62,b+.24,t-.34,'#af5628','#3a1920');
    for(let l=1;l<6;l++)beam([a+(c-a)*l/6,-d+.53,b+.24],[a+(c-a)*l/6,-d+.53,t-.34],'#59271d',.045)
   }
   for(let j=0;j<=7;j++){
    const v=-d+2*d*j/7;box(-w-.12,-w+.12,v-.1,v+.1,b,t,'#4f2a21','#311b1d')
   }
   for(const z of [b+.35,b+.97,t-.23,t]){
    if(b<1&&z<b+1){
     for(const s of [-1,1])beam([s*w,-d-.1,z],[s*2,-d-.1,z],'#331d1c',.132)
    }else beam([-w,-d-.1,z],[w,-d-.1,z],'#331d1c',.132);
   }
   for(let j=0;j<26;j++){
    const u=w*(j/13-1);
    beam([u,-d,t-.46],[u,-d-.57,t-.08],'#7a412a',.084)
   }
   for(let i=0;i<w*11;i++){
    const u=-w+i*.182;if(b<1&&Math.abs(u)<2)continue;
    beam([u,-d-.12,b+.19],[u,-d-.12,b+.98],'#974f31',.061)
   }
   roof(w+1.05,d+.86,t,h,r,r*.7);
   if(r>.5){
    box(-r,r,-r*.7,r*.7,h,h+.95,'#f7d5ae','#a15b39','#713629');
    for(let u=-r+.64;u<r;u+=1.45)box(u-.24,u+.24,-r*.71,-r*.70,h+.13,h+.78,'#653021','#4d221b')
   }
  }
  for(let i=0;i<5;i++){
   const span=2.17-.08*i;
   box(-span,span,-6.55+.22*i,-4.21,i*.132,(i+1)*.132,'#644339','#532c21','#c09571')
  }
  for(const s of [-1,1]){
   const [a,b]=project([s*1.87,-5.2,1.44]);finial(g,a,b+k*.74,k*1.27)
  }
  finial(g,x,y-k*14.06,k*1.36)
 }
 function stupa(g,x,y,k){
  const {box,project}=model(g,x,y,k,.2);
  box(-6,6,-2,2,0,.64,'#e9c496','#8a5242','#fff2cc');
  const dome=(x,y,r,h)=>{
   const grad=g.createLinearGradient(x-r,y,x+r,y);
   grad.addColorStop(0,'#efd2a3');grad.addColorStop(.34,'#fffde7');grad.addColorStop(1,'#b6b3b1');
   g.beginPath();g.ellipse(x,y,r,h,0,pi,2*pi);g.fillStyle=grad;g.fill()
  };
  dome(x,y-.58*k,k*3.45,k*3.07);
  box(-.95,.95,-.95,.95,3.34,5.13,'#fbe177','#b37322','#efb348');
  for(const f of [-1,1]){
   const [u,v]=project([f*.45,-1,4.14]);
   arc(g,u,v,k*.31,k*.13,'#fdf6eb');arc(g,u,v,k*.11,k*.13,'#171831');
   wire(g,u-k*.29,v-.16*k,u+k*.29,v-.22*k,'#4b2415',.57);
   const a=x+f*k*4.45;
   path(g,[[a-k,y-.63*k],[a-.49*k,y-5.44*k],[a+.55*k,y-5.44*k],[a+k,y-.63*k]],'#fff6e3','#98785c',.52);
   finial(g,a,y-5.42*k,1.14*k);
   wire(g,a-k,y-k*1.2,a+k,y-k*1.2,'#b03a26',k*.16);
  }
  for(let i=0;i<13;i++){
   const r=k*(1.33-.076*i),v=y-(5.23+i*.292)*k;
   arc(g,x,v,r,.27*k,'#643c24');arc(g,x,v-.15*k,r,.17*k,'#ffd660')
  }
  finial(g,x,y-8.88*k,k*1.85);
  for(const f of [-1,1])flags(g,x,y-9*k,x+f*6.4*k,y-1.4*k,17,4);
 }
 let ranges,city,temple;
 function prepareValley(){
  ranges=mistSheet(1510,521);city=mistSheet(1460,332);temple=mistSheet(750,640);
  // Nested ridge displacements keep the skyline stable as the camera moves.
  const a=ranges;
  for(let j=0;j<5;j++){
   const ridges=[];
   // Each band has a different skyline and a light-facing snow lip.
   for(let x=0;x<=1510;x++){
    const q=x+131*j;
    const y=93+sin(q*.009)*22+cos(q*.017)*22+sin(q*.045)*10+sin(q*.137)*3+sin(q*.47)*1.4+2*rnd()+j*46;
    ridges.push(y);
   }
   path(a,[[0,521],...ridges.map((y,x)=>[x,y]),[1510,521]],['#a3bbde','#82a4c6','#6e92ae','#547b98','#456780'][j]);
   for(let x=0;x<1510;x+=2){
    const y=ridges[x];
    if(!j){
     const z=16+8*sin(.095*x)+10*sin(.167*x)+11*rnd(),light=y-ridges[Math.max(0,x-5)];
     path(a,[[x,y-.7],[x+3,ridges[Math.min(x+3,1510)]-.5],[x-11,z+y]],light>0?'#e3eef9':'#fff8ef')
    }
    for(let l=0;l<24;l++)rect(a,x+rnd()*2,y+1+rnd()*78,.6+rnd()*2,1+rnd()*2,rnd()<.5?'#d2e9f21b':'#19345023')
   }
  }
  // Allow room above the hill for all thirteen rings and the spire.
  const g=city;g.save();g.translate(0,32);
  // Distant terraced housing, mottled woodlands and slender roof spires.
  for(let i=0;i<17300;i++){
   const x=rnd()*1460,y=109+rnd()*145+11*cos(.03*x);
   const r=1+rnd()*2.4;
   arc(g,x,y,r*1.5,r,['#5d7868','#456971','#6e7e67','#527359','#79815d'][i%5]);
   if(i%3!==1)continue;
   rect(g,x,y,1.85*r,1.49*r,['#a49489','#c8b19e','#edc196','#729196','#775647'][i%5]);
   rect(g,x,y,2*r,.89,'#925645');rect(g,x+.6,y+1,r*.67,.75,'#533638')
  }
  for(let i=0;i<3900;i++){
   const x=(rnd()-.5)*338,y=50+.0036*x*x+rnd()*76;
   arc(g,681+x,y,1+rnd()*4,2+rnd()*5,['#436255','#4f7354','#647342','#527359','#748451'][i%5]);
  }
  stupa(g,681,50,6.55);
  for(const [x,y,r]of [[191,204,5.8],[820,217,4.1],[297,206,3.6],[625,208,4.74]])kastha(g,x,y,r);
  g.save();g.globalCompositeOperation='source-atop';rect(g,0,-32,1460,332,'#adc0d341');g.restore();g.restore();
  const k=temple;k.scale(2,2);kastha(k,187,294,15.5);
 }
 function valley(g,camera,lit){
  const shift=camera-WEST;
  g.save();aperture(g);
  const x=-470+shift*.032;
  const z=valley.layer??=mistSheet(973,540);
  const stamp=[lit,Math.round(shift*1.4),Math.round(night*180),Math.round(rain.cover*120)].join('/');
  if(stamp===valley.stamp){g.drawImage(z.canvas,-930,0);g.restore();return}
  valley.stamp=stamp;z.clearRect(0,0,973,540);
  z.save();z.translate(930,0);
  z.drawImage(ranges.canvas,-1027+shift*.118,89);
  z.drawImage(city.canvas,-956+shift*.062,205);
  z.drawImage(images.courtyard,76,1087,1210,72,-930,452,971,84);
  const groundLight=z.createLinearGradient(0,452,0,535);
  groundLight.addColorStop(0,'#f3b79393');groundLight.addColorStop(.45,'#fbb57835');groundLight.addColorStop(1,'#8d563511');
  rect(z,-930,452,971,84,groundLight);
  arc(z,x,470,151,9,'#3f1c224d');
  z.drawImage(temple.canvas,x-187.5,170,375,320);
  if(lit){
   z.globalCompositeOperation='source-atop';
   rect(z,-930,0,975,540,'rgba(61,83,114,'+rain.cover*.48+')');
   rect(z,-930,0,975,540,'rgba(6,17,42,'+night*.74+')');
   z.globalCompositeOperation='source-over';
   if(night>.11){
    z.save();z.globalAlpha=night*.9;
    for(let i=0;i<124;i++){
     const u=-930+(i*86.72+shift*.062)%976,y=357+75*sin(i*13.6)**2;
     if(Math.abs(u-x)>117)rect(z,u,y,1.8,1.6,'#ffbb70')
    }
    for(const [y,s] of [[283,22],[336,37],[433,27]])for(let i=-1;i<=1;i++){
     const p=x+i*s+9;arc(z,p,y,2.3,4.6,'#ffb850')
    }
    z.restore()
   }
  }
  z.restore();g.drawImage(z.canvas,-930,0);g.restore()
 }
 function view(){if(cam<0)valley(c,cam,true)}
 function reflection(g){valley(g,WEST,false)}
 return {compose,skyline,seat,view,reflection};
})();
