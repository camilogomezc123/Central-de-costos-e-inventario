<?php
/**
 * CDO Intelligence · conector interno de Inventario y costos.
 * Lee los MISMOS datos que la app (../data/estado.json, escrito por app/api.php) sin modificarlos.
 * Los valores son «costo de insumos registrado»: precio del catálogo × cantidad anotada.
 * No es costo total de la atención ni rentabilidad auditada.
 */
declare(strict_types=1);
require_once __DIR__ . '/base.php';

/** Unidades y camas instaladas de app/data.js (cifras de referencia de la app, no del censo institucional). */
function cdo_unidades_app(): array {
  $raw = @file_get_contents(dirname(__DIR__, 2) . '/data.js');
  if ($raw === false || !preg_match('/window\.UCI_SOURCE\s*=\s*(\{.*\});?\s*$/s', $raw, $m)) return [];
  $src = json_decode($m[1], true);
  $out = [];
  foreach (($src['units'] ?? []) as $u) {
    $out[] = ['id' => (string)$u['id'], 'nombre' => (string)$u['name'], 'nivel' => (string)($u['nivel'] ?? ''), 'camas' => (int)$u['beds']];
  }
  return $out;
}

function cdo_estado_app(): ?array {
  if (cdo_sinteticos()) return null; // en modo sintético nunca se leen los datos reales de la app
  $file = cdo_data_dir() . '/estado.json';
  if (!is_file($file)) return null;
  $doc = json_decode((string)file_get_contents($file), true);
  return is_array($doc) ? $doc : null;
}

function cdo_fecha_mov(array $m): string {
  if (($m['type'] ?? '') === 'consumo_sala' && !empty($m['serviceDate'])) return (string)$m['serviceDate'];
  if (!empty($m['localDate'])) return (string)$m['localDate'];
  $t = strtotime((string)($m['time'] ?? ''));
  return $t ? date('Y-m-d', $t) : '';
}

function cdo_perfil_cama(array $s): string {
  if (empty($s['active'])) return 'vacia';
  if (!empty($s['vm'])) return !empty($s['tqt']) ? 'tqt' : 'tot';
  if (!empty($s['vaso'])) return 'vasoactivo';
  if (!empty($s['piso'])) return 'piso';
  return 'estable';
}

/**
 * Resumen real de la app para la semana operativa que termina el miércoles dado (jueves a miércoles).
 * Devuelve null si el servidor todavía no tiene datos compartidos.
 */
function cdo_resumen_inventario(string $miercoles): ?array {
  $doc = cdo_estado_app();
  if (!$doc || !isset($doc['state']) || !is_array($doc['state'])) return null;
  $st = $doc['state'];
  $cat = [];
  foreach (($st['catalog'] ?? []) as $x) if (isset($x['id'])) $cat[(string)$x['id']] = $x;
  $ini = date('Y-m-d', strtotime("$miercoles -6 day"));
  $iniPrev = date('Y-m-d', strtotime("$miercoles -13 day"));
  $finPrev = date('Y-m-d', strtotime("$miercoles -7 day"));

  $unidades = [];
  foreach (cdo_unidades_app() as $u) {
    $unidades[$u['id']] = $u + ['marcadas' => 0, 'perfiles' => ['tot' => 0, 'tqt' => 0, 'vasoactivo' => 0, 'estable' => 0, 'piso' => 0],
      'costo_semana' => 0.0, 'costo_semana_prev' => 0.0, 'lineas' => 0, 'lineas_sin_precio' => 0, 'dias_con_registro' => []];
  }
  foreach (($st['supports'] ?? []) as $key => $s) {
    [$uid, $bed] = array_pad(explode(':', (string)$key, 2), 2, null);
    if (!isset($unidades[$uid]) || !is_array($s) || (int)$bed >= $unidades[$uid]['camas']) continue;
    $p = cdo_perfil_cama($s);
    if ($p === 'vacia') continue;
    $unidades[$uid]['marcadas']++;
    $unidades[$uid]['perfiles'][$p]++;
  }
  foreach (($st['moves'] ?? []) as $m) {
    $tipo = $m['type'] ?? '';
    if ($tipo !== 'consumo_sala' && $tipo !== 'consumo_paciente') continue;
    $uid = (string)($m['from'] ?? '');
    if (!isset($unidades[$uid])) continue;
    $d = cdo_fecha_mov($m);
    $enSemana = $d >= $ini && $d <= $miercoles;
    $enPrev = $d >= $iniPrev && $d <= $finPrev;
    if (!$enSemana && !$enPrev) continue;
    $x = $cat[(string)($m['itemId'] ?? '')] ?? null;
    $p = $x['price'] ?? null;
    $conv = (isset($x['clinicalToStock']) && (float)$x['clinicalToStock'] > 0) ? (float)$x['clinicalToStock'] : 1.0;
    $valor = ($p === null || $p === '' || !is_numeric($p)) ? null : (float)($m['qty'] ?? 0) * (float)$p / $conv;
    if ($enSemana) {
      $unidades[$uid]['lineas']++;
      if ($valor === null) $unidades[$uid]['lineas_sin_precio']++; else $unidades[$uid]['costo_semana'] += $valor;
      if (($m['source'] ?? '') !== 'auto') $unidades[$uid]['dias_con_registro'][$d] = true;
    } elseif ($valor !== null) {
      $unidades[$uid]['costo_semana_prev'] += $valor;
    }
  }
  $sinPrecio = 0;
  foreach ($cat as $x) if (empty($x['archived']) && ($x['price'] ?? null) === null) $sinPrecio++;
  $activos = count(array_filter($cat, fn($x) => empty($x['archived'])));
  foreach ($unidades as &$u) { $u['dias_con_registro'] = count($u['dias_con_registro']); }
  unset($u);
  return [
    'semana' => ['desde' => $ini, 'hasta' => $miercoles],
    'actualizado' => $doc['at'] ?? null,
    'version' => $doc['ver'] ?? null,
    'unidades' => array_values($unidades),
    'catalogo' => ['activos' => $activos, 'sin_precio' => $sinPrecio],
    'pendientes' => [
      'pedidos_uci' => count(array_filter($st['requests'] ?? [], fn($r) => ($r['status'] ?? '') === 'pendiente')),
      'prestamos' => count(array_filter($st['loans'] ?? [], fn($r) => ($r['status'] ?? '') === 'pendiente')),
      'pedidos_bodega' => count(array_filter($st['supplyOrders'] ?? [], fn($r) => ($r['status'] ?? '') === 'pendiente')),
    ],
  ];
}

/** Registra la lectura del inventario como una sincronización (trazabilidad de la fuente). */
function cdo_sync_inventario(string $por): array {
  $id = cdo_sync_start('inventario', $por);
  try {
    $r = cdo_resumen_inventario(cdo_miercoles());
    if (!$r) { cdo_sync_end($id, 'inventario', 'sin_datos', 0, 'El servidor no tiene data/estado.json todavía'); return ['ok' => false, 'mensaje' => 'sin datos compartidos']; }
    $lineas = array_sum(array_column($r['unidades'], 'lineas'));
    $cob = $r['catalogo']['activos'] ? round(100 * ($r['catalogo']['activos'] - $r['catalogo']['sin_precio']) / $r['catalogo']['activos']) : 0;
    cdo_sync_end($id, 'inventario', 'ok', $lineas, 'Estado versión ' . ($r['version'] ?? '?') . ' del ' . ($r['actualizado'] ?? '?'),
      "Precios en $cob % del catálogo; $lineas consumos en la semana");
    return ['ok' => true, 'registros' => $lineas];
  } catch (Throwable $e) {
    cdo_sync_end($id, 'inventario', 'error', 0, $e->getMessage());
    return ['ok' => false, 'mensaje' => $e->getMessage()];
  }
}
