// Smooth the light field in 3D, never crossing a slice boundary or filling solid voxels.
const fs=require('fs');
const width=224,depth=240,row=width*8,plane=depth*row;
function idx(x,y,z){return 3*(x+width*(y%8)+row*z+plane*Math.floor(y/8))}
for(const n of [3,4]){
 const src=fs.readFileSync('light'+n+'.rgb');let a=Buffer.from(src),b=Buffer.from(src);
 for(let pass=0;pass<6;pass++){
 for(let y=0;y<56;y++)for(let z=0;z<depth;z++)for(let x=0;x<width;x++){
 const k=idx(x,y,z);if(!src[k])continue;
 const axis=pass%3;
 const l=axis===0?idx(Math.max(0,x-1),y,z):axis===1?idx(x,Math.max(0,y-1),z):idx(x,y,Math.max(0,z-1));
 const h=axis===0?idx(Math.min(width-1,x+1),y,z):axis===1?idx(x,Math.min(55,y+1),z):idx(x,y,Math.min(depth-1,z+1));
 for(let j=0;j<3;j++){
 let v=2*a[k+j]+a[(src[l]?l:k)+j]+a[(src[h]?h:k)+j];
 b[k+j]=Math.min(255,Math.round(v/4));
 }}
 [a,b]=[b,a]
 }
 for(let k=0;k<a.length;k++)a[k]=Math.min(255,Math.round(a[k]/4)*4);
 fs.writeFileSync('smooth'+n+'.rgb',a)
}
