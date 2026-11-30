import assert from 'node:assert/strict';
import {makePull,advancePull,springStep,DURATION,project} from '../pull-physics.mjs';
let runs=0,hitTotal=0,minCaptured=999,maxError=0;
for(const aspect of [.48,.75,1,1.33,1.78,2.4]){
 for(const seed of [1,22,2026,8011]){
  let reference=null;
  for(const fps of [24,30,60,90,120,144]){
   const s=makePull(aspect,seed,36);
   for(let i=0;i<Math.ceil(DURATION*fps);i++)advancePull(s,1/fps);
   const values=[...s.bodies,s.panda].flatMap(b=>[b.x,b.y,b.z,b.vx,b.vy,b.vz,b.angle,b.alpha]);assert(values.every(Number.isFinite));
   assert(s.cam.x>.89&&s.cam.x<=1);
   assert(s.captured>=29,'not enough captured: '+s.captured);
   assert(s.bodies.filter(b=>b.alive).every(b=>b.alpha<.03));
   for(const b of s.bodies){const q=project(b,s);assert(Number.isFinite(q.x)&&Number.isFinite(q.y))}
   if(reference!==null){maxError=Math.max(maxError,Math.abs(s.cam.x-reference));assert(Math.abs(s.cam.x-reference)<.025)}
   else reference=s.cam.x;
   hitTotal+=s.hits;minCaptured=Math.min(minCaptured,s.captured);runs++;
  }
 }
}
for(const fps of [20,24,30,60,90,120,144]){const s={x:0,v:0};for(let i=0;i<Math.ceil(1.7*fps);i++)springStep(s,1,1/fps);assert(Math.abs(s.x-1)<.001);assert(Math.abs(s.v)<.02);runs++}
assert(hitTotal>0);console.log(JSON.stringify({runs,hitTotal,minCaptured,maxCameraDifference:maxError},null,2));
