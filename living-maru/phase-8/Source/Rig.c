typedef unsigned char byte;
typedef unsigned short us;
typedef struct {float x,y,z,l;} Vertex;
typedef struct {int w,h;byte *data;} Texture;
static inline int min(int a,int b){return a<b?a:b;}
static inline int max(int a,int b){return a>b?a:b;}
static inline float dot(float *M,float x,float y,float z){return x*M[0]+y*M[1]+z*M[2];}
void mesh(float *P,signed char *N,byte *W,float *T,Vertex *V,int len,float sun){
 for(int i=0;i<len;i++,N+=3,P+=3,W+=5,V++){
  float *m=T+12*W[0],x=*P,y=P[1],z=P[2],X,Y,Z;
  float nx=dot(m,N[0],N[1],N[2]),h=dot(m+4,N[0],N[1],N[2]),d=dot(m+8,N[0],N[1],N[2]);
  X=dot(m,x,y,z)+m[3];Y=dot(m+4,x,y,z)+m[7];Z=dot(m+8,x,y,z)+m[11];
  if(W[3]<255){
   float f=W[3]*(1.f/255.f);X*=f;Y*=f;Z*=f;
   for(int a=1;a<3;a++){
    int w=a==1?W[4]:255-W[3]-W[4];if(w<=0)break;
    m=T+12*W[a];f=w*(1.f/255.f);
    X+=f*(dot(m,x,y,z)+m[3]);Y+=f*(dot(m+4,x,y,z)+m[7]);Z+=f*(dot(m+8,x,y,z)+m[11]);
   }
  }
  V->x=X;V->y=Y;V->z=Z;
  float rim=__builtin_fmaxf(0,54-d);
  V->l=(.785f+.00237f*h-.00234f*nx+.00169f*d+.00236f*rim+.000013f*rim*__builtin_fmaxf(0,h-nx))*(.86f+.14f*__builtin_fminf(1,__builtin_fmaxf(0,Z*3.92f+.54f)))*sun;
 }
}
void raster(Vertex *V,int n,us *I,short *U,byte *M,int faces,Texture *tex,float *depth,byte *img,int sz,float sc,float mid,float front,int keep){
 float off=sz*.5f;
 if(!keep){for(int i=0;i<sz*sz;i++){depth[i]=front;((int*)img)[i]=0;}}
 for(int i=0;i<n;i++){V[i].x=off+sc*V[i].x;V[i].y=mid-sc*V[i].y;}
 for(int f=0;f<faces;f++,I+=3,U+=6,M+=4){
  Vertex a=V[I[0]],b=V[I[1]],c=V[I[2]];
  float x=b.x-a.x,y=b.y-a.y,j=c.x-a.x,k=c.y-a.y,area=x*k-y*j;
  if(__builtin_fabsf(area)<.006f)continue;
  int l=max(0,(int)__builtin_ceilf(__builtin_fminf(a.x,__builtin_fminf(b.x,c.x)))),r=min(sz-1,(int)__builtin_floorf(__builtin_fmaxf(a.x,__builtin_fmaxf(b.x,c.x))));
  if(l>r)continue;
  int t=max(0,(int)__builtin_ceilf(__builtin_fminf(a.y,__builtin_fminf(b.y,c.y)))),h=min(sz-1,(int)__builtin_floorf(__builtin_fmaxf(a.y,__builtin_fmaxf(b.y,c.y))));
  if(h<t)continue;
  float ia=1/area;
  for(int Y=t;Y<=h;Y++)for(int X=l;X<=r;X++){
   float q=((X-a.x)*k-(Y-a.y)*j)*ia;if(q<-.0001f)continue;
   float s=((Y-a.y)*x-(X-a.x)*y)*ia,p=1-q-s;if(s<-.0001f||p<-.0001f)continue;
   int idx=Y*sz+X;float z=p*a.z+q*b.z+s*c.z;
   if(z<=depth[idx])continue;
   depth[idx]=z;float ratio=__builtin_fminf(1.64f,p*a.l+q*b.l+s*c.l);
   byte *a0=M;
   if(M[3]){
    Texture D=tex[M[3]];float u=(p*U[0]+q*U[2]+s*U[4])/2048,v=(p*U[1]+q*U[3]+s*U[5])/2048;
    int ix=(u-__builtin_floorf(u))*D.w,iy=(v-__builtin_floorf(v))*D.h;
    a0=D.data+4*((D.h-1-min(D.h-1,iy))*D.w+min(ix,D.w-1));
   }
   byte *o=img+idx*4;float glow=__builtin_fmaxf(0,(ratio-1.01f)*51);
   o[0]=min(255,(int)(a0[0]*ratio*1.108f+4+glow));o[1]=min(255,(int)(a0[1]*ratio*1.031f+3+glow*.71f));o[2]=min(255,(int)(a0[2]*ratio*.967f+7+glow*.4f));o[3]=255;
  }
 }
}
void edge(byte *img,int sz,float light){
 int stride=sz*4;
 for(int y=1;y<sz-1;y++)for(int x=1;x<sz-1;x++){
  byte *p=img+(y*sz+x)*4;if(!p[3])continue;
  if(!p[-1]||!p[3-stride]){
   p[0]=min(255,(int)(p[0]*.64f+light*176));p[1]=min(255,(int)(p[1]*.65f+light*138));p[2]=min(255,(int)(p[2]*.64f+light*76));
  }else if(!p[7]){p[0]=p[0]*.59f;p[1]=p[1]*.6f;p[2]=p[2]*.72f;}
 }
}

// Skinned mesh normals for WebGL. The material normalizes the accumulated
// area-weighted face normals after transforming them to the camera frame.
void normals(Vertex *v,us *index,float *out,int count,int len){
 for(int i=0;i<len;i++)out[i]=0;
 for(int f=0;f<count;f+=3){
  int i=index[f],j=index[f+1],k=index[f+2];
  Vertex a=v[i],b=v[j],c=v[k];
  float u=b.x-a.x,w=b.y-a.y,h=b.z-a.z,l=c.x-a.x,m=c.y-a.y,n=c.z-a.z;
  float x=w*n-h*m,y=h*l-u*n,z=u*m-w*l;
  for(int d=0;d<3;d++){
   float *p=out+3*index[f+d];p[0]+=x;p[1]+=y;p[2]+=z;
  }
 }
}

void tone(byte *img,int size,float rain,float night){
 float amount=__builtin_fmaxf(.50f*rain,.63f*night),gain=1-.23f*rain-.24f*night,keep=(1-amount)*gain;
 for(int i=0;i<size*size;i++,img+=4)if(img[3]){
  float y=(img[0]*.22f+img[1]*.68f+img[2]*.10f)*amount*gain+.5f;
  img[0]=img[0]*keep+y+6*rain;
  img[1]=img[1]*keep+y+10*rain+4*night;
  img[2]=img[2]*keep+y+17*rain+15*night;
 }
}
