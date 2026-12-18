import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
function modules(){
 const env={window:{}};
 for(const f of ['civic.js','civic-world.js','island-life3d.js']){
  runInNewContext(readFileSync(new URL('../'+f,import.meta.url),'utf8'),env);
 }
 return env.window;
}
const {IslandCivic:C,CivicWorld:world}=modules();
test('first payday pays seven people and supports one pavement order',()=>{
 const s=C.restore();
 assert.equal(C.order(s,'road'),false);
 assert.equal(C.advance(s,29.5).paid,false);
 const q=C.quote(s);
 assert.equal(q.rows.length,7);
 for(const r of q.rows)assert.equal(r.wage,r.levy+r.save+r.spend);
 assert.equal(C.advance(s,.5).paid,true);
 assert.equal(s.fund,87);
 assert.equal(s.savings.reduce((x,y)=>x+y),348);
 assert.equal(s.last.spent,435);
 assert(!C.order(s,'port'));
 assert(C.order(s,'road'));
 assert(!C.order(s,'road'));
 assert.equal(s.fund,7);
 C.advance(s,10);
 const saved=C.restore(JSON.parse(JSON.stringify(s)));
 assert.equal(saved.site.time,10);
 assert(!world.onRoad(saved,0,3));
 assert.equal(C.advance(saved,8).completed,'road');
 assert(world.onRoad(saved,0,3));
 assert(!C.order(saved,'road'));
 assert.equal(C.quote(saved).fee,3);
});
test('higher taxes reduce spending, happiness and next period demand',()=>{
 const low=C.restore(),high=C.restore();low.rate=5;high.rate=20;
 assert(C.quote(low).happiness>C.quote(high).happiness);
 C.advance(low,30);C.advance(high,30);
 assert(low.fund<high.fund);
 assert(low.last.spent>high.last.spent);
 assert(C.quote(low).rows[0].wage>C.quote(high).rows[0].wage);
});
test('all tax rates can complete either branch, with automatic repairs every 12 periods',()=>{
 for(const rate of C.rates)for(const waterFirst of [true,false]){
  const s=C.restore();s.rate=rate;
  const branch=waterFirst?['water','clinic','power','school']:['power','school','water','clinic'];
  for(const id of ['road',...branch,'port']){
   while(s.fund<C.byId(id).cost){
    C.advance(s,C.period);assert(s.turn<100);
   }
   assert(C.order(s,id));
   assert.equal(C.advance(s,C.duration).completed,id);
  }
  assert.equal(C.quote(s).rows.length,9);
  let repairs=0;
  for(let i=0;i<12;i++){
   const q=C.quote(s),before=s.fund;
   C.advance(s,C.period);
   assert.equal(s.fund,before+q.net);
   repairs+=s.last.repair;
   assert(s.fund>=0);
  }
  assert.equal(repairs,56);
  assert.match(C.story(s)[0],/終章/);
 }
});
test('new district and workers appear only after the prerequisite construction',()=>{
 const {KomorebiIslandLife:life}=modules();
 const s=C.restore();s.fund=10000;life.sync(s);
 const people=()=>life.residents.filter(a=>a.kind==='person');
 assert.equal(people().length,7);
 assert(!world.onHarbor(s,-7,-33));
 const mesh=new Proxy({},{get:()=> (...args)=>{for(const arg of args)if(typeof arg==='number')assert(Number.isFinite(arg))}});
 for(const p of C.projects){
  assert(C.order(s,p.id));C.advance(s,8);world.construction(mesh,s);
  C.advance(s,10);life.sync(s);world.ground(mesh,s);world.draw(mesh,s);
 }
 assert.equal(people().length,9);
 for(const a of people()){
  s.time=0;const from=life.pose(a,0);s.time=10;
  const work=life.pose(a,0);assert(Number.isFinite(work.x+work.z));
  assert.notEqual(from.x,work.x);
 }
 assert(world.onHarbor(s,-7,-33));assert(world.onHarbor(s,-7,-39));
 assert(!world.onHarbor(s,-5,-39));assert(!world.onHarbor(s,-7,-42));
 life.sync(C.restore());assert.equal(people().length,7);
});
test('malformed old saves do not unlock land or replay an order',()=>{
 const s=C.restore({version:1,turn:1,rate:200,fund:-1,time:90,built:{port:0,road:0},site:{id:'road',time:12}});
 assert.equal(s.rate,10);assert.equal(s.fund,0);assert.equal(s.time,0);
 assert(!world.onHarbor(s,-7,-33));assert.equal(s.site,null);
 assert(world.onRoad(s,0,1));
});
