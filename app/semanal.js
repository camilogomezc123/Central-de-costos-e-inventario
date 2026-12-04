/* UCI Occidente 3D v8.6 — Trabajo semanal como en el archivo de Excel (semana de jueves a miércoles).
   Planilla semanal por UCI, cierre de bodega con pedido a la bodega principal y cuadre, préstamos,
   unidades y metas, e importación / exportación del archivo «LISTADO DE INVENTARIO». Sin librerías. */
(function(){
'use strict';
const K=()=>window.UciInventory?._core;
const UI=()=>window.UciUI;
const $=s=>document.querySelector(s);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
const nf=v=>Number(v||0).toLocaleString('es-CO',{maximumFractionDigits:2});
const toast=m=>UI()?.toast?.(m);
const uid=p=>p+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
const num=v=>{if(v===null||v===undefined||v==='')return null;if(typeof v==='number')return Number.isFinite(v)?v:null;const s=String(v).trim().replace(/\s/g,'');if(!s)return null;const x=Number(/^\d{1,3}(\.\d{3})+$/.test(s)?s.replace(/\./g,''):s.replace(',','.'));return Number.isFinite(x)?x:null};

/* ---------- Fechas: semana operativa de jueves a miércoles ---------- */
const D=iso=>new Date(iso+'T12:00:00Z'),ISO=d=>d.toISOString().slice(0,10);
const addDays=(iso,k)=>{const d=D(iso);d.setUTCDate(d.getUTCDate()+k);return ISO(d)};
const weekStart=iso=>{const d=D(iso);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+3)%7));return ISO(d)};
const weekDays=ws=>Array.from({length:7},(_,i)=>addDays(ws,i));
const dayIdx=iso=>(D(iso).getUTCDay()+3)%7;
const daysBetween=(a,b)=>Math.round((D(b)-D(a))/864e5);
const DL=['J','V','S','D','L','M','M'],DNAME=['jueves','viernes','sábado','domingo','lunes','martes','miércoles'];
const MES=['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
const dm=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7):'';
const dmy=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7)+'/'+iso.slice(0,4):'';
const weekLabel=ws=>`jueves ${dm(ws)} a miércoles ${dm(addDays(ws,6))}`;
const today=()=>K().date();

/* ---------- Datos comunes ---------- */
const SHEET_NAME={ucin:'UCIN',neuro:'NEUROVASCULAR',general:'GENERAL',respiratoria:'RESPIRATORIA',cardiovascular:'CARDIOVASCULAR','quir-rgica':'QUIRÚRGICA','torre-c':'TORRE C','torre-b':'TORRE B',administracion:'COORDINACIÓN - ADM.'};
const INV_COL={ucin:'UCIN',neuro:'NEUROVASCULAR',general:'GENERAL',respiratoria:'RESPIRATORIA',cardiovascular:'CARDIOVASCULAR','torre-c':'TORRE C','quir-rgica':'QUIRÚRGICA','torre-b':'TORRE B',administracion:'ADMINISTRATIVO'};
const FILE_ORDER=['ucin','neuro','general','respiratoria','cardiovascular','torre-c','quir-rgica','torre-b','administracion'];
const SHEET_UNIT={'UCIN':'ucin','NEUROVASCULAR':'neuro','NEURO':'neuro','GENERAL':'general','RESPIRATORIA':'respiratoria','CARDIOVASCULAR':'cardiovascular','QUIRURGICA':'quir-rgica','TORRE C':'torre-c','TORRE B':'torre-b','COORDINACION ADM':'administracion','COORDINACION':'administracion','ADMINISTRATIVO':'administracion','COORDINACION Y ADM':'administracion'};
const UNITS=()=>{const k=K();const list=[...k.SRC.units.map(u=>({id:u.id,name:u.name})),{id:'administracion',name:'Coordinación / Adm.'}];return FILE_ORDER.map(id=>list.find(u=>u.id===id)).filter(Boolean).concat(list.filter(u=>!FILE_ORDER.includes(u.id)))};
const unitName=id=>UNITS().find(u=>u.id===id)?.name||K().locate(id);
const items=()=>K().cat().filter(x=>x.kind==='almacen');
const isCons=m=>m.type==='consumo_sala'||m.type==='consumo_paciente';
const settings=()=>{const st=K().st;st.settings={planillaFromBodega:true,coverWeeks:1.5,...(st.settings||{})};return st.settings};
const envioStart=unit=>settings().envioUnits?.[unit]||null;
// ¿lo que gasta la UCI se descuenta de la bodega central? Sí (como el archivo), salvo en las UCI a las que la bodega ya les envía.
const takeFromCentral=(unit,d)=>{const s=envioStart(unit);if(s&&d>=s)return false;return !!settings().planillaFromBodega};
const valueOf=(x,q)=>{const p=x?.price;if(p==null||p===''||!Number.isFinite(Number(p)))return null;return q*Number(p)/(Number(x.clinicalToStock)>0?Number(x.clinicalToStock):1)};
const coll=name=>{const st=K().st;if(!Array.isArray(st[name]))st[name]=[];return st[name]};
function packOf(x){if(x.packSize)return x.packSize;const m=String(x.presentation||'').match(/x\s*(\d+(?:[.,]\d+)?)/i);return m?Number(m[1].replace(',','.')):null}
const emp=x=>String(x.presentation||'').trim().toLowerCase()||'unidad';
const unitLabel=x=>x.countUnit==='unidad'?'se cuenta en unidades sueltas':'se cuenta en '+emp(x);
function findItem(name){const c=clean(name);if(!c)return null;const all=K().st.catalog;return all.find(x=>clean(x.name)===c)||all.find(x=>x.aliases?.some(a=>clean(a)===c))||null}

function consIndex(from,to){const idx=new Map(),k=K();for(const m of k.st.moves){if(!isCons(m))continue;const d=k.recordDate(m);if(d<from||d>to)continue;const key=m.from+'|'+m.itemId+'|'+d;let e=idx.get(key);if(!e){e={sala:0,cama:0};idx.set(key,e)}const q=Number(m.qty)||0;if(m.type==='consumo_sala')e.sala+=q;else e.cama+=q}return idx}
const cv=(idx,u,i,d,f='sala')=>idx.get(u+'|'+i+'|'+d)?.[f]||0;
function weekCons(ws){const k=K(),from=ws,to=addDays(ws,6),r=new Map();for(const m of k.st.moves){if(!isCons(m))continue;const d=k.recordDate(m);if(d<from||d>to)continue;let e=r.get(m.itemId);if(!e){e={by:{},total:0};r.set(m.itemId,e)}const q=Number(m.qty)||0;e.by[m.from]=(e.by[m.from]||0)+q;e.total+=q}return r}
let avgCache=null;
function avgWeekly(){const k=K(),t=today(),ws0=weekStart(t),end=dayIdx(t)===6?ws0:addDays(ws0,-7);const key=end+'|'+k.st.moves.length+'|'+(k.st.savedAt||'');if(avgCache?.key===key)return avgCache.map;
  const weeks=[0,1,2,3].map(i=>addDays(end,-7*i)),tot=new Map();let withData=0;
  for(const w of weeks){const wc=weekCons(w);if(wc.size)withData++;for(const [id,e] of wc)tot.set(id,(tot.get(id)||0)+e.total)}
  const map=new Map();for(const x of items()){let avg=null,src='';if(withData){avg=(tot.get(x.id)||0)/withData;src=`promedio de ${withData} ${withData===1?'semana':'semanas'}`}else if(x.lastFullWeek){avg=Object.values(x.lastFullWeek).reduce((a,b)=>a+(Number(b)||0),0);src='última semana del archivo'}map.set(x.id,{avg,src})}
  avgCache={key,map};return map}
const suggested=avg=>avg>0?Math.ceil(avg*Number(settings().coverWeeks||1.5)):null;
function metaFlag(target,avg){if(!(avg>0))return '';if(target==null||target===0)return 'sinMeta';if(avg>=4*target||target>=25*avg)return 'unidades';if(target<avg)return 'corta';return ''}
const FLAG_TEXT={sinMeta:'Sin cantidad sugerida',unidades:'¿Unidades distintas? La meta y el consumo no cuadran',corta:'La cantidad sugerida no alcanza para 1 semana'};
function closingOf(ws,withImported){const list=coll('closings').filter(c=>c.week===ws&&(withImported||c.source!=='importado'));return list.sort((a,b)=>String(b.time||b.date).localeCompare(String(a.time||a.date)))[0]||null}
function typicalDaily(unit,item,beforeIso){const k=K(),from=addDays(beforeIso,-28);let s=0;for(const m of k.st.moves){if(m.from!==unit||m.itemId!==item||!isCons(m))continue;const d=k.recordDate(m);if(d>=from&&d<beforeIso)s+=Number(m.qty)||0}if(s>0)return s/28;const ref=k.getSku(item)?.lastFullWeek?.[unit];return ref>0?ref/7:0}
function plausible(unit,x,v,d){const typ=typicalDaily(unit,x.id,d);const when=`${DNAME[dayIdx(d)]} ${dm(d)}`;
  if(typ>0&&v>=10&&v>8*typ)return confirm(`¿Seguro? Anotaste ${nf(v)} de «${x.name}» para ${unitName(unit)} el ${when}.\n\nLo normal es ${nf(Math.round(typ*10)/10)} por día: esto es ${Math.round(v/typ)} veces más.\n\nAcepta solo si la cantidad es correcta.`);
  if(typ===0&&v>=50)return confirm(`¿Seguro? Anotaste ${nf(v)} de «${x.name}» para ${unitName(unit)} el ${when}, y esta UCI no suele gastar este insumo.\n\nAcepta solo si la cantidad es correcta.`);return true}
const rerender=()=>K().render();
const ins=n=>n+(n===1?' insumo':' insumos');

/* ================= 1. Planilla semanal por UCI ================= */
const P={ws:null,unit:null,q:'',onlyUsed:false};
function renderPlanilla(){const k=K(),t=today(),units=UNITS();P.ws=P.ws||weekStart(t);
  P.unit=units.some(u=>u.id===k.location)?k.location:(P.unit||'neuro');if(k.location!==P.unit){k.location=P.unit;const sel=k.el('invLocation');if(sel)sel.value=P.unit}
  const days=weekDays(P.ws),prevWs=addDays(P.ws,-7),idx=consIndex(prevWs,addDays(P.ws,6)),set=settings();
  const rows=items().filter(x=>!P.q||clean(x.name).includes(clean(P.q))).map(x=>{const vals=days.map(d=>cv(idx,P.unit,x.id,d));return {x,vals,tot:vals.reduce((a,b)=>a+b,0),prev:weekDays(prevWs).reduce((a,d)=>a+cv(idx,P.unit,x.id,d),0),cama:days.reduce((a,d)=>a+cv(idx,P.unit,x.id,d,'cama'),0)}});
  const shown=P.onlyUsed?rows.filter(r=>r.tot||r.prev):rows,anyCama=rows.some(r=>r.cama>0),filled=days.filter((d,i)=>rows.some(r=>r.vals[i]>0)).length;
  k.el('invBody').innerHTML=`<div class="inv-statrow"><div><small>UCI</small><strong>${esc(unitName(P.unit))}</strong></div><div><small>SEMANA</small><strong>${dm(P.ws)} – ${dm(addDays(P.ws,6))}</strong></div><div><small>DÍAS CON REGISTRO</small><strong>${filled} de 7</strong></div><div><small>INSUMOS USADOS</small><strong>${rows.filter(r=>r.tot>0).length}</strong></div></div>
  <div class="inv-note"><strong>Como la hoja de cada UCI en el archivo.</strong> Escribe lo que la UCI gastó cada día, de jueves a miércoles. Se guarda al salir de la casilla. Con <b>Enter</b> o las flechas <b>↑ ↓</b> pasas al insumo de arriba o de abajo. ${set.planillaFromBodega?'Lo que anotes se <b>descuenta de la bodega central</b>, porque las UCI toman directo de ella.':'Lo que anotes se descuenta de las existencias de la propia UCI.'}</div>
  <div class="inv-toolbar sem-tools"><label class="cross-field">UCI <select id="plUnit">${units.map(u=>`<option value="${u.id}" ${u.id===P.unit?'selected':''}>${esc(u.name)}</option>`).join('')}</select></label>
   <span class="sem-week"><button type="button" class="inv-btn secondary" id="plPrev" aria-label="Semana anterior">◀</button><b>${esc(weekLabel(P.ws))}</b><button type="button" class="inv-btn secondary" id="plNext" aria-label="Semana siguiente" ${P.ws>=weekStart(t)?'disabled':''}>▶</button>${P.ws!==weekStart(t)?'<button type="button" class="inv-btn secondary" id="plNow">Esta semana</button>':''}</span>
   <input id="plSearch" type="search" placeholder="Buscar insumo…" value="${esc(P.q)}" aria-label="Buscar insumo"/><label class="inv-check"><input type="checkbox" id="plUsed" ${P.onlyUsed?'checked':''}/>Solo insumos con consumo</label></div>
  <div class="inv-table sem-grid" data-nosearch><table><thead><tr><th>Insumo</th>${days.map((d,i)=>`<th class="n${d===t?' sem-today':''}"><span class="sem-dl">${DL[i]}</span> ${dm(d)}</th>`).join('')}<th class="n">Total semana</th><th class="n">Semana anterior</th>${anyCama?'<th class="n">Además, en camas</th>':''}</tr></thead>
  <tbody>${shown.map(({x,vals,tot,prev,cama})=>`<tr><td><b>${esc(x.name)}</b><small>${esc(unitLabel(x))}</small></td>${days.map((d,i)=>`<td class="n"><input class="pl-cell" type="number" inputmode="decimal" min="0" step="any" data-item="${esc(x.id)}" data-date="${d}" value="${vals[i]?+vals[i].toFixed(4):''}" ${d>t?'disabled title="Día futuro"':''} aria-label="${esc(x.name)}, ${DNAME[i]} ${dm(d)}"/></td>`).join('')}<td class="n"><b data-tot>${nf(tot)}</b></td><td class="n muted">${nf(prev)}</td>${anyCama?`<td class="n muted">${cama?nf(cama):'·'}</td>`:''}</tr>`).join('')||`<tr><td colspan="11">${P.onlyUsed?'Esta semana todavía no hay consumos. Desmarca «Solo insumos con consumo» para escribir.':'Ningún insumo coincide con la búsqueda.'}</td></tr>`}</tbody></table></div>
  <div class="inv-toolbar"><label class="inv-check"><input type="checkbox" id="plFromBodega" ${set.planillaFromBodega?'checked':''}/>Descontar de la bodega central lo que se anota en las planillas (como en el archivo actual)</label><button type="button" class="inv-btn secondary" id="plExcel">⬇ Descargar en el formato del archivo</button></div>`;
  const go=ws=>{P.ws=ws;rerender()};
  k.el('plUnit').onchange=e=>{k.location=e.target.value;rerender()};
  k.el('plPrev').onclick=()=>go(addDays(P.ws,-7));k.el('plNext').onclick=()=>go(addDays(P.ws,7));k.el('plNow')&&(k.el('plNow').onclick=()=>go(weekStart(t)));
  k.el('plSearch').oninput=e=>{P.q=e.target.value;rerender();const s=k.el('plSearch');s.focus();s.setSelectionRange(s.value.length,s.value.length)};
  k.el('plUsed').onchange=e=>{P.onlyUsed=e.target.checked;rerender()};
  k.el('plFromBodega').onchange=e=>{settings().planillaFromBodega=e.target.checked;k.persist();toast(e.target.checked?'Las planillas descontarán de la bodega central':'Las planillas descontarán de cada UCI');rerender()};
  k.el('plExcel').onclick=()=>exportWorkbook(4);
  k.el('invBody').querySelectorAll('.pl-cell').forEach(inp=>{inp.addEventListener('change',()=>commitCell(inp));inp.addEventListener('keydown',e=>{if(!['Enter','ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();const col=[...k.el('invBody').querySelectorAll(`.pl-cell[data-date="${inp.dataset.date}"]`)],i=col.indexOf(inp),nx=col[i+(e.key==='ArrowUp'?-1:1)];if(nx){nx.focus();nx.select()}else inp.blur()})});
}
function commitCell(inp,unitArg){const k=K(),st=k.st,unit=unitArg||P.unit,item=inp.dataset.item,d=inp.dataset.date,x=k.getSku(item);
  const cell=st.moves.filter(m=>m.type==='consumo_sala'&&m.from===unit&&m.itemId===item&&k.recordDate(m)===d),cur=cell.reduce((a,m)=>a+(Number(m.qty)||0),0);
  const reset=()=>{inp.value=cur?+cur.toFixed(4):''};const raw=inp.value.trim(),v=raw===''?0:num(raw);
  if(v===null||v<0){reset();k.notice('Escribe un número igual o mayor que cero.');return}
  if(Math.abs(v-cur)<1e-9)return;
  const own=cell.filter(m=>m.source==='planilla'||m.source==='importado'),other=cur-own.reduce((a,m)=>a+(Number(m.qty)||0),0);
  if(v<other-1e-9){reset();k.notice(`No se puede dejar en ${nf(v)}: ese día hay ${nf(other)} registrados desde «Consumo del área». Corrígelo allá o con «Deshacer».`);return}
  if(v>cur&&!plausible(unit,x,v,d)){reset();return}
  const removed=own.map(m=>({...m}));st.moves=st.moves.filter(m=>!own.includes(m));const added=[],q=+(v-other).toFixed(4);
  if(q>0){const m={id:uid('pl'),time:new Date().toISOString(),localDate:k.date(),actor:st.operator||'Sin identificar',unitPriceAtMovement:x?.price??null,conversionAtMovement:x?.clinicalToStock??1,serviceDate:d,type:'consumo_sala',source:'planilla',from:unit,to:null,itemId:item,qty:q};if(takeFromCentral(unit,d))m.takenFrom='central';st.moves.push(m);added.push(m.id)}
  k.pushUndo({label:`Planilla de ${unitName(unit)} ${dm(d)}: ${x?.name||item} ${nf(cur)} → ${nf(v)}`,moves:added,restore:removed});k.log('planilla',{unit,item,date:d,antes:cur,ahora:v});k.persist();k.head();
  const tr=inp.closest('tr');if(inp.classList.contains('pl-cell'))tr.querySelector('[data-tot]').textContent=nf([...tr.querySelectorAll('.pl-cell')].reduce((a,i)=>a+(num(i.value)||0),0));inp.classList.add('sem-saved');setTimeout(()=>inp.classList.remove('sem-saved'),900);
  if(settings().planillaFromBodega){const b=k.stock('central',item);if(b!==null&&b<0)k.notice(`Ojo: con este registro la bodega central queda en ${nf(b)} de «${x?.name}». Revisa el conteo en «Cierre y pedido».`)}}

/* ================= 2 y 3. Cierre semanal, pedido a bodega principal y cuadre ================= */
const C={ws:null,inputs:{},orders:{},q:'',filter:'all',recv:{}};
function countsInWeek(ws){const r=new Map(),k=K();for(const a of k.st.audit){if(a.action!=='conteo_fisico'||a.info?.loc!=='central')continue;const d=a.localDate||'';if(d<ws||d>addDays(ws,6))continue;const prev=r.get(a.info.item);r.set(a.info.item,{date:d,before:prev?prev.before:a.info.anterior,value:a.info.nuevo})}return r}
function cierreRows(){const k=K(),ws=C.ws,cl=closingOf(ws),wc=weekCons(ws),avg=avgWeekly(),cnt=countsInWeek(ws);
  return items().map(x=>{const saved=cl?.rows.find(r=>r.id===x.id);let expected,counted=null,source='';
    if(saved){expected=saved.expected;counted=saved.counted}else if(cnt.has(x.id)){const c=cnt.get(x.id);expected=c.before??null;counted=c.value;source=`Contado el ${dm(c.date)}`}else expected=k.stock('central',x.id);
    if(C.inputs[x.id]!==undefined)counted=C.inputs[x.id];
    const target=x.target??null,a=avg.get(x.id)||{avg:null};
    const order=C.orders[x.id]!==undefined?C.orders[x.id]:(saved&&C.inputs[x.id]===undefined?saved.order:(counted!=null&&target!=null?Math.max(0,Math.ceil(target-counted)):null));
    const diff=counted!=null&&expected!=null?+(counted-expected).toFixed(2):null;
    return {x,target,expected,counted,diff,order,sobra:counted!=null&&target!=null&&counted>target?+(counted-target).toFixed(2):0,week:wc.get(x.id)||{by:{},total:0},avg:a.avg,avgSrc:a.src,sug:suggested(a.avg),flag:metaFlag(target,a.avg),source,saved:!!saved}})}
function diffHTML(r){if(r.counted==null)return '<span class="muted">—</span>';if(r.expected==null)return '<span class="muted">Primer conteo</span>';if(Math.abs(r.diff)<1e-9)return '<span class="inv-good">✓ Cuadra</span>';return r.diff<0?`<span class="sem-bad">▼ Faltan ${nf(-r.diff)}</span>`:`<span class="sem-warn">▲ Sobran ${nf(r.diff)}</span>`}
function renderCierre(){const k=K(),t=today(),st=k.st;C.ws=C.ws||weekStart(t);if(k.location!=='central'){k.location='central';const sel=k.el('invLocation');if(sel)sel.value='central'}
  const rows=cierreRows(),cl=closingOf(C.ws),units=UNITS();
  const f={all:()=>true,pedir:r=>r.order>0,dif:r=>r.diff!=null&&Math.abs(r.diff)>1e-9,sin:r=>r.counted==null,meta:r=>!!r.flag}[C.filter]||(()=>true);
  const shown=rows.filter(r=>f(r)&&(!C.q||clean(r.x.name).includes(clean(C.q))));
  const counted=rows.filter(r=>r.counted!=null).length,difs=rows.filter(r=>r.diff!=null&&Math.abs(r.diff)>1e-9),toOrder=rows.filter(r=>r.order>0).length;
  const orders=coll('supplyOrders').slice().sort((a,b)=>String(b.time).localeCompare(String(a.time))),pend=orders.filter(o=>o.status==='pendiente'),done=orders.filter(o=>o.status!=='pendiente').slice(0,5);
  k.el('invBody').innerHTML=`<div class="inv-statrow"><div><small>SEMANA</small><strong>${dm(C.ws)} – ${dm(addDays(C.ws,6))}</strong></div><div><small>CONTADOS</small><strong>${counted} de ${rows.length}</strong></div><div><small>NO CUADRAN</small><strong>${difs.length}</strong></div><div><small>A PEDIR</small><strong>${ins(toOrder)}</strong></div></div>
  <div class="inv-note"><strong>Como la hoja INVENTARIO del archivo.</strong> 1) Cuenta la bodega central y escribe la <b>existencia</b>. Si contaste con el «Conteo rápido» esta semana, ya aparece aquí. 2) <b>Pedir</b> = cantidad sugerida − existencia; si sobra, lo dice. 3) Guarda el cierre y crea el pedido a la bodega principal. <b>Debería haber</b> es lo que espera el sistema según el conteo anterior, las entradas, los préstamos y lo anotado en las planillas: la diferencia muestra lo que no se registró o se perdió.${cl?`<br><b>✓ Cierre guardado el ${dmy(cl.date)}.</b> Puedes corregirlo y guardarlo otra vez.`:''}${!cl&&closingOf(C.ws,true)?`<br>Esta semana hay un conteo importado del archivo (${dmy(closingOf(C.ws,true).date)}); está en el historial de abajo.`:''}</div>
  <div class="inv-toolbar sem-tools"><span class="sem-week"><button type="button" class="inv-btn secondary" id="ciPrev" aria-label="Semana anterior">◀</button><b>${esc(weekLabel(C.ws))}</b><button type="button" class="inv-btn secondary" id="ciNext" aria-label="Semana siguiente" ${C.ws>=weekStart(t)?'disabled':''}>▶</button>${C.ws!==weekStart(t)?'<button type="button" class="inv-btn secondary" id="ciNow">Esta semana</button>':''}</span>
   <input id="ciSearch" type="search" placeholder="Buscar insumo…" value="${esc(C.q)}" aria-label="Buscar insumo"/>
   <select id="ciFilter" aria-label="Qué mostrar">${[['all','Todos los insumos'],['pedir','Solo lo que hay que pedir'],['dif','Solo lo que no cuadra'],['sin','Solo lo que falta contar'],['meta','Cantidad sugerida por revisar']].map(([v,l])=>`<option value="${v}" ${C.filter===v?'selected':''}>${l}</option>`).join('')}</select></div>
  <div class="inv-toolbar"><button type="button" class="inv-btn" id="ciSave">💾 Guardar cierre de la semana</button><button type="button" class="inv-btn" id="ciOrder" ${cl?'':'disabled title="Primero guarda el cierre"'}>📤 Crear pedido a la bodega principal</button><button type="button" class="inv-btn secondary" id="ciExcel">⬇ Descargar en el formato del archivo</button><button type="button" class="inv-btn secondary" id="ciCount">🔢 Contar con el celular</button></div>
  <div class="inv-table sem-grid sem-close" data-nosearch><table><thead><tr><th>Insumo</th><th class="n">Cantidad sugerida</th><th class="n">Debería haber</th><th class="n">Existencia contada</th><th>Cuadre</th><th class="n">Pedir</th><th class="n">Consumo de la semana</th><th class="n">Promedio semanal</th><th>Sugerida calculada</th>${units.map(u=>`<th class="n">${esc(u.name)}</th>`).join('')}</tr></thead>
  <tbody>${shown.map(r=>`<tr data-row="${esc(r.x.id)}"><td><b>${esc(r.x.name)}</b><small>${esc(unitLabel(r.x))}</small>${r.source?`<small class="sem-src">${esc(r.source)}</small>`:''}</td>
   <td class="n"><input class="ci-in" type="number" min="0" step="any" data-target="${esc(r.x.id)}" value="${r.target??''}" aria-label="Cantidad sugerida de ${esc(r.x.name)}"/></td>
   <td class="n" data-exp>${r.expected==null?'<span class="muted">Sin conteo previo</span>':nf(r.expected)}</td>
   <td class="n"><input class="ci-in ci-count" type="number" min="0" step="any" data-cnt="${esc(r.x.id)}" value="${r.counted??''}" aria-label="Existencia contada de ${esc(r.x.name)}"/></td>
   <td data-diff>${diffHTML(r)}</td>
   <td class="n"><input class="ci-in" type="number" min="0" step="any" data-ord="${esc(r.x.id)}" value="${r.order??''}" aria-label="Cantidad a pedir de ${esc(r.x.name)}"/><small data-sobra class="sem-warn">${r.sobra?`Sobran ${nf(r.sobra)}`:''}</small></td>
   <td class="n">${nf(r.week.total)}</td><td class="n" title="${esc(r.avgSrc)}">${r.avg==null?'—':nf(Math.round(r.avg*10)/10)}</td>
   <td>${r.sug!=null&&r.sug!==r.target?`<span class="sem-sug">${nf(r.sug)}</span> <button type="button" class="inv-btn secondary sem-mini" data-usesug="${esc(r.x.id)}">Usar</button>`:(r.sug!=null?'<span class="muted">= igual</span>':'—')}${r.flag?`<small class="sem-warn">⚠ ${esc(FLAG_TEXT[r.flag])}</small>`:''}</td>
   ${units.map(u=>`<td class="n${r.week.by[u.id]?'':' muted'}">${r.week.by[u.id]?nf(r.week.by[u.id]):'·'}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${9+units.length}">No hay insumos con este filtro.</td></tr>`}</tbody></table></div>
  <h3>Pedidos a la bodega principal</h3>
  ${pend.length?pend.map(o=>orderHTML(o,true)).join(''):'<div class="inv-note">No hay pedidos pendientes de llegar.</div>'}
  ${done.length?`<details class="sem-hist"><summary>Últimos pedidos recibidos (${done.length})</summary>${done.map(o=>orderHTML(o,false)).join('')}</details>`:''}
  <div class="inv-toolbar"><button type="button" class="inv-btn secondary" id="ciEntry">↔ Registrar una entrada sin pedido</button></div>
  ${historyHTML()}`;
  const go=ws=>{C.ws=ws;C.inputs={};C.orders={};rerender()};
  k.el('ciPrev').onclick=()=>go(addDays(C.ws,-7));k.el('ciNext').onclick=()=>go(addDays(C.ws,7));k.el('ciNow')&&(k.el('ciNow').onclick=()=>go(weekStart(t)));
  k.el('ciSearch').oninput=e=>{C.q=e.target.value;rerender();const s=k.el('ciSearch');s.focus();s.setSelectionRange(s.value.length,s.value.length)};
  k.el('ciFilter').onchange=e=>{C.filter=e.target.value;rerender()};
  k.el('ciSave').onclick=saveClosing;k.el('ciOrder').onclick=createOrder;k.el('ciExcel').onclick=()=>exportWorkbook(4);
  k.el('ciCount').onclick=()=>window.UciInventory.openView('conteo','central',{qcMode:'missing'});
  k.el('ciEntry').onclick=()=>{k.view='movimientos';k.render()};
  const body=k.el('invBody');
  body.querySelectorAll('[data-cnt]').forEach(inp=>{inp.addEventListener('change',()=>onCount(inp));inp.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;e.preventDefault();const all=[...body.querySelectorAll('[data-cnt]')],nx=all[all.indexOf(inp)+(e.key==='ArrowUp'?-1:1)];if(nx){nx.focus();nx.select()}else inp.blur()})});
  body.querySelectorAll('[data-ord]').forEach(inp=>inp.addEventListener('change',()=>{const v=num(inp.value);C.orders[inp.dataset.ord]=v==null?0:Math.max(0,v)}));
  body.querySelectorAll('[data-target]').forEach(inp=>inp.addEventListener('change',()=>setTarget(inp.dataset.target,num(inp.value),false)));
  body.querySelectorAll('[data-usesug]').forEach(b=>b.onclick=()=>{const r=rows.find(z=>z.x.id===b.dataset.usesug);if(r)setTarget(r.x.id,r.sug,true)});
  bindOrders(body);
}
function onCount(inp){const k=K(),id=inp.dataset.cnt,x=k.getSku(id),v=inp.value.trim()===''?null:num(inp.value);
  if(v!==null&&v<0){inp.value='';k.notice('La existencia no puede ser negativa.');return}
  if(v!==null){const ref=Math.max(Number(x.target)||0,Number(k.stock('central',id))||0,(avgWeekly().get(id)?.avg)||0);if(v>=50&&ref>0&&v>10*ref&&!confirm(`¿Seguro? Escribiste ${nf(v)} de «${x.name}».\n\nEs más de 10 veces lo normal para este insumo (${nf(Math.round(ref))}). ¿Quizás está en otra unidad?\n\nAcepta solo si es correcto.`)){inp.value=C.inputs[id]??'';return}}
  C.inputs[id]=v;delete C.orders[id];const r=cierreRows().find(z=>z.x.id===id),tr=inp.closest('tr');
  tr.querySelector('[data-diff]').innerHTML=diffHTML(r);const o=tr.querySelector('[data-ord]');o.value=r.order??'';tr.querySelector('[data-sobra]').textContent=r.sobra?`Sobran ${nf(r.sobra)}`:''}
function setTarget(id,v,full){const k=K(),x=k.getSku(id);if(!x)return;if(v!==null&&v<0)return;const prev=x.target??null;if(prev===v)return;x.target=v;k.pushUndo({label:`Cantidad sugerida de ${x.name}: ${prev??'—'} → ${v??'—'}`,fields:[{id,field:'target',value:prev}]});k.log('cantidad_sugerida',{item:id,antes:prev,ahora:v});k.persist();
  if(full)rerender();else{k.head();const tr=k.el('invBody').querySelector(`tr[data-row="${CSS.escape(id)}"]`);if(tr&&C.orders[id]===undefined){const r=cierreRows().find(z=>z.x.id===id);tr.querySelector('[data-ord]').value=r.order??'';tr.querySelector('[data-sobra]').textContent=r.sobra?`Sobran ${nf(r.sobra)}`:''}}}
function saveClosing(){const k=K(),st=k.st,rows=cierreRows(),withCount=rows.filter(r=>r.counted!=null);
  if(!withCount.length)return k.notice('Escribe al menos una existencia contada para guardar el cierre.');
  if(!confirm(`¿Guardar el cierre de la semana del ${weekLabel(C.ws)}?\n\n${withCount.length} de ${ins(rows.length)} contados. La bodega central quedará con estas existencias.`))return;
  const counts=[];for(const r of withCount){const key='central|'+r.x.id,sys=k.stock('central',r.x.id);if(sys===null||Math.abs(sys-r.counted)>1e-9){counts.push({key,prev:st.counts[key]??null});st.counts[key]=r.counted-k.netMoves('central',r.x.id);k.log('conteo_fisico',{loc:'central',item:r.x.id,anterior:sys,nuevo:r.counted,origen:'cierre semanal'})}}
  const own=closingOf(C.ws);
  const closing={id:own?.id||uid('cierre'),week:C.ws,date:k.date(),time:new Date().toISOString(),actor:st.operator||'Sin identificar',rows:rows.filter(r=>r.counted!=null||r.order>0).map(r=>({id:r.x.id,target:r.target,expected:r.expected,counted:r.counted,diff:r.diff,order:r.order||0}))};
  const list=coll('closings');if(own)list[list.indexOf(own)]=closing;else list.push(closing);
  k.pushUndo({label:`Cierre semanal del ${dm(C.ws)}`,counts,...(own?{replace:[{coll:'closings',obj:own}]}:{remove:{closings:[closing.id]}})});
  k.log('cierre_semanal',{semana:C.ws,contados:withCount.length,diferencias:withCount.filter(r=>r.diff!=null&&Math.abs(r.diff)>1e-9).length});C.inputs={};C.orders={};k.persist();rerender();
  k.notice(`✓ Cierre guardado (${withCount.length} existencias). Ahora puedes crear el pedido a la bodega principal.`)}
function createOrder(){const k=K(),st=k.st,cl=closingOf(C.ws);if(!cl)return k.notice('Primero guarda el cierre de la semana.');
  const pendingOrders=Object.entries(C.orders);if(pendingOrders.length)for(const r of cl.rows){if(C.orders[r.id]!==undefined)r.order=C.orders[r.id]}
  for(const [id,q] of pendingOrders)if(!cl.rows.some(r=>r.id===id)&&q>0)cl.rows.push({id,target:k.getSku(id)?.target??null,expected:null,counted:null,diff:null,order:q});
  const lines=cl.rows.filter(r=>r.order>0).map(r=>({id:r.id,qty:r.order}));if(!lines.length)return k.notice('Según el cierre no hay nada que pedir.');
  if(coll('supplyOrders').some(o=>o.week===C.ws&&o.status==='pendiente')&&!confirm('Ya hay un pedido pendiente de esta semana. ¿Crear otro?'))return;
  if(!confirm(`¿Crear el pedido a la bodega principal con ${ins(lines.length)}?`))return;
  const o={id:uid('pbp'),week:C.ws,date:k.date(),time:new Date().toISOString(),actor:st.operator||'Sin identificar',status:'pendiente',lines};coll('supplyOrders').push(o);C.orders={};
  k.pushUndo({label:`Pedido a la bodega principal (${ins(lines.length)})`,remove:{supplyOrders:[o.id]}});k.log('pedido_bodega_principal',{semana:C.ws,lineas:lines.length});k.persist();rerender();downloadOrder(o);
  k.notice(`✓ Pedido creado con ${ins(lines.length)} y descargado en Excel. Cuando llegue, regístralo abajo en «Pedidos a la bodega principal».`)}
function downloadOrder(o){const k=K(),H=a=>a.map(v=>({v,s:'h'})),cl=closingOf(o.week,true);const rows=[[{v:'Pedido a la bodega principal · UCI Occidente',s:'title'}],['Semana',weekLabel(o.week)],['Fecha del pedido',dmy(o.date)],['Responsable',o.actor||''],[],H(['Insumo','Presentación','Cantidad a pedir','Existencia en bodega UCI','Cantidad sugerida'])];
  for(const l of o.lines){const x=k.getSku(l.id),r=cl?.rows.find(z=>z.id===l.id);rows.push([x?.name||l.id,x?.presentation||'',{v:l.qty,s:'num'},r?.counted==null?'':{v:r.counted,s:'num'},x?.target==null?'':{v:x.target,s:'num'}])}
  UI().saveBlob(`Pedido_bodega_principal_${o.date}.xlsx`,UI().buildXlsx([{name:'Pedido',widths:[46,24,16,22,18],rows}]))}
function orderHTML(o,pending){const k=K();return `<div class="disp-group sem-order" data-order="${esc(o.id)}"><div class="disp-head"><b>Pedido del ${dmy(o.date)}</b><span>${ins(o.lines.length)} · semana del ${dm(o.week)} · ${pending?'⏳ Pendiente de llegar':`✓ Recibido el ${dmy(o.receivedAt||'')}`}</span>${pending?`<button type="button" class="inv-btn" data-recv="${esc(o.id)}">✓ Registrar lo que llegó</button><button type="button" class="inv-btn secondary" data-redl="${esc(o.id)}">⬇ Excel</button><button type="button" class="inv-btn secondary" data-cancel="${esc(o.id)}">Anular</button>`:`<button type="button" class="inv-btn secondary" data-redl="${esc(o.id)}">⬇ Excel</button>`}</div>
  <div class="inv-table"><table><thead><tr><th>Insumo</th><th class="n">Pedido</th><th class="n">${pending?'Llegó (corrige si llegó otra cantidad)':'Llegó'}</th></tr></thead><tbody>${o.lines.map(l=>{const x=k.getSku(l.id),got=pending?(C.recv[o.id+'|'+l.id]??l.qty):(o.received?.find(z=>z.id===l.id)?.qty??0);return `<tr><td>${esc(x?.name||l.id)}<small>${esc(x?.presentation||'')}</small></td><td class="n">${nf(l.qty)}</td><td class="n">${pending?`<input class="ci-in" type="number" min="0" step="any" data-got="${esc(o.id+'|'+l.id)}" value="${got}" aria-label="Cantidad que llegó de ${esc(x?.name||l.id)}"/>`:`<span class="${got<l.qty?'sem-warn':''}">${nf(got)}</span>`}</td></tr>`}).join('')}</tbody></table></div></div>`}
function bindOrders(body){const k=K(),st=k.st;
  body.querySelectorAll('[data-got]').forEach(i=>i.onchange=()=>{const v=num(i.value);C.recv[i.dataset.got]=v==null?0:Math.max(0,v)});
  body.querySelectorAll('[data-redl]').forEach(b=>b.onclick=()=>{const o=coll('supplyOrders').find(z=>z.id===b.dataset.redl);if(o)downloadOrder(o)});
  body.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=()=>{const o=coll('supplyOrders').find(z=>z.id===b.dataset.cancel);if(!o||!confirm('¿Anular este pedido? No se registra ninguna entrada.'))return;const prev={...o};o.status='anulado';k.pushUndo({label:'Pedido a la bodega principal anulado',replace:[{coll:'supplyOrders',obj:prev}]});k.persist();rerender()});
  body.querySelectorAll('[data-recv]').forEach(b=>b.onclick=()=>{const o=coll('supplyOrders').find(z=>z.id===b.dataset.recv);if(!o)return;const got=o.lines.map(l=>({id:l.id,qty:C.recv[o.id+'|'+l.id]??l.qty})).filter(l=>l.qty>0);
    if(!confirm(`¿Registrar la entrada de ${ins(got.length)} a la bodega central?`))return;const prev=JSON.parse(JSON.stringify(o)),ids=[];
    for(const l of got){const x=k.getSku(l.id);const m={id:uid('ent'),time:new Date().toISOString(),localDate:k.date(),actor:st.operator||'Sin identificar',unitPriceAtMovement:x?.price??null,conversionAtMovement:x?.clinicalToStock??1,type:'recepcion',source:'bodega_principal',orderId:o.id,from:null,to:'central',itemId:l.id,qty:l.qty};st.moves.push(m);ids.push(m.id)}
    o.status='recibido';o.receivedAt=k.date();o.received=got;k.pushUndo({label:`Entrada del pedido del ${dm(o.date)} (${ins(got.length)})`,moves:ids,replace:[{coll:'supplyOrders',obj:prev}]});k.log('entrada_bodega_principal',{pedido:o.id,lineas:got.length});k.persist();rerender();
    k.notice(`✓ Entrada registrada: ${ins(got.length)} sumados a la bodega central.${got.length<o.lines.length?' Lo que no llegó queda anotado en el pedido.':''}`)})}
function historyHTML(){const k=K(),list=coll('closings').slice().sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(-6);if(!list.length)return '';
  const ids=items().filter(x=>list.some(c=>c.rows.some(r=>r.id===x.id)));
  return `<details class="sem-hist"><summary>Historial de cierres (como la hoja INVENTARIO) · ${list.length} fechas</summary><div class="inv-table sem-grid"><table><thead><tr><th>Insumo</th><th class="n">Sugerida</th>${list.map(c=>`<th class="n" colspan="2">${dmy(c.date)}${c.source==='importado'?' *':''}</th>`).join('')}</tr><tr><th></th><th></th>${list.map(()=>'<th class="n">Existencia</th><th class="n">Pedir</th>').join('')}</tr></thead><tbody>${ids.map(x=>`<tr><td>${esc(x.name)}</td><td class="n">${x.target??''}</td>${list.map(c=>{const r=c.rows.find(z=>z.id===x.id);return `<td class="n">${r?.counted!=null?nf(r.counted):'·'}</td><td class="n">${r?.order?nf(r.order):'·'}</td>`}).join('')}</tr>`).join('')}</tbody></table></div><small class="muted">* Importado del archivo de Excel.</small></details>`}

/* ================= 6. Préstamos con otras áreas ================= */
const L={filter:'pend',dir:'presta'};
function renderPrestamos(){const k=K(),t=today(),list=coll('loans').slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const pend=list.filter(l=>l.status==='pendiente'),lent=pend.filter(l=>l.dir==='presta'),owe=pend.filter(l=>l.dir==='recibe'),oldest=pend.reduce((m,l)=>l.date?Math.max(m,daysBetween(l.date,t)):m,0);
  const shown=list.filter(l=>L.filter==='all'||(L.filter==='pend'?l.status==='pendiente':l.status!=='pendiente'));
  const areas=[...new Set(list.map(l=>l.area).filter(Boolean))].sort();
  k.el('invBody').innerHTML=`<div class="inv-statrow"><div><small>PRESTADO A OTRAS ÁREAS</small><strong>${lent.length} sin devolver</strong></div><div><small>LA UCI DEBE A OTRAS ÁREAS</small><strong>${owe.length} sin pagar</strong></div><div><small>MÁS ANTIGUO PENDIENTE</small><strong>${pend.length?oldest+' días':'—'}</strong></div><div><small>REGISTRADOS</small><strong>${list.length}</strong></div></div>
  <div class="inv-note"><strong>Como la hoja PRESTAMOS del archivo.</strong> Registra lo que la bodega UCI presta a otras áreas del hospital y lo que la UCI pide prestado. Cuando lo devuelvan (o cuando la UCI pague), márcalo. Si el insumo está en la lista, la existencia de la bodega central se ajusta sola. Estos datos (con nombres) quedan solo en este equipo.</div>
  <details class="sem-form-wrap" ${list.length?'':'open'}><summary class="inv-btn">➕ Registrar un préstamo</summary>
  <form id="lnForm" class="sem-form" autocomplete="off"><fieldset class="sem-dir"><legend>¿Qué pasó?</legend><label><input type="radio" name="lnDir" value="presta" ${L.dir==='presta'?'checked':''}/> La bodega UCI <b>presta</b> a otra área</label><label><input type="radio" name="lnDir" value="recibe" ${L.dir==='recibe'?'checked':''}/> La UCI <b>recibe prestado</b> de otra área</label></fieldset>
   <label>Fecha<input type="date" id="lnDate" value="${t}" max="${t}" required/></label>
   <label>Insumo<input id="lnItem" list="lnItems" required placeholder="Escribe y elige de la lista"/></label><datalist id="lnItems">${K().cat().map(x=>`<option value="${esc(x.name)}"></option>`).join('')}</datalist>
   <label>Cantidad<input id="lnQty" type="number" min="0" step="any" required/></label>
   <label>Presentación<input id="lnPres" placeholder="Se llena sola si el insumo está en la lista"/></label>
   <label>Área o servicio<input id="lnArea" list="lnAreas" required placeholder="Ej.: Hospitalización 4"/></label><datalist id="lnAreas">${areas.map(a=>`<option value="${esc(a)}"></option>`).join('')}</datalist>
   <label id="lnRespL">${L.dir==='presta'?'Responsable de la entrega':'Responsable de la solicitud'}<input id="lnResp"/></label>
   <label id="lnWhoL">${L.dir==='presta'?'Quién lo solicita en el área':'Quién recibe'}<input id="lnWho"/></label>
   <label class="sem-wide">Nota<input id="lnNote" placeholder="Opcional"/></label>
   <label class="inv-check sem-wide"><input type="checkbox" id="lnStock" checked/>Ajustar la existencia de la bodega central (solo si el insumo está en la lista)</label>
   <div class="sem-wide"><button type="submit" class="inv-btn">Registrar préstamo</button></div></form></details>
  <div class="inv-toolbar"><select id="lnFilter" aria-label="Qué préstamos ver">${[['pend','Pendientes'],['done','Devueltos o pagados'],['all','Todos']].map(([v,l])=>`<option value="${v}" ${L.filter===v?'selected':''}>${l}</option>`).join('')}</select><button type="button" class="inv-btn secondary" id="lnExcel">⬇ Descargar en el formato del archivo</button></div>
  <div class="inv-table"><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Área</th><th>Insumo</th><th class="n">Cantidad</th><th>Responsable</th><th>Quién</th><th>Estado</th><th></th></tr></thead><tbody>${shown.map(l=>`<tr><td>${l.date?dmy(l.date):esc(l.dateText||'—')}</td><td>${l.dir==='presta'?'↗ Prestado a':'↙ Recibido de'}</td><td>${esc(l.area)}</td><td>${esc(l.itemName)}<small>${esc(l.pres||'')}</small></td><td class="n">${nf(l.qty)}</td><td>${esc(l.resp||'')}</td><td>${esc(l.who||'')}</td>
   <td>${l.status==='pendiente'?`<span class="sem-warn">⏳ Pendiente${l.date?' · '+daysBetween(l.date,t)+' días':''}</span>`:`<span class="inv-good">✓ ${l.dir==='presta'?'Devuelto':'Pagado'}${l.returnDate?' el '+dmy(l.returnDate):(l.returnText?' el '+esc(l.returnText):'')}</span>`}</td>
   <td class="sem-act" data-act-cell="${esc(l.id)}">${l.status==='pendiente'?`<button type="button" class="inv-btn secondary sem-mini" data-ret="${esc(l.id)}">${l.dir==='presta'?'Nos devolvieron':'Ya pagamos'}</button>`:''}<button type="button" class="inv-btn secondary sem-mini" data-del="${esc(l.id)}" aria-label="Borrar préstamo">🗑</button></td></tr>`).join('')||`<tr><td colspan="9">${L.filter==='pend'?'✓ No hay préstamos pendientes.':'Todavía no hay préstamos registrados.'}</td></tr>`}</tbody></table></div>`;
  const body=k.el('invBody'),form=k.el('lnForm');
  form.querySelectorAll('[name=lnDir]').forEach(r=>r.onchange=()=>{L.dir=r.value;k.el('lnRespL').firstChild.textContent=L.dir==='presta'?'Responsable de la entrega':'Responsable de la solicitud';k.el('lnWhoL').firstChild.textContent=L.dir==='presta'?'Quién lo solicita en el área':'Quién recibe'});
  k.el('lnItem').onchange=()=>{const x=findItem(k.el('lnItem').value);if(x&&!k.el('lnPres').value)k.el('lnPres').value=x.presentation||''};
  form.onsubmit=e=>{e.preventDefault();addLoan()};
  k.el('lnFilter').onchange=e=>{L.filter=e.target.value;rerender()};k.el('lnExcel').onclick=()=>exportWorkbook(4);
  body.querySelectorAll('[data-ret]').forEach(b=>b.onclick=()=>{const cell=b.closest('[data-act-cell]');cell.innerHTML=`<input type="date" class="ci-in" value="${t}" max="${t}" aria-label="Fecha de devolución"/><button type="button" class="inv-btn sem-mini" data-retok="${esc(b.dataset.ret)}">OK</button>`;cell.querySelector('input').focus();cell.querySelector('[data-retok]').onclick=()=>returnLoan(b.dataset.ret,cell.querySelector('input').value||t)});
  body.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>deleteLoan(b.dataset.del));
}
function addLoan(){const k=K(),st=k.st,dir=L.dir,name=k.el('lnItem').value.trim(),qty=num(k.el('lnQty').value),area=k.el('lnArea').value.trim(),dateV=k.el('lnDate').value||today();
  if(!name||!area||!(qty>0))return k.notice('Escribe el insumo, una cantidad mayor que cero y el área.');
  const x=findItem(name),loan={id:uid('ln'),dir,date:dateV,itemId:x?.id||null,itemName:x?.name||name,qty,pres:k.el('lnPres').value.trim()||x?.presentation||'',area,resp:k.el('lnResp').value.trim(),who:k.el('lnWho').value.trim(),note:k.el('lnNote').value.trim(),status:'pendiente',created:new Date().toISOString(),actor:st.operator||'Sin identificar'};
  const ids=[];if(x&&k.el('lnStock').checked){const m=loanMove(loan,dir==='presta'?'prestamo_salida':'prestamo_entrada',dateV);ids.push(m.id);loan.moveId=m.id}
  coll('loans').push(loan);k.pushUndo({label:`Préstamo ${dir==='presta'?'a':'de'} ${area}: ${nf(qty)} ${loan.itemName}`,moves:ids,remove:{loans:[loan.id]}});k.log('prestamo',{dir,area,item:loan.itemName,qty});k.persist();L.filter='pend';rerender();
  k.notice(`✓ Préstamo registrado${loan.moveId?(dir==='presta'?' y descontado de la bodega central':' y sumado a la bodega central'):''}.`)}
function loanMove(loan,type,d){const k=K(),st=k.st,x=k.getSku(loan.itemId);const out=type==='prestamo_salida'||type==='prestamo_pago';const m={id:uid('lnm'),time:new Date().toISOString(),localDate:d,actor:st.operator||'Sin identificar',unitPriceAtMovement:x?.price??null,conversionAtMovement:x?.clinicalToStock??1,type,source:'prestamo',loanId:loan.id,area:loan.area,from:out?'central':null,to:out?null:'central',itemId:loan.itemId,qty:loan.qty};st.moves.push(m);return m}
function returnLoan(id,d){const k=K(),l=coll('loans').find(z=>z.id===id);if(!l)return;const prev={...l},ids=[];
  if(l.moveId&&l.itemId){const m=loanMove(l,l.dir==='presta'?'prestamo_devolucion':'prestamo_pago',d);ids.push(m.id);l.returnMoveId=m.id}
  l.status='devuelto';l.returnDate=d;k.pushUndo({label:`Préstamo ${l.dir==='presta'?'devuelto por':'pagado a'} ${l.area}`,moves:ids,replace:[{coll:'loans',obj:prev}]});k.persist();rerender();k.notice(`✓ Marcado como ${l.dir==='presta'?'devuelto':'pagado'}.`)}
function deleteLoan(id){const k=K(),st=k.st,l=coll('loans').find(z=>z.id===id);if(!l||!confirm(`¿Borrar el préstamo de ${nf(l.qty)} ${l.itemName} (${l.area})? Úsalo solo si se registró por error.`))return;
  const mv=st.moves.filter(m=>m.loanId===id);st.moves=st.moves.filter(m=>m.loanId!==id);st.loans=st.loans.filter(z=>z.id!==id);k.pushUndo({label:`Préstamo borrado (${l.itemName})`,restore:mv,replace:[{coll:'loans',obj:l}]});k.persist();rerender()}

/* ================= 4 y 5. Unidades de conteo y cantidades sugeridas ================= */
const U={filter:'rev',q:''};
function renderUnidades(){const k=K(),avg=avgWeekly(),cover=settings().coverWeeks;
  const rows=items().map(x=>{const a=avg.get(x.id)||{avg:null};return {x,avg:a.avg,src:a.src,sug:suggested(a.avg),flag:metaFlag(x.target??null,a.avg),pack:packOf(x)}});
  const flagged=rows.filter(r=>r.flag),fixable=rows.filter(r=>(r.flag==='corta'||r.flag==='sinMeta')&&r.sug);
  const shown=rows.filter(r=>(U.filter==='all'||r.flag)&&(!U.q||clean(r.x.name).includes(clean(U.q))));
  k.el('invBody').innerHTML=`<div class="inv-statrow"><div><small>INSUMOS</small><strong>${rows.length}</strong></div><div><small>POR REVISAR</small><strong>${flagged.length}</strong></div><div><small>¿UNIDADES DISTINTAS?</small><strong>${rows.filter(r=>r.flag==='unidades').length}</strong></div><div><small>NO ALCANZAN 1 SEMANA</small><strong>${rows.filter(r=>r.flag==='corta').length}</strong></div></div>
  <div class="inv-note"><strong>Que todo esté en la misma unidad.</strong> En el archivo algunos insumos se cuentan a veces por empaque y a veces por unidad (por ejemplo, tiras de glucometría por frasco o por tira). Elige aquí <b>en qué se cuenta</b> cada insumo: si cambias la unidad, la página convierte la cantidad sugerida, las existencias y el historial de ese insumo. La <b>sugerida calculada</b> es el consumo semanal promedio × ${String(cover).replace('.',',')} semanas de cobertura.</div>
  <div class="inv-toolbar"><label class="cross-field">Semanas de cobertura <input id="unCover" class="ci-in" type="number" min="0.5" max="8" step="0.25" value="${cover}"/></label><select id="unFilter" aria-label="Qué mostrar"><option value="rev" ${U.filter==='rev'?'selected':''}>Solo por revisar</option><option value="all" ${U.filter==='all'?'selected':''}>Todos los insumos</option></select><input id="unSearch" type="search" placeholder="Buscar insumo…" value="${esc(U.q)}" aria-label="Buscar insumo"/>${fixable.length?`<button type="button" class="inv-btn" id="unFix">Usar la sugerida calculada en ${fixable.length} que no alcanzan</button>`:''}</div>
  <div class="inv-table sem-grid" data-nosearch><table><thead><tr><th>Insumo</th><th>Presentación</th><th>Se cuenta en</th><th class="n">Unidades por empaque</th><th class="n">Cantidad sugerida</th><th class="n">Consumo semanal</th><th>Sugerida calculada</th><th>Revisar</th></tr></thead><tbody>${shown.map(r=>`<tr data-row="${esc(r.x.id)}"><td><b>${esc(r.x.name)}</b></td><td>${esc(r.x.presentation||'')}</td>
   <td><select class="ci-in" data-cu="${esc(r.x.id)}" aria-label="Unidad de conteo de ${esc(r.x.name)}"><option value="empaque" ${r.x.countUnit!=='unidad'?'selected':''}>${esc(emp(r.x))}</option><option value="unidad" ${r.x.countUnit==='unidad'?'selected':''}>unidad suelta</option></select></td>
   <td class="n"><input class="ci-in" type="number" min="1" step="1" data-pack="${esc(r.x.id)}" value="${r.pack??''}" ${r.x.countUnit==='unidad'?'disabled title="Vuelve a empaque para cambiarlo"':''} aria-label="Unidades por empaque de ${esc(r.x.name)}"/></td>
   <td class="n"><input class="ci-in" type="number" min="0" step="any" data-target="${esc(r.x.id)}" value="${r.x.target??''}" aria-label="Cantidad sugerida de ${esc(r.x.name)}"/></td>
   <td class="n" title="${esc(r.src)}">${r.avg==null?'—':nf(Math.round(r.avg*10)/10)}</td>
   <td>${r.sug!=null&&r.sug!==r.x.target?`<span class="sem-sug">${nf(r.sug)}</span> <button type="button" class="inv-btn secondary sem-mini" data-usesug="${esc(r.x.id)}">Usar</button>`:(r.sug!=null?'<span class="muted">= igual</span>':'—')}</td>
   <td>${r.flag?`<span class="sem-warn">⚠ ${esc(FLAG_TEXT[r.flag])}</span>`:'<span class="inv-good">✓</span>'}</td></tr>`).join('')||'<tr><td colspan="8">✓ No hay insumos por revisar.</td></tr>'}</tbody></table></div>`;
  const body=k.el('invBody');
  k.el('unCover').onchange=e=>{const v=num(e.target.value);if(v>0){settings().coverWeeks=v;avgCache=null;k.persist();rerender()}};
  k.el('unFilter').onchange=e=>{U.filter=e.target.value;rerender()};
  k.el('unSearch').oninput=e=>{U.q=e.target.value;rerender();const s=k.el('unSearch');s.focus();s.setSelectionRange(s.value.length,s.value.length)};
  k.el('unFix')&&(k.el('unFix').onclick=()=>{if(!confirm(`¿Poner la sugerida calculada en ${ins(fixable.length)} cuya cantidad sugerida no alcanza para una semana?`))return;const fields=fixable.map(r=>({id:r.x.id,field:'target',value:r.x.target??null}));for(const r of fixable)r.x.target=r.sug;k.pushUndo({label:`Cantidad sugerida calculada en ${ins(fixable.length)}`,fields});k.log('cantidad_sugerida_masiva',{insumos:fixable.length});k.persist();rerender();k.notice(`✓ ${fixable.length} cantidades sugeridas actualizadas.`)});
  body.querySelectorAll('[data-target]').forEach(i=>i.onchange=()=>setTarget(i.dataset.target,num(i.value),true));
  body.querySelectorAll('[data-usesug]').forEach(b=>b.onclick=()=>{const r=rows.find(z=>z.x.id===b.dataset.usesug);if(r)setTarget(r.x.id,r.sug,true)});
  body.querySelectorAll('[data-pack]').forEach(i=>i.onchange=()=>{const x=k.getSku(i.dataset.pack),v=num(i.value);if(!x||!(v>=1))return;x.packSize=v;k.persist();toast('✓ Guardado')});
  body.querySelectorAll('[data-cu]').forEach(s=>s.onchange=()=>{const x=k.getSku(s.dataset.cu);if(!convertItem(x,s.value))s.value=x.countUnit==='unidad'?'unidad':'empaque'});
}
function convertItem(x,to){const k=K(),st=k.st,cur=x.countUnit==='unidad'?'unidad':'empaque';if(to===cur)return true;const f=packOf(x);
  if(!(f>1)){k.notice(`Escribe primero cuántas unidades trae cada empaque de «${x.name}».`);return false}
  const mul=to==='unidad'?f:1/f;
  if(!confirm(`Cambiar «${x.name}» para contarlo en ${to==='unidad'?'unidades sueltas':emp(x)}.\n\nSe ${to==='unidad'?'multiplicarán':'dividirán'} por ${f} la cantidad sugerida, las existencias y todo el historial de este insumo (consumos, pedidos, préstamos y cierres), para que quede en la misma unidad.\n\nEste cambio no se deshace con «Deshacer»: si te equivocas, vuelve a cambiar la unidad. ¿Continuar?`))return false;
  const sc=v=>v===null||v===undefined||v===''?v:+(Number(v)*mul).toFixed(4);
  x.target=sc(x.target);if(x.lastFullWeek)for(const u in x.lastFullWeek)x.lastFullWeek[u]=sc(x.lastFullWeek[u]);if(x.referenceBalanceNov29!=null)x.referenceBalanceNov29=sc(x.referenceBalanceNov29);x.clinicalToStock=sc(x.clinicalToStock??1);
  for(const key in st.counts)if(key.endsWith('|'+x.id))st.counts[key]=sc(st.counts[key]);
  for(const m of st.moves)if(m.itemId===x.id){m.qty=sc(m.qty);m.conversionAtMovement=sc(m.conversionAtMovement??1)}
  for(const r of st.requests)if(r.item===x.id)r.qty=sc(r.qty);
  for(const c of coll('closings'))for(const r of c.rows)if(r.id===x.id)for(const fld of ['target','expected','counted','diff','order'])r[fld]=sc(r[fld]);
  for(const o of coll('supplyOrders'))for(const l of [...(o.lines||[]),...(o.received||[])])if(l.id===x.id)l.qty=sc(l.qty);
  for(const l of coll('loans'))if(l.itemId===x.id)l.qty=sc(l.qty);
  x.countUnit=to;x.packSize=f;st.undo=[];avgCache=null;k.log('unidad_de_conteo',{item:x.id,unidad:to,factor:f});k.persist();rerender();
  k.notice(`✓ «${x.name}» ahora se cuenta en ${to==='unidad'?'unidades sueltas':emp(x)}. Todo su historial quedó convertido.`);return true}

/* ================= 8. Importar / exportar el archivo de Excel ================= */
async function unzip(buf){const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;for(let i=dv.byteLength-22;i>=Math.max(0,dv.byteLength-65557);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('El archivo no parece un Excel (.xlsx).');const count=dv.getUint16(e+10,true);let off=dv.getUint32(e+16,true);const files={},dec=new TextDecoder();
  for(let i=0;i<count;i++){if(dv.getUint32(off,true)!==0x02014b50)throw new Error('Excel dañado o con un formato no reconocido.');const method=dv.getUint16(off+10,true),csize=dv.getUint32(off+20,true),nlen=dv.getUint16(off+28,true),xlen=dv.getUint16(off+30,true),clen=dv.getUint16(off+32,true),lho=dv.getUint32(off+42,true);
    const name=dec.decode(u8.subarray(off+46,off+46+nlen)),start=lho+30+dv.getUint16(lho+26,true)+dv.getUint16(lho+28,true);files[name]={method,data:u8.subarray(start,start+csize)};off+=46+nlen+xlen+clen}return files}
async function entryText(f){if(!f)return null;if(f.method===0)return new TextDecoder().decode(f.data);if(f.method!==8)throw new Error('Compresión no soportada.');if(typeof DecompressionStream==='undefined')throw new Error('Este navegador no puede leer archivos de Excel. Actualízalo (Chrome o Edge recientes).');return await new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()}
const xml=t=>new DOMParser().parseFromString(t,'application/xml'),tags=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
async function readWorkbook(buf){const files=await unzip(buf),wb=xml(await entryText(files['xl/workbook.xml'])),rels=xml(await entryText(files['xl/_rels/workbook.xml.rels']));
  const shared=files['xl/sharedStrings.xml']?tags(xml(await entryText(files['xl/sharedStrings.xml'])),'si').map(si=>tags(si,'t').map(t=>t.textContent).join('')):[];
  const out=[];for(const s of tags(wb,'sheet')){const rid=s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||s.getAttribute('r:id');let target=tags(rels,'Relationship').find(r=>r.getAttribute('Id')===rid)?.getAttribute('Target');if(!target)continue;target=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');if(!files[target])continue;
    const sh=xml(await entryText(files[target])),rows=[];for(const row of tags(sh,'row')){const ri=Number(row.getAttribute('r'))-1;const r=[];for(const c of tags(row,'c')){const ref=c.getAttribute('r')||'';const col=ref.replace(/\d+/g,'').split('').reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1;const t=c.getAttribute('t'),v=tags(c,'v')[0]?.textContent;let val;
      if(t==='s')val=shared[+v]??'';else if(t==='inlineStr')val=tags(c,'t').map(x=>x.textContent).join('');else if(t==='str'||t==='e')val=v??'';else if(t==='b')val=v==='1';else val=v===undefined||v===''?'':Number(v);r[col>=0?col:r.length]=val}
      rows[Number.isFinite(ri)&&ri>=0?ri:rows.length]=r}
    for(let i=0;i<rows.length;i++)if(!rows[i])rows[i]=[];out.push({name:s.getAttribute('name')||'',rows})}
  return out}
function parseDateAny(v){if(typeof v==='number'&&v>20000&&v<80000){const d=new Date(Date.UTC(1899,11,30)+Math.round(v)*864e5);return ISO(d)}const m=String(v??'').match(/(\d{1,2})\s*[-\/.]\s*(\d{1,2})\s*[-\/.]\s*(\d{2,4})/);if(!m)return null;let y=Number(m[3]);if(m[3].length===2)y+=2000;if(y<1990||y>2100)return null;const mo=Number(m[2]),d=Number(m[1]);if(mo<1||mo>12||d<1||d>31)return null;return `${y}-${String(mo).padStart(2,'0')}-${String(d).padStart(2,'0')}`}
function parseWorkbook(wb){const res={consumption:[],targets:new Map(),counts:[],loans:[],names:new Map(),units:new Set(),warnings:[],sheetsRead:[],sheetsSkipped:[],outliers:[]};
  let year=null;const inv=wb.find(s=>clean(s.name)==='INVENTARIO');
  if(inv){const R=inv.rows,hr=R.findIndex(r=>r&&r.some(c=>clean(c)==='EXISTENCIA'));
    if(hr>=1){const dates=[];R[hr].forEach((c,j)=>{if(clean(c)==='EXISTENCIA'){const iso=parseDateAny(R[hr-1]?.[j]);if(iso)dates.push({col:j,iso})}});if(dates.length)year=Number(dates[dates.length-1].iso.slice(0,4));
      for(let i=hr+1;i<R.length;i++){const r=R[i]||[];const name=String(r[1]??'').trim();if(!name)continue;const target=num(r[0]),pres=String(r[2]??'').trim();res.names.set(clean(name),{name,pres});res.targets.set(clean(name),target);for(const d of dates){const v=num(r[d.col]);if(v!=null)res.counts.push({name,date:d.iso,value:v,target})}}
      res.sheetsRead.push(`INVENTARIO (${res.targets.size} insumos, ${dates.length} conteos)`)}else res.warnings.push('La hoja INVENTARIO no tiene la fila «EXISTENCIA / PEDIR»: no se importan cantidades sugeridas ni conteos.')}
  else res.warnings.push('No se encontró la hoja INVENTARIO: no se importan cantidades sugeridas ni conteos.');
  for(const sh of wb){const unit=SHEET_UNIT[clean(sh.name)];if(!unit){if(!['INVENTARIO','CONSUMO','PRESTAMOS'].includes(clean(sh.name)))res.sheetsSkipped.push(sh.name);continue}
    const R=sh.rows,hr=R.findIndex(r=>r&&clean(r[0])==='INSUMO');if(hr<0){res.warnings.push(`La hoja ${sh.name} no tiene la fila «INSUMO»: se omite.`);continue}
    const title=R.slice(0,hr).map(r=>(r||[]).map(c=>String(c??'')).join(' ')).join(' ').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
    let month=-1,pos=1e9;MES.forEach((m,i)=>{const p=title.indexOf(m);if(p>=0&&p<pos){pos=p;month=i}});const ty=title.match(/\b(20\d{2})\b/);let yr=ty?Number(ty[1]):(year||Number(today().slice(0,4)));
    if(month<0){res.warnings.push(`En la hoja ${sh.name} no se encontró el mes en el título: se omite.`);continue}
    const cols=[];let prev=0,mo=month;R[hr].forEach((c,j)=>{if(j<2)return;const dn=typeof c==='number'?c:(/^\s*\d{1,2}\s*$/.test(String(c??''))?Number(c):null);if(dn==null||dn<1||dn>31||dn!==Math.floor(dn))return;if(dn<prev){mo++;if(mo>11){mo=0;yr++}}prev=dn;cols.push({col:j,iso:`${yr}-${String(mo+1).padStart(2,'0')}-${String(dn).padStart(2,'0')}`})});
    const letters=R[hr+1]||[];let bad=0,checked=0;for(const c of cols){const l=clean(letters[c.col]);if(!l)continue;checked++;if(l!==DL[dayIdx(c.iso)])bad++}
    if(checked&&bad>checked/3)res.warnings.push(`En la hoja ${sh.name} los días (J, V, S…) no coinciden con las fechas calculadas: revisa el mes y el año del título.`);
    const start=letters.some(c=>clean(c)==='J')?hr+2:hr+1;let n0=0;
    for(let i=start;i<R.length;i++){const r=R[i]||[];const name=String(r[0]??'').trim();if(!name||clean(name)==='TOTAL')continue;if(!res.names.has(clean(name)))res.names.set(clean(name),{name,pres:String(r[1]??'').trim()});for(const c of cols){const v=num(r[c.col]);if(v>0){res.consumption.push({unit,name,date:c.iso,qty:v});n0++}}}
    res.units.add(unit);res.sheetsRead.push(`${sh.name} (${n0} ${n0===1?'registro diario':'registros diarios'})`)}
  const pr=wb.find(s=>clean(s.name)==='PRESTAMOS');
  if(pr){const R=pr.rows,hr=R.findIndex(r=>r&&clean(r[0])==='FECHA');if(hr>=0){const H=R[hr].map(c=>clean(c)),second=H.findIndex((h,j)=>j>0&&h==='FECHA');
    const colsOf=(s,e)=>{const f=k=>{for(let j=s;j<e;j++)if((H[j]||'').startsWith(k))return j;return -1};return {fecha:s,insumo:f('INSUMO'),cant:f('CANTIDAD'),pres:f('PRESENTACION'),area:f('SERVICIO'),solic:f('RESPONSABLE DE LA SOLICITUD'),entrega:f('RESPONSABLE DE LA ENTREGA'),pago:f('FECHA DE PAGO'),recibe:f('QUIEN RECIBE')}};
    const tables=[{dir:'recibe',c:colsOf(0,second>0?second:H.length)}];if(second>0)tables.push({dir:'presta',c:colsOf(second,H.length)});
    for(let i=hr+1;i<R.length;i++){const r=R[i]||[];for(const {dir,c} of tables){const item=String(r[c.insumo]??'').trim();if(!item)continue;const get=j=>j>=0?String(r[j]??'').trim():'';const dRaw=r[c.fecha],pRaw=r[c.pago];
      const loan={id:`imp-ln-${dir}-${i}`,source:'importado',dir,date:parseDateAny(dRaw),dateText:typeof dRaw==='number'?'':String(dRaw??''),itemName:item,qty:num(r[c.cant])||0,pres:get(c.pres),area:get(c.area),resp:dir==='presta'?get(c.entrega):get(c.solic),who:dir==='presta'?get(c.solic):get(c.recibe),note:'',status:get(c.pago)?'devuelto':'pendiente',returnDate:parseDateAny(pRaw),returnText:typeof pRaw==='number'?'':String(pRaw??''),created:new Date().toISOString(),actor:'Importado del archivo'};
      if(!loan.date&&loan.dateText)res.warnings.push(`Préstamo de «${item}»: la fecha «${loan.dateText}» no es válida; se guarda como texto.`);if(loan.status==='devuelto'&&!loan.returnDate&&loan.returnText)res.warnings.push(`Préstamo de «${item}»: la fecha de pago «${loan.returnText}» no es válida; se guarda como texto.`);res.loans.push(loan)}}
    res.sheetsRead.push(`PRESTAMOS (${res.loans.length} préstamos)`)}}
  // Posibles errores de digitación: un valor diario muy por encima de lo normal para esa UCI e insumo
  const groups=new Map();for(const c of res.consumption){const k2=c.unit+'|'+clean(c.name);(groups.get(k2)||groups.set(k2,[]).get(k2)).push(c)}
  for(const list of groups.values()){if(list.length<3)continue;const vals=list.map(c=>c.qty).sort((a,b)=>a-b),med=vals[Math.floor(vals.length/2)];for(const c of list)if(c.qty>=10&&c.qty>=10*med)res.outliers.push({kind:'consumo',text:`${unitName(c.unit)} · ${c.name} · ${dmy(c.date)}: ${nf(c.qty)} (lo normal: ${nf(med)} por día)`})}
  const cg=new Map();for(const c of res.counts)(cg.get(clean(c.name))||cg.set(clean(c.name),[]).get(clean(c.name))).push(c);
  for(const list of cg.values()){if(list.length<3)continue;for(const c of list){const others=list.filter(z=>z!==c).map(z=>z.value).sort((a,b)=>a-b),med=others[Math.floor(others.length/2)];if(c.value>=50&&med>0&&c.value>=10*med)res.outliers.push({kind:'conteo',text:`Conteo de ${c.name} del ${dmy(c.date)}: ${nf(c.value)} (en los otros conteos: ${nf(med)})`})}}
  return res}
let lastImport=null,pendingImport=null;
function renderArchivo(){const k=K(),st=k.st,imp=st.moves.filter(m=>m.source==='importado').length,impL=coll('loans').filter(l=>l.source==='importado').length;
  k.el('invBody').innerHTML=`<div class="sem-cards"><section class="sem-card"><div class="eyebrow">TRAER LOS DATOS DEL ARCHIVO ACTUAL</div><h3>📥 Importar el Excel «Listado de inventario»</h3>
   <ol><li>Abre el archivo en Google Sheets.</li><li>Ve a <b>Archivo → Descargar → Microsoft Excel (.xlsx)</b>.</li><li>Toca el botón de abajo y elige ese archivo.</li></ol>
   <p>Se traen las hojas de cada UCI (consumo diario), <b>INVENTARIO</b> (cantidades sugeridas y conteos) y <b>PRESTAMOS</b>. La hoja CONSUMO no se importa: la página la recalcula a partir de las planillas diarias. Antes de guardar verás un resumen y los posibles errores de digitación.</p>
   <button type="button" class="inv-btn" id="arPick">📂 Elegir el archivo de Excel</button>${imp||impL?`<p class="muted">Ya hay datos importados: ${imp} consumos y ${impL} préstamos. Si importas otra vez, se reemplazan (lo registrado en la página no se toca).</p>`:''}${lastImport?`<p><button type="button" class="inv-btn secondary" id="arUndo">↶ Deshacer la importación del ${esc(lastImport.when)}</button></p>`:''}</section>
  <section class="sem-card"><div class="eyebrow">MIENTRAS SE HACE EL CAMBIO</div><h3>⬇ Exportar en el mismo formato</h3><p>Descarga un Excel con las mismas hojas del archivo actual (PRESTAMOS, INVENTARIO, CONSUMO y una hoja por UCI con los días J V S D L M M), para quien todavía trabaje en el archivo.</p>
   <label class="cross-field">Semanas <select id="arWeeks"><option value="4">Últimas 4</option><option value="8">Últimas 8</option><option value="13">Últimas 13 (3 meses)</option></select></label><p><button type="button" class="inv-btn" id="arExport">⬇ Descargar en el formato del archivo</button></p></section></div>`;
  k.el('arPick').onclick=pickFile;k.el('arExport').onclick=()=>exportWorkbook(Number(k.el('arWeeks').value)||4);k.el('arUndo')&&(k.el('arUndo').onclick=undoImport)}
let fileInput=null;
function pickFile(){if(!fileInput){fileInput=document.createElement('input');fileInput.type='file';fileInput.accept='.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';fileInput.hidden=true;document.body.appendChild(fileInput);
  fileInput.addEventListener('change',async()=>{const f=fileInput.files?.[0];fileInput.value='';if(!f)return;await importBuffer(await f.arrayBuffer(),f.name)})}fileInput.click()}
async function importBuffer(buf,fname){try{const parsed=parseWorkbook(await readWorkbook(buf));if(!parsed.consumption.length&&!parsed.counts.length&&!parsed.loans.length&&!parsed.targets.size)throw new Error('no se encontraron las hojas del archivo de inventario (INVENTARIO, una hoja por UCI o PRESTAMOS).');showImport(parsed,fname);return parsed}catch(e){console.error(e);alert('No se pudo leer el archivo: '+e.message);return null}}
function semModal(){let m=$('#semModal');if(m)return m;m=document.createElement('div');m.id='semModal';m.className='modal-backdrop';m.hidden=true;
  m.innerHTML='<div class="modal price-modal sem-modal" role="dialog" aria-modal="true" aria-labelledby="semTitle"><button class="modal-close" type="button" data-close aria-label="Cerrar">×</button><div class="eyebrow">IMPORTAR EL ARCHIVO</div><h2 id="semTitle">Revisa antes de importar</h2><div id="semBody"></div><div class="modal-cta"><button type="button" class="ghost" data-close>Cancelar</button><button type="button" id="semApply">Importar</button></div></div>';
  document.body.appendChild(m);let back=null;new MutationObserver(()=>{if(!m.hidden){back=document.activeElement;setTimeout(()=>m.querySelector('#semApply')?.focus(),40)}else if(back&&document.contains(back))back.focus()}).observe(m,{attributes:true,attributeFilter:['hidden']});
  m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-close]'))m.hidden=true});m.querySelector('#semApply').addEventListener('click',()=>{const o={newItems:m.querySelector('#imNew')?.checked,targets:m.querySelector('#imTargets')?.checked,cons:m.querySelector('#imCons')?.checked,counts:m.querySelector('#imCounts')?.checked,loans:m.querySelector('#imLoans')?.checked};m.hidden=true;applyImport(pendingImport,o)});return m}
function showImport(p,fname){pendingImport=p;const k=K(),m=semModal();const all=[...p.names.values()],known=all.filter(n=>findItem(n.name)),fresh=all.filter(n=>!findItem(n.name));
  const dates=p.consumption.map(c=>c.date).sort(),cDates=[...new Set(p.counts.map(c=>c.date))].sort(),last=cDates[cDates.length-1];
  const unitsNo=UNITS().filter(u=>!p.consumption.some(c=>c.unit===u.id)).map(u=>u.name);
  const laterCounts=last&&k.st.audit.some(a=>a.action==='conteo_fisico'&&a.info?.loc==='central'&&(a.localDate||'')>last);
  const pendL=p.loans.filter(l=>l.status==='pendiente').length;
  m.querySelector('#semBody').innerHTML=`<p>Archivo: <b>${esc(fname)}</b></p><p class="muted">Hojas leídas: ${esc(p.sheetsRead.join(' · '))}${p.sheetsSkipped.length?` · Sin usar: ${esc(p.sheetsSkipped.join(', '))}`:''}</p>
  <ul class="price-sum sem-sum">
   <li>📦 <b>${all.length}</b> insumos en el archivo: ${known.length} ya están en la página${fresh.length?`, <b>${fresh.length} nuevos</b>`:''}.${fresh.length?`<label class="inv-check"><input type="checkbox" id="imNew" checked/>Agregar los ${ins(fresh.length)} nuevos</label><small>${esc(fresh.slice(0,12).map(n=>n.name).join(', '))}${fresh.length>12?'…':''}</small>`:''}</li>
   ${p.targets.size?`<li>🎯 <b>${p.targets.size}</b> cantidades sugeridas.<label class="inv-check"><input type="checkbox" id="imTargets" checked/>Actualizar las cantidades sugeridas con las del archivo</label></li>`:''}
   ${p.consumption.length?`<li>🗓 <b>${p.consumption.length}</b> registros de consumo diario de <b>${p.units.size}</b> hojas de UCI, del ${dmy(dates[0])} al ${dmy(dates[dates.length-1])}.${unitsNo.length?` <span class="sem-warn">Sin registros: ${esc(unitsNo.join(', '))}.</span>`:''}<label class="inv-check"><input type="checkbox" id="imCons" checked/>Importar el consumo diario</label></li>`:''}
   ${cDates.length?`<li>🔢 Conteos de la bodega del ${esc(cDates.map(dmy).join(', '))}: quedan en el historial de cierres.<label class="inv-check"><input type="checkbox" id="imCounts" ${laterCounts?'':'checked'}/>Usar el conteo del ${dmy(last)} como existencia de la bodega central</label>${laterCounts?'<small class="sem-warn">Ya hay conteos hechos en la página después de esa fecha: déjalo sin marcar para no reemplazarlos.</small>':''}</li>`:''}
   ${p.loans.length?`<li>🤝 <b>${p.loans.length}</b> préstamos (${pendL} sin fecha de devolución).<label class="inv-check"><input type="checkbox" id="imLoans" checked/>Importar los préstamos</label></li>`:''}
  </ul>
  ${p.outliers.length?`<details open><summary class="sem-warn">⚠ ${p.outliers.length} posibles errores de digitación (se importan igual; revísalos)</summary><ul class="price-ign">${p.outliers.slice(0,25).map(o=>`<li>${esc(o.text)}</li>`).join('')}${p.outliers.length>25?`<li>…y ${p.outliers.length-25} más.</li>`:''}</ul></details>`:''}
  ${p.warnings.length?`<details><summary>Avisos (${p.warnings.length})</summary><ul class="price-ign">${p.warnings.slice(0,30).map(w=>`<li>${esc(w)}</li>`).join('')}</ul></details>`:''}
  <p class="cons-foot">Si importas otra vez, los datos importados antes se reemplazan; lo registrado en la página no se toca. Se recomienda guardar una copia de seguridad antes.</p>`;m.hidden=false}
function applyImport(p,o){if(!p)return;const k=K();let st=k.st;lastImport={snapshot:JSON.stringify({...st,undo:[]}),when:new Date().toLocaleString('es-CO',{dateStyle:'short',timeStyle:'short'})};
  const fromB=settings().planillaFromBodega,made=[];const slug=s=>clean(s).toLowerCase().replace(/ /g,'-').slice(0,40);
  const itemFor=name=>{let x=findItem(name);if(!x&&o.newItems){const info=p.names.get(clean(name))||{name,pres:''};x={id:'imp-'+slug(name),name:info.name.trim(),presentation:info.pres||'UNIDAD',target:p.targets.get(clean(name))??null,referenceBalanceNov29:null,lastFullWeek:{},unitRecorded:'unidad',factor:null,clinicalToStock:1,conversionNote:'Creado al importar el archivo',price:null,kind:'almacen',archived:false};st.catalog.push(x);made.push(x.name)}return x};
  st.moves=st.moves.filter(m=>m.source!=='importado');st.closings=coll('closings').filter(c=>c.source!=='importado');st.loans=coll('loans').filter(l=>l.source!=='importado');
  let nT=0,nC=0,nK=0,nL=0;
  if(o.targets)for(const [cn,t] of p.targets){const x=itemFor(p.names.get(cn)?.name||cn);if(x&&t!=null&&x.target!==t){x.target=t;nT++}}
  if(o.cons){const agg=new Map();for(const c of p.consumption){const x=itemFor(c.name);if(!x)continue;const key=c.unit+'|'+x.id+'|'+c.date;agg.set(key,{...c,x,qty:(agg.get(key)?.qty||0)+c.qty})}
    for(const [key,c] of agg){const m={id:'imp-'+key.replace(/\|/g,'-'),time:c.date+'T22:00:00.000Z',localDate:c.date,serviceDate:c.date,actor:'Importado del archivo',unitPriceAtMovement:c.x.price??null,conversionAtMovement:c.x.clinicalToStock??1,type:'consumo_sala',source:'importado',from:c.unit,to:null,itemId:c.x.id,qty:c.qty};if(takeFromCentral(c.unit,c.date))m.takenFrom='central';st.moves.push(m);nC++}}
  const byDate=new Map();for(const c of p.counts){const x=itemFor(c.name);if(!x)continue;(byDate.get(c.date)||byDate.set(c.date,[]).get(c.date)).push({id:x.id,target:c.target,counted:c.value,expected:null,diff:null,order:c.target!=null?Math.max(0,Math.ceil(c.target-c.value)):0})}
  for(const [d,rows] of byDate)st.closings.push({id:'imp-cierre-'+d,source:'importado',week:weekStart(d),date:d,time:d+'T22:00:00.000Z',actor:'Importado del archivo',rows});
  if(o.counts&&byDate.size){const last=[...byDate.keys()].sort().pop();for(const r of byDate.get(last)){st.counts['central|'+r.id]=+(r.counted-k.netMoves('central',r.id,last)).toFixed(4);nK++}k.log('conteo_fisico_importado',{fecha:last,insumos:nK})}
  if(o.loans)for(const l of p.loans){const x=findItem(l.itemName);st.loans.push({...l,itemId:x?.id||null});nL++}
  st.undo=[];avgCache=null;k.log('importacion_archivo',{consumos:nC,cantidades:nT,conteos:nK,prestamos:nL,nuevos:made.length});k.persist();k.view='cierre';C.ws=null;k.render();
  k.notice(`✓ Importado: ${nC} consumos diarios, ${nT} cantidades sugeridas, ${nK} existencias de bodega, ${nL} préstamos${made.length?` y ${ins(made.length)} nuevos`:''}. Revisa el cierre y la planilla de cada UCI.`);return {nC,nT,nK,nL,made:made.length}}
function undoImport(){const k=K();if(!lastImport||!confirm('¿Deshacer la importación? Los datos vuelven a como estaban antes de importar.'))return;k.st=JSON.parse(lastImport.snapshot);lastImport=null;avgCache=null;k.persist();k.render();k.notice('↶ Importación deshecha.')}
function exportWorkbook(nWeeks=4){const k=K(),U2=UI();if(!U2?.buildXlsx)return k.notice('La descarga todavía está cargando. Intenta de nuevo.');
  const end=weekStart(today()),weeks=Array.from({length:nWeeks},(_,i)=>addDays(end,-7*(nWeeks-1-i))),from=weeks[0],to=addDays(end,6),its=items(),units=UNITS(),idx=consIndex(from,to),H=a=>a.map(v=>({v,s:'h'})),sheets=[];
  const mlabel=`${MES[Number(from.slice(5,7))-1]} ${from.slice(0,4)}`+(from.slice(0,7)!==to.slice(0,7)?` A ${MES[Number(to.slice(5,7))-1]} ${to.slice(0,4)}`:'');
  // PRESTAMOS
  const ls=coll('loans').slice().sort((a,b)=>String(a.date||'').localeCompare(String(b.date||''))),lr=ls.filter(l=>l.dir==='recibe'),lp=ls.filter(l=>l.dir==='presta'),n=Math.max(lr.length,lp.length);
  const lrow=[];for(let i=0;i<n;i++){const a=lr[i],b=lp[i];const ret=l=>l.status==='pendiente'?'':(l.returnDate?dmy(l.returnDate):(l.returnText||'devuelto'));lrow.push([a?(a.date?dmy(a.date):a.dateText):'',a?.itemName||'',a?{v:a.qty,s:'num'}:'',a?.pres||'',a?.area||'',a?.resp||'',a?ret(a):'',a?.who||'','',b?(b.date?dmy(b.date):b.dateText):'',b?.itemName||'',b?{v:b.qty,s:'num'}:'',b?.pres||'',b?.area||'',b?.resp||'',b?.who||'',b?ret(b):''])}
  sheets.push({name:'PRESTAMOS',widths:[12,30,10,14,30,28,14,20,3,12,30,10,14,30,28,24,14],rows:[[{v:'SOLICITUD DE PRESTAMO DE UCI A OTRAS AREAS DE LA INSTITUCION',s:'bold'},'','','','','','','','',{v:'PRESTAMO A OTRAS AREAS DE LA INSTITUCION DE LA BODEGA UCI',s:'bold'}],H(['FECHA','INSUMO','CANTIDAD','PRESENTACION','SERVICIO QUE PRESTA','RESPONSABLE DE LA SOLICITUD','FECHA DE PAGO','QUIEN RECIBE','','FECHA','INSUMO','CANTIDAD','PRESENTACION','SERVICIO QUE PRESTA','RESPONSABLE DE LA ENTREGA','RESPONSABLE DE LA SOLICITUD','FECHA DE PAGO']),...lrow]});
  // INVENTARIO
  const cls=coll('closings').filter(c=>c.date>=addDays(from,-7)&&c.date<=to).sort((a,b)=>String(a.date).localeCompare(String(b.date))).filter((c,i,arr)=>arr.findIndex(z=>z.date===c.date)===i).slice(-6);
  const wcs=weeks.map(w=>weekCons(w)),uOrder=FILE_ORDER.filter(id=>units.some(u=>u.id===id));
  const r1=['CANTIDADES SUGERIDAS PARA CONSUMO ','INSUMO','PRESENTACION',...cls.flatMap(()=>['FECHA: ','']),...weeks.flatMap(w=>{const e=addDays(w,6),same=w.slice(5,7)===e.slice(5,7);return [`DEL ${w.slice(8)}${same?'':' DE '+MES[Number(w.slice(5,7))-1]} AL ${e.slice(8)} DE ${MES[Number(e.slice(5,7))-1]}`,...uOrder.map(()=>'')]})];
  const r2=['','','',...cls.flatMap(c=>[c.date.slice(8,10)+'-'+c.date.slice(5,7)+'-'+c.date.slice(0,4),'']),...weeks.flatMap(()=>[...uOrder.map(()=>''),''])];
  const r3=['','','',...cls.flatMap(()=>['EXISTENCIA','PEDIR']),...weeks.flatMap(()=>[...uOrder.map(id=>INV_COL[id]),'TOTAL SEMANA'])];
  const invRows=its.map(x=>[x.target==null?'':{v:x.target,s:'num'},x.name,x.presentation||'',...cls.flatMap(c=>{const r=c.rows.find(z=>z.id===x.id);return [r?.counted==null?'':{v:r.counted,s:'num'},r?{v:r.order||0,s:'num'}:'']}),...wcs.flatMap(wc=>{const e=wc.get(x.id);return [...uOrder.map(id=>({v:+(e?.by[id]||0).toFixed(4),s:'num'})),{v:+(e?.total||0).toFixed(4),s:'bold'}]})]);
  sheets.push({name:'INVENTARIO',widths:[14,40,22,...cls.flatMap(()=>[12,10]),...weeks.flatMap(()=>[...uOrder.map(()=>11),12])],rows:[H(r1),H(r2),H(r3),...invRows]});
  // CONSUMO (totales semanales correctos)
  sheets.push({name:'CONSUMO',widths:[40,22,...weeks.map(()=>22)],rows:[[{v:'CONSUMO SEMANAL UCI ADULTOS DE JUEVES A MIERCOLES',s:'title'}],[],H(['INSUMO','PRESENTACION',...weeks.map(w=>`SEMANA DEL ${dm(w)} AL ${dm(addDays(w,6))}`)]),...its.map(x=>[x.name,x.presentation||'',...wcs.map(wc=>({v:+(wc.get(x.id)?.total||0).toFixed(4),s:'num'}))])]});
  // Una hoja por UCI
  for(const u of units){const hdr=['INSUMO','PRESENTACIÓN'],let_=['',''];for(const w of weeks){weekDays(w).forEach((d,i)=>{hdr.push(Number(d.slice(8)));let_.push(DL[i])});hdr.push('TOTAL');let_.push('')}
    const rows=its.map(x=>{const r=[x.name,x.presentation||''];for(const w of weeks){let s=0;for(const d of weekDays(w)){const v=cv(idx,u.id,x.id,d);s+=v;r.push(v?{v:+v.toFixed(4),s:'num'}:'')}r.push({v:+s.toFixed(4),s:'bold'})}return r});
    sheets.push({name:SHEET_NAME[u.id]||u.name.toUpperCase(),widths:[40,22,...weeks.flatMap(()=>[...Array(7).fill(5),8])],rows:[[{v:`UNIDAD DE CUIDADOS INTENSIVOS ${(SHEET_NAME[u.id]||u.name).toUpperCase().replace(' - ADM.',' Y OFICINA ADMINISTRATIVA')} MES ${mlabel}`,s:'title'}],H(hdr),let_,...rows]})}
  const blob=U2.buildXlsx(sheets);U2.saveBlob(`LISTADO_DE_INVENTARIO_UCI_${from}_a_${to}.xlsx`,blob);toast('✓ Archivo descargado en el formato del Excel');return blob}

/* ================= Alertas para Inicio ================= */
function alertBtn(view,loc,ico,title,sub){return `<button type="button" class="alert-item" data-act="inv" data-view="${view}" data-loc="${loc}"><span class="ai-ico" aria-hidden="true">${ico}</span><span class="ai-txt"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="ai-go">Resolver →</span></button>`}
function alertItems(){const k=K();if(!k)return [];const st=k.st,out=[],t=today(),ws=weekStart(t),di=dayIdx(t),prevWs=addDays(ws,-7);const hasData=st.moves.length>0||Object.keys(st.counts).length>0;
  if(hasData){if(di===6&&!closingOf(ws))out.push(alertBtn('cierre','central','✅','Hoy miércoles toca el cierre semanal','Cuenta la bodega central y crea el pedido a la bodega principal.'));else if(di<=2&&!closingOf(prevWs))out.push(alertBtn('cierre','central','✅',`Falta el cierre de la semana del ${dm(prevWs)} al ${dm(addDays(prevWs,6))}`,'Cuenta la bodega central y crea el pedido a la bodega principal.'))}
  const so=coll('supplyOrders').filter(o=>o.status==='pendiente');if(so.length)out.push(alertBtn('cierre','central','📦',`${so.length===1?'1 pedido':so.length+' pedidos'} a la bodega principal sin recibir`,'Cuando llegue, registra la entrada en «Cierre y pedido».'));
  const pend=coll('loans').filter(l=>l.status==='pendiente');if(pend.length){const old=pend.reduce((m,l)=>l.date?Math.max(m,daysBetween(l.date,t)):m,0);out.push(alertBtn('prestamos','central','🤝',`${pend.length} ${pend.length===1?'préstamo sin devolver':'préstamos sin devolver'}`,old?`El más antiguo tiene ${old} días.`:'Revisa y marca los que ya se devolvieron.'))}
  const av=avgWeekly(),rev=items().filter(x=>metaFlag(x.target??null,av.get(x.id)?.avg));if(rev.length)out.push(alertBtn('unidades','central','📏',`${rev.length} ${rev.length===1?'insumo':'insumos'} con la cantidad sugerida por revisar`,'La meta no alcanza para una semana o parece estar en otra unidad.'));
  return out}

/* ================= 6. Hojas del archivo: la misma forma de trabajar del Google Sheets de las auxiliares ================= */
const H={sheet:'ucin',month:null,q:'',onlyUsed:false};
const HOJA_TABS=()=>[['prestamos','PRESTAMOS'],['inventario','INVENTARIO'],['consumo','CONSUMO'],...UNITS().map(u=>[u.id,SHEET_NAME[u.id]||String(u.name).toUpperCase()])];
const monthDays=ym=>{const [y,m]=ym.split('-').map(Number),n=new Date(Date.UTC(y,m,0)).getUTCDate();return Array.from({length:n},(_,i)=>`${ym}-${String(i+1).padStart(2,'0')}`)};
const monthWeeks=ym=>{const d=monthDays(ym),out=[];for(let ws=weekStart(d[0]);ws<=d[d.length-1];ws=addDays(ws,7))out.push(ws);return out};
const shiftMonth=(ym,n)=>{let [y,m]=ym.split('-').map(Number);m+=n;while(m<1){m+=12;y--}while(m>12){m-=12;y++}return y+'-'+String(m).padStart(2,'0')};
const priceOf=x=>{const p=x?.price;return p==null||p===''||!Number.isFinite(Number(p))?null:Number(p)};
const costOf=(x,q)=>{const p=priceOf(x);return p==null?null:q*p/(Number(x?.clinicalToStock)>0?Number(x.clinicalToStock):1)};
const money=n=>'$'+Math.round(Number(n)||0).toLocaleString('es-CO');
const z=v=>v?nf(v):'';
const HOJA_TIP={
  uci:'Igual que la hoja de la UCI en el archivo: una fila por insumo y una casilla por día, de <b>jueves a miércoles</b>. Escribe lo que se gastó y sal de la casilla: se guarda sola y suma en TOTAL. Los días en gris son del mes anterior o siguiente (como en la hoja). <b>Enter</b> o <b>↑ ↓</b> pasan a la fila de abajo o de arriba.',
  consumo:'Igual que la hoja CONSUMO: suma lo que gastaron todas las UCI en cada semana del mes. Se llena sola con lo que se escribe en la hoja de cada UCI. Con el precio por unidad calcula el costo del mes de cada insumo.',
  inventario:'Igual que la hoja INVENTARIO: cantidad sugerida, lo que había en la bodega UCI al cerrar cada semana (EXISTENCIA), lo que se pidió (PEDIR) y lo que gastó cada UCI. Para contar y pedir usa «Cierre y pedido»; aquí se ve el resultado como en la hoja.',
  prestamos:'Igual que la hoja PRESTAMOS: a la izquierda lo que la UCI pide prestado a otras áreas y a la derecha lo que la bodega UCI presta. Lo que no tiene FECHA DE PAGO sigue pendiente (en amarillo). Los nombres quedan solo en este equipo.'
};
function renderHojas(){const k=K(),t=today(),cur=t.slice(0,7);H.month=H.month||cur;
  const tabs=HOJA_TABS();if(!tabs.some(([id])=>id===H.sheet))H.sheet='ucin';
  const ym=H.month,mo=Number(ym.slice(5,7)),mesTxt=MES[mo-1]+' '+ym.slice(0,4),kind=['prestamos','inventario','consumo'].includes(H.sheet)?H.sheet:'uci';
  const sheet=kind==='prestamos'?hojaPrestamos(ym,t):kind==='inventario'?hojaInventario(ym,t):kind==='consumo'?hojaConsumo(ym,t):hojaUci(H.sheet,ym,t);
  k.el('invBody').innerHTML=`<div class="hj-book">
  <div class="hj-bar"><span class="hj-file" aria-hidden="true">📗</span><b class="hj-name">LISTADO DE INVENTARIO</b>
   <span class="sem-week"><button type="button" class="inv-btn secondary" id="hjPrev" aria-label="Mes anterior">◀</button><b>${mesTxt}</b><button type="button" class="inv-btn secondary" id="hjNext" aria-label="Mes siguiente" ${ym>=cur?'disabled':''}>▶</button>${ym!==cur?'<button type="button" class="inv-btn secondary" id="hjNow">Este mes</button>':''}</span>
   <label class="hj-pick">Hoja <select id="hjSheet">${tabs.map(([id,n])=>`<option value="${esc(id)}" ${id===H.sheet?'selected':''}>${esc(n)}</option>`).join('')}</select></label>
   ${kind==='prestamos'?'<button type="button" class="inv-btn" id="hjLoan">➕ Registrar préstamo</button>':`<input id="hjSearch" type="search" placeholder="Buscar insumo…" value="${esc(H.q)}" aria-label="Buscar insumo"/><label class="inv-check"><input type="checkbox" id="hjUsed" ${H.onlyUsed?'checked':''}/>Solo filas con datos</label>`}
   ${kind==='inventario'?'<button type="button" class="inv-btn" id="hjCierre">✅ Ir a cierre y pedido</button>':''}
  </div>
  <p class="hj-tip">${HOJA_TIP[kind]}</p>
  <div class="hj-sheet" data-nosearch>${sheet}</div>
  <nav class="hj-tabs" aria-label="Hojas del archivo">${tabs.map(([id,n])=>`<button type="button" class="hj-tab ${id===H.sheet?'on':''}" data-hoja="${esc(id)}" ${id===H.sheet?'aria-current="page"':''}>${esc(n)}</button>`).join('')}</nav></div>`;
  const body=k.el('invBody'),go=()=>{rerender();if(kind!=='prestamos'){const s=k.el('hjSearch');if(s&&document.activeElement!==s&&H._focus){s.focus();s.setSelectionRange(s.value.length,s.value.length)}}H._focus=false};
  k.el('hjPrev').onclick=()=>{H.month=shiftMonth(ym,-1);go()};k.el('hjNext').onclick=()=>{H.month=shiftMonth(ym,1);go()};k.el('hjNow')&&(k.el('hjNow').onclick=()=>{H.month=cur;go()});
  k.el('hjSheet').onchange=e=>{H.sheet=e.target.value;go()};
  body.querySelectorAll('[data-hoja]').forEach(b=>b.onclick=()=>{H.sheet=b.dataset.hoja;go();k.el('invBody').querySelector('.hj-tab.on')?.scrollIntoView({block:'nearest',inline:'center'})});
  k.el('hjSearch')&&(k.el('hjSearch').oninput=e=>{H.q=e.target.value;H._focus=true;go()});
  k.el('hjUsed')&&(k.el('hjUsed').onchange=e=>{H.onlyUsed=e.target.checked;go()});
  const nav=v=>document.querySelector(`#invNav [data-invview="${v}"]`)?.click();
  k.el('hjLoan')&&(k.el('hjLoan').onclick=()=>nav('prestamos'));k.el('hjCierre')&&(k.el('hjCierre').onclick=()=>nav('cierre'));
  if(kind==='uci')bindHojaUci(body,H.sheet);
}
function hojaRows(rows){const q=clean(H.q);return rows.filter(r=>(!q||clean(r.x.name).includes(q))&&(!H.onlyUsed||r.used))}
function hojaUci(unit,ym,t){const weeks=monthWeeks(ym),from=weeks[0],to=addDays(weeks[weeks.length-1],6),idx=consIndex(from,to),inM=d=>d.slice(0,7)===ym;
  const all=items().map(x=>{const wk=weeks.map(ws=>weekDays(ws).map(d=>cv(idx,unit,x.id,d)));const month=weeks.reduce((a,ws,w)=>a+weekDays(ws).reduce((b,d,i)=>b+(inM(d)?wk[w][i]:0),0),0);return {x,wk,month,used:wk.some(w=>w.some(v=>v>0))}});
  const rows=hojaRows(all),cost=rows.reduce((a,r)=>a+(costOf(r.x,r.month)||0),0),name=SHEET_NAME[unit]||unitName(unit).toUpperCase(),mes=MES[Number(ym.slice(5,7))-1];
  const title=unit==='administracion'?`COORDINACIÓN - ADMINISTRATIVO · MES ${mes}`:`UNIDAD DE CUIDADOS INTENSIVOS ${name} · MES ${mes}`;
  return `<table class="hj-grid hj-uci"><thead><tr class="hj-title"><th colspan="${2+weeks.length*8+2}">${esc(title)}</th></tr>
  <tr><th rowspan="2" class="hj-first">INSUMO</th>${weeks.map(ws=>`<th colspan="8" class="hj-wk">${dm(ws)} – ${dm(addDays(ws,6))}</th>`).join('')}<th rowspan="2" class="hj-tm">TOTAL MES</th><th rowspan="2" class="hj-tm">COSTO MES</th></tr>
  <tr>${weeks.map(ws=>weekDays(ws).map((d,i)=>`<th class="hj-d${inM(d)?'':' hj-out'}${d===t?' hj-today':''}">${DL[i]}<small>${d.slice(8)}</small></th>`).join('')+'<th class="hj-wt">TOTAL</th>').join('')}</tr></thead>
  <tbody>${rows.map(r=>{const c=costOf(r.x,r.month);return `<tr data-row="${esc(r.x.id)}"><th class="hj-first" scope="row">${esc(r.x.name)}<small>${esc(emp(r.x))}</small></th>${weeks.map((ws,w)=>weekDays(ws).map((d,i)=>`<td class="${inM(d)?'':'hj-out'}"><input class="hj-cell" type="number" inputmode="decimal" min="0" step="any" data-item="${esc(r.x.id)}" data-date="${d}" data-wk="${w}" value="${r.wk[w][i]?+r.wk[w][i].toFixed(4):''}" ${d>t?'disabled title="Día futuro"':''} aria-label="${esc(r.x.name)}, ${DNAME[i]} ${dm(d)}"/></td>`).join('')+`<td class="hj-wt" data-wt="${w}">${z(r.wk[w].reduce((a,b)=>a+b,0))}</td>`).join('')}<td class="hj-tm" data-mt>${z(r.month)}</td><td class="hj-tm" data-ct>${c==null?(r.month?'<span class="hj-np" title="Este insumo no tiene precio">sin precio</span>':''):(r.month?money(c):'')}</td></tr>`}).join('')||`<tr><td colspan="${2+weeks.length*8+2}" class="hj-empty">${H.onlyUsed?'Este mes no hay consumos. Desmarca «Solo filas con datos» para escribir.':'Ningún insumo coincide con la búsqueda.'}</td></tr>`}</tbody>
  <tfoot><tr><th class="hj-first">COSTO DE LA HOJA</th><td colspan="${weeks.length*8}"></td><td class="hj-tm"></td><td class="hj-tm" data-ctot><b>${money(cost)}</b></td></tr></tfoot></table>`}
function bindHojaUci(body,unit){const ym=H.month,inM=d=>d.slice(0,7)===ym;
  const recalc=tr=>{const x=K().getSku(tr.dataset.row),cells=[...tr.querySelectorAll('.hj-cell')];
    tr.querySelectorAll('[data-wt]').forEach(td=>{td.textContent=z(cells.filter(c=>c.dataset.wk===td.dataset.wt).reduce((a,c)=>a+(num(c.value)||0),0))});
    const m=cells.filter(c=>inM(c.dataset.date)).reduce((a,c)=>a+(num(c.value)||0),0),c=costOf(x,m);tr.querySelector('[data-mt]').textContent=z(m);
    tr.querySelector('[data-ct]').innerHTML=c==null?(m?'<span class="hj-np">sin precio</span>':''):(m?money(c):'');
    const tot=[...body.querySelectorAll('tr[data-row]')].reduce((a,r)=>{const xx=K().getSku(r.dataset.row),mm=[...r.querySelectorAll('.hj-cell')].filter(i=>inM(i.dataset.date)).reduce((s,i)=>s+(num(i.value)||0),0);return a+(costOf(xx,mm)||0)},0);
    const ct=body.querySelector('[data-ctot]');if(ct)ct.innerHTML=`<b>${money(tot)}</b>`};
  body.querySelectorAll('.hj-cell').forEach(inp=>{inp.addEventListener('change',()=>{commitCell(inp,unit);recalc(inp.closest('tr'))});
    inp.addEventListener('keydown',e=>{if(!['Enter','ArrowDown','ArrowUp'].includes(e.key))return;e.preventDefault();const col=[...body.querySelectorAll(`.hj-cell[data-date="${inp.dataset.date}"]`)],i=col.indexOf(inp),nx=col[i+(e.key==='ArrowUp'?-1:1)];if(nx){nx.focus();nx.select()}else inp.blur()})});
}
function monthConsByWeek(ym){const weeks=monthWeeks(ym),from=weeks[0],to=addDays(weeks[weeks.length-1],6),k=K(),r=new Map();
  for(const m of k.st.moves){if(!isCons(m))continue;const d=k.recordDate(m);if(!d||d<from||d>to)continue;const w=Math.floor(daysBetween(from,d)/7);let e=r.get(m.itemId);if(!e){e={wk:weeks.map(()=>0),month:0,by:{}};r.set(m.itemId,e)}const q=Number(m.qty)||0;e.wk[w]+=q;if(d.slice(0,7)===ym){e.month+=q;e.by[m.from]=(e.by[m.from]||0)+q}}
  return {weeks,r}}
function hojaConsumo(ym){const {weeks,r}=monthConsByWeek(ym),mes=MES[Number(ym.slice(5,7))-1];
  const rows=hojaRows(items().map(x=>{const e=r.get(x.id)||{wk:weeks.map(()=>0),month:0};return {x,...e,used:e.month>0||e.wk.some(v=>v>0),cost:costOf(x,e.month)}}));
  const tot=rows.reduce((a,b)=>a+(b.cost||0),0);
  return `<table class="hj-grid"><thead><tr class="hj-title"><th colspan="${weeks.length+5}">CONSUMO DE INSUMOS · TODAS LAS UCI · MES ${mes}</th></tr>
  <tr><th class="hj-first">INSUMO</th><th>PRESENTACIÓN</th>${weeks.map(ws=>`<th class="hj-wk">SEMANA<small>${dm(ws)} – ${dm(addDays(ws,6))}</small></th>`).join('')}<th class="hj-tm">TOTAL MES</th><th class="hj-tm">PRECIO UNIDAD</th><th class="hj-tm">COSTO MES</th></tr></thead>
  <tbody>${rows.map(r=>`<tr><th class="hj-first" scope="row">${esc(r.x.name)}</th><td>${esc(r.x.presentation||'')}</td>${r.wk.map(v=>`<td class="n">${z(v)}</td>`).join('')}<td class="hj-tm n">${z(r.month)}</td><td class="n">${priceOf(r.x)==null?'<span class="hj-np">sin precio</span>':money(priceOf(r.x))}</td><td class="hj-tm n">${r.cost?money(r.cost):''}</td></tr>`).join('')||`<tr><td colspan="${weeks.length+5}" class="hj-empty">Sin datos.</td></tr>`}</tbody>
  <tfoot><tr><th class="hj-first">COSTO DEL MES</th><td colspan="${weeks.length+3}"></td><td class="hj-tm n"><b>${money(tot)}</b></td></tr></tfoot></table>`}
function hojaInventario(ym){const weeks=monthWeeks(ym),units=UNITS(),mes=MES[Number(ym.slice(5,7))-1];
  const W=weeks.map(ws=>({ws,cl:closingOf(ws,true),wc:weekCons(ws)}));
  const rows=hojaRows(items().map(x=>{const per=W.map(w=>{const s=w.cl?.rows.find(r=>r.id===x.id),c=w.wc.get(x.id)||{by:{},total:0};return {ex:s?.counted??null,ped:s?.order||0,by:c.by,tot:c.total}});return {x,per,used:per.some(p=>p.ex!=null||p.ped||p.tot)}}));
  const span=2+units.length;
  return `<table class="hj-grid hj-inv"><thead><tr class="hj-title"><th colspan="${3+weeks.length*span}">INVENTARIO BODEGA UCI · MES ${mes}</th></tr>
  <tr><th rowspan="2" class="hj-first">INSUMO</th><th rowspan="2">PRESENTACIÓN</th><th rowspan="2" class="hj-tm">CANTIDAD SUGERIDA</th>${W.map(w=>`<th colspan="${span}" class="hj-wk">CIERRE ${dm(addDays(w.ws,6))}${w.cl?'':' <small>(sin cierre)</small>'}</th>`).join('')}</tr>
  <tr>${W.map(()=>`<th class="hj-ex">EXISTENCIA</th><th class="hj-ex">PEDIR</th>${units.map(u=>`<th>${esc(INV_COL[u.id]||u.name)}</th>`).join('')}`).join('')}</tr></thead>
  <tbody>${rows.map(r=>`<tr><th class="hj-first" scope="row">${esc(r.x.name)}</th><td>${esc(r.x.presentation||'')}</td><td class="hj-tm n">${r.x.target??''}</td>${r.per.map(p=>`<td class="hj-ex n">${p.ex==null?'':nf(p.ex)}</td><td class="hj-ex n">${z(p.ped)}</td>${units.map(u=>`<td class="n">${z(p.by[u.id])}</td>`).join('')}`).join('')}</tr>`).join('')||`<tr><td colspan="${3+weeks.length*span}" class="hj-empty">Sin datos.</td></tr>`}</tbody></table>`}
function hojaPrestamos(ym,t){const list=coll('loans').filter(l=>l.status==='pendiente'||String(l.date||'').slice(0,7)===ym||String(l.returnDate||'').slice(0,7)===ym).sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')));
  const tbl=(dir,title,servicio)=>{const L2=list.filter(l=>l.dir===dir);return `<table class="hj-grid hj-loan"><thead><tr class="hj-title"><th colspan="8">${title}</th></tr><tr><th>FECHA</th><th>INSUMO</th><th>CANTIDAD</th><th>PRESENTACION</th><th>${servicio}</th><th>RESPONSABLE</th><th>FECHA DE PAGO</th><th>QUIEN RECIBE</th></tr></thead>
   <tbody>${L2.map(l=>`<tr class="${l.status==='pendiente'?'hj-pend':''}"><td>${l.date?dmy(l.date):esc(l.dateText||'')}</td><td>${esc(l.itemName)}</td><td class="n">${nf(l.qty)}</td><td>${esc(l.pres||'')}</td><td>${esc(l.area||'')}</td><td>${esc(l.resp||'')}</td><td>${l.status==='pendiente'?`<span class="hj-np">pendiente${l.date?' · '+daysBetween(l.date,t)+' días':''}</span>`:(l.returnDate?dmy(l.returnDate):esc(l.returnText||'✓'))}</td><td>${esc(l.who||'')}</td></tr>`).join('')||'<tr><td colspan="8" class="hj-empty">Sin préstamos este mes.</td></tr>'}</tbody></table>`};
  return `<div class="hj-two">${tbl('recibe','SOLICITUD DE PRÉSTAMO DE UCI A OTRAS ÁREAS','SERVICIO QUE PRESTA')}${tbl('presta','PRÉSTAMO A OTRAS ÁREAS DE LA BODEGA UCI','SERVICIO QUE SOLICITA')}</div>`}

/* ================= 7. API para el «Modo fácil» (facil.js): mismas reglas que las pestañas completas ================= */
const easy={
  units:()=>UNITS(),unitName,items,emp,findItem,today,weekStart,
  // cuánto usó cada insumo esta UCI en los últimos 28 días (para poner primero los más usados)
  recent(unit){const k=K(),from=addDays(today(),-28),r=new Map();for(const m of k.st.moves){if(!isCons(m)||m.from!==unit)continue;const d=k.recordDate(m);if(d<from)continue;r.set(m.itemId,(r.get(m.itemId)||0)+(Number(m.qty)||0))}return r},
  dayCons(unit,d){const k=K(),r=new Map();for(const m of k.st.moves){if(m.type!=='consumo_sala'||m.from!==unit||k.recordDate(m)!==d)continue;r.set(m.itemId,(r.get(m.itemId)||0)+(Number(m.qty)||0))}return r},
  addConsumption(unit,d,list){const k=K(),st=k.st,ids=[];
    for(const {id,qty} of list){if(!(qty>0))continue;const x=k.getSku(id);const m={id:uid('pl'),time:new Date().toISOString(),localDate:k.date(),actor:st.operator||'Sin identificar',unitPriceAtMovement:x?.price??null,conversionAtMovement:x?.clinicalToStock??1,serviceDate:d,type:'consumo_sala',source:'planilla',from:unit,to:null,itemId:id,qty:+qty};if(takeFromCentral(unit,d))m.takenFrom='central';st.moves.push(m);ids.push(m.id)}
    if(!ids.length)return 0;avgCache=null;k.pushUndo({label:`Gasto de ${unitName(unit)} del ${dm(d)} (${ins(ids.length)})`,moves:ids});k.log('planilla_facil',{unit,date:d,insumos:ids.length});k.persist();k.head();return ids.length},
  envioStart,
  // 🚚 la bodega envía a una UCI: entra a la UCI y sale de la bodega. Desde el primer envío, lo que la UCI gasta se descuenta de la UCI.
  sendToUnit(unit,list){const k=K(),st=k.st,d=k.date(),set=settings();set.envioUnits=set.envioUnits||{};if(!set.envioUnits[unit])set.envioUnits[unit]=d;
    const counts=[],ids=[],eid=uid('envio');let value=0;
    for(const {id,qty} of list){if(!(qty>0))continue;const x=k.getSku(id),key=unit+'|'+id;
      if(st.counts[key]==null){counts.push({key,prev:null});st.counts[key]=-k.netMoves(unit,id)}
      const m={id:uid('env'),time:new Date().toISOString(),localDate:d,actor:st.operator||'Sin identificar',unitPriceAtMovement:x?.price??null,conversionAtMovement:x?.clinicalToStock??1,type:'despacho',source:'envio',envioId:eid,from:'central',to:unit,itemId:id,qty:+qty};
      st.moves.push(m);ids.push(m.id);value+=valueOf(x,+qty)||0}
    if(!ids.length)return {n:0,value:0};avgCache=null;
    k.pushUndo({label:`Envío a ${unitName(unit)} (${ins(ids.length)})`,moves:ids,counts});k.log('envio_uci',{unit,insumos:ids.length,valor:Math.round(value)});k.persist();k.head();return {n:ids.length,value}},
  value:(id,q)=>valueOf(K().getSku(id),q),
  // 📋 consolidado del mes de una UCI: recibido, gastado y lo que queda, en cantidad y en plata
  unitSummary(unit,ym){const k=K(),start=envioStart(unit);let antes=0;const by=new Map(),env=new Map(),row=id=>{let r=by.get(id);if(!r){r={id,rec:0,gas:0};by.set(id,r)}return r};
    for(const m of k.st.moves){const d=k.recordDate(m)||'';if(d.slice(0,7)!==ym)continue;const q=Number(m.qty)||0;
      if(m.to===unit&&(m.type==='despacho'||m.type==='traslado')){row(m.itemId).rec+=q;const g=m.envioId||m.requestId||d;let e=env.get(g);if(!e){e={date:d,n:0,value:0};env.set(g,e)}e.n++;e.value+=valueOf(k.getSku(m.itemId),q)||0}
      else if(isCons(m)&&m.from===unit){if(start&&d<start)antes+=valueOf(k.getSku(m.itemId),q)||0;else row(m.itemId).gas+=q}}
    for(const x of items()){const s=k.stock(unit,x.id);if(s!=null&&s>0)row(x.id)}
    const rows=[...by.values()].map(r=>{const x=k.getSku(r.id),q=k.stock(unit,r.id);return {...r,name:x?.name||r.id,pres:emp(x||{}),queda:q,vRec:valueOf(x,r.rec),vGas:valueOf(x,r.gas),vQueda:q!=null&&q>0?valueOf(x,q):0,noPrice:valueOf(x,1)==null}});
    const sum=f=>rows.reduce((a,r)=>a+(r[f]||0),0);
    rows.sort((a,b)=>((b.vRec||0)+(b.vGas||0))-((a.vRec||0)+(a.vGas||0))||a.name.localeCompare(b.name));
    return {rows,rec:sum('vRec'),gas:sum('vGas'),queda:sum('vQueda'),envios:[...env.values()].sort((a,b)=>b.date.localeCompare(a.date)),active:!!start,start,antes}},
  // 🛏 condición de cada paciente por cama y descuento automático diario según su condición
  beds:unit=>{const k=K(),n=k.beds.count(unit);return Array.from({length:n},(_,b)=>{const s=k.beds.get(unit,b);return {bed:b,profile:s?.active?s.profile:'vacia'}})},
  bedDayValue(unit,b,p){const k=K();return k.beds.daily(unit,b,p).reduce((a,r)=>a+(valueOf(k.getSku(r.id),r.qty)||0),0)},
  setBeds(unit,map){const k=K();let n=0;for(const [b,p] of Object.entries(map)){k.beds.set(unit,+b,p);n++}if(n){k.persist();k.head()}return n},
  // Una vez por día y por cama ocupada: resta de la UCI lo que gasta ese paciente según su condición (si no se abrió la app, pone al día hasta 14 días).
  // Ids fijos por cama-día-insumo: aunque lo corran dos equipos, no se duplica.
  runDaily(){const k=K(),st=k.st,set=settings(),t=today();if(!k.beds)return 0;set.autoDaily=set.autoDaily||{};const have=new Set(st.moves.map(m=>m.id));let made=0;
    for(const u of UNITS()){const n=k.beds.count(u.id);for(let b=0;b<n;b++){const key=u.id+'|'+b,s=k.beds.get(u.id,b);
      if(!s?.active){set.autoDaily[key]=addDays(t,-1);continue}   // vacía: si hoy llega un paciente, hoy sí se descuenta
      let d=set.autoDaily[key]?addDays(set.autoDaily[key],1):t;if(daysBetween(d,t)>13)d=addDays(t,-13);
      const lines=k.beds.daily(u.id,b);
      for(;d<=t;d=addDays(d,1))for(const {id,qty} of lines){const mid=`auto-${u.id}-${b+1}-${d}-${id}`;if(have.has(mid))continue;const x=k.getSku(id);
        const m={id:mid,time:d+'T11:00:00.000Z',localDate:d,serviceDate:d,actor:'Automático (condición del paciente)',unitPriceAtMovement:x?.price??null,conversionAtMovement:x?.clinicalToStock??1,patientState:s.label,type:'consumo_paciente',source:'auto',from:u.id,to:null,itemId:id,qty,bed:`${u.id}-${b+1}`};
        if(takeFromCentral(u.id,d))m.takenFrom='central';st.moves.push(m);have.add(mid);made++}
      set.autoDaily[key]=t}}
    if(made){avgCache=null;k.log('consumo_automatico',{fecha:t,registros:made});k.persist();k.head()}return made},
  autoDay(unit,d){const k=K();let n=0,v=0;const beds=new Set();for(const m of k.st.moves){if(m.source!=='auto'||m.from!==unit||m.serviceDate!==d)continue;n++;v+=valueOf(k.getSku(m.itemId),Number(m.qty)||0)||0;beds.add(m.bed)}return {n,value:v,patients:beds.size}},
  // 📥 lo que llegó del pedido central: suma a la bodega principal
  pendingReceipt(){const k=K(),o=coll('supplyOrders').filter(o=>o.status==='pendiente').sort((a,b)=>String(b.time).localeCompare(String(a.time)))[0];
    if(o)return {kind:'order',id:o.id,date:o.date,lines:o.lines.map(l=>({id:l.id,qty:l.qty}))};
    const lim=addDays(today(),-14),cl=coll('closings').filter(c=>!c.receivedAt&&String(c.date)>=lim&&c.rows.some(r=>r.order>0)).sort((a,b)=>String(b.time||b.date).localeCompare(String(a.time||a.date)))[0];
    return cl?{kind:'closing',id:cl.id,date:cl.date,lines:cl.rows.filter(r=>r.order>0).map(r=>({id:r.id,qty:r.order}))}:null},
  receive(list,src){const k=K(),st=k.st,ids=[],d=k.date();let value=0;
    for(const {id,qty} of list){if(!(qty>0))continue;const x=k.getSku(id);const m={id:uid('ent'),time:new Date().toISOString(),localDate:d,actor:st.operator||'Sin identificar',unitPriceAtMovement:x?.price??null,conversionAtMovement:x?.clinicalToStock??1,type:'recepcion',source:'bodega_principal',orderId:src?.id||null,from:null,to:'central',itemId:id,qty:+qty};st.moves.push(m);ids.push(m.id);value+=valueOf(x,+qty)||0}
    if(!ids.length)return {n:0,value:0};const replace=[];
    if(src?.kind==='order'){const o=coll('supplyOrders').find(z=>z.id===src.id);if(o){replace.push({coll:'supplyOrders',obj:JSON.parse(JSON.stringify(o))});o.status='recibido';o.receivedAt=d;o.received=list.filter(l=>l.qty>0)}}
    if(src?.kind==='closing'){const c=coll('closings').find(z=>z.id===src.id);if(c){replace.push({coll:'closings',obj:JSON.parse(JSON.stringify(c))});c.receivedAt=d}}
    avgCache=null;k.pushUndo({label:`Llegó el pedido central (${ins(ids.length)})`,moves:ids,...(replace.length?{replace}:{})});k.log('entrada_bodega_principal',{lineas:ids.length,origen:'modo fácil'});k.persist();k.head();return {n:ids.length,value}},
  expected:id=>K().stock('central',id),
  stock:(loc,id)=>K().stock(loc,id),
  saveCount(list){const k=K(),st=k.st,ws=weekStart(today()),counts=[],rows=[];
    for(const {id,counted} of list){if(counted==null||!(counted>=0))continue;const x=k.getSku(id),key='central|'+id,sys=k.stock('central',id);
      if(sys===null||Math.abs(sys-counted)>1e-9){counts.push({key,prev:st.counts[key]??null});st.counts[key]=counted-k.netMoves('central',id);k.log('conteo_fisico',{loc:'central',item:id,anterior:sys,nuevo:counted,origen:'modo fácil'})}
      const target=x?.target??null;rows.push({id,target,expected:sys,counted,diff:sys==null?null:+(counted-sys).toFixed(2),order:target!=null?Math.max(0,Math.ceil(target-counted)):0})}
    if(!rows.length)return [];
    const own=closingOf(ws),list2=coll('closings');
    const closing={id:own?.id||uid('cierre'),week:ws,date:k.date(),time:new Date().toISOString(),actor:st.operator||'Sin identificar',rows:[...(own?.rows||[]).filter(r=>!rows.some(n=>n.id===r.id)),...rows]};
    if(own)list2[list2.indexOf(own)]=closing;else list2.push(closing);
    k.pushUndo({label:`Conteo de la bodega (${ins(rows.length)})`,counts,...(own?{replace:[{coll:'closings',obj:own}]}:{remove:{closings:[closing.id]}})});
    k.log('cierre_semanal',{semana:ws,contados:rows.length,origen:'modo fácil'});k.persist();k.head();
    return rows.filter(r=>r.order>0).map(r=>({...r,name:k.getSku(r.id)?.name||r.id,pres:emp(k.getSku(r.id)||{})}))},
  loans:()=>coll('loans').slice().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))),
  addLoan(o){const k=K(),st=k.st,x=k.getSku(o.itemId)||findItem(o.itemName||''),d=today();
    const loan={id:uid('ln'),dir:o.dir,date:d,itemId:x?.id||null,itemName:x?.name||o.itemName,qty:+o.qty,pres:x?.presentation||'',area:o.area,resp:st.operator||'',who:o.who||'',note:'',status:'pendiente',created:new Date().toISOString(),actor:st.operator||'Sin identificar'};
    const ids=[];if(x){const m=loanMove(loan,o.dir==='presta'?'prestamo_salida':'prestamo_entrada',d);ids.push(m.id);loan.moveId=m.id}
    coll('loans').push(loan);k.pushUndo({label:`Préstamo ${o.dir==='presta'?'a':'de'} ${o.area}: ${nf(loan.qty)} ${loan.itemName}`,moves:ids,remove:{loans:[loan.id]}});k.log('prestamo',{dir:o.dir,area:o.area,item:loan.itemName,qty:loan.qty});k.persist();k.head();return loan},
  returnLoan:id=>returnLoan(id,today()),
  areas:()=>[...new Set(coll('loans').map(l=>l.area).filter(Boolean))].sort()
};

window.UciSemanal={easy,views:{planilla:renderPlanilla,hojas:renderHojas,cierre:renderCierre,prestamos:renderPrestamos,unidades:renderUnidades,archivo:renderArchivo},alertItems,exportWorkbook,importBuffer,applyImport,parseWorkbook,readWorkbook,weekStart,_state:{P,C,L,U}};
})();
