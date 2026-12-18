/* Original low-poly island residents and wildlife, independent of battle mode. */
(()=>{
'use strict';
const TAU=Math.PI*2;
const civic=window.IslandCivic;
let accounts=null;
const residents=[
 {name:'散歩する女の子',kind:'person',x:-4.7,z:1.2,rx:2.0,rz:1.4,speed:.00022,phase:0,shirt:'#e99eaa',hair:'#77554a',style:0},
 {name:'緑帽子の少年',kind:'person',x:3.0,z:3.8,rx:2.4,rz:1.7,speed:.00024,phase:1.7,shirt:'#72aa77',hair:'#664c37',style:1},
 {name:'青い服の女性',kind:'person',x:6.4,z:2.5,rx:1.7,rz:1.5,speed:.00016,phase:2.9,shirt:'#8faacb',hair:'#493b37',style:2},
 {name:'釣り人',kind:'person',x:-6.8,z:7.0,rx:1.3,rz:.7,speed:.00010,phase:1.0,shirt:'#7aabc4',hair:'#674b3b',style:1},
 {name:'工事スタッフ',kind:'person',x:8.1,z:-1.1,rx:1.0,rz:1.5,speed:.00015,phase:2.2,shirt:'#f3b74b',hair:'#674a37',style:3},
 {name:'花を眺める人',kind:'person',x:-2.5,z:5.1,rx:1.8,rz:1.0,speed:.00013,phase:3.6,shirt:'#b18ac4',hair:'#8a6047',style:2},
 {name:'買い物客',kind:'person',x:4.1,z:-3.1,rx:2.1,rz:1.2,speed:.00019,phase:4.3,shirt:'#d9a57b',hair:'#5b4c43',style:0},
 {name:'モコモコ',kind:'monster',variant:'cloud',x:-2.3,z:2.8,rx:1.5,rz:.9,speed:.00028,phase:2.1},
 {name:'わかばっこ',kind:'monster',variant:'leaf',x:2.0,z:5.5,rx:1.1,rz:.8,speed:.00026,phase:1.1},
 {name:'パンダ',kind:'animal',variant:'panda',x:-5.1,z:4.0,rx:1.6,rz:1.0,speed:.00015,phase:1.2},
 {name:'犬',kind:'animal',variant:'dog',x:4.7,z:6.0,rx:2.2,rz:1.2,speed:.00036,phase:2.7},
 {name:'レッサーパンダ',kind:'animal',variant:'redpanda',x:-.2,z:7.3,rx:1.5,rz:.9,speed:.00020,phase:4.2}
];
const workers=residents.filter(a=>a.kind==='person');
for(const [shirt,hair,style] of [['#62c3ba','#694a3d',2],['#558aaf','#45382f',1]]){
 workers.push({kind:'person',shirt,hair,style,phase:2.1+workers.length});
}
// Keep the original animal indexes, including their independent path clocks.
const originalCount=residents.length;
function sync(s){
 if(!civic||!s)return;
 accounts=s;
 residents.length=originalCount;
 workers.forEach((a,i)=>{
  a.name=civic.people[i][0];a.job=civic.people[i][1];
  if(i>=7&&civic.active(s,i))residents.push(a);
 });
}
const ground=(b,x,z)=>b.sphere(x-.08,.025,z-.04,.44,.014,.31,'#66885d',3,10);
function person(b,a,t,still,motion){
 const tick=still?0:t,step=still?0:motion.stride;
 const shirt=a.shirt,skin='#ffdbb7',cream='#fff1d2',pants='#435973';
 const small=b.actorLod<.65,cap=a.style===1||a.style===3;
 const shade=a.style===3?'#db8625':a.style===1?'#308167':'#b95b4c';
 const breath=.011*Math.sin(2.53*tick+a.phase),look=still?0:Math.sin(tick*1.41)*motion.idle;
 const parent=b.transform;
 const orb=(x,y,z,w,h,d,c,tilt=0)=>b.smoothSphere(x,y,z,w,h,d,c,w>.34?8:w<.11?3:5,w>.34?14:w<.11?7:9,0,tilt);
 const greet=motion.idle*Math.pow(Math.max(0,Math.sin(tick*2.35+a.phase)),3);
 for(const side of [-1,1]){
  const swing=.158*step*side,foot=still?0:.073*Math.max(0,motion.lift*side);
  orb(side*.16,.389+foot*.5,swing*.48,.135,.24,.135,skin);
  orb(side*.16,.22+foot,swing,.14,.113,.14,cream);
  orb(side*.16,.085+foot,.055+swing,.17,.074,.207,cream);
  orb(side*.16,.147+foot,.04+swing,.168,.101,.192,shade);
  orb(side*.164,.553,swing*.22,.187,.194,.193,pants);
  const reach=(side>0&&a.style!==3)?greet:0;
  orb(side*.373,1.055+breath,.012-swing*.33,.139,.174,.153,shirt,side*.26);
  orb(side*.405,1.008+breath,.012-swing*.43,.133,.073,.146,cream);
  orb(side*(.443+.114*reach),.904+reach*.185,.025-swing*.75,.112,.188,.116,skin,-side*reach*.82);
  orb(side*(.442+.184*reach),.774+.536*reach,.043-swing,.122,.126,.119,skin);
 }
 orb(0,.941+breath,0,.39,.415,.28,shirt);
 orb(0,.744+breath,0,.365,.112,.269,cream);
 if(a.style===2)b.cylinder(0,.651,0,.411,.228,16,shade,.328);
 if(a.style===3)b.box(0,.953,.264,.53,.092,.043,cream);
 for(const side of [-1,1])orb(side*.118,1.194+breath,.181,.149,.077,.086,cream,side*.39);
 orb(0,1.106+breath,.267,.055,.055,.04,shade);
 // Rotate the entire head locally, never the resident's route or collision disc.
 b.setTransform(parent.x,parent.y+breath*parent.scale,parent.z,motion.yaw+.35*look,parent.scale);
 b.tiltHead(-.066+.055*motion.idle*Math.sin(tick*2),1.25);
 orb(0,1.695,-.097,.474,.47,.383,a.hair);
 orb(0,1.621,.073,.452,.431,.384,skin);
 b.portrait(0,1.621,.073,.452,.431,.384,{time:tick*1000,phase:301*a.phase,gaze:look,smile:greet>.73,brow:a.hair});
 for(const side of [-1,1]){
  orb(side*.428,1.543,.055,.095,.107,.097,skin);
  orb(side*.391,1.804,.141,.111,.203,.162,a.hair,side*.14);
  if(a.style===2)orb(side*.38,1.55,-.123,.144,.281,.184,a.hair,side*.2);
 }
 for(let j=0;j<4;j++)orb((j-1.5)*.142,1.918+Math.abs(j-1.5)*.02,.287,.122,.176,.103,a.hair,j<3?-.81:.47);
 if(cap){
  orb(0,2.017,-.052,.489,.224,.455,a.style===3?'#ffbd46':'#4da681');
  b.cylinder(0,2.049,-.052,.487,.085,18,shade,.48);
  orb(0,2.024,.332,.434,.047,.334,shade);
  if(!small){
   orb(0,2.143,.332,.099,.094,.04,cream);
   orb(0,2.143,.368,.053,.051,.019,'#ffb734');
  }
 }else{
  orb(-.384,1.883,.284,.1,.053,.04,shirt,-.42);
  orb(-.34,1.823,.295,.095,.036,.037,cream,-.48);
 }
 b.transform=parent;
}
function panda(b,t){
 const foot=Math.sin(t*12)*.15;
 b.sphere(0,.67,0,.67,.52,.50,'#f5f5e9',7,10);
 b.sphere(0,1.16,.25,.51,.48,.47,'#f8f8ef',8,12);
 for(const s of [-1,1]){
  b.sphere(s*.38,1.48,.12,.20,.22,.20,'#323a39',8,12);
  b.sphere(s*.23,1.20,.66,.16,.20,.07,'#303638',8,12);
  b.sphere(s*.23,1.22,.72,.055,.07,.03,'#f8f9ef',8,12);
  b.sphere(s*.23,1.22,.748,.027,.038,.015,'#242b2b',8,12);
  for(const zz of [-.31,.33])b.sphere(s*.40,.27,zz+foot*s*(zz>0?1:-1),.23,.27,.22,'#333938',8,12);
 }
 b.sphere(0,1.01,.74,.14,.11,.09,'#313637',8,12);
}
function dog(b,t){
 const leg=Math.sin(t*14)*.22;
 b.sphere(0,.62,0,.60,.42,.32,'#d79555',8,12);
 b.sphere(0,1.01,.31,.35,.39,.32,'#e4a866',8,12);
 b.sphere(0,1.09,.51,.36,.34,.31,'#e8b375',8,12);
 b.sphere(0,.96,.81,.23,.18,.19,'#f8e5c8',8,12);
 for(const s of [-1,1]){
  b.sphere(s*.32,1.27,.42,.16,.31,.14,'#a46b3f',8,12);
  b.sphere(s*.17,1.12,.79,.055,.064,.028,'#3d3834',8,12);
  for(const z of [-.27,.33])b.sphere(s*.38,.26,z+s*leg*(z>0?1:-1),.16,.26,.16,'#c88a51',8,12);
 }
 b.sphere(0,1.0,.97,.09,.07,.06,'#353535',8,12);
 const wag=Math.sin(t*17)*.35;
 b.cylinder(wag,.93,-.67,.12,.48,6,'#d79555');
}
function redPanda(b,t){
 const wag=Math.sin(t*7)*.21;
 b.sphere(0,.61,0,.61,.40,.36,'#bb623b',8,12);
 b.sphere(0,1.06,.31,.40,.39,.34,'#c66b40',8,12);
 b.sphere(0,1.14,.48,.43,.35,.34,'#d67a4b',8,12);
 b.sphere(0,1.03,.76,.27,.20,.13,'#f8e2bb',8,12);
 for(const s of [-1,1]){
  b.sphere(s*.32,1.43,.34,.17,.22,.16,'#b85f3e',8,12);
  b.sphere(s*.32,1.43,.46,.09,.12,.05,'#f9e9cf',8,12);
  b.sphere(s*.21,1.18,.76,.11,.13,.055,'#f4ead6',8,12);
  b.sphere(s*.21,1.18,.81,.038,.048,.024,'#333431',8,12);
  for(const z of [-.28,.28])b.sphere(s*.35,.25,z+.12*Math.sin(t*12+s+z),.15,.24,.16,'#44382f',8,12);
 }
 b.sphere(0,1.02,.89,.085,.06,.05,'#44382f',8,12);
 for(let i=0;i<5;i++)b.sphere(wag*(i+1)/5,.75+Math.sin(i*.65)*.08,-.55-i*.23,.24-i*.019,.20-i*.014,.25,i%2?'#f4c68d':'#b85c3a',8,12);
}
function monster(b,a,t){
 const leaf=a.variant==='leaf',base=leaf?'#9ecb72':'#a2d8eb',dark=leaf?'#6da55e':'#7fb4d1';
 b.sphere(0,.69,0,.54,.55,.48,base,8,12);
 b.sphere(0,1.05,.18,.48,.47,.44,base,8,12);
 for(const s of [-1,1]){
  b.sphere(s*.22,1.05,.56,.07,.09,.04,'#364d4a',8,12);
  b.sphere(s*.41,.44,.12,.20,.22,.24,dark,8,12);
  b.sphere(s*.34,1.45,.05,.21,.27,.17,leaf?'#77b76a':'#b9e8f5',8,12);
 }
 b.sphere(0,.89,.62,.09,.07,.04,'#e4a39c',8,12);
 if(leaf){b.cylinder(0,1.66,0,.07,.30,5,'#689d56');b.sphere(.19,1.78,0,.27,.09,.15,'#76b968',8,12)}
 else b.sphere(0,1.66,-.07,.25,.19,.24,'#e8f8fb',8,12);
}
// Independent, spatially separated destinations. Each resident pauses at landmarks
// instead of circling a common centre. No randomness per frame: motion is smooth.
const paths=[
 [[-8.7,1.2],[-7.9,2.4],[-6.9,1.7],[-8.3,.5]],
 [[1.8,2.5],[3.5,2.0],[4.1,3.1],[2.7,4.0]],
 [[7.4,3.6],[8.9,3.1],[9.2,4.8],[7.7,5.0]],
 [[-8.0,7.5],[-7.5,8.2],[-6.7,8.0]],
 [[9.6,-1.2],[10.1,-.4],[9.8,.2]],
 [[-3.5,7.0],[-2.4,7.6],[-1.6,6.8],[-2.8,6.1]],
 [[2.8,-6.9],[4.2,-7.1],[4.7,-5.9],[3.3,-5.5]],
 [[-10.2,4.7],[-9.3,5.4],[-9.8,6.2]],
 [[5.8,8.3],[6.9,8.7],[7.3,7.6]],
 [[-10.6,-3.4],[-9.4,-2.7],[-9.8,-1.5]],
 [[8.1,7.0],[9.6,7.5],[10.1,6.1],[8.7,5.7]],
 [[-5.2,-7.7],[-4.1,-8.4],[-3.4,-7.3]]
];
const pause=[2.8,1.2,2.4,8,5,6,3,2.1,3.5,7,1.1,4.5];
const pace=[.8,1.1,.65,.4,.55,.35,.95,1.0,.85,.32,1.8,.7];
const phases=[0,5.1,12.4,3.3,9.2,18.1,7.6,14.2,2.4,8.1,11.2,6.3];
// Front gate, workstation, local stall. Retrace the route after shopping.
const shifts=[
 [[-8.7,-1],[-6.3,1.8],[-5.2,2.6]],
 [[1.8,2.5],[2.45,4.25],[3.62,4.45]],
 [[8.9,2.6],[7.2,3.5],[6.1,3.15]],
 [[-10,7.8],[-7.9,8.7],[-6.2,8.8]],
 [[9.6,-1.2],[10.1,-.4],[9,.5]],
 [[-3.7,7.1],[-2.4,7.6],[-1.6,6.1]],
 [[2.8,-6.9],[2.9,-3.4],[3.5,-2.2]],
 [[-12,-20.7],[-14.9,-20.8],[-13,-20.2]],
 [[-7,-30.2],[-8.1,-33.8],[-6.1,-34.8]]
];
function shiftPose(i,motion){
 const [home,work,stall]=shifts[i];
 const t=accounts.time,arrive=Object.hasOwn(accounts.built,'road')?4:6;
 const keys=[[0,home],[arrive,work],[19,work],[22,stall],[24,stall],[27,work],[30,home]];
 const k=keys.findIndex(([at])=>at>t);
 const [start,a]=keys[k-1],[end,b]=keys[k];
 const u=(t-start)/(end-start),v=u*u*(3-2*u);
 const dx=b[0]-a[0],dz=b[1]-a[1],walking=a!==b;
 const yaw=walking?Math.atan2(dx,dz):.4*Math.sin(t+i);
 if(motion){
  const phase=v*Math.hypot(dx,dz)*7;
  const weight=walking?Math.min(1,5*u,5*(1-u)):0;
  motion.yaw=yaw;motion.idle=walking?0:1;
  motion.stride=Math.sin(phase)*weight;motion.lift=Math.cos(phase)*weight;
 }
 return {x:a[0]+v*dx,z:a[1]+v*dz,yaw,t:t+i,walking};
}
function pose(a,now,motion=null){
 if(accounts&&a.kind==='person')return shiftPose(workers.indexOf(a),motion);
 const index=residents.indexOf(a);
 if(index<0)return {x:a.x,z:a.z,yaw:0,t:now*.001,walking:false};
 const route=paths[index],speed=pace[index],stop=pause[index];
 let total=0;const segments=[];
 for(let i=0;i<route.length;i++){
  const from=route[i],to=route[(i+1)%route.length];
  const d=Math.hypot(to[0]-from[0],to[1]-from[1]);
  const travel=d/speed;
  segments.push({from,to,travel,start:total});
  total+=travel+stop;
 }
 let time=((now*.001+phases[index])%total+total)%total;
 let segment=segments[segments.length-1];
 for(const item of segments)if(time<item.start+item.travel+stop){segment=item;break}
 const elapsed=time-segment.start;
 const walking=elapsed<segment.travel;
 const u=walking?Math.max(0,Math.min(1,elapsed/segment.travel)):1;
 const eased=u*u*(3-2*u);
 const x=segment.from[0]+(segment.to[0]-segment.from[0])*eased;
 const z=segment.from[1]+(segment.to[1]-segment.from[1])*eased;
 const yaw=Math.atan2(segment.to[0]-segment.from[0],segment.to[1]-segment.from[1]);
 if(motion){
  // Use distance on the eased path for footsteps. When resting, gently turn
  // toward the next waypoint before setting off, including across the loop.
  const next=route[(route.indexOf(segment.to)+1)%route.length];
  const turn=Math.atan2(next[0]-x,next[1]-z)-yaw;
  const since=elapsed-segment.travel;
  const k=Math.max(0,Math.min(1,(since-stop+.53)/.53));
  motion.yaw=yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*k*k*(3-2*k);
  motion.idle=Math.max(0,Math.min(1,since*3,(stop-since)*3));
  const phase=eased*segment.travel*speed*4.65;
  const weight=Math.min(1,5*u,5*(1-u));
  motion.stride=Math.sin(phase)*weight;
  motion.lift=Math.cos(phase)*weight;
 }
 return {x,z,yaw,t:now*.001+phases[index],walking};
}
function drawDynamic(b,now,options={}){
 const scale=options.scale??1;
 for(const a of residents){
  const motion=a.kind==='person'?{}:null;
  const p=pose(a,now,motion),bob=options.reducedMotion?0:motion?.034*Math.abs(motion.stride):p.walking?Math.abs(Math.sin(p.t*6))*(a.kind==='monster'?.12:.045):a.kind==='monster'?.035*Math.sin(p.t*2):0;
  const tier=options.lodFor?.(p.x,p.z,scale*(a.kind==='person'?2.3:2.1))||0;
  if(options.lodFor&&tier<=0)continue;
  const previousLod=b.actorLod;
  if(options.lodFor)b.actorLod=tier;
  ground(b,p.x,p.z);
  b.setTransform(p.x,bob*scale,p.z,motion?.yaw??p.yaw,scale);
  if(a.kind==='person')person(b,a,p.t,options.reducedMotion,motion);
  else if(a.kind==='monster')monster(b,a,p.t);
  else if(a.variant==='panda')panda(b,p.t);
  else if(a.variant==='dog')dog(b,p.t);
  else redPanda(b,p.t);
  b.clearTransform();
  if(options.lodFor)b.actorLod=previousLod??1;
 }
}
window.KomorebiIslandLife={residents,pose,drawDynamic,sync};
})();