const fs=require('fs'),esbuilt=require('esbuild');
const js=fs.readFileSync('interior.js','utf8');
const source=js.split('// A low-resolution planar')[0];
const pathCode=js.slice(js.indexOf('function clearSegment'),js.indexOf(' let steps='))+js.slice(js.indexOf('const hit='),js.indexOf("canvas.addEventListener('pointerup'"));
const code=source+`
return {blocks,spots};
}
import assert from 'node:assert/strict';
for(let n of [3,4]){
 const home=construct(n);
 ${pathCode}
 let count=0;
 assert.equal(home.spots.length,n+2);
 for(const a of home.spots)for(const b of home.spots){
 if(a===b)continue;
 const start=new T.Vector3(a[1],1.44,a[2]),end=new T.Vector3(b[1],1.44,b[2]);
 const path=route(start,end);
 assert(path.length,a[0]+' to '+b[0]);
 let prev=start;
 for(const step of path){assert(clearSegment(prev,step));prev=step}
 assert(prev.distanceTo(end)<.001);
 count++
 }
 console.log(n+' BHK · '+count+' routes checked')
}`;
const bundled=esbuilt.buildSync({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text;
global.document={createElementNS:()=>({addEventListener(){}}),createElement:()=>({getContext:()=>({fillRect(){},createRadialGradient:()=>({addColorStop(){}})})})};
new Function('require',bundled)(require);
