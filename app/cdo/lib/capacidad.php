<?php
/**
 * CDO Intelligence · capacidad instalada frente a capacidad operativa.
 * - Instalada: camas físicas por unidad. Se siembra con app/data.js y queda marcada como «referencia de la app, sin validar».
 * - Operativa: camas habilitadas hoy (descontando cierres por personal, mantenimiento, aislamiento…). Solo la registra un
 *   coordinador, siempre con la fuente y el motivo de la diferencia. No se inventa: si no se ha registrado, queda vacía.
 * La ocupación se calcula SIEMPRE contra la operativa; si no existe, se avisa y se usa la instalada como referencia.
 */
declare(strict_types=1);
require_once __DIR__ . '/inventario.php';
require_once __DIR__ . '/decisiones.php';

const CDO_FUENTE_INSTALADA_APP = 'app/data.js (referencia de la app, sin validar con el censo institucional)';

function cdo_capacidad(): array {
  $pdo = cdo_db();
  $ins = $pdo->prepare(cdo_is_mysql($pdo)
    ? 'INSERT IGNORE INTO capacidad (unidad_id,unidad,nivel,instaladas,instaladas_fuente) VALUES (?,?,?,?,?)'
    : 'INSERT OR IGNORE INTO capacidad (unidad_id,unidad,nivel,instaladas,instaladas_fuente) VALUES (?,?,?,?,?)');
  foreach (cdo_unidades_app() as $u) $ins->execute([$u['id'], $u['nombre'], $u['nivel'], $u['camas'], CDO_FUENTE_INSTALADA_APP]);
  return $pdo->query('SELECT * FROM capacidad ORDER BY unidad')->fetchAll();
}

function cdo_capacidad_guardar(array $in, array $u): array {
  if (!in_array($u['rol'], ['coordinador', 'admin'], true)) throw new CdoError('Solo un coordinador registra capacidad');
  $id = cdo_txt($in['unidad_id'] ?? '', 60);
  $pdo = cdo_db();
  cdo_capacidad();
  $q = $pdo->prepare('SELECT * FROM capacidad WHERE unidad_id=?');
  $q->execute([$id]);
  $old = $q->fetch();
  if (!$old) throw new CdoError('Unidad desconocida');
  $inst = isset($in['instaladas']) && $in['instaladas'] !== '' ? filter_var($in['instaladas'], FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 500]]) : (int)$old['instaladas'];
  $op = filter_var($in['operativas'] ?? null, FILTER_VALIDATE_INT, ['options' => ['min_range' => 0, 'max_range' => 500]]);
  if ($inst === false || $op === false || $op === null) throw new CdoError('Camas: números enteros entre 0 y 500');
  if ($op > $inst) throw new CdoError('Las camas operativas no pueden superar las instaladas');
  $fuenteOp = cdo_txt($in['operativas_fuente'] ?? '', 255);
  if ($fuenteOp === '') throw new CdoError('Indica de dónde sale la cifra operativa (censo, acta, ORBIT…)');
  $motivo = cdo_txt($in['motivo_diferencia'] ?? '', 255);
  if ($op < $inst && $motivo === '') throw new CdoError('Explica por qué hay menos camas operativas que instaladas');
  $fuenteInst = $inst !== (int)$old['instaladas'] ? (cdo_txt($in['instaladas_fuente'] ?? '', 255) ?: null) : $old['instaladas_fuente'];
  if ($fuenteInst === null) throw new CdoError('Si cambias las instaladas, indica la fuente');
  $pdo->prepare('UPDATE capacidad SET instaladas=?, instaladas_fuente=?, operativas=?, operativas_fuente=?, motivo_diferencia=?, actualizado_en=?, actualizado_por=? WHERE unidad_id=?')
      ->execute([$inst, $fuenteInst, $op, $fuenteOp, $motivo ?: null, cdo_now(), $u['usuario'], $id]);
  cdo_audit($u['usuario'], 'capacidad_guardar', 'capacidad', $id, ['antes' => ['instaladas' => (int)$old['instaladas'], 'operativas' => $old['operativas']], 'ahora' => ['instaladas' => $inst, 'operativas' => $op], 'fuente' => $fuenteOp]);
  $q->execute([$id]);
  return $q->fetch();
}
