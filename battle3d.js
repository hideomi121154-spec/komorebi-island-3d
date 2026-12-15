/* こもれび島 3D - experimental original creature battle.
   All creatures, meshes and gameplay are original; no third-party game assets. */
(()=>{
'use strict';
const marker={id:'battleArena',x:-.7,z:10.2,r:2.65,icon:'⚔️',name:'島のバトル広場'};
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const define=()=>({
 active:true,phase:'command',turn:0,activeIndex:0,kit:1,result:null,
 team:[
  {id:'pirimo',name:'ピリモ',type:'spark',icon:'⚡',level:16,hp:48,maxHp:48},
  {id:'lumino',name:'ルミノ',type:'wind',icon:'🌬️',level:15,hp:42,maxHp:42}
 ],
 foe:{id:'haruriza',name:'ハルリザ',type:'leaf',icon:'🍃',level:15,hp:52,maxHp:52},
 log:'🌿 森の対戦相手が現れた！ 好きな技を選んでね。',
 effect:null
});
const moves=[
 {id:'thunder',name:'⚡ ひかりスパーク',type:'spark',power:15,detail:'草に強い・命中100%'},
 {id:'quick',name:'💨 ひらりアタック',type:'normal',power:10,detail:'すばやい一撃'},
 {id:'burst',name:'🌟 きらめきボール',type:'spark',power:12,detail:'光の力で攻撃'},
 {id:'rest',name:'💚 ひとやすみ',type:'heal',power:13,detail:'HPを13回復'}
];
const alive = p=>Math.max(0,p.hp)>0;
const unit=(s)=>s.team[s.activeIndex];
function damage(power,type,foeType,rand){
 const base=power+Math.floor(clamp(Number(rand?.()??.5),0,.9999)*4);
 const multiplier=type==='spark'&&foeType==='leaf'?1.35:type==='leaf'&&foeType==='spark'?.78:1;
 return Math.max(1,Math.round(base*multiplier));
}
function enemyReply(s,rand=()=>.5){
 if(!alive(s.foe))return;
 const hero=unit(s),leaf= s.turn%3===1;
 const n=damage(leaf?9:8,leaf?'leaf':'normal',hero.type,rand);
 hero.hp=Math.max(0,hero.hp-n);
 s.log+='　'+s.foe.name+'の '+(leaf?'はっぱカッター':'たいあたり')+'！ '+hero.name+'に'+n+'ダメージ！';
 s.effect={type:'leaf',target:'hero',at:0};
 if(!alive(hero)){
  const reserve=s.team.findIndex((p,i)=>i!==s.activeIndex&&alive(p));
  if(reserve>=0){s.activeIndex=reserve;s.log+='　'+unit(s).name+'が応援に駆けつけた！';}
  else{s.phase='end';s.result='lose';s.log+='　おしい！ また挑戦しよう。';}
 }
}
function move(s,id,rand=()=>.5){
 if(!s||s.phase!=='command')return false;
 const m=moves.find(x=>x.id===id);if(!m)return false;
 const hero=unit(s);s.turn++;
 if(m.type==='heal'){
  const before=hero.hp;hero.hp=Math.min(hero.maxHp,hero.hp+m.power);
  s.log=hero.name+'は休んでHPを'+(hero.hp-before)+'回復した！';
  s.effect={type:'heal',target:'hero',at:0};
 }else{
  const n=damage(m.power,m.type,s.foe.type,rand);
  s.foe.hp=Math.max(0,s.foe.hp-n);
  s.log=hero.name+'の '+m.name.replace(/^[^ ]+ /,'')+'！ '+s.foe.name+'に'+n+'ダメージ！';
  if(m.type==='spark'&&s.foe.type==='leaf')s.log+=' 効果ばつぐん！';
  s.effect={type:m.type,target:'foe',at:0};
 }
 if(!alive(s.foe)){s.result='win';s.phase='end';s.log+='　🏆 '+hero.name+'の勝利！';return true;}
 enemyReply(s,rand);
 s.effect={type:m.type,target:m.type==='heal'?'hero':'foe',at:0};
 return true;
}
function switchFriend(s){
 if(!s||s.phase!=='command')return false;
 const next=s.team.findIndex((p,i)=>i!==s.activeIndex&&alive(p));
 if(next<0){s.log='いま交代できる仲間はいないよ。';return false;}
 s.activeIndex=next;s.turn++;s.log='🌬️ '+unit(s).name+'に交代した！';
 enemyReply(s);return true;
}
function item(s){
 if(!s||s.phase!=='command'||s.kit<=0)return false;
 const hero=unit(s);s.kit--;s.turn++;
 const healed=Math.min(18,hero.maxHp-hero.hp);
 hero.hp+=healed;s.log='🧰 きずぐすりで '+hero.name+'のHPが'+healed+'回復！';
 enemyReply(s);s.effect={type:'heal',target:'hero',at:0};return true;
}
function flee(s){
 if(!s||s.phase!=='command')return false;
 s.phase='end';s.result='flee';s.log='🏃 バトルをやめて島の散策に戻ろう。';return true;
}
function elementTree(b,x,z,h,type){
 b.cylinder(x,.64,z,.17,1.26,6,'#926e52');
 if(type==='pine'){b.cylinder(x,1.8,z,.72,1.45,6,'#4a9b80',0);b.cylinder(x,2.5,z,.48,1.1,6,'#74bf8e',0);}
 else {b.sphere(x,1.85,z,.90,.81,.84,'#78ba84',5,8);b.sphere(x+.28,2.04,z-.2,.50,.48,.49,'#9ad49a',5,7);}
}
function drawStatic(b){
 const {x,z}=marker;
 b.ellipseDisc(x,.066,z,4.15,3.0,'#e8d6aa',30);
 b.ellipseDisc(x,.077,z,3.84,2.72,'#e0bd94',30);
 b.ellipseDisc(x,.086,z,3.35,2.28,'#efdbb9',30);
 for(let i=0;i<18;i++){
  const t=i*2*Math.PI/18;
  b.sphere(x+4.10*Math.cos(t),.16,z+3.0*Math.sin(t),.12,.10,.13,'#fff0cd',4,5);
 }
 // A set of small spectator bleachers and a friendly scoreboard.
 for(const xx of[x-4.38,x+4.35]){
  b.box(xx,.38,z-.95,.52,.55,2.5,'#d8c6a4');
  b.box(xx,.75,z-.95,.58,.18,2.5,'#bda47d');
 }
 b.box(x,1.28,z-3.15,2.55,1.0,.14,'#e8d4ae');
 b.box(x,1.29,z-3.02,2.22,.74,.07,'#448479');
 b.box(x,1.29,z-3.24,2.22,.74,.07,'#448479');
 for(const side of [-1,1]){
  const face=z-3.13+side*.162;
  b.sphere(x,1.28,face,.22,.22,.046,'#ffcd68',5,10);
  for(const dir of [-1,1])for(const height of [1.20,1.36])
   b.box(x+dir*.64,height,face,.46,.044,.029,'#fff4cd');
 }
 for(const off of[-1.02,1.02])b.cylinder(x+off,.73,z-3.14,.09,1.28,6,'#ab8b66');
 // The third trunk overlapped the fishing pond. Keep its old footprint under water.
 for(const [xx,zz] of [[x-5.15,z+2.6],[x+5.25,z+2.5]])elementTree(b,xx,zz,1,'broad');
 // Small painted lines mark the centre and approach path.
 b.box(x,.092,z,1.2,.017,.085,'#fff5e3');
 b.box(x,.092,z,.085,.017,1.12,'#fff5e3');
}
function drawBattleScene(b){
 const {x,z}=marker;
 // Tiled ground avoids huge triangles clipping near the camera in fallback mode.
 const hash=i=>{const v=Math.sin(i*127.1+31.7)*43758.5453;return v-Math.floor(v)};
 const grass=['#83b77b','#86bc7e','#81b57a','#88bd80'],dirt=['#cbb58c','#cdb990','#d0bb92','#d2be96'];
 const tile=1.8;
 for(let i=-12;i<12;i++)for(let j=-12;j<12;j++){
  const xx=x+i*tile,zz=z+j*tile;
  b.quad([xx,-.12,zz],[xx,-.12,zz+tile],[xx+tile,-.12,zz+tile],[xx+tile,-.12,zz],grass[Math.floor(hash(i*53+j)*4)]);
 }
 // An irregular clearing with a softly mottled edge, rather than concentric podiums.
 const N=64;
 const point=(i,r,y)=>{const a=i*Math.PI*2/N,k=1+.05*Math.sin(a*5)+.035*Math.cos(a*9);return[x+Math.cos(a)*6.0*k*r,y,z+Math.sin(a)*4.25*k*r]};
 for(let i=0;i<N;i++){
  const j=(i+1)%N;
  b.tri([x,-.04,z],point(j,.72,-.04),point(i,.72,-.04),dirt[1]);
  b.quad(point(i,.72,-.04),point(j,.72,-.04),point(j,.92,-.065),point(i,.92,-.065),dirt[Math.floor(hash(i+100)*4)]);
  b.quad(point(i,.92,-.065),point(j,.92,-.065),point(j,1.12,-.10),point(i,1.12,-.10),['#b5bc85','#b9bd8a','#aab880'][i%3]);
 }
 // Layered forest: trunks, branches, crowns and low shrubs, with a clear camera lane.
 for(let i=0;i<48;i++){
  const a=i*2.39996,r=7.5+(i%5)*1.6,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;
  if(zz>z+2)continue;
  const h=2.3+hash(i+400)*1.8,w=.78+hash(i+500)*.5;
  b.ellipseDisc(xx,-.095,zz,w*.95,w*.75,'#6d9a62',20);
  b.cylinder(xx,h*.43,zz,.17+w*.055,h*.86,9,'#8d7054',.12);
  const colors=['#44875b','#569963','#65a96b','#7ab477'];
  b.sphere(xx,h,zz,w*1.08,w*.98,w,colors[i%4],8,12);
  b.sphere(xx-w*.65,h+.12,zz-.25,w*.76,w*.72,w*.73,colors[(i+1)%4],7,10);
  b.sphere(xx+w*.58,h+.45,zz+.12,w*.77,w*.8,w*.72,colors[(i+2)%4],7,10);
  b.sphere(xx,h+.72,zz-.28,w*.69,w*.58,w*.65,colors[(i+3)%4],7,10);
 }
 for(let i=0;i<34;i++){
  const a=i*2.39996,r=6.5+(i%5)*.9,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;
  if(zz>z+2)continue;
  const w=.26+hash(i+610)*.38;
  b.sphere(xx,w*.55,zz,w,w*.68,w*.85,['#639f65','#76ae6e','#8bb67a'][i%3],6,9);
 }
 // Small grass tufts, pebble clusters and wildflowers frame the playable clearing.
 for(let i=0;i<200;i++){
  const a=i*2.39996,r=5.8+hash(i+700)*7.2,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;
  if(((xx-x)/6.0)**2+((zz-z)/4.25)**2<1.05)continue;
  for(let j=0;j<3;j++){
   const h=.13+hash(i*3+j+800)*.18,dx=(j-1)*.075;
   b.tri([xx+dx-.045,-.08,zz],[xx+dx+.065,h,zz-.045],[xx+dx+.045,-.08,zz+.035],['#58995c','#72ab6b','#93bc7b'][j]);
  }
  if(i%7===0)b.sphere(xx,.10,zz,.075,.065,.075,['#fff1bf','#efc4c9','#e9e5ce'][i%3],5,7);
  if(i%17===0)b.sphere(xx,-.04,zz,.19,.13,.14,'#a4a38a',5,7);
 }
 for(let i=0;i<30;i++){
  const a=i*2.39996,r=.75+hash(i+900)*4.8,xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r*.63;
  if(i%4===0)b.ellipseDisc(xx,-.034,zz,.10,.07,'#c3ad83',8);
 }
}
function sphere(b,x,y,z,s,c,lat=5,lon=8){b.sphere(x,y,z,s,s*.88,s,c,lat,lon);}
// Articulated local-space creatures, with distinct head, torso, paws and tail.
// Pose is sampled from the same cinematic clock as contact and HP.
function sparky(b,x,y,z,now,pose={}){
 const stride=pose.stride||0,lean=pose.lean||0,crouch=pose.crouch||0,hit=pose.hit||0;
 const joy=pose.joy||0,sad=pose.sad||0;
 const bob=Math.sin(now*.0034)*.035*(1-stride)*(1-sad),base=y+bob-crouch*.16;
 const head=base+.99-lean*.13, hz=z+.40+lean*.22-hit*.12;
 b.sphere(x,base+.63,z-.13,.64,.59,.78,'#edb74e',12,16);
 b.sphere(x,base+.65,z+.29,.44,.43,.43,'#ffe2a0',10,14);
 b.sphere(x,head,hz,.65,.59,.61,'#ffd66c',12,16);
 b.sphere(x,head-.25,hz+.44,.41,.25,.23,'#fff0bf',10,14);
 const blink=now%3400>3260?.18:1,eyeOpen=Math.max(.12,blink*(1-hit*.85)*(1-sad*.85));
 for(const d of[-1,1]){
  const swing=Math.sin(now*.019+d*1.57)*stride;
  b.sphere(x+d*.44,base+.28,z-.43-swing*.24,.26,.25,.35,'#dba34b',8,12);
  b.sphere(x+d*.44,y+.13+Math.max(0,-swing)*.23,z-.46-swing*.42,.26,.17,.31,'#f5c45c',8,12);
  b.sphere(x+d*.39,base+.35+joy*.23,z+.40+swing*.28+lean*.12,.19,.31,.22,'#eeb44c',8,12);
  b.sphere(x+d*.39,y+.13+Math.max(0,swing)*.26+joy*.30,z+.49+swing*.40+lean*.16,.23,.17,.28,'#ffd677',8,12);
  b.sphere(x+d*.42,head+.39,hz-.12,.23,.31,.20,'#edb34e',9,12);
  b.sphere(x+d*.42,head+.41,hz+.035,.13,.19,.08,'#ffe7a9',8,10);
  b.sphere(x+d*.28,head+.10,hz+.48,.135,.16*eyeOpen,.09,'#473835',10,12);
  b.sphere(x+d*.26,head+.145*eyeOpen,hz+.56,.043,.049*eyeOpen,.024,'#fffdf0',6,8);
  b.sphere(x+d*.39,head-.15,hz+.42,.14,.075,.052,'#efab86',8,10);
 }
 b.sphere(x,head-.17,hz+.66,.09,.062,.07,'#855439',8,10);
 b.sphere(x,head-.29,hz+.62,.08,.022+joy*.075,.028,'#9e6848',6,8);
 for(let i=0;i<3;i++){
  const dx=(i-1)*.32,top=head+.72+(i===1?.13:0);
  b.tri([x+dx-.18,head+.26,hz-.33],[x+dx,top,hz-.42-lean*.13],[x+dx+.18,head+.26,hz-.33],'#f9ca58');
  b.tri([x+dx-.18,head+.26,hz-.33],[x+dx,top,hz-.42-lean*.13],[x+dx,head+.30,hz-.55],'#e6a846');
 }
 const wag=Math.sin(now*.006)*(.22+joy*.12)*(1-stride)*(1-sad*.9)+lean*.17;
 for(let i=0;i<3;i++)b.sphere(x+wag*(i+1),base+.55+i*.19,z-.76-i*.19,.23-i*.032,.23-i*.025,.26-i*.025,'#eab455',8,12);
 b.sphere(x+wag*3.4,base+1.10,z-1.32,.18,.20,.18,'#ffde83',8,12);
}
function leafling(b,x,y,z,now,pose={}){
 const stride=pose.stride||0,lean=pose.lean||0,crouch=pose.crouch||0,hit=pose.hit||0;
 const base=y+Math.sin(now*.0029+1.4)*.025-crouch*.18,head=base+1.03-lean*.16,hz=z+.55+lean*.21-hit*.13;
 b.sphere(x,base+.60,z-.08,.74,.60,.91,'#4daf97',12,16);
 b.sphere(x,base+.40,z+.21,.50,.32,.60,'#a5dfb7',10,14);
 b.sphere(x,head,hz,.58,.48,.59,'#72cdb2',12,16);
 b.sphere(x,head-.23,hz+.40,.43,.24,.24,'#b4e6c2',10,14);
 const blink=now%3800>3650?.16:1,open=Math.max(.12,blink*(1-hit*.9)*(1-(pose.sad||0)*.9));
 for(const d of[-1,1]){
  const swing=Math.sin(now*.018+d*1.57)*stride;
  for(const [k,zz] of [[1,.42],[-1,-.50]]){
   const step=swing*k;
   b.sphere(x+d*.54,base+.28,z+zz+step*.23,.25,.29,.31,'#419c87',9,12);
   b.sphere(x+d*.55,y+.14+Math.max(0,step)*.24,z+zz+step*.38+.10,.29,.16,.32,'#66c1a4',9,12);
   for(const off of[-.10,.10])b.sphere(x+d*.55+off,y+.14+Math.max(0,step)*.24,z+zz+step*.38+.34,.065,.065,.075,'#d0eac0',5,8);
  }
  b.sphere(x+d*.27,head+.06,hz+.49,.135,.165*open,.085,'#30564d',10,12);
  b.sphere(x+d*.25,head+.11*open,hz+.565,.045,.047*open,.023,'#ffffff',6,8);
  b.sphere(x+d*.40,head-.15,hz+.40,.12,.065,.042,'#c4b99a',7,10);
 }
 b.sphere(x,head-.11,hz+.64,.10,.06,.06,'#386b59',7,10);
 b.sphere(x,head-.27,hz+.59,.12,.025,.03,'#488b70',6,8);
 const sway=Math.sin(now*.005)*.09+lean*.18+hit*.25+(pose.sad||0)*.28;
 for(let i=0;i<3;i++){
  const dx=(i-1)*.38,h=base+1.15+i*.08,zz=z-.35-i*.18;
  const root=[x+dx,h,zz],tip=[x+dx*1.6+sway,h+.82+(i===1?.2:0),zz-.31-sway];
  const left=[x+dx-.24,h+.43,zz-.12],right=[x+dx+.24,h+.40,zz-.14],ridge=[x+dx+sway*.4,h+.46,zz+.02];
  b.tri(root,left,ridge,'#78bf56');b.tri(left,tip,ridge,'#8ed06a');
  b.tri(root,ridge,right,'#4b9b57');b.tri(ridge,tip,right,'#62b35d');
 }
 for(let i=0;i<4;i++)b.sphere(x+sway*i,base+.38+i*.095,z-.88-i*.19,.23-i*.035,.20-i*.024,.24-i*.035,'#58b69b',8,12);
}
function cloudling(b,x,y,z,now,pose={}){
 const lean=pose.lean||0,hit=pose.hit||0,joy=pose.joy||0,sad=pose.sad||0,bob=Math.sin(now*.003)*.08*(1-sad);
 b.sphere(x,y+.86+bob,z,.72,.57,.69,'#a8d5f7',12,16);
 for(const k of[-1,0,1])b.sphere(x+k*.41,y+1.04+bob,z-.12,.37,.34,.4,'#e4f4ff',9,12);
 for(const d of[-1,1]){
  b.sphere(x+d*.21,y+1.02+bob,z+.53,.10,.13*Math.max(.12,(1-hit*.8)*(1-sad*.9)),.06,'#5c7194',8,12);
  b.sphere(x+d*.20,y+1.07+bob,z+.58,.03,.035,.025,'#ffffff',6,8);
  b.sphere(x+d*.78,y+.59+bob+Math.sin(now*.012+d)*(.09+lean*.17+joy*.14)+joy*.20,z,.40,.19,.22,'#c9e8f9',9,12);
 }
 b.sphere(x,y+.78+bob,z+.65,.09,.035+joy*.07,.025,'#5c7194',6,8);
}
function trainer(b,now){
 const x=marker.x+3.6,z=marker.z-1.3;
 b.sphere(x,1.75,z,.34,.41,.32,'#f1d0b0',5,7);
 b.sphere(x,2.02,z,.39,.21,.39,'#846d63',5,7);
 b.sphere(x,.97,z,.48,.65,.37,'#e3a2bb',5,7);
 b.cylinder(x-.18,.31,z,.12,.62,6,'#647c85');
 b.cylinder(x+.18,.31,z,.12,.62,6,'#647c85');
 b.sphere(x-.28,1.43,z+.09,.15,.27,.12,'#f3dab8',4,6);
 b.sphere(x+.30,1.45+Math.sin(now*.004)*.06,z+.1,.15,.26,.12,'#f3dab8',4,6);
 b.cylinder(x,2.15,z,.46,.14,12,'#b97536',.42);
 b.sphere(x,2.22,z,.38,.17,.37,'#ffce72',5,10);
 for(const side of [-1,1]){
  b.sphere(x+side*.13,1.77,z+.235,.046,.072,.031,'#493e38',4,7);
  b.sphere(x+side*.18,.12,z+.03,.15,.13,.19,'#5a4741',4,7);
  b.sphere(x+side*.40,1.30,z,.164,.19,.18,'#fff4df',4,7);
 }
 b.sphere(x,1.12,z-.38,.31,.33,.14,'#8c4835',5,8);
 b.box(x,1.15,z-.51,.44,.073,.038,'#f7d393');
}
function fx(b,s,now){
 const e=s?.effect;if(!e)return;
 const elapsed=now-e.at;if(elapsed<0||elapsed>1000)return;
 const t=elapsed/1000,f=1-t;
 const target=e.target==='foe'?{x:marker.x+1.85,z:marker.z+.24}:{x:marker.x-1.82,z:marker.z+.35};
 const col=e.type==='leaf'?'#87d26e':e.type==='heal'?'#a4eabd':'#ffe17d';
 for(let i=0;i<20;i++){
  const theta=i*2.39996+Math.sin(t*4),radius=f*(.2+(i%7)*.30);
  const yy=.55+(i%5)*.21+(t*1.8);
  const px=target.x+Math.cos(theta)*radius,pz=target.z+Math.sin(theta)*radius;
  b.sphere(px,yy,pz,.065+.05*f,.075+.06*f,.06,col,4,5);
 }
}
const lerp=(a,b,t)=>a+(b-a)*t;
function ribbon(b,ax,ay,az,bx,by,bz,w,col){
 const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1,nx=-dy/len*w,ny=dx/len*w;
 b.quad([ax+nx,ay+ny,az],[bx+nx,by+ny,bz],[bx-nx,by-ny,bz],[ax-nx,ay-ny,az],col);
}
function combatPose(s,now){
 const seq=s?.cinematic;
 const idle=Math.sin(now*.0017),breath=Math.sin(now*.0031);
 const base={heroX:.035*idle,heroY:.026*breath,foeX:-.028*idle,foeY:.023*Math.sin(now*.0027+1.2),heroTilt:0,foeTilt:0,t:1,id:null};
 if(!seq)return base;
 const t=clamp((now-seq.at)/seq.duration,0,1),id=seq.id;
 const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
 const pulse=(a,b)=>Math.sin(Math.PI*clamp((t-a)/(b-a),0,1))*(t>a&&t<b?1:0);
 const support=['item','rest','friend'].includes(id);
 const charge=pulse(.025,.24),lunge=pulse(.20,.52),impact=pulse(.51,.74),counter=pulse(.75,.94);
 const quick=id==='quick',burst=id==='burst',thunder=id==='thunder';
 const attackDistance=quick?1.05:burst?.38:thunder?.53:.45;
 const recoil=Math.sin((t-.51)*190)*Math.exp(-Math.max(0,t-.51)*15)*impact;
 if(support)return {...base,id,t,heroY:base.heroY+.14*pulse(.15,.7),heroX:base.heroX-.10*pulse(.12,.38),heroTilt:.06*pulse(.18,.64)};
 return {...base,id,t,
  heroX:base.heroX-.20*charge+attackDistance*lunge-.12*counter,
  heroY:base.heroY-.12*charge+(quick?.48:.29)*lunge+.18*counter,
  foeX:base.foeX+.32*impact+.12*recoil-.31*counter,
  foeY:base.foeY+.18*impact+.35*counter,
  heroTilt:-.14*charge+.20*lunge-.12*counter,
  foeTilt:.24*impact+.08*recoil-.17*counter};
}
function drawSpell3D(b,now,s){
 const seq=s?.cinematic;if(!seq)return;
 const t=(now-seq.at)/seq.duration;if(t<0||t>1)return;
 const {x,z}=marker,hero={x:x-1.88,y:1.24,z:z+.57},foe={x:x+1.85,y:1.30,z:z+.37};
 const isHeal=['rest','item','friend'].includes(seq.id),yellow=seq.id==='thunder';
 const main=isHeal?'#a1f9bd':yellow?'#fff3a8':seq.id==='burst'?'#ffe9a5':'#c2f4ff';
 const glow=isHeal?'#74d89a':yellow?'#f3c953':seq.id==='burst'?'#f5c77b':'#95d8e9';
 if(isHeal){
  for(let i=0;i<3;i++){
   const rr=.48+(i%3)*.32+.18*Math.sin(t*9+i),a=t*5+i*2.094;
   b.sphere(hero.x+Math.cos(a)*rr,1.1+t*1.1,hero.z+Math.sin(a)*rr,.17,.19,.17,main,5,7);
  }
  for(let i=0;i<16;i++){
   const a=i*Math.PI*2/16+t*4,rr=1.0+.6*Math.sin(t*5+i);
   b.sphere(hero.x+rr*Math.cos(a),.4+(i%5)*.27+t*.7,hero.z+rr*Math.sin(a),.07,.10,.07,'#dfffea',4,5);
  }
  return;
 }
 if(t<.24){
  const p=t/.24,r=.7+p*.7;
  b.sphere(hero.x,hero.y+.06,hero.z,r,r*.73,r*.68,glow,7,10);
  for(let i=0;i<14;i++){
   const a=i*2.399+p*6;
   b.sphere(hero.x+Math.cos(a)*r,hero.y+Math.sin(a)*r,hero.z+.68,.08,.10,.08,main,4,5);
  }
 }else if(t<.51){
  const p=clamp((t-.24)/.27),xx=lerp(hero.x,foe.x,p),yy=hero.y+.16*Math.sin(p*12);
  for(let i=0;i<4;i++){
   const offset=(i-1.5)*.17;
   ribbon(b,hero.x,hero.y+offset,hero.z+.78,
     xx,yy+offset+Math.sin(p*19+i)*.18,foe.z+.87,.065,main);
  }
  b.sphere(xx,yy,foe.z+.82,.64,.61,.58,main,8,10);
  b.sphere(xx,yy,foe.z+1.20,.29,.26,.26,'#fffefa',6,8);
  for(let i=0;i<17;i++){
   const a=i*2.399+p*10,dist=.44+(i%4)*.20;
   b.sphere(xx+Math.cos(a)*dist,yy+Math.sin(a)*dist,foe.z+.9,.08,.08,.08,glow,4,5);
  }
 }else if(t<.73){
  const p=clamp((t-.51)/.22),strength=1-p,r=.4+1.5*p;
  for(let i=0;i<30;i++){
   const a=i*Math.PI*2/30,dist=r*(.85+(i%5)*.17);
   b.sphere(foe.x+Math.cos(a)*dist,foe.y+Math.sin(a)*dist,foe.z+.87,
     .11+.21*strength,.12+.2*strength,.12, i%4===0?'#ffffff':main,4,5);
  }
  b.sphere(foe.x,foe.y,foe.z+.9,.45+.9*strength,.43+.7*strength,.34+.5*strength,'#fff7d7',7,9);
  for(let i=0;i<7;i++){
   const a=i*Math.PI*2/7+p*7;
   ribbon(b,foe.x,foe.y,foe.z+1.3,
      foe.x+Math.cos(a)*(1.2+2*p),foe.y+Math.sin(a)*(1.2+2*p),foe.z+1.31,.08,main);
  }
 }else if(t<.93){
  const p=clamp((t-.73)/.20),xx=lerp(foe.x,hero.x,p);
  b.sphere(xx,1.3+.30*Math.sin(p*9),foe.z+.8,.46,.33,.36,'#75e5ac',7,8);
  for(let i=0;i<17;i++){
   const a=i*2.399+p*10,r=.52+(i%4)*.26;
   b.tri([xx+Math.cos(a)*r,1.3+Math.sin(a)*r,foe.z+1],
    [xx+Math.cos(a+.3)*(r+.38),1.35+Math.sin(a+.3)*(r+.38),foe.z+.92],
    [xx+Math.cos(a+.45)*r,1.0+Math.sin(a+.45)*r,foe.z+1.03],'#9df0a3');
  }
 }
}

// Use the same idle animation offsets as the visible creatures.
function obstacles(now=0){
 const {x,z}=marker,p=combatPose(null,now);
 return {
  circles:[{x:x-1.88+p.heroX,z:z+.55,r:1.08},{x:x+1.85+p.foeX,z:z+.27,r:1.08},
   {x:x+3.6,z:z-1.3,r:.58},
   ...[[x-5.15,z+2.6],[x+5.25,z+2.5],[x-5.2,z-2.7]].map(([x,z])=>({x,z,r:.23}))],
  boxes:[{x,z:z-3.1,w:2.55,d:.25},
   {x:x-4.38,z:z-.95,w:.58,d:2.5},{x:x+4.35,z:z-.95,w:.58,d:2.5}]
 };
}
// Existing creatures retain their meshes. Rotate local vertices around the body
// so their gaze and attacks actually point at the other combatant.
function turned(b,x,z,yaw,scaleY=1){
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const p=(a,h,d)=>[x+(a-x)*c+(d-z)*s,h*scaleY,z-(a-x)*s+(d-z)*c];
 return {
  sphere(a,h,d,rx,ry,rz,col,lat,lon){const q=p(a,h,d);if(b.smoothLighting&&typeof b.smoothSphere==='function')b.smoothSphere(...q,rx,ry*scaleY,rz,col,lat,lon,yaw);else b.sphere(...q,Math.hypot(rx*c,rz*s),ry*scaleY,Math.hypot(rx*s,rz*c),col,lat,lon)},
  cylinder(a,h,d,...rest){b.cylinder(...p(a,h,d),...rest)},
  tri(a,d,e,col){b.tri(p(...a),p(...d),p(...e),col)},
  quad(a,d,e,f,col){b.quad(p(...a),p(...d),p(...e),p(...f),col)}
 };
}
const spots=()=>({hero:[marker.x-2.25,marker.z+1.65],foe:[marker.x+2.25,marker.z-1.35]});
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
function fightFrame(s,now){
 const q=s?.cinematic,t=q?clamp((now-q.at)/q.duration):1,id=q?.id;
 const support=['item','rest','friend'].includes(id),quick=id==='quick',thunder=id==='thunder',burst=id==='burst';
 const counter=!!q&&q.reply!==false&&s?.result!=='win';
 const replyKind=q?.replyKind||(s?.turn%3===1?'leaf':'tackle'),leaf=counter&&replyKind==='leaf';
 const path=(a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c)));
 const pulse=(a,b)=>t>a&&t<b?Math.sin(Math.PI*(t-a)/(b-a)):0;
 const attack=q&&!support?path(.12,.38,.40,.58):0;
 const reply=counter?path(.63,.79,.83,.98):0;
 const pos=spots(),hx=pos.hero[0],hz=pos.hero[1],fx=pos.foe[0],fz=pos.foe[1];
 const dx=fx-hx,dz=fz-hz;
 // Tackle crosses the clearing; spark and orb stay at casting range.
 const hStep=quick?.76*attack:thunder?.045*attack:burst?.09*attack:0;
 const fStep=leaf?.04*reply:.70*reply;
 const recoil=counter?.065*pulse(.79,.93):0;
 const fRecoil=q&&!support?.075*pulse(.38,.55):0;
 const heroPose={stride:quick?pulse(.12,.38)+pulse(.40,.58):0,lean:attack*(quick?1:.45),crouch:q&&!support?pulse(.02,.19):0,hit:counter?pulse(.79,.94):0};
 const foePose={stride:counter&&!leaf?pulse(.63,.79)+pulse(.83,.98):0,lean:counter?reply*(leaf?.45:1):0,crouch:counter?pulse(.55,.67):0,hit:q&&!support?pulse(.38,.56):0};
 return {t,q,support,quick,thunder,burst,counter,leaf,heroPose,foePose,
 hero:[hx+dx*(hStep-recoil),hz+dz*(hStep-recoil)],
 foe:[fx+dx*(fRecoil-fStep),fz+dz*(fRecoil-fStep)],
 hy:(quick?.38:burst?.20:thunder?.08:0)*pulse(.14,.44)+(counter?.18*pulse(.79,.94):0)+(support?.12*pulse(.08,.45):0),
 fy:(q&&!support?.20*pulse(.38,.55):0)+(counter?(leaf?.10:.32)*pulse(.65,.89):0)};
}
// World-space visual effects: thin strips, leaves and trails, no flat overlay.
function boltStrip(b,a,d,width,col){
 const dx=d[0]-a[0],dy=d[1]-a[1],dz=d[2]-a[2],n=Math.hypot(dx,dz)||1,px=-dz/n*width,pz=dx/n*width;
 b.quad([a[0]+px,a[1],a[2]+pz],[d[0]+px,d[1],d[2]+pz],[d[0]-px,d[1],d[2]-pz],[a[0]-px,a[1],a[2]-pz],col);
 b.quad([a[0],a[1]+width,a[2]],[d[0],d[1]+width,d[2]],[d[0],d[1]-width,d[2]],[a[0],a[1]-width,a[2]],col);
}
function particles(b,x,z,k,col,n=12,y=.8){
 for(let i=0;i<n;i++){
  const a=i*2.39996,r=.18+k*.9,sz=.04+.045*(1-k);
  b.sphere(x+Math.cos(a)*r,y+Math.sin(a)*r*.65,z+Math.sin(a*1.8)*r,sz,sz*1.3,sz,col,4,6);
 }
}
function ring(b,x,z,r,y,col){
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10,d=a+Math.PI/10;
  boltStrip(b,[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(d)*r,y,z+Math.sin(d)*r],.025,col);
 }
}
function skillEffects(b,p,now){
 if(!p.q)return;
 const t=p.t,[hx,hz]=p.hero,[fx,fz]=p.foe,dx=fx-hx,dz=fz-hz;
 if(p.quick){
  // Grounded dust and impact ring; no projectile on physical contact.
  if(t>.14&&t<.38){for(let i=0;i<6;i++){
   const k=i/6;b.sphere(hx-dx*k*.25,.08+k*.08,hz-dz*k*.25,.10+k*.13,.07+k*.05,.13+k*.1,'#e2c79a',5,8);
  }}
  if(t>=.38&&t<.53){const k=(t-.38)/.15;ring(b,fx,fz,.25+k*1.3,.09,'#fff2cf');particles(b,fx,fz,k,'#eed5ad',12,.55)}
 }else if(p.thunder){
  if(t>.03&&t<.27){const k=(t-.03)/.24;
   for(let i=0;i<7;i++){const a=i*2.399+now*.011,r=.65+.18*k;const x=hx+Math.cos(a)*r,z=hz+Math.sin(a)*r;
    boltStrip(b,[x,1.1,z],[x+.14*Math.sin(a),1.38,z+.13*Math.cos(a)],.026,'#ffef9b');
   }
  }
  if(t>=.27&&t<.43){
   const k=clamp((t-.27)/.11),n=8;
   for(let branch=0;branch<3;branch++){
    let prev=[hx,1.04,hz];
    for(let i=1;i<=n;i++){
     const f=i/n*k,side=Math.sin(i*5.1+branch*2+now*.022)*.19*Math.sin(f*Math.PI);
     const next=[hx+dx*f+side,1.04+Math.sin(i*3.7+branch)*.21*Math.sin(f*Math.PI),hz+dz*f-side];
     boltStrip(b,prev,next,branch===0?.047:.025,branch===0?'#fff5b9':'#f3bf50');prev=next;
    }
   }
  }
  if(t>=.38&&t<.55){const k=(t-.38)/.17;particles(b,fx,fz,k,'#fff3a4',18,1.0);ring(b,fx,fz,.32+k*.9,.08,'#ffdb69')}
 }else if(p.burst){
  if(t>.08&&t<.38){
   const travel=clamp((t-.23)/.15),charge=smooth((t-.08)/.15),x=hx+dx*travel,z=hz+dz*travel,y=1.12+Math.sin(travel*Math.PI)*.42;
   const r=.12+.22*charge;
   b.sphere(x,y,z,r,r,r,'#ffecb4',10,14);
   b.sphere(x,y,z,r*.63,r*.63,r*.63,'#fffdf0',8,10);
   ring(b,x,z,r+.10,y,'#f8c76b');
   for(let i=1;i<=5;i++){const q=Math.max(0,travel-i*.07);b.sphere(hx+dx*q,1.12+Math.sin(q*Math.PI)*.42,hz+dz*q,.12*(1-i/7),.10,.10,'#f6d288',5,8)}
  }
  if(t>=.38&&t<.55){const k=(t-.38)/.17;ring(b,fx,fz,.35+k*1.45,.20+k*.26,'#ffe6a5');particles(b,fx,fz,k,'#fff0c0',18,1.1)}
 }else if(p.support&&t<.47){
  const k=t/.47;ring(b,hx,hz,.5+k*.35,.15+k*.65,'#a7e6b1');particles(b,hx,hz,k,'#bcecc4',10,1);
 }
 if(p.counter&&p.leaf&&t>.65&&t<.82){
  const travel=clamp((t-.65)/.14);
  for(let i=0;i<7;i++){
   const k=clamp(travel-i*.045),offset=Math.sin(i*2.399+now*.013)*.32;
   const x=fx-dx*k+offset,z=fz-dz*k-offset,y=1.1+Math.sin(k*Math.PI)*(.3+i*.05),a=now*.017+i*2.399;
   const ux=Math.cos(a)*.19,uz=Math.sin(a)*.19;
   const root=[x-ux,y-.10,z-uz],tip=[x+ux,y+.12,z+uz],l=[x-uz*.65,y+.05,z+ux*.65],r=[x+uz*.65,y-.05,z-ux*.65];
   b.tri(root,l,tip,'#b0e38b');b.tri(root,tip,r,'#5eb96c');
  }
 }
 if(p.counter&&t>=.79&&t<.94){const k=(t-.79)/.15;particles(b,hx,hz,k,p.leaf?'#a6dc81':'#e9d3ac',12,.8);if(!p.leaf)ring(b,hx,hz,.3+k*1.15,.08,'#f1e4bf')}
}
// Separate result clock. Retain both characters; the defeated one slumps
// rather than disappearing. The winner turns toward the camera.
function resultPose(s,now){
 const scene=s?.resultScene;
 if(!scene||now<scene.at)return null;
 const t=clamp((now-scene.at)/scene.duration),win=scene.kind==='win',reduce=!!scene.reduce;
 const turn=smooth(t/.42),bounce=reduce?0:(t<.78?Math.abs(Math.sin(t*Math.PI*3))*.46*(1-t*.6):0);
 return {t,win,turn,bounce,joy:reduce?.45:.48+.42*Math.sin(Math.PI*t),done:t>=1};
}
function endingConfetti(b,x,z,t){
 if(t<.15||t>.83)return;
 const p=(t-.15)/.68;
 for(let i=0;i<16;i++){
  const a=i*2.39996,r=.4+p*(.7+(i%4)*.18),y=1.9+Math.sin(p*Math.PI)*.85-p*.7;
  const xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r,yy=y+(i%3)*.2;
  b.tri([xx-.045,yy,zz],[xx+.075,yy+.12,zz+.045],[xx+.045,yy-.06,zz+.065],['#ffe5a1','#b9e3b5','#f6c7b6'][i%3]);
 }
}
function drawDynamic(b,now,session){
 if(!session?.active){
  const p=combatPose(null,now);
  sparky(b,marker.x-1.88+p.heroX,p.heroY,marker.z+.55,now);
  leafling(b,marker.x+1.85+p.foeX,p.foeY,marker.z+.27,now);
  trainer(b,now);return;
 }
 const p=fightFrame(session,now),ending=resultPose(session,now),[hx,hz]=p.hero,[fx,fz]=p.foe;
 const yaw=Math.atan2(fx-hx,fz-hz);
 const hero=(p.q&&p.t<.94&&p.q.heroId)||session.team[session.activeIndex].id;
 const foeDown=session.result==='win'?smooth((p.t-.38)/.24):0;
 const heroDown=session.result==='lose'?smooth((p.t-.79)/.19):0;
 // During the result shot focus on the winner on victory, the fallen hero on defeat.
 const turn=ending?.turn||0,frontYaw=-.16;
 const facing=yaw+Math.atan2(Math.sin(frontYaw-yaw),Math.cos(frontYaw-yaw))*turn;
 const foeFacing=yaw+Math.PI;
 const heroPose={...p.heroPose,sad:heroDown,joy:ending?.win?ending.joy:0};
 const foePose={...p.foePose,sad:foeDown,joy:ending&&!ending.win?ending.joy:0};
 const heights=[heroDown?0:p.hy+(ending?.win?ending.bounce:0),foeDown?0:p.fy+(ending&&!ending.win?ending.bounce*.7:0)];
 for(const [i,[x,z]] of [[hx,hz],[fx,fz]].entries()){
  const h=heights[i],spread=1+h*.22;
  // Soft contact-shadow approximation, offset away from the warm key light.
  const sx=x+.15+h*.20,sz=z-.12-h*.12;
  const colors=h>.18?['#cdb88f','#c5b18a','#beaa83','#b7a37e']:['#c9b38a','#bca67f','#ad9775','#9e896b'];
  for(let k=0;k<4;k++)b.ellipseDisc(sx,.002+k*.003,sz,(.99-k*.17)*spread,(.67-k*.115)*spread,colors[k],28);
 }
 (hero==='lumino'?cloudling:sparky)(turned(b,hx,hz,facing,1-heroDown*.55),hx,heroDown?0:p.hy+(ending?.win?ending.bounce:0),hz,now,heroPose);
 leafling(turned(b,fx,fz,foeFacing,1-foeDown*.55),fx,foeDown?0:p.fy+(ending&&!ending.win?ending.bounce*.7:0),fz,now,foePose);
 if(ending){if(ending.win&&!session.resultScene.reduce)endingConfetti(b,hx,hz,ending.t);}
 else skillEffects(b,p,now);
}
function camera(session,now=0){
 const {x,z}=marker,p=fightFrame(session,now);
 const wide=typeof window!=='undefined'&&(window.innerWidth||390)>(window.innerHeight||844);
 const home=wide?[-4.3,3.5,8.7]:[-3.0,4.4,11.8];
 const ending=resultPose(session,now);
 if(ending){
  const k=ending.turn,[hx,hz]=spots().hero;
  const targetEye=[hx-.75,ending.win?2.6:2.5,hz+(wide?5.6:7.5)];
  const targetCenter=[hx,wide?.95:.65,hz];
  const mix=(a,b)=>a+(b-a)*k;
  return {eye:[mix(x+home[0],targetEye[0]),mix(home[1],targetEye[1]),mix(z+home[2],targetEye[2])],
   center:[mix(x,targetCenter[0]),mix(wide?.80:-.45,targetCenter[1]),mix(z-.15,targetCenter[2])],fov:mix(wide?46:48,wide?42:44)};
 }
 const attack=p.q&&!p.support?Math.sin(Math.PI*clamp((p.t-.08)/.48)):0;
 const reply=p.counter?Math.sin(Math.PI*clamp((p.t-.60)/.39)):0;
 const weight=Math.max(attack,reply),side=p.quick?1.75:p.thunder?-.5:1.0;
 const ex=home[0]+attack*side-reply*(p.leaf?.7:1.9),ey=home[1]-attack*(p.quick?.85:p.thunder?.18:.45)-reply*.55;
 const ez=home[2]-attack*(p.thunder?.45:wide?1.3:.8)-reply*(wide?1.1:.7);
 const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const jolt=(at,strength)=>{const d=p.t-at;return d>=0&&d<.065?Math.sin(d*130)*Math.exp(-d*46)*strength:0};
 const impact=p.q&&!reduce?((!p.support?jolt(.38,p.quick?.13:.085):0)+(p.counter?jolt(.79,p.leaf?.06:.12):0)):0;
 return {eye:[x+ex+impact,ey+impact*.35,z+ez],center:[x+attack*(p.quick?.85:p.thunder?.10:.45)-reply*.45+impact*.4,wide?.80:-.45,z-.15],
 fov:(wide?46:48)-weight*(p.quick?2:p.thunder?1:4)};
}
window.KomorebiBattle={marker,obstacles,moves,create:define,move,switchFriend,item,flee,drawStatic,drawBattleScene,drawDynamic,camera,damage,fightFrame,resultPose};
})();