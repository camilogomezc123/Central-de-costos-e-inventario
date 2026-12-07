<?php
/**
 * UCI Occidente · datos compartidos entre todos los equipos (bodega y UCI).
 * Guarda el estado de la app en ../data/estado.json (FUERA de la carpeta pública app/).
 * Claves en ../data/config.json (no está en GitHub) → {"clave":"...","claveCoordinador":"..."}
 *   - clave            → personal (Modo fácil): anota gastos, conteos, pedidos, préstamos y camas.
 *   - claveCoordinador → coordinador: además cambia insumos, precios, plantillas y ajustes, y puede reiniciar.
 *   Sin claveCoordinador, la clave del personal sirve para todo (como antes).
 *   Si el personal intenta cambiar algo del coordinador, el servidor guarda lo demás y deja eso como estaba.
 *
 *  GET  api.php?ver=N           → {ok, ver, rol, state}  (o {ok, ver, rol, same:true} si no hay cambios desde N)
 *  POST api.php {base, state}   → {ok, ver, rol, revertido?}         (409 si otro equipo guardó antes: el equipo vuelve a leer y mezcla)
 * Encabezado obligatorio: X-Clave
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$dir = dirname(__DIR__) . '/data';
$cfg = json_decode(@file_get_contents("$dir/config.json"), true);
function out($code, $o) { http_response_code($code); echo json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }

if (!$cfg || empty($cfg['clave'])) out(503, ['ok' => false, 'error' => 'sin configurar']);
$given = (string)($_SERVER['HTTP_X_CLAVE'] ?? '');
$coordKey = (string)($cfg['claveCoordinador'] ?? '');
if ($coordKey !== '' && hash_equals($coordKey, $given)) $rol = 'coordinador';
elseif (hash_equals((string)$cfg['clave'], $given)) $rol = $coordKey === '' ? 'coordinador' : 'personal';
else { usleep(800000); out(401, ['ok' => false, 'error' => 'clave']); }
// Lo que solo cambia el coordinador. De «settings» el personal sí puede tocar autoDaily (descuento diario) y envioUnits (envíos de bodega).
const SOLO_COORD = ['catalog', 'templateOverrides', 'epoch', 'monthReviews'];
const AJUSTES_PERSONAL = ['autoDaily', 'envioUnits'];

$file = "$dir/estado.json";
$fp = fopen($file, 'c+');
if (!$fp) out(500, ['ok' => false, 'error' => 'no se puede abrir el archivo de datos']);
flock($fp, LOCK_EX);
$raw = stream_get_contents($fp);
$doc = $raw ? json_decode($raw) : null;          // objetos (no arreglos) para no convertir {} en []
if (!$doc) $doc = (object)['ver' => 0, 'state' => null];
$flags = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRESERVE_ZERO_FRACTION;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $since = isset($_GET['ver']) ? intval($_GET['ver']) : -1;
  flock($fp, LOCK_UN); fclose($fp);
  if ($since === intval($doc->ver)) out(200, ['ok' => true, 'ver' => $doc->ver, 'rol' => $rol, 'same' => true]);
  echo json_encode(['ok' => true, 'ver' => $doc->ver, 'rol' => $rol, 'state' => $doc->state], $flags); exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $in = json_decode(file_get_contents('php://input'));
  if (!$in || !isset($in->state) || !is_object($in->state) || !isset($in->state->moves)) { flock($fp, LOCK_UN); out(400, ['ok' => false, 'error' => 'datos inválidos']); }
  if (intval($in->base ?? -1) !== intval($doc->ver)) { flock($fp, LOCK_UN); out(409, ['ok' => false, 'error' => 'cambió', 'ver' => $doc->ver]); }
  // respaldo diario (uno por día) antes de escribir
  if ($raw) { @mkdir("$dir/respaldos", 0770); $bk = "$dir/respaldos/estado-" . date('Y-m-d') . '.json'; if (!file_exists($bk)) @file_put_contents($bk, $raw); }
  $revertido = false;
  if ($rol !== 'coordinador' && is_object($doc->state)) {
    $old = $doc->state; $new = $in->state;
    foreach (SOLO_COORD as $k) {
      $o = property_exists($old, $k) ? $old->$k : null; $n = property_exists($new, $k) ? $new->$k : null;
      if (json_encode($o) === json_encode($n)) continue;
      $revertido = true;
      if (property_exists($old, $k)) $new->$k = $old->$k; else unset($new->$k);
    }
    $os = (isset($old->settings) && is_object($old->settings)) ? clone $old->settings : new stdClass();
    $ns = (isset($new->settings) && is_object($new->settings)) ? $new->settings : new stdClass();
    foreach (AJUSTES_PERSONAL as $k) { if (property_exists($ns, $k)) $os->$k = $ns->$k; else unset($os->$k); }
    foreach (array_unique(array_merge(array_keys(get_object_vars($os)), array_keys(get_object_vars($ns)))) as $k) {
      if (in_array($k, AJUSTES_PERSONAL, true)) continue;
      if (json_encode($os->$k ?? null) !== json_encode($ns->$k ?? null)) { $revertido = true; break; }
    }
    $new->settings = $os;
  }
  $doc->ver = intval($doc->ver) + 1;
  $doc->at = date('c');
  $doc->state = $in->state;
  ftruncate($fp, 0); rewind($fp); fwrite($fp, json_encode($doc, $flags)); fflush($fp);
  flock($fp, LOCK_UN); fclose($fp);
  out(200, ['ok' => true, 'ver' => $doc->ver, 'rol' => $rol, 'revertido' => $revertido]);
}
out(405, ['ok' => false, 'error' => 'método']);
