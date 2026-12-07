<?php
/** Sincronización programada (cron sugerido: cada hora de 6 a 22, «0 6-22 * * *»). Recopila y deja que DOT proponga. */
declare(strict_types=1);
require __DIR__ . '/_cli.php';
require_once __DIR__ . '/../lib/tablero.php';
$r = dot_recopilar('tarea-programada');
$an = dot_analizar(true);
echo json_encode(['sincronizacion' => $r, 'alertas' => count($an['alertas']), 'propuestas_nuevas' => $an['propuestas_nuevas']], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), "\n";
