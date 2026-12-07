<?php
/**
 * Pruebas funcionales y de seguridad de CDO Intelligence (y humo de la app existente).
 * Uso:  php tests/cdo/run_tests.php
 * No toca producción ni la carpeta data/ real: todo corre en carpetas temporales con servidores PHP locales.
 */
declare(strict_types=1);
$ROOT = dirname(__DIR__, 2);
$ok = 0; $fail = 0;
function t(string $n, bool $c, string $info = ''): void { global $ok, $fail; if ($c) { $ok++; echo "  ✓ $n\n"; } else { $fail++; echo "  ✗ $n" . ($info ? " — $info" : '') . "\n"; } }
function tmpdir(): string { $d = sys_get_temp_dir() . '/cdo-test-' . bin2hex(random_bytes(4)); mkdir($d); return $d; }
function server(string $docroot, int $port, array $env): void {
  $e = ''; foreach ($env as $k => $v) $e .= "$k=" . escapeshellarg($v) . ' ';
  exec("$e php -S 127.0.0.1:$port -t " . escapeshellarg($docroot) . " > /dev/null 2>&1 & echo $!", $o);
  $GLOBALS['pids'][] = (int)$o[0];
  for ($i = 0; $i < 50; $i++) { if (@fsockopen('127.0.0.1', $port)) return; usleep(100000); }
}
register_shutdown_function(function () { foreach ($GLOBALS['pids'] ?? [] as $p) posix_kill($p, SIGTERM); });

class Cliente {
  public string $jar; public string $csrf = '';
  function __construct(public string $base) { $this->jar = tempnam(sys_get_temp_dir(), 'jar'); }
  function req(string $a, ?array $body = null, array $q = [], bool $conCsrf = true): array {
    $ch = curl_init($this->base . '/cdo/api.php?' . http_build_query(['a' => $a] + $q));
    $h = ['Content-Type: application/json']; if ($conCsrf && $this->csrf) $h[] = 'X-CDO-CSRF: ' . $this->csrf;
    curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_COOKIEJAR => $this->jar, CURLOPT_COOKIEFILE => $this->jar, CURLOPT_HTTPHEADER => $h, CURLOPT_HEADER => true]);
    if ($body !== null) { curl_setopt($ch, CURLOPT_POST, true); curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body)); }
    $r = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_RESPONSE_CODE); $hs = curl_getinfo($ch, CURLINFO_HEADER_SIZE); curl_close($ch);
    $j = json_decode(substr($r, $hs), true) ?? [];
    return ['code' => $code, 'j' => $j, 'h' => substr($r, 0, $hs)];
  }
  function login(string $u, string $c): array { $r = $this->req('login', ['usuario' => $u, 'clave' => $c]); $this->csrf = $r['j']['csrf'] ?? ''; return $r; }
}
function buscar(array $lista, string $clave): ?array { foreach ($lista as $d) if (($d['clave_origen'] ?? '') === $clave) return $d; return null; }

$CLAVE = 'clave-de-prueba-larga-123';

/* ============ 1. Datos sintéticos: los tres escenarios ============ */
echo "\n1. Vista «Decidir hoy» con datos sintéticos\n";
$S = tmpdir();
file_put_contents("$S/cdo.json", json_encode(['entorno' => 'pruebas', 'datos' => 'sinteticos']));
exec("CDO_DATA_DIR=$S CDO_CLAVE_DEMO=$CLAVE php $ROOT/app/cdo/bin/cargar_sinteticos.php 2>&1", $o, $rc);
t('el cargador de datos sintéticos corre', $rc === 0, implode(' ', $o));
t('los datos sintéticos van a una base aparte', is_file("$S/cdo-sintetico.sqlite") && !is_file("$S/cdo.sqlite"));
server("$ROOT/app", 8771, ['CDO_DATA_DIR' => $S]);
$c = new Cliente('http://127.0.0.1:8771');
t('login del coordinador de demostración', $c->login('coordinador.demo', $CLAVE)['code'] === 200);
$v = $c->req('decidir_hoy')['j']['vista'] ?? [];
$b = $v['bandeja'] ?? [];
t('la vista avisa que son datos sintéticos', ($v['datos'] ?? '') === 'sinteticos' && str_contains($v['aviso'] ?? '', 'SINTÉTICOS'));

$A = buscar($b['decidir_hoy'] ?? [], 'demo-A');
t('A · dato vigente: la tarjeta está en «Decidir hoy»', $A !== null);
t('A · trae qué cambió, impacto, recomendación, fecha límite y fuente con corte', $A && $A['que_cambio'] && $A['impacto'] && $A['justificacion'] && $A['fecha_limite'] && $A['fuente']['fecha_corte']);
t('A · la fuente figura disponible', $A && $A['fuente']['disponible'] === true);
t('A · sin responsable confirmado no se muestra responsable', $A && $A['responsable'] === null);
$vac = $v['dominios']['turnos']['cobertura']['vacios'] ?? [];
t('A · el vacío de cobertura del sábado se detecta y se marca como fin de semana', count($vac) >= 1 && $vac[0]['fin_de_semana'] && $vac[0]['uci'] === 'UCI Demo 2');

$B = buscar($b['decidir_hoy'] ?? [], 'demo-B');
t('B · fuente no disponible: la tarjeta sigue en «Decidir hoy» (no se descarta)', $B !== null);
t('B · la tarjeta dice que la fuente no está disponible', $B && $B['fuente']['disponible'] === false);
$camas = $v['dominios']['camas']['indicadores'] ?? [];
$nulos = array_filter($camas, fn($i) => $i['valor'] === null);
t('B · los indicadores de ORBIT quedan sin dato (null), nunca en cero', count($camas) > 0 && count($nulos) === count($camas));
t('B · ningún indicador sin dato se convierte en 0', !array_filter(array_merge(...array_map(fn($d) => $d['indicadores'], array_values($v['dominios'] ?? []))), fn($i) => $i['valor'] === 0.0 && str_contains((string)$i['nota'], 'no')));

$C = buscar($b['por_verificar'] ?? [], 'demo-C');
t('C · pendiente resuelto en la fuente: pasa a «Por verificar»', $C !== null);
t('C · no se cierra solo: sigue «delegada» y no aparece en «Cerrado»', $C && $C['estado'] === 'delegada' && !buscar($b['cerrado'] ?? [], 'demo-C'));
t('C · el responsable delegado sí se muestra (confirmado)', $C && $C['responsable'] === 'Jefe de bodega (demo)');
$r = $c->req('decision_accion', ['id' => $C['id'], 'accion' => 'verificar', 'resultado' => 'cumplida']);
t('C · verificar sin evidencia se rechaza', $r['code'] === 422);
$r = $c->req('decision_accion', ['id' => $C['id'], 'accion' => 'verificar', 'resultado' => 'cumplida', 'nota' => 'Revisé el catálogo: 12 precios cargados']);
$b2 = $c->req('decidir_hoy')['j']['vista']['bandeja'];
t('C · con verificación humana pasa a «Cerrado»', $r['code'] === 200 && buscar($b2['cerrado'], 'demo-C') !== null);

$r = $c->req('decision_accion', ['id' => $A['id'], 'accion' => 'delegar', 'responsable' => 'Dra. Ficticia', 'fecha' => date('Y-m-d', strtotime('+1 day'))]);
$b3 = $c->req('decidir_hoy')['j']['vista']['bandeja'];
$A2 = buscar($b3['delegado'], 'demo-A');
t('Delegar desde «Decidir hoy» la mueve a «Delegado» con responsable y fecha', $r['code'] === 200 && $A2 && $A2['responsable'] === 'Dra. Ficticia');
$r = $c->req('decision_accion', ['id' => $B['id'], 'accion' => 'aprobar', 'fecha' => date('Y-m-d', strtotime('+1 day'))]);
t('Una decisión clínica no se aprueba sin confirmar autorización humana', $r['code'] === 422 && str_contains($r['j']['error'], 'autoriz'));
$r = $c->req('decision_accion', ['id' => $B['id'], 'accion' => 'aprobar', 'fecha' => date('Y-m-d', strtotime('+1 day')), 'autorizo' => true]);
t('…y sí con la confirmación', $r['code'] === 200);
$m = $v['dominios']['finanzas']['margen'];
t('Finanzas: el margen no se calcula con periodos que no concilian', $m['calculado'] === false && str_contains($m['motivo'], 'Periodos distintos'));
$h = $c->req('decision', null, ['id' => $C['id']])['j']['decision']['eventos'] ?? [];
t('El historial registra propuesta, delegación, aviso de la fuente y verificación', array_column($h, 'accion') === ['proponer', 'delegar', 'fuente_resuelto', 'verificar']);
$r = $c->req('sincronizar', []);
t('En modo sintético no se leen fuentes reales', ($r['j']['resultado']['modo']['ok'] ?? null) === false);

/* ============ 2. Seguridad ============ */
echo "\n2. Seguridad\n";
$anon = new Cliente('http://127.0.0.1:8771');
foreach (['decidir_hoy', 'tablero', 'decisiones', 'fuentes', 'auditoria'] as $a) t("sin sesión, «{$a}» responde 401", $anon->req($a)['code'] === 401);
$r = $c->req('decision_crear', ['titulo' => 'x', 'justificacion' => 'y', 'tipo' => 'operativa'], [], false);
t('escritura sin token CSRF → 403', $r['code'] === 403);
$lec = new Cliente('http://127.0.0.1:8771'); $lec->login('lector.demo', $CLAVE);
t('el lector ve «Decidir hoy»', $lec->req('decidir_hoy')['code'] === 200);
t('el lector no puede decidir → 403', $lec->req('decision_accion', ['id' => 1, 'accion' => 'rechazar', 'nota' => 'x'])['code'] === 403);
t('el lector no ve la auditoría → 403', $lec->req('auditoria')['code'] === 403);
t('el coordinador tampoco ve la auditoría (solo admin)', $c->req('auditoria')['code'] === 403);
$x = new Cliente('http://127.0.0.1:8771');
t("inyección SQL en el usuario no entra ni rompe", $x->login("' OR '1'='1", 'x')['code'] === 401);
$lock = new Cliente('http://127.0.0.1:8771');
for ($i = 0; $i < 5; $i++) $lock->login('lector.demo', 'mala');
t('5 intentos fallidos bloquean la cuenta (aun con la clave correcta)', $lock->login('lector.demo', $CLAVE)['code'] === 401);
$hdr = (new Cliente('http://127.0.0.1:8771'))->login('coordinador.demo', $CLAVE)['h'];
t('la cookie de sesión es HttpOnly y SameSite=Strict', (bool)preg_match('/Set-Cookie: cdo_sesion=[^\r\n]*HttpOnly/i', $hdr) && stripos($hdr, 'SameSite=Strict') !== false);
t('la API envía nosniff y CSP', stripos($hdr, 'X-Content-Type-Options: nosniff') !== false && stripos($hdr, 'Content-Security-Policy') !== false);
$ch = curl_init('http://127.0.0.1:8771/cdo/bin/cargar_sinteticos.php'); curl_setopt($ch, CURLOPT_RETURNTRANSFER, true); curl_exec($ch);
t('los scripts de bin/ no corren por la web', curl_getinfo($ch, CURLINFO_RESPONSE_CODE) === 404);
$r = $c->req('decision_crear', ['titulo' => '<img src=x onerror=alert(1)>', 'justificacion' => '<script>alert(1)</script>', 'tipo' => 'operativa']);
$js = file_get_contents("$ROOT/app/cdo/cdo.js");
t('texto con HTML se guarda como texto y la interfaz lo escapa (esc en cada campo)', $r['code'] === 200 && substr_count($js, 'esc(d.titulo)') >= 2 && str_contains($js, 'esc(d.justificacion)'));
$pdo = new PDO("sqlite:$S/cdo-sintetico.sqlite");
$hashes = $pdo->query('SELECT hash FROM usuarios')->fetchAll(PDO::FETCH_COLUMN);
t('las claves se guardan con hash, nunca en claro', $hashes && !in_array($CLAVE, $hashes, true) && str_starts_with($hashes[0], '$'));
$tok = $pdo->query('SELECT token_hash FROM sesiones LIMIT 1')->fetchColumn();
t('las sesiones guardan solo el hash del token', strlen((string)$tok) === 64);
$acc = $pdo->query("SELECT accion FROM auditoria")->fetchAll(PDO::FETCH_COLUMN);
t('la auditoría registra login, fallidos, decisiones y CSRF rechazado', count(array_intersect(['login', 'login_fallido', 'decision_delegar', 'decision_verificar', 'csrf_rechazado', 'acceso_denegado'], $acc)) === 6);

/* ============ 3. Datos reales: candado, inventario, turnos ============ */
echo "\n3. Modo real (datos de prueba en carpeta temporal)\n";
$R = tmpdir(); $M = tmpdir();
file_put_contents("$M/modo", 'ok');
server(__DIR__, 8772, ['MOCK_DIR' => $M]);
file_put_contents("$R/cdo.json", json_encode(['entorno' => 'pruebas', 'turnos' => ['url' => 'http://127.0.0.1:8772/mock_turnos.php', 'clave' => 'clave-falsa-de-prueba']]));
$hoy = date('Y-m-d');
$estado = ['ver' => 7, 'at' => date('c'), 'state' => ['catalog' => [['id' => 'i1', 'price' => 1000], ['id' => 'i2', 'price' => null]],
  'supports' => ['neuro:0' => ['active' => true, 'vm' => true], 'neuro:1' => ['active' => true, 'piso' => true], 'neuro:2' => ['active' => true], 'neuro:3' => ['active' => true],
    'neuro:4' => ['active' => true], 'neuro:5' => ['active' => true], 'neuro:6' => ['active' => true], 'neuro:7' => ['active' => true, 'piso' => true], 'ucin:0' => ['active' => false]],
  'moves' => [['type' => 'consumo_sala', 'from' => 'neuro', 'itemId' => 'i1', 'qty' => 3, 'serviceDate' => $hoy], ['type' => 'consumo_sala', 'from' => 'neuro', 'itemId' => 'i2', 'qty' => 1, 'serviceDate' => $hoy]],
  'requests' => [], 'loans' => [['status' => 'pendiente']], 'supplyOrders' => []]];
file_put_contents("$R/estado.json", json_encode($estado));
putenv("CDO_DATA_DIR=$R");
require_once "$ROOT/app/cdo/lib/tablero.php";
require_once "$ROOT/app/cdo/lib/auth.php";
cdo_reset();
cdo_crear_usuario('coord', 'Coordinador Prueba', 'coordinador', $CLAVE);
exec("CDO_DATA_DIR=$R php $ROOT/app/cdo/bin/cargar_sinteticos.php 2>&1", $o2, $rc2);
t('el cargador sintético se niega a correr sobre la base real', $rc2 === 1);
$inv = cdo_resumen_inventario(cdo_miercoles());
$neuro = array_values(array_filter($inv['unidades'], fn($u) => $u['id'] === 'neuro'))[0];
t('inventario real: camas marcadas y perfiles por unidad', $neuro['marcadas'] === 8 && $neuro['perfiles']['tot'] === 1 && $neuro['perfiles']['piso'] === 2);
t('inventario real: costo solo con precio y consumos sin precio contados aparte', abs($neuro['costo_semana'] - 3000) < 0.01 && $neuro['lineas_sin_precio'] === 1);
$cap = cdo_capacidad();
t('capacidad: instaladas sembradas desde la app y operativas vacías (no inventadas)', count($cap) === 8 && $cap[0]['operativas'] === null && str_contains($cap[0]['instaladas_fuente'], 'sin validar'));
$coord = ['usuario' => 'coord', 'nombre' => 'Coordinador Prueba', 'rol' => 'coordinador'];
try { cdo_capacidad_guardar(['unidad_id' => 'neuro', 'operativas' => 6, 'operativas_fuente' => 'Censo'], $coord); $e = ''; } catch (CdoError $x) { $e = $x->getMessage(); }
t('capacidad: menos operativas que instaladas exige motivo', str_contains($e, 'por qué'));
try { cdo_capacidad_guardar(['unidad_id' => 'neuro', 'operativas' => 9, 'operativas_fuente' => 'Censo'], $coord); $e = ''; } catch (CdoError $x) { $e = $x->getMessage(); }
t('capacidad: operativas no pueden superar instaladas', str_contains($e, 'no pueden superar'));
cdo_capacidad_guardar(['unidad_id' => 'neuro', 'operativas' => 7, 'operativas_fuente' => 'Censo de prueba', 'motivo_diferencia' => 'Cama 8 en mantenimiento'], $coord);

$s = dot_recopilar('tarea-programada');
t('turnos: la lectura de 7 días funciona contra la API (simulada en la prueba)', $s['turnos']['ok'] === true, json_encode($s));
t('turnos: la clave viaja solo como Bearer', trim(file_get_contents("$M/ultima_auth")) === 'Bearer clave-falsa-de-prueba');
$dump = json_encode(cdo_db()->query('SELECT * FROM sincronizaciones')->fetchAll()) . json_encode(cdo_db()->query('SELECT * FROM auditoria')->fetchAll());
t('turnos: la clave no queda en la base ni en la auditoría', !str_contains($dump, 'clave-falsa-de-prueba'));
$f = cdo_fuentes_idx();
t('fuentes: una lectura programada exitosa verifica solo consulta y programada', $f['turnos']['lectura_consulta'] === 'verificado' && $f['turnos']['ejecucion_programada'] === 'verificado' && $f['turnos']['acceso_manual'] === 'sin_verificar');
t('fuentes: ORBIT y SIIS siguen sin lectura programada', $f['orbit']['ejecucion_programada'] === 'no' && $f['siis']['estado'] === 'no_conectada');
$cob = cdo_cobertura();
$vs = array_filter($cob['vacios'], fn($x) => $x['uci'] === 'UCI Prueba 1' && $x['franja'] === 'N');
t('turnos: cobertura programada calculada y el vacío nocturno del sábado detectado', count($vs) === 1 && reset($vs)['fin_de_semana']);
$fila = $cob['filas'][0];
t('turnos: registrada y validada quedan sin dato (null) hasta conectar Drive y SIIS', $fila['registrada'] === null && $fila['validada'] === null);
$an = dot_analizar(true);
$ds = cdo_decisiones();
$piso = buscar($ds, 'piso|neuro|' . cdo_miercoles());
t('DOT propone (no decide): egreso a piso como decisión clínica en «propuesta»', $piso && $piso['tipo'] === 'clinica' && $piso['estado'] === 'propuesta' && $piso['fuente_id'] === 'inventario');
t('DOT: la UCI sin turnos devueltos se propone como «confirmar cobertura», no como «sin personal»', (bool)buscar($ds, "turnos-uci|P2|$hoy"));
t('DOT: no duplica propuestas al analizar de nuevo', dot_analizar(true)['propuestas_nuevas'] === 0);

// pendiente resuelto en la fuente, pero con la fuente caída → no se toca
file_put_contents("$M/modo", '401');
cdo_sync_turnos('tarea-programada');
cdo_db()->exec("UPDATE fuentes SET fecha_corte='2020-01-01T00:00:00-05:00' WHERE id='turnos'");
file_put_contents("$M/modo", 'ok');
$e2 = cdo_db()->prepare('SELECT resuelto_en_fuente FROM decisiones WHERE clave_origen=?');
cdo_db()->exec("DELETE FROM turnos_dia"); // la fuente «ya no muestra» la UCI P2
dot_analizar(true);
$e2->execute(["turnos-uci|P2|$hoy"]);
t('una fuente caída o vieja no puede marcar nada como resuelto', $e2->fetchColumn() === null);
t('la falla de la API queda registrada como error de la fuente', cdo_fuentes_idx()['turnos']['ultimo_estado'] === 'error');
// el problema de inventario se corrige en la fuente → Por verificar
$estado['state']['supports']['neuro:1']['piso'] = false; $estado['state']['supports']['neuro:7']['piso'] = false;
file_put_contents("$R/estado.json", json_encode($estado));
cdo_sync_inventario('coord');
dot_analizar(true);
$bj = cdo_bandeja();
$pv = buscar($bj['por_verificar'], 'piso|neuro|' . cdo_miercoles());
t('cuando la fuente ya no muestra el pendiente pasa a «Por verificar», no a cerrado', $pv !== null && $pv['estado'] === 'propuesta' && !buscar($bj['cerrado'], 'piso|neuro|' . cdo_miercoles()));
$inf = cdo_informe_generar('tarea-programada', true);
t('el informe del miércoles se genera y se guarda', $inf['ok'] && cdo_db()->query('SELECT COUNT(*) FROM informes')->fetchColumn() == 1);

// candado contra mezcla
cdo_db()->exec("INSERT INTO indicadores (id,dominio,concepto,nombre,fuente_id,datos) VALUES ('x','camas','x','x','orbit','sintetico')");
cdo_reset();
try { cdo_db(); $e = ''; } catch (RuntimeException $x) { $e = $x->getMessage(); }
t('candado: la base real se niega a abrir si contiene un registro sintético', str_contains($e, 'sintéticos'));

/* ============ 4. Humo de la app existente ============ */
echo "\n4. La app existente sigue igual\n";
$bad = [];
foreach (array_merge(glob("$ROOT/app/*.js"), glob("$ROOT/app/torre/src/*.js"), ["$ROOT/app/cdo/cdo.js"]) as $js) { exec('node --check ' . escapeshellarg($js) . ' 2>&1', $oo, $rc); if ($rc) $bad[] = basename($js); }
t('todos los JavaScript de la app, la Torre y CDO compilan', !$bad, implode(', ', $bad));
$X = tmpdir(); mkdir("$X/data"); exec('cp -r ' . escapeshellarg("$ROOT/app") . ' ' . escapeshellarg("$X/app"));
file_put_contents("$X/data/config.json", json_encode(['clave' => 'personal-prueba', 'claveCoordinador' => 'coord-prueba']));
server("$X/app", 8773, []);
$api = function (string $m, string $clave, ?array $body = null) { $ch = curl_init('http://127.0.0.1:8773/api.php?ver=-1'); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_HTTPHEADER => ["X-Clave: $clave", 'Content-Type: application/json']]);
  if ($body) { curl_setopt($ch, CURLOPT_POST, true); curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body)); } $r = json_decode((string)curl_exec($ch), true); return [curl_getinfo($ch, CURLINFO_RESPONSE_CODE), $r]; };
t('api.php del inventario rechaza una clave mala', $api('GET', 'mala')[0] === 401);
[$cd, $r] = $api('POST', 'coord-prueba', ['base' => 0, 'state' => ['moves' => [], 'catalog' => [['id' => 'a']]]]);
t('api.php guarda el estado compartido con la clave del coordinador', $cd === 200 && $r['rol'] === 'coordinador');
[$cd, $r] = $api('POST', 'personal-prueba', ['base' => 1, 'state' => ['moves' => [['id' => 'm']], 'catalog' => [['id' => 'b']]]]);
t('api.php sigue protegiendo el catálogo frente a la clave del personal', $cd === 200 && $r['revertido'] === true);
$coordjs = file_get_contents("$ROOT/app/coord.js");
t('el menú del coordinador conserva todas sus opciones y suma CDO Intelligence', substr_count($coordjs, "{id:'") >= 40 && str_contains($coordjs, "href:'./cdo/'"));

echo "\n$ok pruebas correctas, $fail fallidas\n";
exit($fail ? 1 : 0);
