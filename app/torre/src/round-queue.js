(function () {
  'use strict';
  const types = {
    clinical: 'Revisión clínica', transfer: 'Traslado',
    stay: 'Estancia', cost: 'Costo'
  };
  const roles = ['Equipo médico UCI', 'Enfermería UCI', 'Gestión de camas',
    'Enfermería de hospitalización', 'Coordinación UCI', 'Costos'];
  const seed = [
    { id: 'R05-review', code: 'R05', type: 'clinical', priority: 0, owner: roles[0],
      title: 'Revisar señal de cambio clínico simulada', opened: 7.5, due: 8, status: 'open' },
    { id: 'S01-transfer', code: 'S01', type: 'transfer', priority: 1, owner: roles[2],
      title: 'Asignar cama de hospitalización', opened: 4, due: 8, status: 'open',
      requested: 4, assigned: null, received: null, bed: 'H-401' },
    { id: 'P06-transfer', code: 'P06', type: 'transfer', priority: 1, owner: roles[3],
      title: 'Confirmar recepción en H-402', opened: 6, due: 9, status: 'open',
      requested: 6, assigned: 7, received: null, bed: 'H-402' },
    { id: 'A03-stay', code: 'A03', type: 'stay', priority: 2, owner: roles[4],
      title: 'Revisar diferencia entre estancia registrada y proyección', opened: 6, due: 10, status: 'open' },
    { id: 'I02-cost', code: 'I02', type: 'cost', priority: 3, owner: roles[5],
      title: 'Conciliar costo simulado frente al presupuesto', opened: 7, due: 11, status: 'open' }
  ];
  const fresh = () => ({ hour: 8, tasks: seed.map(task => ({ ...task })) });

  function list(state, type = 'all', handoff = false) {
    return state.tasks.filter(t => t.status !== 'closed' &&
      (type === 'all' || t.type === type) && (!handoff || t.status === 'deferred'))
      .sort((a, b) => a.priority - b.priority || a.due - b.due || a.opened - b.opened || a.id.localeCompare(b.id));
  }
  function phases(task, hour) {
    return {
      toBed: (task.assigned ?? hour) - task.requested,
      toReception: task.assigned === null ? null : (task.received ?? hour) - task.assigned,
      total: (task.received ?? hour) - task.requested
    };
  }
  function change(state, action) {
    if (action.kind === 'advance') return { ...state, hour: state.hour + 0.5 };
    const task = state.tasks.find(t => t.id === action.id);
    if (!task || task.status === 'closed') return state;
    let next;
    if (action.kind === 'defer' && roles.includes(action.owner) &&
        [0.5, 1, 2, 4].includes(action.hours)) {
      next = { ...task, status: 'deferred', owner: action.owner, due: state.hour + action.hours };
    } else if (action.kind === 'reopen' && task.status === 'deferred') {
      next = { ...task, status: 'open' };
    } else if (action.kind === 'assign' && task.type === 'transfer' && task.assigned === null) {
      next = { ...task, assigned: state.hour, title: 'Confirmar recepción en ' + task.bed,
        owner: roles[3], due: state.hour + 1, status: 'open' };
    } else if (action.kind === 'receive' && task.type === 'transfer' && task.assigned !== null) {
      next = { ...task, received: state.hour, closed: state.hour, status: 'closed' };
    } else if (action.kind === 'resolve' && task.type !== 'transfer') {
      next = { ...task, status: 'closed', closed: state.hour };
    } else return state;
    return { ...state, tasks: state.tasks.map(t => t.id === next.id ? next : t) };
  }
  function restore(raw) {
    try {
      const saved = JSON.parse(raw);
      if (!Number.isFinite(saved.hour) || saved.hour < 8 ||
          !Array.isArray(saved.tasks) || saved.tasks.length !== seed.length ||
          saved.tasks.some((t, i) => t.id !== seed[i].id || t.code !== seed[i].code ||
            t.type !== seed[i].type || !roles.includes(t.owner) ||
            !['open', 'deferred', 'closed'].includes(t.status) || !Number.isFinite(t.due) ||
            (t.type === 'transfer' && (!Number.isFinite(t.requested) || t.requested > saved.hour ||
              (t.assigned !== null && (!Number.isFinite(t.assigned) || t.assigned < t.requested || t.assigned > saved.hour)) ||
              (t.received !== null && (t.assigned === null || !Number.isFinite(t.received) || t.received < t.assigned || t.received > saved.hour)))))) return fresh();
      return saved;
    } catch { return fresh(); }
  }
  const logic = { fresh, list, phases, change, restore };
  if (typeof module === 'object' && module.exports) { module.exports = logic; return; }
  const pane = document.getElementById('roundQueue');
  if (!pane) return;
  const out = document.getElementById('queueCards'), history = document.getElementById('queueHistory'),
    count = document.getElementById('queueCount'), update = document.getElementById('queueUpdate'),
    clock = document.getElementById('queueHour'), filters = document.getElementById('queueFilter'),
    onlyHandoff = document.getElementById('queueHandoff'), mode = document.getElementById('queueMapMode'),
    home = document.getElementById('queueMapExit');
  const storageKey = 'cdo-round-queue-v1';
  let state = fresh(), mapMode = false;
  try { state = restore(sessionStorage.getItem(storageKey)); } catch {}
  const node = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  const button = (label, callback) => {
    const el = node('button', label);
    el.type = 'button';
    el.addEventListener('click', callback);
    return el;
  };
  const hr = n => 'h ' + new Intl.NumberFormat('es-CO', { maximumFractionDigits: 1 }).format(n);
  const elapsed = n => hr(n).slice(2) + ' h';
  const save = () => { try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch {
    update.textContent += ' El navegador no guardará cambios al recargar.';
  } };
  const redrawMap = () => {
    if (typeof atlasUI === 'function') atlasUI();
  };
  const leave = () => {
    if (!mapMode) return;
    mapMode = false;
    mode.hidden = true;
    redrawMap();
  };
  function showCase(t) {
    if (typeof atlasPick !== 'function' || !atlasById[t.code]) return;
    if (missionStage >= 0) missionExit();
    mapMode = true;
    mode.hidden = false;
    atlasPick(t.code);
    document.getElementById('atZoom').click();
    document.getElementById('queueMapMode').scrollIntoView({ block: 'nearest' });
    home.focus({ preventScroll: true });
  }
  // On the map, the queue is an explicitly separate, simulated shift.
  // Outside this mode the individual trajectory and original transfer exercise are untouched.
  window.CdoRoundQueue = {
    getState() { return state; },   // lectura para el panel del turno (cdo-shell.js)
    atlasState(code) {
      if (!mapMode) return null;
      const t = state.tasks.find(task => task.code === code);
      if (!t) return null;
      const inWard = t.type === 'transfer' && t.received !== null;
      const room = inWard ? 'ward' : 'icu';
      return { room, bed: room, h: state.hour, record: false, roundQueue: true,
        title: inWard ? 'Recepción confirmada en ' + t.bed : t.status === 'closed' ? 'Pendiente cerrado en la ronda' : t.title,
        desc: inWard ? 'La cama UCI ya no está ocupada por este caso en el turno simulado.' :
          'Turno simulado: ' + (t.status === 'closed' ? 'sin pendiente activo.' : t.owner + ' · revisión ' + hr(t.due) + '.') };
    }
  };
  function acts(t, kind, extra) {
    const next = change(state, { id: t?.id, kind, ...extra });
    if (next === state) return;
    state = next;
    const messages = { advance: 'Reloj adelantado 30 minutos.', defer: 'Pendiente enviado a entrega de turno.',
      reopen: 'Pendiente de vuelta a la ronda.', assign: 'Cama asignada. Falta confirmar recepción.',
      receive: 'Recepción confirmada. Cama UCI liberada en el turno simulado.', resolve: 'Pendiente resuelto.' };
    update.textContent = (t ? t.code + ': ' : '') + messages[kind];
    save();
    render();
    if (mapMode) redrawMap();
    if (t) (document.getElementById('queue-' + t.id) || document.getElementById('queueTitle')).focus({ preventScroll: true });
  }
  function transferDetails(t) {
    const d = phases(t, state.hour);
    const summary = [
      'Solicitud ' + hr(t.requested),
      t.assigned === null ? 'Asignación pendiente' : 'Cama ' + t.bed + ' asignada ' + hr(t.assigned),
      t.received === null ? 'Recepción pendiente' : 'Recepción ' + hr(t.received),
      'Solicitud → cama: ' + elapsed(d.toBed),
      'Cama → recepción: ' + (d.toReception === null ? 'aún no inicia' : elapsed(d.toReception)),
      'Tiempo total: ' + elapsed(d.total)
    ];
    return node('p', summary.join(' · '), 'queue-phases');
  }
  function render() {
    const total = list(state).length, handover = list(state, 'all', true).length;
    clock.textContent = hr(state.hour);
    count.textContent = total + ' pendientes · ' + handover + ' diferidos a entrega';
    out.replaceChildren();
    const tasks = list(state, filters.value, onlyHandoff.checked);
    if (!tasks.length) out.append(node('p', 'No hay pendientes en esta vista.', 'queue-empty'));
    for (const t of tasks) {
      const card = node('article', undefined, 'queue-card queue-' + t.type);
      const title = node('h4', t.code + ' · ' + t.title);
      title.id = 'queue-' + t.id;
      title.tabIndex = -1;
      card.append(node('span', types[t.type] + (t.status === 'deferred' ? ' · entrega de turno' : ''), 'queue-tag'), title,
        node('p', t.owner + ' · abierto hace ' + elapsed(state.hour - t.opened) +
          ' · revisar ' + hr(t.due) + (t.due < state.hour ? ' · vencido en la simulación' : ''), 'queue-owner'));
      if (t.type === 'transfer') card.append(transferDetails(t));
      const actions = node('div', undefined, 'queue-actions');
      actions.append(button('Ver avatar', () => showCase(t)));
      const action = t.type !== 'transfer' ? 'resolve' : t.assigned === null ? 'assign' : 'receive';
      actions.append(button({ resolve: 'Marcar resuelto', assign: 'Asignar ' + t.bed, receive: 'Confirmar recepción' }[action],
        () => acts(t, action)));
      if (t.status === 'deferred') actions.append(button('Retomar en ronda', () => acts(t, 'reopen')));
      card.append(actions);
      const controls = node('details', undefined, 'queue-defer');
      const labels = node('div', undefined, 'queue-actions'), owner = node('select'), delay = node('select');
      const roleLabel = node('label', 'Responsable'), delayLabel = node('label', 'Revisar en');
      for (const role of roles) owner.add(new Option(role, role, false, role === t.owner));
      for (const h of [0.5, 1, 2, 4]) delay.add(new Option(h === 0.5 ? '30 min' : elapsed(h), String(h), h === 1, h === 1));
      roleLabel.append(owner); delayLabel.append(delay);
      labels.append(roleLabel, delayLabel, button('Guardar para la entrega', () =>
        acts(t, 'defer', { owner: owner.value, hours: Number(delay.value) })));
      controls.append(node('summary', t.status === 'deferred' ? 'Actualizar entrega' : 'Diferir a la entrega de turno'), labels);
      card.append(controls);
      out.append(card);
    }
    history.replaceChildren();
    for (const t of state.tasks.filter(task => task.status === 'closed').sort((a, b) => b.closed - a.closed)) {
      const item = node('div', undefined, 'queue-history-row');
      item.append(node('strong', t.code + ' · ' + (t.type === 'transfer' ? 'Traslado completado' : t.title)),
        node('p', 'Cerrado ' + hr(t.closed)));
      if (t.type === 'transfer') item.append(transferDetails(t), button('Ver avatar en piso', () => showCase(t)));
      history.append(item);
    }
    if (!history.children.length) history.append(node('p', 'Todavía no hay pendientes cerrados.'));
  }
  document.getElementById('queueAdvance').addEventListener('click', () => acts(null, 'advance'));
  const reset = document.getElementById('queueReset'), resetConfirm = document.getElementById('queueResetConfirm');
  reset.addEventListener('click', () => { resetConfirm.hidden = !resetConfirm.hidden; reset.setAttribute('aria-expanded', String(!resetConfirm.hidden)); });
  document.getElementById('queueResetYes').addEventListener('click', () => {
    state = fresh(); save(); render(); if (mapMode) redrawMap();
    resetConfirm.hidden = true; reset.setAttribute('aria-expanded', 'false'); reset.focus();
    update.textContent = 'Turno simulado reiniciado.';
  });
  for (const el of [filters, onlyHandoff]) el.addEventListener('change', render);
  home.addEventListener('click', () => { leave(); document.getElementById('queueTitle').focus(); });
  for (const id of ['atStart', 'atHome', 'missionStart', 'atlasTrail']) {
    document.getElementById(id).addEventListener('click', leave, true);
  }
  document.getElementById('queueToggleLink').addEventListener('click', () => document.getElementById('queueTitle').focus());
  render();
})();
