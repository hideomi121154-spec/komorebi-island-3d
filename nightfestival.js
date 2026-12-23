/* Komorebi Island — procedural night festival effects.
 * Draws BEHIND opaque 3D geometry, not on top of buildings or HUD.
 * WebGL1 point sprites + Canvas2D fallback. No textures, external assets, or save changes.
 */
(() => {
'use strict';
const TWO_PI=Math.PI*2;
const CYCLE=2850;
const ROCKET_MS=850;
const BURST_MS=1850;
const palette=[
 [1.00,.68,.24], [1.00,.40,.65], [.41,.80,1.00],
 [.59,1.00,.74], [.78,.58,1.00], [1.00,.84,.54]
];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function random(seed){
 let n=(Math.imul(seed|0,1664525)+1013904223)|0;
 n^=n>>>16;n=Math.imul(n,2246822507);n^=n>>>13;
 return (n>>>0)/4294967296;
}
const stars=Array.from({length:112},(_,i)=>({
 x:.028+random(i*101+3)*.944,
 y:.035+random(i*181+7)*.53,
 radius:.65+random(i*73+11)*1.55,
 phase:random(i*59+9)*TWO_PI,
 tint:i%11===0?[1,.84,.56]:i%7===0?[.67,.81,1]:[.92,.96,1]
}));
function fireworkAt(index){
 const variety=((index%palette.length)+palette.length)%palette.length;
 return {x:.15+.69*random(index*71+19),y:.20+.25*random(index*131+31),
  spread:.068+.049*random(index*191+41),color:palette[variety],kind:index%3};
}
function eventsAt(ms){
 const slot=Math.floor(Math.max(0,ms)/CYCLE);
 const events=[];
 for(let i=Math.max(0,slot-1);i<=slot;i++){
  const age=ms-i*CYCLE;
  if(age>=0&&age<=ROCKET_MS+BURST_MS)events.push({index:i,age,...fireworkAt(i)});
 }
 return events;
}
function makeParticles(ms,intensity,reducedMotion=false,starsOnly=false){
 if(intensity<=.005)return new Float32Array(0);
 const result=[];
 function point(x,y,size,color,alpha){
  if(x<-.03||x>1.03||y<-.03||y>1.03||alpha<.015)return;
  result.push(x,y,size,color[0],color[1],color[2],clamp(alpha));
 }
 for(const star of stars){
  const flicker=reducedMotion?.85:(.73+.27*Math.sin(ms*.0015+star.phase*2));
  point(star.x,star.y,star.radius,star.tint,intensity*flicker*.82);
 }
 if(reducedMotion||starsOnly)return new Float32Array(result);
 for(const e of eventsAt(ms)){
  if(e.age<ROCKET_MS){
   const t=clamp(e.age/ROCKET_MS);
   const tipY=.77+((e.y-.77)*t*t*(3-2*t));
   for(let j=0;j<10;j++){
    const trail=j/10;
    point(e.x+Math.sin(e.index*13+j)*.0014,tipY+trail*.075,
     1.2+2.0*(1-trail),e.color,(.92-trail*.82)*intensity);
   }
   point(e.x,tipY,5.7,[1,1,.84],intensity);
  } else {
   const age=e.age-ROCKET_MS;
   const t=clamp(age/BURST_MS);
   const expansion=Math.pow(t,.62)*e.spread;
   const fall=.036*t*t;
   const fade=Math.pow(1-t,1.16)*intensity;
   if(t<.12)point(e.x,e.y,12,[1,1,.86],fade*(1-t/.12));
   for(let spoke=0;spoke<62;spoke++){
    const angle=TWO_PI*spoke/62+(e.kind===1?.085*spoke:0);
    const length=.65+random(e.index*227+spoke*79)*.63;
    const bend=e.kind===2?.32*Math.sin(angle*3):0;
    for(let trail=0;trail<3;trail++){
     const f=1-trail*.14;
     const radius=expansion*length*f;
     const x=e.x+Math.cos(angle+bend*t)*radius;
     const y=e.y+Math.sin(angle+bend*t)*radius+fall*(.55+random(spoke+e.index*27));
     const spark=trail===0?[1,1,.88]:e.color;
     point(x,y,trail===0?2.9:1.75,spark,fade*(1-trail*.22));
    }
   }
  }
 }
 return new Float32Array(result);
}
function createShader(gl,type,src){
 const shader=gl.createShader(type);
 gl.shaderSource(shader,src);gl.compileShader(shader);
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
  const message=gl.getShaderInfoLog(shader);
  gl.deleteShader(shader);throw new Error('Festival shader: '+message);
 }
 return shader;
}
function createRenderer(gl){
 const vertex="attribute vec3 aParticle;attribute vec4 aTint;uniform float uScale;varying vec4 vTint;void main(){vec2 xy=aParticle.xy*vec2(2.0,-2.0)+vec2(-1.0,1.0);gl_Position=vec4(xy,.999,1.0);gl_PointSize=clamp(aParticle.z*uScale,1.0,28.0);vTint=aTint;}";
 const fragment="precision mediump float;varying vec4 vTint;void main(){float d=length(gl_PointCoord-vec2(.5))*2.0;float halo=1.0-smoothstep(.06,1.0,d);float core=1.0-smoothstep(.0,.33,d);gl_FragColor=vec4(vTint.rgb,vTint.a*(halo*.66+core*.34));}";
 const program=gl.createProgram();
 const vs=createShader(gl,gl.VERTEX_SHADER,vertex),fs=createShader(gl,gl.FRAGMENT_SHADER,fragment);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Festival linking: '+gl.getProgramInfoLog(program));
 const buffer=gl.createBuffer();
 const aParticle=gl.getAttribLocation(program,'aParticle'),aTint=gl.getAttribLocation(program,'aTint');
 const uScale=gl.getUniformLocation(program,'uScale');
 return {
  draw(ms,intensity,pixelRatio,reducedMotion=false){
   if(intensity<=.005)return;
   const points=makeParticles(ms,intensity,reducedMotion,true);
   if(!points.length)return;
   gl.useProgram(program);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,points,gl.DYNAMIC_DRAW);
   gl.enableVertexAttribArray(aParticle);
   gl.vertexAttribPointer(aParticle,3,gl.FLOAT,false,28,0);
   gl.enableVertexAttribArray(aTint);
   gl.vertexAttribPointer(aTint,4,gl.FLOAT,false,28,12);
   gl.uniform1f(uScale,Math.max(1,pixelRatio||1));
   // Draw sky first, with depth writing disabled; the actual island covers it.
   gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
   gl.drawArrays(gl.POINTS,0,points.length/7);
   gl.disable(gl.BLEND);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
   gl.disableVertexAttribArray(aParticle);gl.disableVertexAttribArray(aTint);
  },
  destroy(){gl.deleteBuffer(buffer);gl.deleteProgram(program);}
 };
}

/* Main festival: orchestrated like a real fireworks show, not one ring of dots.
 * All coordinates are REAL world coordinates. The same animation can be watched
 * from the shore, by looking up, or from the overhead camera. Deterministic
 * seeded explosions avoid network textures and heavy audio/video downloads.
 */
// Times mark ignition. Each comet leaves the water 850 ms earlier.
// The timeline is shared by the sky, shoreline reflections and sound.
const SHOW_CYCLE=60000;
const showPalette={
 gold:[1,.69,.26],red:[1,.17,.15],pink:[1,.32,.53],green:[.21,1,.66],
 aqua:[.16,.79,1],violet:[.62,.34,1],willow:[1,.67,.21]
};
const showPattern=[];
function shell(at,x,y,r,kind,life=3450,z=0,level=0){
 showPattern.push({at,x,y,z,r,kind,life,level,color:showPalette[kind],
  rays:kind==='willow'?290:Math.round(44+18*r)});
}
shell(1100,0,24,9,'gold',4900);
shell(5800,-5,17,5,'red');
shell(6950,5,19,5,'aqua');
shell(8500,0,26,7,'pink',3800,-3);
const colors=['red','violet','aqua','pink','green','gold'];
for(let i=0;i<12;i++){
 const side=i%2?1:-1;
 shell(10400+1180*i,side*(3+i%5),15+(i*7)%13,4+i%3,colors[i%6],3400,-i%4);
 if(i%3===1)shell(10700+1180*i,-side*7,13,3,'gold',2900,2,1);
}
// Mirrored pairs sweep towards the centre above the fan batteries.
for(let i=0;i<5;i++){
 for(const sign of [-1,1])shell(25300+i*2900+sign*135,sign*(8-i),14+i*2,4+i*.35,
  colors[(i+(sign+1))%6],3100,-i);
 shell(26500+i*2900,0,25+i%2*3,6.5,i%2?'violet':'gold',3550,-4);
}
for(let i=0;i<6;i++){
 const at=40100+i*1590;
 shell(at,0,25+i%3*2,7,colors[(i+2)%6],3200,-4);
 for(const s of [-1,1]){
  shell(at+300+s*155,s*(5+i%3),14+i%3*2,4.2,colors[(i+3+s)%6],2600,1);
  shell(at+760,s*10,11,2.6,'gold',2400,0,2);
 }
}
// Breath, then the descending gold crown. Leave the sea quiet at the loop seam.
shell(51500,0,29,12.9,'willow',7050,-2);
shell(52750,-6.9,13.3,4.8,'pink',3770,1);
shell(53100,6.9,13.6,4.6,'aqua',3700,1);
for(const s of [-1,1])shell(53700,9*s,8,2.3,'gold',2600,2,1);
showPattern.sort((a,b)=>a.at-b.at);
function spectacleEventsAt(ms,level=0){
 const t=Math.max(0,ms),cycle=Math.floor(t/SHOW_CYCLE),phase=t%SHOW_CYCLE;
 const events=[];
 for(let index=0;index<showPattern.length;index++){
  const spec=showPattern[index],age=phase-spec.at;
  if(spec.level<=level&&age>=-ROCKET_MS&&age<spec.life)events.push({spec,age,index,cycle});
 }
 return events;
}
function burstLighting(ms,intensity,level=0){
 let brightness=0,tint=[1,.8,.5];
 const reflections=new Float32Array(12);
 if(intensity>.02)for(const {spec,age} of spectacleEventsAt(ms,level)){
  if(age<0)continue;
  const pulse=(.66*Math.exp(-age/275)+.34*(1-age/spec.life))*(spec.kind==='willow'?1.24:1);
  if(pulse>brightness){brightness=pulse;tint=spec.color;}
  const i=spec.x< -2?0:spec.x>2?8:4;
  const power=intensity*(1-age/spec.life)*(spec.kind==='willow'?1.18:.82);
  if(power>Math.max(reflections[i],reflections[i+1],reflections[i+2])){
   for(let c=0;c<3;c++)reflections[i+c]=spec.color[c]*power;
   reflections[i+3]=spec.x;
  }
 }
 return {strength:Math.min(.20,brightness*.18*intensity),color:tint,reflections};
}
const fans=[25000,28000,31000,34000,37000,40400,43600,46800,53100,54300];
// One fixed pair of staging buffers per WebGL context. Tests and Canvas2D
// can still request an independent snapshot without sharing mutable storage.
const pointBudget=15500;
function worldParticles(ms,intensity,origin=[11,-54],reducedMotion=false,detail=1,lineSegments=null,level=0,storage=null){
 if(intensity<=.005||reducedMotion)return new Float32Array(0);
 const active=spectacleEventsAt(ms,level);
 const density=clamp(detail,.45,1),phase=Math.max(0,ms)%SHOW_CYCLE;
 const maxPoints=Math.ceil(pointBudget*density),white=[1,1,.87],gold=showPalette.gold;
 if(!active.length&&!fans.some(at=>phase>=at&&phase<=at+2100))return new Float32Array(0);
 const output=storage||new Float32Array(maxPoints*8);
 let cursor=0;
 function add(x,y,z,size,col,alpha){
  if(alpha<.012||cursor>=maxPoints*8)return;
  output[cursor++]=x;output[cursor++]=y;output[cursor++]=z;output[cursor++]=size;
  output[cursor++]=col[0];output[cursor++]=col[1];output[cursor++]=col[2];output[cursor++]=clamp(alpha);
 }
 // Stagger the fan comets. Their tails follow older positions on each arc.
 for(const at of fans){
  const age=phase-at;
  if(age<0||age>2100)continue;
  const count=5+level;
  for(let j=-count;j<=count;j++){
   const a=j/count*1.07,head=(age-26*Math.abs(j))/1350;
   for(let k=0;k<35*density;k++){
    const f=k/(35*density),u=head-f*.76;
    if(u<0||u>1)continue;
    const x=origin[0]+Math.sin(a)*10*u+.15*j;
    const y=.16+Math.cos(a)*12*u-4.8*u*u;
    const alpha=(1-f*.7)*(1-u*u)*intensity;
    add(x,y,origin[1]+2,k?6:13,k?gold:white,alpha);
    if(k&&lineSegments&&lineSegments.length<maxPoints*16){
     const v=u+.76/(35*density);
     lineSegments.push(x,y,origin[1]+2,1,...gold,alpha,
      origin[0]+Math.sin(a)*10*v+.15*j,.16+Math.cos(a)*12*v-4.8*v*v,origin[1]+2,1,...gold,alpha);
    }
   }
  }
 }
 for(const {spec,age,index} of active){
  const cx=origin[0]+spec.x,cz=origin[1]+spec.z,seed=index+12;
  if(age<0){
   const t=clamp(1+age/ROCKET_MS);
   for(let i=0;i<34;i++){
    const f=i/34,u=t-f*.36;
    if(u<0)break;
    add(cx+.08*Math.sin(seed+i*1.5+t*3),.1+(spec.y-.1)*u*(1.6-.6*u),cz,
     i===0?13:4.6,i%4===0?white:gold,(1-f)*intensity);
   }
   continue;
  }
  const t=age/spec.life,willow=spec.kind==='willow',warm=willow||spec.kind==='gold';
  const fade=Math.pow(1-t,willow?.55:.81)*intensity;
  const rays=Math.floor(spec.rays*density),trails=willow?27:warm?14:10;
  if(t<.17)add(cx,spec.y,cz,32,white,fade*(1-t/.17));
  if(willow&&t<.55)add(cx,spec.y,cz,31,gold,fade*(1-t/.55));
  // A slowing shell under gravity. Sample past positions, not straight spokes
  // translated downward, so the crown bends and trails behind the falling tips.
  const path=[];
  for(let k=0;k<trails;k++){
   const f=k/(trails-1),u=t-f*Math.min(t*.99,willow?.44:.24);
   path.push({f,reach:spec.r*(1-Math.exp(-(willow?5.6:4.1)*u)),drop:(willow?18:5)*u*u});
  }
  for(let j=0;j<rays&&cursor<maxPoints*8;j++){
   const lat=1-2*(j+.5)/rays,ring=Math.sqrt(1-lat*lat);
   const angle=j*2.3999632297+random(seed*113+j*17)*.16;
   const v=.79+.27*random(seed*381+j*67);
   const dx=Math.cos(angle)*ring*v,dz=Math.sin(angle)*ring*v*.86,dy=lat*v;
   const flicker=.72+.28*Math.sin(age*.015+j*3.41),drag=.85+.35*random(j*13+seed);
   let px,py,pz;
   for(let k=0;k<trails;k++){
    const {f,reach,drop}=path[k];
    const x=cx+dx*reach+drop*.05,y=spec.y+dy*reach-drop*drag,z=cz+dz*reach;
    const alpha=fade*(1-f*.95)*(k?1:flicker)*clamp(y/2);
    if(y>.1)add(x,y,z,k?(willow?5.7:5.2):9,k===0?white:spec.color,alpha);
    if(lineSegments&&k&&y>.1&&py>.1&&alpha>.025&&lineSegments.length<maxPoints*16){
     const [r,g,b]=spec.color,a=clamp(alpha*(willow?1.5:1));
     lineSegments.push(px,py,pz,1,r,g,b,a,x,y,z,1,r,g,b,a);
    }
    px=x;py=y;pz=z;
    if(willow&&k%4===1){
     const yy=y-random(seed+j*113+k)*t*2.8;
     if(yy>.1)add(x+.09*Math.sin(j+k),yy,z,4.4,gold,fade*flicker);
    }
   }
  }
 }
 return output.subarray(0,cursor);
}
/* Procedurally generated transparent glow sprites.
 * Standard VFX technique: animated camera-facing quads are positioned in the
 * same 3D world as the glowing streaks, so they also work from overhead.
 * No external textures, copyright assets, images or network calls required.
 */
function createBurstBillboards(gl){
 if(typeof document==='undefined'||!document.createElement)return null;
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const c=canvas.getContext('2d',{willReadFrequently:true});
 if(!c)return null;
 const schemes={
  gold:{base:'255,181,52',hot:'255,243,184',rays:270},
  red:{base:'255,56,86',hot:'255,225,234',rays:210},
  pink:{base:'255,69,176',hot:'255,222,245',rays:160},
  aqua:{base:'36,194,255',hot:'204,246,255',rays:165},
  violet:{base:'164,80,255',hot:'240,220,255',rays:160},
  green:{base:'72,255,146',hot:'223,255,232',rays:160}
 };
 const textures={};
 const textureProgram=gl.createProgram();
 const vs=createShader(gl,gl.VERTEX_SHADER,"attribute vec3 aPos;attribute vec2 aUv;uniform mat4 uView;uniform mat4 uProj;varying vec2 vUv;void main(){vUv=aUv;gl_Position=uProj*uView*vec4(aPos,1.0);}");
 const fs=createShader(gl,gl.FRAGMENT_SHADER,"precision mediump float;varying vec2 vUv;uniform sampler2D uTexture;uniform float uOpacity;void main(){vec4 color=texture2D(uTexture,vUv);gl_FragColor=vec4(color.rgb,color.a*uOpacity);}");
 gl.attachShader(textureProgram,vs);gl.attachShader(textureProgram,fs);gl.linkProgram(textureProgram);
 gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(textureProgram,gl.LINK_STATUS))throw Error('Firework glow texture shader: '+gl.getProgramInfoLog(textureProgram));
 const vertexBuffer=gl.createBuffer();
 const pos=gl.getAttribLocation(textureProgram,'aPos'),uv=gl.getAttribLocation(textureProgram,'aUv');
 const viewLoc=gl.getUniformLocation(textureProgram,'uView'),projLoc=gl.getUniformLocation(textureProgram,'uProj');
 const textureLoc=gl.getUniformLocation(textureProgram,'uTexture'),opacityLoc=gl.getUniformLocation(textureProgram,'uOpacity');
 for(const kind of [...Object.keys(schemes),'smoke']){
  if(kind==='smoke'){
   c.clearRect(0,0,512,512);
   for(let j=0;j<75;j++){
    const a=j*2.4,r=random(j*9)*145,x=256+r*Math.cos(a),y=256+r*Math.sin(a);
    const cloud=c.createRadialGradient(x,y,0,x,y,42+random(j)*60);
    cloud.addColorStop(0,'rgba(164,159,174,.14)');
    cloud.addColorStop(1,'rgba(100,97,119,0)');
    c.fillStyle=cloud;c.fillRect(x-104,y-104,208,208);
   }
  }else{
  const scheme=schemes[kind];
  c.clearRect(0,0,512,512);
  c.save();c.translate(256,256);c.globalCompositeOperation='lighter';c.lineCap='round';
  const seed=kind==='gold'?113:kind==='red'?379:kind==='pink'?719:991;
  // Curved luminous filaments, variable thickness, colored cores and glitter.
  for(let j=0;j<scheme.rays;j++){
   const angle=TWO_PI*(j+random(seed+j*31)*.45)/scheme.rays;
   const reach=170+49*random(seed*7+j*53);
   const start=9+random(seed*11+j*23)*35;
   const droop=kind==='gold'?(random(seed*41+j*19)*17+4):random(seed*41+j*19)*5;
   const x0=Math.cos(angle)*start,y0=Math.sin(angle)*start;
   const x1=Math.cos(angle)*reach,y1=Math.sin(angle)*reach+droop;
   const sx=Math.cos(angle)*reach*.55,sy=Math.sin(angle)*reach*.55+droop*.2;
   const gradient=c.createLinearGradient(x0,y0,x1,y1);
   gradient.addColorStop(0,'rgba('+scheme.hot+',.05)');
   gradient.addColorStop(.25,'rgba('+scheme.base+',.63)');
   gradient.addColorStop(.67,'rgba('+scheme.base+',.91)');
   gradient.addColorStop(1,'rgba('+scheme.hot+',.10)');
   c.strokeStyle=gradient;
   c.lineWidth=(kind==='gold'?.7:1.05)+random(seed*17+j*29)*1.0;
   c.beginPath();c.moveTo(x0,y0);
   c.quadraticCurveTo(sx,sy,x1,y1);c.stroke();
   if(j%2===0){
    c.fillStyle='rgba('+scheme.hot+',.85)';
    const rad=.9+1.2*random(seed*3+j*71);
    c.beginPath();c.arc(x1,y1,rad,0,TWO_PI);c.fill();
   }
  }
  // Bright white-hot central ignition, smoothly dissipating into colored light.
  const glow=c.createRadialGradient(0,0,0,0,0,43);
  glow.addColorStop(0,'rgba(255,255,247,.95)');
  glow.addColorStop(.16,'rgba('+scheme.hot+',.70)');
  glow.addColorStop(.42,'rgba('+scheme.base+',.26)');
  glow.addColorStop(1,'rgba('+scheme.base+',0)');
  c.shadowBlur=0;c.fillStyle=glow;c.fillRect(-45,-45,90,90);
  // Fine random residual sparkles build a textured photographic glow.
  for(let j=0;j<150;j++){
   const a=random(seed*97+j*19)*TWO_PI,rad=45+176*random(seed*131+j*43);
   const x=Math.cos(a)*rad,y=Math.sin(a)*rad;
   c.fillStyle='rgba('+scheme.hot+','+(.15+random(seed*17+j*7)*.55)+')';
   c.beginPath();c.arc(x,y,.36+random(j*67)*.68,0,TWO_PI);c.fill();
  }
  c.restore();
  const bloom=c.createRadialGradient(256,256,0,256,256,250);
  bloom.addColorStop(0,'rgba('+scheme.hot+',.96)');
  bloom.addColorStop(.14,'rgba('+scheme.base+',.42)');
  bloom.addColorStop(.70,'rgba('+scheme.base+',.13)');
  bloom.addColorStop(1,'rgba('+scheme.base+',0)');
  c.save();c.globalCompositeOperation='lighter';c.fillStyle=bloom;c.fillRect(0,0,512,512);c.restore();
  // One soft bloom per completed burst instead of a blur for every spark.
  // Drawing the canvas into itself samples a snapshot before the draw.
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.48;
  c.shadowColor='rgb('+schemes[kind].base+')';
  c.shadowBlur=7;
  c.drawImage(canvas,0,0);c.restore();
  }
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  textures[kind]=texture;
 }
 gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
 gl.bindTexture(gl.TEXTURE_2D,null);
 return {
  draw(ms,intensity,origin,view,proj,level){
   if(intensity<=.005)return;
   const cameraRight=[view[0],view[4],view[8]],cameraUp=[view[1],view[5],view[9]];
   gl.useProgram(textureProgram);
   gl.uniformMatrix4fv(viewLoc,false,view);
   gl.uniformMatrix4fv(projLoc,false,proj);
   gl.activeTexture(gl.TEXTURE0);gl.uniform1i(textureLoc,0);
   gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(uv);
   gl.enable(gl.DEPTH_TEST);gl.depthMask(false);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
   for(const {spec,age} of spectacleEventsAt(ms,level)){
    if(age<0||age>spec.life)continue;
    const t=clamp(age/spec.life);
    const willow=spec.kind==='willow';
    const grow=1-Math.exp(-(willow?5.6:4.1)*t);
    for(const smoke of [true,false]){
    const opacity=intensity*(smoke?.42*Math.sin(Math.PI*t):willow?.59*Math.max(0,1-t*1.65):.66*(1-t)**1.4);
    if(opacity<.025)continue;
    const radius=spec.r*(smoke?.5+t:1.15*grow);
    const center=[origin[0]+spec.x+(smoke?t*4:0),spec.y+(smoke?t*1.8:-2*t*t),origin[1]+spec.z];
    const vertices=[];
    for(const [ix,iy,u,v] of [[-1,-1,0,0],[1,-1,1,0],[-1,1,0,1],[1,1,1,1]]){
     vertices.push(center[0]+radius*(cameraRight[0]*ix+cameraUp[0]*iy),
      center[1]+radius*(cameraRight[1]*ix+cameraUp[1]*iy),
      center[2]+radius*(cameraRight[2]*ix+cameraUp[2]*iy),u,v);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,vertexBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(pos,3,gl.FLOAT,false,20,0);
    gl.vertexAttribPointer(uv,2,gl.FLOAT,false,20,12);
    gl.bindTexture(gl.TEXTURE_2D,textures[smoke?'smoke':willow?'gold':spec.kind]);
    gl.uniform1f(opacityLoc,opacity);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
   }
   gl.disable(gl.BLEND);gl.depthMask(true);
   gl.disableVertexAttribArray(pos);gl.disableVertexAttribArray(uv);
   gl.bindTexture(gl.TEXTURE_2D,null);
  },
  destroy(){
   for(const t of Object.values(textures))gl.deleteTexture(t);
   gl.deleteBuffer(vertexBuffer);gl.deleteProgram(textureProgram);
  }
 };
}
function createWorldRenderer(gl){
 const vertex="attribute vec4 aWorld;attribute vec4 aTint;uniform mat4 uView;uniform mat4 uProj;uniform float uScale;varying vec4 vTint;void main(){vec4 p=uView*vec4(aWorld.xyz,1.0);gl_Position=uProj*p;float d=max(8.0,-p.z);gl_PointSize=clamp(aWorld.w*uScale*min(2.0,28.0/d),1.5,42.0);vTint=aTint;}";
 const fragment="precision mediump float;varying vec4 vTint;uniform float uLine;void main(){if(uLine>.5){gl_FragColor=vec4(vTint.rgb*1.15,vTint.a);return;}float r=length(gl_PointCoord-vec2(.5))*2.0;float halo=pow(max(0.0,1.0-r),3.2);float core=1.0-smoothstep(.025,.35,r);float glint=1.0-smoothstep(.0,.11,r);float a=(.42*halo+.68*core+.34*glint)*vTint.a;gl_FragColor=vec4(vTint.rgb*(.82+.38*glint),a);}";
 const program=gl.createProgram();
 const vs=createShader(gl,gl.VERTEX_SHADER,vertex),fs=createShader(gl,gl.FRAGMENT_SHADER,fragment);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Festival spectacle link: '+gl.getProgramInfoLog(program));
 const buffer=gl.createBuffer(),lineBuffer=gl.createBuffer(),aWorld=gl.getAttribLocation(program,'aWorld'),aTint=gl.getAttribLocation(program,'aTint');
 const uView=gl.getUniformLocation(program,'uView'),uProj=gl.getUniformLocation(program,'uProj'),uScale=gl.getUniformLocation(program,'uScale'),uLine=gl.getUniformLocation(program,'uLine');
 const pointData=new Float32Array(pointBudget*8),lineData=new Float32Array(pointBudget*16);
 const lineSegments={
  length:0,
  push(x,y,z,w,r,g,b,a,x2,y2,z2,w2,r2,g2,b2,a2){
   let i=this.length;
   lineData[i++]=x;lineData[i++]=y;lineData[i++]=z;lineData[i++]=w;
   lineData[i++]=r;lineData[i++]=g;lineData[i++]=b;lineData[i++]=a;
   lineData[i++]=x2;lineData[i++]=y2;lineData[i++]=z2;lineData[i++]=w2;
   lineData[i++]=r2;lineData[i++]=g2;lineData[i++]=b2;lineData[i++]=a2;
   this.length=i;
  }
 };
 let billboards=null;
 try{billboards=createBurstBillboards(gl)}catch(error){console.warn('Procedural firework glows disabled:',error)}
 return {
  draw(ms,intensity,origin,view,proj,pixelRatio,reducedMotion=false,level=0){
   const detail=(pixelRatio||1)<1.35?.68:1;
   lineSegments.length=0;
   const points=worldParticles(ms,intensity,origin,reducedMotion,detail,lineSegments,level,pointData);
   if(!points.length)return;
   billboards?.draw(ms,intensity,origin,view,proj,level);
   gl.useProgram(program);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.uniformMatrix4fv(uView,false,view);gl.uniformMatrix4fv(uProj,false,proj);
   gl.uniform1f(uScale,Math.max(1,pixelRatio||1));
   gl.enable(gl.DEPTH_TEST);gl.depthMask(false);
   gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
   gl.enableVertexAttribArray(aWorld);
   gl.enableVertexAttribArray(aTint);
   if(lineSegments.length){
    gl.bindBuffer(gl.ARRAY_BUFFER,lineBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,lineData.subarray(0,lineSegments.length),gl.DYNAMIC_DRAW);
    gl.vertexAttribPointer(aWorld,4,gl.FLOAT,false,32,0);
    gl.vertexAttribPointer(aTint,4,gl.FLOAT,false,32,16);
    gl.uniform1f(uLine,1);
    gl.drawArrays(gl.LINES,0,lineSegments.length/8);
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.bufferData(gl.ARRAY_BUFFER,points,gl.DYNAMIC_DRAW);
   gl.vertexAttribPointer(aWorld,4,gl.FLOAT,false,32,0);
   gl.vertexAttribPointer(aTint,4,gl.FLOAT,false,32,16);
   gl.uniform1f(uLine,0);
   gl.drawArrays(gl.POINTS,0,points.length/8);
   gl.disable(gl.BLEND);gl.depthMask(true);
   gl.disableVertexAttribArray(aWorld);gl.disableVertexAttribArray(aTint);
  },
  destroy(){billboards?.destroy();gl.deleteBuffer(buffer);gl.deleteBuffer(lineBuffer);gl.deleteProgram(program)}
 };
}
function drawCanvas(ctx,width,height,ms,intensity,reducedMotion=false,level=0,project=null,origin=[0,0]){
 if(intensity<=.005)return;
 const starsOnly=makeParticles(ms,intensity,reducedMotion,true);
 const fireworks=worldParticles(ms,intensity,origin,reducedMotion,.55,null,level);
 ctx.save();ctx.globalCompositeOperation='lighter';
 function paint(x,y,r,col,alpha){
  if(x<-20||y<-20||x>width+20||y>height+20)return;
  ctx.globalAlpha=clamp(alpha);
  ctx.fillStyle='rgb('+Math.round(col[0]*255)+','+Math.round(col[1]*255)+','+Math.round(col[2]*255)+')';
  ctx.beginPath();ctx.arc(x,y,Math.max(.45,r),0,TWO_PI);ctx.fill();
 }
 for(let i=0;i<starsOnly.length;i+=7)
  paint(starsOnly[i]*width,starsOnly[i+1]*height,starsOnly[i+2]*.5,
   [starsOnly[i+3],starsOnly[i+4],starsOnly[i+5]],starsOnly[i+6]);
 for(let i=0;i<fireworks.length;i+=8){
  const x=fireworks[i],y=fireworks[i+1],z=fireworks[i+2];
  const p=project?project(x,y,z):{x:(.50+x*.024)*width,y:(.78-y*.016)*height};
  if(p)paint(p.x,p.y,fireworks[i+3]*.26,[fireworks[i+4],fireworks[i+5],fireworks[i+6]],fireworks[i+7]*.75);
 }
 ctx.restore();
}
window.KomorebiNightFestival={CYCLE,ROCKET_MS,BURST_MS,stars,eventsAt,fireworkAt,makeParticles,burstLighting,createRenderer,drawCanvas,worldParticles,createWorldRenderer,SHOW_CYCLE,showPattern,spectacleEventsAt};
})();