// Run with Playwright against locally served checkouts. Each URL gets isolated storage.
import {chromium} from 'playwright';
const urls=process.argv.slice(2);
if(!urls.length)urls.push('http://127.0.0.1:8765/');
const browser=await chromium.launch({
 executablePath:process.env.CHROMIUM_BIN||undefined,
 args:['--disable-accelerated-2d-canvas','--disable-dev-shm-usage','--disable-gpu-watchdog',
       '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
});
function stats(values){
 const sorted=[...values].sort((a,b)=>a-b),m=sorted.length/2;
 return {median:(sorted[m-1]+sorted[m])/2,max:sorted.at(-1)};
}
try{
 for(const base of urls){
  const url=new URL(base);
  url.searchParams.set('quality','high');
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,
   isMobile:true,hasTouch:true,timezoneId:'Asia/Tokyo'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const raf=window.requestAnimationFrame;
   window.requestAnimationFrame=fn=>{
    if(fn.name==='render')window.nextFrame=fn;
    else return raf(fn);
   };
   Date.now=()=>Date.parse('2026-12-14T12:00:00+09:00');
   localStorage.setItem('komorebi_island_3d_v01',JSON.stringify({
    version:1,coins:87,day:4,x:0,z:3,welcomeSeen:true
   }));
   const proto=WebGLRenderingContext.prototype,upload=proto.bufferData;
   window.frameBytes=0;
   window.frameVertices=0;
   const draw=proto.drawArrays;
   proto.drawArrays=function(mode,first,count){
    window.frameVertices+=count;
    return draw.apply(this,arguments);
   };
   proto.bufferData=function(target,data,usage){
    if(usage===this.DYNAMIC_DRAW)window.frameBytes+=data.byteLength??data;
    return upload.apply(this,arguments);
   };
  });
  await page.goto(url.href,{timeout:120000});
  const {vertices,frames}=await page.evaluate(async()=>{
   const gl=document.getElementById('gameCanvas').getContext('webgl');
   document.getElementById('cameraReset').click();
   // Optional south coast comparison at the same heading on both builds.
   if(new URLSearchParams(location.search).get('bench')==='shore'){
    const api=window.__komorebiTest;
    api.moveTo(-18.8,22.3);
    const pose=api.getTouchCamera();
    const drag=(type,x,y)=>{
     const event=new Event(type,{cancelable:true});
     Object.defineProperty(event,'touches',{value:x==null?[]:[{clientX:x,clientY:y,identifier:0}]});
     gl.canvas.dispatchEvent(event);
    };
    drag('touchstart',200,390);
    drag('touchmove',200+(3.23-pose.yaw)/.010,390+(-.19-pose.pitch)/.0085);
    drag('touchend');
    for(let i=0;i<5;i++)window.nextFrame(500+i*250);
   }
   const frames=[];
   for(let i=0;i<30;i++){
    await new Promise(requestAnimationFrame);
    window.frameBytes=0;window.frameVertices=0;
    const start=performance.now();
    window.nextFrame(2000+i*33.333);
    const submitted=performance.now();
    // Synchronize the driver for comparison only. Never do this in the game loop.
    gl.readPixels(195,422,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    const end=performance.now();
    if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('WebGL error');
    if(i>=6)frames.push({drawn:window.frameVertices,bytes:window.frameBytes,submitMs:submitted-start,syncMs:end-start});
   }
   return {vertices:window.__komorebiTest.vertices,frames};
  });
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify({browser:browser.version(),url:url.href,vertices,
   drawnVertices:stats(frames.map(f=>f.drawn)),
   dynamicVertexEquivalents:stats(frames.map(f=>f.bytes/36)),
   submitMs:stats(frames.map(f=>f.submitMs)),syncMs:stats(frames.map(f=>f.syncMs)),frames}));
  await page.close();
 }
}finally{await browser.close()}
