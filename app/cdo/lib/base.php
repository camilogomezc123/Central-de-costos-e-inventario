<?php
/**
 * CDO Intelligence · base: configuración, base de datos, esquema y utilidades.
 *
 * La configuración vive FUERA de la carpeta pública y fuera de GitHub, junto a lo que ya usa api.php:
 *   ../data/cdo.json  →  {
 *     "entorno": "pruebas" | "produccion",
 *     "db": {"dsn": "mysql:host=localhost;dbname=cdo;charset=utf8mb4", "usuario": "...", "clave": "..."},
 *     "turnos": {"url": "https://gruposdetrabajo.koqoi.com/api/v1/turnos", "clave": "..."}
 *   }
 * Sin "db" se usa SQLite en ../data/cdo.sqlite (útil en pruebas; en producción se recomienda MySQL).
 * La variable de entorno CDO_DATA_DIR cambia la carpeta de datos (solo para pruebas automáticas).
 */
declare(strict_types=1);

date_default_timezone_set('America/Bogota');

const CDO_VERSION = '0.1.0';

function cdo_data_dir(): string {
  $env = getenv('CDO_DATA_DIR');
  if ($env !== false && $env !== '') return rtrim($env, '/');
  return dirname(__DIR__, 3) . '/data';
}

function cdo_config(): array {
  static $cfg = null, $gen = 0;
  if ($cfg !== null && $gen === ($GLOBALS['__cdo_reset'] ?? 0)) return $cfg;
  $gen = $GLOBALS['__cdo_reset'] ?? 0;
  $file = cdo_data_dir() . '/cdo.json';
  $raw = is_file($file) ? file_get_contents($file) : false;
  $cfg = $raw ? (json_decode($raw, true) ?: []) : [];
  $cfg['entorno'] = ($cfg['entorno'] ?? 'pruebas') === 'produccion' ? 'produccion' : 'pruebas';
  // «sinteticos» solo se permite en pruebas y usa SIEMPRE una base aparte: nunca se mezclan con datos reales.
  $cfg['datos'] = (($cfg['datos'] ?? 'reales') === 'sinteticos' && $cfg['entorno'] === 'pruebas') ? 'sinteticos' : 'reales';
  return $cfg;
}

function cdo_sinteticos(): bool { return cdo_config()['datos'] === 'sinteticos'; }

/** Para pruebas automáticas: vuelve a leer la configuración y reabre la base. */
function cdo_reset(): void {
  $GLOBALS['__cdo_reset'] = ($GLOBALS['__cdo_reset'] ?? 0) + 1;
}

function cdo_db(): PDO {
  static $pdo = null, $gen = 0;
  if ($pdo && $gen === ($GLOBALS['__cdo_reset'] ?? 0)) return $pdo;
  $gen = $GLOBALS['__cdo_reset'] ?? 0;
  $c = cdo_config()['db'] ?? null;
  if (cdo_sinteticos()) {
    $pdo = new PDO('sqlite:' . cdo_data_dir() . '/cdo-sintetico.sqlite');
  } elseif ($c && !empty($c['dsn'])) {
    $pdo = new PDO($c['dsn'], $c['usuario'] ?? null, $c['clave'] ?? null);
  } else {
    $pdo = new PDO('sqlite:' . cdo_data_dir() . '/cdo.sqlite');
    $pdo->exec('PRAGMA foreign_keys = ON');
    $pdo->exec('PRAGMA journal_mode = WAL');
  }
  $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
  $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
  $pdo->setAttribute(PDO::ATTR_EMULATE_PREPARES, false);
  cdo_schema($pdo);
  // Candado: una base de datos reales nunca puede contener registros sintéticos.
  if (!cdo_sinteticos()) {
    foreach (['decisiones', 'indicadores', 'cobertura_turnos', 'proyectos'] as $t) {
      if ((int)$pdo->query("SELECT COUNT(*) FROM $t WHERE datos <> 'real'")->fetchColumn() > 0) throw new RuntimeException("La base real contiene registros sintéticos en $t");
    }
  }
  return $pdo;
}

function cdo_is_mysql(PDO $pdo): bool { return $pdo->getAttribute(PDO::ATTR_DRIVER_NAME) === 'mysql'; }

/** Crea las tablas si no existen. Idempotente. */
function cdo_schema(PDO $pdo): void {
  $id = 'id ' . (cdo_is_mysql($pdo) ? 'INT AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT');
  $txt = cdo_is_mysql($pdo) ? 'MEDIUMTEXT' : 'TEXT';
  $eng = cdo_is_mysql($pdo) ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : '';
  $sql = [
    // Personas con acceso. Roles: admin (usuarios y fuentes), coordinador (decide), lector (solo ve).
    "CREATE TABLE IF NOT EXISTS usuarios ($id, usuario VARCHAR(80) NOT NULL UNIQUE, nombre VARCHAR(160) NOT NULL,
      rol VARCHAR(20) NOT NULL, hash VARCHAR(255) NOT NULL, activo INT NOT NULL DEFAULT 1,
      intentos INT NOT NULL DEFAULT 0, bloqueado_hasta VARCHAR(25) NULL, creado_en VARCHAR(25) NOT NULL)$eng",
    "CREATE TABLE IF NOT EXISTS sesiones (token_hash CHAR(64) PRIMARY KEY, usuario_id INT NOT NULL,
      csrf CHAR(64) NOT NULL, creada_en VARCHAR(25) NOT NULL, expira_en VARCHAR(25) NOT NULL, ip VARCHAR(64) NULL)$eng",
    // Bitácora: quién hizo qué, cuándo y desde dónde. Solo se agrega; nunca se edita desde la API.
    "CREATE TABLE IF NOT EXISTS auditoria ($id, en VARCHAR(25) NOT NULL, usuario VARCHAR(80) NULL, accion VARCHAR(60) NOT NULL,
      entidad VARCHAR(40) NULL, entidad_id VARCHAR(80) NULL, detalle $txt NULL, ip VARCHAR(64) NULL)$eng",
    // Catálogo de fuentes con su estado real. Una fuente no conectada se muestra como tal.
    "CREATE TABLE IF NOT EXISTS fuentes (id VARCHAR(40) PRIMARY KEY, nombre VARCHAR(120) NOT NULL, tipo VARCHAR(40) NOT NULL,
      estado VARCHAR(30) NOT NULL, como VARCHAR(255) NULL, falta VARCHAR(255) NULL, frecuencia_horas INT NULL,
      ultima_sync VARCHAR(25) NULL, ultimo_estado VARCHAR(20) NULL, cobertura VARCHAR(255) NULL, fecha_corte VARCHAR(25) NULL,
      acceso_manual VARCHAR(15) NOT NULL DEFAULT 'sin_verificar', lectura_consulta VARCHAR(15) NOT NULL DEFAULT 'sin_verificar',
      ejecucion_programada VARCHAR(15) NOT NULL DEFAULT 'sin_verificar', verificado_en VARCHAR(25) NULL, nota_acceso VARCHAR(255) NULL,
      indirecta INT NOT NULL DEFAULT 0)$eng",
    "CREATE TABLE IF NOT EXISTS sincronizaciones ($id, fuente_id VARCHAR(40) NOT NULL, inicio VARCHAR(25) NOT NULL, fin VARCHAR(25) NULL,
      estado VARCHAR(20) NOT NULL, registros INT NOT NULL DEFAULT 0, mensaje $txt NULL, disparada_por VARCHAR(80) NULL)$eng",
    // Turnos tal como los devuelve la API de gruposdetrabajo (una fila por UCI y fecha, última lectura).
    "CREATE TABLE IF NOT EXISTS turnos_dia (fecha VARCHAR(10) NOT NULL, uci_codigo VARCHAR(100) NOT NULL, uci_nombre VARCHAR(160) NOT NULL,
      estado VARCHAR(40) NOT NULL, turnos $txt NOT NULL, programacion_cargada INT NOT NULL, sync_id INT NOT NULL,
      PRIMARY KEY (fecha, uci_codigo))$eng",
    // Capacidad por unidad: instalada (física) y operativa (habilitada hoy, con motivo y fuente).
    "CREATE TABLE IF NOT EXISTS capacidad (unidad_id VARCHAR(60) PRIMARY KEY, unidad VARCHAR(120) NOT NULL, nivel VARCHAR(30) NULL,
      instaladas INT NOT NULL, instaladas_fuente VARCHAR(255) NOT NULL, operativas INT NULL, operativas_fuente VARCHAR(255) NULL,
      motivo_diferencia VARCHAR(255) NULL, actualizado_en VARCHAR(25) NULL, actualizado_por VARCHAR(80) NULL)$eng",
    // Decisiones: DOT propone, una persona decide. Historial completo en decisiones_eventos.
    // Tarjeta de «Decidir hoy»: qué cambió, impacto, recomendación (titulo), responsable si está confirmado, fecha límite y fuente con corte.
    "CREATE TABLE IF NOT EXISTS decisiones ($id, clave_origen VARCHAR(120) NULL UNIQUE, titulo VARCHAR(255) NOT NULL,
      justificacion $txt NOT NULL, fuentes VARCHAR(255) NULL, tipo VARCHAR(20) NOT NULL, modulo VARCHAR(40) NULL,
      dominio VARCHAR(20) NULL, que_cambio $txt NULL, impacto $txt NULL, fuente_id VARCHAR(40) NULL, fecha_corte VARCHAR(25) NULL,
      fecha_limite VARCHAR(10) NULL, responsable_confirmado INT NOT NULL DEFAULT 0, resuelto_en_fuente VARCHAR(25) NULL,
      prioridad VARCHAR(10) NOT NULL, origen VARCHAR(20) NOT NULL, estado VARCHAR(20) NOT NULL,
      responsable VARCHAR(160) NULL, fecha_compromiso VARCHAR(10) NULL, creada_en VARCHAR(25) NOT NULL,
      creada_por VARCHAR(80) NOT NULL, actualizada_en VARCHAR(25) NOT NULL, datos VARCHAR(10) NOT NULL DEFAULT 'real')$eng",
    // Indicadores por dominio. valor NULL = sin dato (nunca se convierte en cero). Cada uno con fuente, periodo y fecha de corte.
    "CREATE TABLE IF NOT EXISTS indicadores (id VARCHAR(60) PRIMARY KEY, dominio VARCHAR(20) NOT NULL, concepto VARCHAR(40) NOT NULL,
      nombre VARCHAR(160) NOT NULL, valor DOUBLE PRECISION NULL, unidad VARCHAR(20) NULL, periodo VARCHAR(20) NULL, conciliado INT NOT NULL DEFAULT 0,
      fuente_id VARCHAR(40) NOT NULL, fecha_corte VARCHAR(25) NULL, nota VARCHAR(255) NULL, datos VARCHAR(10) NOT NULL DEFAULT 'real')$eng",
    // Cobertura médica por día, UCI y franja: programada (Koqoi), registrada (Drive) y validada en voucher (SIIS). NULL = sin dato.
    "CREATE TABLE IF NOT EXISTS cobertura_turnos (fecha VARCHAR(10) NOT NULL, uci VARCHAR(100) NOT NULL, franja VARCHAR(10) NOT NULL,
      programada INT NULL, registrada INT NULL, validada INT NULL, datos VARCHAR(10) NOT NULL DEFAULT 'real', PRIMARY KEY (fecha, uci, franja))$eng",
    "CREATE TABLE IF NOT EXISTS decisiones_eventos ($id, decision_id INT NOT NULL, en VARCHAR(25) NOT NULL, usuario VARCHAR(80) NOT NULL,
      accion VARCHAR(20) NOT NULL, estado_anterior VARCHAR(20) NULL, estado_nuevo VARCHAR(20) NOT NULL, nota $txt NULL)$eng",
    // Proyectos institucionales: los registra una persona; el tablero muestra quién y cuándo.
    "CREATE TABLE IF NOT EXISTS proyectos ($id, nombre VARCHAR(200) NOT NULL, responsable VARCHAR(160) NULL, estado VARCHAR(20) NOT NULL,
      avance INT NULL, fecha_objetivo VARCHAR(10) NULL, nota $txt NULL, actualizado_en VARCHAR(25) NOT NULL, actualizado_por VARCHAR(80) NOT NULL,
      datos VARCHAR(10) NOT NULL DEFAULT 'real')$eng",
    // Informes semanales generados (uno por miércoles).
    "CREATE TABLE IF NOT EXISTS informes ($id, semana VARCHAR(10) NOT NULL UNIQUE, generado_en VARCHAR(25) NOT NULL,
      generado_por VARCHAR(80) NOT NULL, contenido $txt NOT NULL)$eng",
  ];
  foreach ($sql as $s) $pdo->exec($s);
  cdo_seed_fuentes($pdo);
}

/**
 * Estado inicial de cada fuente según el diagnóstico del 7 de diciembre de 2026. No marca nada como conectado.
 * Cada fuente tiene TRES verificaciones de acceso independientes (sin_verificar | verificado | no):
 *   acceso_manual (una persona entra), lectura_consulta (CDO lee en solo consulta), ejecucion_programada (CDO lee sin supervisión).
 * Que DOT haya leído una pestaña en otro momento no verifica ninguna de las tres.
 */
function cdo_seed_fuentes(PDO $pdo): void {
  // id, nombre, tipo, estado, como, falta, frecuencia_horas, ejecucion_programada, nota_acceso
  $f = [
    ['inventario', 'Inventario y costos de insumos (esta app)', 'interna', 'conectada', 'Lee data/estado.json del servidor (los mismos datos de la app)', null, 24, 'sin_verificar', 'Se verifica sola con la primera lectura manual y la primera programada'],
    ['turnos', 'Turnos programados (Koqoi · gruposdetrabajo)', 'api', 'sin_configurar', 'GET /api/v1/turnos con clave Bearer propia, solo lectura', 'Generar clave «cdo-intelligence» en el servidor de turnos y ponerla en data/cdo.json', 24, 'sin_verificar', null],
    ['orbit', 'ORBIT · panel UCI', 'asistida', 'no_conectada', 'Hoy: Camilo abre ORBIT en Chrome y Claude lee la pestaña con la extensión (lectura asistida, con supervisión)', 'Para lectura programada: usuario de servicio o reporte agregado autorizado (se marcaría como indirecto)', 6, 'no', 'Tecnología no da acceso directo; no hay lectura sin supervisión'],
    ['siis', 'SIIS (192.168.248.12)', 'asistida', 'no_conectada', 'IP privada: solo desde la red de la clínica; lectura asistida en Chrome como ORBIT', 'Reporte agregado autorizado (productividad, vouchers) para lectura programada', 24, 'no', 'Inalcanzable desde la nube'],
    ['finanzas', 'Reportes financieros (costos, gastos, facturación, recaudo, presupuesto)', 'archivo', 'no_conectada', 'Reportes entregados por Finanzas, cada concepto con su periodo', 'Saber quién los produce, formato, periodicidad y si están conciliados', null, 'no', null],
    ['drive', 'Google Drive (turnos registrados, actas, asistencias)', 'oauth', 'no_conectada', 'OAuth de la cuenta autorizada, solo lectura', 'Confirmar cuenta y carpetas autorizadas', 24, 'sin_verificar', null],
    ['gmail', 'Gmail (PQRS, seguridad del paciente, entregas de turno)', 'oauth', 'no_conectada', 'OAuth de la cuenta autorizada, solo lectura; nunca envía correos', 'Confirmar cuenta y etiquetas autorizadas', 24, 'sin_verificar', null],
    ['calendar', 'Google Calendar (reuniones y actividades académicas)', 'oauth', 'no_conectada', 'OAuth de la cuenta autorizada, solo lectura', 'Confirmar calendarios autorizados', 24, 'sin_verificar', null],
    ['academico', 'Planeación de UCI (actividades, reuniones, asistencias, preguntas)', 'por_definir', 'no_conectada', 'Por definir según dónde vive la planeación', 'Ubicar los archivos de la planeación (Drive, hoja o app)', 24, 'sin_verificar', null],
    ['modelos', 'Modelos predictivos (trayectoria, egreso, ocupación)', 'interna', 'no_conectada', 'Se ejecutan con datos de ORBIT por paciente', 'Datos de ORBIT y validación local', 24, 'no', null],
  ];
  $ins = $pdo->prepare((cdo_is_mysql($pdo) ? 'INSERT IGNORE' : 'INSERT OR IGNORE') .
    ' INTO fuentes (id,nombre,tipo,estado,como,falta,frecuencia_horas,ejecucion_programada,nota_acceso) VALUES (?,?,?,?,?,?,?,?,?)');
  foreach ($f as $r) $ins->execute($r);
}

function cdo_now(): string { return date('c'); }
function cdo_today(): string { return date('Y-m-d'); }

/** Miércoles de la semana operativa (jueves a miércoles) que contiene la fecha dada. */
function cdo_miercoles(?string $fecha = null): string {
  $t = strtotime(($fecha ?? cdo_today()) . ' 12:00:00');
  $dow = (int)date('N', $t); // 1 lunes … 7 domingo; miércoles = 3
  $delta = (3 - $dow + 7) % 7; // días hasta el próximo miércoles (0 si hoy)
  return date('Y-m-d', strtotime("+$delta day", $t));
}

function cdo_audit(?string $usuario, string $accion, ?string $entidad = null, $entidadId = null, $detalle = null): void {
  $st = cdo_db()->prepare('INSERT INTO auditoria (en,usuario,accion,entidad,entidad_id,detalle,ip) VALUES (?,?,?,?,?,?,?)');
  $st->execute([cdo_now(), $usuario, $accion, $entidad, $entidadId === null ? null : (string)$entidadId,
    $detalle === null ? null : json_encode($detalle, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
    $_SERVER['REMOTE_ADDR'] ?? 'cli']);
}

function cdo_sync_start(string $fuente, string $por): int {
  $pdo = cdo_db();
  $pdo->prepare('INSERT INTO sincronizaciones (fuente_id,inicio,estado,disparada_por) VALUES (?,?,?,?)')
      ->execute([$fuente, cdo_now(), 'en_curso', $por]);
  return (int)$pdo->lastInsertId();
}

function cdo_sync_end(int $id, string $fuente, string $estado, int $registros, string $mensaje, ?string $cobertura = null): void {
  $pdo = cdo_db();
  $now = cdo_now();
  $pdo->prepare('UPDATE sincronizaciones SET fin=?, estado=?, registros=?, mensaje=? WHERE id=?')
      ->execute([$now, $estado, $registros, $mensaje, $id]);
  if ($estado === 'ok') {
    $q = $pdo->prepare('SELECT disparada_por FROM sincronizaciones WHERE id=?'); $q->execute([$id]);
    $programada = $q->fetchColumn() === 'tarea-programada';
    // Una lectura exitosa verifica solo lo que de verdad ocurrió: solo consulta siempre; programada solo si la disparó el cron.
    $pdo->prepare('UPDATE fuentes SET ultima_sync=?, ultimo_estado=?, cobertura=?, estado=?, fecha_corte=?, lectura_consulta=?, verificado_en=?' .
                  ($programada ? ", ejecucion_programada='verificado'" : '') . ' WHERE id=?')
        ->execute([$now, 'ok', $cobertura, 'conectada', $now, 'verificado', $now, $fuente]);
  } else {
    $pdo->prepare('UPDATE fuentes SET ultimo_estado=? WHERE id=?')->execute([$estado, $fuente]);
  }
}
