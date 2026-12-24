const fs=require('fs');
const js=require('esbuild').buildSync({entryPoints:['tower.js'],bundle:true,minify:true,write:false,legalComments:'inline'}).outputFiles[0].text;
const assets={SKY:'sky',TREE_IMAGE:'tree',VEN_MAP:'veneer',MAR_MAP:'stone',FAB_MAP:'linen',ART_MAP:'art'};
assets.HDR_ROOM='RoomView0';
Object.assign(assets,{BAKED_THREE:'light3',BAKED_FOUR:'light4',RUG_DETAIL:'rug',OAK_DETAIL:'oak',LEAF_DETAIL:'leaf',LINEN_DETAIL:'percale'});
const replaceAssets=(input,embed)=>input.replace(new RegExp(Object.keys(assets).join('|'),'g'),key=>{
 const file=assets[key]+'.webp';
 return embed?'data:image/webp;base64,'+fs.readFileSync(file).toString('base64'):file;
});
const source=fs.readFileSync('layout.html','utf8');
const code=js.replaceAll('</script','<\\/script');
const cssAndPage=source.replace('<script>APP_CODE</script>','<script src="app.js" defer></script>');
fs.writeFileSync('index.html',replaceAssets(cssAndPage,false));
fs.writeFileSync('app.js',replaceAssets(js,false));
fs.writeFileSync('Aurelia.html',replaceAssets(source.replace('APP_CODE',()=>code),true));
