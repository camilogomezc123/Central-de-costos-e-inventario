/* UCI Occidente 3D · Guía para usuarios no técnicos
 * - Pantalla de inicio con 4 accesos grandes
 * - Recorrido guiado paso a paso (primer ingreso y desde «?»)
 * - Ayudas ⓘ junto a las cifras y aviso «✓ Guardado»
 * - Consolidado descargable: Excel (.xlsx real, sin librerías) y PDF (impresión)
 * Todo funciona en el navegador; no envía datos a ningún servidor.
 */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const GUIDE_KEY='uci_guia_vista_v1';
const isMobile=()=>window.matchMedia('(max-width:760px)').matches;
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Math.round(Number(n)||0).toLocaleString('es-CO');
const num=n=>Number(n||0).toLocaleString('es-CO',{maximumFractionDigits:2});
const pct=n=>Math.round((Number(n)||0)*100)+'%';

/* ---------- Navegación ---------- */
function goView(v){if(isMobile()&&window.UciMobile){window.UciMobile.go(v==='tour'?'3d':v);return}window.UciApp?.switchView(v)}
function goCost(){
  if(isMobile()&&window.UciMobile){window.UciMobile.go('bed');return}
  window.UciApp?.switchView('tour');
  const p=$('.patient-panel');if(!p)return;
  setTimeout(()=>{p.scrollIntoView({behavior:'smooth',block:'start'});p.classList.remove('flash');void p.offsetWidth;p.classList.add('flash')},80);
}

/* ---------- Aviso «Guardado» ---------- */
let toastTimer=null,saveTimer=null;
function toast(msg,kind='ok'){
  let t=$('#uiToast');if(!t){t=document.createElement('div');t.id='uiToast';t.className='ui-toast';t.setAttribute('role','status');t.setAttribute('aria-live','polite');document.body.appendChild(t)}
  t.textContent=msg;t.dataset.kind=kind;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2200);
}
window.addEventListener('uci:saved',()=>{clearTimeout(saveTimer);saveTimer=setTimeout(()=>toast('✓ Guardado en este equipo'),700)});

/* ---------- Ayudas ⓘ ---------- */
function closeInfo(){$('#uiInfoPop')?.remove()}
document.addEventListener('click',e=>{
  const b=e.target.closest('.info-i');
  if(!b){if(!e.target.closest('#uiInfoPop'))closeInfo();return}
  e.preventDefault();e.stopPropagation();
  const open=$('#uiInfoPop');if(open&&open.dataset.for===b.dataset.info){closeInfo();return}
  closeInfo();
  const pop=document.createElement('div');pop.id='uiInfoPop';pop.className='ui-info-pop';pop.dataset.for=b.dataset.info;pop.setAttribute('role','tooltip');pop.textContent=b.dataset.info;document.body.appendChild(pop);
  const r=b.getBoundingClientRect(),w=Math.min(280,window.innerWidth-20);pop.style.width=w+'px';
  const left=Math.max(10,Math.min(window.innerWidth-w-10,r.left+r.width/2-w/2));
  const below=r.bottom+8+pop.offsetHeight<window.innerHeight;
  pop.style.left=left+'px';pop.style.top=(below?r.bottom+8:Math.max(8,r.top-8-pop.offsetHeight))+'px';
},true);
window.addEventListener('scroll',closeInfo,{passive:true});window.addEventListener('resize',closeInfo);

/* ---------- Recorrido guiado ---------- */
const STEPS=[
  {sel:['#unitList'],title:'1. Elige la UCI',text:'Aquí están las 8 unidades. Toca una para verla en 3D.'},
  {sel:['#viewportWrap'],title:'2. Toca una cama',text:'Cada cama muestra su paciente. Arrastra para girar la vista y toca una cama (o su etiqueta de color) para seleccionarla.'},
  {sel:['#mBedChip','.patient-panel'],title:'3. Mira el costo',text:'Aquí ves cuánto cuesta un día de esa cama y de dónde sale ese valor. Puedes cambiar el tipo de paciente.'},
  {sel:['#mNav [data-m=inventory]','.tab[data-view=inventory]'],title:'4. Inventario',text:'Existencias de bodega, pedidos a bodega y lo que se gasta en cada cama.'},
  {sel:['#mNav [data-m=more]','#consTop'],title:'5. Descargar consolidado',text:'Descarga un informe con todo en Excel o PDF cuando lo necesites.',mobileText:'En «Más» encuentras: Descargar consolidado, Precios de insumos, Cómo se calcula y la Ayuda.'},
  {sel:['#mNav [data-m=home]','#helpBtn'],title:'¡Listo!',text:'Si tienes dudas, toca «?» para ver la ayuda o repetir este recorrido.',mobileText:'Con «Inicio» vuelves siempre a la pantalla principal. La ayuda está en «Más».'}
];
let step=-1,guideEl=null;
function visible(el){if(!el)return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'}
function target(s){for(const q of s.sel){const el=$(q);if(visible(el))return el}return null}
function startGuide(){
  $('#helpModal')&&($('#helpModal').hidden=true);$('#consModal')&&($('#consModal').hidden=true);
  goView('tour');step=0;
  if(!guideEl){guideEl=document.createElement('div');guideEl.id='uiGuide';guideEl.className='ui-guide';guideEl.innerHTML='<div class="ui-guide-hole"></div><div class="ui-guide-card" role="dialog" aria-live="polite"><small class="ui-guide-count"></small><h3></h3><p></p><div class="ui-guide-actions"><button type="button" data-g="skip" class="ghost">Saltar</button><span></span><button type="button" data-g="back" class="ghost">Atrás</button><button type="button" data-g="next">Siguiente</button></div></div>';document.body.appendChild(guideEl);
    guideEl.addEventListener('click',e=>{const a=e.target.closest('[data-g]')?.dataset.g;if(a==='skip')endGuide();else if(a==='back'&&step>0){step--;showStep()}else if(a==='next'){if(step>=STEPS.length-1)endGuide();else{step++;showStep()}}});
    window.addEventListener('resize',()=>{if(step>=0)place()});window.addEventListener('keydown',e=>{if(step>=0&&e.key==='Escape')endGuide()})}
  guideEl.hidden=false;setTimeout(showStep,250);
}
function showStep(){
  const s=STEPS[step],el=target(s);
  if(!el){if(step<STEPS.length-1){step++;return showStep()}return endGuide()}
  el.scrollIntoView({block:'center',behavior:'instant' in window?'instant':'auto'});
  guideEl.querySelector('.ui-guide-count').textContent=`Paso ${step+1} de ${STEPS.length}`;
  guideEl.querySelector('h3').textContent=s.title;
  guideEl.querySelector('p').textContent=(isMobile()&&s.mobileText)||s.text;
  guideEl.querySelector('[data-g=back]').hidden=step===0;
  guideEl.querySelector('[data-g=next]').textContent=step===STEPS.length-1?'Terminar':'Siguiente';
  requestAnimationFrame(place);
}
function place(){
  const s=STEPS[step];if(!s)return;const el=target(s);if(!el)return;
  const r=el.getBoundingClientRect(),pad=6,vw=window.innerWidth,vh=window.innerHeight;
  const hole=guideEl.querySelector('.ui-guide-hole'),card=guideEl.querySelector('.ui-guide-card');
  const top=Math.max(4,r.top-pad),left=Math.max(4,r.left-pad),w=Math.min(vw-8,r.width+pad*2),h=Math.min(vh-8,r.height+pad*2);
  Object.assign(hole.style,{top:top+'px',left:left+'px',width:w+'px',height:h+'px'});
  const cw=Math.min(340,vw-24);card.style.width=cw+'px';const ch=card.offsetHeight;
  let ct=null;if(top+h+12+ch<vh-8)ct=top+h+12;else if(top-12-ch>8)ct=top-12-ch;
  if(ct===null){card.style.top='auto';card.style.bottom='calc(16px + env(safe-area-inset-bottom))'}else{card.style.bottom='auto';card.style.top=ct+'px'}card.style.left=Math.max(12,Math.min(vw-cw-12,r.left+r.width/2-cw/2))+'px';
}
function endGuide(){step=-1;if(guideEl)guideEl.hidden=true;try{localStorage.setItem(GUIDE_KEY,'1')}catch{}}
window.addEventListener('uci:view',e=>{if(e.detail?.view==='tour'){let seen=false;try{seen=!!localStorage.getItem(GUIDE_KEY)}catch{}if(!seen&&step<0)startGuide()}});

/* ---------- Consolidado: datos ---------- */
function gather(o){
  const A=window.UciApp,I=window.UciInventory;if(!A||!I)throw new Error('La aplicación todavía está cargando. Intenta de nuevo.');
  const today=I.today();
  const r=I.getReport({period:o.period,anchor:today,from:o.from,to:o.to,unit:o.unit});
  const P=A.profiles,units=o.unit==='all'?A.units:A.units.filter(u=>u.id===o.unit);
  const unitRows=units.map(u=>{const set=A.getSettings(u),occupied=Math.max(.1,u.beds*set.occ);const per=P.map(p=>({p,c:A.calculate(u,p,{estimate:true})}));
    const beds=A.getBedProfiles(u).map((pid,i)=>{const x=per.find(z=>z.p.id===pid)||per[0];return {n:i+1,p:x.p,c:x.c}});
    const avg=beds.reduce((a,b)=>a+b.c.total,0)/Math.max(1,beds.length);
    return {u,occ:set.occ,occupied,billed:set.billed,per,beds,avg,staff:per[0].c.labor+per[0].c.doctor,daily:avg*occupied}});
  const meta=(loc,x)=>loc==='central'?x.target:x.lastFullWeek?.[loc];
  const stocks=r.stocks.map(s=>{const m=meta(s.loc,s.sku);const st=s.balance===null?'Sin contar':(m!=null&&s.balance<m?'Por debajo de la meta':'Bien');return {loc:I.locName(s.loc),locId:s.loc,name:s.sku.name,pres:s.sku.presentation,qty:s.balance,meta:m??null,status:st,price:s.sku.price}});
  const byLoc={};for(const s of stocks){const k=s.loc;byLoc[k]=byLoc[k]||{loc:k,total:0,counted:0,missing:0,low:0};byLoc[k].total++;if(s.qty===null)byLoc[k].missing++;else{byLoc[k].counted++;if(s.status!=='Bien')byLoc[k].low++}}
  const consumption=r.moves.filter(m=>m.type==='consumo_paciente'||m.type==='consumo_sala');
  const value=m=>(m.unitPriceAtMovement==null||!Number(m.conversionAtMovement))?null:Number(m.qty)*Number(m.unitPriceAtMovement)/Number(m.conversionAtMovement);
  const consByUnit={};for(const m of consumption){const k=I.locName(m.from);consByUnit[k]=consByUnit[k]||{loc:k,lines:0,value:0,missing:0,beds:0,area:0};const g=consByUnit[k];g.lines++;if(m.type==='consumo_paciente')g.beds++;else g.area++;const v=value(m);if(v==null)g.missing++;else g.value+=v}
  const topItems={};for(const m of consumption){const v=value(m);if(v==null)continue;const it=I.getItem(m.itemId);const k=it?.name||m.itemId;topItems[k]=(topItems[k]||0)+v}
  const reqs=r.requests.map(q=>({date:q.localDate||q.time.slice(0,10),loc:I.locName(q.from),name:I.getItem(q.item)?.name||q.item,pres:I.getItem(q.item)?.presentation||'',qty:q.qty,status:q.status==='pendiente'?'Pendiente':q.status==='despachada'?'Despachado':q.status,actor:q.actor||'',dispatched:(q.dispatchedAt||'').slice(0,10)}));
  const moves=r.moves.map(m=>({date:I.recordDate(m),type:I.typeLabel(m.type),from:m.from?I.locName(m.from):'',to:m.to?I.locName(m.to):'',name:I.getItem(m.itemId)?.name||m.itemId,qty:m.qty,bed:m.bed||'',actor:m.actor||'',value:value(m)}));
  const groups=r.groups.map(g=>{const it=I.getItem(g.itemId);return {loc:I.locName(g.unit),name:it?.name||g.itemId,pres:it?.presentation||'',in:g.entradas,out:g.salidas,bed:g.consumoPaciente,area:g.consumoSala,value:g.valorConocido,missing:g.pendientes}});
  const noPrice=I.getCatalog().filter(x=>x.price==null).map(x=>({name:x.name,pres:x.presentation,kind:x.kind==='almacen'?'Inventario de bodega':x.kind==='clinico'?'Lista clínica (PDF)':x.kind==='ventilacion'?'Respirador':'Creado por usuario'}));
  const p=r.period,unitName=o.unit==='all'?'Todas las UCI y la bodega':I.locName(o.unit);
  const periodText=p.mode==='all'?'Todo el historial':`${fmtDate(p.from)} al ${fmtDate(p.to)}`;
  const compare=window.UciCharts?.compare?.(o.unit)||null;
  let cross=null;try{cross=I.crossReport?.({from:p.mode==='all'?'0001-01-01':p.from,to:p.to,unit:o.unit})||null}catch{}
  return {compare,cross,unitId:o.unit,today,generated:new Date(),p,periodText,unitName,unitRows,stocks,byLoc:Object.values(byLoc),consByUnit:Object.values(consByUnit),top:Object.entries(topItems).sort((a,b)=>b[1]-a[1]).slice(0,10),reqs,moves,groups,noPrice,costKnown:r.costKnown,missingCost:r.missingCost,consLines:consumption.length,P};
}
function fmtDate(iso){if(!iso)return '';const [y,m,d]=iso.split('-');return `${d}/${m}/${y}`}
function nowText(d){return d.toLocaleString('es-CO',{timeZone:'America/Bogota',dateStyle:'long',timeStyle:'short'})}

/* ---------- Excel (.xlsx) sin librerías ---------- */
const enc=new TextEncoder();
function crc32(b){let c=-1;for(let i=0;i<b.length;i++){c^=b[i];for(let k=0;k<8;k++)c=(c>>>1)^(c&1?0xedb88320:0)}return (c^-1)>>>0}
function zip(files){const parts=[],dir=[];let off=0;const d=new Date(),time=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),day=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
  const u16=n=>[n&255,(n>>>8)&255],u32=n=>[n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];
  for(const [name,content] of files){const nm=enc.encode(name),buf=enc.encode(content),crc=crc32(buf);
    const loc=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x800),...u16(0),...u16(time),...u16(day),...u32(crc),...u32(buf.length),...u32(buf.length),...u16(nm.length),...u16(0),...nm]);
    parts.push(loc,buf);dir.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x800),...u16(0),...u16(time),...u16(day),...u32(crc),...u32(buf.length),...u32(buf.length),...u16(nm.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off),...nm]));off+=loc.length+buf.length}
  const len=dir.reduce((a,x)=>a+x.length,0);
  return new Blob([...parts,...dir,new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(len),...u32(off),...u16(0)])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
const xesc=s=>String(s??'').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const colName=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
// Estilos: 0 normal · 1 encabezado · 2 dinero · 3 número · 4 título · 5 porcentaje · 6 nota · 7 negrita
const ST={h:1,money:2,num:3,title:4,pct:5,note:6,bold:7,input:8};
function cell(v,ref){
  let s=0;if(v&&typeof v==='object'&&!Array.isArray(v)){s=ST[v.s]??0;v=v.v}
  if(v===null||v===undefined||v==='')return s?`<c r="${ref}" s="${s}"/>`:'';
  if(typeof v==='number'&&Number.isFinite(v))return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
  return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`}
function sheetXML(sh){
  const rows=sh.rows.map((row,ri)=>`<row r="${ri+1}">${row.map((v,ci)=>cell(v,colName(ci)+(ri+1))).join('')}</row>`).join('');
  const cols=sh.widths?.length?`<cols>${sh.widths.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols>`:'';
  const h=sh.header;const pane=h?`<pane ySplit="${h}" topLeftCell="A${h+1}" activePane="bottomLeft" state="frozen"/>`:'';
  const last=Math.max(...sh.rows.map(r=>r.length),1);
  const filter=h&&sh.rows.length>h?`<autoFilter ref="A${h}:${colName(last-1)}${sh.rows.length}"/>`:'';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetViews><sheetView workbookViewId="0"${sh.index===0?' tabSelected="1"':''}>${pane}</sheetView></sheetViews>${cols}<sheetData>${rows}</sheetData>${filter}</worksheet>`}
function xlsx(sheets){
  sheets.forEach((s,i)=>{s.index=i;s.name=s.name.replace(/[\\/?*[\]:]/g,' ').slice(0,31)});
  const defs=sheets.map((s,i)=>{if(!s.header||s.rows.length<=s.header)return '';const last=Math.max(...s.rows.map(r=>r.length));return `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${xesc(s.name).replace(/'/g,"''")}'!$A$${s.header}:$${colName(last-1)}$${s.rows.length}</definedName>`}).join('');
  const files=[
    ['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>`],
    ['_rels/.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>`],
    ['docProps/core.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>Consolidado UCI Occidente</dc:title><dc:creator>UCI Occidente 3D</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/,'Z')}</dcterms:created></cp:coreProperties>`],
    ['docProps/app.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>UCI Occidente 3D</Application></Properties>`],
    ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${sheets.map((s,i)=>`<sheet name="${xesc(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets>${defs?`<definedNames>${defs}</definedNames>`:''}</workbook>`],
    ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml',`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0"/></numFmts><fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="15"/><color rgb="FF0B4F5C"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF5F6B73"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1F6F78"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF2CC"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="9"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="9" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="3" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((s,i)=>[`xl/worksheets/sheet${i+1}.xml`,sheetXML(s)])
  ];
  return zip(files);
}
const H=a=>a.map(v=>({v,s:'h'}));
const M=v=>v==null?'':{v:Math.round(v),s:'money'};
const N=v=>v==null?'':{v:+Number(v).toFixed(4),s:'num'};
const empty=(cols,msg='Sin registros en este período')=>[[{v:msg,s:'note'}]];
function buildSheets(D){
  const P=D.P,s=[];
  s.push({name:'Resumen',widths:[46,28,18,14],rows:[
    [{v:'Informe consolidado · UCI Occidente',s:'title'}],
    ['Generado',nowText(D.generated)],['Período',D.periodText],['Unidades',D.unitName],[],
    H(['Indicador','Valor']),
    ['Camas incluidas',D.unitRows.reduce((a,x)=>a+x.u.beds,0)],
    ['Costo estimado por día (todas las UCI incluidas)',M(D.unitRows.reduce((a,x)=>a+x.daily,0))],
    ['Costo promedio por paciente-día',M(D.unitRows.length?D.unitRows.reduce((a,x)=>a+x.avg*x.occupied,0)/Math.max(.1,D.unitRows.reduce((a,x)=>a+x.occupied,0)):0)],
    ['Consumos registrados en el período (líneas)',D.consLines],
    ['Valor de los consumos con precio',M(D.costKnown)],
    ['Consumos sin precio (líneas)',D.missingCost],
    ['Pedidos pendientes',D.reqs.filter(x=>x.status==='Pendiente').length],
    ['Pedidos despachados',D.reqs.filter(x=>x.status==='Despachado').length],
    ['Insumos sin precio en el catálogo',D.noPrice.length],[],
    ...(D.compare?[[{v:'Esta semana contra la anterior',s:'bold'}],H(['Indicador','Esta semana','Semana anterior','Cambio']),...D.compare.map(c=>[c.label,c.money?M(c.cur):c.cur,c.money?M(c.prev):c.prev,c.change]),[]]:[]),
    [{v:'Cómo leer este informe',s:'bold'}],
    [{v:'• Los costos son ESTIMADOS con los precios y supuestos actuales; solo suman lo que tiene precio (no incluyen medicamentos ni laboratorio salvo que se hayan agregado).',s:'note'}],
    [{v:'• Las existencias son las de HOY, no las del cierre del período.',s:'note'}],
    [{v:'• Los datos provienen de lo registrado en este equipo y navegador. No contiene datos de pacientes reales.',s:'note'}],
    [{v:'• Cifras referenciales para análisis gerencial; no son contabilidad auditada.',s:'note'}]
  ]});
  s.push({name:'Costo por UCI',header:1,widths:[18,8,11,12,20,22,22,22],rows:[H(['UCI','Camas','Ocupación','Camas ocupadas','Personal por paciente/día','Costo promedio por paciente/día','Costo estimado por día de la UCI','Facturado de referencia por día']),
    ...D.unitRows.map(x=>[x.u.name,x.u.beds,{v:x.occ,s:'pct'},N(x.occupied),M(x.staff),M(x.avg),M(x.daily),M(x.billed)])]});
  const tp=[H(['UCI','Tipo de paciente','Personal (enfermería y terapia)','Médico intensivista','Insumos con precio','Insumos del respirador','Medicamentos, laboratorio y otros','Total por día','Insumos sin precio'])];
  for(const x of D.unitRows)for(const {p,c} of x.per)tp.push([x.u.name,p.name,M(c.labor),M(c.doctor),M(c.supply),M(c.vmExtra),M(c.med+c.lab+c.other),M(c.total),c.pendingCount+c.vmPending]);
  s.push({name:'Costo por tipo de paciente',header:1,widths:[18,34,18,16,16,16,20,16,12],rows:tp});
  const bd=[H(['UCI','Cama','Tipo de paciente','Costo estimado por día'])];for(const x of D.unitRows)for(const b of x.beds)bd.push([x.u.name,b.n,b.p.name,M(b.c.total)]);
  s.push({name:'Costo por cama',header:1,widths:[18,8,34,20],rows:bd});
  s.push({name:'Existencias hoy',header:1,widths:[22,48,22,14,12,20,16],rows:[H(['Ubicación','Insumo','Presentación','Cantidad actual','Meta','Estado','Precio por unidad']),...D.stocks.map(x=>[x.loc,x.name,x.pres,x.qty===null?'Sin contar':N(x.qty),N(x.meta),x.status,M(x.price)])]});
  s.push({name:'Pedidos',header:1,widths:[12,18,46,20,10,12,20,14],rows:[H(['Fecha','UCI','Insumo','Presentación','Cantidad','Estado','Responsable','Despachado el']),...(D.reqs.length?D.reqs.map(x=>[x.date,x.loc,x.name,x.pres,N(x.qty),x.status,x.actor,x.dispatched]):empty())]});
  s.push({name:'Consumos por UCI',header:1,widths:[20,46,20,11,11,14,14,16,12],rows:[H(['Ubicación','Insumo','Presentación','Entradas','Salidas','Consumo de camas','Consumo del área','Valor con precio','Líneas sin precio']),...(D.groups.length?D.groups.map(x=>[x.loc,x.name,x.pres,N(x.in),N(x.out),N(x.bed),N(x.area),M(x.value),x.missing]):empty())]});
  if(D.cross&&window.UciInventory?.crossSheet)s.push(window.UciInventory.crossSheet(D.cross));
  s.push({name:'Entradas y salidas',header:1,widths:[12,20,20,20,46,10,14,20,16],rows:[H(['Fecha','Tipo','Origen','Destino','Insumo','Cantidad','Cama','Responsable','Valor con precio']),...(D.moves.length?D.moves.map(x=>[x.date,x.type,x.from,x.to,x.name,N(x.qty),x.bed,x.actor,M(x.value)]):empty())]});
  s.push({name:'Insumos sin precio',header:1,widths:[52,24,24],rows:[H(['Insumo','Presentación','Origen']),...(D.noPrice.length?D.noPrice.map(x=>[x.name,x.pres,x.kind]):empty(0,'Todos los insumos tienen precio'))]});
  return s;
}
function fileBase(D){const u=D.unitName==='Todas las UCI y la bodega'?'Todas':D.unitName;return `Consolidado_UCI_${u}_${D.p.mode==='all'?'historial':D.p.from+'_a_'+D.p.to}`.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9_-]+/g,'_')}
function saveBlob(name,blob){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
function downloadExcel(o){const D=gather(o);saveBlob(fileBase(D)+'.xlsx',xlsx(buildSheets(D)));toast('✓ Excel descargado')}

/* ---------- PDF (impresión) ---------- */
function table(head,rows,cls=''){const isN=c=>/^[$\d\-]/.test(String(c)),numCol=i=>i>0&&rows.length&&isN(rows[0][i]);return `<table class="${cls}"><thead><tr>${head.map((h,i)=>`<th${numCol(i)?' class="n"':''}>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.map(r=>`<tr>${r.map((c,i)=>`<td${i&&isN(c)?' class="n"':''}>${esc(c)}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${head.length}" class="muted">Sin registros en este período</td></tr>`}</tbody></table>`}
function printPDF(o){
  const D=gather(o),P=D.P;let area=$('#printArea');if(!area){area=document.createElement('div');area.id='printArea';document.body.appendChild(area)}
  const totalDaily=D.unitRows.reduce((a,x)=>a+x.daily,0),beds=D.unitRows.reduce((a,x)=>a+x.u.beds,0);
  const kpi=(l,v)=>`<div class="k"><small>${esc(l)}</small><b>${esc(v)}</b></div>`;
  area.innerHTML=`<header><div><h1>Informe consolidado · UCI Occidente</h1><p>${esc(D.unitName)} · Período: ${esc(D.periodText)}</p></div><p class="gen">Generado: ${esc(nowText(D.generated))}</p></header>
  <section class="kpis">${kpi('Camas incluidas',beds)}${kpi('Costo estimado por día',money(totalDaily))}${kpi('Consumos registrados',D.consLines+' líneas')}${kpi('Valor de consumos con precio',money(D.costKnown))}${kpi('Pedidos pendientes',D.reqs.filter(x=>x.status==='Pendiente').length)}${kpi('Insumos sin precio',D.noPrice.length)}</section>
  ${D.compare?`<h2>Esta semana contra la anterior</h2>${table(['Indicador','Esta semana','Semana anterior','Cambio'],D.compare.map(c=>[c.label,c.money?money(c.cur):c.cur,c.money?money(c.prev):c.prev,c.change]))}`:''}
  ${window.UciCharts?.printBlock?.(D)||''}
  <h2>1. Costo estimado por UCI</h2>${table(['UCI','Camas','Ocupación','Personal por paciente/día','Promedio por paciente/día','Costo por día de la UCI','Facturado ref./día'],D.unitRows.map(x=>[x.u.name,x.u.beds,pct(x.occ),money(x.staff),money(x.avg),money(x.daily),money(x.billed)]))}
  <h2>2. Costo por día según el tipo de paciente</h2>${table(['UCI',...P.map(p=>p.name)],D.unitRows.map(x=>[x.u.name,...x.per.map(z=>money(z.c.total))]),'small')}
  <h2>3. Inventario hoy por ubicación</h2>${table(['Ubicación','Insumos','Contados','Sin contar','Por debajo de la meta'],D.byLoc.map(x=>[x.loc,x.total,x.counted,x.missing,x.low]))}
  <h2>4. Consumos registrados en el período</h2>${table(['Ubicación','Líneas','De camas','Del área','Valor con precio','Sin precio'],D.consByUnit.map(x=>[x.loc,x.lines,x.beds,x.area,money(x.value),x.missing]))}
  ${D.top.length?`<h3>Insumos con mayor valor consumido</h3>${table(['Insumo','Valor'],D.top.map(([k,v])=>[k,money(v)]),'small')}`:''}
  ${D.cross&&D.cross.rows.length?`<h3>Consumo de las UCI contra la bodega central</h3><p class="muted">${D.cross.counts.low} insumos alcanzan menos de 7 días y ${D.cross.counts.missing} no están contados en bodega (consumo de ${D.cross.days} días). Se listan los ${Math.min(15,D.cross.rows.length)} más urgentes; el detalle está en la hoja «Consumo vs bodega» del Excel.</p>${table(['Insumo','Consumido','Promedio por día','Hay en bodega central','Días que alcanza'],D.cross.rows.slice(0,15).map(r=>[r.name,num(r.total),num(Math.round(r.avg*100)/100),r.central===null?'Sin contar':num(r.central),r.status==='missing'?'Sin contar':r.status==='none'?'—':r.daysLeft>365?'Más de 1 año':(r.status==='low'?'▼ ':'')+num(Math.round(r.daysLeft*10)/10)+' días']),'small')}`:''}
  <h2>5. Pedidos a bodega en el período</h2>${table(['UCI','Pendientes','Despachados'],Object.values(D.reqs.reduce((a,x)=>{a[x.loc]=a[x.loc]||[x.loc,0,0];a[x.loc][x.status==='Pendiente'?1:2]++;return a},{})))}
  <footer><b>Cómo leer este informe.</b> Los costos son estimados con los precios y supuestos actuales y solo suman lo que tiene precio (${D.noPrice.length} insumos aún no lo tienen). Las existencias son las de hoy, no las del cierre del período. Los datos provienen de lo registrado en este equipo; no contiene información de pacientes reales. Cifras referenciales para análisis gerencial, no contabilidad auditada. El detalle completo está en la versión Excel.</footer>`;
  document.body.classList.add('printing');
  const done=()=>{document.body.classList.remove('printing');window.removeEventListener('afterprint',done)};
  window.addEventListener('afterprint',done);
  setTimeout(()=>{try{window.print()}finally{setTimeout(()=>{if(!matchMedia('print').matches)done()},1500)}},80);
}

/* ---------- Ventana del consolidado ---------- */
function openConsolidado(pre={}){
  const m=$('#consModal');if(!m)return;
  const sel=$('#consUnit');if(!sel.options.length){sel.innerHTML=`<option value="all">Todas las UCI y la bodega</option>`+(window.UciApp?.units||[]).map(u=>`<option value="${esc(u.id)}">UCI ${esc(u.name)}</option>`).join('')}
  if(pre.unit&&[...sel.options].some(o=>o.value===pre.unit))sel.value=pre.unit;
  const t=window.UciInventory?.today?.()||new Date().toISOString().slice(0,10);
  if(!$('#consFrom').value)$('#consFrom').value=t;if(!$('#consTo').value)$('#consTo').value=t;
  syncPeriod();m.hidden=false;setTimeout(()=>sel.focus(),50);
}
function syncPeriod(){const v=$('input[name=consPeriod]:checked')?.value;$('#consDates').hidden=v!=='custom'}
function options(){const period=$('input[name=consPeriod]:checked')?.value||'week';return {unit:$('#consUnit').value,period,from:$('#consFrom').value,to:$('#consTo').value}}
function run(kind){const o=options();if(o.period==='custom'&&(!o.from||!o.to||o.from>o.to)){$('#consError').textContent='Revisa las fechas: la fecha inicial debe ser anterior o igual a la final.';return}
  $('#consError').textContent='';try{if(kind==='xlsx')downloadExcel(o);else{$('#consModal').hidden=true;printPDF(o)}}catch(e){console.error(e);$('#consError').textContent='No se pudo generar el informe: '+e.message}}

function setup(){
  // Inicio
  $$('[data-home]').forEach(b=>b.addEventListener('click',()=>{const a=b.dataset.home;if(a==='cost')goCost();else if(a==='download')openConsolidado();else goView(a)}));
  $('#homeGuide')?.addEventListener('click',startGuide);
  $('#startGuide')?.addEventListener('click',startGuide);
  // Consolidado
  $$('[data-cons]').forEach(b=>b.addEventListener('click',()=>openConsolidado()));
  $$('input[name=consPeriod]').forEach(r=>r.addEventListener('change',syncPeriod));
  $('#consXlsx')?.addEventListener('click',()=>run('xlsx'));
  $('#consPdf')?.addEventListener('click',()=>run('pdf'));
  const m=$('#consModal');m?.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-close]'))m.hidden=true});
  window.addEventListener('keydown',e=>{if(e.key==='Escape'&&m&&!m.hidden)m.hidden=true});
}
window.UciUI={toast,startGuide,openConsolidado,goCost,buildXlsx:xlsx,saveBlob,_gather:gather,_xlsx:o=>xlsx(buildSheets(gather(o)))};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
