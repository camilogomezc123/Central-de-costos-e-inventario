/* UCI Occidente 3D · Conexión en vivo con Google Sheets + Costo mensual
 * - Lee el archivo «LISTADO DE INVENTARIO» a través del puente de solo lectura (google-apps-script/Codigo.gs).
 * - Cada pocos minutos trae el consumo diario de cada UCI y las cantidades sugeridas, y los aplica con el
 *   mismo importador del archivo de Excel (no duplica: reemplaza lo importado antes).
 * - Pestaña «💰 Costo mensual»: cruza el consumo con el precio por unidad de cada insumo, por mes y por UCI.
 *   Si cambias un precio o llega consumo nuevo de la hoja, el costo se recalcula solo.
 * La URL y la clave se guardan solo en este navegador (localStorage), nunca en el código.
 */
(function(){
'use strict';
const CFG_KEY='uci_sheet_sync_v1',STATE_KEY='uci_sheet_sync_state_v1';
const K=()=>window.UciInventory?._core;
const SEM=()=>window.UciSemanal;
const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Math.round(Number(n)||0).toLocaleString('es-CO');
const nf=n=>Number(n||0).toLocaleString('es-CO',{maximumFractionDigits:1});
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const monthName=ym=>{const [y,m]=ym.split('-');return MESES[Number(m)-1]+' '+y};
const prevMonth=ym=>{let [y,m]=ym.split('-').map(Number);m--;if(!m){m=12;y--}return y+'-'+String(m).padStart(2,'0')};
const load=(k,d)=>{try{return Object.assign({},d,JSON.parse(localStorage.getItem(k)||'{}'))}catch(e){return {...d}}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
let cfg=load(CFG_KEY,{url:'',key:'',minutes:5,auto:true,counts:false});
let state=load(STATE_KEY,{last:null,lastChange:null,hash:null,error:null,title:'',sheets:0});
let busySync=false,selMonth=null,selUnit='all';

/* ---------- lectura del puente ---------- */
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)+':'+s.length}
function validUrl(u){return /^https:\/\/script\.google(usercontent)?\.com\/.+/.test(u||'')}
async function fetchSheets(){
  if(!validUrl(cfg.url))throw new Error('La dirección debe ser la del puente de Apps Script (https://script.google.com/…/exec).');
  const sep=cfg.url.includes('?')?'&':'?';
  const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),45000);
  let res;try{res=await fetch(cfg.url+sep+'clave='+encodeURIComponent(cfg.key||'')+'&t='+Date.now(),{cache:'no-store',redirect:'follow',signal:ctl.signal})}
  catch(e){throw new Error(navigator.onLine?'No se pudo conectar con Google (revisa la URL y que la implementación tenga acceso «Cualquier persona»).':'Sin conexión a internet.')}
  finally{clearTimeout(t)}
  if(!res.ok)throw new Error('Google respondió con error '+res.status+'.');
  let data;try{data=await res.json()}catch(e){throw new Error('La respuesta no es del puente (¿la URL termina en /exec?).')}
  if(!data.ok)throw new Error(data.error||'El puente rechazó la consulta.');
  if(!Array.isArray(data.sheets))throw new Error('Respuesta sin hojas.');
  return data;
}
function userBusy(){
  if(document.querySelector('.modal-backdrop:not([hidden]),#uiGuide:not([hidden])'))return true;
  const a=document.activeElement;return !!(a&&a.matches?.('input,textarea,select,[contenteditable="true"]'));
}
async function sync(manual=false){
  if(busySync)return;if(!cfg.url||!cfg.key){if(manual)openConfig();return}
  if(!manual&&userBusy()){setTimeout(()=>sync(false),30000);return}
  const k=K(),sem=SEM();if(!k||!sem?.parseWorkbook||!sem?.applyImport)return;
  busySync=true;paintStatus('Consultando Google Sheets…');
  try{
    const data=await fetchSheets();
    const sheets=data.sheets.map(s=>({name:String(s.name||''),rows:(s.rows||[]).map(r=>Array.isArray(r)?r:[])}));
    const h=hash(JSON.stringify(sheets));
    state.last=new Date().toISOString();state.error=null;state.title=data.title||'';state.sheets=sheets.length;
    if(h!==state.hash||manual&&!k.st.moves.some(m=>m.source==='importado')){
      const parsed=sem.parseWorkbook(sheets);
      if(!parsed.consumption.length&&!parsed.targets.size)throw new Error('No se encontraron las hojas INVENTARIO ni las hojas de las UCI.');
      const prevView=k.view,prevLoc=k.location,keepLoans=parsed.loans.length?null:(k.st.loans||[]).filter(l=>l.source==='importado');
      sem.applyImport(parsed,{cons:true,targets:true,newItems:true,counts:!!cfg.counts,loans:!!parsed.loans.length});
      if(keepLoans?.length){const ids=new Set((k.st.loans||[]).map(l=>l.id));k.st.loans=(k.st.loans||[]).concat(keepLoans.filter(l=>!ids.has(l.id)))}
      k.view=prevView;k.location=prevLoc;k.persist();
      state.hash=h;state.lastChange=state.last;state.warnings=parsed.warnings.slice(0,6);state.cons=parsed.consumption.length;
      save(STATE_KEY,state);
      if(document.querySelector('#inventoryView:not([hidden])'))k.render();
      window.dispatchEvent(new CustomEvent('uci:saved'));window.dispatchEvent(new CustomEvent('uci:sheet-sync',{detail:{changed:true}}));
      window.UciUI?.toast?.('☁ Consumo actualizado desde Google Sheets');
    }else{save(STATE_KEY,state);window.dispatchEvent(new CustomEvent('uci:sheet-sync',{detail:{changed:false}}));if(manual)window.UciUI?.toast?.('☁ Sin cambios en la hoja')}
  }catch(e){state.error=e.message;state.lastError=new Date().toISOString();save(STATE_KEY,state);if(manual)alert('No se pudo actualizar: '+e.message)}
  finally{busySync=false;paintStatus();if(K()?.view==='costomes'&&document.querySelector('#inventoryView:not([hidden])'))renderCosto()}
}
function due(){if(!cfg.auto||!cfg.url||!cfg.key)return false;const last=state.last?Date.parse(state.last):0;return Date.now()-last>=Math.max(1,Number(cfg.minutes)||5)*60000}
setInterval(()=>{if(document.visibilityState==='visible'&&navigator.onLine&&due())sync(false)},60000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&due())sync(false)});
window.addEventListener('online',()=>{if(due())sync(false)});

/* ---------- revisión mensual: histórico de precios y variabilidad del costo ---------- */
const VAR_PCT=0.2;                       // se marca si el costo de un insumo cambia 20 % o más
const nextMonth=ym=>{let [y,m]=ym.split('-').map(Number);m++;if(m>12){m=1;y++}return y+'-'+String(m).padStart(2,'0')};
function priceBook(){const st=K().st;if(!st.priceMonths||typeof st.priceMonths!=='object')st.priceMonths={};return st.priceMonths}
function currentPrices(){const o={};for(const x of K().st.catalog||[]){const p=x.price;if(p!=null&&p!==''&&Number.isFinite(Number(p)))o[x.id]=Number(p)}return o}
// Guarda los precios vigentes de cada mes: al primer uso del mes («first») y los últimos («last»), con cada cambio.
function snapshotMonth(){const k=K();if(!k?.st)return {ym:null,isNew:false};const ym=k.date().slice(0,7),pb=priceBook(),now=currentPrices();let e=pb[ym],isNew=false,changed=false;
  if(!e){e=pb[ym]={first:now,last:{...now},opened:new Date().toISOString(),changes:[]};isNew=changed=true}
  else{for(const id of new Set([...Object.keys(e.last),...Object.keys(now)])){const a=e.last[id]??null,b=now[id]??null;if(a===b)continue;e.changes.push({id,date:k.date(),before:a,after:b});if(b==null)delete e.last[id];else e.last[id]=b;changed=true}}
  if(changed)k.persist();return {ym,isNew}}
// Precio con el que se valora un mes: el del mes (si quedó guardado); si no, el del mes siguiente más cercano; si no, el actual.
function priceFor(ym,id,x){const k=K(),cur=k.date().slice(0,7),pb=priceBook();
  if(ym>=cur){const p=x?.price;return p==null||p===''||!Number.isFinite(Number(p))?{p:null,hist:true}:{p:Number(p),hist:true}}
  if(pb[ym]&&id in pb[ym].last)return {p:pb[ym].last[id],hist:true};
  for(const m of Object.keys(pb).sort())if(m>ym&&id in pb[m].first)return {p:pb[m].first[id],hist:true};
  const p=x?.price;return {p:p==null||p===''||!Number.isFinite(Number(p))?null:Number(p),hist:false}}
function variability(by,ym){const M=by.get(ym),P=by.get(prevMonth(ym)),k=K();if(!M||!P)return null;
  const rows=[];const ids=new Set([...M.items.keys(),...P.items.keys()]);
  for(const id of ids){const a=M.items.get(id),b=P.items.get(id),x=k.getSku(id);
    const qc=a?.qty||0,qp=b?.qty||0,vc=a?.value||0,vp=b?.value||0,pc=a?.price??priceFor(ym,id,x).p,pp=b?.price??priceFor(prevMonth(ym),id,x).p;
    if(!vc&&!vp)continue;
    const d=vc-vp,pct=vp>0?d/vp:(vc>0?Infinity:0);
    const effQ=qp>0?vp*(qc/qp-1):vc,effP=d-effQ,dPrice=pp>0&&pc!=null?(pc-pp)/pp:0;
    const both=Math.abs(dPrice)>=0.005&&Math.min(Math.abs(effP),Math.abs(effQ))>=0.3*Math.abs(d);const cause=!qp?'nuevo':!qc?'sinuso':both?'ambos':Math.abs(dPrice)>=0.005&&Math.abs(effP)>=Math.abs(effQ)?'precio':'consumo';
    rows.push({id,name:x?.name||a?.name||b?.name||id,pres:x?.presentation||'',qc,qp,vc,vp,pc,pp,d,pct,effQ,effP,dPrice,cause})}
  const minAbs=Math.max(1,0.002*Math.max(M.total,P.total));
  const flagged=rows.filter(r=>(Math.abs(r.pct)>=VAR_PCT&&Math.abs(r.d)>=minAbs)||Math.abs(r.dPrice)>=0.005).sort((a,b)=>Math.abs(b.d)-Math.abs(a.d));
  const effP=rows.reduce((s,r)=>s+r.effP,0),effQ=rows.reduce((s,r)=>s+r.effQ,0);
  const units=new Map();for(const id of new Set([...M.units.keys(),...P.units.keys()])){const c=M.units.get(id)?.value||0,p=P.units.get(id)?.value||0;units.set(id,{c,p,d:c-p,pct:p>0?(c-p)/p:null})}
  return {rows,flagged,effP,effQ,units,total:M.total,prevTotal:P.total}}
const CAUSE={ambos:['⚖','Cambiaron el consumo y el precio'],precio:['💲','Cambió el precio'],consumo:['📦','Cambió el consumo'],nuevo:['🆕','No se usó el mes anterior'],sinuso:['⏸','No se usó este mes']};
const pctTxt=p=>p===Infinity?'nuevo':(p>0?'▲ ':'▼ ')+Math.abs(Math.round(p*100))+'%';
function variabilityHTML(by,ym,uname){const V=variability(by,ym),k=K(),cur=k.date().slice(0,7),pb=priceBook(),ch=(pb[ym]?.changes||[]).filter(c=>c.before!=null&&c.after!=null&&c.before!==c.after);
  if(!V)return `<h3 class="ss-h3">📈 Variación frente al mes anterior</h3><div class="inv-note">No hay consumo de ${esc(monthName(prevMonth(ym)))} para comparar.</div>`;
  const hist=Object.keys(pb).some(m=>m<=prevMonth(ym));
  return `<h3 class="ss-h3">📈 Variación frente a ${esc(monthName(prevMonth(ym)))}</h3>
  ${ym===cur?`<p class="ss-note ss-partial">⏳ ${esc(monthName(ym))} todavía no termina: la comparación es parcial. La revisión completa se hace sola el primer día del mes siguiente.</p>`:''}
  <div class="ss-kpis">
   <div class="ss-kpi"><small>Diferencia de costo</small><b class="${V.total-V.prevTotal>0?'up':'down'}">${V.total-V.prevTotal>=0?'+':'−'}${money(Math.abs(V.total-V.prevTotal))}</b><span>${money(V.prevTotal)} → ${money(V.total)}</span></div>
   <div class="ss-kpi"><small>Por cambio de consumo</small><b>${V.effQ>=0?'+':'−'}${money(Math.abs(V.effQ))}</b><span>se gastó más o menos cantidad</span></div>
   <div class="ss-kpi ${Math.abs(V.effP)>=1?'warn':''}"><small>Por cambio de precio</small><b>${V.effP>=0?'+':'−'}${money(Math.abs(V.effP))}</b><span>${hist?`${ch.length} cambios de precio registrados en el mes`:'aún no hay histórico de precios del mes anterior'}</span></div>
   <div class="ss-kpi ${V.flagged.length?'warn':''}"><small>Insumos con variación ≥ ${Math.round(VAR_PCT*100)}%</small><b>${V.flagged.length}</b><span>de ${V.rows.length} consumidos</span></div>
  </div>
  <div class="ss-uvar">${[...V.units.entries()].sort((a,b)=>Math.abs(b[1].d)-Math.abs(a[1].d)).map(([id,u])=>`<span class="ss-uv ${u.pct!=null&&Math.abs(u.pct)>=VAR_PCT?'hot':''}"><b>${esc(uname(id))}</b> ${u.pct==null?'nuevo':pctTxt(u.pct)} <small>${money(u.p)} → ${money(u.c)}</small></span>`).join('')}</div>
  ${V.flagged.length?`<div class="inv-table ss-var"><table><thead><tr><th>Insumo</th><th>Cantidad<br><small>antes → ahora</small></th><th>Precio por unidad<br><small>antes → ahora</small></th><th>Costo<br><small>antes → ahora</small></th><th>Variación</th><th>Causa principal</th></tr></thead><tbody>
   ${V.flagged.slice(0,40).map(r=>`<tr><td>${esc(r.name)}<small>${esc(r.pres)}</small></td><td>${nf(r.qp)} → <b>${nf(r.qc)}</b></td><td>${r.pp==null?'—':money(r.pp)} → <b class="${r.dPrice>0.004?'up':r.dPrice<-0.004?'down':''}">${r.pc==null?'—':money(r.pc)}</b>${Math.abs(r.dPrice)>=0.005?` <small class="${r.dPrice>0?'up':'down'}">${pctTxt(r.dPrice)}</small>`:''}</td><td>${money(r.vp)} → <b>${money(r.vc)}</b></td><td class="${r.d>0?'up':'down'}"><b>${pctTxt(r.pct)}</b><small>${r.d>=0?'+':'−'}${money(Math.abs(r.d))}</small></td><td>${CAUSE[r.cause][0]} ${CAUSE[r.cause][1]}</td></tr>`).join('')}
  </tbody></table></div>`:`<div class="inv-note">✓ Ningún insumo cambió su costo ${Math.round(VAR_PCT*100)}% o más frente al mes anterior.</div>`}
  ${ch.length?`<details class="ss-missing ss-pch"><summary>💲 ${ch.length} cambios de precio en ${esc(monthName(ym))}</summary><ul>${ch.slice(-60).reverse().map(c=>`<li>${esc(k.getSku(c.id)?.name||c.id)}: ${money(c.before)} → <b>${money(c.after)}</b> <small>(${esc(c.date)})</small></li>`).join('')}</ul></details>`:''}`}
// Revisión mensual automática: el primer uso de cada mes consulta la hoja, congela los precios del mes que terminó
// y avisa cuántos insumos variaron.
async function monthlyReview(){const k=K();if(!k?.st)return;const {ym,isNew}=snapshotMonth();if(!ym)return;
  const st=k.st;st.monthReviews=st.monthReviews||{};const done=prevMonth(ym);if(st.monthReviews[done])return;
  if(cfg.url&&cfg.key){try{await sync(false)}catch(e){}}
  const by=monthData(),V=variability(by,done);
  st.monthReviews[done]={at:new Date().toISOString(),total:V?.total??by.get(done)?.total??0,prevTotal:V?.prevTotal??null,flagged:V?.flagged.length??0,effP:V?.effP??0,effQ:V?.effQ??0};k.persist();
  if(by.get(done)?.lines)window.UciUI?.toast?.(`📊 Revisión mensual de costos de ${monthName(done)} lista: ${V?V.flagged.length+' insumos con variación ≥ '+Math.round(VAR_PCT*100)+'%':'sin mes anterior para comparar'}. Míralo en 💰 Costo mensual.`);
  if(isNew&&K()?.view==='costomes')renderCosto()}

/* ---------- costo mensual ---------- */
function monthData(){
  const k=K(),st=k.st,by=new Map();
  for(const m of st.moves){if(m.type!=='consumo_sala'&&m.type!=='consumo_paciente')continue;
    const d=k.recordDate(m)||'';const ym=d.slice(0,7);if(!/^\d{4}-\d{2}$/.test(ym))continue;
    const x=k.getSku(m.itemId),qty=Number(m.qty)||0;if(!qty)continue;
    const price=priceFor(ym,m.itemId,x).p;
    const conv=Number(m.conversionAtMovement)>0?Number(m.conversionAtMovement):(Number(x?.clinicalToStock)>0?Number(x.clinicalToStock):1);
    const value=price==null||!Number.isFinite(price)?null:qty*price/conv;
    let M=by.get(ym);if(!M){M={units:new Map(),items:new Map(),total:0,lines:0,noPrice:0,fromSheet:0,fromApp:0};by.set(ym,M)}
    let U=M.units.get(m.from);if(!U){U={value:0,lines:0,noPrice:0,items:new Map()};M.units.set(m.from,U)}
    for(const T of [M,U]){T.lines++;if(value==null)T.noPrice++;else T.value=(T.value||0)+value}
    if(value!=null){M.total+=value;if(m.source==='importado')M.fromSheet+=value;else M.fromApp+=value}
    for(const [map,key] of [[M.items,m.itemId],[U.items,m.itemId]]){let I=map.get(key);if(!I){I={id:key,name:x?.name||key,pres:x?.presentation||'',qty:0,value:0,price,noPrice:value==null};map.set(key,I)}I.qty+=qty;if(value!=null)I.value+=value}
  }
  return by;
}
function statusHTML(){
  if(!cfg.url||!cfg.key)return `<div class="ss-status off"><span class="ss-dot"></span><div><b>Google Sheets sin conectar.</b> El costo se calcula con el consumo registrado en la app o importado del archivo de Excel. Conecta la hoja para que se actualice solo.</div><button class="inv-btn" type="button" data-ss="config">☁ Conectar Google Sheets</button></div>`;
  const ago=t=>{if(!t)return 'nunca';const s=(Date.now()-Date.parse(t))/1000;return s<60?'hace un momento':s<3600?`hace ${Math.round(s/60)} min`:s<86400?`hace ${Math.round(s/3600)} h`:new Date(t).toLocaleString('es-CO',{dateStyle:'short',timeStyle:'short'})};
  const err=state.error&&(!state.last||Date.parse(state.lastError||0)>Date.parse(state.last));
  return `<div class="ss-status ${err?'err':'on'}"><span class="ss-dot"></span><div><b>${err?'⚠ No se pudo actualizar':'☁ Conectado a Google Sheets'}</b>${state.title?` · ${esc(state.title)}`:''}<br><small>Última consulta: ${ago(state.last)} · último cambio en la hoja: ${ago(state.lastChange)} · ${cfg.auto?`se revisa cada ${esc(cfg.minutes)} min mientras la app está abierta`:'actualización automática apagada'}${err?` · <span class="ss-errtxt">${esc(state.error)}</span>`:''}</small></div><button class="inv-btn" type="button" data-ss="now" ${busySync?'disabled':''}>${busySync?'Actualizando…':'↻ Actualizar ahora'}</button><button class="inv-btn secondary" type="button" data-ss="config">⚙</button></div>`;
}
function paintStatus(msg){const el=$('#ssStatus');if(!el)return;el.innerHTML=msg?`<div class="ss-status on"><span class="ss-dot spin"></span><div><b>${esc(msg)}</b></div></div>`:statusHTML()}
function renderCosto(){
  const k=K();if(!k)return;const body=k.el('invBody');if(!body)return;snapshotMonth();
  const by=monthData(),months=[...by.keys()].sort().reverse(),cur=k.date().slice(0,7);
  if(!selMonth||!by.has(selMonth))selMonth=by.has(cur)?cur:(months[0]||cur);
  const M=by.get(selMonth)||{units:new Map(),items:new Map(),total:0,lines:0,noPrice:0,fromSheet:0,fromApp:0},P=by.get(prevMonth(selMonth));
  const LOC=(k.LOC||[]).filter(l=>l.id!=='central'),uname=id=>LOC.find(l=>l.id===id)?.name||(id==='central'?'Bodega central':id);
  const rowsU=[...M.units.entries()].map(([id,U])=>({id,name:uname(id),...U})).sort((a,b)=>b.value-a.value);
  const max=Math.max(1,...rowsU.map(r=>r.value));
  const delta=P&&P.total>0?(M.total-P.total)/P.total:null;
  const src=selUnit==='all'?M.items:(M.units.get(selUnit)?.items||new Map());
  const items=[...src.values()].sort((a,b)=>b.value-a.value||b.qty-a.qty);
  const priced=items.filter(i=>!i.noPrice),missing=items.filter(i=>i.noPrice);
  const pctPriced=M.lines?Math.round(100*(M.lines-M.noPrice)/M.lines):0;
  body.innerHTML=`<div id="ssStatus">${statusHTML()}</div>
  <div class="ss-head"><label>Mes <select id="ssMonth">${(months.length?months:[cur]).map(m=>`<option value="${m}" ${m===selMonth?'selected':''}>${esc(monthName(m))}</option>`).join('')}</select></label>
   <p class="ss-note">Costo = cantidad consumida × precio por unidad del insumo (el que está en «Existencias → Precio por unidad»). Si cambias un precio, este cálculo cambia de inmediato.</p></div>
  <div class="ss-kpis">
   <div class="ss-kpi big"><small>Costo conocido de ${esc(monthName(selMonth))}</small><b>${money(M.total)}</b>${delta!=null?`<span class="${delta>0?'up':'down'}">${delta>0?'▲':'▼'} ${Math.abs(Math.round(delta*100))}% vs. ${esc(monthName(prevMonth(selMonth)))}</span>`:''}</div>
   <div class="ss-kpi"><small>Desde Google Sheets / archivo</small><b>${money(M.fromSheet)}</b></div>
   <div class="ss-kpi"><small>Registrado en la app (camas y área)</small><b>${money(M.fromApp)}</b></div>
   <div class="ss-kpi ${M.noPrice?'warn':''}"><small>Consumos con precio</small><b>${pctPriced}%</b><span>${M.noPrice?`${M.noPrice} registros sin precio no suman`:'todo tiene precio'}</span></div>
  </div>
  ${!M.lines?`<div class="inv-note">No hay consumos registrados en ${esc(monthName(selMonth))}. ${cfg.url?'Revisa que la hoja de cada UCI tenga el mes en el título y datos en los días.':'Conecta Google Sheets o importa el archivo en «Importar / exportar Excel».'}</div>`:`
  <h3 class="ss-h3">Costo por UCI</h3>
  <div class="ss-bars">${rowsU.map(r=>`<button type="button" class="ss-bar ${selUnit===r.id?'sel':''}" data-ssunit="${esc(r.id)}" data-help="Ver los insumos que más costaron en ${esc(r.name)}"><span class="ss-bn">${esc(r.name)}</span><span class="ss-bt"><i style="width:${Math.max(2,100*r.value/max)}%"></i></span><span class="ss-bv">${money(r.value)}</span><small>${r.lines} registros${r.noPrice?` · ${r.noPrice} sin precio`:''}</small></button>`).join('')}</div>
  ${variabilityHTML(by,selMonth,uname)}
  <h3 class="ss-h3">Insumos que más costaron ${selUnit==='all'?'(todas las UCI)':'· '+esc(uname(selUnit))} ${selUnit!=='all'?'<button type="button" class="inv-btn secondary ss-mini" data-ssunit="all">Ver todas</button>':''}</h3>
  <div class="inv-table"><table><thead><tr><th>Insumo</th><th>Presentación</th><th>Cantidad</th><th>Precio por unidad</th><th>Costo del mes</th><th>% del total</th></tr></thead><tbody>
   ${priced.slice(0,25).map(i=>`<tr><td>${esc(i.name)}</td><td>${esc(i.pres)}</td><td>${nf(i.qty)}</td><td>${money(i.price)}</td><td><b>${money(i.value)}</b></td><td>${M.total?Math.round(100*i.value/(selUnit==='all'?M.total:(M.units.get(selUnit)?.value||1))):0}%</td></tr>`).join('')||'<tr><td colspan="6">Ningún insumo consumido tiene precio todavía.</td></tr>'}
  </tbody></table></div>
  ${missing.length?`<details class="ss-missing" ${priced.length?'':'open'}><summary>⚠ ${missing.length} insumos consumidos sin precio (no suman al costo)</summary><p>Ponles precio en <button type="button" class="inv-btn secondary ss-mini" data-ss="prices">📦 Existencias → Precio por unidad</button> y el costo se actualiza solo.</p><ul>${missing.slice(0,60).map(i=>`<li>${esc(i.name)} <small>(${nf(i.qty)} ${esc(i.pres)})</small></li>`).join('')}</ul></details>`:''}`}`;
  bind(body);
}
function bind(body){
  body.querySelector('#ssMonth')?.addEventListener('change',e=>{selMonth=e.target.value;renderCosto()});
  body.querySelectorAll('[data-ssunit]').forEach(b=>b.onclick=()=>{selUnit=selUnit===b.dataset.ssunit?'all':b.dataset.ssunit;renderCosto()});
  bindStatus(body);
}
function bindStatus(root){root.addEventListener('click',e=>{const a=e.target.closest('[data-ss]')?.dataset.ss;if(!a)return;if(a==='now')sync(true);else if(a==='config')openConfig();else if(a==='prices'){const k=K();k.view='bodega';k.render()}})}

/* ---------- configuración ---------- */
function openConfig(){
  let m=$('#ssModal');
  if(!m){m=document.createElement('div');m.id='ssModal';m.className='modal-backdrop';m.hidden=true;m.innerHTML=`<div class="modal ss-modal" role="dialog" aria-labelledby="ssTitle"><button class="modal-close" type="button" data-ssc="close" aria-label="Cerrar">×</button>
   <div class="eyebrow">GOOGLE SHEETS EN VIVO</div><h2 id="ssTitle">Conectar la hoja de inventario</h2>
   <ol class="ss-steps"><li>En la hoja de Google: <b>Extensiones → Apps Script</b>. Pega el código del archivo <code>google-apps-script/Codigo.gs</code> y cambia <b>CLAVE</b>.</li>
   <li><b>Implementar → Nueva implementación → Aplicación web</b>. Ejecutar como: <i>Yo</i>. Acceso: <i>Cualquier persona</i>.</li>
   <li>Copia la URL que termina en <b>/exec</b> y pégala aquí con la misma clave.</li></ol>
   <label>URL del puente (/exec)<input id="ssUrl" type="url" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" /></label>
   <label>Clave<input id="ssKey" type="password" autocomplete="off" /></label>
   <div class="ss-row"><label class="inv-check"><input type="checkbox" id="ssAuto" />Actualizar sola cada</label><select id="ssMin"><option value="2">2 min</option><option value="5">5 min</option><option value="15">15 min</option><option value="60">1 hora</option></select></div>
   <label class="inv-check"><input type="checkbox" id="ssCounts" />Usar también la última EXISTENCIA de la hoja INVENTARIO como saldo de la bodega central</label>
   <p class="ss-note">La URL y la clave quedan guardadas solo en este navegador. La hoja PRESTAMOS no se lee (tiene nombres de personas).</p>
   <div class="ss-actions"><button type="button" class="inv-btn secondary" data-ssc="off">Desconectar</button><span></span><button type="button" class="inv-btn secondary" data-ssc="test">Probar</button><button type="button" class="inv-btn" data-ssc="save">Guardar y actualizar</button></div>
   <p id="ssMsg" class="ss-msg" role="status"></p></div>`;document.body.appendChild(m);
    m.addEventListener('click',async e=>{if(e.target===m)return close();const a=e.target.closest('[data-ssc]')?.dataset.ssc;if(!a)return;
      if(a==='close')return close();
      if(a==='off'){if(!confirm('¿Desconectar Google Sheets en este equipo? Los consumos ya importados se conservan.'))return;cfg={...cfg,url:'',key:''};save(CFG_KEY,cfg);state={last:null,lastChange:null,hash:null,error:null};save(STATE_KEY,state);close();refresh();return}
      const draft={...cfg,url:m.querySelector('#ssUrl').value.trim(),key:m.querySelector('#ssKey').value,auto:m.querySelector('#ssAuto').checked,minutes:Number(m.querySelector('#ssMin').value)||5,counts:m.querySelector('#ssCounts').checked};
      const msg=m.querySelector('#ssMsg');
      if(a==='test'){msg.textContent='Probando…';const old=cfg;cfg=draft;try{const d=await fetchSheets();msg.textContent=`✓ Conexión correcta: «${d.title}», ${d.sheets.length} hojas.`}catch(err){msg.textContent='✗ '+err.message}finally{cfg=old}return}
      if(a==='save'){if(!validUrl(draft.url)){msg.textContent='✗ La URL debe empezar por https://script.google.com/ y terminar en /exec.';return}if(!draft.key){msg.textContent='✗ Escribe la clave.';return}
        cfg=draft;save(CFG_KEY,cfg);state.hash=null;save(STATE_KEY,state);close();sync(true)}});
  }
  m.querySelector('#ssUrl').value=cfg.url||'';m.querySelector('#ssKey').value=cfg.key||'';m.querySelector('#ssAuto').checked=!!cfg.auto;m.querySelector('#ssMin').value=String(cfg.minutes||5);m.querySelector('#ssCounts').checked=!!cfg.counts;m.querySelector('#ssMsg').textContent='';
  m.hidden=false;setTimeout(()=>m.querySelector('#ssUrl').focus(),50);
  function close(){m.hidden=true}
}
function refresh(){const k=K();if(k?.view==='costomes')renderCosto();else paintStatus()}

/* ---------- registro ---------- */
function init(){
  const sem=SEM();if(sem){sem.views=sem.views||{};sem.views.costomes=renderCosto}
  window.addEventListener('uci:inventory:price',()=>{snapshotMonth();if(K()?.view==='costomes'&&document.querySelector('#inventoryView:not([hidden])'))renderCosto()});
  setTimeout(()=>{monthlyReview().catch(e=>console.error(e));if(cfg.auto&&cfg.url&&cfg.key&&due())sync(false)},4000);
  setInterval(()=>{if(document.visibilityState==='visible')monthlyReview().catch(()=>{})},10*60000);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.UciSheetSync={sync:()=>sync(true),openConfig,get config(){return {...cfg,key:cfg.key?'••••':''}},get state(){return {...state}},monthData,variability:ym=>variability(monthData(),ym),snapshotMonth,monthlyReview};
})();
