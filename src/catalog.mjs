const initial={"id":"junior","name":"Junior","model":"assets/karts/junior_but_the_joke_is_better.glb","scale":3.1,"yaw":3.141592653589793,"maxSpeed":28,"accel":12,"turn":1.8,"boostSpeed":40};
export const KARTS=[{...initial}];
export const MANIFEST='assets/karts/catalog.json';
export const assetPath=/^assets\/karts\/[a-zA-Z0-9_.-]+\.(glb|png|jpg|jpeg|webp)$/;
export function validateManifest(data){if(data?.version!==1||!Array.isArray(data.karts)||data.karts.length<1||data.karts.length>60)throw Error('Katalog tidak valid (1–60 kart)');const ids=new Set();const karts=data.karts.map(k=>{if(!k||!(/^[a-z0-9][a-z0-9-]{0,39}$/).test(k.id)||ids.has(k.id)||typeof k.name!=='string'||!k.name.trim()||k.name.length>60||!assetPath.test(k.model)||!k.model.endsWith('.glb')||(k.thumbnail&&(!assetPath.test(k.thumbnail)||k.thumbnail.endsWith('.glb'))))throw Error('Lengkapi nama dan GLB untuk setiap kart');ids.add(k.id);for(const [key,min,max] of [['scale',.4,8],['yaw',-Math.PI*2,Math.PI*2],['maxSpeed',5,60],['accel',2,35],['turn',.3,4],['boostSpeed',5,75]])if(!Number.isFinite(k[key])||k[key]<min||k[key]>max)throw Error('Invalid '+key);if(k.boostSpeed<k.maxSpeed)throw Error('Boost speed harus >= top speed');return {...k,name:k.name.trim()}});return {version:1,karts}}
export function setCatalog(data){const result=validateManifest(data);KARTS.splice(0,KARTS.length,...result.karts);return result}
export async function loadCatalog(){try{const r=await fetch(MANIFEST,{cache:'no-store'});if(!r.ok)throw Error('Catalog HTTP '+r.status);return setCatalog(await r.json())}catch(e){console.warn('Using last valid kart catalog',e);return {version:1,karts:[...KARTS]}}}
export const MAPS=[{id:'meadow',name:'Meadow Circuit',sub:'FAST / GREEN HILLS',rx:38,rz:25,width:11,ground:0x62934c,road:0x4a515a,sky:0x9bd6f3},{id:'canyon',name:'Canyon Loop',sub:'TECHNICAL / DESERT',rx:32,rz:39,width:10,ground:0xc9a06d,road:0x5d5050,sky:0xf0c69d}];
export const LAPS=3;
import {MAP_PATH,validateMaps} from './map-core.mjs?v=7';
const BUILTIN_MAPS=[...MAPS];
export function setMaps(data){const v=validateMaps(data);MAPS.splice(0,MAPS.length,...BUILTIN_MAPS,...v.maps);return v}
export async function loadMaps(){try{const r=await fetch(MAP_PATH,{cache:'no-store'});if(!r.ok)throw Error('Map catalog HTTP '+r.status);return setMaps(await r.json())}catch(e){console.warn('Using last valid maps',e);return {version:1,maps:MAPS.filter(m=>m.points)}}}
