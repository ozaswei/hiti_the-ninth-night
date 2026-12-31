#include "cloth.h"
#include "gear.h"
int main(){
 double edge=999; double when=0; double minz=0; int contact=0;
 for(int i=0;i<1200;i++){
  Pose p=pose(i/50.);
  for(int s=0;s<2;s++){
   assert(abs((p.hands[s]-p.elbows[s]).len()-32)<.1);
   assert(abs((p.hips[s]-p.knees[s]).len()-40.)<.1);
   assert(abs((p.ankles[s]-p.knees[s]).len()-39.6)<.1);
  }
  if(p.taut>.99999){
   assert(abs((p.hook-p.hands[1]).len()-114)<.01);
   assert(abs((p.hands[0]-p.hands[1]).len()-12)<.01);
   assert(dot(unit(p.hook-p.hands[1]),unit(p.hands[1]-p.hands[0]))>.9999);
   contact++;
  }
  auto c=p.cam;View v({sin(c.angle)*cos(c.elev),sin(c.elev),cos(c.angle)*cos(c.elev)},c.o,c.span,1200,1000);
  for(auto q:{p.face(0,21),p.swordGrip+p.blade*66,p.hands[1],p.hands[0],p.ankles[0]-p.world.y*7,p.ankles[1]-p.world.y*7}){
    auto x=v.screen(q);double d=min({x.x,1200-x.x,x.y,1000-x.y});
    if(d<edge){edge=d;when=p.t;}
  }
 }
 cout<<"Checked 1,200 poses, "<<contact<<" loaded rope frames, minimum main framing margin "<<edge<<" at "<<when<<"s\n";
}
