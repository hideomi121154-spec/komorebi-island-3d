/* Lightweight WebGL1 sky gradient for dawn, daytime, dusk and night.
 * Kept separate from opaque world meshes; no external textures or dependencies. */
(() => {
'use strict';
function createRenderer(gl){
 const vert="attribute vec2 aClip;varying vec2 vUV;void main(){vUV=aClip*.5+vec2(.5);gl_Position=vec4(aClip,0.999,1.0);}";
 const classicFrag="precision mediump float;varying vec2 vUV;uniform vec3 uTop;uniform vec3 uHorizon;void main(){float h=1.0-vUV.y;float t=smoothstep(0.06,0.94,h);vec3 c=mix(uTop,uHorizon,t);float haze=exp(-pow((vUV.y-0.24)*5.5,2.0));c=mix(c,uHorizon,0.16*haze);gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);}";
 const vertSource=vert;
 const enhancedFrag=`precision mediump float;varying vec2 vUV;
 uniform vec3 uTop;uniform vec3 uHorizon;uniform float uEnhanced;
 uniform vec3 uRight;uniform vec3 uUp;uniform vec3 uForward;
 uniform vec2 uHalfFov;uniform vec3 uSun;uniform float uDark;uniform float uTime;uniform float uFestival;
 float hash2(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
 float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash2(i),hash2(i+vec2(1.,0.)),f.x),mix(hash2(i+vec2(0.,1.)),hash2(i+vec2(1.,1.)),f.x),f.y);}
 void main(){
  float h=1.0-vUV.y;float t=smoothstep(0.06,0.94,h);
  vec3 c=mix(uTop,uHorizon,t);
  if(uEnhanced>0.5){
   vec2 clip=vUV*2.0-1.0;
   vec3 ray=normalize(uForward+uRight*clip.x*uHalfFov.x+uUp*clip.y*uHalfFov.y);
   float altitude=max(0.0,ray.y);
   c=mix(uHorizon,uTop,smoothstep(0.0,.78,altitude));
   float day=1.0-smoothstep(.25,.80,uDark);
   if(ray.y>.035){
    vec2 p=ray.xz/max(ray.y,.08)*1.25+vec2(uTime*.009,uTime*.003);
    float n=noise2(p)*.57+noise2(p*2.07+11.0)*.29+noise2(p*4.13-7.0)*.14;
    float cloud=smoothstep(.47,.67,n)*smoothstep(.035,.18,ray.y);
    vec3 cloudTint=mix(vec3(.25,.33,.46),mix(vec3(.78,.85,.90),vec3(.99,.98,.94),smoothstep(.49,.76,n)),day);
    c=mix(c,cloudTint,cloud*(.42+.48*day));
   }
   if(uDark>.43&&uFestival<.5){
    float moon=length(ray-normalize(vec3(.26,.32,-1.)));
    c+=vec3(1.,.92,.68)*smoothstep(.43,.74,uDark)*(.77*(1.-smoothstep(.036,.038,moon))+.25*(1.-smoothstep(.01,.17,moon)));
   }
   if(uSun.y>0.0&&day>.01){
    float s=max(0.0,dot(ray,uSun));
    c=mix(c,vec3(1.0,.76,.40),pow(s,24.0)*.30*day);
    c=mix(c,vec3(1.0,.96,.81),smoothstep(.9980,.9991,s)*day);
   }
  }else{
   float haze=exp(-pow((vUV.y-0.24)*5.5,2.0));c=mix(c,uHorizon,0.16*haze);
  }
  gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);
 }`;
 function shader(type,source){
  const sh=gl.createShader(type);
  gl.shaderSource(sh,source);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error('Sky shader: '+error)}
  return sh;
 }
 let enhancedAvailable=true,fs;
 try{fs=shader(gl.FRAGMENT_SHADER,enhancedFrag)}catch(error){enhancedAvailable=false;fs=shader(gl.FRAGMENT_SHADER,classicFrag);}
 const program=gl.createProgram(),vs=shader(gl.VERTEX_SHADER,vertSource);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 gl.deleteShader(vs);gl.deleteShader(fs);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Sky program: '+gl.getProgramInfoLog(program));
 const attr=gl.getAttribLocation(program,'aClip');
 const top=gl.getUniformLocation(program,'uTop'),horizon=gl.getUniformLocation(program,'uHorizon');
 const uniforms=Object.fromEntries(['uEnhanced','uRight','uUp','uForward','uHalfFov','uSun','uDark','uTime','uFestival'].map(name=>[name,gl.getUniformLocation(program,name)]));
 const buffer=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 return {
  draw(topColor,horizonColor,options={}){
   gl.useProgram(program);
   gl.disable(gl.DEPTH_TEST);gl.depthMask(false);
   gl.disable(gl.BLEND);
   gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   gl.enableVertexAttribArray(attr);
   gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0);
   gl.uniform3fv(top,topColor);gl.uniform3fv(horizon,horizonColor);
   const enhanced=enhancedAvailable&&!!options.enhanced&&!!options.view&&typeof gl.uniform1f==='function'&&typeof gl.uniform2f==='function';
   gl.uniform1f?.(uniforms.uEnhanced,enhanced?1:0);
   if(enhanced){
    const v=options.view,t=Math.tan(options.fov/2);
    gl.uniform3fv(uniforms.uRight,[v[0],v[4],v[8]]);
    gl.uniform3fv(uniforms.uUp,[v[1],v[5],v[9]]);
    gl.uniform3fv(uniforms.uForward,[-v[2],-v[6],-v[10]]);
    gl.uniform2f(uniforms.uHalfFov,t*options.aspect,t);
    gl.uniform3fv(uniforms.uSun,options.sun||[0,-1,0]);
    gl.uniform1f(uniforms.uDark,options.darkness||0);
    gl.uniform1f(uniforms.uTime,options.time||0);
    gl.uniform1f(uniforms.uFestival,options.festival?1:0);
   }
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
   gl.disableVertexAttribArray(attr);
   gl.depthMask(true);gl.enable(gl.DEPTH_TEST);
  },
  destroy(){gl.deleteBuffer(buffer);gl.deleteProgram(program);}
 };
}
window.KomorebiSky={createRenderer};
})();
