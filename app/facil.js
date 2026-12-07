/* UCI Occidente · MODO FÁCIL
 * Pantalla sencilla para las auxiliares: 4 botones grandes, letra grande, botones − y +, sin tablas.
 *  ✏️ Anotar lo que se gastó hoy   📦 Contar la bodega   🤝 Préstamos   💰 ¿Cuánto se gastó este mes?
 * Lo avanzado (3D, hojas, informes, Excel…) queda detrás de «Herramientas del coordinador».
 * Guarda con las mismas reglas que las pestañas completas (UciSemanal.easy).
 */
(function(){
'use strict';
const MODE_KEY='uci_modo_v1',UNIT_KEY='uci_facil_uci_v1',GUIDE_KEY='uci_guia_vista_v1';
const K=()=>window.UciInventory?._core,E=()=>window.UciSemanal?.easy;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=v=>Number(v||0).toLocaleString('es-CO',{maximumFractionDigits:2});
const money=n=>'$'+Math.round(Number(n)||0).toLocaleString('es-CO');
const clean=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const dayTxt=iso=>{const d=new Date(iso+'T12:00:00');return DIAS[d.getDay()]+' '+d.getDate()+' de '+MESES[d.getMonth()]};
const addDays=(iso,n)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
const COLORS=['#1e88e5','#e53935','#43a047','#fb8c00','#8e24aa','#00897b','#6d4c41','#3949ab','#546e7a'];

const ROLE_KEY='uci_facil_rol_v1';
let root=null,S={screen:'home'};
const unit=()=>{const u=get(UNIT_KEY);return E()?.units().some(x=>x.id===u)?u:null};
const role=()=>{const r=get(ROLE_KEY);return r==='bodega'||r==='uci'?r:null};

/* ---------- mostrar / ocultar ---------- */
function open(){if(!K()||!E())return setTimeout(open,200);put(MODE_KEY,'facil');put(GUIDE_KEY,'1');document.getElementById('uiGuide')?.setAttribute('hidden','');
  if(!root){root=document.createElement('div');root.id='easy';root.setAttribute('role','main');document.body.appendChild(root);root.addEventListener('click',onClick);root.addEventListener('input',onInput);root.addEventListener('change',onChange)}
  root.hidden=false;document.documentElement.classList.add('easy-on');back.hidden=true;S={screen:'home'};paint()}
function close(){put(MODE_KEY,'avanzado');if(root)root.hidden=true;document.documentElement.classList.remove('easy-on');back.hidden=false;window.scrollTo(0,0)}
const back=document.createElement('button');back.type='button';back.id='easyBack';back.className='easy-back';back.hidden=true;back.innerHTML='🏠 <span>Modo fácil</span>';back.title='Volver a la pantalla sencilla de 4 botones';back.onclick=open;
const isCoord=()=>!window.UciSync||window.UciSync.isCoord();
function goAdvanced(view){if(!isCoord()){S.screen='coordclave';S.advView=view;S.claveErr='';paint();return}
  close();if(window.UciCoord&&view){window.UciCoord.go(view);return}if(!view)return;document.querySelector('.tab[data-view="inventory"]')?.click();setTimeout(()=>document.querySelector(`#invNav [data-invview="${view}"]`)?.click(),80)}

/* ---------- dibujo ---------- */
function paint(){if(window.UciSync?.needKey())S.screen='clave';else if(S.screen==='clave')S.screen='home';if(S.screen==='home'&&!role())S.screen='rol';if(S.screen==='home'&&role()==='uci'&&!unit()){S.pickFor='mine';S.next='home';S.screen='uci'}
  const f={home,rol,uci:pickUnit,anotar,contar,prestamo,prestamoForm,gasto,listo,enviar,miuci,recibir,pacientes,clave,coordclave}[S.screen]||home;root.innerHTML=`<div class="ez-wrap">${f()}</div>`;root.scrollTop=0;window.scrollTo(0,0);
  const s=root.querySelector('[data-autofocus]');if(s&&matchMedia('(pointer:fine)').matches)s.focus()}
const top=(title,backTo='home')=>`<div class="ez-top"><button type="button" class="ez-x" data-go="${backTo}">← Volver</button><h1>${title}</h1></div>`;
const BIG=(c,go,ico,t,s)=>`<button type="button" class="ez-big ${c}" data-go="${go}"><span class="ez-ico">${ico}</span><span><b>${t}</b><small>${s}</small></span></button>`;
function home(){const k=K(),u=unit(),r=role(),name=k.st.operator?', '+esc(String(k.st.operator).split(' ')[0]):'';
  const chip=r==='bodega'?'<span class="ez-unitchip ez-static">🏬 Bodega</span>':`<button type="button" class="ez-unitchip" data-go="uci">📍 ${u?esc(E().unitName(u)):'Elegir mi UCI'} <small>${u?'cambiar':''}</small></button>`;
  const btns=r==='bodega'
   ?BIG('c7','recibir','📥','Llegó el pedido central','Lo que entra a la bodega')+BIG('c5b','enviar','🚚','Enviar a una UCI','Lo que sale de la bodega')+BIG('c2','contar','📦','Contar la bodega','Los jueves: cuántos quedan')+BIG('c3','prestamo','🤝','Prestar o pedir prestado','A otras áreas del hospital')+BIG('c4','gasto','💰','¿Cuánto se gastó este mes?','En plata')
   :BIG('c8','pacientes','🛏','Mis pacientes','La condición de cada cama')+BIG('c6','miuci','📋','Mi UCI','Lo que tengo y cuánto vale')+BIG('c1','anotar','✏️','Anotar algo extra','Lo que no está en la condición del paciente')+BIG('c4','gasto','💰','¿Cuánto se gastó este mes?','En plata');
  return `<header class="ez-head"><div class="ez-brand">🏥 UCI Occidente</div><h1>Hola${name} 👋</h1><p>¿Qué vas a hacer?</p>${chip}${syncTxt()}</header>
  <div class="ez-menu">${btns}</div>
  <button type="button" class="ez-switch" data-role="${r==='bodega'?'uci':'bodega'}">🔄 Cambiar: ${r==='bodega'?'trabajo en una UCI':'trabajo en la bodega'}</button>
  <button type="button" class="ez-adv" data-adv="1">🔒 Coordinador <small>(solo con su clave)</small></button>`}
function rol(){return `<header class="ez-head"><div class="ez-brand">🏥 UCI Occidente</div><h1>Hola 👋</h1><p>¿Dónde trabajas?</p></header>
  <div class="ez-menu"><button type="button" class="ez-big c5b" data-role="bodega"><span class="ez-ico">🏬</span><span><b>Trabajo en la BODEGA</b><small>Envío insumos a las UCI y cuento la bodega</small></span></button>
  <button type="button" class="ez-big c1" data-role="uci"><span class="ez-ico">🏥</span><span><b>Trabajo en una UCI</b><small>Anoto lo que se gasta y miro lo que tengo</small></span></button></div>
  <p class="ez-help ez-center">Se puede cambiar después.</p>`}
function pickUnit(){const us=E().units(),dest=S.pickFor==='dest',u=dest?S.dest:unit();
  return top(dest?'🚚 ¿A qué UCI le envías?':'¿En qué UCI estás?',S.after||'home')+`<div class="ez-units">${us.map((x,i)=>`<button type="button" class="ez-unit ${x.id===u?'on':''}" style="--c:${COLORS[i%COLORS.length]}" data-unit="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>`}

/* ---------- 🚚 enviar a una UCI (bodega) ---------- */
function enviar(){const e=E(),k=K(),u=S.dest,q=clean(S.q||'');S.env=S.env||{};
  const rec=e.recent(u),all=e.items().map(x=>({x,r:rec.get(x.id)||0,b:e.stock('central',x.id)})).filter(o=>!q||clean(o.x.name).includes(q));
  all.sort((a,b)=>(b.r>0)-(a.r>0)||b.r-a.r||a.x.name.localeCompare(b.x.name));
  const used=all.filter(o=>o.r>0),rest=all.filter(o=>!o.r),n=Object.values(S.env).filter(v=>v>0).length,tot=Object.entries(S.env).reduce((a,[id,v])=>a+(e.value(id,v)||0),0);
  const row=o=>{const v=S.env[o.x.id]||0;return `<div class="ez-row ${v?'has':''}"><div class="ez-name"><b>${esc(o.x.name)}</b><small>se cuenta en ${esc(e.emp(o.x))}${o.b!=null?` · en bodega: <b>${nf(o.b)}</b>`:''}</small></div>
    <div class="ez-step"><button type="button" class="ez-pm" data-eminus="${esc(o.x.id)}" aria-label="Quitar uno">−</button><input type="number" inputmode="numeric" min="0" class="ez-num" data-e="${esc(o.x.id)}" value="${v||''}" placeholder="0" aria-label="Cantidad de ${esc(o.x.name)}"/><button type="button" class="ez-pm plus" data-eplus="${esc(o.x.id)}" aria-label="Agregar uno">+</button></div></div>`};
  return top('🚚 Enviar a '+esc(e.unitName(u)))+`<button type="button" class="ez-no ez-small ez-chg" data-chgdest="1">Cambiar de UCI</button>
  <p class="ez-help">Marca con <b>+</b> lo que le mandas a ${esc(e.unitName(u))}. Al guardar sale de la bodega y entra a la UCI.</p>
  <input type="search" class="ez-search" data-search="1" placeholder="🔍 Buscar insumo…" value="${esc(S.q||'')}" aria-label="Buscar insumo"/>
  <div class="ez-list">${used.length?`<h2>Lo que más usa ${esc(e.unitName(u))}</h2>${used.map(row).join('')}`:''}${rest.length?`<h2>${used.length?'Otros insumos':'Insumos'}</h2>${(S.all||q||!used.length?rest:[]).map(row).join('')}${!S.all&&!q&&used.length?`<button type="button" class="ez-more" data-all="1">Ver los ${rest.length} insumos restantes ▾</button>`:''}`:''}${!all.length?'<p class="ez-empty">No encontré ese insumo.</p>':''}</div>
  <div class="ez-foot"><button type="button" class="ez-save" data-save="enviar" ${n?'':'disabled'}>${envLabel(n,tot)}</button></div>`}
const envLabel=(n,tot)=>'🚚 ENVIAR'+(n?` (${n} ${n===1?'insumo':'insumos'} · ${money(tot)})`:'');
function confirmEnviar(){const e=E(),k=K(),u=S.dest,list=Object.entries(S.env).filter(([,v])=>v>0);let tot=0,sinPrecio=0;
  const rows=list.map(([id,v])=>{const x=k.getSku(id),val=e.value(id,v),b=e.stock('central',id),low=b!=null&&v>b;if(val==null)sinPrecio++;else tot+=val;
    return `<li class="${low?'odd':''}"><b>${nf(v)}</b> ${esc(x?.name||id)} <small>(${esc(e.emp(x||{}))})</small><span class="ez-val">${val==null?'sin precio':money(val)}</span>${low?`<em>⚠ En la bodega solo hay ${nf(b)}</em>`:''}</li>`}).join('');
  sheet(`<h2>¿Está bien?</h2><p>Enviar a <b>${esc(e.unitName(u))}</b>:</p><ul class="ez-sum">${rows}</ul>
   <p class="ez-total">Valor del envío: <b>${money(tot)}</b>${sinPrecio?`<small> (${sinPrecio} sin precio)</small>`:''}</p>
   <div class="ez-two"><button type="button" class="ez-no" data-sheet="close">✏️ Corregir</button><button type="button" class="ez-yes" data-sheet="enviar">✅ Sí, enviar</button></div>`)}

/* ---------- 📥 llegó el pedido central (bodega) ---------- */
function recibir(){const e=E(),k=K(),q=clean(S.q||'');if(S.rec==null){const src=e.pendingReceipt();S.recSrc=src;S.rec={};if(src)for(const l of src.lines)S.rec[l.id]=l.qty}
  const src=S.recSrc,ped=new Map((src?.lines||[]).map(l=>[l.id,l.qty]));
  const all=e.items().filter(x=>!q||clean(x.name).includes(q)).sort((a,b)=>(ped.has(b.id))-(ped.has(a.id))||a.name.localeCompare(b.name));
  const inPed=all.filter(x=>ped.has(x.id)),rest=all.filter(x=>!ped.has(x.id)),n=Object.values(S.rec).filter(v=>v>0).length;
  const row=x=>{const v=S.rec[x.id]||0,p=ped.get(x.id);return `<div class="ez-row ${v?'has':''}"><div class="ez-name"><b>${esc(x.name)}</b><small>se cuenta en ${esc(e.emp(x))}${p!=null?` · se pidieron: <b>${nf(p)}</b>`:''}</small></div>
    <div class="ez-step"><button type="button" class="ez-pm" data-rminus="${esc(x.id)}" aria-label="Quitar uno">−</button><input type="number" inputmode="numeric" min="0" class="ez-num" data-r="${esc(x.id)}" value="${v||''}" placeholder="0" aria-label="Cuántos llegaron de ${esc(x.name)}"/><button type="button" class="ez-pm plus" data-rplus="${esc(x.id)}" aria-label="Agregar uno">+</button></div></div>`};
  return top('📥 Llegó el pedido central')+`<p class="ez-help">${src?`Pedido del <b>${esc(dayTxt(src.date))}</b>. Ya puse lo que se pidió: <b>corrige con − y + lo que llegó de verdad</b>.`:'No hay un pedido pendiente. Busca cada insumo que llegó y pon cuántos.'} Al guardar se suma a la bodega.</p>
  <input type="search" class="ez-search" data-search="1" placeholder="🔍 Buscar insumo…" value="${esc(S.q||'')}" aria-label="Buscar insumo"/>
  <div class="ez-list">${inPed.length?`<h2>Lo que se pidió</h2>${inPed.map(row).join('')}`:''}${(q||!inPed.length||S.all)?`<h2>${inPed.length?'Otros insumos':'Insumos'}</h2>${rest.map(row).join('')}`:`<button type="button" class="ez-more" data-all="1">¿Llegó algo que no se pidió? Ver todos ▾</button>`}${!all.length?'<p class="ez-empty">No encontré ese insumo.</p>':''}</div>
  <div class="ez-foot"><button type="button" class="ez-save" data-save="recibir" ${n?'':'disabled'}>✅ GUARDAR${n?` (${n} ${n===1?'insumo':'insumos'})`:''}</button></div>`}
function confirmRecibir(){const e=E(),k=K(),list=Object.entries(S.rec).filter(([,v])=>v>0);let tot=0;const ped=new Map((S.recSrc?.lines||[]).map(l=>[l.id,l.qty]));
  const rows=list.map(([id,v])=>{const x=k.getSku(id),val=e.value(id,v),p=ped.get(id);if(val)tot+=val;return `<li class="${p!=null&&v<p?'odd':''}"><b>${nf(v)}</b> ${esc(x?.name||id)}<span class="ez-val">${val==null?'sin precio':money(val)}</span>${p!=null&&v<p?`<em>Llegó menos de lo pedido (${nf(p)})</em>`:''}</li>`}).join('');
  const missing=[...ped.keys()].filter(id=>!(S.rec[id]>0)).length;
  sheet(`<h2>¿Está bien?</h2><p>Esto se suma a la bodega:</p><ul class="ez-sum">${rows}</ul>${missing?`<p class="ez-help">⚠ ${missing} ${missing===1?'insumo pedido no llegó':'insumos pedidos no llegaron'}.</p>`:''}<p class="ez-total">Valor: <b>${money(tot)}</b></p>
   <div class="ez-two"><button type="button" class="ez-no" data-sheet="close">✏️ Corregir</button><button type="button" class="ez-yes" data-sheet="recibir">✅ Sí, guardar</button></div>`)}

/* ---------- 🛏 mis pacientes (UCI) ---------- */
const PROF=[['vacia','Vacía','⬜'],['estable','Estable','🙂'],['tot','TOT','🫁'],['tqt','TQT','🫁'],['vaso','Vasoactivo','💉'],['piso','Piso','🚶']];
function pacientes(){const e=E(),u=unit();if(!S.beds){S.beds={};for(const r of e.beds(u))S.beds[r.bed]=r.profile}
  const ids=Object.keys(S.beds).map(Number).sort((a,b)=>a-b);
  if(!ids.length)return top('🛏 Mis pacientes')+`<div class="ez-card ez-info">${esc(e.unitName(u))} no tiene camas en la app.</div>`;
  const occ=ids.filter(b=>S.beds[b]!=='vacia'),day=occ.reduce((a,b)=>a+e.bedDayValue(u,b,S.beds[b]),0);
  return top('🛏 Mis pacientes · '+esc(e.unitName(u)))+`<div class="ez-card ez-money ez-pac"><b>${occ.length}</b><small>${occ.length===1?'paciente':'pacientes'} · gastan unos <b>${money(day)}</b> al día</small></div>
  <p class="ez-help">Toca la condición de cada paciente. Si la cama no tiene paciente, toca <b>Vacía</b>. Cada día la app descuenta sola de la UCI lo que gasta cada paciente según su condición.</p>
  <div class="ez-beds">${ids.map(b=>`<div class="ez-bed ${S.beds[b]!=='vacia'?'on':''}"><b>Cama ${b+1}</b><div class="ez-prof">${PROF.map(([p,l,i])=>`<button type="button" class="${S.beds[b]===p?'sel':''} p-${p}" data-bed="${b}" data-prof="${p}" aria-pressed="${S.beds[b]===p}">${i} ${l}</button>`).join('')}</div></div>`).join('')}</div>
  <div class="ez-foot"><button type="button" class="ez-save" data-save="pacientes">✅ GUARDAR</button></div>`}

function coordclave(){return `<header class="ez-head"><div class="ez-brand">🏥 UCI Occidente</div><h1>🔒 Solo el coordinador</h1><p>Esta parte es para el coordinador. Escribe su clave.</p></header>
  <input type="password" class="ez-search" data-coordclave="1" placeholder="Clave del coordinador" autocomplete="current-password" data-autofocus="1"/>${S.claveErr?`<p class="ez-err">${esc(S.claveErr)}</p>`:''}
  <div class="ez-foot"><button type="button" class="ez-save" data-save="coordclave">✅ ENTRAR</button></div>
  <button type="button" class="ez-adv" data-go="home">🏠 Volver al inicio</button>`}
function clave(){return `<header class="ez-head"><div class="ez-brand">🏥 UCI Occidente</div><h1>🔑 Clave del hospital</h1><p>Escríbela una sola vez en este equipo. Te la da el coordinador.</p></header>
  <input type="password" class="ez-search" data-clave="1" placeholder="Clave" autocomplete="current-password" data-autofocus="1"/>${S.claveErr?`<p class="ez-err">${esc(S.claveErr)}</p>`:''}
  <div class="ez-foot"><button type="button" class="ez-save" data-save="clave">✅ ENTRAR</button></div>`}
function syncTxt(){const y=window.UciSync;if(!y?.enabled)return '';const st=y.status;return `<p class="ez-sync ${st}">${st==='ok'?'☁ Todo guardado en el servidor':st==='offline'?'📴 Sin internet: se guarda aquí y se sube después':'⏳ Guardando…'}</p>`}
/* ---------- 📋 mi UCI: consolidado del mes y su valor ---------- */
function miuci(){const e=E(),k=K(),u=unit(),ym=k.date().slice(0,7),mes=MESES[Number(ym.slice(5))-1],R=e.unitSummary(u,ym);
  const it=r=>`<div class="ez-item"><b>${esc(r.name)}</b> <small>(${esc(r.pres)})</small><p>recibió <b>${nf(r.rec)}</b> · gastó <b>${nf(r.gas)}</b>${r.queda!=null?` · quedan <b class="${r.queda<0?'neg':''}">${nf(r.queda)}</b>`:''}${r.noPrice?' <span class="ez-np">sin precio</span>':r.queda>0?` <span class="ez-val">= ${money(r.vQueda)}</span>`:''}</p></div>`;
  return top('📋 '+esc(e.unitName(u))+' · '+mes)+`
  ${(()=>{const a=e.autoDay(u,k.date());return a.n?`<div class="ez-card ez-info">🛏 Hoy se descontaron solos <b>${a.n}</b> insumos de <b>${a.patients}</b> ${a.patients===1?'paciente':'pacientes'} (<b>${money(a.value)}</b>), según su condición.</div>`:''})()}
  ${R.active?'':`<div class="ez-card ez-info">ℹ La bodega todavía no le ha enviado nada a ${esc(e.unitName(u))} desde esta app. Cuando envíe, aquí verás lo que tienes.</div>`}
  <div class="ez-tri"><div class="ez-k k1"><small>RECIBIDO</small><b>${money(R.rec)}</b></div><div class="ez-k k2"><small>GASTADO</small><b>${money(R.gas)}</b></div><div class="ez-k k3"><small>QUEDA</small><b>${money(R.queda)}</b></div></div>
  ${R.antes>0?`<p class="ez-help">Antes de que la bodega empezara a enviarle (${esc(dayTxt(R.start))}), ${esc(e.unitName(u))} gastó <b>${money(R.antes)}</b> este mes; eso se descontó de la bodega.</p>`:''}
  ${R.rows.length?`<h2 class="ez-h2">Insumo por insumo</h2><div class="ez-items">${R.rows.map(it).join('')}</div>`:'<p class="ez-empty">Este mes todavía no hay movimientos.</p>'}
  ${R.envios.length?`<h2 class="ez-h2">🚚 Envíos de la bodega este mes</h2><div class="ez-items">${R.envios.slice(0,10).map(v=>`<div class="ez-item"><b>${esc(dayTxt(v.date))}</b><p>${v.n} ${v.n===1?'insumo':'insumos'} · <b>${money(v.value)}</b></p></div>`).join('')}</div>`:''}`}

/* ---------- ✏️ anotar ---------- */
function anotar(){const e=E(),u=unit(),t=e.today();if(!S.day)S.day=t;S.qty=S.qty||{};
  const rec=e.recent(u),done=e.dayCons(u,S.day),q=clean(S.q||'');
  const all=e.items().map(x=>({x,r:rec.get(x.id)||0,done:done.get(x.id)||0})).filter(o=>!q||clean(o.x.name).includes(q));
  all.sort((a,b)=>(b.r>0)-(a.r>0)||b.r-a.r||a.x.name.localeCompare(b.x.name));
  const used=all.filter(o=>o.r>0),rest=all.filter(o=>!o.r),n=Object.values(S.qty).filter(v=>v>0).length;
  const row=o=>{const v=S.qty[o.x.id]||0;return `<div class="ez-row ${v?'has':''}"><div class="ez-name"><b>${esc(o.x.name)}</b><small>se cuenta en ${esc(e.emp(o.x))}${o.done?` · ya anotado: <b>${nf(o.done)}</b>`:''}</small></div>
    <div class="ez-step"><button type="button" class="ez-pm" data-minus="${esc(o.x.id)}" aria-label="Quitar uno de ${esc(o.x.name)}">−</button><input type="number" inputmode="numeric" min="0" class="ez-num" data-q="${esc(o.x.id)}" value="${v||''}" placeholder="0" aria-label="Cantidad de ${esc(o.x.name)}"/><button type="button" class="ez-pm plus" data-plus="${esc(o.x.id)}" aria-label="Agregar uno de ${esc(o.x.name)}">+</button></div></div>`};
  return top('✏️ Lo que gastó '+esc(e.unitName(u)))+`
  <div class="ez-days"><button type="button" class="${S.day===t?'on':''}" data-day="${t}">Hoy<small>${dayTxt(t)}</small></button><button type="button" class="${S.day!==t?'on':''}" data-day="${addDays(t,-1)}">Ayer<small>${dayTxt(addDays(t,-1))}</small></button></div>
  <p class="ez-help">Toca <b>+</b> por cada unidad que se gastó. También puedes tocar el número y escribirlo.</p>
  <input type="search" class="ez-search" data-search="1" placeholder="🔍 Buscar insumo…" value="${esc(S.q||'')}" aria-label="Buscar insumo"/>
  <div class="ez-list">${used.length?`<h2>Los que más usa ${esc(e.unitName(u))}</h2>${used.map(row).join('')}`:''}${rest.length?`<h2>${used.length?'Otros insumos':'Insumos'}</h2>${(S.all||q||!used.length?rest:rest.slice(0,0)).map(row).join('')}${!S.all&&!q&&used.length?`<button type="button" class="ez-more" data-all="1">Ver los ${rest.length} insumos restantes ▾</button>`:''}`:''}${!all.length?'<p class="ez-empty">No encontré ese insumo. Revisa cómo lo escribiste.</p>':''}</div>
  <div class="ez-foot"><button type="button" class="ez-save" data-save="anotar" ${n?'':'disabled'}>✅ GUARDAR${n?` (${n} ${n===1?'insumo':'insumos'})`:''}</button></div>`}
function confirmAnotar(){const e=E(),k=K(),u=unit(),rec=e.recent(u),list=Object.entries(S.qty).filter(([,v])=>v>0);
  const env=!!e.envioStart(u)&&S.day>=e.envioStart(u);
  const rows=list.map(([id,v])=>{const x=k.getSku(id),typ=(rec.get(id)||0)/28,odd=v>=10&&(typ>0?v>8*typ:v>=50),st=env?e.stock(u,id):undefined,warn=odd?'⚠ ¿Seguro? Es mucho más de lo normal':env&&st==null?'⚠ La bodega no le ha enviado este insumo a esta UCI':env&&v>st?`⚠ La UCI solo tiene ${nf(Math.max(0,st))}`:'';return `<li class="${warn?'odd':''}"><b>${nf(v)}</b> ${esc(x?.name||id)} <small>(${esc(e.emp(x||{}))})</small>${warn?`<em>${warn}</em>`:''}</li>`}).join('');
  sheet(`<h2>¿Está bien?</h2><p>${esc(e.unitName(u))} · ${S.day===e.today()?'hoy':'ayer'}, ${dayTxt(S.day)}</p><ul class="ez-sum">${rows}</ul>
   <div class="ez-two"><button type="button" class="ez-no" data-sheet="close">✏️ Corregir</button><button type="button" class="ez-yes" data-sheet="anotar">✅ Sí, guardar</button></div>`)}

/* ---------- 📦 contar ---------- */
function contar(){const e=E(),q=clean(S.q||'');S.cnt=S.cnt||{};
  const all=e.items().filter(x=>!q||clean(x.name).includes(q)).sort((a,b)=>a.name.localeCompare(b.name)),n=Object.values(S.cnt).filter(v=>v!=null).length;
  return top('📦 Contar la bodega')+`<p class="ez-help">Cuenta lo que hay en la bodega y escribe el número. <b>Si no lo contaste, déjalo vacío.</b> Si no hay ninguno, toca <b>−</b> hasta que diga 0.</p>
  <input type="search" class="ez-search" data-search="1" placeholder="🔍 Buscar insumo…" value="${esc(S.q||'')}" aria-label="Buscar insumo"/>
  <div class="ez-list">${all.map(x=>{const v=S.cnt[x.id];return `<div class="ez-row ${v!=null?'has':''}"><div class="ez-name"><b>${esc(x.name)}</b><small>se cuenta en ${esc(e.emp(x))}</small></div>
   <div class="ez-step"><button type="button" class="ez-pm" data-cminus="${esc(x.id)}" aria-label="Quitar uno">−</button><input type="number" inputmode="numeric" min="0" class="ez-num" data-c="${esc(x.id)}" value="${v??''}" placeholder="" aria-label="Cuántos hay de ${esc(x.name)}"/><button type="button" class="ez-pm plus" data-cplus="${esc(x.id)}" aria-label="Agregar uno">+</button></div></div>`}).join('')||'<p class="ez-empty">No encontré ese insumo.</p>'}</div>
  <div class="ez-foot"><button type="button" class="ez-save" data-save="contar" ${n?'':'disabled'}>✅ GUARDAR CONTEO${n?` (${n} contados)`:''}</button></div>`}

/* ---------- 🤝 préstamos ---------- */
function prestamo(){const e=E(),pend=e.loans().filter(l=>l.status==='pendiente');
  return top('🤝 Préstamos')+`<div class="ez-menu">
   <button type="button" class="ez-big c3" data-loan="presta"><span class="ez-ico">📤</span><span><b>Le prestamos a otra área</b><small>Sale de nuestra bodega</small></span></button>
   <button type="button" class="ez-big c1" data-loan="recibe"><span class="ez-ico">📥</span><span><b>Otra área nos prestó</b><small>Entra a nuestra bodega</small></span></button></div>
  <h2 class="ez-h2">Sin devolver (${pend.length})</h2>
  <div class="ez-loans">${pend.map(l=>`<div class="ez-loan"><div><b>${nf(l.qty)} ${esc(l.itemName)}</b><small>${l.dir==='presta'?'Se lo prestamos a':'Nos prestó'} <b>${esc(l.area)}</b> · ${esc(l.date||'')}</small></div><button type="button" class="ez-yes" data-ret="${esc(l.id)}">✓ ${l.dir==='presta'?'Ya lo devolvieron':'Ya lo pagamos'}</button></div>`).join('')||'<p class="ez-empty">✓ No hay préstamos pendientes.</p>'}</div>`}
function prestamoForm(){const e=E(),F=S.form,q=clean(F.q||''),areas=e.areas();
  const hits=q&&!F.itemId?e.items().filter(x=>clean(x.name).includes(q)).slice(0,6):[];
  return top(F.dir==='presta'?'📤 Le prestamos a otra área':'📥 Otra área nos prestó','prestamo')+`
  <div class="ez-form">
   <label class="ez-lab">1. ¿Qué insumo?</label>
   ${F.itemId?`<div class="ez-chosen"><b>${esc(K().getSku(F.itemId)?.name)}</b><button type="button" class="ez-no ez-small" data-unpick="1">Cambiar</button></div>`:`<input type="search" class="ez-search" data-fq="1" placeholder="🔍 Escribe el nombre…" value="${esc(F.q||'')}" data-autofocus="1"/><div class="ez-hits">${hits.map(x=>`<button type="button" data-pick="${esc(x.id)}">${esc(x.name)}</button>`).join('')}</div>`}
   <label class="ez-lab">2. ¿Cuántos?</label>
   <div class="ez-step big"><button type="button" class="ez-pm" data-fminus="1">−</button><input type="number" inputmode="numeric" min="0" class="ez-num" data-fqty="1" value="${F.qty||''}" placeholder="0"/><button type="button" class="ez-pm plus" data-fplus="1">+</button></div>
   <label class="ez-lab">3. ¿Qué área?</label>
   <input type="text" class="ez-search" data-farea="1" value="${esc(F.area||'')}" placeholder="Ej.: Urgencias"/>
   ${areas.length?`<div class="ez-chips">${areas.slice(0,8).map(a=>`<button type="button" data-area="${esc(a)}">${esc(a)}</button>`).join('')}</div>`:''}
   <label class="ez-lab">4. ¿Quién ${F.dir==='presta'?'se lo lleva':'lo trajo'}? <small>(si sabes)</small></label>
   <input type="text" class="ez-search" data-fwho="1" value="${esc(F.who||'')}" placeholder="Nombre"/>
  </div>
  <div class="ez-foot"><button type="button" class="ez-save" data-save="prestamo" ${(F.itemId||F.q)&&F.qty>0&&F.area?'':'disabled'}>✅ GUARDAR PRÉSTAMO</button></div>`}

/* ---------- 💰 gasto del mes ---------- */
function gasto(){const k=K(),ss=window.UciSheetSync;if(!ss)return top('💰 Gasto del mes')+'<p class="ez-empty">Cargando…</p>';
  const ym=k.date().slice(0,7),[y,m]=ym.split('-').map(Number),prev=m===1?`${y-1}-12`:`${y}-${String(m-1).padStart(2,'0')}`,mes=MESES[m-1],mesP=MESES[Number(prev.slice(5))-1];
  const by=ss.monthData(),M=by.get(ym),P=by.get(prev),V=ss.variability(ym),LOC=k.LOC||[],un=id=>LOC.find(l=>l.id===id)?.name||id;
  if(!M||!M.total)return top('💰 Gasto del mes')+`<div class="ez-card"><p>Todavía no hay gastos con precio en ${mes}.</p><p class="ez-help">Cuando se anote lo gastado, aquí aparece cuánto costó.</p></div>`;
  const d=P&&P.total?(M.total-P.total)/P.total:null,units=[...M.units.entries()].sort((a,b)=>b[1].value-a[1].value),max=Math.max(1,...units.map(u=>u[1].value));
  const up=V?V.flagged.filter(r=>r.d>0).slice(0,5):[];
  return top('💰 Gasto del mes')+`<div class="ez-card ez-money"><small>En ${mes} van</small><b>${money(M.total)}</b>
   ${d!=null?`<p class="${d>0?'up':'down'}">${d>0?'⬆':'⬇'} Es <b>${Math.abs(Math.round(d*100))}% ${d>0?'más':'menos'}</b> que en ${mesP} (${money(P.total)})</p>`:''}
   ${M.noPrice?`<p class="ez-help">⚠ Hay ${M.noPrice} gastos de insumos sin precio que no se están sumando.</p>`:''}</div>
  ${V&&Math.abs(M.total-P.total)>=1?`<div class="ez-card"><h2>¿Por qué cambió?</h2><p>📦 ${V.effQ>=0?'Se gastó <b>más cantidad</b>':'Se gastó <b>menos cantidad</b>'}: ${V.effQ>=0?'+':'−'}${money(Math.abs(V.effQ))}</p><p>💲 ${Math.abs(V.effP)<1?'Los precios <b>no cambiaron</b>':V.effP>0?'<b>Subieron</b> los precios':'<b>Bajaron</b> los precios'}${Math.abs(V.effP)<1?'':': '+(V.effP>=0?'+':'−')+money(Math.abs(V.effP))}</p></div>`:''}
  <div class="ez-card"><h2>Por UCI</h2>${units.map(([id,U])=>`<div class="ez-bar"><span>${esc(un(id))}</span><i style="width:${Math.max(3,100*U.value/max)}%"></i><b>${money(U.value)}</b></div>`).join('')}</div>
  ${up.length?`<div class="ez-card"><h2>Lo que más subió</h2>${up.map(r=>`<p>⬆ <b>${esc(r.name)}</b>: de ${money(r.vp)} a ${money(r.vc)}</p>`).join('')}</div>`:''}
  ${ym===k.date().slice(0,7)?`<p class="ez-help">El mes todavía no termina. El primer día del próximo mes la app revisa sola cómo quedó.</p>`:''}
  <button type="button" class="ez-adv" data-adv="costomes">Ver todo el detalle (coordinador) →</button>`}

/* ---------- ✓ listo ---------- */
function listo(){const L=S.done||{};return `<div class="ez-done"><div class="ez-check">✓</div><h1>¡Listo!</h1><p>${L.msg||'Quedó guardado.'}</p>
  ${L.order?(L.order.length?`<div class="ez-card ez-left"><h2>🛒 Hay que pedir</h2>${L.order.map(r=>`<p>Pedir <b>${nf(r.order)}</b> · ${esc(r.name)} <small>(${esc(r.pres)})</small></p>`).join('')}<p class="ez-help">Muéstrale esta lista al coordinador para hacer el pedido.</p></div>`:'<div class="ez-card"><p>👍 No hace falta pedir nada de lo que contaste.</p></div>'):''}
  ${L.again?`<button type="button" class="ez-big c1 ez-mid" data-go="${L.again}">${L.againTxt||'Hacer otro'}</button>`:''}
  <button type="button" class="ez-big c5 ez-mid" data-go="home">🏠 Volver al inicio</button></div>`}

/* ---------- hoja de confirmación ---------- */
function sheet(html){let s=root.querySelector('.ez-sheet');if(!s){s=document.createElement('div');s.className='ez-sheet';root.appendChild(s)}s.innerHTML=`<div class="ez-sheet-in" role="dialog" aria-modal="true">${html}</div>`;s.hidden=false;s.querySelector('.ez-yes')?.focus()}
const closeSheet=()=>{const s=root.querySelector('.ez-sheet');if(s)s.hidden=true};

/* ---------- eventos ---------- */
function go(screen){S.q='';if(screen==='uci'){S.pickFor='mine';S.after='home';S.next=null}
  if((screen==='anotar'||screen==='miuci')&&!unit()){S.pickFor='mine';S.after='home';S.next=screen;screen='uci'}
  if(screen==='enviar'){S.env={};S.all=false;if(!S.keepDest)S.dest=null;S.keepDest=false;if(!S.dest){S.pickFor='dest';S.after='home';S.next='enviar';screen='uci'}}
  if(screen==='anotar'){S.qty={};S.day=null;S.all=false}if(screen==='contar')S.cnt={};if(screen==='recibir'){S.rec=null;S.all=false}if(screen==='pacientes'){if(!unit()){S.pickFor='mine';S.after='home';S.next='pacientes';screen='uci'}S.beds=null}S.screen=screen;paint()}
function setQ(map,id,v,allowNull){map[id]=v==null&&allowNull?null:Math.max(0,v||0);if(!allowNull&&!map[id])delete map[id]}
function refreshRow(btn){const row=btn.closest('.ez-row');const inp=row?.querySelector('.ez-num');const map=S.screen==='contar'?S.cnt:S.screen==='enviar'?S.env:S.screen==='recibir'?S.rec:S.qty,id=inp?.dataset.q||inp?.dataset.c||inp?.dataset.e||inp?.dataset.r;if(!inp)return;const v=map[id];inp.value=v==null||(!v&&S.screen!=='contar')?'':v;row.classList.toggle('has',S.screen==='contar'?v!=null:!!v);footer()}
function footer(){const b=root.querySelector('.ez-save');if(!b)return;if(S.screen==='anotar'){const n=Object.values(S.qty).filter(v=>v>0).length;b.disabled=!n;b.textContent='✅ GUARDAR'+(n?` (${n} ${n===1?'insumo':'insumos'})`:'')}
  else if(S.screen==='contar'){const n=Object.values(S.cnt).filter(v=>v!=null).length;b.disabled=!n;b.textContent='✅ GUARDAR CONTEO'+(n?` (${n} contados)`:'')}
  else if(S.screen==='recibir'){const n=Object.values(S.rec).filter(v=>v>0).length;b.disabled=!n;b.textContent='✅ GUARDAR'+(n?` (${n} ${n===1?'insumo':'insumos'})`:'')}
  else if(S.screen==='enviar'){const n=Object.values(S.env).filter(v=>v>0).length,tot=Object.entries(S.env).reduce((a,[id,v])=>a+(E().value(id,v)||0),0);b.disabled=!n;b.textContent=envLabel(n,tot)}
  else if(S.screen==='prestamoForm'){const F=S.form;b.disabled=!((F.itemId||F.q)&&F.qty>0&&F.area)}}
function onClick(e){const b=e.target.closest('button');if(!b)return;const d=b.dataset,e2=E(),k=K();
  if(d.go){go(d.go);return}
  if(d.adv){goAdvanced(d.adv==='1'?null:d.adv);return}
  if(d.unit){const nx=S.next;S.next=null;if(S.pickFor==='dest'){S.dest=d.unit;S.pickFor=null;S.keepDest=true;go('enviar')}else{put(UNIT_KEY,d.unit);go(nx||'home')}return}
  if(d.role){put(ROLE_KEY,d.role);S.screen='home';paint();return}
  if(d.chgdest){S.pickFor='dest';S.after='home';S.next='enviar';S.screen='uci';paint();return}
  if(d.eplus||d.eminus){const id=d.eplus||d.eminus;setQ(S.env,id,(S.env[id]||0)+(d.eplus?1:-1));refreshRow(b);return}
  if(d.save==='enviar'){confirmEnviar();return}
  if(d.rplus||d.rminus){const id=d.rplus||d.rminus;setQ(S.rec,id,(S.rec[id]||0)+(d.rplus?1:-1));refreshRow(b);return}
  if(d.save==='recibir'){confirmRecibir();return}
  if(d.sheet==='recibir'){const r=e2.receive(Object.entries(S.rec).map(([id,qty])=>({id,qty})),S.recSrc);closeSheet();S.done={msg:`Se sumaron <b>${r.n}</b> ${r.n===1?'insumo':'insumos'} a la bodega (<b>${money(r.value)}</b>).`,again:'enviar',againTxt:'🚚 Ahora enviar a una UCI'};S.screen='listo';paint();return}
  if(d.prof){S.beds[d.bed]=d.prof;const y=root.scrollTop,wy=window.scrollY;paint();root.scrollTop=y;window.scrollTo(0,wy);return}
  if(d.save==='pacientes'){const u=unit(),cur=Object.fromEntries(e2.beds(u).map(r=>[r.bed,r.profile])),ch=Object.fromEntries(Object.entries(S.beds).filter(([b,p])=>cur[b]!==p));e2.setBeds(u,ch);const made=e2.runDaily();const occ=Object.values(S.beds).filter(p=>p!=='vacia').length;S.done={msg:`Quedó guardado: <b>${occ}</b> ${occ===1?'paciente':'pacientes'} en ${esc(e2.unitName(u))}. Cada día se descuenta solo lo que gasta cada uno según su condición.${made?` Hoy ya se descontaron ${made} registros.`:''}`,again:'miuci',againTxt:'📋 Ver Mi UCI'};S.screen='listo';paint();return}
  if(d.save==='coordclave'){const v=root.querySelector('[data-coordclave]')?.value.trim();if(!v)return;b.disabled=true;window.UciSync.loginCoord(v).then(ok=>{if(ok){S.screen='home';goAdvanced(S.advView==='1'?null:S.advView)}else{S.claveErr='Esa no es la clave del coordinador.';paint()}});return}
  if(d.save==='clave'){const v=root.querySelector('[data-clave]')?.value.trim();if(!v)return;b.disabled=true;window.UciSync.setKey(v).then(ok=>{S.claveErr=ok?'':'Esa clave no es. Pregúntale al coordinador.';S.screen=ok?'home':'clave';paint()});return}
  if(d.sheet==='enviar'){const u=S.dest,r=e2.sendToUnit(u,Object.entries(S.env).map(([id,qty])=>({id,qty})));closeSheet();S.done={msg:`Se enviaron <b>${r.n}</b> ${r.n===1?'insumo':'insumos'} a <b>${esc(e2.unitName(u))}</b> por <b>${money(r.value)}</b>. Ya salieron de la bodega y entraron a la UCI.`,again:'enviar',againTxt:'🚚 Enviar a otra UCI'};S.screen='listo';paint();return}
  if(d.day){S.day=d.day;paint();return}
  if(d.all){S.all=true;paint();return}
  if(d.plus||d.minus){const id=d.plus||d.minus;setQ(S.qty,id,(S.qty[id]||0)+(d.plus?1:-1));refreshRow(b);return}
  if(d.cplus||d.cminus){const id=d.cplus||d.cminus,cur=S.cnt[id];S.cnt[id]=cur==null?(d.cplus?1:0):Math.max(0,cur+(d.cplus?1:-1));refreshRow(b);return}
  if(d.loan){S.form={dir:d.loan,qty:1};S.screen='prestamoForm';paint();return}
  if(d.pick){S.form.itemId=d.pick;S.form.q='';paint();return}
  if(d.unpick){S.form.itemId=null;paint();return}
  if(d.area){S.form.area=d.area;paint();return}
  if(d.fplus||d.fminus){S.form.qty=Math.max(0,(S.form.qty||0)+(d.fplus?1:-1));root.querySelector('[data-fqty]').value=S.form.qty||'';footer();return}
  if(d.ret){const l=e2.loans().find(x=>x.id===d.ret);if(!l)return;sheet(`<h2>¿Seguro?</h2><p>${l.dir==='presta'?`<b>${esc(l.area)}</b> ya devolvió`:`Ya le pagamos a <b>${esc(l.area)}</b>`} ${nf(l.qty)} ${esc(l.itemName)}.</p><div class="ez-two"><button type="button" class="ez-no" data-sheet="close">No</button><button type="button" class="ez-yes" data-sheet="ret" data-id="${esc(l.id)}">✅ Sí</button></div>`);return}
  if(d.save==='anotar'){confirmAnotar();return}
  if(d.save==='contar'){const list=Object.entries(S.cnt).filter(([,v])=>v!=null);sheet(`<h2>¿Guardar el conteo?</h2><p>Contaste <b>${list.length}</b> ${list.length===1?'insumo':'insumos'}. La bodega quedará con estos números.</p><div class="ez-two"><button type="button" class="ez-no" data-sheet="close">✏️ Corregir</button><button type="button" class="ez-yes" data-sheet="contar">✅ Sí, guardar</button></div>`);return}
  if(d.save==='prestamo'){const F=S.form;if(!F.itemId){const x=e2.findItem(F.q||'');if(x)F.itemId=x.id}
    const name=F.itemId?k.getSku(F.itemId)?.name:F.q;sheet(`<h2>¿Está bien?</h2><p>${F.dir==='presta'?'Le prestamos a':'Nos prestó'} <b>${esc(F.area)}</b>:</p><ul class="ez-sum"><li><b>${nf(F.qty)}</b> ${esc(name)}</li></ul><div class="ez-two"><button type="button" class="ez-no" data-sheet="close">✏️ Corregir</button><button type="button" class="ez-yes" data-sheet="prestamo">✅ Sí, guardar</button></div>`);return}
  if(d.sheet==='close'){closeSheet();return}
  if(d.sheet==='anotar'){const u=unit(),n=e2.addConsumption(u,S.day,Object.entries(S.qty).map(([id,qty])=>({id,qty})));closeSheet();S.done={msg:`Se guardaron <b>${n}</b> ${n===1?'insumo':'insumos'} gastados en ${esc(e2.unitName(u))}.`,again:'anotar',againTxt:'✏️ Anotar más'};S.screen='listo';paint();return}
  if(d.sheet==='contar'){const order=e2.saveCount(Object.entries(S.cnt).filter(([,v])=>v!=null).map(([id,counted])=>({id,counted})));closeSheet();S.done={msg:'El conteo de la bodega quedó guardado.',order};S.screen='listo';paint();return}
  if(d.sheet==='prestamo'){const F=S.form;e2.addLoan({dir:F.dir,itemId:F.itemId,itemName:F.q,qty:F.qty,area:F.area,who:F.who});closeSheet();S.done={msg:F.dir==='presta'?'El préstamo quedó anotado y se descontó de la bodega.':'El préstamo quedó anotado y se sumó a la bodega.',again:'prestamo',againTxt:'🤝 Ver préstamos'};S.screen='listo';paint();return}
  if(d.sheet==='ret'){e2.returnLoan(d.id);closeSheet();window.UciUI?.toast?.('✓ Quedó anotado');S.screen='prestamo';paint();return}
}
function onInput(e){const t=e.target,d=t.dataset;
  if(d.search){S.q=t.value;const pos=t.selectionStart;paint();const s=root.querySelector('[data-search]');if(s){s.focus();try{s.setSelectionRange(pos,pos)}catch{}}return}
  if(d.fq){S.form.q=t.value;S.form.itemId=null;const pos=t.selectionStart;paint();const s=root.querySelector('[data-fq]');if(s){s.focus();try{s.setSelectionRange(pos,pos)}catch{}}return}
  if(d.farea){S.form.area=t.value.trim();footer();return}
  if(d.fwho){S.form.who=t.value.trim();return}
  if(d.fqty){S.form.qty=Math.max(0,Number(t.value)||0);footer();return}
  if(d.r){const v=t.value===''?0:Number(t.value);setQ(S.rec,d.r,Number.isFinite(v)?v:0);t.closest('.ez-row').classList.toggle('has',!!S.rec[d.r]);footer();return}
  if(d.e){const v=t.value===''?0:Number(t.value);setQ(S.env,d.e,Number.isFinite(v)?v:0);t.closest('.ez-row').classList.toggle('has',!!S.env[d.e]);footer();return}
  if(d.q){const v=t.value===''?0:Number(t.value);setQ(S.qty,d.q,Number.isFinite(v)?v:0);t.closest('.ez-row').classList.toggle('has',!!S.qty[d.q]);footer();return}
  if(d.c){const v=t.value===''?null:Number(t.value);S.cnt[d.c]=v==null||!Number.isFinite(v)?null:Math.max(0,v);if(S.cnt[d.c]==null)delete S.cnt[d.c];t.closest('.ez-row').classList.toggle('has',S.cnt[d.c]!=null);footer()}}
function onChange(){}

/* ---------- arranque ---------- */
function daily(){try{if(window.UciSync?.enabled&&!window.UciSync.synced)return;E()?.runDaily()}catch(e){console.error(e)}}
window.addEventListener('uci:sync-changed',()=>{daily();if(root&&!root.hidden&&['home','miuci','gasto','prestamo','clave'].includes(S.screen)&&!root.querySelector('.ez-sheet:not([hidden])'))paint()});
setInterval(daily,30*60000);
function init(){setTimeout(daily,1500);document.body.appendChild(back);if(get(MODE_KEY)==='avanzado'&&isCoord()){back.hidden=false;return}open()}
// Si este equipo deja de ser del coordinador (salió o cambió la clave), vuelve a la pantalla sencilla.
window.addEventListener('uci:rol',e=>{if(e.detail?.rol!=='coordinador'&&(!root||root.hidden))open()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(init,50));else setTimeout(init,50);
window.UciFacil={open,close};
})();
