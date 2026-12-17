import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const game=src('game.js');
const w={};
for(const file of ['scene-optimization.js','night-lighting.js','island-life3d.js'])
 new Function('window',src(file))(w);
const scene=w.KomorebiSceneOptimization,lamps=w.KomorebiNightLights,life=w.KomorebiIslandLife;
const {MeshBuilder,buildAvatar,WALK_SCALE}=new Function(
 'const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),state={outfit:0};'+
 game.slice(game.indexOf('const colorCache='),game.indexOf('// Legacy tree location'))+
 game.slice(game.indexOf('function buildAvatar('),game.indexOf('function fishingSegment('))+
 'return {MeshBuilder,buildAvatar,WALK_SCALE};')();

test('portrait, blink and greeting remain finite with a rotated neck and a stable foot plane',()=>{
 for(const npc of [false,true])for(const t of [0,1760,2980,3270,6050]){
  const b=new MeshBuilder();
  b.detailFocus={x:0,z:0};b.faceTime=t;b.speaking=npc;b.speechAge=900;
  buildAvatar(b,0,0,.78,.02,npc);
  const data=b.toFloat();
  assert.equal(b.transform,null);
  assert.ok(data.every(Number.isFinite));
  assert.ok(data.length/9<30000);
  let low=Infinity,high=-Infinity;
  for(let i=0;i<data.length;i+=9){
   low=Math.min(low,data[i+1]);high=Math.max(high,data[i+1]);
   assert.ok(Math.abs(Math.hypot(data[i+3],data[i+4],data[i+5])-1)<.001);
  }
  assert.ok(low>=-.01&&low<.05&&high>2.35&&high<2.8);
 }
});

test('resident turns and steps are visual only, with quiet feet at stops',()=>{
 for(const a of life.residents.filter(a=>a.kind==='person')){
  let stopped=0,moving=0;
  for(let ms=0;ms<40000;ms+=97){
   const extra={},pose=life.pose(a,ms,extra);
   assert.deepEqual(pose,life.pose(a,ms));
   assert.ok([extra.stride,extra.lift,extra.idle,extra.yaw].every(Number.isFinite));
   if(pose.walking){moving++;assert.equal(extra.idle,0)}
   else{stopped++;assert.equal(Math.abs(extra.stride)+Math.abs(extra.lift),0)}
  }
  assert.ok(stopped&&moving);
 }
});

test('portrait sight line skips the foreground pole, never a pole behind the player',()=>{
 const eye=[4.9,3,4.46];
 assert.ok(scene.blocksFace(eye,0,3,1.38,3.35,2.54,.19));
 assert.ok(!scene.blocksFace(eye,0,3,-1,2.7,2.54,.19));
 assert.ok(!scene.blocksFace(eye,0,3,1.38,3.35,.4,.19));
 const b=new MeshBuilder(),chunks=lamps.drawFixtures(b);
 assert.equal(chunks.length,lamps.homeLamps.length);
 const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 const view=scene.createView(identity,Math.PI/2,1,800);
 const pole={...chunks[1],x:0,y:0,z:-3};
 assert.equal(scene.visibleRanges([pole],view).length,1);
 view.hiddenLamps=[false,true];
 assert.equal(scene.visibleRanges([pole],view).length,0);
 const calls=[];
 lamps.drawVisible({TRIANGLES:4,drawArrays:(mode,start,n)=>calls.push([start,n])},150,
  [{first:12,count:12},{first:24,count:12},{first:36,count:12}],[false,true,true]);
 assert.deepEqual(calls,[[0,24],[48,102]]);
});

test('reusing sphere slots preserves the prior mesh and matches the neck pivot on the next one',()=>{
 const b=new MeshBuilder(true);
 b.smoothSphere(0,1,0,.3,.2,.4,'#123456',4,8);
 const first=b.toFloat().slice(),slot=b.sphereSlots[0];
 b.setTransform(1,.2,-1,.63);b.tiltHead(-.32,1.4);
 b.smoothSphere(0,1.8,.2,.5,.45,.4,'#abcdef',8,16,.31,-.4);
 const data=b.toFloat();
 assert.equal(b.sphereSlots[0],slot);
 assert.deepEqual(data.slice(0,first.length),first);
 const x=.45*Math.sin(-.4),y=-.45*Math.cos(-.4);
 const south=b.point([x*Math.cos(.31),1.8+y,.2-x*Math.sin(.31)]);
 for(let k=0;k<3;k++)assert.ok(Math.abs(data[first.length+k]-south[k])<1e-6);
});

test('turning around in front of a doorway hides the obstructing house and all three halo quads',()=>{
 const houses=new Function(game.slice(game.indexOf('const villageHouses='),game.indexOf('function buildHouse('))+'return villageHouses')();
 const sources=lamps.sources();
 for(const [i,house] of houses.entries()){
  const {x}=house;
  assert.equal(scene.blocksBuilding([x,5.5,-12.4],x,-2.4,house),true);
  assert.equal(scene.blocksBuilding([x,5.5,7.6],x,-2.4,house),false);
  assert.equal(sources.filter(s=>s.group===lamps.homeLamps.length+i).length,3);
 }
});

test('outdoor scale preserves the raised foot plane, face details and normals',()=>{
 const origin=[4,.83,-3];
 function model(scale){
  const b=new MeshBuilder(true);
  b.detailFocus={x:4,z:-3};b.faceTime=1500;
  buildAvatar(b,4,-3,.68,.012,false,origin[1],scale);
  return b.toFloat();
 }
 const room=model(),walk=model(WALK_SCALE);
 assert.equal(room.length,walk.length);
 let bottom=Infinity,top=-Infinity;
 for(let i=0;i<walk.length;i+=9){
  const y=walk[i+1]-origin[1];
  bottom=Math.min(bottom,y);top=Math.max(top,y);
  for(let k=0;k<3;k++){
   const expected=(room[i+k]-origin[k])*WALK_SCALE+origin[k];
   assert.ok(Math.abs(walk[i+k]-expected)<1e-6);
   assert.equal(walk[i+3+k],room[i+3+k]);
  }
 }
 assert.ok(Math.abs(bottom)<.035);
 assert.ok(top>1.68&&top<1.80);
});
