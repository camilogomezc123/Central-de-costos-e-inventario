/* CDO Intelligence · interfaz del coordinador.
 * Todo lo que se muestra sale de api.php. Si una fuente no está conectada, se dice; no se rellena con supuestos.
 * Los casos del simulador (Torre de gestión) no aparecen aquí.
 */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = n => '$' + Math.round(Number(n) || 0).toLocaleString('es-CO');
const fecha = s => s ? new Date(s).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Bogota' }) : 'nunca';
const dia = s => s ? new Date(s + 'T12:00:00').toLocaleDateString('es-CO', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
let csrf = '', yo = null, vista = 'hoy';

async function api(a, body, params) {
  const q = new URLSearchParams({ a, ...(params || {}) });
  const r = await fetch('api.php?' + q, body ? { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-CDO-CSRF': csrf }, body: JSON.stringify(body) } : { credentials: 'same-origin' });
  let j; try { j = await r.json(); } catch { j = { ok: false, error: 'Respuesta inválida del servidor' }; }
  if (r.status === 401 && a !== 'login') { mostrarLogin(); throw new Error(j.error); }
  if (!j.ok) throw new Error(j.error || 'Error');
  return j;
}

function aviso(msg, err) { const d = document.createElement('div'); d.className = 'toast' + (err ? ' err' : ''); d.textContent = msg; document.body.appendChild(d); setTimeout(() => d.remove(), 5000); }

/* ---------- sesión ---------- */
function mostrarLogin() { $('#login').hidden = false; $('#nav').hidden = true; $('#salir').hidden = true; $('#vista').innerHTML = ''; $('#quien').textContent = ''; }
function entrar(j) {
  csrf = j.csrf; yo = j.usuario;
  $('#login').hidden = true; $('#nav').hidden = false; $('#salir').hidden = false;
  $('#quien').textContent = `${yo.nombre} · ${yo.rol}`;
  document.querySelectorAll('[data-rol="admin"]').forEach(b => b.hidden = yo.rol !== 'admin');
  const e = $('#entorno');
  if (j.datos === 'sinteticos') { e.hidden = false; e.classList.add('sint'); e.textContent = 'DATOS SINTÉTICOS · demostración en base separada · ninguna persona ni cifra es real'; }
  else if (j.entorno !== 'produccion') { e.hidden = false; e.textContent = 'AMBIENTE DE PRUEBAS · los cambios aquí no afectan producción'; }
  ir(location.hash.slice(1) || 'hoy');
}
$('#loginForm').addEventListener('submit', async ev => {
  ev.preventDefault(); const f = new FormData(ev.target); $('#loginMsg').textContent = '';
  try { entrar(await api('login', { usuario: f.get('usuario'), clave: f.get('clave') })); ev.target.reset(); }
  catch (e) { $('#loginMsg').textContent = e.message; }
});
$('#salir').onclick = async () => { try { await api('logout', {}); } catch {} csrf = ''; mostrarLogin(); };
$('#nav').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b) ir(b.dataset.v); });

const coord = () => yo && (yo.rol === 'coordinador' || yo.rol === 'admin');
function ir(v) {
  if (!VISTAS[v]) v = 'hoy';
  vista = v; history.replaceState(null, '', '#' + v);
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  $('#vista').innerHTML = '<p class="quiet">Cargando…</p>';
  VISTAS[v]().catch(e => { $('#vista').innerHTML = `<p class="err">${esc(e.message)}</p>`; });
}

/* ---------- piezas ---------- */
const nd = s => `<div class="nd"><b>No disponible.</b> ${esc(s.nota)}</div>`;
const src = (f, a) => `<p class="src">Fuente: ${esc(f)} · actualizado ${esc(fecha(a))}</p>`;
const prio = p => `<span class="pr ${esc(p)}">${esc(p)}</span>`;
const ESTADOS = { propuesta: 'Propuesta', aprobada: 'Aprobada', delegada: 'Delegada', pospuesta: 'Pospuesta', rechazada: 'Rechazada', cumplida: 'Cumplida', no_cumplida: 'No cumplida' };
const est = s => `<span class="st ${esc(s)}">${esc(ESTADOS[s] || s)}</span>`;
const tipo = t => t === 'operativa' ? '<span class="tp">operativa</span>' : `<span class="tp humano" title="Requiere autorización humana">${esc(t)} · autorización humana</span>`;

function tarjetaDecision(d, acciones) {
  return `<article class="dec" data-id="${d.id}">
    <header>${prio(d.prioridad)} ${est(d.estado)} ${tipo(d.tipo)} ${d.vencida ? '<span class="pr alta">vencida</span>' : ''}${d.retomar ? '<span class="pr media">retomar</span>' : ''}</header>
    <h4>${esc(d.titulo)}</h4>
    <p>${esc(d.justificacion)}</p>
    <p class="src">Propuesta por ${esc(d.origen === 'DOT' ? 'DOT (agente)' : d.creada_por)} el ${esc(fecha(d.creada_en))}${d.fuentes ? ' · Fuentes: ' + esc(d.fuentes) : ''}${d.modulo ? ' · ' + esc(d.modulo) + ' Intelligence' : ''}</p>
    ${d.responsable || d.fecha_compromiso ? `<p><b>Responsable:</b> ${esc(d.responsable || '—')} · <b>${d.estado === 'pospuesta' ? 'Retomar' : 'Compromiso'}:</b> ${esc(d.fecha_compromiso || '—')}</p>` : ''}
    ${acciones && coord() ? botonesDecision(d) : ''}
    <button class="link" data-hist="${d.id}">Ver historial</button>
  </article>`;
}
function botonesDecision(d) {
  const b = [];
  if (['propuesta', 'pospuesta'].includes(d.estado)) b.push('aprobar', 'delegar', 'posponer', 'rechazar');
  else if (['aprobada', 'delegada'].includes(d.estado)) b.push('delegar', 'posponer', 'verificar');
  const L = { aprobar: 'Aprobar', delegar: 'Delegar', posponer: 'Posponer', rechazar: 'Rechazar', verificar: 'Verificar cumplimiento' };
  return `<div class="acts">${b.map(a => `<button data-acc="${a}" data-id="${d.id}">${L[a]}</button>`).join('')}</div>`;
}

document.addEventListener('click', async e => {
  const h = e.target.closest('[data-hist]');
  if (h) { const j = await api('decision', null, { id: h.dataset.hist }); dialogo(`<h3>Historial</h3><ol class="hist">${j.decision.eventos.map(x => `<li>${esc(fecha(x.en))} · <b>${esc(x.usuario)}</b> · ${esc(x.accion)} → ${est(x.estado_nuevo)}${x.nota ? '<br><span class="quiet">' + esc(x.nota) + '</span>' : ''}</li>`).join('')}</ol><menu><button value="ok">Cerrar</button></menu>`); return; }
  const b = e.target.closest('[data-acc]');
  if (b) accionDecision(+b.dataset.id, b.dataset.acc, b.closest('.dec'));
});

function dialogo(html, onOk) {
  const d = $('#dlg'), f = $('#dlgForm'); f.innerHTML = html; d.showModal();
  f.onsubmit = async ev => {
    if (ev.submitter?.value !== 'ok' || !onOk) return;
    ev.preventDefault();
    try { await onOk(new FormData(f)); d.close(); } catch (err) { const p = f.querySelector('.err') || f.appendChild(Object.assign(document.createElement('p'), { className: 'err' })); p.textContent = err.message; }
  };
}

function accionDecision(id, acc, card) {
  const titulo = card?.querySelector('h4')?.textContent || '';
  const humano = card?.querySelector('.tp.humano');
  const hoy = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' });
  const campos = {
    aprobar: `<label>Responsable <input name="responsable" placeholder="${esc(yo.nombre)}"></label><label>Fecha de cumplimiento <input type="date" name="fecha" min="${hoy}" required></label><label>Nota <textarea name="nota"></textarea></label>`,
    delegar: `<label>Delegar a <input name="responsable" required></label><label>Fecha de cumplimiento <input type="date" name="fecha" min="${hoy}" required></label><label>Instrucciones <textarea name="nota"></textarea></label>`,
    posponer: `<label>Retomar el <input type="date" name="fecha" required></label><label>Motivo <textarea name="nota" required></textarea></label>`,
    rechazar: `<label>Motivo del rechazo <textarea name="nota" required></textarea></label>`,
    verificar: `<fieldset><legend>Resultado</legend><label><input type="radio" name="resultado" value="cumplida" required> Cumplida</label><label><input type="radio" name="resultado" value="no_cumplida"> No cumplida</label></fieldset><label>Evidencia <textarea name="nota" required placeholder="Qué se verificó y dónde"></textarea></label>`,
  }[acc];
  const aut = humano && ['aprobar', 'delegar'].includes(acc) ? `<label class="aut"><input type="checkbox" name="autorizo" required> Autorizo esta decisión como responsable humano. Entiendo que es ${esc(humano.textContent.split(' ·')[0])} y que DOT solo la propuso.</label>` : '';
  dialogo(`<h3>${esc(acc[0].toUpperCase() + acc.slice(1))}: ${esc(titulo)}</h3>${campos}${aut}<menu><button value="cancel" formnovalidate>Cancelar</button><button value="ok" class="primary">Confirmar</button></menu>`, async f => {
    const body = { id, accion: acc }; for (const [k, v] of f.entries()) body[k] = v; if (body.autorizo) body.autorizo = true;
    await api('decision_accion', body); aviso('Decisión actualizada y registrada en la auditoría.'); ir(vista);
  });
}

/* ---------- «Decidir hoy» ---------- */
const sinDato = '<span class="sd" title="La fuente no entregó este dato. No es cero.">sin dato</span>';
const val = (v, u) => v === null || v === undefined ? sinDato : (u === 'COP' ? money(v) : (Number(v).toLocaleString('es-CO') + (u === '%' ? ' %' : u ? ' ' + esc(u) : '')));
const fuenteLinea = f => !f ? '<p class="fuente nd2">Sin fuente asociada</p>'
  : f.disponible ? `<p class="fuente">Fuente: ${esc(f.nombre)}${f.indirecta ? ' <span class="tp">indirecta</span>' : ''} · corte ${esc(fecha(f.fecha_corte))}</p>`
  : `<p class="fuente nd2"><b>Fuente no disponible:</b> ${esc(f.nombre)} · ${f.fecha_corte ? 'último corte ' + esc(fecha(f.fecha_corte)) + '. Confirma antes de decidir.' : 'sin lectura. El dato no está confirmado.'}</p>`;

function tarjetaHoy(d, col) {
  const resp = d.responsable ? esc(d.responsable) : '<span class="quiet">Sin responsable confirmado</span>';
  return `<article class="dec hoy ${d.fuente && !d.fuente.disponible ? 'stale' : ''}" data-id="${d.id}">
    <header>${prio(d.prioridad)} ${d.dominio_nombre ? `<span class="dom">${esc(d.dominio_nombre)}</span>` : ''} ${tipo(d.tipo)} ${d.estado !== 'propuesta' ? est(d.estado) : ''}${d.vencida ? ' <span class="pr alta">vencida</span>' : ''}</header>
    <h4>${esc(d.titulo)}</h4>
    <dl><dt>Qué cambió</dt><dd>${d.que_cambio ? esc(d.que_cambio) : sinDato}</dd><dt>Impacto</dt><dd>${d.impacto ? esc(d.impacto) : sinDato}</dd>
    <dt>Recomendación</dt><dd>${esc(d.justificacion)}</dd><dt>Responsable</dt><dd>${resp}</dd>
    <dt>${col === 'delegado' && d.fecha_compromiso ? 'Compromiso' : 'Fecha límite'}</dt><dd>${esc((col === 'delegado' ? d.fecha_compromiso : d.fecha_limite) || '—')}</dd></dl>
    ${d.resuelto_en_fuente ? `<p class="resuelto">La fuente ya no muestra este pendiente (corte ${esc(fecha(d.resuelto_en_fuente))}). <b>Sigue abierto hasta que alguien lo verifique.</b></p>` : ''}
    ${fuenteLinea(d.fuente)}
    ${coord() ? botonesHoy(d, col) : ''}
    <button class="link" data-hist="${d.id}">Historial</button>
  </article>`;
}
function botonesHoy(d, col) {
  const b = col === 'decidir_hoy' ? ['delegar', 'aprobar', 'posponer', 'rechazar'] : col === 'delegado' ? ['verificar', 'delegar', 'posponer'] : col === 'por_verificar' ? ['verificar'] : [];
  const L = { aprobar: 'Aprobar', delegar: 'Delegar', posponer: 'Posponer', rechazar: 'Rechazar', verificar: 'Verificar cumplimiento' };
  return b.length ? `<div class="acts">${b.map((a, i) => `<button data-acc="${a}" data-id="${d.id}" class="${i === 0 ? 'primary' : ''}">${L[a]}</button>`).join('')}</div>` : '';
}

function panelDominio(k, dm) {
  const fuentes = dm.fuentes.filter(Boolean).map(f => `<span class="fchip ${f.disponible ? 'ok' : 'no'}" title="${f.fecha_corte ? 'Corte ' + esc(fecha(f.fecha_corte)) : 'Sin lectura'}">${f.disponible ? '●' : '○'} ${esc(f.nombre.split(' (')[0])}</span>`).join('');
  const ind = dm.indicadores.length ? `<ul class="ind">${dm.indicadores.map(i => `<li><span>${esc(i.nombre)}${i.periodo ? ` <small class="quiet">${esc(i.periodo)}${+i.conciliado ? ' · conciliado' : ' · sin conciliar'}</small>` : ''}</span><b>${i.fuente && !i.fuente.disponible ? sinDato : val(i.valor, i.unidad)}</b></li>`).join('')}</ul>` : '<p class="quiet">Sin indicadores de fuentes conectadas.</p>';
  let extra = '';
  if (k === 'finanzas' && dm.margen) extra = dm.margen.calculado ? `<p>Margen ${esc(dm.margen.periodo)}: <b>${money(dm.margen.valor)}</b><br><small class="quiet">${esc(dm.margen.nota)}</small></p>` : `<p class="nd2">Margen no calculado: ${esc(dm.margen.motivo)}.</p>`;
  if (k === 'turnos' && dm.cobertura) extra = gridCobertura(dm.cobertura);
  return `<section class="card dom-${k}"><h3>${esc(dm.nombre)}</h3><div class="fchips">${fuentes}</div>${ind}${extra}</section>`;
}
function gridCobertura(c) {
  if (!c.filas.length) return `<p class="nd2">Sin datos de cobertura. ${esc(c.nota)}</p>`;
  const fechas = [...new Set(c.filas.map(r => r.fecha))], ucis = [...new Set(c.filas.map(r => r.uci))];
  const celda = (u, f) => { const fs = c.filas.filter(r => r.uci === u && r.fecha === f); return fs.map(r => `<span class="cov ${r.vacio ? 'gap' : ''} ${r.fin_de_semana ? 'we' : ''}" title="${esc(r.franja)}: programada ${r.programada ?? 'sin dato'} · registrada ${r.registrada ?? 'sin dato'} · validada ${r.validada ?? 'sin dato'}">${esc(r.franja)}${r.vacio ? '!' : ''}</span>`).join(''); };
  const src = k => c.fuentes[k] ? `${esc(k)}: ${c.fuentes[k].disponible ? 'corte ' + esc(fecha(c.fuentes[k].fecha_corte)) : 'no disponible'}` : '';
  return `${c.vacios.length ? `<p class="warn"><b>${c.vacios.length} vacío(s) programado(s)</b>${c.vacios.some(v => v.fin_de_semana) ? ', incluido el fin de semana' : ''}: ${c.vacios.map(v => `${esc(v.uci)} ${esc(dia(v.fecha))} ${esc(v.franja)}`).join(' · ')}</p>` : ''}
    <table class="covt"><thead><tr><th></th>${fechas.map(f => `<th class="${[5, 6, 7].includes(new Date(f + 'T12:00:00').getDay() || 7) ? 'we' : ''}">${esc(dia(f))}</th>`).join('')}</tr></thead><tbody>${ucis.map(u => `<tr><th>${esc(u)}</th>${fechas.map(f => `<td>${celda(u, f)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="quiet">${esc(c.nota)} ${src('programada')} · ${src('registrada')} · ${src('validada')}</p>`;
}

/* ---------- vistas ---------- */
const VISTAS = {
  async hoy() {
    const { vista: v } = await api('decidir_hoy');
    const b = v.bandeja;
    const col = (k, titulo, vacio) => `<section class="col"><h2>${titulo} <small>(${b[k].length})</small></h2>${b[k].map(d => tarjetaHoy(d, k)).join('') || `<p class="quiet">${vacio}</p>`}</section>`;
    $('#vista').innerHTML = `
      <div class="head"><div><small>${esc(new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Bogota' }))}</small><h1>Decidir hoy</h1></div>
        <div class="acts">${coord() && v.datos !== 'sinteticos' ? '<button id="sync">Actualizar fuentes</button>' : ''}</div></div>
      <p class="banner ${v.datos === 'sinteticos' ? 'sint' : ''}">${esc(v.aviso)}</p>
      <div class="hoy-grid">${b.decidir_hoy.map(d => tarjetaHoy(d, 'decidir_hoy')).join('') || '<p>No hay decisiones pendientes con las fuentes conectadas.</p>'}</div>
      <div class="cols">${col('delegado', 'Delegado', 'Nada delegado.')}${col('por_verificar', 'Por verificar', 'Nada por verificar.')}${col('cerrado', 'Cerrado', 'Nada cerrado todavía.')}</div>
      <h2 class="sec">Por dominio</h2>
      <div class="doms">${['camas', 'finanzas', 'turnos', 'calidad'].map(k => panelDominio(k, v.dominios[k])).join('')}</div>`;
    $('#sync')?.addEventListener('click', async () => { const j = await api('sincronizar', {}); aviso(`Fuentes actualizadas. DOT propuso ${j.propuestas_nuevas} decisiones nuevas.`); ir('hoy'); });
  },

  async tablero() {
    const { tablero: t } = await api('tablero');
    const s1 = t.s1_estado, ind = t.s2_indicadores;
    const tabUnidades = u => `<table><thead><tr><th>Unidad</th><th>Instaladas</th><th>Operativas</th><th>Ocupadas*</th><th>Ocupación</th><th>TOT/TQT</th><th>Vasoactivo</th><th>Para piso</th><th>Costo insumos semana</th><th>Sin precio</th></tr></thead><tbody>${u.map(x => `<tr>
      <td>${esc(x.unidad)}</td><td>${x.instaladas}</td><td>${x.operativas ?? '<span class="warn" title="Sin registrar">sin registrar</span>'}</td><td>${x.marcadas}</td>
      <td class="${x.ocupacion_pct >= 90 ? 'warn' : ''}">${x.ocupacion_pct ?? '—'} %<small> de ${x.ocupacion_base}</small></td><td>${x.perfiles.tot + x.perfiles.tqt}</td><td>${x.perfiles.vasoactivo}</td><td>${x.perfiles.piso}</td>
      <td>${money(x.costo_semana)}${x.costo_semana_prev ? `<small> (ant. ${money(x.costo_semana_prev)})</small>` : ''}</td><td>${x.lineas_sin_precio} de ${x.lineas}</td></tr>`).join('')}</tbody></table>`;
    const tot = s1.totales;
    $('#vista').innerHTML = `
    <div class="head"><div><small>SEMANA OPERATIVA QUE CIERRA EL</small><h1>${esc(dia(t.semana))}</h1></div><div class="acts">${coord() ? '<button id="sync">Actualizar fuentes ahora</button><button id="gen">Generar informe de la semana</button>' : ''}</div></div>
    <p class="banner">${esc(t.aviso)}</p>
    <section class="card"><h2>1. Estado actual de las UCI</h2>${s1.disponible ? `
      <div class="kpis"><div><b>${tot.marcadas}</b><span>camas marcadas ocupadas</span></div><div><b>${tot.instaladas}</b><span>camas instaladas</span></div>
      <div><b>${tot.operativas_registradas ? tot.operativas : '—'}</b><span>operativas registradas (${tot.operativas_registradas} de ${s1.unidades.length} unidades)</span></div>
      <div class="${tot.instaladas !== tot.operativas ? 'warn' : ''}"><b>${tot.operativas_registradas ? tot.instaladas - tot.operativas : '?'}</b><span>diferencia instalada − operativa</span></div></div>
      ${tabUnidades(s1.unidades)}<p class="quiet">* Ocupadas = camas marcadas por el personal en la app (no es el censo de ORBIT). La ocupación se calcula sobre las operativas; si faltan, sobre las instaladas.</p>${src(s1.fuente, s1.actualizado)}` : nd(s1)}</section>
    <section class="card"><h2>2. Indicadores clínicos, económicos y operativos</h2><div class="grid3">
      <div><h3>Clínicos</h3>${ind.clinicos.disponible ? `<ul><li>Ventilación invasiva: <b>${ind.clinicos.perfiles.tot + ind.clinicos.perfiles.tqt}</b> (TQT ${ind.clinicos.perfiles.tqt})</li><li>Vasoactivo sin VM: <b>${ind.clinicos.perfiles.vasoactivo}</b></li><li>Estables: <b>${ind.clinicos.perfiles.estable}</b></li><li>Con criterio de piso: <b>${ind.clinicos.perfiles.piso}</b></li></ul><p class="quiet">${esc(ind.clinicos.nota)}</p>` : nd(ind.clinicos)}</div>
      <div><h3>Económicos</h3>${ind.economicos.disponible ? `<p class="lbl">${esc(ind.economicos.etiqueta)}</p><p class="big">${money(ind.economicos.costo_insumos_semana)}</p><p>Semana anterior: ${money(ind.economicos.costo_insumos_semana_prev)}</p><p>${ind.economicos.consumos_sin_precio} de ${ind.economicos.consumos} consumos sin precio · ${ind.economicos.catalogo.sin_precio} de ${ind.economicos.catalogo.activos} insumos del catálogo sin precio</p><p class="quiet">${esc(ind.economicos.nota)}</p>` : nd(ind.economicos)}</div>
      <div><h3>Operativos</h3>${ind.operativos.pendientes ? `<ul><li>Pedidos de UCI pendientes: <b>${ind.operativos.pendientes.pedidos_uci}</b></li><li>Pedidos a bodega principal: <b>${ind.operativos.pendientes.pedidos_bodega}</b></li><li>Préstamos sin devolver: <b>${ind.operativos.pendientes.prestamos}</b></li></ul>` : ''}
        ${ind.operativos.turnos ? `<p>Turnos hoy: <b>${ind.operativos.turnos.con_turnos} de ${ind.operativos.turnos.ucis}</b> UCI con médicos asignados${ind.operativos.turnos.programacion_cargada ? '' : ' · <span class="warn">sin programación mensual cargada</span>'}</p><p class="quiet">${esc(ind.operativos.turnos.nota)}</p>${src('API de turnos', ind.operativos.turnos.actualizado)}` : '<div class="nd"><b>Turnos no disponibles.</b> La API de turnos no está configurada o no se ha leído hoy.</div>'}</div>
    </div></section>
    <section class="card"><h2>3. Alertas priorizadas</h2>${t.s3_alertas.length ? `<ul class="alertas">${t.s3_alertas.map(a => `<li>${prio(a.prioridad)} <b>${esc(a.modulo)}</b> · ${esc(a.texto)} <small class="quiet">(${esc(a.fuente)})${a.tiene_propuesta ? ' · DOT propuso una decisión' : ''}</small></li>`).join('')}</ul>` : '<p>Sin alertas con las fuentes conectadas.</p>'}</section>
    <section class="card"><h2>4. Predicciones de estancia, mortalidad, reingreso y egreso</h2>${nd(t.s4_predicciones)}</section>
    <section class="card"><h2>5. Análisis por unidad y patología</h2><h3>Por unidad</h3>${t.s5_analisis.por_unidad.disponible ? '<p class="quiet">Ver la tabla de la sección 1 (ocupación, soportes y costo de insumos registrado por unidad).</p>' : nd(t.s5_analisis.por_unidad)}<h3>Por patología</h3>${nd(t.s5_analisis.por_patologia)}</section>
    <section class="card"><h2>6. Decisiones recomendadas y su justificación</h2>${t.s6_recomendadas.length ? t.s6_recomendadas.map(d => tarjetaDecision(d, true)).join('') : '<p>No hay decisiones pendientes.</p>'}</section>
    <section class="card"><h2>7. Responsables y fechas de cumplimiento</h2>${t.s7_responsables.length ? `<table><thead><tr><th>Decisión</th><th>Estado</th><th>Responsable</th><th>Compromiso</th></tr></thead><tbody>${t.s7_responsables.map(d => `<tr class="${d.vencida ? 'venc' : ''}"><td>${esc(d.titulo)}</td><td>${est(d.estado)}</td><td>${esc(d.responsable)}</td><td>${esc(d.fecha_compromiso)}${d.vencida ? ' <span class="pr alta">vencida</span>' : ''}</td></tr>`).join('')}</tbody></table>` : '<p>No hay decisiones en curso.</p>'}</section>
    <section class="card"><h2>8. Seguimiento a decisiones anteriores</h2>${t.s8_seguimiento.length ? `<table><thead><tr><th>Decisión</th><th>Estado</th><th>Responsable</th><th>Última actualización</th></tr></thead><tbody>${t.s8_seguimiento.map(d => `<tr><td>${esc(d.titulo)}</td><td>${est(d.estado)}</td><td>${esc(d.responsable || '—')}</td><td>${esc(fecha(d.actualizada_en))}</td></tr>`).join('')}</tbody></table>` : '<p>Todavía no hay decisiones de semanas anteriores.</p>'}</section>
    <section class="card"><h2>9. Estado de los proyectos institucionales</h2>${t.s9_proyectos.length ? tablaProyectos(t.s9_proyectos) : '<p>No hay proyectos registrados. Se registran en la pestaña Proyectos.</p>'}</section>
    <section class="card"><h2>10. Calidad, cobertura y actualización de cada fuente</h2>${tablaFuentes(t.s10_fuentes)}</section>`;
    $('#sync')?.addEventListener('click', async () => { const j = await api('sincronizar', {}); aviso(`Fuentes actualizadas. DOT propuso ${j.propuestas_nuevas} decisiones nuevas.`); ir('tablero'); });
    $('#gen')?.addEventListener('click', async () => { const j = await api('informe_generar', { forzar: true }); aviso(`Informe de la semana del ${j.semana} guardado.`); });
  },

  async decisiones() {
    const { decisiones } = await api('decisiones');
    const grupos = [['Por decidir', d => d.estado === 'propuesta' || d.estado === 'pospuesta'], ['En curso', d => ['aprobada', 'delegada'].includes(d.estado)], ['Cerradas', d => ['cumplida', 'no_cumplida', 'rechazada'].includes(d.estado)]];
    $('#vista').innerHTML = `<div class="head"><h1>Bandeja de decisiones</h1>${coord() ? '<button id="nueva" class="primary">Nueva decisión</button>' : ''}</div>
      <p class="banner">DOT propone; una persona decide. Las decisiones clínicas e institucionales piden confirmación de autorización humana. Todo queda en el historial y en la auditoría.</p>
      ${grupos.map(([n, f]) => { const l = decisiones.filter(f); return `<section class="card"><h2>${n} (${l.length})</h2>${l.map(d => tarjetaDecision(d, true)).join('') || '<p class="quiet">Nada aquí.</p>'}</section>`; }).join('')}`;
    $('#nueva')?.addEventListener('click', () => dialogo(`<h3>Nueva decisión</h3><label>Título <input name="titulo" required maxlength="255"></label><label>Justificación <textarea name="justificacion" required></textarea></label><label>Fuentes <input name="fuentes" placeholder="De dónde sale la información"></label>
      <label>Tipo <select name="tipo"><option value="operativa">Operativa</option><option value="clinica">Clínica</option><option value="institucional">Institucional</option></select></label>
      <label>Prioridad <select name="prioridad"><option>alta</option><option selected>media</option><option>baja</option></select></label><menu><button value="cancel" formnovalidate>Cancelar</button><button value="ok" class="primary">Crear</button></menu>`,
      async f => { await api('decision_crear', Object.fromEntries(f.entries())); aviso('Decisión creada.'); ir('decisiones'); }));
  },

  async capacidad() {
    const { capacidad } = await api('capacidad');
    $('#vista').innerHTML = `<div class="head"><h1>Capacidad instalada y operativa</h1></div>
      <p class="banner">Instaladas = camas físicas. Operativas = camas habilitadas hoy. La ocupación se calcula sobre las operativas. Las cifras instaladas iniciales vienen de la app y deben validarse con el censo institucional.</p>
      <section class="card"><table><thead><tr><th>Unidad</th><th>Instaladas</th><th>Fuente instaladas</th><th>Operativas</th><th>Fuente operativas</th><th>Motivo de la diferencia</th><th>Actualizado</th><th></th></tr></thead><tbody>
      ${capacidad.map(c => `<tr><td>${esc(c.unidad)}</td><td>${c.instaladas}</td><td class="quiet">${esc(c.instaladas_fuente)}</td><td>${c.operativas ?? '<span class="warn">sin registrar</span>'}</td><td class="quiet">${esc(c.operativas_fuente || '')}</td><td>${esc(c.motivo_diferencia || '')}</td><td class="quiet">${c.actualizado_en ? esc(fecha(c.actualizado_en)) + ' · ' + esc(c.actualizado_por) : ''}</td>
      <td>${coord() ? `<button data-cap="${esc(c.unidad_id)}">Registrar</button>` : ''}</td></tr>`).join('')}</tbody></table></section>`;
    document.querySelectorAll('[data-cap]').forEach(b => b.onclick = () => {
      const c = capacidad.find(x => x.unidad_id === b.dataset.cap);
      dialogo(`<h3>${esc(c.unidad)}</h3><label>Camas instaladas <input type="number" name="instaladas" min="0" max="500" value="${c.instaladas}"></label><label>Fuente si cambias las instaladas <input name="instaladas_fuente"></label>
        <label>Camas operativas hoy <input type="number" name="operativas" min="0" max="500" required value="${c.operativas ?? ''}"></label><label>Fuente de la cifra operativa <input name="operativas_fuente" required placeholder="Censo, acta, ORBIT…" value="${esc(c.operativas_fuente || '')}"></label>
        <label>Motivo de la diferencia <input name="motivo_diferencia" placeholder="Cierre por personal, mantenimiento, aislamiento…" value="${esc(c.motivo_diferencia || '')}"></label><menu><button value="cancel" formnovalidate>Cancelar</button><button value="ok" class="primary">Guardar</button></menu>`,
        async f => { await api('capacidad_guardar', { unidad_id: c.unidad_id, ...Object.fromEntries(f.entries()) }); aviso('Capacidad registrada.'); ir('capacidad'); });
    });
  },

  async fuentes() {
    const j = await api('fuentes');
    $('#vista').innerHTML = `<div class="head"><h1>Fuentes y sincronizaciones</h1></div><section class="card">${tablaFuentes(j.fuentes)}</section>
      <section class="card"><h2>Últimas sincronizaciones</h2><table><thead><tr><th>Fuente</th><th>Inicio</th><th>Estado</th><th>Registros</th><th>Mensaje</th><th>Por</th></tr></thead><tbody>
      ${j.sincronizaciones.map(s => `<tr><td>${esc(s.fuente_id)}</td><td>${esc(fecha(s.inicio))}</td><td>${esc(s.estado)}</td><td>${s.registros}</td><td>${esc(s.mensaje || '')}</td><td>${esc(s.disparada_por || '')}</td></tr>`).join('') || '<tr><td colspan="6">Sin sincronizaciones todavía.</td></tr>'}</tbody></table></section>`;
  },

  async proyectos() {
    const { tablero: t } = await api('tablero');
    $('#vista').innerHTML = `<div class="head"><h1>Proyectos institucionales</h1>${coord() ? '<button id="np" class="primary">Nuevo proyecto</button>' : ''}</div><section class="card">${t.s9_proyectos.length ? tablaProyectos(t.s9_proyectos, true) : '<p>No hay proyectos registrados.</p>'}</section>`;
    const form = (p = {}) => dialogo(`<h3>${p.id ? 'Actualizar' : 'Nuevo'} proyecto</h3><label>Nombre <input name="nombre" required value="${esc(p.nombre || '')}"></label><label>Responsable <input name="responsable" value="${esc(p.responsable || '')}"></label>
      <label>Estado <select name="estado">${['pendiente', 'en_curso', 'en_riesgo', 'terminado', 'suspendido'].map(s => `<option ${p.estado === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
      <label>Avance (%) <input type="number" name="avance" min="0" max="100" value="${p.avance ?? ''}"></label><label>Fecha objetivo <input type="date" name="fecha_objetivo" value="${esc(p.fecha_objetivo || '')}"></label><label>Nota <textarea name="nota">${esc(p.nota || '')}</textarea></label>
      <menu><button value="cancel" formnovalidate>Cancelar</button><button value="ok" class="primary">Guardar</button></menu>`, async f => { await api('proyecto_guardar', { id: p.id, ...Object.fromEntries(f.entries()) }); aviso('Proyecto guardado.'); ir('proyectos'); });
    $('#np')?.addEventListener('click', () => form());
    document.querySelectorAll('[data-proy]').forEach(b => b.onclick = () => form(t.s9_proyectos.find(p => String(p.id) === b.dataset.proy)));
  },

  async informes() {
    const { informes } = await api('informes');
    $('#vista').innerHTML = `<div class="head"><h1>Informes de los miércoles</h1></div><p class="banner">Se generan solos cada miércoles a las 7:00 a. m. (hora de Colombia) con las fuentes conectadas en ese momento.</p>
      <section class="card">${informes.length ? `<table><thead><tr><th>Semana</th><th>Generado</th><th>Por</th><th></th></tr></thead><tbody>${informes.map(i => `<tr><td>${esc(dia(i.semana))}</td><td>${esc(fecha(i.generado_en))}</td><td>${esc(i.generado_por)}</td><td><button data-inf="${esc(i.semana)}">Ver</button></td></tr>`).join('')}</tbody></table>` : '<p>Todavía no hay informes guardados.</p>'}</section><div id="inf"></div>`;
    document.querySelectorAll('[data-inf]').forEach(b => b.onclick = async () => {
      const j = await api('informe', null, { semana: b.dataset.inf }); const t = j.informe;
      $('#inf').innerHTML = `<section class="card print"><h2>Informe ejecutivo · semana que cierra el ${esc(dia(j.semana))}</h2><p class="src">Generado ${esc(fecha(j.generado_en))} por ${esc(j.generado_por)}</p><p class="banner">${esc(t.aviso)}</p>
        <h3>Alertas (${t.s3_alertas.length})</h3><ul class="alertas">${t.s3_alertas.map(a => `<li>${prio(a.prioridad)} ${esc(a.modulo)} · ${esc(a.texto)}</li>`).join('')}</ul>
        <h3>Decisiones por tomar (${t.s6_recomendadas.length})</h3><ul>${t.s6_recomendadas.map(d => `<li>${esc(d.titulo)} <small class="quiet">${esc(d.tipo)}</small></li>`).join('')}</ul>
        <h3>En curso (${t.s7_responsables.length})</h3><ul>${t.s7_responsables.map(d => `<li>${esc(d.titulo)} · ${esc(d.responsable)} · ${esc(d.fecha_compromiso)}</li>`).join('')}</ul>
        <h3>Fuentes</h3>${tablaFuentes(t.s10_fuentes)}<button id="imp">Imprimir o guardar en PDF</button></section>`;
      $('#imp').onclick = () => window.print();
    });
  },

  async auditoria() {
    const { auditoria } = await api('auditoria');
    $('#vista').innerHTML = `<div class="head"><h1>Auditoría</h1></div><section class="card"><table><thead><tr><th>Cuándo</th><th>Quién</th><th>Acción</th><th>Sobre</th><th>Detalle</th><th>IP</th></tr></thead><tbody>
      ${auditoria.map(a => `<tr><td>${esc(fecha(a.en))}</td><td>${esc(a.usuario || '')}</td><td>${esc(a.accion)}</td><td>${esc((a.entidad || '') + ' ' + (a.entidad_id || ''))}</td><td class="det">${esc(a.detalle || '')}</td><td>${esc(a.ip || '')}</td></tr>`).join('')}</tbody></table></section>`;
  },
};

function tablaFuentes(f) {
  const E = { conectada: 'Conectada', sin_configurar: 'Lista, sin configurar', no_conectada: 'No conectada' };
  const A = { verificado: '<span class="ac ok">sí</span>', no: '<span class="ac no">no</span>', sin_verificar: '<span class="ac sv">sin verificar</span>' };
  return `<table><thead><tr><th>Fuente</th><th>Estado</th><th>Fecha de corte</th><th>Cobertura</th><th title="Una persona puede entrar">Acceso manual</th><th title="CDO lee en solo consulta">Solo consulta</th><th title="CDO lee sin supervisión">Programada</th><th>Cómo / qué falta</th></tr></thead><tbody>${f.map(x => `<tr>
    <td>${esc(x.nombre)}${+x.indirecta ? ' <span class="tp">indirecta</span>' : ''}</td><td><span class="fs ${esc(x.estado)}">${esc(E[x.estado] || x.estado)}</span>${x.ultimo_estado && x.ultimo_estado !== 'ok' ? ` <span class="pr alta">${esc(x.ultimo_estado)}</span>` : ''}</td>
    <td>${esc(fecha(x.fecha_corte))}</td><td>${esc(x.cobertura || '—')}</td><td>${A[x.acceso_manual] || esc(x.acceso_manual)}</td><td>${A[x.lectura_consulta] || esc(x.lectura_consulta)}</td><td>${A[x.ejecucion_programada] || esc(x.ejecucion_programada)}</td>
    <td class="quiet">${esc(x.como || '')}${x.estado !== 'conectada' && x.falta ? '<br><b>Falta:</b> ' + esc(x.falta) : ''}${x.nota_acceso ? '<br>' + esc(x.nota_acceso) : ''}</td></tr>`).join('')}</tbody></table>`;
}
function tablaProyectos(p, editar) {
  return `<table><thead><tr><th>Proyecto</th><th>Responsable</th><th>Estado</th><th>Avance</th><th>Fecha objetivo</th><th>Actualizado</th>${editar && coord() ? '<th></th>' : ''}</tr></thead><tbody>${p.map(x => `<tr>
    <td>${esc(x.nombre)}${x.nota ? `<br><small class="quiet">${esc(x.nota)}</small>` : ''}</td><td>${esc(x.responsable || '—')}</td><td><span class="ps ${esc(x.estado)}">${esc(x.estado.replace('_', ' '))}</span></td><td>${x.avance ?? '—'}${x.avance != null ? ' %' : ''}</td><td>${esc(x.fecha_objetivo || '—')}</td>
    <td class="quiet">${esc(fecha(x.actualizado_en))} · ${esc(x.actualizado_por)}</td>${editar && coord() ? `<td><button data-proy="${x.id}">Editar</button></td>` : ''}</tr>`).join('')}</tbody></table>`;
}

api('sesion').then(entrar).catch(() => mostrarLogin());
})();
