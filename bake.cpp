// Offline ambient visibility, daylight and emissive light bake for the two apartment layouts.
// 16 probes per metre. Atlas slices run from floor to ceiling in row-major order.
#include <cstdio>
#include <cmath>
#include <algorithm>
#include <thread>
#include <atomic>
using namespace std;
constexpr int X=224,Y=56,Z=240,N=X*Y*Z, W=X*8;
unsigned char solid[N],out[N*3];
struct V{
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float a)const{return{x*a,y*a,z*a};}
};
int idx(int x,int y,int z){return x+X*(z+y*Z);}
bool inside(int x,int y,int z){return unsigned(x)<X&&unsigned(y)<Y&&unsigned(z)<Z;}
float length(V v){return sqrtf(v.x*v.x+v.y*v.y+v.z*v.z);}
void triangle(V a,V b,V c,int type){
 V u=b-a,v=c-a;
 int n=1+int(1.75f*max({length(u),length(v),length(b-c)}));
 for(int i=0;i<=n;i++)for(int j=0;j<=n-i;j++){
 V p=a+u*(float(i)/n)+v*(float(j)/n);
 if(inside(int(p.x),int(p.y),int(p.z)))solid[idx(int(p.x),int(p.y),int(p.z))]=type;
 }
}
struct Tri{V p[3];float type;};
atomic<int> nextRow{0};
constexpr int samples=64;
V rays[samples];
void bake(){
 for(;;){
 int y=nextRow++;if(y>=Y)break;
 for(int z=0;z<Z;z++)for(int x=0;x<X;x++){
 float open=0,sky=0,warm=0;
 int k=idx(x,y,z);
 V origin={x+.5f,y+.5f,z+.5f};
 if(!solid[k]){
 for(auto dir:rays){
 V p=origin;int j=0;
 for(;j<102;j++){
 p=p+dir;
 if(!inside(int(p.x),int(p.y),int(p.z))||p.x<0||p.y<0||p.z<0){
 if(p.y>1&&p.y<52&&p.x>0&&p.x<X&&((p.z<0&&p.x<128)||p.z>=Z))sky+=1.f;
 j=102; break;
 }
 auto hit=solid[idx(int(p.x),int(p.y),int(p.z))];
 if(hit){if(hit==2)warm+=1.f/(1+.0015f*j*j);break;}
 }
 open+=min(1.f,j*.0625f);
 }
 }
 int a=3*((y%8)*X+x+W*((y/8)*Z+z));
 out[a]=int(255*open/samples);
 out[a+1]=int(min(255.f,sky*680/samples));
 out[a+2]=int(min(255.f,warm*3400/samples));
 }
 }
}
int main(int argc,char**argv){
 if(argc!=3)return 1;
 FILE *f=fopen(argv[1],"rb");if(!f)return 2;
 Tri t;while(fread(&t,sizeof(t),1,f)==1){
 for(auto& p:t.p)p=(p+V{7,0,5})*16;
 triangle(t.p[0],t.p[1],t.p[2],int(t.type));}
 fclose(f);
 for(int i=0;i<samples;i++){
 float y=2*(i+.5f)/samples-1,r=sqrtf(1-y*y),a=i*2.39996323f;
 rays[i]=V{r*cosf(a),y,r*sinf(a)}*.98f;
 }
 thread a(bake),b(bake);bake();a.join();b.join();
 f=fopen(argv[2],"wb");if(!f)return 3;fwrite(out,1,sizeof(out),f);fclose(f);
}
