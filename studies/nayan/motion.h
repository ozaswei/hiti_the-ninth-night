#include "render.h"
struct Pose{
 double t=0,h=84,lean=0,yaw=0,tilt=0,headYaw=0,neck=0,roll=0,hipyaw=0,bank=0,spinY=0;
 V foot[2]{{15,7,-8.5},{-12,7,8.5}};
 double toe[2]{0,0},splay[2]{-.32,.1};
 double wind=.1,accel=0,effort=0,lamp=0,light=0,lampa=0,draw=0,hold=0,sword=-146,swy=0,reach=0,throwing=0,hang=0,cord=0,taut=0,theta=0,blink=0;
 V hand[2]{{13,77,-20},{7,75,21}},pivot{},hip{},ropeDir=Y;
 V lampGrip{12,90,-14},swordGrip{11,89,17},contact{};
 V origin{};
 Frame world,upper,waist,face;
 Camera cam;
 V elbows[2],shoulders[2],knees[2],hips[2],ankles[2],hands[2],wrists[2],grips[2];
 double fingers[2]{};
 V blade{},lampPoint{},lampDown{},hook{},cordStart{},cordEnd{};
 double shadowTravel=0;
};
V joint(V a,V b,double L,double R,V pole){
  V ab=b-a;double d=min(ab.len(),L+R-.01);V k=unit(ab);
  double x=(sq(L)-sq(R)+sq(d))/(2*max(.01,d));
  return a+x*k+unit(pole-k*dot(k,pole))*sqrt(max(.01,sq(L)-x*x));
}
Pose pose(double t){
 Pose p;p.t=t;
 auto on=[&](double a,double b){return ramp(t,a,b);};
 auto w=[&](double a,double b,double c,double d){return pulse(t,a,b,c,d);};
 auto k=[&](initializer_list<pair<double,double>> v){return keys<double>(t,v);};
 auto pt=[&](initializer_list<pair<double,V>> v){return keys<V>(t,v);};
 const double dur=24.,breath=sin(t*tau/3.);
 p.h+=.55*breath;p.lean=-2-.83*breath;p.headYaw=10+3*sin(t*tau/6);
 p.yaw=13;p.hipyaw=5;p.neck=-1+2*breath;
 p.hand[1].x+=1.13*breath;p.hand[1].y+=.8*breath;
 for(double b:{.23,1.86,3.14,5.64,7.35,8.9,11.65,13.23,15.77,16.72,17.84,19.78,20.81,22.63,23.91})p.blink+=bell((t-b)/.047);
 p.light=w(.61,1.12,2.,2.73);p.lamp=w(.29,1.27,1.91,2.66);
 p.lampa=k({{.3,0},{.86,-21},{1.35,12},{1.64,-5},{1.95,2},{2.27,15},{2.68,-9},{2.88,0}});
 double look=w(.14,.52,2.15,2.78);
 p.neck+=-20*look+22*w(.94,1.54,1.94,2.36);
 p.yaw+=-12*look; p.headYaw-=11*look;
 p.hand[0]=mix(p.hand[0],pt({{.26,{12,90,-14}},{.72,{40,102,-17}},{1.39,{44,145,-11}},{1.82,{43,147,-10}},{2.23,{40,111,-17}},{2.6,{12,90,-14}}}),w(.01,.28,2.58,2.84));
 p.hand[1]+=V{-10,2,0}*p.lamp;
 // blend stance to gait in distance space; contralateral arms
 double travel=w(2.48,2.94,6.36,6.89)+w(11.83,12.39,13.33,13.69)+w(15.87,16.22,16.6,17.33);
 double run=w(3.38,4.21,6.46,6.8)+w(11.84,12.42,13.3,13.7)+w(15.84,16.28,16.56,17.29);
 double stride=(t-2.64)*.94+max(0.,t-3.4)*.53;
 if(t>11.)stride=(t-12.11)*1.45;
 if(t>15.)stride=(t-16.31)*1.33;
 double step=tau*stride;
 p.wind+=travel*.47+run*.44;
 p.h+=travel*(-3.3-1.5*cos(step*2-1.52))+run*(-3.4-2.15*cos(step*2-1.19));
 p.yaw+=travel*(-11+sin(step+.21)*(10+run*11));
 p.hipyaw-=travel*(6+sin(step+.23)*10);
 p.bank+=travel*3.3*cos(step);p.lean-=travel*(5+1.2*sin(step*2)) + run*(12+1.4*cos(step*2));p.neck+=run*10;
 p.headYaw-=travel*7;
 for(int i=0;i<2;i++){
   int s=i*2-1;
   double q=stride+.28+.5*i;q-=floor(q);
   double stand=.61-.215*run, ext=19+run*10, fore=1.-2*min(1.,q/stand),raise=0,tilt=0;
   if(q>=stand){
    double u=sat((q-stand)/(1-stand));
    fore=-cos(PI*u)-.4*sin(tau*u)*run;
    raise=pow(sin(PI*u),1.54)*(13+run*19)*(1+.37*cos(PI*u));
    tilt=sin(u*PI)*(-35-26*run+sin((u-.47)*PI)*48);
   }else tilt=-26*ramp(q/stand,.65,1)+8*ramp(q/stand,.29,0);
   V foot{fore*ext,7+raise+abs(min(0.,tilt))*.237+max(0.,tilt)*.098,s*(6.5-run)};
   p.foot[i]=mix(p.foot[i],foot,travel);p.toe[i]=tilt*travel;p.splay[i]*=1.-travel*.87;
   double arm=-cos(tau*(q+.018+.064*run));
   double ang=(-6.-10*run+arm*(26+13*run))*D;
   double elbow=ang+(26+run*49+arm*(8+run*4))*D;
   V sh={6+run*9-s*2*sin(step),128+run*(-7.3),s*18.};
   V walk=sh+xy(ang-PI*.5)*27.+xy(elbow-PI*.5)*29.;walk.z+=s*3.0;
   p.hand[i]=mix(p.hand[i],walk,travel);
 }
 auto squash=[&](double a,double b,double c,double d,double depth){
   double v=w(a,b,c,d);p.lean-=depth*v*.79;p.h-=depth*v;p.neck+=depth*v*.36;
 };
 auto parabola=[&](double a,double b,double height){
   double v=sat((t-a)/(b-a));return 4*v*(1-v)*height;
 };
 auto limbs=[&](double u,V fl,V fr,V hl,V hr,double al,double ar){
    p.foot[0]=mix(p.foot[0],fl,u);p.foot[1]=mix(p.foot[1],fr,u);
    p.hand[0]=mix(p.hand[0],hl,u);p.hand[1]=mix(p.hand[1],hr,u);
    p.toe[0]=mix(p.toe[0],al,u);p.toe[1]=mix(p.toe[1],ar,u);
 };
 double jump=w(4.39,4.69,5.41,5.78);
 squash(4.21,4.42,4.42,4.59,13);squash(5.36,5.585,5.585,5.88,16);
 p.origin.y+=parabola(4.5,5.54,54.);
 p.lean+=jump*12;p.neck-=jump*12;p.yaw+=jump*11;
 limbs(jump,pt({{4.51,{-28,18,-8}},{4.96,{-45,39,-10}},{5.53,{-9,9,-7}}}),
     pt({{4.55,{5,13,7}},{4.94,{32,46,9}},{5.56,{34,14,9}}}),
     pt({{4.6,{43,162,-14}},{5.1,{55,145,-21}},{5.53,{48,95,-23}}}),
     pt({{4.55,{-31,102,21}},{5.,{-42,114,24}},{5.52,{-26,87,30}}}),-54,-13);
 double landing=w(5.37,5.54,5.62,5.87);
 limbs(landing,{-22,11,-8},{20,7,8},{34,81,-23},{-26,84,23},-16,0);
 double dash=w(5.89,6.18,6.39,6.83);
 p.h-=21*dash;p.lean-=34*dash;p.wind+=.84*dash;p.neck+=30*dash;p.yaw-=16*dash;
 limbs(dash,{-52,15,-8},{19,7,8},{5,97,-24},{-13,87,25},-31,-4);
 p.accel+=w(5.92,6.1,6.29,6.49)-w(6.41,6.59,6.7,7.18);
 // hand tracks the hilt in the draw, blocks and two slashes
 p.hold=w(6.68,6.99,12.13,12.42);
 p.draw=w(7.,7.42,11.76,12.14);
 double duel=w(6.49,7.13,11.77,12.27);
 double hit=w(7.77,8.05,8.22,8.64),cut=w(8.51,8.79,8.93,9.31),twirl=w(9.26,9.68,9.82,10.16);
 p.lean+=k({{6.63,0},{7.12,-15},{7.54,-1},{7.82,7},{8.09,-23},{8.51,-12},{8.82,-6},{9.14,2},{9.57,-19},{10.0,-5},{10.34,0}});
 p.h-=duel*6+11*hit+6*cut+11*twirl;
 p.yaw+=k({{6.76,0},{7.07,-31},{7.48,-15},{7.78,23},{8.12,-53},{8.41,-22},{8.78,4},{9.1,11},{9.3,-12},{9.82,-34},{10.2,0}});
 p.neck+=hit*9;p.headYaw-=duel*9;p.effort=duel;
 p.spinY=-360*on(9.18,9.89);
 p.wind+=duel*.45+twirl*.84;
 limbs(duel,{-29-hit*6,7,-11},{24+hit*7,7,10},
     pt({{7.03,{29,107,-19}},{7.46,{9,116,-28}},{7.79,{43,127,-16}},{7.97,{23,90,-28}},{8.13,{-15,88,-25}},{8.64,{7,121,-22}},{9.32,{33,110,-19}},{9.5,{14,86,-24}},{9.66,{-32,102,-17}},{10.11,{22,92,-21}}}),p.hand[1],0,0);
 p.swordGrip=pt({{7.,{11,89,17}},{7.29,{32,99,24}},{7.49,{38,124,17}},{7.64,{35,127,19}},{7.87,{-6,165,24}},{7.99,{56,142,15}},{8.135,{75,91,13}},{8.34,{52,74,13}},{8.53,{27,78,26}},{8.74,{59,120,27}},{8.92,{29,155,24}},{9.16,{11,136,25}},{9.38,{47,108,26}},{9.68,{68,100,18}},{9.92,{44,85,19}},{10.23,{25,98,20}}});
 p.sword=k({{7.,-146},{7.2,-72},{7.39,23},{7.51,73},{7.64,66},{7.87,177},{7.99,114},{8.12,-7},{8.34,-48},{8.55,-71},{8.77,13},{8.99,106},{9.18,68},{9.42,0},{9.68,-6},{9.95,-32},{10.2,-58}});
 p.swy=k({{7.,0},{7.25,34},{7.52,-11},{7.87,14},{8.24,-11},{8.58,28},{8.92,-20},{9.38,35},{9.75,14},{10.1,0}});
 // descending strike, contact and tight forward rebound
 double down=w(10.13,10.53,10.95,11.24),ball=w(10.85,11.10,11.38,11.66);
 p.origin.y+=parabola(10.19,10.94,48)+parabola(10.94,11.77,73)+w(10.23,10.89,10.94,11.74)*11;
 squash(9.98,10.17,10.17,10.32,15);
 squash(11.63,11.81,11.81,12.15,18);
 p.roll=-360*on(10.942,11.61);
 p.lean-=down*12+ball*22;p.neck-=ball*13;
 p.wind+=down*.46+ball*.32;
 limbs(down,{-27,40,-9},{24,41,12},{-26,130,-19},p.hand[1],-43,-8);
 limbs(ball,{-2,61,-11},{18,56,10},{44,91,-19},p.hand[1],-45,-34);
 if(t>10.23){
   p.swordGrip=pt({{10.23,{25,98,20}},{10.48,{51,133,19}},{10.74,{39,78,22}},{10.96,{33,67,18}},{11.19,{42,100,21}},{11.48,{33,109,18}},{11.75,{48,84,20}},{12.14,{11,89,17}}});
   p.sword=k({{10.23,-58},{10.49,33},{10.81,-84},{10.96,-99},{11.16,-123},{11.49,-148},{11.74,-40},{12.14,-146}});
 }
 // airborne cast, two-handed loaded pendulum, then tangent release
 p.reach=w(12.95,13.53,15.44,16.12);
 p.throwing=w(13.21,13.53,15.45,15.86);
 p.cord=w(13.24,13.61,15.47,15.88);
 p.taut=w(13.47,13.64,15.46,15.63);
 p.hang=w(13.15,13.68,15.42,16.02);
 double swing=(t-14.56)*1.53;
 p.theta=47*sin(swing)*D;
 double pend=204*(1-cos(p.theta));
 double ht=26+pend;
 double releaseY=26+204*(1-cos(47*D*sin(.91*1.53)));
 p.origin.y+=t<13.65?parabola(13.14,14.16,releaseY):t<15.47?ht:
    (1-sat((t-15.47)/.81))*releaseY+parabola(15.47,16.28,19.);
 if(t>13.33&&t<13.65)p.origin.y=mix(p.origin.y,ht,on(13.33,13.65));
 p.origin.x+=-30*on(5.53,6.03)+76*on(6.02,6.39)-46*on(6.39,7.1);
 p.origin.x+=w(13.12,13.6,15.45,16.21)*(sin(p.theta)*58.);
 squash(12.91,13.11,13.11,13.24,14);
 squash(16.18,16.32,16.32,16.62,16);
 double pump=sin(swing);
 p.lean+=p.hang*(5+3*cos(swing));p.neck+=p.hang*(2-24*pump);
 p.yaw-=p.hang*7;
 p.roll+=p.hang*(p.theta/D*.81+9*cos(swing));
 p.headYaw-=p.hang*5;
 p.wind+=p.hang*(.22+.74*cos(swing));
 V a={-23+32*pump,18+12*sq(pump),-9},b={16+43*pump,16+20*sq(pump)+7*pump,10};
 limbs(p.hang,a,b,{13,165,-7},{13,179,6},-37+20*pump,-19+16*pump);
 double launch=w(12.9,13.14,13.19,13.57);
 p.hand[1]=mix(p.hand[1],pt({{13.13,{-25,142,24}},{13.26,{8,171,28}},{13.38,{49,158,18}},{13.57,{15,177,7}}}),launch);
 double free=w(15.45,15.86,16.08,16.41);
 limbs(free,{-39,24,-8},{36,39,10},{53,123,-22},{-43,127,29},-39,-21);
double touch=w(16.11,16.28,16.34,16.57);
 limbs(touch,{-24,10,-8},{22,7,8},{39,97,-18},{-19,95,27},-14,0);
 // quiet sword flourish and a folded-arm lookout
 double relax=w(17.45,17.91,20.04,20.47);
 double toss=w(18.36,18.45,19.25,19.36);
 double crossed=w(20.56,21.43,22.98,23.88);
 if(t>17.32){
   p.hold=w(17.45,17.91,20.03,20.44);
   p.draw=w(17.94,18.26,19.66,20.04);
   p.swordGrip=pt({{17.93,{11,89,17}},{18.17,{39,99,21}},{18.30,{43,95,25}},{18.46,{52,127,17}},{18.86,{54,114,19}},{19.25,{51,118,16}},{19.41,{46,98,23}},{19.65,{34,93,22}},{20.03,{11,89,17}}});
   p.sword=k({{17.94,-146},{18.13,-49},{18.33,-19},{18.46,12},{19.25,-348},{19.52,-378},{19.7,-412},{20.03,-506}});
   p.swy=16*w(17.94,18.18,18.28,18.43)+26*w(19.37,19.62,19.76,20.04);
   p.neck+=k({{17.51,0},{17.91,-16},{18.25,-5},{18.64,18},{18.95,15},{19.34,-9},{19.96,-13},{20.5,0},{21.49,4},{22.13,11},{23.68,0}});
   p.headYaw+=k({{17.51,0},{17.91,13},{18.31,7},{18.82,1},{19.92,11},{20.6,0},{21.62,18},{22.84,-23},{23.94,0}});
   p.lean+=5*toss-3*crossed;
   p.yaw+=-22*relax+5*crossed;
   p.h-=6*w(18.05,18.28,18.28,18.52)+4*w(19.23,19.4,19.4,19.69);
   p.hand[0]+=V{-16,3,-2}*relax;
   double folding=w(20.47,21.03,23.25,23.87);
   p.hand[0]=mix(p.hand[0],V{34,107,-13},folding);
   p.hand[1]=mix(p.hand[1],V{33,101,18},folding);
   double locked=w(20.93,21.51,22.99,23.4);
   p.hand[0]=mix(p.hand[0],V{29,108,8},locked);
   p.hand[1]=mix(p.hand[1],V{24,118,-9},locked);
 }
 // reference space to rig
 p.world=Frame{}.sub(p.origin+Y*p.h,p.roll*D).sub({},0,p.spinY*D);
 p.world.o=p.world.o-p.world.y*p.h;
 p.waist=p.world.sub({0,p.h,0},p.lean*.43*D,p.hipyaw*D);
 p.upper=p.world.sub({0,p.h,0},p.lean*D,p.yaw*D,p.bank*D);
 p.face=p.world.sub({0,p.h,0},(p.lean*.68+p.neck)*D,p.headYaw*D);
 p.face.o=p.upper(1,54)+p.face.y*13.3;

 p.swordGrip=mix(p.waist(11,8,17),p.world(p.swordGrip),p.draw);
 p.blade=unit(mix(p.waist.dir(xy(-146*D)),p.world.dir(xy(p.sword*D)*cos(p.swy*D)+Z*sin(p.swy*D)),p.draw));
 p.hand[1]=mix(p.world(p.hand[1]),p.swordGrip,p.hold);
 p.hand[0]=p.world(p.hand[0]);
 p.ropeDir=spin(Y,p.theta);

 V overhead=p.upper(36.,91.,3.2);
 p.hook=overhead+p.ropeDir*114;
 p.hand[1]=mix(p.hand[1],overhead,p.taut);
 p.hand[0]=mix(p.hand[0],overhead-p.ropeDir*12,p.taut);
 double arms=w(20.90,21.50,22.99,23.4);
 p.lampDown=spin(-Y,(p.lampa+8*run*sin(step-.53)+p.roll-4*travel)*D);
 for(int i=0;i<2;i++){
  double s=i*2-1;
  V hip=p.waist(0,0,7.85*s),ank=p.world(p.foot[i]);
  V shoulder=p.upper(0,46.6,16.45*s),hand=p.hand[i];
  hand=mix(hand,p.upper(i?18.4:20.8,i?34.:24.,i?-12.:12.),arms);
  V dir=unit(hand-shoulder);
  bool rope=p.taut>.99;
  if((hand-shoulder).len()>59.9&&!rope)hand=shoulder+dir*59.9;
  V pole=cross(dir,p.world.z);
  double high=ramp(dot(dir,p.world.y),.22,.92);
  pole+=p.world.z*(s*(.29+.41*high));
  pole=unit(mix(unit(pole),p.upper.dir(V{.44,-1.,.20*s}),arms));
  pole=unit(mix(pole,p.world.dir({.9,-.61,.13*s}),p.taut));
  if((hand-shoulder).len()<16.0)hand=shoulder+dir*16.0;
  V el=joint(shoulder,hand,28.,32.,pole);
  p.hips[i]=hip;p.ankles[i]=ank;
  p.knees[i]=joint(hip,ank,40.,39.6,p.world.dir({1,0,.13*s}));
  p.shoulders[i]=shoulder;p.elbows[i]=el;p.hands[i]=hand;
  p.wrists[i]=hand-unit(hand-el)*5.65;
  p.fingers[i]=max(i?p.hold:w(.1,.29,2.6,2.83),max(.37*travel,p.reach));
 }
 if(p.hold>.98)p.swordGrip=p.hands[1];
 p.lampGrip=mix(p.waist(12,9,-14),p.hands[0],w(.24,.43,2.41,2.61));
 if(t>18.36&&t<19.34){
    p.fingers[1]*=(1.-toss);
    if(t>=18.46 && t<=19.25){
      double u=(t-18.46)/.79;
      V pivot=mix(V{70.6,131.,17},V{69.6,122.,16},u)+Y*(4*u*(1-u)*55.);
      double a=(12-360*u)*D;
      p.blade=xy(a);
      p.swordGrip=pivot-p.blade*19.;
    }
 }
 p.cordStart=p.hands[1];
 p.cam.angle=D*(43-21*w(2.32,3.78,6.4,7.43)-20*w(7.46,7.95,11.75,12.9)-46*w(12.21,13.7,16.2,17.44));
 p.cam.elev=D*(5.1+1.9*duel);
 double zoom=w(12.45,13.68,15.53,16.79);
 p.cam.span=209+18*travel+36*jump+17*dash+57*duel+39*down+ball*12+zoom*136;
 p.cam.o={-4.+9*travel+duel*20+13*hit-15*twirl,87+8*duel+p.origin.y*(.62+.17*ball)+zoom*70,0};
 p.cam.angle+=D*(-22*relax+10*crossed);
 p.cam.span+=62*w(17.75,18.39,19.48,20.23);
 p.cam.o.x+=32*w(17.58,18.44,19.51,20.14);
 p.cam.o.y+=26*w(17.75,18.39,19.48,20.23);
 p.cam.move=max(0.,min(t-2.68,4.08))*73+max(0.,min(t-3.86,2.85))*91+123*on(5.89,6.52)+36*on(7.81,8.19)+67*on(9.21,9.96)+44*on(10.3,11.94)+max(0.,min(t-12.16,4.84))*144;

 // the flagstone texture repeats over exactly six slabs
 p.cam.move*= (6.*4./.021)/(4.08*73+2.85*91+123+36+67+44+4.84*144);
 return p;
}
