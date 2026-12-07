import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const input=game.slice(game.indexOf('const input={'),game.indexOf("let panelType="));
const walking=game.slice(game.indexOf('function canPlayerWalk('),game.indexOf('function recoverPlayerToPlaza('));
function controls(){
 return new Function('const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));'+input+'\nreturn {input,pressWalkDirection,takeWalkIntent,clearWalkInput,walkingDelta};')();
}
function walker(state,obstacles){
 return new Function('state','obstacles',`const indoor={room:null},SEA={isCommercial:()=>false},EXPANSION={canWalk:()=>true},REDEVELOPMENT={within:()=>false},PLAYER_RADIUS=.68;const dist=(x,z,a,b)=>Math.hypot(x-a,z-b);const walkingObstacles=()=>obstacles;`+walking+'\nreturn {movePlayer,canPlayerWalk,findSafeWalkPoint,mobileOverlapCost};')(state,obstacles);
}
test('quick tap released before a slow frame still moves in the requested direction',()=>{
 const c=controls();c.pressWalkDirection('up');c.input.up=false;
 const a=c.takeWalkIntent();assert.deepEqual(a,{sx:0,sy:-1,first:true});assert.ok(c.walkingDelta(0,true)>=.06);
 assert.deepEqual(c.takeWalkIntent(),{sx:0,sy:0,first:false});
 c.pressWalkDirection('left');c.clearWalkInput();assert.equal(c.takeWalkIntent().sx,0);
});
test('held direction maintains walking speed at low frame rates without a large jump',()=>{
 const c=controls();c.pressWalkDirection('right');c.takeWalkIntent();const a=c.takeWalkIntent();
 assert.equal(a.sx,1);assert.equal(a.first,false);assert.equal(c.walkingDelta(.20,false),.20);assert.equal(c.walkingDelta(3,false),.28);
});
test('an overlapping roaming NPC does not trap the avatar or repeatedly teleport it',()=>{
 const s={x:.5,z:0},obs={circles:[{x:1,z:0,r:.67,mobile:true}],boxes:[]},w=walker(s,obs);
 assert.equal(w.movePlayer(0,0,0),false);assert.equal(s.x,.5);
 assert.equal(w.movePlayer(-1.5,0,0),true);assert.ok(s.x<-.35);assert.ok(w.canPlayerWalk(s.x,s.z,obs));
});
test('walking cannot tunnel through a static obstacle or enter a pond',()=>{
 const s={x:-3,z:0},obs={circles:[{x:0,z:0,r:.65}],boxes:[]},w=walker(s,obs);
 w.movePlayer(6,0,0);assert.ok(s.x<=-1.33);assert.ok(w.canPlayerWalk(s.x,s.z,obs));
 s.x=-7;s.z=2;w.movePlayer(0,8,0);assert.ok(s.z<=3.45);
});
test('old saved position inside pond recovers to safe land and plaza search works',()=>{
 const s={x:-7,z:6},obs={circles:[],boxes:[]},w=walker(s,obs);
 assert.equal(w.movePlayer(0,0,0),true);assert.ok(w.canPlayerWalk(s.x,s.z,obs));
 const p=w.findSafeWalkPoint({x:0,z:3},(x,z)=>w.canPlayerWalk(x,z,obs));assert.deepEqual(p,{x:0,z:3});
});
