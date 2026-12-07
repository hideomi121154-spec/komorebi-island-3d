import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const window={};
new Function('window',readFileSync(new URL('../night-lighting.js',import.meta.url),'utf8'))(window);
const N=window.KomorebiNightLights;
test('night lighting fades smoothly from sunset to midnight',()=>{
 assert.equal(N.strength(0),0);assert.equal(N.strength(.30),0);assert.equal(N.strength(.75),1);
 assert.ok(N.strength(.50)>0&&N.strength(.50)<N.strength(.60));
});
test('lamp halos, ground pools and bridge reflections use one bounded static mesh',()=>{
 const A={x:17.45,z:1.3},B={x:43.6,z:-2.8},sources=N.sources(A,B),data=N.mesh(sources);
 assert.ok(sources.some(s=>s.kind===0));assert.ok(sources.some(s=>s.kind===1));assert.ok(sources.some(s=>s.kind===2&&s.y<0));
 assert.equal(data.length,sources.length*6*12);assert.ok(data.every(Number.isFinite));assert.ok(data.length/12<700);
 assert.ok(sources.every(s=>s.alpha>0&&s.alpha<=1&&s.rx>0&&s.rz>0));
});
test('daytime lamp models and luminous window panes have valid geometry inputs',()=>{
 const calls=[],builder={cylinder:(...a)=>calls.push(a),sphere:(...a)=>calls.push(a),box:(...a)=>calls.push(a)};
 N.drawFixtures(builder);const count=calls.length;assert.ok(count>=N.homeLamps.length*4);
 N.drawEmissive(builder);assert.ok(calls.length>count);
 for(const args of calls)assert.ok(args.filter(v=>typeof v==='number').every(Number.isFinite));
});
