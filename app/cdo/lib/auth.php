<?php
/**
 * CDO Intelligence · acceso por persona.
 * - Contraseñas con password_hash (bcrypt/argon según PHP). Nunca se guardan ni se registran en claro.
 * - Sesión en cookie HttpOnly + SameSite=Strict (+ Secure en https). En la base solo queda el SHA-256 del token.
 * - Toda escritura exige el encabezado X-CDO-CSRF con el token de la sesión.
 * - 5 intentos fallidos bloquean la cuenta 15 minutos.
 * Roles: admin > coordinador > lector.
 */
declare(strict_types=1);
require_once __DIR__ . '/base.php';

const CDO_ROLES = ['lector' => 1, 'coordinador' => 2, 'admin' => 3];
const CDO_SESION_HORAS = 12;
const CDO_COOKIE = 'cdo_sesion';

function cdo_crear_usuario(string $usuario, string $nombre, string $rol, string $clave): int {
  if (!isset(CDO_ROLES[$rol])) throw new InvalidArgumentException('rol inválido');
  if (!preg_match('/^[a-z0-9._-]{3,80}$/', $usuario)) throw new InvalidArgumentException('usuario: 3 a 80 letras minúsculas, números, punto, guion');
  if (strlen($clave) < 12) throw new InvalidArgumentException('la clave debe tener al menos 12 caracteres');
  $pdo = cdo_db();
  $pdo->prepare('INSERT INTO usuarios (usuario,nombre,rol,hash,creado_en) VALUES (?,?,?,?,?)')
      ->execute([$usuario, $nombre, $rol, password_hash($clave, PASSWORD_DEFAULT), cdo_now()]);
  return (int)$pdo->lastInsertId();
}

/** Devuelve [usuario, token, csrf] o null. */
function cdo_login(string $usuario, string $clave): ?array {
  $pdo = cdo_db();
  $st = $pdo->prepare('SELECT * FROM usuarios WHERE usuario=?');
  $st->execute([$usuario]);
  $u = $st->fetch();
  if ($u && $u['bloqueado_hasta'] && $u['bloqueado_hasta'] > cdo_now()) {
    cdo_audit($usuario, 'login_bloqueado');
    return null;
  }
  // Se verifica siempre un hash para que el tiempo de respuesta no revele si el usuario existe.
  $ok = password_verify($clave, $u['hash'] ?? password_hash('cdo-usuario-inexistente', PASSWORD_DEFAULT));
  if (!$u || !$ok || !(int)$u['activo']) {
    if ($u) {
      $n = (int)$u['intentos'] + 1;
      $hasta = $n >= 5 ? date('c', time() + 900) : null;
      $pdo->prepare('UPDATE usuarios SET intentos=?, bloqueado_hasta=? WHERE id=?')->execute([$n >= 5 ? 0 : $n, $hasta, $u['id']]);
    }
    cdo_audit($usuario, 'login_fallido');
    return null;
  }
  $pdo->prepare('UPDATE usuarios SET intentos=0, bloqueado_hasta=NULL WHERE id=?')->execute([$u['id']]);
  if (password_needs_rehash($u['hash'], PASSWORD_DEFAULT)) {
    $pdo->prepare('UPDATE usuarios SET hash=? WHERE id=?')->execute([password_hash($clave, PASSWORD_DEFAULT), $u['id']]);
  }
  $token = bin2hex(random_bytes(32));
  $csrf = bin2hex(random_bytes(32));
  $pdo->prepare('DELETE FROM sesiones WHERE expira_en < ?')->execute([cdo_now()]);
  $pdo->prepare('INSERT INTO sesiones (token_hash,usuario_id,csrf,creada_en,expira_en,ip) VALUES (?,?,?,?,?,?)')
      ->execute([hash('sha256', $token), $u['id'], $csrf, cdo_now(), date('c', time() + CDO_SESION_HORAS * 3600), $_SERVER['REMOTE_ADDR'] ?? null]);
  cdo_audit($usuario, 'login');
  unset($u['hash']);
  return [$u, $token, $csrf];
}

/** Usuario de la sesión actual (con su csrf) o null. */
function cdo_sesion(): ?array {
  $token = $_COOKIE[CDO_COOKIE] ?? '';
  if (!is_string($token) || !preg_match('/^[a-f0-9]{64}$/', $token)) return null;
  $st = cdo_db()->prepare('SELECT u.id,u.usuario,u.nombre,u.rol,u.activo,s.csrf,s.expira_en FROM sesiones s JOIN usuarios u ON u.id=s.usuario_id WHERE s.token_hash=?');
  $st->execute([hash('sha256', $token)]);
  $r = $st->fetch();
  if (!$r || $r['expira_en'] < cdo_now() || !(int)$r['activo']) return null;
  return $r;
}

function cdo_logout(): void {
  $token = $_COOKIE[CDO_COOKIE] ?? '';
  if (is_string($token) && $token !== '') cdo_db()->prepare('DELETE FROM sesiones WHERE token_hash=?')->execute([hash('sha256', $token)]);
}

function cdo_puede(array $u, string $rolMinimo): bool {
  return (CDO_ROLES[$u['rol']] ?? 0) >= CDO_ROLES[$rolMinimo];
}
