import assert from 'node:assert/strict';import {spawn,step,reset} from '../src/physics.mjs';import {MAPS,KARTS} from '../src/catalog.mjs';
const map=MAPS[0],kart=KARTS[0],dt=1/60;let s=spawn(map);
for(let i=0;i<60;i++)step(s,{forward:true},dt,map,kart);assert(s.speed>0);
let before=s.speed;for(let i=0;i<20;i++)step(s,{brake:true},dt,map,kart);assert(s.speed<before);
step(s,{jump:true},dt,map,kart);assert(s.y>0);
let e=s.energy;for(let i=0;i<30;i++)step(s,{forward:true,boost:true},dt,map,kart);assert(s.energy<e);
reset(s,map);assert.equal(s.speed,0);assert.equal(s.y,0);
console.log('physics smoke test passed');