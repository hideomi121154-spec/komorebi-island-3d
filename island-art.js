// FREEDOM ISLAND | Coastal garden. All dimensions are in world units.
// Decorative groups have no interaction IDs and never mutate the save or walk mesh.
(()=>{
'use strict';
const palettes={
 spring:{grass:[.59,.81,.36],leaves:['#538f68','#fcacac','#ffdbcd'],flowers:['#fff7e1','#ff7791','#ffe89a']},
 summer:{grass:[.43,.76,.33],leaves:['#287c5b','#52aa5c','#97ce56'],flowers:['#fff8da','#ffbb32','#fc896e']},
 autumn:{grass:[.77,.72,.34],leaves:['#ac5436','#e18236','#ffc644'],flowers:['#fff0af','#ec6047','#f9ad37']},
 winter:{grass:[.53,.74,.49],leaves:['#21675c','#3b9376','#a5c991'],flowers:['#fff9e9','#fc7367','#ffe38a']}
};
const groves=[
 [-9.4,-6,1.18],[-8.52,-3.65,.88],[-5.85,-9.65,1.18],[-2.35,-8.95,.93],
 [2.95,-7.85,1.06],[7.6,-9.2,1.18],[10.45,-2.7,1.15],[-11.52,3.68,1.2],
 [-13.6,8,1.12],[10.36,8.32,.86],[-8.3,10.1,.92],[-11,-10,1.17],
 [-15.9,-5,1.12],[-16.65,3.1,1.27],[1.6,-11.9,1.12],[-4.6,14.1,.82],
 [7.9,11.5,1.12],[8.8,13.3,.92],[14.8,4.7,1.2]
];
const beds=[[-7.48,-1.93],[-4.44,-1.86],[4.25,-1.47],[7.56,-1.47],[-4.74,3.37],[5.25,4.18],[8.1,4.18]];
const seasons=['winter','winter','spring','spring','spring','summer','summer','summer','autumn','autumn','autumn','winter'];
// Local island weather, reproducible across reloads. No location or weather service.
function climate(dateKey,query=''){
 const month=Number(dateKey?.slice(5,7))||6;
 const season=/[?&]season=(winter|spring|summer|autumn)(?:&|$)/.exec(query)?.[1]||seasons[month-1]||'summer';
 let seed=17;
 for(const ch of dateKey||'')seed=(seed*31+ch.charCodeAt(0))>>>0;
 const weather=/[?&]weather=(clear|mist|overcast)(?:&|$)/.exec(query)?.[1]||['clear','clear','mist','clear','overcast','clear','clear'][seed%7];
 return {season,weather,...palettes[season],haze:weather==='mist'?1:weather==='overcast'?.56:0};
}
function atmosphere(minutes,climate,lighting){
 const t=minutes/720*Math.PI;
 const amber=Math.max(0,1-Math.abs(minutes-1100)/130,1-Math.abs(minutes-363)/76)*(1-climate.haze*.65);
 const sky=lighting.horizon.map((v,i)=>v+(lighting.top[i]-v)*.2);
 const haze=climate.haze;
 return {
  amber,sun:[Math.sin(t)+.38,.96-.54*amber,.58],
  fog:sky.map((v,i)=>v*(1-haze*.28)+[.79,.86,.87][i]*haze*.28*(1-lighting.darkness)),
  top:lighting.top.map((v,i)=>v*(1-haze*.53)+[.73,.79,.84][i]*haze*.53*(1-lighting.darkness))
 };
}
function orchard(b,x,z,s,p){
 b.setTransform(x,0,z,(x+z)*.91);
 b.cylinder(0,.81*s,0,.224*s,1.76*s,8,'#945338',.132*s);
 for(const side of [-1,1]){
  b.sphere(side*.18*s,.12*s,0,.22*s,.16*s,.16*s,'#885536',3,6);
  b.sphere(side*.57*s,1.92*s,0,.83*s,.80*s,.9*s,p.leaves[0],5,8);
 }
 b.sphere(0,2.42*s,-.14*s,1.06*s,1.04*s,1.03*s,p.leaves[1],6,9);
 b.sphere(-.3*s,2.92*s,-.08*s,.8*s,.63*s,.83*s,p.leaves[2],5,8);
 b.sphere(.3*s,2.22*s,.64*s,.72*s,.61*s,.57*s,p.leaves[1],4,8);
 for(let j=0;j<6;j++){
  const a=j*2.4;
  b.sphere(Math.sin(a)*s*.88, (2.15+.25*Math.cos(j*4))*s,Math.cos(a)*s*.88,.12*s,.12*s,.12*s,p.flowers[j%3],3,5);
 }
 b.clearTransform();
}
function flower(b,x,y,z,c){
 b.cylinder(x,y+.12,z,.023,.28,4,'#438050');
 for(let j=0;j<5;j++){
  const a=j*1.25664,dx=Math.cos(a)*.15,dz=Math.sin(a)*.15;
  b.tri([x,y+.26,z],[x+dx-dz*.69,y+.36,z+dz+dx*.69],[x+dx+dz*.69,y+.36,z+dz-dx*.69],c);
 }
 b.sphere(x,y+.32,z,.056,.054,.056,'#ffb52e',3,5);
}
function garden(b,p){
 const smooth=b.smoothLighting;b.smoothLighting=true;

 for(const [x,z] of beds){
  b.box(x,.095,z,1.58,.23,.62,'#a85c39');
  b.box(x,.204,z,1.66,.084,.68,'#e79b61');
  b.box(x,.25,z,1.51,.025,.52,'#673d2d');
  for(let j=0;j<6;j++){
   const xx=x+(j-2.5)*.246;
   b.sphere(xx,.32,z,.22,.16,.26,'#409354',4,6);
   flower(b,xx,.32,z+(j%2?.14:-.14),p.flowers[j%3]);
  }
 }
 b.smoothLighting=smooth;
}
function facade(b,x,z,w,d,shop){
 const front=z+d/2,trim='#ffefd1';
 b.box(x,1.85,front+.1,w+.3,.15,.22,trim);
 b.box(x,.09,front+.02,w+.11,.22,.15,'#af7351');
 for(const side of [-1,1]){
  const xx=x+side*w*.33;
  for(const sign of [-1,1])b.box(xx+sign*.447,1.22,front+.141,.18,.71,.09,shop?'#3c7970':'#7ba3a1');
  b.box(x+side*.54,.88,front+.126,.11,1.65,.15,trim);
 }
 // Gable porthole with a brass rim and a four-point compass.
 b.smoothLighting=true;
 for(const [r,offset,c] of [[.425,.15,trim],[.335,.20,'#c58449'],[.264,.25,'#385f69']])
  b.sphere(x,2.47,front+offset,r,r,.066,c,8,16);
 for(const [a,h] of [[.075,.48],[.48,.075]])b.box(x,2.47,front+.31,a,h,.04,'#ffe1a0');
 b.smoothLighting=false;
 if(shop){
  for(let j=0;j<11;j++){
   const a=x+w*(j/11-.5),end=a+w/11,c=j%2?'#ffeed0':'#eb6544';
   b.quad([a,1.91,front+.18],[a,1.62,front+.92],[end,1.62,front+.92],[end,1.91,front+.18],c);
   b.box((a+end)/2,1.555,front+.92,w/11,.14,.06,c);
  }
  for(const sign of [-1,1])b.cylinder(x+sign*(w/2-.04),.85,front+.86,.052,1.51,6,'#945c41');
 }else{
  b.box(x,1.69,front+.29,1.52,.135,.76,'#ad4631');
  b.box(x,1.61,front+.64,1.56,.09,.09,trim);
 }
}
// Keep the crowns in consecutive ranges so the camera can clear the sight line
// without rebuilding geometry or submitting one draw call per tree.
function trees(b,p){
 const smooth=b.smoothLighting;b.smoothLighting=true;
 const ranges=groves.map(([x,z,s])=>{
  const first=b.vertices.length/9;
  orchard(b,x,z,s,p);
  return {first,count:b.vertices.length/9-first,x,y:1.82*s,z,radius:2.46*s,tree:1.28*s};
 });
 b.smoothLighting=smooth;
 return ranges;
}
// R: flecks and mottling, G: contact shade, B: canopy silhouette.
// One static 512² texture covers 40 m of the village. No per-frame shadow pass.
function groundMap(lamps){
 const n=512,data=new Uint8Array(n*n*4);
 let seed=37489;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
 // Alpha is reserved for a seamless ripple pattern. Precompute the waves
 // once using a circular table. This shares the ground sampler and its mip chain.
 const sine=Float32Array.from({length:n},(_,i)=>Math.sin(i*2*Math.PI/n));
 const wave=i=>sine[i&(n-1)];
 for(let z=0,i=0;z<n;z++)for(let x=0;x<n;x++,i+=4){
  data[i]=112+random()*32;
  const u=x+wave(3*z+x)*13+wave(7*z-3*x)*3,v=z+wave(2*x-z)*14+wave(5*x+3*z)*4;
  const f=wave(u*4+v*2)+wave(v*6-u*2)+wave(u*5-v*4)+wave(6*u+7*v)*.68;
  data[i+3]=Math.min(255,Math.round(208*Math.max(0,1-Math.abs(f)*1.8)**2+46*(.5+.5*wave(u*4-v))));
 }
 function oval(x,z,w,h,channel,value,soft){
  const cx=(x/40+.5)*n,cz=(z/40+.5)*n,rx=w*n/40,rz=h*n/40;
  for(let j=Math.max(0,Math.floor(cz-rz));j<=Math.min(n-1,cz+rz);j++)
   for(let i=Math.max(0,Math.floor(cx-rx));i<=Math.min(n-1,cx+rx);i++){
    const d=((i-cx)/rx)**2+((j-cz)/rz)**2;
    if(d>=1)continue;
    const idx=(j*n+i)*4+channel,a=Math.min(1,(1-d)/soft);
    data[idx]=channel===0?Math.max(0,Math.min(255,data[idx]+value*a)):Math.max(data[idx],value*a);
   }
 }
 for(let i=0;i<700;i++)oval(random()*40-20,random()*40-20,.42+random(),.3+random(),0,random()*68-34,.96);
 for(let i=0;i<1700;i++){
  const x=random()*40-20,z=random()*40-20,v=random()>.4?74:-53;
  oval(x,z,.055,.14,0,v,.48);oval(x+.105,z+.04,.07,.09,0,v,.35);
 }
 for(const [x,z,s] of groves){
  oval(x,z,1.45*s,1.1*s,1,180,1);
  oval(x,z,1.47*s,1.34*s,2,219,.52);
 }
 for(const [x,z] of beds)oval(x,z,1.21,.69,1,200,.87);
 for(const [x,z] of lamps)oval(x,z,.52,.38,1,200,.9);
 for(const [x,z,w,h] of [[-3.1,2.35,.98,.75],[3.75,3.05,.98,.75],[-2.4,1.7,.91,.91],[6.57,5.98,3.7,1.72],[0,-2.45,1.41,1.41]])
  oval(x,z,w,h,1,193,.84);
 return {n,data};
}
window.IslandArt={palettes,groves,beds,climate,atmosphere,groundMap,garden,trees,facade,flower};
})();
