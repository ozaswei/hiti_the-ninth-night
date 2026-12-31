#include "model.h"
struct Camera{
 V o{0,85,0}; double angle=32*D,elev=4*D,span=217,move=0;
};
struct View{
 V u,v,k,origin;
 double s;int w,h;
 View(V axis,V center,double span,int width,int height):origin(center),s(height/span),w(width),h(height){
  k=unit(axis);u=unit(cross(Y,k));v=cross(k,u);
 }
 V screen(V p)const{p=p-origin;return {w*.5+s*dot(p,u),h*.5-s*dot(p,v),dot(k,p)};}
 V back(double x,double y,double z)const{return origin+u*((x-w*.5)/s)+v*((h*.5-y)/s)+k*z;}
};
double noise(int i,int j){unsigned x=unsigned(i)*31455991u+unsigned(j)*100789u+119337; x^=x>>16;x*=0x7feb352dU;x^=x>>15;return (x&0xFFFF)/65535.-.5;}
struct Buf{
 int w,h;
 vector<float>depth;vector<int> face;vector<float>x,y;
 Buf(int w,int h,bool flat):w(w),h(h),depth(w*h,-1000){if(!flat){face.resize(w*h);x.resize(w*h);y.resize(w*h);}}
 void draw(Mesh& m,View v,bool flat=false){
  vector<V> p;p.reserve(m.pts.size());for(auto &pt:m.pts)p.push_back(v.screen(pt.p));
  for(int k=0;k<m.tris.size();k++){
    Tri t=m.tris[k];V a=p[t.a],b=p[t.b],c=p[t.c];
    int l=max(0,int(ceil(min({a.x,b.x,c.x})))),r=min(w-1,int(floor(max({a.x,b.x,c.x}))));
    int u=max(0,int(ceil(min({a.y,b.y,c.y})))),d=min(h-1,int(floor(max({a.y,b.y,c.y}))));
    if(r<l||d<u)continue;
    b=b-a;c=c-a;
    double det=b.x*c.y-b.y*c.x;if(abs(det)<1e-8)continue;
    double bx=c.y/det,by=-c.x/det,cx=-b.y/det,cy=b.x/det;
    for(int j=u;j<=d;j++){
     double B=(l-a.x)*bx+(j-a.y)*by,C=(l-a.x)*cx+(j-a.y)*cy;
     for(int i=l;i<=r;i++,B+=bx,C+=cx){
      if(B<-.0001||C<-.0001||B+C>1.0001)continue;
      int pos=j*w+i;double z=a.z+b.z*B+c.z*C;
      if(z>depth[pos]){
        depth[pos]=z;if(!flat){face[pos]=k;x[pos]=B;y[pos]=C;}
      }
     }
    }
  }
 }
};
struct Raster{
 static constexpr int S=1280;
 V lamp,light=unit({.8,1.25,.52}),rim=unit({-1,.65,-.58}),fill=unit({-.9,.53,.85});
 double power;
 vector<unsigned char> frame;
 int w,h;
 Raster(int w,int h):frame(w*h*3),w(w),h(h){}
 void render(Mesh&m, Camera cam,double time){
   lamp=m.lamp;power=m.intensity;
   View v({sin(cam.angle)*cos(cam.elev),sin(cam.elev),cos(cam.angle)*cos(cam.elev)},cam.o,cam.span,w,h);
   View lv(light,{0,85,0},275,S,S);
   Buf l(S,S,true);l.draw(m,lv,true);
   Buf z(w,h,false);z.draw(m,v);
   double sc=v.s;
   vector<FX> fl;for(auto f:m.fx){auto a=v.screen(f.p);fl.push_back({a,f.col,f.r*v.s});}
   V L=v.screen(lamp);
   V H=unit(light+v.k),R=unit(rim+v.k);
   V ground=v.screen({0,0,0});
   double low=1e4;
   for(auto&a:m.pts)low=min(low,a.p.y);
   double shadow=1./(1+max(0.,low)*.035);
   int dx[20],dy[20];double rr[20];
   for(int i=0;i<20;i++){double k=.35+pow(i/20.,1.45)*5.5;rr[i]=k;dx[i]=round(cos(2.4*i)*k*sc);dy[i]=round(sin(2.4*i)*k*sc);}
   for(int j=0;j<h;j++)for(int i=0;i<w;i++){
     int idx=j*w+i;
     double x=(i-.5*w)/h,y=(j-.53*h)/h;
     double dep=z.depth[idx],grain=noise(i,j);
     V col{};
     if(dep<-999){
       double ambience=max(0.,1.-1.85*(x*x+y*y));
       col=V{9,15,29}+V{34,53,57}*sq(ambience)+V{21,9,7}*sat(.45-x-y);
       double above=(ground.y-j)/sc;
       if(above<38){
         double d=(i-ground.x)/sc;
         double fade=ramp(above,38,-3);
         V floor=V{18,24,34}+V{42,45,42}*sat(1.-sq(d/155.)-sq((above-5)/48.));
         double row=above*.61,tx=(d+cam.move)*.021+.32*floorf(row/8);
         double line=abs(row-8.*round(row/8.));
         double cut=abs(tx-round(tx));
         floor+=W*((noise((int(floorf(tx))+300)%6,int(floorf(row/8)))*4 -3*bell(line/.19)-4*bell(cut/.009))*fade);
         floor=floor*(1-shadow*.63*bell(d/49)*bell(above/6));
         for(auto p:feet){
           V a=v.screen(p);double scale=sat(1-p.y/26.);
           floor=floor*(1-scale*.85*bell((i-a.x)/sc/14.5)*bell(((j-a.y)/sc-p.y)/1.65));
         }
         col=mix(col,floor,fade);
       }
     }else{
       auto t=m.tris[z.face[idx]];auto &A=m.pts[t.a],&B=m.pts[t.b],&C=m.pts[t.c];
       double a=z.x[idx],b=z.y[idx];
       V n=unit(A.n*(1.-a-b)+B.n*a+C.n*b);
       if(dot(n,v.k)<0)n=-n;
       V p=v.back(i,j,dep),base=A.c*(1.-a-b)+B.c*a+C.c*b;
       double sh=0,ao=0,stroke=0;
       double ndl=dot(n,light),ndv=max(0.,dot(n,v.k));
       V q=lv.screen(p+n*.22);int sx=int(q.x+.5),sy=int(q.y+.5);
       if(sx>2&&sx<S-3&&sy>2&&sy<S-3)
         for(int u=-2;u<=2;u++)for(int vv=-2;vv<=2;vv++)
          sh+=.04*(l.depth[(sy+u)*S+sx+vv]>q.z+.34);
       if(i>6*sc&&j>6*sc&&i<w-6*sc&&j<h-6*sc){
        for(int ii=0;ii<20;ii++){
          double dt=z.depth[idx+dx[ii]+dy[ii]*w]-dep;
          if(dt>.2&&dt<18){
            double h1=dt*ndv+(dx[ii]*dot(n,v.u)-dy[ii]*dot(n,v.v))/sc;
            ao+=sat((h1-.14)/rr[ii])*sat(1.-dt/18);
          }
          if(ii<5 && dt< -4)stroke+=.17;
        }
       }
       Mat material=A.m;bool metal=material==METAL,skinlike=material==SKIN,shiny=material==EYE;
       double occl=1.-min(.60,ao*.055);
       double key=(.25+.75*sat(ndl))*(1.-sh*.79)*ramp(ndl,-.32,.24);
       double sky=sat(.58+.42*n.y),side=max(0.,dot(n,fill)),back=pow(sat(dot(n,rim)),2.);
       V amb=V{.36,.37,.49}+sky*V{.085,.11,.14}+V{.02,.072,.104}*side;
       col=base*(amb+V{.78,.64,.45}*key)*occl;
       double spec=pow(sat(dot(n,H)),metal?40.:skinlike?24.:shiny?70.:14.);
       double rimlight=back*(.36+.64*pow(1-ndv,1.8));
       col+=V{1,.87,.64}*((metal?175:skinlike?23:shiny?108:material==HAIR?21:10)*spec*(1-.88*sh));
       col+=V{1,.62,.29}*(rimlight*(metal?235:155))*(.37+sky*.63);
       col+=V{.40,.68,1.}*(pow(1-ndv,2.)*(14+28*side)*occl);
       if(metal){
         col+=base*(.33*sin(n.y*12+1)*(.5+.5*sky));
         col+=V{1,.89,.58}*(pow(sat(dot(n,R)),22.)*175);
       }
       if(power>.001){
         V dir=lamp-p;
         double energy=power/(1+sq(dir.len()/24));
         col+=(base*.76+W*52)*V{1,.54,.125}*(energy*(.33+1.25*sat(dot(n,unit(dir)))));
       }
       if(material==LIT)col=base;
       col=col*(1-.36*stroke);
     }
     if(power>.01){
      double d2=(sq(i-L.x)+sq(j-L.y))/sq(sc);
      if(d2<54*54&&dep<L.z+12)
       col+=V{1.,.53,.11}*(power*(82*exp(-d2/112)+30*exp(-d2/680)));
     }
     for(auto&f:fl){
       double ds=sq(i-f.p.x)+sq(j-f.p.y);
       if(ds<sq(2.25*f.r)&&dep<f.p.z+2)col+=f.col*exp(-ds/sq(f.r));
     }
     col+=W*(grain*(dep>-999?3:1.3));
     auto channel=[](double a){return (unsigned char)clamp(a>225?225+30*(1.-exp(-(a-225)/30)):a,0.,255.);};
     frame[3*idx]=channel(col.x);frame[3*idx+1]=channel(col.y);frame[3*idx+2]=channel(col.z);
   }
 }
 V feet[2]{};
};
