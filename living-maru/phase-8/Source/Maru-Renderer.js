import * as T from 'three'
export function create(canvas,force){
 // Only the 3D actors occupy this transparent canvas. The painted world stays on the canvas below.
 const view=document.createElement('canvas');
 const gl=view.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:!matchMedia('(pointer:coarse)').matches,stencil:false,powerPreference:'high-performance'});
 if(!gl)return;
 let debug=gl.getExtension('WEBGL_debug_renderer_info'),device=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'';
 if(!force&&/swiftshader|llvmpipe|software/i.test(device))return;
 const renderer=new T.WebGLRenderer({canvas:view,context:gl,alpha:true,stencil:false});
 renderer.setClearColor(0x000000,0);
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.07;
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.shadowMap.enabled=false;
 view.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none";view.id='film';canvas.after(view);
 const scene=new T.Scene(),camera=new T.OrthographicCamera(0,1600,900,0,1,2500);
 camera.position.z=1200;camera.aspect=16/9;
 const edgeLight=new T.DirectionalLight(0xffc687,.94);edgeLight.position.set(-.63,1,-.83);scene.add(edgeLight);
 const sky=new T.HemisphereLight(0xffefdb,0xf1a481,1.78),sun=new T.DirectionalLight(0xffd3a1,2.25);
 sun.target.position.set(800,450,0);
 scene.add(sun,sun.target,sky);scene.fog=new T.FogExp2(0xffd1aa,.000154);
 const point=[0,1].map(()=>{let l=new T.PointLight(0xff922c,1,277,1.75);scene.add(l);return l});
 function surface(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
 const env=surface(512,256),ec=env.getContext('2d');ec.scale(2,2);const dg=ec.createLinearGradient(0,0,0,128);
 for(let [s,v] of [[0,'#98bbe1'],[.42,'#fff3c6'],[.53,'#975a39'],[.74,'#342237'],[1,'#633226']])dg.addColorStop(s,v);
 ec.fillStyle=dg;ec.fillRect(0,0,256,128);ec.fillStyle='#fff9d9';ec.fillRect(12,24,48,36);
 ec.globalAlpha=.83;ec.drawImage(images.courtyard,0,14,256,103);ec.globalAlpha=1;
 ec.fillStyle='rgba(255,219,141,.83)';ec.fillRect(47,42,18,11);
 let envTex=new T.CanvasTexture(env);envTex.mapping=T.EquirectangularReflectionMapping;envTex.colorSpace=T.SRGBColorSpace;
 let maker=new T.PMREMGenerator(renderer),map=maker.fromEquirectangular(envTex);scene.environment=map.texture;scene.environmentIntensity=.52;maker.dispose();
 let grain=surface(256,256),gc=grain.getContext('2d'),bits=gc.createImageData(256,256);
 for(let j=0;j<256;j++)for(let i=0;i<256;i++){let k=4*(j*256+i),v=157+Math.random()*36+17*Math.sin(i*1.58)*Math.cos(j*1.58);bits.data.set([v,v,v,255],k)}
 gc.putImageData(bits,0,0);let cloth=new T.CanvasTexture(grain);cloth.wrapS=cloth.wrapT=T.RepeatWrapping;cloth.repeat.set(4,4);
 // Roughness and rim masks are per vertex so cloth, hair and skin share one draw call.
 const tileSize=matchMedia("(pointer:coarse)").matches?256:384;let atlas=surface(6*tileSize,6*tileSize),ac=atlas.getContext('2d'),at=new T.CanvasTexture(atlas),stamp=false;
 at.colorSpace=T.SRGBColorSpace;at.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const matte=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,map:at,roughness:.90,bumpMap:cloth,bumpScale:.027}),
 metal=new T.MeshPhysicalMaterial({vertexColors:true,metalness:.85,roughness:.3,clearcoat:.11,clearcoatRoughness:.31,envMapIntensity:1.37,side:T.DoubleSide});
 // A grazing highlight from the same upper left light in the courtyard painting.
 const protagonist=matte.clone(),moonMix={value:0},silver={value:0};
 function finishMaterial(mat,warm,brass){
  mat.customProgramCacheKey=()=> 'maru/'+Number(warm)+'/'+Number(brass);
  mat.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec4 pivotClip=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);
    gl_Position.z=mix(pivotClip.z,gl_Position.z,0.002);`);
   if(!brass){
    shader.vertexShader='attribute float fiber; varying float surfaceGloss;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n surfaceGloss=fiber;');
    shader.fragmentShader='varying float surfaceGloss;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor=surfaceGloss;');
   }
   if(brass){
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    float tarnish=clamp((1.-texture2D(map,vMapUv).g)*9.,0.,1.);
    roughnessFactor=.213+.255*tarnish-.038*pow(1.-abs(normalize(vNormal).z),2.);`);
   }
   shader.uniforms.silver=silver;
   {shader.uniforms.nightAmount=moonMix;shader.uniforms.cover=cloudLight;shader.fragmentShader='uniform float nightAmount,cover,silver;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    float glancing = pow(1.0-clamp(abs(normal.z),0.,1.),2.6);
    float facing = smoothstep(-.35,.86,dot(normal,vec3(-.82,.57,0.)));
    outgoingLight += mix(vec3(.83,.46,.165),vec3(.20,.28,.46),nightAmount)*glancing*facing*${brass?'0.76':warm?'0.43':'0.17'};
    outgoingLight=mix(outgoingLight,mix(outgoingLight,vec3(dot(outgoingLight,vec3(.22,.68,.10))),.50)*vec3(.80,.91,1.04)+vec3(.006,.011,.018),cover);
    vec3 moonFill=vec3(.009,.014,.026)+outgoingLight*.36+vec3(.63,.79,1.)*dot(outgoingLight, vec3(.22,.69,.09))*.71;
    outgoingLight=mix(outgoingLight,moonFill,nightAmount*.85);
    outgoingLight+=vec3(.36,.53,.79)*silver*glancing*max(.0,normal.y)*${brass?'1.12':warm?'0.71':'0.33'};
    #include <opaque_fragment>`);}
  }
 }
 finishMaterial(matte,false,false);finishMaterial(protagonist,true,false);finishMaterial(metal,true,true);
 // Bake a small mottled patina once. Keep roughness and metalness at the brass settings.
 const brassTile=surface(128,128),brush=brassTile.getContext('2d'),patina=brush.createImageData(128,128);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  let a=x*Math.PI/64,b=y*Math.PI/64;
  const amount=Math.max(0,Math.sin(4*a+Math.sin(b*9))*Math.cos(3*b+Math.sin(a*5))-.08)+.13*Math.random();
  patina.data.set([255-53*amount,255-26*amount,255-20*amount,255],4*(128*y+x))
 }
 brush.putImageData(patina,0,0);metal.map=new T.CanvasTexture(brassTile);metal.map.wrapS=metal.map.wrapT=T.RepeatWrapping;
 const screenSize=new T.Vector2(),cache=new Map(),skyEnd=new T.Color(0x98aed0),sunEnd=new T.Color(0xafd5ff),fogEnd=new T.Color(0x413569);
  // All sprite and scenery fragments share one RGBA page. World-space labels and
 // masks use the same projection and depth test as the skinned meshes.
 const page=surface(1024,768),pen=page.getContext('2d'),tex=new T.CanvasTexture(page);
 tex.generateMipmaps=false;tex.minFilter=tex.magFilter=T.LinearFilter;tex.colorSpace=T.SRGBColorSpace;
 const ink=new T.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false,fog:false});
 const cloudLight={value:0};
 ink.onBeforeCompile=sh=>{
  sh.uniforms.cover=cloudLight;
  sh.fragmentShader='uniform float cover;\n'+sh.fragmentShader.replace('#include <colorspace_fragment>',`#include <colorspace_fragment>
    float level=dot(gl_FragColor.rgb,vec3(.22,.68,.10));
    vec3 stone=mix(gl_FragColor.rgb,vec3(level),.49)*.76+vec3(.024,.047,.09);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,stone,cover);
  `)
 };
 ink.forceSinglePass=true;
 const pool=[];let px=0,py=0,row=0,num=0,layer=0,shade=1;
 function depth(y,tint=1){layer=1.08*(y-504);shade=tint}
 function plane(ctx,l,top,w,h,fn,ahead){
  let k=Math.min(1.22,368/w,189/h),ww=Math.ceil(w*k),hh=Math.ceil(h*k);
  if(px+ww+4>1024){px=0;py+=row;row=0}
  if(py+hh+4>768)return false;
  let ox=px+2,oy=py+2;row=Math.max(row,hh+4);px+=ww+4;
  pen.save();pen.beginPath();pen.rect(ox,oy,ww,hh);pen.clip();
  pen.setTransform(ww/w,0,0,hh/h,ox-l*ww/w,oy-top*hh/h);fn(pen);pen.restore();
  let o=pool[num++];
  if(!o){o=new T.Mesh(new T.PlaneGeometry(1,1),ink);pool.push(o);scene.add(o);o.frustumCulled=false}
  const uv=o.geometry.attributes.uv,x=ox/1024,y=1-oy/768,r=x+ww/1024,b=y-hh/768;
  uv.setXY(0,x,y);uv.setXY(1,r,y);uv.setXY(2,x,b);uv.setXY(3,r,b);uv.needsUpdate=true;
  const m=ctx.getTransform(),f=1600/canvas.width;
  o.position.set(((l+w/2)*m.a+m.e)*f,900-((top+h/2)*m.d+m.f)*f,layer+ahead);
  o.renderOrder=Math.round((layer+ahead)*1000);o.visible=true;
  o.scale.set(w*m.a*f,h*m.d*f,1);return true
 }

 // Reuse the skinner's interleaved positions. Accumulate area-weighted normals
 // directly into the mesh's existing attribute. The standard shader normalizes them.
 function refresh(g,m){
  const v=m.v,I=m.i,N=g.attributes.normal.array;
  if(!m.computeNormals?.(m,N)){
  N.fill(0);
  for(let f=0;f<I.length;f+=3){
   const a=I[f],b=I[f+1],d=I[f+2],i=a*4,j=b*4,k=d*4;
   const x=v[j]-v[i],y=v[j+1]-v[i+1],z=v[j+2]-v[i+2],u=v[k]-v[i],w=v[k+1]-v[i+1],h=v[k+2]-v[i+2];
   const nx=y*h-z*w,ny=z*u-x*h,nz=x*w-y*u;
   const A=a*3,B=b*3,D=d*3;
   N[A]+=nx;N[A+1]+=ny;N[A+2]+=nz;N[B]+=nx;N[B+1]+=ny;N[B+2]+=nz;N[D]+=nx;N[D+1]+=ny;N[D+2]+=nz;
  }
  }
  const buf=g.attributes.position.data;
  if(buf.array!==v)buf.array=v;
  buf.needsUpdate=true;g.attributes.normal.needsUpdate=true;
 }
 const templates=new Map();
 function model(m,pot){
  if(!stamp){
   ac.fillStyle='white';ac.fillRect(0,0,atlas.width,atlas.height);
   for(let i=0;i<18;i++){let tile=i+1;ac.drawImage(m.maps?.[tile]||images['skin'+i],tile%6*tileSize,Math.floor(tile/6)*tileSize,tileSize,tileSize)}
   at.needsUpdate=true;stamp=true
  }
  const g=new T.BufferGeometry(),N=m.p.length,arr=new Float32Array(N);
  const key=m.prototypeId+(m.outfit?'/dyed':'')+(pot?'/metal':'');
  const shared=templates.get(key);
  if(shared){
   for(const id of ['fiber','uv','color'])g.setAttribute(id,shared.attributes[id]);
   g.setIndex(shared.index)
  }else{
  const uv=new Float32Array(2*N/3),fiber=new Float32Array(N/3),color=new Float32Array(N);
  for(let i=0;i<m.i.length;i++){
   let j=m.i[i],k=4*Math.floor(i/3),id=m.m[k+3];
   let skin=[5,7,8,9,10,11,12,15,17,18].includes(id)||(id===0&&m.m[k]>157&&m.m[k+2]<136&&m.m[k+1]>64);
   fiber[j]=skin?.61:.89;
   let U=m.t[i*2]/2048,V=m.t[i*2+1]/2048;
   if([3,4,6,13,14,16].includes(id)){
    U=Math.min(.998,Math.max(0,(U+.07)/13));V=Math.min(.998,Math.max(0,(V+.07)/(id===4||id===14?2.32:14.25)))
   }
   uv[2*j]=(id%6+(id?.002+.996*(U-Math.floor(U)):.5))/6;
   uv[2*j+1]=1-(Math.floor(id/6)+(id?.998-.996*(V-Math.floor(V)):.5))/6;
   if(pot){uv[2*j]=(m.p[3*j]+m.p[3*j+1]*.41)*3;uv[2*j+1]=m.p[3*j+2]*3}
   for(let l=0;l<3;l++)color[j*3+l]=(m.m[k+l]/255)**(id?1.1:2.1)
  }
  g.setAttribute('fiber',new T.BufferAttribute(fiber,1));g.setIndex(new T.BufferAttribute(m.i,1));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(color,3));
  templates.set(key,g)
  }
  const buf=new T.InterleavedBuffer(m.v,4).setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',new T.InterleavedBufferAttribute(buf,3,0));
  g.setAttribute('normal',new T.BufferAttribute(arr,3).setUsage(T.DynamicDrawUsage));
  const obj=new T.Mesh(g,pot?metal:m.name==="Nayan"?protagonist:matte);obj.frustumCulled=false;obj.castShadow=obj.receiveShadow=false;
  scene.add(obj);cache.set(m,obj);return obj
 }
 function push(m,x,y,u,ctx,metal=false,clip=null,reuse=false,dz=0){
  let obj=cache.get(m);
  if(obj?.visible)return false;
  if(!obj)obj=model(m,metal);
  obj.visible=true;
  if(m.name==='Dinesh'||m.name==='Tara'){
   if(!obj.userData.shop){const mat=matte.clone();finishMaterial(mat,false,false);obj.userData.shop=mat}
   obj.material=obj.userData.shop;obj.material.color.setRGB(shade,shade*.93,shade*.84)
  }
  if(m.name==='Suraj'||m.name==='Sujan'){
   if(ctx.globalAlpha<.999){
    if(!obj.userData.fade){
     const fade=matte.clone();fade.transparent=true;fade.depthWrite=true;
     finishMaterial(fade,false,false);obj.userData.fade=fade
    }
    obj.material=obj.userData.fade;obj.material.opacity=ctx.globalAlpha
   }else obj.material=matte
  }
  if(!obj.userData.fixed&&!reuse){
   refresh(obj.geometry,m);
   obj.userData.fixed=m.name==='gagri'||m.name==='bell'
  }
  const t=ctx.getTransform(),f=1600/canvas.width;
  let X=(t.a*x+t.e)*f,Y=900-(t.d*y+t.f)*f;
  if(clip){
   let [l,top,w,h]=clip;
   const viewport=renderer.getSize(screenSize);
   const a=viewport.width/canvas.width,b=viewport.height/canvas.height;
   obj.userData.crop=[(t.a*l+t.e)*a,viewport.height-(t.d*(top+h)+t.f)*b,t.a*w*a,t.d*h*b];
   if(!obj.userData.clipped){
    obj.userData.clipped=true;
    obj.onBeforeRender=()=>{if(obj.userData.crop){renderer.setScissor(...obj.userData.crop);renderer.setScissorTest(true)}};
    obj.onAfterRender=()=>{renderer.setScissorTest(false)}
   }
  }else obj.userData.crop=null;

  obj.position.set(X,Y,layer+dz);obj.scale.setScalar(t.a*f*u);
  obj.renderOrder=Math.round(layer*1000);return true
 }
 // The CSS stage defines both canvas sizes, even in portrait letterboxing.
 function resize(){
  const bounds=canvas.getBoundingClientRect(),ratio=Math.min(window.devicePixelRatio||1,1.5);
  if(!bounds.width)return;
  const logical=Math.max(1,Math.min(bounds.width,(1600)/ratio));
  const w=Math.max(1,Math.round(logical)),h=Math.max(1,Math.round(logical*9/16));
  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
  if(view.width!==Math.floor(w*ratio)||view.height!==Math.floor(h*ratio))renderer.setSize(w,h,false);
 }
 // One surface mesh contains both the basin trapezoid and the strip of paving.
 const clock={value:0},moon={value:0},shower={value:0};
 const flow=new Uint8Array(128*128*4);
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  const a=x*Math.PI/64,b=y*Math.PI/64;
  const u=4*a+2*Math.cos(5*b+Math.sin(4*a)),v=b*9+Math.sin(5*a)*1.6;
  const nx=.49*Math.sin(u)+.22*Math.sin(12*a+v),nz=.54*Math.cos(v)+.20*Math.cos(7*a+b*17);
  flow.set([127+nx*125,127+nz*125,127+125*Math.sqrt(Math.max(0,1-nx*nx-nz*nz)),255],4*(y*128+x))
 }
 const flowTex=new T.DataTexture(flow,128,128);flowTex.wrapS=flowTex.wrapT=T.RepeatWrapping;
 flowTex.minFilter=flowTex.magFilter=T.LinearFilter;flowTex.needsUpdate=true;
 const wetSurface=new T.MeshStandardMaterial({color:0x344758,roughness:.26,metalness:.12,transparent:true,depthWrite:false,normalMap:flowTex,normalScale:new T.Vector2(.16,.21)});
 const fg=new T.BufferGeometry(),verts=[],coords=[],uv=[];
 const streetWest=typeof WEST==='number'?WEST:160;
 for(const [a,b,c,d,y0,y1,p]of [[streetWest,streetWest+span,streetWest,streetWest+span,535,755,0],[477,587,456,609,512,543,1]]){
  for(const [x,y]of [[a,y0],[c,y1],[b,y0],[b,y0],[c,y1],[d,y1]]){
   verts.push(x,-y,0);coords.push(x,y,p);uv.push(x/128,y/34)
  }
 }
 fg.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 fg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));fg.setAttribute('pave',new T.Float32BufferAttribute(coords,3));fg.computeVertexNormals();
 const facade=surface(1024,512);
 const cityTex=new T.CanvasTexture(facade);cityTex.colorSpace=T.SRGBColorSpace;
 const mirrorTex=new T.CanvasTexture(floorMaps().mirror);mirrorTex.colorSpace=T.SRGBColorSpace;
 facade.getContext('2d').drawImage(floorMaps().facade||backdrop.plate,0,0,1024,512);cityTex.needsUpdate=true;
 const live=new T.CanvasTexture(floorMaps().pass.canvas);
 live.generateMipmaps=false;live.minFilter=live.magFilter=T.LinearFilter;live.colorSpace=T.SRGBColorSpace;
 const impacts=Array.from({length:8},()=>new T.Vector4());
 const WU={liveMap:{value:live},impacts:{value:impacts},silver,diverted:{value:0},timeFlow:clock,moon,shower,roadSpan:{value:span},flowMap:{value:flowTex},townView:{value:cityTex},mirrorMap:{value:mirrorTex},saturation:{value:0}};
 wetSurface.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,WU);
  sh.vertexShader='attribute vec3 pave; varying vec3 paving;\n'+sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n paving=pave;');
  sh.fragmentShader=`uniform float timeFlow, moon, shower, saturation, roadSpan;
uniform sampler2D flowMap, mirrorMap, townView;
uniform sampler2D liveMap;
uniform vec4 impacts[8];
uniform float silver,diverted;
varying vec3 paving;
vec3 cityRadiance(vec2 p){
  vec3 c=texture2D(townView,vec2((p.x-(${streetWest}.))/roadSpan,1.-clamp((p.y+544.)/1294.,0.,1.))).rgb;
  return c;
}
// Positive entry distance for an axis aligned piece of a facade.
float hitBox(vec3 eye,vec3 invDir,vec3 lo,vec3 hi){
  vec3 a=(lo-eye)*invDir,b=(hi-eye)*invDir;
  vec3 s=min(a,b),e=max(a,b);
  float t=max(max(s.x,s.y),s.z);
  return min(min(e.x,e.y),e.z)>max(t,0.)?max(t,0.):1.e5;
}
// One reflected ray, tested against a reduced 3D street. Axes are lateral,
// height and distance from the wall. No full-screen buffers or recursion.
vec3 traceStreet(vec2 p,vec3 n,vec3 fallback,bool pool){
  vec3 origin=vec3(p.x,.02,p.y);
  vec3 incident=normalize(vec3(.000016*(p.x-1450.),-1.34,-1.));
  vec3 dir=reflect(incident,n);
  vec3 inv=1./(dir+vec3(.000001));
  float t=hitBox(origin,inv,vec3(${streetWest-5}.,0.,378.),vec3(2810.,585.,pool?493.:519.));
  if(!pool){
   // Bound the horizontal sweep by the ray's entry into the back facade.
   // Rays under the same shop normally visit just one foreground box.
   float endX=origin.x+dir.x*min(t,630.);
   float leftX=min(origin.x,endX),rightX=max(origin.x,endX);
   ${streetWest<160?'if(leftX<-776.)t=min(t,hitBox(origin,inv,vec3(-1120.,0.,494.),vec3(-776.,539.,532.)));':''}
   if(leftX<378.&&rightX>${streetWest<160?-65:165}.)t=min(t,hitBox(origin,inv,vec3(${streetWest<160?-65:165}.,0.,503.),vec3(378.,454.,537.)));
   if(rightX>832.&&leftX<1394.)t=min(t,hitBox(origin,inv,vec3(832.,0.,505.),vec3(1394.,538.,540.)));
   if(rightX>1440.&&leftX<1658.)t=min(t,hitBox(origin,inv,vec3(1440.,0.,509.),vec3(1658.,496.,536.)));
   if(rightX>1665.&&leftX<2224.)t=min(t,hitBox(origin,inv,vec3(1665.,0.,493.),vec3(2224.,240.,531.)));
  }
  vec3 q=origin+dir*t;
  vec3 color=t<5000.?cityRadiance(vec2(q.x,q.z-q.y)):fallback;
  return color;
}
`+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
vec2 p=paving.xy;
bool pool=paving.z>.5;
vec2 address=vec2((p.x-(${streetWest}.))/roadSpan,1.-(p.y-535.)/220.);
vec2 noiseUv=p*vec2(.011,.046);
vec2 slope=texture2D(flowMap,noiseUv+vec2(timeFlow*.041,timeFlow*.12)).rg-.5;
slope+=.57*(texture2D(flowMap,noiseUv.yx*1.38+vec2(-timeFlow*.11,timeFlow*.037)).gr-.5);
float body=pool?1.:texture2D(mirrorMap,address).a;
if(!pool&&(body<.048||saturation<=.001))discard;
float edge=pool?1.:smoothstep(.62,1.17,body+saturation*.435);
float ring=length((p-vec2(529.,534.))*vec2(.49,2.27));
slope*=.46+.68*shower;
if(pool)slope+=(1.-diverted)*.46*cos(ring-8.*timeFlow)/(1.+.09*ring);
else if(edge>.08){
 for(int i=0;i<8;i++){
  vec4 h=impacts[i];
  vec2 v=(p-h.xy)*vec2(1.,4.88);
  if(h.w<.005||abs(v.x)>37.||abs(v.y)>37.)continue;
  float d=length(v);
  float arc=d-h.z;
  slope+=h.w*v/(d+.6)*cos(arc*.92)/(1.+.084*arc*arc);
 }
}
vec3 waterNormal=normalize(vec3(slope.x*.152,1.,slope.y*.122));
vec2 warp=slope*vec2(.0023,.013);
vec4 imageSample=texture2D(mirrorMap,address+warp);
`).replace('#include <opaque_fragment>',`
vec3 reflected=pool?cityRadiance(vec2(p.x+3.*slope.x,493.-1.4*(p.y-506.))):imageSample.rgb;

// Restrict one architectural bounce to actual standing water.
if(pool||edge>.69){
 vec3 hit=traceStreet(p,waterNormal,reflected,pool);
 reflected=mix(reflected,hit,pool?.72:.81*smoothstep(.69,.975,edge));
}
reflected=mix(reflected,vec3(dot(reflected,vec3(.23,.68,.09))),.52*shower);
reflected=reflected*(1.-.39*shower)*mix(vec3(.83,.85,.9),vec3(.095,.13,.24),moon);
float fresnel=.037+.963*pow(1.-max(.0,dot(waterNormal,normalize(vec3(.1,.18+(p.y-518.)*.0016,1.)))),5.);
float ribbon=pow(max(0.,1.-abs(slope.x+.42*slope.y)),18.);
float scatter=pool?.045:.043;
vec3 skyWater=vec3(.145,.185,.255)*(1.-.79*moon);
vec3 sheen=mix(reflected*1.27,skyWater,fresnel*.86)+vec3(.74,.84,1.)*scatter*ribbon*(1.-.78*moon);
float figureAlpha=0.;
if(!pool){
 vec4 figurative=texture2D(liveMap,address+warp*1.31);
 figureAlpha=figurative.a;
 sheen=mix(sheen,figurative.rgb*vec3(.94,.93,.96),figureAlpha);
}else{
 float streak=abs((p.x-526.)+slope.x*22.+6.*sin(p.y*.36+timeFlow));
 sheen+=vec3(.28,.44,.71)*silver*(.38+.62*ribbon)/(1.+streak*streak*.009);
}
 float caustic=pool?pow(.5+.5*sin(.42*p.x+timeFlow*1.66+sin(.87*p.y-timeFlow)+4.*slope.y),5.):0.;
outgoingLight=mix(sheen,outgoingLight,.09+.10*fresnel)+vec3(.089,.064,.026)*caustic*(1.-moon);
diffuseColor.a=pool?(.24+.19*fresnel):(.039+.48*edge+.086*ribbon+.159*figureAlpha*edge)*saturation;
#include <opaque_fragment>
`)
 };
 const film=new T.Mesh(fg,wetSurface);film.renderOrder=-900000;film.frustumCulled=false;scene.add(film);
 function effectsFrame(n,seconds,cover,lights,fx){
  film.visible=!!fx&&fx.lift<241&&(fx.wet>.001||fx.x<615);
  dust.visible=!!fx;
  if(!fx)return;
  clock.value=seconds;moon.value=n;shower.value=cover;
  if(film.visible){
   WU.diverted.value=fx.pond?1:0;
   if(fx.wet>.001){
    live.needsUpdate=true;
    for(let i=0;i<8;i++)impacts[i].fromArray(fx.contacts,i*4)
   }
   // Draw only the visible wet surfaces. The second quad is the hiti pool.
   fg.setDrawRange(fx.wet>.001?0:6,fx.x<615&&fx.wet>.001?12:6);
   film.scale.setScalar(fx.scale);film.position.set(fx.left,900-fx.top,-610);
   WU.saturation.value=fx.wet;
  }
  updateParticles(fx,lights)
 }
 function effectsDispose(){
  for(const obj of [fg,wetSurface,live,cityTex,mirrorTex,flowTex,pointGeo,pointMat,sparkMap])obj.dispose()
 }

 // One immutable seed pool. Movement, lifetime, gravity and fades run in
 // the vertex shader. Only visible contributions reach the fragment stage.
 const spark=surface(32,32),sk=spark.getContext('2d'),ramp=sk.createRadialGradient(16,16,0,16,16,16);
 for(const [at,a]of [[0,1],[.22,.79],[.48,.31],[.77,.076],[1,0]])ramp.addColorStop(at,'rgba(255,255,255,'+a+')');
 sk.fillStyle=ramp;sk.fillRect(0,0,32,32);
 const sparkMap=new T.CanvasTexture(spark);
 const pointGeo=new T.BufferGeometry(),pointMat=new T.PointsMaterial({map:sparkMap,size:1,sizeAttenuation:false,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false,toneMapped:false});
 const N=896,seeds=new Float32Array(3*N);
 for(let i=0;i<N;i++)seeds.set([i%16,((i*347)%907)/907,((i*523)%919)/919],(i%16*(N/16)+Math.floor(i/16))*3);
 pointGeo.setAttribute('position',new T.BufferAttribute(seeds,3));
 const dust=new T.Points(pointGeo,pointMat);dust.name='Courtyard particles';dust.frustumCulled=false;dust.renderOrder=980000;scene.add(dust);
 const lamps=Array.from({length:9},()=>new T.Vector3());
 const PU={second:clock,rainAmount:{value:0},dark:moon,breezePower:{value:0},lamps:{value:lamps},forge:{value:new T.Vector3()},sourceFlow:{value:1},density:{value:1},streetLength:{value:span}};
 pointMat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,PU);
  sh.vertexShader=`uniform float second, rainAmount, dark, sourceFlow, density, streetLength, breezePower;
  uniform vec3 lamps[9],forge;
  varying vec4 glow;
  `+sh.vertexShader.replace('#include <begin_vertex>',`
    float k=position.x,u=position.y,v=position.z,start=second;
    float a=fract(u*79.7),b=fract(v*138.4),age=fract(start*.7+u);
    vec3 transformed=vec3(0.);
    float radius=3.7,brightness=.0;
    glow=vec4(1.,.79,.36,1.);
    if(k<3.){
     transformed.xy=vec2(${streetWest}.+mod(streetLength*u+start*(4.+v*7.),streetLength)+12.*sin(start+a*9.),-v*640.+12.*cos(b+start*.53));
     brightness=(1.-rainAmount)*(.23+.32*sin(3.*start+v*370.))*(1.-dark*.44);
     radius=2.4+a*3.6;
    }else if(k<5.){
     vec3 base=lamps[int(floor(v*9.))];age=fract(u+start*(.6+b*.66));
     transformed.xy=vec2(base.x+sin(age*6.+a*9.)*age*11.,-base.y+age*(21.+b*23.));
     brightness=${streetWest===160?"base.z":"0."}*(1.-age)*.92;
     glow.rgb=vec3(1.,.545,.17);radius=3.+2.*a;
    }else if(k<6.){
     age=fract(start*.88)-.06*a;
     transformed.xy=vec2(forge.x+age*(a-.48)*126.,-forge.y+age*(110.+v*60.-295.*age));
     brightness=forge.z*step(0.,age)*(1.-smoothstep(.08,.45,age));
     glow.rgb=vec3(1.,.48+.37*v,.15);
    }else if(k<8.){
     age=fract(u+start*(2.7+b));transformed.xy=vec2(529.+(v-.5)*age*27.,-534.+age*(18.+22.*b-46.*age)+a*1.5);
     glow.rgb=vec3(.69,.87,.96);brightness=sourceFlow*(1.-age)*.46;radius=1.71+a;brightness*=.66;
    }else{
     age=fract(start*(1.3+a)+b);
     float px=${streetWest}.+streetLength*fract(u+floor(start*(1.3+a)+b)*.38197);
     transformed.xy=vec2(px+age*(a-.63)*43.,-556.-v*153.+age*(64.+98.*a-550.*age));
     brightness=rainAmount*(1.-smoothstep(.015,.25,age))*.73;
     glow.rgb=vec3(.63,.81,1.);radius=2.7+1.9*b;
    }
    glow.a=clamp(brightness,0.,1.);
  `).replace('gl_PointSize = size;', 'gl_PointSize=radius*density; if(glow.a<.01)gl_Position=vec4(2.,2.,2.,1.);');
  sh.fragmentShader='varying vec4 glow;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight*=glow.rgb;diffuseColor.a*=glow.a;
   #include <opaque_fragment>`)
 };
 function updateParticles(fx,lights){
  pointGeo.setDrawRange(0,fx.rain>.001?N:N/2);
  dust.position.set(fx.left,900-fx.top,51);dust.scale.setScalar(fx.scale);
  
  PU.density.value=view.width/1360;
  PU.rainAmount.value=fx.rain;PU.sourceFlow.value=fx.pond?0:1;
  PU.forge.value.set(fx.forgeX,fx.forgeY,fx.forging?1:0);
  for(let i=0;i<9;i++){
   const p=lights[i];
   if(p)lamps[i].set((p[0]-fx.left)/fx.scale,(p[1]-fx.top)/fx.scale,moon.value);
   else lamps[i].set(0,0,0)
  }
 }

 function start(){
  depth(504);px=py=row=num=0;pen.clearRect(0,0,1024,768);for(const o of pool)o.visible=false;for(let a of cache.values())a.visible=false}
 function render(n,t,lights,cover=0,fx=null){
  effectsFrame(n,t,cover,lights,fx);
  silver.value=fx?.moonlight||0;moonMix.value=n;cloudLight.value=cover*(1-.63*n);
  sky.groundColor.set(0xe8aa8a).lerp(skyEnd,Math.max(n,cover*.86));
  edgeLight.color.set(0xffc687).lerp(sunEnd,Math.max(n,cover*.78));
  for(const p of point){p.color.set(0xffbe79);p.distance=159}
  sun.position.set(-215+470*n,1260+247*n,1040);sun.intensity=(2.05-n*1.40)*(1-cover*.68);sky.intensity=(1.69-n*.47)*(1-cover*.14);scene.environmentIntensity=(.49-n*.41+.082*silver.value)*(1-.44*cover);
  metal.envMapIntensity=1.34-.74*n-.39*cover+.28*silver.value;edgeLight.intensity=(.89-.30*n)*(1-.44*cover);
  sky.color.set(0xcde3ff).lerp(skyEnd,n);sun.color.set(0xffd1a1).lerp(sunEnd,Math.max(n,.68*cover));
  scene.fog.color.set(0xffdaaf).lerp(fogEnd,n);scene.fog.density=.000137+n*.000081;
  for(let i=0;i<point.length;i++){
   let pos=lights[i];point[i].intensity=pos?Math.max(0,(n-.25)/.75)*1180*(1+.082*Math.sin(t*6+i)):0;
   if(pos)point[i].position.set(pos[0],900-pos[1],pos[2]??90)
  }
  if(num)tex.needsUpdate=true;renderer.render(scene,camera)
 }
 function dispose(){templates.clear();effectsDispose();ink.dispose();tex.dispose();for(let o of pool)o.geometry.dispose();
  for(const mesh of cache.values()){mesh.userData.shop?.dispose();mesh.geometry.dispose();mesh.userData.fade?.dispose()}
  cache.clear();
  for(const material of [metal,protagonist,matte])material.dispose();
  for(const texture of [at,cloth,metal.map,envTex])texture.dispose();
  map.dispose();renderer.dispose();view.remove()
 }
 resize();return {start,push,plane,depth,render,resize,renderer,view,dispose}
}
