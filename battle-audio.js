/* Original procedural battle score and synchronized sound effects. */
(()=>{
'use strict';
const KEY='komorebi_battle_audio_v1';
let on=true,ctx=null,master=null,noiseBuffer=null,running=false,paused=false,nextBeat=0,beat=0;
let voices=new Set(),seen=new Set(),current=null;
try{on=window.localStorage?.getItem(KEY)!=='off'}catch{}
const clamp=(v)=>Math.max(0,Math.min(1,v));
// A direct battle demo can start before the first touch. Defer sound only.
function unlock(){
 if(running&&!paused&&on&&!ctx)resume();
}
function ensure(){
 const A=window.AudioContext||window.webkitAudioContext;
 if(!A||!on)return false;
 try{
  if(!ctx&&window.navigator?.userActivation?.hasBeenActive===false){
   window.addEventListener('click',unlock,{once:true,capture:true});
   return false;
  }
  if(!ctx||ctx.state==='closed'){
   ctx=new A();master=ctx.createGain();master.gain.value=.24;master.connect(ctx.destination);
   noiseBuffer=null;
  }
  if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume()?.catch?.(()=>{});
  return true;
 }catch{return false}
}
function track(node,links){
 voices.add(node);node.onended=()=>{voices.delete(node);try{node.disconnect();for(const link of links)link.disconnect()}catch{}};
}
function tone(at,hz,end,dur,amp=.14,type='sine'){
 if(!ctx||!master)return;
 const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;
 o.frequency.setValueAtTime(hz,at);o.frequency.exponentialRampToValueAtTime(Math.max(25,end),at+dur);
 g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(amp,at+Math.min(.025,dur*.2));
 g.gain.exponentialRampToValueAtTime(.001,at+dur);
 o.connect(g);g.connect(master);track(o,[g]);o.start(at);o.stop(at+dur+.01);
}
function noise(at,dur,frequency,amp=.13){
 if(!ctx||!master)return;
 if(!noiseBuffer){
  const n=Math.ceil(ctx.sampleRate*.5);noiseBuffer=ctx.createBuffer(1,n,ctx.sampleRate);
  const data=noiseBuffer.getChannelData(0);let seed=137;
  for(let i=0;i<n;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1}
 }
 const o=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
 o.buffer=noiseBuffer;f.type='lowpass';f.frequency.value=frequency;
 g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(amp,at+.012);g.gain.exponentialRampToValueAtTime(.001,at+dur);
 o.connect(f);f.connect(g);g.connect(master);track(o,[f,g]);o.start(at);o.stop(at+dur+.01);
}
function silence(){for(const o of voices){try{o.stop()}catch{}}voices.clear()}
function stop(){running=false;paused=false;current=null;seen.clear();silence()}
function start(){stop();running=true;beat=0;if(!ensure())return false;nextBeat=ctx.currentTime+.05;return true}
function pause(){paused=true;silence()}
function resume(){paused=false;if(running&&ensure())nextBeat=ctx.currentTime+.05}
function setEnabled(value){
 on=!!value;try{window.localStorage?.setItem(KEY,on?'on':'off')}catch{}
 if(!on)silence();else if(running)resume();
 return on;
}
function enabled(){return on}
// Original eight-note figure with alternating bass and light percussion.
const melody=[76,79,81,79,74,77,79,72,76,79,84,81,77,76,74,72];
const hz=n=>440*Math.pow(2,(n-69)/12);
function music(){
 if(!ctx||ctx.state!=='running'||!running||paused||!on)return;
 const now=ctx.currentTime;if(nextBeat<now-.12)nextBeat=now+.025;
 for(let i=0;i<4&&nextBeat<now+.15;i++){
  const n=beat%16,at=Math.max(now,nextBeat);
  tone(at,hz(melody[n]),hz(melody[n]),.18,.046,'triangle');
  if(n%2===0)tone(at,hz([48,48,53,55][Math.floor(n/4)]),hz([48,48,53,55][Math.floor(n/4)]),.28,.075,'sine');
  if(n%4===0)tone(at,100,42,.12,.12,'sine');
  if(n%4===2)noise(at,.065,2500,.032);
  beat++;nextBeat+=.255;
 }
}
function effect(id,stage){
 if(!ctx||ctx.state!=='running'||!on||paused)return;
 const a=ctx.currentTime+.012;
 if(stage==='windup'){
  if(id==='quick'||id==='tackle')noise(a,.16,1200,.12);
  else if(id==='thunder'){tone(a,230,820,.25,.10,'sawtooth');tone(a+.09,410,1150,.18,.065,'triangle')}
  else if(id==='burst'){tone(a,320,650,.27,.12,'sine');tone(a+.1,530,960,.2,.065,'triangle')}
  else if(id==='leaf')noise(a,.22,2200,.11);
  else {tone(a,400,650,.2,.09,'sine');tone(a+.11,660,880,.2,.07,'triangle')}
 }else if(stage==='release'){
  if(id==='thunder'){noise(a,.12,3800,.14);tone(a,980,210,.15,.12,'sawtooth')}
  else if(id==='burst')tone(a,850,240,.26,.15,'triangle');
  else if(id==='leaf'){for(let i=0;i<3;i++)noise(a+i*.045,.11,3500,.085)}
  else noise(a,.16,1700,.12);
 }else if(stage==='impact'){
  tone(a,id==='quick'||id==='tackle'?130:210,48,.18,.27,'sine');
  noise(a,.15,id==='thunder'?4200:id==='leaf'?2300:1100,.16);
  if(id==='burst'||id==='thunder')tone(a,670,160,.24,.09,'triangle');
 }else if(stage==='heal'){[72,76,79,84].forEach((n,i)=>tone(a+i*.075,hz(n),hz(n),.23,.10,'sine'))}
 else if(stage==='win'||stage==='lose'){
  const notes=stage==='win'?[72,76,79,84]:[76,74,71,67];
  notes.forEach((n,i)=>tone(a+i*.16,hz(n),hz(n),.28,.11,'triangle'));
 }
}
function cues(seq){
 if(!seq)return [];
 const support=['rest','item','friend'].includes(seq.id);
 const c=support?[[.08,seq.id,'windup'],[.30,seq.id,'heal']]:[[.08,seq.id,'windup'],[.24,seq.id,'release'],[.38,seq.id,'impact']];
 if(seq.reply!==false){const k=seq.replyKind==='leaf'?'leaf':'tackle';c.push([.61,k,'windup'],[.67,k,'release'],[.79,k,'impact'])}
 return c;
}
function tick(seq,now){
 if(seq!==current){current=seq;seen.clear()}
 if(!running||paused)return;
 music();if(!seq)return;
 const t=clamp((now-seq.at)/seq.duration);
 for(const [at,id,stage] of cues(seq)){
  const key=at+':'+id+':'+stage;if(t<at||seen.has(key))continue;seen.add(key);
  // Do not replay a queue of stale effects after a tab resumes or lags.
  if((t-at)*seq.duration<190)effect(id,stage);
 }
}
function result(kind){if(!running)return;running=false;silence();if(kind==='win'||kind==='lose')effect('',kind)}
window.KomorebiBattleAudio={start,stop,pause,resume,setEnabled,enabled,tick,result,cues};
})();
