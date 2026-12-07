<?php
/**
 * CDO Intelligence · tablero ejecutivo de los miércoles (10 secciones) e informe semanal.
 * Regla de oro: cada sección dice de qué fuente sale, cuándo se actualizó y qué cubre.
 * Si la fuente no está conectada, la sección lo dice y no muestra cifras.
 * Nunca incluye casos del simulador (Torre de gestión): esos viven aparte y no se suman a nada.
 */
declare(strict_types=1);
require_once __DIR__ . '/dot.php';
require_once __DIR__ . '/dominios.php';

function cdo_fuentes(): array {
  return cdo_db()->query("SELECT f.*, (SELECT mensaje FROM sincronizaciones s WHERE s.fuente_id=f.id ORDER BY s.id DESC LIMIT 1) AS ultimo_mensaje FROM fuentes f ORDER BY CASE estado WHEN 'conectada' THEN 0 ELSE 1 END, nombre")->fetchAll();
}

function cdo_no_disponible(string $por, string $fase): array {
  return ['disponible' => false, 'nota' => "Sin fuente conectada: $por. Se activa en la $fase."];
}

function cdo_tablero(): array {
  $sem = cdo_miercoles();
  $dot = dot_analizar(false);
  $inv = $dot['inventario'];
  $capIdx = [];
  foreach ($dot['capacidad'] as $c) $capIdx[$c['unidad_id']] = $c;

  // 1 y 5 · estado actual y análisis por unidad
  $unidades = [];
  $tot = ['instaladas' => 0, 'operativas' => 0, 'operativas_registradas' => 0, 'marcadas' => 0];
  foreach (($inv['unidades'] ?? []) as $u) {
    $c = $capIdx[$u['id']] ?? null;
    $inst = (int)($c['instaladas'] ?? $u['camas']);
    $op = $c && $c['operativas'] !== null ? (int)$c['operativas'] : null;
    $tot['instaladas'] += $inst; $tot['marcadas'] += $u['marcadas'];
    if ($op !== null) { $tot['operativas'] += $op; $tot['operativas_registradas']++; }
    $unidades[] = ['id' => $u['id'], 'unidad' => $u['nombre'], 'nivel' => $u['nivel'], 'instaladas' => $inst, 'instaladas_fuente' => $c['instaladas_fuente'] ?? CDO_FUENTE_INSTALADA_APP,
      'operativas' => $op, 'operativas_fuente' => $c['operativas_fuente'] ?? null, 'motivo_diferencia' => $c['motivo_diferencia'] ?? null,
      'marcadas' => $u['marcadas'], 'ocupacion_pct' => ($op ?? $inst) > 0 ? round(100 * $u['marcadas'] / ($op ?? $inst)) : null, 'ocupacion_base' => $op === null ? 'instaladas' : 'operativas',
      'perfiles' => $u['perfiles'], 'costo_semana' => round($u['costo_semana']), 'costo_semana_prev' => round($u['costo_semana_prev']),
      'lineas' => $u['lineas'], 'lineas_sin_precio' => $u['lineas_sin_precio'], 'dias_con_registro' => $u['dias_con_registro']];
  }
  $fInv = ['fuente' => 'Inventario UCI (camas marcadas por el personal en la app; no es el censo de ORBIT)', 'actualizado' => $inv['actualizado'] ?? null];

  // 2 · indicadores
  $perf = ['tot' => 0, 'tqt' => 0, 'vasoactivo' => 0, 'estable' => 0, 'piso' => 0];
  foreach ($unidades as $u) foreach ($perf as $k => $_) $perf[$k] += $u['perfiles'][$k];
  $costo = array_sum(array_column($unidades, 'costo_semana'));
  $costoPrev = array_sum(array_column($unidades, 'costo_semana_prev'));
  $lineas = array_sum(array_column($unidades, 'lineas'));
  $sinPrecio = array_sum(array_column($unidades, 'lineas_sin_precio'));
  $tur = $dot['turnos'];
  $turF = cdo_db()->query("SELECT ultima_sync, cobertura FROM fuentes WHERE id='turnos'")->fetch();

  $decs = cdo_decisiones();
  $propuestas = array_values(array_filter($decs, fn($d) => $d['estado'] === 'propuesta' || $d['retomar']));
  $enCurso = array_values(array_filter($decs, fn($d) => in_array($d['estado'], ['aprobada', 'delegada'], true)));
  $ini = date('Y-m-d', strtotime("$sem -6 day"));
  $cerradas = array_values(array_filter($decs, fn($d) => in_array($d['estado'], ['cumplida', 'no_cumplida', 'rechazada'], true) || ($d['creada_en'] < $ini && $d['estado'] !== 'propuesta')));

  return [
    'semana' => $sem,
    'generado_en' => cdo_now(),
    'entorno' => cdo_config()['entorno'],
    'aviso' => 'Solo datos reales de fuentes conectadas. Los casos del simulador (Torre de gestión) no se incluyen. El costo mostrado es costo de insumos registrado, no rentabilidad auditada.',
    's1_estado' => $inv ? ['disponible' => true] + $fInv + ['totales' => $tot, 'unidades' => $unidades] : cdo_no_disponible('el servidor no tiene datos del inventario', 'fase 1'),
    's2_indicadores' => [
      'clinicos' => $inv ? ['disponible' => true] + $fInv + ['perfiles' => $perf, 'nota' => 'Soportes según lo marcado en cada cama. Escalas, laboratorios y dispositivos llegan con ORBIT (fase 2).'] : cdo_no_disponible('inventario', 'fase 1'),
      'economicos' => $inv ? ['disponible' => true] + $fInv + ['costo_insumos_semana' => $costo, 'costo_insumos_semana_prev' => $costoPrev, 'consumos' => $lineas, 'consumos_sin_precio' => $sinPrecio,
        'catalogo' => $inv['catalogo'], 'etiqueta' => 'Costo de insumos registrado (estimación incompleta, no auditada)',
        'nota' => 'No incluye personal, medicamentos, estancia facturada ni ingresos. El balance financiero institucional no está conectado.'] : cdo_no_disponible('inventario', 'fase 1'),
      'operativos' => ['disponible' => (bool)$inv || (bool)$tur, 'pendientes' => $inv['pendientes'] ?? null,
        'turnos' => $tur ? ['ucis' => count($tur), 'con_turnos' => count(array_filter($tur, fn($t) => $t['estado'] === 'con_turnos')), 'programacion_cargada' => $tur[0]['programacion_cargada'],
          'actualizado' => $turF['ultima_sync'] ?? null, 'detalle' => $tur, 'nota' => 'Programación vigente; no confirma presencia física.'] : null],
    ],
    's3_alertas' => array_map(fn($a) => array_diff_key($a, ['propuesta' => 1]) + ['tiene_propuesta' => (bool)$a['propuesta']], $dot['alertas']),
    's4_predicciones' => cdo_no_disponible('los modelos de estancia, mortalidad, reingreso y egreso necesitan los datos de ORBIT por paciente (agente local)', 'fase 2'),
    's5_analisis' => ['por_unidad' => $inv ? ['disponible' => true] + $fInv + ['unidades' => $unidades] : cdo_no_disponible('inventario', 'fase 1'),
      'por_patologia' => cdo_no_disponible('los diagnósticos vienen de ORBIT/SIIS', 'fase 2')],
    's6_recomendadas' => $propuestas,
    's7_responsables' => $enCurso,
    's8_seguimiento' => $cerradas,
    's9_proyectos' => cdo_db()->query("SELECT * FROM proyectos ORDER BY CASE estado WHEN 'en_riesgo' THEN 0 WHEN 'en_curso' THEN 1 WHEN 'pendiente' THEN 2 ELSE 3 END, fecha_objetivo")->fetchAll(),
    's10_fuentes' => cdo_fuentes(),
  ];
}

/** Genera y guarda el informe del miércoles. Idempotente: si ya existe el de esa semana, no lo reemplaza salvo $forzar. */
function cdo_informe_generar(string $por, bool $forzar = false): array {
  $sem = cdo_miercoles();
  $pdo = cdo_db();
  $q = $pdo->prepare('SELECT id FROM informes WHERE semana=?');
  $q->execute([$sem]);
  if ($q->fetchColumn() && !$forzar) return ['ok' => true, 'semana' => $sem, 'nuevo' => false];
  $rec = dot_recopilar($por);
  $an = dot_analizar(true);
  $t = cdo_tablero();
  $t['sincronizacion'] = $rec;
  $t['propuestas_nuevas'] = $an['propuestas_nuevas'];
  $json = json_encode($t, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  $pdo->prepare('DELETE FROM informes WHERE semana=?')->execute([$sem]);
  $pdo->prepare('INSERT INTO informes (semana,generado_en,generado_por,contenido) VALUES (?,?,?,?)')->execute([$sem, cdo_now(), $por, $json]);
  cdo_audit($por, 'informe_generar', 'informe', $sem, ['alertas' => count($t['s3_alertas']), 'propuestas_nuevas' => $an['propuestas_nuevas']]);
  return ['ok' => true, 'semana' => $sem, 'nuevo' => true, 'urgentes' => array_values(array_filter($t['s3_alertas'], fn($a) => $a['prioridad'] === 'alta'))];
}

function cdo_proyecto_guardar(array $in, array $u): array {
  if (!in_array($u['rol'], ['coordinador', 'admin'], true)) throw new CdoError('Solo un coordinador registra proyectos');
  $estados = ['pendiente', 'en_curso', 'en_riesgo', 'terminado', 'suspendido'];
  $nombre = cdo_txt($in['nombre'] ?? '', 200);
  $estado = $in['estado'] ?? '';
  if ($nombre === '' || !in_array($estado, $estados, true)) throw new CdoError('Nombre y estado válidos son obligatorios');
  $av = ($in['avance'] ?? '') === '' ? null : filter_var($in['avance'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 100]]);
  if ($av === false) throw new CdoError('Avance: 0 a 100');
  $f = ($in['fecha_objetivo'] ?? '') === '' ? null : $in['fecha_objetivo'];
  if ($f !== null && !cdo_fecha_valida($f)) throw new CdoError('Fecha objetivo inválida');
  $pdo = cdo_db();
  $vals = [$nombre, cdo_txt($in['responsable'] ?? '', 160) ?: null, $estado, $av, $f, cdo_txt($in['nota'] ?? '', 2000) ?: null, cdo_now(), $u['usuario']];
  if (!empty($in['id'])) {
    $id = (int)$in['id'];
    $pdo->prepare('UPDATE proyectos SET nombre=?,responsable=?,estado=?,avance=?,fecha_objetivo=?,nota=?,actualizado_en=?,actualizado_por=? WHERE id=?')->execute([...$vals, $id]);
  } else {
    $pdo->prepare('INSERT INTO proyectos (nombre,responsable,estado,avance,fecha_objetivo,nota,actualizado_en,actualizado_por,datos) VALUES (?,?,?,?,?,?,?,?,?)')->execute([...$vals, cdo_sinteticos() ? 'sintetico' : 'real']);
    $id = (int)$pdo->lastInsertId();
  }
  cdo_audit($u['usuario'], 'proyecto_guardar', 'proyecto', $id, ['estado' => $estado, 'avance' => $av]);
  $q = $pdo->prepare('SELECT * FROM proyectos WHERE id=?'); $q->execute([$id]);
  return $q->fetch();
}
