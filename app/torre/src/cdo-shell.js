/* Torre de gestión UCI · capa de presentación (app Central de costos e inventario).
 * - Agrupa las 13 pestañas originales en 6 grupos con nombres en español claro.
 * - «Hoy» abre con un panel del turno: camas por servicio, pendientes por tipo y traslados en espera.
 * - No cambia la lógica del simulador: cada botón llama a la pestaña original (ir/nav), así siguen
 *   funcionando sus flujos y pruebas. Solo lee datos de demostración del 3D y de la bandeja de ronda.
 */
(function () {
  'use strict';
  const nav = document.getElementById('nav');
  if (!nav) return;
  const $ = id => document.getElementById(id);
  const GROUPS = [
    { id: 'hoy', icon: '🗓️', name: 'Hoy', tabs: [['Torre UCI', 'Turno y hospital 3D']] },
    { id: 'pac', icon: '🧑‍⚕️', name: 'Pacientes', tabs: [['Trayectoria individual', 'Trayectoria del paciente'], ['Estancia y riesgos', 'Estancia y riesgos'], ['CDO Recovery Intelligence', 'Seguimiento después de la UCI']] },
    { id: 'cos', icon: '💰', name: 'Costos y presupuesto', tabs: [['Predicción y costo', 'Predicción y costo'], ['Presupuesto', 'Presupuesto médico'], ['ÁGORA', 'Actividad por programa']] },
    { id: 'res', icon: '❤️', name: 'Resultados en salud', tabs: [['CDO Predictive Intelligence', 'Desenlaces de casos parecidos'], ['Economía en salud', 'Comparar dos recorridos'], ['Riesgos, QALY y DALY', 'Riesgo y valor en salud'], ['CDO Health Economics', 'Comparaciones guardadas']] },
    { id: 'con', icon: '🧭', name: 'Cómo se conecta', tabs: [['Vista integrada', 'Del paciente al presupuesto']] },
    { id: 'fue', icon: '📚', name: 'Fuentes', tabs: [['Fuentes', 'Fuentes y alcance']] }
  ];
  const groupOf = tab => GROUPS.find(g => g.tabs.some(t => t[0] === tab));
  const last = {};                                   // última sub-pestaña abierta en cada grupo
  const embedded = window.top !== window;
  document.body.classList.add('cdo');
  if (embedded) document.body.classList.add('cdo-embedded');

  /* ---------- encabezado único ---------- */
  const shell = document.createElement('div');
  shell.id = 'cdoShell';
  shell.className = 'cdo-shell';
  shell.innerHTML = `<div class="cdo-top"><span class="cdo-logo" aria-hidden="true">🏢</span><div><b>Torre de gestión UCI</b>
    <small>Simulador de demostración · casos con códigos, sin pacientes reales · no conectado a ORBIT ni SIIS</small></div></div>
    <nav class="cdo-groups" aria-label="Secciones de la torre">${GROUPS.map(g => `<button type="button" data-g="${g.id}"><span aria-hidden="true">${g.icon}</span> ${g.name}</button>`).join('')}</nav>
    <nav class="cdo-sub" aria-label="Partes de la sección"></nav>`;
  document.body.prepend(shell);
  const sub = shell.querySelector('.cdo-sub');

  function original(tab) { return [...nav.children].find(b => b.textContent === tab); }
  function current() { const p = [...document.querySelectorAll('[data-tab]')].find(x => !x.hidden); return p ? p.dataset.tab : null; }
  function go(tab) { const b = original(tab); if (!b) return; if (current() !== tab) b.click(); sync(); window.scrollTo({ top: 0 }); }
  function sync() {
    const tab = current(), g = groupOf(tab);
    if (!g) return;
    last[g.id] = tab;
    shell.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-current', String(b.dataset.g === g.id)));
    sub.hidden = g.tabs.length < 2;
    sub.innerHTML = g.tabs.map(([t, label]) => `<button type="button" data-t="${t}" aria-current="${t === tab}">${label}</button>`).join('');
    document.body.dataset.cdoGroup = g.id;
    if (g.id === 'hoy') paintToday();
    if (embedded) try { window.parent.postMessage({ cdoTab: tab }, '*'); } catch { }
  }
  shell.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.g) { const g = GROUPS.find(x => x.id === b.dataset.g); go(last[g.id] || g.tabs[0][0]); }
    else if (b.dataset.t) go(b.dataset.t);
  });
  // Botones internos del simulador (p. ej. «Ver edificio por pisos») también cambian de pestaña: seguirlos.
  const mo = new MutationObserver(() => sync());
  document.querySelectorAll('[data-tab]').forEach(p => mo.observe(p, { attributes: true, attributeFilter: ['hidden'] }));

  /* ---------- panel del turno («Hoy») ---------- */
  const pane = document.querySelector('[data-tab="Torre UCI"]');
  const head = pane && pane.querySelector('.camp-head');
  const today = document.createElement('section');
  today.id = 'cdoToday';
  today.className = 'cdo-today';
  today.setAttribute('aria-label', 'Resumen del turno');
  if (head) head.after(today); else if (pane) pane.prepend(today);
  const TYPES = { clinical: ['Revisión clínica', '#c2413b'], transfer: ['Traslado', '#d9730d'], stay: ['Estancia', '#2f6db5'], cost: ['Costo', '#7b4bb3'] };
  function beds() {
    try {
      // eslint-disable-next-line no-undef
      return demoServices.map((key, j) => ({ name: atlasServices[key][0], occ: atlasCases.filter(a => atlasCurrent(a).bed === key).length, cap: [8, 8, 10][j] }));
    } catch { return []; }
  }
  function tasks() { try { return window.CdoRoundQueue?.getState?.() || null; } catch { return null; } }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let lastHtml = '';
  function paintToday() {
    if (!pane || pane.hidden) return;
    const st = tasks(), list = st ? st.tasks : [], open = list.filter(t => t.status === 'open'), def = list.filter(t => t.status === 'deferred');
    const waiting = list.filter(t => t.type === 'transfer' && t.status !== 'closed' && t.received === null);
    const hour = st ? st.hour : null;
    const bedHtml = beds().map(b => {
      const pct = b.cap ? b.occ / b.cap : 0, lvl = pct >= .9 ? 'hi' : pct >= .7 ? 'mid' : 'ok';
      return `<div class="cdo-bed ${lvl}"><span>${esc(b.name)}</span><b>${b.occ} <small>de ${b.cap}</small></b><i style="--w:${Math.round(pct * 100)}%"></i><em>${b.cap - b.occ} libre${b.cap - b.occ === 1 ? '' : 's'}</em></div>`;
    }).join('');
    const byType = Object.entries(TYPES).map(([k, [label, color]]) => {
      const n = open.filter(t => t.type === k).length;
      return `<li style="--c:${color}" class="${n ? '' : 'zero'}"><b>${n}</b> ${label}</li>`;
    }).join('');
    const waitHtml = waiting.length ? waiting.map(t => {
      const since = hour != null ? Math.max(0, hour - t.requested) : 0;
      const step = t.assigned === null ? 'esperando cama' : 'esperando recepción en ' + esc(t.bed);
      return `<li><b>${esc(t.code)}</b> ${step} · <span class="cdo-wait ${since >= 4 ? 'long' : ''}">${since.toLocaleString('es-CO', { maximumFractionDigits: 1 })} h</span></li>`;
    }).join('') : '<li class="zero">Ningún traslado esperando</li>';
    const html = `<div class="cdo-today-head"><div><small>PANEL DEL TURNO · DEMOSTRACIÓN</small><h3>Así va el turno</h3></div>${hour != null ? `<div class="cdo-clock">⏱ Hora ${hour.toLocaleString('es-CO', { maximumFractionDigits: 1 })}</div>` : ''}</div>
      <div class="cdo-today-grid">
        <div class="cdo-card"><h4>🛏 Camas ocupadas</h4><div class="cdo-beds">${bedHtml || '<p>Sin datos del hospital 3D.</p>'}</div></div>
        <div class="cdo-card"><h4>📋 Pendientes abiertos <span class="cdo-n">${open.length}</span></h4><ul class="cdo-types">${byType}</ul>${def.length ? `<p class="cdo-note">${def.length} pasado${def.length === 1 ? '' : 's'} a la entrega de turno</p>` : ''}
          <button type="button" class="cdo-link" data-jump="queueTitle">Ver y resolver pendientes ↓</button></div>
        <div class="cdo-card"><h4>🚑 Traslados en espera <span class="cdo-n">${waiting.length}</span></h4><ul class="cdo-waits">${waitHtml}</ul>
          <button type="button" class="cdo-link" data-jump="atlasMap">Ver el hospital 3D ↓</button></div>
      </div>`;
    if (html !== lastHtml) { today.innerHTML = html; lastHtml = html; }
  }
  today.addEventListener('click', e => {
    const id = e.target.closest('[data-jump]')?.dataset.jump; if (!id) return;
    const el = $(id) || document.querySelector('#atlas3D canvas, #atlas3D svg') || $('atlas3D');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  pane?.addEventListener('click', () => setTimeout(paintToday, 60));
  pane?.addEventListener('change', () => setTimeout(paintToday, 60));
  setInterval(() => { if (document.visibilityState === 'visible') paintToday(); }, 1500);

  // Dentro de la app el menú del coordinador elige la parte: este encabezado se oculta y la app llama a cdoGo.
  window.cdoGo = go;
  // Abre en «Hoy» (antes abría en la trayectoria individual).
  go('Torre UCI');
})();
