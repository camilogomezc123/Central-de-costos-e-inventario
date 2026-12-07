// Escenarios inventados para probar el flujo; no representan costos ni dotación institucional.
const unidades = [
 ['UCI A',12,1,90000000], ['UCI B',8,1,72000000], ['UCI C',10,1,82000000],
 ['UCI quirúrgica',9,1,78000000], ['UCI General',14,1,103000000],
 ['UCI polivalente',16,2,130000000], ['UCI respiratoria',5,1,52000000],
 ['Cuidado intermedio',7,0,47000000]
];
const items = [
 ['Guantes de examen (par)',8,8,6,4,2,1000],
 ['Apósito (unidad)',1,1,1,0.5,0,4000],
 ['Material de higiene (unidad)',3,3,2,2,1,1600],
 ['Consumible de monitorización (unidad)',1,1,1,1,0.5,null],
 ['Bolsa colectora (unidad)',1,1,0.5,0,0,null],
 ['Consumible de vía aérea (unidad)',1,1,0,0,0,12000]
];

const $ = id => document.getElementById(id);
const fmt = (value, digits = 0) => Number(value).toLocaleString('es-CO', { maximumFractionDigits: digits });
const cop = value => '$ ' + fmt(value);
const profiles = ['VM por tubo', 'VM por traqueostomía', 'Vasopresor', 'Estable', 'Criterio de piso'];

for(const pane of document.querySelectorAll('[data-tab]')){let b=document.createElement('button');b.textContent=pane.dataset.tab;nav.append(b);b.setAttribute('aria-current',!pane.hidden);b.onclick=()=>{for(const p of document.querySelectorAll('[data-tab]'))p.hidden=p!==pane;document.body.classList.toggle("tower-mode",pane.dataset.tab==="Torre UCI");for(const n of nav.children)n.setAttribute('aria-current',n===b);if(typeof journeyReady!=='undefined'&&journeyReady&&pane.dataset.tab==='Trayectoria individual'){if(episodeIndex!==selectedCase)changeEpisode(selectedCase);else refreshEp()}}}
function ir(nombre){[...nav.children].find(b=>b.textContent===nombre)?.click()}
function numberField(parent,label,value,min,step='any'){let l=document.createElement('label'),i=document.createElement('input');l.textContent=label;i.type='number';i.min=min;i.step=step;i.value=value;l.append(i);parent.append(l);return i}
unidades.forEach((u,i)=>unidad.add(new Option(u[0],i)));unidad.value=4;
let dias=profiles.map((p,i)=>numberField(perfiles,p+' · días',[2,0,0,2,1][i],0));
let precios=items.map(x=>numberField(catalogo,x[0],x[6]??'',0));
let sup=['Camas operativas','Ingresos por día','Estancia media (días)','Ingreso por día ocupado (COP)','Costo variable por día (COP)','Costo fijo anual (COP)'].map((k,i)=>numberField(budgetfields,k,[68,11,5.2,2200000,650000,24000000000][i],i<3?0.01:0));
let alt=profiles.map((p,i)=>numberField(alternativa,'B · '+p+' (días)',[2,0,0,2,0][i],0));
let puestos=numberField(cobertura,'Puestos médicos simultáneos 24/7',unidades.reduce((a,u)=>a+u[2],0),0,'1');
let parCostos=[NaN,NaN];let q=null;
function read(i){return i.value!==''&&i.validity.valid?i.valueAsNumber:NaN}
function calc(){const u=unidades[+unidad.value],base=(u[3]/30+u[2]*24*read(hora))/(u[1]*read(oc)/100);let rates=profiles.map((_,j)=>items.reduce((a,x,k)=>a+x[j+1]*(precios[k].value===''?0:read(precios[k])),base));let val=dias.reduce((a,d,i)=>a+read(d)*rates[i],0);cost.textContent=Number.isFinite(val)?'Costo parcial del episodio: '+cop(val)+' COP · '+fmt(dias.reduce((a,i)=>a+read(i),0),2)+' días. Precios informados: '+precios.filter(i=>i.value!=='').length+' de '+items.length+'.':'Revise los valores del escenario.';let vb=alt.reduce((a,d,i)=>a+read(d)*rates[i],0), delta=dias.reduce((a,d,i)=>a+read(d)-read(alt[i]),0), num=read(vol);
parCostos=[val,vb];comparacion.textContent=[val,vb,delta,num].every(Number.isFinite)?u[0]+' · A: '+cop(val)+' · B: '+cop(vb)+' COP por episodio. Diferencia A − B: '+cop(val-vb)+' COP.\nDías-cama de diferencia por episodio: '+fmt(delta,2)+' · En '+fmt(num)+' episodios/mes: '+fmt(delta*num,2)+' días-cama y '+cop((val-vb)*num)+' COP de costo parcial asignado.':'Revise las cantidades de ambos recorridos.';
let hs=24*read(puestos),nom=hs*read(hora);nomina.textContent=Number.isFinite(nom)?fmt(hs)+' horas médicas/día × '+cop(read(hora))+' COP/hora = '+cop(nom)+' COP/día. Mes de 30 días: '+cop(nom*30)+' · Año de 365 días: '+cop(nom*365)+'.':'Revise puestos y tarifa.';
if(q){let r=rates[+$('perfilP').value];$('valorP').textContent=Number.isFinite(r)?q.map((n,i)=>'P'+[10,50,90][i]+' · '+fmt(n,1)+' días · '+cop(n*r)).join('   |   '):'Revise los supuestos del costeo.'}
let [beds,adm,los,rev,cv,fix]=sup.map(read),used=Math.min(adm*los,beds)*365,ing=used*rev,res=ing-used*cv-fix,eq=rev>cv?fix/365/(rev-cv)/los:null;
budget.textContent=[beds,adm,los,rev,cv,fix].every(Number.isFinite)?'Ocupación requerida: '+fmt(adm*los/beds*100,1)+' % · Días ocupados factibles/año: '+fmt(used)+' · Giro/cama/mes: '+fmt(used/los/12/beds,2)+'\nIngreso: '+cop(ing)+' · Resultado anual: '+cop(res)+' · Margen: '+(ing?fmt(res/ing*100,1)+' %':'sin ingreso')+'\nEquilibrio: '+(eq===null?'sin contribución positiva':fmt(eq,2)+' ingresos/día'+(eq*los>beds?' (excede capacidad)':''))+(adm*los>beds?' · La demanda supera las camas disponibles.':''):'Revise los valores del escenario.'}
document.addEventListener('input',calc);calc();
function proyectarCambio(){const volumen=read(vol), ingresos=read(sup[1])*30,entrada=read(sup[2]),actual=sup[2].dataset.ultimo===String(entrada)?Number(sup[2].dataset.base):entrada, diferencia=dias.reduce((a,d,i)=>a+read(d)-read(alt[i]),0), nueva=actual-diferencia*volumen/ingresos;const msg=$("avisoMes");if(!Number.isFinite(nueva)||!Number.isFinite(volumen)||ingresos<=0||volumen>ingresos||nueva<=0){msg.textContent="Revise el volumen aplicable y la estancia. Los episodios aplicables deben caber en los ingresos del mes.";return}if(sup[2].dataset.ultimo===String(entrada)&&sup[2].dataset.esc===JSON.stringify([diferencia,volumen,ingresos])){msg.textContent="Este cambio ya está aplicado al presupuesto.";return}sup[2].dataset.base=String(actual);sup[2].value=Number(nueva.toFixed(5));sup[2].dataset.ultimo=sup[2].value;sup[2].dataset.esc=JSON.stringify([diferencia,volumen,ingresos]);$("procedencia").textContent="Escenario del comparador: estancia media previa "+fmt(actual,3)+" días; cambio de "+fmt(diferencia*volumen,2)+" días-cama en "+fmt(ingresos,2)+" ingresos durante 30 días. Nueva media: "+fmt(nueva,3)+" días.";msg.textContent="Escenario trasladado al presupuesto.";ir("Presupuesto");calc()}
function cargarPred(o,ej=false){q=null;cuantiles.replaceChildren();if(o.estado!=='ok')throw Error('El motor no emitió un resultado válido. '+(Array.isArray(o.faltan)?o.faltan.join(', '):''));towerForecast(o,ej);let a=o.uci_ia?.dias_uci,p=o.proyecto?.uci_prolongada?.prob,occ=o.proyecto?.ocupacion;let lines=[ej?'EJEMPLO FICTICIO':'Resultado importado del motor local'];if(typeof p==='number'&&p>=0&&p<=1)lines.push('Probabilidad de UCI >7 días, modelo del proyecto: '+fmt(100*p,1)+' %.');if(occ)for(let h of ['1d','3d','7d'])if(typeof occ[h]?.uci==='number')lines.push('Probabilidad de ocupar UCI a '+h+': '+fmt(100*occ[h].uci,1)+' %.');if(Array.isArray(a)&&a.length===3&&a.every((n,i)=>Number.isFinite(n)&&n>=0&&(!i||n>=a[i-1]))){q=a;let l=document.createElement('label');l.textContent='Perfil para valorar la estancia pronosticada';let s=document.createElement('select');s.id='perfilP';profiles.forEach((n,i)=>s.add(new Option(n,i)));s.value=3;l.append(s);let o=document.createElement('output');o.id='valorP';cuantiles.append(l,o);calc()}else lines.push('Sin percentiles de estancia utilizables para el costeo.');pred.textContent=lines.join('\n')}
jsonfile.onchange=async()=>{try{cargarPred(JSON.parse(await jsonfile.files[0].text()))}catch(e){q=null;cuantiles.replaceChildren();importedForecast=null;renderTower();pred.textContent='Archivo sin resultado utilizable. '+e.message}};
const header='periodo,programa,casos,n_uci,dias_uci,n_costo,costo_cop,costo_completo,dias_completos';
function importar(raw,ej=false){let lines=raw.trim().replace(/^\uFEFF/,'').split(/\r?\n/),sep=lines[0].includes(';')?';':',',split=l=>l.split(sep).map(s=>s.trim().replace(/^"(.*)"$/,'$1')),seen=new Set(),body=document.createDocumentFragment();if(split(lines.shift()).join(',')!==header||!lines.length)throw Error('Verifique los encabezados y las filas de la consulta.');for(let line of lines){let [m,p,...v]=split(line);if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(m)||!['Sepsis','ACV','TEP','Infarto','ICU Liberation'].includes(p)||v.length!==7||seen.has(m+p))throw Error('Periodo, programa o clave duplicada no válidos.');seen.add(m+p);let nums=v.map(x=>x===''||x==='NULL'?null:Number(x));let [n,nu,du,nc,c,cc,dc]=nums;if(nums.some(x=>x!==null&&(!Number.isFinite(x)||x<0))||![n,nu,nc].every(Number.isInteger)||n<1||nu>n||nc>n||(nu===0)!==(du===null)||(nc===0)!==(c===null)||(dc===null)!==(cc===null)||(dc!==null&&(dc<=0||cc>c||!nc))||(p!=='Sepsis'&&nc)||(p==='ACV'&&nu))throw Error('Denominadores o costos inconsistentes.');let tr=document.createElement('tr');for(let s of [m,p,n,nu?fmt(du/nu,2):'—',nu+'/'+n,nc?cop(c/nc):'—',nc+'/'+n,dc?cop(cc/dc):'—']){let td=document.createElement('td');td.textContent=s;tr.append(td)}let action=document.createElement("td");if(nu&&du>0){let b=document.createElement("button");b.textContent="Simular esta estancia";b.onclick=()=>{delete sup[2].dataset.ultimo;sup[2].value=Number((du/nu).toFixed(4));ir("Presupuesto");$("procedencia").textContent=(ej?"Ejemplo ficticio":"Extracto ÁGORA")+" · "+p+" · "+m+" · sensibilidad con estancia media de la cohorte. Los demás supuestos continúan editables.";calc()};action.append(b)}tr.append(action);body.append(tr)}datos.replaceChildren(body);$('status').textContent=(ej?'EJEMPLO FICTICIO':'Extracto importado')+' · '+lines.length+' filas por mes y programa.'}
csv.onchange=async()=>{try{importar(await csv.files[0].text())}catch(e){datos.replaceChildren();$('status').textContent='Archivo rechazado. '+e.message}};
function demo(){importar(header+'\n2026-10,Sepsis,10,9,45,8,48000000,36000000,48\n2026-10,ICU Liberation,12,12,72,0,,,\n2026-10,ACV,7,0,,0,,,',true)}
function descargar(){let u=URL.createObjectURL(new Blob([header+'\n'],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=u;a.download='plantilla_resumen_mensual.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
window.addEventListener('message',e=>{const f=document.querySelector('iframe');if(e.source!==f.contentWindow||e.data?.tipo!=='costear-estancia')return;const {duracion,perfil}=e.data;if(!Number.isFinite(duracion)||duracion<0||duracion>999||!Number.isInteger(perfil)||perfil<0||perfil>=profiles.length)return;dias.forEach((d,i)=>d.value=i===perfil?duracion:0);origenCaso.textContent='Ronda simulada · '+fmt(duracion,2)+' días asignados inicialmente al perfil '+profiles[perfil]+'. Distribuya los días entre perfiles según la evolución y seleccione la unidad correspondiente.';ir('Predicción y costo');calc()})
const riskMap={
'CI-09':['Deterioro clínico','NEWS2 y respuesta rápida','Deterioro confirmado con traslado urgente o reingreso, según definición previa.'],
'CI-16':['Tromboembolismo venoso','Tromboprofilaxis indicada y reevaluada','TVP o TEP confirmado durante el seguimiento.'],
'P-03':['Hemorragia digestiva','Gastroprotección según indicación institucional','Hemorragia digestiva clínicamente significativa.'],
'CI-15':['Sangrado','Vigilancia según anticoagulación o posoperatorio cardiovascular','Sangrado mayor según definición acordada. Evite contar dos veces un sangrado digestivo.'],
'P-05':['Dependencia funcional','Barthel, movilidad e ICU Liberation','Nueva dependencia frente al estado basal. Documentar el denominador evaluable entre supervivientes.']};
const armFields=[['n','Pacientes al inicio'],['eval','Pacientes evaluables para el evento'],['ev','Pacientes con el evento'],['cost','Costo por paciente inicial (COP)'],['yll','Suma de años estándar restantes por muertes atribuibles'],['years','Años-persona con la secuela'],['weight','Peso publicado de la secuela (0–1)']];
for(const [k,v] of Object.entries(riskMap))riesgoValor.add(new Option(v[0],k));
for(const a of ['A','B']){const box=document.createElement('article');box.innerHTML='<h3>'+a+' · '+(a==='A'?'Atención habitual':'Intervención')+'</h3>';for(const [k,l] of armFields){let f=numberField(box,l,'',0,['n','eval','ev'].includes(k)?'1':'any');f.id=k+a;if(k==='weight')f.max=1}let l=document.createElement('label');l.textContent='Seguimiento longitudinal';let t=document.createElement('textarea');t.id='serie'+a;t.rows=5;t.placeholder='día,supervivencia,utilidad';l.append(t);box.append(l);brazosValor.append(box)}
function limpiarV(){limpiarFuentes();for(const f of brazosValor.querySelectorAll('input,textarea'))f.value='';modoValor.textContent='Pendiente de datos comparables.';alcanceCostos.textContent='Costos por paciente inicial en COP. Documente el alcance y el horizonte.';origenRiesgo.textContent='';mostrarV()}
function qal(a){let rows=$('serie'+a).value.trim().split(/\n/).map(l=>l.split(',').map(x=>x.trim()===''?NaN:Number(x))),h=+hVal.value,r=read(descVal)/100;if(!Number.isFinite(r)||rows.length<2||rows[0][0]!==0||rows.at(-1)[0]!==h||rows.some(([d,s,u],i)=>rows[i].length!==3||![d,s,u].every(Number.isFinite)||d<0||s<0||s>1||u>1||(i&&(d<=rows[i-1][0]||s>rows[i-1][1]))))return NaN;let area=0;for(let i=1;i<rows.length;i++){let [d,s,u]=rows[i],[t,v,w]=rows[i-1];area+=(d-t)/365*(s*u/(1+r)**(d/365)+v*w/(1+r)**(t/365))/2}return area}
function mostrarV(){const k=riesgoValor.value,v=riskMap[k];mapaValor.textContent=v[1]+' → '+v[2];let metrics=['A','B'].map(a=>{const [n,ne,e,c,y,t,w]=armFields.map(([k])=>read($(k+a)));return {rate:n>0&&ne>0&&ne<=n&&e<=ne?100*e/ne:NaN,c,q:qal(a),d:n>0&&Number.isFinite(w)?(y+t*w)/n:NaN}}),[a,b]=metrics,dc=b.c-a.c,dq=b.q-a.q,dd=a.d-b.d,show=(x,p=4)=>Number.isFinite(x)?fmt(x,p):'pendiente';let lines=['Evento entre evaluables · A: '+show(a.rate,2)+' % · B: '+show(b.rate,2)+' %','QALY por paciente inicial · A: '+show(a.q)+' · B: '+show(b.q)+' · Ganancia B − A: '+show(dq),'DALY por paciente inicial · A: '+show(a.d)+' · B: '+show(b.d)+' · DALY evitados: '+show(dd),'Costo incremental B − A: '+(Number.isFinite(dc)?cop(dc)+' COP':'pendiente')];for(const [ef,unidad] of [[dq,'QALY ganado'],[dd,'DALY evitado']])if(Number.isFinite(dc)&&Number.isFinite(ef)){lines.push(ef>1e-9?(dc<0?'Menor costo y mejor resultado por '+unidad+'.':cop(dc/ef)+' COP por '+unidad):'Sin ganancia positiva en '+unidad+' para expresar costo por unidad ganada.')}resultadoValor.textContent=lines.join('\n')}
riesgoValor.onchange=limpiarV;limpiarValor.onclick=limpiarV;hVal.onchange=()=>{descVal.value=hVal.value==='1825'?5:0;mostrarV()};document.addEventListener('input',mostrarV);
ejValor.onclick=()=>{riesgoValor.value='P-05';limpiarV();hVal.value=365;descVal.value=0;for(const [i,a] of ['A','B'].entries()){let fields=i?[100,80,16,6200000,160,8,.2]:[100,80,24,6000000,160,12,.2];armFields.forEach(([k],j)=>$(k+a).value=fields[j]);$('serie'+a).value=i?'0,1,0.4\n90,0.9,0.68\n365,0.8,0.78':'0,1,0.4\n90,0.9,0.6\n365,0.8,0.7'}modoValor.textContent='Ejemplo ficticio editable · misma cohorte inicial, seguimiento a un año. Utilidades, costos y pesos ilustrativos.';mostrarV()};
tomarCostos.onclick=()=>{if(parCostos.every(Number.isFinite)){['A','B'].forEach((a,i)=>$('cost'+a).value=parCostos[i]);alcanceCostos.textContent='Costos parciales de la estancia UCI del comparador. Agregue el programa y el seguimiento para una evaluación del recorrido completo.';mostrarV()}};
window.addEventListener('message',e=>{if(e.source!==document.querySelector('iframe').contentWindow||e.data?.tipo!=='valor-riesgo'||!Object.hasOwn(riskMap,e.data.id))return;riesgoValor.value=e.data.id;limpiarV();origenRiesgo.textContent='Riesgo seleccionado en la ronda simulada · '+riskMap[e.data.id][0];ir('Riesgos, QALY y DALY')});mostrarV();
const registros={A:{},B:{}};
function filas(id){return $(id).value.trim().split(/\r?\n/).map(row=>row.split(',').map(x=>x.trim()))}
function numero(x){return x===''?NaN:Number(x)}
function requisito(ok,msg){if(!ok)throw Error(msg)}
function preparar(tipo){
 const g=grupoDato.value,n=read($('n'+g)),refs=registros[g];try{
 if(tipo==='eq'){
 requisito(n>0&&fuenteEQ.value.trim(),'Indique el tamaño inicial del grupo y la referencia de la tarifa.');
 const tarifas=new Map(),visitas=new Map();
 for(const [i,f] of filas('tarifaEQ').entries()){const [p,u]=f;requisito(f.length===2&&/^[1-5]{5}$/.test(p)&&Number.isFinite(numero(u))&&numero(u)<=1&&!tarifas.has(p),'Revise la fila '+(i+1)+' de la tarifa.');tarifas.set(p,numero(u))}
 for(const f of filas('visitaEQ')){const [d,v,p,c]=f,[dia,vivos,casos]=[d,v,c].map(numero);requisito(f.length===4&&[dia,vivos,casos].every(Number.isInteger)&&dia>=0&&dia<=+hVal.value&&vivos>=0&&vivos<=n&&casos>=0&&(vivos?tarifas.has(p)&&casos>0:p===''&&casos===0),'Revise día, supervivientes, perfil y respuestas de cada visita.');let t=visitas.get(dia)||{vivos,total:0,suma:0,perfiles:new Set()};requisito(t.vivos===vivos&&!t.perfiles.has(p),'Perfiles duplicados o supervivientes inconsistentes en la visita.');t.perfiles.add(p);t.total+=casos;t.suma+=casos*(tarifas.get(p)||0);requisito(t.total<=vivos,'Las respuestas superan el número de vivos.');visitas.set(dia,t)}
 let orden=[...visitas].sort((a,b)=>a[0]-b[0]);requisito(orden[0][0]===0&&orden[0][1].vivos===n&&orden.at(-1)[0]===+hVal.value&&orden.every((v,i)=>!i||v[1].vivos<=orden[i-1][1].vivos),'Incluya día cero con la cohorte inicial, el último día y una serie de supervivencia coherente.');
 $('serie'+g).value=orden.map(([d,t])=>[d,t.vivos/n,t.total?t.suma/t.total:0].join(',')).join('\n');refs.eq='Tarifa '+fuenteEQ.value.trim()+' · respuestas/vivos '+orden.map(([d,t])=>'día '+d+' '+t.total+'/'+t.vivos).join(', ');
 }else if(tipo==='daly'){requisito(refVida.value.trim()&&refSec.value.trim()&&n>0,'Documente cohorte, tabla de vida, secuela y fuente del peso.');let muertes=0,yll=0;for(const f of filas('defs')){let [edad,m,vida]=f.map(numero);requisito(f.length===3&&[edad,m,vida].every(x=>Number.isFinite(x)&&x>=0)&&Number.isInteger(m),'Revise las filas de mortalidad.');muertes+=m;yll+=m*vida}let dias=read(tiempoSec),peso=read(pesoSec);requisito(muertes<=n&&Number.isFinite(dias)&&dias<=n*Number(hVal.value)&&Number.isFinite(peso),'Revise muertes, días-persona y peso.');$('yll'+g).value=yll;$('years'+g).value=dias/365;$('weight'+g).value=peso;refs.daly=refVida.value.trim()+' · '+refSec.value.trim()+' · '+muertes+' muertes atribuibles';
 }else{let costes=[hospitalCOP,programaCOP,posaltaCOP].map(read);requisito(refCOP.value.trim()&&costes.every(Number.isFinite),'Complete los tres rubros y la fuente. Use cero cuando corresponda.');$('cost'+g).value=costes.reduce((a,b)=>a+b,0);refs.costos=refCOP.value.trim()+' · hospital/programa/posalta '+costes.map(cop).join(' / ');alcanceCostos.textContent='Revise que ambos grupos incluyan el mismo horizonte y perspectiva.'}
 $('registro'+g).textContent='Grupo '+g+' · '+Object.values(refs).join(' | ');mensajeDato.textContent='Insumo aplicado al grupo '+g+'.';modoValor.textContent='Comparación editable. Verifique los insumos y la procedencia de ambos grupos.';mostrarV()
 }catch(e){mensajeDato.textContent=e.message}}
function limpiarFuentes(){for(const g of ['A','B']){registros[g]={};$('registro'+g).textContent=''}for(const k of ['fuenteEQ','tarifaEQ','visitaEQ','refVida','defs','refSec','tiempoSec','pesoSec','refCOP','hospitalCOP','programaCOP','posaltaCOP'])$(k).value='';mensajeDato.textContent='Pendiente de insumos.'}
const towerCases=[
 {id:'S01',name:'Código Sepsis',age:67,color:'#54e8ce',floor:[1,2,2,2,2,2,3,3,3,0],stay:[3,6,10],sofa:[8,8,7,6,5,4,3],barthel:[85,35,55,75,85],actions:['Confirmar si quedó documentada la activación de Código Sepsis','Revisar los soportes y la evolución de SOFA en la ronda','Confirmar destino de traslado y responsable'],owner:'Medicina UCI · Enfermería',route:'Sepsis'},
 {id:'I02',name:'Código Infarto',age:59,color:'#ffad77',floor:[2,2,2,3,3,0],stay:[2,3,6],sofa:[4,3,2,1],barthel:[95,65,80,90,95],actions:['Verificar tiempos de la ruta de reperfusión en ÁGORA','Revisar pendientes de la ronda cardiovascular','Confirmar seguimiento y rehabilitación cardíaca'],owner:'UCI cardiovascular · Gestión de camas',route:'Infarto'},
 {id:'A03',name:'Código ACV',age:72,color:'#c2a7ff',floor:[2,2,2,2,2,3,3,3,3,3,0],stay:[3,5,9],sofa:[5,5,4,4,3,3],barthel:[90,30,40,55,65],actions:['Revisar hitos de la ruta ACV en ÁGORA','Revisar evaluación funcional y rehabilitación','Confirmar control neurológico posalta'],owner:'Neurología · Rehabilitación',route:'ACV'},
 {id:'T04',name:'TEP',age:51,color:'#77b7ff',floor:[1,2,2,3,3,3,0],stay:[1,3,6],sofa:[3,3,2,1],barthel:[100,75,85,95,100],actions:['Confirmar estratificación registrada en la ruta TEP','Revisar si se documentó el riesgo de sangrado','Verificar barreras de traslado y seguimiento'],owner:'Medicina UCI · Gestión de camas',route:'TEP'},
 {id:'R05',name:'SDRA',age:63,color:'#f38bb7',floor:[2,2,2,2,2,2,2,2,3,3,0],stay:[4,8,13],sofa:[9,9,8,8,7,6,5,4,3],barthel:[90,25,45,65,80],actions:['Revisar evolución del soporte registrado','Confirmar evaluación de fuerza y movilidad','Preparar seguimiento de recuperación en PosUCI'],owner:'Medicina UCI · Terapia respiratoria · Fisioterapia',route:'SDRA'},
 {id:'P06',name:'Posoperatorio CV',age:61,color:'#e6d37b',floor:[3,3,3,0],stay:[1,2,4],sofa:[2,2,1],barthel:[95,70,85,90,95],actions:['Verificar vigilancia de sangrado documentada','Confirmar pendientes para salida de hospitalización','Acordar seguimiento de recuperación funcional'],owner:'Cirugía cardiovascular · Enfermería',route:'Posoperatorio cardiovascular'}
];
const labelsFloor=['PosUCI / alta','Urgencias','UCI Adultos','Hospitalización','Trayectoria pendiente'];
const graphs=['Trayectoria','SOFA','Barthel','Ocupación','Motor local'];
let towerDay=0,selectedCase=0,activeGraph=0,completed=new Set(),bedHit=[],delay=0,importedForecast=null;
const journeyPlans=new Map();let journeyReady=false;const hospitalCanvas=$('hospital'), plotCanvas=$('plot');
function locationAt(p,t){if(!journeyReady)return p.floor[t]??0;const plan=journeyPlans.get(p.id);return plan?stageForDays(plan.days,t):4}
function trail(p){return p.stay.map((value,i)=>value+(i===0?0:delay))}
function polygon(ctx,vertices,fill,stroke){ctx.beginPath();vertices.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
function project(x,y,z){return [298+x*32-y*30,320+(x+y)*11-z]}
function box(ctx,x,y,w,d,z,h,colors){
 const [a,b,c,e]=[project(x,y,z+h),project(x+w,y,z+h),project(x+w,y+d,z+h),project(x,y+d,z+h)];
 polygon(ctx,[b,c,project(x+w,y+d,z),project(x+w,y,z)],colors[1]);
 polygon(ctx,[e,c,project(x+w,y+d,z),project(x,y+d,z)],colors[2]);
 polygon(ctx,[a,b,c,e],colors[0],colors[3]);
}
function canvasText(ctx,txt,x,y,color,size=12){ctx.fillStyle=color;ctx.font='600 '+size+'px system-ui';ctx.fillText(txt,x,y)}
var campusCallback;function drawHospital(){if(campusCallback)campusCallback()}
function lineChart(lines,max,xLabels,unit){
 const ctx=plotCanvas.getContext('2d'),x0=54,x1=590,y0=18,y1=199,n=xLabels.length;
 ctx.clearRect(0,0,620,248);
 const point=(i,v)=>[x0+i*(x1-x0)/(n-1),y1-v*(y1-y0)/max];
 for(let g=0;g<=4;g++){
  const y=y1-g*(y1-y0)/4;ctx.strokeStyle='#2b405b';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke();
  canvasText(ctx,fmt(g*max/4,1)+unit,5,y+4,'#b3c7df');
 }
 for(const [i,label] of xLabels.entries()){if(n>9&&i%Math.ceil(n/8)&&i!==n-1)continue;canvasText(ctx,label,point(i,0)[0]-10,y1+23,'#abbed5',12)}
 for(const series of lines){
  let pts=series.values.map((value,index)=>[...point(index,value)]);
  if(series.fill){const grad=ctx.createLinearGradient(0,y0,0,y1);grad.addColorStop(0,series.color+'5a');grad.addColorStop(1,series.color+'08');polygon(ctx,[[pts[0][0],y1],...pts,[pts.at(-1)[0],y1]],grad)}
  ctx.strokeStyle=series.color;ctx.lineWidth=3;ctx.setLineDash(series.dash?[6,5]:[]);
  ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.setLineDash([]);
  pts.forEach(([x,y])=>{ctx.fillStyle=series.color;ctx.beginPath();ctx.arc(x,y,3.5,0,Math.PI*2);ctx.fill()});
 }
}
function stayChart(p,alternate=trail(p)){
 const ctx=plotCanvas.getContext('2d'),ref=p.stay,alt=alternate,max=Math.max(14,(alt||ref)[2]+1),sx=d=>58+d*520/max;
 ctx.clearRect(0,0,620,248);
 for(let i=0,step=Math.max(2,Math.ceil(max/9));i<=max;i+=step){
  ctx.strokeStyle='#2b405b';ctx.beginPath();ctx.moveTo(sx(i),20);ctx.lineTo(sx(i),187);ctx.stroke();
  canvasText(ctx,i+' d',sx(i)-6,211,'#b3c7df');
 }
 for(const [label,v,y,col] of (alt?[['Referencia',ref,67,p.color],['Con demora',alt,137,'#f6ac75']]:[['Motor local',ref,90,p.color]])){
  canvasText(ctx,label,57,y-17,'#e2efff',13);
  ctx.fillStyle=col+'39';ctx.fillRect(sx(v[0]),y-5,sx(v[2])-sx(v[0]),22);
  for(let i=0;i<3;i++){ctx.fillStyle=col;ctx.fillRect(sx(v[i])-1,y-6,3,23);canvasText(ctx,'P'+[10,50,90][i],sx(v[i])-13,y+32,col,11)}
 }
}
function renderPlot(p){
 const obs=locationAt(p,towerDay)===0?' · posalta simulada':'';
 const sum=$('plotSummary'),note=$('plotNote');

 if(activeGraph===0){
  const plan=journeyPlans.get(p.id);
  if(plan){
   const curve=plan.uciQuantiles,shifted=curve.map(v=>v+plan.delay);
   stayChart({stay:curve,color:p.color},shifted);
   sum.textContent='P50 UCI: '+fmt(curve[1],2)+' días · con espera: '+fmt(shifted[1],2)+' días';
   note.textContent=signatureOrigin()+' · P10, P50 y P90 de UCI entre comparables de la ficha. La demora editable desplaza la estancia de UCI y el traslado en el edificio.';
  }else{
   plotCanvas.getContext('2d').clearRect(0,0,620,248);sum.textContent='Trayectoria en preparación';note.textContent='Complete el perfil de ingreso y compruebe la cobertura de la referencia.';
  }
  plotCanvas.setAttribute('aria-label',sum.textContent);
 }
 if(activeGraph===1){sum.textContent='SOFA en la ronda · '+(p.sofa[towerDay]??'sin medición')+obs;note.textContent='Serie ficticia del ingreso hasta el último punto registrado. El puntaje requiere valoración clínica y contexto.';lineChart([{values:p.sofa,color:p.color,fill:true}],12,p.sofa.map((_,i)=>'D'+i),'');plotCanvas.setAttribute('aria-label','SOFA ficticio por día '+p.sofa.join(', '))}
 if(activeGraph===2){sum.textContent='Barthel · '+p.barthel[0]+' basal → '+p.barthel[4]+' a 90 días';note.textContent='Seguimiento PosUCI ficticio. Basal, salida de UCI y controles del día 30, 60 y 90.';lineChart([{values:p.barthel,color:p.color,fill:true}],100,['Basal','UCI','D30','D60','D90'],'');plotCanvas.setAttribute('aria-label','Barthel ' + p.barthel.join(', '))}
 if(activeGraph===3){
  const counts=Array.from({length:Math.min(181,journeyHorizon()+1)},(_,d)=>towerCases.filter(x=>locationAt(x,d)===2).length);
  sum.textContent='Ocupación UCI · '+towerCases.filter(x=>locationAt(x,towerDay)===2).length+'/6 camas de la demo';
  note.textContent='Proyección agregada de los seis recorridos ficticios, sin nuevos ingresos. La curva muestra hasta 180 días. Capacidad ilustrativa de referencia: seis camas.';
  lineChart([{values:counts,color:'#72e6cd',fill:true},{values:counts.map(()=>6),color:'#91a6c2',dash:true}],8,counts.map((_,i)=>'D'+i),'');plotCanvas.setAttribute('aria-label','Camas UCI ocupadas por día '+counts.join(', '));
 }
 if(activeGraph===4){
  if(!importedForecast){
   plotCanvas.getContext('2d').clearRect(0,0,620,248);sum.textContent='Pendiente de salida JSON';
   note.textContent='Carga un archivo del predictor local. El resultado se presenta aquí con su fuente y sin asociarlo a las camas ficticias.';
   plotCanvas.setAttribute('aria-label','Sin gráfica de motor local');return
  }
  const {days,rebote,long,ejemplo}=importedForecast;
  if(days)stayChart({stay:days,color:'#72e6cd'},null);else plotCanvas.getContext('2d').clearRect(0,0,620,248);
  sum.textContent=(ejemplo?'Ejemplo del motor · ':'Motor local · ')+(days?'P50 '+fmt(days[1],1)+' días':'Estancia sin percentiles');
  note.textContent=[Number.isFinite(long)?'UCI >7 días: '+fmt(long*100,1)+' %.':'',Number.isFinite(rebote)?'Retorno a UCI durante el mismo ingreso: '+fmt(rebote*100,1)+' %.':'','Resultado del archivo cargado. Sin enlace con el paciente ficticio seleccionado.'].filter(Boolean).join(' ');
  plotCanvas.setAttribute('aria-label',days?'Percentiles P10, P50, P90: '+days.join(', ')+' días':sum.textContent);
 }

}
function towerButton(host,label,handler,pressed,color){
 const b=document.createElement('button');b.type='button';if(color){const i=document.createElement('i');i.style.setProperty('--case',color);b.append(i)}b.append(label);if(pressed!==undefined)b.setAttribute('aria-pressed',pressed);b.onclick=handler;host.append(b);return b
}
function renderTower(){
 $('simDay').textContent='Día '+towerDay;$('prevDay').disabled=!towerDay;$('nextDay').disabled=towerDay>=journeyHorizon();
 const counts=labelsFloor.map((_,i)=>towerCases.filter(p=>locationAt(p,towerDay)===i).length);
 const metrics=$('towerMetrics');metrics.replaceChildren();
 for(const [value,label] of [[counts[2],'Casos simulados en UCI'],[counts[1],'Casos en urgencias'],[counts[3],'En hospitalización'],[counts[0],'En seguimiento / alta'],...(counts[4]?[[counts[4],'Trayectoria pendiente']]:[])]){
  const div=document.createElement('div');div.className='tower-metric';const b=document.createElement('b'),span=document.createElement('span');b.textContent=value;span.textContent=label;div.append(b,span);metrics.append(div)
 }
 const list=$('towerPatients');list.replaceChildren();towerCases.forEach((p,i)=>towerButton(list,p.name,()=>{selectedCase=i;renderTower()},i===selectedCase,p.color));
 const p=towerCases[selectedCase];
 $('caseBadge').textContent=p.id+' / '+labelsFloor[locationAt(p,towerDay)].toUpperCase();
 $('caseBadge').style.color=p.color;$('caseTitle').textContent=p.name;$('caseMeta').textContent=(journeyPlans.get(p.id)?.age??p.age)+' años · episodio simulado';
 const g=$('plotNav');g.replaceChildren();graphs.forEach((s,i)=>towerButton(g,s,()=>{activeGraph=i;renderTower()},i===activeGraph));
 const rounds=$('roundList');rounds.replaceChildren();p.actions.forEach((s,i)=>{
  const li=document.createElement('li'),l=document.createElement('label'),ch=document.createElement('input'),key=p.id+':'+i;
  ch.type='checkbox';ch.checked=completed.has(key);ch.onchange=()=>{if(ch.checked)completed.add(key);else completed.delete(key)};
  l.append(ch,s);li.append(l);rounds.append(li)
 });
 $('towerCare').replaceChildren();const owner=document.createElement('strong');owner.textContent=p.owner;$('towerCare').append(owner,document.createElement('br'),'Trayectoria '+p.route+' · Barthel, función y seguimiento a 90 días. Los costos y desenlaces se comparan por cohorte.');
 drawHospital();renderPlot(p)
}
$('prevDay').onclick=()=>{towerDay=Math.max(0,Math.ceil(towerDay)-1);renderTower()};
$('nextDay').onclick=()=>{towerDay=Math.min(journeyHorizon(),Math.floor(towerDay)+1);renderTower()};
$('resetTower').onclick=()=>{towerDay=0;selectedCase=0;activeGraph=0;completed.clear();renderTower()};
$('usePredictor').onclick=()=>ir('Predicción y costo');
$('viewRecovery').onclick=()=>{activeGraph=2;renderTower()};
function towerForecast(result,example){
 const days=result?.uci_ia?.dias_uci,prob=x=>typeof x==='number'&&x>=0&&x<=1?x:null;
 importedForecast={
  days:Array.isArray(days)&&days.length===3&&days.every((d,i)=>Number.isFinite(d)&&d>=0&&(!i||d>=days[i-1]))?days:null,
  rebote:prob(result?.uci_ia?.p_rebote_uci),
  long:prob(result?.proyecto?.uci_prolongada?.prob),
  ejemplo:example
 };
 activeGraph=4;renderTower()
}
$('buildingLegend').textContent='Código del paciente sobre cada cama ocupada';
document.body.classList.add('tower-mode');
renderTower();

function moduleField(host,title,choices){
 const label=document.createElement('label'),input=document.createElement(choices?'select':'input');
 label.textContent=title;if(choices)choices.forEach(c=>input.add(new Option(c,c)));label.append(input);host.append(label);return input;
}
function dataTable(host,rows){
 host.replaceChildren();rows.forEach(row=>{const tr=document.createElement('tr');row.forEach(value=>{const td=document.createElement('td');td.textContent=value??'—';tr.append(td)});host.append(tr)});
}
function exportTable(name,head,rows){
 const escape=value=>{let str=String(value??'');if(/^[=+@\t\r]|^-[^\d]/.test(str))str="'"+str;return '"'+str.replaceAll('"','""')+'"'};
 const file=new Blob(['\uFEFF',[head,...rows].map(row=>row.map(escape).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
const dxOptions=[...new Set(towerCases.map(x=>x.route)),'Cushing','Otra'];
const visitOptions=['Basal','UCI','Egreso UCI','PosUCI 2 semanas','PosUCI 4 semanas','PosUCI 8 semanas','PosUCI 90 días'];
const visitStates=['Vivo','Fallecido','Sin contacto'];
const recForm=$('recInputs'),recKey=moduleField(recForm,'Clave de estudio'),recPath=moduleField(recForm,'Patología',dxOptions),recVisit=moduleField(recForm,'Visita',visitOptions),recDay=numberField(recForm,'Día desde el ingreso',0,0,'1'),recState=moduleField(recForm,'Estado',visitStates);
const scoreFields=[['Barthel',100],['MRC',60],['IMS',10],['WHODAS normalizado',100]].map(([label,max],i)=>{let f=numberField(recForm,label,'',0,i===3?'any':'1');f.max=max;return f});
const recEq=moduleField(recForm,'EQ-5D-5L (perfil de cinco dígitos)');
const visits=[];
function renderVisits(){
 dataTable($('recTable'),visits);
 const closing=visits.filter(r=>r[2]===visitOptions.at(-1));
 const paired=closing.map(r=>[r,visits.find(x=>x[0]===r[0]&&x[2]==='Basal')]).filter(([r,b])=>r[4]==='Vivo'&&r[5]!=null&&b?.[5]!=null);
 $('recOutput').textContent='Recuperaron Barthel basal: '+paired.filter(([r,b])=>r[5]>=b[5]).length+'/'+paired.length+' evaluables · Fallecidos al control: '+closing.filter(r=>r[4]==='Fallecido').length+' · Sin contacto: '+closing.filter(r=>r[4]==='Sin contacto').length+'.';
}
$('addVisit').onclick=()=>{try{
 const id=recKey.value.trim(),d=read(recDay),eq=recEq.value.trim(),scores=scoreFields.map(f=>f.value===''?null:read(f)),state=recState.value,stage=recVisit.value;
 requisito(/^[a-zA-Z0-9_-]{1,40}$/.test(id)&&Number.isInteger(d),'Indique clave y día válidos.');
 requisito(scores.every(x=>x===null||Number.isFinite(x))&&(!eq||/^[1-5]{5}$/.test(eq)),'Revise rangos y perfil EQ-5D-5L.');
 requisito((stage!=='Basal'||(d===0&&state==='Vivo'))&&(state==='Vivo'||(!eq&&scores.every(x=>x===null))),'Revise día basal y estado vital antes de registrar escalas.');
 const prior=visits.filter(r=>r[0]===id);
 requisito(prior.every(r=>r[1]===recPath.value&&!(r[2]===stage&&(stage!=='UCI'||r[3]===d))),'Revise patología o control duplicado.');
 requisito(!prior.some(r=>(r[4]==='Fallecido'&&r[3]<=d&&state==='Vivo')||(state==='Fallecido'&&r[3]>=d&&r[4]==='Vivo')),'Revise fechas de seguimiento y fallecimiento.');
 visits.push([id,recPath.value,stage,d,state,...scores,eq]);renderVisits();
 }catch(e){$('recOutput').textContent=e.message}};
$('demoVisit').onclick=()=>{
 const p=towerCases[selectedCase],id='FICTICIO-'+p.id;if(visits.some(r=>r[0]===id))return;
 visits.push([id,p.route,'Basal',0,'Vivo',p.barthel[0],null,null,null,''],[id,p.route,'Egreso UCI',p.stay[1],'Vivo',p.barthel[1],null,null,null,''],[id,p.route,'PosUCI 90 días',90,'Vivo',p.barthel[4],null,null,null,'']);renderVisits();
};
$('exportVisits').onclick=()=>exportTable('Seguimiento_PosUCI.csv',['episodio','patologia','visita','dia','estado','Barthel','MRC','IMS','WHODAS','EQ5D5L'],visits);
const vForm=$('validInputs'),vTarget=moduleField(vForm,'Desenlace',['Estancia en días','Estancia mayor a 7 días','Reingreso durante la hospitalización','Mortalidad hospitalaria','Vivo con recuperación funcional a 90 días']),vSource=moduleField(vForm,'Versión y periodo de validación'),vN=numberField(vForm,'Episodios elegibles','',1,'1');
$('validateModel').onclick=()=>{try{
 const continuous=vTarget.value==='Estancia en días',rows=filas('validRows').map(r=>r.map(numero)),n=rows.length;
 requisito(vSource.value.trim()&&read(vN)>=n&&rows.every(r=>r.length===(continuous?4:2)&&r.every(Number.isFinite)),'Complete versión, denominador elegible y predicciones válidas.');
 let summary;
 if(continuous){
  requisito(rows.every(([l,m,u,y])=>0<=l&&l<=m&&m<=u&&y>=0),'Revise percentiles y estancia observada.');
  const mae=rows.reduce((a,[,m,,y])=>a+Math.abs(m-y),0)/n, coverage=rows.filter(([l,,u,y])=>l<=y&&y<=u).length/n;
  summary='Error absoluto medio de P50: '+fmt(mae,2)+' días · Cobertura P10–P90: '+fmt(100*coverage,1)+' %';
 }else{
  requisito(rows.every(([p,y])=>p>=0&&p<=1&&(y===0||y===1)),'Use probabilidades 0–1 y desenlaces 0/1.');
  const [p,e,b]=rows.reduce(([p,e,b],[x,y])=>[p+x,e+y,b+(x-y)**2],[0,0,0]);
  summary='Predicción media: '+fmt(100*p/n,1)+' % · Frecuencia observada: '+fmt(100*e/n,1)+' % · Brier: '+fmt(b/n,4);
 }
 $('validOut').textContent=vTarget.value+' · '+vSource.value+' · '+n+'/'+read(vN)+' evaluables · '+summary;
 }catch(e){$('validOut').textContent=e.message}};
const ecoForm=$('econInputs'),ecoPath=moduleField(ecoForm,'Patología',dxOptions),ecoRef=moduleField(ecoForm,'Estrategias, perspectiva, fuente y año COP'),ecoRows=[];
function lifeYears(group){
 if(!Number.isFinite(qal(group)))return NaN;
 const rows=filas('serie'+group).map(r=>r.map(numero));
 return rows.slice(1).reduce((s,[d,p],i)=>s+(d-rows[i][0])*(p+rows[i][1])/730,0);
}
$('saveEconomics').onclick=()=>{try{
 const cost=read($('costB'))-read($('costA')),qaly=qal('B')-qal('A'),avg=lifeYears('B')-lifeYears('A');
 const daly=g=>(read($('yll'+g))+read($('years'+g))*read($('weight'+g)))/read($('n'+g));
 const d=daly('A')-daly('B');
 requisito(ecoRef.value.trim()&&Number.isFinite(cost)&&read($('nA'))>0&&read($('nB'))>0&&[qaly,d].some(Number.isFinite),'Prepare costos, tamaños y desenlaces de ambos grupos. Documente estrategias y fuente.');
 const present=x=>Number.isFinite(x)?fmt(x,5):'Pendiente';
 let icer='Pendiente';
 if(Number.isFinite(qaly)){
 if(qaly>1e-10)icer=cost<0?'B dominante':cop(cost/qaly);
 else if(qaly<-1e-10)icer=cost>=0?'B dominada':'B cuesta menos y pierde salud';
 else icer='Igual efecto';
 }
 ecoRows.push([ecoPath.value,ecoRef.value.trim(),hVal.value+' días',cop(cost),present(qaly),present(d),present(avg),icer,$('modoValor').textContent,read($('nA')),read($('nB'))]);dataTable($('econTable'),ecoRows.map(r=>r.slice(0,8)));
 $('econOut').textContent='Comparación guardada durante la sesión. Descargue el CSV para conservarla.';
 }catch(e){$('econOut').textContent=e.message}};
$('exportEconomics').onclick=()=>exportTable('CDO_Health_Economics.csv',['Patología','Estrategias y fuente','Horizonte','Costo incremental COP','QALY ganados','DALY evitados','AVG','ICER COP/QALY','Origen','N A','N B'],ecoRows);


const generalRiskIds=['CI-09','CI-16','P-03','CI-15','P-05'];
const serviceNames=['Urgencias','UCI adultos','Hospitalización'];
const serviceColors=['#ab7939','#147e79','#477eb2'];
const catalogRoutes=[{"name":"Sepsis","code":"A40.*, A41.*, A02.1, A22.7, A26.7, A32.7, A39.2–4, A42.7, B37.7.\nFocos: J09–J18, N10, N12, N39.0, K65.*, K80.3, K81.*, L03.*, T81.4, T82.7.","scores":"NEWS2, SOFA.\nComplemento: SOFA-2 en evaluación; VIS si vasopresores.","group":"Infecciosas y cardiovasculares"},{"name":"Choque séptico","code":"R57.2; A40.*, A41.* con hipoperfusión.","scores":"SOFA; VIS complementario.","group":"Infecciosas y cardiovasculares"},{"name":"Infarto / SCA","code":"I21.0–4, I21.9; I22.0, .1, .8, .9; I20.0.\nCond.: I24.*, R07.2, R07.4, R57.0.","scores":"GRACE 2.0, Killip.\nTIMI según SCA; HEART en dolor no diagnosticado; ARC-HBR si PCI.","group":"Infecciosas y cardiovasculares"},{"name":"Falla cardíaca aguda","code":"I50.0, .1, .9 con descompensación.\nCond.: I11.0, I13.0, I13.2, I42.*, J81, I25.5.","scores":"Congestión/perfusión.\nNYHA basal; SCAI si choque; MAGGIC crónico.","group":"Infecciosas y cardiovasculares"},{"name":"Choque cardiogénico","code":"R57.0.\nCond.: I21.*, I22.*, I50.*, I40.*, I42.*, T81.1.","scores":"SCAI, SOFA en UCI.\nVIS, cardiac power output si disponible.","group":"Infecciosas y cardiovasculares"},{"name":"TEP","code":"I26.0, I26.9.\nCond.: I80.*, I82.*, R06.0, R07.1.","scores":"PESI o sPESI; categoría clínica AHA/ACC si adoptada.\nWells/Ginebra si sospecha; Hestia si candidato.","group":"Infecciosas y cardiovasculares"},{"name":"Postoperatorio cardiovascular","code":"CUPS y traslado posoperatorio.\nAsoc.: Z95.1–4, Z48.8, I97.*, T81.*, T82.*.","scores":"EuroSCORE II preoperatorio; SOFA posoperatorio si aplicable.\nSTS, VIS, KDIGO, CAM-ICU.","group":"Infecciosas y cardiovasculares"},{"name":"ACV isquémico","code":"I63.0–6, I63.8, I63.9; I64 (tipo no definido).\nCond.: I65.*, I66.*, R47.0, G81.*, R29.8 agudos.","scores":"NIHSS, Rankin basal.\nASPECTS según imagen, Barthel, Glasgow.","group":"Neurológicas"},{"name":"Hemorragia intracerebral","code":"I61.0–6, I61.8, I61.9.\nCond.: R51, R40.*, G81.*, R29.8.","scores":"Glasgow, ICH Score.\nNIHSS, Rankin, Barthel.","group":"Neurológicas"},{"name":"Otras hemorragias intracraneales","code":"I62.0, I62.1, I62.9.\nCond.: R40.*, R51, G81.*.","scores":"Glasgow.\nFOUR según contexto, Rankin.","group":"Neurológicas"},{"name":"Hemorragia subaracnoidea","code":"I60.*.\nCond.: R51, R40.* con sospecha.","scores":"WFNS, Fisher modificada.\nHunt-Hess, Glasgow, Rankin.","group":"Neurológicas"},{"name":"AIT","code":"G45.0–3, G45.8, G45.9.\nCond.: I65.*, I66.*.","scores":"Evaluación especializada.\nABCD2 complementario; NIHSS si déficit persiste.","group":"Neurológicas"},{"name":"Neumonía comunitaria","code":"J12.*, J13, J14, J15.*, J16.*, J18.*.\nCond.: J09–J11 con neumonía, J17.*, A48.1, U07.1.","scores":"PSI o CURB-65.\nATS/IDSA grave; SOFA si disfunción.","group":"Respiratorias"},{"name":"Neumonía grave","code":"J12–J18 + criterios de gravedad.\nAsoc.: J96.0, R57.2, A40.*, A41.*.","scores":"Criterios ATS/IDSA, SOFA si crítico.\nPSI, CURB-65, P/F.","group":"Respiratorias"},{"name":"Neumonitis por aspiración","code":"J69.0, .1, .8.\nAsoc.: R13, J96.*.","scores":"Oxigenación, NEWS2 si elegible.\nSOFA, Glasgow, deglución.","group":"Respiratorias"},{"name":"SDRA","code":"J80.\nCond.: J96.*, J12–J18, J69.*, A40.*, A41.* + criterios.","scores":"Definición global, P/F o S/F cuando aplique.\nSOFA, driving pressure, compliance, mechanical power.","group":"Respiratorias"},{"name":"Insuficiencia respiratoria aguda","code":"J96.0.\nCond.: J96.9, R06.0, R09.2.","scores":"Gasometría, NEWS2 si elegible.\nROX con alto flujo; HACOR con VNI.","group":"Respiratorias"},{"name":"EPOC exacerbado","code":"J44.0, J44.1.\nCond.: J44.8, J44.9, J43.*, J96.*.","scores":"Clasificación de Roma.\nDECAF, HACOR con VNI, mMRC basal, CAT.","group":"Respiratorias"},{"name":"Asma aguda grave","code":"J46.\nCond.: J45.*, J96.0 + exacerbación.","scores":"Gravedad clínica, PEF/FEV1 si seguro.\nGlasgow, gasometría, NEWS2.","group":"Respiratorias"},{"name":"Cánula de alto flujo","code":"Por dispositivo.\nAsoc.: J96.0, J80, J12–J18.","scores":"ROX en población apropiada.\nP/F, SOFA si crítico.","group":"Respiratorias"},{"name":"Ventilación no invasiva","code":"Por modalidad de soporte.\nAsoc.: J44.*, J96.*, J81.","scores":"Valoración clínica y gasométrica.\nHACOR.","group":"Respiratorias"},{"name":"Lesión renal aguda","code":"N17.0, .1, .2, .8, .9.\nCond.: N19, N99.0, R34, N18.* con deterioro.","scores":"KDIGO.\nSOFA renal.","group":"Renales y metabólicas"},{"name":"Cetoacidosis diabética","code":"E10.1, E11.1, E12.1, E13.1, E14.1.\nCond.: E87.2, R73.9, E10.0–E14.0.","scores":"Gravedad ADA 2024.\nGlasgow según contexto.","group":"Renales y metabólicas"},{"name":"Estado hiperosmolar","code":"E10.0, E11.0, E12.0, E13.0, E14.0 (confirmar; no específicos).\nCond.: E86, E87.0, R73.9, R40.*.","scores":"Criterios ADA; osmolaridad efectiva/total.\nGlasgow.","group":"Renales y metabólicas"},{"name":"Hemorragia digestiva alta","code":"K92.0, K92.1; K25–K28 con .0, .2, .4, .6; K29.0.\nCond.: K92.2, K22.6, D62, R57.1.","scores":"Glasgow-Blatchford.\nRockall, AIMS65, Forrest si úlcera.","group":"Digestivas y hepáticas"},{"name":"Hemorragia variceal","code":"I85.0.\nCond.: I85.9, I98.2, K76.6, K74.*, K70.* con sangrado.","scores":"Child-Pugh, MELD.\nSOFA si crítico, lactato.","group":"Digestivas y hepáticas"},{"name":"Hemorragia digestiva baja","code":"K62.5.\nCond.: K92.1, K92.2, K57.*, K55.*, D62.","scores":"Oakland en elegibles.\nShock Index.","group":"Digestivas y hepáticas"},{"name":"Pancreatitis aguda","code":"K85 y subdivisiones vigentes.\nCond.: K80.*, K86.*, E78.1.","scores":"BISAP, Atlanta revisada.\nMarshall modificado, SOFA, APACHE II.","group":"Digestivas y hepáticas"},{"name":"Falla hepática aguda","code":"K72.0.\nCond.: K71.*, B15–B19, K72.9.","scores":"King’s College, West Haven si encefalopatía.\nSOFA, MELD.","group":"Digestivas y hepáticas"},{"name":"Cirrosis descompensada / ACLF","code":"K70.3, K74.* con descompensación.\nCond.: R18, K76.6, K76.7, K72.*, I85.0.","scores":"Child-Pugh, MELD.\nCLIF-C ACLF, West Haven, KDIGO según caso.","group":"Digestivas y hepáticas"},{"name":"Riesgo PICS","code":"Ingreso UCI + factores de riesgo. Sin CIE-10 único.","scores":"Barthel basal, evaluación multidimensional.\nCAM-ICU, MRC, IMS.","group":"Recuperación y Post-UCI"},{"name":"Delirium","code":"F05.*; R41.0, R40.* condicionales.","scores":"CAM-ICU o ICDSC.\nRASS para evaluabilidad.","group":"Recuperación y Post-UCI"},{"name":"Agitación / sedación","code":"R45.1, R40.*; soporte o sedación.","scores":"RASS.\nBIS en seleccionados.","group":"Recuperación y Post-UCI"},{"name":"Debilidad adquirida en UCI","code":"G62.8, .9; G72.8, .9 según diagnóstico.\nAsoc.: M62.5, R26.*.","scores":"MRC Sum Score.\nHandgrip, IMS.","group":"Recuperación y Post-UCI"},{"name":"Alteración de movilidad","code":"R26.*, Z74.0.\nAsoc.: Z74.1, G81.*, G82.*.","scores":"ICU Mobility Scale.\nBarthel, MRC.","group":"Recuperación y Post-UCI"},{"name":"Dependencia funcional","code":"Z74.1, Z74.2, Z73.6.\nAsoc.: R26.*, G81.*, G82.*.","scores":"Barthel.\nCFS en población apropiada.","group":"Recuperación y Post-UCI"},{"name":"Disfagia","code":"R13.\nAsoc.: I63.*, I61.*, G81.*, intubación.","scores":"Evaluación clínica de deglución.\nFOIS.","group":"Recuperación y Post-UCI"},{"name":"Deterioro cognitivo","code":"F06.7, R41.*.\nAsoc.: F00–F03, G30.*.","scores":"MoCA o Pfeiffer según contexto.\nCAM-ICU si sospecha delirium.","group":"Recuperación y Post-UCI"},{"name":"Ansiedad","code":"F41.*.\nAsoc.: F43.*.","scores":"HADS-A.\nGAD-7.","group":"Recuperación y Post-UCI"},{"name":"Depresión","code":"F32.*, F33.*.\nAsoc.: F43.*.","scores":"PHQ-9 o HADS-D.\nEvaluación especializada.","group":"Recuperación y Post-UCI"},{"name":"Estrés postraumático","code":"F43.1.\nAsoc.: F43.*.","scores":"PC-PTSD-5.\nPCL-5.","group":"Recuperación y Post-UCI"},{"name":"Fatiga persistente","code":"R53.","scores":"Escala numérica de fatiga.\nEvaluación funcional.","group":"Recuperación y Post-UCI"},{"name":"Dolor persistente","code":"R52.*; etiología del dolor.","scores":"Escala numérica de dolor.\nCPOT/BPS si no autorreporta en UCI.","group":"Recuperación y Post-UCI"},{"name":"Calidad de vida","code":"Sin código único; seguimiento PICS.","scores":"EQ-5D-5L.\nBarthel.","group":"Recuperación y Post-UCI"}]
, catalogueRisks=[["CI-01", "Caídas", "Downton + Barthel, cuando corresponda", "Cama segura; ayuda en transferencias; retirar obstáculos.", "Enfermería"], ["CI-02", "Lesiones por presión", "Braden + Barthel", "Inspección de piel; descarga de presión; cambios posturales individualizados.", "Enfermería"], ["CI-03", "Alergia a medicamentos", "Antecedente y conciliación", "Verificar alergias antes de prescripción y administración.", "Farmacia / enfermería"], ["CI-04", "Salud mental", "Valoración clínica; PHQ-9/HADS según pertinencia", "Identificar necesidades; apoyo psicológico y seguimiento.", "Psicología"], ["CI-05", "Retiro de dispositivos", "Dispositivos activos; agitación / RASS", "Revisar fijación, necesidad y seguridad durante movilización.", "Enfermería"], ["CI-06", "IAAS", "Dispositivos, exposición, signos de infección", "Higiene de manos; técnica aséptica; revisar retiro de dispositivos.", "Enfermería / epidemiología"], ["CI-07", "Administración de anticoagulantes", "Fármaco, función renal, sangrado y controles pertinentes", "Verificar indicación, dosis, monitorización y vigilancia hemorrágica.", "Médico / farmacia"], ["CI-08", "Flebitis química", "Acceso y medicamento irritante", "Revisar vía, dilución, sitio de infusión y permeabilidad.", "Enfermería"], ["CI-09", "Deterioro clínico", "NEWS2 en adultos elegibles", "Verificar datos; valoración y respuesta según protocolo.", "Médico / enfermería"], ["CI-10", "Medicamento de alto riesgo", "Listado institucional", "Verificar dosis y concentración; doble comprobación cuando esté indicada.", "Farmacia / enfermería"], ["CI-11", "Broncoaspiración por nutrición enteral", "Sonda, posición, tolerancia", "Verificar ubicación y cabecera; vigilar intolerancia.", "Enfermería / nutrición"], ["CI-12", "Riesgo quirúrgico", "Procedimiento y evaluación preoperatoria", "Lista de cirugía segura; entrega posquirúrgica.", "Cirugía / anestesia"], ["CI-13", "Delirium", "RASS y CAM-ICU o ICDSC cuando evaluable", "Reorientar; sueño, movilidad y revisión de sedación.", "Equipo UCI"], ["CI-14", "Necesidades del paciente", "Preferencias, síntomas, red de apoyo", "Preguntar qué importa; documentar objetivos y barreras.", "Equipo tratante"], ["CI-15", "Sangrado", "IMPROVE Bleeding en médicos / HAS-BLED en FA según pertinencia", "Vigilar pérdidas; revisar anticoagulación y drenajes si aplica.", "Médico / enfermería"], ["CI-16", "Enfermedad tromboembólica", "Padua o Caprini según población", "Decidir profilaxis; verificar administración real y contraindicación.", "Médico / enfermería"], ["CI-17", "Transfusión", "Orden y despacho del componente", "Verificar identidad y compatibilidad; nota transfusional según flujo.", "Enfermería / banco de sangre"], ["CI-18", "VILI", "Ventilación invasiva / mecánica pulmonar", "Revisar ventilación protectora, presiones y asincronía según protocolo.", "Terapia / médico"], ["CI-19", "NAV", "Ventilación invasiva", "Higiene oral, cabecera, evaluación de liberación del ventilador.", "Terapia / enfermería"], ["P-03", "Hemorragia digestiva por estrés", "Shock, coagulopatía, hepatopatía crónica", "Revisar indicación de gastroprotección y necesidad diaria.", "Médico"], ["P-05", "Dependencia funcional", "Barthel y movilidad", "Plan individualizado de rehabilitación y continuidad.", "Rehabilitación"]];
const routeKey=['Sepsis','Infarto / SCA','ACV isquémico','TEP','SDRA','Postoperatorio cardiovascular'];
const examples=[
 ['A41.9','Diabetes tipo 2 y enfermedad renal crónica',3,8,4,7,[1,1,0,0,1],'NEWS2 8 · SOFA 8 (registros iniciales). VIS si hay soporte vasoactivo.',[1,6,4],[.18,.40,.59,.74],45,.20],
 ['I21.4','Diabetes tipo 2 e infarto previo',2,5,3,4,[1,1,0,1,0],'Killip II · GRACE 128 (ejemplo ficticio).',[.5,3,3],[.35,.64,.77,.85],30,.12],
 ['I63.9','Hipertensión y antecedente cerebrovascular',1,5,4,5,[1,1,0,1,1],'NIHSS 11 · Rankin basal 1 (ejemplo ficticio).',[.5,5,6],[.13,.32,.45,.57],80,.30],
 ['I26.9','Antecedente de trombosis venosa profunda',0,6,3,3,[1,1,0,1,0],'sPESI 1 (ejemplo ficticio).',[1,3,4],[.31,.57,.73,.82],35,.15],
 ['J80','Enfermedad pulmonar crónica',1,9,4,9,[1,1,1,0,1],'P/F 145 · SOFA 9 (ejemplo ficticio).',[1,8,6],[.1,.35,.56,.7],65,.22],
 ['Z48.8','Cardiopatía isquémica, diabetes y posoperatorio',2,4,3,2,[1,1,1,1,1],'SOFA 2; EuroSCORE II corresponde a la etapa preoperatoria.',[0,2,4],[.29,.53,.7,.82],40,.15]
];
const epState=towerCases.map((p,i)=>{
 const [code,history,charlson,news,cfs,unused,risks,specific,days,utilities,seq,dw]=examples[i];
 return {id:p.id,dx:p.route,code,history,age:p.age,sofa:p.sofa[0],news,charlson,barthel:p.barthel[0],cfs,cam:'Negativo',rass:0,
 specific,risks:[...risks],reviewed:{},unitCosts:[450000,1800000,750000],delay:0,
 course:utilities.map((u,i)=>[0,15,45,90][i]+','+u.toFixed(2)).join('\n'),
 status:'Vivo a 90 días',deathDay:90,yll:0,seqStart:0,seq,dw,attribution:'Sí',sequela:'Limitación funcional tras enfermedad crítica · supuesto',tariff:'Utilidades ficticias del caso',dwSource:'Peso ilustrativo sin validación local',lifeSource:'',days};
});
let episodeIndex=0,importedReference=null,epLast=null,utilReady=false;
const epHead=['id','patologia','edad','sofa','news2','charlson','barthel','deterioro','tev','hda','sangrado','dependencia','dias_urgencias','dias_uci','dias_piso'];
const epLimits=[[18,110],[0,24],[0,20],[0,37],[0,100]];
const numberOrNull=v=>v==null||String(v).trim()===''?null:Number(v);
function syntheticReferences(){
 const cohort=[];
 epState.forEach((e,i)=>{
  for(let j=-8;j<=8;j++){
   const z=j/4,idx=j+8,clip=(v,a,b)=>Math.min(b,Math.max(a,Math.round(v)));
   const traits=[clip(e.age+j*2,18,110),clip(e.sofa+z*1.8,0,24),clip(e.news+z*1.5,0,20),clip(e.charlson+z*.9,0,37),clip(e.barthel-j*3,0,100)];
   const risks=e.risks.map((r,k)=>Math.abs(j)>3&&idx%5===k?1-r:r);
   const days=e.days.map((d,k)=>Math.max(0,Math.round(2*(d+(k===0?.36:k===1?1.65:1.1)*z))/2));
   cohort.push(['REF-'+i+'-'+String(idx+1).padStart(2,'0'),e.dx,...traits,...risks,...days]);
  }
 });return cohort
}
const syntheticReference=syntheticReferences();
function quantile(values,p){const v=[...values].sort((a,b)=>a-b),k=(v.length-1)*p,lo=Math.floor(k);return v[lo]+(v[Math.ceil(k)]-v[lo])*(k-lo)}
function similarEstimate(e,reference){
 const profile=[e.age,e.sofa,e.news,e.charlson,e.barthel];
 if(profile.some((v,i)=>!Number.isInteger(v)||v<epLimits[i][0]||v>epLimits[i][1])||e.risks.some(v=>v!==0&&v!==1))return null;
 const cohort=reference.filter(r=>r[1]===e.dx);
 if(cohort.length<5)return null;
 const near=cohort.map(r=>{
  const score=profile.reduce((sum,v,i)=>sum+Math.abs(v-r[2+i])/[80,24,20,15,100][i],0);
  const risk=e.risks.filter((v,i)=>r[7+i]!==v).length/5;
  return {r,d:(score+risk)/6}
 }).sort((a,b)=>a.d-b.d||a.r[0].localeCompare(b.r[0])).slice(0,7);
 const totals=near.map(({r})=>r[12]+r[13]+r[14]);
 return {near,total:cohort.length,days:[12,13,14].map(k=>quantile(near.map(({r})=>r[k]),.5)),range:[.1,.5,.9].map(q=>quantile(totals,q))};
}
function patientHealth(e){
 const died=e.status==='Fallecido',lost=e.status==='Sin contacto',end=died?e.deathDay:90;
 const validEnd=Number.isInteger(end)&&end>=0&&end<=90;
 const pts=e.course.trim().split(/\r?\n/).map(line=>line.split(',').map(numberOrNull));
 const measured=validEnd&&pts.length>=1&&pts.every((r,i)=>r.length===2&&Number.isFinite(r[0])&&Number.isFinite(r[1])&&r[1]<=1&&r[0]>=0&&(!i||r[0]>pts[i-1][0]))&&pts[0][0]===0&&pts.at(-1)[0]===end;
 let q=null;if(!lost&&measured&&e.tariff.trim())q=pts.slice(1).reduce((sum,[t,u],i)=>sum+(t-pts[i][0])*(u+pts[i][1])/730,0);
 const knownBurden=validEnd&&[e.seqStart,e.seq,e.dw].every(Number.isFinite)&&e.seqStart>=0&&e.seq>=0&&e.seqStart+e.seq<=end&&e.dw>=0&&e.dw<=1&&e.sequela.trim()&&e.dwSource.trim();
 const yld=knownBurden?e.seq*e.dw/365:null;
 const yll=died?(e.attribution==='No'?0:e.attribution==='Sí'&&Number.isFinite(e.yll)&&e.yll>0&&e.lifeSource.trim()?e.yll:null):0;
 return {q,dal:!lost&&knownBurden&&yll!==null?yld+yll:null,yld:lost?null:yld,yll:lost?null:yll,points:!lost&&measured?pts:[],end};
}
function epText(node,text){$(node).textContent=text}
function epLabel(parent,title){const l=document.createElement('label');l.textContent=title;parent.append(l);return l}
function epField(parent,e,key,title,opts={}){
 const l=epLabel(parent,title),el=document.createElement(opts.choices?'select':opts.area?'textarea':'input');
 if(opts.choices)opts.choices.forEach(c=>el.add(new Option(c,c)));
 else if(opts.range){el.type='number';el.min=opts.range[0];el.max=opts.range[1];el.step=opts.step??'1'}
 el.value=e[key]??'';el.dataset.key=key;l.append(el);
 el.addEventListener('input',()=>{e[key]=opts.range?(el.value!==''&&el.validity.valid?el.valueAsNumber:null):el.value;refreshEp()});
 return el
}
function epMetric(label,value){const box=document.createElement('div'),v=document.createElement('strong'),l=document.createElement('span');v.textContent=value;l.textContent=label;box.append(v,l);return box}
function epTable(el,headers,rows){const table=document.createElement('table'),hd=table.createTHead().insertRow();headers.forEach(x=>{let th=document.createElement('th');th.textContent=x;hd.append(th)});const body=table.createTBody();rows.forEach(row=>{const tr=body.insertRow();row.forEach(x=>{let td=tr.insertCell();if(x instanceof Element)td.append(x);else td.textContent=x})});el.replaceChildren(table);el.classList.add('table')}
function changeEpisode(index){
 episodeIndex=index;selectedCase=index;renderTower();const e=epState[index],p=towerCases[index];const pick=$('epiPick');pick.replaceChildren();
 towerCases.forEach((x,i)=>towerButton(pick,x.name,()=>changeEpisode(i),i===index,x.color));
 $('epClock').value=towerDay;epText('epCode',e.id+' · '+e.code+' · PERFIL FICTICIO');epText('epTitle',p.name);
 const form=$('epInputs');form.replaceChildren();
 epField(form,e,'age','Edad (años)',{range:epLimits[0]});epField(form,e,'history','Antecedentes al ingreso');epField(form,e,'charlson','Charlson sin edad',{range:epLimits[3]});
 epField(form,e,'barthel','Barthel previo',{range:epLimits[4]});epField(form,e,'cfs','CFS basal',{range:[1,9]});epField(form,e,'news','NEWS2 inicial en adulto elegible',{range:epLimits[2]});epField(form,e,'sofa','SOFA inicial',{range:epLimits[1]});
 epField(form,e,'rass','RASS al ingreso UCI',{range:[-5,4]});epField(form,e,'cam','CAM-ICU al ingreso UCI',{choices:['Negativo','Positivo','No evaluable','Pendiente']});
 epField(form,e,'specific','Registro específico de la ruta',{area:true});
 epText('epRequired','Al ingreso UCI se solicita CAM-ICU con evaluación de aplicabilidad y registro de «No evaluable» si corresponde. Para ejecutar el predictor local: edad, CIE-10, SOFA y Barthel inicial. NEWS2 se documenta en adultos elegibles. Charlson sin edad caracteriza la comorbilidad. APACHE (con versión y ventana), CFS, Braden, escala de caídas y NRS-2002 completan la valoración según contexto y protocolo. El instructivo CDO v0.1 es una propuesta pendiente de aprobación.');
 const route=catalogRoutes.find(x=>x.name===routeKey[index]);epText('epRoute','Ruta '+route.name+' · '+route.scores);
 const risks=$('epRisks'), rows=generalRiskIds.map((id,i)=>{
  const [,name,score,plan,role]=catalogueRisks.find(x=>x[0]===id);
  let sl=document.createElement('select');['Pendiente','Ausente','Presente'].forEach((s,j)=>sl.add(new Option(s,j-1)));sl.value=e.risks[i];sl.setAttribute('aria-label',name+' al ingreso');sl.onchange=()=>{e.risks[i]=Number(sl.value);refreshEp()};
  let check=document.createElement('input');check.type='checkbox';check.checked=!!e.reviewed[id];check.setAttribute('aria-label','Plan revisado para '+name);check.onchange=()=>e.reviewed[id]=check.checked;
  return [name,sl,score,plan,role,'Ronda y cambio clínico',check];
 });epTable(risks,['Riesgo','Al ingreso','Evaluación','Plan de ronda','Responsable','Reevaluación','Revisado'],rows);
 const cost=$('epCostInputs');cost.replaceChildren();e.unitCosts.forEach((v,i)=>{const inp=numberField(cost,serviceNames[i]+' · COP/día',v??'',0);inp.oninput=()=>{e.unitCosts[i]=Number.isFinite(read(inp))?read(inp):null;refreshEp()}});epField(cost,e,'delay','Demora adicional UCI (días)',{range:[0,90],step:.25});
 const follow=$('epFollowInputs');follow.replaceChildren();
 epField(follow,e,'status','Estado al cierre',{choices:['Vivo a 90 días','Fallecido','Sin contacto']});
 epField(follow,e,'course','Visitas: día,utilidad',{area:true});epField(follow,e,'tariff','Tarifa o fuente de utilidad');
 epField(follow,e,'sequela','Secuela evaluada');epField(follow,e,'seqStart','Inicio de secuela (día)',{range:[0,90],step:'any'});epField(follow,e,'seq','Duración (días)',{range:[0,90],step:'any'});epField(follow,e,'dw','Peso de discapacidad',{range:[0,1],step:'any'});epField(follow,e,'dwSource','Fuente y versión del peso');
 epField(follow,e,'deathDay','Día de muerte si aplica',{range:[0,90]});epField(follow,e,'attribution','Muerte atribuible',{choices:['Sí','No','Por verificar']});epField(follow,e,'yll','Años estándar restantes',{range:[0,120],step:'any'});epField(follow,e,'lifeSource','Tabla estándar de vida');
 refreshEp()
}
function epChart(h){
 const host=$('epUtilityGraph');host.replaceChildren();
 if(!h.points.length){host.textContent='Registre la serie completa para ver la curva de utilidad.';return}
 let pts=[...h.points];if(h.end<90)pts.push([h.end,0],[90,0]);
 const floor=Math.min(0,...pts.map(p=>p[1])),left=36,bottom=116,scale=d=>left+d*280/90,y=v=>bottom-(v-floor)/(1-floor)*90;
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 340 146');svg.setAttribute('class','ep-chart');svg.setAttribute('role','img');svg.setAttribute('aria-label','Utilidad por día: '+pts.map(p=>p.join(' / ')).join(', '));
 function shape(tag,attrs,text){let el=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>el.setAttribute(k,v));if(text!==undefined)el.textContent=text;svg.append(el);return el}
 [floor,(floor+1)/2,1].forEach(v=>{shape('line',{x1:left,x2:316,y1:y(v),y2:y(v),stroke:'#d6e5e5'});shape('text',{x:2,y:y(v)+4},fmt(v,2))});
 let path=pts.map(([d,u])=>scale(d)+','+y(u)).join(' ');
 shape('polygon',{points:left+','+y(0)+' '+path+' '+scale(90)+','+y(0),fill:'#50c4ac',opacity:'.22'});
 shape('polyline',{points:path,fill:'none',stroke:'#167c76','stroke-width':3});
 pts.forEach(([d,u])=>shape('circle',{cx:scale(d),cy:y(u),r:3,fill:'#125a60'}));[0,30,60,90].forEach(d=>shape('text',{x:scale(d)-9,y:136},'D'+d));host.append(svg)
}
function refreshEp(){
 const e=epState[episodeIndex],est=similarEstimate(e,importedReference||syntheticReference),h=patientHealth(e);
 epText('epBaseline',(e.age??'—')+' años · '+e.history+' · Barthel previo '+(e.barthel??'—'));
 epText('epChip','SOFA '+(e.sofa??'—')+'   /   NEWS2 '+(e.news??'—')+'   /   Charlson '+(e.charlson??'—'));
 const validC=est&&e.unitCosts.every(v=>Number.isFinite(v)&&v>=0)&&e.delay!==null;
 const days=est?est.days.map((d,i)=>i===1&&e.delay!==null?d+e.delay:d):null;
 const sum=days&&days.reduce((s,v)=>s+v,0),cost=validC?days.reduce((s,d,i)=>s+d*e.unitCosts[i],0):null;
 const fixed=(v,n)=>Number.isFinite(v)?fmt(v,n):'Pendiente';
 $('epMetrics').replaceChildren(epMetric('Días del recorrido · suma de medianas',est&&e.delay!==null?fmt(sum,2):'Pendiente'),epMetric('Costo estimado del episodio · COP',cost===null?'Pendiente':cop(cost)),epMetric('QALY individuales · 90 días',fixed(h.q,4)),epMetric('DALY atribuibles · eventos en 90 días',fixed(h.dal,4)));
 const rows=$('epBars');rows.replaceChildren();const lane=$('epFlow');lane.replaceChildren();lane.className='ep-lane';
 if(est){
 serviceNames.forEach((name,i)=>{let l=document.createElement('i');l.style.cssText='background:'+serviceColors[i]+';flex:'+days[i];lane.append(l);let row=document.createElement('div');row.className='ep-row';let serv=document.createElement('b'),d=document.createElement('span'),c=document.createElement('b');serv.textContent=name;serv.style.color=serviceColors[i];d.textContent=(i===1&&e.delay===null?'Pendiente':fmt(days[i],2)+(days[i]===1?' día':' días'));c.textContent=validC?cop(days[i]*e.unitCosts[i]):'Pendiente';row.append(serv,d,c);rows.append(row)});
 epText('epEstimate',(importedReference?'Referencia importada':'Cohorte ficticia')+' · '+est.near.length+' de '+est.total+' casos de la ruta. Estancia total en los comparables: P10 '+fmt(est.range[0],1)+', P50 '+fmt(est.range[1],1)+' y P90 '+fmt(est.range[2],1)+' días antes de la demora adicional.');
 epTable($('epNeighbors'),['Clave','Distancia','Urgencias','UCI','Piso'],est.near.map(x=>[x.r[0],fmt(x.d,3),...x.r.slice(12)]));
 }else{epText('epEstimate','Estimación pendiente: complete los cinco datos numéricos y los cinco riesgos de ingreso; se requieren cinco comparables cerrados de la misma patología.');$('epNeighbors').replaceChildren()}
 const clock=$('epClock');clock.disabled=!est||e.delay===null;
 if(!clock.disabled){
  clock.max=Math.max(1,Math.ceil(sum)+1,Math.ceil(towerDay));clock.value=towerDay;const t=towerDay,bound=[days[0],days[0]+days[1],sum],stage=bound.findIndex(limit=>t<limit),phase=stage===-1?'Posalta':serviceNames[stage];
  const assigned=validC?days.reduce((s,v,i)=>s+Math.max(0,Math.min(v,t-(i?bound[i-1]:0)))*e.unitCosts[i],0):null;
  epText('epClockLabel','Día '+fmt(t,2)+' · '+phase);
  epText('epClockText','Plan por medianas · '+(assigned===null?'Costo pendiente':'Costo acumulado '+cop(assigned)+' COP')+'. El edificio usa este mismo reloj y los mismos días por servicio.');
 }else{epText('epClockLabel','Pendiente');epText('epClockText','Complete los datos del perfil.')}
 epChart(h);epText('epValueText','QALY = área bajo la utilidad en el tiempo. '+(h.dal===null?'DALY pendiente de información.':'DALY = '+fmt(h.yld,4)+' por discapacidad + '+fmt(h.yll,4)+' por mortalidad.'));
 epText('epMath','Resultado individual: '+fixed(h.q,5)+' QALY y '+fixed(h.dal,5)+' DALY. El componente de mortalidad, cuando aplica, incorpora la esperanza de vida estándar restante.');
 epText('epDelay',validC?'Efecto de la barrera: '+fmt(e.delay,2)+' días UCI adicionales y '+cop(e.delay*e.unitCosts[1])+' COP de costo asignado.':'Complete la referencia y los costos.');
 epLast={id:e.id,patologia:e.dx,edad:e.age,sofa:e.sofa,news2:e.news,charlson:e.charlson,barthel:e.barthel,riesgos_al_ingreso:e.risks,origen_referencia:importedReference?'CSV importado':'Demostración ficticia',dias_por_servicio:est&&e.delay!==null?days:null,costos_unitarios:e.unitCosts,costo_episodio:cost,seguimiento:e.status,qaly_90d:h.q,daly:h.dal};
 refreshLinked();
}
function parseRef(raw){
 const lines=raw.trim().replace(/^\uFEFF/,'').split(/\r?\n/),sep=lines[0].includes(';')?';':',';
 const split=l=>l.split(sep).map(v=>v.trim().replace(/^"(.*)"$/,'$1'));
 requisito(split(lines.shift()).join(',')===epHead.join(',')&&lines.length>0,'Verifique el encabezado de la plantilla.');let ids=new Set();
 return lines.map((l,i)=>{const cells=split(l),[id,dx]=cells,n=cells.slice(2).map(numberOrNull);
 requisito(cells.length===15&&/^[\w-]{1,60}$/.test(id)&&!ids.has(id)&&dxOptions.includes(dx)&&n.every(Number.isFinite)&&epLimits.every(([a,b],j)=>Number.isInteger(n[j])&&a<=n[j]&&n[j]<=b)&&n.slice(5,10).every(x=>x===0||x===1)&&n.slice(10).every(x=>x>=0)&&n.slice(10).some(x=>x>0),'Fila '+(i+2)+' inválida o repetida.');ids.add(id);return [id,dx,...n]})
}
$('epClock').oninput=()=>{towerDay=Number($('epClock').value);refreshEp()};
const catalogSel=$('epCatalog');catalogRoutes.forEach((r,i)=>catalogSel.add(new Option(r.name,i)));catalogSel.onchange=()=>{const r=catalogRoutes[+catalogSel.value];epText('epCatalogResult',r.code+' · '+r.scores)};catalogSel.onchange();
epTable($('epAllRisk'),['Riesgo o necesidad','Instrumento / señal','Responsable'],catalogueRisks.map(r=>[r[1],r[2],r[4]]));
$('epTemplate').onclick=()=>exportTable('CDO_referencia_FICTICIA.csv',epHead,syntheticReference);
$('epImport').onchange=async()=>{try{const f=$('epImport').files[0];if(!f)return;importedReference=parseRef(await f.text());epText('epImportStatus','Referencia activa: '+importedReference.length+' episodios del CSV.');refreshEp()}catch(err){epText('epImportStatus',err.message+' Se conserva la referencia anterior.')}};
$('epDemoRef').onclick=()=>{importedReference=null;$('epImport').value='';epText('epImportStatus','Cohorte ficticia restaurada.');refreshEp()};
$('epExport').onclick=()=>{const a=document.createElement('a');a.download='CDO_episodio_'+epLast.id+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify({...epLast,parametros:epState[episodeIndex]},null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
$('openPatientJourney').onclick=()=>{changeEpisode(selectedCase);ir('Trayectoria individual');window.scrollTo(0,0)};
changeEpisode(0);

ir('Trayectoria individual');document.querySelector('#nav button').addEventListener('click',()=>{if(episodeIndex!==selectedCase)changeEpisode(selectedCase)});

// Trayectoria y decisiones comunes al edificio, la ficha y los módulos de seguimiento
const strategyPairs=new Map();
function deltaHealth(a,b){return Number.isFinite(a)&&Number.isFinite(b)?a-b:null}
function showHealth(x){return Number.isFinite(x)?fmt(x,5):'pendiente'}
function stageForDays(days,t){
 let end=0;
 for(let i=0;i<days.length;i++){end+=days[i];if(t<end)return i+1}
 return 0;
}
function updateJourneys(){
 for(const e of epState){
  const estimate=similarEstimate(e,importedReference||syntheticReference);
  const valid=estimate&&Number.isFinite(e.delay);
  journeyPlans.set(e.id,valid?{days:estimate.days.map((d,i)=>d+(i===1?e.delay:0)),uciQuantiles:[.1,.5,.9].map(p=>quantile(estimate.near.map(n=>n.r[13]),p)),delay:e.delay,age:e.age}:null);
 }
}
function journeyHorizon(){
 let horizon=14;
 for(const p of journeyPlans.values())if(p)horizon=Math.max(horizon,Math.ceil(p.days.reduce((a,b)=>a+b,0)));
 return horizon;
}
function signatureOrigin(){return importedReference?'Referencia importada':'Referencia ficticia'}
function writeComparison(){
 const e=epState[episodeIndex],pair=strategyPairs.get(e.id)||{},a=pair.a,b=pair.b;
 let lines=[a?'A · '+a.name+' · '+cop(a.cost)+' COP':'A pendiente',b?'B · '+b.name+' · '+cop(b.cost)+' COP':'B pendiente'];
 if(a&&b){const dc=b.cost-a.cost, dq=deltaHealth(b.q,a.q), dd=deltaHealth(a.dal,b.dal);
 lines.push('B − A: '+fmt(b.total-a.total,2)+' días · '+cop(dc)+' COP · '+showHealth(dq)+' QALY ganados. DALY evitados: '+showHealth(dd)+'.', ratioDecision(dc,dq));
 }
 $('strategyReadout').textContent=lines.join('\n');$('toEconomics').disabled=!(a&&b);$('toBudget').disabled=!(a&&b);$('exportPlan').disabled=!(a||b);
}
function ratioDecision(dc,dq){
 if(!Number.isFinite(dq))return 'ICER pendiente de ambos QALY.';
 if(Math.abs(dq)<1e-10)return 'Igual QALY a 90 días. La decisión económica se informa por la diferencia de costo.';
 if(dq>0)return dc<0?'B tiene menor costo y mayor QALY.':cop(dc/dq)+' COP por QALY ganado.';
 return dc>=0?'B tiene mayor o igual costo y menor QALY.':'B reduce el costo y también los QALY. Revise el intercambio.';
}
function freezeStrategy(slot){
 const e=epState[episodeIndex],h=patientHealth(e),name=$('strategyName').value.trim();
 if(!name||epLast.costo_episodio===null){
 $('strategyReadout').textContent='Complete nombre, trayectoria y costo. Si falta seguimiento, los indicadores de salud quedan pendientes.';return;
 }
 const pair=strategyPairs.get(e.id)||{};pair[slot]={name,id:e.id,dx:e.dx,days:[...epLast.dias_por_servicio],total:epLast.dias_por_servicio.reduce((a,b)=>a+b,0),cost:epLast.costo_episodio,q:h.q,dal:h.dal,ly:e.status==='Sin contacto'||(e.status==='Fallecido'&&!Number.isFinite(e.deathDay))?null:(e.status==='Fallecido'?e.deathDay:90)/365,source:signatureOrigin(),scope:'Atención hospitalaria, sin costos posalta',parameters:JSON.parse(JSON.stringify(e))};
 strategyPairs.set(e.id,pair);writeComparison();
}
$('freezeA').onclick=()=>freezeStrategy('a');$('freezeB').onclick=()=>freezeStrategy('b');
$('toEconomics').onclick=()=>{
 const e=epState[episodeIndex],pair=strategyPairs.get(e.id);if(!pair?.a||!pair.b)return;
 const {a,b}=pair,dc=b.cost-a.cost,dq=deltaHealth(b.q,a.q);
 const r=[e.dx,e.id+' · '+a.name+' / '+b.name,'90 días',cop(dc),showHealth(dq),showHealth(deltaHealth(a.dal,b.dal)),showHealth(deltaHealth(b.ly,a.ly)),ratioDecision(dc,dq),a.source+' / '+b.source+' · escenario individual · solo costos hospitalarios',1,1];
 if(!ecoRows.some(x=>JSON.stringify(x)===JSON.stringify(r)))ecoRows.push(r);
 dataTable($('econTable'),ecoRows.map(x=>x.slice(0,8)));$('econOut').textContent='Comparación del episodio '+e.id+' · simulación A/B con desenlaces introducidos. Exporte el CSV para conservarla.';ir('CDO Health Economics');
};
$('toBudget').onclick=()=>{
 const pair=strategyPairs.get(epState[episodeIndex].id);if(!pair?.a||!pair.b)return;
 const volume=read($('caseVolume')),admissions=read(sup[1])*30,entered=read(sup[2]),base=sup[2].dataset.ultimo===String(entered)?Number(sup[2].dataset.base):entered;
 const delta=pair.b.days[1]-pair.a.days[1],mean=base+volume*delta/admissions;
 if(!Number.isInteger(volume)||volume<0||!Number.isFinite(mean)||!(admissions>0)||volume>admissions||mean<=0){$('strategyReadout').textContent='Revise volumen elegible, ingresos diarios y estancia presupuestada.';return}
 sup[2].dataset.base=String(base);sup[2].value=Number(mean.toFixed(5));sup[2].dataset.ultimo=sup[2].value;sup[2].dataset.esc=JSON.stringify(['episodio',pair.a.id,volume,delta]);
 $('procedencia').textContent=pair.a.id+' · '+pair.a.name+' → '+pair.b.name+' · variación UCI '+fmt(delta,2)+' días por episodio × '+volume+' episodios entre '+fmt(admissions,2)+' ingresos/mes. Estancia media: '+fmt(base,3)+' → '+fmt(mean,3)+' días.';
 ir('Presupuesto');calc();
};
$('toFollowup').onclick=()=>{
 const e=epState[episodeIndex];recKey.value=e.id;recPath.value=e.dx;recVisit.value='PosUCI 90 días';recDay.value=90;recState.value=e.status==='Fallecido'?'Fallecido':e.status==='Sin contacto'?'Sin contacto':'Vivo';
 scoreFields.forEach(f=>f.value='');recEq.value='';
 if(!visits.some(r=>r[0]===e.id&&r[2]==='Basal')&&Number.isFinite(e.barthel))visits.push([e.id,e.dx,'Basal',0,'Vivo',e.barthel,null,null,null,'']);
 renderVisits();$('recOutput').textContent+=' · Visita preparada para '+e.id+'. Registre mediciones antes de guardar.';ir('CDO Recovery Intelligence');
};
$('exportPlan').onclick=()=>{
 const e=epState[episodeIndex],a=document.createElement('a');a.download='CDO_estrategias_'+e.id+'.json';
 a.href=URL.createObjectURL(new Blob([JSON.stringify(strategyPairs.get(e.id),null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
};
function refreshLinked(){
 if(!journeyReady)return;
 updateJourneys();renderTower();writeComparison();showOutcomeMetrics();
}

const outcomeNames=['Mortalidad hospitalaria','Retorno a UCI en la hospitalización','Vivo con recuperación funcional a 90 días'];
const outHeaders=['clave_estudio','patologia','edad','sofa','news2','charlson','barthel','deterioro','tev','hda','sangrado','dependencia','fecha_ingreso','fecha_egreso','muerte_hospitalaria','retorno_uci','recuperacion_90d'];
let outcomeData=[],outSource='',outValidation=[];
function dateStamp(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s?+d/86400000:NaN}
function readOutcomes(str){
 const lines=str.trim().replace(/^\uFEFF/,'').split(/\r?\n/),sep=lines[0].includes(';')?';':',',cells=s=>s.split(sep).map(x=>x.trim().replace(/^"(.*)"$/,'$1'));
 const hdr=cells(lines.shift());requisito(hdr.join('|')===outHeaders.join('|')&&lines.length>0,'Verifique el encabezado y las filas.');
 const ids=new Set();
 return lines.map((line,k)=>{
 const r=cells(line),[id,dx]=r,values=r.slice(2,12).map(numberOrNull),dates=r.slice(12,14).map(dateStamp),y=r.slice(14).map(numberOrNull);
 requisito(r.length===17&&/^[\w-]{1,60}$/.test(id)&&!ids.has(id)&&dxOptions.includes(dx)&&epLimits.every(([l,h],i)=>Number.isInteger(values[i])&&values[i]>=l&&values[i]<=h)&&values.slice(5).every(n=>n===0||n===1)&&dates.every(Number.isFinite)&&dates[0]<=dates[1]&&y.every(n=>n===null||n===0||n===1)&&!(y[0]===1&&dates[1]-dates[0]<=90&&y[2]===1),'Fila inválida o desenlaces incompatibles en línea '+(k+2)+'.');ids.add(id);
 return {id,dx,nums:values,admit:dates[0],exit:dates[1],y}
 });
}
function outcomeNeighbors(nums,dx,rows){
 const dist=r=>nums.slice(0,5).reduce((s,v,i)=>s+Math.abs(v-r.nums[i])/[80,24,20,15,100][i],0)+nums.slice(5).filter((v,i)=>v!==r.nums[i+5]).length/5;
 return rows.filter(r=>r.dx===dx).map(r=>[dist(r),r]).sort((a,b)=>a[0]-b[0]||a[1].id.localeCompare(b[1].id)).slice(0,7).map(z=>z[1]);
}
function showOutcomeMetrics(){
 const e=epState[episodeIndex],out=$('outcomeMetrics');if(!outcomeData.length){out.textContent='';return}
 const nums=[e.age,e.sofa,e.news,e.charlson,e.barthel,...e.risks];
 if(nums.some(v=>!Number.isFinite(v))||e.risks.includes(-1)){out.textContent='Complete el perfil de ingreso.';return}
 const ns=outcomeNeighbors(nums,e.dx,outcomeData);epTable(out,['Episodio '+e.id+' · '+e.dx,'Eventos / vecinos conocidos','Frecuencia descriptiva'],outcomeNames.map((n,i)=>{
 const ys=ns.map(z=>z.y[i]).filter(v=>v!==null),sum=ys.reduce((a,b)=>a+b,0);return [n,sum+'/'+ys.length+' · '+ns.length+' vecinos totales',ys.length>=5?fmt(100*sum/ys.length,1)+' %':'Pendiente (menos de 5 conocidos)']
 }));
}
function holdoutOutcomes(rows){
 const sorted=[...rows].sort((a,b)=>a.admit-b.admit),cut=sorted[Math.floor(.75*sorted.length)].admit;
 const train=sorted.filter(r=>r.admit<cut),tests=sorted.filter(r=>r.admit>=cut),checks=outcomeNames.map(()=>({n:0,obs:0,prob:0,brier:0}));
 for(const t of tests)for(let i=0;i<3;i++){
 if(t.y[i]===null)continue;
 const ref=train.filter(r=>r.y[i]!==null&&(i===2?Math.max(r.exit,r.admit+90):r.exit)<t.admit),ns=outcomeNeighbors(t.nums,t.dx,ref);
 if(ns.length<5)continue;const prob=ns.reduce((s,r)=>s+r.y[i],0)/ns.length,c=checks[i];c.n++;c.obs+=t.y[i];c.prob+=prob;c.brier+=(prob-t.y[i])**2;
 }
 return checks.map((c,i)=>[outcomeNames[i],c.n+'/'+tests.length,c.n?fmt(100*c.prob/c.n,1)+' %':'—',c.n?fmt(100*c.obs/c.n,1)+' %':'—',c.n?fmt(c.brier/c.n,4):'—'])
}
function useOutcomes(rows,src){
 outcomeData=rows;outSource=src;outValidation=holdoutOutcomes(rows);
 $('exploreStatus').textContent=src+' · '+rows.length+' ingresos índice. Frecuencias exploratorias por vecinos; no se ha demostrado utilidad clínica. Validación temporal: el último cuarto por fecha es prueba, todas las filas de un mismo día quedan juntas.';
 showOutcomeMetrics();epTable($('outcomeHoldout'),['Prueba temporal','Evaluados / prueba','Predicho','Observado','Brier'],outValidation);
}
function demoOutcomeRows(){
 const iso=n=>new Date(Date.UTC(2024,0,1+n)).toISOString().slice(0,10);
 return syntheticReference.map((r,i)=>{const j=i%17,admission=j*20+(i%3),mort=j%7===0?1:0;return [...r.slice(0,12),iso(admission),iso(admission+Math.ceil(r[12]+r[13]+r[14])),mort,(j%5===1)?1:0,mort?0:j%8===1?'':j%3===0?0:1]});
}
$('outcomeTemplate').onclick=()=>exportTable('CDO_desenlaces_EJEMPLO.csv',outHeaders,demoOutcomeRows());
$('exploreDemo').onclick=()=>useOutcomes(readOutcomes([outHeaders,...demoOutcomeRows()].map(r=>r.join(',')).join('\n')),'EJEMPLO FICTICIO');
$('outcomeFile').onchange=async()=>{try{const f=$('outcomeFile').files[0];if(!f)return;const rows=readOutcomes(await f.text());useOutcomes(rows,'Referencia importada '+f.name)}catch(e){$('exploreStatus').textContent=e.message+' Se mantiene la referencia previa.'}};
journeyReady=true;refreshLinked();


const levelsC=[
 ['PB','Urgencias','Admisiones|Triage|Urgencias adultos|Reanimación|Respuesta rápida'],
 ['01','Diagnóstico','Imágenes diagnósticas|Tomografía (TAC)|Ecografía|Laboratorio clínico|Microbiología|Pruebas a pie de cama|Banco de sangre|Farmacia'],
 ['02','Intervención','Quirófanos|Anestesiología|Hemodinamia|Cardiología|Cirugía cardiovascular|Cirugía vascular|Neurología|Intervencionismo'],
 ['03','UCI / UCIN','UCI sepsis|UCI cardiovascular|UCI neurocrítica|UCI respiratoria|UCI quirúrgica|UCI polivalente A|UCI polivalente B|UCI crónicos|UCIN adultos|Central de monitoreo'],
 ['04','Hospitalización','Hospitalización adultos|Medicina interna|Enfermería|Gestión de camas y egresos|Trabajo social|Nutrición'],
 ['05','Recuperación','PosUCI 360|Consulta externa|Rehabilitación|Fisioterapia|Terapia respiratoria|Terapia ocupacional|Psicología|Fonoaudiología']
];
const avatarsC=[
 ['Código Sepsis','Infección con disfunción de órganos','Gota','#19735e','#dff0e5','#3a947b','#d79e74','#634734'],
 ['Código Infarto','Infarto de miocardio','Corazón','#995d30','#f8ecdc','#cf8a54','#ca946b','#5a4634'],
 ['Código ACV','Accidente cerebrovascular','Rayo','#735386','#f0eaf6','#a77fbf','#a07150','#ddd9ce'],
 ['Código TEP','Embolia pulmonar','Pulmones','#305f90','#e4edf6','#699bc4','#e6ae85','#40312a'],
 ['SDRA','Dificultad respiratoria aguda','Pulmones','#93466e','#f4e6ee','#b97a95','#cc9972','#51463b'],
 ['Posoperatorio CV','Después de cirugía cardíaca','Corazón','#846a38','#f4eddc','#b79b68','#bd8664','#9f9d8d']
];
const floorsByStage=[5,0,3,4,null],stageTitle=['PosUCI 360','Urgencias','UCI adultos','Hospitalización','Trayectoria pendiente'];
let floorC=0,patientDayKey='',targetsC=[];
function drawVoxel(c,x,y,w,h,d,front,top,side){
 c.fillStyle=front;c.fillRect(x,y-h,w,h);
 polygon(c,[[x,y-h],[x+d,y-h-d/2],[x+w+d,y-h-d/2],[x+w,y-h]],top);
 polygon(c,[[x+w,y],[x+w+d,y-d/2],[x+w+d,y-h-d/2],[x+w,y-h]],side)
}
function rectC(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function labelC(c,txt,x,y,size,col,bold=700){c.fillStyle=col;c.font=bold+' '+size+'px "Segoe UI",Arial';c.fillText(txt,x,y)}
function avatarC(c,index,x,y,s){
 const p=avatarsC[index],S=p[5],D=p[3],K=p[6],H=p[7];c.save();c.translate(x,y);c.scale(s,s);
 const b=(x,y,w,h,d,f,t,g)=>drawVoxel(c,x,y,w,h,d,f,t,g),r=(x,y,w,h,col)=>rectC(c,x,y,w,h,col);
 polygon(c,[[-15,0],[-7,-4],[15,-3],[18,0],[8,4],[-10,3]],'#40674739');
 b(-8,-1,6,10,2,'#486276','#728596','#384e5d');b(1,0,6,10,2,'#526e7c','#748995','#405968');r(-9,-1,7,3,'#344449');r(1,0,8,3,'#303e48');
 b(-8,-10,16,15,4,S,S,D);b(-13,-12,4,12,3,S,S,D);b(9,-11,4,12,3,S,S,D);r(-13,-14,4,5,K);r(9,-13,4,5,K);r(-5,-24,8,2,'#ffedc9');
 const symbols={Gota:['00100','01110','01110','11111','11111','01110'],Rayo:['00111','01110','11100','00111','00110','01100'],Pulmones:['00100','10101','11111','11011','11011','10001'],Corazón:['01010','11111','11111','01110','00100']};
 symbols[p[2]].forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='1')r(-3+i,-20+j,1.15,1.15,'#fff1b1')}));
 b(-9,-25,17,16,4,K,H,K);r(8,-40,4,15,'#60402844');r(-9,-41,17,4,H);r(-9,-38,3,6,H);
 if(index===3){r(3,-39,5,6,H);r(7,-34,2,9,H);r(10,-32,3,7,H)}else r(-6,-38,6,2,H);
 r(-6,-33,2.5,2.5,'#372f2b');r(2,-33,2.5,2.5,'#372f2b');r(-3,-28,6,1.5,index===0?'#eee0c6':'#966c52');c.restore()
}
function treeC(c,x,y,k){c.save();c.translate(x,y);c.scale(k,k);drawVoxel(c,-3,0,6,25,5,'#8b6b50','#a38c6e','#71573f');drawVoxel(c,-15,-14,26,21,10,'#78a372','#a4bf81','#608f65');drawVoxel(c,-9,-28,17,15,7,'#92b778','#b3ce91','#71a16d');c.restore()}
function ambulanceC(c,x,y,k){c.save();c.translate(x,y);c.scale(k,k);drawVoxel(c,0,0,56,21,13,'#f7f1d9','#fff7dd','#dbddc2');drawVoxel(c,56,0,19,15,11,'#ede8ce','#f7f2d9','#c5cfb6');rectC(c,58,-13,13,8,'#77a79d');rectC(c,2,-5,69,3,'#be805d');rectC(c,11,-18,4,12,'#37866f');rectC(c,7,-14,12,4,'#37866f');drawVoxel(c,37,-21,8,3,5,'#ce8064','#ecb38b','#ad6851');for(const k of [10,59]){rectC(c,k,-2,10,7,'#384a45');rectC(c,k+3,0,4,4,'#b1b9a7')}c.restore()}
function roomsC(c,n,x,y,j){
 const b=(x,y,w,h,d,f,t,g)=>drawVoxel(c,x,y,w,h,d,f,t,g),r=(x,y,w,h,col)=>rectC(c,x,y,w,h,col);
 function monitor(a){b(a+5,y,4,13,2,'#81978b','#abbeaa','#688073');b(a,y-12,19,12,3,'#3f625d','#a2b8a6','#50796f');c.beginPath();c.strokeStyle='#b9edab';c.lineWidth=1.4;c.moveTo(a+2,y-18);c.lineTo(a+6,y-18);c.lineTo(a+9,y-21);c.lineTo(a+12,y-15);c.lineTo(a+15,y-18);c.stroke()}
 if(n===1&&j%2===0){b(x,y,42,6,9,'#aabfb2','#ecf1dd','#93ad9c');b(x+3,y-5,30,33,9,'#c4d9cb','#eef3e6','#9cb7a7');r(x+9,y-32,17,19,'#698f81');r(x+12,y-29,11,13,'#48695d');b(x+11,y-7,33,4,8,'#9ebaa8','#f9f4d9','#789e89');monitor(x+53);return}
 if(n===0||n===1){b(x,y,40,15,9,'#c5b58b','#e7dbb2','#aa9977');b(x+11,y-15,16,10,3,'#54796f','#b8c8b8','#3e6056');b(x+55,y,14,14,6,'#91afa0','#d4dabc','#799781');return}
 if(n===5){for(let a=0;a<3;a++)b(x+a*13,y,13,4+5*a,8,'#c6a97c','#e6d09b','#a18b66');c.strokeStyle='#789780';c.lineWidth=3;c.beginPath();c.moveTo(x,y-22);c.lineTo(x+38,y-36);c.lineTo(x+38,y-18);c.stroke();b(x+55,y,16,10,8,'#a4b599','#e0dab6','#889c82');return}
 b(x+3,y,3,8,2,'#778b81','#a9bcb1','#667b71');b(x+36,y,3,8,2,'#778b81','#a9bcb1','#667b71');b(x,y-6,41,6,9,'#8eb7aa','#d0e9d8','#6a9b8e');b(x+3,y-12,11,4,7,'#e9ddbf','#fff1d7','#c1d0bb');r(x,y-21,3,16,'#7c9a8d');
 if(n===4)b(x+55,y,13,14,6,'#cbb491','#e5d8b6','#a59579');else monitor(x+53);
 if(n===2){r(x+13,y-49,3,13,'#779386');r(x+13,y-38,22,3,'#779386');b(x+27,y-31,15,4,4,'#b3c1a8','#fff1c7','#90a48a')}
}


function paintC(){
 const canvas=hospitalCanvas,c=canvas.getContext('2d');c.setTransform(canvas.width/1024,0,0,canvas.height/654,0,0);targetsC=[];c.translate(512,327);c.scale(cam.scale,cam.scale);c.translate(-cam.x,-cam.y);if(worldZone==='garden'){gardenDraw(c);return}
 const r=(x,y,w,h,k)=>rectC(c,x,y,w,h,k),b=(x,y,w,h,d,f,t,g)=>drawVoxel(c,x,y,w,h,d,f,t,g),p=(a,col)=>polygon(c,a,col),lab=(v,x,y,s,col,w)=>labelC(c,v,x,y,s,col,w);
 const sky=c.createLinearGradient(0,0,0,440);sky.addColorStop(0,'#d5eae6');sky.addColorStop(1,'#eff1d9');r(0,0,1024,654,sky);
 p([[0,210],[74,164],[128,179],[232,99],[319,165],[389,122],[492,196],[616,137],[677,168],[742,122],[824,176],[901,140],[1024,190],[1024,355],[0,355]],'#c8dbc8');p([[0,242],[93,204],[181,221],[271,171],[379,222],[450,187],[548,239],[672,204],[756,231],[842,185],[930,213],[1024,187],[1024,355],[0,355]],'#b5ceb9');
 for(let i=0;i<24;i++){let x=i*45-8,h=17+i*17%47;r(x,274-h,30,h,'#abc4ae');for(let k=0;k<3;k++)r(x+5+k*7,279-h,3,5,'#cbd9bf')}
 p([[0,274],[1024,252],[1024,654],[0,654]],'#d4e0c7');p([[0,541],[267,430],[1024,435],[1024,654],[0,654]],'#bfd2b5');p([[0,632],[305,518],[1024,499],[1024,565],[776,654],[0,654]],'#aab9ad');p([[0,647],[373,529],[1024,515],[1024,542],[754,654],[0,654]],'#9baca6');
 for(const [x,y,s] of [[28,459,1.1],[55,422,.8],[901,407,1.2],[952,433,.92],[979,477,.94]])treeC(c,x,y,s);
 const l=187,rr=792,g=554,h=65,d=83;p([[132,574],[276,483],[892,479],[949,533],[803,589],[201,589]],'#879e803f');b(l-12,g+8,rr-l+25,12,d,'#c4ccb6','#e8e5cb','#a4b39a');
 for(let n=0;n<6;n++){const y=g-h*n,z=y-h,mid=y-32,on=floorC===n;p([[rr,y],[rr+d,y-d/2],[rr+d,z-d/2],[rr,z]],'#8cad9f');
 for(let j=0;j<4;j++){let x=rr+6+j*18,v=x-rr;p([[x,z+6-v/2],[x+13,z-v/2],[x+13,y-15-v/2],[x,y-9-v/2]],j%2?'#a6cfbf':'#bfddcb')}
 r(l,z,rr-l,h,'#dae6d6');r(l,z+39,rr-l,24,'#c5d6c1');for(let j=0;j<8;j++){let x=l+12+j*74;r(x,z+10,54,25,'#9fbcaf');r(x+2,z+12,23,21,'#c6dfd0');r(x+29,z+12,22,21,'#b7d7c9')}
 for(let j=0;j<4;j++)roomsC(c,n,l+16+j*148,y-8,j);for(let j=0;j<=4;j++){r(l+j*150,z+2,6,h-4,'#f5f1da');r(l+j*150+6,z+2,3,h-4,'#adbfad')}
 r(l-4,y-6,rr-l+11,7,'#f9f2da');p([[rr+7,y+1],[rr+89,y-40],[rr+89,y-47],[rr+7,y-6]],'#9bb09c');if(on)r(l-4,y-4,rr-l+11,4,'#edbb60');
 r(14,mid-15,153,29,on?'#28543f':'#f7f7ea');r(14,mid-15,4,29,on?'#f2c775':'#71937b');lab(levelsC[n][0],24,mid+4,13,on?'#f8d88c':'#5a8066',800);lab(levelsC[n][1],53,mid+4,14,on?'#fff9e9':'#355641',700);
 targetsC.push({x:14,y:mid-15,w:153,h:29,n},{x:l,y:z,w:rr-l,h,n})}
 const roof=g-6*h;b(l-7,roof+4,rr-l+16,9,86,'#faf1d8','#d4e0c6','#9db29d');r(l+79,roof-47,rr-l+15,3,'#eff1d8');b(l+44,roof-10,185,28,14,'#2f5849','#8ba291','#476d57');lab('CDO  HOSPITAL',l+60,roof-18,19,'#fff7db',800);
 for(let j=0;j<3;j++){let x=l+294+j*31;b(x,roof-14,24,11,10,'#aebba6','#e8e9d1','#90a28e');for(let k=0;k<3;k++)r(x+4,roof-23+k*2.5,15,1,'#7a9181')}
 p([[643,roof-12],[686,roof-35],[784,roof-35],[741,roof-12]],'#779d82');p([[657,roof-16],[691,roof-32],[768,roof-32],[735,roof-16]],'#e4e8bd');p([[664,roof-18],[692,roof-30],[757,roof-30],[733,roof-18]],'#70967c');lab('H',706,roof-17,17,'#f8f4c7',800);b(821,roof-38,4,33,3,'#789184','#9cae9f','#667e70');b(820,roof-70,6,4,2,'#d68a5e','#efb48d','#a96b52');
 b(719,582,124,37,62,'#dadfc1','#e4e5c9','#a8b9a1');for(let k=0;k<4;k++){r(725+k*29,552,23,26,'#8fb8a9');r(726+k*29,552,2,24,'#c7d6c3')}b(709,548,144,6,64,'#849b80','#f2ecd3','#91a48b');r(716,547,4,36,'#e5e6ca');r(848,547,4,36,'#d7dec5');r(742,540,85,12,'#315e4b');lab('URGENCIAS',754,549,9,'#fff7dc',800);
 ambulanceC(c,622,583,.96);ambulanceC(c,894,542,.72);treeC(c,118,606,1.05);treeC(c,49,584,.86);treeC(c,960,582,1.2);for(let j=0;j<6;j++)p([[423+j*14,606],[430+j*14,606],[450+j*14,594],[443+j*14,594]],'#f0ebd4');
 lab('CDO   /   CALI',25,42,14,'#51715d',800);lab('Hospital de simulación',24,71,26,'#325742',650);
 const slots=[0,0,0,0,0,0];towerCases.forEach((person,i)=>{if(locationAt(person,towerDay)===0)return;const n=floorsByStage[locationAt(person,towerDay)];if(n===null)return;const pt=walkC(i,l+67+slots[n]++*86,g-h*n-9),x=pt.x,y=pt.y,on=i===selectedCase;if(on)r(x-18,y+3,42,3,'#bd8732');if(i===4&&locationAt(person,towerDay)===2){const pal=avatarsC[i];b(x-28,y-5,49,6,7,'#abc2b7','#f5eed8','#8aa99d');b(x-22,y-12,10,9,3,pal[6],pal[7],'#a77d5d');r(x-19,y-17,2,1,'#453930');b(x-10,y-12,28,5+(moving?Math.sin(performance.now()/600):0),5,'#8eb5aa','#c3dcc8','#769e90');b(x-39,y-8,9,17,3,'#6b8f86','#b7cbb9','#527a71');r(x-38,y-22,7,6,'#365553');r(x-31,y-16,11,2,'#b4d3ce');b(x+21,y-2,8,13,2,'#f7efda','#f9f4df','#bbd0bd');b(x+21,y-16,8,8,2,'#bf8e69','#6c5042','#ad805d')}else avatarC(c,i,x,y,.96);r(x+15,y-40,31,15,on?'#f4cd7c':avatarsC[i][3]);lab((liveSignals[i]||[]).find(a=>a.kind!=='model')?.mark||person.id,x+18,y-29,10,on?'#3e3825':'#fff',800);targetsC.push({x:x-15,y:y-47,w:63,h:52,i})})
guidePaint(c);
}


function textC(tag,txt){const el=document.createElement(tag);el.textContent=txt;return el}
function selectFloorC(n){
 floorC=n;const lv=levelsC[n],host=$('floorDescription'),list=document.createElement('ul');list.className='service-list';
 for(const s of lv[2].split('|'))list.append(textC('li',s));
 const ids=towerCases.filter(p=>locationAt(p,towerDay)!==0&&floorsByStage[locationAt(p,towerDay)]===n).map(p=>p.id);
 const detail=(n===1||n===2)?'Servicios de apoyo. La cama asignada se conserva durante el estudio o procedimiento.':n===5?'Seguimiento ambulatorio después del alta. '+(ids.join(', ')||'Sin contactos simulados hoy.'):'Casos simulados aquí: '+(ids.join(', ')||'ninguno')+'.';
 host.replaceChildren(textC('strong',lv[0]+' · '+lv[1]),textC('p',detail),list);
 $('buildingLegend').textContent=lv[0]+' · '+lv[1]+' · '+lv[2].split('|').slice(0,3).join(' / ');
 $('floorButtons').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));paintC()
}
function makeCardC(i){
 const p=towerCases[i],pal=avatarsC[i],b=document.createElement('button');b.type='button';b.className='avatar-card';b.dataset.index=i;b.style.setProperty('--tone',pal[3]);b.style.setProperty('--tint',pal[4]);
 const can=document.createElement('canvas');can.width=116;can.height=116;can.setAttribute('aria-hidden','true');const c=can.getContext('2d');avatarC(c,i,55,104,2.14);
 const name=document.createElement('span');name.className='case-text';const id=textC('span',p.id+' · '+pal[2].toUpperCase());id.className='case-id';const term=textC('span',pal[1]);term.className='case-explain';const mark=textC('span','›');mark.className='card-mark';mark.setAttribute('aria-hidden','true');name.append(id,textC('strong',pal[0]),term);b.append(can,name,mark);b.onclick=()=>{selectedCase=i;renderTower()};return b
}
const routeStories=[
 ['Se documentan la activación y las escalas de ingreso.','La ronda revisa cómo cambian el SOFA y los soportes.','Se prepara el regreso a casa y se revisa la autonomía.','Se compara la recuperación con el Barthel previo.'],
 ['Se registran los tiempos de la ruta de infarto.','La ronda revisa los hitos de reperfusión registrados.','Se coordina el seguimiento cardiovascular.','Se revisa la recuperación funcional.'],
 ['Se registra el inicio de los síntomas y la valoración neurológica.','Neurología sigue el examen y la función previa al ACV.','Se coordinan rehabilitación y apoyo al egreso.','Se revisa la ayuda que necesita para sus actividades.'],
 ['Se documentan la estratificación inicial y el antecedente de trombosis.','La ronda sigue la evolución respiratoria y el riesgo de sangrado.','Se revisan los pendientes y el responsable de seguimiento.','Se revisan movilidad, disnea y autonomía.'],
 ['Se registra el estado respiratorio de ingreso.','Se revisan soporte y evolución respiratoria.','Se coordina rehabilitación.','Se sigue la recuperación funcional.'],
 ['Se confirma el recorrido posoperatorio.','La ronda documenta soportes y vigilancia del sangrado.','Se coordina rehabilitación cardiovascular.','Se revisan movilidad y autonomía.']
];
function updateCampusC(){
 const i=selectedCase,p=towerCases[i],e=epState[i],stage=locationAt(p,towerDay),f=floorsByStage[stage],pal=avatarsC[i],key=p.id+'|'+towerDay+'|'+stage;
 if(key!==patientDayKey&&f!==null)floorC=f;patientDayKey=key;selectFloorC(floorC);
 $('heroPatients').querySelectorAll('button').forEach(b=>{const on=+b.dataset.index===i;b.setAttribute('aria-pressed',on);b.querySelector('.card-mark').textContent=on?'✓':'›'});
 $('towerPatients').querySelectorAll('button').forEach((b,k)=>{if([0,2,3].includes(k))b.remove()});
 $('caseTitle').textContent=pal[0];$('simDay').textContent='Día '+fmt(towerDay,2);$('storyKicker').textContent=p.id+' · '+pal[0].toUpperCase()+' · '+(e.age??'—')+' AÑOS';
 $('storyNow').textContent=stage===4?'Recorrido pendiente':stage===0?'En seguimiento PosUCI':stage===2?'En UCI adultos':'En '+stageTitle[stage].toLowerCase();
 const specific=i===0?'NEWS2 '+(e.news??'—')+' · SOFA '+(e.sofa??'—'):(e.specific||'Pendiente').replace(/\s*\(ejemplo ficticio\)/i,'').replace(/\.$/,'');
 $('storyCopy').replaceChildren(textC('span',stage===4?'Complete el perfil para estimar la trayectoria.':routeStories[i][stage===0?3:stage-1]),document.createElement('br'),textC('span','Ingreso · '+specific));
 const trail=$('storyChain');trail.replaceChildren();for(const n of [1,2,3,0]){const s=document.createElement('span');if(stage===n)s.append(textC('b',stageTitle[n]));else s.textContent=stageTitle[n];trail.append(s)}
 const plan=journeyPlans.get(p.id);let next=null,total=0;for(const days of plan?.days||[]){total+=days;if(total>towerDay+1e-8){next=total;break}}
 const mini=$('miniCase');mini.replaceChildren(textC('h4','Estancia y costo del episodio'));
 const base=textC('p',e.history+' · Charlson '+(e.charlson??'—')+' · Barthel previo '+(e.barthel??'—'));base.className='clinicalBaseline';mini.append(base);
 if(plan){const times=document.createElement('div');times.className='miniTimes';plan.days.forEach((v,k)=>{const mark=textC('span',['Urgencias','UCI','Hospitalización'][k]);mark.append(textC('b',fmt(v,2)+' d'));times.append(mark)});mini.append(times);
 const cost=e.unitCosts.every(v=>Number.isFinite(v)&&v>=0)?plan.days.reduce((sum,d,k)=>sum+d*e.unitCosts[k],0):null;
 const summary=textC('strong',cost===null?'Costo pendiente':'Costo simulado · '+cop(cost)+' COP');summary.className='moneyCase';mini.append(summary)}else mini.append(textC('span','Complete la ficha para estimar estancia y costo.'));
 const jump=$('jumpNext');jump.disabled=next===null;jump.textContent=next===null?(stage===0?'Recorrido completo':'Sin siguiente etapa'):'Ir a '+stageTitle[locationAt(p,next)]+' · día '+fmt(next,2);jump.onclick=()=>{if(next!==null){towerDay=next;renderTower()}};
 $('costUnits').textContent=unidades.map(u=>u[0]).join(' · ')
}
[0,2,3].forEach(i=>$('heroPatients').append(makeCardC(i)));
levelsC.forEach((l,i)=>{const b=textC('button',l[0]+' · '+l[1]);b.onclick=()=>selectFloorC(i);$('floorButtons').append(b)});
hospitalCanvas.onclick=ev=>{const bounds=hospitalCanvas.getBoundingClientRect(),x=(ev.clientX-bounds.left)*1024/bounds.width,y=(ev.clientY-bounds.top)*654/bounds.height;const m=[...targetsC].reverse().find(a=>x>=a.x&&x<=a.x+a.w&&y>=a.y&&y<=a.y+a.h);if(!m)return;if(m.i!==undefined){selectedCase=m.i;renderTower()}else selectFloorC(m.n)};
$('campMenu').onclick=()=>{const expanded=$('nav').classList.toggle('expanded');$('campMenu').setAttribute('aria-expanded',expanded)};
$('nav').addEventListener('click',()=>document.body.classList.toggle('campus-open',!document.querySelector('[data-tab="Torre UCI"]').hidden));

const cam={scale:1,x:512,y:327,follow:false}, movementQuery=matchMedia('(prefers-reduced-motion: reduce)');
let moving=!movementQuery.matches,frame=0,lastTick=0,liveSignals=[],lastKey='',drag=null,skipTap=false;
const positions=new Map(), homePlan=epState.map(()=> 'Casa'),baseBudget=epState.map((e,i)=>i===0?13000000:e.days.reduce((s,d,k)=>s+d*e.unitCosts[k],0));
const observed=epState.map(()=>({days:null,cost:null})), cohortDemo=readOutcomes([outHeaders,...demoOutcomeRows()].map(r=>r.join(',')).join('\n'));
const baseLimits={mort:25,gap:10},demoCalibration=holdoutOutcomes(cohortDemo);
function signalList(i){
 const e=epState[i],plan=journeyPlans.get(e.id),items=[],stage=locationAt(towerCases[i],towerDay),remaining=plan?plan.days.reduce((s,d)=>s+d,0)-towerDay:null;
 const add=(kind,title,detail,mark)=>items.push({kind,title,detail,mark});
 if(!plan)add('info','Estancia pendiente','Faltan datos o comparables para proyectar el episodio.','?');
 else{
 const days=plan.days[1],limit=plan.uciQuantiles[2],actual=observed[i].days;
 if(actual!==null&&actual>limit)add('warn','Estancia observada mayor al P90',fmt(actual,2)+' días UCI registrados frente a '+fmt(limit,2)+' días del percentil 90 de comparables.','!');
 else if(days>limit)add('warn','Estancia proyectada mayor al P90',fmt(days,2)+' días UCI proyectados frente a '+fmt(limit,2)+' días del percentil 90.','!');
 const cap=baseBudget[i],cost=e.unitCosts.every(v=>Number.isFinite(v)&&v>=0)?plan.days.reduce((s,d,k)=>s+d*e.unitCosts[k],0):null;
 if(cost===null)add('info','Costo pendiente','Complete los costos unitarios de la ficha.','?');
 if(cap!==null&&cost!==null&&cost>cap)add('warn','Proyección sobre presupuesto',cop(cost)+' COP proyectados frente a '+cop(cap)+' COP presupuestados. Diferencia de '+cop(cost-cap)+' COP.','$');
 if(cost!==null&&observed[i].cost!==null&&observed[i].cost>cost)add('warn','Costo acumulado supera la proyección',cop(observed[i].cost)+' COP registrados frente a '+cop(cost)+' COP estimados para todo el episodio.','$');
 if(stage===3&&remaining>0&&remaining<=1&&homePlan[i]==='Casa'&&e.status==='Vivo a 90 días')add('home','Posible alta a casa en 24 h','Faltan '+fmt(remaining*24,1)+' h según la trayectoria simulada. Confirmar destino y pendientes con el equipo.','⌂')
 }
 const vals=[e.age,e.sofa,e.news,e.charlson,e.barthel,...e.risks],rows=outcomeData.length?outcomeData:cohortDemo,source=outcomeData.length?outSource:'Ejemplo ficticio';
 const known=vals.every(Number.isFinite)&&!e.risks.includes(-1)?outcomeNeighbors(vals,e.dx,rows).map(r=>r.y[0]).filter(v=>v!==null):[];
 if(known.length<5)add('info','Mortalidad sin referencia suficiente',known.length+' comparables con desenlace conocido.','?');
 else{const deaths=known.reduce((s,v)=>s+v,0),rate=100*deaths/known.length;if(rate>=baseLimits.mort)add('risk','Revisar mortalidad en comparables',deaths+' de '+known.length+' fallecieron ('+fmt(rate,1)+' %). Umbral ilustrativo '+baseLimits.mort+' %. '+source+'. Frecuencia grupal exploratoria.','!')}
 const val=(outcomeData.length?outValidation:demoCalibration)[0];
 if(val&&parseInt(val[1],10)>0){const num=s=>parseFloat(String(s).replace(',','.')),pred=num(val[2]),obs=num(val[3]);if(Math.abs(pred-obs)>=baseLimits.gap)add('model','Desajuste del modelo de mortalidad','Prueba temporal de cohorte: '+val[2]+' estimado y '+val[3]+' observado ('+val[1]+' evaluados). Umbral ilustrativo '+baseLimits.gap+' puntos porcentuales. '+source+'.','Δ')}
 return items.sort((a,b)=>Number(b.kind==='home')-Number(a.kind==='home'))
}
function nextHomeDemo(){const i=selectedCase,p=journeyPlans.get(epState[i].id);if(!p||p.days[2]<=0)return;towerDay=Math.max(p.days[0]+p.days[1],p.days.reduce((s,v)=>s+v,0)-1);renderTower()}
function refreshLive(){
 liveSignals=towerCases.map((_,i)=>signalList(i));const i=selectedCase,items=liveSignals[i],box=$('signalItems');box.replaceChildren();$('caseAlerts').textContent=items.length?'Ver alertas · '+items.length:'Consultar señales del caso';
 for(const a of items){const row=document.createElement('div');row.className='signal '+a.kind;const sym=textC('b',a.mark);sym.setAttribute('aria-hidden','true');const body=document.createElement('div');body.append(textC('strong',a.title),textC('p',a.detail));row.append(sym,body);box.append(row)}
 if(!items.length)box.append(textC('p','Sin alertas activas con los datos disponibles.'));
 $('signalLabel').textContent=towerCases[i].id+' · '+avatarsC[i][0];$('capC').value=baseBudget[i]??'';$('realCostC').value=observed[i].cost??'';$('realDaysC').value=observed[i].days??'';$('destC').value=homePlan[i];$('homeDemo').disabled=!journeyPlans.get(epState[i].id)?.days[2];
 $('avatarZoom').disabled=floorsByStage[locationAt(towerCases[i],towerDay)]===null;
 $('heroPatients').querySelectorAll('button').forEach(b=>{const idx=+b.dataset.index,a=liveSignals[idx].filter(x=>x.kind!=='model')[0],v=b.querySelector('.card-mark');if(a){v.textContent=a.mark;v.title=a.title;b.setAttribute('aria-label',avatarsC[idx][0]+'. '+a.title)}else b.removeAttribute('aria-label')});
 updateGuide();syncWorld();if(cam.follow)centerPatient();paintC()
}
const clampC=(v,min,max)=>Math.max(min,Math.min(max,v));
function boundCamera(){const w=512/cam.scale,h=327/cam.scale;cam.x=clampC(cam.x,w,1024-w);cam.y=clampC(cam.y,h,654-h)}
function markerPoint(i){if(worldZone==='garden')return seatPoint(i);if(locationAt(towerCases[i],towerDay)===0)return null;const n=floorsByStage[locationAt(towerCases[i],towerDay)];if(n===null)return null;const slot=towerCases.slice(0,i).filter(p=>floorsByStage[locationAt(p,towerDay)]===n).length;return {x:254+slot*86,y:545-65*n}}
function centerPatient(){const pt=markerPoint(selectedCase);if(pt){cam.x=pt.x+8;cam.y=pt.y-23;boundCamera()}}
function zoomC(value,anchor){const old=cam.scale;cam.scale=clampC(value,1,5);if(anchor){cam.x+=(anchor.x-512)*(1/old-1/cam.scale);cam.y+=(anchor.y-327)*(1/old-1/cam.scale)}boundCamera();hospitalCanvas.classList.toggle('zoomed',cam.scale>1);$('zoomRate').textContent=Math.round(cam.scale*100)+' %';paintC()}
function screenPoint(ev){const r=hospitalCanvas.getBoundingClientRect();return{x:(ev.clientX-r.left)*1024/r.width,y:(ev.clientY-r.top)*654/r.height}}
function worldPoint(s){return{x:cam.x+(s.x-512)/cam.scale,y:cam.y+(s.y-327)/cam.scale}}
function followAvatar(){cam.follow=true;zoomC(4);centerPatient();paintC()}
function resetCam(){cam.follow=false;zoomC(1)}
function walkC(i,x,y){const t=performance.now();let pos=positions.get(i);if(!pos){pos={x,y,a:x,b:y,toX:x,toY:y,t};positions.set(i,pos)}
 if(pos.toX!==x||pos.toY!==y){pos.a=pos.x;pos.b=pos.y;pos.toX=x;pos.toY=y;pos.t=t}
 const k=moving?Math.min(1,(t-pos.t)/900):1,u=k*k*(3-2*k);pos.x=pos.a+(x-pos.a)*u;pos.y=pos.b+(y-pos.b)*u;
 return {x:pos.x+(moving?1.9*Math.sin(t/920+i):0),y:pos.y+(moving?Math.sin(t/470+i)*(k<1?2.4:.9):0)}
}
function scheduleC(){if(frame||!moving||document.hidden||!document.body.classList.contains('campus-open'))return;frame=requestAnimationFrame(t=>{frame=0;if(t-lastTick>=80){paintC();if(encounter.open)drawEncounter();lastTick=t}scheduleC()})}
function setMotion(v){moving=v;$('motionC').setAttribute('aria-pressed',v);$('motionC').textContent=v?'Pausar movimiento':'Activar movimiento';if(!v){cancelAnimationFrame(frame);frame=0}paintC();scheduleC()}
$('zoomPlus').onclick=()=>{cam.follow=false;zoomC(cam.scale*1.4)};$('zoomMinus').onclick=()=>{cam.follow=false;zoomC(cam.scale/1.4)};$('mapReset').onclick=resetCam;$('avatarZoom').onclick=followAvatar;$('motionC').onclick=()=>setMotion(!moving);
$('homeDemo').onclick=nextHomeDemo;$('destC').onchange=ev=>{homePlan[selectedCase]=ev.target.value;refreshLive()};
for(const [id,key] of [['capC','cap'],['realDaysC','days'],['realCostC','cost']])$(id).onchange=ev=>{const input=ev.target;if(!input.validity.valid){input.reportValidity();return}const v=input.value===''?null:input.valueAsNumber;if(key==='cap')baseBudget[selectedCase]=v;else observed[selectedCase][key]=v;refreshLive()};
hospitalCanvas.onwheel=e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();cam.follow=false;zoomC(cam.scale*(e.deltaY<0?1.18:1/1.18),screenPoint(e))};
hospitalCanvas.onpointerdown=e=>{skipTap=false;if(cam.scale<=1)return;const p=screenPoint(e);drag={id:e.pointerId,p,start:p};hospitalCanvas.setPointerCapture(e.pointerId)};
hospitalCanvas.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const p=screenPoint(e);if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>3)skipTap=true;if(skipTap){cam.follow=false;cam.x+=(drag.p.x-p.x)/cam.scale;cam.y+=(drag.p.y-p.y)/cam.scale;boundCamera();paintC()}drag.p=p};
hospitalCanvas.onpointerup=hospitalCanvas.onpointercancel=()=>{drag=null};
hospitalCanvas.onclick=e=>{if(skipTap){skipTap=false;return}const {x,y}=worldPoint(screenPoint(e)),a=[...targetsC].reverse().find(v=>x>=v.x&&x<=v.x+v.w&&y>=v.y&&y<=v.y+v.h);if(!a)return;if(a.i!==undefined){selectedCase=a.i;renderTower();followAvatar()}else selectFloorC(a.n)};
hospitalCanvas.onkeydown=e=>{const vector={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(vector){e.preventDefault();cam.follow=false;cam.x+=vector[0]*75/cam.scale;cam.y+=vector[1]*75/cam.scale;boundCamera();paintC()}else if(e.key==='Escape')resetCam()};
document.addEventListener('visibilitychange',scheduleC);$('nav').addEventListener('click',scheduleC);movementQuery.addEventListener('change',e=>setMotion(!e.matches));


const guideModes=['Resumen','Ruta','Costos','Riesgos','Recuperación'];
let guideMode='Resumen',guideIndex=-1;
const dxShort=['Sepsis','Infarto','ACV','TEP','SDRA','Posop. CV'];
function guideBadge(s){
 if(!s)return 'Sin avisos';
 if(s.kind==='home')return 'Casa ≤24 h';
 if(s.kind==='model')return 'Modelo';
 if(s.kind==='risk')return 'Mortalidad¹';
 if(s.kind==='info')return 'Falta dato';
 return s.mark==='$'?'Costo ↑':'Estancia ↑'
}
function guideNext(i){
 const plan=journeyPlans.get(towerCases[i].id);if(!plan)return 'Trayectoria pendiente de datos.';
 const stage=locationAt(towerCases[i],towerDay);
 if(stage===0)return afterPlace(i)==='garden'?'Ya regresó a casa. Su avatar descansa en el jardín virtual. Sigue su recuperación en PosUCI 360.':placeName(i)+'. El episodio hospitalario terminó.';
 let cutoff=0;for(const d of plan.days){cutoff+=d;if(cutoff<=towerDay+1e-8)continue;
 const next=locationAt(towerCases[i],cutoff);const dest=next===0?(homePlan[i]==='Casa'&&epState[i].status==='Vivo a 90 días'?'alta prevista a casa':homePlan[i]==='Otra institución'?'traslado previsto a otra institución':'fin previsto de hospitalización'):stageTitle[next];
 return 'Próximo paso: '+dest+' · día '+fmt(cutoff,2)+' (en '+fmt((cutoff-towerDay)*24,1)+' h).'}
 return 'Trayectoria pendiente de actualizar.'
}
function guideProjection(i){const e=epState[i],p=journeyPlans.get(e.id);return p&&e.unitCosts.every(v=>Number.isFinite(v)&&v>=0)?p.days.reduce((s,d,k)=>s+d*e.unitCosts[k],0):null}
function guidePill(cls,txt){const el=textC('span',txt);el.className='guidePill '+cls;return el}
function guidePaint(c){
 if(!liveSignals.length)return;
 towerCases.forEach((p,i)=>{const pt=positions.get(i);if(!pt||!markerPoint(i))return;
 const x=pt.x-24,y=pt.y-61,a=liveSignals[i].find(s=>s.kind!=='model'),sel=i===selectedCase;
 const bg=a?.kind==='home'?'#195742':a?.kind==='risk'?'#843b38':a?.kind==='warn'?'#754c1b':sel?'#204f42':'#415c54';
 rectC(c,x,y,81,16,bg);labelC(c,dxShort[i]+' · '+p.id,x+3,y+11,9.5,'#fff9e5',750);
 targetsC.push({x,y,w:81,h:16,i});
 });
 const pt=positions.get(selectedCase);if(!pt||!markerPoint(selectedCase))return;
 const a=liveSignals[selectedCase].find(s=>s.kind!=='model');
 const v=a?guideBadge(a).replace('¹',' en grupo'):stageTitle[locationAt(towerCases[selectedCase],towerDay)];
 c.save();const x=pt.x-23,y=pt.y-82;c.font='bold 11px Segoe UI,Arial';const w=c.measureText(v).width+14;
 rectC(c,x,y,w,17,'#fff7de');polygon(c,[[x+9,y+16],[x+16,y+16],[x+11,y+20]],'#fff7de');labelC(c,v,x+6,y+12,11,'#344d39',750);targetsC.push({x,y,w,h:17,i:selectedCase});c.restore()
}
function updateGuide(){
 const i=selectedCase,p=towerCases[i],e=epState[i],plan=journeyPlans.get(p.id),stage=locationAt(p,towerDay),all=liveSignals[i]||[],signals=all.filter(s=>s.kind!=='model');
 if(i!==guideIndex){guideMode='Resumen';guideIndex=i}
 const who=avatarsC[i],price=guideProjection(i),cost=v=>Number.isFinite(v)?cop(v)+' COP':'Pendiente';
 const face=$('guideFace').getContext('2d');face.clearRect(0,0,116,116);avatarC(face,i,52,103,2.05);
 $('guideName').textContent=p.id+' · '+who[0];$('guideWhere').textContent='Día '+fmt(towerDay,2)+' · '+placeName(i);
 const badges=$('guideBadges');badges.replaceChildren();signals.forEach(a=>badges.append(guidePill(a.kind,guideBadge(a).replace('¹',' en comparables'))));if(!signals.length)badges.append(guidePill('quiet','Sin avisos individuales activos'));
 const next=guideNext(i),body=$('guideBody');body.replaceChildren();
 const line=(title,value)=>{const row=document.createElement('div');row.className='guideRow';row.append(textC('strong',title),textC('span',value));body.append(row)};
 if(guideMode==='Resumen'){
 const main=signals.find(a=>a.kind==='risk')||signals.find(a=>a.kind==='warn')||signals[0];
 line(main?main.title:'Estado del episodio',main?main.detail:who[1]+'. '+(e.history||'Antecedentes pendientes')+'.');line('Lo que sigue',next);
 }else if(guideMode==='Ruta'){
 if(plan)line('Días previstos por servicio',['Urgencias','UCI','Hospitalización'].map((n,k)=>n+' '+fmt(plan.days[k],2)+' d').join('  /  '));
 line('Transición',next);line('Destino previsto',homePlan[i]+' · sujeto a confirmación.');
 }else if(guideMode==='Costos'){
 line('Proyección del episodio',cost(price));line('Presupuesto del caso',cost(baseBudget[i]));line('Costo acumulado registrado',cost(observed[i].cost));if(Number.isFinite(price)&&Number.isFinite(baseBudget[i]))line('Diferencia frente al presupuesto',cost(Math.abs(price-baseBudget[i]))+(price>baseBudget[i]?' por encima':price<baseBudget[i]?' por debajo':' de diferencia'));
 }else if(guideMode==='Riesgos'){
 line('Perfil de ingreso',e.history+' · NEWS2 '+(e.news??'pendiente')+' · SOFA '+(e.sofa??'pendiente')+' · Charlson '+(e.charlson??'pendiente'));
 const names=['Deterioro','Tromboembolismo','Hemorragia digestiva','Sangrado','Dependencia'];line('Riesgos marcados',names.filter((_,k)=>e.risks[k]===1).join(' · ')||'Ninguno marcado');if(e.risks.some(v=>v!==0&&v!==1))line('Valoración incompleta','Hay riesgos pendientes de registro.');
 all.filter(a=>a.kind==='model'||a.kind==='risk'||a.title.includes('Mortalidad')).forEach(a=>line(a.kind==='model'?'Señal de la cohorte':a.title,a.detail));
 }else{const h=patientHealth(e);line('Autonomía antes del ingreso','Barthel '+(e.barthel??'pendiente')+' / 100.');line('Seguimiento simulado',e.status);line('Salud a 90 días',Number.isFinite(h.q)?fmt(h.q,3)+' QALY en el horizonte de 90 días.':'QALY pendiente de datos.')}
 const modes=$('guideModes');modes.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===guideMode));
 $('heroPatients').querySelectorAll('button').forEach(b=>{const j=+b.dataset.index,s=liveSignals[j].find(a=>a.kind!=='model');let v=b.querySelector('.avBrief');if(!v){v=document.createElement('span');v.className='avBrief';b.querySelector('.case-text').append(v)}v.textContent=placeName(j)+' · '+(s?guideBadge(s).replace('¹',' en grupo'):'sin avisos individuales');b.setAttribute('aria-label',avatarsC[j][0]+'. '+v.textContent)});
}
for(const mode of guideModes){const b=textC('button',mode);b.onclick=()=>{guideMode=mode;updateGuide()};$('guideModes').append(b)}


let worldZone='hospital',lastWorldCase='',worldRoster='all',gardenSeats=[];
const afterLabel={garden:'Café del Jardín',transfer:'Egreso a otra institución',unknown:'Destino por confirmar',closed:'Seguimiento cerrado'};
function afterPlace(i){
 if(locationAt(towerCases[i],towerDay)!==0)return null;
 const e=epState[i];
 if(e.status==='Fallecido'&&Number.isFinite(e.deathDay)&&towerDay>=e.deathDay)return 'closed';
 if(homePlan[i]==='Otra institución')return 'transfer';
 if(homePlan[i]==='Casa'&&e.status==='Vivo a 90 días')return 'garden';
 return 'unknown'
}
function placeName(i){return afterLabel[afterPlace(i)]||stageTitle[locationAt(towerCases[i],towerDay)]}
function homeIds(){return towerCases.map((_,i)=>i).filter(i=>afterPlace(i)==='garden')}
const seatXY=[[235,433],[400,505],[573,429],[733,508],[846,408],[492,580]];
function seatPoint(i){const slot=homeIds().indexOf(i);if(slot<0)return null;const [x,y]=seatXY[slot];return {x,y}}
function worldPick(i){selectedCase=i;worldZone=afterPlace(i)==='garden'?'garden':'hospital';cam.follow=false;zoomC(1);renderTower()}
function worldVisit(zone){
 worldZone=zone;worldRoster=zone==='garden'?'garden':'hospital';cam.follow=false;zoomC(1);
 const ids=towerCases.map((_,i)=>i).filter(i=>zone==='garden'?afterPlace(i)==='garden':[1,2,3].includes(locationAt(towerCases[i],towerDay)));
 if(ids.length&&!ids.includes(selectedCase))selectedCase=ids[0];lastWorldCase=selectedCase+'|'+String(afterPlace(selectedCase));renderTower()
}
function firstReturn(){
 const options=towerCases.map((p,i)=>({i,day:journeyPlans.get(p.id)?.days.reduce((a,b)=>a+b,0)})).filter(o=>Number.isFinite(o.day)&&homePlan[o.i]==='Casa'&&epState[o.i].status==='Vivo a 90 días').sort((a,b)=>a.day-b.day);
 if(!options.length)return;const o=options.find(v=>v.day>towerDay+1e-8)||options[0];towerDay=o.day;worldRoster='all';worldPick(o.i)
}
function syncWorld(){
 const i=selectedCase,ap=afterPlace(i),key=i+'|'+String(ap);
 if(key!==lastWorldCase){worldZone=ap==='garden'?'garden':'hospital';lastWorldCase=key;cam.follow=false;cam.scale=1;cam.x=512;cam.y=327;$('zoomRate').textContent='100 %';hospitalCanvas.classList.remove('zoomed')}
 const garden=worldZone==='garden',stage=locationAt(towerCases[i],towerDay);
 $('placeHospital').setAttribute('aria-pressed',!garden);$('placeGarden').setAttribute('aria-pressed',garden);
 $('worldTitle').textContent=garden?'Café del Jardín':'Hospital de simulación';
 $('worldSub').textContent=garden?(homeIds().length?'Jardín virtual de quienes ya volvieron a casa.':'Aún no hay avatares aquí. Pulsa «Ver un regreso a casa».'):'Toca un piso o un paciente para explorar.';
 $('buildingLegend').textContent=garden?'Jardín virtual después del alta · seguimiento PosUCI 360':$('buildingLegend').textContent;
 $('hospital').setAttribute('aria-label',garden?'Cafetería del jardín, lugar simbólico de los pacientes que ya salieron a casa.':'Hospital simulado. Selecciona un paciente del mapa o de la lista.');
 const active=towerCases.map((_,j)=>j),indoor=active.filter(j=>[1,2,3].includes(locationAt(towerCases[j],towerDay))),soon=active.filter(j=>liveSignals[j]?.some(a=>a.kind==='home')),out=homeIds(),other=active.filter(j=>!indoor.includes(j)&&!out.includes(j));
 const groups={all:active,hospital:indoor,soon,garden:out,other};const filters=$('worldFilters');for(const b of filters.children){const id=b.dataset.filter;b.textContent=groups[id].length+' · '+b.dataset.label;b.setAttribute('aria-pressed',worldRoster===id);b.hidden=id==='other'&&!other.length}
 const list=$('worldRoster');list.replaceChildren();for(const j of groups[worldRoster]){const b=textC('button',towerCases[j].id+' '+dxShort[j]+' · '+placeName(j));b.type='button';b.setAttribute('aria-pressed',j===i);b.onclick=()=>worldPick(j);list.append(b)}
 if(!groups[worldRoster].length)list.append(textC('span','Sin pacientes en este grupo hoy.'));
 $('worldWho').textContent=towerCases[i].id+' · '+dxShort[i]+' · '+placeName(i);
 const pass=$('worldPass');pass.replaceChildren();const stops=['Urgencias','UCI','Hospitalización',ap==='transfer'?'Otra institución':ap==='closed'?'Seguimiento cerrado':homePlan[i]==='Casa'?'Casa y jardín':'Egreso'];
 const idx=[3,0,1,2,-1][stage];stops.forEach((name,k)=>{const b=textC('span',(idx>k?'✓ ':idx===k?'● ':'')+name);b.className=k===idx?'now':k<idx?'done':'';pass.append(b)});
 $('goStop').disabled=$('jumpNext').disabled;$('goStop').textContent=stage===0?'Recorrido terminado':$('jumpNext').textContent.replace(/^Ir a PosUCI 360/,homePlan[i]==='Casa'&&epState[i].status==='Vivo a 90 días'?'Ir al jardín':'Ver egreso');
 $('avatarZoom').disabled=!markerPoint(i);
 const possible=active.some(j=>homePlan[j]==='Casa'&&epState[j].status==='Vivo a 90 días'&&journeyPlans.get(epState[j].id));$('goCafeDay').disabled=!possible;
 if(ap){$('storyNow').textContent=afterLabel[ap];$('guideWhere').textContent='Día '+fmt(towerDay,2)+' · '+afterLabel[ap];$('storyCopy').textContent=ap==='garden'?'Ya salió a casa. El jardín representa su recuperación fuera del hospital.':ap==='transfer'?'El episodio terminó con traslado a otra institución.':ap==='closed'?'El seguimiento registra un fallecimiento.':'El destino o el seguimiento está pendiente de confirmar.'}
}
function gardenDraw(c){
 const R=(x,y,w,h,v)=>rectC(c,x,y,w,h,v),P=(pts,v)=>polygon(c,pts,v),B=(x,y,w,h,d,f,t,s)=>drawVoxel(c,x,y,w,h,d,f,t,s),T=(s,x,y,n,v,w)=>labelC(c,s,x,y,n,v,w);
 const sky=c.createLinearGradient(0,0,0,325);sky.addColorStop(0,'#a8ddd9');sky.addColorStop(1,'#ffedc5');R(0,0,1024,654,sky);
 R(839,45,49,49,'#ffdf92');R(830,54,66,31,'#ffdf92');
 for(const [x,y] of [[105,67],[643,55],[399,80]]){R(x,y,78,9,'#fff4d6');R(x+17,y-8,43,12,'#fff6dd')}
 P([[0,193],[83,142],[136,165],[245,110],[350,175],[430,142],[547,192],[660,128],[759,164],[863,119],[1024,171],[1024,296],[0,296]],'#91b9a2');
 P([[0,222],[109,188],[204,213],[305,166],[420,201],[540,181],[636,219],[774,168],[880,198],[1024,165],[1024,305],[0,305]],'#78a48c');
 R(0,256,1024,398,'#a6c984');P([[0,390],[1024,266],[1024,367],[0,492]],'#b4d397');P([[0,565],[1024,439],[1024,517],[0,647]],'#b5d798');
 for(let j=0;j<19;j++){const x=j*58-15;B(x,274+(j%3)*6,30,19,12,'#7caa76','#94bd81','#69976d')}
 // Terracotta path runs from the garden gate to the terrace.
 P([[0,607],[192,509],[409,493],[602,422],[798,402],[1024,308],[1024,348],[823,444],[634,465],[427,535],[216,550],[0,654]],'#ddbc8b');
 P([[0,616],[198,519],[413,502],[612,434],[806,413],[1024,323],[1024,337],[812,431],[625,452],[422,523],[205,541],[0,641]],'#efcf9e');
 for(let j=0;j<18;j++){const x=20+j*55,y=556-j*10;R(x,y,4,3,'#e5b662');R(x+6,y-2,3,3,'#f8dc91');R(x+3,y+3,2,4,'#699861')}
 // Coffee house with striped awning, pastry display and lanterns.
 B(92,352,341,14,82,'#b68c66','#ead6ac','#aa825e');B(104,337,305,125,60,'#f7deb2','#f1ddbd','#d0ad83');
 for(let j=0;j<12;j++)R(109+j*25,215,2,117,'#e6c99e');
 B(96,216,321,13,68,'#4a7367','#779785','#45695e');
 for(let j=0;j<7;j++)P([[104+j*43,200],[143+j*43,200],[196+j*43,174],[157+j*43,174]],j%2?'#7fa08b':'#8baa92');
 R(128,246,85,67,'#50796b');R(134,252,73,52,'#b5d8c4');R(167,250,5,58,'#f9e3b5');R(128,307,85,5,'#d48d63');
 R(231,246,95,61,'#526f5d');R(238,254,78,39,'#8ba58e');B(223,311,109,8,9,'#af7552','#dbab7c','#966747');
 for(let k=0;k<3;k++){R(244+k*24,285,12,7,'#e7b879');R(247+k*24,282,7,4,'#f2ce98')}
 R(349,245,40,91,'#466f61');R(355,250,28,53,'#a9cfbb');R(379,305,3,3,'#f1d38b');
 for(let j=0;j<10;j++){const x=112+j*29;P([[x,231],[x+29,231],[x+18,245],[x-11,245]],j%2?'#fff0c8':'#dd8067');R(x-11,245,29,7,j%2?'#f7ddad':'#cb725e')}
 B(155,215,188,28,6,'#315849','#72917a','#41654f');T('CAFÉ DEL JARDÍN',166,207,18,'#fff0c7',800);
 for(const x of [119,395]){R(x,248,3,9,'#78684b');R(x-3,256,9,11,'#efc269')}
 
 // Rueda panorámica en el parque vecino, con cabinas que permanecen verticales.
 const time=moving?performance.now()/1000:0;
 const wx=731,wy=175,radius=63;
 function beam(x,y,a,b,color,w){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
 beam(wx,wy,wx-33,269,'#527f78',8);beam(wx,wy,wx+33,269,'#527f78',8);R(wx-43,265,88,5,'#6e9c87');
 const rim=[];for(let k=0;k<10;k++){const ang=Math.PI*2*k/10+time*.04;rim.push([wx+radius*Math.cos(ang),wy+radius*Math.sin(ang)])}
 for(let k=0;k<10;k++){const pt=rim[k],q=rim[(k+1)%10];beam(wx,wy,...pt,'#e8c69a',2);beam(...pt,...q,'#c27862',4)}
 rim.forEach(([x,y],k)=>{beam(x,y,x,y+9,'#856b59',1.5);R(x-6,y+8,13,7,['#e7a16f','#68a49c','#dc8879'][k%3]);R(x-5,y+7,11,2,'#fff1ca')});B(wx-4,wy+4,8,8,2,'#dc9764','#f5c080','#bc815d');
 // Lechos de flores y una guirnalda a lo largo de la terraza.
 function flowers(x,y){B(x,y,49,7,12,'#b98162','#866e54','#97654c');for(let k=0;k<5;k++){let h=10+k%3*2;R(x+5+k*9,y-7-h,2,h,'#5c8b58');R(x+2+k*9,y-9-h,6,4,k%2?'#f29b8c':'#f8d982')}}
 flowers(107,355);flowers(324,354);flowers(601,560);flowers(860,490);
 B(454,339,6,88,4,'#97784f','#bea278','#7a6042');B(620,321,6,90,4,'#97784f','#bea278','#7a6042');
 for(let k=0;k<12;k++){const x=455+k*14,y=247-20*k/12+13*Math.sin(Math.PI*k/12),y2=247-20*(k+1)/12+13*Math.sin(Math.PI*(k+1)/12);beam(x,y,x+14,y2,'#7f8162',1.5);P([[x+2,y+2],[x+12,y2+2],[x+9,y+13]],['#e6a276','#87b6a6','#e7cf84','#d69091'][k%4])}
 B(427,347,25,28,4,'#b38d61','#d7ba8f','#987347');R(430,321,19,22,'#446856');R(435,329,8,5,'#f1dfac');R(443,329,3,3,'#f1dfac');R(433,337,13,1,'#c3d0aa');


 // Pond, stepping stones, play area and a garden swing.
 P([[615,310],[705,277],[826,291],[851,311],[798,342],[682,353]],'#d6d6a4');
 P([[630,311],[708,284],[821,297],[837,310],[791,333],[684,344]],'#76b7ad');
 for(const [x,y] of [[688,319],[759,307],[784,323]]){R(x,y,23,2,'#abd5c4');R(x+3,y-4,8,2,'#8fc9bd')}
 B(871,311,8,73,6,'#a57e52','#d6b886','#8f6d46');B(958,311,8,73,6,'#a57e52','#d6b886','#8f6d46');B(867,238,100,7,7,'#a8865b','#d2b183','#95734d');
 R(896,238,2,45,'#ab9472');R(928,238,2,45,'#ab9472');B(891,285,43,5,7,'#cc775c','#e3a079','#ad684f');
 function table(x,y){B(x+13,y,7,19,4,'#9e7952','#c3aa7a','#8e7152');B(x,y-18,36,5,15,'#c59968','#e1bf8a','#a37d56');R(x+12,y-28,6,5,'#fff4d8');R(x+19,y-27,3,2,'#fff4d8')}
 function seat(x,y){B(x-13,y,5,8,4,'#816c54','#a28b65','#735d47');B(x+15,y,5,8,4,'#816c54','#a28b65','#735d47');B(x-17,y-8,37,5,9,'#a17e58','#d8b47f','#8c7050');B(x-17,y-13,37,11,3,'#bc9466','#e1bb86','#9f7d56')}
 function parasol(x,y,col){R(x,y-69,4,59,'#a88760');P([[x-42,y-53],[x,y-80],[x+41,y-53],[x+30,y-47],[x-32,y-47]],col);P([[x,y-80],[x-13,y-50],[x+12,y-50]],'#fff1ca')}
 for(const [x,y] of seatXY){seat(x,y);table(x+28,y+4)}
 parasol(302,411,'#efac70');parasol(627,408,'#76b6aa');parasol(784,489,'#e89b80');
 for(const [x,y,k] of [[26,297,1.5],[45,421,1.35],[514,282,1.4],[560,258,1.1],[996,395,1.4],[928,572,1.4],[106,545,1.25],[69,592,.85]])treeC(c,x,y,k);
 for(let j=0;j<8;j++){let x=620+j*48;B(x,617-j*5,6,23,4,'#e6dbb8','#fbf1cf','#c4b798');if(j<7)R(x+4,603-j*5,47,4,'#eae1c5')}
 for(let j=0;j<20;j++){const x=18+(j*137)%985,y=365+(j*47)%242;R(x,y,3,4,'#548459');R(x-3,y-3,4,3,'#f9db8a');R(x+1,y-5,4,4,j%2?'#e98d80':'#fff0bd')}
 const t=moving?performance.now()/1000:0;
 for(const [x,y] of [[574,240],[793,369]]){const dx=x+Math.sin(t*.75+x)*5,dy=y+Math.cos(t+y)*3;R(dx-4,dy-2,4,3,'#f5b664');R(dx+1,dy-3,4,4,'#f2a276');R(dx,dy,1,3,'#755b40')}
 const ids=homeIds();targetsC=[];for(const i of ids){const seat=seatPoint(i),x=seat.x,y=seat.y-8+(moving?Math.sin(t*2+i)*.7:0),sel=i===selectedCase;
 if(sel){P([[x-26,y+4],[x-10,y-3],[x+32,y],[x+18,y+9]],'#e6b247')}
 avatarC(c,i,x,y,1.34);const label=towerCases[i].id+' · '+dxShort[i];c.font='700 12px Segoe UI, Arial';const w=c.measureText(label).width+14;
 R(x-w/2,y-81,w,20,sel?'#1d5844':'#426c5b');T(label,x-w/2+7,y-67,12,'#fff8dd',700);targetsC.push({x:x-w/2-3,y:y-84,w:w+6,h:91,i})}
}


$('placeHospital').onclick=()=>worldVisit('hospital');$('placeGarden').onclick=()=>worldVisit('garden');
$('goStop').onclick=()=>$('jumpNext').click();$('goCafeDay').onclick=firstReturn;
for(const b of $('worldFilters').children)b.onclick=()=>{worldRoster=b.dataset.filter;syncWorld()};
const originalFollow=followAvatar;followAvatar=function(){worldZone=afterPlace(selectedCase)==='garden'?'garden':'hospital';originalFollow()};
var sceneReady=false;campusCallback=()=>{updateCampusC();refreshLive();if(sceneReady)refreshEncounter()};ir('Torre UCI');renderTower();setMotion(moving);$('nav').addEventListener('click',()=>{if(document.body.classList.contains('campus-open'))renderTower()});


const encounterBook={
 consult:{title:'Visita médica',place:'Habitación',actions:['Llamar a la médica','Escuchar al paciente','Completar la visita'],captions:['El paciente descansa bajo la manta. Toca a la médica para que se acerque.','La médica saluda y pregunta cómo se siente. Toca al paciente para escucharlo.','La médica escucha al paciente y revisa el monitor. Toca la hoja de visita para cerrar.','La visita quedó registrada en este juego. El equipo continúa acompañando al paciente.']},
 vent:{title:'Respiración asistida',place:'Cuidados intensivos',actions:['Llamar a la médica','Observar el ventilador','Registrar la revisión'],captions:['R05 descansa con ayuda de un ventilador. Toca a la médica para iniciar su visita.','La médica se acerca a la cabecera. Toca el ventilador para ver cómo acompaña la respiración.','El aire recorre el circuito y el pecho sube suavemente. La médica observa al paciente y la pantalla.','La revisión terminó. El ventilador sigue acompañando la respiración de R05.']},
 surgery:{title:'En el quirófano',place:'Cirugía cardiovascular',actions:['Reunir al equipo','Encender la lámpara','Entregar a recuperación'],captions:['P06 está en la mesa de cirugía. Toca a la cirujana para reunir al equipo.','El equipo está junto al paciente. Toca la lámpara para iluminar el campo cubierto.','La cirujana trabaja junto a su ayudante mientras anestesia acompaña al paciente.','El equipo finaliza la escena y acompaña la camilla hacia recuperación.']}
};
const encounter={kind:'consult',phase:0,open:false,key:'',clock:0,last:0};
function encounterKey(){return selectedCase+'|'+towerDay+'|'+worldZone}
function setEncounter(kind,stay=false){
 const i=kind==='vent'?4:kind==='surgery'?5:stay?selectedCase:0,plan=journeyPlans.get(towerCases[i].id);
 if(!stay){if(!plan)return;towerDay=kind==='vent'?plan.days[0]:0;worldPick(i)}
 if(locationAt(towerCases[i],towerDay)===0||worldZone!=='hospital')return;
 Object.assign(encounter,{kind,phase:0,open:true,key:encounterKey(),clock:0,last:performance.now()});refreshEncounter();$('roundGame').scrollIntoView({block:'start'})
}
function sceneTargets(){return encounter.phase===0?['staff']:encounter.phase===1?[{consult:'bed',vent:'machine',surgery:'lamp'}[encounter.kind]]:encounter.phase===2?[encounter.kind==='surgery'?'bed':'notes']:[]}
function advanceScene(){if(!encounter.open||encounter.phase>=3)return;encounter.phase++;encounter.clock=0;encounter.last=performance.now();refreshEncounter()}
function refreshEncounter(){
 if(encounter.open&&encounter.key!==encounterKey())encounter.open=false;
 $('theatreBody').hidden=!encounter.open;
 $('viewBed').disabled=worldZone!=='hospital'||![1,2,3].includes(locationAt(towerCases[selectedCase],towerDay));
 if(!encounter.open)return;
 const scene=encounterBook[encounter.kind],phase=encounter.phase,pat=towerCases[selectedCase],proc=encounter.kind==='surgery';
 $('encTag').textContent=proc?'P06 · RECREACIÓN PREVIA AL POSOPERATORIO':pat.id+' · DÍA '+fmt(towerDay,2)+' · EPISODIO SIMULADO';
 $('encTitle').textContent=scene.title;$('encStory').textContent=scene.captions[phase];$('encAction').textContent=phase===3?'Volver a jugar':scene.actions[phase];
 $('encSteps').replaceChildren();scene.actions.forEach((a,j)=>{const v=textC('span',(j<phase?'✓ ':j+1+' · ')+a);v.className=j===phase?'current':j<phase?'finished':'';$('encSteps').append(v)});
 $('encCanvas').setAttribute('aria-label',scene.title+'. '+scene.captions[phase]);$('encPause').textContent=moving?'Pausar animación':'Activar animación';drawEncounter()
}
function goBackToMap(){encounter.open=false;refreshEncounter();$('hospital').scrollIntoView({block:'center'})}
$('viewBed').onclick=()=>setEncounter(selectedCase===4&&locationAt(towerCases[4],towerDay)===2?'vent':'consult',true);
$('ventPlay').onclick=()=>setEncounter('vent');$('opPlay').onclick=()=>setEncounter('surgery');$('visitPlay').onclick=()=>setEncounter('consult');
$('encAction').onclick=()=>{if(encounter.phase<3)advanceScene();else{encounter.phase=0;encounter.clock=0;refreshEncounter()}};
$('encPause').onclick=()=>{setMotion(!moving);encounter.last=performance.now();refreshEncounter()};
$('encBack').onclick=goBackToMap;
const hitBoxes={};
$('encCanvas').onclick=ev=>{const bounds=$('encCanvas').getBoundingClientRect(),x=(ev.clientX-bounds.left)*800/bounds.width,y=(ev.clientY-bounds.top)*360/bounds.height;
 for(const key of sceneTargets()){const b=hitBoxes[key];if(b&&x>=b[0]&&x<=b[0]+b[2]&&y>=b[1]&&y<=b[1]+b[3]){advanceScene();break}}};
function drawEncounter(){
 if(!encounter.open)return;
 const c=$('encCanvas').getContext('2d'),{kind,phase}=encounter,vent=kind==='vent',op=kind==='surgery',p=avatarsC[selectedCase];
 const now=performance.now();if(moving)encounter.clock+=Math.min(.15,Math.max(0,(now-encounter.last)/1000));encounter.last=now;
 const time=encounter.clock,beat=moving?Math.sin(time*2.1):0,walk=moving?Math.min(1,time/1.15):1;
 c.setTransform($('encCanvas').width/800,0,0,$('encCanvas').height/360,0,0);
 const R=(x,y,w,h,col)=>rectC(c,x,y,w,h,col),B=(x,y,w,h,d,fr,top,side)=>drawVoxel(c,x,y,w,h,d,fr,top,side),P=(pts,col)=>polygon(c,pts,col),T=(v,x,y,n,col)=>labelC(c,v,x,y,n,col,700);
 function stroke(pts,col,width){c.beginPath();c.lineJoin='round';c.lineCap='round';c.strokeStyle=col;c.lineWidth=width;pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
 function circle(x,y,r,col){c.beginPath();c.fillStyle=col;c.arc(x,y,r,0,Math.PI*2);c.fill()}
 const wall=op?'#b0cfc8':vent?'#c9e0df':'#e0e3cc';R(0,0,800,360,wall);R(0,172,800,18,op?'#77a49d':'#9ebdb1');R(0,190,800,170,'#d0d6be');
 for(let k=-3;k<14;k++)stroke([[k*90,360],[k*90+160,190]],'#c1cbb5',1);
 for(const y of [216,252,303])R(0,y,800,1,'#c1cbb5');
 // Daylight, door, plumbing rail and wall monitor stay in place as the team moves.
 B(35,157,167,106,5,'#f7f1d7','#fff6de','#abc3af');R(42,58,152,91,'#b6deda');
 P([[42,126],[81,98],[112,117],[151,89],[194,113],[194,148],[42,148]],'#85af95');R(42,141,152,6,'#a4bea0');R(115,57,5,93,'#e9efdb');
 R(290,84,296,11,'#e6e8d4');for(let k=0;k<6;k++){R(304+k*48,86,10,6,'#96aca0');R(307+k*48,87,3,4,'#f1d79f')}
 R(663,36,93,150,'#91aaa0');R(668,42,83,141,'#c3d3bd');R(679,53,60,57,'#9bbcaf');R(681,55,56,53,'#b6d8c6');R(728,125,12,4,'#708579');
 const mx=207,my=80;B(mx,my+45,70,50,5,'#304c4d','#718982','#456660');R(mx+5,my+1,60,36,'#203e41');
 const wave=[];for(let a=0;a<=54;a+=2){const q=(a+Math.floor(time*12))%28;wave.push([mx+8+a,my+18+(q===10?-8:q===12?6:0)])}stroke(wave,'#8ce9b7',2);
 // Covered patient. The same hair, skin, gown and case identifier follow the avatar.
 const roll=op&&phase===3?Math.min(walk*68,68):0;const bx=235+roll,by=256;P([[bx-33,by+12],[bx+203,by+12],[bx+242,by-7],[bx+11,by-7]],'#839b8045');
 for(const ox of [0,176]){B(bx+ox,by+1,7,29,4,'#77928b','#b0beb1','#5e786d');circle(bx+ox+4,by+3,6,'#445e59');circle(bx+ox+4,by+3,2,'#9daea0')}
 B(bx-16,by-23,207,12,28,'#8caea6','#eef2da','#739e93');B(bx-14,by-34,203,10,25,'#c8d8c6','#fff4d7','#a8bfae');B(bx-10,by-43,45,9,22,'#eee2c4','#fff4dc','#c7d1b8');
 const breathing=beat*(vent?2:1.2);B(bx+15,by-48,27,26,7,p[6],p[7],'#ab8262');R(bx+15,by-73,25,6,p[7]);R(bx+15,by-69,4,9,p[7]);R(bx+24,by-62,4,op||vent?1:2,'#463b32');R(bx+34,by-62,3,op||vent?1:2,'#463b32');R(bx+30,by-55,6,2,'#966e56');
 B(bx+45,by-42,48,19+breathing,12,p[5],p[4],p[3]);B(bx+88,by-40,83,16,15,op?'#6ca59c':'#9bbeb4',op?'#95c2b4':'#c8dec8','#749d91');
 B(bx+43,by-41,26,7,5,p[6],p[6],'#ac855e');R(bx+40,by-27,123,4,'#b3c6b5');
 if(op){B(bx+39,by-43,113,18+breathing,16,'#73a59c','#a9cfbb','#60958d')}
 function person(x,y,k,style,reach=0,stride=0){c.save();c.translate(x,y);c.scale(k,k);const surgical=style!=='doctor',coat=surgical?'#6da99c':'#f6f1dd',shade=surgical?'#4e867f':'#c6d5c5',skin=style==='assistant'?'#b6815e':'#d4a17d';
 B(-10-stride,0,8,17,4,'#476b72','#739395','#38555c');B(2+stride,0,8,17,4,'#54717a','#7e9594','#3c5c62');R(-11-stride,-1,10,4,'#405555');R(2+stride,-1,11,4,'#405555');
 B(-11,-15,23,26,5,coat,coat,shade);R(-2,-37,3,18,surgical?'#8dbbab':'#8daea0');R(4,-28,6,5,shade);
 B(-17-reach,-23,7+reach,14,3,coat,coat,shade);R(-17-reach,-24,7,5,surgical?'#c0d8c9':skin);B(13,-20,6,15,3,coat,coat,shade);
 B(-11,-42,22,22,5,skin,surgical?'#77a99a':'#665043','#b98c6b');R(-11,-64,22,5,surgical?'#70a498':'#624c40');R(-8,-54,3,2,'#37403a');R(4,-54,3,2,'#37403a');if(surgical){R(-10,-50,21,7,'#c4e0d1');R(-13,-64,26,4,'#97c4ae')}else{stroke([[-6,-40],[-7,-33],[-3,-29],[1,-32],[3,-39]],'#576e65',1.8);R(-9,-22,4,4,'#609987')}
 c.restore()}
 const nearX=op?413:332;const staffX=phase===0?573:phase===1?573-(573-nearX)*walk:nearX;const arm=phase>=2?10+4*beat:0;
 if(op){person(326+roll,188,1.02,'assistant',3);person(380+roll,184,1.06,'surgery',phase===2?7+beat*3:0)}
 person(staffX+roll,(op?236:214)+(phase===1&&walk<1?beat*2:0),1.55,op?'surgery':'doctor',arm,phase===1&&walk<1?Math.sin(time*13)*2:0);
 if(phase===2&&!op){stroke([[staffX-12,161],[staffX-13,180],[bx+56,by-64]],'#425f5c',2);circle(bx+56,by-64,3,'#769692')}
 if(phase===2&&op){stroke([[staffX-35,201],[staffX-53+beat*4,207]],'#bbcfc1',3);R(staffX-56+beat*4,204,7,4,'#edf3dc')}
 R(bx+95,by-47,66,2,op?'#5f998d':'#89b3a5');R(bx+125,by-56,27,2,op?'#b5d7c8':'#dce8d1');
 stroke([[bx+54,by-21],[bx+54,by-32],[bx+163,by-32],[bx+163,by-21]],'#78988f',3);
 if(vent){
 const vx=142,vy=224;B(vx+10,vy+23,8,30,5,'#819b96','#a9bcae','#68877e');B(vx-3,vy+26,38,5,8,'#72958c','#a7bcb0','#5a7a71');B(vx-9,vy-2,54,54,6,'#769d95','#e0eada','#638980');R(vx-4,vy-51,44,29,'#234b50');
 const trace=[];for(let j=0;j<39;j++)trace.push([vx-2+j,vy-38-6*Math.sin(j/6+time*2)]);stroke(trace,'#8fddc5',2);R(vx,vy-16,17,5,'#e1eacf');circle(vx+30,vy-13,4,'#f1ce8e');
 const tubing=[[vx+42,vy-15],[vx+58,vy-15],[vx+65,vy-5],[vx+81,vy-5],[bx+14,by-54],[bx+30,by-54]];stroke(tubing,'#648f94',7);stroke(tubing,'#c7e3df',3);
 if(phase>=2){const f=(time*.6)%1,seg=Math.min(4,Math.floor(f*5)),u=f*5-seg,a=tubing[seg],b=tubing[seg+1];circle(a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,3,'#318e96')}
 }
 if(op){R(367,0,7,38,'#78998e');stroke([[370,36],[337,54],[314,49],[300,65]],'#729186',6);B(265,79,64,10,15,'#89a79b','#dce7ce','#728f83');R(267,78,59,4,phase>=2?'#fff2a8':'#dadfbd');if(phase===2)P([[268,82],[326,82],[412,192],[223,192]],'#fff4b331')}
 B(559,258,61,6,14,'#86a59a','#e1e3ca','#708f83');B(567,289,5,31,3,'#83a197','#bac9b6','#718c80');B(608,289,5,31,3,'#83a197','#bac9b6','#718c80');R(572,246,27,6,'#f7f3dd');R(577,245,17,2,'#8eaa9a');
 if(kind==='consult'&&phase===2){R(138,132,157,26,'#fff8db');P([[249,158],[262,158],[259,168]],'#fff8db');T(selectedCase===0?'Me siento débil.':'Estoy cansado.',149,150,13,'#365c48')}
 if(!op&&phase===2){B(staffX-32,183,25,11,2,'#d9cc98','#f4ebc9','#ac9e76');R(staffX-27,174,12,2,'#84a18a')}
 const bounds={staff:[staffX-38,130,76,112],bed:[bx-19,171,226,91],machine:[124,162,78,96],lamp:[255,36,92,57],notes:[550,226,86,66]};Object.assign(hitBoxes,bounds);
 const names={staff:op?'Cirujana':'Médica',bed:'Paciente',machine:'Ventilador',lamp:'Lámpara',notes:'Hoja de visita'};
 for(const key of sceneTargets()){const b=bounds[key],px=b[0]+b[2]/2,py=b[1]-7;const name=names[key];c.font='bold 13px Arial';const w=c.measureText(name).width+24;R(px-w/2,py-18,w,19,'#234e43');P([[px-4,py],[px+4,py],[px,py+6]],'#234e43');T(name,px-w/2+12,py-4,13,'#fff3c7');hitBoxes[key]=[Math.min(b[0],px-w/2),py-18,Math.max(b[2],w),b[3]+27]}
 R(0,312,800,48,'#264e43');T(towerCases[selectedCase].id+'  /  '+dxShort[selectedCase],18,340,16,'#fff1cd');const loc=op?'Quirófano · recreación':stageTitle[locationAt(towerCases[selectedCase],towerDay)];T(loc,485,340,15,'#d8e8d7')
}

sceneReady=true;firstReturn();

const atlasServices={
 ed:['Urgencias','El equipo recibe al paciente. Enfermería hace la primera valoración y el médico lo examina.'],
 scan:['Imágenes','Aquí se toman imágenes que ayudan al equipo a entender qué está pasando.'],
 cath:['Hemodinamia','Cardiología usa imágenes para estudiar los vasos del corazón y realizar el procedimiento indicado.'],
 or:['Cirugía','El equipo quirúrgico atiende al paciente en una sala preparada para el procedimiento.'],
 icu:['UCI','Un equipo vigila al paciente de forma continua y le da el soporte que necesita.'],
 ward:['Hospitalización','El paciente continúa sus cuidados en una habitación y el equipo prepara la salida.'],
 cafe:['Café del Jardín','Aquí se reúnen virtualmente los avatares que salieron a casa. Desde aquí se organiza el seguimiento ambulatorio.'],
 out:['Otro destino','El episodio hospitalario terminó. El destino registrado determina su seguimiento.']
};
const atlasCases=[
 {i:0,id:'S01',name:'Código Sepsis',short:'Sepsis',color:'#14846f',step:'valor',visit:'El equipo revisa el foco de infección y los resultados iniciales.'},
 {i:1,id:'I02',name:'Código Infarto',short:'Infarto',color:'#b36635',step:'cath',visit:'Cardiología valora al paciente y lo acompaña a hemodinamia en este ejemplo.'},
 {i:2,id:'A03',name:'Código ACV',short:'ACV',color:'#82539b',step:'scan',visit:'Neurología revisa los síntomas y acompaña la evaluación con imágenes.'},
 {i:3,id:'T04',name:'Código TEP',short:'TEP',color:'#3a76a2',step:'scan',visit:'El equipo evalúa la respiración y revisa las imágenes con radiología.'},
 {i:6,id:'C07',name:'Síndrome de Cushing',short:'Cushing',color:'#99753b',step:'valor',visit:'Medicina interna y endocrinología revisan los antecedentes y los estudios del paciente.'},
 {i:4,id:'R05',name:'SDRA',short:'SDRA',color:'#994b72',step:'valor',visit:'El equipo revisa cómo está respirando el paciente.'},
 {i:5,id:'P06',name:'Posoperatorio cardiovascular',short:'Posop. CV',color:'#697e52',step:'or',visit:'El equipo realiza la entrega del paciente después del procedimiento.'}
];
const atlasById=Object.fromEntries(atlasCases.map(a=>[a.id,a]));
const cushingProfile={dx:'Cushing',age:46,sofa:1,news:2,charlson:1,barthel:95,risks:[0,1,0,0,0]};
let atlasId='I02',atlasHour=0,atlasTurn=.33,atlasZoom=1,atlasFocus=null,atlasMarkers=[],atlasRooms=[],atlasTicks=0,atlasSession={},atlasSelectedService=null;
const atlasBudget=()=>{const a=atlasById[atlasId];return a.i<6?epState[a.i].unitCosts:[450000,1800000,750000]};
function atlasPlan(a){
 if(a.i<6)return journeyPlans.get(a.id)?.days||null;
 return importedReference?similarEstimate(cushingProfile,importedReference)?.days||null:null
}
function atlasHours(a){const v=atlasPlan(a);return v?v.map(x=>x*24):a.i===6?[12,0,72]:null}
function atlasDest(a){if(a.i===6)return 'cafe';return homePlan[a.i]==='Casa'&&epState[a.i].status==='Vivo a 90 días'?'cafe':'out'}
function atlasItinerary(a){
 const days=atlasHours(a);if(!days)return [];
 const [ed,icu,ward]=days,end=ed+icu+ward,A=[];const e=(h,room,bed,title,desc)=>A.push({h,room,bed,title,desc});
 if(ed>0){
 e(0,'ed','ed','Llegada a urgencias',atlasServices.ed[1]);
 e(ed*.2,'ed','ed','El médico lo valora',a.visit);
 if(['scan','cath','or'].includes(a.step))e(ed*.45,a.step,'ed',a.step==='cath'?'Visita a hemodinamia':a.step==='scan'?'Visita a imágenes':'Visita a cirugía',atlasServices[a.step][1]+' Conserva su estancia en urgencias.');
 else e(ed*.5,'ed','ed','Atención en urgencias',a.visit);
 }
 if(icu>0)e(ed,'icu','icu','Ingreso a UCI',atlasServices.icu[1]);
 if(ward>0)e(ed+icu,'ward','ward','Ingreso a hospitalización',atlasServices.ward[1]);
 const dest=atlasDest(a);e(end,dest,null,dest==='cafe'?'Alta a casa':'Salida del hospital',atlasServices[dest][1]);
 return A
}
function atlasEntries(id){return atlasSession[id]||[]}
function atlasRecordState(id){const log=atlasEntries(id);let bed=null,room=null;const totals={ed:0,icu:0,ward:0};let at=0;
 for(const e of log){if(bed)totals[bed]+=e.h-at;at=e.h;
 if(['ed','icu','ward'].includes(e.type)){bed=e.type;room=bed}
 else if(e.type==='return')room=bed;
 else if(['scan','or','cath'].includes(e.type))room=e.type;
 else{bed=null;room=e.type}}
 return {bed,room,totals,at}
}
function atlasCurrent(a){const shift=globalThis.CdoRoundQueue?.atlasState(a.id);if(shift)return shift;
 const m=missionState(a);if(m)return m;
 const entries=atlasEntries(a.id);if(entries.length){const v=atlasRecordState(a.id);return {...v,record:true,h:v.at,title:atlasServices[v.room][0],desc:atlasServices[v.room][1]}}
 const list=atlasItinerary(a);return {...(list.filter(e=>e.h<=atlasHour+1e-7).at(-1)||{room:null,bed:null,title:'Trayectoria pendiente',desc:'Faltan datos comparables para este episodio.'}),record:false}
}
function atlasAllowed(id){
 const s=atlasRecordState(id);if(!s.room)return ['ed'];if(!s.bed)return [];
 if(s.room!==s.bed)return ['return'];
 return ['scan','cath','or','icu','ward','cafe','out'].filter(t=>t!==s.bed)
}
function atlasPersist(){try{sessionStorage.setItem('cdo-movimientos-demo-v1',JSON.stringify(atlasSession))}catch{}}
function atlasLoad(){try{const saved=JSON.parse(sessionStorage.getItem('cdo-movimientos-demo-v1')||'{}');for(const a of atlasCases){const rows=saved[a.id];if(!Array.isArray(rows))continue;for(const e of rows){const old=atlasEntries(a.id);if(!Number.isFinite(e.h)||e.h<(old.at(-1)?.h??0)||!atlasAllowed(a.id).includes(e.type))break;atlasSession[a.id]=[...old,{h:e.h,type:e.type}]}}}catch{}}
const atlasMoveName=t=>t==='return'?'Regresar a la cama asignada':t==='cafe'?'Egreso a casa · seguimiento':t==='out'?'Egreso a otro destino':atlasServices[t][0];
function atlasSave(){const a=atlasById[atlasId],h=$('atlasTime').valueAsNumber,t=$('atlasMove').value;
 if(!Number.isFinite(h)||h<0||h<(atlasEntries(a.id).at(-1)?.h??0)||!atlasAllowed(a.id).includes(t)){$('atlasMsg').textContent='Revisa el movimiento y la hora. Debe ser igual o posterior al último registro.';return}
 atlasSession[a.id]=[...atlasEntries(a.id),{h,type:t}];atlasPersist();atlasSelectedService=null;atlasFocus=null;atlasUI();$('atlasMsg').textContent='Movimiento guardado para '+a.id+'.'
}
function atlasNext(){
 const a=atlasById[atlasId];if(atlasEntries(a.id).length)return;
 const n=atlasItinerary(a).find(e=>e.h>atlasHour+1e-7);if(n){atlasHour=n.h;atlasSelectedService=null;atlasUI()}
}
function atlasPick(id){atlasStop();atlasId=id;atlasSelectedService=null;atlasFocus=null;atlasUI()}
function atlasUI(){
 const a=atlasById[atlasId],v=atlasCurrent(a),log=atlasEntries(a.id),plan=atlasPlan(a),list=atlasItinerary(a),next=list.find(e=>e.h>atlasHour+1e-7);
 $('atlasClock').textContent='Hora '+fmt(atlasHour,1)+' del ejemplo';$('atlasNext').disabled=v.record||!next;$('atlasNext').textContent=next&&!v.record?'Siguiente: '+next.title:'Recorrido '+(v.record?'registrado':'completo');
 for(const b of $('atlasCases').children)b.setAttribute('aria-pressed',b.dataset.id===a.id);
 $('atlasPlace').textContent=a.id+' · '+a.name;$('atlasAction').textContent=v.title;$('atlasNarr').textContent=v.desc;
 $('atlasMode').textContent=v.roundQueue?'TURNO SIMULADO · '+fmt(v.h,1)+' h':v.record?'REGISTRO · HORA '+fmt(v.h,1):a.i===6&&!plan?'GUION ILUSTRATIVO':'RECORRIDO SIMULADO';
 const where=v.room?atlasServices[v.room][0]:'Pendiente';$('atlasBed').textContent=v.bed&&v.bed!==v.room?'Ubicación: '+where+' · cama asignada: '+atlasServices[v.bed][0]:v.room==='cafe'?'Fuera del hospital · seguimiento ambulatorio':where;
 const itinerary=$('atlasTrail');itinerary.replaceChildren();
 if(v.record){for(const r of log){itinerary.append(textC('span','h '+fmt(r.h,1)+' · '+atlasMoveName(r.type)))}}
 else for(const n of list){const b=textC('button','h '+fmt(n.h,1)+' · '+n.title);b.setAttribute('aria-pressed',v.h===n.h);b.onclick=()=>{atlasHour=n.h;atlasSelectedService=null;atlasUI()};itinerary.append(b)}
 const tab=$('atlasLOS');tab.replaceChildren();const rates=atlasBudget(),obs=atlasRecordState(a.id);
 for(const [j,id] of ['ed','icu','ward'].entries()){
 const tr=document.createElement('tr');const cost=plan&&Number.isFinite(rates[j])?cop(plan[j]*rates[j]):'Pendiente';for(const val of [atlasServices[id][0],plan?fmt(plan[j],2)+' d':'Pendiente',cost,missionStage>=0&&a.id==='S01'&&plan?fmt([plan[0]*24,plan[1]*24+4,0][j],2)+' h':log.length?fmt(obs.totals[id],2)+' h':'—'])tr.append(textC('td',val));tab.append(tr)}
 $('atlasMethod').textContent=(!plan&&a.i===6?'Cushing usa un guion de 12 h en urgencias y 3 días en piso. Predicción pendiente de una cohorte comparable. ':'')+'Costos proyectados en COP. Las horas registradas se cierran en cada movimiento; las visitas a procedimientos cuentan en el servicio que conserva la cama.';
 const moves=$('atlasMove');moves.replaceChildren();for(const t of atlasAllowed(a.id))moves.add(new Option(atlasMoveName(t),t));$('atlasAdd').disabled=!atlasAllowed(a.id).length;$('atlasTime').value=String(log.at(-1)?.h??0);$('atlasUndo').disabled=!log.length;$('atlasMsg').textContent='';
 const cohort=atlasCases.filter(x=>atlasCurrent(x).room==='cafe');$('atlasClub').textContent=cohort.length?cohort.map(x=>x.id+' · '+x.short).join('   /   '):'Todavía no hay egresos a casa.';
 $('atlasDept').textContent=atlasSelectedService?atlasServices[atlasSelectedService].join(' · '):'Toca una sala para saber qué ocurre allí.';
 $('atlasOpen').disabled=a.i===6;atlasExplore();missionRefresh();atlasCohort();drawAtlas()
}

let atlasNight=false,atlasPlaying=false,atlasTimer=0;
const atlasZones={ed:[0,0,11],scan:[0,1,3.5],cath:[3.55,1,3.65],or:[7.25,1,3.75],icu:[0,2,11],ward:[0,3,11],cafe:[14,0,6]};
function drawAtlas(){
 const c=$('atlasMap').getContext('2d'), W=1050,H=535,k=42*atlasZoom;
 const yaw=atlasTurn, focus=atlasFocus||[10,0,1], pulse=Math.sin(atlasTicks*.0019);
 const P=(x,y,z)=>[W/2+k*((x-focus[0])*Math.cos(yaw)+(z-focus[2])*Math.sin(yaw)),(atlasFocus?H*.56:414)+k*((x-focus[0])*Math.sin(yaw)*.32-(z-focus[2])*Math.cos(yaw)*.32-(y-focus[1]))];
 const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill()};
 const face=(ps,col)=>poly(ps.map(p=>P(...p)),col);
 function box(x,y,z,w,h,d,f,t='#eff4df',r='#739a91'){
 const X=x+w,Y=y+h,Z=z+d;
 face([[X,y,z],[X,y,Z],[X,Y,Z],[X,Y,z]],r);
 face([[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]],f);
 face([[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]],t)}
 function sign(x,y,z,msg,bg,sz=12,anchor='left'){const [X,Y]=P(x,y,z);c.font='700 '+sz+'px sans-serif';let w=c.measureText(msg).width+12;let left=anchor==='center'?X-w/2:X;c.fillStyle=bg;c.fillRect(left,Y-sz,w,sz+7);c.fillStyle='white';c.fillText(msg,left+6,Y+1);return [left,Y-sz,w,sz+7]}
 const scale=atlasZoom,clock=atlasTicks*.001;
 const grad=c.createLinearGradient(0,0,0,H);grad.addColorStop(0,atlasNight?'#142d49':'#acd7e3');grad.addColorStop(.55,atlasNight?'#617995':'#f4eacf');grad.addColorStop(1,atlasNight?'#8ba99b':'#c8dbaa');c.fillStyle=grad;c.fillRect(0,0,W,H);
 if(atlasNight){for(let i=0;i<68;i++){c.fillStyle=i%2?'#e9e9d4':'#a3c3cf';c.fillRect((i*173)%W,(i*77)%178,2,2)}}c.fillStyle=atlasNight?'#ededdc':'#fff2c9';c.beginPath();c.arc(870,75,34,0,Math.PI*2);c.fill();
 for(let j=0;j<2;j++){const pts=[[0,280]];for(let i=0;i<=22;i++)pts.push([i*52,156+j*43+Math.sin(i*.86+j)*29+Math.cos(i*1.47)*12]);pts.push([1100,330],[0,330]);poly(pts,atlasNight?(j?'#829c98':'#728b92'):(j?'#b7d2bc':'#ccddd0'))}
 box(-1.5,-.45,-2.75,23.6,.43,9,'#90aa87','#bdcf9c','#849e81');
 box(-1.3,-.025,-1.9,23,.07,1.12,'#c4aa84','#f1d9ab','#beaa8b');
 for(let i=0;i<23;i+=.8)box(i,.05,-1.45,.39,.015,.08,'#fff4db','#fff4db');
 for(let i=0;i<11;i++){const x=12.6+i*.68;box(x,.02,4.05,.32,.14,.32,'#608d65','#88ae71');box(x+.07,.15,4.1,.10,.1,.12,'#d98876','#f3b293')}
 const tree=(x,z,h=1.35)=>{box(x,0,z,.19,h,.22,'#947557','#ad8d65');box(x-.48,h*.59,z-.38,1.12,.95,1.12,'#579774','#88b87b','#477e66');box(x-.3,h*.59+.87,z-.23,.78,.5,.83,'#77a96f','#9dc47f','#56895e')};
 for(const x of [-.9,4,7,12,16,20.7])tree(x,4.65);
 function staff(x,y,z){const [X,Y]=P(x,y,z);c.save();c.translate(X,Y);c.scale(scale,scale);const r=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};r(-6,-11,5,11,'#476276');r(2,-11,5,11,'#476276');r(-8,-24,17,15,'#f5f7eb');r(-2,-23,4,9,'#36a3a2');r(-6,-36,13,13,'#bd845e');r(-7,-37,15,4,'#1c716e');r(-4,-30,11,5,'#b5e4db');r(7,-20+Math.round(pulse*2),8,4,'#e5b598');c.restore()}
 function bed(x,y,z){box(x,y+.15,z,1.4,.24,.75,'#718f96','#aabec0');box(x,y+.39,z,1.4,.13,.75,'#c1d1c6','#fbf2d8');box(x+.4,y+.52,z,1,.09,.75,'#66a599','#93c9b1');box(x+.05,y+.53,z+.13,.31,.13,.51,'#f1e9d3','#ffffee')}
 function monitor(x,y,z){box(x,y,z,.24,.5,.23,'#769396');box(x-.2,y+.49,z,.7,.53,.18,'#2c525b','#aac1bc');const [X,Y]=P(x-.13,y+.73,z);c.strokeStyle='#8ad9ae';c.lineWidth=1.6;c.beginPath();[[0,0],[4,0],[6,-4],[9,4],[11,-1],[16,-1]].forEach(([a,b],i)=>i?c.lineTo(X+a*scale,Y+b*scale):c.moveTo(X,Y));c.stroke()}
 atlasMarkers=[];atlasRooms=[];
 const cohort={};for(const a of atlasCases){const v=atlasCurrent(a);(cohort[v.room]??=[]).push(a)}
 function occupants(key,x,y,w,z=0.1){
 let arr=cohort[key]||[];arr.forEach((a,j)=>{let ax=x+.49+(j+.35)*(w-.85)/Math.max(arr.length,2);let [X,Y]=P(ax,y+.12,z);
 let s=.67*scale;const active=a.id===atlasId;
 if(active){c.fillStyle='#fff3cd';c.beginPath();c.arc(X,Y-16*scale,20*scale,0,Math.PI*2);c.fill();poly([[X-5*scale,Y-44*scale],[X+5*scale,Y-44*scale],[X,Y-38*scale]],'#bc641f');c.strokeStyle='#f7bc42';c.lineWidth=3;c.beginPath();c.ellipse(X,Y+1,15*scale,4*scale,0,0,Math.PI*2);c.stroke()}
 avatarC(c,a.i%6,X,Y+Math.sin(clock*2+j)*1.2,s);
 if(a.id==="S01"&&missionStage>=0&&missionStage<2)sign(ax,y+.98,z,"⌛ 4 h","#93571d",11*scale,"center");
 const size=Math.max(10,11*scale);c.font='700 '+size+'px sans-serif';const tw=c.measureText(a.id).width+7;c.fillStyle=active?'#8e4525':'#24575a';c.fillRect(X-tw/2,Y+3,tw,size+3);c.fillStyle='#fff';c.fillText(a.id,X-tw/2+3,Y+size+3);atlasMarkers.push([X-15*scale,Y-39*scale,30*scale,55*scale,a.id]);})}
 const floors=[['ed'],['scan','cath','or'],['icu'],['ward']], hues={ed:'#a7513e',icu:'#156267',ward:'#467b64',scan:'#657a94',cath:'#835b61',or:'#48778a'};
 for(let fl=0;fl<4;fl++){
 const y=fl*1.78;box(-.08,y,0,11.2,.16,3.65,'#536f70','#e1e5ce','#8ca398');
 for(const key of floors[fl]){
 const [x,,w]=atlasZones[key],col=hues[key];box(x,y+.16,3.15,w,1.46,.32,'#dfebdc','#e7eeda','#99b0a4');
 for(let q=.23;q<w-.5;q+=1.24){box(x+q,y+.65,3.10,.85,.72,.03,atlasNight?'#f4cf91':'#94c2c4','#bad9d4');box(x+q+.4,y+.64,3.05,.04,.74,.05,'#e6f0e3')}
 box(x,y+.16,.1,.11,1.5,3.23,'#acbdb0','#dae2c9');
 if(key==='ward'||key==='icu'){for(const d of [1.25,4.55,8.35]){bed(x+d,y+.16,1.25);if(key==='icu')monitor(x+d+1.5,y+.16,1.6)}}
 if(key==='ed'){box(6.9,y+.18,1.65,2.6,.6,.72,'#7dada1','#e4e4c9');bed(1.1,y+.17,1.3)}
 if(key==='or'){bed(x+1,y+.18,1.25);box(x+.9,y+1.18,1.6,1.25,.15,.6,'#f5e4b2','#fff2c9');}
 if(key==='scan'||key==='cath'){bed(x+.65,y+.17,1.3);const [X,Y]=P(x+1.05,y+.9,1.72);c.strokeStyle=key==='scan'?'#779492':'#8e929b';c.lineWidth=7*scale;c.beginPath();c.arc(X,Y,13*scale,key==='scan'?0:.5,Math.PI*2-.15);c.stroke()}
 staff(x+w-.63,y+.17,1.35);
 
 const A=P(x,y+1.55,.1),B=P(x+w,y,.1);atlasRooms.push([A[0],A[1],B[0]-A[0],B[1]-A[1],key]);occupants(key,x,y+.19,w)
 }}
 box(-.15,7.12,-.05,11.45,.24,3.78,'#326963','#d2dac1','#78978c');
 box(.35,7.36,2.45,5.35,.54,.47,'#245956','#96b5a5');sign(.5,7.49,2.40,'✚   CLÍNICA DE OCCIDENTE','#245956',13*scale);
 box(8.25,7.36,1.52,1.7,.34,1.18,'#a2b6a9','#d1dcce');
 for(const [key,[x,fl,w]] of Object.entries(atlasZones)){if(key!=='cafe')sign(x+.15,fl*1.78+1.36,-.05,atlasServices[key][0].toUpperCase()+(demoServices.includes(key)?'  '+atlasCases.filter(a=>atlasCurrent(a).bed===key).length+'/'+({ed:8,icu:8,ward:10}[key]):''),atlasSelectedService===key?'#ab5d24':hues[key],Math.max(10,11*scale))}
 // Café abierto al jardín
 box(14,.02,.2,5.8,.17,3.55,'#b8966d','#e8cf9f');box(14.1,.19,3.15,5.55,2.22,.26,'#f4ddb0','#f4e8c9');box(14.1,.19,.5,.14,2.16,2.8,'#ac8057','#d6b888');
 for(const x of [14.8,16.65,18.45])box(x,.65,3.1,1,.99,.05,'#799e99','#acbeb0');
 box(13.92,2.42,.4,6.05,.24,3.2,'#a55f48','#ce8b68','#9a6b51');
 for(let i=0;i<12;i++)box(14+i*.49,2.2,-.1,.49,.2,1,i%2?'#fbdfac':'#b9674c',i%2?'#f8e6bd':'#ce8262');
 sign(16.55,2.78,1.26,'CAFÉ DEL JARDÍN','#8a4938',14*scale,'center');
 for(const x of [15,17.6]){box(x,.16,1.15,.15,.48,.19,'#77604a');box(x-.36,.64,.88,.88,.11,.72,'#9b7553','#d6b481');box(x+.68,.16,1,.49,.38,.51,'#849564','#aac288')}
 occupants('cafe',13.8,.19,6.3,-.28);const cc=P(14,2.38,-.12),cd=P(20,0,-.12);atlasRooms.push([cc[0],cc[1],cd[0]-cc[0],cd[1]-cc[1],'cafe']);
 for(const x of [12.35,20.25])tree(x,.6,1.65);
 // Coche de urgencias en la entrada
 box(.4,.23,-2.58,1.88,.61,.69,'#edead4','#fff9dd','#bdc8bc');box(.45,.84,-2.45,1.14,.23,.5,'#eff2df','#fff9e4');box(.52,.86,-2.54,.4,.13,.03,'#f1a56f');box(1.76,.54,-2.6,.43,.24,.03,'#78a7ad');
 for(const x of [.7,1.95])box(x,.08,-2.59,.31,.28,.13,'#424e50','#5c6461');sign(.86,.62,-2.63,'+','#b65344',9*scale);

 // Faroles del paseo y tarjeta del paciente seleccionado
 for(const x of [12.8,19.8]){box(x,0,-1.9,.1,.97,.1,'#4e6d68');box(x-.09,.95,-2,.29,.28,.3,atlasNight?'#ffe09a':'#ecdaae','#fff1c6');box(x-.13,1.23,-2.04,.36,.07,.38,'#5b786a','#6b8c7b')}
 if(!atlasFocus){
 const a=atlasById[atlasId],v=atlasCurrent(a);
 c.fillStyle='#163e40';c.beginPath();c.roundRect(690,23,333,100,13);c.fill();
 c.fillStyle='#315952';c.beginPath();c.arc(733,73,30,0,Math.PI*2);c.fill();avatarC(c,a.i%6,732,96,1.05);
 c.fillStyle='#b5ddc7';c.font='700 11px sans-serif';c.fillText('PACIENTE SELECCIONADO',775,48);
 c.fillStyle='#fff8e9';c.font='700 19px sans-serif';c.fillText(a.id+' · '+a.short,775,73);
 c.fillStyle='#f1d6a8';c.font='14px sans-serif';c.fillText(v.room?atlasServices[v.room][0]:'Ubicación pendiente',775,99);
 }
}
function atlasCohort(){
 const place=$('atlasClub');place.replaceChildren();const group=atlasCases.filter(a=>atlasCurrent(a).room==='cafe');
 if(!group.length)place.textContent='Todavía no hay altas a casa en esta hora del ejemplo.';
 for(const a of group){const b=textC('button',a.id+' · '+a.short);b.onclick=()=>atlasPick(a.id);place.append(b)}
 const visit=$('atFollow');visit.replaceChildren();if(atlasCurrent(atlasById[atlasId]).room!=='cafe')return;
 for(const day of [14,28,56,90]){const key='cdo-contacto-'+atlasId+'-'+day;let ok=false;try{ok=sessionStorage.getItem(key)==='1'}catch{}const b=textC('button',(ok?'✓ ':'○ ')+(day===90?'Cierre día 90':'Semana '+day/7));b.setAttribute('aria-pressed',ok);b.title='Marcar o desmarcar el contacto simulado';b.onclick=()=>{ok=!ok;try{sessionStorage.setItem(key,ok?'1':'0')}catch{}b.setAttribute('aria-pressed',ok);b.textContent=(ok?'✓ ':'○ ')+(day===90?'Cierre día 90':'Semana '+day/7)};visit.append(b)}
}
for(const a of atlasCases){const b=textC('button',a.short);b.dataset.id=a.id;b.style.borderBottom='3px solid '+a.color;b.onclick=()=>atlasPick(a.id);$('atlasCases').append(b)}
for(const [key,v] of Object.entries(atlasServices)){const b=textC('button',v[0]);b.onclick=()=>{atlasSelectedService=key;atlasUI()};$('atRooms').append(b)}
$('atHome').onclick=()=>{const a=[atlasById[atlasId],...atlasCases].find(a=>!atlasEntries(a.id).length&&atlasItinerary(a).at(-1)?.room==='cafe');if(a){atlasHour=atlasItinerary(a).at(-1).h;atlasPick(a.id)}else{const c=atlasCases.find(a=>atlasCurrent(a).room==='cafe');if(c)atlasPick(c.id);else $('atlasNarr').textContent='Los registros actuales aún no incluyen un alta a casa.'}};
$('atStart').onclick=()=>{atlasHour=0;atlasFocus=null;atlasZoom=1;atlasUI()};
$('atlasNext').onclick=atlasNext;$('atlasAdd').onclick=atlasSave;$('atlasUndo').onclick=()=>{atlasEntries(atlasId).pop();atlasPersist();atlasUI()};
$('atlasOpen').onclick=()=>{const a=atlasById[atlasId];if(a.i<6){changeEpisode(a.i);ir('Trayectoria individual')}};
$('atScenes').onclick=()=>{$('atlasLegacy').open=true;const a=atlasById[atlasId];setEncounter(a.i===4?'vent':a.i===5?'surgery':'consult');$('roundGame').scrollIntoView({block:'start'})};
$('atLeft').onclick=()=>{atlasTurn=Math.max(.07,atlasTurn-.12);drawAtlas()};$('atRight').onclick=()=>{atlasTurn=Math.min(.68,atlasTurn+.12);drawAtlas()};
$('atZoom').onclick=()=>{const k=atlasCurrent(atlasById[atlasId]).room,z=atlasZones[k];if(z){atlasZoom=1.65;atlasFocus=[z[0]+z[2]/2,z[1]*1.78+1,.8];drawAtlas()}};
$('atReset').onclick=()=>{atlasTurn=.33;atlasZoom=1;atlasFocus=null;drawAtlas()};
$('atlasMap').onclick=e=>{const r=$('atlasMap').getBoundingClientRect(),x=(e.clientX-r.left)*1050/r.width,y=(e.clientY-r.top)*535/r.height;const hit=ls=>[...ls].reverse().find(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h);const av=hit(atlasMarkers),rm=hit(atlasRooms);if(av)atlasPick(av[4]);else if(rm){atlasSelectedService=rm[4];atlasUI()}};

function atlasStop(){if(atlasTimer)clearTimeout(atlasTimer);atlasTimer=0;atlasPlaying=false;$('atPlay').textContent='▶ Iniciar recorrido';$('atPlay').setAttribute('aria-pressed','false')}
function atlasExplore(){
 const a=atlasById[atlasId],v=atlasCurrent(a),events=atlasItinerary(a),end=events.at(-1)?.h||0,slider=$('atScrub');
 slider.max=end||1;slider.value=Math.min(end,atlasHour);slider.disabled=v.record||!end;slider.setAttribute('aria-valuetext',fmt(Math.min(end,atlasHour),1)+' horas');
 $('atHourLabel').textContent=v.record?'Registro':'h '+fmt(Math.min(end,atlasHour),1);
 $('atPlay').disabled=v.record||!end;
 const key=atlasSelectedService;$('atInsight').hidden=!key;if(key){$('atUnitName').textContent=atlasServices[key][0];$('atUnitDesc').textContent=atlasServices[key][1];const roster=$('atRoster');roster.replaceChildren();for(const p of atlasCases.filter(c=>atlasCurrent(c).room===key)){const b=textC('button',p.id+' · '+p.short);b.onclick=()=>atlasPick(p.id);roster.append(b)}if(!roster.children.length)roster.textContent='Sin pacientes en este momento.'}
}
function atlasTick(){if(!atlasPlaying)return;if(!$('atlasNext').disabled)atlasNext();if($('atlasNext').disabled){atlasStop();return}atlasTimer=setTimeout(atlasTick,3100)}
$('atPlay').onclick=()=>{if(atlasPlaying){atlasStop();return}if($('atlasNext').disabled){atlasHour=0;atlasUI()}atlasPlaying=true;$('atPlay').textContent='Ⅱ Pausar recorrido';$('atPlay').setAttribute('aria-pressed','true');atlasTick()};
$('atLight').onclick=()=>{atlasNight=!atlasNight;$('atLight').setAttribute('aria-pressed',String(atlasNight));$('atLight').textContent=atlasNight?'Vista diurna':'Vista nocturna';drawAtlas()};
$('atCloseUnit').onclick=()=>{atlasSelectedService=null;atlasUI()};
$('atScrub').oninput=()=>{atlasStop();atlasHour=Number($('atScrub').value);atlasSelectedService=null;atlasUI()};
for(const id of ['atHome','atStart','atlasNext','atlasAdd','atlasUndo','atlasOpen','atScenes','atlasTrail','atRooms','atlasMap','nav'])$(id).addEventListener('click',atlasStop);
document.addEventListener?.('visibilitychange',()=>{if(document.hidden)atlasStop()});
let missionStage=-1,missionBed='',missionHour=0;
const demoServices=['ed','icu','ward'];
function missionState(a){
 if(missionStage<0||a.id!=='S01')return null;
 const room=missionStage===2?'ward':'icu';
 return {room,bed:room,h:missionHour,title:['Caso S01: pendiente de habitación','Habitación reservada','Enfermería recibió al caso S01'][missionStage],desc:missionText(),record:false}
}
function missionText(){return ['El caso S01 lleva cuatro horas esperando el traslado indicado. Gestión de camas debe reservar una habitación. Revisión pendiente ahora.','Gestión de camas reservó '+missionBed+'. Enfermería de hospitalización debe confirmar la llegada. El caso S01 sigue en UCI.','Recepción confirmada en '+missionBed+' a la hora '+fmt(missionHour,1)+'. El caso S01 está en hospitalización y su cama de UCI queda libre.'][missionStage]||'Acompaña al caso S01 (Código Sepsis) desde la solicitud de traslado hasta su recepción en piso.'}
function missionExit(){missionStage=-1;missionBed='';atlasUI()}
function missionBegin(){
 const hours=atlasHours(atlasById.S01);if(!hours||atlasEntries('S01').length)return;
 atlasStop();missionHour=hours[0]+hours[1]+4;atlasHour=missionHour;missionStage=0;atlasPick('S01')
}
function missionAdvance(){if(missionStage===0){missionBed=$('missionRoom').value||'H-401';missionStage=1}else if(missionStage===1)missionStage=2;atlasUI()}
function missionRefresh(){
 const active=missionStage>=0,sepsisCase=atlasById.S01,h=atlasHours(sepsisCase);
 $('missionStart').disabled=active||!h||!!atlasEntries('S01').length;
 $('missionStory').textContent=missionText()+(atlasEntries('S01').length?' El registro manual de S01 tiene prioridad.':'');
 $('missionActions').hidden=!active;$('missionRoom').disabled=missionStage!==0;$('missionDo').disabled=missionStage===2;
 $('missionDo').textContent=['Reservar habitación','Confirmar recepción','Traslado completo'][missionStage]||'Reservar habitación';
 if(active){for(const id of ['atPlay','atScrub','atlasNext','atlasAdd','atlasUndo'])$(id).disabled=true}
 const board=$('missionBeds');board.replaceChildren();
 for(const [j,key] of demoServices.entries()){const occupied=atlasCases.filter(a=>atlasCurrent(a).bed===key);const waiting=active&&missionStage<2&&key==='ward';const b=textC('button',atlasServices[key][0]+' · '+occupied.length+'/'+[8,8,10][j]+' camas'+(waiting?' · 1 espera':''));b.title=occupied.map(a=>a.id).join(', ');b.onclick=()=>{atlasSelectedService=key;atlasUI()};board.append(b)}
 const diff=Number($('missionDelta').value),rates=epState[0].unitCosts;
 $('missionCompare').textContent=h?'Caso S01 · espera de '+(4-diff)+' h frente a 4 h. La cama de UCI se libera '+diff+' h antes. Con igual duración total, '+diff+' h pasan de UCI a piso. Diferencia de costo estimada (alternativa menos base): '+(rates.slice(1).every(Number.isFinite)?cop((rates[2]-rates[1])*diff/24):'Pendiente')+'.':'Pendiente de estancia de referencia.';
 missionChart();missionRecovery()
}
function missionChart(){
 const a=atlasById[atlasId],p=atlasPlan(a),rates=atlasBudget(),log=atlasEntries(atlasId),isTransferCase=missionStage>=0&&a.id==='S01';
 const chart=$('missionChart'),c=chart.getContext('2d');c.clearRect(0,0,680,160);
 if(!p||!rates.every(Number.isFinite)){$('missionCost').textContent='Pendiente de estancia o costos comparables.';return}
 function add(points,h,v){const last=points.at(-1);points.push([last[0]+h,last[1]+v])}
 const forecast=[[0,0]],record=[[0,0]];p.forEach((d,j)=>add(forecast,d*24,d*rates[j]));
 if(isTransferCase){add(record,p[0]*24,p[0]*rates[0]);add(record,p[1]*24+4,(p[1]+4/24)*rates[1])}
 else {let bed=null;for(let i=0;i<log.length;i++){const row=log[i],delta=row.h-(log[i-1]?.h||0);add(record,delta,bed===null?0:delta*rates[bed]/24);if(demoServices.includes(row.type))bed=demoServices.indexOf(row.type);else if(['cafe','out'].includes(row.type))bed=null}}
 const maxX=Math.max(1,forecast.at(-1)[0],record.at(-1)[0]),maxY=Math.max(1,forecast.at(-1)[1],record.at(-1)[1]);
 c.font='12px sans-serif';c.fillStyle='#365a54';
 for(let i=0;i<=2;i++){let y=126-i*47;c.fillText(fmt(maxY*i/2/1e6,1)+' M',1,y+4);c.fillStyle='#cbdacb';c.fillRect(58,y,598,1);c.fillStyle='#365a54'}
 function line(points,color,dash){c.strokeStyle=color;c.lineWidth=3;c.setLineDash(dash);c.beginPath();points.forEach(([h,v],i)=>{const x=58+h/maxX*598,y=126-v/maxY*94;if(i)c.lineTo(x,y);else c.moveTo(x,y)});c.stroke();c.setLineDash([])}
 line(forecast,'#28736d',[6,4]);if(record.length>1)line(record,'#a25027',[]);c.fillText('Ingreso',58,151);c.fillText(fmt(maxX,1)+' h',612,151);
 $('missionCost').textContent='Proyección completa '+cop(forecast.at(-1)[1])+'. '+(record.length>1?'Costo estimado por movimientos hasta h '+fmt(record.at(-1)[0],1)+': '+cop(record.at(-1)[1])+'.':'Registra movimientos para dibujar la segunda línea.')+' Ambas series usan tarifas por servicio en COP.'
}
function missionRecovery(){
 const a=atlasById[atlasId],open=atlasCurrent(a).room==='cafe';$('missionRec').hidden=!open;if(!open)return;
 const key='rec-demo-'+a.id;let data={};try{data=JSON.parse(sessionStorage.getItem(key)||'{}')}catch{}
 const baseline=a.i<6?epState[a.i].barthel:95;
 const show=()=>{const day=$('recWhen').value||'14',entry=data[day]||{};$('recGoal').value=data.goal||'';for(const id of ['recBart','recIms','recUtil'])$(id).value=entry[id]??'';$('recTrend').textContent='Barthel previo '+baseline+' · '+[14,28,56,90].filter(d=>data[d]).map(d=>'Día '+d+': Barthel '+(data[d].recBart??'—')+', IMS '+(data[d].recIms??'—')+', utilidad '+(data[d].recUtil??'—')).join(' / ')};
 $('recWhen').onchange=show;show();$('recSave').onclick=()=>{const row={};for(const id of ['recBart','recIms','recUtil']){const f=$(id);if(!f.validity.valid){f.reportValidity();return}if(f.value!=='')row[id]=Number(f.value)}data.goal=$('recGoal').value;data[$('recWhen').value||'14']=row;try{sessionStorage.setItem(key,JSON.stringify(data));show()}catch{$('recTrend').textContent='El navegador bloqueó el guardado.'}}
}

$('missionStart').onclick=missionBegin;$('missionDo').onclick=missionAdvance;$('missionEnd').onclick=missionExit;$('missionDelta').oninput=missionRefresh;
for(const id of ['atStart','atHome','atlasTrail'])$(id).addEventListener('click',()=>{if(missionStage>=0)missionExit()});
atlasLoad();atlasUI();
$('nav').addEventListener('click',()=>{if(!$('atlasMap').closest||!$('atlasMap').closest('[hidden]'))atlasUI()});
function animateAtlas(ts){if(ts-atlasTicks>160&&!$('atlasMap').closest('[hidden]')){atlasTicks=ts;drawAtlas()}requestAnimationFrame(animateAtlas)}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(animateAtlas);
