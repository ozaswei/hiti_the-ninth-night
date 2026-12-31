#include "cloth.h"
#include "gear.h"
// One inspection pose for interchange with mesh tools. Motion is authored by the procedural rig in motion.h.
int main(int argc,char**argv){
 Pose p=pose(argc>1?atof(argv[1]):1.56);
 Mesh m;dress(m,p);limbs(m,p);head(m,p.face,p.t,p.wind,p.blink,p.effort);gear(m,p);
 uint32_t len=m.pts.size();fwrite(&len,sizeof(len),1,stdout);
 auto vec=[](V x){float out[]={float(x.x),float(x.y),float(x.z)};fwrite(out,4,3,stdout);};
 for(auto&v:m.pts)vec(v.p*.01);
 for(auto&v:m.pts)vec(v.n.len()>.2?unit(v.n):Y);
 for(auto&v:m.pts){
   auto fn=[](double v){return pow(sat(v/255.),2.2);};
   vec({fn(v.c.x),fn(v.c.y),fn(v.c.z)});
 }
 for(auto&f:m.tris){
   int buf[]={int(m.pts[f.a].m),f.a,f.b,f.c};
   fwrite(buf,4,4,stdout);
 }
}
