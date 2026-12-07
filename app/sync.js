/* UCI Occidente · Datos compartidos entre equipos (bodega y UCI) a través de api.php en el servidor.
 * - Cada equipo sigue guardando en su navegador (funciona sin internet) y cada pocos segundos se sincroniza.
 * - Mezcla de 3 vías por registro: lo que cambió aquí desde la última sincronización gana; lo que cambió en otro equipo se trae.
 *   Movimientos, préstamos, cierres, pedidos e insumos se mezclan por id; conteos, camas y ajustes por clave.
 * - Solo funciona en la página publicada (https). Abierta como archivo, la app sigue local como antes.
 * - Dos claves: la del personal (Modo fácil) y la del coordinador (todo lo demás). El servidor dice el rol en cada respuesta.
 *   Con la del personal, los insumos, plantillas y ajustes del coordinador siempre se toman del servidor.
 */
(function(){
'use strict';
const API='./api.php',KEY='uci_sync_clave_v1',BASE='uci_sync_base_v1',STAFF='uci_sync_clave_personal_v1',ROLE='uci_sync_rol_v1';
const SOLO_COORD=['catalog','templateOverrides','epoch','monthReviews'],AJUSTES_PERSONAL=['autoDaily','envioUnits'];
const LOCAL_ONLY=new Set(['undo','operator','savedAt']);
const K=()=>window.UciInventory?._core;
const enabled=/^https?:$/.test(location.protocol)&&!/^(localhost|127\.)/.test(location.hostname)||/[?&]sync=1/.test(location.search);
let rol=get(ROLE)||'',clave=get(KEY)||'',ver=-1,H=null,busy=false,again=false,applying=false,status='busy',needKey=false,synced=false,off=false,timer=null;
function get(k){try{return localStorage.getItem(k)}catch{return null}}
function put(k,v){try{localStorage.setItem(k,v)}catch(e){console.warn('sync: sin espacio para la base',e)}}
try{const b=JSON.parse(get(BASE)||'null');if(b&&b.h){ver=b.ver;H=b.h}}catch{}

/* ---------- huellas (hash corto) ---------- */
function hs(str){let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (h2>>>0).toString(36)+(h1>>>0).toString(36)}
const J=v=>JSON.stringify(v);
const isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const byId=a=>Array.isArray(a)&&a.length>0&&a.every(x=>isObj(x)&&x.id!=null);
const strip=st=>{const o={};for(const k of Object.keys(st))if(!LOCAL_ONLY.has(k))o[k]=st[k];return o};
// huellas de cada registro: ruta → hash
function hashes(st){const h={};const walk=(path,v,depth)=>{if(byId(v)){for(const x of v)h[path+'#'+x.id]=hs(J(x));h[path+'#']='a';return}
  if(isObj(v)&&depth<2){for(const k of Object.keys(v))walk(path+'.'+k,v[k],depth+1);h[path+'.']='o';return}h[path]=hs(J(v))};
  for(const k of Object.keys(st))if(!LOCAL_ONLY.has(k))walk(k,st[k],0);return h}

/* ---------- mezcla de 3 vías: L = este equipo, R = servidor, H = huellas de la última sincronización ---------- */
function merge(L,R,first){
  const inBase=p=>!!H&&(H[p]!==undefined||H[p+'#']!==undefined||H[p+'.']!==undefined);
  function mv(path,l,r,depth,hasL,hasR){
    if(!hasL&&!hasR)return {keep:false};
    if(hasL&&!hasR){if(first||!inBase(path))return {v:l,keep:true};               // nuevo aquí
      return H[path]!==undefined&&hs(J(l))!==H[path]?{v:l,keep:true}:{keep:false}} // otro equipo lo borró
    if(!hasL&&hasR){if(first||!inBase(path))return {v:r,keep:true};               // nuevo en otro equipo
      return H[path]!==undefined&&hs(J(r))!==H[path]?{v:r,keep:true}:{keep:false}} // aquí se borró
    if(Array.isArray(l)&&Array.isArray(r)){
      if(byId(l)||byId(r))return {v:mergeIds(path,l,r),keep:true};
      if((l.length||r.length)&&[...l,...r].every(isObj))return {v:unionJson(l,r),keep:true}}
    else if(isObj(l)&&isObj(r)&&depth<2){const o={};for(const k of new Set([...Object.keys(r),...Object.keys(l)])){const x=mv(path+'.'+k,l[k],r[k],depth+1,k in l,k in r);if(x.keep)o[k]=x.v}return {v:o,keep:true}}
    if(first)return {v:r,keep:true};
    const hb=H?.[path];if(hb===undefined)return {v:r,keep:true};
    return {v:hs(J(l))!==hb?l:r,keep:true}}
  function mergeIds(path,l,r){const res=new Map(r.map(x=>[String(x.id),x]));const inL=new Set();
    for(const x of l){const id=String(x.id);inL.add(id);if(first){if(!res.has(id))res.set(id,x);continue}
      const hb=H?.[path+'#'+id];if(hb===undefined){if(!res.has(id))res.set(id,x);continue}   // nuevo aquí (o ya estaba igual allá)
      if(hs(J(x))!==hb)res.set(id,x)}                                                       // cambiado aquí: gana
    if(!first&&H)for(const [id,x] of [...res])if(!inL.has(id)){const hb=H[path+'#'+id];if(hb!==undefined&&hb===hs(J(x)))res.delete(id)} // borrado aquí
    return [...res.values()]}
  function unionJson(l,r){const seen=new Set(),o=[];for(const x of [...r,...l]){const s=J(x);if(seen.has(s))continue;seen.add(s);o.push(x)}return o.sort((a,b)=>String(a.time||'').localeCompare(String(b.time||'')))}
  const out={};for(const k of new Set([...Object.keys(R||{}),...Object.keys(L)])){if(LOCAL_ONLY.has(k))continue;const x=mv(k,L[k],R?.[k],0,k in L,!!R&&k in R);if(x.keep)out[k]=x.v}
  return out}

/* ---------- reinicio general: el servidor trae una marca nueva (epoch) → este equipo deja en 0 sus movimientos, conteos, camas, préstamos y pedidos.
   Se conservan los insumos, precios y plantillas. Lo anterior queda guardado en este equipo en «uci_antes_de_reinicio». ---------- */
const WIPE=()=>({counts:{},moves:[],requests:[],supports:{},occupancy:{},bedPlans:{},audit:[],closings:[],loans:[],supplyOrders:[],monthReviews:{}});
function wipe(k,epoch){const old=k.st;try{localStorage.setItem('uci_antes_de_reinicio',JSON.stringify(old))}catch{}
  const s={...old,...WIPE(),undo:[],epoch,settings:{...(old.settings||{})}};delete s.settings.envioUnits;delete s.settings.autoDaily;
  applying=true;try{k.st=s;k.persist()}finally{applying=false}}

/* ---------- personal: lo del coordinador siempre viene del servidor (así nunca queda una diferencia que se reenvíe) ---------- */
function serverRules(L,R){const o={...L};for(const k of SOLO_COORD){if(k in R)o[k]=R[k];else delete o[k]}
  const s={...(R.settings||{})};for(const k of AJUSTES_PERSONAL){if(L.settings&&k in L.settings)s[k]=L.settings[k];else delete s[k]}o.settings=s;return o}

/* ---------- ciclo ---------- */
function setStatus(s){if(s===status)return;status=s;window.dispatchEvent(new CustomEvent('uci:sync-status',{detail:{status}}))}
async function call(method,body){const r=await fetch(API+(method==='GET'?'?ver='+ver+'&t='+Date.now():''),{method,headers:{'X-Clave':clave,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store'});
  if(r.status===401){needKey=true;setStatus('busy');window.dispatchEvent(new CustomEvent('uci:sync-changed'));throw Object.assign(new Error('clave'),{quiet:true})}
  if(r.status===503||r.status===404){off=true;throw Object.assign(new Error('sin servidor'),{quiet:true})}
  const j=await r.json().catch(()=>null);if(j?.rol&&j.rol!==rol){rol=j.rol;put(ROLE,rol);window.dispatchEvent(new CustomEvent('uci:rol',{detail:{rol}}))}if(r.status===409)return {conflict:true};if(!r.ok||!j?.ok)throw new Error(j?.error||('HTTP '+r.status));return j}
async function sync(){if(!enabled||off||!clave||needKey)return;const k=K();if(!k?.st)return;if(busy){again=true;return}busy=true;
  try{setStatus(status==='offline'?'offline':'busy');
    const j=await call('GET');let local=k.st,first=ver<0||!H;
    if(j.state?.epoch&&j.state.epoch!==local.epoch){wipe(k,j.state.epoch);local=k.st;first=true;H=null}   // se reinició todo desde el servidor
    let merged,remoteHash=null;
    if(j.same)merged=strip(local);
    else{const R=j.state;if(!R){merged=strip(local)}else{merged=merge(rol==='personal'?serverRules(strip(local),R):strip(local),R,first);remoteHash=hs(J(R))}}
    const mh=hs(J(merged)),lh=hs(J(strip(local)));
    if(mh!==lh){applying=true;try{const keep={undo:local.undo,operator:local.operator};k.st={...merged,...keep};k.persist()}finally{applying=false}
      if(document.querySelector('#inventoryView:not([hidden])'))try{k.render()}catch{}
      window.dispatchEvent(new CustomEvent('uci:sync-changed'))}
    const newH=hashes(merged);
    const changedVsBase=!H||Object.keys(newH).length!==Object.keys(H).length||Object.keys(newH).some(p=>H[p]!==newH[p]);
    const needPush=j.same?changedVsBase:(remoteHash===null||mh!==remoteHash);
    if(needPush){const p=await call('POST',{base:j.ver,state:merged});if(p.conflict){again=true;return}ver=p.revertido?-1:p.ver;if(p.revertido)again=true}else ver=j.ver;
    H=newH;put(BASE,J({ver,h:H}));synced=true;setStatus('ok');
    if(!j.same||needPush)window.dispatchEvent(new CustomEvent('uci:sync-changed'));
  }catch(e){if(!e.quiet){console.warn('sync',e);setStatus('offline')}}
  finally{busy=false;if(again){again=false;setTimeout(sync,400)}}}
function soon(ms=1200){clearTimeout(timer);timer=setTimeout(sync,ms)}
window.addEventListener('uci:saved',()=>{if(!applying)soon()});
window.addEventListener('online',()=>soon(200));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')soon(200)});
setInterval(()=>{if(document.visibilityState==='visible')sync()},15000);
async function setKey(v){clave=String(v||'').trim();needKey=false;off=false;put(KEY,clave);try{await call('GET');ver=ver;soon(50);return true}catch(e){if(needKey){put(KEY,'');clave='';}return !needKey}}
// 🔑 Entrar como coordinador en este equipo (guarda la clave del personal para volver a ella al salir)
async function loginCoord(v){v=String(v||'').trim();if(!v)return false;
  if(!enabled||off)return true;                                   // sin servidor (archivo local): no hay roles
  try{const r=await fetch(API+'?ver=-2&t='+Date.now(),{headers:{'X-Clave':v},cache:'no-store'});const j=await r.json().catch(()=>null);
    if(!r.ok||j?.rol!=='coordinador')return false;
    if(rol!=='coordinador'&&clave)put(STAFF,clave);
    clave=v;put(KEY,v);needKey=false;rol='coordinador';put(ROLE,rol);window.dispatchEvent(new CustomEvent('uci:rol',{detail:{rol}}));soon(50);return true}
  catch(e){return false}}
function logoutCoord(){const s=get(STAFF);if(!s)return false;clave=s;put(KEY,s);put(STAFF,'');rol='personal';put(ROLE,rol);
  window.dispatchEvent(new CustomEvent('uci:rol',{detail:{rol}}));soon(50);return true}
function start(){if(!enabled)return;if(!clave){fetch(API+'?ver=-2',{cache:'no-store'}).then(r=>{if(r.status===401){needKey=true;window.dispatchEvent(new CustomEvent('uci:sync-changed'))}else off=true}).catch(()=>{});return}soon(300)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(start,400));else setTimeout(start,400);
window.UciSync={get rol(){return enabled&&!off?rol:'coordinador'},isCoord:()=>!(enabled&&!off)||rol==='coordinador',canLogout:()=>!!get(STAFF),loginCoord,logoutCoord,get enabled(){return enabled&&!off},get status(){return status},get synced(){return synced||!enabled||off},needKey:()=>enabled&&!off&&needKey,setKey,sync:()=>sync(),_merge:merge,_hashes:hashes,_setH:h=>{H=h}};
})();
