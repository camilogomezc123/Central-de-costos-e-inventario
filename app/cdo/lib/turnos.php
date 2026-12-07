<?php
/**
 * CDO Intelligence · conector de Turnos médicos (gruposdetrabajo.koqoi.com, solo lectura).
 * Contrato: docs/api-turnos.md del repositorio Cuadro-de-turnos.
 * - La clave va en data/cdo.json (nunca en el código ni en el navegador) y viaja solo en el encabezado Authorization.
 * - «sin_turnos_registrados» NO significa que la UCI esté sin personal: solo que la API no devolvió asignaciones.
 * - La API no confirma presencia física real.
 */
declare(strict_types=1);
require_once __DIR__ . '/base.php';

function cdo_turnos_validar(array $j): ?string {
  foreach (['fecha', 'programacion_cargada', 'ucis'] as $k) if (!array_key_exists($k, $j)) return "falta el campo $k";
  if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)$j['fecha'])) return 'fecha inválida';
  if (!is_array($j['ucis'])) return 'ucis no es una lista';
  foreach ($j['ucis'] as $u) {
    if (!is_array($u) || !isset($u['codigo'], $u['nombre'], $u['estado']) || !is_array($u['turnos'] ?? null)) return 'UCI con formato inválido';
    if (!in_array($u['estado'], ['con_turnos', 'sin_turnos_registrados'], true)) return 'estado de UCI desconocido';
    foreach ($u['turnos'] as $t) if (!is_array($t) || !isset($t['medico'], $t['codigo_turno'], $t['inicio'], $t['fin'])) return 'turno con formato inválido';
  }
  return null;
}

/** Lee la API para una fecha y guarda la respuesta validada. */
function cdo_sync_turnos(string $por, ?string $fecha = null): array {
  $cfg = cdo_config()['turnos'] ?? [];
  $fecha = $fecha ?? cdo_today();
  if (empty($cfg['url']) || empty($cfg['clave'])) {
    return ['ok' => false, 'mensaje' => 'Turnos sin configurar: falta url o clave en data/cdo.json'];
  }
  if (!preg_match('#^https://#', (string)$cfg['url']) && cdo_config()['entorno'] === 'produccion') {
    return ['ok' => false, 'mensaje' => 'En producción la URL de turnos debe ser https'];
  }
  $id = cdo_sync_start('turnos', $por);
  $ch = curl_init($cfg['url'] . '?' . http_build_query(['fecha' => $fecha]));
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20, CURLOPT_CONNECTTIMEOUT => 8,
    CURLOPT_FOLLOWLOCATION => false, CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . $cfg['clave'], 'Accept: application/json']]);
  $body = curl_exec($ch);
  $code = (int)curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
  $err = curl_error($ch);
  curl_close($ch);
  if ($body === false || $code !== 200) {
    $msg = $body === false ? "sin respuesta: $err" : "HTTP $code";
    cdo_sync_end($id, 'turnos', 'error', 0, $msg);
    return ['ok' => false, 'mensaje' => $msg];
  }
  $j = json_decode((string)$body, true);
  $inv = is_array($j) ? cdo_turnos_validar($j) : 'respuesta no es JSON';
  if ($inv !== null) {
    cdo_sync_end($id, 'turnos', 'invalido', 0, "Respuesta rechazada: $inv");
    return ['ok' => false, 'mensaje' => "Respuesta rechazada: $inv"];
  }
  $pdo = cdo_db();
  $pdo->beginTransaction();
  $pdo->prepare('DELETE FROM turnos_dia WHERE fecha=?')->execute([$j['fecha']]);
  $ins = $pdo->prepare('INSERT INTO turnos_dia (fecha,uci_codigo,uci_nombre,estado,turnos,programacion_cargada,sync_id) VALUES (?,?,?,?,?,?,?)');
  $n = 0; $con = 0;
  foreach ($j['ucis'] as $u) {
    // Solo nombre del médico, código e intervalos: no se guardan documentos ni contactos.
    $t = array_map(fn($x) => ['medico' => (string)$x['medico'], 'codigo' => (string)$x['codigo_turno'], 'inicio' => (string)$x['inicio'], 'fin' => (string)$x['fin']], $u['turnos']);
    $ins->execute([$j['fecha'], (string)$u['codigo'], (string)$u['nombre'], (string)$u['estado'], json_encode($t, JSON_UNESCAPED_UNICODE), $j['programacion_cargada'] ? 1 : 0, $id]);
    $n += count($t); if ($u['estado'] === 'con_turnos') $con++;
  }
  cdo_cobertura_desde_turnos($pdo, $j['fecha'], $j['ucis']);
  $pdo->commit();
  $total = count($j['ucis']);
  $cob = ($j['programacion_cargada'] ? 'Programación del mes cargada' : 'SIN programación mensual cargada') . "; $con de $total UCI con turnos registrados";
  cdo_sync_end($id, 'turnos', 'ok', $n, 'Turnos del ' . $j['fecha'], $cob);
  return ['ok' => true, 'registros' => $n];
}

function cdo_turnos_de(string $fecha): array {
  $st = cdo_db()->prepare('SELECT * FROM turnos_dia WHERE fecha=? ORDER BY uci_nombre');
  $st->execute([$fecha]);
  return array_map(function ($r) { $r['turnos'] = json_decode($r['turnos'], true) ?: []; $r['programacion_cargada'] = (bool)$r['programacion_cargada']; return $r; }, $st->fetchAll());
}

/** Franjas del día civil: mañana 07–13, tarde 13–19, noche 19–07 (del día siguiente). */
const CDO_FRANJAS = ['M' => [7, 13], 'T' => [13, 19], 'N' => [19, 31]];

/**
 * Cobertura PROGRAMADA (Koqoi) por UCI y franja = médicos cuyo turno cubre toda la franja.
 * registrada (Drive) y validada (voucher SIIS) no se tocan: quedan NULL = sin dato hasta conectar esas fuentes.
 */
function cdo_cobertura_desde_turnos(PDO $pdo, string $fecha, array $ucis): void {
  $base = strtotime("$fecha 00:00:00");
  $up = $pdo->prepare(cdo_is_mysql($pdo)
    ? 'INSERT INTO cobertura_turnos (fecha,uci,franja,programada) VALUES (?,?,?,?) ON DUPLICATE KEY UPDATE programada=VALUES(programada)'
    : 'INSERT INTO cobertura_turnos (fecha,uci,franja,programada) VALUES (?,?,?,?) ON CONFLICT(fecha,uci,franja) DO UPDATE SET programada=excluded.programada');
  foreach ($ucis as $u) {
    foreach (CDO_FRANJAS as $fr => [$h0, $h1]) {
      $a = $base + $h0 * 3600; $b = $base + $h1 * 3600; $n = 0;
      foreach ($u['turnos'] as $t) { $i = strtotime((string)$t['inicio']); $f = strtotime((string)$t['fin']); if ($i !== false && $f !== false && $i <= $a && $f >= $b) $n++; }
      $up->execute([$fecha, (string)$u['nombre'], $fr, $n]);
    }
  }
}

/** Lee hoy y los 6 días siguientes (para ver vacíos antes del fin de semana). */
function cdo_sync_turnos_semana(string $por): array {
  $r = []; $ok = true; $n = 0;
  for ($i = 0; $i < 7; $i++) {
    $x = cdo_sync_turnos($por, date('Y-m-d', strtotime("+$i day")));
    $ok = $ok && $x['ok']; $n += $x['registros'] ?? 0;
    if (!$x['ok']) { $r[] = $x['mensaje']; break; }
  }
  return ['ok' => $ok, 'registros' => $n, 'mensaje' => implode('; ', $r)];
}
