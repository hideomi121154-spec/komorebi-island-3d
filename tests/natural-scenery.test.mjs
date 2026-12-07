import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const window={};
new Function('window',readFileSync(new URL('../natural-scenery.js',import.meta.url),'utf8'))(window);
const N=window.KomorebiNature;
test('coastal bands match island contours and remain below land',()=>{
 const h=N.homeShore({x:-2.6,z:0},[24.4,20.9]),c=N.cityShore({x:52,z:-4.2},{x:20.8,z:16.4});
 assert.equal(h.rx,24.4);assert.equal(c.rx,21.85);
 let calls=0;for(const shore of [h,c])N.drawShore({quad:(a,b,c,d)=>{calls++;for(const p of [a,b,c,d]){assert.equal(p[1],-.545);assert.ok(p.every(Number.isFinite));}}},shore);
 assert.equal(calls,960);
 assert.ok(Math.hypot(...N.coastPoint(h,0,3.5))>Math.hypot(...N.coastPoint(h,0,0)));
});
test('stylized sun follows daytime arc and remains normalized',()=>{
 for(const minute of [0,360,720,1080,1439])assert.ok(Math.abs(Math.hypot(...N.sunDirection(minute))-1)<1e-10);
 assert.ok(N.sunDirection(720)[1]>.9);assert.ok(N.sunDirection(0)[1]<-.9);
});
test('software near-plane clipping keeps partially visible sea and shoreline polygons',()=>{
 const a=[[-2,-1,-5],[3,-1,-5],[0,3,2]];
 const clipped=N.clipNear(a);assert.equal(clipped.length,4);assert.ok(clipped.every(p=>p[2]<=-.2&&p.every(Number.isFinite)));
 assert.equal(N.clipNear([[0,0,2],[1,1,3],[1,0,4]]).length,0);
 assert.equal(N.clipNear([[-1,1,-2],[1,1,-2],[0,0,-1]]).length,3);
});
