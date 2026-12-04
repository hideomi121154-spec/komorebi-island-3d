import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../battle3d.js',import.meta.url),'utf8');
function battle(){const context={window:{}};runInNewContext(source,context);return context.window.KomorebiBattle;}
function mockMesh(){
 const mesh={draws:0,invalid:0};
 for(const name of ['sphere','box','cylinder','quad','tri','ellipseDisc']){
  mesh[name]=(...args)=>{mesh.draws++;for(const a of args)for(const n of Array.isArray(a)?a:[a])
   if(typeof n==='number'&&!Number.isFinite(n))mesh.invalid++};
 }
 return mesh;
}
test('original island battle is accessible and resets to new opponent each time',()=>{
 const b=battle(),s=b.create(),s2=b.create();
 assert.ok(b.marker.x<10&&b.marker.z<15);
 assert.equal(s.team.length,2);
 assert.equal(s.team[0].name,'ピリモ');
 assert.equal(s.foe.name,'ハルリザ');
 assert.equal(s.foe.hp,s.foe.maxHp);
 assert.equal(s.phase,'command');
 assert.equal(s.turn,0);
 assert.equal(b.moves.length,4);
 s.team[0].hp=1;
 assert.equal(s2.team[0].hp,s2.team[0].maxHp);
});
test('spark move is effective against leaf, enemy retaliates, and battle can be won',()=>{
 const b=battle(),s=b.create();
 const before=s.foe.hp;
 assert.equal(b.move(s,'thunder',()=>.5),true);
 assert.ok(s.foe.hp<=before-20,'electric attack should be stronger on leaf target');
 assert.ok(s.team[0].hp<s.team[0].maxHp);
 assert.match(s.log,/効果ばつぐん/);
 b.move(s,'thunder',()=>.5);
 b.move(s,'thunder',()=>.5);
 assert.equal(s.phase,'end');
 assert.equal(s.result,'win');
 assert.equal(s.foe.hp,0);
 assert.equal(b.move(s,'thunder',()=>.5),false,'completed battle cannot get extra turns');
});
test('switching friends and item healing both take one turn',()=>{
 const b=battle(),s=b.create();
 assert.equal(b.switchFriend(s),true);
 assert.equal(s.activeIndex,1);
 assert.equal(s.turn,1);
 const hero=s.team[1];hero.hp=16;
 assert.equal(b.item(s),true);
 assert.equal(s.kit,0);
 assert.ok(hero.hp>=16);
 assert.equal(s.turn,2);
 assert.equal(b.item(s),false,'one medicine only');
});
test('rest and retreat do not award victory and no move can happen afterward',()=>{
 const b=battle(),s=b.create();
 s.team[0].hp=16;
 assert.equal(b.move(s,'rest',()=>.5),true);
 assert.ok(s.team[0].hp>16);
 assert.equal(b.flee(s),true);
 assert.equal(s.result,'flee');
 assert.equal(s.phase,'end');
 assert.equal(b.switchFriend(s),false);
});
test('all experimental 3D battle geometry is finite and both cameras exist',()=>{
 const b=battle(),g=mockMesh(),d=mockMesh();
 b.drawStatic(g);
 b.drawDynamic(d,2500,b.create());
 assert.ok(g.draws>25);
 assert.ok(d.draws>20);
 assert.equal(g.invalid+d.invalid,0);
 const p=b.camera();
 assert.equal(p.eye.length,3);
 assert.equal(p.center.length,3);
 assert.ok(p.fov>=40&&p.fov<=65);
});
test('mobile page loads battle script before main game and provides working controls',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const i=html.indexOf('src="battle3d.js');
 const j=html.indexOf('src="game.js');
 assert.ok(i>0&&j>i);
 for(const id of ['battleBtn','battleHud','battleAttackBtn','battleFriendBtn','battleItemBtn','battleRunBtn',
   'battleMoves','battleMessage','battlePlayerHP','battleFoeHP','battleEndBtn']){
  assert.match(html,new RegExp('id="'+id+'"'));
 }
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
 assert.match(game,/BATTLE.drawDynamic/);
 assert.match(game,/function startIslandBattle/);
 assert.match(game,/function finishIslandBattle/);
 assert.match(game,/battleWins/);
});


test('every cinematic phase continues to draw BOTH creatures with finite 3D geometry',()=>{
 const b=battle(),s=b.create();
 s.cinematic={id:'thunder',at:0,duration:3400};
 const samples=[100,740,1290,1850,2600,3150,3400];
 for(const time of samples){
  const g=mockMesh();
  b.drawDynamic(g,time,s);
  assert.ok(g.draws>35,'missing actors during spell phase at '+time+'ms');
  assert.equal(g.invalid,0,'invalid geometry during spell phase at '+time+'ms');
  const cam=b.camera(s,time);
  for(const v of [...cam.eye,...cam.center])assert.ok(Number.isFinite(v));
 }
});

test('forest arena is independent of the island and camera moves during attacks',()=>{
 const b=battle(),scene=mockMesh(),s=b.create();
 b.drawBattleScene(scene);
 assert.ok(scene.draws>100);
 assert.equal(scene.invalid,0);
 const idle=b.camera(s,0);
 s.cinematic={id:'quick',at:0,duration:3400,reply:true,heroId:'pirimo'};
 const attacking=b.camera(s,1000),reply=b.camera(s,2600);
 assert.notDeepEqual(attacking.eye,idle.eye);
 assert.notDeepEqual(reply.eye,attacking.eye);
});
test('a winning attack does not show a counterattack',()=>{
 const b=battle(),s=b.create();
 s.foe.hp=1;
 b.move(s,'thunder',()=>.5);
 s.cinematic={id:'thunder',at:0,duration:3400,reply:false,heroId:'pirimo'};
 const late=b.camera(s,2800);
 const idle=b.camera(s,3400);
 assert.deepEqual(late.eye,idle.eye);
});

test('physical and ranged attacks have different trajectories and camera compositions',()=>{
 const b=battle(),at=(id,replyKind,t)=>{
  const s=b.create();s.cinematic={id,at:0,duration:3400,reply:true,replyKind};
  return {pose:b.fightFrame(s,t*3400),camera:b.camera(s,t*3400)};
 };
 const distance=(a,d)=>Math.hypot(a[0]-d[0],a[1]-d[1]);
 const start=at('quick','tackle',0).pose;
 const quick=at('quick','tackle',.38),spark=at('thunder','leaf',.38),orb=at('burst','leaf',.38);
 assert.ok(distance(quick.pose.hero,start.hero)>3);
 assert.ok(distance(spark.pose.hero,start.hero)<.4);
 assert.ok(distance(orb.pose.hero,start.hero)<.6);
 assert.notDeepEqual(quick.camera.eye,spark.camera.eye);
 assert.notDeepEqual(spark.camera.eye,orb.camera.eye);
 assert.ok(distance(at('quick','tackle',.79).pose.foe,start.foe)>3);
 assert.ok(distance(at('quick','leaf',.79).pose.foe,start.foe)<.4);
});
test('each skill and both counter types have finite geometry throughout their motion',()=>{
 const b=battle();
 for(const id of ['quick','thunder','burst','rest','friend','item']){
  for(const replyKind of ['leaf','tackle']){
   const s=b.create();s.cinematic={id,replyKind,reply:true,at:0,duration:3400};
   for(let t=0;t<=3400;t+=100){
    const g=mockMesh();b.drawDynamic(g,t,s);assert.equal(g.invalid,0,id+' '+replyKind+' '+t);
   }
  }
 }
});

test('result camera, celebratory pose and collapsed actors persist until leaving battle',()=>{
 const b=battle();
 for(const kind of ['win','lose']){
  const s=b.create();s.result=kind;s.phase='end';
  s.resultScene={kind,at:3400,duration:1800,reduce:false};
  assert.equal(b.resultPose(s,3399),null);
  assert.ok(b.resultPose(s,3700).bounce>0);
  assert.equal(b.resultPose(s,5200).done,true);
  assert.equal(b.resultPose(s,8000).done,true);
  assert.notDeepEqual(b.camera(s,3400).eye,b.camera(s,5200).eye);
  for(const time of [3400,3600,3900,4400,5200,8000]){
   const g=mockMesh();b.drawDynamic(g,time,s);assert.equal(g.invalid,0);assert.ok(g.draws>35);
  }
  s.resultScene.reduce=true;
  assert.equal(b.resultPose(s,3700).bounce,0);
 }
});

test('battle ellipsoid normals are unit length and outward even after rotation',()=>{
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
 const a=game.indexOf('const colorCache='),end=game.indexOf('// Legacy tree location',a);
 const context={clamp:(v,a,b)=>Math.min(b,Math.max(a,v))};
 runInNewContext(game.slice(a,end)+';globalThis.Mesh=MeshBuilder;',context);
 const mesh=new context.Mesh(true);
 mesh.smoothSphere(2,1,-3,.8,.55,1.4,'#b4aa88',10,14,.65);
 assert.ok(mesh.vertices.length>1000);
 for(let i=0;i<mesh.vertices.length;i+=9){
  const [x,y,z,nx,ny,nz]=mesh.vertices.slice(i,i+6);
  assert.ok(Math.abs(Math.hypot(nx,ny,nz)-1)<1e-8);
  assert.ok((x-2)*nx+(y-1)*ny+(z+3)*nz>0);
 }
 // Non-battle rendering keeps the original geometry mode.
 const ordinary=new context.Mesh();
 assert.equal(ordinary.smoothLighting,false);
});
test('forest arena has a deterministic dense finite mesh and no island-wide lighting change',()=>{
 const b=battle(),g=mockMesh(),h=mockMesh();b.drawBattleScene(g);b.drawBattleScene(h);
 assert.ok(g.draws>1000);assert.equal(g.draws,h.draws);assert.equal(g.invalid,0);
 const game=readFileSync(new URL('../game.js',import.meta.url),'utf8');
 assert.match(game,/uniform1f\(uBattleLook,battleSession\?\.active\?1:0\)/);
});
