import {geometry,atDistance} from './map-core.mjs?v=7';
import {LAPS} from './catalog.mjs?v=7';
const $=id=>document.getElementById(id), palette=['#59caff','#ff926d','#bd9dff','#ffda67','#f18bca','#72e0c1'];
export function makeRaceHud(map,uid,ids){
 const canvas=$('minimap'),g=canvas.getContext('2d'),W=canvas.width,H=canvas.height;const route=map.points?geometry(map):null,min=Math.min(map.rx,map.rz),b=route?.bounds;const cx=b?(b.minX+b.maxX)/2:0,cz=b?(b.minZ+b.maxZ)/2:0;const factor=route?Math.min((W-42)/(b.maxX-b.minX+map.width),(H-42)/(b.maxZ-b.minZ+map.width)):Math.min((W/2-21)/(map.rx*(1+map.width/2/min)),(H/2-21)/(map.rz*(1+map.width/2/min)));const project=(x,z)=>[W/2+(x-cx)*factor,H/2-(z-cz)*factor];
 const color=id=>id===uid?'#e1ff49':palette[ids.filter(v=>v!==uid).indexOf(id)%palette.length]||'#59caff';
 $('result').hidden=true;$('finishNotice').hidden=true;$('exitRace').disabled=false;$('exitRace').hidden=false;$('countdown').textContent='';$('mapName').textContent=map.name;$('lapTotal').textContent='/ '+LAPS;$('positionTotal').textContent='/ '+ids.length;$('resultList').replaceChildren();
 function drawMap(markers){
 if(!g)return;g.clearRect(0,0,W,H);g.save();if(route){g.beginPath();route.points.forEach((p,i)=>{const [x,y]=project(...p);i?g.lineTo(x,y):g.moveTo(x,y)});g.closePath();g.lineJoin='round';g.strokeStyle='#b9c7d5';g.lineWidth=map.width*factor+3;g.stroke();g.strokeStyle='#455361';g.lineWidth=Math.max(2,map.width*factor);g.stroke();const p=atDistance(route,0),a=project(p.x+p.tz*map.width/2,p.z-p.tx*map.width/2),b=project(p.x-p.tz*map.width/2,p.z+p.tx*map.width/2);g.beginPath();g.moveTo(...a);g.lineTo(...b);g.strokeStyle='#fff';g.lineWidth=2;g.stroke()}else{g.translate(W/2,H/2);
 const r=map.width/(2*min);const ellipse=(f,fill)=>{g.beginPath();g.ellipse(0,0,map.rx*factor*f,map.rz*factor*f,0,0,Math.PI*2);g.fillStyle=fill;g.fill()};
 ellipse(1+r+.035,'#b9c7d5');ellipse(1+r,'#455361');ellipse(1-r,'#b9c7d5');ellipse(1-r-.035,'#172430');
 g.beginPath();g.ellipse(0,0,map.rx*factor,map.rz*factor,0,0,Math.PI*2);g.strokeStyle='#c7d3de70';g.lineWidth=1.4;g.setLineDash([5,7]);g.stroke();g.setLineDash([]);
 const left=map.rx*factor*(1-r),wide=map.rx*factor*2*r;for(let i=0;i<6;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'#17202a':'#fff';g.fillRect(left+wide*i/6,-4+j*4,wide/6+.2,4)}
 }g.restore();
 for(const p of markers.slice().sort((a,b)=>Number(a.id===uid)-Number(b.id===uid))){const [x,y]=project(p.x,p.z);g.save();g.translate(x,y);if(p.id===uid){g.rotate(p.yaw||0);g.beginPath();g.moveTo(0,-11);g.lineTo(8,8);g.lineTo(0,4);g.lineTo(-8,8);g.closePath()}else{g.beginPath();g.arc(0,0,6,0,Math.PI*2)}g.fillStyle=color(p.id);g.strokeStyle='#0c1420';g.lineWidth=3;g.stroke();g.fill();g.restore()}
 }
 function update({state,rank,markers,notice}){$('lap').textContent=Math.min(LAPS,state.lap+1);$('position').textContent=rank;$('speed').textContent=Math.round(Math.abs(state.speed)*3.6);$('speedArc').setAttribute('stroke-dashoffset',String(100-Math.min(100,Math.abs(state.speed)*3.6/160*100)));$('boost').style.width=(state.energy*100)+'%';$('finishNotice').hidden=!notice;if(notice)$('finishNotice').textContent=notice;drawMap(markers)}
 function results(rows){const list=$('resultList');list.replaceChildren();const own=rows.find(r=>r.id===uid);$('resultSummary').textContent=own?.finishMs!==null&&own?'Kamu finis di posisi '+own.rank+' dari '+rows.length+' pemain.':'Kamu belum menyelesaikan balapan.';
 for(const p of rows){const row=document.createElement('div');row.className='result-row'+(p.id===uid?' you':'')+(p.rank===1&&p.finishMs!==null?' winner':'');const rank=document.createElement('span');rank.className='rank';rank.textContent=p.finishMs===null?'—':String(p.rank).padStart(2,'0');const name=document.createElement('span');name.className='racer-name';name.textContent=p.name+(p.id===uid?' (YOU)':'');const status=document.createElement('span');status.className='racer-status';status.textContent=p.finishMs===null?'DNF':p.rank===1?'WINNER':'FINISHED';row.append(rank,name,status);list.append(row)}
 $('finishNotice').hidden=true;$('countdown').textContent='';$('exitRace').hidden=true;$('result').hidden=false}
 return {update,results}
}
