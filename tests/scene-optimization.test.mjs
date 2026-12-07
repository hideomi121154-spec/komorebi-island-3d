import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const file=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const w={};for(const name of ['scene-optimization.js','island-life3d.js','moko3d.js','render-quality.js'])new Function('window',file(name))(w);
const O=w.KomorebiSceneOptimization;
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
test('camera frustum keeps partly visible objects and removes wholly off-screen objects',()=>{
 const view=O.createView(identity,Math.PI/2,1,800);
 assert.ok(O.projectSphere(view,0,0,-5,1).visible);
 assert.ok(O.projectSphere(view,5.5,0,-5,1).visible);
 assert.equal(O.projectSphere(view,10,0,-5,1).visible,false);
 assert.equal(O.projectSphere(view,0,0,5,1).visible,false);
 assert.equal(O.actorDetail(view,0,-5,2.5,true),1);
 assert.equal(O.actorDetail(view,0,-90,2.5),.5);
});
test('static batching preserves every triangle and the terrain prefix while skipping off-camera chunks',()=>{
 const tri=(x,z,id)=>[x,0,z,0,1,0,id,0,0,x+.1,0,z,0,1,0,id,0,0,x,0,z+.1,0,1,0,id,0,0];
 const prefix=tri(0,0,9),data=new Float32Array([...prefix,...tri(70,-5,1),...tri(0,-5,2),...tri(-70,-5,3)]);
 const batch=O.partition(data,3,18);
 assert.deepEqual([...batch.data.slice(0,27)],[...new Float32Array(prefix)]);
 assert.equal(batch.data.length,data.length);assert.equal(batch.chunks.reduce((s,c)=>s+c.count,0),9);
 const ids=[];for(let i=27;i<batch.data.length;i+=27)ids.push(batch.data[i+6]);assert.deepEqual(ids.sort(),[1,2,3]);
 const view=O.createView(identity,Math.PI/2,1,800),ranges=O.visibleRanges(batch.chunks,view);
 assert.equal(ranges.reduce((s,c)=>s+c.count,0),3);assert.equal(batch.data[ranges[0].first*9+6],2);
});
test('real resident meshes use fewer vertices in portrait overview without changing their routes',()=>{
 const game=file('game.js'),mesh=game.slice(game.indexOf('const colorCache='),game.indexOf('// Legacy tree location'));
 const look=game.split('\n').find(l=>l.startsWith('function lookAt('));
 const api=new Function('const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));'+mesh+'\n'+look+'\nreturn {MeshBuilder,lookAt};')();
 const view=O.createView(api.lookAt([-18,32,40],[1,0,-1.8],[0,1,0]),54*Math.PI/180,.46,844);
 const life=w.KomorebiIslandLife,poses=life.residents.map(a=>life.pose(a,5000));
 const normal=new api.MeshBuilder(true),optimized=new api.MeshBuilder(true);
 life.drawDynamic(normal,5000);life.drawDynamic(optimized,5000,{lodFor:(x,z,h)=>O.actorDetail(view,x,z,h)});
 assert.ok(optimized.vertices.length<normal.vertices.length*.8);assert.ok(optimized.toFloat().every(Number.isFinite));
 assert.deepEqual(life.residents.map(a=>life.pose(a,5000)),poses);
});
test('sustained slow rendering reduces auto pixel budget while fixed high mode and isolated stalls stay stable',()=>{
 const Q=w.KomorebiRenderQuality,auto=Q.create({mode:'auto'}),high=Q.create({mode:'high'}),single=Q.create({mode:'auto'});
 for(let t=100;t<4000;t+=220){auto.observe(t);high.observe(t);}
 assert.ok(auto.current().limit<3);assert.equal(high.current().limit,3);
 single.observe(100);single.observe(350);single.observe(366);assert.equal(single.current().limit,3);
});
