/* Camera-space visibility and conservative static geometry batching. Rendering only. */
(()=>{
'use strict';
function createView(matrix,fov,aspect,height,options={}){
 const tanY=Math.tan(fov/2),tanX=tanY*Math.max(.05,aspect);
 return {matrix,tanX,tanY,height:Math.max(1,height),slow:!!options.slow,focus:options.focus||null};
}
function projectSphere(view,x,y,z,radius){
 const m=view.matrix,d=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
 const horizontal=m[0]*x+m[4]*y+m[8]*z+m[12],vertical=m[1]*x+m[5]*y+m[9]*z+m[13];
 // Plane-distance bounds include the entire sphere, including models partly outside the screen.
 const visible=d+radius>.08&&Math.abs(horizontal)<=d*view.tanX+radius*Math.hypot(1,view.tanX)&&Math.abs(vertical)<=d*view.tanY+radius*Math.hypot(1,view.tanY);
 return {visible,depth:d,pixels:view.height*radius/(Math.max(.15,d)*view.tanY)};
}
// Test the sight line from the face to the eye against a vertical cylinder.
// The simulation and collision geometry always keep the original object.
function blocksFace(eye,px,pz,x,z,height,radius,targetY=1.76){
 const dx=eye[0]-px,dz=eye[2]-pz,d2=dx*dx+dz*dz;
 if(d2<.01)return false;
 const u=((x-px)*dx+(z-pz)*dz)/d2;
 if(u<=0||u>=1)return false;
 const y=targetY+(eye[1]-targetY)*u;
 const clearance=.48*(1-u);
 return y-clearance<height&&Math.hypot(x-px-u*dx,z-pz-u*dz)<radius+clearance;
}
// Segment vs expanded wall bounds. Unlike a centre-point test this also
// handles the camera entering a building when the player faces out to sea.
function blocksBuilding(eye,x,z,c){
 const [w,h,d]=c.building;
 let near=0,far=1;
 for(const [from,to,min,max] of [[x,eye[0],c.x-w,c.x+w],[z,eye[2],c.z-d,c.z+d],[1.48,eye[1],0,h]]){
  if(Math.abs(to-from)<.0001){
   if(from<min||from>max)return false;
   continue;
  }
  const a=(min-from)/(to-from),b=(max-from)/(to-from);
  near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
  if(near>far)return false;
 }
 return far>.025;
}
function actorDetail(view,x,z,height=2.5,important=false){
 if(!view)return 1;
 const p=projectSphere(view,x,height*.5,z,height*.82);
 if(!p.visible)return 0;
 if(important)return 1;
 const near=view.focus&&Math.hypot(x-view.focus.x,z-view.focus.z)<4.5;
 if(p.pixels>=105||near&&p.pixels>=65)return 1;
 if(p.pixels>=60)return view.slow?.65:.75;
 return view.slow?.42:.50;
}
function partition(data,firstVertex,cellSize=18){
 const start=Math.max(0,Math.min(data.length/9,firstVertex))*9,groups=new Map();
 if(start>=data.length)return {data,chunks:[]};
 for(let i=start;i+26<data.length;i+=27){
  const x=(data[i]+data[i+9]+data[i+18])/3,z=(data[i+2]+data[i+11]+data[i+20])/3;
  const gx=Math.floor(x/cellSize),gz=Math.floor(z/cellSize),key=gx+':'+gz;
  let group=groups.get(key);if(!group){group={gx,gz,indices:[],min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};groups.set(key,group);}
  group.indices.push(i);
  for(let v=0;v<3;v++)for(let axis=0;axis<3;axis++){const n=data[i+v*9+axis];group.min[axis]=Math.min(group.min[axis],n);group.max[axis]=Math.max(group.max[axis],n);}
 }
 const packed=new Float32Array(data.length);packed.set(data.subarray(0,start));
 const chunks=[];let at=start;
 for(const g of [...groups.values()].sort((a,b)=>a.gx-b.gx||a.gz-b.gz)){
  const from=at/9;
  for(const i of g.indices){packed.set(data.subarray(i,i+27),at);at+=27;}
  const center=g.min.map((v,i)=>(v+g.max[i])/2);
  const radius=Math.hypot(...g.max.map((v,i)=>(v-g.min[i])/2))+.05;
  chunks.push({first:from,count:at/9-from,x:center[0],y:center[1],z:center[2],radius});
 }
 return {data:packed,chunks};
}
function visibleRanges(chunks,view){
 if(!view)return chunks.map(c=>({first:c.first,count:c.count}));
 const ranges=[];
 for(const c of chunks){
  if(c.course&&view.hideCourse)continue;
  if(c.building&&view.blocksBuilding?.(c))continue;
  if(c.tree&&view.blocksTree?.(c))continue;
  if(c.lamp!==undefined&&view.hiddenLamps?.[c.lamp])continue;
  if(!projectSphere(view,c.x,c.y,c.z,c.radius).visible)continue;
  const last=ranges[ranges.length-1];
  if(last&&last.first+last.count===c.first)last.count+=c.count;else ranges.push({first:c.first,count:c.count});
 }
 return ranges;
}
window.KomorebiSceneOptimization={blocksFace,blocksBuilding,createView,projectSphere,actorDetail,partition,visibleRanges};
})();