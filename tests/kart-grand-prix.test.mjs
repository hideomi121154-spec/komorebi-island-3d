import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=fs.readFileSync(new URL('../kart3d.js',import.meta.url),'utf8');
function boot(){
 const elements=new Map();
 const getElementById=id=>{
  if(!elements.has(id))elements.set(id,{hidden:true,textContent:'',disabled:false,classList:{add(){},remove(){}},addEventListener(){}});
  return elements.get(id);
 };
 const E={canWalk:(x,z)=>Math.hypot(x,z)<15};
 const win={KomorebiExpansion:E,addEventListener(){}};
 vm.runInNewContext(source,{window:win,document:{getElementById},performance:{now:()=>5000},Math,Date},{filename:'kart3d.js'});
 return {kart:win.KomorebiKart,getElementById};
}
test('grand loop spans the island coast and bridges across the archipelago',()=>{
 const {kart}=boot();
 assert.ok(kart.length>320,'the full perimeter is dramatically longer than the old oval');
 assert.ok(kart.COURSE_BOUNDS.minX< -40&&kart.COURSE_BOUNDS.maxX>90);
 assert.ok(kart.COURSE_BOUNDS.minZ< -35&&kart.COURSE_BOUNDS.maxZ>70);
 assert.equal(kart.LAPS,3);
 assert.equal(kart.places[0].id,'kartTrack');
 assert.equal(kart.ITEM_DISTANCES.length,8);
 assert.equal(kart.JUMP_DISTANCES.length,3);
 assert.equal(kart.ITEM_TYPES.length,5);
 for(const d of kart.ITEM_DISTANCES){
  const p=kart.at(d);
  assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.yaw));
  assert.ok(kart.roadNearest(p.x,p.z).offset<.06);
 }
});
test('8 helmeted drivers and floating mystery gifts have bounded 3D geometry',()=>{
 const {kart}=boot(),count={box:0,sphere:0,cylinder:0,quad:0,invalid:0,transform:0};
 const builder={};
 for(const type of ['box','sphere','cylinder','quad','ellipseDisc','roof','tri']){
  builder[type]=(...a)=>{count[type]=(count[type]||0)+1;
   for(const v of a)if(typeof v==='number'&&!Number.isFinite(v))count.invalid++;
  };
 }
 builder.setTransform=()=>count.transform++;
 builder.clearTransform=()=>{};
 kart.drawTerrain(builder);kart.drawStatic(builder);
 kart.start();const before=count.box+count.sphere;
 kart.drawDynamic(builder,2400);
 assert.ok(count.box+count.sphere>before+200,'helmets, hands, vehicle chassis and item boxes are all visible');
 assert.ok(count.transform>=16,'8 driver karts and 8 pickup boxes');
 assert.equal(count.invalid,0);
 assert.ok(count.box+count.sphere-before<750,'per-frame live race geometry remains bounded on phones');
});
test('road pickups provide usable powerups that affect speed rather than only looking decorative',()=>{
 const {kart,getElementById}=boot();kart.start();
 let found=null;
 for(let i=0;i<2400;i++){
  kart.step(1/60);
  const state=kart.getState();
  if(state.item){found=state;break;}
 }
 assert.ok(found,'the self-steering racer must be able to drive through an item box');
 assert.equal(found.item,'turbo');
 assert.ok(found.pickups>=1);
 assert.equal(getElementById('kartItem').disabled,false);
 assert.equal(kart.useItem(),true);
 const after=kart.getState();
 assert.equal(after.item,null);
 assert.ok(after.player.boost>0,'item changes player speed');
 assert.equal(kart.useItem(),false,'cannot reuse a consumed item');
 kart.stop();
});
test('coastal jump pads lift the player and reward with a speed boost',()=>{
 const {kart}=boot();kart.start();
 let jumped=false,boosted=false;
 for(let i=0;i<2800;i++){
  kart.step(1/60);
  const state=kart.getState();
  if(state.jumps>0){jumped=true;boosted=state.player.boost>0||state.jumpTimer>0;break;}
 }
 assert.equal(jumped,true,'player must reach a jump ramp on the outer course');
 assert.equal(boosted,true,'ramp should visibly lift kart or boost it');
 kart.stop();
});
test('restart clears item effects and race state without corrupting island game',()=>{
 const {kart}=boot();kart.start();
 for(let i=0;i<450;i++)kart.step(1/60);
 kart.start();
 const state=kart.getState();
 assert.equal(state.item,null);
 assert.equal(state.pickups,0);
 assert.equal(state.shield,0);
 assert.equal(state.star,0);
 assert.equal(state.opponents.length,7);
 kart.stop();
 assert.equal(kart.active(),false);
});
test('new 3D engine can start at the back of the grid without changing classic starts',()=>{
 const {kart}=boot();
 kart.start();
 let first=kart.getState();
 assert.ok(first.opponents.every(ai=>ai.distance<first.player.distance),'classic keeps player in front');
 kart.stop();
 kart.start({playerAtBack:true});
 const next=kart.getState();
 assert.ok(next.opponents.every(ai=>ai.distance>next.player.distance),'new version shows 7 rivals ahead');
 kart.stop();
});
test('HTML touch interface provides item button and item world animation',()=>{
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const game=fs.readFileSync(new URL('../game.js',import.meta.url),'utf8');
 assert.match(html,/id="kartItem"/);
 assert.match(html,/kart3d\.js\?v=[0-9]{8}-[a-z0-9-]+"/);
 assert.match(game,/KART\.drawDynamic\(b,now\)/);
 assert.match(source,/function useItem\(\)/);
 assert.match(source,/itemBtn\.disabled=/);
 assert.match(source,/KeyE/);
 assert.match(game,/komorebi_island_3d_v01/);
});

test('rear start counts lap one and shows eighth place through countdown',()=>{
 const {kart}=boot();kart.start({playerAtBack:true});
 const s=kart.getState();
 assert.equal(s.countdown,3);
 assert.equal(s.place,8);
 assert.equal(s.lap,1);
 kart.step(.05);
 assert.equal(kart.getState().player.distance,s.player.distance);
});

test('drift releases two levels of boost and braking cancels the charge',()=>{
 function drive(frames,brake=false){
  const {kart}=boot();kart.start({playerAtBack:true});
  for(let i=0;i<270;i++)kart.step(1/60);
  kart.setInput('left',true);kart.setInput('drift',true);
  for(let i=0;i<frames;i++)kart.step(1/60);
  const charge=kart.getState().driftLevel;
  kart.setInput('brake',brake);kart.setInput('drift',false);kart.step(1/60);
  return [charge,kart.getState().player.boost];
 }
 const [blue,normal]=drive(32),[gold,large]=drive(60);
 assert.deepEqual(drive(8),[0,0]);
 assert.equal(blue,1);assert.equal(gold,2);
 assert.ok(large>normal&&normal>0);
 assert.deepEqual(drive(60,true),[2,0]);
});

test('the same assisted cornering strategy can finish at 20, 30 and 60 Hz',()=>{
 for(const hz of [20,30,60]){
  const {kart}=boot();kart.start({playerAtBack:true});
  for(let i=0;i<hz*95&&!kart.finished();i++){
   const {player:p}=kart.getState();
   assert.ok(Math.abs(p.lane)<kart.WIDTH);
   const change=kart.at(p.distance+9).yaw-kart.at(p.distance).yaw;
   const turn=Math.atan2(Math.sin(change),Math.cos(change));
   kart.setInput('left',turn>.25);
   kart.setInput('right',turn<-.25);
   kart.setInput('drift',Math.abs(turn)>.25);
   kart.step(1/hz);
  }
  assert.ok(kart.finished());
  assert.equal(kart.getState().lap,3);
 }
});

test('dash pads reward the painted line and can be missed',()=>{
 function pass(steer){
  const {kart}=boot();kart.start();
  const pad=kart.DASH_PADS[1];
  for(let i=0;i<1200;i++){
   const {player:p}=kart.getState();
   if(p.distance>=pad.distance)return p.boost;
   if(p.distance>=pad.distance-7)kart.setInput(steer,true);
   kart.step(1/60);
  }
  assert.fail('pad never reached');
 }
 assert.ok(pass('right')>0);
 assert.equal(pass('left'),0);
});
