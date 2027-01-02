// Kayan, age 15. Build the approved wardrobe in the original skeleton's
// rest space. Each detail level is constructed only on first use.
const Kayan=(()=>{
function wardrobe(m){
 const tau=2*Math.PI,clamp01=x=>Math.max(0,Math.min(1,x)),rise=(x,l,r)=>smooth((x-l)/(r-l)),mix=(x,y,z)=>x+(y-x)*z;


  if(m.p.length!==16364*3)throw Error("Unrecognized character geometry");
  let p=Array.from(m.p),n=Array.from(m.n),w=Array.from(m.w),indices=[],mat=[],uv=[];
  const shade=(c,f=1)=>c.map(e=>Math.min(255, Math.round(f*e)));
  const cream=[209,185,149],ivory=[219,196,159],linen=[201,180,145],fold=[184,152,119],
   dusk=[31,37,50],ink=[21,24,30],upper=[27,27,32],red=[168,42,42];
  const putTri=(i,j,k,rgb,tex=0,st=[0,0,0,0,0,0])=>{
   indices.push(i,j,k);mat.push(...rgb,tex);uv.push(...st)
  };
  for(let v=0;v<p.length/3;v++){
   const o=3*v,x=p[o],y=p[o+1],z=p[o+2],side=Math.sign(x);
   const inPart=(a,b)=>v>=a&&v<=b;
   // The dark waistcoat sits over the shoulder and opens down the chest.
   if(inPart(3785,4137)||inPart(14817,14972)||inPart(16226,16363)){
    let up=rise(z,1.18,1.289),q=rise(-y,.041,.080)*(1-.84*up),r=Math.abs(x);
    p[o]=x-side*q*(.037+.007*Math.sin(12*z));
    p[o+1]=(y-.034*q)*(.89+.11*rise(z,.981,1.022));
    if(inPart(3785,4137))p[o+2]=z-.018*(1-rise(z,.981,1.058));
   }
   if(inPart(1166,1502)){
     if(y<0)p[o+2]-=.032*rise(z,1.26,1.32)*(1-rise(Math.abs(x),.036,.060));
     const narrow=rise(Math.abs(x),.043,.106)*(1-rise(z,1.18,1.28));
     p[o]=x*(1-.19*narrow);
     p[o+1]=y*(1-.26*narrow);
    }
    if(inPart(1889,2206)||inPart(3554,3784)){
     const drape=1-rise(z,.706,.888);
     p[o]=x*(1+.062*drape);p[o+1]=y*(1+.07*drape);
     if(inPart(2058,2206)||inPart(3679,3784)){
      p[o+2]+=drape*.041*((x+.055)/.235);
      p[o+1]-=.004*drape
     }
     if(y<0){const radius=.129+.018*drape; p[o+1]=Math.max(p[o+1],-.119+.38*(p[o+1]+.119)); p[o+2]-=.012*drape*rise(-y,.085,.16);}
    }
    // Subtle gathering in the linen at the knee/ankle.
   if(inPart(14973,15645)){
    const q=rise(z,.2,.6),cx=side*(.100-.009*q),cy=-.024*Math.sin(Math.PI*clamp01((z-.1)/.78));
    const scale=1-.075*q+.024*Math.sin(82*z+6*x)*Math.sin(34*z);
    p[o]=cx+(x-cx)*scale;p[o+1]=cy+(y-cy)*(1-.053*q)
   }
  }
  for(let j=0;j<m.i.length;j+=3){
    const v=m.i[j],a=m.i[j+1],b=m.i[j+2],r=j/3*4,old=Array.from(m.m.slice(r,r+3)),tex=m.m[r+3];
    const inPart=(lo,hi)=>v>=lo&&v<=hi;
    const [x,y,z]=[0,1,2].map(d=>(p[v*3+d]+p[a*3+d]+p[b*3+d])/3);
    // Omit the old cap, necklace, hardware, utility props and dangling belt trim.
    if(inPart(4314,5125)||inPart(5844,6104)||inPart(10034,10337)||inPart(10667,13030)||inPart(15646,16133)||inPart(388,1165))continue;
    let rgb=null,k=1;
    if(inPart(86,301))rgb=fold;
    if(inPart(388,515))rgb=[165,127,91];
    if(inPart(516,643))rgb=[225,196,153];
    if(inPart(848,1003))rgb=[183,142,99];
    if(inPart(1166,1502)){rgb=ivory;k=.81+.2*rise(z,.966,1.055)-.07*rise(z,1.242,1.319)}
    if(inPart(1503,1888)){rgb=inPart(1503,1600)||inPart(1696,1793)?[214,184,140]:ivory}
    if(inPart(1889,2206)){rgb=inPart(2058,2206)?ivory:cream;k=.8+.199*rise(.89-z,0,.078)}
    if(inPart(2207,2446)){rgb=inPart(2207,2266)||inPart(2327,2386)?[196,165,127]:[209,185,145]}
    if(inPart(3554,3784))rgb=[180,147,111];
    if(inPart(3785,4137))rgb=dusk;
    if(inPart(4138,4313)||inPart(5126,5697))rgb=upper;
    if(inPart(5698,5843))rgb=[48,40,38];
    if(inPart(13031,13365))rgb=old[0]===255?[206,69,44]:old[0]===245?[185,52,41]:old[0]===131?[112,26,36]:old[0]===154?[144,31,34]:red;
    if(inPart(13366,13511))rgb=[147,96,55];
    if(inPart(13512,14196)){rgb=ivory;k=.91+.10*rise(z,1.076,1.172)}
    if(inPart(14197,14572)||inPart(16134,16225))rgb=old[0]===169?[167,111,62]:[39,30,29];
    if(inPart(14573,14816))rgb=inPart(14573,14633)||inPart(14695,14755)?[179,143,105]:[193,156,110];
    if(inPart(14817,14972))rgb=[50,54,63];
    if(inPart(14973,15645)){rgb=linen;k=1-.16*rise(z,.61,.735)-.063*(1-rise(Math.abs(x),.035,.093))}
    if(inPart(16226,16363))rgb=[30,34,45];
    if(rgb)putTri(v,a,b,shade(rgb,k));else putTri(v,a,b,old,tex,[...m.t.slice(2*j,2*j+6)])
  }
  const vertex=(joint,pos,normal)=>{
    const index=p.length/3;p.push(...pos);
    const f=123/Math.hypot(...normal);
    n.push(...normal.map(x=>Math.round(x*f)));
    if(typeof joint==='string')w.push(m.j[joint].k/12,0,0,255,0);
    else w.push(...joint);
    return index
  }
  function ringStack(joint,N,shape){
   let last=null;
   for(let [profile,col] of shape){
    const ring=Array.from({length:N},(_,i)=>{
     const a=tau*i/N;let [pos,normal]=profile(Math.cos(a),Math.sin(a),a);return vertex(joint,pos,normal)
    })
    if(last)for(let k=0;k<N;k++){
     const j=(k+1)%N,rgba=typeof col==='function'?col(k):col;
     putTri(last[k],last[j],ring[k],rgba);putTri(ring[k],last[j],ring[j],rgba)
    }
    last=ring
   }
  }
  // A plain, folded black topi, with a slight rake at the crown and a stitched hem.
  const cap=[
   [.00,.955,-.23,ink],[.035,1.003,-.19,[17,18,23]],[.074,1.008,-.01,[34,34,39]],
   [.10,1.000,.01,[22,22,26]],[.28,.989,.02,ink],[.60,.977,.0,ink],
   [.925,.963,.12,ink],[.98,.945,.46,[28,29,35]],[1,.881,1,[34,35,39]],
   [.983,.70,2,[25,26,34]],[.91,.43,4,[19,20,27]],[.875,0,6,ink]
  ];
  ringStack('Head',48,cap.map(([q,r,nz,color])=>[(co,si,a)=>{
   const x=.089*co*r*(1-.09*q),y=-.009+.106*si*r+.008*q;
   const z=1.486+.116*q-(.012+.021*q)*si*r+.009*x/.09-.008*q**3*Math.abs(co)*r;
   return [[x,y,z],[co,si,nz]]
  },color]));
  // Wrapped crimson waist cloth with shallow overlapping fabric folds.
  const bands=[
   [.853,.164,.130,-.65,[106,24,32]],[.864,.17,.132,-.52,[128,23,29]],
   [.877,.171,.131,.2,[159,38,36]],[.889,.167,.128,.55,[175,44,36]],
   [.895,.165,.127,-.3,[128,22,26]],[.911,.17,.128,-.24,[162,33,36]],
   [.924,.168,.128,.33,[176,42,39]],[.934,.164,.125,.25,[156,33,34]],
   [.941,.163,.123,-.1,[125,25,29]],[.952,.166,.124,-.35,[156,34,31]],
   [.97,.165,.121,.16,[174,39,38]],[.982,.161,.118,.39,[161,32,30]],
   [.984,.151,.11,1,[128,30,29]],[.98,.115,.084,2,[108,25,33]]
  ];
  ringStack('Hips',54,bands.map(([z,r,d,nz,col])=>[(co,si,a)=>{
    let u=(z-.855)/.128;
    return [[r*co,d*si,z-.006*co+.005*Math.sin(2*a+u*2.8)+.0035*Math.cos(3*a-u*2)+.005*Math.sin(4*a-4*u)],[co,si,nz]]
   },shade(col,.88)]));
  function panel(count,cols,point,colors){
   let prev;
   for(let j=0;j<=count;j++){
    const row=cols.map((q,k)=>{
      let [pos,norm,joint]=point(j/count,q,k);
      return vertex(joint,pos,norm)
    });
    if(prev)for(let k=0;k+1<cols.length;k++){
     const color=colors[k];
     putTri(prev[k],row[k],prev[k+1],color);
     putTri(prev[k+1],row[k],row[k+1],color)
    }
    prev=row
   }
  }
  function trunk(z){
   const spine=rise(z,1.072,1.213),low=1-rise(z,1.015,1.125);
   const upper=Math.round(spine*255),base=Math.round(low*255)
   const weights=[[10,255-base-upper],[11,upper],[9,base]].sort((a,b)=>b[1]-a[1]);
   return [...weights.map(pair=>pair[0]),weights[0][1],weights[1][1]]
  }
  // Crossed, folded cream collar over a small V-shaped neckline.
  function depth(x,z){
   const arc=1-.59*(Math.abs(x)/.164)**2;
   return -arc*(.116-.049*rise(z,1.202,1.325)-.012*(1-rise(z,1.058,1.151)))
  }
  panel(10,[-1,-.5,0,.5,1],(t,u)=>{
   let z=1.321-.101*t,x=.058*(1-t)*u;
   return [[x,depth(x,z)-.010,z],[x*4,-1,.25],'Spine']
  },Array(4).fill([171,95,66]));
  for(const left of [false,true]){
   panel(20,[-1,-.79,-.53,.38,.79,1],(t,u)=>{
    const span=left?.092:.054,s=left?1:-1;
    const z=1.321-(left?.253:.169)*t+u*.005;
    let x=s*mix(.060,-span,t)+s*.016*u;
    const seam=Math.cos(u*1.57),lift=(left?.012:.009)+seam*.006;
    let y=depth(x,z)-lift+.012*rise(Math.abs(x),.062,.084)+.017*rise(z,1.289,1.325);
    return [[x,y,z],[x*4+s*u*.32,-1,.19-.1*u],trunk(z)]
   },[[154,123,89],[206,179,142],[223,196,157],[209,181,140],[161,123,85]])
  }
  // Short shirt ties tucked against the inner edge of the vest.
  for(let d of [-1,1])panel(12,[-1,0,1],(t,u)=>{
    const z=1.107-.065*t,x=-.057+.022*t+d*.012*Math.sin(t*2)+u*.0027;
    return [[x,depth(x,z)-.013,z],[u*.41,-1,.19],trunk(z)]
  },[[107,70,47],[157,117,79]]);
  // A diagonal tuck in the waistband and the narrow knot where the tails begin.
  panel(24,[-1,-.90,-.69,.15,.92,1],(t,u)=>{
   const a=-Math.PI*.98+t*3.25,co=Math.cos(a),si=Math.sin(a);
   const lift=Math.sin(Math.PI*t),r=1.024+(.016+.018*Math.cos(u*3))*lift;
   const z=.933+.029*co+.022*u*lift+.004*Math.sin(2*a+u*2.8);
   return [[.170*co*r,.131*si*r,z],[co,si,u*.35],'Hips']
  },[[97,18,21],[148,28,24],[165,31,30],[145,29,29],[184,44,35]]);
  panel(18,[-1,-.84,-.63,.35,.8,1],(t,u)=>{
   const a=2.406+.123*u+.17*t,co=Math.cos(a),si=Math.sin(a);
   const h=Math.sin(Math.PI*t);
   const r=1+.17*h+.092*h*Math.cos(2.4*u-1.7*t);
   return [[.17*co*r,.133*si*r,.976-.106*t+.013*u],[co,si,.3-.7*t],'Hips']
  },[[108,16,21],[147,26,26],[163,32,37],[153,28,30],[113,23,27]]);
  // Line the front of the open vest. Use the same spine weights as the shirt
  // with a rolled edge on the opening and a shallow curve toward the underarm.
  for(let d of [-1,1]){
   panel(26,[0,.045,.11,.28,.55,.75,1],(t,u)=>{
    const z=.944+.35*t;
    const top=rise(z,1.205,1.295);
    const x0=.063+.028*rise(z,1.061,1.224)-.031*top;
    const ang=mix(Math.asin(x0/.157),1.485,u);
    const x=d*(.157+.010*t)*Math.sin(ang);
    const y=-(.129+.009*t)*Math.cos(ang)*(.99-.25*top)+.002*Math.sin(22*z+2*u);
    const underBelt=.84+.16*rise(z,.947,1.007);return [[x*underBelt,y*underBelt,z-.034*top*u],[d*Math.sin(ang),-Math.cos(ang),.10*top],trunk(z)]
   },[[20,21,29],[37,42,56],[31,37,50],[30,36,49],[31,37,50],[33,39,52]])
  }

  m.p=new Float32Array(p);m.n=new Int8Array(n);m.w=new Uint8Array(w);
  m.v=new Float32Array(p.length/3*4);m.i=new Uint16Array(indices);m.m=new Uint8Array(mat);m.t=new Int16Array(uv);

 const b={b:m.b};
 for(const key of ['p','n','w','i','m'])b[key]=Array.from(m[key]);
 return b
}
function sculpt(m,level){
const base=wardrobe(m);
const TAU=2*Math.PI,PI=Math.PI,{sin,cos,abs,sqrt,pow,min,max,exp,hypot,atan2,tanh}=Math,clamp=(i,a=0,b=1)=>min(b,max(i,a)),smooth=t=>clamp(t)**2*(3-2*clamp(t)),rise=(a,b,x)=>smooth((x-a)/(b-a)),mix=(a,b,t)=>(1-t)*a+t*b;
const rng=k=>{const f=sin(k*324.314+4.64)*48327.23;return f-Math.floor(f)}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,s)=>a.map(x=>x*s),lerp=(a,b,s)=>a.map((x,i)=>mix(x,b[i],s)),length=a=>hypot(...a),unit=v=>mul(v,1/(length(v)||1)),cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],dot=([x,y,z],[a,b,c])=>x*a+y*b+z*c;
const V=[],F=[],joints=Object.fromEntries(base.b.map((b,i)=>[b[0],i])),joint=k=>typeof k==='string'?[[joints[k],1]]:k;
let current='Head',type=1,part='skin',parts={};
function vert(pos,C,W=current,mat=type,N=[0,0,0],hem=[0,0,0]){
 let pp=V.length;V.push({p:pos,c:C,w:joint(W),n:N,m:mat,h:hem,k:part});return pp
}
function tri(a,b,c,back=false){
 let u=sub(V[b].p,V[a].p),v=sub(V[c].p,V[a].p),n=cross(u,v);
 if(dot(n,n)<1e-12)return;
 if(back){let t=c;c=b;b=t}
 F.push([a,b,c]);parts[part]=(parts[part]||0)+1
}
function grid(nx,ny,fn,flip=false,loop=false){
 // Use smaller rings and fewer samples for details below a screen pixel.
 if(level<2){
  if(level===0 && (part==='stitching'||part==='fingernails'||part==='nostrils'))return;
  const density=level===0?.295:.63;
  nx=max(loop?4:2,Math.round(nx*density));ny=max(2,Math.round(ny*density));
 }
 let prev=[];
 for(let y=0;y<=ny;y++){
  let row=[];
  for(let x=0;x<=(loop?nx-1:nx);x++)row.push(fn(x/nx,y/ny,x,y));
  if(y)for(let i=0;i<nx;i++){let j=(i+1)%row.length;
   tri(prev[i],prev[j],row[j],flip);tri(prev[i],row[j],row[i],flip)}
  prev=row;
 }
}
function curve(arr,t){
 let q=clamp(t)*(arr.length-1),k=min(Math.floor(q),arr.length-2),s=q-k;
 let a=arr[max(k-1,0)],b=arr[k],c=arr[k+1],d=arr[min(k+2,arr.length-1)];
 let cf=(w,x,y,z)=>x+.5*s*((y-w)+s*((2*w-5*x+4*y-z)+s*(3*(x-y)+z-w)));
 return Array.isArray(b)?b.map((x,i)=>cf(a[i],x,c[i],d[i])):cf(a,b,c,d)
}
function profile(rows,t){
 let i=0;
 while(i<rows.length-2&&t>rows[i+1][0])i++;
 let a=rows[i],b=rows[i+1],h=b[0]-a[0],f=clamp((t-a[0])/h),lo=rows[max(0,i-1)],hi=rows[min(i+2,rows.length-1)];
 return a.slice(1).map((x,j)=>{j++;let y=b[j],m=h*(y-lo[j])/(b[0]-lo[0]),n=h*(hi[j]-x)/(hi[0]-a[0]);return x+f*(m+f*(3*(y-x)-2*m-n+f*(2*(x-y)+m+n)))})
}
function oval(o,r,C,seg=16,lat=10,axis=null,W=current,M=type){
 grid(seg,lat,(a,b)=>{
 let ang=TAU*a,theta=PI*(b-.5);
 let p=[r[0]*cos(ang)*cos(theta),r[1]*sin(ang)*cos(theta),r[2]*sin(theta)];
 if(axis)p=add(mul(axis[0],p[0]),add(mul(axis[1],p[1]),mul(axis[2],p[2])));
 return vert(add(o,p),typeof C==='function'?C(a,b):C,W,M)
 },false,true)
}
function tube(pts,rad,col,N=12,S=7,aspect=1,pole=[0,1,0],W=current,M=type){
 let bdir=null;
 grid(S,N,(u,t,j,k)=>{
  let d=unit(sub(curve(pts,t+.002),curve(pts,t-.002))),p=curve(pts,t),a=u*TAU;
  let axis=unit(cross(d,pole));
  if(length(axis)<.1)axis=unit(cross(d,[.95,.2,.1]));
  if(bdir&&dot(axis,bdir)<0)axis=mul(axis,-1);
  bdir=axis;let other=unit(cross(d,axis)),r=typeof rad==='function'?rad(t):Array.isArray(rad)?curve(rad,t):rad;
  let off=add(mul(axis,cos(a)*r),mul(other,sin(a)*r*aspect));
  return vert(add(p,off),typeof col==='function'?col(t,u):col,typeof W==='function'?W(t):W,M)
 },false,true)
}
function normals(){
 let ns=V.map(v=>[0,0,0]);
 for(let [a,b,c] of F){
  let v=unit(cross(sub(V[b].p,V[a].p),sub(V[c].p,V[a].p)));
  for(let i of [a,b,c])ns[i]=add(ns[i],v)
 }
 for(let i=0;i<V.length;i++){let v=V[i];let src=unit(v.n),n=unit(ns[i]);if(length(n)<.1)n=length(src)>.1?src:[0,-1,0];if(length(src)>.2){if(dot(n,src)<0)n=mul(n,-1);n=unit(lerp(n,src,v.mix??.2))}v.n=n}
}
const G=(x,s)=>exp(-(x*x)/(s*s)),sq=x=>x*x,L=(x,y,z)=>[x,-y,z];
const flesh=[207,136,91],cheek=[216,123,83],peach=[225,151,103],blush=[201,104,78],umber=[97,46,38];
const skull=[
 [1343,.6,68,67],[1346,18,81,49],[1355,34,91,17],[1367,50,94,-2],[1378,59,96,-16],[1393,67,98,-33],[1413,73,96,-64],[1435,76,93,-84],[1451,76,95,-91],[1463,77,99,-95],[1485,80,97,-93],[1517,77,83,-83],[1542,50,57,-64],[1555,3,15,-16]
];
function dFace(x,z){
 let [rx,f,b]=profile(skull,z),s=abs(x),d=min(s/rx,1),ff=.5*(f+b)+.5*(f-b)*pow(max(0,1-d**2.39),.5);
 let nose=G(x,10.55+3*G(z-1410,8))*(10.5*G(z-1427,23)+13.9*G(z-1411,12.25))+5.1*G(s-11,5.1)*G(z-1406,5);
 return ff+(-6.7*G(s-33,19)*G(z-1439,12)+3.4*G(s-31,25)*G(z-1457,10)+nose+4*G(s-43,21)*G(z-1417,15)+2.1*G(x,26)*G(z-1380,9)+2.4*G(x,21)*G(z-1359,11)-1.05*G(x,2.8)*G(z-1396,7)-.65*G(s-21,3.6)*G(z-1381,4))*(1-rise(.76,.98,d))
}
grid(136,104,(u,v)=>{
 const z=1343+v*212,a=(u-.5)*TAU,[rx,f,b]=profile(skull,z),x=sin(a)*rx,s=abs(x);
 const y=cos(a)>0?dFace(x,z):.5*(f+b)+.5*(f-b)*cos(a);
 let C=lerp(flesh,peach,.47*G(x,42)*G(z-1422,76));
 C=lerp(C,cheek,.59*G(s-44,20)*G(z-1412,18)+.36*G(x,16)*G(z-1412,11));
 C=lerp(C,[155,83,60],.41*G(s-32,23)*G(z-1442,14));
 C=mul(C,1-.085*rise(1460,1500,z)-.13*(1-rise(1350,1373,z))-.09*G(s-21,4)*G(z-1381,5));
 return vert(L(x,y,z),C)
},false,true)
function onHead(x,z,h=0){return L(x,dFace(x,z)+h,z)}
function arc(fn,n=12){return Array.from({length:n+1},(_,i)=>fn(i/n))}
for(let side of [-1,1]){
 part='ears';
 oval([side*74,-2,1413],[12.5,17,24.5],blush,24,18);
 const earPt=(lat,dep=0)=>[side*lat[0],-lat[1]-dep,lat[2]];
 tube([[71,6,1425],[78,11,1432],[86,8,1431],[88,1,1421],[85,0,1410],[80,3,1398],[76,6,1396]].map(p=>earPt(p)),[1,3.3,3.8,3.4,2.6,3,1],flesh,27,9);
 oval([side*81,-10.9,1416],[4.8,3,11],[157,74,54]);
 tube([[81,12,1419],[81,13,1425],[78,16,1422],[80,15,1415],[77,15,1408]].map(p=>earPt(p)),[.4,1.5,1.8,2,.4],peach,16,7);
 oval([side*77,-12.5,1402],[5.5,4,6.8],blush);
 part="eye";
 const eyeX=t=>side*(14.6+t*34),eyeMid=t=>1436.8+3.85*t+.75*sin(PI*t),
 up=t=>eyeMid(t)+6.5*pow(max(0,sin(PI*t)),.75),down=t=>eyeMid(t)-5.25*pow(max(0,sin(PI*t)),.76);
 const eyeDepth=(x,z)=>dFace(x,z)+1.25+5.2*max(0,1-sq((abs(x)-31)/17.3)-sq((z-1439.5)/12.9));
 const eyeball=(x,z,h=0)=>L(x,eyeDepth(x,z)+h,z);
 grid(40,14,(t,q)=>{
   let x=eyeX(t),z=mix(down(t),up(t),q);
   const C=mul([232,215,190],(.76+.24*G(t-.48,.45))*(1-.28*rise(.65,1,q)));
   return vert(eyeball(x,z),C,current,2)
 },side<0);
 for(let lower of [false,true]){
   const baseZ=lower?down:up,dir=lower?-1:1;
   grid(32,7,(t,q)=>{
    let x=eyeX(t),z=baseZ(t)+q*dir*(lower?4.5:6.5)*pow(sin(PI*t),.49);
    let y=mix(eyeDepth(x,baseZ(t))+.26,dFace(x,z)-.27,q)+sin(PI*q)*1.18;
    return vert(L(x,y,z),lerp(lower?[192,118,87]:[158,82,56],flesh,q))
   },dir*side<0);
   tube(arc(t=>eyeball(eyeX(t),baseZ(t),.49),25),lower?[.09,.12,.2,.31,.48,.02]:[.15,.57,.86,1.03,1.15,.54],lower?[143,78,55]:[42,24,25],34,7)
 }
 tube(arc(t=>{const a=.14+.89*t;return onHead(eyeX(a),up(min(1,a))+4.1*pow(sin(PI*min(1,a)),.42)+.5,.6)}),[.01,.39,.5,.43,.05],[143,77,53],20,6)
 const pupil=side*30.1;
 grid(36,15,(u,v)=>{
  let r=.005+6.77*v,theta=TAU*u,x=pupil+cos(theta)*r,t=(abs(x)-14.6)/34,z=clamp(1440.1+sin(theta)*r,down(t)+.18,up(t)-.24);
  let c=lerp([52,28,21],[136,75,29],clamp(.2-.59*sin(theta)+.17*sin(11*theta)*sin(19*theta)));
  c=lerp(c,[21,13,20],rise(.81,.99,v));c=lerp([17,11,17],c,rise(.46,.59,v));c=mul(c,1-.47*rise(1442,1447,z));
  return vert(eyeball(x,z,.244),c,current,2)
 },true,true);
 for(let [d,z,r]of [[-2.65,1442.4,1.28],[2.7,1438.4,.54]])oval(eyeball(pupil+d,z,.653),[r,r*.55,r],r>1?[255,249,229]:[218,170,103],10,7,null,current,7)
 tube(arc(t=>onHead(side*(48.2+3.1*t),1440.5+2*t,.72)),[.9,.65,0],[52,27,25],7,6);
 part="brow";
 const brow=t=>[side*(13.1+t*42),1454.1+3.7*sin(PI*t)+1.9*t+1.4*sin(PI*t*.76)];
 tube(arc(t=>onHead(...brow(t),1.05),22),[2.1,3.55,3.8,3.03,2.1,.1],[41,26,25],28,9,.51,[0,1,0],current,3);
 for(let i=0;i<27;i++){
  const t=i/30,[x,z]=brow(t),[x1,z1]=brow(t+.115);
  tube([onHead(x,z-2+1.5*rng(i),1.12),onHead((x+x1)/2,z+1,1.4),onHead(x1,z1+2.95*(1-t)+.4*rng(i+33),.8)],[.13,.44,.04],[47,26,25],4,4,.6)
 }
 part="nostrils";
 tube(arc(t=>onHead(side*(5.2+t*7.4),1403.0+1.2*t+1.14*sin(t*PI),.73)),[.16,1.08,1.15,.84,.13],[94,41,32],15,7,.86)
}
part='lips';
const mouth=t=>1381.1+2.38*t*t-.39*G(t,.19)+.38*G(abs(t)-.32,.18);
for(let lower of [true,false]){
 grid(44,9,(u,v)=>{
  const t=2*u-1,x=t*23.23,q=sqrt(1-t*t),lip=lower?-5.6:3.55+1.45*G(abs(t)-.31,.2);
  let z=mouth(t)+q*v*lip;
  const c=lower?lerp([170,74,53],[217,123,89],v):lerp([147,71,46],[189,99,70],v);
  return vert(onHead(x,z,q*((lower?2.21:1.5)*(1-v)+(lower?2.3:1.5)*sin(PI*v))+.16),lerp(flesh,c,q))
 },lower)
}
tube(arc(u=>{let t=2*u-1;return onHead(t*23.57,mouth(t),sqrt(1-t*t)*2.48+.12)},30),[.27,.62,.78,.73,.65,.38],[91,41,33],40,7,.69)
part='hair';type=3;
const coal=[23,19,23],ebony=[20,17,21];
grid(56,31,(u,v)=>{
 let a=(u-.5)*TAU,edge=1481-83*rise(.89,2.21,abs(a))+4*sin(9*a)+sin(33*a)*1.75;
 let z=mix(edge,1533,v),[rx,fx,bx]=profile(skull,z),r=sin(a)*(rx+6.8),dp=cos(a)>0?dFace(sin(a)*rx,z)+7:.5*(bx+fx)+.5*(fx-bx+18)*cos(a);
 return vert([r,-dp,z],ebony)
},false,true)
function lock(path,width,H,col,twist=0,delicate=false){
 const count=delicate?9:14,sides=delicate?6:10;
 const pt=(t,a,r=1)=>{
  let P=curve(path,t),D=unit(sub(curve(path,t+.008),curve(path,t-.008))),b=unit(cross(D,H)),c=unit(cross(D,b)),h=t*twist+a;
  const radius=width*pow(1-t,.68)*(.65+.65*sin(PI*t*.96))+.055;
  return add(P,add(mul(b,sin(h)*radius*r),mul(c,cos(h)*radius*r*(delicate?.56:.57))))
 };
 grid(sides,count,(u,t)=>vert(pt(t,TAU*u),mul(col,.89+.21*cos(TAU*u*3+.4))),true,true)
 if(!delicate&&level===2){
  for(let j=0;j<3;j++){
    let a=PI+.75*(j-1);
    const pts=arc(t=>pt(t,a,1.008),10);
    tube(pts,t=>.11+.51*sin(t*PI),mul(col,j==1?1.71:.69),11,4,.74,H,current,3)
  }
 }
}
for(let j=0;j<25;j++){
 let a=1.18+j*(TAU-2.36)/24,p=sin(a),q=cos(a),f=rng(j+13),v=rng(79+j),h=1381+46*rise(.65,.985,abs(p))+21*f;
 let sweep=11*cos(a)+10*sin(a*3)+17*(v-.4);
 const pt=(r,z,k)=>[p*r+q*k,-q*r*1.175,z];
 lock([pt(70,1482,2),pt(83,h+58,-6),pt(89,h+25,sweep*.32),pt(83+8*v,h+9,sweep*.87),pt(81+16*f,h+3,sweep*1.8)],12+3*f,[p,-q,0],mul(coal,.90+.24*f),.28);
 const b=rise(.67,.985,abs(p));
 lock([pt(72,1478,0),pt(86,1460+10*v,-9),pt(94,1445+11*f,sweep*.42),pt(93+11*v,1432+20*f+9*b,sweep*1.1),pt(100+6*f,1433+26*v+10*b,sweep*1.95)],10+6*v,[p,-q,.06],mul(coal,1+.28*f),.47);
 for(let k=0;k<2;k++){
  const e=(k+1)*6;
  lock([pt(80,1460,-7+e),pt(91,1438,sweep*.6+e),pt(91+f*6,h+21,sweep+e),pt(86+10*v,h+10*f,sweep*2+e)],3+f*2,[p,-q,0],mul(coal,1+v*.28),.27,true);
 }
}
for(let d of [-1,1]){
 let l=(path,s,ii=0)=>lock(path.map(([x,y,z])=>[d*x,-y,z]),s,[d*.9,-.38,.03],mul(coal,.92+.14*rng(s*53+ii)),.28,ii>3);
 l([[46,68,1501],[67,64,1481],[74,45,1463],[75,33,1447],[71,33,1430]],16);
 l([[55,73,1496],[71,62,1471],[82,42,1460],[85,26,1450],[84,16,1441]],13);
 l([[61,62,1487],[80,46,1473],[88,29,1469],[100,19,1476]],11);
 l([[62,55,1480],[75,38,1465],[77,25,1443],[74,31,1435]],7);
 l([[72,-6,1483],[84,-41,1457],[99,-60,1456],[107,-75,1466]],11);
 for(let j=0;j<13;j++){
 let a=rng(j+5)*21,b=rng(j+73)*16;
 l([[66,44,1478],[77+a/3,39,1468],[76+b*.54,31,1454],[76+b*.61,24-a,1447+a]],1.25+rng(j)*1.45,j+4)
 }
}
for(let [path,r] of [
 [[[40,80,1500],[20,99,1493],[-1,105,1485],[-13,106,1471],[-14,103,1461]],11],
 [[[40,85,1499],[14,100,1492],[-16,105,1489],[-38,100,1479],[-43,93,1466]],12],
 [[[22,88,1499],[4,104,1489],[-18,106,1482],[-30,104,1475],[-31,102,1469]],7],
 [[[5,100,1493],[-19,101,1492],[-45,98,1480],[-60,87,1477],[-73,70,1483]],11],
 [[[-34,81,1504],[-60,90,1482],[-65,77,1468],[-66,64,1456]],10],
 [[[27,90,1500],[29,99,1489],[44,99,1482],[50,95,1469]],13],
 [[[34,87,1504],[43,95,1484],[62,79,1470],[63,72,1454]],11],
 [[[18,93,1493],[17,106,1482],[24,106,1474],[25,105,1469]],8]
])lock(path.map(v=>L(...v)),r,[0,-1,0],coal,.09);
for(let {k,p} of V)if(k==='hair'){
 const [x,y,z]=p,a=atan2((y+7)/112,x/94),edge=1485-12*sin(a)+9*cos(a);
 let r=hypot(x/94,(y+7)/112),s=mix(1,min(1,.929/(r+.0001)),rise(edge-9,edge+1,z));
 p[0]*=s;p[1]=(y+7)*s-7
}
// Subdivide each garment independently. Curve new edges in the local tangent
// planes and retain the four strongest interpolated joint weights.
const influences=i=>{
 let [a,b,c,u,v]=base.w.slice(i*5,i*5+5);v=min(v,255-u);return [[a,u/255],[b,v/255],[c,(255-u-v)/255]].filter(([j,w])=>w>0)
}
const blendWeights=(a,b,k=.5)=>{
 const set=new Map();for(let [i,w] of a)set.set(i,w*(1-k));
 for(let [i,w] of b)set.set(i,(set.get(i)||0)+w*k);
 let q=[...set].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=q.reduce((s,p)=>s+p[1],0);
 return q.map(([i,w])=>[i,w/sum])
}
const rest=i=>mul(base.p.slice(i*3,i*3+3),1000),norm=i=>unit(base.n.slice(i*3,i*3+3));
function piece(name,ranges,M,subdiv=1,bend=.7,edit=null,relax=0){
 part=name;type=M;
 if(level===0)subdiv=min(subdiv, ['suruwal','daura','rolled sleeves','waistcoat','hem'].includes(name)?1:0);
 if(level===1&&subdiv>1&&name!=='daura')subdiv=1;
 const pv=[],lookup=new Map(),faces=[];
 function get(i,c){
   if(lookup.has(i)){let q=pv[lookup.get(i)];q.c=add(q.c,c);q.a++;return lookup.get(i)}
   let p=rest(i),n=norm(i),w=influences(i);
   if(name==='waistcoat'){
    let x=Math.abs(p[0]),s=Math.sign(p[0]),f=rise(6,53,-p[1])*rise(1218,1280,p[2])*(1-rise(91,132,x));
    if(i<18345){ p[0]+=s*f*max(0,87-x);p[1]+=f*19;p[2]-=13*f; }
    else {p[1]-=3*rise(1210,1246,p[2]);p[2]-=8*f}
   }
   if(name==="daura"&&p[2]>1260)p[2]-=14*rise(1260,1320,p[2]);
   if(name==="daura"&&p[2]>1230&&p[1]<0)p[1]+=rise(1224,1280,p[2])*(1-rise(42,83,Math.abs(p[0])))*14
   if(name==='suruwal'){
    const s=i<=15308?1:-1;p[0]=s*94+(p[0]-s*94)*(.985-.041*rise(260,558,p[2]));
   }
   pv.push({p,n,w,c,a:1});lookup.set(i,pv.length-1);return pv.length-1
 }
 for(let j=0;j<base.i.length;j+=3){
  let q=base.i[j];
  if(!ranges.some(([lo,hi])=>q>=lo&&q<=hi))continue;
  const c=base.m.slice(4*j/3,4*j/3+3),[i,k,l]=base.i.slice(j,j+3).map(i=>get(i,c));
  let [a,b,d]=[pv[i],pv[k],pv[l]],normal=cross(sub(b.p,a.p),sub(d.p,a.p));
  if(length(normal)<.000001)continue;
  faces.push(dot(normal,add(a.n,add(b.n,d.n)))<0?[i,l,k]:[i,k,l])
 }
 for(let v of pv)v.c=mul(v.c,1/v.a);
 let ff=faces;
 for(let step=0;step<subdiv;step++){
  let edges=new Map(),nw=[];
  function half(i,j){
   const key=min(i,j)*1e6+max(i,j);
   if(edges.has(key))return edges.get(key);
   let a=pv[i],b=pv[j],delta=sub(b.p,a.p),p=lerp(a.p,b.p,.5);
   const baseN=unit(add(a.n,b.n));
   const lambda=clamp((dot(a.n,b.n)+.25)*2)*bend*(step?.75:1);
   p=add(p,mul(sub(mul(b.n,dot(delta,b.n)),mul(a.n,dot(delta,a.n))),.125*lambda));
   pv.push({p,n:baseN,w:blendWeights(a.w,b.w),c:lerp(a.c,b.c,.5)});
   edges.set(key,pv.length-1);return pv.length-1;
  }
  for(let [i,j,k] of ff){const a=half(i,j),b=half(j,k),c=half(k,i);nw.push([i,a,c],[a,j,b],[c,b,k],[a,b,c])}
  ff=nw
 }
 if(relax){
  const neighbours=pv.map(()=>new Set());
  for(let [a,b,c]of ff){neighbours[a].add(b).add(c);neighbours[b].add(c).add(a);neighbours[c].add(a).add(b)}
  for(let l=0;l<2;l++){
   let pos=pv.map(({p},i)=>{const n=neighbours[i];if(n.size<4)return p;
    let avg=mul([...n].reduce((s,v)=>add(s,pv[v].p),[0,0,0]),1/n.size);
    return lerp(p,avg,relax*(l?-.19:1))
   });for(let i=0;i<pv.length;i++)pv[i].p=pos[i]
  }
 }
 let start=V.length;
 for(let e of pv){
  const {p,n,w,c}=e;
  let h=[0,0,0];let f=edit?edit(...p,n,c,h):null;
  let ix=vert(f?.p||p,f?.c||c,w,M,n,h);V[ix].mix=f?.mix??(bend>.5?.13:.45)
 }
 for(let [i,j,k]of ff)tri(start+i,start+j,start+k)
}
piece("hands",[[2447,3553]],1,1,.93,(x,y,z,n,c)=>{
 const finger=1-rise(802,852,z);return {c:lerp([212,138,94],[198,110,79],finger*.64+.45*G(z-824,7)),mix:.23}
},.38)
piece("ankles",[[0,85],[302,387]],1,1,.7,(x,y,z)=>({c:mul(flesh,.77+.1*G(z-115,20))}))
piece('suruwal',[[14973,15645]],4,2,.92,(x,y,z,n,c)=>{
 const s=Math.sign(x),a=atan2(abs(x)-96,y+12),k=z-12*sin(a*2+.01*z)+s*8;
 const lo=.24*G(z-270,105)+.82*G(z-181,50)+.72*G(z-455,62)+.25*G(z-571,64);
 const ridge=sin(.14*k+1.7*cos(a+.013*z))+.55*sin(.226*k+.56*a)+.7*sin(.061*k-a);
 const size=rise(157,193,z)*lo*(1.55*ridge)+1.35*sin(6*a+.007*z)*G(z-652,117);
 const q=rise(214,510,z);return {p:add([x,y*(.98-.045*q),z],mul(n,size)),c:mul([212,187,147],(.92+.051*lo*ridge+.027*sin(5*a+.07*z))*(1-.25*rise(615,770,z))),mix:.15}
},.55)
piece('ankle bands',[[86,301],[2207,2446]],4,1,.21,(x,y,z,n,c)=>({c:mul([202,173,132],.98+.04*sin(z*.31))}))
piece('daura',[[1166,1502]],4,2,.7,(x,y,z,n,c)=>{
 let q=rise(23,60,abs(x))*(1-rise(1013,1118,z))*rise(915,977,z);y-=11*q*rise(0,45,-y);x*=1+.085*q;let d=sin(.119*x+.037*z+sin(.032*z))*G(z-1022,78)+.86*sin(.124*z-.071*x)*G(z-997,40);
 return {p:add([x,y,z],mul(n,1.82*d)),c:mul([230,204,164],(.97+.045*d)*(1-.17*G(z-979,24)))}
},.32)
piece('hem',[[1889,2206],[3554,3784]],4,1,.26,(x,y,z,n,c,h)=>{
 let k=(1-rise(702,872,z))*(1-rise(-3,168,y));h[1]=k*32;h[2]=k*108;
 const a=atan2(y,x);
 return {p:add([x,y,z],mul(n,1.83*sin(17*a+z*.019))),c:mul(c,(.98-.32*rise(771,873,z))*(1+.045*sin(18*a+z*.023))),mix:.43}
},.19)
piece("rolled sleeves",[[13512,14196]],4,2,.78,(x,y,z,n,c)=>{
 const a=atan2(y,abs(x)-(.6*(1260-z)+151)),k=z-.61*abs(x)+.054*y+8*cos(a*2+.012*z);
 const k2=sin(k*.164+sin(a*2))+.79*sin(k*.216+.045*y)+.51*cos(.066*k-2.8*a);
 let amount=.78*G(z-1102,79)+.16*G(z-1237,65);
 const q=rise(1186,1290,z);return {p:add([x-Math.sign(x)*12*q,y,z-10*q-5*rise(191,233,abs(x))*q],mul(n,1.50*k2*amount+.85*sin(6*a+.024*z))),c:mul([227,198,155],.99+.05*k2*amount-.12*G(z-1060,20)),mix:.18}
},.37)
piece("folded cuffs",[[1503,1888],[14573,14816]],4,1,.37,(x,y,z,n,c)=>({p:add([x,y,z],mul(n,.68*sin(x*.11+z*.115))),c:mul(c,.967+.042*sin(x*.14+z*.062)),mix:.37}),.25)
piece("waistcoat",[[3785,4137]],4,1,.38,(x,y,z,n,c)=>{
 let folds=(.69*sin(z*.127+x*.075)+.82*sin(z*.052-x*.014))*G(z-1031,88)+.57*cos(x*.082+z*.017);
 return {p:add([x,y,z],mul(n,folds)),c:mul(lerp(c,[34,42,58],.6),1.04+.093*folds),mix:.42}
},.15)
piece('shoes',[[4138,4313],[5126,5843],[13366,13511],[14197,14572],[16134,16225]],5,1,.42,(x,y,z,n,c)=>{
 let q=G(y+84,38)*rise(35,61,z),seam=sin(y*.37+.17*abs(x));
 return {p:[x,y,z+.75*q*seam],c:mul(c,1.09+.08*q*seam),mix:.28}
},.13)
piece('topi',[[16364,16939]],4,1,.67,(x,y,z,n,c)=>{
 const a=atan2(y+6,x),r=.42*sin(9*a+z*.01)+.28*sin(.037*z+4*a);
 return {p:[x*1.06+r*n[0],(y+6)*1.059-6+r*n[1],z+.37*r-5*rise(1496,1610,z)],c:mul([24,26,34],1+.07*r+.085*G(z+sin(a)*15-1498,5))}
})
piece('patuka',[[16940,17695],[18081,18344]],4,1,.59,(x,y,z,n,c)=>{
 let a=atan2(x,-y),wave=sin(a*22+z*.084)+.52*sin(a*15+z*.124);
 return {p:add([x,y,z],mul(n,.64*wave)),c:mul(c,.99+.034*wave),mix:.22}
})
piece('sash tails',[[13031,13365]],4,1,.57,(x,y,z,n,c)=>{
 let wave=sin(.1*z+.082*y)+sin(.068*y+.21*z);
 return {p:add([x,y,z],mul(n,1.52*wave)),c:mul(c,.97+.052*wave)}
})
piece('ties',[[18003,18080]],4,0,0)
const spine=z=>{
 let a=rise(1072,1213,z),b=1-rise(1015,1125,z);
 return [[11,a],[9,b],[10,1-a-b]].filter(e=>e[1]>.000001).sort((a,b)=>b[1]-a[1])
}
type=1;part='neck'
const neckAxis=[[1205,27,77,17],[1212,22,86,37],[1227,22,103,49],[1249,34,112,69],[1269,45,100,75],[1281,49,89,69],[1297,54,75,61],[1312,50,61,58],[1326,43,47,49],[1346,37,45,49],[1375,38,46,56],[1413,47,47,52]];
grid(66,35,(t,v)=>{
 let z=1205+208*v,a=(t-.5)*TAU,[rx,front,back]=profile(neckAxis,z),x=sin(a)*rx;
 let d=(front-back)*.5+cos(a)*(front+back)*.5;
 let h=rise(1288,1353,z),j=rise(1344,1404,z);
 let W=[[11,1-h],[joints.neck,h*(1-j)],[32,h*j]].filter(([i,x])=>x>.00001)
 return vert(L(x,d,z),mul(flesh,.93-.115*G(z-1365,27)-.14*G(z-1244,37)),W)
},false,true)
type=4;

const collarPos=(left,t,r)=>{
 const [x,y,z]=curve(left?[[51,-22,1310],[50,-66,1296],[28,-99,1272],[10,-117,1237],[-22,-126,1200],[-44,-119,1150],[-68,-105,1100],[-76,-92,1076]]:[[-53,-20,1310],[-50,-67,1296],[-24,-100,1266],[4,-118,1227],[36,-110,1198],[80,-82,1121]],t);
 const s=left?1:-1;
 return [x+s*14*r,y-6*cos(PI*.5*r)+r*3-8*rise(1190,1250,z)+6*rise(1290,1319,z),z-7*r]
};
for(let left of [true,false]){
 grid(10,38,(u,t)=>{
  let [x,y,z]=collarPos(left,t,u*2-1);
  const c=mul([222,194,151],.97-.21*G(u-.03,.09)-.11*G(u-.985,.05)+.045*G(u-.36,.2));
  return vert([x,y,z],c,spine(z))
 },left);
 for(let e of [-.78,.78]){
  const pts=arc(t=>add(collarPos(left,t,e),[0,-.73,0]),20);
  tube(pts,.66,[175,136,91],35,5,.72,[0,-1,0],t=>spine(curve(pts,t)[2]))
 }
}
function alignVest(s,t,u,off){
 const z=944+350*min(1,t),top=rise(1205,1295,z),x0=63+28*rise(1061,1224,z)-31*top;
 const a=mix(Math.asin(x0/157),1.485,u);
 const x=s*(157+10*t)*sin(a),y=-(129+9*t)*cos(a)*(.99-.25*top)+2*sin(22*z*.001+2*u);
 const b=.84+.16*rise(947,1007,z);
 const lift=rise(1240,1323,944+t*350),yoke=rise(1294,1327,t*350+944);
 const crease=(.85*sin(z*.127+x*.075)+.82*sin(z*.052-x*.014))*G(z-1031,88)+.57*cos(x*.082+z*.017);
 const px=mix(x*b,s*(61+105*u),lift),py=mix(y*b-3*rise(1210,1246,z)-5*G(z-1212,124)-crease,-52+u*37,lift);
 return [px+s*off*sin(a),py-off*cos(a)+64*yoke,mix(z-28*top*u,1320-32*u,lift)+yoke*(5-3*u)]
}
part="tailoring"
for(let s of [-1,1]){
 grid(18,48,(q,t)=>{
  let p=alignVest(s,.015+1.08*t,q,0);
  let r=1+.047*sin(23*q+.042*p[2])+.048*G(q-.14,.05)+.015*cos(q*8);
  return vert(p,mul([35,43,58],r),spine(p[2]))
 },s<0)
 const top=1.07;
 for(let [u,r,c]of [[.009,1.83,[65,66,73]],[.034,.86,[151,108,60]],[.093,.85,[117,86,57]]]){
   let pts=arc(t=>alignVest(s,mix(.121,top,t),u,1.26),34);
   tube(pts,r,c,45,6,.72,[0,-1,0],t=>spine(curve(pts,t)[2]))
 }
 for(let j=0;j<20;j++){
   let t=.145+j*.0458;
   let pts=[[-1,0],[0,1],[1,0],[0,-1],[-1,0]].map(([a,b])=>alignVest(s,t+a*.014,.063+b*.021,1.13))
   tube(pts,.69,[160,117,70],12,5,.84,[0,-1,0],t=>spine(curve(pts,t)[2]))
 }
}
part='stitching';current='Head'
function hatPos(a,y,off){
 const r=1.009+off;
 return [94*cos(a)*r,-8+112.4*sin(a)*r,1486-12*sin(a)+9*cos(a)+y]
}
for(let h of [4.8,9.9])tube(arc(t=>hatPos(TAU*t,h,.004),64),.68,[51,49,51],118,5,1,[0,0,1]);
for(let i=0;i<98;i++)tube([hatPos(i*TAU/98,7.6,.012),hatPos((i+.54)*TAU/98,7.6,.012)],.55,[69,63,58],2,5,.85,[0,0,1]);
// Shoulder yoke with a continuous return around the back.
part="yoke";type=4
for(let s of [-1,1]){
 grid(23,21,(u,v)=>{
  let a=alignVest(s,1.09,u,0),t=sin(v*PI/2);
  let b=[s*(79+76*u),87-42*u,1242-.5*u];
  let pos=lerp(a,b,t);
  pos[2]+=34*sin(PI*v)+.8*cos(21*u)*sin(PI*v);
  return vert(pos,[34,42,58],spine(pos[2]))
 },s<0)

}
// Brocade edging on the red waist wrap. Follow the tuck and the knot.
part='waist trim';current='Hips';
function patPos(t,u){
 const a=-PI*.98+t*3.25,co=cos(a),si=sin(a),lift=sin(PI*t),r=1.024+(.016+.018*cos(u*3))*lift;
 return [171*co*r,132*si*r,933+29*co+22*u*lift+4*sin(2*a+u*2.8)]
}
for(let u of [-.75,.68,.8])tube(arc(t=>patPos(.04+t*.92,u),44),.67,u<.75?[125,21,21]:[219,102,50],58,5,1,[0,0,1])
for(let j=0;j<31;j++){
 const t=.075+j*.028;
 tube([patPos(t-.006,.79),patPos(t+.006,.79)],.56,[225,135,62],3,5,1,[0,0,1])
}
// Edge the welt and give the cloth slippers a low stitched vamp.
part='footwear';type=5;
for(let d of [1,-1]){
 let foot=d>0?'LeftFoot':'RightFoot',toe=d>0?'LeftToeBase':'RightToeBase';
 const sole=t=>{
  const a=t*TAU,co=cos(a),si=sin(a);
  return [d*(99+50.8*Math.sign(co)*pow(abs(co),.81)),-60+124.5*Math.sign(si)*pow(abs(si),.84),27+2*cos(a*2)]
 }
 const w=t=>blendWeights(joint(toe),joint(foot),rise(-145,-104,sole(t)[1]));
 tube(arc(sole,70),1,[104,62,38],92,6,.88,[0,0,1],w);
 for(let k=0;k<51;k++){
   let t=k/51;
   tube([sole(t),sole(t+.009)],.75,[194,145,87],2,5,.84,[0,0,1],w(t))
 }
}
// Skin detail on the fingertips, following the forefinger, thumb and last phalanx.
if(level>0){
part='fingernails';type=1;
const handTris=F.filter(([i])=>V[i].k==='hands')
function intersect(o,d){
 let hit=1e8;
 for(let f of handTris){
  let [a,b,c]=f.map(i=>V[i].p);
  if(length(sub(a,o))>44)continue;
  let e=sub(b,a),g=sub(c,a),h=cross(d,g),det=dot(e,h);
  if(abs(det)<1e-7)continue;
  let s=sub(o,a),u=dot(s,h)/det;if(u<0||u>1)continue;
  let q=cross(s,e),v=dot(d,q)/det;if(v<0||u+v>1)continue;
  let r=dot(g,q)/det;if(r>0)hit=min(r,hit);
 }
 return hit
}
for(let j of [18,21,24,27,30,39,42,45,48,51]){
 let [name,,a,b]=base.b[j];a=mul(a,1000);b=mul(b,1000);
 const th=name.includes('Thumb'),d=j<35?1:-1,wd=th?5.35:name.includes('Pinky')?3.51:4.27;
 let along=unit(sub(b,a)),n=th?[.3*d,-1,-.1]:[d,-.1,0],ax=unit(cross(n,along)),out=unit(cross(along,ax));
 let center=lerp(a,b,.48),dep=intersect(add(center,mul(out,20)),mul(out,-1));
 if(dep>18||dep<5)continue;
 let o=add(center,mul(out,20-dep));
 oval(o,[wd,wd*1.43,.55],(a,b)=>lerp([195,118,83],[239,169,126],b),14,8,[ax,along,mul(out,-1)],name,1)
}

}

// Remove repeated faces before choosing an index width. Keep the bind offsets
// for the front hem separate so only this small patch is edited during play.
normals();
const used=new Int32Array(V.length).fill(-1),idx=[],seen=new Set();
let count=0;
for(const [a,b,c] of F){
 const l=min(a,b,c),r=max(a,b,c),k=l*2**34+(a+b+c-l-r)*2**17+r;
 if(seen.has(k))continue;
 seen.add(k);
 for(const i of [a,b,c]){
  if(used[i]<0)used[i]=count++;
  idx.push(used[i])
 }
}
const p=new Float32Array(count*3),n=new Int8Array(count*3),w=new Uint8Array(count*5);
const colors=new Uint8ClampedArray(count*3),hem=[];
for(let i=0;i<V.length;i++){
 const v=V[i],a=used[i];if(a<0)continue;
 const j=3*a,k=5*a;
 for(let d=0;d<3;d++){
  p[j+d]=v.p[d]*.001;
  n[j+d]=Math.round(v.n[d]*127);
  colors[j+d]=Math.round(v.c[d]);
 }
 const joints=v.w.slice().sort((a,b)=>b[1]-a[1]).slice(0,3);
 const factor=255/joints.reduce((s,t)=>s+t[1],0);
 for(let d=0;d<joints.length;d++)w[k+d]=joints[d][0];
 w[k+3]=Math.round(factor*joints[0][1]);
 w[k+4]=min(255-w[k+3],Math.round(factor*(joints[1]?.[1]||0)));
 if(v.h[2])hem.push(j,p[j+1],p[j+2],v.h[1]*.001,v.h[2]*.001)
}
const material=new Uint8Array(4*idx.length/3);
for(let j=0,k=0;j<idx.length;j+=3,k+=4)for(let d=0;d<3;d++){
 const a=colors[3*idx[j]+d],b=colors[3*idx[j+1]+d],c=colors[3*idx[j+2]+d];
 material[k+d]=Math.round((a+b+c)/3)
}
const hi=count>65535;
Object.assign(m,{p,n,w,i:hi?new Uint32Array(idx):new Uint16Array(idx),m:material,
 t:new Int16Array(hi?0:idx.length*2),v:new Float32Array(count*4),cap:null,bindHat:null,
 prototypeId:'Kayan-'+level,level,hem:new Float32Array(hem),colors:hi?colors:null,live:false});
if(hi!==(level===2)||level===2&&idx.length!==226034*3)throw Error('Unexpected Kayan topology '+count+'/'+idx.length/3)
}
function animate(m,pose){
 const d=smooth(Math.max((pose.dashPose||0)/.9,(pose.cling||0)*.83,(pose.airPose||0)*.52,(pose.low||0)*.65));
 if(m.raised===d)return;
 m.raised=d;
 const h=m.hem;
 for(let i=0;i<h.length;i+=5){
  m.p[h[i]+1]=h[i+1]+h[i+3]*d;
  m.p[h[i]+2]=h[i+2]+h[i+4]*d
 }
}
return {sculpt,animate}
})();
