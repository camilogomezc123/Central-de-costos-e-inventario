<?php
/**
 * Carga datos SINTÉTICOS para probar la vista «Decidir hoy». Solo funciona con data/cdo.json → "entorno":"pruebas","datos":"sinteticos",
 * y escribe en data/cdo-sintetico.sqlite (base aparte). Ninguna persona, paciente ni cifra es real.
 * Deja los tres escenarios de prueba:
 *   A · dato vigente          → turnos (Koqoi) con corte de hoy: vacío de cobertura el sábado en la noche.
 *   B · fuente no disponible  → ORBIT sin lectura desde hace 3 días: la tarjeta lo dice y los indicadores quedan «sin dato».
 *   C · pendiente ya resuelto → la fuente de inventario ya no muestra el pendiente: pasa a «Por verificar», no a «Cerrado».
 * Uso: php app/cdo/bin/cargar_sinteticos.php   (borra y vuelve a crear la base sintética)
 */
declare(strict_types=1);
require __DIR__ . '/_cli.php';
require_once __DIR__ . '/../lib/dominios.php';
if (!cdo_sinteticos()) { fwrite(STDERR, "Rechazado: data/cdo.json no está en entorno «pruebas» con datos «sinteticos».\n"); exit(1); }
cdo_sinteticos_cargar();
echo "Datos sintéticos cargados en " . cdo_data_dir() . "/cdo-sintetico.sqlite\n";

function cdo_sinteticos_cargar(): void {
  $f = cdo_data_dir() . '/cdo-sintetico.sqlite';
  foreach ([$f, "$f-wal", "$f-shm"] as $x) if (is_file($x)) unlink($x);
  cdo_reset();
  $pdo = cdo_db();
  $h = fn(int $horas) => date('c', time() - $horas * 3600);
  $d = fn(int $dias) => date('Y-m-d', strtotime("+$dias day"));
  $set = $pdo->prepare('UPDATE fuentes SET estado=?, ultimo_estado=?, ultima_sync=?, fecha_corte=?, cobertura=?, acceso_manual=?, lectura_consulta=?, ejecucion_programada=?, indirecta=? WHERE id=?');
  $set->execute(['conectada', 'ok', $h(1), $h(1), 'Sintético: 3 UCI de demostración, 7 días', 'verificado', 'verificado', 'verificado', 0, 'turnos']);           // A
  $set->execute(['conectada', 'error', $h(72), $h(72), 'Sintético: última lectura hace 3 días', 'verificado', 'verificado', 'no', 0, 'orbit']);                   // B
  $set->execute(['conectada', 'ok', $h(2), $h(2), 'Sintético: catálogo de demostración', 'verificado', 'verificado', 'verificado', 0, 'inventario']);             // C
  $set->execute(['conectada', 'ok', $h(20), $h(20), 'Sintético: reporte agregado mensual', 'verificado', 'verificado', 'no', 1, 'finanzas']);                     // fuente indirecta
  $set->execute(['conectada', 'ok', $h(5), $h(5), 'Sintético: bandeja de calidad', 'verificado', 'verificado', 'sin_verificar', 0, 'gmail']);

  $u = 'carga-sintetica';
  // A · dato vigente (turnos)
  cdo_decision_crear(['clave_origen' => 'demo-A', 'dominio' => 'turnos', 'tipo' => 'operativa', 'prioridad' => 'alta', 'modulo' => 'Workforce', 'fuente_id' => 'turnos', 'fecha_corte' => $h(1),
    'que_cambio' => 'UCI Demo 2 quedó sin médico programado el sábado en la noche (antes había 1).', 'impacto' => 'Vacío de cobertura de 12 horas en fin de semana.',
    'titulo' => 'Asignar médico para la noche del sábado en UCI Demo 2', 'justificacion' => 'La programación de Koqoi con corte de hoy muestra 0 médicos de 19:00 a 07:00.',
    'fecha_limite' => $d(1), 'fuentes' => 'Turnos programados (Koqoi)'], $u, 'DOT');
  // B · fuente no disponible (ORBIT)
  cdo_decision_crear(['clave_origen' => 'demo-B', 'dominio' => 'camas', 'tipo' => 'clinica', 'prioridad' => 'alta', 'modulo' => 'Clinical', 'fuente_id' => 'orbit', 'fecha_corte' => $h(72),
    'que_cambio' => 'Hace 3 días había 2 traslados a piso bloqueados por falta de cama en hospitalización.', 'impacto' => 'Sin lectura reciente de ORBIT no se sabe si siguen bloqueados.',
    'titulo' => 'Confirmar el estado de los traslados bloqueados', 'justificacion' => 'Dato con corte de hace 3 días; ORBIT no se ha podido leer desde entonces. La decisión de egreso es clínica.',
    'fecha_limite' => $d(0), 'fuentes' => 'ORBIT (lectura asistida)'], $u, 'DOT');
  // C · pendiente ya resuelto en la fuente (inventario)
  $c = cdo_decision_crear(['clave_origen' => 'demo-C', 'dominio' => 'finanzas', 'tipo' => 'operativa', 'prioridad' => 'media', 'modulo' => 'Inventory', 'fuente_id' => 'inventario', 'fecha_corte' => $h(30),
    'que_cambio' => '12 insumos del catálogo de demostración sin precio.', 'impacto' => 'El costo de insumos queda subestimado.',
    'titulo' => 'Completar el precio de 12 insumos', 'justificacion' => 'Sin precio, esos consumos no suman al costo.', 'fecha_limite' => $d(2), 'fuentes' => 'Inventario'], $u, 'DOT');
  $coord = ['usuario' => $u, 'nombre' => 'Coordinación (demo)', 'rol' => 'coordinador'];
  cdo_decision_accion($c, 'delegar', ['responsable' => 'Jefe de bodega (demo)', 'fecha' => $d(2), 'nota' => 'Cargar precios desde la plantilla'], $coord);
  cdo_marcar_resuelto_en_fuente($c);
  // Calidad y docencia: solo vencimientos o bloqueos
  cdo_decision_crear(['clave_origen' => 'demo-pqrs', 'dominio' => 'calidad', 'tipo' => 'institucional', 'prioridad' => 'alta', 'modulo' => 'Quality', 'fuente_id' => 'gmail', 'fecha_corte' => $h(5),
    'que_cambio' => 'PQRS de demostración vence en 2 días sin respuesta asignada.', 'impacto' => 'Respuesta fuera de término.', 'titulo' => 'Asignar respuesta a la PQRS DEMO-001',
    'justificacion' => 'Bandeja de calidad (sintética) sin responsable asignado.', 'fecha_limite' => $d(2), 'fuentes' => 'Gmail (calidad)'], $u, 'DOT');
  cdo_decision_crear(['clave_origen' => 'demo-ecmo', 'dominio' => 'calidad', 'tipo' => 'institucional', 'prioridad' => 'media', 'modulo' => 'Academic', 'fuente_id' => 'calendar', 'fecha_corte' => null,
    'que_cambio' => 'Decisión pendiente del comité ECMO: protocolo de selección (demo).', 'impacto' => 'El protocolo no puede socializarse en la próxima sesión académica.', 'titulo' => 'Definir fecha del comité ECMO',
    'justificacion' => 'Calendar no está conectado: la fecha de la próxima sesión es desconocida.', 'fecha_limite' => $d(5), 'fuentes' => 'Calendar (no conectado)'], $u, 'humano');

  // Indicadores: NULL = sin dato
  $ins = $pdo->prepare('INSERT INTO indicadores (id,dominio,concepto,nombre,valor,unidad,periodo,conciliado,fuente_id,fecha_corte,nota,datos) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
  foreach ([
    ['c-ocup', 'camas', 'ocupacion', 'Ocupación sobre camas operativas', null, '%', null, 0, 'orbit', $h(72), 'ORBIT no disponible'],
    ['c-est', 'camas', 'estancia', 'Estancias mayores a 14 días', null, 'pacientes', null, 0, 'orbit', $h(72), 'ORBIT no disponible'],
    ['c-tras', 'camas', 'traslados', 'Traslados bloqueados', null, 'pacientes', null, 0, 'orbit', $h(72), 'ORBIT no disponible'],
    ['c-prod', 'camas', 'productividad', 'Productividad (procedimientos)', null, 'n', null, 0, 'siis', null, 'SIIS no conectado'],
    ['f-cos', 'finanzas', 'costos', 'Costos', 410000000, 'COP', '2026-10', 1, 'finanzas', $h(20), null],
    ['f-gas', 'finanzas', 'gastos', 'Gastos', 52000000, 'COP', '2026-10', 1, 'finanzas', $h(20), null],
    ['f-fac', 'finanzas', 'facturacion', 'Facturación', 530000000, 'COP', '2026-11', 0, 'finanzas', $h(20), 'Noviembre sin conciliar'],
    ['f-rec', 'finanzas', 'recaudo', 'Recaudo', null, 'COP', '2026-11', 0, 'finanzas', $h(20), 'No viene en el reporte'],
    ['f-pre', 'finanzas', 'presupuesto', 'Presupuesto ejecutado', 61, '%', '2026', 0, 'finanzas', $h(20), null],
    ['f-exi', 'finanzas', 'existencias', 'Insumos con menos de 7 días de existencias', 4, 'insumos', null, 0, 'inventario', $h(2), null],
    ['q-pqrs', 'calidad', 'pqrs', 'PQRS por vencer (≤ 3 días)', 1, 'n', null, 0, 'gmail', $h(5), null],
    ['q-seg', 'calidad', 'seguridad', 'Eventos de seguridad sin análisis', null, 'n', null, 0, 'drive', null, 'Drive no conectado'],
    ['q-asis', 'calidad', 'asistencia', 'Sesiones sin enlace de asistencia', null, 'n', null, 0, 'academico', null, 'Planeación de UCI sin ubicar'],
  ] as $r) $ins->execute([...$r, 'sintetico']);

  // Cobertura de 7 días para 3 UCI de demostración: programada; registrada y validada solo los primeros días; NULL = sin dato
  $cob = $pdo->prepare('INSERT INTO cobertura_turnos (fecha,uci,franja,programada,registrada,validada,datos) VALUES (?,?,?,?,?,?,?)');
  for ($i = 0; $i < 7; $i++) {
    $fe = $d($i); $sab = date('N', strtotime("$fe 12:00:00")) === '6';
    foreach (['UCI Demo 1', 'UCI Demo 2', 'UCI Demo 3'] as $uci) foreach (['M', 'T', 'N'] as $fr) {
      $prog = ($uci === 'UCI Demo 2' && $fr === 'N' && $sab) ? 0 : 1;
      $cob->execute([$fe, $uci, $fr, $prog, $i === 0 ? $prog : null, null, 'sintetico']);
    }
  }
  $pdo->prepare('INSERT INTO proyectos (nombre,responsable,estado,avance,fecha_objetivo,nota,actualizado_en,actualizado_por,datos) VALUES (?,?,?,?,?,?,?,?,?)')
      ->execute(['ICU Liberation (demo)', null, 'en_riesgo', 40, $d(20), 'Sin responsable confirmado', cdo_now(), $u, 'sintetico']);
  $pdo->prepare('INSERT INTO proyectos (nombre,responsable,estado,avance,fecha_objetivo,nota,actualizado_en,actualizado_por,datos) VALUES (?,?,?,?,?,?,?,?,?)')
      ->execute(['PosUCI 360 (demo)', 'Coordinación (demo)', 'en_curso', 65, $d(45), null, cdo_now(), $u, 'sintetico']);
  if (getenv('CDO_CLAVE_DEMO')) {
    require_once __DIR__ . '/../lib/auth.php';
    cdo_crear_usuario('coordinador.demo', 'Coordinador (demo)', 'coordinador', getenv('CDO_CLAVE_DEMO'));
    cdo_crear_usuario('lector.demo', 'Lector (demo)', 'lector', getenv('CDO_CLAVE_DEMO'));
  }
}
