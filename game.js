/* FREEDOM ISLAND v0.1 — dependency-free WebGL1 life simulation.
   Original procedural meshes, game logic and UI. No third-party assets. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const canvas = $('gameCanvas');
 const DAYLIGHT=window.KomorebiTime;
 if(!DAYLIGHT)throw Error('daynight.js is required');
 const FESTIVAL=window.KomorebiNightFestival||null;
 const AIRSHOW=window.KomorebiAirshow||null;
 const SKY=window.KomorebiSky||null;
 const QUALITY=window.KomorebiRenderQuality||null;
 const CAMERA_GESTURES=window.KomorebiCameraGestures||null;
 const reducedMotion=!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const renderQuality=QUALITY?.create({mode:QUALITY.modeFromSearch(typeof location==='undefined'?'':location.search)})||null;
 const visualDetail=typeof location==='undefined'||!/(?:^|[?&])graphics=classic(?:&|$)/.test(location.search||'');
 const lightingPreviewKey=typeof location==='undefined'?null:/[?&]lighting=(day|sunset|night)(?:&|$)/.exec(location.search||'')?.[1];
 const previewLighting=lightingPreviewKey?{day:720,sunset:1100,night:1320}[lightingPreviewKey]:null;
 let enhancedShaderAvailable=true,visualReduced=false;
 const useEnhancedGraphics=()=>{
  const q=renderQuality?.current();
  if(q?.mode==='auto'){
   if(q.limit<1.8)visualReduced=true;
   if(q.limit>=2.15)visualReduced=false;
  }
  return visualDetail&&enhancedShaderAvailable&&!visualReduced&&q?.mode!=='battery'&&q?.mode!=='balanced';
 };
const MOKO=window.KomorebiMoko;
if(!MOKO)throw Error('moko3d.js is required');
const EXPANSION=window.KomorebiExpansion;
if(!EXPANSION)throw Error('expansion3d.js is required');
const REDEVELOPMENT=window.KomorebiRedevelopment;
if(!REDEVELOPMENT)throw Error('redevelopment3d.js is required');
const SEA=window.KomorebiSeaLine;
if(!SEA)throw Error('sealine3d.js is required');
const NIGHT_LIGHTS=window.KomorebiNightLights||null;
const WATER=window.IslandWater;
const NATURE=window.KomorebiNature||null;
const ART=window.IslandArt;
const previewQuery=typeof location==='undefined'?'':location.search;
let artDay=DAYLIGHT.realTimeAt().dateKey,climate=ART?.climate(artDay,previewQuery);
let villageMap=null,uSunAmber=null,uGrassHaze=null;
function bindVillageMap(){
 const {n,data}=ART.groundMap(NIGHT_LIGHTS?.homeLamps||[]);
 villageMap=gl.createTexture();
 gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,villageMap);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.uniform1i(gl.getUniformLocation(prog,'uGarden'),1);gl.activeTexture(gl.TEXTURE0);
}
const SCENE_OPT=window.KomorebiSceneOptimization||null;
const homeCoast={x:EXPANSION.landCenter?.x||0,z:EXPANSION.landCenter?.z||0,rx:EXPANSION.sand[0],rz:EXPANSION.sand[1]};
const cityCoast={x:SEA.CENTER?.x??52,z:SEA.CENTER?.z??-4.2,rx:(SEA.RADII?.x??20.8)+1.05,rz:(SEA.RADII?.z??16.4)+1.05};
const shorelines=NATURE?[NATURE.homeShore(EXPANSION.landCenter,EXPANSION.sand),NATURE.cityShore(SEA.CENTER||{x:52,z:-4.2},SEA.RADII||{x:20.8,z:16.4})]:[];
const nightSources=NIGHT_LIGHTS?.sources(SEA.A,SEA.B)||[];
// Match the static landmark for the whole session, including quality changes.
const southLight=WATER&&NATURE&&useEnhancedGraphics()?WATER.light:null;
if(southLight){
 const {x,z}=southLight;
 nightSources.push({kind:0,x,y:5.21,z:z-.57,rx:2.1,rz:2.1,color:[1,.64,.16],alpha:.94});
}
let nightRenderer=null;
const LAUNCH_AUDIO=window.KomorebiLaunchAudio||null;
const BATTLEFX=window.KomorebiBattleEffects||null;
const BATTLE_AUDIO=window.KomorebiBattleAudio||null;
const battleFxCanvas=$('battleFxCanvas');
const battleFxCtx=battleFxCanvas?.getContext?.('2d',{alpha:true})||null;
const BATTLE=window.KomorebiBattle||{marker:null,drawStatic:()=>{},drawDynamic:()=>{},camera:()=>null};
const KART=window.KomorebiKart||{places:[],drawTerrain:()=>{},drawStatic:()=>{},drawDynamic:()=>{},active:()=>false,camera:()=>null,step:()=>{},bindControls:()=>{},keyInput:()=>false,getState:()=>({active:false}),start:()=>false,stop:()=>{}};
 const INDUSTRY=window.KomorebiIndustry||{places:[],factory:{x:21,z:27},dock:{x:48,z:29.5},ship:{x:69,z:29.5},drawDynamic:()=>{},metrics:()=>({inTransit:0,loaded:0})};
const SPACE=window.KomorebiSpaceport||{marker:{x:-24,z:-6.5},bounds:{x:-7,z:-1,rx:34,rz:28},pad:{x:-24,z:-13},phase:()=>({active:false,label:'宇宙港を準備中'}),startLaunch:()=>false,drawDynamic:()=>{}};
const CIVIC=window.IslandCivic,WORKS=window.CivicWorld;
const initial = {version:1,civic:CIVIC?.restore(),day:1,timeMinutes:480,realDateKey:null,coins:120,x:0,z:3,angle:0,inventory:{berry:0,wood:0,shell:0,fish:0,carrot:0,seed:2,coffee:0,souvenir:0,snack:0},harvested:[],shells:[],farm:[null,null,null],furniture:0,houseLevel:1,talkedDay:0,mokoGiftDay:0,questBerries:0,questSold:false,questGrown:false,claimed:[false,false,false],welcomeSeen:false,battleWins:0,redevelopmentProgress:32,redevelopmentDateKey:null,currentIsland:'home',seaLineRides:0};
const itemLabels={berry:'果物',wood:'木材',shell:'貝がら',fish:'魚',carrot:'にんじん',seed:'種',coffee:'コーヒー',souvenir:'商業島みやげ',snack:'おやつ'};
const itemIcons={berry:'🍎',wood:'🪵',shell:'🐚',fish:'🐟',carrot:'🥕',seed:'🌱',coffee:'☕',souvenir:'🎁',snack:'🍪'};
const basePrice={berry:32,wood:20,shell:27,fish:74,carrot:46};
const KEY='komorebi_island_3d_v01';
function readSave(){try{const p=JSON.parse(localStorage.getItem(KEY)||'null');if(!p||p.version!==1)return structuredCloneSafe(initial);const s=Object.assign(structuredCloneSafe(initial),p);if(CIVIC)s.civic=CIVIC.restore(p.civic);s.inventory=Object.assign({},initial.inventory,p.inventory||{});if(!Array.isArray(s.farm)||s.farm.length!==3)s.farm=[null,null,null];if(!Array.isArray(s.claimed))s.claimed=[false,false,false];s.timeMinutes=DAYLIGHT.normalMinutes(s.timeMinutes);s.realDateKey=typeof p.realDateKey==='string'?p.realDateKey:null;s.redevelopmentProgress=REDEVELOPMENT.clamp(p.redevelopmentProgress);s.redevelopmentDateKey=typeof p.redevelopmentDateKey==='string'?p.redevelopmentDateKey:DAYLIGHT.realTimeAt(Date.now()).dateKey;s.currentIsland=SEA.isCommercial(s.x,s.z)?'commerce':'home';s.seaLineRides=Math.max(0,Math.floor(Number(p.seaLineRides)||0));s.battleWins=Math.max(0,Math.floor(Number(p.battleWins)||0));return s;}catch{return structuredCloneSafe(initial)}}
function structuredCloneSafe(v){return JSON.parse(JSON.stringify(v))}
let state=readSave();
window.KomorebiIslandLife?.sync?.(state.civic);
const input={up:false,down:false,left:false,right:false};
let pendingWalkDirection=null,walkingSlow=false;
function pressWalkDirection(dir){
 if(!Object.prototype.hasOwnProperty.call(input,dir))return;
 if(!input[dir])pendingWalkDirection=dir;
 input[dir]=true;
}
function clearWalkInput(){
 for(const dir of Object.keys(input))input[dir]=false;
 pendingWalkDirection=null;
}
function takeWalkIntent(){
 const tap=pendingWalkDirection;pendingWalkDirection=null;
 let sx=Number(input.right)-Number(input.left),sy=Number(input.down)-Number(input.up);
 if(!sx&&!sy&&tap){sx=Number(tap==='right')-Number(tap==='left');sy=Number(tap==='down')-Number(tap==='up');}
 return {sx,sy,first:!!tap};
}
function walkingDelta(elapsed,first){return first?clamp(elapsed,.06,.12):clamp(elapsed,0,.28);}
let panelType='',paused=false,gameReady=false,nearest=null,toaster=null,saveTimer=null,tick=0;
const railRide={active:false,from:'home',to:'commerce',startedAt:0,progress:0,duration:7200};
let battleSession=null,battleBefore=null;

const fishing={stage:'idle',token:0,timer:null,deadline:0,stageAt:0,focusReturn:null};
const BITE_WINDOW_MS=1600;
function scheduleFishing(callback,delay){
  clearTimeout(fishing.timer);
  const token=fishing.token;
  fishing.timer=setTimeout(()=>{if(token!==fishing.token||fishing.stage==='idle')return;fishing.timer=null;callback()},delay);
}
function fishStage(stage,message,label,disabled=false){
  fishing.stage=stage;fishing.stageAt=performance.now();
  $('fishHud').dataset.stage=stage;
  $('fishMessage').textContent=message;
  $('actionBtn').textContent=label;
  $('actionBtn').disabled=disabled;
  $('fishTimer').hidden=stage!=='bite';
  $('interactHint').textContent=stage==='bite'?'💦 いま！ 引き上げて！':stage==='caught'?'🐟 魚を釣り上げた！':'🌊 池の浮きを見てね';
}
function startFishing(){
  if(paused)return;
  paused=true;fishing.focusReturn=document.activeElement;
  clearWalkInput();
  document.querySelectorAll('[data-dir]').forEach(el=>el.classList.remove('pressed'));
  fishing.token++;clearTimeout(fishing.timer);fishing.timer=null;fishing.deadline=0;
  playerFacing=Math.atan2(-7-state.x,6-state.z);
  $('fishHud').hidden=false;
  document.querySelector('.bottom-ui').classList.add('fishing-mode');
  fishStage('ready','池に向かって竿を投げよう！','🎣 竿を投げる');
  $('actionBtn').focus({preventScroll:true});
}
function stopFishing(){
  if(fishing.stage==='idle')return;
  fishing.token++;clearTimeout(fishing.timer);fishing.timer=null;fishing.deadline=0;
  fishing.stage='idle';$('fishHud').hidden=true;
  document.querySelector('.bottom-ui').classList.remove('fishing-mode');
  paused=false;$('actionBtn').disabled=false;
  if(fishing.focusReturn?.focus)fishing.focusReturn.focus({preventScroll:true});
  fishing.focusReturn=null;setContext();
}
function castFishing(){
  fishing.token++;clearTimeout(fishing.timer);fishing.deadline=0;
  fishStage('cast','しゅっ！ 池に向かって投げた！','🎣 投げているよ…',true);
  scheduleFishing(()=>{
    fishStage('wait','浮きが沈むまで待とう…','🌊 浮きを見守る');
    scheduleFishing(()=>{
      fishing.deadline=performance.now()+BITE_WINDOW_MS;
      fishStage('bite','💦 食いついた！ いまだ！','✨ いま！ 引き上げる');
      if(typeof navigator.vibrate==='function')navigator.vibrate(80);
      scheduleFishing(()=>missFishing('🐟 あっ、魚に逃げられた！'),BITE_WINDOW_MS);
    },1500+Math.random()*2000);
  },900);
}
function missFishing(message){
  clearTimeout(fishing.timer);fishing.timer=null;fishing.deadline=0;
  fishStage('miss',message,'🎣 もう一度投げる');
}
function fishAction(){
  if(fishing.stage==='ready'||fishing.stage==='caught'||fishing.stage==='miss'){castFishing();return}
  if(fishing.stage==='wait'){missFishing('💦 早すぎた！ 魚が食いつくのを待とう');return}
  if(fishing.stage==='bite'){
    if(performance.now()>fishing.deadline){missFishing('🐟 タイミングが遅かった！');return}
    fishing.deadline=0;clearTimeout(fishing.timer);fishing.timer=null;
    fishStage('reel','ぐぐっ！ 魚を釣り上げているよ！','🎣 釣り上げ中…',true);
    scheduleFishing(()=>{
      give('fish',1);save();updateHud();
      fishStage('caught','🎉 やった！ 魚を1匹釣った！','🎣 もう一匹釣る');
    },900);
  }
}


// House and store are actual navigable 3D rooms in the same WebGL canvas.
const indoor={room:null,original:null,mesh:null,count:0,floor:0,buffer:null,transition:false,sequence:0,walkIn:null};
const roomTargets={
 home:[
  {id:'exit',x:0,z:3.62,r:1.4,icon:'🚪',name:'玄関'},
  {id:'bed',x:-3.10,z:-1.10,r:1.6,icon:'🛏️',name:'ベッド'},
  {id:'dresser',x:3.15,z:-1.28,r:1.6,icon:'🧺',name:'収納棚'},
  {id:'table',x:0,z:-.14,r:1.55,icon:'🔨',name:'作業テーブル'}
 ],
 shop:[
  {id:'exit',x:0,z:3.62,r:1.4,icon:'🚪',name:'出口'},
  {id:'clerk',x:0,z:-1.06,r:1.8,icon:'🐱',name:'店員さん'},
  {id:'seeds',x:-3.05,z:-.4,r:1.5,icon:'🌱',name:'種の棚'},
  {id:'goods',x:3.10,z:-.4,r:1.5,icon:'🧺',name:'買取カウンター'}
 ]
};
function roomWalkable(x,z){
 if(Math.abs(x)>4.56||z>3.86||z< -3.68)return false;
 if(indoor.room==='shop'){
  if(Math.abs(x)<2.24&&z< -1.31&&z> -2.71)return false;
  if(Math.abs(x)>3.60&&z< -.73&&z> -3.44)return false;
 }else if(indoor.room==='home'){
  if(x< -2.35&&z< -1.55&&z> -3.25)return false;
  if(x>2.70&&z< -1.85&&z> -3.61)return false;
  if(Math.abs(x)<.95&&z< -.02&&z> -1.60)return false;
 }
 return true;
}
function loadRoom(room){
 if(!window.KomorebiRooms?.build)throw Error('rooms3d.js is missing');
 const built=window.KomorebiRooms.build(room,MeshBuilder,state);
 indoor.mesh=built.mesh;indoor.count=built.mesh.length/9;indoor.floor=built.floorCount;
 if(gl){
  if(!indoor.buffer)indoor.buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,indoor.buffer);
  gl.bufferData(gl.ARRAY_BUFFER,built.mesh,gl.STATIC_DRAW);
 }
}
function enterRoom(room,door=null){
 if(paused||indoor.room||indoor.transition||!['home','shop'].includes(room))return;
 paused=true;indoor.transition=true;
 const serial=++indoor.sequence;
 indoor.original={x:state.x,z:state.z,angle:state.angle};indoor.walkIn={x:state.x,z:state.z,toX:door?.x??(room==='home'?-6:6),toZ:door?.z??-3.12,start:performance.now()};
 clearWalkInput();
 $('sceneVeilLabel').textContent=room==='shop'?'🚪 お店の中へ…':door?'🚪 森のコテージへ…':'🚪 おうちの中へ…';
 $('sceneVeil').classList.add('active');
 setTimeout(()=>{
  if(serial!==indoor.sequence)return;
  indoor.room=room;indoor.walkIn=null;state.x=0;state.z=2.88;state.angle=0;playerFacing=Math.PI;
  loadRoom(room);camFocus.x=0;camFocus.z=-.35;
  $('roomName').textContent=room==='shop'?'🏪 フリーダム商店':door?'🏡 森のコテージ':'🏡 わたしの家';
  $('roomHud').hidden=false;$('app').classList.add('indoors');
  nearest=findNearby();indoor.transition=false;paused=false;setContext();save();
  setTimeout(()=>{if(serial===indoor.sequence)$('sceneVeil').classList.remove('active')},75);
 },390);
}
function leaveRoom(){
 if(!indoor.room||indoor.transition)return;
 if(!$('roomDialogue').hidden)closeRoomDialogue();
 paused=true;indoor.transition=true;const serial=++indoor.sequence;
 $('sceneVeilLabel').textContent='🚪 島へ出ます…';$('sceneVeil').classList.add('active');
 setTimeout(()=>{
  if(serial!==indoor.sequence)return;
  const p=indoor.original||{x:0,z:3,angle:0};
  indoor.room=null;state.x=p.x;state.z=p.z;state.angle=p.angle;
  indoor.original=null;camFocus.x=state.x;camFocus.z=state.z;
  $('roomHud').hidden=true;$('app').classList.remove('indoors');nearest=findNearby();
  indoor.transition=false;paused=false;setContext();save();
  setTimeout(()=>{if(serial===indoor.sequence)$('sceneVeil').classList.remove('active')},75);
 },390);
}
function drawRoomActors(b,now){
 buildAvatar(b,state.x,state.z,playerFacing,.022+.052*Math.abs(b.stride),false);
 if(indoor.room==='shop')buildAvatar(b,0,-3.24,b.speaking?Math.atan2(state.x,state.z+3.24):Math.sin(b.faceTime*.001)*.09,.01,true);
 for(const t of roomTargets[indoor.room]||[])
  b.sphere(t.x,2.2+Math.sin(now*.004)*.10,t.z,.13,.17,.13,t.id==='exit'?'#bdeedb':'#ffe1a5',4,7);
 if(nearest&&!speech.actor)b.sphere(nearest.x,2.54+Math.sin(now*.003)*.13,nearest.z,.16,.20,.16,'#fff4be',4,7);
}

const randSeed=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296};

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const dist=(x,z,a,b)=>Math.hypot(x-a,z-b);
const colorCache=new Map();
// Outdoor units are shared with streets, doors and the car plant. Interiors
// have their own dollhouse layout. Never scale the world origin or bridge deck.
const WALK_SCALE=.68,NEIGHBOR_SCALE=.74;
function color(hex){if(!colorCache.has(hex)){let n=parseInt(hex.replace('#',''),16);colorCache.set(hex,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]);}return colorCache.get(hex)}
function mulTint(c,f){return c.map(x=>clamp(x*f,0,1))}
function addVec(a,b){return[a[0]+b[0],a[1]+b[1],a[2]+b[2]]}
// Cache the unit sphere lattice; moving residents no longer repeat trigonometry per vertex.
const sphereGridCache=new Map();
function sphereGrid(lat,lon){
 const key=lat+':'+lon;
 if(!sphereGridCache.has(key)){
  const rows=[];
  for(let j=0;j<=lat;j++){
   const phi=-Math.PI/2+j*Math.PI/lat,cp=Math.cos(phi),sp=Math.sin(phi),row=[];
   for(let i=0;i<=lon;i++){const a=i*2*Math.PI/lon;row.push([cp*Math.cos(a),sp,cp*Math.sin(a)]);}
   rows.push(row);
  }
  sphereGridCache.set(key,rows);
 }
 return sphereGridCache.get(key);
}
// Dynamic geometry is consumed by bufferData before the next frame.
// Keep one growable interleaved buffer instead of boxing millions of numbers.
class VertexStream{
 constructor(){this.length=0;this.data=new Float32Array(9*65536)}
 reserve(n){
  if(this.length+n<=this.data.length)return;
  const next=new Float32Array(Math.max(this.length+n,this.data.length*2));
  next.set(this.data);this.data=next;
 }
 vertex(p,n,c){
  const a=this.data,i=this.length;
  a[i]=p[0];a[i+1]=p[1];a[i+2]=p[2];a[i+3]=n[0];a[i+4]=n[1];a[i+5]=n[2];
  a[i+6]=c[0];a[i+7]=c[1];a[i+8]=c[2];this.length+=9;
 }
 triangle(a,b,c){
  const out=this.data,i=this.length;
  for(let k=0;k<9;k++){out[i+k]=a[k];out[i+k+9]=b[k];out[i+k+18]=c[k]}
  this.length+=27;
 }
}
class MeshBuilder{
 constructor(smoothLighting=false,stream=null){this.vertices=stream||[];this.stream=stream;if(stream)stream.length=0;this.transform=null;this.smoothLighting=smoothLighting;this.architectureDetail=false;this.detailFocus=null;this.characterDetail=false;this.actorLod=1}
 setTransform(x=0,y=0,z=0,yaw=0,scale=1){this.transform={x,y,z,scale,c:Math.cos(yaw),s:Math.sin(yaw)}}
 clearTransform(){this.transform=null}
 // A local neck pivot keeps the hair, face paint and hat on the same rigid head.
 tiltHead(pitch,pivot){
  Object.assign(this.transform,{cp:Math.cos(pitch),sp:Math.sin(pitch),pivot});
 }
 point(p){
  const t=this.transform;if(!t)return p;
  let [x,y,z]=p;
  if(t.sp){const dy=y-t.pivot;y=t.pivot+dy*t.cp-z*t.sp;z=dy*t.sp+z*t.cp}
  return [(x*t.c+z*t.s)*t.scale+t.x,y*t.scale+t.y,(-x*t.s+z*t.c)*t.scale+t.z];
 }
 // Colour patches conform to the head ellipsoid. One fan per layer replaces
 // stacks of intersecting spheres that protruded when seen from the side.
 portrait(cx,cy,cz,rx,ry,rz,{time=0,phase=0,gaze=0,talk=false,smile=false,brow='#563630'}={}){
  const animated=time>0,cycle=(time+phase)%7230;
  const blink=animated?Math.max(0,1-Math.min(Math.abs(cycle-1760),Math.abs(cycle-6050))/96):0;
  const open=smile?0:1-blink,ink='#422938',fine=this.actorLod>=.65;
  const at=(u,v,d)=>[cx+u*rx,cy+v*ry,cz+rz*(Math.sqrt(Math.max(.001,1-u*u-v*v))+d)];
  const spot=(u,v,w,h,d,col,n=10)=>{
   const center=at(u,v,d),rgb=color(col);
   let a=at(u+w,v,d);
   for(let i=1;i<=n;i++){
    const angle=2*Math.PI*i/n;
    const next=at(u+w*Math.cos(angle),v+h*Math.sin(angle),d);
    this.tri(center,a,next,rgb);a=next;
   }
  };
  const arc=(u,v,w,h,bend,col)=>{
   const top=(i,s)=>at(u+w*i,v+bend*i*i+s*h*(1-.56*i*i),.025);
   for(let i=-1;i<.99;i+=.4)this.quad(top(i,-1),top(i+.4,-1),top(i+.4,1),top(i,1),col);
  };
  for(const side of [-1,1]){
   const u=.379*side,v=-.035;
   spot(side*.61,-.242,.147,.078,.013,'#ffaba0');
   if(fine)for(const delta of [-.044,.044])spot(side*.61+delta,-.242,.016,.028,.019,'#f37e72',5);
   arc(u,.30+(talk?.04:0),.133,.024,-.048,brow);
   if(open<.27){arc(u,v,.14,.032,smile?-.10:.044,ink);continue}
   spot(u,v,.172,.236*open,.013,ink,14);
   spot(u,v-.020*open,.146,.192*open,.030,'#fff9ea',14);
   const x=u+gaze*.045;
   spot(x,v+.012*open,.126,.201*open,.044,'#4f3030',14);
   spot(x,v-.07*open,.102,.097*open,.054,'#bb713b');
   spot(x,v+.035*open,.092,.128*open,.064,'#342432');
   spot(x-.052,v+.115*open,.048,.054*open,.073,'#ffffff');
   if(fine)spot(x+.055,v-.081*open,.021,.022*open,.074,'#ffe8a5',6);
  }
  const syllable=talk&&animated?.5+.5*Math.sin(time*.017+Math.sin(time*.008)):0;
  if(syllable>.18||smile){
   const h=smile?.114:.054+.068*syllable;
   spot(0,-.40,.146,h,.018,'#8e3d3d',14);
   spot(0,-.40-h*.46,.092,h*.41,.035,'#ff8b7a');
  }else arc(0,-.403,.132,.023,.057,'#843c38');
 }
 tri(a,b,c,col){a=this.point(a);b=this.point(b);c=this.point(c);const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];let normal=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];const len=Math.hypot(...normal)||1;normal=normal.map(n=>n/len);const rgb=typeof col==='string'?color(col):col;if(this.stream){
   this.stream.reserve(27);this.stream.vertex(a,normal,rgb);this.stream.vertex(b,normal,rgb);this.stream.vertex(c,normal,rgb);
  }else for(const p of[a,b,c])this.vertices.push(...p,...normal,...rgb)}
 quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(a,c,d,col)}
 box(x,y,z,w,h,d,col){const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2;const p={a:[x0,y0,z0],b:[x1,y0,z0],c:[x1,y0,z1],d:[x0,y0,z1],e:[x0,y1,z0],f:[x1,y1,z0],g:[x1,y1,z1],h:[x0,y1,z1]};this.quad(p.e,p.h,p.g,p.f,col);this.quad(p.a,p.b,p.c,p.d,col);this.quad(p.h,p.d,p.c,p.g,col);this.quad(p.f,p.b,p.a,p.e,col);this.quad(p.e,p.a,p.d,p.h,col);this.quad(p.g,p.c,p.b,p.f,col)}
 cylinder(x,y,z,r,h,segments,col,rTop=r){if(this.actorLod<1)segments=Math.min(segments,Math.max(5,Math.round(segments*this.actorLod)));const y0=y-h/2,y1=y+h/2;for(let i=0;i<segments;i++){const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;let p=[x+r*Math.cos(a),y0,z+r*Math.sin(a)],q=[x+r*Math.cos(b),y0,z+r*Math.sin(b)],u=[x+rTop*Math.cos(a),y1,z+rTop*Math.sin(a)],v=[x+rTop*Math.cos(b),y1,z+rTop*Math.sin(b)];let c=typeof col==='string'?color(col):col;this.quad(p,u,v,q,c);this.tri([x,y1,z],v,u,c);this.tri([x,y0,z],p,q,c)}}
 // Smooth ellipsoid normals are analytic and point outward, including rotated models.
 smoothSphere(x,y,z,rx,ry,rz,col,lat=6,lon=9,yaw=0,roll=0){
  if(this.actorLod<1){lat=Math.min(lat,Math.max(3,Math.round(lat*this.actorLod)));lon=Math.min(lon,Math.max(5,Math.round(lon*this.actorLod)));}
  const rgb=typeof col==='string'?color(col):col,cs=Math.cos(yaw),sn=Math.sin(yaw),cr=Math.cos(roll),sr=Math.sin(roll),tr=this.transform;
  // Both sinks copy each triangle immediately. Reuse vertex slots across
  // ellipsoids instead of allocating coordinate and normal arrays per sample.
  const slots=this.sphereSlots??=[];const grid=sphereGrid(lat,lon);
  this.stream?.reserve((lat-1)*lon*54);
  const c=tr?.c??1,s=tr?.s??0,tx=tr?.x??0,ty=tr?.y??0,tz=tr?.z??0;
  const scale=tr?.scale??1,cp=tr?.cp??1,sp=tr?.sp??0,pivot=tr?.pivot??0;
  const width=lon+1;
  for(let j=0;j<=lat;j++)for(let i=0;i<=lon;i++){
   const u=grid[j][i],ux=u[0],uy=u[1],uz=u[2];
   const px=ux*rx*cr-uy*ry*sr,py=uy*ry*cr+ux*rx*sr,pz=uz*rz;
   const nx=ux/rx*cr-uy/ry*sr,ny=uy/ry*cr+ux/rx*sr,nz=uz/rz;
   const hx=x+px*cs+pz*sn,hy=y+py-pivot,hz=z-px*sn+pz*cs;
   const zTilt=hy*sp+hz*cp;
   const vx=nx*cs+nz*sn,vz=-nx*sn+nz*cs,normalZ=ny*sp+vz*cp;
   // Rigid rotations preserve length, so normalize in model space.
   const inv=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);
   const v=slots[j*width+i]??=new Array(9);
   v[0]=(hx*c+zTilt*s)*scale+tx;v[1]=(pivot+hy*cp-hz*sp)*scale+ty;v[2]=(-hx*s+zTilt*c)*scale+tz;
   v[3]=(vx*c+normalZ*s)*inv;v[4]=(ny*cp-vz*sp)*inv;v[5]=(-vx*s+normalZ*c)*inv;
   v[6]=rgb[0];v[7]=rgb[1];v[8]=rgb[2];
  }
  for(let j=0;j<lat;j++)for(let i=0;i<lon;i++){
   const k=j*width+i,a=slots[k],b=slots[k+1],d=slots[k+width],e=slots[k+width+1];
   if(this.stream){
    if(j>0)this.stream.triangle(a,e,b);
    if(j<lat-1)this.stream.triangle(a,d,e);
    continue;
   }
   if(j>0)this.vertices.push(...a,...e,...b);
   if(j<lat-1)this.vertices.push(...a,...d,...e);
  }
 }
 sphere(x,y,z,rx,ry,rz,col,lat=6,lon=9){if(this.smoothLighting){
  const t=this.transform,f=this.detailFocus;
  if(this.characterDetail&&Math.max(rx,ry,rz)<.16){lat=Math.min(lat,5);lon=Math.min(lon,8);}
  if(this.characterDetail&&t&&f&&Math.max(rx,ry,rz)>=.28&&Math.hypot(t.x-f.x,t.z-f.z)<8){lat=Math.max(lat,10);lon=Math.max(lon,14);}
  return this.smoothSphere(x,y,z,rx,ry,rz,col,lat,lon);
 }if(this.actorLod<1){lat=Math.min(lat,Math.max(3,Math.round(lat*this.actorLod)));lon=Math.min(lon,Math.max(5,Math.round(lon*this.actorLod)));}const c=typeof col==='string'?color(col):col;for(let j=0;j<lat;j++){const phi0=-Math.PI/2+j*Math.PI/lat,phi1=-Math.PI/2+(j+1)*Math.PI/lat;for(let i=0;i<lon;i++){const a=i*2*Math.PI/lon,b=(i+1)*2*Math.PI/lon;const p=(phi,theta)=>[x+Math.cos(phi)*Math.cos(theta)*rx,y+Math.sin(phi)*ry,z+Math.cos(phi)*Math.sin(theta)*rz];const pp=p(phi0,a),qq=p(phi0,b),rr=p(phi1,b),ss=p(phi1,a);const tone=0.99+0.023*Math.sin(i*5+j*7);const cc=mulTint(c,tone);if(j>0)this.tri(pp,rr,qq,cc);if(j<lat-1)this.tri(pp,ss,rr,cc)}}}
 ellipseDisc(x,y,z,rx,rz,c,seg=36){for(let i=0;i<seg;i++){const a=i*2*Math.PI/seg,b=(i+1)*2*Math.PI/seg;this.tri([x,y,z],[x+rx*Math.cos(b),y,z+rz*Math.sin(b)],[x+rx*Math.cos(a),y,z+rz*Math.sin(a)],c)}}
 roof(x,y,z,w,d,h,col){const e=.12,xl=x-w/2-e,xr=x+w/2+e,zf=z+d/2+e,zb=z-d/2-e,yt=y+h;const shade=mulTint(color(col),.87);this.quad([xl,y,zf],[x,yt,zf],[x,yt,zb],[xl,y,zb],col);
  this.quad([x,yt,zf],[xr,y,zf],[xr,y,zb],[x,yt,zb],shade);
  this.tri([xl,y,zf],[xr,y,zf],[x,yt,zf],col);this.tri([xr,y,zb],[xl,y,zb],[x,yt,zb],shade)
  if(this.architectureDetail){
   const tone=mulTint(color(col),.79),highlight=mulTint(color(col),1.08);
   // Raised ridge cap and eaves, plus broad tile courses offset from the roof plane.
   this.box(x,yt+.045,z,.15,.11,d+.24,highlight);
   this.box(xl,y-.045,z,.11,.15,d+.24,tone);this.box(xr,y-.045,z,.11,.15,d+.24,tone);
   const half=w/2+e;
   for(const side of [-1,1])for(let k=1;k<=5;k++){
    const t=k/6,s=t+.018,xa=x+side*half*t,xb=x+side*half*s;
    const ya=yt-h*t+.025,yb=yt-h*s+.025;
    this.quad([xa,ya,z-side*(d/2+e)],[xa,ya,z+side*(d/2+e)],[xb,yb,z+side*(d/2+e)],[xb,yb,z-side*(d/2+e)],tone);
   }
   // Narrow colored fascia on the two gable faces.
   for(const side of [-1,1]){
    const face=z+side*(d/2+e+.018);
    this.box(x,y+.042,face,w+.24,.084,.072,tone);
   }
  }
 }
 facadeDetails(x,z,w,d,levels,firstY,spacing,windowHeight=.65){
  if(!this.architectureDetail)return;
  const columns=Math.max(1,Math.min(3,Math.floor(d/1.55))),frame='#f2eddf',glass='#8ebac5',tint='#b6d8dc';
  for(let f=0;f<levels;f++){
   const yy=firstY+f*spacing;
   for(const side of [-1,1])for(let j=0;j<columns;j++){
    const zz=z+(j-(columns-1)/2)*(d-.65)/columns,xx=x+side*(w/2+.028);
    this.box(xx,yy,zz,.07,windowHeight+.13,.73,frame);
    this.box(xx+side*.052,yy,zz,.055,windowHeight,.55,glass);
    this.box(xx+side*.083,yy+.018,zz,.035,.045,.56,frame);
    this.box(xx+side*.087,yy+.13,zz-.13,.035,windowHeight*.44,.085,tint);
   }
   for(const off of [-w*.22,w*.22]){
    const zz=z-d/2-.04,xx=x+off;
    this.box(xx,yy,zz,.77,windowHeight+.13,.075,frame);
    this.box(xx,yy,zz-.058,.56,windowHeight,.055,glass);
    this.box(xx,yy,zz-.085,.043,windowHeight,.025,frame);
   }
  }
 }
 leaf(x,y,z,scale,c){this.tri([x-scale,y,z],[x,y+scale*.75,z],[x+scale,y,z],c);this.tri([x,y+scale*.75,z],[x,y,z-scale*.42],[x+scale,y,z],c)}
 toFloat(){return this.stream?this.stream.data.subarray(0,this.stream.length):new Float32Array(this.vertices)}
}
// Legacy tree location indexes are retained for backwards-compatible save interpretation;
// those IDs never render or block movement. Decorative groves have their own layout.
const trees=[
 {x:-10.2,z:-7.0,type:'fruit'}, {x:-10.8,z:-2.1,type:'pine'},{x:-10.8,z:2.0,type:'fruit'},
 {x:-9.4,z:8.4,type:'pine'},{x:-3.8,z:-8.7,type:'fruit'},{x:-1.1,z:-8.5,type:'pine'},
 {x:2.2,z:-9.2,type:'fruit'},{x:9.7,z:-7.8,type:'pine'},{x:10.7,z:-3.1,type:'fruit'},
 {x:10.4,z:1.6,type:'pine'},{x:10.2,z:8.1,type:'fruit'},{x:1.7,z:8.5,type:'pine'},
 {x:-2.7,z:8.4,type:'fruit'},{x:-11.6,z:6.8,type:'fruit'}, {x:3.4,z:2.4,type:'fruit'}
];
trees.push(...EXPANSION.trees);
REDEVELOPMENT.clearTrees(trees);
SEA.clearStationTrees(trees);
const shells=[{x:-11.2,z:4.6},{x:-8.6,z:-1.2},{x:8.8,z:8.8},{x:11.4,z:4.5}];
shells.push(...EXPANSION.shells);
const farmPlots=[{x:5.0,z:6.0},{x:6.6,z:6.0},{x:8.2,z:6.0}];
// Tree-free resources occupy small, accessible spots. Indexes >=100 avoid
// collisions with historical tree IDs in existing save data.
const resourceSpots=[
 {x:-3.10,z:2.35,type:'fruit',name:'果物のかご'},
 {x:3.75,z:3.05,type:'fruit',name:'果物のかご'},
 {x:-4.35,z:-10.85,type:'lumber',name:'建設資材置き場'},
 {x:10.25,z:1.35,type:'lumber',name:'建設資材置き場'}
];
function resourceCollected(i){return state.harvested.includes(100+i)}
function drawSupplyStations(b){
 for(const p of resourceSpots){
  if(p.type==='fruit'){
   b.box(p.x,.18,p.z,1.03,.34,.81,'#b18c6b');
   b.box(p.x,.36,p.z,1.12,.09,.90,'#d3b18a');
   b.box(p.x,.10,p.z,1.09,.08,.90,'#987854');
  }else{
   b.box(p.x,.105,p.z,1.45,.18,1.05,'#9f8265');
   for(const off of [-.41,.41])b.box(p.x+off,.035,p.z,.16,.10,1.08,'#b39c7d');
  }
 }
}
function drawAvailableSupplies(b){
 resourceSpots.forEach((p,i)=>{
  if(resourceCollected(i))return;
  if(p.type==='fruit'){
   for(const [dx,dz,col] of [[-.33,0,'#ec9a79'],[0,-.14,'#f4c05b'],[.31,.10,'#e98b80'],[-.08,.18,'#f3b65e']])
    b.sphere(p.x+dx,.53,p.z+dz,.16,.15,.16,col,4,6);
  }else{
   for(let row=0;row<2;row++)for(let j=0;j<3;j++)
    b.box(p.x+(j-1)*.38,.28+row*.21,p.z,.35,.18,.78,'#d7be92');
  }
 });
}

// Water once per game day; first watering accelerates a planted crop by one day.
const watering={active:false,index:-1,startedAt:0,duration:1700,token:0,timer:null};
function cropGrowth(f){return Math.max(0,state.day-f.day)+(f.wateredEver?1:0)}
function plotActionLabel(i){
 const f=state.farm[i];
 if(!f)return '🌱 種をまく';
 if(cropGrowth(f)>=2)return '🥕 収穫する';
 return f.wateredDay===state.day?'💦 水やり済み':'💧 水をあげる';
}
function finishWatering(token=watering.token){
 if(!watering.active||token!==watering.token)return;
 clearTimeout(watering.timer);watering.timer=null;watering.active=false;watering.index=-1;
 paused=false;$('actionBtn').disabled=false;
 nearest=findNearby();setContext();save();
 showToast('💧 水やりできたよ！ にんじんが少し早く育つよ');
}
function beginWatering(i){
 const f=state.farm[i];
 if(paused||indoor.room||!f||cropGrowth(f)>=2||f.wateredDay===state.day)return false;
 clearWalkInput();
 document.querySelectorAll('[data-dir]').forEach(el=>el.classList.remove('pressed'));
 watering.token++;const token=watering.token;
 clearTimeout(watering.timer);
 watering.active=true;watering.index=i;watering.startedAt=performance.now();
 const p=farmPlots[i];playerFacing=Math.atan2(p.x-state.x,p.z-state.z);
 paused=true;
 f.wateredDay=state.day;f.wateredEver=true;save();
 $('interactHint').textContent='💧 ジョウロで畑に水をあげているよ！';
 $('actionBtn').textContent='💦 水やり中…';$('actionBtn').disabled=true;
 watering.timer=setTimeout(()=>finishWatering(token),watering.duration);
 return true;
}


// Moko wanders around the open plaza, never inside buildings.
// Its transient movement does not change the existing localStorage save format.
let mokoPose=MOKO.poseAt(0,DAYLIGHT.phaseOf(state.timeMinutes).id);
let mokoHold=null,mokoGiftToday=false,mokoConversation=0;
const mokoThing={id:'moko',x:mokoPose.x,z:mokoPose.z,r:1.75,icon:'🌿',name:'モコ'};
function updateMoko(now){
 if(indoor.room)return;
 const phase=DAYLIGHT.phaseOf(state.timeMinutes).id;
 mokoPose=MOKO.poseAt(now,phase,mokoHold);
 mokoThing.x=mokoPose.x;mokoThing.z=mokoPose.z;
 if(speechAnchors.moko){
  speechAnchors.moko[0]=mokoPose.x;
  speechAnchors.moko[1]=(2.37+mokoPose.bob)*NEIGHBOR_SCALE;
  speechAnchors.moko[2]=mokoPose.z;
 }
}

const things=[{id:'home',x:-6,z:-2.4,r:2.05,icon:'🏡',name:'わたしの家の入口'}, {id:'shop',x:6,z:-2.4,r:2.05,icon:'🏪',name:'フリーダム商店の入口'}, {id:'npc',x:1.9,z:.9,r:2.2,icon:'🐱',name:'住民のミミ'}, mokoThing, {id:'pond',x:-7,z:6,r:3.5,icon:'🎣',name:'おさかな池'}, ...farmPlots.map((p,i)=>({id:'plot'+i,x:p.x,z:p.z,r:1.55,icon:'🥕',name:'畑 '+(i+1)})),...resourceSpots.map((p,i)=>({id:'resource'+i,x:p.x,z:p.z,r:1.70,icon:p.type==='fruit'?'🧺':'📦',name:p.name})),...shells.map((p,i)=>({id:'shell'+i,x:p.x,z:p.z,r:1.5,icon:'🐚',name:'貝がら'})),...EXPANSION.places,REDEVELOPMENT.marker,...SEA.stations,...SEA.places,...INDUSTRY.places,...KART.places,...(BATTLE.marker?[BATTLE.marker]:[])];
function hasResource(t){if(t.id.startsWith('resource'))return !resourceCollected(Number(t.id.slice(8)));if(t.id.startsWith('shell'))return !state.shells.includes(Number(t.id.slice(5)));return true}
function findNearby(){if(!indoor.room){const station=SEA.nearestStation(state.x,state.z);if(station)return station;
 // The whole viewing apron around the rocket is an active control area.
 // Previous tiny marker radius left players beside the tower with '調べる'.
 if(window.KomorebiSpaceport&&dist(state.x,state.z,SPACE.pad.x,SPACE.pad.z)<10.5)return SPACE.marker;
 }let selected=null,best=1.2;for(const o of indoor.room?roomTargets[indoor.room]:things){if(!hasResource(o))continue;const d=dist(state.x,state.z,o.x,o.z)/o.r;if(d<best){best=d;selected=o}}return selected}
// Share bounds between static geometry and both nighttime light passes.
const villageHouses=[[-6,-5,3.7,3,3.4],[6,-5,4.4,3,3.45]].map(([x,z,w,h,d],i)=>({
 x,z,w,d,spec:[x,z,w,h,d],building:[w/2+.35,h+.95,d/2+.45],shop:i===1
}));
function buildHouse(b,x,z,shop=false){const walls=shop?'#ffdcaa':'#fce5b9',roof=shop?'#237b81':'#d55137';const w=shop?4.4:3.7,d=shop?3.45:3.4;b.box(x,.98,z,w,1.88,d,walls);b.roof(x,1.91,z,w,d,1.64,roof);b.box(x,.89,z+d/2+.035,1.0,1.78,.095,shop?'#6b958b':'#a37b57');b.box(x,.8,z+d/2+.1,.68,.89,.12,shop?'#d0e8de':'#bd9b73');b.sphere(x+.31,1.07,z+d/2+.22,.07,.07,.07,'#f8d183');for(const xoff of[-w*.33,w*.33]){b.box(x+xoff,1.20,z+d/2+.075,.7,.68,.12,'#fffef2');b.box(x+xoff,1.20,z+d/2+.15,.48,.47,.06,'#8dc8d0');b.box(x+xoff,1.20,z+d/2+.188,.08,.48,.05,'#fffdf2')}
 if(shop){b.box(x,.18,z+d/2+1.0,4.9,.14,1.5,'#e6c693')} else {b.cylinder(x+1.15,3.2,z-.8,.25,1.3,8,'#d7baa0');b.box(x+1.15,3.8,z-.8,.58,.16,.58,'#bd8984')}
 if(b.architectureDetail){
  b.facadeDetails(x,z,w,d,1,1.20,1.7,.63);
  ART?.facade(b,x,z,w,d,shop);
  const trim=shop?'#eef3df':'#f9edd6';
  for(const side of [-1,1]){
   b.box(x+side*(w/2-.055),1.01,z+d/2+.047,.105,1.83,.07,trim);
   b.box(x+side*w*.33,.865,z+d/2+.21,.85,.105,.24,'#c59c79');
   b.box(x+side*w*.33,1.20,z+d/2+.22,.48,.055,.035,'#fffdf2');
  }
  b.box(x,.27,z+d/2+.04,w,.17,.09,'#c9b69c');
  b.box(x,1.805,z+d/2+.14,1.18,.10,.24,trim);
 }
 for(let i=0;i<3;i++){b.box(x,0.10+((2-i)*.105),z+d/2+.35+i*.36,1.5,.15,.43,'#d2ae86')}
}
function buildBench(b,x,z){
 for(let i=0;i<3;i++)b.box(x,.57,z+(i-1)*.216,1.98,.105,.19,'#cb8250');
 for(const h of [.81,1.06])b.box(x,h,z-.31,1.95,.205,.10,'#d78f5a');
 for(const q of [-.76,.76]){
  b.box(x+q,.55,z-.355,.11,1.12,.11,'#36716a');
  b.box(x+q,.26,z+.19,.13,.55,.13,'#36716a');
  b.box(x+q,.48,z,.13,.13,.68,'#36716a');
 }
}
let detailedBridge=false;
let softwareGroundCount=0,softwareTerrainCount=0,softwareSandCount=0,softwareSeaCount=0,softwareOceanCount=0;
let staticChunks=[];
function buildStatic(){const b=new MeshBuilder(!!battleSession?.active);b.architectureDetail=!battleSession?.active&&useEnhancedGraphics();if(battleSession?.active){staticChunks=[];softwareOceanCount=softwareSeaCount=softwareSandCount=softwareTerrainCount=softwareGroundCount=0;BATTLE.drawBattleScene(b);return b.toFloat();}
 // Water plane, pale sandy shoreline, raised oval island.
 b.box(19,-.67,0,270,.20,240,'#79c5c8');softwareOceanCount=b.vertices.length/9;
 if(visualDetail&&NATURE)for(const shore of shorelines)NATURE.drawShore(b,shore);
 softwareSeaCount=b.vertices.length/9;
 const land=(rx,rz,y,edgeBottom,topCol,sideCol,seed)=>{const seg=52,arr=[];const ox=EXPANSION.landCenter?.x||0,oz=EXPANSION.landCenter?.z||0;for(let k=0;k<seg;k++){const a=2*Math.PI*k/seg;const wobble=1+Math.sin(a*7+seed)*.017+Math.cos(a*11+seed)*.012;arr.push([ox+Math.cos(a)*rx*wobble,oz+Math.sin(a)*rz*wobble])}for(let k=0;k<seg;k++){const p=arr[k],q=arr[(k+1)%seg];b.tri([ox,y,oz],[q[0],y,q[1]],[p[0],y,p[1]],topCol);b.quad([p[0],y,p[1]],[q[0],y,q[1]],[ox+(q[0]-ox)*.98,edgeBottom,oz+(q[1]-oz)*.98],[ox+(p[0]-ox)*.98,edgeBottom,oz+(p[1]-oz)*.98],sideCol)}};
 land(...EXPANSION.sand,-.19,-.57,'#f3dfaa','#ddbc83',4);softwareSandCount=b.vertices.length/9;
 land(...EXPANSION.grass,-.045,-.29,'#9ed88d','#81b875',1);
 SEA.drawTerrain(b);
 if(KART.drawBase)KART.drawBase(b);else KART.drawTerrain(b);
 softwareTerrainCount=b.vertices.length/9;
 // Pastel paths.
 b.box(0,-.015,-3.2,15.9,.07,1.65,'#e9d4ab');b.box(0,-.012,0.1,1.55,.06,9.2,'#e9d4ab');
 b.box(-5.8,-.01,-4.2,1.60,.07,3,'#e9d4ab');b.box(5.9,-.01,-4.2,1.60,.07,3,'#e9d4ab');
 // Town square center.
 b.cylinder(0,.018,-2.45,1.62,.07,16,'#f7e8c2');b.cylinder(0,.16,-2.45,.80,.3,12,'#e2c699');b.cylinder(0,.325,-2.45,.66,.055,22,'#51cdd1');
 b.cylinder(0,.59,-2.45,.16,.49,10,'#f7deab',.105);
 b.cylinder(0,.86,-2.45,.22,.18,14,'#e4b976',.43);
 b.cylinder(0,.963,-2.45,.38,.025,14,'#79eded');
 b.sphere(0,1.066,-2.45,.135,.15,.135,'#fff3ca',5,8);
 b.ellipseDisc(0,.016,4.7,.77,.76,'#e9d4ab',24);
 // Pond.
 b.ellipseDisc(-7,.025,6,3.05,2.34,'#d7e2b2',32);b.ellipseDisc(-7,.045,6,2.73,2.03,'#78bfcd',32);
 if(!b.architectureDetail||!WATER){
 b.ellipseDisc(-6.44,.052,5.4,.9,.42,'#addfe2',18);b.ellipseDisc(-7.65,.055,6.55,.6,.21,'#a6d9da',18);
 for(let i=0;i<12;i++){const a=i/12*Math.PI*2;b.sphere(-7+2.9*Math.cos(a),.17,6+2.18*Math.sin(a),.29,.19,.32,i%2?'#e1daa4':'#f5e6b9',4,6)}
 }
 EXPANSION.ground(b);
 WORKS?.ground(b,state.civic);
 softwareGroundCount=b.vertices.length/9;
 // Houses and fenced gardens.
 b.foregroundBuildings=villageHouses.map(({spec,x,z,shop})=>({
  spec,draw:()=>buildHouse(b,x,z,shop)
 }));
 for(let i=0;i<6;i++){b.box(-8.25+i*.8,.32,-8.10,.10,.58,.13,'#f8eed4');b.box(3.7+i*.8,.32,-8.0,.10,.58,.13,'#f8eed4')}
 b.box(-6.25,.34,-8.08,4.3,.11,.10,'#f8eed4');b.box(5.7,.33,-7.99,4.3,.11,.10,'#f8eed4');
 const rnd=randSeed(37489); // Rebuilds after a battle must not relocate flowers.
 drawSupplyStations(b);
 if(b.architectureDetail){
  ART?.garden(b,climate);
  if(NATURE)WATER?.landscape(b,shorelines[0],NATURE.coastPoint);
 }
 if(southLight)WATER.lighthouse(b);
 const reserved=(x,z)=>dist(x,z,-6,-5)<4.4||dist(x,z,6,-5)<4.9||dist(x,z,-7,6)<3.7||dist(x,z,6.6,6)<3.4||dist(x,z,0,-2.5)<2.5;
 for(let i=0;i<125;i++){const x=(rnd()-.5)*24,z=(rnd()-.5)*20;if((x*x/154+z*z/103)>1||reserved(x,z)||Math.abs(x)<1.15||Math.abs(z+3.2)<1)continue;
 if(b.architectureDetail&&ART){ART.flower(b,x,-.03,z,climate.flowers[i%3]);continue}const c=['#faf7e7','#ffd99a','#ecbad0','#bad5fd','#ffe6f3'][Math.floor(rnd()*5)];const r=.09+rnd()*.06;b.cylinder(x,.12,z,.025,.24,4,'#619b69');b.sphere(x,.28,z,r,r*.72,r,c,4,5)}
 for(let i=0;i<42;i++){const x=(rnd()-.5)*24,z=(rnd()-.5)*19;if((x*x/155+z*z/105)>1||reserved(x,z)||Math.abs(x)<1.15||Math.abs(z+3.2)<1)continue;b.sphere(x,.12,z,.20+rnd()*.12,.11+rnd()*.09,.18+rnd()*.12,rnd()>.5?'#8bba75':'#74b072',4,5)}
 for(const p of[[-10,-4],[-9,-7],[-1,7],[2,-6],[10,5],[4,9]]){b.sphere(p[0],.19,p[1],.42,.35,.35,'#c6c9a9',5,7)}
 // Mailbox outside the player's house.
 b.cylinder(-3.55,.56,-4.2,.10,1.12,6,'#8d8364');b.box(-3.55,1.21,-4.2,.67,.49,.45,'#e99984');b.box(-3.55,1.19,-3.96,.48,.12,.04,'#f8e2be');
 // Farm beds at the eastern side of the island.
 b.box(6.57,.06,5.98,5.15,.20,2.16,'#d9bf91');farmPlots.forEach((p,i)=>{b.box(p.x,.16,p.z,1.13,.09,1.35,'#8e6750');for(let j=0;j<3;j++){b.box(p.x,.211,p.z-.45+j*.45,1.0,.035,.08,'#a47e5b')}});
 b.box(6.6,.24,7.65,5.65,.14,.12,'#e4cf9f');for(let i=0;i<5;i++){b.box(3.85+i*1.4,.43,7.65,.11,.51,.12,'#e4cf9f')}
 // Stump near the town square.
 b.cylinder(-2.4,.18,1.7,.62,.36,9,'#b18b61');b.cylinder(-2.4,.37,1.7,.53,.035,9,'#efcd95');
 detailedBridge=b.architectureDetail&&!!WATER;
 EXPANSION.objects(b);
 WORKS?.draw(b,state.civic);
 REDEVELOPMENT.drawStatic(b,state.redevelopmentProgress);
 SEA.drawStatic(b);
 BATTLE.drawStatic(b);
 // Keep the circuit in its own cached mesh range. A walk on the home
 // island should not put a motorway between the beach and the horizon.
 const courseStart=b.vertices.length;
 KART.drawTrack?.(b);
 KART.drawStatic(b);
 const start=b.vertices.length;
 const houses=b.foregroundBuildings.map(({spec:[x,z,w,h,d],draw})=>{
  const first=b.vertices.length/9;
  draw();
  return {first,count:b.vertices.length/9-first,x,y:(h+1.2)/2,z,
   radius:Math.hypot(w/2+.6,(h+1.2)/2,d/2+.6),building:[w/2+.35,h+.95,d/2+.45]};
 });
 const crowns=b.architectureDetail?ART?.trees(b,climate):null;
 const fixtures=visualDetail?NIGHT_LIGHTS?.drawFixtures(b):null;
 const data=b.toFloat();if(!SCENE_OPT){staticChunks=[];return data;}const packed=SCENE_OPT.partition(data.subarray(0,courseStart),softwareGroundCount);
 const track=SCENE_OPT.partition(data.subarray(courseStart,start),0);
 data.set(packed.data);data.set(track.data,courseStart);
 for(const c of track.chunks){c.first+=courseStart/9;c.course=true;}
 staticChunks=packed.chunks.concat(track.chunks,houses,crowns||[],fixtures||[]);
 return data;}
function buildAvatar(b,x,z,yaw,bob=0,npc=false,floorY=0,scale=1){
 const gait=npc?0:(b.stride||0),time=b.faceTime||0,sec=time*.001;
 const talking=npc&&b.speaking,phase=npc?2.1:0;
 const near=!!b.detailFocus&&Math.hypot(x-b.detailFocus.x,z-b.detailFocus.z)<8;
 const fine=near&&b.actorLod>=.65,animated=time>0;
 const breath=animated?.014*Math.sin(2.62*sec+phase):0;
 const glance=animated&&!talking&&!b.listening?Math.sin(1.3*sec+phase)*Math.pow(Math.max(0,Math.sin(.81*sec+phase)),3):0;
 const greeting=talking&&animated?Math.max(0,1-(b.speechAge||0)/1800):0;
 const lift=Math.sin(greeting*Math.PI);
 const tunic=npc?'#e57379':(['#168678','#d45d41','#7662b4'][state.outfit||0]||'#168678');
 const hair=npc?'#8d422b':'#492b26',fringe=npc?'#ad5432':'#623a2c',skin='#ffdbb7',cream='#fff5d9';
 const accent=npc?'#b63b51':'#215c5c',trim='#ffbe55',boot=npc?'#99483c':'#304f63';
 // The negative red tag selects the soft cel shader only on the island characters.
 const ell=(x,y,z,rx,ry,rz,c,roll=0)=>{
  const rgb=color(c),r=Math.max(rx,ry,rz);
  const lat=r>=.45?(near?14:10):r>=.27?7:r>=.10?5:4;
  const lon=r>=.45?(near?22:16):r>=.27?12:r>=.10?9:7;
  b.smoothSphere(x,y,z,rx,ry,rz,[-1-rgb[0],rgb[1],rgb[2]],lat,lon,0,roll);
 };
 b.setTransform(x,floorY,z,yaw,scale);
 const rise=bob+breath;
 for(const s of [-1,1]){
  const swing=.189*gait*s,foot=.095*Math.max(0,s*(b.stepLift||0));
  ell(s*.174,.35+foot*.62,swing*.5,.131,.246,.14,skin);
  ell(s*.174,.229+foot,swing,.14,.135,.15,cream);
  ell(s*.174,.294+foot,swing,.147,.04,.151,tunic);
  ell(s*.174,.084+foot,swing+.066,.177,.082,.239,'#f6d9a5');
  ell(s*.174,.146+foot,swing+.064,.177,.118,.228,boot);
  if(fine){
   ell(s*.174,.156+foot,swing+.203,.15,.072,.102,cream);
   for(const d of [0,.061])ell(s*.174,.249+foot-d*.3,swing+.09+d,.088,.016,.023,cream);
  }
  ell(s*.171,.547+rise*.48,swing*.25,.189,.19,.212,npc?'#95415c':'#956040');
  ell(s*.174,.458+rise*.48,swing*.32,.19,.067,.214,npc?'#c9576b':'#dd9959');
 }
 ell(0,.975+rise,0,.394,.427,.289,tunic);
 ell(0,.729+rise,0,.38,.126,.274,accent);
 ell(0,.778+rise,.012,.388,.108,.28,tunic);
 if(npc){
  b.cylinder(0,.716+rise,0,.454,.35,20,'#d1576b',.31);
  b.cylinder(0,.565+rise,0,.465,.056,20,cream,.45);
  ell(0,.867+rise,.192,.336,.269,.128,cream);
 }else{
  // Leather day pack, rolled flap, brass clasp and a half-sun patch.
  ell(0,.972+rise,-.307,.354,.363,.176,'#874428');
  ell(0,.968+rise,-.363,.323,.325,.15,'#bd6836');
  ell(0,1.107+rise,-.432,.325,.177,.113,'#e49749');
  ell(0,.959+rise,-.529,.057,.079,.027,'#753a29');
  ell(0,.954+rise,-.554,.034,.035,.013,trim);
  if(b.actorLod>=.65){
   ell(0,.807+rise,-.482,.17,.091,.035,'#9a482d');
   ell(0,.821+rise,-.514,.052,.046,.011,trim);
   ell(0,.794+rise,-.524,.084,.012,.008,cream);
  }
 }
 for(const s of [-1,1]){
  const wave=npc&&s===1?lift:0,side=.447+.202*wave,reach=.025-.205*gait*s+.115*wave;
  const handY=.78+rise+.73*wave;
  ell(s*.377,1.123+rise+.05*wave,reach*.23,.163,.19,.171,npc?cream:tunic,s*.26);
  ell(s*.423,1.036+rise+.084*wave,reach*.39,.148,.093,.155,cream,s*.27);
  ell(s*(side+.414)*.5,(handY+1.042+rise)*.5,reach*.69,.116,.18,.129,skin,s*(.12-.77*wave));
  ell(s*(side+.065*wave*Math.sin(sec*17)),handY,reach,.131,.133,.134,skin);
  if(fine)ell(s*(side-.078),handY+.03,reach+.086,.06,.076,.06,skin);
  if(!npc){
   ell(s*.258,1.069+rise,.19,.055,.26,.059,'#89452a',-s*.16);
   ell(s*.239,.984+rise,.251,.06,.039,.02,trim);
  }
  ell(s*.118,1.238+rise,.228,.167,.103,.079,cream,s*.47);
  ell(s*.067,1.077+rise,.304,.045,.116,.033,trim,s*.35);
 }
 ell(0,1.159+rise,.315,.066,.066,.04,npc?accent:trim);
 for(const height of [.875,.963])ell(0,height+rise,.3,.025,.025,.017,npc?accent:cream);
 ell(0,1.373+rise,0,.155,.165,.153,skin);
 b.setTransform(x,floorY+rise*scale,z,yaw+.15*glance+.034*gait,scale);
 const nod=animated&&talking?.045*Math.sin(sec*7):0;
 b.tiltHead(b.watchingSky&&!npc?-.39:-.079+nod+.028*Math.abs(gait),1.37);
 ell(0,1.871,-.093,.555,.532,.474,hair);
 ell(0,1.791,.088,.536,.495,.472,skin);
 b.portrait(0,1.791,.088,.536,.495,.472,{time,phase:npc?2780:0,gaze:glance,talk:talking,smile:lift>.75,brow:hair});
 ell(0,1.682,.554,.036,.028,.021,'#ea9873');
 for(const s of [-1,1]){
  ell(s*.509,1.693,.073,.1,.134,.095,skin);
  ell(s*.534,1.693,.14,.045,.067,.029,'#f3a389');
  ell(s*.451,1.966,.146,.116,.266,.248,hair,s*.1);
  ell(s*.462,1.936,.267,.077,.221,.114,fringe,s*.18);
  if(npc){
   ell(s*.407,2.176,-.173,.221,.219,.21,hair);
   ell(s*.405,2.205,-.126,.204,.192,.194,fringe);
   ell(s*.436,2.133,.039,.122,.064,.057,'#ffba56',s*.48);
   ell(s*.523,1.607,.127,.041,.057,.04,trim);
  }
 }
 // Layered, swept bangs sit below the hat, clear of the eyebrow line.
 ell(-.289,2.092,.317,.151,.215,.129,hair,-.79);
 ell(-.12,2.116,.359,.151,.24,.113,fringe,-.99);
 ell(.118,2.138,.355,.137,.193,.106,hair,-.70);
 ell(.293,2.112,.305,.159,.219,.128,fringe,.75);
 if(!npc){
  for(const s of [-1,1]){
   ell(s*.331,1.736,-.392,.126,.206,.075,hair,-s*.29);
   ell(s*.147,1.645,-.458,.128,.168,.063,hair,-s*.22);
  }
  // Wide woven brim, ocean-coloured ribbon and a five-petal beach daisy.
  b.cylinder(0,2.204,-.045,.657,.055,32,'#c48745',.674);
  b.cylinder(0,2.242,-.045,.681,.045,32,'#ffd48b',.651);
  b.cylinder(0,2.274,-.045,.64,.023,32,'#f6bf68',.54);
  ell(0,2.342,-.043,.454,.21,.446,'#ffd17b');
  b.cylinder(0,2.339,-.045,.493,.104,32,accent,.475);
  b.cylinder(0,2.392,-.045,.475,.018,32,'#66bd9b',.457);
  if(fine)for(let i=0;i<22;i++){
   const a=i*Math.PI/11;
   ell(.563*Math.cos(a),2.289,.563*Math.sin(a)-.045,.017,.007,.012,'#ffe2a1');
  }
  for(let i=0;i<5;i++){
   const a=2*Math.PI*i/5;
   ell(.298+.081*Math.sin(a),2.396+.081*Math.cos(a),.379-.05*Math.sin(a),.047,.069,.041,cream,-a);
  }
  ell(.305,2.396,.423,.061,.063,.048,'#ff9d24');
 }
 b.clearTransform();
}

function fishingSegment(b,a,c,r,col){
  const vx=c[0]-a[0],vz=c[2]-a[2],length=Math.hypot(vx,vz)||1;
  const nx=Math.abs(vz/length)>.05?vz/length:1;
  const nz=Math.abs(vz/length)>.05?-vx/length:0;
  b.quad([a[0]+nx*r,a[1],a[2]+nz*r],[c[0]+nx*r,c[1],c[2]+nz*r],
         [c[0]-nx*r,c[1],c[2]-nz*r],[a[0]-nx*r,a[1],a[2]-nz*r],col);
  b.quad([a[0],a[1]+r,a[2]],[c[0],c[1]+r,c[2]],
         [c[0],c[1]-r,c[2]],[a[0],a[1]-r,a[2]],col);
}
function fishingRing(b,x,z,r,col){
  const width=.036,y=.085;
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8,c=(i+1)*Math.PI/8;
    b.quad([x+Math.cos(a)*r,y,z+Math.sin(a)*r],
      [x+Math.cos(c)*r,y,z+Math.sin(c)*r],
      [x+Math.cos(c)*(r+width),y,z+Math.sin(c)*(r+width)],
      [x+Math.cos(a)*(r+width),y,z+Math.sin(a)*(r+width)],col);
  }
}
function buildFishingGeometry(b,now){
  if(fishing.stage==='idle')return;
  const age=Math.max(0,now-fishing.stageAt);
  const dx=-7-state.x,dz=6-state.z;
  const d=Math.hypot(dx,dz)||1,fx=dx/d,fz=dz/d;
  // The bobber lands safely inside the pond; keep it in the original 3D scene.
  const tx=-7-fx*.78,tz=6-fz*.65;
  const hand=[state.x+fx*.34*WALK_SCALE,1.25*WALK_SCALE,state.z+fz*.34*WALK_SCALE];
  const progress=fishing.stage==='cast'?clamp(age/900,0,1):1;
  const ease=1-Math.pow(1-progress,3);
  const tip=[hand[0]+fx*(.5+1.12*ease),hand[1]+1.40+Math.sin(ease*Math.PI)*.64,hand[2]+fz*(.5+1.12*ease)];
  fishingSegment(b,hand,tip,.055,'#b98754');
  let bx=hand[0]+(tx-hand[0])*ease,bz=hand[2]+(tz-hand[2])*ease;
  let by=.19+(fishing.stage==='cast'?Math.sin(progress*Math.PI)*1.7:Math.sin(now*.008)*.035);
  if(fishing.stage==='ready'){bx=hand[0];bz=hand[2];by=.4}
  if(fishing.stage==='bite')by=.11+Math.sin(now*.055)*.045;
  let reel=fishing.stage==='reel'?clamp(age/900,0,1):fishing.stage==='caught'?1:0;
  if(reel){bx=tx+(hand[0]-tx)*reel*.82;bz=tz+(hand[2]-tz)*reel*.82;by=.18+Math.sin(reel*Math.PI)*2.25+reel*.93}
  fishingSegment(b,tip,[bx,by,bz],.014,'#fff2cf');
  b.sphere(bx,by,bz,.14,.16,.14,'#f7e6cb',5,8);
  b.sphere(bx,by+.09,bz,.14,.11,.14,'#f17e65',5,8);
  if(!['ready','cast','caught'].includes(fishing.stage)){
    for(let i=0;i<2;i++){
      const radius=.26+(((now*.0008+i*.5)%1)*.68);
      fishingRing(b,tx,tz,radius,fishing.stage==='bite'?'#fff4b6':'#d6f6ed');
    }
  }
  if(fishing.stage==='wait'){
    const drift=Math.sin(now*.0022)*.67;
    b.sphere(tx+drift,.13,tz+.25,.36,.08,.19,'#4899ad',5,8);
    b.tri([tx+drift-.24,.15,tz+.26],[tx+drift-.55,.16,tz+.46],
      [tx+drift-.55,.16,tz+.08],'#408ca6');
  }
  if(fishing.stage==='bite'||fishing.stage==='miss'){
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7;
      const rise=fishing.stage==='miss'?Math.max(0,.65-age*.001):.32+.17*Math.sin(now*.013+i);
      b.sphere(tx+Math.cos(a)*.38,.18+rise,tz+Math.sin(a)*.38,.07,.10,.07,'#e6f9e8',4,5);
    }
  }
  if(fishing.stage==='reel'||fishing.stage==='caught'){
    const y=by+.16+(fishing.stage==='caught'?.1*Math.sin(now*.008):0);
    b.sphere(bx,y,bz,.42,.20,.23,'#e5a66d',6,10);
    b.sphere(bx+fx*.34,y+.055,bz+fz*.34,.12,.115,.12,'#eecb88',5,7);
    b.tri([bx-fx*.36,y,bz-fz*.36],
      [bx-fx*.7-fz*.23,y+.2,bz-fz*.7+fx*.23],
      [bx-fx*.7+fz*.23,y-.16,bz-fz*.7-fx*.23],'#bd886b');
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+now*.001;
      b.sphere(bx+Math.cos(a)*.55,y+.33+Math.sin(now*.006+i)*.12,bz+Math.sin(a)*.55,.065,.09,.065,'#fff0b2',4,5);
    }
  }
}

const dynamicStream=new VertexStream();
function buildDynamic(now,includeRocket=true,sceneView=null){const b=new MeshBuilder(!!battleSession?.active,dynamicStream);
 b.faceTime=reducedMotion?0:now;b.speaking=speech.actor===(indoor.room?'clerk':'mimi');
 if(b.speaking&&speech.started===null)speech.started=now;
 b.speechAge=Math.max(0,now-speech.started);
 b.listening=!!speech.actor;
 b.stepLift=reducedMotion?0:walkAmount*Math.cos(stepPhase);
 b.stride=reducedMotion?0:walkAmount*Math.sin(stepPhase);
 if(!overviewMode&&(!walkingSlow||cameraZoom<.60)&&useEnhancedGraphics())b.detailFocus={x:camFocus.x,z:camFocus.z};if(battleSession?.active){BATTLE.drawDynamic(b,now,battleSession);return b.toFloat()}if(indoor.room){drawRoomActors(b,now);return b.toFloat()}
 const lodFor=(x,z,height,important=false)=>SCENE_OPT?.actorDetail(sceneView,x,z,height,important)??1;
 const drawActor=(x,z,height,important,draw)=>{
  const tier=lodFor(x,z,height,important);
  if(!tier)return;
  b.actorLod=tier;
  if(sceneView&&tier===1){
   const pixels=SCENE_OPT.projectSphere(sceneView,x,height/2,z,height*.5).pixels;
   // Reserve full tessellation for the player, conversations and close-ups.
   if(pixels<155)b.actorLod=sceneView.slow?.54:.68;
   else if(!important&&pixels<235)b.actorLod=sceneView.slow?.68:.78;
  }
  draw();
  b.actorLod=1;
 };
 const facing=(angle)=>angle+.32*Math.sin(dialogueYaw-angle)*dialogueBlend;
 const bounce=reducedMotion?0:.016+.012*Math.sin(now*.0025)+.062*Math.abs(b.stride);
 if(!railRide.active&&!KART.active())drawActor(state.x,state.z,2.65*WALK_SCALE,true,()=>{
  let yaw=b.speaking?facing(Math.atan2(1.9-state.x,.9-state.z)):playerFacing;
  if(sceneView?.watchingSky){
   const [x,z]=showOrigin();
   yaw=Math.atan2(x-state.x,z-3-state.z);
   b.watchingSky=true;
  }
  buildAvatar(b,state.x,state.z,yaw,bounce,false,detailedBridge?WATER.deckHeight(state.x,state.z):0,WALK_SCALE);
  b.watchingSky=false;
 });
 drawActor(1.9,.9,2.5*WALK_SCALE,b.speaking,()=>buildAvatar(b,1.9,.9,b.speaking?facing(Math.atan2(state.x-1.9,state.z-.9)):Math.sin(b.faceTime*.00031)*.65,.014+.014*Math.sin(b.faceTime*.002),true,0,WALK_SCALE));
 // Rendering LOD only: resident paths and collision use the unchanged full simulation.
 b.smoothLighting=visualDetail;b.characterDetail=useEnhancedGraphics();
 if(mokoPose&&(speech.actor==='moko'||!sceneView?.blocksFace?.(mokoPose.x,mokoPose.z,2.2*NEIGHBOR_SCALE,.5,1.1)))drawActor(mokoPose.x,mokoPose.z,2.2*NEIGHBOR_SCALE,speech.actor==='moko',()=>MOKO.draw(b,mokoPose,speech.actor==='moko'?Math.atan2(state.x-mokoPose.x,state.z-mokoPose.z):null,now,NEIGHBOR_SCALE));
 window.KomorebiIslandLife?.drawDynamic(b,now,{scale:NEIGHBOR_SCALE,lodFor:(x,z,h)=>{
  if(sceneView?.blocksFace?.(x,z,h,.57,1.08))return 0;
  const tier=lodFor(x,z,h);
  if(!tier||!sceneView)return tier;
  const pixels=SCENE_OPT.projectSphere(sceneView,x,h/2,z,h*.5).pixels;
  return Math.min(tier,clamp(pixels/196,sceneView.slow?.40:.47,1));
 },reducedMotion});
 b.smoothLighting=false;b.characterDetail=false;b.actorLod=1;
 WORKS?.construction(b,state.civic);
 drawAvailableSupplies(b);
 shells.forEach((s,i)=>{if(state.shells.includes(i))return;b.sphere(s.x,.08,s.z,.27,.17,.26,'#fff0d5',5,7);b.sphere(s.x+.12,.20,s.z,.09,.09,.09,'#fae0b3',4,5)});
 farmPlots.forEach((p,i)=>{const f=state.farm[i];if(!f)return;
 const age=Math.min(2,cropGrowth(f)),height=age>=2?.62:age>=1?.32:.16;
 const tone=age>=2?'#76aa5c':'#6ca96b';
 if(f.wateredDay===state.day){b.box(p.x,.213,p.z,1.01,.014,1.22,'#644b40');for(let k=0;k<4;k++)b.sphere(p.x-.36+k*.24,.237,p.z+.39,.045,.025,.045,'#86a7a0',4,5)}
 for(let a=0;a<3;a++){const x=p.x-.33+a*.33;b.cylinder(x,.29+height*.3,p.z,.035,height*.7,5,'#6ba564');b.sphere(x,.32+height*.7,p.z,.12+.12*age/2,.15+.09*age/2,.16+.08*age/2,tone,4,6);if(age>=2)b.sphere(x,.36,p.z,.14,.22,.14,'#e88c50',5,6)}
 });
 if(state.furniture>0)buildBench(b,-7.75,-1.65);
 if(state.houseLevel>=2){b.sphere(-8.15,.76,-5.2,.38,.45,.38,'#f7cba5',5,7);b.cylinder(-8.1,.24,-5.2,.23,.4,8,'#9e8667')}
 if(nearest&&!speech.actor){let t=now*.003;const x=nearest.x,z=nearest.z;let py=2.6+.15*Math.sin(t);b.sphere(x,py,z,.18,.23,.18,'#fff3a7',4,6);b.sphere(x,py,z,.09,.12,.09,'#ffe08d',4,6)}
 buildFishingGeometry(b,now);
 if(watering.active)window.KomorebiWatering?.draw(b,now,watering,state,farmPlots[watering.index],WALK_SCALE);
 REDEVELOPMENT.drawDynamic(b,now,state.redevelopmentProgress);
 SEA.drawDynamic(b,now,railRide.active?{active:true,progress:railRide.from==='home'?railRide.progress:1-railRide.progress}:null);
  if(includeRocket)SPACE.drawDynamic(b,now);
  else SPACE.drawAtmosphere(b,now);
  // Enclose the entire vehicle route and dock worker, including car overhang.
  const visible=(x,y,z,r)=>!sceneView||SCENE_OPT.projectSphere(sceneView,x,y,z,r).visible;
  if(useEnhancedGraphics()&&!overviewMode&&!KART.active()&&!railRide.active)
   WATER?.motion(b,reducedMotion?0:now*.001,visible,fishing.stage!=='idle');
  if(visible(46,1,28,21))INDUSTRY.drawDynamic(b,now);
  if(AIRSHOW&&!indoor.room&&!KART.active()&&!battleSession?.active){AIRSHOW.drawFlags?.(b,now,{reducedMotion});AIRSHOW.draw(b,now,{reducedMotion});}
  KART.drawDynamic(b,now);
  const arena=BATTLE.marker;
  if(!arena||visible(arena.x,1.4,arena.z,5)){
   // Only the plaza display uses distance LOD. Battles return above at full detail.
   b.smoothLighting=visualDetail;
   b.actorLod=arena&&sceneView?clamp(SCENE_OPT.projectSphere(sceneView,arena.x,1.4,arena.z,1.6).pixels/170,.38,1):1;
   BATTLE.drawDynamic(b,now,battleSession);
  }
 return b.toFloat()}

// Dedicated emissive geometry pass: cached static lights, no per-frame city mesh rebuild.
let cityNightBuffer=null,cityNightCount=0,cityNightData=null;
function buildCityNightLights(){
 const b=new MeshBuilder();
 for(let i=0;i<6;i++)b.box(52.3-2.2+i*.88,1.28,-4.7+2.44,.49,1.50,.025,'#ffe3a9');
 b.box(52.3,4.10,-4.7+2.68,2.1,.39,.025,'#ffce80');
 b.box(59,1.02,-.8+1.48,1.83,1.13,.025,'#ffd69b');
 for(let row=0;row<4;row++)for(let i=0;i<3;i++){if((row+i)%4===0)continue;b.box(51.6+(i-1)*1.05,1.38+row*1.89,-10.2+1.92,.39,.46,.025,'#ffe4ad');}
 for(let row=0;row<6;row++)for(let i=0;i<4;i++){if((row+i)%3===0)continue;b.box(58.3-1.08+i*.72,1.35+row*1.85,-8.2+1.71,.61,1.31,.025,'#bce8ff');}
 for(const [x,z] of [[46.4,-.3],[50,-.5],[56.2,1.6],[60.3,-3.7]])b.sphere(x,2.49,z,.19,.20,.19,'#ffe6a5',5,6);
 const A=SEA.A,B=SEA.B;if(A&&B)for(let i=1;i<16;i++){const t=i/16,x=A.x+(B.x-A.x)*t,z=A.z+(B.z-A.z)*t;b.sphere(x,2.05,z,.10,.10,.10,'#ffd58b',4,5);}
 if(southLight){
  const {x,z}=southLight;
  b.cylinder(x,5.21,z,.631,.91,10,'#fff2a6');
  for(const y of [2.08,3.08,4.04])b.box(x,y,z-1.21+.104*(y-.6),.196,.227,.016,'#ffce65');
 }
 // Both light passes index the same visibility mask, lamps first then houses.
 lightRanges=visualDetail&&NIGHT_LIGHTS?NIGHT_LIGHTS.drawEmissive(b):[];
 for(const {x,z,w,d} of villageHouses){
  const first=b.vertices.length/9;
  if(visualDetail){
   b.sphere(x,2.47,z+d/2+.264,.252,.252,.06,'#ffdb79',6,12);
   for(const side of [-1,1])for(const j of [-.5,.5])
    b.box(x+side*(w/2+.087),1.2,z+j*(d-.65)/2,.012,.59,.52,'#ffcf7e');
  }
  for(const off of [-w*.33,w*.33])b.box(x+off,1.20,z+d/2+.19,.44,.43,.025,'#ffe0a0');
  lightRanges.push({first,count:b.vertices.length/9-first});
 }
 return b.toFloat();
}
function getNightMesh(){return cityNightData||(cityNightData=buildCityNightLights());}
let lightRanges=[];
function drawCityNightLights(now,shade,hidden){
 if(shade<.35||indoor.room||battleSession?.active)return;
 if(!cityNightBuffer){const data=getNightMesh();cityNightBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,cityNightBuffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);cityNightCount=data.length/9;}
 gl.uniform1f(uLight,0);
 gl.uniform1f(uOpacity,Math.min(1,(shade-.35)*4.5));
 gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
 bindGeometry(cityNightBuffer);
 if(hidden&&NIGHT_LIGHTS)NIGHT_LIGHTS.drawVisible(gl,cityNightCount,lightRanges,hidden);
 else gl.drawArrays(gl.TRIANGLES,0,cityNightCount);
 gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform1f(uOpacity,1);gl.uniform1f(uLight,shade);
}

function buildRocketDynamic(now){const b=new MeshBuilder();SPACE.drawRocket(b,now);return b.toFloat()}
let ctx2d=null, softwareWorld=null, lastSoftwareDraw=0,viewFov=48;
let gl=null,prog=null,positionLoc=-1,normalLoc=-1,colorLoc=-1,uView=null,uProj=null,uFog=null,uLight=null,uFestivalTint=null,uFestivalGlow=null,uLaunchSite=null,uReflections=null,uOpacity=null,uBattleLook=null,uDetail=null,uSurface=null,uSceneTime=null,uEye=null,uSkyTint=null,uActors=null,uCoastHome=null,uCoastCity=null,festivalRenderer=null,worldFestivalRenderer=null,skyRenderer=null,worldBuffer=null,dynamicBuffer=null,rocketBuffer=null,worldVerts=0,camFocus={x:state.x,z:state.z},overviewMode=false,seaLineOverview=(typeof location!=='undefined'&&new URLSearchParams(location.search).get('view')==='sealine'),cameraZoom=1,cameraPitch=0,cameraYaw=seaLineOverview?0:.48,festivalShow=false,festivalStartedAt=0,lastBoom=-1,fireworksAudio=null,soundBus=null,surf=null,surfNoise=null,surfGain=null,airshowLookAmount=0,airshowTarget={x:0,y:38,z:-15},airshowAutoDay=null,rocketCameraActive=false,rocketCameraMode='pad',rocketViewOrigin=null,rocketPriorView=null,industrialOverview=false;
const vShader=`uniform mediump vec4 uCoastHome,uCoastCity;
uniform mediump float uSurface;
// Interpolate distance across the actual shoreline strips. The ocean floor
// beneath them stays deep, even where the sand deviates from an ellipse.
float shoreOffset(vec3 p){
 if(p.y<-.56)return 3.5;
 bool home=length((p.xz-uCoastHome.xy)/uCoastHome.zw)<length((p.xz-uCoastCity.xy)/uCoastCity.zw);
 vec4 rim=home?uCoastHome:uCoastCity;
 vec2 d=(p.xz-rim.xy)/rim.zw;
 float a=atan(d.y,d.x);
 float wobble=home?sin(a*7.0+4.0)*.017+cos(a*11.0+4.0)*.012:sin(a*8.0)*.008;
 return (length(d)-1.0-wobble)*dot(rim.zw,d*d)/max(.01,dot(d,d));
}
attribute vec3 aPos;attribute vec3 aNormal;attribute vec3 aColor;uniform mat4 uProjection;uniform mat4 uView;uniform mediump float uBattleLook;varying vec3 vColor;varying float vDepth;varying mediump vec3 vWorld;varying mediump vec3 vNormal;void main(){vec4 p=uView*vec4(aPos,1.0);gl_Position=uProjection*p;vec3 n=normalize(aNormal);vec3 sunDir=normalize(vec3(0.5,0.92,0.45));float sun=max(0.0,dot(n,sunDir));float skyFill=0.5+0.5*n.y;float ambient=mix(0.64,0.81,skyFill);float diffuse=0.31*sun;float bounce=0.045*max(0.0,-n.y);if(aColor.r<0.0){vec3 base=vec3(-aColor.r-1.0,aColor.gb);float band=mix(0.83,1.045,smoothstep(0.0,0.72,sun));vec3 eyeDir=normalize(-p.xyz);vec3 viewNormal=normalize(mat3(uView)*n);float rim=1.0-smoothstep(0.08,0.28,abs(dot(viewNormal,eyeDir)));vColor=mix(base*band,base*0.52,rim*0.48);}else{vColor=aColor*(ambient+diffuse+bounce);}if(uBattleLook>0.5){vec3 key=normalize(vec3(-0.55,0.85,0.38));vec3 fill=normalize(vec3(0.65,0.4,-0.7));float direct=max(dot(n,key),0.0);float back=max(dot(n,fill),0.0);vec3 vn=normalize(mat3(uView)*n);float rim=pow(1.0-clamp(abs(dot(vn,normalize(-p.xyz))),0.0,1.0),3.0);vColor=aColor*(vec3(0.52,0.60,0.65)+vec3(0.52,0.43,0.30)*direct+vec3(0.07,0.13,0.12)*back)+vec3(0.055,0.075,0.045)*rim;}if(uSurface==1.0)vColor.r=shoreOffset(aPos);
vWorld=aPos;vNormal=n;vDepth=-p.z;}`;
const fShader=`precision mediump float;
uniform vec4 uSunAmber;
uniform vec4 uGrassHaze;
uniform sampler2D uGarden;
varying vec3 vColor;varying float vDepth;varying mediump vec3 vWorld;varying mediump vec3 vNormal;
uniform mediump float uBattleLook;uniform vec3 uFog;uniform float uBrightness;
uniform vec3 uFestivalTint;uniform float uFestivalGlow;uniform float uOpacity;
uniform vec2 uLaunchSite;uniform vec4 uReflections[3];uniform float uDetail;uniform float uSurface;uniform float uSceneTime;uniform vec3 uEye;uniform vec3 uSkyTint;uniform vec4 uActors;
float grain(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.0);}
float fieldNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(grain(i),grain(i+vec2(1.0,0.0)),f.x),mix(grain(i+vec2(0.0,1.0)),grain(i+vec2(1.0,1.0)),f.x),f.y);}
float shadeBox(vec2 p,vec2 center,vec2 halfSize){return 1.0-smoothstep(0.03,0.95,length(max(abs(p-center)-halfSize,0.0)));}
float shadeActor(vec2 p,vec2 center){vec2 d=(p-center+vec2(0.08,0.08))/vec2(0.43,0.30);return 1.0-smoothstep(0.10,1.0,length(d));}
vec3 waterColor(vec2 p){
 float t=uSceneTime,fade=1.0-smoothstep(16.0,62.0,vDepth);
 float bend=sin(dot(p,vec2(.56,.72))+t*.7);
 float a=sin(dot(p,vec2(1.7,2.4))+t*1.4+bend*1.7),b=sin(dot(p,vec2(-2.8,1.1))-t*1.1+a*.92);
 vec2 drift=vec2(a,b)*.011+vec2(sin(t*.3),cos(t*.4))*.019;
 float caustic=texture2D(uGarden,p*vec2(.18,.23)+drift).a;
 float light=smoothstep(.24,.92,caustic)*fade;
 vec3 waveN=normalize(vec3((a*.095+b*.07)*fade,1.0,(b*.09+caustic*.06)*fade));
 vec3 eyeDir=normalize(uEye-vWorld);
 float fresnel=pow(1.0-clamp(dot(waveN,eyeDir),0.0,1.0),3.0);
 float glint=pow(max(0.0,dot(reflect(-normalize(vec3(.5,.92,.45)),waveN),eyeDir)),32.0);
 float spark=smoothstep(1.56,1.97,a+b)*smoothstep(.48,.85,caustic)*(uSurface==1.0?1.0:.22);
 vec3 teal;
 if(uSurface==1.0){
  float beach=vColor.r;
  float shallow=1.0-smoothstep(.0,3.5,beach);
  teal=mix(vec3(.026,.42,.67),vec3(.22,.9,.75),.16+.8*shallow+.024*(a+b)*fade);
  float edge=.57+.18*a+.09*b;
  float foam=(1.0-smoothstep(.045,.26,abs(beach-edge)))*(.81+.19*b);
  float outer=(1.0-smoothstep(.05,.20,abs(beach-1.34-.19*b)))*(.21+.21*a);
  teal=mix(teal,vec3(.93,1.,.91),foam+outer);
 }else{
  float rim=p.x<0.0?length((p-vec2(-7.,6.))/vec2(2.73,2.03)):length((p-vec2(12.6,4.1))/vec2(1.78,1.38));
  float depth=smoothstep(.32,1.09,rim+.044*a+.04*b);
  teal=mix(vec3(.026,.39,.51),vec3(.26,.82,.73),depth);
  teal+=vec3(.01,.058,.066)*(a+b);
 }
 teal+=vec3(.14,.18,.15)*light+vec3(.9,.91,.8)*spark*fade;
 // Broad broken reflections are visible at grazing angles, even in a small viewport.
 float sheen=smoothstep(.73,1.,sin(p.y*11.0+t*1.6+bend*3.0+a))*smoothstep(.58,1.,b);
 teal+=vec3(.52,.62,.59)*sheen*fade*(uSurface==1.0?1.0:.18);
 teal=mix(teal,vec3(1.,.61,.33),uSunAmber.w*(.19+.36*light+.25*sheen));
 return mix(teal,uSkyTint,.11+.52*fresnel)+vec3(.95,.88,.65)*glint*.4*(1.-uBrightness);
}
void main(){
 float fogAmount=smoothstep(42.0,145.0,vDepth)*0.22;
 vec3 base=vColor;
 if(uDetail>0.5){
  vec3 n=normalize(vNormal);vec2 p=vWorld.xz;
  float detailFade=1.0-smoothstep(13.0,49.0,vDepth);
  if(uSurface>0.5&&uSurface<1.5){if(n.y>0.5)base=waterColor(p);}
  else if(uSurface>1.5&&n.y>0.65){
   bool pond=vWorld.y>.043&&vWorld.y<.061&&base.b>base.r&&
    ((p.x>10.6&&p.x<14.6&&p.y>2.6&&p.y<10.)||(p.x< -4.2&&p.x> -9.8&&p.y>3.9&&p.y<8.1));
   if(pond){base=waterColor(p);}
   else{
    vec2 uv=p*.025+.5;
    vec3 map=texture2D(uGarden,uv).rgb;
    float inside=1.0-smoothstep(18.0,20.0,max(abs(p.x),abs(p.y)));
    float flecks=map.r-.5;
    if(base.g>base.r*1.12 && base.g>base.b*1.09){
     base=uGrassHaze.rgb+flecks*vec3(.41,.29,.11);
    }else if(base.r>base.b*1.16 && vWorld.y>-.03 && vWorld.y<.06){
     // Offset courses of worn sandstone, stable under camera rotation.
     vec2 tile=p*vec2(1.42,2.18);
     tile.x+=.5*mod(floor(tile.y),2.0);
     vec2 cell=abs(fract(tile)-.5);
     float joint=smoothstep(.415,.50,max(cell.x,cell.y)+.2*cell.x*cell.y);
     base=vec3(.946,.767,.553)+flecks*.22-joint*.121*detailFade;
    }else base+=flecks*.085;
    vec2 sun=uSunAmber.xz*(1.0+uSunAmber.w*.5);
    float shadow=max(shadeBox(p+sun,vec2(-6.,-5.),vec2(1.95,1.81)),shadeBox(p+sun,vec2(6.,-5.),vec2(2.30,1.80)));
    shadow=max(shadow,inside*max(map.g,texture2D(uGarden,uv+sun*.025).b));
    float feet=max(shadeActor(p,uActors.xy),shadeActor(p,uActors.zw));
    vec2 offset=p+sun*.45;
    shadow=max(shadow,max(shadeActor(offset,uActors.xy),shadeActor(offset,uActors.zw))*.78);
    base*=1.0-vec3(.43,.31,.18)*max(feet,shadow*(1.0-.54*uGrassHaze.w));
   }
  }
  else if(uSurface<0.5){
   float sun=max(0.0,dot(n,normalize(uSunAmber.xyz)));
   base*=mix(vec3(.82,.90,1.00),vec3(1.13,1.055,.96),sun);
   base*=.81+.19*smoothstep(-.05,.64,vWorld.y);
   // A warm key keeps faces legible at night without lighting the whole plaza.
   float nearHero=1.0-smoothstep(.60,1.45,length(p-uActors.xy));
   base+=nearHero*vec3(.36,.235,.10)*smoothstep(.25,.75,uBrightness);
  }
  float dusk=uSunAmber.w;
  base=base*mix(vec3(1.),vec3(1.15,.91,.74),dusk)+vec3(.09,.015,.02)*dusk;
  base=mix(base,vec3(dot(base,vec3(.27,.62,.11))),uGrassHaze.w*.32);
  float distanceHaze=smoothstep(12.,54.,vDepth-abs(uEye.y)*.86);
  fogAmount=clamp(distanceHaze*(.87+.13*uGrassHaze.w)+uGrassHaze.w*.34*smoothstep(7.,30.,vDepth-abs(uEye.y)*.86),0.,1.);
 }
 vec3 c=mix(base,uFog,fogAmount);
 if(uBattleLook>0.5){vec3 battleBase=vColor;if(vWorld.y<0.025&&vNormal.y>0.7){float n=fieldNoise(vWorld.xz*8.0)*0.65+fieldNoise(vWorld.xz*1.5)*0.35;battleBase*=0.89+0.22*n;}float haze=smoothstep(9.5,31.0,vDepth)*0.52;c=mix(battleBase,uFog,haze);}
 vec3 nightTint=mix(vec3(0.22,0.34,0.58),vec3(.14,.29,.64),uDetail);
 float shade=uBrightness;
 if(uDetail>.5)shade=smoothstep(.21,.84,uBrightness)*.88;
 vec3 night=mix(c,c*nightTint,clamp(shade,0.0,1.0));
 if(uDetail>.5){
  night=mix(night,uFog,fogAmount*shade);
  night+=vec3(.026,.037,.098)*shade;
  if(uSurface==1.0&&uFestivalGlow>.0001&&vNormal.y>.5){
   vec2 p=vWorld.xz;
   vec2 ray=normalize(p-uEye.xz+vec2(.0001));
   float wave=texture2D(uGarden,p*vec2(.12,.55)+uSceneTime*.03).a;
   float ripples=sin(p.y*15.+uSceneTime*3.+sin(3.*p.x+uSceneTime)*1.75+wave*6.);
   float flicker=smoothstep(.52,1.4,wave+.6*ripples);
   for(int i=0;i<3;i++){
    vec4 burst=uReflections[i];
    vec2 axis=normalize(uLaunchSite+vec2(burst.w,0.)-uEye.xz+vec2(.0001));
    float across=dot(ray,vec2(-axis.y,axis.x));
    float beam=1.-smoothstep(.008,.185,abs(across+(wave-.5)*.18));
    night+=burst.rgb*beam*max(dot(ray,axis),0.)*(.12+1.32*flicker);
   }
  }
 }
 gl_FragColor=vec4(clamp(night+uFestivalTint*uFestivalGlow*(.24+.64*max(0.,vNormal.y)),0.0,1.0),uOpacity);
}`;
function makeShader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Shader error: '+gl.getShaderInfoLog(s));return s}
const classicFragmentShader=`precision mediump float;varying vec3 vColor;varying float vDepth;varying mediump vec3 vWorld;varying mediump vec3 vNormal;uniform mediump float uBattleLook;uniform vec3 uFog;uniform float uBrightness;uniform vec3 uFestivalTint;uniform float uFestivalGlow;uniform float uOpacity;float grain(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.0);}float fieldNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(grain(i),grain(i+vec2(1.0,0.0)),f.x),mix(grain(i+vec2(0.0,1.0)),grain(i+vec2(1.0,1.0)),f.x),f.y);}void main(){float distanceFog=smoothstep(42.0,145.0,vDepth);float fogAmount=distanceFog*0.22;vec3 c=mix(vColor,uFog,fogAmount);if(uBattleLook>0.5){vec3 base=vColor;if(vWorld.y<0.025&&vNormal.y>0.7){float n=fieldNoise(vWorld.xz*8.0)*0.65+fieldNoise(vWorld.xz*1.5)*0.35;base*=0.89+0.22*n;}float haze=smoothstep(9.5,31.0,vDepth)*0.52;c=mix(base,uFog,haze);}vec3 night=mix(c,c*vec3(0.22,0.34,0.58),clamp(uBrightness,0.0,1.0));gl_FragColor=vec4(clamp(night+uFestivalTint*uFestivalGlow*(.24+.64*max(0.,vNormal.y)),0.0,1.0),uOpacity);}`;
function initializeGL(){gl=canvas.getContext('webgl',{alpha:false,antialias:true,preserveDrawingBuffer:false})||canvas.getContext('experimental-webgl',{alpha:false,antialias:true});if(!gl){ctx2d=canvas.getContext('2d',{alpha:false});if(!ctx2d)throw Error('描画機能が利用できません');softwareWorld=buildStatic();return;}prog=gl.createProgram();gl.attachShader(prog,makeShader(gl.VERTEX_SHADER,vShader));try{gl.attachShader(prog,makeShader(gl.FRAGMENT_SHADER,fShader));}catch(error){console.warn('Enhanced island shader unavailable; using classic graphics',error);enhancedShaderAvailable=false;gl.attachShader(prog,makeShader(gl.FRAGMENT_SHADER,classicFragmentShader));}gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('WebGL setup failed: '+gl.getProgramInfoLog(prog));gl.useProgram(prog);
uSunAmber=gl.getUniformLocation(prog,'uSunAmber');uGrassHaze=gl.getUniformLocation(prog,'uGrassHaze');
if(ART&&visualDetail&&enhancedShaderAvailable&&useEnhancedGraphics())bindVillageMap();
positionLoc=gl.getAttribLocation(prog,'aPos');normalLoc=gl.getAttribLocation(prog,'aNormal');colorLoc=gl.getAttribLocation(prog,'aColor');uView=gl.getUniformLocation(prog,'uView');uProj=gl.getUniformLocation(prog,'uProjection');uFog=gl.getUniformLocation(prog,'uFog');uLight=gl.getUniformLocation(prog,'uBrightness');uFestivalTint=gl.getUniformLocation(prog,'uFestivalTint');uFestivalGlow=gl.getUniformLocation(prog,'uFestivalGlow');uLaunchSite=gl.getUniformLocation(prog,'uLaunchSite');uReflections=gl.getUniformLocation(prog,'uReflections[0]');uOpacity=gl.getUniformLocation(prog,'uOpacity');uBattleLook=gl.getUniformLocation(prog,'uBattleLook');uDetail=gl.getUniformLocation(prog,'uDetail');uSurface=gl.getUniformLocation(prog,'uSurface');uSceneTime=gl.getUniformLocation(prog,'uSceneTime');uEye=gl.getUniformLocation(prog,'uEye');uSkyTint=gl.getUniformLocation(prog,'uSkyTint');uActors=gl.getUniformLocation(prog,'uActors');uCoastHome=gl.getUniformLocation(prog,'uCoastHome');uCoastCity=gl.getUniformLocation(prog,'uCoastCity');worldBuffer=gl.createBuffer();dynamicBuffer=gl.createBuffer();rocketBuffer=gl.createBuffer();gl.uniform1f(uOpacity,1);const world=buildStatic();gl.bindBuffer(gl.ARRAY_BUFFER,worldBuffer);gl.bufferData(gl.ARRAY_BUFFER,world,gl.STATIC_DRAW);worldVerts=world.length/9;gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.clearColor(.70,.87,.90,1);if(FESTIVAL){try{festivalRenderer=FESTIVAL.createRenderer(gl);worldFestivalRenderer=FESTIVAL.createWorldRenderer(gl)}catch(error){console.warn('Night festival graphics unavailable:',error);festivalRenderer=null}}if(SKY){try{skyRenderer=SKY.createRenderer(gl)}catch(error){console.warn('Sky gradient unavailable:',error);skyRenderer=null}}if(NIGHT_LIGHTS&&visualDetail){try{nightRenderer=NIGHT_LIGHTS.createRenderer(gl,nightSources)}catch(error){console.warn('Night lighting unavailable:',error);nightRenderer=null}}}
function rebuildWorld(){if(!worldBuffer&&!ctx2d)return;const mesh=buildStatic();if(gl){gl.bindBuffer(gl.ARRAY_BUFFER,worldBuffer);gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);worldVerts=mesh.length/9}else softwareWorld=mesh;}
function perspective(fov,aspect,near,far){const t=1/Math.tan(fov/2),o=1/(near-far);return new Float32Array([t/aspect,0,0,0,0,t,0,0,0,0,(far+near)*o,-1,0,0,2*far*near*o,0])}
function lookAt(eye,center,up){let z=[eye[0]-center[0],eye[1]-center[1],eye[2]-center[2]];let ll=Math.hypot(...z)||1;z=z.map(v=>v/ll);let x=[up[1]*z[2]-up[2]*z[1],up[2]*z[0]-up[0]*z[2],up[0]*z[1]-up[1]*z[0]];ll=Math.hypot(...x)||1;x=x.map(v=>v/ll);let y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-(x[0]*eye[0]+x[1]*eye[1]+x[2]*eye[2]),-(y[0]*eye[0]+y[1]*eye[1]+y[2]*eye[2]),-(z[0]*eye[0]+z[1]*eye[1]+z[2]*eye[2]),1])}
function bindGeometry(buffer){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [loc,offset] of[[positionLoc,0],[normalLoc,12],[colorLoc,24]]){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,36,offset)}}
function drawSoftware(now,eye,aspect,lighting,centerOverride,sceneMinutes=state.timeMinutes,sceneView=null,festivalClock=now){
 if(now-lastSoftwareDraw<(gestures?.isActive?.()?55:83))return;
 lastSoftwareDraw=now;
 const W=canvas.width,H=canvas.height,ctx=ctx2d;
 const cssColor=rgb=>'rgb('+rgb.map(v=>Math.round(v*255)).join(',')+')';
  const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,indoor.room?'#e3e8dc':cssColor(lighting.top));sky.addColorStop(.61,indoor.room?'#f6e8cb':cssColor(lighting.horizon));sky.addColorStop(1,indoor.room?'#d8c1a1':cssColor(lighting.fog));ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 const view=lookAt(eye,centerOverride||(indoor.room?[0,.95,-.35]:[camFocus.x,0,camFocus.z]),[0,1,0]);
 const perspectiveX=1/Math.tan(viewFov*.5*Math.PI/180)/aspect;
 const perspectiveY=1/Math.tan(viewFov*.5*Math.PI/180);
 if(!indoor.room&&!battleSession?.active&&NATURE&&useEnhancedGraphics())NATURE.drawSkyCanvas(ctx,W,H,lighting,view,viewFov*Math.PI/180,aspect,reducedMotion?0:now*.001,sceneMinutes);

 const triangles=[];
 const enhancedNight=visualDetail&&!indoor.room&&!battleSession?.active&&NIGHT_LIGHTS&&useEnhancedGraphics();
 const project=(x,y,z)=>{
  const vx=view[0]*x+view[4]*y+view[8]*z+view[12],vy=view[1]*x+view[5]*y+view[9]*z+view[13],vz=view[2]*x+view[6]*y+view[10]*z+view[14];
  if(vz>=-.2)return null;
  return {x:(vx/-vz*perspectiveX*.5+.5)*W,y:(-vy/-vz*perspectiveY*.5+.5)*H,scale:perspectiveY*H*.5/-vz};
 };
 if(!indoor.room&&!battleSession?.active)FESTIVAL?.drawCanvas(ctx,W,H,festivalClock,lighting.stars,reducedMotion,festivalLevel(),project,showOrigin());
 const canvasNight=(kind)=>{if(enhancedNight)NIGHT_LIGHTS.drawCanvas(ctx,nightSources,project,lighting.darkness,kind,reducedMotion?0:now*.001,sceneView?.hiddenLights)};
 const ambient=enhancedNight?[.70,.57,.36]:[.78,.64,.43];
 function process(data,start=0,end=data.length,opacity=1,emissive=false,clipNear=false){for(let i=start;i<end;i+=27){
  let tri=[],depth=0,skip=false;
  for(let j=0;j<3;j++){
   let k=i+j*9,x=data[k],y=data[k+1],z=data[k+2];
   let vx=view[0]*x+view[4]*y+view[8]*z+view[12],vy=view[1]*x+view[5]*y+view[9]*z+view[13],vz=view[2]*x+view[6]*y+view[10]*z+view[14];
   if(vz>=-.2){skip=true;break}
   tri.push((vx/-vz*perspectiveX*.5+.5)*W,(-vy/-vz*perspectiveY*.5+.5)*H);
   depth+=-vz;
  }
  if(skip){
   if(!clipNear||!NATURE)continue;
   const points=[];
   for(let j=0;j<3;j++){
    const k=i+j*9,x=data[k],y=data[k+1],z=data[k+2];
    points.push([view[0]*x+view[4]*y+view[8]*z+view[12],view[1]*x+view[5]*y+view[9]*z+view[13],view[2]*x+view[6]*y+view[10]*z+view[14]]);
   }
   const clipped=NATURE.clipNear(points);if(clipped.length<3)continue;
   tri=[];depth=0;
   for(const [vx,vy,vz] of clipped){tri.push((vx/-vz*perspectiveX*.5+.5)*W,(-vy/-vz*perspectiveY*.5+.5)*H);depth+=-vz;}
  }
  let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity;
  for(let j=0;j<tri.length;j+=2){minx=Math.min(minx,tri[j]);maxx=Math.max(maxx,tri[j]);miny=Math.min(miny,tri[j+1]);maxy=Math.max(maxy,tri[j+1]);}
  if(minx>W+3||maxx< -3||miny>H+3||maxy< -3)continue;
  const nx=data[i+3],ny=data[i+4],nz=data[i+5],lit=.76+.25*Math.max(0,(nx*.5+ny*.92+nz*.45)/1.145);
  const dark=emissive?0:indoor.room?.07:lighting.darkness;
   let rgb=[Math.round(clamp((data[i+6]<0?-data[i+6]-1:data[i+6])*(emissive?1:lit)*255*(1-ambient[0]*dark),0,255)),Math.round(clamp(data[i+7]*(emissive?1:lit)*255*(1-ambient[1]*dark),0,255)),Math.round(clamp(data[i+8]*(emissive?1:lit)*255*(1-ambient[2]*dark),0,255))];
  triangles.push({depth:depth/(tri.length/2),tri,c:'rgb('+rgb.join(',')+')',opacity});
 }}
 const paint=()=>{
  triangles.sort((a,b)=>b.depth-a.depth);
  for(const v of triangles){
   const t=v.tri;
   // Canvas antialiases adjacent paths independently. Overlap opaque
   // triangles by at most 0.65 canvas pixels to close hairline cracks.
   // Leave clipped polygons and translucent smoke unchanged.
   if(t.length===6&&v.opacity===1){
    const cx=(t[0]+t[2]+t[4])/3,cy=(t[1]+t[3]+t[5])/3;
    for(let i=0;i<6;i+=2){
     const x=t[i]-cx,y=t[i+1]-cy,scale=.65/Math.sqrt(x*x+y*y+.36);
     t[i]+=x*scale;t[i+1]+=y*scale;
    }
   }
   ctx.beginPath();ctx.moveTo(t[0],t[1]);
   for(let j=2;j<t.length;j+=2)ctx.lineTo(t[j],t[j+1]);
   ctx.closePath();ctx.fillStyle=v.c;ctx.globalAlpha=v.opacity;ctx.fill();
  }
  ctx.globalAlpha=1;triangles.length=0;
 };
 // Same 3D projection for indoor scenes when WebGL is unavailable.
 if(indoor.room){process(indoor.mesh,0,indoor.floor*9);paint();process(indoor.mesh,indoor.floor*9);process(buildDynamic(now));paint();return}
 // Terrain is always behind objects: avoids the painter's-algorithm wedge artifact.
 process(softwareWorld,0,softwareOceanCount*9,1,false,true);paint();
 process(softwareWorld,softwareOceanCount*9,softwareSeaCount*9,1,false,true);paint();canvasNight(2);
 process(softwareWorld,softwareSeaCount*9,softwareSandCount*9,1,false,true);paint();
 process(softwareWorld,softwareSandCount*9,softwareTerrainCount*9,1,false,true);paint();
 process(softwareWorld,softwareTerrainCount*9,softwareGroundCount*9);paint();canvasNight(1);
 if(staticChunks.length&&SCENE_OPT&&sceneView&&!battleSession?.active){for(const r of SCENE_OPT.visibleRanges(staticChunks,sceneView))process(softwareWorld,r.first*9,(r.first+r.count)*9);}
 else process(softwareWorld,softwareGroundCount*9);
 process(buildDynamic(now,false,sceneView));
 const ship=battleSession?.active?[]:buildRocketDynamic(now),alpha=battleSession?.active?0:SPACE.phase(now).opacity;
 if(alpha>0&&ship.length)process(ship,0,ship.length,alpha);
 if(enhancedNight&&lighting.darkness>.35){
  const lights=getNightMesh(),level=Math.min(1,(lighting.darkness-.35)*3);
  NIGHT_LIGHTS.eachVisible(lights.length/9,lightRanges,sceneView?.hiddenLights,
   (first,count)=>process(lights,first*9,(first+count)*9,level,true));
 }
 paint();canvasNight(0);
}
function resize(){const cssW=Math.max(1,canvas.clientWidth||window.innerWidth||360),cssH=Math.max(1,canvas.clientHeight||window.innerHeight||720);const dpr=ctx2d?1:(renderQuality?renderQuality.ratio(cssW,cssH,window.devicePixelRatio||1):Math.min(window.devicePixelRatio||1,1.7));const width=Math.floor(cssW*dpr),height=Math.floor(cssH*dpr);if(canvas.width!==width||canvas.height!==height){canvas.width=Math.max(1,width);canvas.height=Math.max(1,height)}if(gl)gl.viewport(0,0,canvas.width,canvas.height)}
let playerFacing=.39,walkAmount=0,stepPhase=0,previous=0,npcGiftToday=false,gestures=null;
const cameraPan={x:0,z:0};
// Use the same world-space camera azimuth for BOTH the projected scene and the D-pad.
// Camera drag changes cameraYaw, whereas the rotate buttons change state.angle.
// Back up and narrow the lens together to reduce the scale difference
// between the foreground walker and the town. A pinch still allows portraits.
function walkLens(aspect,zoom,pitch){
 const portrait=clamp((1.1-aspect)/.55,0,1);
 const scale=1+(zoom-1)*(zoom<1?.98:1.40);
 const radius=(11.9+.9*portrait)*scale;
 const sky=clamp(-pitch/.65,0,1);
 const orbit=clamp(.39+pitch*.74,0,1.48);
 const reach=radius*Math.cos(orbit);
 const eyeY=1.15+radius*Math.sin(orbit);
 // Reserve a shallow viewing angle for the first upward swipe. A second,
 // longer swipe can still deliberately frame the sky without the player.
 const look=clamp((-pitch-.32)/.35,0,1);
 const tilt=look*look*(3-2*look)*.16+Math.max(0,-pitch-.72)*1.75;
 return {reach,eyeY,aimY:1.22+reach*Math.tan(tilt),fov:42+sky*8};
}
function showLens(aspect,zoom,pitch){
 // Orbit the offshore launch site. A consistent eye point keeps the crown
 // and its reflections in frame even if the player is behind a tall building.
 const reach=32*zoom,eyeY=4.6;
 const elevation=clamp(.342-pitch*.78,-1.2,1.32);
 return {reach,eyeY,aimY:eyeY+reach*Math.tan(elevation),
  fov:clamp(2*Math.atan(.37/aspect)*180/Math.PI,65,93)};
}
function showOrigin(){return [state.currentIsland==='commerce'?52:11,-54]}
function festivalLevel(){
 const built=Object.keys(state.civic?.built||{}).length;
 return built>=6?2:built>=2?1:0;
}
let preShow=null;
function beginShowView(){
 if(!festivalShow)preShow={yaw:cameraYaw,zoom:cameraZoom,pitch:cameraPitch,pan:{...cameraPan},focus:{...camFocus},
  overviewMode,industrialOverview,seaLineOverview};
 const [x,z]=showOrigin();
 festivalShow=true;overviewMode=false;seaLineOverview=false;industrialOverview=false;
 cameraPan.x=cameraPan.z=0;camFocus.x=x;camFocus.z=z;
 cameraYaw=-state.angle;
 cameraZoom=1;cameraPitch=0;
}
function endShowView(){
 stopFestivalAudio();
 $('app').classList.remove('festival-photo');
 if(preShow)Object.assign(camFocus,preShow.focus);
 festivalShow=false;overviewMode=!!preShow?.overviewMode;
 industrialOverview=!!preShow?.industrialOverview;seaLineOverview=!!preShow?.seaLineOverview;
 cameraPitch=preShow?.pitch??0;cameraZoom=preShow?.zoom??1;cameraYaw=preShow?.yaw??0;
 cameraPan.x=preShow?.pan.x??0;cameraPan.z=preShow?.pan.z??0;
 preShow=null;
 $('festivalViewBtn').textContent='花火を見る';
}
function viewHeading(){
 return (industrialOverview?0:seaLineOverview?-.24:overviewMode?state.angle-.52:state.angle)+cameraYaw;
}
// On the ground, screen-up must always lead away from the camera; screen-right
// must always lead to the right-hand side of the picture (at any camera yaw).
function screenMoveVector(horizontal,vertical,heading){
 const length=Math.hypot(horizontal,vertical);
 if(!length||!Number.isFinite(length))return {x:0,z:0};
 const sx=horizontal/length,sy=vertical/length,c=Math.cos(heading),s=Math.sin(heading);
 return {x:sx*c+sy*s,z:-sx*s+sy*c};
}
function leaveOverviewForMovement(){
 if(!overviewMode&&!seaLineOverview&&!industrialOverview)return;
 // Follow-camera mode has a different base angle; preserve the ACTUAL scene
 // heading to prevent a sudden 30-degree swing on the first D-pad press.
 const heading=viewHeading();
 cameraYaw=heading-state.angle;
 cameraPan.x=0;cameraPan.z=0;
 overviewMode=false;seaLineOverview=false;industrialOverview=false;
 $('redevelopmentViewBtn').classList.remove('active');
}
// Ground spectator: the camera is stationary at human eye height.
// Only the gaze tilts upward, with a cap so the rocket can leave the frame.
function rocketSpectatorPose(lift,aspect){
 const ascent=Math.max(0,Number(lift)||0);
 return {
  // West-village house occupies the former camera position (-21.3,-4.2).
  // View from a clear observation spot outside the house, hangar and tower.
  eye:[SPACE.viewpoint?.x??-26,SPACE.viewpoint?.y??1.72,SPACE.viewpoint?.z??1.1],
  center:[SPACE.pad.x,7+Math.min(49,ascent*.67),SPACE.pad.z],
  fov:aspect<.70?56:52
 };
}
// A visitor can also remain at the factory or harbor and watch the launch
// across the island. Never move the saved avatar to the spaceport.
function distantRocketSpectatorPose(lift,aspect,origin=rocketViewOrigin){
 const ox=origin?.x??state.x,oz=origin?.z??state.z;
 const vx=ox-SPACE.pad.x,vz=oz-SPACE.pad.z,span=Math.max(1,Math.hypot(vx,vz));
 const back=Math.min(7,Math.max(4.5,span*.09));
 return {
  eye:[ox+vx/span*back,5.1,oz+vz/span*back],
  center:[SPACE.pad.x,8+Math.min(67,Math.max(0,lift)*.76),SPACE.pad.z],
  fov:aspect<.70?43:40
 };
}
function restoreRocketCamera(){
 rocketCameraActive=false;
 if(rocketPriorView){
  overviewMode=rocketPriorView.overviewMode;
  industrialOverview=rocketPriorView.industrialOverview;
  seaLineOverview=rocketPriorView.seaLineOverview;
  festivalShow=rocketPriorView.festivalShow;
  cameraYaw=rocketPriorView.yaw;
  cameraPitch=rocketPriorView.pitch;
  cameraZoom=rocketPriorView.zoom;
  cameraPan.x=rocketPriorView.panX;cameraPan.z=rocketPriorView.panZ;
  camFocus.x=rocketPriorView.focusX;camFocus.z=rocketPriorView.focusZ;
  $('redevelopmentViewBtn').classList.toggle('active',overviewMode);
 }
 rocketPriorView=null;rocketViewOrigin=null;rocketCameraMode='pad';
}
// Body-sized collision, shared by normal walking and old-save recovery.
const PLAYER_RADIUS=.68;
function walkingObstacles(now){
 const circles=[{x:1.9,z:.9,r:.72},{x:mokoPose.x,z:mokoPose.z,r:.72,mobile:true},
  {x:-2.4,z:1.7,r:.62},{x:0,z:-2.45,r:.8},
  ...[[-10,-4],[-9,-7],[-1,7],[2,-6],[10,5],[4,9]].map(([x,z])=>({x,z,r:.42}))];
 const boxes=[{x:-6,z:-5,w:3.7,d:3.4},{x:6,z:-5,w:4.4,d:3.45},
  {x:-3.55,z:-4.2,w:.67,d:.45},
  ...resourceSpots.map(p=>({x:p.x,z:p.z,w:p.type==='fruit'?1.12:1.45,d:p.type==='fruit'?.9:1.05})),
  {x:-6.25,z:-8.08,w:4.3,d:.13},{x:5.7,z:-7.99,w:4.3,d:.13},
  {x:6.6,z:7.65,w:5.65,d:.14}];
 if(visualDetail&&NIGHT_LIGHTS)for(const [x,z] of NIGHT_LIGHTS.homeLamps)circles.push({x,z,r:.14});
 const arena=BATTLE.obstacles?.(now);
 if(arena){circles.push(...arena.circles);boxes.push(...arena.boxes)}
 if(WORKS)boxes.push(...WORKS.obstacles(state.civic));
 const life=window.KomorebiIslandLife;
 if(life)for(const a of life.residents){const p=life.pose(a,now);circles.push({x:p.x,z:p.z,r:a.kind==='person'?.67:.85,mobile:true})}
 return {circles,boxes};
}
function canPlayerWalk(x,z,obstacles){
 if(!Number.isFinite(x)||!Number.isFinite(z))return false;
 if(indoor.room)return roomWalkable(x,z);
 if(SEA.isCommercial(x,z))return SEA.walkable(x,z);
 if((!EXPANSION.canWalk(x,z)&&!WORKS?.onHarbor(state.civic,x,z))||REDEVELOPMENT.within(x,z))return false;
 // The pond is an ellipse, not the smaller circle formerly used for collision.
 if(((x+7)/3.25)**2+((z-6)/2.55)**2<1)return false;
 for(const c of obstacles.circles)if(dist(x,z,c.x,c.z)<c.r+PLAYER_RADIUS)return false;
 for(const b of obstacles.boxes){
  const dx=Math.max(0,Math.abs(x-b.x)-b.w/2),dz=Math.max(0,Math.abs(z-b.z)-b.d/2);
  if(dx*dx+dz*dz<PLAYER_RADIUS*PLAYER_RADIUS)return false;
 }
 return true;
}
function staticWalkingObstacles(obstacles){
 return {circles:obstacles.circles.filter(c=>!c.mobile),boxes:obstacles.boxes};
}
function mobileOverlapCost(x,z,obstacles){
 let score=0;
 for(const c of obstacles.circles)if(c.mobile){const overlap=Math.max(0,c.r+PLAYER_RADIUS-dist(x,z,c.x,c.z));score+=overlap*overlap;}
 return score;
}
function findSafeWalkPoint(origin,canWalk,maxRadius=6,heading=0){
 if(canWalk(origin.x,origin.z))return {x:origin.x,z:origin.z};
 for(let r=.12;r<=maxRadius;r+=.12)for(let i=0;i<32;i++){
  const a=heading+i*Math.PI/16,x=origin.x+Math.cos(a)*r,z=origin.z+Math.sin(a)*r;
  if(canWalk(x,z))return {x,z};
 }
 return null;
}
function movePlayer(dx,dz,now){
 if(!Number.isFinite(dx)||!Number.isFinite(dz))return false;
 const obstacles=walkingObstacles(now),staticObstacles=staticWalkingObstacles(obstacles);
 const canWalk=(x,z)=>canPlayerWalk(x,z,obstacles),canStatic=(x,z)=>canPlayerWalk(x,z,staticObstacles);
 const startX=state.x,startZ=state.z;
 // Repair invalid saved positions, but don't repeatedly teleport a player when a walking NPC passes through.
 if(!canStatic(state.x,state.z)){
  const origin={x:state.x,z:state.z},heading=Math.atan2(dz,dx);
  const safe=findSafeWalkPoint(origin,canWalk,6,heading)||findSafeWalkPoint(origin,canStatic,6,heading);
  if(!safe)return false;
  state.x=safe.x;state.z=safe.z;
 }
 // A mobile resident might walk into the avatar. Permit escape only when overlap decreases;
 // normal contact, pond, buildings and other fixed obstacles are still solid.
 const canStep=(x,z)=>{
  if(canWalk(x,z))return true;
  if(!canStatic(x,z))return false;
  const before=mobileOverlapCost(state.x,state.z,obstacles);
  return before>0&&mobileOverlapCost(x,z,obstacles)<before-1e-9;
 };
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10));
 dx/=steps;dz/=steps;
 for(let i=0;i<steps;i++){
  if(canStep(state.x+dx,state.z+dz)){state.x+=dx;state.z+=dz}
  else {if(dx&&canStep(state.x+dx,state.z))state.x+=dx;if(dz&&canStep(state.x,state.z+dz))state.z+=dz}
 }
 return Math.hypot(state.x-startX,state.z-startZ)>1e-6;
}
function recoverPlayerToPlaza(){
 if(indoor.room||indoor.transition||paused||railRide.active||rocketCameraActive||KART.active()||battleSession?.active||fishing.stage!=='idle'){
  showToast('今の遊びを終えてから広場に戻ってね');return false;
 }
 const now=performance.now(),obstacles=walkingObstacles(now),commercial=state.currentIsland==='commerce';
 const origin=commercial?{x:47.4,z:-1.6}:{x:0,z:3};
 const safe=findSafeWalkPoint(origin,(x,z)=>canPlayerWalk(x,z,obstacles),8);
 if(!safe){showToast('安全な場所が見つかりません。少し待ってもう一度試してね');return false;}
 clearWalkInput();state.x=safe.x;state.z=safe.z;state.angle=0;
 camFocus.x=safe.x;camFocus.z=safe.z;cameraPan.x=0;cameraPan.z=0;
 cameraZoom=1;cameraPitch=0;cameraYaw=0;overviewMode=false;seaLineOverview=false;industrialOverview=false;festivalShow=false;
 $('redevelopmentViewBtn').classList.remove('active');
 nearest=findNearby();setContext();save();showToast('🚶 広場に戻ったよ！ 持ち物やお金はそのままです');return true;
}
let lastQualityRevision=-1;
function render(now){if(!gameReady)return;renderQuality?.observe(now);
 // Apply adaptive DPR only when its quality tier actually changes.
 // Avoid reallocating the drawing buffer every frame on mobile Safari.
 if(gl&&renderQuality&&!document.hidden){const q=renderQuality.current();if(q.revision!==lastQualityRevision){lastQualityRevision=q.revision;resize();}}if(indoor.walkIn&&!indoor.room){const w=indoor.walkIn,k=clamp((now-w.start)/390,0,1);state.x=w.x+(w.toX-w.x)*k;state.z=w.z+(w.toZ-w.z)*k;playerFacing=Math.atan2(w.toX-w.x,w.toZ-w.z)}const elapsed=previous>0?Math.max(0,(now-previous)/1000):0;const dt=Math.min(.07,elapsed);previous=now;tick+=dt;walkingSlow=elapsed>.10;
 if(KART.active())KART.step(dt);
 if(!document.hidden&&(lastClockSampleRaf<0||now-lastClockSampleRaf>=900)){lastClockSampleRaf=now;syncRealClock();}
 if(!indoor.room)updateMoko(now);
 const spacePhase=SPACE.phase(now),spaceHud=$('spaceHud');if(rocketCameraActive&&!spacePhase.active)restoreRocketCamera();const launchView=rocketCameraActive&&spacePhase.active&&!indoor.room;$('app').classList.toggle('cinematic-view',!!(launchView||festivalShow)&&!indoor.room&&!battleSession?.active&&!KART.active()&&fishing.stage==='idle');if(spaceHud){spaceHud.hidden=!!indoor.room||!spacePhase.active;if(!spaceHud.hidden&&spaceHud.textContent!=='🚀 '+spacePhase.label)spaceHud.textContent='🚀 '+spacePhase.label;}
  if(railRide.active)updateSeaRide(now);
 if(CIVIC)updateCivic(elapsed);
 const speed=!indoor.room&&WORKS?.onRoad(state.civic,state.x,state.z)?5.15:4.1;
 const {sx,sy,first}=takeWalkIntent();
 let stride=0;
 if(!paused&&!railRide.active&&!rocketCameraActive&&!KART.active()&&!battleSession?.active&&(sx||sy)){
  if(festivalShow)endShowView();
  if(!indoor.room){leaveOverviewForMovement();cameraPan.x=0;cameraPan.z=0;}
  const move=screenMoveVector(sx,sy,indoor.room?0:viewHeading()),walkDt=walkingDelta(elapsed,first);
  const dx=move.x*speed*walkDt,dz=move.z*speed*walkDt;
  const ox=state.x,oz=state.z;
  if(movePlayer(dx,dz,now))stride=Math.min(1.2,Math.hypot(state.x-ox,state.z-oz));
  if(dx||dz)playerFacing=Math.atan2(dx,dz);
  if(tick-lastAutoSave>3){save();lastAutoSave=tick}
 }
 if(!paused&&!indoor.walkIn&&!railRide.active&&!rocketCameraActive&&!KART.active()&&!battleSession?.active&&!(sx||sy))movePlayer(0,0,now);
 stepPhase=(stepPhase+stride*(indoor.room?3.5:4.45))%(2*Math.PI);
 walkAmount+=((stride>.001?1:0)-walkAmount)*(1-Math.exp(-18*dt));
 const fishingActive=fishing.stage!=='idle',roomActive=!!indoor.room;
 const airshowStatus=AIRSHOW?.phase(now);
 const airshowDemo=typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')==='airshow';
 const daylightAllowed=AIRSHOW?.isDay(state.timeMinutes)||airshowDemo;
 const airshowAllowed=!festivalShow&&!roomActive&&!battleSession?.active&&!KART.active()&&!rocketCameraActive&&!railRide.active&&fishing.stage==='idle';
 const airshowButton=$('airshowBtn'),airshowHud=$('airshowHud');
 if(airshowDemo)document.documentElement.dataset.airshowPhase=String(Math.round(airshowStatus?.elapsed||0));
 if(airshowButton){
  airshowButton.hidden=!daylightAllowed||!airshowAllowed;
  airshowButton.classList.toggle('active',!!airshowStatus?.active);
  airshowButton.textContent=airshowStatus?.active?'ショー終了':'航空ショー';
 }
 if(airshowHud){
  airshowHud.hidden=!airshowStatus?.active||roomActive;
  if(!airshowHud.hidden)airshowHud.textContent=airshowStatus.variant==='rainbow'
   ?'🌈 レア！ 虹のスモークで6機編隊！'
   :airshowStatus.progress>.74?'✈️ 6機が扇状に広がって帰還中！':'✈️ 6機編隊が島の上空を通過中！';
 }
 // A single optional flyover on rare eligible days, once per JST calendar
 // day even across reloads. Do not touch the island's main save snapshot.
 if(AIRSHOW&&!document.hidden&&!paused&&!airshowStatus?.active&&airshowAllowed
   &&state.timeMinutes>=10*60+30&&state.timeMinutes<=15*60
   &&airshowAutoDay!==state.realDateKey){
  airshowAutoDay=state.realDateKey;
  const key='komorebi_airshow_auto_day_v1',today=String(state.realDateKey||'');
  try{
   if(today&&localStorage.getItem(key)!==today){
    localStorage.setItem(key,today);
    if((Math.imul(state.day+101,1640531527)>>>0)%7===0&&AIRSHOW.start(now,state.timeMinutes))
     showToast('✈️ 海から6機編隊の航空ショーがやってきた！');
   }
  }catch{}
 }
  const travelPoint=railRide.active?SEA.pointAt(railRide.from==='home'?railRide.progress:1-railRide.progress):null;
  const groundShow=festivalShow&&!overviewMode&&!roomActive&&!industrialOverview&&!seaLineOverview&&!launchView&&!travelPoint&&!fishingActive&&!KART.active()&&!battleSession?.active;
  const launchSite=showOrigin();
  const festivalOrigin=launchSite;
  const focusX=cameraPan.x+(industrialOverview?45:launchView?SPACE.pad.x:festivalShow&&!roomActive?festivalOrigin[0]:travelPoint?travelPoint.x:fishingActive?(state.x-7)*.5:(seaLineOverview?31.5:overviewMode&&!roomActive?(state.currentIsland==='commerce'?53.2:1.0):state.x)), focusZ=cameraPan.z+(industrialOverview?29.5:launchView?SPACE.pad.z:festivalShow&&!roomActive?festivalOrigin[1]:travelPoint?travelPoint.z:fishingActive?(state.z+6)*.5:(seaLineOverview?-2.1:overviewMode&&!roomActive?(state.currentIsland==='commerce'?-4.5:-1.8):state.z));
  if(!roomActive){const follow=gestures?.isActive?.()?26:(fishingActive?3.6:9);
   const ease=1-Math.exp(-follow*Math.min(.25,elapsed));
   camFocus.x+=(focusX-camFocus.x)*ease;camFocus.z+=(focusZ-camFocus.z)*ease;}
 let next=findNearby();if(next?.id!==nearest?.id){nearest=next;setContext()}
 resize();
 const aspect=canvas.width/canvas.height;
 const baseDistance=festivalShow&&overviewMode?64:industrialOverview?(aspect<.70?142:100):launchView?(aspect<.70?32:27):travelPoint?21:seaLineOverview?(aspect<.70?116:90):fishingActive?(aspect<.70?14.4:12.1):(overviewMode&&!roomActive?(state.currentIsland==='commerce'?(aspect<.70?59:47):(aspect<.70?47:37)):(aspect<.70?26.0:20.5));
  const walkingView=!(roomActive||industrialOverview||seaLineOverview||overviewMode||launchView||travelPoint||fishingActive||festivalShow||KART.active()||battleSession?.active||airshowStatus?.active);
  // A two-shot follows the conversation only. Never overwrite the touch camera.
 const chatting=walkingView&&speech.actor==='mimi';
 if(!walkingView)dialogueBlend=0;
 else if(chatting||dialogueBlend){
  if(chatting&&dialogueBlend===0){
   dialogueYaw=Math.atan2(state.z-.9,1.9-state.x);
   if(Math.cos(dialogueYaw-viewHeading())<0)dialogueYaw+=Math.PI;
  }
  const target=chatting?1:0;
  dialogueBlend=reducedMotion?target:target+(dialogueBlend-target)*Math.exp(-13*Math.min(.25,elapsed));
  if(Math.abs(dialogueBlend-target)<.002)dialogueBlend=target;
 }
 const lens=walkingView?walkLens(aspect,cameraZoom,cameraPitch):
  groundShow?showLens(aspect,cameraZoom,cameraPitch):null;
 const distance=baseDistance*cameraZoom;
 const scenicAngle=viewHeading();
  const baseHeight=festivalShow&&overviewMode?42:industrialOverview?(aspect<.70?84:62):fishingActive?9.2:(seaLineOverview?66:overviewMode?(state.currentIsland==='commerce'?36:32):14.6);
  const pitch=clamp(cameraPitch,fishingActive?.03:-1.25,fishingActive?1.12:1.40);
  const spectator=launchView?(rocketCameraMode==='remote'?distantRocketSpectatorPose(spacePhase.lift,aspect):rocketSpectatorPose(spacePhase.lift,aspect)):null;
  // The low-frequency engine rumble gives a subtle ground camera jolt;
  // reduced-motion users keep a perfectly stable horizon.
  if(spectator&&!reducedMotion&&spacePhase.lift>0&&spacePhase.lift<16){
   const shake=(1-spacePhase.lift/16)*.065;
   spectator.eye[0]+=Math.sin(now*.11)*shake;
   spectator.eye[1]+=Math.cos(now*.09)*shake*.45;
  }
  const kartCamera=KART.camera();const battleCamera=battleSession?.active?BATTLE.camera(battleSession,now):null;
  const reach=lens?.reach??distance*Math.cos(pitch);
  const eye=battleCamera?battleCamera.eye:kartCamera?kartCamera.eye:roomActive?(aspect<.70?[0,12.3,20.7]:[0,8.2,13.6]):spectator?spectator.eye:travelPoint?[camFocus.x-8.5,12.5,camFocus.z+18.5]:[camFocus.x+Math.sin(scenicAngle)*reach,lens?.eyeY??baseHeight+distance*Math.sin(pitch),camFocus.z+Math.cos(scenicAngle)*reach];
 const center=battleCamera?battleCamera.center:kartCamera?kartCamera.center:roomActive?[0,.95,-.35]:spectator?spectator.center:[camFocus.x,lens?.aimY??clamp(-pitch,0,1.25)*28,camFocus.z];
 if(dialogueBlend>0){
  const mx=(state.x+1.9)*.5,mz=(state.z+.9)*.5;
  const separation=Math.hypot(state.x-1.9,state.z-.9);
  const span=Math.max(4.8,(separation+1.35)/(.85*aspect));
  const lookout=[mx+span*Math.sin(dialogueYaw),1.12+span*.21,mz+span*Math.cos(dialogueYaw)];
  const aim=[mx,aspect<.7?1.05:.9,mz];
  for(let i=0;i<3;i++){
   eye[i]+=(lookout[i]-eye[i])*dialogueBlend;
   center[i]+=(aim[i]-center[i])*dialogueBlend;
  }
 }
 // Smoothly TRACK THE SKY with the gaze only. Never teleport the character.
 const canTrackAirshow=airshowAllowed&&!spectator&&!kartCamera&&!battleCamera;
 const airshowGoal=canTrackAirshow?(airshowStatus?.look||0):0;
 // The flight phase already has a 2.1-second smoothstep ease-in and
 // 3.6-second ease-out. Do not add a second frame-rate-dependent lag: slow
 // iPhone GPUs would otherwise leave aircraft outside the camera frame.
 if(airshowGoal>0)airshowLookAmount=airshowGoal;
 else airshowLookAmount=Math.max(0,airshowLookAmount-dt*2.4);
 if(airshowStatus?.lead)airshowTarget={...(airshowStatus.cameraTarget||airshowStatus.lead)};
 if(canTrackAirshow&&airshowLookAmount>.001){
  const w=airshowLookAmount;
  center[0]+=w*(airshowTarget.x-center[0])*.96;
  center[1]+=w*(airshowTarget.y-center[1])*.96;
  center[2]+=w*(airshowTarget.z-center[2])*.96;
 }
 viewFov=battleCamera?battleCamera.fov:kartCamera?kartCamera.fov:roomActive?52:(spectator?spectator.fov:industrialOverview?68:travelPoint?56:seaLineOverview?70:overviewMode?54:lens?.fov??48);
  updateSpeechPosition(eye,center,aspect,viewFov*Math.PI/180);
 const sceneView=SCENE_OPT?.createView(lookAt(eye,center,[0,1,0]),viewFov*Math.PI/180,aspect,canvas.clientHeight||canvas.height,{slow:walkingSlow,focus:!overviewMode&&!seaLineOverview&&!industrialOverview?{x:state.x,z:state.z}:null})||null;
 if(shownFestival!==(festivalShow&&!roomActive)){
  updateClockHud();
  $('festivalViewBtn').textContent=shownFestival?'花火を終了':'花火を見る';
 }
 if(sceneView&&lens&&(groundShow||dialogueBlend>.1||cameraZoom<=1.06)){
  const subjects=[[state.x,state.z]];
  if(dialogueBlend>.1)subjects.push([1.9,.9]);
  sceneView.blocksFace=(x,z,h,r,y)=>subjects.some(([px,pz])=>SCENE_OPT.blocksFace(eye,px,pz,x,z,h,r,y??1.76*WALK_SCALE));
  sceneView.hiddenLamps=NIGHT_LIGHTS?.homeLamps.map(([x,z])=>sceneView.blocksFace(x,z,2.54,.19));
 }
 if(sceneView&&(lens||fishingActive)){
  sceneView.watchingSky=groundShow;
  sceneView.hideCourse=state.currentIsland!=='commerce'&&state.x<29&&state.z<36;
  const blocks=(x,z,h,r)=>SCENE_OPT.blocksFace(eye,state.x,state.z,x,z,h,r,1.19*WALK_SCALE)||
   (fishingActive&&SCENE_OPT.blocksFace(eye,-7,6,x,z,h,r+.62,.14));
  sceneView.blocksBuilding=c=>SCENE_OPT.blocksBuilding(eye,state.x,state.z,c);
  const hiddenHouses=villageHouses.map(sceneView.blocksBuilding);
  const hiddenLamps=sceneView.hiddenLamps||NIGHT_LIGHTS?.homeLamps.map(()=>false)||[];
  sceneView.hiddenLights=visualDetail?hiddenLamps.concat(hiddenHouses):hiddenHouses;
  sceneView.blocksTree=c=>blocks(c.x,c.z,c.y*2,c.tree);
  if(fishingActive)sceneView.blocksFace=blocks;
 }
 const sceneMinutes=battleSession?.active?13*60+45:festivalShow&&!roomActive?22*60+30:airshowDemo?12*60:(previewLighting??state.timeMinutes);const lighting=DAYLIGHT.paletteAt(sceneMinutes);
 const weather=ART&&!roomActive&&!battleSession?.active&&useEnhancedGraphics()?ART.atmosphere(sceneMinutes,climate,lighting):null;
 if(weather){lighting.fog=weather.fog;lighting.top=weather.top;}
  const fireworksIntensity=festivalShow?1:lighting.stars;
  const level=festivalLevel();
  if(festivalShow&&!roomActive){
   lighting.top=[.022,.043,.132];lighting.horizon=[.106,.16,.29];lighting.fog=[.065,.11,.22];
  }
  const festivalClock=festivalShow?Math.max(0,now-festivalStartedAt):now;
  const observing=festivalShow&&!roomActive&&!battleSession?.active&&!KART.active()&&!launchView;
  if(observing){if(!document.hidden)updateFestivalAudio(festivalClock,level);}
  else if(soundBus)stopFestivalAudio();
  if(!observing&&$('app').classList.contains?.('festival-photo'))$('app').classList.remove('festival-photo');
 if($('nightSky')?.style)$('nightSky').style.opacity=roomActive||skyRenderer?'0':String(lighting.stars);
 if(ctx2d){drawSoftware(now,eye,aspect,lighting,center,sceneMinutes,sceneView,festivalClock);paintBattleOverlay(now,battleCamera);requestAnimationFrame(render);return;}
 const indoorShade=roomActive?.06:battleSession?.active?.06:lighting.darkness;
 gl.clearColor(roomActive?.86:lighting.top[0],roomActive?.84:lighting.top[1],roomActive?.77:lighting.top[2],1);
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 if(!roomActive&&skyRenderer){
  if(NATURE&&!battleSession?.active&&useEnhancedGraphics())skyRenderer.draw(lighting.top,lighting.horizon,{enhanced:true,view:lookAt(eye,center,[0,1,0]),fov:viewFov*Math.PI/180,aspect,sun:NATURE?.sunDirection(sceneMinutes),festival:observing,darkness:lighting.darkness,time:reducedMotion?0:now*.001});
  else skyRenderer.draw(lighting.top,lighting.horizon);
 }
 if(!roomActive&&!battleSession?.active&&festivalRenderer)festivalRenderer.draw(festivalClock,fireworksIntensity,canvas.width/Math.max(1,canvas.clientWidth||1),reducedMotion);
 gl.useProgram(prog);
 gl.uniform1f(uOpacity,1);
 gl.uniformMatrix4fv(uView,false,lookAt(eye,center,[0,1,0]));
 gl.uniformMatrix4fv(uProj,false,perspective(viewFov*Math.PI/180,aspect,.1,220));
 gl.uniform3f(uFog,...(roomActive?[.89,.80,.68]:lighting.fog));
 gl.uniform1f(uLight,indoorShade);
 gl.uniform1f(uBattleLook,battleSession?.active?1:0);
 const festivalLight=(!roomActive&&!battleSession?.active&&!reducedMotion&&FESTIVAL)?FESTIVAL.burstLighting(festivalClock,fireworksIntensity,level):null;
 gl.uniform3fv(uFestivalTint,festivalLight?.color||[1,.8,.5]);
 gl.uniform1f(uFestivalGlow,festivalLight?.strength||0);
 if(uLaunchSite&&festivalLight?.strength){
  gl.uniform2f(uLaunchSite,...launchSite);
  gl.uniform4fv(uReflections,festivalLight.reflections);
 }
 const enhanced=!roomActive&&!battleSession?.active&&useEnhancedGraphics()&&!!villageMap;
 gl.uniform1f(uDetail,enhanced?1:0);
 gl.uniform1f(uSurface,0);
 if(enhanced){
  gl.uniform4f(uSunAmber,...(weather?.sun||[.5,.92,.45]),weather?.amber||0);
  gl.uniform4f(uGrassHaze,...(climate?.grass||[.54,.78,.38]),climate?.haze||0);
  gl.uniform1f(uSceneTime,reducedMotion?0:(now*0.001)%(20*Math.PI));
  gl.uniform3fv(uEye,eye);
  gl.uniform3fv(uSkyTint,lighting.horizon);
  gl.uniform4f(uActors,railRide.active||KART.active()?999:state.x,railRide.active||KART.active()?999:state.z,1.9,.9);
  gl.uniform4f(uCoastHome,homeCoast.x,homeCoast.z,homeCoast.rx,homeCoast.rz);
  gl.uniform4f(uCoastCity,cityCoast.x,cityCoast.z,cityCoast.rx,cityCoast.rz);
 }
 bindGeometry(roomActive?indoor.buffer:worldBuffer);
 if(enhanced&&softwareSeaCount>0){
  gl.uniform1f(uSurface,1);
  gl.drawArrays(gl.TRIANGLES,0,softwareSeaCount);
  gl.uniform1f(uSurface,2);
  gl.drawArrays(gl.TRIANGLES,softwareSeaCount,softwareGroundCount-softwareSeaCount);
  gl.uniform1f(uSurface,0);
  if(staticChunks.length&&SCENE_OPT&&sceneView){for(const r of SCENE_OPT.visibleRanges(staticChunks,sceneView))gl.drawArrays(gl.TRIANGLES,r.first,r.count);}
  else gl.drawArrays(gl.TRIANGLES,softwareGroundCount,worldVerts-softwareGroundCount);
 }else if(!roomActive&&!battleSession?.active&&staticChunks.length&&SCENE_OPT&&sceneView){
  gl.drawArrays(gl.TRIANGLES,0,softwareGroundCount);
  for(const r of SCENE_OPT.visibleRanges(staticChunks,sceneView))gl.drawArrays(gl.TRIANGLES,r.first,r.count);
 }else gl.drawArrays(gl.TRIANGLES,0,roomActive?indoor.count:worldVerts);
 const d=buildDynamic(now,false,sceneView);
 gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuffer);gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);
 bindGeometry(dynamicBuffer);gl.drawArrays(gl.TRIANGLES,0,d.length/9);
 gl.uniform1f(uDetail,0); // Emissive city lights retain their original color.
  if(!battleSession?.active)drawCityNightLights(now,indoorShade,sceneView?.hiddenLights);
 // Separate transparent rocket pass; smoke, village and launch tower stay opaque.
 const shipOpacity=battleSession?.active?0:SPACE.phase(now).opacity;
 if(shipOpacity>0){
  const ship=buildRocketDynamic(now);
  if(ship.length){
   gl.bindBuffer(gl.ARRAY_BUFFER,rocketBuffer);gl.bufferData(gl.ARRAY_BUFFER,ship,gl.DYNAMIC_DRAW);
   bindGeometry(rocketBuffer);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   gl.depthMask(false);gl.uniform1f(uOpacity,shipOpacity);
   gl.drawArrays(gl.TRIANGLES,0,ship.length/9);
   gl.depthMask(true);gl.disable(gl.BLEND);gl.uniform1f(uOpacity,1);
  }
 }
 if(enhanced&&nightRenderer&&indoorShade>.30){
  nightRenderer.draw(lookAt(eye,center,[0,1,0]),perspective(viewFov*Math.PI/180,aspect,.1,220),indoorShade,reducedMotion?0:(now*.001)%(20*Math.PI),sceneView?.hiddenLights);
  gl.useProgram(prog);
 }
 if(!roomActive&&!battleSession?.active&&worldFestivalRenderer){worldFestivalRenderer.draw(festivalClock,fireworksIntensity,launchSite,lookAt(eye,center,[0,1,0]),perspective(viewFov*Math.PI/180,aspect,.1,220),canvas.width/Math.max(1,canvas.clientWidth||1),reducedMotion,level)}
 paintBattleOverlay(now,battleCamera);
  requestAnimationFrame(render)}

// The phone's wall clock (formatted as Japan Standard Time) owns the game's date and sky.
// Manual fast-forward is intentionally disabled in real-time mode.
let shownFestival=false,shownClockMinute=-1,lastClockSampleRaf=-1,lastClockSave=0;
function updateClockHud(){
 const phase=DAYLIGHT.phaseOf(state.timeMinutes);
 const label=DAYLIGHT.format(state.timeMinutes);
 shownFestival=festivalShow&&!indoor.room;
 $('timePill').textContent=shownFestival?'花火観覧中':label+' '+phase.label+' · JST';
 $('timePill').setAttribute?.('aria-label',shownFestival?'花火観覧中':'日本標準時 '+label+' '+phase.label+' と同期中');
 $('dayPill').textContent=state.day+'日目';
 $('app').dataset.timePhase=phase.id;
 if($('nightSky')?.style)$('nightSky').style.opacity=indoor.room?'0':String(DAYLIGHT.paletteAt(state.timeMinutes).stars);
 shownClockMinute=Math.floor(state.timeMinutes);
}
function syncRealClock(epochMilliseconds=Date.now(),notify=false){
 const live=DAYLIGHT.realTimeAt(epochMilliseconds);
 const previousPhase=DAYLIGHT.phaseOf(state.timeMinutes).id;
 const oldSeason=climate?.season;
 if(artDay!==live.dateKey){artDay=live.dateKey;climate=ART?.climate(artDay,previewQuery);}
 const previousKey=state.realDateKey;
 const passed=previousKey?DAYLIGHT.calendarDayDiff(previousKey,live.dateKey):0;
 if(!previousKey||passed>0)state.realDateKey=live.dateKey;
 state.timeMinutes=live.minutes;
 // Resources refresh once per calendar day, including time spent away from the app.
 if(passed>0){
  state.day+=passed;
  state.harvested=[];state.shells=[];state.talkedDay=0;
 }
 if(!state.redevelopmentDateKey)state.redevelopmentDateKey=live.dateKey;
  const buildDays=Math.max(0,DAYLIGHT.calendarDayDiff(state.redevelopmentDateKey,live.dateKey));
  if(buildDays>0){state.redevelopmentProgress=REDEVELOPMENT.advance(state.redevelopmentProgress,buildDays);state.redevelopmentDateKey=live.dateKey;rebuildWorld();updateRedevelopmentHud()}
  else if(climate?.season!==oldSeason)rebuildWorld();
  if(passed>0||Math.floor(state.timeMinutes)!==shownClockMinute)updateClockHud();
 if(passed>0){
  save();
  if(notify)showToast('🌅 日付が変わったよ！ '+state.day+'日目');
 }else if(notify&&previousPhase!==DAYLIGHT.phaseOf(state.timeMinutes).id){
  const phase=DAYLIGHT.phaseOf(state.timeMinutes);
  showToast(phase.icon+' '+phase.label+'の時間になったよ');
 }
 if(tick-lastClockSave>=20){lastClockSave=tick;save();}
 return {dateKey:live.dateKey,minutes:live.minutes,daysPassed:Math.max(0,passed)};
}
function beginSeaJourney(){
 if(paused||indoor.room||railRide.active||fishing.stage!=='idle')return false;
 const departure=SEA.nearestStation(state.x,state.z);
 if(!departure){showToast('🚉 駅に近づいてから列車に乗ろう');return false}
 railRide.from=departure.island;railRide.to=departure.island==='home'?'commerce':'home';
 railRide.progress=0;railRide.startedAt=performance.now();railRide.active=true;paused=true;
 overviewMode=false;seaLineOverview=false;$('redevelopmentViewBtn').classList.remove('active');
 clearWalkInput();
 $('trainHud').hidden=false;$('app').classList.add('train-riding');
 $('trainHudText').textContent='🚆 フリーダムシーライン · '+(railRide.to==='commerce'?'みなと駅':'フリーダム駅')+'へ';
 $('interactHint').textContent='🚆 海の上を走っているよ';
 $('actionBtn').textContent='🚆 移動中…';
 save();
 return true;
}
function updateSeaRide(now){
 if(!railRide.active)return;
 railRide.progress=clamp((now-railRide.startedAt)/railRide.duration,0,1);
 if(railRide.progress<1)return;
 railRide.active=false;railRide.progress=railRide.to==='commerce'?1:0;
 const destination=railRide.to==='commerce'?SEA.stations[1]:SEA.stations[0];
 state.x=destination.x;state.z=destination.z;state.currentIsland=railRide.to;
 overviewMode=true;$('redevelopmentViewBtn').classList.add('active');
 state.seaLineRides=(state.seaLineRides||0)+1;state.angle=0;
 camFocus.x=state.x;camFocus.z=state.z;paused=false;
 $('trainHud').hidden=true;$('app').classList.remove('train-riding');
 nearest=null;setContext();save();updateHud();
 showToast(railRide.to==='commerce'?'🛍️ 商業島に到着！ お店を探検しよう':'🌿 フリーダムアイランドに帰ってきたよ！');
}
function startAirshow(){
 if(!AIRSHOW||indoor.room||paused||railRide.active||rocketCameraActive||KART.active()
   ||battleSession?.active||fishing.stage!=='idle'){
  showToast('✈️ 島の外で、別のイベントがないときに見られるよ');return false;
 }
 if(AIRSHOW.active(performance.now())){
  AIRSHOW.cancel();showToast('✈️ 航空ショーを終了したよ');return true;
 }
 if(!AIRSHOW.start(performance.now(),state.timeMinutes)){
  showToast('☀️ 航空ショーは朝7時〜夕方6時30分の昼間限定だよ');return false;
 }
 showToast('✈️ 海の向こうから6機編隊が近づいてくるよ！');
 return true;
}
function saveNow(){
 if(paused)return;
 syncRealClock();
 save();
 showToast('💾 セーブしたよ！ 時間は日本時間と同期中');
}

let lastAutoSave=0;
function showToast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toaster);toaster=setTimeout(()=>el.classList.remove('show'),2900)}
// Audio is opt-in via the festival menu. Reuse one decoded noise buffer;
// one gain bus silences surf and all pending booms on exit or page hide.
function enableFestivalAudio(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio||reducedMotion)return;
 try{
  const ctx=fireworksAudio??=new Audio();
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  if(soundBus)return;
  if(!surfNoise){
   surfNoise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
   const data=surfNoise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  soundBus=ctx.createGain();
  soundBus.connect(ctx.destination);
  surf=ctx.createBufferSource();surf.buffer=surfNoise;surf.loop=true;
  const filter=ctx.createBiquadFilter();
  filter.type='lowpass';filter.frequency.value=820;
  surfGain=ctx.createGain();surfGain.gain.value=.015;
  surf.connect(filter);filter.connect(surfGain);surfGain.connect(soundBus);surf.start();
  lastBoom=-1;
 }catch(error){stopFestivalAudio();console.warn('Fireworks audio unavailable',error)}
}
function stopFestivalAudio(){
 soundBus?.disconnect();surf?.stop();soundBus=null;surf=null;
}
function updateFestivalAudio(ms,level){
 const ctx=fireworksAudio;
 if(!soundBus||ctx.state!=='running'||!FESTIVAL?.spectacleEventsAt)return;
 const now=ctx.currentTime;
 surfGain.gain.setTargetAtTime(.035+.019*Math.sin(ms*.0012),now,.16);
 for(const {spec,age,index,cycle} of FESTIVAL.spectacleEventsAt(ms,level)){
  const delay=200+spec.y*4,key=cycle*1000+index;
  if(age<delay||age>delay+330||key<=lastBoom)continue;
  lastBoom=key;
  const gain=ctx.createGain(),tone=ctx.createOscillator(),noise=ctx.createBufferSource();
  const filter=ctx.createBiquadFilter(),length=spec.kind==='willow'?2.1:1.1;
  gain.gain.setValueAtTime(.0001,now);
  gain.gain.exponentialRampToValueAtTime(.032+.008*spec.r,now+.018);
  gain.gain.exponentialRampToValueAtTime(.0001,now+length);
  tone.frequency.setValueAtTime(112,now);tone.frequency.exponentialRampToValueAtTime(38,now+.32);
  noise.buffer=surfNoise;filter.type='lowpass';filter.frequency.value=710;
  noise.connect(filter);filter.connect(gain);tone.connect(gain);gain.connect(soundBus);
  tone.start(now);noise.start(now);tone.stop(now+length);noise.stop(now+length);
 }
}
function save(){try{const snapshot=(indoor.room||indoor.transition)&&indoor.original?{...state,x:indoor.original.x,z:indoor.original.z,angle:indoor.original.angle}:state;localStorage.setItem(KEY,JSON.stringify(snapshot));$('saveStatus').textContent='● セーブ済'}catch{$('saveStatus').textContent='⚠ 保存できません'}}
function updateRedevelopmentHud(){const p=REDEVELOPMENT.clamp(state.redevelopmentProgress);$('redevelopmentPercent').textContent=p+'%';$('redevelopmentLabel').textContent=p>=100?'🏙️ 新しいマンションが完成！':'🏗️ 島の再開発中 · '+REDEVELOPMENT.stage(p);if($('redevelopmentFill').style)$('redevelopmentFill').style.width=p+'%';$('redevelopmentHud').setAttribute?.('aria-label','島の再開発 '+p+'%・詳細を開く')}
function updateHud(){ updateCivicFund();updateClockHud();updateRedevelopmentHud();$('coinPill').textContent=String(state.coins);$('coinPill').setAttribute?.('aria-label','所持コイン '+state.coins);if($('islandNamePill'))$('islandNamePill').textContent=state.currentIsland==='commerce'?'🛍️ 商業島・みなと島':'🌿 フリーダムアイランド';
 let msg='🎉 おねがい達成！';if(!state.claimed[0])msg='🍎 果物を3個集めよう '+Math.min(3,state.questBerries)+'/3';else if(!state.claimed[1])msg='🏪 お店で何か売ってみよう';else if(!state.claimed[2])msg='🥕 畑でにんじんを育てよう';$('missionShort').textContent=msg}
function setContext(){if(KART.active()||battleSession?.active)return;if(fishing.stage!=='idle'||indoor.transition||watering.active||railRide.active)return;const t=nearest;if(indoor.room){const names={exit:'島に出る',clerk:'店員さんと話す',seeds:'商品を見る',goods:'買取をお願い',bed:'ベッドで休む',dresser:'着替える',table:'作業テーブルを見る'};$('interactHint').textContent=t?t.icon+' '+t.name+' に近づいたよ':'🏠 室内を歩いて探検しよう';$('actionBtn').textContent=t?names[t.id]:'調べる';return}$('interactHint').textContent=t?t.icon+' '+t.name+' が近くにあるよ':'島を自由に探検しよう';$('actionBtn').textContent=t?(t.id==='shop'?'お店に入る':(t.id==='npc'||t.id==='moko')?'話しかける':t.id==='home'?'家に入る':t.id==='cottage'?'コテージに入る':t.id==='seaStationHome'||t.id==='seaStationCity'?'列車に乗る':t.id.startsWith('city')?'施設を利用する':t.id==='redevelopment'?'工事現場を見る':t.id==='battleArena'?'バトルをする':t.id==='kartTrack'?'カートレース':t.id==='industrialFactory'?'工場を見る':t.id==='industrialPort'?'積み込み港を見る':t.id==='spaceport'?(SPACE.phase(performance.now()).active?'発射進行中':'🚀 ロケット発射'):t.id==='camp'?'休憩する':t.id==='falls'?'滝を眺める':t.id==='pier'?'海を眺める':t.id==='pond'?'釣りをする':t.id.startsWith('plot')?plotActionLabel(Number(t.id.slice(4))):t.id.startsWith('shell')?'拾う':t.id.startsWith('resource')?'受け取る':'採集する'):'調べる'}
function give(id,amount){state.inventory[id]=(state.inventory[id]||0)+amount}
function price(id){return Math.max(1,Math.round(basePrice[id]*(.86+(state.day*37+id.length*13)%29/100)))}
function maybeQuest(){if(!state.claimed[0]&&state.questBerries>=3){state.claimed[0]=true;state.coins+=70;showToast('🎉 おねがい達成！ 70コインをゲット');return}if(state.claimed[0]&&!state.claimed[1]&&state.questSold){state.claimed[1]=true;state.coins+=80;showToast('🎉 商売の達人！ 80コインをゲット');return}if(state.claimed[1]&&!state.claimed[2]&&state.questGrown){state.claimed[2]=true;state.coins+=100;showToast('🎉 初めての収穫！ 100コインをゲット')}}
function beginRocketLaunch(){return launchRocketWithView('pad')}
function launchRocketWithView(requestedView='pad'){
 if(!window.KomorebiSpaceport||indoor.room||railRide.active)return false;
 if(!SPACE.startLaunch(performance.now())){showToast('🚀 打ち上げ進行中！');return false;}
 AIRSHOW?.cancel();
 const fromHere=requestedView==='here'&&dist(state.x,state.z,SPACE.pad.x,SPACE.pad.z)>15;
 rocketCameraMode=fromHere?'remote':'pad';
 rocketViewOrigin=fromHere?{x:state.x,z:state.z}:null;
 rocketPriorView=fromHere?{
  overviewMode,industrialOverview,seaLineOverview,festivalShow,
  yaw:cameraYaw,pitch:cameraPitch,zoom:cameraZoom,
  panX:cameraPan.x,panZ:cameraPan.z,focusX:camFocus.x,focusZ:camFocus.z
 }:null;
 LAUNCH_AUDIO?.play?.();
 rocketCameraActive=true;
 festivalShow=false;overviewMode=false;seaLineOverview=false;industrialOverview=false;
 cameraYaw=0;cameraPitch=0;cameraZoom=1;
 cameraPan.x=0;cameraPan.z=0;
 camFocus.x=fromHere?state.x:SPACE.pad.x;
 camFocus.z=fromHere?state.z:SPACE.pad.z;
 $('redevelopmentViewBtn').classList.remove('active');
 clearWalkInput();
 showToast(fromHere?'🚀 この場所から発射を見よう！ 6秒後に離陸':'🚀 発射まで6秒！ 空を見上げよう！');
 setContext();return true;
}
let kartPriorView=null;
function startKartRace(){
 if(indoor.room||railRide.active||rocketCameraActive||fishing.stage!=='idle')return false;
 kartPriorView={overviewMode,seaLineOverview,industrialOverview,festivalShow,yaw:cameraYaw,pitch:cameraPitch,zoom:cameraZoom,panX:cameraPan.x,panZ:cameraPan.z,focusX:camFocus.x,focusZ:camFocus.z};
 closePanel();KART.start();
 for(const key of Object.keys(input))input[key]=false;
 overviewMode=false;seaLineOverview=false;industrialOverview=false;festivalShow=false;
 cameraYaw=0;cameraPitch=0;cameraZoom=1;cameraPan.x=0;cameraPan.z=0;
 $('redevelopmentViewBtn').classList.remove('active');showToast('🏁 3、2、1… スタート！');return true;
}
function stopKartRace(){
 KART.stop();
 if(kartPriorView){overviewMode=kartPriorView.overviewMode;seaLineOverview=kartPriorView.seaLineOverview;industrialOverview=kartPriorView.industrialOverview;festivalShow=kartPriorView.festivalShow;cameraYaw=kartPriorView.yaw;cameraPitch=kartPriorView.pitch;cameraZoom=kartPriorView.zoom;cameraPan.x=kartPriorView.panX;cameraPan.z=kartPriorView.panZ;camFocus.x=kartPriorView.focusX;camFocus.z=kartPriorView.focusZ;}
 kartPriorView=null;$('redevelopmentViewBtn').classList.toggle('active',overviewMode);nearest=findNearby();setContext();showToast('🌿 フリーダムアイランドに戻ったよ');
}

function updateBattleAudioButton(){
 const btn=$('battleAudioBtn');if(!btn)return;
 btn.hidden=!BATTLE_AUDIO;if(!BATTLE_AUDIO)return;
 const on=BATTLE_AUDIO.enabled();btn.textContent=on?'🔊 音 ON':'🔇 音 OFF';btn.setAttribute('aria-pressed',String(on));
}
function tickBattleCinematic(now=performance.now()){
 const session=battleSession?.active?battleSession:null,seq=session?.cinematic;
 if(!session)return;
 BATTLE_AUDIO?.tick(seq,now);
 const ending=session.resultScene;
 if(seq&&BATTLEFX&&!BATTLEFX.active(seq,now)){
  session.cinematic=null;
  $('app').classList.remove('vfx-impact');
  updateBattleHud();
 }
 if(ending&&now>=ending.at){
  if(!ending.started){
   ending.started=true;BATTLE_AUDIO?.result(ending.kind);updateBattleHud();
  }
  if(!ending.done&&now>=ending.at+ending.duration){
   ending.done=true;updateBattleHud();
  }
  return;
 }
 if(!session.cinematic||!BATTLEFX)return;
 // Update only when a visible phase changes, not every animation frame.
 const t=(now-seq.at)/seq.duration;
 const phase=[.30,.38,.61,.79,.94].filter(v=>t>=v).length;
 if(seq.hudPhase!==phase){seq.hudPhase=phase;updateBattleHud()}
}
function paintBattleOverlay(now,battleCamera){
 // Cinematic timing is independent of the optional legacy 2D canvas.
 tickBattleCinematic(now);
}

function updateBattleHud(){
 if(!battleSession?.active)return;
 const s=battleSession,seq=s.cinematic,now=performance.now(),attacking=!!BATTLEFX?.active(seq,now),ending=s.resultScene,showResult=!!ending&&now>=ending.at,resultPlaying=!!ending&&now<ending.at+ending.duration,animating=attacking||resultPlaying,t=attacking?Math.max(0,Math.min(1,(now-seq.at)/seq.duration)):1;
 const hero=attacking&&t<.94&&seq.heroId?s.team.find(p=>p.id===seq.heroId)||s.team[s.activeIndex]:s.team[s.activeIndex],foe=s.foe,ended=s.phase==='end'&&!animating,movesOpen=$('battleMoves').dataset.open==='yes';
 const support=seq&&['friend','rest','item'].includes(seq.id);
 const before=seq?.before;
 const heroHP=attacking&&before&&t<.79?(support&&t>.30?seq.heroAfterSupport??hero.hp:before.heroHP):hero.hp;
 const foeHP=attacking&&before&&t<.38?before.foeHP:foe.hp;
 $('battlePlayerName').textContent=hero.icon+' '+hero.name+' Lv.'+hero.level;
 $('battleFoeName').textContent=foe.icon+' '+foe.name+' Lv.'+foe.level;
 $('battlePlayerHP').textContent=heroHP+' / '+hero.maxHp;
 $('battleFoeHP').textContent=foeHP+' / '+foe.maxHp;
 $('battlePlayerFill').style.width=(heroHP/hero.maxHp*100)+'%';
 $('battleFoeFill').style.width=(foeHP/foe.maxHp*100)+'%';
 $('battlePlayerFill').classList.toggle('low',heroHP/hero.maxHp<=.3);
 $('battleFoeFill').classList.toggle('low',foeHP/foe.maxHp<=.3);
 const resultBanner=$('battleResultBanner');
 if(resultBanner){
  resultBanner.hidden=!showResult;
  resultBanner.dataset.kind=ending?.kind||'';
  $('battleResultTitle').textContent=ending?.kind==='win'?'勝利！':'敗北';
  $('battleResultDetail').textContent=ending?.kind==='win'?'獲得 60 コイン':'また挑戦しよう！';
 }
 $('battleMessage').textContent=attacking?(t<.61?seq.firstMessage:seq.replyMessage||seq.firstMessage):s.log;
 $('app').classList.toggle('battle-result',showResult);
 $('app').classList.toggle('battle-animating',animating);
 $('battleActions').hidden=ended||movesOpen||animating;
 $('battleMoves').hidden=ended||!movesOpen||animating;
 $('battleBackBtn').hidden=ended||!movesOpen;
 $('battleEndBtn').hidden=!ended;
 if(ended)$('battleEndBtn').textContent=s.result==='win'?'🏆 勝利！ 島に戻る':'🏝️ 島の散策に戻る';
 $('battleItemBtn').disabled=animating||s.kit<=0;
 for(const id of ['battleAttackBtn','battleFriendBtn','battleRunBtn'])$(id).disabled=animating;
 document.querySelectorAll('[data-battle-move]').forEach(btn=>{btn.disabled=animating});
 $('battleItemBtn').textContent='🧰 どうぐ ×'+s.kit;
}
function battleAction(id){
 const s=battleSession;
 if(!s?.active||s.phase!=='command'||BATTLEFX?.active(s.cinematic,performance.now()))return false;
 const beforeHero=s.team[s.activeIndex],before={heroHP:beforeHero.hp,foeHP:s.foe.hp,heroId:beforeHero.id};
 let success=false;
 if(id==='friend')success=BATTLE.switchFriend(s);
 else if(id==='item')success=BATTLE.item(s);
 else if(id==='flee')success=BATTLE.flee(s);
 else success=BATTLE.move(s,id);
 if(!success){updateBattleHud();return false;}
 if(s.effect)s.effect.at=performance.now();
 s.cinematic=id==='flee'?null:BATTLEFX?.create(id,performance.now(),reducedMotion)||null;
 if(s.cinematic){
  const hero=id==='friend'?s.team[s.activeIndex]:beforeHero;
  const parts=s.log.split('　');
  Object.assign(s.cinematic,{heroId:hero.id,before:{...before,heroHP:id==='friend'?hero.hp:before.heroHP},heroAfterSupport:id==='rest'?Math.min(hero.maxHp,before.heroHP+13):id==='item'?Math.min(hero.maxHp,before.heroHP+18):hero.hp,reply:s.result!=='win',replyKind:s.turn%3===1?'leaf':'tackle',firstMessage:parts[0],replyMessage:parts[1]||''});
 }
 if(s.phase==='end'&&['win','lose'].includes(s.result)){
  const at=s.cinematic?s.cinematic.at+s.cinematic.duration:performance.now();
  s.resultScene={kind:s.result,at,duration:reducedMotion?650:1800,reduce:!!reducedMotion,started:false,done:false};
 }
 $('battleMoves').dataset.open='no';
 if(s.phase==='end'&&s.result==='win'){
  state.battleWins=(state.battleWins||0)+1;
  state.coins+=60;
  s.log+='　🪙 ごほうび60コイン！';
  updateHud();save();
 }
 updateBattleHud();
 return true;
}
function startIslandBattle(){
 if(!BATTLE.create||battleSession?.active||paused||indoor.room||railRide.active||
    KART.active()||rocketCameraActive||fishing.stage!=='idle'||watering.active)return false;
 battleBefore={x:state.x,z:state.z,island:state.currentIsland,angle:state.angle,
   overviewMode,seaLineOverview,industrialOverview,festivalShow,
   cameraPitch,cameraYaw,cameraZoom,panX:cameraPan.x,panZ:cameraPan.z};
 AIRSHOW?.cancel();
 battleSession=BATTLE.create();
 BATTLE_AUDIO?.start();updateBattleAudioButton();
 // Do not modify saved world coordinates: the battle is a temporary camera scene.
 paused=true;overviewMode=false;seaLineOverview=false;industrialOverview=false;festivalShow=false;
 cameraPitch=0;cameraYaw=0;cameraZoom=1;cameraPan.x=0;cameraPan.z=0;
 for(const k of Object.keys(input))input[k]=false;
 $('battleMoves').dataset.open='no';
 $('battleHud').hidden=false;$('app').classList.add('battling');rebuildWorld();
 $('battleBtn').classList.add('active');
 updateBattleHud();updateHud();
 return true;
}
function finishIslandBattle(){
 if(!battleSession?.active)return false;
 BATTLE_AUDIO?.stop();
 const pos=battleBefore;
 battleSession.active=false;battleSession=null;battleBefore=null;$('app').classList.remove('vfx-impact');rebuildWorld();
 $('battleHud').hidden=true;$('app').classList.remove('battling');$('app').classList.remove('battle-animating');$('app').classList.remove('battle-result');
 $('battleBtn').classList.remove('active');
 paused=false;
 if(pos){
  state.x=pos.x;state.z=pos.z;state.angle=pos.angle;state.currentIsland=pos.island;
  overviewMode=pos.overviewMode;seaLineOverview=pos.seaLineOverview;industrialOverview=pos.industrialOverview;
  festivalShow=pos.festivalShow;
  cameraPitch=pos.cameraPitch;cameraYaw=pos.cameraYaw;cameraZoom=pos.cameraZoom;
  cameraPan.x=pos.panX;cameraPan.z=pos.panZ;
  camFocus.x=state.x;camFocus.z=state.z;
 }
 nearest=findNearby();updateHud();setContext();save();
 showToast('🌿 いつもの島の暮らしに戻ったよ！');
 return true;
}

function interact(){if(paused||battleSession?.active)return;if(indoor.room){interactInside();return}const t=findNearby();if(!t){showToast('🌿 気になる場所に近づいて「調べる」を押そう');return}const id=t.id;
 if(id.startsWith('resource')){const i=Number(id.slice(8));const p=resourceSpots[i];if(!p||resourceCollected(i))return;state.harvested.push(100+i);if(p.type==='lumber'){give('wood',2);showToast('📦 建設資材から木材2個を受け取った！')}else{give('berry',2);state.questBerries+=2;showToast('🧺 かごから果物2個を受け取った！')}maybeQuest()}
 else if(id.startsWith('shell')){const i=Number(id.slice(5));state.shells.push(i);give('shell',1);showToast('🐚 貝がらを拾った！')}
 else if(id.startsWith('plot')){const i=Number(id.slice(4)),f=state.farm[i];
  if(!f){if(state.inventory.seed<=0){showToast('🌱 種がないよ。お店で買おう！');return}state.inventory.seed--;state.farm[i]={day:state.day};showToast('🌱 種をまいたよ！ 次は水をあげてみよう')}
  else if(cropGrowth(f)>=2){state.farm[i]=null;give('carrot',3);state.questGrown=true;maybeQuest();showToast('🥕 にんじんを3個収穫した！')}
  else if(f.wateredDay===state.day){showToast('💦 この畑は今日もう水やり済み！')}
  else{beginWatering(i);return}
 }
 else if(id==='pond'){startFishing()}
  else if(id==='battleArena'){startIslandBattle();return}
 else if(id==='npc'){const first=state.talkedDay!==state.day;npcGiftToday=first;state.talkedDay=state.day;if(first){give('seed',1);save()}openRoomDialogue('mimi')}
 else if(id==='moko'){
  const first=state.mokoGiftDay!==state.day;
  mokoGiftToday=first;mokoConversation=0;mokoHold={...mokoPose};
  if(first){state.mokoGiftDay=state.day;give('berry',1);save();updateHud()}
  openRoomDialogue('moko');
 }
 else if(id==='cottage')enterRoom('home',{x:9.5,z:-7.95});
  else if(id==='camp')showToast('🏕️ 森のキャンプ場。焚き火を囲んでひと休み！');
  else if(id==='falls')showToast('💦 滝から流れる小川。木の橋を渡ってみよう！');
  else if(id==='pier')showToast('🛶 海辺の桟橋。波がきらきらしているよ！');
   else if(id==='westVillage')showToast('🏘️ 新しい西町。昔からのフリーダムアイランドと歩道でつながっているよ！');
   else if(id==='westResidences')showToast('🏡 丘の住宅街。建物は住民の背丈に合わせた階高で建てられているよ！');
   else if(id==='hillPark')showToast('🌄 見晴らし公園。広くなった島を散策してみよう！');
  else if(id==='industrialFactory'||id==='industrialPort')openPanel('industry');
  else if(id==='kartTrack')openPanel('kart');
  else if(id==='spaceport')beginRocketLaunch();
  else if(id==='redevelopment')openPanel('redevelopment');
  else if(id==='seaStationHome'||id==='seaStationCity')beginSeaJourney();
  else if(id.startsWith('city'))openPanel(id);
  else if(id==='shop')enterRoom('shop');else if(id==='home')enterRoom('home');
 updateHud();save();setContext()}


// NPC speech follows the same camera projection as the 3D island (including Canvas2D fallback).
const speech={actor:null,started:0};
let dialogueBlend=0,dialogueYaw=0;
const speechAnchors={clerk:[0,2.97,-3.24],mimi:[1.9,2.95*WALK_SCALE,.9],moko:[mokoPose.x,2.37*NEIGHBOR_SCALE,mokoPose.z]};
function showSpeech(actor,name,message){
 if(!speechAnchors[actor])return;
 if(speech.actor!==actor)speech.started=null;
 speech.actor=actor;
 $('speechName').textContent=name;
 $('speechText').textContent=message;
 $('speechBubble').hidden=false;
 $('speechBubble').style.visibility='visible';
 if(indoor.room)$('roomHud').hidden=true;
}
function hideSpeech(){
 const previous=speech.actor;
 speech.actor=null;
 if(previous==='moko')mokoHold=null;
 $('speechBubble').hidden=true;
 if(indoor.room)$('roomHud').hidden=false;
}
function updateSpeechPosition(eye,center,aspect,fov){
 if(!speech.actor||$('speechBubble').hidden)return;
 const target=speechAnchors[speech.actor],bubble=$('speechBubble');
 const view=lookAt(eye,center,[0,1,0]);
 const x=view[0]*target[0]+view[4]*target[1]+view[8]*target[2]+view[12];
 const y=view[1]*target[0]+view[5]*target[1]+view[9]*target[2]+view[13];
 const depth=-(view[2]*target[0]+view[6]*target[1]+view[10]*target[2]+view[14]);
 if(depth<=.2){bubble.style.visibility='hidden';return}
 const width=canvas.clientWidth||canvas.width||1,height=canvas.clientHeight||canvas.height||1;
 const projection=1/Math.tan(fov/2);
 const px=(.5+(x/depth)*projection/aspect*.5)*width;
 const py=(.5-(y/depth)*projection*.5)*height;
 if(!Number.isFinite(px)||!Number.isFinite(py)){bubble.style.visibility='hidden';return}
 bubble.style.visibility='visible';
 const bubbleWidth=bubble.offsetWidth||Math.min(width*.76,308);
 const half=Math.min(width/2,bubbleWidth/2+12);
 const bubbleX=clamp(px,half,width-half);
 const size=bubble.offsetHeight||105;
 const minY=Math.min(height-30,142+size);
 const maxY=Math.max(minY,height-160);
 bubble.style.left=Math.round(bubbleX)+'px';
 bubble.style.top=Math.round(clamp(py-12,minY,maxY))+'px';
 const tail=clamp(px-bubbleX+bubbleWidth/2,16,bubbleWidth-16);
 bubble.style.setProperty('--speech-tail-x',Math.round(tail)+'px');
}

function makeRoomAction(label,handler){
 const btn=document.createElement('button');
 btn.textContent=label;
 btn.addEventListener('click',handler);
 $('roomDialogActions').appendChild(btn);
 return btn;
}
function makeRoomOffer(icon,name,detail,label,handler,disabled=false){
 const row=document.createElement('div');row.className='room-offer';
 const left=document.createElement('div');
 const strong=document.createElement('strong');strong.textContent=icon+' '+name;
 const small=document.createElement('small');small.textContent=detail;
 left.append(strong,small);row.appendChild(left);
 if(label){
  const button=document.createElement('button');button.className='room-choice';
  button.textContent=label;button.disabled=disabled;
  button.addEventListener('click',handler);row.appendChild(button);
 }
 $('roomDialogBody').appendChild(row);
}
function closeRoomDialogue(){
 if($('roomDialogue').hidden)return;
 $('roomDialogue').hidden=true;
 $('roomDialogue').classList.remove('npc-choice-mode');
 hideSpeech();
 document.querySelector('.bottom-ui').classList.remove('room-dialoguing');
 paused=false;setContext();
 $('actionBtn').focus({preventScroll:true});
}
function openRoomDialogue(mode){
 if((!indoor.room&&mode!=='mimi'&&mode!=='moko')||indoor.transition)return;
 paused=true;
 clearWalkInput();
 $('roomDialogue').hidden=false;
 document.querySelector('.bottom-ui').classList.add('room-dialoguing');
 renderRoomDialogue(mode);
}
function renderRoomDialogue(mode){
 const head=$('roomDialogTitle'),content=$('roomDialogBody'),actions=$('roomDialogActions');
 content.replaceChildren();actions.replaceChildren();
 const speechMode=mode==='welcome'||mode==='mimi'||mode==='moko';
 $('roomDialogue').classList.toggle('npc-choice-mode',speechMode);
 if(!speechMode)hideSpeech();
 const write=txt=>{const p=document.createElement('p');p.textContent=txt;content.appendChild(p)};
 const refresh=()=>{save();updateHud();renderRoomDialogue(mode)};
 if(mode==='welcome'){
  head.textContent='🐱 店員さん';
  showSpeech('clerk','🐱 店員さん','いらっしゃいませ！ 今日は何をしますか？');
  makeRoomAction('🛍️ お買い物',()=>renderRoomDialogue('buy'));
  makeRoomAction('🪙 買取をお願い',()=>renderRoomDialogue('sell'));
  makeRoomAction('また来ます',closeRoomDialogue);
  }else if(mode==='mimi'){
  head.textContent='🐱 ミミとのおしゃべり';
  showSpeech('mimi','🐱 ミミ',npcGiftToday
   ?'こんにちは！ 今日もいい日だね。にんじんの種を1個あげるよ！'
   :'また会えたね！ お庭のにんじんは育っているかな？');
  makeRoomAction('😊 ありがとう！',closeRoomDialogue);
 }else if(mode==='moko'){
  head.textContent='🌿 モコとのおしゃべり';
  const phase=DAYLIGHT.phaseOf(state.timeMinutes).id;
  showSpeech('moko','🌿 モコ',MOKO.talk(phase,mokoGiftToday&&mokoConversation===0,mokoConversation));
  makeRoomAction('🌼 もっとおはなし',()=>{mokoConversation++;renderRoomDialogue('moko')});
  makeRoomAction('🌱 またね！',closeRoomDialogue);
 }else if(mode==='buy'){
  head.textContent='🛍️ 商品を買う';
  write('「今日も新鮮な種が入荷していますよ！」');
  makeRoomOffer('🌱','にんじんの種','30コイン','買う',()=>{
   if(state.coins<30)return;state.coins-=30;give('seed',1);refresh();showToast('🌱 種を買いました！');
  },state.coins<30);
  makeRoomOffer('🪑','お庭のベンチ','160コイン・家の前に設置','買う',()=>{
   if(state.coins<160||state.furniture>0)return;
   state.coins-=160;state.furniture=1;refresh();showToast('🪑 ベンチを買いました！');
  },state.coins<160||state.furniture>0);
  makeRoomAction('⬅ 店員さんに戻る',()=>renderRoomDialogue('welcome'));
  makeRoomAction('閉じる',closeRoomDialogue);
 }else if(mode==='sell'){
  head.textContent='🧺 持ち物を売る';
  write('「査定しますね！ 今日の買取価格はこちらです。」');
  for(const id of ['berry','wood','shell','fish','carrot']){
   const count=state.inventory[id]||0,p=price(id);
   makeRoomOffer(itemIcons[id],itemLabels[id]+' ×'+count,'1個 '+p+'コイン','1個売る',()=>{
    if(state.inventory[id]<=0)return;
    state.inventory[id]--;state.coins+=p;state.questSold=true;maybeQuest();
    refresh();showToast('🪙 '+p+'コインで売れました！');
   },count===0);
  }
  makeRoomAction('⬅ 店員さんに戻る',()=>renderRoomDialogue('welcome'));
  makeRoomAction('閉じる',closeRoomDialogue);
 }else if(mode==='bed'){
  head.textContent='🛏️ ふかふかのベッド';
  write('「今日もよくがんばったね。ここで休んでセーブしよう。時間は日本の実際の時刻と同じだよ。」');
  makeRoomAction('💤 休んでセーブ',()=>{closeRoomDialogue();saveNow();showToast('💤 おうちでひと休み。セーブしたよ！')});
  makeRoomAction('まだ起きている',closeRoomDialogue);
 }else if(mode==='dresser'){
  head.textContent='👕 服を着替える';
  write('「どの服を着ようかな？」 お気に入りの色を選ぼう。');
  const colors=[['🌿 ミント',0],['🍑 コーラル',1],['🪻 ラベンダー',2]];
  for(const [name,index] of colors)makeRoomAction(name,()=>{
   state.outfit=index;refresh();showToast('👕 '+name+'色の服に着替えたよ！');
  });
  makeRoomAction('閉じる',closeRoomDialogue);
 }else if(mode==='table'){
  head.textContent='🔨 作業テーブル';
  write('「島のおうちをもっと素敵にしよう！ 現在のおうちレベル：'+state.houseLevel+'」');
  makeRoomOffer('🏠','おうちを増築する','400コイン・部屋にソファを追加','増築',()=>{
   if(state.houseLevel>=2||state.coins<400)return;
   state.coins-=400;state.houseLevel=2;
   loadRoom('home');refresh();showToast('🏡 おうちが大きくなったよ！');
  },state.houseLevel>=2||state.coins<400);
  makeRoomAction('閉じる',closeRoomDialogue);
 }
}
function interactInside(){
 const t=findNearby();
 if(!t){showToast('🏡 室内を歩いて、気になる家具や店員に近づこう');return}
 if(t.id==='exit'){leaveRoom();return}
 const modes={clerk:'welcome',seeds:'buy',goods:'sell',bed:'bed',dresser:'dresser',table:'table'};
 if(modes[t.id])openRoomDialogue(modes[t.id]);
}



function row(icon,title,detail,button,handler,disabled=false){const el=document.createElement('div');el.className='item-row';const sym=document.createElement('span');sym.className='item-symbol';sym.textContent=icon;const center=document.createElement('div');center.className='details';const strong=document.createElement('strong');strong.textContent=title;const small=document.createElement('small');small.textContent=detail;center.append(strong,small);el.append(sym,center);if(button){const btn=document.createElement('button');btn.textContent=button;btn.disabled=disabled;btn.addEventListener('click',handler);el.append(btn)}return el}
function paragraph(parent,text,cls){let p=document.createElement('p');p.textContent=text;if(cls)p.className=cls;parent.appendChild(p);return p}
function tag(parent,name,txt){let e=document.createElement(name);e.textContent=txt;parent.appendChild(e);return e}
function addButton(parent,label,fn,cls='primary'){const el=document.createElement('button');el.textContent=label;el.className=cls;el.addEventListener('click',fn);parent.appendChild(el);return el}
let refreshCivic=null,lastCivicSecond=-1;
function updateCivicFund(){
 if(CIVIC)$('civicFund').textContent=state.civic.fund.toLocaleString('ja-JP')+' G';
}
function saveCivic(){
 updateCivicFund();save();
 if($('saveStatus').textContent.includes('⚠'))showToast('⚠ 保存できません。持ち物からバックアップを保存してください');
}
function civicAvailable(){
 return state.welcomeSeen&&!document.hidden&&!indoor.room&&!indoor.transition&&!railRide.active&&
  !rocketCameraActive&&!KART.active()&&!battleSession?.active&&fishing.stage==='idle'&&!watering.active;
}
function updateCivic(elapsed){
 if(!civicAvailable()||(paused&&panelType!=='civic'))return;
 const s=state.civic,events=CIVIC.advance(s,Math.min(elapsed,1));
 if(events.completed){
  window.KomorebiIslandLife?.sync?.(s);rebuildWorld();
  showToast(CIVIC.byId(events.completed).name+'が完成！');
 }
 if(events.completed||events.paid){
  saveCivic();
  if(panelType==='civic')refreshCivic?.();
  else if(events.paid&&!events.completed&&s.turn===1)showToast('初めての税収！ ☰ → 島長室で道を舗装しよう');
 }
 if(panelType==='civic'&&Math.floor(s.time*4)!==lastCivicSecond){
  lastCivicSecond=Math.floor(s.time*4);window.CivicView.tick(s);
 }
}
function visitCivic(p){
 if(!civicAvailable())return;
 const origin={x:p.x,z:p.id==='road'?4.3:p.id==='port'&&!Object.hasOwn(state.civic.built,'port')?-27:p.z+3.7};
 const obstacles=walkingObstacles(performance.now());
 const point=findSafeWalkPoint(origin,(x,z)=>canPlayerWalk(x,z,obstacles),4);
 if(!point){showToast('少し待ってからもう一度試してね');return}
 clearWalkInput();state.x=camFocus.x=point.x;state.z=camFocus.z=point.z;
 state.currentIsland='home';state.angle=0;playerFacing=Math.PI;
 cameraPan.x=cameraPan.z=0;cameraZoom=1;cameraPitch=.15;cameraYaw=0;
 overviewMode=seaLineOverview=industrialOverview=festivalShow=false;
 $('redevelopmentViewBtn').classList.remove('active');
 nearest=findNearby();closePanel();save();showToast(p.name);
}
function openPanel(type){panelType=type;paused=true;clearWalkInput();document.querySelectorAll('[data-dir]').forEach(e=>e.classList.remove('pressed'));const overlay=$('panelOverlay'),title=$('panelTitle'),content=$('panelContent');content.replaceChildren();overlay.hidden=false;
 overlay.classList.toggle('civic-open',type==='civic');
 if(type==='civic'){
  title.textContent='島長室';
  refreshCivic=window.CivicView.mount(content,state.civic,{save:saveCivic,visit:visitCivic});
 }else if(type==='bag'){title.textContent='🎒 持ち物';for(let id of Object.keys(itemLabels)){let count=state.inventory[id];content.appendChild(row(itemIcons[id],itemLabels[id],count+' 個',null,null))}paragraph(content,'📦 果物と木材は、島の収穫かごと資材置き場でも毎日受け取れるよ。','tip-box');addButton(content,'セーブデータをバックアップ',exportSave,'secondary');addButton(content,'📂 バックアップを読み込む',importSave,'secondary');addButton(content,'🏝️ 新しい島をはじめる',()=>openPanel('restart'),'secondary')}
 else if(type==='restart'){title.textContent='🏝️ 島を最初から始める';paragraph(content,'現在のコイン・持ち物・建設進捗・依頼達成・日数はすべて初期状態に戻ります。現在のセーブはこの画面を開くだけでは消えません。','tip-box');paragraph(content,'必要なら先にバックアップを保存してください。操作後は新しい島から遊び直せます。');addButton(content,'💾 先にバックアップを保存',exportSave,'secondary');addButton(content,'やめる（現在の島に戻る）',()=>openPanel('bag'),'secondary');addButton(content,'初期化して新しい島を始める',restartIsland,'danger')}
 else if(type==='shop'){title.textContent='🏪 フリーダム商店';paragraph(content,'いらっしゃいませ！ 今日の買取価格はこちら。');for(let id of ['berry','wood','shell','fish','carrot']){const count=state.inventory[id],p=price(id);content.appendChild(row(itemIcons[id],itemLabels[id]+' ×'+count,'1個 '+p+'コイン','1個売る',()=>{if(state.inventory[id]<=0)return;state.inventory[id]--;state.coins+=p;state.questSold=true;maybeQuest();save();updateHud();openPanel('shop');showToast('🪙 '+p+'コインで売れた！')},count<1))}
 tag(content,'h3','🛍️ お買い物');content.appendChild(row('🌱','にんじんの種','30コイン','買う',()=>{if(state.coins<30)return;state.coins-=30;give('seed',1);save();updateHud();openPanel('shop');showToast('🌱 種を1つ買ったよ！')},state.coins<30));content.appendChild(row('🪑','お庭のベンチ','160コイン・家の前に置かれる','買う',()=>{if(state.coins<160||state.furniture>=1)return;state.coins-=160;state.furniture=1;save();updateHud();openPanel('shop');showToast('🪑 お庭にベンチを置いたよ！')},state.coins<160||state.furniture>=1));paragraph(content,'価格は日によって少し変わるよ。果物や建設資材は毎朝また補充されるから、少しずつ貯めてね。','tip-box')}
 else if(type==='home'){title.textContent='🏡 わたしの家';paragraph(content,'木の香りがする小さなおうち。お庭をもっと素敵にしてみよう。');content.appendChild(row('🏠','おうちレベル '+state.houseLevel,'島の暮らしを充実させよう',null,null));content.appendChild(row('🔨','おうちを増築する','400コイン・庭に飾りが増える','増築',()=>{if(state.houseLevel>=2||state.coins<400)return;state.coins-=400;state.houseLevel=2;save();updateHud();openPanel('home');showToast('🏠 おうちを増築したよ！')},state.houseLevel>=2||state.coins<400));paragraph(content,'今後は家の中に入れる機能や家具の配置も増やしていく予定です。','tip-box')}
 else if(type==='npc'){title.textContent='🐱 ミミとのおしゃべり';paragraph(content,'「こんにちは！ ここはのんびり過ごすのがいちばんだよ。果物は島の収穫かごから受け取れるし、畑の野菜も立派に育つの！」');paragraph(content,npcGiftToday?'「はい、今日のプレゼント。にんじんの種を1個あげるね。また明日お話しよう！」':'「さっきあげた種、植えてみた？ 明日またお話ししようね！」','tip-box');addButton(content,'ありがとう！',closePanel)}
 else if(type==='sealine'){title.textContent='🚆 フリーダムシーライン';paragraph(content,'🌊 海の上を走る2両編成の列車で「フリーダムアイランド」と「商業島」を往復できるよ。運賃は無料。');const map=document.createElement('canvas');map.width=520;map.height=420;map.style.cssText='width:100%;height:auto;border-radius:15px;display:block';content.appendChild(map);SEA.paintMap(map,state);paragraph(content,'🚆 「今すぐ乗車」を押すと、駅に移動してそのまま海を渡るよ。駅の周りを見たいときは「駅へ行く」を選んでね。','tip-box');const here=state.currentIsland==='commerce'?SEA.stations[1]:SEA.stations[0];const toStation=()=>{state.x=here.x;state.z=here.z;state.angle=0;camFocus.x=state.x;camFocus.z=state.z;overviewMode=false;seaLineOverview=false;nearest=findNearby();closePanel();save();};addButton(content,'🚆 '+(here.island==='home'?'商業島':'フリーダムアイランド')+'へ今すぐ乗車',()=>{toStation();if(!beginSeaJourney())showToast('🚉 駅で乗車をやり直してね')});addButton(content,'🚉 '+here.name+'へ行く（駅を見たい）',()=>{toStation();showToast('🚉 駅に到着！ 下の「列車に乗る」を押してね')},'secondary');addButton(content,'🌉 2つの島を見渡す',()=>{seaLineOverview=true;overviewMode=false;closePanel();showToast('🌉 海上列車と2つの島が見渡せるよ')},'secondary')}
  else if(type.startsWith('city')){title.textContent=({cityMall:'🛍️ ショッピングモール',cityCafe:'☕ 海辺のカフェ',cityMarket:'🧺 駅前マルシェ',cityHotel:'🏨 みなとホテル',cityOffice:'🏢 商業島オフィス',cityWheel:'🎡 海の観覧車',cityPromenade:'🌊 海辺の遊歩道',cityTower:'🏙️ みなと高層街区',cityHomes:'🏘️ 新しい住宅街',cityLibrary:'📚 みなと市民センター',cityPark:'🌳 海風公園',cityMarina:'⛵ マリーナ広場'})[type]||'🛍️ 商業島';const descriptions={cityMall:'商業島で一番大きなショッピング施設。雑貨やお土産が並んでいるよ。',cityCafe:'海の見えるカフェ。コーヒーでひと休みしよう。',cityMarket:'小さなお店が集まるマルシェ。おやつの屋台もあるよ。',cityHotel:'海を見下ろすホテル。ロビーには観光案内もあるよ。',cityOffice:'商業島の再開発を支えるオフィス。ここから街が発展しているよ。',cityWheel:'海を見渡すカラフルな観覧車。',cityPromenade:'木のデッキを歩きながら海の風を感じよう。',cityTower:'高層街区に新しいランドマークが完成。上に伸びる街並みを見上げてみよう。',cityHomes:'駅から歩ける新しい住宅街。バルコニーや植栽のある建物が並ぶよ。',cityLibrary:'本を読んだり勉強したりできる公共施設。新しい広場もあるよ。',cityPark:'池や遊歩道のある大きな公園。広がった商業島でゆっくり散策しよう。',cityMarina:'海風を感じる海辺の広場。海上列車と港を眺めよう。'};paragraph(content,descriptions[type]||'商業島を探検しよう。');const buy=(item,price,label)=>content.appendChild(row(itemIcons[item],label,price+'コイン','買う',()=>{if(state.coins<price)return;state.coins-=price;give(item,1);save();updateHud();openPanel(type);showToast(itemIcons[item]+' '+label+'を買ったよ！')},state.coins<price));if(type==='cityMall')buy('souvenir',90,'商業島のおみやげ');else if(type==='cityCafe')buy('coffee',45,'島のコーヒー');else if(type==='cityMarket'){buy('snack',35,'焼きたてのおやつ');content.appendChild(row('🐟','新鮮なお魚を売る','魚1匹・110コイン','売る',()=>{if(state.inventory.fish<=0)return;state.inventory.fish--;state.coins+=110;save();updateHud();openPanel(type);showToast('🐟 110コインで売れた！')},state.inventory.fish<=0));}else if(type==='cityWheel')paragraph(content,'🎡 海上列車とフリーダムアイランドを眺められるよ。','tip-box');else if(type==='cityHotel')paragraph(content,'🚉 みなと駅から海上列車に乗って、いつでもフリーダムアイランドに帰れるよ。','tip-box');addButton(content,'散策に戻る',closePanel,'secondary')}
  else if(type==='redevelopment'){const p=REDEVELOPMENT.clamp(state.redevelopmentProgress);title.textContent='🏗️ 島の再開発計画';paragraph(content,'高層マンションを島の右奥で建設中！ くらしの広場や自然はそのまま残す計画です。');content.appendChild(row('🏢','マンション工事 '+p+'%',REDEVELOPMENT.stage(p),null,null));const track=document.createElement('div');track.style.cssText='height:12px;background:#e8e5d7;border-radius:9px;overflow:hidden;margin:12px 0';const fill=document.createElement('div');fill.style.cssText='height:100%;background:#82b991;width:'+p+'%';track.append(fill);content.append(track);if(p<100){paragraph(content,'木材2個を現場へ届けると建設が8%進むよ。工事は日本の日付が変わると少しずつ進むよ。','tip-box');content.appendChild(row('🪵','建設資材を納品する','木材 2個・所持 '+state.inventory.wood+'個','納品',()=>{if(state.inventory.wood<2)return;state.inventory.wood-=2;state.redevelopmentProgress=REDEVELOPMENT.clamp(state.redevelopmentProgress+8);rebuildWorld();updateHud();save();openPanel('redevelopment');showToast('🏗️ 資材を届けたよ！ 工事が8%進んだ！')},state.inventory.wood<2));}else paragraph(content,'🎉 完成おめでとう！ 建設用の足場と作業員がなくなり、新しいマンションが島の風景に加わったよ。','tip-box');addButton(content,'島の景色に戻る',closePanel,'secondary')}
  else if(type==='kart'){
    title.textContent='🏁 アイランドカート GP';
    paragraph(content,'海沿いのサーキットを8台で3周！ 最後尾からスタートして、木の実ショットやターボで逆転しよう。');
    addButton(content,'🏎️ 3Dカートで走る',()=>{save();window.location.href='./kart-next.html';});
    paragraph(content,'自動で加速するよ。左右とドリフトを一緒に押して、火花が出たら離そう！ 3D版の読み込みが遅いときは軽量版を選んでね。','tip-box');
    addButton(content,'軽量版で遊ぶ',startKartRace,'secondary');
    addButton(content,'カートを観戦・着順を予想',()=>{save();window.location.href='./kart-next.html?mode=watch';},'secondary');
    addButton(content,'島に戻る',closePanel,'secondary');
   }
   else if(type==='industry'){
   title.textContent='🏭 フリーダム自動車工場と輸出港';
   paragraph(content,'島の南東に新しい自動車産業地区ができたよ！ 工場から完成車が続々出発し、積み込みヤードを抜けて大型の自動車運搬船に乗り込むよ。');
   content.appendChild(row('🏭','自動車工場','完成車の製造・搬出',null,null));
   content.appendChild(row('🚗','出荷ルート','工場 → 道路 → 待機ヤード → 船内',null,null));
   content.appendChild(row('🚢','自動車運搬船','大型RO-RO船に順次積み込み中',null,null));
   paragraph(content,'工場の奥では鉄骨工事とクレーン作業が進行中。船は港に停泊し、車が順番にスロープを登る3D演出が続くよ。','tip-box');
   const visit=(x,z,panorama=false)=>{
    if(indoor.room)return;
    cameraPan.x=0;cameraPan.z=0;
    state.x=x;state.z=z;state.currentIsland='home';state.angle=0;
    camFocus.x=x;camFocus.z=z;overviewMode=false;seaLineOverview=false;
    industrialOverview=panorama;rocketCameraActive=false;festivalShow=false;
    cameraYaw=0;cameraPitch=0;cameraZoom=1;nearest=findNearby();
    $('redevelopmentViewBtn').classList.remove('active');closePanel();save();
   };
   addButton(content,'🏭 工場→港→船を全景で見る',()=>{visit(29.4,20.5,true);showToast('🏭 自動車産業地区を見渡そう！')});
   addButton(content,'🚶 工場の搬出口へ行く',()=>{visit(29.4,20.5);showToast('🚗 工場から車が出荷されているよ！')},'secondary');
   addButton(content,'🚢 港で積み込みを見学する',()=>{visit(45.4,23.2);cameraYaw=.35;cameraZoom=.76;showToast('🚢 船のスロープに車が入っていくよ！')},'secondary');
   addButton(content,'島へ戻る',closePanel,'secondary');
  }
  else if(type==='spaceport'){title.textContent='🚀 フリーダム宇宙港';paragraph(content,'新しく埋め立てた西南地区にロケット発射台・整備格納庫・発射管制棟が完成！ 本島の住宅街から離れた場所にあるよ。');const status=SPACE.phase(performance.now());content.appendChild(row('🚀','発射台',status.label,null,null));paragraph(content,'発射ボタンを押すと約6秒のカウントダウン後、3Dロケットが炎と煙を出しながら上昇するよ。打ち上げ後は自動的に再準備されるよ。','tip-box');const travel=()=>{if(indoor.room)return;state.x=SPACE.marker.x;state.z=SPACE.marker.z;state.currentIsland='home';state.angle=0;camFocus.x=state.x;camFocus.z=state.z;overviewMode=false;seaLineOverview=false;festivalShow=false;cameraZoom=.77;cameraPitch=-.20;cameraYaw=0;nearest=findNearby();closePanel();save()};addButton(content,status.active?'🚀 打ち上げ進行中':'🚀 ここからロケット発射を見る',()=>{
  if(status.active)return;
  closePanel();launchRocketWithView('here');
 },status.active?'secondary':'primary');
 addButton(content,'🚶 発射台の展望広場へ行く',()=>{travel();showToast('🚀 発射台に到着！ ロケットを見上げてね')},'secondary');
 addButton(content,status.active?'🚀 打ち上げ進行中':'🚀 発射台の近くで打ち上げを見る',()=>{if(status.active)return;travel();beginRocketLaunch()},'secondary');if(LAUNCH_AUDIO){addButton(content,LAUNCH_AUDIO.enabled()?'🔊 発射音 ON（押すとOFF）':'🔇 発射音 OFF（押すとON）',()=>{
 LAUNCH_AUDIO.setEnabled(!LAUNCH_AUDIO.enabled());
 openPanel('spaceport');
},'secondary');}
addButton(content,'島へ戻る',closePanel,'secondary')}
  else if(type==='map'){title.textContent='🗺 フリーダムアイランドの地図';const map=document.createElement('canvas');map.width=520;map.height=420;map.setAttribute('aria-label','島の地図と現在位置');map.style.cssText='display:block;width:100%;height:auto;border-radius:17px;border:2px solid #f7ead0;background:#abdadd';content.appendChild(map);SEA.paintMap(map,state);paragraph(content,'🔴 赤い点が現在地。海上列車「フリーダムシーライン」で2つの島を往復できるよ。駅で「列車に乗る」を押そう。','tip-box')}
  else if(type==='quests'){title.textContent='📋 島のおねがい';const quests=[{done:state.questBerries>=3,claimed:state.claimed[0],txt:'🍎 果物を3個集めよう',progress:Math.min(3,state.questBerries)+'/3',reward:70},{done:state.questSold,claimed:state.claimed[1],txt:'🏪 商店で何か売ろう',progress:state.questSold?'達成':'未達成',reward:80},{done:state.questGrown,claimed:state.claimed[2],txt:'🥕 にんじんを育てて収穫しよう',progress:state.questGrown?'達成':'未達成',reward:100}];for(const q of quests){content.appendChild(row(q.claimed?'✅':'⭐',q.txt,q.progress+' ・報酬 '+q.reward+'コイン',null,null))}paragraph(content,'おねがいは自動で達成・報酬受け取りになるよ。','tip-box')}
 updateHud()}
function closePanel(){
 if(panelType==='civic'){refreshCivic=null;saveCivic()}
 $('panelOverlay').hidden=true;paused=false;panelType='';setContext()}
// Explicit two-stage restart: opening the bag never erases old progress.
function restartIsland(){
 const fresh=structuredCloneSafe(initial);
 try{localStorage.setItem(KEY,JSON.stringify(fresh))}
 catch{showToast('⚠️ セーブを初期化できませんでした。ストレージを確認してください。');return false}
 // Adopt the fresh snapshot BEFORE reload: pagehide/visibilitychange save handlers
 // must not overwrite the new island with the previous in-memory state.
 state=readSave();window.KomorebiIslandLife?.sync?.(state.civic);indoor.original=null;indoor.room=null;indoor.transition=false;
 railRide.active=false;nearest=null;
 if(typeof window.location?.reload==='function'){window.location.reload();return true}
 // In-memory fallback used by non-browser test environments.
 camFocus.x=state.x;camFocus.z=state.z;
 overviewMode=false;seaLineOverview=false;cameraZoom=1;cameraPitch=0;cameraYaw=.48;
 rebuildWorld();updateHud();closePanel();
 $('welcomeOverlay').hidden=false;paused=true;
 showToast('🏝️ 新しい島を始めよう！');
 return true;
}
function importSave(){
 const picker=document.createElement('input');picker.type='file';picker.accept='.json,application/json';
 picker.addEventListener('change',async()=>{
  try{
   const file=picker.files?.[0];if(!file)return;
   const imported=JSON.parse(await file.text());
   if(!imported||imported.version!==1||!imported.inventory||typeof imported.inventory!=='object'||!Array.isArray(imported.harvested))throw Error('形式が違います');
   const safe=structuredCloneSafe(initial);
   for(const key of Object.keys(initial)){
    if(key==='inventory')continue;
    if(Object.prototype.hasOwnProperty.call(imported,key))safe[key]=imported[key];
   }
   for(const key of Object.keys(initial.inventory)){
    const amount=Number(imported.inventory[key]);
    safe.inventory[key]=Number.isFinite(amount)?Math.max(0,Math.floor(amount)):0;
   }
   if(!Array.isArray(safe.claimed)||!Array.isArray(safe.farm))throw Error('セーブ内容が不正です');
   localStorage.setItem(KEY,JSON.stringify(safe));
   // Prevent the pagehide autosave from replacing an imported backup.
   state=readSave();window.KomorebiIslandLife?.sync?.(state.civic);indoor.original=null;indoor.room=null;indoor.transition=false;
   railRide.active=false;
   if(typeof window.location?.reload==='function'){window.location.reload();return}
   rebuildWorld();updateHud();closePanel();
   showToast('💾 バックアップを復元しました');
  }catch(error){showToast('⚠️ バックアップを読み込めません: '+String(error.message||error))}
 });
 picker.click();
}
function exportSave(){const data=new Blob([JSON.stringify(state,null,2)],{type:'application/json'});const url=URL.createObjectURL(data),a=document.createElement('a');a.href=url;a.download='komorebi-save-day'+state.day+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);showToast('セーブデータを書き出したよ')}
function bindControls(){KART.bindControls(stopKartRace);
 $('civicBtn')?.addEventListener('click',()=>{if(CIVIC&&!paused&&civicAvailable())openPanel('civic')});
 $('airshowBtn')?.addEventListener('click',startAirshow);
 $('battleBtn')?.addEventListener('click',()=>{if(!battleSession?.active)startIslandBattle();else finishIslandBattle()});
 $('battleBackBtn')?.addEventListener('click',()=>{$('battleMoves').dataset.open='no';updateBattleHud()});
 $('battleAttackBtn')?.addEventListener('click',()=>{if(!battleSession?.active||battleSession.phase==='end')return;const el=$('battleMoves');el.dataset.open=el.dataset.open==='yes'?'no':'yes';updateBattleHud()});
 $('battleFriendBtn')?.addEventListener('click',()=>battleAction('friend'));
 $('battleItemBtn')?.addEventListener('click',()=>battleAction('item'));
 $('battleRunBtn')?.addEventListener('click',()=>{battleAction('flee');finishIslandBattle()});
 $('battleQuitBtn')?.addEventListener('click',finishIslandBattle);
 $('battleAudioBtn')?.addEventListener('click',()=>{if(!BATTLE_AUDIO)return;BATTLE_AUDIO.setEnabled(!BATTLE_AUDIO.enabled());updateBattleAudioButton()});

 $('battleEndBtn')?.addEventListener('click',finishIslandBattle);
 document.querySelectorAll('[data-battle-move]').forEach(btn=>btn.addEventListener('click',()=>battleAction(btn.dataset.battleMove)));
 const dirs=document.querySelectorAll('[data-dir]');dirs.forEach(btn=>{const dir=btn.dataset.dir;btn.addEventListener('pointerdown',e=>{e.preventDefault();pressWalkDirection(dir);btn.classList.add('pressed');try{btn.setPointerCapture(e.pointerId)}catch{}});const release=e=>{input[dir]=false;btn.classList.remove('pressed')};btn.addEventListener('pointerup',release);btn.addEventListener('pointercancel',release);btn.addEventListener('lostpointercapture',release)});
 const codes={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
 document.addEventListener('keydown',e=>{if(battleSession?.active){if(e.code==='Escape'){e.preventDefault();finishIslandBattle()}else if(/^Digit[1-4]$/.test(e.code)&&battleSession.phase==='command'){e.preventDefault();const choice=BATTLE.moves[Number(e.code.slice(-1))-1];if(choice)battleAction(choice.id)}else if(codes[e.code]||e.code==='Space'){e.preventDefault()}return}if(KART.active()){if(e.code==='Escape'){e.preventDefault();stopKartRace();return}if(KART.keyInput(e.code,true))e.preventDefault();return}if(fishing.stage!=='idle'){if(e.code==='Escape'){e.preventDefault();stopFishing()}else if(e.code==='Space'||e.code==='KeyE'){e.preventDefault();if(!e.repeat)fishAction()}else if(codes[e.code])e.preventDefault();return}if(codes[e.code]){e.preventDefault();pressWalkDirection(codes[e.code])}else if(e.code==='Space'||e.code==='KeyE'){e.preventDefault();if(!e.repeat)interact()}else if(e.code==='Escape'){if(!$('roomDialogue').hidden)closeRoomDialogue();else if(!$('panelOverlay').hidden)closePanel();else if(indoor.room)leaveRoom()}});document.addEventListener('keyup',e=>{if(KART.active()){if(KART.keyInput(e.code,false))e.preventDefault();return}if(codes[e.code]){e.preventDefault();input[codes[e.code]]=false}});window.addEventListener('blur',clearWalkInput);document.addEventListener('visibilitychange',()=>{if(document.hidden){clearWalkInput();document.querySelectorAll('[data-dir]').forEach(btn=>btn.classList.remove('pressed'));}});
 $('unstuckBtn')?.addEventListener('click',recoverPlayerToPlaza);
 $('kartBtn')?.addEventListener('click',()=>{if(!indoor.room&&!KART.active()&&!railRide.active&&fishing.stage==='idle')openPanel('kart')});$('redevelopmentHud').addEventListener('click',()=>{if(fishing.stage==='idle'&&!indoor.room)openPanel('redevelopment')});$('redevelopmentViewBtn').addEventListener('click',()=>{if(!indoor.room&&fishing.stage==='idle'){overviewMode=!overviewMode;$('redevelopmentViewBtn').classList.toggle('active',overviewMode);showToast(overviewMode?(state.currentIsland==='commerce'?'🏙️ 商業島を見渡そう':'🏗️ 島の再開発を見渡そう'):'🚶 いつもの視点に戻したよ')}});$('seaLineBtn').addEventListener('click',()=>{if(!indoor.room&&fishing.stage==='idle'&&!railRide.active)openPanel('sealine')});$('spaceportBtn').addEventListener('click',()=>{if(!indoor.room&&fishing.stage==='idle'&&!railRide.active)openPanel('spaceport')});$('industryBtn').addEventListener('click',()=>{if(!indoor.room&&fishing.stage==='idle'&&!railRide.active)openPanel('industry')});$('islandMapBtn').addEventListener('click',()=>{if(!indoor.room&&fishing.stage==='idle')openPanel('map')});$('rotateLeft').addEventListener('click',()=>{state.angle-=Math.PI/4;save()});$('rotateRight').addEventListener('click',()=>{state.angle+=Math.PI/4;save()});$('cameraReset').addEventListener('click',()=>{if(festivalShow)endShowView();rocketCameraActive=false;rocketCameraMode='pad';rocketViewOrigin=null;rocketPriorView=null;industrialOverview=false;cameraPan.x=0;cameraPan.z=0;gestures?.reset?.();state.angle=0;cameraZoom=1;cameraPitch=0;cameraYaw=0;overviewMode=false;seaLineOverview=false;$('redevelopmentViewBtn').classList.remove('active');save();showToast('📷 カメラを戻したよ')});$('actionBtn').addEventListener('click',()=>{if(fishing.stage==='idle')interact();else fishAction()});$('bagBtn').addEventListener('click',()=>openPanel('bag'));$('questBtn').addEventListener('click',()=>openPanel('quests'));$('nextDayBtn').addEventListener('click',saveNow);$('panelClose').addEventListener('click',closePanel);$('panelOverlay').addEventListener('click',e=>{if(e.target===$('panelOverlay'))closePanel()});
 // Safari: native TouchEvents for orbit/pinch, PointerEvents for mouse/pen.
 // Avoid resizing the WebGL drawing buffer on every touchstart/touchend.
 // Fallback keeps legacy embedded/offline versions and unit bootstraps working.
 // Published Safari builds use camera-gestures.js and the native touch path.
 const fallback={create:(element,o)=>{
  let pointer=null;
  const end=e=>{if(pointer&&pointer.id===e.pointerId){pointer=null;o.onGesture?.(false);}};
  element.addEventListener('pointerdown',e=>{if(o.enabled?.()===false)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY,...o.get()};o.onGesture?.(true);});
  element.addEventListener('pointermove',e=>{if(!pointer||pointer.id!==e.pointerId)return;o.set({yaw:pointer.yaw+(e.clientX-pointer.x)*.010,pitch:pointer.pitch+(e.clientY-pointer.y)*.0085});});
  element.addEventListener('pointerup',end);element.addEventListener('pointercancel',end);
  return {reset:()=>{pointer=null;o.onGesture?.(false)},isActive:()=>!!pointer};
 }};
 gestures=(CAMERA_GESTURES||fallback).create(canvas,{
  enabled:()=>!indoor.room&&!KART.active(),
  get:()=>({yaw:cameraYaw,pitch:cameraPitch,zoom:cameraZoom}),
  set:next=>{
   if(Number.isFinite(next.yaw))cameraYaw=next.yaw;
   if(Number.isFinite(next.pitch))cameraPitch=clamp(next.pitch,-1.25,1.40);
   if(Number.isFinite(next.zoom))cameraZoom=clamp(next.zoom,.34,3.1);
  },
  onPan:(dx,dy)=>{
   if(rocketCameraActive)return;
   const size=((overviewMode||industrialOverview||seaLineOverview)?0.16:0.06)*cameraZoom;
   const heading=viewHeading(),c=Math.cos(heading),s=Math.sin(heading);
   const vec={x:dx*c+dy*s,z:-dx*s+dy*c};
   cameraPan.x=clamp(cameraPan.x-vec.x*size,-45,45);
   cameraPan.z=clamp(cameraPan.z-vec.z*size,-37,37);
  },
  onGesture:active=>renderQuality?.setInteractive?.(active)
 });
 const festivalButton=$('festivalViewBtn');
 function watchFestival(overhead){
  if(indoor.room){showToast('外に出ると花火を見られるよ');return}
  if(!overhead&&festivalShow){endShowView();return}
  if(railRide.active||rocketCameraActive||fishing.stage!=='idle'||KART.active()||battleSession?.active){
   showToast('今の遊びを終えてから花火を見よう');return;
  }
  enableFestivalAudio();
  if(!festivalShow)festivalStartedAt=performance.now();
  beginShowView();
  if(overhead){
   cameraYaw=0;cameraPitch=1.23;cameraZoom=.93;overviewMode=true;
  }
  festivalButton.textContent='花火を終了';
  showToast(reducedMotion?'視差効果を減らす設定のため星空のみ表示中':overhead?'🛰️ 花火を上空から見下ろそう！':'上下にドラッグで視点を調整');
 }
 festivalButton.addEventListener('click',()=>watchFestival(false));
 $('festivalPhotoBtn')?.addEventListener('click',()=>{
  if(!festivalShow)watchFestival(false);
  if(festivalShow)$('app').classList.add('festival-photo');
 });
 $('festivalRestore')?.addEventListener('click',()=>$('app').classList.remove('festival-photo'));
 const overheadButton=$('fireworksOverheadBtn');
 overheadButton.addEventListener('click',()=>watchFestival(true));
 $('fishBack').addEventListener('click',stopFishing);$('roomDialogClose').addEventListener('click',closeRoomDialogue);
 $('startBtn').addEventListener('click',()=>{$('welcomeOverlay').hidden=true;paused=false;state.welcomeSeen=true;save();showToast('☰ → 島長室で、島の最初の道をつくろう！')});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(soundBus)fireworksAudio.suspend?.().catch(()=>{});BATTLE_AUDIO?.pause();if(fishing.stage!=='idle')stopFishing();if(watering.active)finishWatering();save()}else{if(soundBus)fireworksAudio.resume().catch(()=>{});if(battleSession?.active)BATTLE_AUDIO?.resume();syncRealClock();save()}});window.addEventListener('pageshow',()=>{syncRealClock();if(battleSession?.active)BATTLE_AUDIO?.resume()});window.addEventListener('pagehide',()=>{BATTLE_AUDIO?.pause();save()});
}
function start(){try{initializeGL();bindControls();syncRealClock();updateHud();setContext();$('poster').classList.add('hidden');$('loadingBanner').hidden=true;gameReady=true;if(!state.welcomeSeen){$('welcomeOverlay').hidden=false;paused=true}if(state.welcomeSeen&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')==='train')beginSeaJourney();if(state.welcomeSeen&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')==='kart')startKartRace();if(state.welcomeSeen&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')==='battle')startIslandBattle();if(state.welcomeSeen&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')==='battlefx'){startIslandBattle();battleAction('thunder');}if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')==='fireworks'){beginShowView();festivalStartedAt=performance.now();$('festivalViewBtn').textContent='花火を終了'}
 if(state.welcomeSeen&&typeof location!=='undefined'&&new URLSearchParams(location.search).get('demo')==='airshow'){
  AIRSHOW?.start(performance.now(),12*60,{preview:true,previewElapsed:5200});
 }
 requestAnimationFrame(render);window.__komorebiTest={getState:()=>JSON.parse(JSON.stringify(state)),walkBy:(dx,dz,now=performance.now())=>movePlayer(dx,dz,now),canWalkAt:(x,z,now=performance.now())=>canPlayerWalk(x,z,walkingObstacles(now)),getIslandBounds:()=>({grass:EXPANSION.grass,sand:EXPANSION.sand}),getRedevelopment:()=>({progress:state.redevelopmentProgress,stage:REDEVELOPMENT.stage(state.redevelopmentProgress),overview:overviewMode}),getSeaLine:()=>({island:state.currentIsland,rides:state.seaLineRides,riding:railRide.active,progress:railRide.progress,from:railRide.from,to:railRide.to,panorama:seaLineOverview}),boardTrain:beginSeaJourney,updateTrain:updateSeaRide,moveTo:(x,z)=>{state.x=x;state.z=z;nearest=findNearby();setContext()},interact,saveNow,openPanel,price,vertices:worldVerts,getFestival:()=>({active:festivalShow,pitch:cameraPitch,zoom:cameraZoom}),getAirshow:()=>AIRSHOW?.phase(performance.now()),startAirshow,getCameraMovement:(x,y)=>screenMoveVector(x,y,indoor.room?0:viewHeading()),getCameraHeading:()=>viewHeading(),exitOverviewForMovement:leaveOverviewForMovement,getSpaceport:()=>({bounds:SPACE.bounds,pad:SPACE.pad,phase:SPACE.phase(performance.now()),camera:rocketCameraActive,view:rocketCameraMode,origin:rocketViewOrigin&&{...rocketViewOrigin}}),getDistantRocketPose:(lift,aspect=.5,origin)=>distantRocketSpectatorPose(lift,aspect,origin),getLaunchAudio:()=>({available:!!LAUNCH_AUDIO,enabled:LAUNCH_AUDIO?.enabled?.()??false}),getKart:()=>KART.getState(),startKartRace,stopKartRace,getBattle:()=>battleSession?JSON.parse(JSON.stringify(battleSession)):null,startIslandBattle,finishIslandBattle,battleAction,tickBattleCinematic,getIndustry:()=>({factory:INDUSTRY.factory,ship:INDUSTRY.ship,overview:industrialOverview,metrics:INDUSTRY.metrics(performance.now())}),getRenderQuality:()=>renderQuality?.current?.(),getTouchCamera:()=>({yaw:cameraYaw,pitch:cameraPitch,zoom:cameraZoom,pan:{...cameraPan},active:gestures?.isActive?.()||false}),getRocketSpectatorPose:(lift,aspect=.5)=>rocketSpectatorPose(lift,aspect),launchRocket:beginRocketLaunch,getFishingStage:()=>fishing.stage,fishAction,stopFishing,getRoom:()=>indoor.room,enterRoom,leaveRoom,openRoomDialogue,closeRoomDialogue,getNear:()=>findNearby(),getMokoPose:()=>({...mokoPose}),updateMoko,getSpeechActor:()=>speech.actor,updateSpeechPosition,getClock:()=>({day:state.day,dateKey:state.realDateKey,minutes:state.timeMinutes,phase:DAYLIGHT.phaseOf(state.timeMinutes).id}),syncClock:syncRealClock,getWatering:()=>({active:watering.active,index:watering.index}),cropGrowth,plotActionLabel,previewWaterMesh:()=>{const b=new MeshBuilder();window.KomorebiWatering?.draw(b,performance.now()+500,watering,state,farmPlots[watering.index],WALK_SCALE);return b.toFloat()}};}catch(err){console.error(err);$('loadingBanner').hidden=true;$('errorMessage').hidden=false;$('errorMessage').textContent='⚠️ 3D表示を開始できませんでした。SafariでWeb公開したURLを開いてください。詳細: '+String(err.message||err)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

