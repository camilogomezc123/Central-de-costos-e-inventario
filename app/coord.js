/* UCI Occidente · PANEL DEL COORDINADOR
 * Un solo menú por tareas que junta todo: Inventario, UCI en 3D, precios y la Torre de gestión.
 *   🏠 Hoy · 🛏 Pacientes y UCIs · 📦 Bodega e insumos · 💰 Costos y presupuesto · ⚙ Ajustes y datos
 * En computador va en la barra de la izquierda; en celular, abajo (cada área abre su lista).
 * No cambia la lógica de cada módulo: cada opción abre la pestaña o sección que ya existía.
 * «Hoy» muestra el resumen real del día (camas, gasto, pedidos, préstamos y qué UCI ya anotó).
 */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const K=()=>window.UciInventory?._core,E=()=>window.UciSemanal?.easy;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Math.round(Number(n)||0).toLocaleString('es-CO');
const clean=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const PART_KEY='uci_coord_parte_v1';
const mq=window.matchMedia('(max-width:760px)');

// Cada opción: view = pestaña de la app · inv = sección de Inventario · torre = pestaña del simulador
const AREAS=[
  {id:'hoy',icon:'🏠',name:'Hoy',parts:[
    {id:'resumen',icon:'📊',name:'Resumen del día',view:'home',desc:'Camas ocupadas, gasto, pedidos, préstamos y qué UCI ya anotó hoy.'},
    {id:'cdo',icon:'🧭',name:'CDO Intelligence · Decidir hoy',href:'./cdo/',desc:'Decisiones del día, delegados, por verificar y estado de cada fuente (requiere usuario propio).'},
    {id:'turno',icon:'🚑',name:'Turno y traslados',torre:'Torre UCI',desc:'Pendientes de la ronda, traslados y el hospital 3D por pisos.'}]},
  {id:'pac',icon:'🛏',name:'Pacientes y UCIs',parts:[
    {id:'3d',icon:'🧊',name:'Camas en 3D y costo',view:'tour'},
    {id:'paciente',icon:'🛏',name:'Consumo por cama',inv:'paciente'},
    {id:'registro',icon:'🧾',name:'Consumo del área',inv:'registro'},
    {id:'tray',icon:'🧭',name:'Trayectoria del paciente',torre:'Trayectoria individual'},
    {id:'estancia',icon:'⏳',name:'Estancia y riesgos',torre:'Estancia y riesgos'},
    {id:'posuci',icon:'🏡',name:'Seguimiento después de la UCI',torre:'CDO Recovery Intelligence'}]},
  {id:'bod',icon:'📦',name:'Bodega e insumos',parts:[
    {id:'bodega',icon:'📦',name:'Existencias',inv:'bodega'},
    {id:'conteo',icon:'🔢',name:'Conteo rápido',inv:'conteo'},
    {id:'planilla',icon:'🗓',name:'Planilla semanal',inv:'planilla'},
    {id:'pedidos',icon:'🛒',name:'Pedidos de las UCI',inv:'pedidos'},
    {id:'despachos',icon:'🚚',name:'Despachar pedidos',inv:'despachos'},
    {id:'prestamos',icon:'🤝',name:'Préstamos',inv:'prestamos'},
    {id:'movimientos',icon:'📥',name:'Entradas y traslados',inv:'movimientos'},
    {id:'cierre',icon:'✅',name:'Cierre y pedido semanal',inv:'cierre'},
    {id:'cruce',icon:'⚖️',name:'Consumo vs. bodega',inv:'cruce'},
    {id:'prevision',icon:'🔮',name:'Proyección 7 días',inv:'prevision'}]},
  {id:'cos',icon:'💰',name:'Costos y presupuesto',parts:[
    {id:'costomes',icon:'📅',name:'Costo mensual',inv:'costomes'},
    {id:'inputs',icon:'💲',name:'Precios de insumos',view:'inputs'},
    {id:'informes',icon:'📥',name:'Informes y descargas',inv:'informes'},
    {id:'prediccion',icon:'📈',name:'Predicción y costo',torre:'Predicción y costo'},
    {id:'presupuesto',icon:'🧮',name:'Presupuesto médico',torre:'Presupuesto'},
    {id:'agora',icon:'🏛',name:'Actividad por programa',torre:'ÁGORA'},
    {id:'desenlaces',icon:'🔎',name:'Desenlaces de casos parecidos',torre:'CDO Predictive Intelligence'},
    {id:'comparar',icon:'⚖️',name:'Comparar dos recorridos',torre:'Economía en salud'},
    {id:'qaly',icon:'❤️',name:'Riesgo y valor en salud',torre:'Riesgos, QALY y DALY'},
    {id:'guardadas',icon:'🗂',name:'Comparaciones guardadas',torre:'CDO Health Economics'}]},
  {id:'aju',icon:'⚙️',name:'Ajustes y datos',parts:[
    {id:'plantillas',icon:'🧩',name:'Insumos por tipo de paciente',inv:'plantillas'},
    {id:'unidades',icon:'📏',name:'Unidades y metas',inv:'unidades'},
    {id:'hojas',icon:'📗',name:'Hojas del archivo',inv:'hojas'},
    {id:'archivo',icon:'📤',name:'Importar / exportar Excel',inv:'archivo'},
    {id:'method',icon:'📘',name:'Cómo se calcula',view:'method'},
    {id:'integrada',icon:'🔗',name:'Del paciente al presupuesto',torre:'Vista integrada'},
    {id:'fuentes',icon:'📚',name:'Fuentes del simulador',torre:'Fuentes'}]}
];
// CDO Intelligence necesita el servidor: en el archivo único (sin servidor) no se muestra.
if(location.protocol==='file:')AREAS.forEach(a=>a.parts=a.parts.filter(p=>!p.href));
const PARTS=AREAS.flatMap(a=>a.parts.map(p=>({...p,area:a})));
const part=id=>PARTS.find(p=>p.id===id);
const SIM='<span class="cn-sim" title="Casos de ejemplo, no pacientes reales">simulador</span>';
let cur=null,openArea=null,q='',headOrig=null;

/* ---------- ir a una parte ---------- */
function clickTab(view){const t=$(`.tab[data-view="${view}"]`);if(t&&!t.classList.contains('active'))t.click()}
function until(test,fn,tries=80){const r=test();if(r)return fn(r);if(tries>0)setTimeout(()=>until(test,fn,tries-1),100)}
function go(id,opts={}){
  const p=part(id)||part('resumen');
  if(p.href){if(opts.init)return go('resumen',opts);window.location.href=p.href;return}
  if(!opts.init&&window.UciFacil&&document.documentElement.classList.contains('easy-on'))window.UciFacil.close();
  if(p.view==='tour'&&mq.matches){const m=$('#mNav [data-m="3d"]');if(m)m.click();else clickTab('tour')}
  else if(p.view)clickTab(p.view);
  else if(p.inv){clickTab('inventory');until(()=>$(`#invNav [data-invview="${p.inv}"]`),b=>{if(!b.classList.contains('chosen'))b.click()})}
  else if(p.torre){clickTab('torre');until(()=>{try{return $('#torreFrame')?.contentWindow?.cdoGo}catch{return null}},f=>f(p.torre))}
  mark(p.id);if(!opts.keepScroll)window.scrollTo({top:0});closeSheet()}
function mark(id){const p=part(id);if(!p)return;cur=p.id;openArea=p.area.id;put(PART_KEY,cur);document.body.dataset.cpart=cur;document.body.dataset.carea=openArea;paint();header();if(cur==='resumen')today()}

// Si se cambia de pantalla por otro camino (tarjetas de Inicio, botones internos, Modo fácil): seguirlo.
function detect(){if(!document.body.classList.contains('coord-on'))return;
  const vis=['home','tour','inputs','inventory','method','torre'].find(v=>{const s=$('#'+v+'View');return s&&!s.hidden});
  let id=null;
  if(vis==='inventory'){const c=$('#invNav .chosen')?.dataset.invview;id=PARTS.find(p=>p.inv===c)?.id}
  else if(vis==='torre')id=PARTS.find(p=>p.torre&&p.torre===torreTab)?.id||(part(cur)?.torre?cur:'turno');
  else id=PARTS.find(p=>p.view===vis)?.id;
  if(id&&id!==cur)mark(id)}
let torreTab=null;
window.addEventListener('message',e=>{const f=$('#torreFrame');if(!f||e.source!==f.contentWindow||!e.data?.cdoTab)return;torreTab=e.data.cdoTab;detect()});
document.addEventListener('click',e=>{if(e.target.closest('#coordNav,#coordBar,#coordSheet'))return;setTimeout(detect,120)},true);

/* ---------- menú (computador) ---------- */
function itemHtml(p,showArea,badge=showArea){const on=p.id===cur;
  return `<button type="button" class="cn-part${on?' on':''}" data-p="${p.id}" ${on?'aria-current="page"':''}><span class="cn-i" aria-hidden="true">${p.icon}</span><span class="cn-t">${esc(p.name)}${showArea?`<small>${esc(p.area.name)}</small>`:''}</span>${p.torre&&badge?SIM:''}</button>`}
function listHtml(a){const real=a.parts.filter(p=>!p.torre),sim=a.parts.filter(p=>p.torre);
  return real.map(p=>itemHtml(p)).join('')+(sim.length?`<div class="cn-sep">Simulador · casos de ejemplo</div>${sim.map(p=>itemHtml(p)).join('')}`:'')}
function footHtml(){const S=window.UciSync;
  return `<div class="cn-foot"><button type="button" class="cn-act" data-act="facil">👀 Ver como auxiliar <small>(Modo fácil)</small></button>
    ${S?.enabled&&S.canLogout()?'<button type="button" class="cn-act" data-act="salir">🔒 Salir del coordinador</button>':''}</div>`}
function paint(){const nav=$('#coordNav');if(!nav)return;
  const box=nav.querySelector('.cn-list');
  if(q){const t=clean(q),hits=PARTS.filter(p=>clean(p.name+' '+p.area.name).includes(t));
    box.innerHTML=hits.length?hits.map(p=>itemHtml(p,true)).join(''):'<p class="cn-none">No encontré esa opción.</p>'}
  else box.innerHTML=AREAS.map(a=>{const op=a.id===openArea;
    return `<div class="cn-area${op?' open':''}"><button type="button" class="cn-head" data-a="${a.id}" aria-expanded="${op}"><span class="cn-i" aria-hidden="true">${a.icon}</span><span class="cn-t">${esc(a.name)}</span><span class="cn-chev" aria-hidden="true">›</span></button>${op?`<div class="cn-parts">${listHtml(a)}</div>`:''}</div>`}).join('');
  nav.querySelector('.cn-footbox').innerHTML=footHtml();
  const bar=$('#coordBar');if(bar)bar.querySelectorAll('[data-a]').forEach(b=>{const on=b.dataset.a===openArea;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')});
  const du=$('.coord-units');if(du&&du.dataset.for!==cur){du.dataset.for=cur;du.open=['3d','paciente','registro'].includes(cur)}
  const u=$('#coordUnitName');if(u)u.textContent=($('#selectedUnitBadge')?.textContent||'').split('·')[0].trim()}
function lastOf(a){const l=get('uci_coord_ultima_'+a.id);return a.parts.some(p=>p.id===l)?l:a.parts[0].id}
function onNav(e){const b=e.target.closest('button');if(!b)return;
  if(b.dataset.p){const p=part(b.dataset.p);put('uci_coord_ultima_'+p.area.id,p.id);q='';const s=$('#coordSearch');if(s)s.value='';go(p.id);return}
  if(b.dataset.a){const a=AREAS.find(x=>x.id===b.dataset.a);if(e.currentTarget.id==='coordBar'){openSheet(a);return}
    if(openArea===a.id&&cur&&part(cur).area.id===a.id){openArea=null;paint();return}go(lastOf(a));return}
  if(b.dataset.act==='facil'){window.UciFacil?.open();closeSheet();return}
  if(b.dataset.act==='salir'){if(confirm('¿Salir del modo coordinador en este equipo?\n\nVolverá a la pantalla sencilla de las auxiliares. Para entrar de nuevo se pide tu clave.')){window.UciSync.logoutCoord();window.UciFacil?.open()}closeSheet();return}
  if(b.dataset.act==='mas'){closeSheet();$('#mNav [data-m="more"]')?.click();return}}

/* ---------- celular: barra abajo + hoja con las opciones del área ---------- */
function openSheet(a){let s=$('#coordSheet');if(!s){s=document.createElement('div');s.id='coordSheet';s.className='cs-sheet';s.addEventListener('click',e=>{if(e.target===s||e.target.closest('[data-act="cerrar"]'))closeSheet();else onNav(e)});document.body.appendChild(s)}
  s.innerHTML=`<div class="cs-in" role="dialog" aria-modal="true" aria-label="${esc(a.name)}"><div class="cs-grip"></div><h3><span aria-hidden="true">${a.icon}</span> ${esc(a.name)}</h3><div class="cs-list">${listHtml(a)}</div>
    ${a.id==='aju'?`${footHtml()}<button type="button" class="cn-act" data-act="mas">🔠 Letra, tema e instalar la app</button>`:''}<button type="button" class="cs-close" data-act="cerrar">Cerrar</button></div>`;
  s.hidden=false;requestAnimationFrame(()=>s.classList.add('open'))}
function closeSheet(){const s=$('#coordSheet');if(!s||s.hidden)return;s.classList.remove('open');setTimeout(()=>s.hidden=true,200)}

/* ---------- título de arriba según donde estés ---------- */
function header(){const h=$('.topbar .headline');if(!h)return;if(headOrig==null)headOrig=h.innerHTML;const p=part(cur);
  if(!p||p.id==='3d'){if(h.dataset.c){h.innerHTML=headOrig;delete h.dataset.c}return}
  h.dataset.c='1';h.innerHTML=`<div class="eyebrow">${esc(p.area.name.toUpperCase())}${p.torre?' · SIMULADOR':''}</div><h1>${p.icon} ${esc(p.name)}</h1>${p.desc?`<p>${esc(p.desc)}</p>`:''}`}

/* ---------- 🏠 Hoy: resumen real del día ---------- */
function today(){const box=$('#coordToday'),k=K(),e=E();if(!box||!k||!e||$('#homeView')?.hidden)return;
  let html;
  try{
    const t=e.today(),ym=t.slice(0,7),all=e.units(),units=all.filter(u=>e.beds(u.id).length>0);
    let occ=0,cap=0;const byUnit=units.map(u=>{const b=e.beds(u.id),o=b.filter(x=>x.profile!=='vacia').length;occ+=o;cap+=b.length;return {u,o,n:b.length}});
    let hoy=0,mes=0;const wrote=new Map();
    for(const m of k.st.moves){if(m.type!=='consumo_sala'&&m.type!=='consumo_paciente')continue;const d=k.recordDate(m);if(d===t){hoy+=e.value(m.itemId,Number(m.qty)||0)||0;if(m.source!=='auto'){const w=wrote.get(m.from)||0;wrote.set(m.from,w+1)}}}
    for(const u of all){const s=e.unitSummary(u.id,ym);mes+=(s.gas||0)+(s.antes||0)}
    const reqs=(k.st.requests||[]).filter(r=>r.status==='pendiente').length,loans=(k.st.loans||[]).filter(l=>l.status==='pendiente').length;
    const ord=(k.st.supplyOrders||[]).filter(o=>o.status==='pendiente').length;
    const d=new Date(t+'T12:00:00'),fecha=d.toLocaleDateString('es-CO',{weekday:'long',day:'numeric',month:'long'});
    const tile=(go,ico,label,val,sub,warn)=>`<button type="button" class="ct-tile${warn?' warn':''}" data-go="${go}"><span class="ct-ico" aria-hidden="true">${ico}</span><span class="ct-l">${label}</span><b>${val}</b><small>${sub}</small></button>`;
    const pend=units.filter(u=>!wrote.has(u.id));
    html=`<div class="ct-head"><div><small>RESUMEN DEL DÍA</small><h2>Hoy, ${esc(fecha)}</h2></div><span class="ct-sync" id="coordSyncNote"></span></div>
    <div class="ct-tiles">
      ${tile('3d','🛏','Camas ocupadas',`${occ} <small>de ${cap}</small>`,cap?Math.round(occ/cap*100)+'% de ocupación':'Sin camas configuradas')}
      ${tile('registro','💸','Gasto de hoy',money(hoy),'Insumos de todas las UCI')}
      ${tile('costomes','📅','Gastado este mes',money(mes),'Ver por UCI →')}
      ${tile('despachos','🚚','Pedidos por despachar',reqs,reqs?'Las UCI están esperando':'Nada pendiente',reqs>0)}
      ${tile('prestamos','🤝','Préstamos sin devolver',loans,loans?'Revisar a quién':'Todo devuelto',loans>0)}
    </div>
    <div class="ct-cols">
      <section class="ct-card"><h3>✍️ ¿Ya anotaron el gasto de hoy?</h3>
        <ul class="ct-units">${byUnit.map(({u,o,n})=>{const w=wrote.get(u.id);return `<li class="${w?'ok':'no'}"><button type="button" data-go="planilla"><b>${w?'✅':'⏳'} ${esc(u.name)}</b><small>${w?`${w} registro${w===1?'':'s'} hoy`:'Todavía no anota'} · ${o}/${n} camas</small></button></li>`}).join('')}</ul>
        <p class="ct-note">${pend.length?`Faltan ${pend.length} de ${units.length}. El gasto de los pacientes por su condición se descuenta solo.`:'Todas las UCI ya anotaron hoy. 👏'}</p></section>
      <section class="ct-card"><h3>⚡ Lo más usado</h3><div class="ct-quick">
        ${[['3d','🧊','Ver las camas en 3D'],['despachos','🚚','Despachar pedidos'],['conteo','🔢','Conteo rápido'],['cierre','✅','Cierre de la semana'],['costomes','📅','Costo del mes'],['informes','📥','Descargar informes']].map(([id,i,t])=>`<button type="button" data-go="${id}"><span aria-hidden="true">${i}</span> ${t}</button>`).join('')}
        ${ord?`<button type="button" class="warn" data-go="movimientos"><span aria-hidden="true">📥</span> Pedido central por recibir (${ord})</button>`:''}
        <button type="button" data-go="turno"><span aria-hidden="true">🚑</span> Turno y traslados ${SIM}</button></div></section>
    </div>`;
  }catch(err){console.error(err);html='<p>No se pudo armar el resumen de hoy.</p>'}
  if(box.dataset.h!==html){box.innerHTML=html;box.dataset.h=html}
  const sn=$('#coordSyncNote'),S=window.UciSync;if(sn)sn.textContent=S?.enabled?(S.status==='ok'?'🟢 Al día con todos los equipos':S.status==='offline'?'🟠 Sin conexión: se guarda aquí':'🔄 Sincronizando…'):'💾 Guardado en este equipo'}

/* ---------- armar ---------- */
function build(){if($('#coordNav'))return;
  document.body.classList.add('coord-on');
  const side=$('.sidebar'),brand=side?.querySelector('.brand');
  const nav=document.createElement('nav');nav.id='coordNav';nav.className='coord-nav';nav.setAttribute('aria-label','Menú del coordinador');
  nav.innerHTML=`<label class="cn-search"><span aria-hidden="true">🔍</span><input id="coordSearch" type="search" placeholder="Buscar una opción…" autocomplete="off"/></label><div class="cn-list"></div><div class="cn-footbox"></div>`;
  nav.addEventListener('click',onNav);
  nav.querySelector('#coordSearch').addEventListener('input',e=>{q=e.target.value.trim();paint()});
  nav.querySelector('#coordSearch').addEventListener('keydown',e=>{if(e.key==='Enter'){const b=nav.querySelector('.cn-list [data-p]');if(b)b.click()}if(e.key==='Escape'){e.target.value='';q='';paint()}});
  if(brand)brand.after(nav);else side?.prepend(nav);
  // la lista de UCI queda debajo, plegable
  const head=side?.querySelector('.side-head'),list=$('#unitList');
  if(head&&list){const d=document.createElement('details');d.className='coord-units';d.innerHTML='<summary>🏥 UCI elegida: <b id="coordUnitName"></b></summary>';head.before(d);d.append(head,list);
    list.addEventListener('click',()=>setTimeout(paint,50))}
  // barra de abajo en el celular
  const bar=document.createElement('nav');bar.id='coordBar';bar.className='coord-bar';bar.setAttribute('aria-label','Menú del coordinador');
  bar.innerHTML=AREAS.map(a=>`<button type="button" data-a="${a.id}"><span aria-hidden="true">${a.icon}</span><small>${a.id==='cos'?'Costos':a.id==='aju'?'Ajustes':a.id==='pac'?'Pacientes':a.id==='bod'?'Bodega':a.name}</small></button>`).join('');
  bar.addEventListener('click',onNav);document.body.appendChild(bar);
  // resumen de hoy arriba de Inicio
  const home=$('#homeView');if(home&&!$('#coordToday')){const s=document.createElement('section');s.id='coordToday';s.className='coord-today';s.setAttribute('aria-label','Resumen del día');home.prepend(s);
    s.addEventListener('click',e=>{const b=e.target.closest('[data-go]');if(b)go(b.dataset.go)})}
  const saved=get(PART_KEY);go(part(saved)?saved:'resumen',{keepScroll:true,init:true})}
function refresh(){if(cur==='resumen')today();paint()}
window.addEventListener('uci:sync-changed',refresh);
window.addEventListener('uci:sync-status',()=>today());
window.addEventListener('uci:saved',()=>setTimeout(refresh,50));
setInterval(()=>{if(document.visibilityState==='visible'&&cur==='resumen')today()},60000);
function init(){if(!K()||!E()||!$('.sidebar'))return setTimeout(init,200);build()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,120));else setTimeout(init,120);
window.UciCoord={go,parts:()=>PARTS.map(p=>p.id)};
})();
