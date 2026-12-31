#include "motion.h"
#include "head.h"
void limbs(Mesh&m,Pose&p){
 for(int i=0;i<2;i++){
   double s=i*2-1,t=p.t;
   V hip=p.hips[i],knee=p.knees[i],ank=p.ankles[i],a=unit(knee-hip),b=unit(ank-knee);
   // a single loft through each knee, with a fold fan following its flexion
   auto leg=[&](double v){
     double q=(v-.5)*2;
     return knee+(q>0?ank-b*4.8-knee:knee-hip)*q+(b-a)*(.98*bell(q/.11));
   };
   double flex=sat(1.-dot(a,b));
   vector<double> widths{9.75,10.5,10.,9.22,8.51,7.93,7.24,7.,6.31,5.56,5.07,4.36};
   auto pants=[&](double u,double v){
     double r=spline(widths,v)+.39*sin(4*u*tau+1.3*v);
     double ph=u*tau,fold=sin(12*ph+v*5)*.17+sin(6*ph-3*v)*.37;
     double x=v+.065*sin(ph+.35)+.012*cos(4*ph-v*10);
     fold+=.45*sin(57*x+sin(ph*2))*bell((v-.858)/.084)*(.54+.46*cos(ph*2));
     fold+=(.47+.52*flex)*sin(53*x)*bell((x-.51)/.082)*(.65-.35*cos(ph));
     fold+=.56*sin(49*x-1.2*sin(ph))*bell((x-.17)/.13);
     r+=fold;
     V k=unit(mix(a,b,sm((v-.43)/.14))),fwd=unit(cross(p.world.z,k)),out=cross(k,fwd);
     return leg(v)+fwd*(cos(ph)*r)+out*(sin(ph)*r*.92);
   };
   m.surface(30,56,pants,[&](double u,double v){return linen*(.96+.04*cos(7*u*tau+v*3)-.14*bell((v-.005)/.23));},FABRIC);
   for(double y:{.93,.965}){
     vector<V> hem;for(int j=0;j<=28;j++)hem.push_back(pants(j/28.,y));m.tube(hem,.26,cream,FABRIC,6,1);
   }
   // curved shoe last with thin dark rubber outsole and saddle-stitched binding
   Frame shoe=p.world.sub(p.foot[i],p.toe[i]*D,p.splay[i]);
   auto sole=[&](double a,double y,double scale){
    double x=5.6+12.25*scale*cos(a),z=(4.54+.73*cos(a))*scale*sin(a);
    return shoe(x,y+1.7*pow(max(0.,cos(a)),4.),z);
   };
   m.surf(36,5,[&](double u,double v){return sole(tau*u,-7+v*2.1,1.02+.02*sin(PI*v));},rgb(0x241d28),LEATHER);
   m.surf(36,3,[&](double u,double v){return sole(tau*u,-7,v*1.02);},ink,LEATHER);
   m.surf(36,4,[&](double u,double v){return sole(tau*u,-5.43+1.25*v,1.04);},rgb(0xc08753),LEATHER);
   auto shoeUpper=[&](double u,double v){
     double a=u*tau;
     V lo=sole(a,-4.24,1.025);
     V hi=shoe(1.24+6.04*cos(a),1.05+1.65*cos(a),3.98*sin(a));
     return mix(lo,hi,pow(v,1.36))+shoe.y*(1.15*sin(PI*v));
   };
   m.surf(32,11,shoeUpper,rgb(0x211d2c),VELVET);
   m.curve({ank-b*9,ank-b*4,ank,shoe(2,-2,0)},{3.77,3.48,3.47,2.98},skin,SKIN,14,3);
   m.ell(shoe,{.49,-.2,0},{5.08,3.58,3.9},skin,SKIN);
   for(double v:{.91,.97}){
     vector<V> stitch;for(int j=0;j<=32;j++)stitch.push_back(shoeUpper(j/32.,v));m.tube(stitch,.21,v<.95?copper:honey,LEATHER,6,1);
   }
   V sh=p.shoulders[i],el=p.elbows[i],wr=p.wrists[i],hand=p.hands[i];
   V up=unit(el-sh),fore=unit(wr-el),out=unit(p.upper.z*s);
   // curved continuous underlayer across shoulder, elbow, wrist and palm
   m.curve({sh,sh*.67+el*.33,el-up*5.,el,el+fore*6.,mix(el,wr,.62),wr,hand},{5.3,5.36,4.62,4.31,4.63,3.85,2.89,2.62},skin,SKIN,18,5);
   vector<V> line{sh-out*5.-up*1.2,sh+up*1.3,sh+up*6,sh+up*11,sh+up*16.,el-up*6.8,el-up*3.2,el,el+fore*3.3,el+fore*7.,el+fore*7.4};
   vector<double> sleeve{4.,7.35,7.6,7.02,6.72,7.67,7.45,6.71,6.5,5.83,4.3};
   V ax0=unit(p.upper.z-up*dot(p.upper.z,up)),ax1=unit(cross(up,ax0));
   V axf=unit(rot(ax0,unit(cross(up,fore)),acos(clamp(dot(up,fore),-.9999,.9999))));
   auto arm=[&](double u,double v){
     double q=tau*u,h=sm((v-.57)/.27);
     V kk=unit(mix(up,fore,h)),zz=unit(mix(ax0,axf,h)),xx=unit(cross(kk,zz));
     double x=v+.035*cos(q*2+v*6)+.045*sin(q);
     double fold=.42*sin(7*q+5*v+t*2)*(.49+.51*bell((x-.52)/.4))+.57*bell((x-.53)/.24)*sin(46*x);
     double r=spline(sleeve,v)+fold;
     return spline(line,v)+r*(xx*cos(q)+zz*sin(q));
   };
   m.surf(28,42,arm,cream,FABRIC);
   for(int fold=0;fold<2;fold++){
    auto cuff=[&](double u,double v){
      double q=tau*u,amt=fold?4.32:1.45;
      double d=amt+v*2.91+.44*sin(3*q+1.2*fold)+.38*sin(q);
      double r=6.55+.55*sin(v*PI)+.19*sin(q*7+v)-.32*fold;
      return el+fore*d+(unit(cross(fore,axf))*cos(q)+axf*sin(q))*r;
    };
    m.surf(28,6,cuff,fold?cream:linen);
    vector<V> trim;for(int j=0;j<=26;j++)trim.push_back(cuff(j/26.,1));m.tube(trim,.32,fold?linen:cream,FABRIC,7,1);
   }
   // cupped palms, four individually bent fingers and opposed thumbs
   double grip=p.fingers[i],hook=p.taut;
   V along=fore,normal=unit(s*p.world.z-fore*dot(fore,s*p.world.z));
   V wide=unit(cross(normal,along))*s;
   V axis=i?p.blade:p.world.x;
   double attach=i?p.hold*(1.-pulse(t,18.34,18.46,19.25,19.36)):pulse(t,.1,.29,2.6,2.83);
   axis=unit(mix(axis,p.ropeDir,hook));
   if(i&&attach<.03)axis=wide;
   if(!i&&p.taut<.01)axis=p.world.x;
   wide=unit(mix(wide,axis,max(attach,hook)));
   along=unit(along-wide*dot(along,wide));
   V nn=unit(cross(along,wide))*s;
   if(dot(normal,nn)<0){nn=-nn;wide=-wide;}
   normal=nn;
   V center=hand+normal*1.37;
   m.ball(center-1.61*along,along*4.75,wide*4.15,normal*2.17,palm,SKIN,18);
   for(int j=0;j<4;j++){
     double off=(1.5-j)*1.73,bend=clamp(grip+.044*j,.05,1.);
     double len=1.-.07*abs(j-1)-.065*(j==3);
     V base=center+wide*off+along*(1.34-.42*abs(j-1));
     V v=base+len*(along*(2.64+.5*bend)-normal*(.36+1.15*bend));
     V l=v+len*(along*(2.15-2.4*bend)-normal*(.57+1.93*bend));
     V tip=l+len*(along*(.83-2.96*bend)-normal*(1.5-1.5*bend));
     m.curve({base-along*.8,base,v,l,tip,tip+unit(tip-l)*.58},{1.04,1.,.97,.83,.67,.065},palm*(.98+.02*j),SKIN,9,3);
   }
   V thumb=hand-2.94*along+wide*3.1;
   m.curve({thumb-normal*.3,thumb+wide*.85-along*.23-normal*1.82,thumb+wide*.37+along*2.72-normal*(2.3+grip),thumb+along*4.17+wide*(.29-1.46*grip)-normal*(2.77+.71*grip)},{1.68,1.55,1.23,.23},palm,SKIN,12,4);
 }
}

void dress(Mesh&m,Pose&p){
 const Frame &b=p.upper,&w=p.waist;
 double t=p.t,wind=p.wind;
 m.curve({b(0,41),b(.6,49),p.face(-.7,-9.2),p.face(0,-4)},{9,7.8,6.29,6.7},skin,SKIN,24,4);
 vector<V> shapes{{12,5,15},{11.4,12,14.95},{12.53,19,15.7},{12.2,26,16},{12.47,34,17.4},{11.87,42,18.4},{10.18,46,19.36},{8.75,49.72,15.6},{7.12,51.66,8.81},{6.88,52,6.93}};
 auto coat=[&](double q,double v,double extra){
    V s=spline(shapes,v);
    double h=v+.05*sin(q)+.016*cos(5*q+v*12);
    double creases=(.74*sin(11*q+v*6+.13*sin(t*5))+.47*sin(39*h+sin(q*3))*bell((v-.30)/.24))*(1-abs(extra)*.22);
    V c={(s.x+extra+creases)*cos(q),s.y,(s.z+extra+creases)*sin(q)};
    return mix(w(c),b(c),ramp(v,0,.48));
 };
 m.surf(56,41,[&](double u,double v){return coat(u*tau,v,.0);},cream);
 auto seam=[&](auto fn,double r,V col,int n=34,Mat mat=FABRIC){
   vector<V>a;for(int i=0;i<=n;i++)a.push_back(fn(double(i)/n));
   m.tube(a,r,col,mat,7,1);
 };
 for(int s:{-1,1}){
   // overlap of the two woven panels
   auto edge=[&](double u,double v){
    double q=s*(.81-1.56*v)+u*.154;
    double y=.993-v*(s==1?.55:.68);
    return coat(q,y,.55+.21*s+.24*sin(u*PI));
   };
   m.surf(7,38,edge,linen,FABRIC,false);
   seam([&](double u){return edge(1,u);},.175,rgb(0xaa683e));
 }
 // waistcoat open down the chest
 auto vest=[&](double u,double v){
    double a=.74+.135*sin(v*3.45)-.27*ramp(v,.52,.9);
    double q=mix(a,tau-a,u);
    V c=coat(q,v,1.67+.43*sin(9*q+v*4)+wind*.76*(1.-v));
    return c-b.y*(3*sq(1.-v)*(1+.37*cos(4*q)))+b.z*(.35*sin(t*7+q)*wind*(1-v));
 };
 m.surf(59,34,vest,blue,VELVET,false);
 for(double u:{.001,.999}){
   seam([&](double v){return vest(u,v);},.55,trim);
   seam([&](double v){return vest(u<.5?.014:.986,v);},.14,honey);
   for(int j=0;j<3;j++)m.orb(vest(u,.19+.153*j),.61,copper,METAL);
 }
 for(int s:{-1,1}){
  auto tape=[&](double u){return b(11.06*cos(u*PI),32+21*sin(PI*u),s*(12.7+.54*cos(3*PI*u)));};
  seam(tape,1.21,rgb(0x5e3022));seam([&](double u){return tape(u)+b.z*(s*1.11);},.19,honey);
 }
 // pleated tunic under the waist wrap, lifting and separating at the thighs
 auto skirt=[&](double u,double v){
   double q=tau*u,side=sin(q),c=cos(q),d=sin(q*9+v*1.8+.24*sin(t*6));
   V k=p.knees[side>0?1:0];double spread=dot(k-w.o,w.x);
   double lift=sat((dot(k-w.o,w.y)+39)/45.);
   double hem=-10.+4.8*pow(abs(c),5)+3.1*sin(3*q+.3*sin(4*t))+6.7*lift+1.2*wind*sin(5*t+q*4);
   double shift=(spread*.17-3.6*wind)*v*v;
   double r=1.58*d*v+.45*cos(q*15);
   return w((13.4+v*(5.2+abs(spread)*.12)+r)*c+shift,mix(8.,hem,v),side*(16.5+v*6+r));
 };
 m.surf(64,17,skirt,linen);
 seam([&](double u){return skirt(u,1);},.31,cream,65);
 for(int j=0;j<3;j++){
   auto wrap=[&](double u,double v){
     double q=tau*u,d=sin(5*q+v*3+j*.4)*.35;
     double y=1.24+3.25*j+5.3*v+1.17*sin(2*q-.75*j);
     return w((14.51+d+.62*sin(PI*v))*cos(q),y,(17.73+d+sin(PI*v)*.77)*sin(q));
   };
   m.surf(52,8,wrap,j==1?rgb(0xbd1c28):scarlet);
   seam([&](double u){return wrap(u,.88);},.17,j==1?gold:rgb(0xf64c2f),53);
 }
 // two bias-cut fabric strips. Delay increases continuously from knot to free tip
 m.ell(w,{-8.4,6.55,15.6},{5.91,5.13,4.5},ruby,VELVET);
 for(int j=0;j<2;j++){
  auto tail=[&](double u,double v){
    double e=u-.5,phase=tau*(t-.52*v)+j*2.21,flap=sin(phase)+.44*sin(phase*1.75+j);
    double strength=sat(.05+.74*wind+.15*j+.08*flap);
    double trail=16+39*strength+13*j,pitch=52.-42*strength-15*j;
    double drop=pitch*v+4.6*sin(4.6*v)*(.38+strength)-3*flap*v;
    double width=(10.74+2.8*sin(PI*v))*(1-.24*j);
    double x=-9.8-trail*v+2.9*flap*v-p.accel*3.*v+2.7*sq(u)*pow(v,10);
    double y=6.-drop+e*width*(.79+.24*cos(phase))+(1.3+4.6*wind)*sin(phase-2*v)*v;
    double z=16.85+flap*v*4.-j*6.7+e*(4.2*sin(phase+v)+2.)+.96*cos(PI*u*3+v*6)*v;
    return w(x-e*pitch*.12,y,z);
  };
  m.surface(14,42,tail,[&](double u,double v){
   double d=abs(u-.5);
   if(d>.45)return rgb(0xf07b3b);
   if(d>.34&&d<.39)return honey;
   double weave=pow(.5+.5*cos(PI*20*v)*cos(PI*u*4),6);
   return mix(j?rgb(0xb01828):scarlet,rgb(0xff7541),weave*.61);
  },VELVET,false);
  for(double edge:{.05,.95})seam([&](double v){return tail(edge,v);},.148,honey,40);
 }
 // pale tied cord on the wrap
 for(int j=0;j<2;j++)m.curve({b(10,25,9),b(13.37,26,9+4*j),b(14.1,22.,10+3*j),b(13.+2*j,17.5,9+5*j)},{.81,.93,.57,.27},linen);
 m.orb(b(11.25,25,10),1.28,cream);
}
