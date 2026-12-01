import {geometry,atDistance,nearest,distanceDelta} from './map-core.mjs?v=7';
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
export const angle=(v)=>Math.atan2(Math.sin(v),Math.cos(v));
export function spawn(map,i=0){if(map.points){const g=geometry(map),p=atDistance(g,-3-Math.floor(i/2)*4),lane=(i%2===0?-1:1)*Math.min(1.7,map.width*.22);return {x:p.x+p.tz*lane,z:p.z-p.tx*lane,y:0,yaw:Math.atan2(p.tx,p.tz),speed:0,vx:0,vz:0,vy:0,energy:1,lap:0,gate:0,progress:0,theta:0,routeD:p.d,routeTravel:-3-Math.floor(i/2)*4,finished:false}}return {x:map.rx+(i%2===0?-1.7:1.7),z:-3-Math.floor(i/2)*4,y:0,yaw:0,speed:0,vx:0,vz:0,vy:0,energy:1,lap:0,gate:0,progress:0,theta:0,finished:false}}
export function step(s,input,dt,map,kart){
 if(s.finished)return;
 const throttle=(input.forward?1:0)-(input.reverse?1:0),steer=(input.right?1:0)-(input.left?1:0);
 const route=map.points?geometry(map):null;const rad=route?0:Math.hypot(s.x/map.rx,s.z/map.rz),off=route?nearest(route,s.x,s.z).distance>map.width/2:Math.abs(rad-1)*Math.min(map.rx,map.rz)>map.width/2;
 const boost=input.boost&&s.energy>0.02&&throttle>0&&!input.brake;
 s.energy=clamp(s.energy+(boost?-0.34:0.14)*dt,0,1);
 const max=(boost?kart.boostSpeed:kart.maxSpeed)*(off?.46:1);
 if(throttle)s.speed+=throttle*kart.accel*dt*(boost?1.75:1);
 else s.speed*=Math.exp(-dt*1.05);
 if(input.brake)s.speed*=Math.exp(-dt*7);
 s.speed=clamp(s.speed,-9,max);
 s.yaw=angle(s.yaw-steer*kart.turn*dt*clamp(Math.abs(s.speed)/5,0,1)*(s.speed<0?-1:1)*(input.brake?1.45:1));
 const grip=input.brake?3.1:8.5, a=1-Math.exp(-grip*dt);
 s.vx+=(Math.sin(s.yaw)*s.speed-s.vx)*a;s.vz+=(Math.cos(s.yaw)*s.speed-s.vz)*a;
 s.x+=s.vx*dt;s.z+=s.vz*dt;
 if(route){const p=nearest(route,s.x,s.z),border=map.width/2+7;if(p.distance>border){s.x=p.x+(s.x-p.x)*border/p.distance;s.z=p.z+(s.z-p.z)*border/p.distance;s.speed*=.45;s.vx*=.3;s.vz*=.3}}else{const q=Math.hypot(s.x/map.rx,s.z/map.rz),border=map.width/2+7;
 const min=1-border/Math.min(map.rx,map.rz),maxR=1+border/Math.min(map.rx,map.rz);
 if(q>maxR||q<min){const r=clamp(q,min,maxR)/Math.max(q,.001);s.x*=r;s.z*=r;s.speed*=.45;s.vx*=.3;s.vz*=.3;}}
 if(input.jump&&s.y<=.001)s.vy=6.6;
 s.vy-=18*dt;s.y+=s.vy*dt;if(s.y<0){s.y=0;s.vy=0}
 if(route){const p=nearest(route,s.x,s.z),delta=distanceDelta(p.d,s.routeD,route.length);s.routeD=p.d;if(Math.abs(delta)<=Math.max(4,Math.hypot(s.vx,s.vz)*dt*3+2)&&p.distance<=map.width/2+7.1)s.routeTravel=Math.max(-12,s.routeTravel+delta);const progress=Math.max(0,s.routeTravel/route.length);s.lap=Math.min(3,Math.floor(progress));s.gate=Math.floor((progress%1)*4);s.progress=Math.min(12,progress*4);if(progress>=3)s.finished=true;return}
 const t=(Math.atan2(s.z/map.rz,s.x/map.rx)+Math.PI*2)%(Math.PI*2);
 const d=angle(t-s.theta);s.theta=t;
 if(d>0&&d<.4){
 const sector=Math.floor(t/(Math.PI/2));if(s.gate<3&&sector===s.gate+1)s.gate++;
 if(s.gate===3&&sector===0){s.lap++;s.gate=0;if(s.lap>=3)s.finished=true;}
 }
 s.progress=s.lap*4+s.gate+((t%(Math.PI/2))/(Math.PI/2));
}
export function reset(s,map){if(map.points){const g=geometry(map),p=atDistance(g,s.routeTravel);Object.assign(s,{x:p.x,z:p.z,y:0,vy:0,vx:0,vz:0,speed:0,yaw:Math.atan2(p.tx,p.tz),routeD:p.d});return}const t=s.gate*Math.PI/2+.08;Object.assign(s,{x:map.rx*Math.cos(t),z:map.rz*Math.sin(t),y:0,vy:0,vx:0,vz:0,speed:0,yaw:Math.atan2(-map.rx*Math.sin(t),map.rz*Math.cos(t)),theta:t})}