import * as T from 'three';
import {setup,track,makeKart} from './graphics.mjs?v=7';
import {spawn,step,reset,angle} from './physics.mjs?v=7';
import {makeInput} from './input.mjs';
import {KARTS} from './catalog.mjs?v=7';
import {makeRaceHud} from './race-hud.mjs?v=8';
import {encodeFinish,decodeFinish,liveProgress,rankRows,raceStatus} from './standings.mjs?v=8';
const ui=id=>document.getElementById(id);
export async function runRace({map,kart,uid,roster,startAt,now,network,onError,canRestart=true}){
 const ctx=setup(ui('world'),map.sky);track(ctx.scene,map);let active=true,frame=0,finishedAt=null,unsubscribe=()=>{},sendAt=-Infinity,resultShown=false,finishAck=false,finishPending=false,finalPending=false,sharedResult=null,lastFinishTry=-Infinity,lastFinalTry=-Infinity;
 const input=makeInput(),peers=new Map(),pending=new Set(),snapshots=new Map(),finishes=new Map();const ids=[...new Set([...Object.keys(roster),uid])].sort();const hud=makeRaceHud(map,uid,ids,canRestart);
 const state=spawn(map,Math.max(0,ids.indexOf(uid)));if(!map.points)state.theta=Math.atan2(state.z/map.rz,state.x/map.rx);const local=(await makeKart(kart)).object;ctx.scene.add(local);
 const draw=(o,s)=>{o.position.set(s.x,s.y,s.z);o.rotation.y=s.yaw};draw(local,state);ctx.camera.position.set(state.x,5,state.z-9);
 let current={};const updatePeers=snapshot=>{current=snapshot||{};for(const [id,p] of peers){if(!current[id]){ctx.scene.remove(p.object);peers.delete(id)}}for(const [id,p] of Object.entries(current)){if(!ids.includes(id)||!p||!['x','y','z','yaw','progress'].every(k=>Number.isFinite(p[k])))continue;if(Math.abs(p.x)>(map.points?1000:150)||Math.abs(p.z)>(map.points?1000:150)||p.progress<0||p.progress>12)continue;
 snapshots.set(id,p);if(id===uid)continue;
 const old=peers.get(id);if(old){old.target=p;continue}if(pending.has(id))continue;pending.add(id);makeKart(KARTS.find(k=>k.id===p.kart)||KARTS[0],false).then(k=>{pending.delete(id);if(!active||!current[id])return;const o=k.object,target=current[id];draw(o,target);ctx.scene.add(o);peers.set(id,{object:o,target})})}};
 if(network)try{unsubscribe=await network.subscribe(round=>{if(!active)return;updatePeers(round?.positions||{});for(const [id,ms] of Object.entries(round?.finishes||{}))if(ids.includes(id)&&Number.isInteger(ms)&&ms>=0&&ms<=600000)finishes.set(id,ms);if(finishes.has(uid)){finishAck=true;finishedAt=finishes.get(uid);state.finished=true;}if(Number.isInteger(round?.result)&&round.result>=0&&round.result<=600000)sharedResult=round.result})}catch(e){onError(e)}
 const snapshot=()=>({x:state.x,y:state.y,z:state.z,yaw:angle(state.yaw),progress:finishedAt===null?liveProgress(state,map):encodeFinish(finishedAt),kart:kart.id});
 const publishFinish=t=>{if(!network){finishAck=true;return}if(finishPending||finishAck||t-lastFinishTry<1000||sharedResult!==null)return;lastFinishTry=t;finishPending=true;network.finish(finishedAt).then(()=>{finishAck=true}).catch(e=>{if(active&&sharedResult===null)onError(e)}).finally(()=>{finishPending=false})};
 const finalize=(cutoff,t)=>{if(!network||finalPending||sharedResult!==null||t-lastFinalTry<1000)return;lastFinalTry=t;finalPending=true;network.finalize(cutoff).catch(e=>{if(active&&sharedResult===null)onError(e)}).finally(()=>{finalPending=false})};
 const stopMotion=()=>{state.speed=state.vx=state.vz=state.vy=0;state.y=0};
 let prev=performance.now();function tick(t){if(!active)return;frame=requestAnimationFrame(tick);const dt=Math.min(.05,(t-prev)/1000);prev=t;const elapsed=now()-startAt;
 ui('countdown').textContent=resultShown?'':elapsed<0?String(Math.max(1,Math.ceil(-elapsed/1000))):elapsed<800?'GO!':'';
 const controls=input.sample();let status=raceStatus(ids,finishes,elapsed);
 if(elapsed>=0&&!state.finished&&!status.done&&sharedResult===null&&!resultShown){if(controls.reset)reset(state,map);step(state,controls,dt,map,kart);for(const [id,p] of peers){if(finishes.has(id)||decodeFinish(p.target.progress)!==null)continue;const dx=state.x-p.object.position.x,dz=state.z-p.object.position.z,d=Math.hypot(dx,dz);if(d>.001&&d<1.65&&Math.abs(state.y-p.object.position.y)<1){state.x+=dx/d*(1.65-d)*.35;state.z+=dz/d*(1.65-d)*.35;state.speed*=.96}}}
 if(state.finished&&finishedAt===null){finishedAt=Math.max(0,Math.round(elapsed));stopMotion();if(!network)finishes.set(uid,finishedAt);publishFinish(t)}
 status=raceStatus(ids,finishes,elapsed);if(status.done||sharedResult!==null)stopMotion();
 draw(local,state);for(const p of peers.values()){const a=1-Math.exp(-dt*12);p.object.position.lerp(new T.Vector3(p.target.x,p.target.y,p.target.z),a);p.object.rotation.y+=angle(p.target.yaw-p.object.rotation.y)*a}
 const f=new T.Vector3(Math.sin(state.yaw),0,Math.cos(state.yaw));const desired=new T.Vector3(state.x,state.y+4.8,state.z).addScaledVector(f,-8.5-Math.abs(state.speed)*.075);ctx.camera.position.lerp(desired,1-Math.exp(-dt*5));ctx.camera.lookAt(state.x+f.x*4,state.y+1,state.z+f.z*4);ctx.camera.fov=55+Math.max(0,state.speed-20)*.6;ctx.camera.updateProjectionMatrix();
 snapshots.set(uid,snapshot());const rows=rankRows(ids,roster,snapshots,finishes,status.deadline);const markers=ids.map((id,i)=>{if(id===uid)return{id,x:state.x,z:state.z,yaw:state.yaw};const p=peers.get(id),s=snapshots.get(id);if(p)return{id,x:p.object.position.x,z:p.object.position.z,yaw:p.object.rotation.y};if(s)return{id,x:s.x,z:s.z,yaw:s.yaw};if(elapsed<0){const s=spawn(map,i);return{id,x:s.x,z:s.z,yaw:s.yaw}}return null}).filter(Boolean);
 if(!resultShown){let notice='';const count=finishes.size,winner=rows.find(p=>p.finishMs!==null),latest=rows.filter(p=>p.finishMs!==null).at(-1);if(sharedResult!==null||status.done)notice='RACE COMPLETE · Menyinkronkan hasil…';else if(finishedAt!==null)notice='FINISH! · '+count+'/'+ids.length+' selesai · '+Math.ceil(status.remaining/1000)+'s';else if(latest)notice=latest.name+' FINISH! · '+count+'/'+ids.length+' · '+Math.ceil(status.remaining/1000)+'s';hud.update({state,rank:rows.find(p=>p.id===uid)?.rank||1,markers,notice})}
 if(network&&!resultShown){if(finishedAt!==null&&!finishAck)publishFinish(t);if(t-sendAt>=100&&sharedResult===null){sendAt=t;network.publish(snapshot()).catch(e=>{if(active&&sharedResult===null)onError(e)})}if(status.done&&(finishedAt===null||finishAck||elapsed>=status.deadline+2000))finalize(status.deadline,t)}
 if(!resultShown&&((network&&sharedResult!==null)||(!network&&status.done))){resultShown=true;hud.results(rankRows(ids,roster,snapshots,finishes,network?sharedResult:status.deadline,true))}
 ctx.renderer.render(ctx.scene,ctx.camera)}
 frame=requestAnimationFrame(tick);return {hasResults:()=>resultShown,dispose(){active=false;cancelAnimationFrame(frame);unsubscribe();input.dispose();network?.close().catch(()=>{});ctx.dispose()}}
}
