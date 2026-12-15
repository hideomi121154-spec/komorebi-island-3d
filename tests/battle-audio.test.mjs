import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=readFileSync(new URL('../battle-audio.js',import.meta.url),'utf8');
function boot(supported=true,initial=null){
 let now=0,starts=0,stops=0;
 const values=new Map();if(initial)values.set('komorebi_battle_audio_v1',initial);
 const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
 const node=()=>({connect(){},disconnect(){},start(){starts++},stop(){stops++;this.onended?.()},gain:param(),frequency:param()});
 class Audio{
  state='running';sampleRate=8000;destination={};
  get currentTime(){return now/1000}
  createGain(){return node()}createOscillator(){return node()}createBufferSource(){return node()}createBiquadFilter(){return node()}
  createBuffer(ch,n){return {getChannelData:()=>new Float32Array(n)}}
 }
 const window={AudioContext:supported?Audio:undefined,localStorage:{getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}};
 runInNewContext(src,{window});
 return {audio:window.KomorebiBattleAudio,clock:t=>now=t,counts:()=>({starts,stops}),values};
}
test('each move schedules distinct phase effects and victory omits counter cues',()=>{
 const {audio,clock,counts}=boot();assert.equal(audio.start(),true);
 let now=0;
 for(const id of ['quick','thunder','burst','rest','friend','item'])for(const replyKind of ['leaf','tackle']){
  const seq={id,replyKind,reply:true,at:now,duration:3400},before=counts().starts;
  for(let t=0;t<=3400;t+=50){clock(seq.at+t);audio.tick(seq,seq.at+t)}
  now+=3400;assert.ok(counts().starts>before);
 }
 assert.equal(audio.cues({id:'thunder',reply:false}).length,3);
 assert.equal(audio.cues({id:'rest',reply:false}).length,2);
});
test('mute persists, background pauses, victory ends looping music',()=>{
 const {audio,clock,counts,values}=boot();audio.start();clock(100);audio.tick(null,100);
 assert.ok(counts().starts>0);
 audio.setEnabled(false);assert.equal(values.get('komorebi_battle_audio_v1'),'off');
 let before=counts().starts;clock(300);audio.tick(null,300);assert.equal(counts().starts,before);
 audio.setEnabled(true);clock(400);audio.tick(null,400);assert.ok(counts().starts>before);
 audio.pause();before=counts().starts;clock(800);audio.tick(null,800);assert.equal(counts().starts,before);
 audio.resume();clock(900);audio.tick(null,900);assert.ok(counts().starts>before);
 audio.result('win');before=counts().starts;clock(1500);audio.tick(null,1500);assert.equal(counts().starts,before);
 audio.stop();
});
test('audio gracefully degrades on unsupported browsers and honors saved mute',()=>{
 assert.equal(boot(false).audio.start(),false);
 const {audio,counts}=boot(true,'off');assert.equal(audio.enabled(),false);audio.start();audio.tick(null,100);assert.equal(counts().starts,0);
});

test('a direct battle demo defers audio creation until user activation',()=>{
 let created=0,unlock;
 const window={
  navigator:{userActivation:{hasBeenActive:false}},
  addEventListener(type,fn){assert.equal(type,'click');unlock=fn},
  AudioContext:class {
   constructor(){created++;this.currentTime=0}
   createGain(){return {gain:{},connect(){}}}
  }
 };
 runInNewContext(src,{window});
 const audio=window.KomorebiBattleAudio;
 audio.start();audio.resume();
 assert.equal(created,0);
 window.navigator.userActivation.hasBeenActive=true;
 unlock();
 assert.equal(created,1);
});
