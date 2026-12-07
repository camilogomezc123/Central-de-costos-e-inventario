<?php
/**
 * DOT · agente de coordinación de CDO Intelligence (fase 1: reglas sobre fuentes reales conectadas).
 * Recopila (sincroniza), valida, cruza, identifica desviaciones y PROPONE decisiones con justificación y fuente.
 * Nunca aprueba ni ejecuta nada: toda decisión queda «propuesta» en la bandeja hasta que una persona actúe.
 * Si una fuente no está conectada, DOT no la suple con supuestos: lo informa como limitación.
 * En la fase 2 se suman las reglas de conciliación ORBIT/entregas de UCI CONTROL AI (agente local).
 */
declare(strict_types=1);
require_once __DIR__ . '/capacidad.php';
require_once __DIR__ . '/turnos.php';

/** Sincroniza las fuentes conectables desde el servidor. */
function dot_recopilar(string $por): array {
  if (cdo_sinteticos()) return ['modo' => ['ok' => false, 'mensaje' => 'Modo sintético: no se leen fuentes reales']];
  $r = ['inventario' => cdo_sync_inventario($por)];
  $cfg = cdo_config()['turnos'] ?? [];
  $r['turnos'] = (!empty($cfg['url']) && !empty($cfg['clave'])) ? cdo_sync_turnos_semana($por) : ['ok' => false, 'mensaje' => 'sin configurar'];
  return $r;
}

function dot_alerta(array &$a, string $prio, string $modulo, string $texto, string $fuente, ?array $propuesta = null): void {
  $a[] = ['prioridad' => $prio, 'modulo' => $modulo, 'texto' => $texto, 'fuente' => $fuente, 'propuesta' => $propuesta];
}

/** Analiza el estado actual y devuelve alertas priorizadas. Con $proponer=true registra las propuestas en la bandeja. */
function dot_analizar(bool $proponer = false): array {
  $sem = cdo_miercoles();
  $alertas = [];
  $inv = cdo_resumen_inventario($sem);
  $cap = [];
  foreach (cdo_capacidad() as $c) $cap[$c['unidad_id']] = $c;

  // Fuentes desactualizadas o caídas
  foreach (cdo_db()->query('SELECT * FROM fuentes')->fetchAll() as $f) {
    if ($f['estado'] === 'conectada' && $f['frecuencia_horas'] && $f['ultima_sync'] && strtotime($f['ultima_sync']) < time() - 2 * 3600 * (int)$f['frecuencia_horas']) {
      dot_alerta($alertas, 'media', 'Executive', "{$f['nombre']}: última actualización " . date('Y-m-d H:i', strtotime($f['ultima_sync'])) . ', fuera de su frecuencia', 'Registro de sincronizaciones');
    }
    if ($f['ultimo_estado'] && !in_array($f['ultimo_estado'], ['ok', 'en_curso'], true)) {
      dot_alerta($alertas, 'alta', 'Executive', "{$f['nombre']}: la última sincronización terminó en «{$f['ultimo_estado']}»", 'Registro de sincronizaciones');
    }
  }

  if ($inv) {
    $fuenteInv = 'Inventario UCI (estado del ' . substr((string)$inv['actualizado'], 0, 16) . ')';
    foreach ($inv['unidades'] as $u) {
      $c = $cap[$u['id']] ?? null;
      $op = $c && $c['operativas'] !== null ? (int)$c['operativas'] : null;
      $base = $op ?? (int)($c['instaladas'] ?? $u['camas']);
      if ($op === null) {
        dot_alerta($alertas, 'media', 'Clinical', "{$u['nombre']}: capacidad operativa sin registrar; la ocupación se calcula sobre $base camas instaladas", 'Capacidad',
          ['impacto' => 'Sin camas operativas no se sabe la ocupación real ni cuántos ingresos se pueden aceptar.', 'clave_origen' => "cap-op|{$u['id']}", 'titulo' => "Registrar camas operativas de {$u['nombre']} con su fuente", 'tipo' => 'operativa', 'modulo' => 'Clinical', 'prioridad' => 'media',
           'justificacion' => "La app tiene {$u['camas']} camas instaladas (" . CDO_FUENTE_INSTALADA_APP . ") y no hay cifra operativa. Sin ella la ocupación real no se puede calcular.", 'fuentes' => 'Capacidad; app/data.js']);
      }
      if ($op !== null && $u['marcadas'] > $op) {
        dot_alerta($alertas, 'alta', 'Clinical', "{$u['nombre']}: {$u['marcadas']} camas marcadas ocupadas y solo $op operativas", $fuenteInv . '; Capacidad',
          ['impacto' => 'La ocupación reportada no es confiable mientras las cifras no coincidan.', 'clave_origen' => "cap-exceso|{$u['id']}|$sem", 'titulo' => "Conciliar camas ocupadas y operativas de {$u['nombre']}", 'tipo' => 'operativa', 'modulo' => 'Clinical', 'prioridad' => 'alta',
           'justificacion' => "El personal marcó {$u['marcadas']} camas ocupadas en la app y la capacidad operativa registrada es $op. Una de las dos cifras no está al día.", 'fuentes' => 'Inventario UCI; Capacidad']);
      }
      $pct = $base > 0 ? $u['marcadas'] / $base : 0;
      if ($base > 0 && $pct >= 0.9) {
        $piso = $u['perfiles']['piso'];
        dot_alerta($alertas, 'alta', 'Clinical', "{$u['nombre']}: ocupación " . round($pct * 100) . " % ({$u['marcadas']} de $base)" . ($piso ? ", $piso con criterio de piso" : ''), $fuenteInv,
          $piso ? ['impacto' => 'Liberar camas con criterio de piso abre cupo para ingresos críticos.', 'clave_origen' => "piso|{$u['id']}|$sem", 'titulo' => "Revisar egreso a piso de $piso paciente(s) de {$u['nombre']}", 'tipo' => 'clinica', 'modulo' => 'Clinical', 'prioridad' => 'alta',
           'justificacion' => "Ocupación de " . round($pct * 100) . " % sobre $base camas" . ($op === null ? ' instaladas' : ' operativas') . " y $piso cama(s) marcadas «Para piso» por el personal. La decisión de egreso es clínica y la toma el equipo tratante.", 'fuentes' => 'Inventario UCI (camas marcadas por el personal)'] : null);
      }
      if ($u['marcadas'] > 0 && $u['dias_con_registro'] === 0) {
        dot_alerta($alertas, 'media', 'Inventory', "{$u['nombre']}: tiene camas ocupadas y nadie anotó consumo en la semana", $fuenteInv,
          ['impacto' => 'Sin registro, el costo y las existencias de la unidad quedan subestimados.', 'clave_origen' => "registro|{$u['id']}|$sem", 'titulo' => "Verificar el registro de consumo de {$u['nombre']}", 'tipo' => 'operativa', 'modulo' => 'Inventory', 'prioridad' => 'media',
           'justificacion' => "{$u['marcadas']} camas ocupadas y 0 días con consumo anotado a mano entre {$inv['semana']['desde']} y {$inv['semana']['hasta']}. Solo cuenta el descuento automático, que no incluye eventos (curaciones, catéteres).", 'fuentes' => 'Inventario UCI']);
      }
      if ($u['costo_semana'] > 0 && $u['costo_semana_prev'] > 0 && $u['costo_semana'] > 1.3 * $u['costo_semana_prev']) {
        $v = round(100 * ($u['costo_semana'] / $u['costo_semana_prev'] - 1));
        dot_alerta($alertas, 'media', 'Health Economics', "{$u['nombre']}: costo de insumos registrado +$v % frente a la semana anterior", $fuenteInv,
          ['impacto' => 'Un aumento sin explicación puede ser consumo real, error de digitación o cambio de precio.', 'clave_origen' => "costo|{$u['id']}|$sem", 'titulo' => "Revisar el aumento de costo de insumos en {$u['nombre']}", 'tipo' => 'operativa', 'modulo' => 'Health Economics', 'prioridad' => 'media',
           'justificacion' => "Costo de insumos registrado: $" . number_format($u['costo_semana'], 0, ',', '.') . " esta semana contra $" . number_format($u['costo_semana_prev'], 0, ',', '.') . " la anterior. Es costo de insumos con precio, no costo total ni rentabilidad.", 'fuentes' => 'Inventario UCI']);
      }
    }
    $cat = $inv['catalogo'];
    if ($cat['activos'] > 0 && $cat['sin_precio'] / $cat['activos'] > 0.2) {
      dot_alerta($alertas, 'media', 'Health Economics', "{$cat['sin_precio']} de {$cat['activos']} insumos sin precio: el costo registrado está incompleto", $fuenteInv,
        ['impacto' => 'El costo de insumos queda subestimado; no puede presentarse como completo.', 'clave_origen' => "precios|$sem", 'titulo' => "Completar el precio de {$cat['sin_precio']} insumos", 'tipo' => 'operativa', 'modulo' => 'Health Economics', 'prioridad' => 'media',
         'justificacion' => "Los insumos sin precio no suman al costo. Mientras falten, ninguna cifra de costo puede presentarse como completa.", 'fuentes' => 'Inventario UCI (catálogo)']);
    }
    $p = $inv['pendientes'];
    if ($p['pedidos_uci'] + $p['pedidos_bodega'] + $p['prestamos'] > 0) {
      dot_alerta($alertas, 'baja', 'Inventory', "Pendientes: {$p['pedidos_uci']} pedidos de UCI, {$p['pedidos_bodega']} pedidos a bodega principal, {$p['prestamos']} préstamos", $fuenteInv);
    }
  } else {
    dot_alerta($alertas, 'alta', 'Inventory', 'El servidor no tiene datos compartidos del inventario (data/estado.json)', 'Inventario UCI');
  }

  // Turnos
  $tur = cdo_turnos_de(cdo_today());
  if ($tur) {
    if (!$tur[0]['programacion_cargada']) {
      dot_alerta($alertas, 'alta', 'Workforce', 'No hay programación mensual de turnos cargada para hoy', 'API de turnos',
        ['impacto' => 'No se puede confirmar quién cubre cada UCI en el periodo.', 'clave_origen' => 'turnos-prog|' . substr(cdo_today(), 0, 7), 'titulo' => 'Cargar la programación mensual de turnos', 'tipo' => 'operativa', 'modulo' => 'Workforce', 'prioridad' => 'alta',
         'justificacion' => 'La API de turnos indica programacion_cargada = falso. Sin ella no se puede saber quién está asignado.', 'fuentes' => 'API de turnos']);
    }
    foreach ($tur as $t) if ($t['estado'] === 'sin_turnos_registrados') {
      dot_alerta($alertas, 'media', 'Workforce', "{$t['uci_nombre']}: la API no devolvió turnos para hoy (no significa que esté sin personal)", 'API de turnos',
        ['impacto' => 'Posible vacío de cobertura médica hoy.', 'clave_origen' => "turnos-uci|{$t['uci_codigo']}|" . cdo_today(), 'titulo' => "Confirmar la cobertura médica de {$t['uci_nombre']} hoy", 'tipo' => 'operativa', 'modulo' => 'Workforce', 'prioridad' => 'media',
         'justificacion' => 'La API de turnos no devolvió asignaciones para esta UCI hoy. Puede ser un vacío en la programación o un turno no registrado.', 'fuentes' => 'API de turnos']);
    }
  }

  // Seguimiento de decisiones
  foreach (cdo_decisiones() as $d) {
    if ($d['vencida']) dot_alerta($alertas, 'alta', 'Executive', "Decisión vencida: «{$d['titulo']}» ({$d['responsable']}, compromiso {$d['fecha_compromiso']})", 'Bandeja de decisiones');
    if ($d['retomar']) dot_alerta($alertas, 'media', 'Executive', "Decisión pospuesta para retomar: «{$d['titulo']}»", 'Bandeja de decisiones');
  }

  $orden = ['alta' => 0, 'media' => 1, 'baja' => 2];
  usort($alertas, fn($x, $y) => $orden[$x['prioridad']] <=> $orden[$y['prioridad']]);
  $nuevas = 0; $resueltas = 0;
  if ($proponer) {
    $map = ['Clinical' => ['camas', 'inventario'], 'Inventory' => ['finanzas', 'inventario'], 'Health Economics' => ['finanzas', 'inventario'], 'Workforce' => ['turnos', 'turnos']];
    $fx = cdo_fuentes_idx();
    $vigentes = [];
    foreach ($alertas as $a) {
      if (!$a['propuesta']) continue;
      [$dom, $fid] = $map[$a['modulo']] ?? ['calidad', null];
      $p = $a['propuesta'] + ['dominio' => $dom, 'fuente_id' => $fid, 'que_cambio' => $a['texto'], 'fecha_corte' => $fx[$fid]['fecha_corte'] ?? null,
        'fecha_limite' => $a['prioridad'] === 'alta' ? cdo_today() : cdo_miercoles(date('Y-m-d', strtotime('+1 day')))];
      $vigentes[$p['clave_origen']] = true;
      if (cdo_decision_crear($p, 'DOT', 'DOT')) $nuevas++;
    }
    // Lo que DOT propuso antes y la fuente ya no muestra → «Por verificar» (solo si esa fuente está disponible).
    $q = cdo_db()->query("SELECT id, clave_origen FROM decisiones WHERE origen='DOT' AND resuelto_en_fuente IS NULL AND estado NOT IN ('cumplida','no_cumplida','rechazada')");
    foreach ($q->fetchAll() as $d) if (!isset($vigentes[$d['clave_origen']]) && cdo_marcar_resuelto_en_fuente((int)$d['id'])) $resueltas++;
  }
  return ['alertas' => $alertas, 'propuestas_nuevas' => $nuevas, 'resueltas_en_fuente' => $resueltas, 'inventario' => $inv, 'capacidad' => array_values($cap), 'turnos' => $tur];
}
