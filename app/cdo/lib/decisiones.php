<?php
/**
 * CDO Intelligence · bandeja de decisiones.
 * DOT solo puede PROPONER. Aprobar, delegar, posponer, rechazar y verificar cumplimiento lo hace siempre una persona
 * con rol coordinador o admin, con sesión propia; cada paso queda en decisiones_eventos y en la auditoría.
 * Las decisiones de tipo «clinica» o «institucional» exigen además la confirmación explícita de autorización humana.
 */
declare(strict_types=1);
require_once __DIR__ . '/base.php';

const CDO_TIPOS = ['clinica', 'institucional', 'operativa'];
const CDO_PRIORIDADES = ['alta', 'media', 'baja'];
// acción => [estados desde los que se permite, estado resultante (null = lo elige «resultado»)]
const CDO_TRANSICIONES = [
  'aprobar'   => [['propuesta', 'pospuesta'], 'aprobada'],
  'delegar'   => [['propuesta', 'pospuesta', 'aprobada'], 'delegada'],
  'posponer'  => [['propuesta', 'aprobada', 'delegada'], 'pospuesta'],
  'rechazar'  => [['propuesta', 'pospuesta'], 'rechazada'],
  'verificar' => [['aprobada', 'delegada'], null], // también desde propuesta/pospuesta si la fuente ya lo reporta resuelto
];
const CDO_DOMINIOS = ['camas' => 'Camas y flujo', 'finanzas' => 'Finanzas e inventario', 'turnos' => 'Turnos', 'calidad' => 'Calidad y docencia'];

class CdoError extends RuntimeException {}

function cdo_fecha_valida(?string $f): bool {
  return is_string($f) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $f) && checkdate((int)substr($f, 5, 2), (int)substr($f, 8, 2), (int)substr($f, 0, 4));
}

function cdo_txt($v, int $max): string {
  $s = trim(preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string)$v) ?? '');
  return mb_substr($s, 0, $max);
}

/** Crea una decisión. origen = 'DOT' (propuesta automática, idempotente por clave_origen) o 'humano'. */
function cdo_decision_crear(array $d, string $usuario, string $origen = 'humano'): ?int {
  $titulo = cdo_txt($d['titulo'] ?? '', 255);
  $just = cdo_txt($d['justificacion'] ?? '', 4000);
  $tipo = $d['tipo'] ?? '';
  $prio = $d['prioridad'] ?? 'media';
  if ($titulo === '' || $just === '') throw new CdoError('Título y justificación son obligatorios');
  if (!in_array($tipo, CDO_TIPOS, true)) throw new CdoError('Tipo inválido');
  if (!in_array($prio, CDO_PRIORIDADES, true)) throw new CdoError('Prioridad inválida');
  $pdo = cdo_db();
  $clave = isset($d['clave_origen']) ? cdo_txt($d['clave_origen'], 120) : null;
  if ($clave !== null) {
    $q = $pdo->prepare('SELECT id FROM decisiones WHERE clave_origen=?');
    $q->execute([$clave]);
    if ($q->fetchColumn()) return null; // DOT ya la propuso: no se duplica
  }
  $dom = $d['dominio'] ?? null;
  if ($dom !== null && $dom !== '' && !isset(CDO_DOMINIOS[$dom])) throw new CdoError('Dominio inválido');
  $lim = ($d['fecha_limite'] ?? '') === '' ? null : $d['fecha_limite'];
  if ($lim !== null && !cdo_fecha_valida($lim)) throw new CdoError('Fecha límite inválida');
  $resp = cdo_txt($d['responsable'] ?? '', 160);
  $now = cdo_now();
  $pdo->prepare('INSERT INTO decisiones (clave_origen,titulo,justificacion,fuentes,tipo,modulo,dominio,que_cambio,impacto,fuente_id,fecha_corte,fecha_limite,
                 responsable_confirmado,prioridad,origen,estado,responsable,fecha_compromiso,creada_en,creada_por,actualizada_en,datos)
                 VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
      ->execute([$clave, $titulo, $just, cdo_txt($d['fuentes'] ?? '', 255) ?: null, $tipo, cdo_txt($d['modulo'] ?? '', 40) ?: null,
        $dom ?: null, cdo_txt($d['que_cambio'] ?? '', 2000) ?: null, cdo_txt($d['impacto'] ?? '', 2000) ?: null,
        cdo_txt($d['fuente_id'] ?? '', 40) ?: null, cdo_txt($d['fecha_corte'] ?? '', 25) ?: null, $lim,
        $resp !== '' && !empty($d['responsable_confirmado']) ? 1 : 0, $prio, $origen === 'DOT' ? 'DOT' : 'humano', 'propuesta', $resp ?: null, null, $now, $usuario, $now,
        cdo_sinteticos() ? 'sintetico' : 'real']);
  $id = (int)$pdo->lastInsertId();
  $pdo->prepare('INSERT INTO decisiones_eventos (decision_id,en,usuario,accion,estado_anterior,estado_nuevo,nota) VALUES (?,?,?,?,?,?,?)')
      ->execute([$id, $now, $usuario, 'proponer', null, 'propuesta', null]);
  cdo_audit($usuario, 'decision_crear', 'decision', $id, ['titulo' => $titulo, 'tipo' => $tipo, 'origen' => $origen]);
  return $id;
}

/** Aplica una acción humana. $u = usuario de sesión (con rol). */
function cdo_decision_accion(int $id, string $accion, array $in, array $u): array {
  if (!isset(CDO_TRANSICIONES[$accion])) throw new CdoError('Acción inválida');
  if (!in_array($u['rol'], ['coordinador', 'admin'], true)) throw new CdoError('Solo un coordinador puede decidir');
  $pdo = cdo_db();
  $q = $pdo->prepare('SELECT * FROM decisiones WHERE id=?');
  $q->execute([$id]);
  $d = $q->fetch();
  if (!$d) throw new CdoError('La decisión no existe');
  [$desde, $hacia] = CDO_TRANSICIONES[$accion];
  if ($accion === 'verificar' && $d['resuelto_en_fuente']) $desde = [...$desde, 'propuesta', 'pospuesta'];
  if (!in_array($d['estado'], $desde, true)) throw new CdoError("No se puede «$accion» una decisión en estado «{$d['estado']}»");
  if (in_array($d['tipo'], ['clinica', 'institucional'], true) && in_array($accion, ['aprobar', 'delegar'], true) && empty($in['autorizo'])) {
    throw new CdoError('Esta decisión es ' . $d['tipo'] . ': confirma que la autorizas como responsable humano');
  }
  $nota = cdo_txt($in['nota'] ?? '', 2000);
  $resp = $d['responsable'];
  $fecha = $d['fecha_compromiso'];
  switch ($accion) {
    case 'aprobar':
      $resp = cdo_txt($in['responsable'] ?? '', 160) ?: $u['nombre'];
      $fecha = $in['fecha'] ?? null;
      if (!cdo_fecha_valida($fecha)) throw new CdoError('Fecha de cumplimiento obligatoria (AAAA-MM-DD)');
      break;
    case 'delegar':
      $resp = cdo_txt($in['responsable'] ?? '', 160);
      $fecha = $in['fecha'] ?? null;
      if ($resp === '') throw new CdoError('Indica a quién se delega');
      if (!cdo_fecha_valida($fecha)) throw new CdoError('Fecha de cumplimiento obligatoria (AAAA-MM-DD)');
      break;
    case 'posponer':
      $fecha = $in['fecha'] ?? null;
      if (!cdo_fecha_valida($fecha) || $fecha <= cdo_today()) throw new CdoError('Indica una fecha futura para retomarla');
      if ($nota === '') throw new CdoError('Indica por qué se pospone');
      break;
    case 'rechazar':
      if ($nota === '') throw new CdoError('Indica el motivo del rechazo');
      break;
    case 'verificar':
      $r = $in['resultado'] ?? '';
      if (!in_array($r, ['cumplida', 'no_cumplida'], true)) throw new CdoError('Resultado: cumplida o no_cumplida');
      if ($nota === '') throw new CdoError('Describe la evidencia de la verificación');
      $hacia = $r;
      break;
  }
  $now = cdo_now();
  $pdo->beginTransaction();
  $conf = in_array($accion, ['aprobar', 'delegar'], true) ? 1 : (int)$d['responsable_confirmado'];
  $pdo->prepare('UPDATE decisiones SET estado=?, responsable=?, fecha_compromiso=?, responsable_confirmado=?, actualizada_en=? WHERE id=? AND estado=?')
      ->execute([$hacia, $resp, $fecha, $conf, $now, $id, $d['estado']]);
  $pdo->prepare('INSERT INTO decisiones_eventos (decision_id,en,usuario,accion,estado_anterior,estado_nuevo,nota) VALUES (?,?,?,?,?,?,?)')
      ->execute([$id, $now, $u['usuario'], $accion, $d['estado'], $hacia, $nota ?: null]);
  $pdo->commit();
  cdo_audit($u['usuario'], 'decision_' . $accion, 'decision', $id, ['de' => $d['estado'], 'a' => $hacia, 'responsable' => $resp, 'fecha' => $fecha]);
  return cdo_decision($id);
}

function cdo_decision(int $id): array {
  $pdo = cdo_db();
  $q = $pdo->prepare('SELECT * FROM decisiones WHERE id=?');
  $q->execute([$id]);
  $d = $q->fetch();
  $e = $pdo->prepare('SELECT en,usuario,accion,estado_anterior,estado_nuevo,nota FROM decisiones_eventos WHERE decision_id=? ORDER BY id');
  $e->execute([$id]);
  $d['eventos'] = $e->fetchAll();
  return $d;
}

function cdo_decisiones(?string $estado = null): array {
  $pdo = cdo_db();
  $orden = "ORDER BY CASE prioridad WHEN 'alta' THEN 1 WHEN 'media' THEN 2 ELSE 3 END, creada_en DESC";
  if ($estado) { $q = $pdo->prepare("SELECT * FROM decisiones WHERE estado=? $orden"); $q->execute([$estado]); }
  else $q = $pdo->query("SELECT * FROM decisiones $orden");
  $out = $q->fetchAll();
  $hoy = cdo_today();
  foreach ($out as &$d) {
    $d['vencida'] = in_array($d['estado'], ['aprobada', 'delegada'], true) && $d['fecha_compromiso'] && $d['fecha_compromiso'] < $hoy;
    $d['retomar'] = $d['estado'] === 'pospuesta' && $d['fecha_compromiso'] && $d['fecha_compromiso'] <= $hoy;
  }
  return $out;
}

/** Una fuente está disponible si está conectada, su última lectura fue correcta y su corte está dentro de 2× su frecuencia. */
function cdo_fuente_disponible(?array $f): bool {
  if (!$f || $f['estado'] !== 'conectada' || $f['ultimo_estado'] !== 'ok' || !$f['fecha_corte']) return false;
  return !$f['frecuencia_horas'] || strtotime($f['fecha_corte']) >= time() - 2 * 3600 * (int)$f['frecuencia_horas'];
}

function cdo_fuentes_idx(): array {
  $o = [];
  foreach (cdo_db()->query('SELECT * FROM fuentes')->fetchAll() as $f) $o[$f['id']] = $f;
  return $o;
}

/**
 * La fuente ya no muestra el problema → la decisión pasa a «Por verificar» (nunca a cerrada).
 * Solo si la fuente está disponible: una fuente caída no puede «resolver» nada.
 */
function cdo_marcar_resuelto_en_fuente(int $id): bool {
  $pdo = cdo_db();
  $q = $pdo->prepare('SELECT * FROM decisiones WHERE id=?'); $q->execute([$id]);
  $d = $q->fetch();
  if (!$d || $d['resuelto_en_fuente'] || in_array($d['estado'], ['cumplida', 'no_cumplida', 'rechazada'], true)) return false;
  $f = cdo_fuentes_idx()[$d['fuente_id'] ?? ''] ?? null;
  if (!cdo_fuente_disponible($f)) return false;
  $now = cdo_now();
  $pdo->prepare('UPDATE decisiones SET resuelto_en_fuente=?, actualizada_en=? WHERE id=?')->execute([$f['fecha_corte'], $now, $id]);
  $pdo->prepare('INSERT INTO decisiones_eventos (decision_id,en,usuario,accion,estado_anterior,estado_nuevo,nota) VALUES (?,?,?,?,?,?,?)')
      ->execute([$id, $now, 'DOT', 'fuente_resuelto', $d['estado'], $d['estado'], "La fuente {$f['nombre']} ya no muestra el pendiente (corte {$f['fecha_corte']}). Falta verificación humana."]);
  cdo_audit('DOT', 'decision_fuente_resuelto', 'decision', $id);
  return true;
}

/** Bandeja agrupada para la vista «Decidir hoy». Cada tarjeta trae su fuente con fecha de corte y si está disponible. */
function cdo_bandeja(): array {
  $fx = cdo_fuentes_idx();
  $g = ['decidir_hoy' => [], 'delegado' => [], 'por_verificar' => [], 'cerrado' => []];
  foreach (cdo_decisiones() as $d) {
    $f = $fx[$d['fuente_id'] ?? ''] ?? null;
    $d['fuente'] = $f ? ['id' => $f['id'], 'nombre' => $f['nombre'], 'estado' => $f['estado'], 'fecha_corte' => $f['fecha_corte'],
      'disponible' => cdo_fuente_disponible($f), 'indirecta' => (bool)$f['indirecta']] : null;
    $d['dominio_nombre'] = CDO_DOMINIOS[$d['dominio'] ?? ''] ?? null;
    if (!$d['responsable_confirmado']) $d['responsable'] = null; // nunca se muestra un responsable no confirmado
    if (in_array($d['estado'], ['cumplida', 'no_cumplida', 'rechazada'], true)) $g['cerrado'][] = $d;
    elseif ($d['resuelto_en_fuente'] || $d['vencida']) $g['por_verificar'][] = $d;
    elseif ($d['estado'] === 'propuesta' || $d['retomar']) $g['decidir_hoy'][] = $d;
    else $g['delegado'][] = $d;
  }
  usort($g['decidir_hoy'], fn($a, $b) => [$a['prioridad'] !== 'alta', $a['fecha_limite'] ?? '9999'] <=> [$b['prioridad'] !== 'alta', $b['fecha_limite'] ?? '9999']);
  return $g;
}
