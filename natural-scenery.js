/* Original natural coastline and sky helpers for WebGL and Canvas2D. */
(()=>{
'use strict';
const TAU=Math.PI*2;
const homeShore=(center,sand)=>({x:center?.x||0,z:center?.z||0,rx:sand[0],rz:sand[1],home:true});
const cityShore=(center,radii)=>({x:center.x,z:center.z,rx:radii.x+1.05,rz:radii.z+1.05,home:false});
function coastPoint(s,angle,offset){
 const wobble=s.home?1+Math.sin(angle*7+4)*.017+Math.cos(angle*11+4)*.012:1+Math.sin(angle*8)*.008;
 return [s.x+Math.cos(angle)*(s.rx*wobble+offset),s.z+Math.sin(angle)*(s.rz*wobble+offset)];
}
function drawShore(b,shore){
 // Mesh strips are the Canvas2D alternative; WebGL shades the same coastline continuously.
 const bands=[[-.24,.15,'#a9e3d2'],[.15,.37,'#d5f3dd'],[.37,1.05,'#a1e0d7'],[1.05,2.2,'#8bd5d0'],[2.2,3.5,'#7bcac9']];
 const count=96,y=-.545;
 for(const [inner,outer,color] of bands)for(let i=0;i<count;i++){
  const a=i*TAU/count,c=(i+1)*TAU/count;
  const A=coastPoint(shore,a,inner),B=coastPoint(shore,c,inner),C=coastPoint(shore,c,outer),D=coastPoint(shore,a,outer);
  b.quad([A[0],y,A[1]],[B[0],y,B[1]],[C[0],y,C[1]],[D[0],y,D[1]],color);
 }
}
function sunDirection(minutes){
 // Decorative daily arc, not an astronomical ephemeris.
 const m=((minutes%1440)+1440)%1440,t=(m-360)/720,angle=Math.PI*t;
 const y=Math.sin(angle),x=Math.cos(angle),z=.35;
 const n=Math.hypot(x,y,z);return [x/n,y/n,z/n];
}
const cloudSites=[
 [0.16,.23,1.0],[.78,.34,1.22],[1.48,.26,.86],[2.12,.48,1.15],
 [2.70,.30,.92],[3.30,.37,1.21],[3.95,.22,.78],[4.52,.42,1.02],[5.22,.28,1.13],[5.80,.51,.81]
];
function drawSkyCanvas(ctx,w,h,lighting,view,fov,aspect,time,minutes){
 if(typeof ctx.createRadialGradient!=='function'||typeof ctx.ellipse!=='function'||!ctx.canvas)return;
 const halfY=Math.tan(fov/2),halfX=halfY*aspect;
 const project=(x,y,z)=>{
  const vx=view[0]*x+view[4]*y+view[8]*z,vy=view[1]*x+view[5]*y+view[9]*z,vz=view[2]*x+view[6]*y+view[10]*z;
  return vz<-.08?{x:(vx/-vz/halfX*.5+.5)*w,y:(-vy/-vz/halfY*.5+.5)*h,scale:h/(2*halfY*-vz)}:null;
 };
 const daylight=Math.max(0,1-lighting.darkness*1.1);
 const color=[Math.round(155+100*daylight),Math.round(170+77*daylight),Math.round(195+58*daylight)];
 const puff=(x,y,rx,ry,opacity,tint)=>{
  if(x+rx<0||x-rx>w||y+ry<0||y-ry>h||rx<1||ry<1)return;
  ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
  const g=ctx.createRadialGradient(0,-.18,.12,0,0,1),rgb=tint.join(',');
  g.addColorStop(0,'rgba('+rgb+','+opacity+')');g.addColorStop(.58,'rgba('+rgb+','+opacity*.9+')');g.addColorStop(1,'rgba('+rgb+',0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,1,1,0,0,TAU);ctx.fill();ctx.restore();
 };
 ctx.save();
 for(const [az,elevation,size] of cloudSites){
  const a=az+time*.002,ce=Math.cos(elevation);
  const p=project(Math.cos(a)*ce,Math.sin(elevation),Math.sin(a)*ce);if(!p)continue;
  const r=Math.min(w*.38,p.scale*.11*size),alpha=.18+.54*daylight;
  puff(p.x-r*.62,p.y+r*.07,r*.67,r*.34,alpha,color);
  puff(p.x+r*.12,p.y-r*.17,r*.76,r*.46,alpha,color);
  puff(p.x+r*.75,p.y+r*.13,r*.59,r*.31,alpha,color);
 }
 const sun=sunDirection(minutes);
 if(sun[1]>0&&lighting.darkness<.62){const p=project(...sun);if(p){const r=p.scale*.05;puff(p.x,p.y,r*3.2,r*3.2,.39*daylight,[255,222,158]);puff(p.x,p.y,r,r,.9,[255,247,212]);}}
 ctx.restore();
}
// Only the software renderer needs explicit near-plane clipping for the huge sea/land faces.
function clipNear(points,near=.2){
 const out=[];for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],insideA=a[2]<=-near,insideB=b[2]<=-near;
  if(insideA)out.push(a);
  if(insideA!==insideB){
   const t=(-near-a[2])/(b[2]-a[2]);
   out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,-near]);
  }
 }
 return out;
}
window.KomorebiNature={homeShore,cityShore,coastPoint,drawShore,sunDirection,drawSkyCanvas,clipNear};
})();