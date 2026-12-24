import {tour} from './interior.js';
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
const $=s=>document.querySelector(s), canvas=$('#scene');
const loading=$('#loading'),statusLine=$('#status');
if(!canvas.getContext('webgl2')){loading.hidden=true;$('#fallback').hidden=false;throw Error('WebGL 2 required')}
let pending=false,failed=false,initial=true,loadedAt=performance.now();
T.DefaultLoadingManager.onStart=()=>pending=true;
T.DefaultLoadingManager.onError=()=>{failed=true;statusLine.textContent='A scene file was unavailable. Refresh to retry.'};
T.DefaultLoadingManager.onProgress=(_,i,total)=>{if(initial&&!failed)statusLine.textContent='Loading materials · '+i+' / '+total};
function ready(){
 if(pending||failed||loading.classList.contains('done'))return;
 if(performance.now()-loadedAt<(initial?670:420))return;
 loading.classList.add('done');loading.setAttribute('aria-hidden','true');initial=false
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;loading.className='';statusLine.textContent='Graphics paused. Refresh to restart.'});
const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:false});
r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(38,1,.4,450),controls=new OrbitControls(cam,canvas);
controls.enablePan=false;controls.enableDamping=true;controls.minDistance=13;controls.maxDistance=170;controls.minPolarAngle=.24;controls.maxPolarAngle=Math.PI*.5-.015;controls.autoRotateSpeed=.65;
const sun=new T.DirectionalLight(0xffe4bb,2.45),ambient=new T.HemisphereLight(0xe1f1ff,0xffdbb7,1.56);
sun.position.set(-43,77,44);sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-46,right:46,top:65,bottom:-28,near:.5,far:190});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00025;sun.shadow.normalBias=.035;scene.add(sun,ambient);scene.fog=new T.FogExp2(0xffedce,.0026);
let seed=138;function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const mats={},groups=new Map(),obj=new T.Object3D(),cube=new T.BoxGeometry(),leaf=new T.IcosahedronGeometry(1,0);
function mat(color,options={}){return new T.MeshStandardMaterial({color,...options})}
const stone=mat(0xe8d9bf),metal=mat(0x292d2a),wood=mat(0x96603b),trim=mat(0xc39b68),lamp=mat(0xffdfa5,{emissive:0xffa447,emissiveIntensity:.5});
const env=new T.TextureLoader().load('SKY');env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace;
const glass=[0x354c51,0x23414a,0x576462,0x475858,0x786653].map(c=>mat(c,{roughness:.17,metalness:.54,envMap:env,envMapIntensity:.68}));
const rail=mat(0x779da1,{transparent:true,opacity:.32,depthWrite:false,roughness:.1,metalness:.3,envMap:env});
const water=mat(0x168d93,{roughness:.14,metalness:.26,envMap:env});
function put(m,x,y,z,w,h,d,a=0,g=cube,b=0){
 if(typeof m==='number')m=mats[m]??=mat(m);
 if(!groups.has(m))groups.set(m,[]);
 obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(b,a,0,'YXZ');obj.updateMatrix();groups.get(m).push([obj.matrix.clone(),g])
}
const greens=[0x334e27,0x627438,0x8b963d,0x263f23,0x536e34];
function bush(x,y,z,s){for(let i=0;i<5;i++)put(greens[Math.floor(rand()*5)],x+s*(rand()-.5),y+s*rand()*.5,z+(rand()-.5)*s,s*.58,s*(.42+rand()*.42),s*.61,rand()*5,leaf,rand())}
const foliage=new T.TextureLoader().load('TREE_IMAGE');foliage.colorSpace=T.SRGBColorSpace;
const canopy=new T.SpriteMaterial({map:foliage,alphaTest:.32,color:0xc7c9ac});
function tree(x,y,z,s){const t=new T.Sprite(canopy);t.position.set(x,y+s*.46,z);t.scale.set(1.48*s,s,1);scene.add(t)}
function lounger(x,y,z){put(wood,x,y+.2,z,1,.3,2.3);put(stone,x,y+.42,z,1,.18,2.3);put(stone,x,y+.68,z-.79,1,.18,.9,0,cube,.55)}
function terrace(y,w,d){
 for(let sign of [-1,1]){
 put(rail,0,y+.59,sign*d,w,1.1,.05);put(metal,0,y+1.15,sign*d,w,.055,.065);
 put(rail,sign*w/2,y+.59,0,.05,1.1,d*2);put(metal,sign*w/2,y+1.15,0,.06,.055,d*2);
 for(let x=-w/2;x<=w/2;x+=2)put(metal,x,y+.58,sign*d,.035,1.14,.045);
 for(let z=-d;z<d;z+=2)put(metal,sign*w/2,y+.58,z,.045,1.14,.035)
 }}
function level(n){
 const y=4.6+n*3.35;
 put(stone,0,y-.18,0,24,.38,16);put(wood,0,y-.412,0,23.82,.09,15.88);put(lamp,0,y-.37,7.97,23,.04,.04);
 terrace(y,23.8,7.9);
 for(let sign of [-1,1]){
 for(let i=-5;i<5;i++){
 let x=i*2+1;put(glass[Math.floor(rand()*5)],x,y+1.46,sign*6,2,2.95,.14);
 put(metal,x-1,y+1.46,sign*6.11,.085,3,.16);
 if(rand()<.4)put(0xb7a88e,x+.65,y+1.45,sign*6.09,.54,2.9,.035);
 }
 for(let i=-3;i<3;i++){put(glass[Math.floor(rand()*5)],sign*10,y+1.46,i*2+1,.14,2.96,2);put(metal,sign*10.1,y+1.46,i*2,.14,3,.095)}
 put(stone,sign*10,y+1.5,sign*6,.46,3,.48);
 put(stone,sign*10,y+1.5,-sign*6,.46,3,.48);
 const off=n%4<2?7.9:-7.9;
 put(0x837966,off*sign,y+.24,sign*7.48,5,.5,.83);
 for(let j=-3;j<=3;j++)bush(off*sign+j*.69,y+.65,sign*7.45,.56);
 for(let j=0;j<9;j++)put(wood,sign*(2.45+j*.22),y+1.47,sign*7.8,.115,3,.48);
 for(let j=-5;j<=5;j++)put(wood,sign*11.82,y+1.47,j*.25,.38,3,.12);
 put(0xd5c6ab,-sign*7,y+.32,sign*6.82,2.8,.53,.85);
 put(wood,-sign*4.7,y+.3,sign*6.9,.7,.6,.7);
 }
}
for(let i=0;i<15;i++)level(i);
const roof=54.85;
put(stone,0,roof-.21,0,24,.42,16);terrace(roof,23.8,7.9);
for(let s of [-1,1]){
 put(stone,s*4.58,29.5,s*7.96,.47,51,.42);
 put(trim,s*4.58,29.5,s*8.19,.12,51,.06);
 put(stone,s*11.94,29.5,1.68,.36,51,.48);
 for(let j=-2;j<=2;j++)tree(s*10.7,roof,j*2.6,1.6+rand()*1.3)
}
put(wood,0,roof+1.42,-2,10,2.84,6);put(glass[1],0,roof+1.4,1.02,9.7,2.6,.16);
put(stone,0,roof+3,-1,12,.35,9);
for(let i=-10;i<11;i++)put(wood,i*.48,roof+3,4.85,.18,.24,3.8);
for(let i of [-4.8,4.8])put(metal,i,roof+1.5,6.5,.15,3,.15);
for(let i=-2;i<=2;i++)lounger(i*1.65,roof,4.6);
put(glass[2],0,2,0,19,4,12);
put(wood,0,1.86,6.24,4.6,3.61,.31);
for(const s of [-1,1]){
 put(glass[1],s*.83,1.66,6.44,1.6,2.94,.13);
 put(trim,s*.13,1.52,6.54,.055,1.22,.068);
 put(lamp,s*1.94,1.7,6.44,.065,2.84,.07);
 put(wood,s*5.05,2,7,.86,4,.86);
 put(lamp,s*5.05,2.2,7.47,.07,2.61,.09);
 for(let i=0;i<5;i++)put(trim,s*(4.76+i*.15),2,7.441,.038,3.96,.04)
}
for(let i=0;i<3;i++)put(lamp,0,.24-i*.079,8.225+i*.43,8.98,.019,.02);
for(let i=-5;i<=5;i++)put(metal,i*1.8,2,6.08,.12,4,.2);
for(let i of [-10,-5,5,10])put(stone,i,2,7,.7,4,.7);
put(wood,0,3.42,8.4,10,.28,5.2);put(lamp,0,3.31,11,9.9,.075,.05);
// Continuous terrain, podium footing, street and approach
put(0x405035,0,-.52,0,99,1,99);
put(0xb4a58b,0,-.32,0,39,.64,46);
put(0x786c58,0,.13,0,23.2,.26,15.6);
put(0x41352a,0,4.07,0,20.5,.36,13.8);
for(let j=0;j<3;j++)put(stone,0,.041*(3-j),8+j*.43,9,.081*(3-j),.47);
for(let side of [-1,1]){
 put(0x454747,side*23,-.01,0,6,.034,98);
 put(0xb6ae9b,side*19.8,.02,0,.57,.12,97);
 for(let j=-11;j<=11;j++)put(0xe4d4a9,side*23,.012,j*4,.1,.01,1.8);
 for(let j=-9;j<=9;j++){let z=j*2.4;put(stone,side*18.7,.25,z,.6,.51,2.35);bush(side*18.7,.71,z,1.08)}
 for(let j=-3;j<=3;j++){let z=j*6;put(metal,side*19.2,1.52,z,.085,3.05,.085);put(lamp,side*19.2,3.07,z,.32,.37,.32)}
 for(let j=0;j<10;j++)put(stone,side*(4.95+j*1.51),.022,8.8,1.48,.044,2.95)
}
put(0x454747,0,-.01,-26,44,.03,6);
put(0x917b60,0,.08,-16,12,.16,14);
for(let j=-7;j<=7;j++)put(0xc3b7a3,j*2.56,.012,-10,2.54,.024,2.32);
const field=new T.Mesh(new T.CircleGeometry(78,96),mat(0x465934));field.rotation.x=-Math.PI/2;field.position.y=-.045;field.receiveShadow=true;scene.add(field);
for(let j=0;j<190;j++){let a=j*2.4,s=47+rand()*28;tree(Math.sin(a)*s,-.18,Math.cos(a)*s,6+rand()*8)}

for(let i=0;i<195;i++){let a=i*2.4,s=29+rand()*11;tree(Math.sin(a)*s,-1,Math.cos(a)*s,Math.cos(a)>.56?2+rand()*2:5+rand()*6)}
for(let s of [-1,1])for(let j=-4;j<=4;j++){tree(s*17,0,j*5,3+rand()*3);bush(s*17,.48,j*5,1.8)}
put(stone,0,.08,16,23,.16,8);put(water,0,.17,16,22,.08,7);
for(let i=0;i<230;i++)put(0x78c6c2,(rand()-.5)*21,.214,13+rand()*6,rand()*.65,.005,.023,rand()*.2);
for(let i=-5;i<=5;i++)lounger(i*1.9,0,21.6);
for(let s of [-1,1])for(let i=0;i<7;i++)bush(s*(5+i*1.35),.6,10.7,1);
for(const [m,list] of groups){const mesh=new T.InstancedMesh(list[0][1],m,list.length);list.forEach(([matrix],i)=>mesh.setMatrixAt(i,matrix));mesh.castShadow=!m.transparent;mesh.receiveShadow=true;scene.add(mesh)}
r.shadowMap.needsUpdate=true;
const highlight=new T.Mesh(new T.BoxGeometry(24.5,3.31,16.55),new T.MeshBasicMaterial({color:0xffce71,transparent:true,opacity:.33,depthWrite:false}));
highlight.visible=false;scene.add(highlight);
let levelNo=0,unit=0,view=0,move,night=false;
const names=['Overview','Pool deck','Sky terrace'];
const tabs=[...document.querySelectorAll('nav button')];
function resize(){let w=innerWidth,h=innerHeight;cam.aspect=w/h;cam.fov=w<700?49:38;cam.updateProjectionMatrix();r.setPixelRatio(Math.min(w<800?1.6:1.8,Math.max(1,devicePixelRatio)));r.setSize(w,h);dirty=true}
let dirty=true;resize();window.onresize=resize;
function spin(b){controls.autoRotate=b;$('#spin').classList.toggle('active',b)}
function fly(pos,target,instant=false){
 spin(false);const end=new T.Vector3(...pos),aim=new T.Vector3(...target);
 if(instant){cam.position.copy(end);controls.target.copy(aim);controls.update();return}
 move={start:performance.now(),p:cam.position.clone(),t:controls.target.clone(),end,aim}
}
function show(i,instant=false){
 zoomGesture=false;picked=null;view=i;levelNo=0;highlight.visible=false;$('#card').hidden=true;$('#intro').hidden=false;$('#explore').innerHTML='Explore homes <span>↗</span>';
 tabs.forEach((el,j)=>el.classList.toggle('active',i===j));document.querySelectorAll('aside button').forEach(el=>el.classList.remove('active'));
 $('#tag').textContent=i?'Residents’ amenities':'Bandra West · Mumbai';
 $('#title').innerHTML=['Aurelia<br><i>Heights</i>','Pool<br><i>Deck</i>','Sky<br><i>Terrace</i>','The<br><i>Lobby</i>'][i];
 $('#subtitle').textContent=['15 floors  /  30 private residences','A private garden retreat','Above the city','The garden entrance'][i];
 const dist=Math.min(1.48,Math.max(1,.51/cam.aspect));
 const points=[[[51*dist,36,110*dist],[0,28,0]],[[10,12,31],[0,1,15]],[[22,70,23],[0,55,0]],[[7,2.15,23],[0,3.3,6]]][i];
 fly(...points,instant)
}
tabs.forEach((b,i)=>b.onclick=()=>show(i));
function floor(n,u=0){
 picked=null;zoomGesture=false;levelNo=n;unit=u;let y=4.6+(n-1)*3.35+1.48;
 highlight.position.y=y;highlight.visible=true;
 $('#intro').hidden=true;$('#card').hidden=false;$('#explore').textContent='Back to tower';
 tabs.forEach(b=>b.classList.remove('active'));
 document.querySelectorAll('aside button').forEach(b=>b.classList.toggle('active',Number(b.textContent)===n));
 const flat=n*100+1+u,area=u?'2,480':'1,920',rooms=u?4:3;
 $('#card').innerHTML=`<div class="row"><div class="label">Floor ${n} · Concept</div><button aria-label="Close" id="close">×</button></div>
 <h2>Residence ${flat}</h2><div class="units">${[0,1].map(j=>'<button class="unit '+(j===u?'active':'')+'">'+(n*100+1+j)+' · '+(3+j)+' BHK<small>'+['West wing','East wing'][j]+'</small></button>').join('')}</div>
 <svg class="plan" viewBox="0 0 300 185" aria-label="Walkthrough room map">
 <rect x="4" y="4" width="292" height="177" fill="#f2e9d8" stroke="#21443d" stroke-width="2"/>
 <g fill="#b5cbc0"><rect x="8" y="9" width="157" height="87"/><rect x="169" y="9" width="123" height="87" fill="#dfc393"/></g>
 <g fill="#153d39" text-anchor="middle" font-family="Arial" font-size="11">
 <text x="84" y="48">Living room</text><text x="230" y="48">Kitchen</text>
 <text x="151" y="109" font-size="8" letter-spacing="2">PASSAGE</text>
 ${Array.from({length:rooms},(_,i)=>{const w=292/rooms;return '<g transform="translate('+(4+i*w)+' 116)"><path stroke="#21443d" stroke-width="2" fill="none" d="M0 65V0H'+(w-20)+'"/><rect x="8" y="8" width="'+(w-26)+'" height="48" rx="3" fill="#e2d6be"/><text x="'+(w/2-5)+'" y="36">Bed '+(i+1)+'</text></g>'}).join('')}
 </g></svg>
 <div class="row"><b>${area} sq ft</b><b>₹${((u?8.4:6.5)+n*.08).toFixed(2)} Cr</b></div>
 <p>Illustrative layout, area and price for presentation only.</p><button id="enter" class="gold">Enter flat &nbsp; →</button><button id="next" class="primary">View floor ${n===15?1:n+1} ↑</button>`;
 $('#card').scrollTop=0;
 $('#enter').onclick=()=>enter(n,u);
 $('#close').onclick=()=>show(0);$('#next').onclick=()=>floor(n===15?1:n+1,u);
 document.querySelectorAll('.unit').forEach((b,j)=>b.onclick=()=>floor(n,j));
 fly([u?22:-22,y+6,45],[innerWidth>800?-4:0,y,0]);
}
for(let n=15;n>0;n--){let b=document.createElement('button');b.textContent=String(n).padStart(2,'0');b.title='Floor '+n;b.onclick=()=>floor(n);$('#levels').append(b)}
$('#explore').onclick=()=>levelNo?show(0):floor(10);
$('#light').onclick=()=>{
 night=!night;document.body.classList.toggle('night',night);$('#light').textContent=night?'☀':'☾';
 canopy.color.set(night?0x324253:0xc7c9ac);ambient.intensity=night?.48:1.56;ambient.color.set(night?0x81afff:0xe1f1ff);sun.intensity=night?.36:2.45;sun.color.set(night?0xaccfff:0xffe4bb);
 glass.forEach((m,i)=>{m.emissive.set(night&&i>2?0xffae53:0);m.emissiveIntensity=i===4?.95:.43;m.envMapIntensity=night?.08:.68});lamp.emissiveIntensity=night?3:.5;water.emissive.set(night?0x007a94:0);scene.fog.color.set(night?0x13213b:0xffedce);dirty=true
};
$('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
$('#reset').onclick=()=>show(0);$('#spin').onclick=()=>{move=null;spin(!controls.autoRotate)};
function zoom(f){zoomGesture=f<1;move=null;cam.position.sub(controls.target).multiplyScalar(f).add(controls.target);controls.update();dirty=true}
$('#more').onclick=()=>zoom(.82);$('#less').onclick=()=>zoom(1.22);
controls.addEventListener('start',()=>{move=null;spin(false)});controls.addEventListener('change',()=>dirty=true);
const walk=tour(r,canvas,()=>{controls.enabled=true;fingers.clear();cam.position.set(unit?22:-22,4.6+(levelNo-1)*3.35+7.5,45);controls.target.set(0,cam.position.y-6,0);r.shadowMap.needsUpdate=true;dirty=true;floor(levelNo,unit)});
let down;
let flight=null,picked=null,zoomGesture=false;
function enter(n,u){
 if(flight||walk.active)return;
 levelNo=n;unit=u;move=null;spin(false);controls.enabled=false;down=null;
 const y=4.6+(n-1)*3.35+1.57,x=u?6.9:-6.9;
 highlight.visible=false;document.body.classList.add('entering');
 const angle=Math.atan2(cam.position.x,cam.position.z);
 flight={start:performance.now(),from:cam.position.clone(),look:controls.target.clone(),angle,x,y,ms:matchMedia('(prefers-reduced-motion: reduce)').matches?1:1550};
}
function approach(t){
 const {from,look,angle,x,y,start,ms}=flight;
 const q=Math.min(1,Math.max(0,(t-start)/ms)),k=q*q*(3-2*q);
 const a=Math.min(1,k*1.7),b=Math.max(0,(k-.588)/.412);
 const f=Math.hypot(from.x,from.z),rad=f+(24-f)*a;
 cam.position.set(Math.sin(angle*(1-a))*rad+x*a,from.y*(1-a)+y*a,Math.cos(angle*(1-a))*rad-17.82*b);
 const target=look.clone().lerp(new T.Vector3(x,y,4),a);
 cam.lookAt(target);cam.fov=(innerWidth<700?49:38)+b*23;cam.updateProjectionMatrix();r.render(scene,cam);
 if(q>=1){
  flight=null;loading.className='flat';loading.setAttribute('aria-hidden','false');
  statusLine.textContent='Preparing residence '+(100*levelNo+unit+1)+'…';loadedAt=performance.now();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   document.body.classList.remove('entering');resize();walk.start(levelNo,unit,night)
  }))
 }
}
const fingers=new Map();
function aimAt(x,y){
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);
 const h=ray.ray.intersectBox(new T.Box3(new T.Vector3(-12,4.6,-8),new T.Vector3(12,54.84,8)),new T.Vector3());
 if(h&&h.y<54.83)return [Math.floor((h.y-4.6)/3.35)+1,Number(h.x>0)];
 return null
}
canvas.addEventListener('wheel',e=>{if(!walk.active&&!flight&&e.deltaY<0){picked=aimAt(e.clientX,e.clientY)||picked;zoomGesture=true}},{capture:true,passive:true});
canvas.addEventListener('pointerdown',e=>{
 if(flight||walk.active)return;
 fingers.set(e.pointerId,[e.clientX,e.clientY]);down=fingers.size===1?[e.clientX,e.clientY]:null;
 if(fingers.size===2){
 const [a,b]=[...fingers.values()];picked=aimAt((a[0]+b[0])/2,(a[1]+b[1])/2);zoomGesture=true
 }
});
canvas.addEventListener('pointercancel',e=>{fingers.delete(e.pointerId);down=null});
canvas.addEventListener('pointerup',e=>{
 fingers.delete(e.pointerId);
 if(flight||walk.active||!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;
 const h=aimAt(e.clientX,e.clientY);if(h)floor(...h)
});
function autoEnter(){
 if(zoomGesture&&!move&&!flight&&!walk.active&&cam.position.distanceTo(controls.target)<30&&(levelNo||view===0)){
  zoomGesture=false;const [n,u]=levelNo?[levelNo,unit]:(picked||aimAt(innerWidth/2,innerHeight/2)||[8,0]);enter(n,u)
 }
}
window.onkeydown=e=>{if(e.key==='Escape'&&!flight)show(0)};
show(0,true);T.DefaultLoadingManager.onLoad=()=>{pending=false;dirty=true};
function frame(t){
 if(flight){approach(t);requestAnimationFrame(frame);return}
 if(walk.active){walk.draw(t);ready();requestAnimationFrame(frame);return}
 if(move){let k=Math.min(1,(t-move.start)/1050);k=k*k*(3-2*k);cam.position.lerpVectors(move.p,move.end,k);controls.target.lerpVectors(move.t,move.aim,k);if(k===1)move=null;dirty=true}
 if(!document.body.classList.contains("entering"))ready();controls.update();autoEnter();if(dirty){r.render(scene,cam);dirty=false}requestAnimationFrame(frame)
}requestAnimationFrame(frame);
