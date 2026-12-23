import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {Script} from 'node:vm';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const src=path=>readFileSync(resolve(root,path),'utf8');
const near=(a,b,tol=.025)=>assert.ok(Math.abs(a-b)<tol, 'Expected '+a+' to be close to '+b);
function boot(){
 const nodes=new Map(),events=new Map(),storage=new Map();
 const old={version:1,day:4,welcomeSeen:true,coins:97,x:0,z:3,inventory:{berry:0,wood:0,shell:0,fish:0,carrot:0,seed:2},claimed:[false,false,false]};
 storage.set('komorebi_island_3d_v01',JSON.stringify(old));
 let counter=0;
 const node=id=>{
  if(nodes.has(id))return nodes.get(id);
  const handlers=new Map(),classes=new Set();
  const el={id,hidden:true,disabled:false,textContent:'',style:{},dataset:{},children:[],clientWidth:390,clientHeight:844,
   classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,v)=>{if(v===undefined?!classes.has(k):v){classes.add(k);return true}classes.delete(k);return false}},
   addEventListener:(k,fn)=>handlers.set(k,fn),_handlers:handlers,
   appendChild(child){this.children.push(child);return child},append(...items){this.children.push(...items)},
   replaceChildren(...items){this.children=[...items]},setAttribute(k,v){this[k]=v},
   getContext(type){if(type==='2d')return {};return null},focus(){},setPointerCapture(){}};
  nodes.set(id,el);return el;
 };
 const document={readyState:'loading',hidden:false,getElementById:node,activeElement:null,
  addEventListener:(k,fn)=>events.set(k,fn),createElement:t=>node('generated-'+(++counter)+'-'+t),
  querySelectorAll:()=>[],querySelector:()=>node('bottom-ui')};
 const context={window:{addEventListener(){},devicePixelRatio:1},document,navigator:{},performance:{now:()=>0},console,
  requestAnimationFrame(){},setTimeout(){return 1},clearTimeout(){},
  localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}};
 for(const file of ['daynight.js','moko3d.js','expansion3d.js','redevelopment3d.js','sealine3d.js','game.js'])
  new Script(src(file),{filename:file}).runInNewContext(context);
 events.get('DOMContentLoaded')();
 const api=context.window.__komorebiTest;
 assert.ok(api,'game must boot with existing saves');
 return {api,node,press:id=>node(id)._handlers.get('click')()};
}
test('D-pad direction follows camera on-screen after a one-finger orbit gesture',()=>{
 const {api,node,press}=boot();
 press('cameraReset'); // enter normal follow-camera mode
 let p=api.getCameraMovement(0,-1);
 near(p.x,0);near(p.z,-1);
 const canvas=node('gameCanvas');
 canvas._handlers.get('pointerdown')({pointerId:1,clientX:100,clientY:200});
 canvas._handlers.get('pointermove')({pointerId:1,clientX:100+Math.PI/2/.010,clientY:200});
 canvas._handlers.get('pointerup')({pointerId:1});
 near(api.getCameraHeading(),Math.PI/2);
 p=api.getCameraMovement(0,-1);near(p.x,-1);near(p.z,0); // up moves away on screen
 p=api.getCameraMovement(1,0);near(p.x,0);near(p.z,-1); // right is screen-right
 p=api.getCameraMovement(-1,0);near(p.x,0);near(p.z,1);
 p=api.getCameraMovement(0,1);near(p.x,1);near(p.z,0);
});
test('camera rotation buttons and drag both contribute to movement angle',()=>{
 const {api,node,press}=boot();
 press('cameraReset');
 press('rotateRight');press('rotateRight'); // +90 degrees
 near(api.getCameraHeading(),Math.PI/2);
 let p=api.getCameraMovement(0,-1);near(p.x,-1);near(p.z,0);
 const canvas=node('gameCanvas');
 canvas._handlers.get('pointerdown')({pointerId:7,clientX:100,clientY:100});
 canvas._handlers.get('pointermove')({pointerId:7,clientX:100-Math.PI/2/.010,clientY:100});
 canvas._handlers.get('pointerup')({pointerId:7});
 near(api.getCameraHeading(),0);
 p=api.getCameraMovement(0,-1);near(p.x,0);near(p.z,-1);
});
test('diagonal input has the same speed and matches rotated image',()=>{
 const {api,press}=boot();press('cameraReset');
 press('rotateRight');
 const p=api.getCameraMovement(1,-1);
 near(Math.hypot(p.x,p.z),1);
 near(p.x,Math.SQRT1_2*(Math.cos(Math.PI/4)-Math.sin(Math.PI/4)));
 near(p.z,-Math.SQRT1_2*(Math.sin(Math.PI/4)+Math.cos(Math.PI/4)));
 const z=api.getCameraMovement(0,0);
 near(z.x,0);near(z.z,0);
});
test('walking from the new plaza view and island overview preserves camera heading',()=>{
 const {api,press}=boot();
 const initial=api.getCameraHeading();near(initial,.48);
 api.exitOverviewForMovement();near(api.getCameraHeading(),initial);
 press('redevelopmentViewBtn');
 const heading=api.getCameraHeading();near(heading,initial-.52);
 api.exitOverviewForMovement();near(api.getCameraHeading(),heading);
 const p=api.getCameraMovement(0,-1);near(p.x,-Math.sin(heading));near(p.z,-Math.cos(heading));
});
test('reset returns to predictable directions after dragging and rotating',()=>{
 const {api,press,node}=boot();
 press('cameraReset');press('rotateRight');
 const canvas=node('gameCanvas');
 canvas._handlers.get('pointerdown')({pointerId:1,clientX:50,clientY:50});
 canvas._handlers.get('pointermove')({pointerId:1,clientX:210,clientY:100});
 canvas._handlers.get('pointerup')({pointerId:1});
 assert.ok(Math.abs(api.getCameraHeading())>1);
 press('cameraReset');
 near(api.getCameraHeading(),0);
 const p=api.getCameraMovement(0,-1);near(p.x,0);near(p.z,-1);
});
test('source uses one camera heading for projection and movement without modifying save format',()=>{
 const source=src('game.js');
 assert.match(source,/const scenicAngle=viewHeading\(\)/);
 assert.match(source,/screenMoveVector\(sx,sy,indoor\.room\?0:viewHeading\(\)\)/);
 assert.match(source,/leaveOverviewForMovement\(\)/);
 assert.match(source,/komorebi_island_3d_v01/);
});

test('fireworks and overhead viewing return to the original orbit and keep the player in place',()=>{
 const {api,node,press}=boot(),canvas=node('gameCanvas');
 press('cameraReset');
 canvas._handlers.get('pointerdown')({pointerId:4,clientX:90,clientY:210});
 canvas._handlers.get('pointermove')({pointerId:4,clientX:160,clientY:180});
 canvas._handlers.get('pointerup')({pointerId:4});
 const before=api.getTouchCamera(),save=api.getState();
 assert.ok(before.yaw!==0&&before.pitch!==0);
 for(const overhead of [false,true]){
  press('festivalViewBtn');
  assert.equal(api.getFestival().active,true);
  near(api.getCameraHeading(),0);
  if(overhead){
   press('fireworksOverheadBtn');
   assert.ok(api.getFestival().pitch>1);
  }
  press('festivalViewBtn');
  assert.equal(api.getFestival().active,false);
  assert.deepEqual(api.getTouchCamera(),before);
  assert.deepEqual(api.getState(),save);
 }
 press('festivalViewBtn');press('cameraReset');
 assert.equal(api.getFestival().active,false);
 near(api.getCameraHeading(),0);
});

const game=src('game.js');
const {walkLens,showLens}=new Function('const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));'+
 game.slice(game.indexOf('function walkLens('),game.indexOf('function showOrigin('))+
 'return {walkLens,showLens};')();
// Project a vertical point along the camera heading, normalized from top to bottom.
function screenY({eyeY,reach,aimY,fov},height,range=0){
 const offset=Math.atan2(height-eyeY,reach+range)-Math.atan2(aimY-eyeY,reach);
 return .5-.5*Math.tan(offset)/Math.tan(fov*Math.PI/360);
}
test('walk framing keeps the hat and feet visible above the controls on the first sky tilt',()=>{
 const hat=2.6*Number(game.match(/const WALK_SCALE=([.0-9]+)/)[1]);
 for(const aspect of [390/844,3/4,1,844/390]){
  const normal=walkLens(aspect,1,0);
  const height=screenY(normal,0)-screenY(normal,hat);
  assert.ok(height>.15&&height<.20);
  assert.ok(screenY(normal,0)>.6&&screenY(normal,0)<.69);
  for(const pitch of [-.63,-.67]){
   const sky=walkLens(aspect,1,pitch);
   assert.ok(screenY(sky,0)-screenY(sky,hat)>.14);
   assert.ok(screenY(sky,0)<.805&&screenY(sky,hat)>.1);
  }
  const near=walkLens(aspect,.34,0),far=walkLens(aspect,3.1,0);
  assert.ok(screenY(near,0)<1&&screenY(near,hat)>0);
  assert.ok(far.reach>35&&near.reach<normal.reach);
 }
});
test('offshore camera frames the crown, launch and sea on phones and wide displays',()=>{
 for(const aspect of [390/844,360/800,3/4,1,844/390]){
  const lens=showLens(aspect,1,0);
  assert.ok(screenY(lens,42,2)>.035);
  assert.ok(screenY(lens,29,2)<.45);
  assert.ok(screenY(lens,0)<.94&&screenY(lens,0)>.65);
 }
});
test('photo mode hides the HUD, restores it on tap, and clears on exit',()=>{
 const {api,node,press}=boot(),before=api.getState();
 const hidden=()=>node('app').classList.contains('festival-photo');
 press('festivalPhotoBtn');assert.ok(api.getFestival().active&&hidden());
 press('festivalRestore');assert.ok(!hidden()&&api.getFestival().active);
 press('festivalPhotoBtn');press('festivalViewBtn');
 assert.ok(!hidden()&&!api.getFestival().active);
 assert.deepEqual(api.getState(),before);
});
