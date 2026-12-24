import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
const $=s=>document.querySelector(s),pi=Math.PI;
const materials={};
const image=(src,n=1)=>{let t=new T.TextureLoader().load(src,()=>again=true);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(n,n);t.anisotropy=4;return t};
let again=true;
const outlook=image('SKY');const interiorEnv=image('HDR_ROOM');interiorEnv.mapping=T.EquirectangularReflectionMapping;
const surface=(color,options={})=>new T.MeshStandardMaterial({color,...options});
const wood=surface(0xffffff,{map:image('VEN_MAP')}),marble=surface(0xfffcf4,{map:image('MAR_MAP'),roughness:.19}),cloth=image('FAB_MAP',3),art=surface(0xffffff,{map:image('ART_MAP')});
const fabric=c=>surface(c,{map:cloth,roughness:1,bumpMap:cloth,bumpScale:.003});
const cream=fabric(0xfffaf4),sage=fabric(0x395f58),rust=fabric(0xbc6640),gold=surface(0xd1a469,{metalness:.46,roughness:.22});
const wall=0xeee5d6,black=0x221f1c,led=new T.MeshBasicMaterial({color:0xffe2a2}),white=0xfdf6ed;
const shadow=document.createElement('canvas');shadow.width=shadow.height=128;
const ctx=shadow.getContext('2d');ctx.filter='blur(9px)';ctx.fillStyle='#190d03';ctx.fillRect(15,15,98,98);
const ao=new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,opacity:.55,depthWrite:false});
const plane=new T.PlaneGeometry(),box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,32),ball=new T.SphereGeometry(1,18,12);
const rounded=new Map();
// Shade room edges and model indirect spill from continuous cove lights.
const probeTextures={};
function probes(count){
 if(!probeTextures[count]){
 const t=image(count===3?'BAKED_THREE':'BAKED_FOUR');
 t.flipY=false;t.colorSpace=T.NoColorSpace;t.minFilter=t.magFilter=T.LinearFilter;t.generateMipmaps=false;t.anisotropy=1;
 probeTextures[count]=t
 }
 return probeTextures[count]
}
const leafMap=image('LEAF_DETAIL'),linenMap=image('LINEN_DETAIL'),oakMap=image('OAK_DETAIL');
const duvet=surface(0xfffcf8,{map:linenMap,bumpMap:linenMap,bumpScale:.008,roughness:.96});
const parquet=surface(0xc1a288,{map:oakMap,roughness:.42,bumpMap:oakMap,bumpScale:.0007});
function finish(m){
 const map=probes(m.userData.beds);
 m.onBeforeCompile=shader=>{
 shader.uniforms.bakedRoom={value:map};shader.vertexShader='varying vec3 roomPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
 vec4 localPos=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 localPos=instanceMatrix*localPos;
 #endif
 roomPoint=(modelMatrix*localPos).xyz;
 #include <project_vertex>`);
 shader.fragmentShader='uniform sampler2D bakedRoom; varying vec3 roomPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 p=roomPoint;
 float bed=step(4.05,p.z);
 float w=14./float(BEDS);
 float edgeX=mix(min(7.-abs(p.x),abs(p.x-.37)),abs(mod(p.x+7.,w)-w*.5),bed);
 float zedge=mix(abs(p.z+.5),abs(p.z-7.),bed);
 float wx=mix(min(abs(abs(p.x+3.)-3.55),abs(abs(p.x-3.88)-2.575)),abs(edgeX-(w*.5-.25)),bed);
 float wz=abs(zedge-mix(3.9,2.65,bed));
 float cov=min(wx,wz);
 float ceil=abs(3.205-p.y);
 float edge=min(min(abs(abs(p.x)-7.),abs(p.z-4.)),min(abs(p.z+5.),abs(p.z-10.)));
 if(bed>.5)edge=min(edge,w*.5-edgeX);
 float darken=.65+.35*smoothstep(.0,.42,p.y);
 darken*=1.-.34*exp(-abs(edge)*6.)*exp(-min(ceil,abs(p.y))*3.);
 darken*=.85+.15*smoothstep(.0,.32,edge);
 if(p.y<.09){
  vec2 q=p.xz;
  float tableShadow=1.-smoothstep(.61,1.42,length(q-vec2(-3.87,-.76)));
  float sofaShadow=length(max(abs(q-vec2(-1.62,-1.24))-vec2(.57,1.85),0.));
  float chaise=length(max(abs(q-vec2(-2.55,-2.45))-vec2(.55,.56),0.));
  float lamp=1.-smoothstep(.29,.52,length(q-vec2(-1.71,1.21)));
  float island=length(max(abs(q-vec2(4.,-1.94))-vec2(1.79,.57),0.));
  float center=(floor((p.x+7.)/w)+.5)*w-7.-(w < 4.0 ? 0.39 : 0.28);
  float bedFoot=length(max(abs(q-vec2(center,5.65))-vec2(.97,1.13),0.));
  float contact=max(tableShadow*.77,max(lamp*.74,.78*exp(-min(min(sofaShadow,chaise),min(bedFoot,island))*5.)));
  darken*=1.-contact;
 }
 outgoingLight*=darken;
 vec3 warm=vec3(1.,.545,.196);
 outgoingLight+=warm*(.56*exp(-cov*6.)+.62*exp(-cov*29.))*exp(-ceil*6.);
 outgoingLight+=warm*.19*exp(-abs(p.y-1.85)*3.)*exp(-abs(p.z+4.4)*3.)*smoothstep(1.6,2.35,p.x);
 outgoingLight+=warm*.21*exp(-abs(p.y-1.86)*6.)*exp(-abs(p.z-4.15)*4.);
 outgoingLight+=warm*.12*exp(-abs(p.x+6.27)*4.)*exp(-abs(p.y-.48)*5.);
// Indirect visibility, glazing and fixture response in the static apartment.
 vec3 Nroom=inverseTransformDirection(normal,viewMatrix);
 vec3 cell=clamp((p+vec3(7.,0.,5.)+Nroom*.097)*16.-.5,vec3(0.),vec3(223.,54.99,239.));
 float sy=floor(cell.y);
 vec2 uvCell=(cell.xz+.5)/vec2(224.,240.);
 vec2 tile=vec2(mod(sy,8.),floor(sy/8.));
 vec2 nextTile=vec2(mod(sy+1.,8.),floor((sy+1.)/8.));
 vec3 illum=mix(texture2D(bakedRoom,(tile+uvCell)/vec2(8.,7.)).rgb,texture2D(bakedRoom,(nextTile+uvCell)/vec2(8.,7.)).rgb,fract(cell.y));
 float openness=smoothstep(.06,.86,illum.r);
 float occ=.42+.68*openness;
 vec3 windowLight=vec3(1.,.787,.541)*illum.g*(.23+.84*abs(Nroom.z));
 outgoingLight*=mix(vec3(.91,.84,.78),vec3(1.09,1.045,1.),openness)*occ;
 outgoingLight+=diffuseColor.rgb*(windowLight*.68+warm*min(.51,illum.b*.75));
 #include <opaque_fragment>`.replace('BEDS',String(m.userData.beds||4)))
 };
 m.customProgramCacheKey=()=> 'aurelia-lit-'+m.userData.beds;
}
function construct(count){interiorEnv.needsUpdate=true;
 const world=new T.Scene(),blocks=[],batch=new Map(),obj=new T.Object3D(),spots=[];
 const add=(m,x,y,z,w,h,d,rot=0,g=box,rx=0,rz=0)=>{
 if(typeof m==='number')m=materials[m]??=surface(m);
 if(!batch.has(m))batch.set(m,new Map());const group=batch.get(m);if(!group.has(g))group.set(g,[]);
 obj.position.set(x,y,z);obj.rotation.set(rx,rot,rz,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix();group.get(g).push(obj.matrix.clone())
 };
 function soft(m,x,y,z,w,h,d,r=.06,rx=0,rz=0){let key=[w,h,d,r].join();if(!rounded.has(key))rounded.set(key,new RoundedBoxGeometry(w,h,d,3,r));add(m,x,y,z,1,1,1,0,rounded.get(key),rx,rz)}
 function disk(m,x,y,z,r,h){add(m,x,y,z,r,h,r,0,cyl)}
 function shade(x,z,w,d,h=.009){add(ao,x,h,z,w*1.36,d*1.36,1,0,plane,-pi/2)}
 function block(x,z,w,d,contact=true){blocks.push([x-w/2-.21,x+w/2+.21,z-d/2-.21,z+d/2+.21]);if(contact)shade(x,z,w,d,.036)}
// Localised indirect light, contact shadows and task lights
 const ivory=surface(0xfff4e6,{roughness:.51}),bronze=surface(0x916236,{metalness:.74,roughness:.31}),jade=fabric(0x606636);
 const glowMap=document.createElement('canvas');glowMap.width=glowMap.height=128;
 const gc=glowMap.getContext('2d'),grad=gc.createRadialGradient(64,64,0,64,64,64);
 for(const [n,v] of [[0,.7],[.13,.4],[.4,.135],[.68,.055],[1,0]])grad.addColorStop(n,'rgba(255,181,85,'+v+')');
 gc.fillStyle=grad;gc.fillRect(0,0,128,128);
 const glow=new T.MeshBasicMaterial({map:new T.CanvasTexture(glowMap),transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 function halo(x,y,z,w,h,a=0,b=0){add(glow,x,y,z,w,h,1,a,plane,b)}
 const blacks=new T.MeshStandardMaterial({color:0x171613,metalness:.52,roughness:.25});
 function vase(x,y,z,s,m=ivory){
 const profile=[[.01,0],[.115,0],[.14,.06],[.15,.2],[.136,.28],[.07,.33],[.065,.4],[.052,.4],[.05,.365]];
 const g=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),32);
 add(m,x,y,z,s,s,s,0,g)
 }
 function leaves(x,y,z,size){
 for(let i=0;i<14;i++){
 const a=i*2.4,h=size*(.62+.32*Math.sin(i*5.1)),w=size*.058;
 const g=new T.PlaneGeometry(2*w,h,6,12),p=g.attributes.position;
 for(let j=0;j<p.count;j++){
 const u=p.getX(j)/w,t=p.getY(j)/h+.5;
 p.setXYZ(j,u*w*Math.pow(Math.max(0,Math.sin(pi*t)),.65),h*(t-.42*t*t*t),h*t*t*.43+Math.abs(u)*w*.31*Math.sin(pi*t))
 }
 g.computeVertexNormals();
 const m=materials['frond'+i%3]??=surface([0x96a291,0xd5ca99,0x839774][i%3],{side:T.DoubleSide,map:leafMap,bumpMap:leafMap,bumpScale:.003});
 add(m,x,y,z,1,1,1,a,g,.12+Math.sin(i)*.35)
 }
 }
 function shelf(z,c){
 add(wood,-6.52,1.62,z,.26,3.25,1.25);
 for(let side of [-1,1])add(wood,-6.29,1.62,z+.606*side,.45,3.25,.046);
 for(let j=0;j<5;j++){
 const y=.57+j*.61;
 add(wood,-6.27,y,z,.48,.041,1.21);add(led,-6.148,y-.021,z,.022,.017,1.12);
 halo(-6.38,y-.07,z,1.42,.84,pi/2);if(j===4)continue;
 shade(-6.25,z,.36,1.08,y+.025);
 const sign=(j+c)%2?1:-1;
 for(let k=0;k<5;k++){const h=.255+.07*Math.sin(k+j);
 add([sage,ivory,bronze,rust,cream][k],-6.238,y+.023+h/2,z+sign*(.48-k*.069),.23,h,.062);
 add(gold,-6.119,y+.1,z+sign*(.48-k*.069),.005,.01,.054)}
 const v=z-sign*.3;
 if(j===c){plant(-6.22,y+.03,v,.47);continue}
 vase(-6.22,y+.02,v,.76+j*.06,[gold,ivory,blacks,bronze][(c+j)%4])
 }}
 function hangingThrow(x,y,z,width,len,depth,color){
 const sheet=new T.PlaneGeometry(1,1,70,30),p=sheet.attributes.position;
 for(let i=0;i<p.count;i++){
 const u=p.getX(i),v=p.getY(i),t=u*width,q=Math.max(0,Math.abs(t)-len/2),edge=Math.min(.105,q);
 const wave=.024*Math.sin(29*v+5*u)+.013*Math.sin(62*v+12*u)+.009*Math.sin(12*v-11*u);
 p.setXYZ(i,Math.sign(t)*(Math.min(Math.abs(t),len/2)+.073*Math.sin(edge*14)+wave*Math.min(1,q*8)),wave+.04*Math.cos(v*4)-Math.max(q-.105,0)-.073*(1-Math.cos(edge*14)),v*depth+.038*Math.sin(7*u+v))
 }
 sheet.computeVertexNormals();const m=color.clone();m.side=T.DoubleSide;
 add(m,x,y,z,1,1,1,0,sheet)
 }
 function sofaThrow(){
 const g=new T.PlaneGeometry(1,1,44,48),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
 let u=p.getX(i),v=p.getY(i)+.5;
 let x=Math.min(.89,v*1.5),y=.55-Math.max(0,v-.59)*1.04;
 p.setXYZ(i,-1.4-x+.024*Math.sin(u*46),y+.02*Math.sin(u*50+v*5)+.012*Math.cos(u*24-v*3),.15+u*.75+.03*Math.sin(5*v))
 }
 g.computeVertexNormals();const m=jade.clone();m.side=T.DoubleSide;add(m,0,0,0,1,1,1,0,g)
 }
 function flowers(x,y,z,s){
 vase(x,y,z,s,bronze);
 for(let i=0;i<9;i++){let a=i*2.4,h=s*(.51+.08*Math.sin(i*1.52)),v=s*(i%3)*.09;
 const px=x+Math.sin(a)*v,pz=z+Math.cos(a)*v;
 add(0x556034,x+Math.sin(a)*v/2,y+h/2,z+Math.cos(a)*v/2,.004,Math.hypot(v,h),.004,a,cyl,Math.atan(v/h));
 for(let j=0;j<5;j++){let b=a+1.257*j;add(ivory,px+.044*s*Math.sin(b),y+h,pz+.044*s*Math.cos(b),.038*s,.079*s,.014*s,b,ball,.9)}
 add(0xd1a647,px,y+h,pz,.022*s,.02*s,.022*s,0,ball)
 }}
 function plant(x,y,z,s){
 vase(x,y,z,s*.86,ivory);leaves(x,y+s*.28,z,s*1.31);shade(x,z,s*.39,s*.39,y+.011);
 }
 function pendant(x,z,y,r){disk(black,x,(y+3.35)/2,z,.009,3.35-y);disk(gold,x,y+.1,z,.078,.14);add(led,x,y,z,r,r,r,0,ball)}
 function windowBay(x,z,w,reverse=false){
 for(let i=0;i<=4;i++)add(black,x-w/2+i*w/4,1.66,z,.056,3.32,.09);
 for(let s of [-1,1]){for(let i=0;i<17;i++)add(cream,x+s*(w/2-i*.057),1.63,z+(reverse?-1:1)*(.17+.025*(i%2)),.047,3.26,.072,0,cyl);
 add(wood,x+s*(w/2-.24),.46,z+(reverse?.85:-.85),.04,.92,.04)}
 add(black,x,.95,z+(reverse?.85:-.85),w,.036,.046);add(marble,x,-.07,z+(reverse?.55:-.55),w,.12,1.2)
 }
 function trim(x,z,w,d){
 add(white,x,3.27,z,w,.15,d);
 for(let sign of [-1,1]){add(led,x,3.24,z+sign*(d/2+.04),w+.14,.045,.07);add(led,x+sign*(w/2+.04),3.24,z,.07,.045,d)}
 for(let sx of [-1,1])for(let sz of [-1,1])disk(led,x+sx*(w/2-.3),3.184,z+sz*(d/2-.3),.066,.025)
 }
 add(wall,0,3.46,2.5,14.2,.18,15.2);
 for(let i=-7;i<7;i+=2)for(let j=-5;j<4;j+=1.5)add(marble,i+1,-.051,j+.75,1.998,.1,1.498,(i+j*2)%3?pi:0);
 for(let s of [-1,1])add(wall,s*7.08,1.7,2.5,.16,3.4,15);
 windowBay(-3,-5,8);add(wall,4,1.7,-5,6,.2+3.2,.16);
 trim(-3,-.5,7.1,7.8);trim(3.88,-.5,5.15,7.8);
 // Walnut media wall and floating marble console
 add(wood,-6.88,1.68,-1.1,.22,3.36,7.5);
 for(let i=0;i<65;i++)add(wood,-6.71,1.65,-4.74+i*.11,.15,3.3,.062);
 add(led,-6.6,1.62,-1.35,.09,2.7,4.35);add(marble,-6.53,1.62,-1.35,.13,2.64,4.25);
 add(black,-6.41,1.61,-1.35,.11,1.34,2.36);add(blacks,-6.349,1.62,-1.35,.02,1.26,2.28);
 add(wood,-6.32,.36,-1.35,.56,.36,4.75);add(marble,-6.29,.56,-1.35,.62,.05,4.85);
 block(-6.47,-1,1,7);plant(-6.25,.58,.4,.55);
// Lounge, conversation table, sectional and terrace
 shelf(-4.08,1);shelf(1.38,2);
 for(let i=0;i<50;i++)add(wood,-6.01,.31,-3.66+i*.094,.045,.38,.055);
 for(const s of [-1,1]){halo(-6.395,1.7,-1.35+s*2.12,.64,3.01,pi/2);halo(-6.39,1.67,-1.35+s*1.58,1.51,2.88,pi/2)}
 const rug=surface(0xf3e2cb,{map:image('RUG_DETAIL'),roughness:.99});
 add(rug,-3.58,.014,-1,4.91,.038,4.95);
 for(let i=0;i<2;i++)for(let s of [-1,1]){
 add(0x86664b,-3.58,.034,-1+s*(2.32+i*.035),4.72,.002,.009);
 add(0x86664b,-3.58+s*(2.29+i*.035),.034,-1,.009,.002,4.71)}
 for(let i=0;i<3;i++){
 const x=-1.66,z=-2.45+i*1.2;
 soft(cream,x,.204,z,1.22,.32,1.198,.094);soft(cream,x-.128,.408,z,.98,.202,1.196,.078);
 soft(cream,x+.413,.633,z,.388,.96,1.21,.138);
 soft(cream,x+.187,.814,z,.25,.644,1.17,.113,.02,-.19);
 soft(i===1?rust:jade,x-.044,.784,z+.124,.27,.56,.571,.123,.12*i,-.3);
 soft(i===1?cream:sage,x-.127,.723,z-.245,.24,.438,.408,.115,-.13,-.26)
 }
 soft(cream,-2.711,.267,-2.45,.88,.47,1.19,.125);
 for(let z of [-3.15,.61])soft(cream,-1.66,.444,z,1.23,.807,.26,.12);
 block(-1.66,-1.25,1.22,4);block(-2.711,-2.45,.88,1.2);sofaThrow();
 const tableX=-3.87;
 shade(tableX,-.76,1.91,1.91,.046);
 for(let s of [-1,1]){shade(-1.64,-1.22+s*1.1,1.52,2.56,.046);shade(-6.05,-1.54+s*1.6,.94,3.29,.047)}
 for(let x of [-4.84,-2.72]){
 disk(wood,x,-.013,-5.53,.32,.068);
 disk(gold,x,.29,-5.53,.038,.567);
 disk(wood,x,.594,-5.53,.292,.053)
 }
 const gauze=surface(0xfff7da,{transparent:true,opacity:.37,roughness:1,depthWrite:false,side:T.DoubleSide});
 for(const s of [-1,1]){
 const curtain=new T.PlaneGeometry(1.21,3.24,64,8),p=curtain.attributes.position;
 for(let i=0;i<p.count;i++)p.setZ(i,.064*Math.cos(p.getX(i)*41)+.013*p.getY(i));
 curtain.computeVertexNormals();add(gauze,-3+s*2.78,1.65,-4.81,1,1,1,0,curtain)
 }

 shade(tableX,-.76,2.21,2.12,.043);block(tableX,-.76,1.91,1.91,false);
 disk(wood,tableX,.153,-.76,.73,.236);disk(gold,tableX,.254,-.76,1.064,.02);disk(marble,tableX,.323,-.76,1.07,.126);
 disk(bronze,tableX-.11,.403,-.94,.712,.058);disk(marble,tableX-.11,.482,-.94,.782,.11);
 add(wood,-3.61,.571,-1.09,.37,.062,.251,.23);add(cream,-3.61,.627,-1.09,.34,.046,.24,.1);
 flowers(-4.09,.54,-.97,.97);
 for(const x of [-4.39,-4.21]){disk(bronze,x,.611,-.615,.076,.146);disk(led,x,.685,-.615,.06,.024);halo(x,.742,-.609,.24,.24)}
 disk(gold,-3.48,.414,-.14,.216,.047);disk(black,-3.48,.44,-.14,.19,.008);
 disk(bronze,-1.71,.333,1.21,.349,.61);disk(marble,-1.71,.633,1.21,.367,.044);
 disk(gold,-1.71,.85,1.21,.023,.422);disk(led,-1.71,1.036,1.21,.202,.018);
 add(gold,-1.71,1.04,1.21,.24,.195,.24,0,new T.SphereGeometry(1,32,16,0,2*pi,0,pi/2));halo(-1.71,1,1.21,.73,.55);
 block(-1.71,1.21,.695,.695);
 const ring=new T.TorusGeometry(1.065,.027,12,96);
 add(gold,-3.76,2.62,-.97,1,1,1,0,ring,pi/2);add(led,-3.76,2.6,-.97,.989,.989,.7,0,ring,pi/2);
 for(let j=0;j<3;j++)disk(bronze,-3.76+Math.sin(j*2.094)*1.07,2.935,-.97+Math.cos(j*2.094)*1.07,.005,.633);
 disk(gold,-3.76,3.17,-.97,.19,.052);
 plant(-.91,0,-3.95,2.68);block(-.91,-3.95,.89,.89);
 plant(-5.34,0,-5.51,2.19);plant(-1.94,0,-5.46,1.31);
 add(black,-3,.97,-6.03,8,.033,.054);
 for(let i=0;i<5;i++)add(black,-7+2*i,.48,-6.03,.037,.96,.034);
 // Kitchen
 add(wood,4,1.67,-4.75,5.95,3.34,.44);add(marble,4,1.47,-4.49,4.1,1.1,.12);
 for(let i=0;i<6;i++){let x=2.28+i*.686;add(0x314642,x,.48,-4.45,.675,.86,.63);add(wood,x,2.59,-4.54,.675,1.43,.5);add(gold,x,1.89,-4.25,.665,.025,.04)}
 for(let x of [1.52,6.46]){add(wood,x,1.66,-4.49,1,3.32,.78);add(gold,x+.34,1.52,-4.08,.027,1.03,.04)}
 for(let y of [.95,1.64]){add(black,6.45,y,-4.065,.88,.63,.095);add(0x344144,6.45,y-.06,-4.006,.72,.36,.04);add(gold,6.45,y+.18,-3.98,.69,.034,.06)}
 add(led,4,1.84,-4.29,4,.045,.12);add(marble,4,.948,-4.45,4.1,.075,.81);
 add(black,4,.998,-4.4,1,.02,.51);for(let x of [3.72,4.28])disk(0x444444,x,1.016,-4.4,.18,.02);
 plant(2.5,1,-4.33,.67);block(4,-4.47,6,1.1);
 add(wood,4,.48,-1.94,3.44,.93,1.1);add(marble,4,.98,-1.94,3.66,.12,1.36);
 for(let x of [2.24,5.76])add(marble,x,.49,-1.94,.12,.98,1.36);
 for(let i=0;i<45;i++)add(wood,2.35+i*.075,.46,-1.375,.044,.9,.058);
 add(led,4,.912,-1.328,3.4,.018,.046);
for(let x of [2.92,4,5.08]){
 disk(black,x,2.815,-1.94,.008,.771);
 disk(gold,x,2.276,-1.94,.051,.429);disk(led,x,2.058,-1.94,.049,.02);
 halo(x,2.013,-1.935,.241,.362);
 for(let sx of [-1,1])for(let sz of [-1,1])disk(gold,x+sx*.181,.37,-.98+sz*.18,.019,.732);
 add(gold,x,.26,-.786,.398,.021,.024);
 disk(bronze,x,.693,-.98,.284,.034);disk(jade,x,.774,-.98,.29,.144);
 soft(jade,x,.985,-.735,.58,.411,.139,.069);
}
vase(2.69,1.04,-1.86,1.18,ivory);leaves(2.69,1.47,-1.86,.77);
disk(bronze,5.27,1.061,-1.86,.315,.037);
for(let i=0;i<2;i++){let x=5.178+i*.189;disk(i?gold:blacks,x,1.19,-1.86,.07,.238);disk(gold,x,1.351,-1.86,.029,.091)}
for(let i=0;i<2;i++){soft(wood,2.93+i*.36,1.226,-4.357,.319,.498,.04,.02,-.13);disk(bronze,2.93+i*.36,1.514,-4.404,.034,.103)}
halo(4,1.821,-4.41,6.5,1.24);
 disk(gold,4,1.08,-1.97,.34,.08);for(let i=0;i<6;i++)add(i%2?0xff9a15:0x91ad39,4+Math.sin(i)*.176,1.19,-1.97+Math.cos(i)*.176,.09,.095,.09,0,ball);
 block(4,-1.63,3.65,2.18);
 add(gold,6.88,1.75,.2,.1,1.78,2.68);add(art,6.8,1.75,.2,.09,1.68,2.58);plant(6.26,0,2.28,2.16);block(6.28,2.28,.68,.68);
spots.push(['Living',-3.73,3.37,-3.73,-1.55],['Kitchen',3.82,2.61,4.02,-2.72]);
 for(let i=0;i<4;i++){
 let z=1.29+i*.55;
 add(wood,6.46,.44,z,.65,.83,.544);
 add(marble,6.46,.876,z,.68,.06,.548)
 }
 block(6.46,2.1,.65,2.2);block(6.47,2.95,.65,.53,false);
 for(let i=0;i<3;i++){disk(gold,4.98+i*.19,1.128,-4.39,.075,.25);disk(black,4.98+i*.19,1.26,-4.39,.08,.04)}
 for(let i=0;i<14;i++)add(wood,1.18+i*.052,1.63,-4.066,.028,3.25,.08);
const width=14/count;
for(let i=0;i<count;i++){
 const x=-7+width*(i+.5),x0=x-width/2,accent=[sage,rust,cream,fabric(0x324365)][i];
 if(i){add(wall,x0,1.65,7,.12,3.4,6);block(x0,7,.12,6,false)}
 windowBay(x,10,width,true);trim(x,7,width-.5,5.3);
 add(parquet,x,-.05,7,width,.1,6);
 const length=width-1.23,cx=x0+length/2,bedX=x-(count===4?.39:.28);
 for(let j=0;j<3;j++){
 const z=5.26+j*1.64;
 add(0xd4c4ac,x0+.076,1.61,z,.05,2.76,1.49);
 add(wall,x0+.108,1.61,z,.024,2.66,1.39);
 }
 for(let j=0;j<4;j++){
 const z=7.51+j*.53;
 add(wood,x0+width-.195,1.61,z,.244,3.22,.52);
 add(gold,x0+width-.328,1.48,z+.18,.025,.85,.023);
 }
 block(x0+width-.19,8.3,.29,2.14,false);
 add(wood,cx,1.69,4,length,3.38,.19);block(cx,4,length,.19,false);
 add(wood,x+width/2-.05,1.69,4,.1,3.38,.2);block(x+width/2-.05,4,.1,.2,false);
 add(wood,x,2.94,4,width,.9,.21);add(0xdfbb78,cx,1.66,3.894,.55,.28,.04);
 add(art,cx,1.66,3.866,.5,.23,.03);
 add(cream,bedX,.014,6.48,2.72,.026,3.12);
 if(i===2){
 for(let s of [-1,1]){
 let bx=bedX+s*.561;
 soft(wood,bx,.238,5.59,.98,.385,2.45,.085);soft(duvet,bx,.554,5.61,1,.34,2.38,.127);
 soft(duvet,bx,.739,5.9,1.02,.15,1.76,.073);soft(duvet,bx,1.03,4.242,1.04,1.41,.186,.087);
 soft(duvet,bx,.975,4.69,.81,.49,.306,.141,-.23);
 soft(jade,bx,.924,4.95,.495,.306,.18,.087,-.13);hangingThrow(bx,.824,6.16,1.46,.91,.82,rug)
 }
 }else{
 soft(wood,bedX,.209,5.59,1.93,.375,2.34,.08);soft(duvet,bedX,.471,5.61,2.06,.467,2.423,.125);
 soft(duvet,bedX,.705,5.963,2.087,.209,1.77,.103);
 hangingThrow(bedX,.827,6.32,2.92,1.98,.771,accent);
 for(let j=0;j<12;j++)soft(i===1?cream:accent,bedX+(j-5.5)*.183,1.017,4.24,.181,1.612,.24,.079);
 for(let s of [-1,1]){
 soft(duvet,bedX+s*.475,1.033,4.67,.931,.58,.339,.151,-.241,.039*s);
 soft(accent,bedX+s*.376,.977,4.957,.646,.452,.258,.119,-.209,.087*s);
 }
 soft(duvet,bedX,.935,5.154,.78,.291,.191,.09,-.15);
 }
 add(gold,bedX,2.381,4.145,1.63,.92,.04);add(i===0?art:i===1?rust:i===2?jade:sage,bedX,2.38,4.171,1.57,.857,.03);
 if(i!==0){
 for(let j=0;j<12;j++){
 const a=j*.524;
 add(j%2?gold:cream,bedX+Math.cos(a)*.29,2.38+Math.sin(a)*.21,4.198,.034,.139,.018,0,ball,0,a-.83)
 }
 }
 for(let sign of [-1,1]){
 let a=bedX+sign*(count===4?1.103:1.221);
 disk(wood,a,.332,4.59,.192,.58);disk(marble,a,.633,4.59,.204,.055);
 for(let j=0;j<24;j++)disk(wood,a+.191*Math.sin(j*pi/12),.333,4.59+.191*Math.cos(j*pi/12),.014,.556);
 pendant(a,4.59,1.49,.141);halo(a,1.49,4.174,1.21,1.73);halo(a,1.49,4.764,.55,.55);
 if(sign<0)flowers(a,.67,4.59,.492);else{add(cream,a,.698,4.59,.224,.048,.172,.2);disk(gold,a,.769,4.59,.069,.091)}
 }
 block(bedX,5.64,2.08,2.54);block(bedX,4.61,count===4?2.62:2.84,.53);
 for(let j=0;j<29;j++)add(wood,bedX-1.01+j*.072,2.5,4.106,.045,1.33,.032);
 add(led,bedX,1.863,4.168,2.07,.023,.03);
 plant(x0+.52,0,9.34,1.52);block(x0+.52,9.34,.6,.6);
 spots.push(['Bedroom '+(i+1),bedX,9.12,bedX,4.8])
}
for(const [m,group]of batch)for(const [g,items]of group){const mesh=new T.InstancedMesh(g,m.isMeshStandardMaterial?m.clone():m,items.length);if(mesh.material.isMeshStandardMaterial){mesh.material.userData.beds=count;finish(mesh.material)}items.forEach((t,i)=>mesh.setMatrixAt(i,t));mesh.receiveShadow=m!==ao;mesh.castShadow=m!==led&&!m.transparent;world.add(mesh)}
// A low-resolution planar reflection brings the glazing and pendant lights into the stone.
const mirror=new Reflector(new T.PlaneGeometry(14,9),{textureWidth:innerWidth<700?320:576,textureHeight:innerWidth<700?320:384,clipBias:.002,color:0xffffff});
mirror.rotation.x=-pi/2;mirror.position.set(0,.003,-.5);
mirror.material.transparent=true;mirror.material.depthWrite=false;
mirror.material.fragmentShader=mirror.material.fragmentShader.replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',`
 vec2 uv=vUv.xy/vUv.w;
 vec3 gloss=base.rgb*.32;
 for(int i=0;i<8;i++){float a=float(i)*2.4;gloss+=texture2D(tDiffuse,uv+.004*vec2(cos(a),sin(a))*float(i)*.39).rgb*.085;}
 gl_FragColor=vec4(gloss,.23);`);
world.add(mirror);
const horizon=new T.MeshBasicMaterial({map:outlook,side:T.DoubleSide});
for(const z of [-20,25]){const bg=new T.Mesh(new T.PlaneGeometry(64,27),horizon);bg.position.set(0,7.76,z);world.add(bg)}
const sun=new T.DirectionalLight(0xffdc9c,2.1);sun.position.set(-2.2,3.6,-12);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-10,right:10,top:8,bottom:-8,near:.2,far:35});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0003;sun.shadow.normalBias=.009;
const hemi=new T.HemisphereLight(0xfffaff,0xe7d6c9,1.63);
world.environment=interiorEnv;world.environmentIntensity=.36;world.add(sun,hemi);
for(let [x,y,z,power] of [[-3.7,2.27,-1.25,4],[4,2.2,-2,5],[0,2,2,2],[-1.7,1.06,1.25,1.65],[-6.03,2,1.53,1.43],...spots.slice(2).map(s=>[s[3],2.03,5.26,3])]){
 const l=new T.PointLight(0xffcc89,power,5,2);l.position.set(x,y,z);world.add(l)
}
return {world,spots,blocks,sun,hemi,horizon}
}

export function tour(r,canvas,back){
 const cache={},eye=new T.PerspectiveCamera(70,1,.04,72),keys=new Set();
 let home,drag,previous=0,heading=0,tilt=0,active=false,selected=-1,axisX=0,axisY=0;
 const clamp=T.MathUtils.clamp;
 function size(){eye.aspect=innerWidth/innerHeight;eye.fov=eye.aspect<.8?84:eye.aspect>2?54:65;eye.updateProjectionMatrix();again=true}
 window.addEventListener('resize',size);
 function select(i){
 selected=i;[...$('#rooms').children].forEach((b,j)=>b.classList.toggle('active',i===j));
 $('#rooms').children[i]?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 function jump(i){
 const [name,x,z,tx,tz]=home.spots[i];clear();eye.position.set(x,1.44,z);
 heading=Math.atan2(x-tx,z-tz);tilt=i===0?-.065:i===1?-.102:-.094;
 select(i);again=true
 }
  // Use one navigation grid for walking, tap destinations and guided room visits.
 function clearSegment(a,b){
  const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.045);
  for(let k=1;k<=n;k++)if(hit(a.x+(b.x-a.x)*k/n,a.z+(b.z-a.z)*k/n))return false;
  return true
 }
 function route(a,b){
  if(hit(b.x,b.z))return [];
  if(clearSegment(a,b))return [b];
  const step=.095,stride=152,queue=[a],seen=new Set();let end;
  for(let j=0;j<queue.length&&!end;j++){
   const p=queue[j];
   for(let [x,z] of [[p.x+step,p.z],[p.x-step,p.z],[p.x,p.z+step],[p.x,p.z-step]]){
    const key=Math.round(x/step)+stride*Math.round(z/step);
    if(seen.has(key)||hit(x,z))continue;
    seen.add(key);const q={x,z,parent:p};queue.push(q);
    if(Math.hypot(x-b.x,z-b.z)<.16&&clearSegment(q,b)){end=q;break}
   }
  }
  if(!end)return [];
  let path=[b];for(let p=end;p;p=p.parent)path.push(p);
  let next=path.length-1,line=[];
  while(next>0){
   let j=0;while(j<next-1&&!clearSegment(path[next],path[j]))j++;
   line.push(new T.Vector3(path[j].x,1.44,path[j].z));next=j
  }
  return line
 }
 let steps=[],destination=null;
 function go(i){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return jump(i);
  clear();
  const [,x,z,tx,tz]=home.spots[i];
  steps=route(eye.position,new T.Vector3(x,1.44,z));
  if(!steps.length)return jump(i);
  destination={heading:Math.atan2(x-tx,z-tz),tilt:i===0?-.065:i===1?-.102:-.094,index:i};
  $('#hint').textContent='Walking to '+home.spots[i][0]+' · Drag to stop';
 }
 function stop(){
  if(destination)$('#hint').innerHTML='Drag to look · Tap floor to walk<span> · WASD</span>';
  steps=[];destination=null
 }
 function guided(dt){
  const p=eye.position;
  let budget=dt*(destination?3.45:2.25);
  while(steps.length&&budget>0){
   let d=steps[0].distanceTo(p);
   if(d<=budget){p.copy(steps.shift());budget-=d}else{p.lerp(steps[0],budget/d);budget=0}
  }
  let look=steps[0],end=destination;
  const distance=look?look.distanceTo(p):0;
  let aim=look?Math.atan2(p.x-look.x,p.z-look.z):heading;
  if(end&&steps.length<=1){
   const k=clamp(1-distance/2.4,0,1);
   aim+=Math.atan2(Math.sin(end.heading-aim),Math.cos(end.heading-aim))*k
  }
  const delta=Math.atan2(Math.sin(aim-heading),Math.cos(aim-heading));
  heading+=delta*(1-Math.exp(-6*dt));tilt+=((end?.tilt??-.13)-tilt)*(1-Math.exp(-4*dt));
  if(!look&&end&&Math.abs(delta)<.018){heading=end.heading;tilt=end.tilt;stop()}
  again=true
 }
function start(n,u,night){
 home=cache[u]??=construct(3+u);active=true;size();selected=-1;document.body.classList.add('inside');
 $('#address').textContent='Aurelia  /  '+(100*n+1+u)+'  ·  '+(3+u)+' BHK';
 $('#rooms').replaceChildren();home.spots.forEach(([name],i)=>{let b=document.createElement('button');b.textContent=name;b.onclick=()=>go(i);$('#rooms').append(b)});
 home.horizon.color.set(night?0x45526e:0xffecd9);home.world.environmentIntensity=night?.11:.31;
 home.sun.intensity=night?.12:2.4;home.hemi.intensity=night?.51:.91;
 r.shadowMap.needsUpdate=true;jump(0)
 }
 const stick=$('#stick'),knob=$('#knob');
 function release(){axisX=axisY=0;knob.style.transform='none'}
 function clear(){stop();drag=null;keys.clear();release()}
 function exit(){active=false;clear();document.body.classList.remove('inside');back()}
 $('#leave').onclick=exit;
 function steer(e){
 const a=stick.getBoundingClientRect(),x=e.clientX-a.x-a.width/2,y=e.clientY-a.y-a.height/2,d=Math.max(29,Math.hypot(x,y));
 stop();axisX=x/d;axisY=-y/d;
 knob.style.transform='translate('+axisX*29+'px,'+(-axisY*29)+'px)'
 }
 stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)};
 stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)};
 stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=release;
 canvas.addEventListener('pointerdown',e=>{if(active){stop();drag={id:e.pointerId,x:e.clientX,y:e.clientY,total:0};canvas.setPointerCapture(e.pointerId)}});
 canvas.addEventListener('pointermove',e=>{
 if(!active||drag?.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.total+=Math.hypot(dx,dy);
 heading-=dx*(innerWidth<700?.0065:.004);tilt=clamp(tilt-dy*.0038,-1.32,1.32);
 drag.x=e.clientX;drag.y=e.clientY;again=true
 });
 const hit=(x,z)=>Math.abs(x)>6.69||z< -4.62||z>9.58||home.blocks.some(([l,h,a,b])=>x>l&&x<h&&z>a&&z<b);
 canvas.addEventListener('pointerup',e=>{
 if(!active||drag?.id!==e.pointerId)return;
 if(drag.total<6){
 const cast=new T.Raycaster();cast.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},eye);
 if(cast.ray.direction.y<-.055){
 const pos=cast.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3());
 if(pos){pos.y=1.44;steps=route(eye.position,pos)}
 }}
 drag=null
 });
 for(let ev of ['pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null});
 window.addEventListener('keydown',e=>{if(!active)return;if(e.key==='Escape'){e.stopImmediatePropagation();exit();return}
 keys.add(e.key.toLowerCase());if(e.key.startsWith('Arrow'))e.preventDefault()},true);
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 window.addEventListener('blur',clear);
 const key=(a,b)=>Number(keys.has(a)||keys.has(b));
 function draw(t){
 const dt=clamp((t-previous)/1000,0,(steps.length||destination) ? .17 : .065);previous=t;
 const forward=key('w','arrowup')-key('s','arrowdown')+axisY,right=key('d','arrowright')-key('a','arrowleft')+axisX;
 const p=eye.position,c=Math.cos(heading),v=Math.sin(heading);
 if(forward||right){
 stop();const dx=c*right-v*forward,dz=-(v*right+c*forward);
 const step=dt*2.3/Math.max(1,Math.hypot(dx,dz));
 const x=p.x+dx*step,z=p.z+dz*step;
 if(!hit(x,p.z))p.x=x;if(!hit(p.x,z))p.z=z;again=true
 }else if(steps.length||destination)guided(dt);
 if(again){
 eye.rotation.set(tilt,heading,0,'YXZ');
 const room=p.z>4?2+Math.floor((p.x+7)*(home.spots.length-2)/14):Number(p.x>1);
 if(room!==selected)select(room);
 r.render(home.world,eye);again=false
 }
 }
 return {start,draw,get active(){return active}}
}
