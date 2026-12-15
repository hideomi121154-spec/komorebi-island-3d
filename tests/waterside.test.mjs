import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const src=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const w={KomorebiExpansion:{places:[]}};
for(const name of ['scene-optimization','natural-scenery','waterside','island-art','kart3d'])
 new Function('window',src(name+'.js'))(w);
const O=w.KomorebiSceneOptimization,N=w.KomorebiNature,W=w.IslandWater,K=w.KomorebiKart;
const game=src('game.js');
const {MeshBuilder,buildAvatar}=new Function(
 'const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),state={outfit:0};'+
 game.slice(game.indexOf('const colorCache='),game.indexOf('// Legacy tree location'))+
 game.slice(game.indexOf('function buildAvatar('),game.indexOf('function fishingSegment('))+
 'return {MeshBuilder,buildAvatar};')();

test('the South Light clears the expanded sand bank and racing line',()=>{
 const {x,z}=W.light;
 const shore=N.homeShore({x:-7,z:-1},[35.15,29.15]);
 const b=new MeshBuilder();W.lighthouse(b);
 const data=b.toFloat();
 let radius=0;
 for(let i=0;i<data.length;i+=9)radius=Math.max(radius,Math.hypot(data[i]-x,data[i+2]-z));
 assert.ok(K.roadNearest(x,z).offset>radius+K.WIDTH+.91);
 for(let k=0;k<720;k++){
  const [px,pz]=N.coastPoint(shore,k*Math.PI/360,0);
  assert.ok(Math.hypot(px-x,pz-z)>radius);
 }
 W.landscape(b,shore,N.coastPoint);W.cascade(b);W.bridge(b);
 assert.equal(b.transform,null);
 assert.ok(b.toFloat().every(Number.isFinite));
 assert.ok(b.vertices.length/9<24000);
});
test('fish disappear for the float, motion respects culling and the vertex budget',()=>{
 const mesh=(time,visible,fishing)=>{
  const b=new MeshBuilder();W.motion(b,time,visible,fishing);
  assert.equal(b.transform,null);
  return b.toFloat();
 };
 const pond=x=>x===-7;
 assert.equal(mesh(1,()=>false,false).length,0);
 assert.equal(mesh(1,pond,true).length,0);
 assert.ok(mesh(1,pond,false).length>0);
 assert.notDeepEqual(mesh(1,pond,false),mesh(2,pond,false));
 for(const t of [0,2,15,1e6]){
  const data=mesh(t,()=>true,false);
  assert.ok(data.every(Number.isFinite));
  assert.ok(data.length/9<2200);
 }
});
test('walking on the bridge lifts every vertex equally including the shoes',()=>{
 const mesh=floor=>{
  const b=new MeshBuilder();buildAvatar(b,12.45,7,.6,.018,false,floor);return b.toFloat();
 };
 const lift=W.deckHeight(12.45,7),ground=mesh(0),raised=mesh(lift);
 assert.ok(lift>.25);
 assert.equal(W.deckHeight(10.5,7),0);
 assert.equal(W.deckHeight(12.45,6),0);
 for(let i=1;i<ground.length;i+=9)assert.ok(Math.abs(raised[i]-ground[i]-lift)<.00001);
});
test('hillside wall occlusion includes a camera inside the building, with clear views retained',()=>{
 const c={x:-18,z:9.3,building:[3.2,9.2,2.55]};
 assert.ok(O.blocksBuilding([-18.4,5,9.2],-19,23,c));
 assert.ok(O.blocksBuilding([-19,6,3],-19,23,c));
 assert.ok(!O.blocksBuilding([-18,20,4],-18,23,c));
 assert.ok(!O.blocksBuilding([-18,6,28],-18,23,c));
 assert.ok(!O.blocksBuilding([-11,6,8],-11,23,c));
});
test('cached tree ranges, houses and race course may be hidden independently',()=>{
 const b=new MeshBuilder(),art=w.IslandArt,trees=art.trees(b,art.palettes.summer);
 assert.equal(trees.length,art.groves.length);
 assert.equal(trees.reduce((sum,c)=>sum+c.count,0),b.vertices.length/9);
 assert.equal(b.transform,null);
 assert.equal(b.smoothLighting,false);
 const view=O.createView([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],Math.PI/2,1,800);
 const chunks=[{}, {course:true}, {building:[2,3,2]}, {tree:1.4}, {}].map((props,i)=>
  ({x:0,z:-10,y:0,radius:1,first:i*3,count:3,...props}));
 assert.deepEqual(O.visibleRanges(chunks,view),[{first:0,count:15}]);
 view.hideCourse=true;view.blocksBuilding=view.blocksTree=()=>true;
 assert.deepEqual(O.visibleRanges(chunks,view),[{first:0,count:3},{first:12,count:3}]);
 view.hideCourse=false;
 assert.deepEqual(O.visibleRanges(chunks,view),[{first:0,count:6},{first:12,count:3}]);
});
