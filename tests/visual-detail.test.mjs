import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const mesh=game.slice(game.indexOf('const colorCache='),game.indexOf('// Legacy tree location'));
const avatar=game.slice(game.indexOf('function buildAvatar('),game.indexOf('function fishingSegment'));
const api=new Function('const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));const state={outfit:0};'+mesh+'\n'+avatar+'\nreturn {MeshBuilder,buildAvatar};')();
const modules={};
for(const file of ['moko3d.js','island-life3d.js'])new Function('window',readFileSync(new URL('../'+file,import.meta.url),'utf8'))(modules);
test('rounded character surfaces have finite unit normals, even when rotated',()=>{
 const b=new api.MeshBuilder(true);b.setTransform(4,1,-3,.67);b.sphere(0,.3,0,.6,.45,.7,'#bad8c5',12,18);
 const data=b.toFloat();assert.ok(data.length>0);assert.ok(data.every(Number.isFinite));
 for(let i=0;i<data.length;i+=9)assert.ok(Math.abs(Math.hypot(data[i+3],data[i+4],data[i+5])-1)<1e-5);
});
test('architectural detail adds bounded static geometry and leaves classic roofs available',()=>{
 const draw=(detail)=>{const b=new api.MeshBuilder();b.architectureDetail=detail;b.roof(0,2,0,4,3,1.6,'#e58c80');b.facadeDetails(0,0,4,3,1,1.2,1.7,.65);return b.toFloat()};
 const original=draw(false),enhanced=draw(true);
 assert.ok(enhanced.length>original.length);assert.ok(enhanced.length<20000);assert.ok(enhanced.every(Number.isFinite));
});
test('rounded island residents and close-up detail stay within the mesh budget',()=>{
 function build(enhanced,near){
  const b=new api.MeshBuilder();if(near)b.detailFocus={x:0,z:3};
  api.buildAvatar(b,0,3,0,0,false);api.buildAvatar(b,1.9,.9,0,0,true);
  b.smoothLighting=enhanced;b.characterDetail=enhanced;
  modules.KomorebiMoko.draw(b,modules.KomorebiMoko.poseAt(5000),null,5000);
  modules.KomorebiIslandLife.drawDynamic(b,5000);
  const data=b.toFloat();assert.ok(data.every(Number.isFinite));return data.length/9;
 }
 const classic=build(false,false),overview=build(true,false),close=build(true,true);
 assert.ok(overview<classic);assert.ok(close>overview);assert.ok(close<=classic*1.08);
});
