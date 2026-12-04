<?php
/**
 * UCI Occidente · datos compartidos entre todos los equipos (bodega y UCI).
 * Guarda el estado de la app en ../data/estado.json (FUERA de la carpeta pública app/).
 * La clave del personal está en ../data/config.json → {"clave":"..."} (no está en GitHub).
 *
 *  GET  api.php?ver=N           → {ok, ver, state}  (o {ok, ver, same:true} si no hay cambios desde N)
 *  POST api.php {base, state}   → {ok, ver}         (409 si otro equipo guardó antes: el equipo vuelve a leer y mezcla)
 * Encabezado obligatorio: X-Clave
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$dir = dirname(__DIR__) . '/data';
$cfg = json_decode(@file_get_contents("$dir/config.json"), true);
function out($code, $o) { http_response_code($code); echo json_encode($o, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }

if (!$cfg || empty($cfg['clave'])) out(503, ['ok' => false, 'error' => 'sin configurar']);
if (!hash_equals((string)$cfg['clave'], (string)($_SERVER['HTTP_X_CLAVE'] ?? ''))) { usleep(800000); out(401, ['ok' => false, 'error' => 'clave']); }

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
  if ($since === intval($doc->ver)) out(200, ['ok' => true, 'ver' => $doc->ver, 'same' => true]);
  echo json_encode(['ok' => true, 'ver' => $doc->ver, 'state' => $doc->state], $flags); exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $in = json_decode(file_get_contents('php://input'));
  if (!$in || !isset($in->state) || !is_object($in->state) || !isset($in->state->moves)) { flock($fp, LOCK_UN); out(400, ['ok' => false, 'error' => 'datos inválidos']); }
  if (intval($in->base ?? -1) !== intval($doc->ver)) { flock($fp, LOCK_UN); out(409, ['ok' => false, 'error' => 'cambió', 'ver' => $doc->ver]); }
  // respaldo diario (uno por día) antes de escribir
  if ($raw) { @mkdir("$dir/respaldos", 0770); $bk = "$dir/respaldos/estado-" . date('Y-m-d') . '.json'; if (!file_exists($bk)) @file_put_contents($bk, $raw); }
  $doc->ver = intval($doc->ver) + 1;
  $doc->at = date('c');
  $doc->state = $in->state;
  ftruncate($fp, 0); rewind($fp); fwrite($fp, json_encode($doc, $flags)); fflush($fp);
  flock($fp, LOCK_UN); fclose($fp);
  out(200, ['ok' => true, 'ver' => $doc->ver]);
}
out(405, ['ok' => false, 'error' => 'método']);
