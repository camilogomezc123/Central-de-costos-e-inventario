<?php
/** Crea una persona con acceso:  php crear_usuario.php usuario "Nombre completo" rol   (rol: admin | coordinador | lector)
 *  La clave se pide por consola (no queda en el historial). Mínimo 12 caracteres. */
declare(strict_types=1);
require __DIR__ . '/_cli.php';
require_once __DIR__ . '/../lib/auth.php';
[$_, $usuario, $nombre, $rol] = array_pad($argv, 4, null);
if (!$usuario || !$nombre || !$rol) { fwrite(STDERR, "Uso: php crear_usuario.php usuario \"Nombre\" admin|coordinador|lector\n"); exit(1); }
$clave = getenv('CDO_CLAVE') ?: null;
if ($clave === null) { fwrite(STDOUT, 'Clave: '); system('stty -echo'); $clave = trim((string)fgets(STDIN)); system('stty echo'); echo "\n"; }
try { $id = cdo_crear_usuario($usuario, $nombre, $rol, $clave); cdo_audit('consola', 'usuario_crear', 'usuario', $id, ['usuario' => $usuario, 'rol' => $rol]); echo "Creado $usuario ($rol)\n"; }
catch (Throwable $e) { fwrite(STDERR, $e->getMessage() . "\n"); exit(1); }
