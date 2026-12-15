/* Lightweight, depth-tested island illumination. No post-process framebuffer required. */
(()=>{
'use strict';
const homeLamps=[[-1.35,-4.4],[1.38,3.35],[-4.5,1.8],[-9.0,1.8],[4.35,2.15],[10.6,2.45],[-12.3,-3.35],[14.1,-1.45],[.8,-9.2],[6.8,-10.35]];
const cityLamps=[[46.4,-.3],[50,-.5],[56.2,1.6],[60.3,-3.7]];
const strength=shade=>{let t=Math.max(0,Math.min(1,(shade-.30)/.45));return t*t*(3-2*t)};
function drawFixtures(b){
 const ranges=[];
 for(const [x,z] of homeLamps){
  const first=(b.vertices?.length||0)/9;
  b.cylinder(x,1.06,z,.074,2.12,8,'#65857d');
  b.cylinder(x,.12,z,.14,.24,8,'#aab5a2');
  b.cylinder(x,2.11,z,.16,.094,8,'#596c66');
  b.sphere(x,2.27,z,.15,.20,.15,'#ffeac1',8,12);
  b.cylinder(x,2.49,z,.17,.11,8,'#607870',.075);
  ranges.push({first,count:(b.vertices?.length||0)/9-first,x,y:1.3,z,radius:1.34,lamp:ranges.length});
 }
 return ranges;
}
function drawEmissive(b){
 const bulbs=[];
 for(const [x,z] of homeLamps){
  const first=(b.vertices?.length||0)/9;
  b.sphere(x,2.27,z,.157,.205,.157,'#fff1ba',8,12);
  bulbs.push({first,count:(b.vertices?.length||0)/9-first});
 }
 // Extra illuminated panes align with current facade meshes; some rooms remain dark.
 for(let f=0;f<10;f++)for(let j=0;j<5;j++){if((f*3+j)%4===0)continue;
  b.box(65.1-2.14+j*1.07+.32,2.46+f*1.29,-9.8+2.494,.53,.70,.024,(f+j)%3===0?'#b9e7ff':'#ffe2ad');
 }
 for(let f=0;f<6;f++)for(let j=0;j<4;j++){if((f+j*3)%3===0)continue;
  b.box(42.3-2.25+j*1.5,1.32+f*1.74,-10.8+2.465,.72,.80,.024,'#ffdfa3');
 }
 for(let f=0;f<3;f++)for(let j=0;j<5;j++){if((f+j)%3===0)continue;
  b.box(58.5-2.64+j*1.32,1.31+f*2.1,-15.5+2.625,.89,1.30,.024,'#c3e8f8');
 }
 return bulbs;
}
// The housing, lit bulb and additive light use the same visibility decision.
function drawVisible(gl,total,ranges,hidden){
 eachVisible(total,ranges,hidden,(first,count)=>gl.drawArrays(gl.TRIANGLES,first,count));
}
function eachVisible(total,ranges,hidden,draw){
 let start=0;
 if(hidden)for(let i=0;i<ranges.length;i++){
  if(!hidden[i])continue;
  const {first,count}=ranges[i];
  if(first>start)draw(start,first-start);
  start=first+count;
 }
 if(start<total)draw(start,total-start);
}

function sources(A,B){
 const out=[],warm=[1,.70,.30],cool=[.40,.76,1];
 const add=(kind,x,y,z,rx,rz,color,alpha,group)=>out.push({kind,x,y,z,rx,rz,color,alpha,group});
 for(const [i,[x,z]] of homeLamps.entries()){
  add(0,x,2.27,z,1.01,1.01,warm,.72,i);add(1,x,.085,z,2.42,2.42,warm,.49,i);
 }
 for(const [x,z] of cityLamps){add(0,x,2.49,z,.77,.77,warm,.58);add(1,x,.085,z,2.15,2.15,warm,.34);}
 for(const x of [-6,6]){
  const group=homeLamps.length+(x>0?1:0);
  const w=x===6?4.4:3.7,d=x===6?3.45:3.4;
  for(const off of [-w*.33,w*.33])add(0,x+off,1.2,-5+d/2+.26,.83,.83,warm,.42,group);
  add(1,x,.085,-5+d/2+.70,2.15,1.9,warm,.36,group);
 }
 add(0,52.3,4.10,-4.7+2.76,1.55,.52,warm,.32);
 add(1,52.3,.09,-1.98,2.15,1.25,warm,.22);
 add(0,59,1.02,-.8+1.53,1.1,.77,warm,.26);
 add(1,59,.09,1.25,1.6,1.35,warm,.21);
 for(let f=2;f<10;f+=3)add(0,65.9,2.46+f*1.29,-7.25,.88,.66,cool,.16);
 if(A&&B)for(let i=1;i<16;i++){
  const t=i/16,x=A.x+(B.x-A.x)*t,z=A.z+(B.z-A.z)*t;
  add(0,x,2.05,z,.40,.40,warm,.36);
  if(i>=4&&i<=11)add(2,x,-.54,z+1.0,.59,2.3,warm,.33);
 }
 return out;
}
function mesh(list){
 const vertices=[],corners=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
 for(const s of list)for(const [cx,cy] of corners)vertices.push(s.x,s.y,s.z,cx,cy,s.rx,s.rz,...s.color,s.alpha,s.kind);
 return new Float32Array(vertices);
}
const vertexShader=`attribute vec3 aCenter;attribute vec4 aCorner;attribute vec4 aColor;attribute float aKind;
uniform mat4 uView;uniform mat4 uProjection;
varying mediump vec2 vUv;varying mediump vec4 vColor;varying mediump float vKind;
void main(){
 vec4 p;
 if(aKind<0.5){p=uView*vec4(aCenter,1.0);p.xy+=aCorner.xy*aCorner.zw;p.z+=0.23;}
 else p=uView*vec4(aCenter+vec3(aCorner.x*aCorner.z,0.0,aCorner.y*aCorner.w),1.0);
 gl_Position=uProjection*p;vUv=aCorner.xy;vColor=aColor;vKind=aKind;
}`;
const fragmentShader=`precision mediump float;
varying mediump vec2 vUv;varying mediump vec4 vColor;varying mediump float vKind;
uniform float uStrength;uniform float uTime;
void main(){
 float r=length(vUv);float soft=1.0-smoothstep(0.0,1.0,r);float a=soft*soft;
 if(vKind<0.5)a=soft*soft*soft;
 if(vKind>1.5){
  float stripe=0.50+0.50*sin(vUv.y*28.0+uTime*2.0+sin(vUv.x*5.0+uTime)*2.0);
  a*=mix(0.25,1.0,stripe);
 }
 gl_FragColor=vec4(vColor.rgb,a*vColor.a*uStrength);
}`;
function createRenderer(gl,list){
 const compile=(type,src)=>{
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));return shader;
 };
 const program=gl.createProgram();gl.attachShader(program,compile(gl.VERTEX_SHADER,vertexShader));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragmentShader));gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 const attributes=[['aCenter',3,0],['aCorner',4,12],['aColor',4,28],['aKind',1,44]].map(([n,size,offset])=>[gl.getAttribLocation(program,n),size,offset]);
 const uniforms=['uView','uProjection','uStrength','uTime'].map(n=>gl.getUniformLocation(program,n));
 const data=mesh(list),buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
 // Each visibility group is a consecutive run of six-vertex quads.
 const lampRanges=[];
 for(const [i,source] of list.entries()){
  if(source.group===undefined)continue;
  const range=lampRanges[source.group]??={first:i*6,count:0};
  range.count+=6;
 }
 function draw(view,projection,shade,time,hidden){
  const level=strength(shade);if(level<.001)return;
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.uniformMatrix4fv(uniforms[0],false,view);gl.uniformMatrix4fv(uniforms[1],false,projection);gl.uniform1f(uniforms[2],level);gl.uniform1f(uniforms[3],time);
  for(const [loc,size,offset] of attributes){gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,gl.FLOAT,false,48,offset);}
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.depthMask(false);
  drawVisible(gl,data.length/12,lampRanges,hidden);
  gl.depthMask(true);gl.disable(gl.BLEND);for(const [loc] of attributes)gl.disableVertexAttribArray(loc);
 }
 return {draw,count:data.length/12};
}
function drawCanvas(ctx,list,project,shade,kind,time=0,hidden){
 const level=strength(shade);if(level<.001||typeof ctx.createRadialGradient!=='function'||typeof ctx.ellipse!=='function'||!ctx.canvas)return;
 ctx.save();ctx.globalCompositeOperation='lighter';
 for(const s of list){
  if(s.kind!==kind||hidden?.[s.group])continue;const p=project(s.x,s.y,s.z);if(!p)continue;
  const radius=Math.min(100,Math.max(1,p.scale*s.rx)),height=kind===0?radius:Math.max(1,p.scale*s.rz*.55);
  if(p.x+radius<0||p.x-radius>ctx.canvas.width||p.y+height<0||p.y-height>ctx.canvas.height)continue;
  let alpha=s.alpha*level*(kind===0?.60:.72);if(kind===2)alpha*=.74+.22*Math.sin(time*2+s.x);
  const rgb=s.color.map(x=>Math.round(x*255)).join(',');
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(radius,height);
  const grad=ctx.createRadialGradient(0,0,0,0,0,1);grad.addColorStop(0,'rgba('+rgb+','+alpha+')');grad.addColorStop(.36,'rgba('+rgb+','+alpha*.43+')');grad.addColorStop(1,'rgba('+rgb+',0)');
  ctx.fillStyle=grad;ctx.beginPath();ctx.ellipse(0,0,1,1,0,0,Math.PI*2);ctx.fill();ctx.restore();
 }
 ctx.restore();
}
window.KomorebiNightLights={drawVisible,eachVisible,homeLamps,drawFixtures,drawEmissive,sources,mesh,strength,createRenderer,drawCanvas,vertexShader,fragmentShader};
})();