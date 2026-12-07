<?php
/**
 * CDO Intelligence · API segura (JSON).
 *   GET  api.php?a=sesion | decidir_hoy | tablero | decisiones | fuentes | capacidad | informes | informe&semana=AAAA-MM-DD | auditoria
 *   POST api.php?a=login | logout | decision_crear | decision_accion | capacidad_guardar | proyecto_guardar | sincronizar | informe_generar | usuario_crear
 * - Sesión por persona (cookie HttpOnly, SameSite=Strict). Toda escritura salvo login exige X-CDO-CSRF.
 * - Roles: lector (ve), coordinador (decide y registra), admin (además usuarios y auditoría).
 * - Cada escritura queda en la auditoría.
 */
declare(strict_types=1);
require_once __DIR__ . '/lib/tablero.php';
require_once __DIR__ . '/lib/auth.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'self'");
header('Referrer-Policy: no-referrer');

function out(int $code, array $o): void {
  http_response_code($code);
  echo json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

function https(): bool { return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'; }

function cookie(string $v, int $exp): void {
  setcookie(CDO_COOKIE, $v, ['expires' => $exp, 'path' => dirname($_SERVER['SCRIPT_NAME'] ?? '/') ?: '/', 'secure' => https(), 'httponly' => true, 'samesite' => 'Strict']);
}

$a = (string)($_GET['a'] ?? '');
$m = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
  cdo_db();
} catch (Throwable $e) {
  error_log('CDO db: ' . $e->getMessage());
  out(503, ['ok' => false, 'error' => 'Base de datos no disponible']);
}

$in = [];
if ($m === 'POST') {
  $raw = file_get_contents('php://input', false, null, 0, 65536);
  $in = $raw === '' ? [] : json_decode((string)$raw, true);
  if (!is_array($in)) out(400, ['ok' => false, 'error' => 'JSON inválido']);
}

if ($a === 'login' && $m === 'POST') {
  $r = cdo_login(cdo_txt($in['usuario'] ?? '', 80), (string)($in['clave'] ?? ''));
  if (!$r) { usleep(600000); out(401, ['ok' => false, 'error' => 'Usuario o clave incorrectos, o cuenta bloqueada por intentos']); }
  [$u, $token, $csrf] = $r;
  cookie($token, time() + CDO_SESION_HORAS * 3600);
  out(200, ['ok' => true, 'usuario' => ['usuario' => $u['usuario'], 'nombre' => $u['nombre'], 'rol' => $u['rol']], 'csrf' => $csrf, 'entorno' => cdo_config()['entorno'], 'datos' => cdo_config()['datos']]);
}

$u = cdo_sesion();
if (!$u) out(401, ['ok' => false, 'error' => 'Inicia sesión']);

if ($m === 'POST') {
  $h = (string)($_SERVER['HTTP_X_CDO_CSRF'] ?? '');
  if ($h === '' || !hash_equals($u['csrf'], $h)) { cdo_audit($u['usuario'], 'csrf_rechazado', null, null, ['a' => $a]); out(403, ['ok' => false, 'error' => 'Solicitud no válida (CSRF)']); }
}

function exigir(array $u, string $rol): void {
  if (!cdo_puede($u, $rol)) { cdo_audit($u['usuario'], 'acceso_denegado', null, null, ['a' => $_GET['a'] ?? '', 'rol' => $u['rol']]); out(403, ['ok' => false, 'error' => 'Tu rol no permite esta acción']); }
}

try {
  switch ("$m $a") {
    case 'GET sesion':
      out(200, ['ok' => true, 'usuario' => ['usuario' => $u['usuario'], 'nombre' => $u['nombre'], 'rol' => $u['rol']], 'csrf' => $u['csrf'], 'entorno' => cdo_config()['entorno'], 'datos' => cdo_config()['datos'], 'version' => CDO_VERSION]);
    case 'POST logout':
      cdo_logout(); cookie('', time() - 3600); cdo_audit($u['usuario'], 'logout'); out(200, ['ok' => true]);
    case 'GET tablero':
      // Respaldo de la tarea programada: si es miércoles después de las 7:00 y el informe no existe, se genera ahora.
      if (date('N') === '3' && (int)date('G') >= 7) {
        $q = cdo_db()->prepare('SELECT 1 FROM informes WHERE semana=?'); $q->execute([cdo_miercoles()]);
        if (!$q->fetchColumn()) cdo_informe_generar('primer-acceso-del-miercoles');
      }
      out(200, ['ok' => true, 'tablero' => cdo_tablero()]);
    case 'GET decidir_hoy':
      out(200, ['ok' => true, 'vista' => cdo_decidir_hoy()]);
    case 'GET decisiones':
      $e = $_GET['estado'] ?? null;
      out(200, ['ok' => true, 'decisiones' => cdo_decisiones(is_string($e) && $e !== '' ? $e : null)]);
    case 'GET decision':
      out(200, ['ok' => true, 'decision' => cdo_decision((int)($_GET['id'] ?? 0))]);
    case 'GET fuentes':
      $s = cdo_db()->query('SELECT * FROM sincronizaciones ORDER BY id DESC LIMIT 50')->fetchAll();
      out(200, ['ok' => true, 'fuentes' => cdo_fuentes(), 'sincronizaciones' => $s]);
    case 'GET capacidad':
      out(200, ['ok' => true, 'capacidad' => cdo_capacidad()]);
    case 'GET informes':
      out(200, ['ok' => true, 'informes' => cdo_db()->query('SELECT semana, generado_en, generado_por FROM informes ORDER BY semana DESC LIMIT 60')->fetchAll()]);
    case 'GET informe':
      $q = cdo_db()->prepare('SELECT * FROM informes WHERE semana=?'); $q->execute([(string)($_GET['semana'] ?? '')]);
      $r = $q->fetch();
      if (!$r) out(404, ['ok' => false, 'error' => 'No hay informe para esa semana']);
      out(200, ['ok' => true, 'semana' => $r['semana'], 'generado_en' => $r['generado_en'], 'generado_por' => $r['generado_por'], 'informe' => json_decode($r['contenido'], true)]);
    case 'GET auditoria':
      exigir($u, 'admin');
      out(200, ['ok' => true, 'auditoria' => cdo_db()->query('SELECT * FROM auditoria ORDER BY id DESC LIMIT 300')->fetchAll()]);
    case 'POST decision_crear':
      exigir($u, 'coordinador');
      out(200, ['ok' => true, 'id' => cdo_decision_crear($in, $u['usuario'], 'humano')]);
    case 'POST decision_accion':
      exigir($u, 'coordinador');
      out(200, ['ok' => true, 'decision' => cdo_decision_accion((int)($in['id'] ?? 0), (string)($in['accion'] ?? ''), $in, $u)]);
    case 'POST capacidad_guardar':
      exigir($u, 'coordinador');
      out(200, ['ok' => true, 'capacidad' => cdo_capacidad_guardar($in, $u)]);
    case 'POST proyecto_guardar':
      exigir($u, 'coordinador');
      out(200, ['ok' => true, 'proyecto' => cdo_proyecto_guardar($in, $u)]);
    case 'POST sincronizar':
      exigir($u, 'coordinador');
      $r = dot_recopilar($u['usuario']);
      $an = dot_analizar(true);
      cdo_audit($u['usuario'], 'sincronizar', null, null, ['resultado' => $r, 'propuestas_nuevas' => $an['propuestas_nuevas']]);
      out(200, ['ok' => true, 'resultado' => $r, 'propuestas_nuevas' => $an['propuestas_nuevas']]);
    case 'POST informe_generar':
      exigir($u, 'coordinador');
      out(200, cdo_informe_generar($u['usuario'], !empty($in['forzar'])));
    case 'POST usuario_crear':
      exigir($u, 'admin');
      $id = cdo_crear_usuario(cdo_txt($in['usuario'] ?? '', 80), cdo_txt($in['nombre'] ?? '', 160), (string)($in['rol'] ?? ''), (string)($in['clave'] ?? ''));
      cdo_audit($u['usuario'], 'usuario_crear', 'usuario', $id, ['usuario' => $in['usuario'] ?? '', 'rol' => $in['rol'] ?? '']);
      out(200, ['ok' => true, 'id' => $id]);
  }
  out(404, ['ok' => false, 'error' => 'Acción desconocida']);
} catch (CdoError | InvalidArgumentException $e) {
  out(422, ['ok' => false, 'error' => $e->getMessage()]);
} catch (PDOException $e) {
  error_log('CDO: ' . $e->getMessage());
  out(str_contains($e->getMessage(), 'UNIQUE') || str_contains($e->getMessage(), 'Duplicate') ? 409 : 500, ['ok' => false, 'error' => 'Error de base de datos']);
} catch (Throwable $e) {
  error_log('CDO: ' . $e->getMessage());
  out(500, ['ok' => false, 'error' => 'Error interno']);
}
