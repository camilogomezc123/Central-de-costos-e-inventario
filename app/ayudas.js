/* UCI Occidente 3D · Ayudas al pasar el mouse
 * - Explicación emergente al pasar el mouse (o enfocar con teclado) sobre cada pestaña y botón del inventario
 *   y sobre las pestañas principales.
 * - Franja «¿Qué hace esta pestaña?» bajo las pestañas del inventario (también sirve en celular, donde no hay mouse).
 * Para cambiar un texto, edita el objeto AYUDAS.
 */
(function(){
'use strict';
const $=s=>document.querySelector(s);

// Pestañas del inventario (data-invview) → [título corto, explicación]
const AYUDAS={
  bodega:['Existencias','Consulta cuánto hay de cada insumo en la bodega central o en la UCI que elijas arriba. Marca lo que falta contar y lo que está por debajo del objetivo. Solo muestra información: no cambia nada.'],
  hojas:['Hojas del archivo','Las mismas hojas del Google Sheets de las auxiliares (PRESTAMOS, INVENTARIO, CONSUMO y una por UCI), con las pestañas abajo. En la hoja de cada UCI se escribe día por día lo que se gastó, como siempre; las demás hojas se llenan solas.'],
  planilla:['Planilla semanal','Anota lo que gastó cada UCI, día por día (de jueves a miércoles), igual que en la hoja de Excel de siempre. Cada casilla se guarda sola al salir de ella.'],
  cierre:['Cierre y pedido','Al terminar la semana: cuenta lo que quedó en la bodega central y el sistema calcula cuánto pedir al proveedor según lo que se gastó. Es la hoja INVENTARIO del archivo.'],
  conteo:['Conteo rápido','Cuenta físicamente los insumos uno por uno, con botones grandes (cómodo desde el celular). Con ese conteo arranca el saldo real de la bodega o de la UCI.'],
  pedidos:['Pedir insumos','La UCI arma su pedido a la bodega central. Sugiere cantidades según las camas ocupadas o lo que se ha gastado; puedes cambiarlas antes de enviar el pedido.'],
  despachos:['Despachar pedidos','Para el personal de bodega: aquí llegan los pedidos de las UCI. Al despachar, se descuenta de la bodega central y se suma a la UCI que pidió.'],
  cruce:['Consumo vs. bodega','Compara lo que gastan las UCI con lo que hay en bodega y te dice para cuántos días alcanza cada insumo. Sirve para ver a tiempo lo que se va a acabar.'],
  prestamos:['Préstamos','Registra los insumos que se prestan o se reciben prestados de otras áreas o instituciones, y si ya fueron devueltos. Es la hoja PRESTAMOS del archivo.'],
  paciente:['Consumo por cama','Elige una cama y su estado clínico (y su avatar): se carga la lista de insumos que usa ese tipo de paciente. Revisa las cantidades y confirma el consumo del turno; nada se descuenta hasta que confirmes.'],
  registro:['Consumo del área','Anota lo que gastó la UCI en general y que no corresponde a una cama en particular, por ejemplo insumos de uso común del servicio.'],
  costomes:['Costo mensual','Cuánto costó cada mes lo que gastó cada UCI: cruza el consumo (de la hoja de Google conectada o registrado en la app) con el precio por unidad de cada insumo. Se actualiza solo cuando llega consumo nuevo o cambias un precio.'],
  informes:['Informes','Descarga en un solo archivo (Excel o PDF) los costos, existencias, pedidos y consumos, listo para entregar o presentar.'],
  movimientos:['Entradas y traslados','Registra lo que llega a bodega (compras o entregas) y lo que pasa de un lugar a otro o se devuelve. Abajo ves el historial de movimientos.'],
  prevision:['Proyección 7 días','Calcula cuánto se va a necesitar la próxima semana según las camas activas y el tipo de paciente de cada una.'],
  plantillas:['Insumos por tipo de paciente','Define qué insumos y cuántos usa al día cada tipo de paciente (TOT, TQT, vasoactivo, estable, piso). Es la base de los cálculos de consumo y de costo.'],
  unidades:['Unidades y metas','Ajusta cuántas unidades trae cada empaque y la meta de existencias (semanas de cobertura) de cada insumo.'],
  archivo:['Importar / exportar Excel','Trae los datos del archivo de Excel que se usa hoy (hojas por UCI, préstamos, inventario) o descárgalos en ese mismo formato para quien siga trabajando en Excel.']
};
// Otros controles (selector CSS → explicación)
const EXTRA=[
  ['#invMoreToggle','Muestra más herramientas: entradas y traslados, proyección, insumos por tipo de paciente, unidades, Excel y copias de seguridad.'],
  ['#invBackup','Descarga una copia de todos los datos guardados en este equipo (archivo .json). Hazlo con frecuencia: los datos viven solo en este navegador.'],
  ['label[for="invImport"]','Recupera los datos desde una copia de seguridad (.json) descargada antes. Reemplaza lo que hay guardado en este equipo.'],
  ['#invLocation','Elige el lugar que quieres ver o registrar: la bodega central o una de las UCI.'],
  ['.tab[data-view="home"]','Pantalla principal con accesos directos a lo más usado.'],
  ['.tab[data-view="tour"]','Recorre las camas de cada UCI en 3D y mira el costo diario de cada paciente.'],
  ['.tab[data-view="inventory"]','Existencias, pedidos, despachos y consumo de insumos de la bodega y de cada UCI.'],
  ['.tab[data-view="inputs"]','Lista de insumos con su precio por unidad. Si cambias un precio, el costo de los pacientes se recalcula solo.'],
  ['.tab[data-view="method"]','Explica paso a paso cómo se calcula el costo y deja ajustar las variables (ocupación, tarifas…).']
];

function apply(){
  document.querySelectorAll('#invNav [data-invview]').forEach(b=>{const a=AYUDAS[b.dataset.invview];if(a)setHelp(b,a[1])});
  for(const [sel,txt] of EXTRA)document.querySelectorAll(sel).forEach(e=>setHelp(e,txt));
}
function setHelp(el,txt){el.dataset.help=txt;el.removeAttribute('title');el.setAttribute('aria-description',txt)}

/* ---------- burbuja emergente ---------- */
let pop=null,timer=null,current=null;
function show(el){
  if(!el?.dataset.help)return;
  if(!pop){pop=document.createElement('div');pop.className='ui-help-pop';pop.id='uiHelpPop';pop.setAttribute('role','tooltip');document.body.appendChild(pop)}
  current=el;const key=el.dataset.invview,a=key&&AYUDAS[key];
  pop.innerHTML='';
  if(a){const b=document.createElement('strong');b.textContent=a[0];pop.appendChild(b)}
  const p=document.createElement('span');p.textContent=el.dataset.help;pop.appendChild(p);
  pop.hidden=false;
  const r=el.getBoundingClientRect(),w=Math.min(300,window.innerWidth-20);pop.style.width=w+'px';
  const left=Math.max(10,Math.min(window.innerWidth-w-10,r.left+r.width/2-w/2));
  const below=r.bottom+10+pop.offsetHeight<window.innerHeight;
  pop.style.left=left+'px';pop.style.top=(below?r.bottom+10:Math.max(8,r.top-10-pop.offsetHeight))+'px';
  pop.dataset.side=below?'below':'above';
  const arrow=Math.max(14,Math.min(w-14,r.left+r.width/2-left));pop.style.setProperty('--arrow-x',arrow+'px');
}
function hide(){clearTimeout(timer);current=null;if(pop)pop.hidden=true}
let lastTouch=0;document.addEventListener('touchstart',()=>{lastTouch=Date.now()},{passive:true,capture:true});
const canHover=()=>Date.now()-lastTouch>900;
document.addEventListener('mouseover',e=>{
  if(!canHover())return;
  const el=e.target.closest?.('[data-help]');
  if(el===current)return;
  clearTimeout(timer);
  if(!el){hide();return}
  timer=setTimeout(()=>show(el),current?0:280);
});
document.addEventListener('focusin',e=>{const el=e.target.closest?.('[data-help]');if(el&&el.matches(':focus-visible'))show(el);else hide()});
document.addEventListener('focusout',e=>{if(e.target===current)hide()});
document.addEventListener('click',hide,true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
window.addEventListener('scroll',()=>{if(current&&pop&&!pop.hidden&&current.isConnected){const r=current.getBoundingClientRect();if(r.bottom<0||r.top>window.innerHeight)hide();else show(current)}},{passive:true,capture:true});
window.addEventListener('resize',()=>{if(current&&pop&&!pop.hidden&&current.isConnected)show(current)});

/* ---------- franja «¿Qué hace esta pestaña?» ---------- */
function strip(){
  const nav=$('#invNav');if(!nav)return;
  let s=$('#invTabHelp');
  if(!s){s=document.createElement('div');s.id='invTabHelp';s.className='inv-tab-help';s.setAttribute('aria-live','polite');nav.insertAdjacentElement('afterend',s)}
  const key=nav.querySelector('[data-invview].chosen')?.dataset.invview,a=AYUDAS[key];
  if(!a){s.hidden=true;return}
  s.hidden=false;s.innerHTML='<span class="ith-ico" aria-hidden="true">ⓘ</span><p class="ith-txt"><b class="ith-tit"></b><span class="ith-desc"></span></p>';
  s.querySelector('.ith-tit').textContent='¿Qué hace «'+a[0]+'»? ';s.querySelector('.ith-desc').textContent=a[1];
}
function init(){
  apply();strip();
  const nav=$('#invNav');
  if(nav)new MutationObserver(()=>{apply();strip()}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class'],childList:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
window.UciAyudas={AYUDAS,refresh:()=>{apply();strip()}};
})();
