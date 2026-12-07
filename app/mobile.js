/* UCI Occidente 3D · Modo aplicativo móvil (PWA)
 * Barra de navegación inferior, ficha de cama a pantalla completa, hoja "Más",
 * instalación como app y registro del service worker (solo en http/https).
 */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const mq=window.matchMedia('(max-width:760px)');
const NAV=[['home','🏠','Inicio'],['3d','🧊','3D'],['bed','🛏','Cama'],['inventory','📦','Inventario'],['more','☰','Más']];
let deferredInstall=null,current='home';

function clickTab(view){const t=document.querySelector(`.tab[data-view="${view}"]`);if(t&&!t.classList.contains('active'))t.click()}
function setActive(k){current=k;document.querySelectorAll('#mNav button').forEach(b=>{const on=b.dataset.m===k;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')})}
function refreshCanvas(){requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))}
function go(k){
  if(k==='more'){openSheet();return}
  document.body.classList.toggle('m-bed',k==='bed');
  if(k==='3d'||k==='bed')clickTab('tour');else if(k==='inputs'||k==='method'){clickTab(k);k='more'}else clickTab(k);
  setActive(k);window.scrollTo({top:0,behavior:'instant'in window?'instant':'auto'});
  if(k==='3d')refreshCanvas();
  try{history.replaceState(null,'','#'+k)}catch(e){}
}
function openSheet(){const s=$('#mMore');s.hidden=false;requestAnimationFrame(()=>s.classList.add('open'))}
function closeSheet(){const s=$('#mMore');s.classList.remove('open');setTimeout(()=>s.hidden=true,220)}

function updateChip(){const chip=$('#mBedChip');if(!chip)return;
  const room=($('#patientRoom')?.textContent||'').trim(),name=($('#patientName')?.textContent||'').trim(),cost=($('#patientCost')?.textContent||'').trim();
  chip.innerHTML=`<span class="m-chip-ico">🛏</span><span class="m-chip-txt"><b>${room||'Cama'}</b><small>${name}</small></span><span class="m-chip-cost">${cost}</span><span class="m-chip-go">›</span>`}

function build(){
  if($('#mNav'))return;
  document.body.classList.add('m-ready');
  // barra inferior
  const nav=document.createElement('nav');nav.id='mNav';nav.className='m-nav';nav.setAttribute('aria-label','Navegación principal');
  nav.innerHTML=NAV.map(([k,i,t])=>`<button type="button" data-m="${k}"><span aria-hidden="true">${i}</span><small>${t}</small></button>`).join('');
  nav.addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(b.dataset.m)});
  document.body.appendChild(nav);
  // cabecera de la ficha de cama (volver al 3D)
  const panel=$('.patient-panel');
  if(panel&&!$('#mBedBack')){const back=document.createElement('button');back.id='mBedBack';back.type='button';back.className='m-back';back.innerHTML='‹ Volver a las camas';back.onclick=()=>go('3d');panel.prepend(back)}
  // chip flotante con la cama seleccionada
  const wrap=$('#viewportWrap');
  if(wrap&&!$('#mBedChip')){const chip=document.createElement('button');chip.id='mBedChip';chip.type='button';chip.className='m-bed-chip';chip.onclick=()=>go('bed');wrap.appendChild(chip);updateChip()}
  ['#patientRoom','#patientName','#patientCost'].forEach(s=>{const el=$(s);if(el)new MutationObserver(updateChip).observe(el,{childList:true,characterData:true,subtree:true})});
  // hoja "Más"
  const sheet=document.createElement('div');sheet.id='mMore';sheet.className='m-sheet';sheet.hidden=true;
  sheet.innerHTML=`<div class="m-sheet-card" role="dialog" aria-label="Más opciones"><div class="m-grip"></div><h3>Más opciones</h3>
    <button type="button" data-act="cons">📥 <span>Descargar consolidado (Excel o PDF)</span></button>
    <button type="button" data-act="inputs">💲 <span>Precios de insumos</span></button>
    <button type="button" data-act="torre">🏢 <span>Torre de gestión (simulador)</span></button>
    <button type="button" data-act="method">📘 <span>Cómo se calcula (cambiar valores)</span></button>
    <button type="button" data-act="guide">▶ <span>Recorrido guiado</span></button>
    <button type="button" data-act="help">? <span>Ayuda</span></button>
    <button type="button" data-act="theme">☀️ <span>Modo claro (mucha luz o reuniones)</span></button>
    <button type="button" data-act="textup">🔠 <span>Cambiar tamaño del texto</span></button>
    <button type="button" data-act="install" hidden>📲 <span>Instalar como aplicación</span></button>
    <p class="m-sheet-note" id="mInstallHint"></p>
    <button type="button" data-act="close" class="m-close">Cerrar</button></div>`;
  sheet.addEventListener('click',e=>{if(e.target===sheet)return closeSheet();const a=e.target.closest('button')?.dataset.act;if(!a)return;closeSheet();
    if(a==='method'||a==='inputs'||a==='torre'){document.body.classList.remove('m-bed');clickTab(a);setActive('more');window.scrollTo(0,0)}
    else if(a==='help')$('#helpModal')&&($('#helpModal').hidden=false);
    else if(a==='guide')window.UciUI?.startGuide();
    else if(a==='cons')window.UciUI?.openConsolidado();
    else if(a==='install'&&deferredInstall){deferredInstall.prompt();deferredInstall.userChoice.finally(()=>{deferredInstall=null;sheet.querySelector('[data-act=install]').hidden=true})}});
  document.body.appendChild(sheet);
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent),standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
  $('#mInstallHint').textContent=standalone?'Estás usando la versión instalada.':ios?'En iPhone: botón Compartir → “Añadir a pantalla de inicio”.':'En Android: menú ⋮ → “Instalar aplicación” o “Añadir a pantalla de inicio”.';
  // sincroniza la barra cuando la app cambia de vista por sus propios botones
  const tabs=document.querySelectorAll('.tab');
  const sync=()=>{const v=document.querySelector('.tab.active')?.dataset.view;if(!v)return;
    if(v==='tour'){setActive(document.body.classList.contains('m-bed')?'bed':'3d')}else{document.body.classList.remove('m-bed');setActive(v==='method'||v==='inputs'?'more':v)}};
  tabs.forEach(t=>new MutationObserver(sync).observe(t,{attributes:true,attributeFilter:['class']}));
  // tocar una cama en el 3D: resalta el chip
  window.addEventListener('uci:bed',()=>{const c=$('#mBedChip');if(c){c.classList.remove('pulse-once');void c.offsetWidth;c.classList.add('pulse-once')}});
  // vista inicial desde el hash (#bed, #inventory, ...)
  const h=(location.hash||'').slice(1);go(NAV.some(n=>n[0]===h)&&h!=='more'?h:'home');
}
function teardown(){document.body.classList.remove('m-bed')}
function apply(){if(mq.matches)build();else teardown()}
window.UciMobile={go:k=>{if(mq.matches)go(k);else window.UciApp?.switchView(k==='3d'||k==='bed'?'tour':k)}};
if(mq.addEventListener)mq.addEventListener('change',apply);else mq.addListener(apply);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply);else apply();

// instalación PWA
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;const b=document.querySelector('#mMore [data-act=install]');if(b)b.hidden=false});
if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol)){{let had=!!navigator.serviceWorker.controller,done=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!done){done=true;location.reload()}had=true})}window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{}))}
})();
