import assert from 'node:assert/strict';
import {validateMap,geometry,atDistance,smoothPoints,nearest} from '../src/map-core.mjs?v=7';
import {spawn,step,reset} from '../src/physics.mjs';
const map=validateMap({id:'map-test',name:'Curve test',areaX:400,areaZ:400,width:12,tension:.85,points:[[80,0],[0,80],[-80,0],[0,-80]]});
const g=geometry(map);assert.ok(g.length>400);const s=spawn(map,0);assert.ok(Number.isFinite(s.x));const p=atDistance(g,15);assert.ok(nearest(g,p.x,p.z).distance<.001);
const points=[[0,0],[10,5],[20,0],[20,-10]];const smooth=smoothPoints(points,new Set([1]),.5);assert.deepEqual(smooth[0],points[0]);assert.notDeepEqual(smooth[1],points[1]);assert.deepEqual(smooth[2],points[2]);
for(let i=0;i<Math.ceil(g.length*3)+8;i++){const p=atDistance(g,-3+i);s.x=p.x;s.z=p.z;s.vx=s.vz=s.speed=0;step(s,{},.016,map,{maxSpeed:28,boostSpeed:40,accel:12,turn:1.8})}assert.equal(s.lap,3);assert.equal(s.finished,true);reset(s,map);assert.ok(Number.isFinite(s.x));assert.throws(()=>validateMap({...map,areaX:100,areaZ:100}));console.log('Map geometry, smoothing, lap and bounds tests passed');
