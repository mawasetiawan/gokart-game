// Local, account-scoped encrypted vault. Never sends a token to Firebase or the repository.
const prefix='mawa.gokart.github-vault.v1.';
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=a=>btoa(String.fromCharCode(...a));
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const random=n=>crypto.getRandomValues(new Uint8Array(n));
export function createTokenVault(uid,storage=localStorage){
 const name=prefix+uid, aad=enc.encode(name+':mawasetiawan/gokart-game');
 let key=null,salt=null,generation=0;
 async function unlock(pattern){
   const g=++generation;key=null;salt=null;
   let record=null;const raw=storage.getItem(name);
   if(raw){record=JSON.parse(raw);if(record.v!==1||typeof record.salt!=='string'||typeof record.iv!=='string'||typeof record.data!=='string')throw Error('Vault tidak valid. Gunakan Forget Token.')}
   const nextSalt=record?bytes(record.salt):random(16);
   if(nextSalt.length!==16)throw Error('Vault salt tidak valid.');
   const material=await crypto.subtle.importKey('raw',enc.encode(pattern.join(',')),'PBKDF2',false,['deriveKey']);
   const nextKey=await crypto.subtle.deriveKey({name:'PBKDF2',salt:nextSalt,iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   if(g!==generation)throw Error('Vault locked');
   key=nextKey;salt=nextSalt;
   if(!record)return '';
   const iv=bytes(record.iv);if(iv.length!==12)throw Error('Vault IV tidak valid.');
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv,additionalData:aad},key,bytes(record.data));
   if(g!==generation)throw Error('Vault locked');
   return dec.decode(clear);
 }
 async function save(token){if(!key||!salt)throw Error('Buka ulang pattern untuk menyimpan token.');const g=generation,iv=random(12),currentSalt=salt;const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,enc.encode(token));if(g!==generation)throw Error('Vault locked');storage.setItem(name,JSON.stringify({v:1,salt:b64(currentSalt),iv:b64(iv),data:b64(new Uint8Array(encrypted))}))}
 function forget(){storage.removeItem(name)}
 function lock(){generation++;key=null;salt=null}
 return {unlock,save,forget,lock,has(){return !!storage.getItem(name)}}
}
