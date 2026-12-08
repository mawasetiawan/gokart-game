// Protocol stays within the existing Firebase progress range [0,12].
// [0,11.99] = live checkpoint progress; (11.99,12] = completed race, encoded elapsed milliseconds.
// Descending finish values therefore sort by earliest completion, independent of packet arrival.
// A fixed roster and shared server-adjusted clock define the result for every active participant.
export const RACE_LIMIT_MS=600000, FINISH_GRACE_MS=30000, LIVE_MAX=11.99;
const FINISH_SCALE=100000000, TAU=Math.PI*2;
export function encodeFinish(ms){return 12-Math.max(0,Math.min(RACE_LIMIT_MS,Math.round(ms)))/FINISH_SCALE}
export function decodeFinish(progress){if(!Number.isFinite(progress)||progress<=LIVE_MAX||progress>12)return null;const ms=Math.round((12-progress)*FINISH_SCALE);return ms>=0&&ms<=RACE_LIMIT_MS?ms:null}
export function liveProgress(s,map){if(map.points)return Math.max(0,Math.min(LIVE_MAX,s.progress||0));const theta=Math.atan2(s.z/map.rz,s.x/map.rx),base=s.gate*Math.PI/2;const delta=Math.atan2(Math.sin(theta-base),Math.cos(theta-base));return Math.max(0,Math.min(LIVE_MAX,s.lap*4+s.gate+Math.max(0,Math.min(.999,delta/(TAU/4)))))}
export function rankRows(ids,roster,snapshots,finish,deadline=Infinity,final=false){
 const rows=ids.map(id=>{const t=finish.get(id),valid=Number.isFinite(t)&&t<=deadline;return{id,name:roster[id]?.name||'Pemain',finishMs:valid?t:null,progress:snapshots.get(id)?.progress||0}});
 rows.sort((a,b)=>{if(a.finishMs!==null&&b.finishMs!==null)return a.finishMs-b.finishMs||a.id.localeCompare(b.id);if(a.finishMs!==null)return -1;if(b.finishMs!==null)return 1;return (final?0:b.progress-a.progress)||a.id.localeCompare(b.id)});
 return rows.map((p,i)=>({...p,rank:i+1}))
}
export function raceStatus(ids,finish,elapsed){const times=ids.map(id=>finish.get(id)).filter(Number.isFinite);const first=times.length?Math.min(...times):null;const deadline=Math.min(RACE_LIMIT_MS,first===null?RACE_LIMIT_MS:first+FINISH_GRACE_MS);const all=ids.length>0&&ids.every(id=>Number.isFinite(finish.get(id))&&finish.get(id)<=deadline);return {first,deadline,all,done:all||elapsed>=deadline,remaining:Math.max(0,deadline-elapsed)}}
