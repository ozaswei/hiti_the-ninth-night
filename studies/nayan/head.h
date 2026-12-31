#pragma once
#include "model.h"
void head(Mesh&m,Frame f,double t,double air,double blink,double focus){
 // temple, cheek and jaw contours measured vertically from mid-face
 vector<V> profile{{1,-12.6,1.6},{5.8,-12.1,4.0},{7.55,-10.9,6.9},{8.9,-7.8,9.8},{10.7,-3.9,11.55},{11.2,0,11.85},{11.3,3.1,11.96},{11.65,7,11.83},{11.7,10,10.8},{9,13,8},{.2,14.4,.2}};
 vector<double> ctr{4.2,3.45,2.1,1.05,-.2,-.45,-.42,-.73,-1.1,-1,0};
 auto fx=[&](double a,double y,double rx,double rz,double c,double out=0.){
   double z=sin(a)*rz,az=abs(z),x=c+cos(a)*rx;
   if(cos(a)>0){
    x+= (1.3*bell((y+.3)/4.35)*bell(z/1.32)+2.64*bell((y+3.4)/1.36)*bell(z/1.92)
      +.61*bell((y+3.86)/.68)*bell((az-1.60)/.71)-.85*bell((y-.48)/1.75)*bell((az-5.)/2.72)
      +.59*bell((y-2.64)/1.2)*bell((az-4.)/3.5)+.57*bell((y+6.75)/1.6)*bell(z/4.)
      +.74*bell((y+2.96)/2.4)*bell((az-6.1)/2.55))*sm(cos(a)*2.);
   }
   return f(x+out,y,z);
 };
 auto at=[&](double y,double z,double out=0.){
    double l=0,r=1;for(int i=0;i<14;i++){double v=(l+r)*.5;if(spline(profile,v).y>y)r=v;else l=v;}
    V p=spline(profile,l);return fx(asin(clamp(z/p.z,-1.,1.)),y,p.x,p.z,spline(ctr,l),out);
 };
 m.surface(112,64,[&](double u,double v){
   V p=spline(profile,v);return fx(u*tau,p.y,p.x,p.z,spline(ctr,v));
 },[&](double u,double v){
   V p=spline(profile,v);double az=abs(p.z*sin(tau*u));
   double blush=bell((az-6.3)/2.9)*bell((p.y+3.8)/1.8);
   return mix(rgb(0xe39664),rgb(0xdb6744),blush*.59)*(.91+.09*sm((p.y+12.)/5));
 },SKIN);
 for(int s:{-1,1}){
   Frame ear=f.sub({-.85,-2.,s*11.53},-.25,s*.23);
   m.ell(ear,{0,0,0},{2.38,3.65,1.47},palm,SKIN);
   m.ell(ear,{.2,-.05,s*1.27},{1.56,2.50,.35},rgb(0x9b4b38),SKIN);
   m.curve({ear(.66,-1.5,s*1.61),ear(-.47,-.04,s*1.74),ear(.27,1.32,s*1.49),ear(.97,1.4,s*1.32)},{.1,.39,.38,.06},palm,SKIN);
   if(s==1)m.orb(ear(.18,-3.04,1.04),.54,gold,METAL);
   auto eye=[&](double u,double v,double ext=0.){
    double z=(2.40+5.66*u),q=pow(max(.00001,sin(PI*u)),.79);
    double y=.20+.57*u-.40*blink+q*mix(-.94,1.31,v)*(1-blink);
    return at(y,s*z,.14+(.19+.26*sin(PI*v))*q*(1.-blink)+ext);
   };
   if(blink<.97)m.surface(36,19,[&](double u,double v){return eye(u,v);},[&](double u,double v){
    double d=hypot((u-.445)*5.66,(v-.51)*2.42*(1-blink));
    if(d<.82)return ink;
    if(d<1.30)return mix(rgb(0x251623),rgb(0xa04c24),sat(1-v));
    if(d<1.46)return hair;
    return mix(rgb(0xffe8cb),rgb(0xb48568),v*v*.62);
   },EYE,false);
   if(blink<.55)m.orb(eye(.35,.69,.06),.205,rgb(0xfff2d2),LIT);
   vector<V> lid,lower,brow;
   for(int i=0;i<=9;i++){
    double v=i/9.;
    lid.push_back(eye(v,1,.08));lower.push_back(eye(v,0,.04));
    brow.push_back(at(3.07+1.19*sin(v*2.15)-sq(v)*.4+focus*(v-.45),s*(1.87+6.73*v),.19));
   }
   lid.push_back(at(1.31-blink*.4,s*8.51,.09));
   m.curve(lid,{.06,.21,.265,.31,.03},ink,HAIR,8,2);
   m.curve(lower,{.02,.10,.13,.10},rgb(0x64302b),HAIR,7,2);
   m.curve(brow,{.21,.47,.51,.37,.02},hair,HAIR,9,2);
   m.curve({at(-4.1,s*.86,.07),at(-4.15,s*1.49,.08),at(-4.,s*2.04,.08)},{.033,.145,.033},rgb(0x7c392c),SKIN);
 }
 m.curve({at(-6.65,-3.26),at(-6.88,-1.7,.08),at(-6.79,0,.12),at(-6.87,1.7,.08),at(-6.52,3.37)},{.035,.24,.22,.18,.02},rgb(0x84362d),SKIN);
 m.curve({at(-7.13,-1.8),at(-7.37,0,.11),at(-7.04,2.1)},{.02,.23,.02},rgb(0xe28962),SKIN);
 // swept locks and nape
 m.ell(f,{-4.1,5.,0},{10.67,10.45,13.08},hair,HAIR,36);
 m.ell(f,{-6.45,-.58,0},{7.8,8.7,11.93},hair,HAIR,32);
 for(int s:{-1,1}){
  for(int i=0;i<11;i++){
   double q=i/10.,sway=(.28+air)*sin(6*t+.72*i),x=4.-16*q;
   double z=12.35-5*pow(q,2.45),y=.1-6.8*q+cos(i*6)*1.6;
   if(i<2)y-=2.;
   m.curve({f(x+1,9.4,z*s*.78),f(x,5.5,z*s),f(x-1.4,y+2.6,(z+.85)*s),f(x-3.2-air*1.1,y+.04+sway,(z-.3)*s),f(x-5.-q*2-air*2,y+.94+sway,(z-.52)*s)},{1.14,2.21,1.55,.95,.018},hair*(.94+.13*(i%3)),HAIR,10,3,f.z,.66);
  }
  m.curve({f(6.9,8.3,9.6*s),f(5.6,5.2,10.9*s),f(4.3,2.8,11.46*s),f(4.59,-2.66,s*11.3)},{2.47,2.18,1.36,.06},hair,HAIR,12,5);
  m.curve({f(6.,9.9,s*11),f(4.64,6.4,s*13),f(.05,4.8,s*14.76),f(-2.45,5.8,s*14.92)},{1.14,1.61,.84,.04},hair*1.18,HAIR);
 }
 for(int i=0;i<8;i++){
    double z=-9.7+i*2.72,y=3.55+1.55*sin(i*4.54);
    auto front=[&](double y,double z,double more){return f(sqrt(max(1.,161.-.74*z*z))+more,y,z);};
    m.curve({front(11,z-2,-2),front(8.41,z,.37),front(6.52,z+1.67,.46),front(y+.89,z+1.26,.0),front(y+sin(7*t+i)*.35,z+.21,-.6)},{1.26,1.93,1.37,.85,.025},hair*(1+.1*(i%2)),HAIR,10,4,f.x,.64);
 }
 Frame hat=f.sub({-1,8.8,0},.112,.0,-.046);
 auto topi=[&](double a,double u){
   double w=1.-.128*u+.015*sin(u*PI);
   return hat(14.56*w*cos(a)-1.03*u,11.73*u+.78*cos(a*2)*(.28+u*.72)+.13*sin(a*6),13.55*w*sin(a));
 };
 m.surface(64,14,[&](double u,double v){return topi(u*tau,v);},[&](double u,double v){return mix(rgb(0x11111f),rgb(0x30273a),.43+.12*sin(u*22)*sin(v*4));},VELVET);
 m.surf(64,6,[&](double u,double v){return mix(hat(-1.,11.57,0),topi(u*tau,1),v);},rgb(0x2b2633),VELVET);
 for(double y:{.01,.076,.993}){
   vector<V> edge;for(int i=0;i<=60;i++)edge.push_back(topi(i*tau/60,y));m.tube(edge,y<.02?.39:.116,rgb(0x403547),VELVET,6,1);
 }
}
