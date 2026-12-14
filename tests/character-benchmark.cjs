const fs=require('fs')
function make(path){
 const w={};new Function('window',fs.readFileSync(path+'/island-life3d.js','utf8'))(w);
 const game=fs.readFileSync(path+'/game.js','utf8');
 const {MeshBuilder,VertexStream,buildAvatar}=new Function(
 'const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),state={outfit:0};'+
 game.slice(game.indexOf('const colorCache='),game.indexOf('// Legacy tree location'))+
 game.slice(game.indexOf('function buildAvatar('),game.indexOf('function fishingSegment('))+
 'return {MeshBuilder,VertexStream,buildAvatar};')();
 const stream=new VertexStream();
 return (time)=>{
 let b=new MeshBuilder(true,stream);b.faceTime=time;b.actorLod=.68;b.detailFocus={x:0,z:3};b.characterDetail=true;
 buildAvatar(b,0,3,.39,0,false);buildAvatar(b,1.9,.9,.12,0,true);
 w.KomorebiIslandLife.drawDynamic(b,time,{lodFor:()=>.65});
 return b.toFloat().length/9;
 }
}
const roots=process.argv.slice(2);
if(roots.length!==2)throw Error('Expected previous and current checkout directories');
const f=roots.map(make),samples=[[],[]];
// Interleave builds to limit ordering bias, discarding 30 warm-up calls per build.
const counts=[];
for(let j=0;j<130;j++)for(const i of (j%2?[0,1]:[1,0])){
 const start=performance.now();
 counts[i]=f[i](j*33.3+2000);
 if(j>=30)samples[i].push(performance.now()-start);
}
samples.forEach((values,i)=>{
 values.sort((a,b)=>a-b);
 console.log({root:roots[i],vertices:counts[i],medianMs:(values[49]+values[50])/2,p95Ms:values[94]});
});
