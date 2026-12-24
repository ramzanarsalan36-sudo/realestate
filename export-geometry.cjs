const fs=require('fs'),esbuilt=require('esbuild');
const source=fs.readFileSync('interior.js','utf8').split('// A low-resolution planar')[0];
const code=source+`
return world;
}
import fs from 'node:fs';
for(let n of [3,4]){
 const world=construct(n),floatData=new Float32Array(1000000);
 let i=0;
 const fd=fs.openSync('room'+n+'.bin','w');
 function flush(){fs.writeSync(fd,Buffer.from(floatData.buffer,0,i*4));i=0}
 for(const o of world.children){
 if(o.material.transparent)continue;
 const {index,attributes:{position:p}}=o.geometry;
 const mat=new T.Matrix4(),pt=new T.Vector3();
 for(let j=0;j<o.count;j++){
 o.getMatrixAt(j,mat);
 for(let k=0;k<(index?.count??p.count);k++){
 pt.fromBufferAttribute(p,index?index.getX(k):k).applyMatrix4(mat);
 floatData[i++]=pt.x;floatData[i++]=pt.y;floatData[i++]=pt.z;
 if(k%3===2){floatData[i++]=o.material===led?2:1;if(i===floatData.length)flush()}
 }
 }
 }
 flush();fs.closeSync(fd)
}`;
const bundled=esbuilt.buildSync({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text;
global.document={createElementNS:()=>({addEventListener(){}}),createElement:()=>({getContext:()=>({fillRect(){},createRadialGradient:()=>({addColorStop(){}})})})};
new Function('require',bundled)(require);
