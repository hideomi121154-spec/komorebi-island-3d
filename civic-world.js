(()=>{
'use strict';
const C=window.IslandCivic;
const has=(s,id)=>Object.hasOwn(s.built,id);
const onRoad=(s,x,z)=>has(s,'road')&&Math.abs(x)<.84&&z>=-.95&&z<=4.7;
const onHarbor=(s,x,z)=>has(s,'port')&&z< -27&&((Math.abs(x+7)<6.3&&z> -36.4)||(Math.abs(x+7)<.85&&z> -40.6));
const lot=p=>({x:p.x,z:p.z,w:p.id==='water'?2.5:3.9,d:2.8});
function obstacles(s){
 const boxes=C.projects.filter(p=>has(s,p.id)&&!['road','port'].includes(p.id)).map(lot);
 if(has(s,'port'))boxes.push({x:-10.8,z:-34,w:3.4,d:2.6},{x:-3,z:-34,w:2.8,d:2.4});
 return boxes;
}
function pave(b,n){
 for(let j=0;j<n;j++){
  const z=-.74+j*.45;
  b.box(0,.01,z,1.84,.042,.45,'#95735d');
  for(let k=0;k<3;k++)b.box((k-1)*.56,.028,z,.544,.019,.427,
   ['#d79b71','#edbe92','#dfa876','#e8b583'][(j+k*3)%4]);
  for(const side of [-1,1])b.box(side*.91,.035,z,.13,.04,.438,'#ffedc9');
 }
}
function civicHouse(b,x,z,school){
 const accent=school?'#268584':'#bf5550';
 b.box(x,.96,z-.18,3.85,2,2.44,'#fff1ce');
 for(let i=-2;i<=2;i++)for(let j=0;j<5;j++)b.box(x+i*.77,.16+j*.4,z+1.2,.77,.4,.32,'#fff1ce');
 b.roof(x,1.96,z,4,3,1.07,accent);
 b.box(x,.65,z+1.42,.79,1.3,.06,'#645c49');
 b.box(x,.83,z+1.5,.53,.62,.05,'#96d9d3');
 b.box(x,1.42,z+1.58,1.38,.13,.63,accent);
 for(const side of [-1,1]){
  const wx=x+side*1.19;
  for(const dx of [-.24,.24])for(const dy of [-.225,.225])b.box(wx+dx,1.05+dy,z+1.47,.47,.44,.15,'#308b98');
  b.box(wx,1.05,z+1.58,.06,.91,.04,'#fffef0');
  b.box(wx,.57,z+1.52,1.13,.13,.27,accent);
  b.box(wx,.19,z+1.6,1.05,.36,.43,'#67a061');
 }
 if(school){
  b.box(x,2.66,z,1.1,.94,1.1,'#fff5d3');b.roof(x,3.13,z,1.25,1.25,.43,accent);
  b.cylinder(x,2.73,z,.29,.47,10,'#e79d32',.16);
  b.box(x,2.25,z+1.7,.68,.68,.15,'#fff8de');
  b.box(x,2.31,z+1.82,.05,.18,.05,accent);b.box(x+.06,2.23,z+1.82,.15,.05,.05,accent);
 }else{
  b.box(x,2.28,z+1.65,.85,.85,.14,'#fff9df');
  b.box(x,2.28,z+1.75,.61,.19,.06,accent);b.box(x,2.28,z+1.76,.19,.61,.06,accent);
 }
}
// Paint the waterfront in the ground pass so the software renderer never
// sorts a long triangle in front of an actor standing on its near edge.
function harborGround(b){
 const slab=(x0,z0,x1,z1,color,y=.002)=>b.quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],color);
 // A single surface per plot avoids interleaved sand, grass and paving.
 for(const [x0,x1] of [[-14,-8.5],[-8.5,-5.5],[-5.5,0]]){
  slab(x0,-36.5,x1,-32,'#bead94');
  slab(x0,-32,x1,-26,x0===-8.5?'#d6c4a7':'#85bd83');
 }
 slab(-14,-37,-0.01,-36.5,'#fde4ac');
 slab(-8.5,-26,-5.5,-24.8,'#d6c4a7');
 b.quad([-14,0,-37],[-14,-.68,-37],[0,-.68,-37],[0,0,-37],'#b28d72');
 for(const x of [-14,0])b.quad([x,0,-37],[x,-.68,-37],[x,-.68,-26],[x,0,-26],'#b28d72');
}
function port(b){
 b.box(-10.8,.94,-34.2,3.4,1.9,2.2,'#ffda94');b.roof(-10.8,1.9,-34,3.52,2.8,.88,'#2d8d99');
 for(let i=0;i<6;i++)b.box(-10.8,.14+.23*i,-32.67,2,.21,.08,'#52828b');
 for(let j=0;j<3;j++)for(let k=0;k<2;k++)
  b.box(-3.94+j*.93,.48+k*.93,-34,.9,.89,2.35,['#e99858','#547f9c','#c96048'][(j+k)%3]);
 for(let i=0;i<15;i++)b.box(-7,.035,-36.8-i*.29,2.4,.09,.27,'#b08160');
 for(const x of [-8.1,-5.9])for(const z of [-37,-40.7])b.cylinder(x,-.05,z,.13,1.15,8,'#866449');
 b.sphere(-9.7,-.24,-39,1.08,.58,2.37,'#256885',5,12);
 b.box(-9.7,.33,-39,1.71,.16,3.3,'#fde3ad');
 b.box(-9.7,.89,-39,1.25,1.03,1.53,'#fff3ce');
 b.box(-9.7,1.02,-38.21,.99,.54,.05,'#49899b');
 b.box(-9.7,1.47,-39,1.52,.14,1.8,'#d96648');
}
function ground(b,s){
 if(has(s,'port'))harborGround(b);
 if(has(s,'water')||has(s,'power')){
  b.box(-7,-.013,-19.4,2.25,.042,10.8,'#e1cba4');
  for(const z of [-16,-21])b.box(-7,-.01,z,z===-16?10:16,.04,1,'#f3dbad');
 }
}
function draw(b,s){
 if(has(s,'road'))pave(b,12);
 for(const {id,x,z} of C.projects){
  if(!has(s,id))continue;
  if(id==='water'){
   for(const i of [-.7,.7])for(const j of [-.7,.7])b.box(x+i,1,z+j,.19,2.1,.19,'#916147');
   b.cylinder(x,2.6,z,1.22,1.66,14,'#6cbfc9');
   for(const y of [1.9,3.3])b.cylinder(x,y,z,1.26,.14,14,'#fff3dc');
   b.cylinder(x,3.72,z,1.36,.61,14,'#2b8493',.13);
  }else if(id==='power'){
   for(const j of [-.71,.71])for(let i=-1;i<=1;i++){
    const u=x+i*1.31,v=z+j;
    b.box(u,.4,v,.13,.8,.14,'#667d80');
    for(let k=0;k<4;k++){
     b.box(u,1-k*.11,v-.45+k*.3,1.27,.12,.31,'#dce4e5');
     for(const l of [-.303,.303])b.box(u+l,1.07-k*.11,v-.45+k*.3,.56,.04,.27,'#365989');
    }
   }
  }else if(id==='clinic'||id==='school')civicHouse(b,x,z,id==='school');
  else if(id==='port')port(b);
 }
}
function construction(b,s){
 if(!s.site)return;
 const {id,x,z}=C.byId(s.site.id),f=s.site.time/C.duration;
 const road=id==='road',w=road?1.12:id==='port'?5:2;
 if(road)pave(b,Math.floor(12*f));
 else{
  b.box(x,-.15,z,w*2,.37,id==='port'?7:3,'#dbb286');
  for(const a of [-1,1])for(const d of [-1,1]){
   const h=.55+f*2.45;
   b.box(x+a*w,h/2,z+d*1.42,.12,h,.12,'#c89b59');
   b.box(x,h,z+d*1.42,w*2,.1,.13,'#efba55');
  }
 }
 for(const side of [-1,1])for(const dz of [-1.72,1.72]){
  const u=x+side*w,v=z+dz;
  b.box(u,.05,v,.42,.08,.42,'#925333');
  b.cylinder(u,.32,v,.2,.5,7,'#f77a31',.04);
  b.cylinder(u,.31,v,.153,.095,7,'#fff2ce',.118);
 }
}
window.CivicWorld={ground,draw,construction,obstacles,onRoad,onHarbor};
})();
