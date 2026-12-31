#pragma once
#include <bits/stdc++.h>
using namespace std;
constexpr double PI=M_PI, tau=2*PI, D=PI/180;
inline double sat(double x){return clamp(x,0.,1.);}
inline double sm(double x){x=sat(x);return x*x*(3-2*x);}
inline double ramp(double t,double a,double b){return sm((t-a)/(b-a));}
inline double pulse(double t,double a,double b,double c,double d){return ramp(t,a,b)*ramp(t,d,c);}
inline double sq(double x){return x*x;}
inline double bell(double x){return exp(-x*x);}
template<class U> inline U mix(U a,U b,double f){return a*(1-f)+b*f;}
struct V{
 double x=0,y=0,z=0;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator-()const{return {-x,-y,-z};}
 V operator*(double b)const{return {x*b,y*b,z*b};}
 V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
 V operator/(double b)const{return *this*(1/b);}
 V& operator+=(V b){return *this=*this+b;}
 double len()const{return sqrt(x*x+y*y+z*z);}
};
const V X{1,0,0},Y{0,1,0},Z{0,0,1},W{1,1,1};
V rgb(int n){return {double(n>>16&255),double(n>>8&255),double(n&255)};}
inline V operator*(double a,V b){return b*a;}
inline V unit(V x){return x/max(1.e-10,x.len());}
inline double dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline V cross(V a,V b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline V xy(double a){return {cos(a),sin(a),0};}
inline V spin(V p,double a){return {p.x*cos(a)-p.y*sin(a),p.y*cos(a)+p.x*sin(a),p.z};}
inline V rot(V p,V ax,double a){return p*cos(a)+cross(ax,p)*sin(a)+ax*dot(ax,p)*(1-cos(a));}
struct Frame{
 V o{},x=X,y=Y,z=Z;
 V dir(V p)const{return x*p.x+y*p.y+z*p.z;}
 V operator()(V p)const{return o+dir(p);}
 V operator()(double a,double b=0,double c=0)const{return o+x*a+y*b+z*c;}
 Frame sub(V c,double a=0,double yaw=0,double lean=0)const{
   V i=x*cos(yaw)+z*sin(yaw),j=y,k=z*cos(yaw)-x*sin(yaw);
   V l=i*cos(a)+j*sin(a),m=j*cos(a)-i*sin(a);
   return {(*this)(c),l,m*cos(lean)+k*sin(lean),k*cos(lean)-m*sin(lean)};
 }
};
template<class T> T spline(const vector<T>& p,double u){
 int n=p.size()-1;double t=sat(u)*n;int i=min(n-1,int(t)); t-=i;
 T a=p[max(0,i-1)],b=p[i],c=p[i+1],d=p[min(n,i+2)];
 return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)-a+d)));
}
template<class T> T keys(double t,initializer_list<pair<double,T>> k){
 auto b=k.begin();if(t<=b->first)return b->second;
 for(auto a=b++;b!=k.end();a=b++)if(t<=b->first)return mix(a->second,b->second,ramp(t,a->first,b->first));
 return (k.end()-1)->second;
}
enum Mat{FABRIC,SKIN,METAL,HAIR,EYE,LIT,EDGE,LEATHER,ROPE,VELVET};
struct Pt{V p,n,c;Mat m;};
struct Tri{int a,b,c;};
struct FX{V p,col;double r;};
struct Mesh{
 vector<Pt> pts;vector<Tri> tris;
 vector<FX> fx;
 V lamp{};double intensity=0;V swordBase,swordTip,grip,grip2,hook;
 template<class F,class C>void surface(int nu,int nv,F pos,C color,Mat mat=FABRIC,bool wrap=true){
  int b=pts.size(),stride=nu+1;
  for(int j=0;j<=nv;j++)for(int i=0;i<=nu;i++){
    double u=double(i)/nu,v=double(j)/nv;
    pts.push_back({pos(u,v),{},color(u,v),mat});
  }
  for(int j=0;j<=nv;j++)for(int i=0;i<=nu;i++){
    int k=b+j*stride+i;
    V a=pts[k+(i<nu?1:wrap?1-nu:0)].p-pts[k-(i>0?1:wrap?1-nu:0)].p;
    V d=pts[k+(j<nv?stride:0)].p-pts[k-(j?stride:0)].p;
    pts[k].n=unit(cross(a,d));
    if(j<nv&&i<nu){tris.push_back({k,k+1,k+stride});tris.push_back({k+1,k+stride+1,k+stride});}
  }
 }
 template<class F>void surf(int n,int h,F fn,V col,Mat mat=FABRIC,bool wrap=true){
    surface(n,h,fn,[&](double,double){return col;},mat,wrap);
 }
 void loft(Frame f,vector<V> prof,V col,Mat m=FABRIC,int n=24,int divs=3){
  surf(n,(int(prof.size())-1)*divs,[&](double u,double v){
    V l=spline(prof,v);return f(l.x*cos(tau*u),l.y,l.z*sin(tau*u));},col,m);
 }
 void ball(V p,V a,V b,V c,V col,Mat mat=FABRIC,int n=16){
  surf(n,n/2,[&](double u,double v){double h=PI*(v-.5)*.9998; return p+b*sin(h)+(a*cos(tau*u)+c*sin(tau*u))*cos(h);},col,mat);
 }
 void ell(Frame f,V p,V sz,V col,Mat mat=FABRIC,int n=16){ball(f(p),f.x*sz.x,f.y*sz.y,f.z*sz.z,col,mat,n);}
 void orb(V p,double r,V c,Mat m=FABRIC,int n=12){ball(p,X*r,Y*r,Z*r,c,m,n);}
 template<class P,class R>void sweep(int N,int M,P path,R rad,V ref,V col,Mat m=FABRIC){
   vector<V> p(M+1),x(M+1),y(M+1);
   for(int j=0;j<=M;j++){
     double v=double(j)/M;
     p[j]=path(v);V a=unit(path(min(1.,v+.001))-path(max(0.,v-.001)));
     if(abs(dot(ref,a))>.999)ref=abs(a.x)<.85?X:Y;
     V side=unit(cross(a,ref)),b=cross(side,a);ref=b;
     auto r=rad(v);x[j]=side*r.x; y[j]=b*r.y;
   }
   surf(N,M,[&](double u,double v){
    int j=round(v*M);return p[j]+x[j]*cos(u*tau)+y[j]*sin(u*tau);},col,m);
 }
 void curve(vector<V> a,vector<double> radii,V col,Mat m=FABRIC,int sides=10,int per=4,V ref=Z,double flat=1){
    sweep(sides,per*(a.size()-1),[&](double v){return spline(a,v);},[&](double v){return V{1,flat}*max(.008,spline(radii,v));},ref,col,m);
 }
 void tube(vector<V> a,double r,V col,Mat m=FABRIC,int s=8,int d=4){
    curve(a,{r,r},col,m,s,d);
 }
 void rod(V a,V b,double r,V color,Mat m=FABRIC,int n=10){tube({a,b},r,color,m,n,1);}
 void ring(V o,V a,V b,double r,V c,Mat m=METAL,int seg=36,int n=8){
   surf(n,seg,[&](double u,double v){V k=a*cos(tau*v)+b*sin(tau*v);return o+k+r*(unit(k)*cos(tau*u)+unit(cross(a,b))*sin(tau*u));},c,m);
 }
};
const V cream=rgb(0xffe4b7),linen=rgb(0xf5d7ab),honey=rgb(0xe9aa54),gold=rgb(0xffc15b),copper=rgb(0xc56831),dark=rgb(0x211829),skin=rgb(0xd48151),palm=rgb(0xe3925c),blue=rgb(0x192542),trim=rgb(0x3a4860),scarlet=rgb(0xc32928),ruby=rgb(0x811628),hair=rgb(0x191323),ink=rgb(0x190f1a);
