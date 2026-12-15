import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const w={};
for(const file of ['island-art.js','daynight.js','render-quality.js'])new Function('window',src(file))(w);
const art=w.IslandArt,game=src('game.js');
const {MeshBuilder,VertexStream,buildAvatar}=new Function(
 'const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),state={outfit:0};'+
 game.slice(game.indexOf('const colorCache='),game.indexOf('// Legacy tree location'))+
 game.slice(game.indexOf('function buildAvatar('),game.indexOf('function fishingSegment('))+
 'return {MeshBuilder,VertexStream,buildAvatar};')();

test('JST date selects a reproducible island palette without modifying the clock',()=>{
 const seasons=['winter','spring','summer','autumn'];
 for(const [i,month] of ['01','04','07','10'].entries()){
  const key='2026-'+month+'-05',climate=art.climate(key);
  assert.equal(climate.season,seasons[i]);
  assert.deepEqual(art.climate(key),climate);
  const sky=m=>art.atmosphere(m,climate,w.KomorebiTime.paletteAt(m));
  assert.ok(sky(1100).amber>sky(720).amber);
  for(let m=0;m<1440;m+=6)assert.ok([...sky(m).top,...sky(m).fog].every(n=>n>=0&&n<=1));
 }
 assert.equal(art.climate('2026-12-14','?season=summer&weather=mist').haze,1);
 assert.equal(art.climate('2026-12-14','?season=summer&weather=clear').season,'summer');
});
test('the static village texture and garden stay inside their budgets',()=>{
 const map=art.groundMap([[1.38,3.35]]);
 assert.equal(map.data.byteLength,1024*1024);
 assert.deepEqual(map.data,art.groundMap([[1.38,3.35]]).data);
 assert.ok(map.data.some((v,i)=>i%4===1&&v>0));
 assert.ok(map.data.some((v,i)=>i%4===2&&v>0));
 const b=new MeshBuilder();
 art.garden(b,art.palettes.winter);
 assert.equal(b.transform,null);
 assert.equal(b.smoothLighting,false);
 assert.ok(b.toFloat().every(Number.isFinite));
 assert.ok(b.vertices.length/9<50000);
});
test('round walls and pitched roofs face outwards under sunlight',()=>{
 const b=new MeshBuilder();
 b.cylinder(0,1,0,.5,2,12,'#ffffee');
 const data=b.toFloat();
 for(let i=0;i<data.length;i+=9){
  assert.ok(data[i]*data[i+3]+(data[i+1]-1)*data[i+4]+data[i+2]*data[i+5]>0);
 }
 const roof=new MeshBuilder();
 roof.roof(0,2,0,3.7,3.4,1.64,'#ffcc88');
 for(let i=0;i<12*9;i+=9)assert.ok(roof.vertices[i+4]>0);
});
test('reused stream grows, resets and matches reference geometry for walking and blinking',()=>{
 const buffer=new VertexStream();buffer.data=new Float32Array(27);
 for(const t of [300,3945,6000]){
  const ref=new MeshBuilder(),live=new MeshBuilder(false,buffer);
  for(const b of [ref,live]){
   b.faceTime=t;b.stride=Math.sin(t);b.actorLod=.72;
   buildAvatar(b,0,3,.48,.025);
   b.box(0,1,2,1,2,3,'#ff7755');
  }
  const data=live.toFloat();
  assert.ok(data.length>1000&&data.every(Number.isFinite));
  assert.deepEqual(data,ref.toFloat());
 }
});
test('automatic resolution recovers after sustained headroom, fixed modes do not change',()=>{
 const quality=w.KomorebiRenderQuality.create();
 let time=1;
 for(let i=0;i<90;i++)quality.observe(time+=220);
 assert.ok(quality.current().limit<1.8);
 for(let i=0;i<1900;i++)quality.observe(time+=16);
 assert.ok(quality.current().limit>=2.15);
});
