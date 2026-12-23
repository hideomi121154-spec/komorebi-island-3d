import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=n=>readFileSync(resolve(root,n),'utf8');
function loadModule(name,key){
 const context={window:{},URLSearchParams};
 new Script(source(name),{filename:name}).runInNewContext(context);
 assert.ok(context.window[key],name+' should register');
 return context.window[key];
}
const festival=loadModule('nightfestival.js','KomorebiNightFestival');
const quality=loadModule('render-quality.js','KomorebiRenderQuality');

test('HD night effects are injected before the island engine',()=>{
 const html=source('index.html');
 const iFestival=html.indexOf('src="nightfestival.js');
 const iQuality=html.indexOf('src="render-quality.js');
 const iGame=html.indexOf('src="game.js');
 assert.ok(iFestival>0&&iQuality>iFestival&&iGame>iQuality);
 const game=source('game.js');
 assert.match(game,/festivalRenderer\.draw\(festivalClock,fireworksIntensity/);
 assert.match(game,/gl\.useProgram\(prog\)/);
 assert.match(game,/FESTIVAL\.burstLighting\(festivalClock,fireworksIntensity,level\)/);
 assert.doesNotMatch(game,/レア花火|playRareChime/);
 assert.match(game,/updateFestivalAudio\(festivalClock,level\)/);
 assert.match(game,/renderQuality\.ratio\(cssW,cssH/);
 assert.match(game,/FESTIVAL\?\.drawCanvas/);
});

test('Stars render deterministically with night but vanish during day',()=>{
 const a=festival.makeParticles(1280,1);
 const b=festival.makeParticles(1280,1);
 assert.ok(a.length>7*100);
 assert.deepEqual(Array.from(a),Array.from(b));
 assert.equal(festival.makeParticles(1280,0).length,0);
 for(let i=0;i<a.length;i+=7){
  assert.ok(Number.isFinite(a[i])&&Number.isFinite(a[i+1]));
  assert.ok(a[i+6]>=0&&a[i+6]<=1,'alpha constrained');
 }
});

test('Fireworks rise, burst, fade and react to reduced motion',()=>{
 const start=festival.ROCKET_MS;
 const before=festival.makeParticles(300,1);
 const burst=festival.makeParticles(start+500,1);
 const rest=festival.makeParticles(start+festival.BURST_MS+200,1);
 assert.ok(burst.length>before.length,'burst adds radial spark trails');
 assert.ok(burst.length>rest.length,'burst fades when finished');
 assert.equal(festival.makeParticles(start+500,1,true).length,festival.stars.length*7);
 const lighting=festival.burstLighting(1200,1);
 assert.ok(lighting.strength>0&&lighting.strength<=.20);
 assert.equal(festival.burstLighting(1200,0).strength,0);
});

test('Fallback drawing works with screen canvas coordinates',()=>{
 const calls=[];
 const ctx={save(){calls.push('save')},restore(){calls.push('restore')},beginPath(){},
  arc(x,y,r){assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&r>0)},
  fill(){calls.push('fill')},set globalCompositeOperation(v){this._blend=v},
  set globalAlpha(v){assert.ok(v>=0&&v<=1)},
  set fillStyle(v){assert.match(v,/^rgb\(/)}};
 festival.drawCanvas(ctx,390,844,festival.ROCKET_MS+500,1);
 assert.equal(calls[0],'save');
 assert.equal(calls.at(-1),'restore');
 assert.ok(calls.includes('fill'));
});

test('Retina scale fits a safe pixel budget and honors low-power mode',()=>{
 const auto=quality.create();
 const retina=auto.ratio(390,844,3);
 assert.ok(retina>=1.5&&retina<=auto.current().limit);
 assert.ok(390*844*retina**2<=auto.current().pixelBudget+1);
 assert.equal(quality.create({mode:'battery'}).ratio(390,844,3),1);
 assert.ok(quality.create({mode:'ultra'}).ratio(390,844,3)>=retina);
 assert.equal(quality.modeFromSearch('?quality=battery'),'battery');
 assert.equal(quality.modeFromSearch('?quality=unknown'),'auto');
});

test('Automatic rendering scale reacts to consistently slow frames',()=>{
 const q=quality.create();
 const start=q.current().limit;
 for(let i=1;i<=150;i++)q.observe(i*35);
 assert.ok(q.current().limit<start);
});

test('3D fireworks exist above the island and can be viewed from overhead',()=>{
 const points=festival.worldParticles(1250,1,[5,-3]);
 assert.ok(points.length>8*100);
 for(let i=0;i<points.length;i+=8){
  assert.ok(Number.isFinite(points[i])&&Number.isFinite(points[i+1])&&Number.isFinite(points[i+2]));
  assert.ok(points[i+1]>0,'fireworks must be above the island');
 }
 assert.equal(festival.worldParticles(1250,0,[5,-3]).length,0);
 assert.equal(festival.worldParticles(1250,1,[5,-3],true).length,0);
 const game=source('game.js');
 assert.match(game,/worldFestivalRenderer\.draw\(festivalClock,fireworksIntensity/);
 assert.match(source('camera-gestures.js'),/canvas\.addEventListener\('wheel'/);
 assert.match(game,/cameraPitch=clamp/);
 assert.match(source('camera-gestures.js'),/pts\.length>=2/);
 assert.match(game,/festivalViewBtn/);
});

test('Choreography moves from a solo to volleys, then gold with coral and aqua satellites',()=>{
 assert.equal(festival.SHOW_CYCLE,60000);
 const events=t=>Array.from(festival.spectacleEventsAt(t),e=>e.spec);
 assert.deepEqual(events(2100).map(s=>s.kind),['gold']);
 assert.ok(events(45500).length>=5);
 const [crown,left,right]=events(54200);
 assert.equal(crown.kind,'willow');
 assert.ok(crown.y>left.y&&crown.r>right.r*2);
 assert.equal(left.kind,'pink');assert.equal(right.kind,'aqua');
 assert.ok(left.x<0&&right.x>0);
 const {reflections}=festival.burstLighting(54200,1);
 assert.ok(reflections[0]>reflections[2]&&reflections[4]>reflections[6]&&reflections[10]>reflections[8]);
 assert.ok(reflections[3]<0&&reflections[7]===0&&reflections[11]>0);
 const frame=festival.worldParticles(54200,1,[5,-3]);
 let low=0,high=0;
 for(let i=0;i<frame.length;i+=8){
  assert.ok(frame[i+7]>=0&&frame[i+7]<=1);
  if(frame[i+1]<8)low++;
  if(frame[i+1]>23)high++;
 }
 assert.ok(low>150&&high>3000);
});
test('Festival loop, phone detail scaling and reduced motion are deterministic',()=>{
 const ms=1800;
 const first=festival.worldParticles(ms,1,[5,-3]);
 assert.deepEqual(Array.from(first),Array.from(festival.worldParticles(ms,1,[5,-3])));
 assert.deepEqual(Array.from(first),Array.from(festival.worldParticles(ms+festival.SHOW_CYCLE,1,[5,-3])));
 const low=festival.worldParticles(ms,1,[5,-3],false,.6);
 assert.ok(low.length<first.length&&low.length>0,'lower-end phones render fewer sparks');
 assert.equal(festival.worldParticles(ms,0,[5,-3]).length,0);
 assert.equal(festival.worldParticles(ms,1,[5,-3],true).length,0);
 assert.ok(festival.burstLighting(ms,1).strength>0);
 const game=source('game.js');
 const html=source('index.html');
 assert.match(game,/festivalStartedAt=performance\.now\(\)/);
 assert.match(game,/get\('demo'\)==='fireworks'/);
 assert.match(game,/festivalShow&&!roomActive\?festivalOrigin/);
 assert.match(game,/cameraPitch=1\.23/);
 assert.match(html,/nightfestival\.js\?v=[0-9]{8}-[a-z0-9-]+/);
 assert.match(html,/game\.js\?v=[0-9]{8}-[a-z0-9-]+/);
});

test('Spark trails form continuous luminous 3D line segments',()=>{
 const lines=[];
 const points=festival.worldParticles(54200,1,[11,-5],false,1,lines);
 assert.ok(points.length/8>6000);
 assert.ok(lines.length/16>2500,'every shell has real continuous line segments');
 assert.equal(lines.length%16,0);
 for(let i=0;i<lines.length;i+=16){
  const length=Math.hypot(lines[i]-lines[i+8],lines[i+1]-lines[i+9],lines[i+2]-lines[i+10]);
  assert.ok(length>0&&length<1.3,'successive streak samples connect without jumps');
  assert.ok(lines[i+7]>=0&&lines[i+7]<=1);
 }
 const source=String.raw;
 const fireworksModule=readFileSync(resolve(root,'nightfestival.js'),'utf8');
 assert.match(fireworksModule,/gl\.drawArrays\(gl\.LINES/);
 assert.match(fireworksModule,/gl\.drawArrays\(gl\.POINTS/);
 assert.match(fireworksModule,/uniform float uLine/);
});

test('All tiers use fireworks only and the water goes quiet before each repeat',()=>{
 const kinds=new Set(['gold','red','aqua','green','pink','violet','willow']);
 assert.ok(festival.showPattern.every(s=>kinds.has(s.kind)&&s.at+s.life<60000));
 assert.doesNotMatch(source('nightfestival.js'),/face-|FACE_SHAPES|rareAtCycle/);
 for(let tier=0;tier<=2;tier++){
  assert.equal(festival.worldParticles(59000,1,[0,0],false,1,null,tier).length,0);
  assert.equal(festival.burstLighting(59000,1,tier).strength,0);
  for(let t=0;t<60000;t+=500){
   assert.ok(festival.spectacleEventsAt(t,tier).every(e=>e.spec.level<=tier));
  }
 }
});
test('Completed projects add extra shells without gating the finale',()=>{
 const count=level=>festival.showPattern.filter(s=>s.level<=level).length;
 assert.ok(count(2)>count(1)&&count(1)>count(0));
 for(const tier of [0,1,2]){
  assert.ok(festival.spectacleEventsAt(54000,tier).some(e=>e.spec.kind==='willow'));
 }
});
test('The willow falls under gravity and vanishes completely',()=>{
 const top=t=>{
  const frame=festival.worldParticles(t,1);
  let peak=0;
  // Measure the moving tips, excluding older, lingering trail samples.
  for(let i=1;i<frame.length;i+=8)if(frame[i+2]===9)peak=Math.max(peak,frame[i]);
  return peak;
 };
 assert.ok(top(58000)<top(54500)-3);
 assert.equal(top(58900),0);
});
test('Full show stays within the point and line budgets on both detail tiers',()=>{
 for(const detail of [.6,1])for(let t=700;t<60000;t+=1370){
  const lines=[],frame=festival.worldParticles(t,1,[11,-54],false,detail,lines,2);
  assert.ok(frame.length<=15500*detail*8&&lines.length<=15500*detail*16);
  assert.ok(frame.every(Number.isFinite)&&lines.every(Number.isFinite));
 }
});

test('Retina default uses native 3x and high mode holds its quality',()=>{
 const q=quality.create();assert.equal(q.ratio(390,844,3),3);
 const high=quality.create({mode:'high'});
 for(let i=1;i<500;i++)high.observe(i*40);
 assert.equal(high.ratio(390,844,3),3);
 assert.equal(quality.modeFromSearch('?quality=high'),'high');
 const large=high.ratio(1920,1080,3);
 assert.ok(1920*1080*large*large<=high.current().pixelBudget+1);
});
