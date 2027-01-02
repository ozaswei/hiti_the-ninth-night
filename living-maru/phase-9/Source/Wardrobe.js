// Cotton, borders and patterned caps. Palette choices are art direction.
// Reference for dye families and Dhaka weaving: Lalitpur Metropolitan City,
// Intangible Heritage of Lalitpur, p.122. See also bhaktapur.com/discover/newa-wears/.
// The same resident always keeps the same clothing across weather and view changes.
const Wardrobe=(()=>{
 const sets=[
  // blouse or shirt, sleeve, suruwa, sash, edge
  [0x952733,0x651d2b,0x342d39,0xf4dfbe,0xd59a51],
  [0x235849,0x203d37,0x43312b,0xe2cfa9,0xc57c41],
  [0xe0c59b,0x38303a,0x343039,0x992c2b,0x9e643a],
  [0x49252f,0x381f26,0x262530,0xe6d4b5,0xa85a3a],
  [0x842631,0x3a292e,0x252631,0xf0d7ac,0xd8a354],
  [0x283239,0x1e232a,0xcab28f,0xa52b2b,0xc78b55],
  [0xb2532c,0x7c2b23,0x3a2a2b,0xf0daba,0xe9b158],
  [0x2d485a,0x252c3a,0x392f32,0xc9b289,0x9c5e39]
 ];
 const roles={Aju:5,Dinesh:2,Tara:1,Gita:0,Sita:3,CatchWest:6,CatchEast:1,KiteHome:7,
  Festival0:5,Festival1:4,Festival2:0,Festival3:2,Walker0:2,Walker1:0,Walker2:1,
  Walker4:3,Walker5:6,Walker6:3,Walker7:5,Walker8:7,Walker9:0,Walker10:1};
 function dress(m,base,id){
  if(!m.b||base==='Nayan')return;
  const lady=['Bina','Rupa','Tara','Gita','Sita'].includes(base);
  const variant=roles[id]??Array.from(id).reduce((k,c)=>(k*31+c.charCodeAt(0))%sets.length,0);
  const [shirt,sleeve,pants,sash,trim]=sets[variant];
  m.wardrobe=variant;m.rig=base;
  // WebGL colour and UV attributes belong to a particular dye lot. CPU
  // skinning still shares immutable indices, weights and normals by rig.
  m.prototypeId+='/cloth'+variant;
  const {p,i,m:mat}=m;
  for(let j=0,k=0;j<i.length;j+=3,k+=4){
   const tex=mat[k+3],r=mat[k],g=mat[k+1];
   const z=(p[3*i[j]+2]+p[3*i[j+1]+2]+p[3*i[j+2]+2])/3;
   const x=Math.abs((p[3*i[j]]+p[3*i[j+1]]+p[3*i[j+2]])/3);
   let dye;
   if(tex===3||tex===13){
    if(variant===0||variant===4)continue;
    dye=x>.208?sleeve:shirt;
    if(!lady&&z>.863&&z<.919)dye=sash
   }else if(tex===6||tex===16){
    if(variant===0||variant===4)continue;
    dye=pants
   }else if((tex===4||tex===14)&&(variant===2||variant===5)){
    dye=0x231f24
   }else if(!tex){
    if(r===185&&g===40)dye=shirt;
    else if(r===255&&g===248)dye=lady?0xf0debe:sash;
    else if(r===38&&g===30)dye=sleeve;
    else if((r===71&&g===28||r===38&&g===28)&&z>.96)dye=sleeve;
    else if(r===248&&g===185)dye=trim;
    else if(!lady&&(r===38&&g===28||r===71&&g===28)&&z<.84)dye=pants;
    else if(lady&&z<.913&&(r===34&&g===53||r===28&&g===30))dye=variant%2?0x24242c:0x1d2229
   }
   if(dye===undefined)continue;
   const warp=1+.027*Math.sin(94*z+16*x);
   mat[k]=Math.round((dye>>16)*warp);mat[k+1]=Math.round((dye>>8&255)*warp);
   mat[k+2]=Math.round((dye&255)*warp);mat[k+3]=0
  }
 }
 // Smooth fur between adjacent faces without changing the paw coordinates or
 // connecting surfaces that meet at a hard crease.
 function fur(m){
  const {i,n}=m,avg=new Float32Array(n.length),degree=new Uint16Array(n.length/3);
  for(let a=0;a<i.length;a+=3)for(let j=0;j<3;j++){
   const u=i[a+j],v=i[a+(j+1)%3],x=3*u,y=3*v;
   if(n[x]*n[y]+n[x+1]*n[y+1]+n[x+2]*n[y+2]<10500)continue;
   for(let k=0;k<3;k++){avg[x+k]+=n[y+k];avg[y+k]+=n[x+k]}
   degree[u]++;degree[v]++
  }
  for(let a=0;a<n.length;a++)if(degree[a/3|0])n[a]=Math.round(.62*n[a]+.38*avg[a]/degree[a/3|0])
 }
 // The imported rigs include coincident seam faces and zero-area caps.
 // Compact once before caching. Keep the original skin and UV indices aligned.
 function clean(m){
  // Two half-weight influences can each round up to 128. The third
  // weight is implicit, so limit their sum to one byte before skinning.
  for(let k=0;k<m.w.length;k+=5)m.w[k+4]=Math.min(m.w[k+4],255-m.w[k+3]);
  const {p,i,t,m:mat}=m,seen=new Set();
  let count=0;
  for(let j=0;j<i.length;j+=3){
   const a=i[j],b=i[j+1],c=i[j+2],l=Math.min(a,b,c),r=Math.max(a,b,c);
   const key=(l*65536+a+b+c-l-r)*65536+r;
   if(seen.has(key))continue;
   const x=p[3*b]-p[3*a],y=p[3*b+1]-p[3*a+1],z=p[3*b+2]-p[3*a+2];
   const u=p[3*c]-p[3*a],v=p[3*c+1]-p[3*a+1],w=p[3*c+2]-p[3*a+2];
   if((y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2===0)continue;
   seen.add(key);
   if(j!==count*3){
    i.copyWithin(3*count,j,j+3);t.copyWithin(6*count,2*j,2*j+6);
    mat.copyWithin(4*count,4*j/3,4*j/3+4)
   }
   count++
  }
  m.i=i.slice(0,count*3);m.t=t.slice(0,count*6);m.m=mat.slice(0,count*4)
 }
 return {dress,fur,clean}
})();
