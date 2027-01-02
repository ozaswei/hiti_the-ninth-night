// Light on the street is evaluated in world coordinates. The background, cloth,
// fur and feathers share the same overcast response. All values here are display
// colours (0..255), after the material's own texture and directional shading.
const StreetLight=(()=>{
 const sources=[];
 function emit(x,y,r,power){
  if(power>.01&&x>cam-r&&x<cam+W+r)sources.push({x,y,r,power})
 }
 function begin(){
  sources.length=0;
  for(const l of fixtures)emit(l.dx??l.x,l.dy??l.y,118,l.glow??hooks[l.circuit].power);
  if(night<.2)return;
  for(const a of people){
   if(a.hidden||a.inside||!(a.lamp||a.load==='lamp'))continue;
   const grip=a.hand?.[1]||[.22,.93];
   const depth=a.alley?a.u/54:1;
   const strength=a.alley?laneLamp(a):smooth((night-.2)/.46);
   emit(a.x+(a.dx||0)+a.u*grip[0],a.y+(a.dy||0)-a.u*grip[1]+6*depth,66*depth,
    strength*(1-(a.placed||0))*depth)
  }
  for(const h of hooks)for(const p of h.bowls)emit(p.wx,p.wy,59,wickPower(p)*.82)
 }
 function laneLamp(a){
  return (a.lamp||0)*smooth((night-.2)/.46)*smooth((a.u-6)/22)*smooth(((a.appear??1)-.4)/.6)
 }
 // The houses at the far end of Market galli are painted into the street.
 // Follow the two brick reveals and fade out across the bottom steps. The
 // same depth function shades residents as they emerge onto the square.
 function laneDepth(x,y){
  if(x<1388||x>1468||y<146||y>550)return 0;
  const width=smooth((x-1388-5*smooth((y-325)/40))/14)*smooth((1468-x)/23);
  return width*smooth((y-146)/66)*(1-.59*smooth((y-310)/146))*smooth((550-y)/91)
 }
 let laneShadow;
 function galli(){
  if(cam>1490||cam+W<1380||liftView>620)return;
  if(!laneShadow){
   // Reuse the matte for all sun angles, camera positions and weather.
   const sheet=mistSheet(80,404),mask=sheet.createImageData(80,404),p=mask.data;
   for(let y=146,i=0;y<550;y++)for(let x=1388;x<1468;x++,i+=4){
    p[i]=5;p[i+1]=13;p[i+2]=28;p[i+3]=Math.round(255*laneDepth(x+.5,y+.5))
   }
   sheet.putImageData(mask,0,0);laneShadow=sheet.canvas
  }
  const x=1437,y=383,n=smooth((night-.15)/.81);
  const flame=smooth((night-.3)/.49)*(1-.14*rain.cover)*(.96+.024*sin(9*t)+.016*cos(14*t));
  c.save();
  c.globalAlpha=.12+.61*n+.06*rain.cover;
  c.drawImage(laneShadow,1388,146);
  // A small lantern under the right-hand return of the shop roof.
  c.globalAlpha=.89-.22*rain.cover-.27*night;
  c.fillStyle='#342021';c.fillRect(x-.6,y-12,1.2,8);
  c.drawImage(images['g3-lantern'],x-6,y-6,12,12);
  if(flame>.002){
   c.globalCompositeOperation='screen';
   c.save();c.translate(x+6,y+6);c.scale(.49,1);
   halo(0,0,60,.22*flame,'#fc8436');c.restore();
   halo(x,y,16,.41*flame,'#ff9430');halo(x,y+1,6,.88*flame,'#ffc255');
   c.globalAlpha=flame;c.fillStyle='#ffefb4';c.fillRect(x-1.55,y-.5,3.1,3.1);
   c.save();c.translate(1429,453);c.scale(.57,1);
   halo(0,0,49,.22*flame,'#ff9f4c');c.restore();
   poolLight(1429,454,23,.15*flame);
   emit(x,y,75,.88*flame);
   emit(1429,453,42,.26*flame)
  }
  c.restore()
 }
 function coverAt(x,y){
  // Project the crown onto the apron and the paving. The open space below
  // the canopy receives more light than the seats beside the trunk.
  let cover=.79*smooth(1-Math.abs(x-720+(y-500)*.41)/274)*smooth((y-295)/170)*smooth((725-y)/115);
  if(y>310&&y<565){
   for(const [l,top,r] of awnings){
    if(x<l-20||x>r+20||y<=top)continue;
    const end=l===1660?513:541;
    cover=Math.max(cover,smooth((Math.min(x-l,r-x)+20)/43)*smooth((end+21-y)/54)*smooth((y-top)/32))
   }
  }
  return Math.max(cover,laneDepth(x,y))
 }
 // The same contrast and blue-grey skylight used for masonry in stormPlate.
 function overcast(sky,amount=1){
  const gain=1-(.24+.08*sky)*amount;
  return {gain,grey:(.24+.71*sky)*amount,red:6*amount,green:12*amount,blue:23*amount}
 }
 // Write to a separate valley buffer or in place in the main street image.
 // Avoid allocating a per-pixel colour object when preparing a large plate.
 function stormPixel(dst,i,r,g,b,sky=0){
  const m=.24+.71*sky,l=(.22*r+.68*g+.1*b)*m,k=.76-.08*sky;
  dst[i]=(r*(1-m)+l)*k+6;
  dst[i+1]=(g*(1-m)+l)*k+12;
  dst[i+2]=(b*(1-m)+l)*k+23
 }
 function sample(x,y,height=70,tint=1){
  const shade=coverAt(x,y),cloud=rain.cover,wet=rain.wet*(1-shade);
  const over=overcast(0,cloud),n=night,day=1-n;
  const occlusion=(1-(.24-.12*cloud-.05*n)*shade)*(.46+.54*tint);
  const fog=smooth((514-y)/310)*(.05+.06*cloud);
  const gain=(1-fog)*over.gain*(.96-.04*wet)*(.99-.64*n)*occlusion;
  const fill=1-.48*n;
  let heat=0,horizontal=0;
  const cy=y-height*.57;
  for(const lamp of sources){
   const dx=(lamp.x-x)/lamp.r,dy=(lamp.y-cy)/lamp.r,d=dx*dx+dy*dy;
   if(d>=1)continue;
   const light=lamp.power*(1-d)**2;
   heat+=light;horizontal+=light*dx
  }
  heat=Math.min(heat,1.18);
  // A wall or a tree reduces direct sun but leaves the red bounce from brick.
  const red=(over.red+4+3*shade)*fill+9*n+fog*91,
        green=(over.green+2+2*shade)*fill+12*n+fog*103,
        blue=(over.blue+3+3*shade)*fill+20*n+fog*134;
  return {gain,red,green,blue,grey:over.grey+.08*n,heat,horizontal,shade,wet,day}
 }
 function raster(bytes,width,size,h,mid,scale,x,y,u,model){
  const pet=model.name==='dog'||model.name==='cat';
  const l=sample(x,y,u*(pet?.45:1.6),frameShade);
  const {red,green,blue,gain,grey,heat,horizontal}=l;
  const direct=1-grey,side=horizontal*1.75;
  const yScale=1/(scale*(pet?.45:1.6));
  // Only process covered samples. No canvas readback and no light baked
  // into the source texture used by the model inspector.
  for(let row=0;row<size;row++){
   const z=sat((mid-row)*yScale);
   const base=gain*(.94+.075*z-.043*l.wet*(1-z));
   const bounce=1-.52*Math.abs(z-.54);
   let start=row*width*4,end=start+4*size;
   // Packed raster rows include ample clear space for outstretched limbs.
   // Skip the transparent margins in groups, without dropping a single pixel.
   while(start+32<=end&&!(bytes[start+3]|bytes[start+7]|bytes[start+11]|bytes[start+15]|
     bytes[start+19]|bytes[start+23]|bytes[start+27]|bytes[start+31]))start+=32;
   while(end-32>=start&&!(bytes[end-1]|bytes[end-5]|bytes[end-9]|bytes[end-13]|
     bytes[end-17]|bytes[end-21]|bytes[end-25]|bytes[end-29]))end-=32;
   for(let i=start;i<end;i+=4){
    if(!bytes[i+3])continue;
    const r=bytes[i],g=bytes[i+1],b=bytes[i+2],L=.22*r+.68*g+.1*b;
    const warm=heat>0?Math.max(0,heat+side*((i/4-row*width-h)/scale))*bounce:0;
    const k=warm*(.29+.0035*L),ambient=grey*L;
    bytes[i]=(r*direct+ambient)*base+red+56*k;
    bytes[i+1]=(g*direct+ambient)*base+green+29*k;
    bytes[i+2]=(b*direct+ambient)*base+blue+8*k
   }
  }
 }
 // Use the same field for small moving cutouts. The alpha mask confines
 // all tinting to the bird, including the gaps between wing feathers.
 function feather(x,y,w,h,flying=false){
  const l=sample(x+w/2,y+h/2,0);
  const a=Math.max(.05,sat(1-l.gain+(flying?.045:0)));
  c.save();c.globalCompositeOperation='source-atop';c.globalAlpha=a;
  c.fillStyle='rgb('+Math.round((l.red+14*l.heat)/a)+','+Math.round((l.green+7*l.heat)/a)+','+Math.round(l.blue/a)+')';
  c.fillRect(x,y,w,h);c.restore()
 }
 // Retain the GPU renderer's normal maps, occlusion and point lights. Apply
 // the atmospheric correction after conversion to display colour, once.
 function material(obj,source,x,y,u,tint){
  if(demo)return source;
  const data=obj.userData;
  if(!data.coat){
   const coat=data.coat=source.clone(),compile=source.onBeforeCompile;
   const gain=data.gain=new Float32Array(4),bias=data.bias=new Float32Array(4);
   coat.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.uniforms.maruGain={value:gain};shader.uniforms.maruBias={value:bias};
    shader.fragmentShader='uniform vec4 maruGain, maruBias;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
     #include <fog_fragment>
     float greyY=dot(gl_FragColor.rgb,vec3(.22,.68,.10));
     vec3 response=mix(gl_FragColor.rgb,vec3(greyY),maruGain.w);
     gl_FragColor.rgb=response*maruGain.xyz+maruBias.rgb;
     gl_FragColor.rgb+=vec3(.17,.084,.026)*maruBias.a*(.33+greyY);
    `)
   };
   coat.customProgramCacheKey=()=>source.customProgramCacheKey()+'-maru-atmosphere'
  }
  const pet=this.name==='dog'||this.name==='cat',l=sample(x,y,u*(pet?.45:1.6),tint);
  // WebGL has already attenuated the key and sky lights. Compensate only
  // for the remaining difference and the fog above the WebGL overlay.
  const a=StreetLife.atmosphere(),flash=StreetLife.flashPower();
  const k=clamp(l.gain/(.98-.32*night-.125*rain.cover),.19,1);
  const air=1-.14*a.mist;
  data.gain.set([k*air,k*air,k*air,.25*l.grey]);
  data.bias.set([l.red/320+.105*a.sunset+.118*a.mist+flash*.29,
   l.green/320+.054*a.sunset+.13*a.mist+flash*.35,
   l.blue/340+.023*a.sunset+.143*a.mist+flash*.45,l.heat]);
  data.coat.opacity=source.opacity;data.coat.transparent=source.transparent;
  data.coat.color.copy(source.color);
  return data.coat
 }
 return {begin,galli,laneLamp,emit,stormPixel,coverAt,sample,raster,material,overcast,feather}
})();
