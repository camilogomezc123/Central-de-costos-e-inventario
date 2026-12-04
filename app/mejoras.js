/* UCI Occidente 3D · v8.4 — día a día, informes y confianza
 * Panel de Inicio (precios, pendientes, comparación semanal y gráficas), carga de precios
 * desde Excel/CSV, buscador en todas las tablas, recordatorio de copia los viernes,
 * modo claro, tamaño de texto y navegación con teclado. Todo local; nada sale del equipo.
 */
(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Math.round(Number(n)||0).toLocaleString('es-CO');
const num=n=>Number(n||0).toLocaleString('es-CO',{maximumFractionDigits:1});
const short=n=>{n=Number(n)||0;const a=Math.abs(n);return a>=1e6?'$'+(n/1e6).toLocaleString('es-CO',{maximumFractionDigits:1})+' M':a>=1e3?'$'+Math.round(n/1e3).toLocaleString('es-CO')+' mil':money(n)};
const clean=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const isMobile=()=>window.matchMedia('(max-width:760px)').matches;
const I=()=>window.UciInventory,A=()=>window.UciApp,UI=()=>window.UciUI;
const shift=(iso,days)=>{const d=new Date(iso+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10)};
const ddmm=iso=>iso?iso.slice(8,10)+'/'+iso.slice(5,7):'';
const store={get:k=>{try{return localStorage.getItem(k)}catch{return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch{}}};

/* ================= Preferencias: modo claro y tamaño de texto ================= */
const TEXT=['0','1','2'];
const Prefs={
  theme:()=>document.documentElement.dataset.theme==='light'?'light':'dark',
  setTheme(t){document.documentElement.dataset.theme=t;store.set('uci_tema',t);document.querySelector('meta[name=theme-color]')?.setAttribute('content',t==='light'?'#eef3f6':'#071727');syncPrefButtons();UI()?.toast?.(t==='light'?'☀️ Modo claro activado':'🌙 Modo oscuro activado')},
  toggleTheme(){Prefs.setTheme(Prefs.theme()==='light'?'dark':'light')},
  text:()=>document.documentElement.dataset.text||'0',
  setText(z){document.documentElement.dataset.text=z;store.set('uci_texto',z);syncPrefButtons();window.dispatchEvent(new Event('resize'));UI()?.toast?.('Tamaño de texto: '+(['normal','grande','muy grande'][+z]))},
  bigger(){const i=TEXT.indexOf(Prefs.text());if(i<TEXT.length-1)Prefs.setText(TEXT[i+1])},
  smaller(){const i=TEXT.indexOf(Prefs.text());if(i>0)Prefs.setText(TEXT[i-1])}
};
function syncPrefButtons(){const b=$('#themeToggle');if(b){const light=Prefs.theme()==='light';b.textContent=light?'🌙':'☀️';b.setAttribute('aria-label',light?'Cambiar a modo oscuro':'Cambiar a modo claro')}
  const z=+Prefs.text();$('#textSmaller')&&($('#textSmaller').disabled=z===0);$('#textBigger')&&($('#textBigger').disabled=z===TEXT.length-1);
  $$('[data-act=theme] span').forEach(s=>s.textContent=Prefs.theme()==='light'?'Modo oscuro':'Modo claro (mucha luz o reuniones)')}
window.UciPrefs=Prefs;

/* ================= Navegación ================= */
function goView(v){if(isMobile()&&window.UciMobile)window.UciMobile.go(v);else A()?.switchView(v)}
function goInventory(view,loc,opts){goView('inventory');I()?.openView(view,loc,opts);window.scrollTo({top:0})}

/* ================= Inicio: indicador de precios ================= */
function renderPrices(a){const el=$('#homePrices');if(!el)return;const {priced,total}=a.prices,pc=Math.round(100*priced/Math.max(1,total));
  el.innerHTML=`<div class="hp-row"><div><b>💲 Precios completos: ${priced} de ${total}</b><small>${pc}% · Mientras falten precios, los costos salen más bajos de lo real.</small></div><div class="hp-actions"><button type="button" class="secondary-button" data-price-template>⬇ Plantilla de precios</button><button type="button" class="cons-top" data-price-upload>⬆ Subir precios desde Excel</button></div></div><div class="hp-bar" role="progressbar" aria-label="Avance de precios" aria-valuenow="${pc}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pc}%"></span></div>`}

/* ================= Inicio: pendientes ================= */
function backupDue(a){if(window.UciSync?.enabled)return false;// con datos en el servidor hay respaldo diario allá
  const t=I().today(),dow=new Date(t+'T12:00:00Z').getUTCDay(),friday=shift(t,-((dow-5+7)%7)),last=I().lastBackup();return a.hasData&&(!last||last<friday)}
function renderAlerts(a){const el=$('#homeAlerts');if(!el)return;const items=[];
  const btn=(act,loc,label)=>`<button type="button" class="chip-btn" data-act="${act}" data-loc="${esc(loc||'')}">${esc(label)}</button>`;
  if(backupDue(a))items.push(`<button type="button" class="alert-item warn" data-act="backup"><span class="ai-ico" aria-hidden="true">💾</span><span class="ai-txt"><b>Descarga tu copia de seguridad semanal</b><small>Tus datos solo están en este equipo. Toca para descargarla ahora.</small></span><span class="ai-go">Resolver →</span></button>`);
  try{items.push(...(window.UciSemanal?.alertItems?.()||[]))}catch(e){console.error(e)}
  for(const p of a.pending)items.push(`<button type="button" class="alert-item" data-act="despachos" data-loc="central"><span class="ai-ico" aria-hidden="true">🚚</span><span class="ai-txt"><b>${p.count} ${p.count===1?'línea de pedido':'líneas de pedido'} de ${esc(p.name)} por despachar</b><small>Bodega: despáchalas en «Despachar pedidos».</small></span><span class="ai-go">Resolver →</span></button>`);
  for(const l of a.low)items.push(`<button type="button" class="alert-item" data-act="low" data-loc="${esc(l.loc)}"><span class="ai-ico" aria-hidden="true">📉</span><span class="ai-txt"><b>${l.count} insumos por debajo de la meta en ${esc(l.name)}</b><small>Revisa y pide a bodega.</small></span><span class="ai-go">Resolver →</span></button>`);
  if(a.crossLow)items.push(`<button type="button" class="alert-item" data-act="cruce"><span class="ai-ico" aria-hidden="true">📊</span><span class="ai-txt"><b>${a.crossLow===1?'1 insumo de la bodega central alcanza':a.crossLow+' insumos de la bodega central alcanzan'} para menos de 7 días</b><small>Según lo que consumieron las UCI en los últimos 30 días.</small></span><span class="ai-go">Resolver →</span></button>`);
  if(a.uncounted.length){const all=a.uncounted.length>=10;items.push(`<div class="alert-item group"><span class="ai-ico" aria-hidden="true">🔢</span><span class="ai-txt"><b>${all?'Aún no hay conteos: empieza contando la bodega central':'Ubicaciones sin ningún conteo'}</b><small>El conteo rápido muestra un insumo a la vez, ideal para el celular.</small><span class="chips">${a.uncounted.slice(0,10).map(u=>btn('conteo',u.loc,u.name)).join('')}</span></span></div>`)}
  if(a.hasData&&a.noConsumption.length)items.push(`<div class="alert-item group"><span class="ai-ico" aria-hidden="true">✎</span><span class="ai-txt"><b>${a.noConsumption.length===8?'Ninguna UCI ha registrado consumo hoy':`${a.noConsumption.length} UCI no han registrado consumo hoy`}</b><small>Toca una UCI para llenar su planilla semanal.</small><span class="chips">${a.noConsumption.map(u=>btn('registro',u.loc,u.name)).join('')}</span></span></div>`);
  if(a.prices.priced<a.prices.total)items.push(`<button type="button" class="alert-item" data-act="prices"><span class="ai-ico" aria-hidden="true">💲</span><span class="ai-txt"><b>${a.prices.total-a.prices.priced} insumos sin precio</b><small>Cárgalos con la plantilla de Excel o escríbelos en «Precios de insumos».</small></span><span class="ai-go">Resolver →</span></button>`);
  el.innerHTML=items.join('')||'<div class="alert-item ok"><span class="ai-ico" aria-hidden="true">✓</span><span class="ai-txt"><b>Todo al día</b><small>No hay pendientes por ahora.</small></span></div>';
}
function onAlert(e){const b=e.target.closest('[data-act]');if(!b||!b.closest('#homeAlerts'))return;const act=b.dataset.act,loc=b.dataset.loc||undefined;
  if(act==='backup')I().backupNow();else if(act==='prices')goView('inputs');else if(act==='despachos')goInventory('despachos','central');
  else if(act==='low')goInventory('bodega',loc,{filter:'need'});else if(act==='conteo')goInventory('conteo',loc,{qcMode:'missing'});else if(act==='registro')goInventory('planilla',loc);else if(act==='inv')goInventory(b.dataset.view,loc);else if(act==='cruce')goInventory('cruce','central')}

/* ================= Comparar semanas ================= */
function metrics(r){const cons=r.moves.filter(m=>m.type==='consumo_paciente'||m.type==='consumo_sala');return {cons:cons.length,value:r.costKnown,req:r.requests.length,disp:r.moves.filter(m=>m.type==='despacho').length,rec:r.moves.filter(m=>m.type==='recepcion').length}}
function change(cur,prev){if(cur===prev)return '= igual';if(!prev)return '↑ nuevo';const p=Math.round((cur-prev)/prev*100);return (cur>prev?'↑ ':'↓ ')+Math.abs(p)+'%'}
function compare(unit='all'){const t=I().today(),c=I().getReport({period:'week',anchor:t,unit}),p=I().getReport({period:'week',anchor:shift(t,-7),unit}),a=metrics(c),b=metrics(p);
  const rows=[['Consumos registrados (líneas)','cons'],['Valor consumido (con precio)','value',true],['Líneas de pedido enviadas','req'],['Líneas despachadas por bodega','disp'],['Entradas a bodega','rec']];
  const out=rows.map(([label,k,m])=>({label,cur:a[k],prev:b[k],money:!!m,change:change(a[k],b[k])}));out.range={cur:c.period,prev:p.period};return out}
function renderCompare(){const el=$('#homeCompare');if(!el)return;const c=compare();
  el.innerHTML=c.map(x=>`<div class="cmp" aria-label="${esc(x.label)}: ${x.money?money(x.cur):x.cur} esta semana, ${x.money?money(x.prev):x.prev} la anterior, ${esc(x.change)}"><small>${esc(x.label)}</small><b>${x.money?short(x.cur):num(x.cur)}</b><span class="cmp-chg">${esc(x.change)}</span><em>Semana anterior: ${x.money?short(x.prev):num(x.prev)}</em></div>`).join('')+`<p class="cmp-note">Esta semana: ${ddmm(c.range.cur.from)}–${ddmm(c.range.cur.to)} · anterior: ${ddmm(c.range.prev.from)}–${ddmm(c.range.prev.to)}. Las flechas solo indican si subió o bajó.</p>`}

/* ================= Datos para gráficas ================= */
function costByUnit(rows){if(rows)return rows.map(x=>({label:x.u.name,value:x.daily}));const P=A().profiles;
  return A().units.map(u=>{const set=A().getSettings(u),per=P.map(p=>A().calculate(u,p,{estimate:true}).total),bp=A().getBedProfiles(u);const avg=bp.reduce((s,id)=>s+(per[P.findIndex(p=>p.id===id)]??per[0]),0)/Math.max(1,bp.length);return {label:u.name,value:avg*Math.max(.1,u.beds*set.occ)}})}
function weekly(unit='all'){const t=I().today(),pts=[];for(let k=7;k>=0;k--){const r=I().getReport({period:'week',anchor:shift(t,-7*k),unit}),cons=r.moves.filter(m=>m.type==='consumo_paciente'||m.type==='consumo_sala');pts.push({label:ddmm(r.period.from),from:r.period.from,to:r.period.to,value:r.costKnown,lines:cons.length})}
  const useValue=pts.some(p=>p.value>0);return {pts:pts.map(p=>({...p,y:useValue?p.value:p.lines})),useValue,any:pts.some(p=>p.lines>0)}}

/* ================= Gráficas SVG (sin librerías) ================= */
const W=340;
function tableView(head,rows){return `<details class="viz-table"><summary>Ver datos en tabla</summary><table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`}
function barChart(rows,opt={}){const fv=opt.fmt||short,tipOf=opt.tip||(r=>`${r.label}: ${money(r.value)} por día`),rowH=28,labW=100,valW=56,plotW=W-labW-valW,H=rows.length*rowH+8,max=Math.max(1,...rows.map(r=>r.value));
  const bars=rows.map((r,i)=>{const w=Math.max(2,plotW*r.value/max),y=4+i*rowH,h=rowH-10,tip=tipOf(r);
    return `<g class="viz-mark" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><rect class="viz-hit" x="0" y="${y-3}" width="${W}" height="${rowH}"/><text class="viz-lab" x="${labW-10}" y="${y+h/2+4}" text-anchor="end">${esc(r.label)}</text><path class="viz-bar" d="M${labW},${y}h${w-4}a4,4 0 0 1 4,4v${h-8}a4,4 0 0 1 -4,4h${-(w-4)}z"/><text class="viz-val" x="${labW+w+8}" y="${y+h/2+4}">${esc(fv(r.value))}</text></g>`}).join('');
  return `<svg class="viz-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="${esc(opt.aria||'Costo estimado por día de cada UCI')}"><line class="viz-axis" x1="${labW}" y1="0" x2="${labW}" y2="${H}"/>${bars}</svg>`}
function lineChart(w){const pts=w.pts,H=190,l=48,r=12,t=16,b=28,pw=W-l-r,ph=H-t-b,max=Math.max(1,...pts.map(p=>p.y)),fmt=w.useValue?short:num;
  const x=i=>l+pw*i/(pts.length-1),y=v=>t+ph-ph*v/max;
  const ticks=[0,.5,1].map(f=>max*f);
  const grid=ticks.map(v=>`<line class="viz-grid" x1="${l}" x2="${W-r}" y1="${y(v)}" y2="${y(v)}"/><text class="viz-tick" x="${l-8}" y="${y(v)+4}" text-anchor="end">${esc(fmt(v))}</text>`).join('');
  const path=pts.map((p,i)=>`${i?'L':'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`).join('');
  const marks=pts.map((p,i)=>{const tip=`Semana del ${ddmm(p.from)} al ${ddmm(p.to)}: ${w.useValue?money(p.value)+' consumidos con precio':p.lines+' consumos registrados'}`;return `<g class="viz-mark" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"><rect class="viz-hit" x="${x(i)-pw/(pts.length-1)/2}" y="${t}" width="${pw/(pts.length-1)}" height="${ph}"/><line class="viz-cross" x1="${x(i)}" x2="${x(i)}" y1="${t}" y2="${t+ph}"/><circle class="viz-dot" cx="${x(i)}" cy="${y(p.y)}" r="4.5"/><text class="viz-tick" x="${x(i)}" y="${H-10}" text-anchor="middle">${esc(p.label)}</text></g>`}).join('');
  const last=pts[pts.length-1],prev=pts[pts.length-2],ly=y(last.y)+(prev&&y(prev.y)<y(last.y)?20:-10);
  return `<svg class="viz-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Consumo por semana, últimas 8 semanas">${grid}<path class="viz-line" d="${path}"/>${marks}<text class="viz-val" x="${x(pts.length-1)-6}" y="${ly}" text-anchor="end">${esc(fmt(last.y))}</text></svg>`}
function stackChart(rows){const rowH=26,labW=104,plotW=W-labW-6,H=rows.length*rowH+4;const segs=[['ok','Bien','✓'],['low','Por debajo de la meta','▼'],['missing','Sin contar','?']];
  const body=rows.map((r,i)=>{const tot=Math.max(1,r.ok+r.low+r.missing),y=2+i*rowH,h=rowH-10;let x0=labW;
    const parts=segs.map(([k,lab])=>{const v=r[k];if(!v)return '';const w=Math.max(0,plotW*v/tot-2),tip=`${r.name}: ${v} ${lab.toLowerCase()} (${Math.round(100*v/tot)}%)`;const s=`<rect class="viz-seg viz-${k}" x="${x0}" y="${y}" width="${Math.max(1,w)}" height="${h}" rx="3" tabindex="0" role="img" aria-label="${esc(tip)}" data-tip="${esc(tip)}"/>`;x0+=w+2;return s}).join('');
    return `<text class="viz-lab" x="${labW-10}" y="${y+h/2+4}" text-anchor="end">${esc(r.name)}</text>${parts}`}).join('');
  const legend=`<div class="viz-legend">${segs.map(([k,lab,ic])=>`<span><i class="sw viz-${k}"></i>${ic} ${lab}</span>`).join('')}</div>`;
  return legend+`<svg class="viz-svg" viewBox="0 0 ${W} ${H}" role="group" aria-label="Existencias contra la meta por ubicación">${body}</svg>`}
function unitBars(R){const useV=R.unitStats.some(u=>u.value>0);const rows=R.unitStats.map(u=>({label:u.name,value:useV?u.value:u.lines}));if(!rows.some(r=>r.value>0))return '';
  const what=useV?'Valor consumido (solo insumos con precio)':'Número de consumos registrados';
  return `<div class="viz-card cross-chart"><h4>Consumo de cada UCI</h4><p>${what} · ${esc(R.label)}.</p>${barChart(rows,{fmt:useV?short:num,tip:r=>`${r.label}: ${useV?money(r.value)+' consumidos':num(r.value)+' consumos registrados'} (${esc(R.label)})`,aria:'Consumo de cada UCI'})}${tableView(['UCI',useV?'Valor consumido':'Consumos registrados'],rows.map(r=>[r.label,useV?money(r.value):num(r.value)]))}</div>`}
function chartsHTML(opt={}){const cost=costByUnit(opt.unitRows),w=weekly(opt.unit||'all'),st=I().stockSummary().filter(r=>!opt.unit||opt.unit==='all'||r.loc===opt.unit||r.loc==='central');
  const c1=`<div class="viz-card"><h4>Costo estimado por día de cada UCI</h4><p>Personal + insumos con precio, según la ocupación supuesta.</p>${barChart(cost)}${tableView(['UCI','Costo por día'],cost.map(r=>[r.label,money(r.value)]))}</div>`;
  const c2=`<div class="viz-card"><h4>Consumo por semana</h4><p>${w.useValue?'Valor de lo consumido (solo insumos con precio)':'Número de consumos registrados'} · últimas 8 semanas.</p>${w.any?lineChart(w):'<div class="viz-empty">Todavía no hay consumos registrados. Aparecerán aquí cuando se registren en «Consumo por cama» o «Consumo del área».</div>'}${tableView(['Semana','Consumos','Valor con precio'],w.pts.map(p=>[`${ddmm(p.from)}–${ddmm(p.to)}`,p.lines,money(p.value)]))}</div>`;
  const c3=`<div class="viz-card"><h4>Existencias contra la meta</h4><p>Cuántos insumos están bien, por debajo de la meta o sin contar.</p>${stackChart(st)}${tableView(['Ubicación','Bien','Por debajo','Sin contar'],st.map(r=>[r.name,r.ok,r.low,r.missing]))}</div>`;
  return c1+c2+c3}
function renderCharts(){const el=$('#homeCharts');if(el)el.innerHTML=chartsHTML()}
function printBlock(D){try{return `<h2>Gráficas</h2><div class="print-charts">${chartsHTML({unitRows:D.unitRows,unit:D.unitId})}</div>`}catch(e){console.error(e);return ''}}
window.UciCharts={compare,printBlock,chartsHTML,unitBars};

/* Tooltip de las gráficas (ratón y teclado) */
let tip=null;
function showTip(target,ev){if(!tip){tip=document.createElement('div');tip.className='viz-tip';tip.setAttribute('role','tooltip');document.body.appendChild(tip)}tip.textContent=target.dataset.tip;tip.hidden=false;
  const r=target.getBoundingClientRect(),x=ev&&ev.clientX?ev.clientX:r.left+r.width/2,y=ev&&ev.clientY?ev.clientY:r.top;const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.max(8,Math.min(window.innerWidth-w-8,x-w/2))+'px';tip.style.top=Math.max(8,y-h-12)+'px'}
function hideTip(){if(tip)tip.hidden=true}
document.addEventListener('mousemove',e=>{const t=e.target.closest?.('[data-tip]');if(t&&t.closest('.viz-svg'))showTip(t,e);else hideTip()});
document.addEventListener('focusin',e=>{const t=e.target.closest?.('[data-tip]');if(t&&t.closest('.viz-svg'))showTip(t);else hideTip()});
window.addEventListener('scroll',hideTip,{passive:true});

/* ================= Inicio: dibujar todo ================= */
let homeTimer=null;
function renderHome(){if(!I()||!A())return;try{const a=I().alerts();renderPrices(a);renderAlerts(a);renderCompare();renderCharts()}catch(e){console.error('Inicio',e)}}
function renderHomeSoon(){clearTimeout(homeTimer);homeTimer=setTimeout(()=>{if(!$('#homeView')?.hidden)renderHome();checkBanner()},350)}

/* ================= Precios: plantilla y carga ================= */
const kindLabel=k=>k==='almacen'?'Inventario de bodega':k==='clinico'?'Lista clínica':k==='ventilacion'?'Respirador':'Creado por usuario';
function downloadTemplate(){const items=I().getCatalog().slice().sort((a,b)=>(a.price==null?0:1)-(b.price==null?0:1)||a.name.localeCompare(b.name,'es'));
  const H=a=>a.map(v=>({v,s:'h'}));
  const sheets=[{name:'Precios',header:1,widths:[13,54,24,12,20,16,24],rows:[H(['Código (no cambiar)','Insumo','Presentación','Unidad','Tipo','Precio actual','Precio nuevo (escribir aquí)']),...items.map(x=>[x.id,x.name,x.presentation,x.unitRecorded,kindLabel(x.kind),x.price==null?'':{v:Math.round(x.price*100)/100,s:'money'},{v:'',s:'input'}])]},
    {name:'Instrucciones',widths:[110],rows:[[{v:'Cómo cargar precios',s:'title'}],['1. En la hoja «Precios», escribe el precio por unidad en la columna amarilla «Precio nuevo».'],['2. Escribe solo el número (por ejemplo 12500). Si lo escribes con $ o puntos de miles también se reconoce.'],['3. Deja vacío lo que no quieras cambiar. No cambies la columna «Código».'],['4. Guarda el archivo y en la app toca «Subir precios desde Excel». Antes de aplicar verás un resumen para confirmar.'],[],[{v:'El precio es por la unidad indicada en la columna «Unidad». Los insumos sin precio aparecen primero.',s:'note'}]]}];
  UI().saveBlob(`Plantilla_precios_UCI_${I().today()}.xlsx`,UI().buildXlsx(sheets));UI().toast('✓ Plantilla descargada')}
async function unzip(buf){const dv=new DataView(buf),u8=new Uint8Array(buf);let e=-1;for(let i=dv.byteLength-22;i>=Math.max(0,dv.byteLength-65557);i--)if(dv.getUint32(i,true)===0x06054b50){e=i;break}
  if(e<0)throw new Error('El archivo no parece un Excel (.xlsx).');const count=dv.getUint16(e+10,true);let off=dv.getUint32(e+16,true);const files={},dec=new TextDecoder();
  for(let i=0;i<count;i++){if(dv.getUint32(off,true)!==0x02014b50)throw new Error('Excel dañado o con un formato no reconocido.');const method=dv.getUint16(off+10,true),csize=dv.getUint32(off+20,true),nlen=dv.getUint16(off+28,true),xlen=dv.getUint16(off+30,true),clen=dv.getUint16(off+32,true),lho=dv.getUint32(off+42,true);
    const name=dec.decode(u8.subarray(off+46,off+46+nlen)),start=lho+30+dv.getUint16(lho+26,true)+dv.getUint16(lho+28,true);files[name]={method,data:u8.subarray(start,start+csize)};off+=46+nlen+xlen+clen}
  return files}
async function entryText(f){if(!f)return null;if(f.method===0)return new TextDecoder().decode(f.data);if(f.method!==8)throw new Error('Compresión no soportada.');
  if(typeof DecompressionStream==='undefined')throw new Error('NODEFLATE');return await new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()}
const xml=t=>new DOMParser().parseFromString(t,'application/xml');
const tags=(n,t)=>[...n.getElementsByTagNameNS('*',t)];
async function readXlsx(buf){const files=await unzip(buf);const wb=xml(await entryText(files['xl/workbook.xml']));const rels=xml(await entryText(files['xl/_rels/workbook.xml.rels']));
  const sheets=tags(wb,'sheet');if(!sheets.length)throw new Error('El Excel no tiene hojas.');const pick=sheets.find(s=>clean(s.getAttribute('name'))==='precios')||sheets[0];
  const rid=pick.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id')||pick.getAttribute('r:id');let target=tags(rels,'Relationship').find(r=>r.getAttribute('Id')===rid)?.getAttribute('Target')||'worksheets/sheet1.xml';
  target=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');
  const shared=files['xl/sharedStrings.xml']?tags(xml(await entryText(files['xl/sharedStrings.xml'])),'si').map(si=>tags(si,'t').map(t=>t.textContent).join('')):[];
  const sh=xml(await entryText(files[target]));const rows=[];
  for(const row of tags(sh,'row')){const out=[];for(const c of tags(row,'c')){const ref=c.getAttribute('r')||'';const col=ref.replace(/\d+/g,'').split('').reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1;const t=c.getAttribute('t');const v=tags(c,'v')[0]?.textContent;
    let val;if(t==='s')val=shared[+v]??'';else if(t==='inlineStr')val=tags(c,'t').map(x=>x.textContent).join('');else if(t==='str'||t==='e')val=v??'';else if(t==='b')val=v==='1';else val=v===undefined||v===''?'':Number(v);
    out[col>=0?col:out.length]=val}rows.push(out)}
  return rows}
function readCSV(text){text=text.replace(/^﻿/,'');const first=text.split(/\r?\n/)[0]||'';const d=[';','\t',','].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
  const rows=[];let row=[],cur='',q=false;for(let i=0;i<text.length;i++){const ch=text[i];if(q){if(ch==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=ch}else if(ch==='"')q=true;else if(ch===d){row.push(cur);cur=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur=''}else cur+=ch}
  if(cur!==''||row.length){row.push(cur);rows.push(row)}return rows}
function parsePrice(v){if(typeof v==='number')return Number.isFinite(v)&&v>=0?v:NaN;let s=String(v??'').replace(/cop|\$|\s/gi,'').replace(/^'/,'');if(!s)return null;
  if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s))s=s.replace(/,/g,'');else if(s.includes(',')&&!s.includes('.'))s=s.replace(',','.');
  const n=Number(s);return Number.isFinite(n)&&n>=0?n:NaN}
function matchPrices(rows){let hr=-1,ci={};for(let r=0;r<Math.min(rows.length,15);r++){const cells=(rows[r]||[]).map(c=>clean(c));const p=cells.findIndex(c=>c.includes('precio nuevo'));const p2=p>=0?p:cells.findIndex(c=>c.startsWith('precio')&&!c.includes('actual'));if(p2>=0){hr=r;ci={price:p2,code:cells.findIndex(c=>c.startsWith('codigo')||c==='id'||c==='sku'),name:cells.findIndex(c=>c.startsWith('insumo')||c.startsWith('nombre'))};break}}
  if(hr<0)throw new Error('No encontré la columna «Precio nuevo». Usa la plantilla descargada desde la app.');
  const cat=I().getCatalog(),byName=new Map(cat.map(x=>[clean(x.name),x]));const res={changes:[],unchanged:0,notFound:[],invalid:[]};const seen=new Set();
  for(const row of rows.slice(hr+1)){if(!row)continue;const raw=row[ci.price];const price=parsePrice(raw);const name=ci.name>=0?String(row[ci.name]??'').trim():'';const code=ci.code>=0?String(row[ci.code]??'').trim():'';if(price===null)continue;
    const label=name||code||'(fila sin nombre)';if(Number.isNaN(price)){res.invalid.push({name:label,raw:String(raw)});continue}
    const x=(code&&I().getItem(code))||byName.get(clean(name));if(!x){res.notFound.push(label);continue}if(seen.has(x.id))continue;seen.add(x.id);
    if(x.price!=null&&Math.abs(x.price-price)<0.005){res.unchanged++;continue}res.changes.push({id:x.id,name:x.name,old:x.price,price})}
  return res}
let pending=null;
function priceModal(){let m=$('#priceModal');if(m)return m;m=document.createElement('div');m.id='priceModal';m.className='modal-backdrop';m.hidden=true;
  m.innerHTML='<div class="modal price-modal" role="dialog" aria-modal="true" aria-labelledby="priceTitle"><button class="modal-close" type="button" data-close aria-label="Cerrar">×</button><div class="eyebrow">PRECIOS DESDE EXCEL</div><h2 id="priceTitle">Revisa antes de aplicar</h2><div id="priceBody"></div><div class="modal-cta"><button type="button" class="ghost" data-close>Cancelar</button><button type="button" id="priceApply">Aplicar precios</button></div></div>';
  document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-close]'))m.hidden=true});
  $('#priceApply').addEventListener('click',()=>{if(!pending?.changes.length){m.hidden=true;return}const k=I().setPrices(pending.changes.map(({id,price})=>({id,price})));A()?.refresh?.();m.hidden=true;UI().toast(`✓ ${k} precios cargados`);renderHomeSoon()});return m}
function showPreview(res,file){pending=res;const m=priceModal(),c=res.changes;
  $('#priceBody').innerHTML=`<p>Archivo: <b>${esc(file)}</b></p><ul class="price-sum"><li class="ok">✓ <b>${c.length}</b> precios nuevos o cambiados</li><li>= <b>${res.unchanged}</b> sin cambios</li>${res.notFound.length?`<li class="warn">⚠ <b>${res.notFound.length}</b> insumos no reconocidos (se ignoran)</li>`:''}${res.invalid.length?`<li class="warn">⚠ <b>${res.invalid.length}</b> precios no válidos (se ignoran)</li>`:''}</ul>
  ${c.length?`<div class="price-table"><table><thead><tr><th>Insumo</th><th>Antes</th><th>Nuevo</th></tr></thead><tbody>${c.slice(0,60).map(x=>`<tr><td>${esc(x.name)}</td><td>${x.old==null?'Sin precio':money(x.old)}</td><td><b>${money(x.price)}</b></td></tr>`).join('')}</tbody></table>${c.length>60?`<small>…y ${c.length-60} más.</small>`:''}</div>`:'<p>No hay precios para aplicar. Revisa que hayas escrito los precios en la columna «Precio nuevo».</p>'}
  ${res.notFound.length||res.invalid.length?`<details><summary>Ver lo que se ignora</summary><ul class="price-ign">${res.notFound.slice(0,40).map(n=>`<li>No reconocido: ${esc(n)}</li>`).join('')}${res.invalid.slice(0,40).map(x=>`<li>Precio no válido en ${esc(x.name)}: «${esc(x.raw)}»</li>`).join('')}</ul></details>`:''}
  <p class="cons-foot">Podrás deshacer la carga desde Inventario con «↶ Deshacer».</p>`;
  $('#priceApply').textContent=c.length?`Aplicar ${c.length} precios`:'Cerrar';m.hidden=false}
let fileInput=null;
function pickPriceFile(){if(!fileInput){fileInput=document.createElement('input');fileInput.type='file';fileInput.accept='.xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv';fileInput.hidden=true;document.body.appendChild(fileInput);
  fileInput.addEventListener('change',async()=>{const f=fileInput.files?.[0];fileInput.value='';if(!f)return;try{const rows=/\.csv$/i.test(f.name)||f.type==='text/csv'?readCSV(await f.text()):await readXlsx(await f.arrayBuffer());showPreview(matchPrices(rows),f.name)}
    catch(e){console.error(e);alert(e.message==='NODEFLATE'?'Este navegador no puede leer archivos de Excel. Actualízalo, o en Excel usa «Guardar como → CSV» y sube ese archivo.':'No se pudo leer el archivo: '+e.message)}})}
  fileInput.click()}
window.UciPrices={read:readXlsx,csv:readCSV,match:matchPrices,preview:showPreview};
document.addEventListener('click',e=>{if(e.target.closest('[data-price-template]'))downloadTemplate();else if(e.target.closest('[data-price-upload]'))pickPriceFile()});

/* ================= Buscador en todas las tablas ================= */
function enhanceTables(){$$('#invBody .inv-table:not([data-nosearch]):not([data-search-ready])').forEach(t=>{t.dataset.searchReady='1';const rows=[...t.querySelectorAll('tbody tr')];if(rows.length<4)return;
  const box=document.createElement('div');box.className='table-search';box.innerHTML='<input type="search" placeholder="Buscar en esta tabla…" aria-label="Buscar en esta tabla"/><small aria-live="polite"></small>';t.before(box);
  const input=box.querySelector('input'),info=box.querySelector('small');input.addEventListener('input',()=>{const q=clean(input.value);let k=0;for(const r of rows){const on=!q||clean(r.textContent).includes(q);r.hidden=!on;if(on)k++}info.textContent=q?`${k} de ${rows.length}`:''})})}
window.addEventListener('uci:inventory:render',()=>enhanceTables());

/* ================= Recordatorio de copia (viernes) ================= */
function checkBanner(){if(!I())return;let b=$('#backupBanner');const due=backupDue(I().alerts())&&store.get('uci_copia_posponer')!==I().today();
  if(!due){if(b)b.hidden=true;return}
  if(!b){b=document.createElement('div');b.id='backupBanner';b.className='backup-banner';b.setAttribute('role','status');b.innerHTML='<span>💾 <b>Es hora de tu copia semanal.</b> Tus datos solo están en este equipo.</span><button type="button" data-bk="now">Descargar copia</button><button type="button" class="ghost" data-bk="later">Recordar mañana</button>';document.body.appendChild(b);
    b.addEventListener('click',e=>{const a=e.target.closest('[data-bk]')?.dataset.bk;if(a==='now')I().backupNow();else if(a==='later'){store.set('uci_copia_posponer',I().today());b.hidden=true}})}
  b.hidden=false}
window.addEventListener('uci:backup',()=>{UI()?.toast?.('✓ Copia de seguridad descargada');$('#backupBanner')&&($('#backupBanner').hidden=true);renderHomeSoon()});

/* ================= Teclado y foco ================= */
document.addEventListener('keydown',e=>{
  const tabBtn=e.target.closest?.('.nav-tabs .tab, #invNav button');
  if(tabBtn&&['ArrowRight','ArrowLeft','Home','End'].includes(e.key)){const list=[...tabBtn.closest('.nav-tabs, #invNav').querySelectorAll('.tab, button')].filter(b=>b.offsetParent!==null);let i=list.indexOf(tabBtn);
    i=e.key==='Home'?0:e.key==='End'?list.length-1:(i+(e.key==='ArrowRight'?1:-1)+list.length)%list.length;list[i]?.focus();e.preventDefault()}
  const open=$$('.modal-backdrop').find(m=>!m.hidden);
  if(open&&e.key==='Tab'){const f=[...open.querySelectorAll('button,select,input,textarea,a[href],[tabindex]:not([tabindex="-1"])')].filter(x=>!x.disabled&&x.offsetParent!==null);if(!f.length)return;const first=f[0],last=f[f.length-1];
    if(e.shiftKey&&document.activeElement===first){last.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===last){first.focus();e.preventDefault()}}
  if(open&&e.key==='Escape'){open.hidden=true}
});
const lastFocus=new WeakMap();
function watchModal(m){new MutationObserver(()=>{if(!m.hidden){lastFocus.set(m,document.activeElement);setTimeout(()=>{const f=m.querySelector('select,input,button:not(.modal-close)')||m.querySelector('button');f?.focus()},40)}else{const p=lastFocus.get(m);if(p&&document.contains(p))p.focus()}}).observe(m,{attributes:true,attributeFilter:['hidden']});m.querySelector('.modal')?.setAttribute('aria-modal','true')}

/* ================= Inicio ================= */
function setup(){
  $('#themeToggle')?.addEventListener('click',Prefs.toggleTheme);$('#textBigger')?.addEventListener('click',Prefs.bigger);$('#textSmaller')?.addEventListener('click',Prefs.smaller);syncPrefButtons();
  document.addEventListener('click',e=>{const a=e.target.closest('#mMore [data-act]')?.dataset.act;if(a==='theme')Prefs.toggleTheme();else if(a==='textup')Prefs.text()==='2'?Prefs.setText('0'):Prefs.bigger()});
  $('#homeAlerts')?.addEventListener('click',onAlert);
  priceModal();$$('.modal-backdrop').forEach(watchModal);
  window.addEventListener('uci:view',e=>{if(e.detail?.view==='home')renderHome()});
  window.addEventListener('uci:saved',renderHomeSoon);
  renderHome();checkBanner();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
