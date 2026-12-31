#include "cloth.h"
#include "gear.h"
int main(int argc,char**argv){
 double time=argc>1?atof(argv[1]):0.;
 int height=argc>2?atoi(argv[2]):820;
 int width=height*6/5;
 int start=argc>3?atoi(argv[3]):0, stop=argc>4?atoi(argv[4]):1;
 double rate=argc>5?atof(argv[5]):50;
 string dir=argc>6?argv[6]:"";
 #pragma omp parallel for schedule(dynamic,1)
 for(int frame=start;frame<stop;frame++){
  double t=time+frame/rate; Pose p=pose(t);Mesh m;
  m.pts.reserve(92000);m.tris.reserve(170000);
  dress(m,p);limbs(m,p);head(m,p.face,t,p.wind,p.blink,p.effort);gear(m,p);
  Raster r(width,height);
  for(int i=0;i<2;i++)r.feet[i]=p.world.sub(p.foot[i],p.toe[i]*D,p.splay[i])(4,-7,0);
  r.render(m,p.cam,t);
  char path[300];snprintf(path,sizeof(path),"%s/%04d.ppm",dir.c_str(),frame);
  FILE*f=dir.empty()?stdout:fopen(path,"wb");
  fprintf(f,"P6\n%d %d\n255\n",width,height);fwrite(r.frame.data(),1,r.frame.size(),f);if(!dir.empty())fclose(f);
 }
}
