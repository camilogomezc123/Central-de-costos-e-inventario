<?php
/**
 * Informe ejecutivo de los miércoles. Tarea programada del hosting (cron):
 *   Si el servidor está en hora de Colombia:  0 7 * * 3   php /ruta/app/cdo/bin/informe_semanal.php
 *   Si el servidor está en UTC:               0 12 * * 3  php /ruta/app/cdo/bin/informe_semanal.php
 * (Colombia es UTC-5 todo el año.) El script comprueba que en Bogotá sea miércoles; con --forzar se ejecuta igual.
 * Sincroniza las fuentes conectadas, deja que DOT proponga decisiones y guarda el informe de la semana.
 * Las alertas urgentes se escriben en la salida y en la auditoría; NO se envían a ningún canal mientras la
 * clínica no autorice uno (ver data/cdo.json → "notificaciones").
 */
declare(strict_types=1);
require __DIR__ . '/_cli.php';
require_once __DIR__ . '/../lib/tablero.php';
$forzar = in_array('--forzar', $argv, true);
if (!$forzar && date('N') !== '3') { fwrite(STDERR, "Hoy no es miércoles en Bogotá; nada que hacer (usa --forzar).\n"); exit(0); }
$r = cdo_informe_generar('tarea-programada', $forzar);
echo json_encode($r, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), "\n";
if (!empty($r['urgentes'])) {
  $canal = cdo_config()['notificaciones']['canal'] ?? null;
  cdo_audit('tarea-programada', 'urgentes_detectadas', 'informe', $r['semana'], ['n' => count($r['urgentes']), 'canal' => $canal ?: 'ninguno autorizado']);
  if (!$canal) fwrite(STDERR, count($r['urgentes']) . " alertas urgentes. No se notificaron: no hay canal institucional autorizado.\n");
}
