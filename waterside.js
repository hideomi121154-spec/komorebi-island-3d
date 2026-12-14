// FREEDOM ISLAND • small freshwater gardens and the South Light
// All positions are decorative. The movement and fishing systems own gameplay.
(()=>{
'use strict';
const tau=2*Math.PI;
const pools=[
 {x:-7,z:6,rx:2.88,rz:2.17,rocks:19,reeds:[.38,2.66,3.52,5.59],
  lilies:[[-8.35,4.94,.37],[-7.78,4.55,.29],[-5.5,6.86,.38],[-6.13,7.31,.24],[-8.85,6.57,.28]]},
 {x:12.6,z:4.1,rx:1.91,rz:1.47,rocks:13,reeds:[.25,3.75,5.24],
  lilies:[[11.64,4.32,.28],[13.58,3.78,.34],[13.1,3.22,.21]]}
];
const light={x:-20,z:28.72};
function tuft(b,x,y,z,s,cattails=false){
 for(let j=0;j<9;j++){
  const a=j*2.4,dx=Math.cos(a)*s,dz=Math.sin(a)*s;
  const tip=[x+dx*.45,y+(.3+.32*(j%4)/3)*s,z+dz*.45];
  const mid=[x+dx*.18,y+.22*s,z+dz*.18];
  const left=[mid[0]+dz*.105,mid[1]-.065*s,mid[2]-dx*.105];
  const right=[mid[0]-dz*.105,mid[1]-.065*s,mid[2]+dx*.105];
  b.tri([x,y,z],left,tip,'#419458');b.tri([x,y,z],tip,right,'#94c943');
 }
 if(cattails)for(const k of [-1,1]){
  const h=s*(.68+k*.1),px=x+k*.1;
  b.cylinder(px,y+h*.5,z,.019,h,4,'#638135');
  b.cylinder(px,y+h,z,.044*s,.21*s,5,'#a75229');
 }
}
function lotus(b,x,z,s,i){
 b.setTransform(x,.081,z,i*2.3);
 // Cut the notch out of the floating leaf, then fold the petals up around the centre.
 const edge=a=>[Math.cos(a)*s,.012,Math.sin(a)*s*.91];
 for(let j=1;j<13;j++)b.tri([0,0,0],edge((j+1)*tau/13),edge(j*tau/13),j%3?'#429563':'#69ae50');
 b.ellipseDisc(s*.86,-.011,-s*.83,s*.52,s*.46,'#72b94a',9);
 for(let j=0;j<7;j++){
  const a=j*tau/7,dx=Math.cos(a)*s,dz=Math.sin(a)*s;
  const tip=[dx*.77,s*(.55+.12*(j%2)),dz*.77];
  const p=[dx*.39-dz*.28,s*.22,dz*.39+dx*.28],q=[dx*.39+dz*.28,s*.22,dz*.39-dx*.28];
  b.tri([0,.015,0],p,tip,i%3?'#ffa3c4':'#ffecbd');
  b.tri([0,.015,0],tip,q,i%3?'#ffdae4':'#fffdef');
 }
 b.sphere(0,s*.31,0,s*.21,s*.19,s*.21,'#ffc128',3,6);
 b.clearTransform();
}
function bank(b,p){
 for(let j=0;j<p.rocks;j++){
  const a=tau*j/p.rocks+.07*Math.sin(j*3),s=.18+.16*Math.cos(j*2)**2;
  if(p.x>0&&a>1.16&&a<2.1)continue;
  const x=p.x+p.rx*Math.cos(a),z=p.z+p.rz*Math.sin(a);
  b.sphere(x,.076,z,s*1.27,s*.55,s,['#b9ad8d','#e1ce9f','#8d9d88','#bed09a'][j%4],3,7);
 }
 for(const a of p.reeds)tuft(b,p.x+p.rx*Math.cos(a),.09,p.z+p.rz*Math.sin(a),.96,true);
 p.lilies.forEach(([x,z,s],i)=>lotus(b,x,z,s,i));
}
function cascade(b){
 // A curved lip projects past the overhanging rocks at z=9.3.
 for(const [x,y,z,s] of [[11.5,.63,9.57,1.09],[13.62,.73,9.62,1.06],[12.54,1.44,10.14,1.21],[11.14,.22,8.81,.63],[13.53,.25,8.7,.71]]){
  b.sphere(x,y,z,s,s*.78,s*.77,'#637a70',4,7);
  b.sphere(x,y+.53*s,z-.04,s*.84,s*.36,s*.71,'#70ab52',4,7);
  tuft(b,x-.19,y+.77*s,z-.22,.84);
 }
 const steps=[[9.94,2.1],[9.35,2.11],[9.09,1.96],[8.91,1.56],[8.70,.15]];
 const shades=['#81edef','#5ed7dc','#acfff3','#56c7db','#aceff4','#72d4df'];
 for(let j=0;j<10;j++){
  const at=(i,k)=>[12.55+(k-5)*(.122+i*.008),steps[i][1],steps[i][0]];
  for(let i=1;i<steps.length;i++)b.quad(at(i-1,j),at(i-1,j+1),at(i,j+1),at(i,j),shades[j%6]);
 }
 b.ellipseDisc(12.48,.06,8.66,1.08,.70,'#64d8db',18);
 for(let j=0;j<10;j++)b.sphere(11.79+j*.16,.145,8.61+.12*Math.sin(j*2),.24,.14+.075*Math.cos(j),.25,j%2?'#c6fffa':'#f7fff5',3,6);
}
function deckHeight(x,z){
 return Math.max(0,Math.min(1,(.84-Math.abs(z-7))*8))*Math.max(0,.27-.092*(x-12.45)**2);
}
function bridge(b){
 const wood=['#c8804a','#df9e5f','#e8ad70'];
 for(let i=-6;i<=6;i++){
  const x=12.45+i*.26;
  b.box(x,deckHeight(x,7)-.065,7,.249,.13,1.71,wood[(i+6)%3]);
 }
 for(const z of [6.16,7.84]){
  for(let j=-2;j<=2;j++){
   const x=12.45+j*.78,y=deckHeight(x,7);
   b.box(x,y+.22,z,.124,.82,.124,'#774738');
   b.box(x,y+.58,z,.157,.07,.157,'#ffcf7b');
   if(j===2)continue;
   const h=deckHeight(x+.78,7);
   for(const sign of [-1,1]){
    const zz=z+sign*.045;
    b.quad([x,y+.34,zz],[x,y+.45,zz],[x+.78,h+.45,zz],[x+.78,h+.34,zz],'#b56139');
   }
   b.quad([x,y+.45,z-.045],[x,y+.45,z+.045],[x+.78,h+.45,z+.045],[x+.78,h+.45,z-.045],'#ffc179');
  }
 }
}
function lighthouse(b){
 b.setTransform(light.x,0,light.z,0);
 b.cylinder(0,-.2,0,2.39,.78,12,'#827769',2.18);
 b.cylinder(0,.19,0,2.22,.22,12,'#8ab54c',2.05);
 for(let i=0;i<12;i++){
  const a=tau*i/12,x=1.97*Math.cos(a),z=1.97*Math.sin(a),s=.39+.14*Math.cos(i*2);
  b.sphere(x,-.28,z,s*1.32,s*.94,s,i%3?'#7a8680':'#aeaca0',3,6);
  if(i%2)tuft(b,x*.72,.27,z*.72,1);
 }
 const red='#ea533e',ink='#264657',white='#fff3d3';
 b.cylinder(0,.45,0,1.16,.36,12,ink,1.1);
 for(let i=0;i<4;i++)b.cylinder(0,1.11+i*.98,0,1.04-i*.1,.98,12,i%2?red:white,.94-i*.1);
 b.box(0,1.11,-.99,.55,.96,.12,ink);
 b.box(0,1.1,-1.06,.39,.81,.04,'#4b9793');
 for(const y of [2.08,3.08,4.04]){
  const z=-1.06+.104*(y-.6);
  b.box(0,y,z,.32,.34,.23,ink);
  b.box(0,y,z-.115,.2,.23,.055,'#ffdf86');
 }
 b.cylinder(0,4.58,0,.78,.21,12,ink,1.02);
 b.cylinder(0,4.72,0,1.04,.1,12,white);
 b.cylinder(0,5.21,0,.62,.93,10,'#ffda72');
 for(let i=0;i<10;i++){
  const x=Math.cos(tau*i/10),z=Math.sin(tau*i/10);
  b.cylinder(x*.64,5.23,z*.64,.046,.94,4,ink);
  b.cylinder(x*.96,4.93,z*.96,.036,.38,4,ink);
 }
 b.cylinder(0,5.13,0,1,.058,10,ink);
 b.cylinder(0,5.74,0,.85,.15,12,ink);
 b.cylinder(0,6.13,0,.88,.71,12,red,.13);
 b.sphere(0,6.53,0,.15,.17,.15,'#ffc85e',4,7);
 b.clearTransform();
}
function sandStar(b,x,z,s){
 const edge=j=>{
  const a=j*tau/10,r=s*(j%2?.43:1);
  return [x+r*Math.cos(a),-.174,z+r*Math.sin(a)];
 };
 for(let j=0;j<10;j++)b.tri([x,-.097,z],edge(j+1),edge(j),j%2?'#ff8258':'#ffad66');
}
function landscape(b,shore,point){
 for(const p of pools)bank(b,p);
 // Cluster tiny flowers and grass on the gently sloping headland.
 for(const a of [1.71,1.735,1.86,1.89,2.12,2.16,2.28,2.43]){
  const [x,z]=point(shore,a,-2.32-.64*Math.sin(a*92));
  for(let i=0;i<3;i++){
   const u=x+i*.39,v=z+.32*Math.sin(61*a+i*4);
   tuft(b,u,-.05,v,.64);
   b.sphere(u,.19,v,.084,.063,.084,i?'#fff2c8':'#ffb52c',3,5);
  }
  const [px,pz]=point(shore,a+.023,-.31);
  sandStar(b,px,pz,.22);
 }
 for(const a of [.89,1.27,1.46,1.79,1.95,2.4,2.67,2.99,3.36,3.9,4.2,4.52,4.9,5.3,5.6]){
  const [x,z]=point(shore,a,-.46);
  tuft(b,x,-.18,z,.91);
  b.sphere(x+.28,-.16,z,.34,.18,.28,'#d7b689',3,6);
 }
}
function swim(b,t,p){
 const a=t*.41+p,dx=-1.39*Math.sin(a),dz=.86*Math.cos(a);
 b.setTransform(-7+1.39*Math.cos(a),.07,6+.86*Math.sin(a),Math.atan2(dx,dz));
 const tail=.087*Math.sin(t*5+p);
 b.ellipseDisc(0,-.009,0,.111,.289,'#1b7779',9);
 b.sphere(0,0,0,.087,.046,.228,p?'#ff8836':'#ffecd2',4,7);
 b.sphere(0,.017,.094,.08,.042,.082,p?'#fff3cb':'#fa5825',3,6);
 for(const j of [-1,1]){
  b.tri([0,.015,-.13],[tail,.01,-.32],[tail+j*.1,.02,-.38],'#ff9955');
  b.tri([0,.015,.12],[j*.16,.01,-.05],[0,.02,-.06],'#ffd88c');
 }
 b.clearTransform();
}
function gull(b,px,py,pz,t,heading){
 b.setTransform(px,py,pz,heading);
 const wing=.19*Math.sin(t*3.2);
 b.sphere(0,0,0,.21,.075,.09,'#fffdf2',3,5);
 for(const s of [-1,1]){
  const tip=[-.12,wing,s*.61],joint=[0,.17+wing*.38,s*.3];
  b.tri([.12,0,0],joint,[-.16,0,0],'#fff7d6');
  b.tri([-.16,0,0],joint,tip,'#eff9fb');
 }
 b.clearTransform();
}
function motion(b,t,visible,fishing){
 if(visible(light.x,4,light.z+4,7))for(let i=0;i<3;i++){
  const arc=t*.32+i*.31;
  gull(b,light.x+5*Math.sin(arc),4+.46*i+.24*Math.cos(arc*2),light.z+4+2*Math.cos(arc),t+i,Math.atan2(2*Math.sin(arc),5*Math.cos(arc)));
 }
 if(!fishing&&visible(-7,.1,6,2)){swim(b,t,0);swim(b,t,Math.PI)}
 if(!visible(12.55,1,9,2))return;
 for(let j=0;j<10;j++){
  const a=(t*1.25+j*.37)%1,x=11.89+j*.146;
  const y=1.92-a*a*1.66,z=8.89-.21*a;
  b.box(x,y,z,.027,.12+.34*a,.022,'#dbfff8');
  b.sphere(x,.21+.33*a*(1-a)*4,8.44-.41*a,.055,.076,.054,'#f3fff8',3,4);
 }
}
window.IslandWater={landscape,lighthouse,cascade,bridge,deckHeight,motion,light,pools};
})();
