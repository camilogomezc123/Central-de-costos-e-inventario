<?php
/** Copia de seguridad de la carpeta data/ (estado del inventario, configuración y base SQLite si se usa)
 *  en data/respaldos/cdo-AAAAMMDD-HHMMSS.zip. Con MySQL, además exporta las tablas de CDO a JSON dentro del zip.
 *  Correr ANTES de cada paso a producción:  php app/cdo/bin/respaldo.php */
declare(strict_types=1);
require __DIR__ . '/_cli.php';
require_once __DIR__ . '/../lib/base.php';
$dir = cdo_data_dir();
@mkdir("$dir/respaldos", 0770, true);
$zipf = "$dir/respaldos/cdo-" . date('Ymd-His') . '.zip';
$z = new ZipArchive();
if ($z->open($zipf, ZipArchive::CREATE) !== true) { fwrite(STDERR, "No se pudo crear $zipf\n"); exit(1); }
foreach (glob("$dir/*") as $f) if (is_file($f)) $z->addFile($f, basename($f));
$pdo = cdo_db();
foreach (['usuarios', 'auditoria', 'fuentes', 'sincronizaciones', 'turnos_dia', 'capacidad', 'decisiones', 'decisiones_eventos', 'proyectos', 'informes'] as $t) {
  $rows = $pdo->query("SELECT * FROM $t")->fetchAll();
  $z->addFromString("tablas/$t.json", json_encode($rows, JSON_UNESCAPED_UNICODE));
}
$z->close();
echo "Respaldo: $zipf\n";
