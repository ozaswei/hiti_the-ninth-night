#pragma once
void coil(Mesh&m,Pose&p){
 Frame b=p.upper.sub({-14.55,30,3.5},.025,0,-.12+.09*sin(5*p.t)*p.wind);
 double scale=1.-.13*p.cord;
 for(int j=0;j<3;j++){
   auto twine=[&](double u,double v){
    double a=tau*v,angle=tau*u,braid=angle*3-tau*40*v;
    double r=1.84+.21*sin(braid);
    double x=-1.95-j*2.11+1.3*sin(a+.76*j);
    return b(x+cos(angle)*r,(17.+j*1.17+sin(angle)*r)*cos(a)*scale,(12.52+j*.55+sin(angle)*r)*sin(a)*scale);
   };
   m.surface(13,152,twine,[&](double u,double v){return mix(rgb(0x96522a),rgb(0xf4b95c),.55+.45*sin(3*tau*u-tau*40*v));},ROPE);
 }
 for(int s:{-1,1})for(int j=0;j<2;j++)
   m.ring(b(-4.1,j*2.5-1.2,s*13.2*scale),b.x*5.81,b.z*3.8,1.11,j?copper:dark,LEATHER);
}
void lantern(Mesh&m,Pose&p){
 V down=p.lampDown;V z=p.world.z;V x=unit(cross(-down,z));z=cross(x,-down);
 Frame h{p.lampGrip+down*19,x,-down,z};
 double k=p.light;
 m.ring(h(0,15.2,0),x*4.76,-down*4.56,.65,honey);
 m.loft(h,{{.4,-9,.4},{7.58,-9,7.58},{8.71,-8.2,8.71},{8.29,-7.18,8.29},{6.81,-6.9,6.81},{6.78,-5.74,6.78},{.01,-5.74,.01}},copper,METAL);
 m.ring(h(0,-7.33),x*8.32,z*8.32,.35,gold);
 m.loft(h,{{.1,5.96,.1},{8.65,6,8.65},{8.8,6.95,8.8},{7,7.85,7},{5.38,9.83,5.38},{2.61,10.53,2.61},{1.53,11.66,1.53},{.1,11.86,.1}},copper,METAL);
 for(double y:{5.86,7.05,9.96})m.ring(h(0,y),x*(y>8?5.1:8.54),z*(y>8?5.1:8.54),.43,gold);
 double flame=sin(38*p.t)*.030+sin(12*p.t)*.062;
 m.surface(8,12,[&](double u,double v){return h(6.28*cos(tau*u),12*v-6,6.28*sin(tau*u));},[&](double u,double v){
    return mix(rgb(0x472c24),mix(rgb(0xff7d0b),rgb(0xffec73),.78*bell((v-.39)/.33)+flame),k);
 },LIT);
 for(int i=0;i<8;i++){
    double a=i*PI/4;
    auto at=[&](double a,double y,double r=7.1){return h(r*cos(a),y,r*sin(a));};
    m.rod(at(a,-6.57),at(a,6),.71,rgb(0x83432a),METAL);
    for(int s:{-1,1})
      m.curve({at(a,s*2.34),at(a+.12,s*4.12),at(a+.39,s*5.6),at(a+.62,s*4.22),at(a+PI/4,s*2.34)},{.23,.3,.5,.32,.19},honey,METAL,6,2);
    m.orb(at(a,6.42,8.38),.78,gold,METAL,8);
    m.orb(at(a,-6.56,7.12),.52,gold,METAL,8);
    if(k>.01){
      V point=at(a+PI/8,-.86,6.16);
      m.curve({point+down*2.,point,point-down*1.5,point-down*(3.21+3*flame)+x*.57},{.54,1.46,1.,.06},mix(rgb(0x4b2920),rgb(0xfff9c3),k),LIT);
    }
 }
 m.lamp=h.o;m.intensity=p.light*(1+flame);
}
void sword(Mesh&m,Pose&p){
 V grip=p.swordGrip,b=p.blade;
 V side=unit(cross(p.world.z,b)),n=unit(cross(b,side));
 Frame h{grip,b,side,n};
 m.rod(h(-11.),h(10.),1.64,dark,LEATHER);
 for(int i=0;i<11;i++)m.ring(h(-9.7+i*1.68),side*1.69,n*1.69,.29,i%3==0?honey:copper,METAL,12,6);
 m.orb(h(-11.4),2.55,honey,METAL);
 m.ring(h(-10.),side*2,n*2,.66,gold);
 m.curve({h(7.4,-7.8),h(8.5,-4.6),h(8.6),h(9.2,4.1),h(11.1,7.3)},{.59,1.33,2.31,1.48,.51},gold,METAL,12,3);
 m.orb(h(9),2.68,copper,METAL);
 for(double s:{1.,-1.})m.orb(h(9,0,s*2),1.29,rgb(0x35d2c3),EDGE);
 auto blade=[&](double u,double v){
    double w=(2.34+.38*sin(PI*v))*(1-ramp(v,.84,1));
    double hgt=(1.-abs(u))*1.12*(1-v*.79);
    double bevel=2.91*pow(v,2.7);
    return h(10+56*v,bevel+u*w,hgt);
 };
 for(int s:{-1,1})for(int k:{-1,1}){
   m.surface(5,32,[&](double u,double v){
     V g=blade(k*u,v);return g+n*((s-1)*dot(g-grip,n));},
     [&](double u,double v){return mix(k<0?rgb(0x8ba7b2):rgb(0xe7f1f0),rgb(0xffb62d),u>.81?.97:.27);},METAL,false);
 }
 for(int s:{-1,1}){
  vector<V> line;for(int j=0;j<=24;j++)line.push_back(blade(s,j/24.));
  m.tube(line,.29,mix(copper,rgb(0xffdf7d),p.draw),p.draw>.5?LIT:METAL,6,1);
 }
 m.swordTip=blade(0,1);m.swordBase=h(10);
 if(p.draw<.998){
   // sheath retracts as the sword clears the sash
   double length=1.-p.draw;
   auto caseAt=[&](double v){return blade(0,length*v);};
   m.sweep(14,16,caseAt,[&](double v){return V{3.14,1.74}*(1.-.42*pow(v,4));},n,rgb(0x302335),LEATHER);
   for(double u:{.02,.12,.87,.97})m.ring(caseAt(u),side*(3.22-1.3*pow(u,4)),n*(1.81-.67*pow(u,4)),.56,honey);
   m.ball(caseAt(1),side*1.91,n*1.15,b*1.73,copper,METAL);
 }
 double strike=pulse(p.t,7.95,8.06,8.15,8.28)+pulse(p.t,8.64,8.77,8.86,8.96)+pulse(p.t,9.22,9.44,9.68,9.84)+pulse(p.t,10.58,10.72,10.94,11.08);
 if(strike>.001){
   for(int j=0;j<=6;j++)m.fx.push_back({blade(-1,j/6.),V{82,37,7}*strike,6.55});
   m.fx.push_back({m.swordTip,V{198,112,27}*strike,4.85});
   vector<V> arc;
   for(int j=12;j>=0;j--){
     Pose q=pose(p.t-.093*j/12.);
     arc.push_back(q.swordGrip+q.blade*65.9+unit(cross(q.world.z,q.blade))*2.91);
   }
   m.curve(arc,{.001,.38*strike,.64*strike,.13},mix(copper,rgb(0xffde78),strike),LIT,7,2);
 }
}
void line(Mesh&m,Pose&p){
 if(p.t<13.024||p.t>16.15)return;
 double show=pulse(p.t,13.024,13.26,15.8,16.15);
 V up=p.ropeDir,A=p.cordStart,B=p.hook;
 if(p.t<13.66)B=mix(V{p.origin.x+106,306,1},B,ramp(p.t,13.4,13.66));
 if(p.t>15.46)B=mix(B,V{-124,305.,0},ramp(p.t,15.46,15.84));
 V to=mix(A,B,p.cord);
 V side=unit(cross(B-A,Z));
 auto path=[&](double v){return mix(A,to,v)+side*(sin(v*PI)*(1.-p.taut)*(-23+17*sin(v*tau+p.t*14)));};
 if(p.cord>.005){
   m.surface(12,100,[&](double u,double v){
    double ph=tau*u,r=1.28+.16*sin(ph*3+v*tau*34*p.cord);
    return path(v)+(side*cos(ph)+Z*sin(ph))*r;
   },[&](double u,double v){return mix(rgb(0x9f542e),rgb(0xfbc866),.5+.5*sin(u*3*tau+v*tau*34*p.cord));},ROPE);
   m.rod(to-unit(to-A)*3,to,1.62,copper,METAL);
   m.ring(to+unit(to-A)*1.63,X*2.68,Y*2.71,.86,honey);
 }
 if(p.taut>.925)m.tube({A,p.hands[0],p.hands[0]-up*6,p.hands[0]-up*10+X*2.54},1.07,honey,ROPE);
 m.ring(B+Y*4,X*6.21*show,Y*6.21*show,1.66*show,copper);
 m.ring(B+Y*4,X*5.14*show,Y*5.14*show,.53*show,gold);
 m.rod(B+Y*10.,B+Y*220,1.12*show,dark,LEATHER);
 m.orb(B+Y*11,3.2*show,honey,METAL);
}
void gear(Mesh&m,Pose&p){coil(m,p);lantern(m,p);sword(m,p);line(m,p);}
