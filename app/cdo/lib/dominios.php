<?php
/**
 * CDO Intelligence · los cuatro dominios de la vista única de coordinación.
 *   camas     · Camas y flujo: ocupación, egresos o traslados bloqueados, estancias prolongadas, productividad (ORBIT, SIIS).
 *   finanzas  · Finanzas e inventario: costos, gastos, facturación, recaudo, presupuesto y existencias, cada uno por separado.
 *   turnos    · Cobertura programada (Koqoi), registrada (Drive) y validada en voucher (SIIS), con énfasis antes del fin de semana.
 *   calidad   · Calidad y docencia: solo vencimientos o bloqueos (PQRS, seguridad, asistencias, ECMO, ICU Liberation, PosUCI 360).
 * Reglas: valor NULL = «sin dato» (nunca cero). Cada cifra con su fuente y fecha de corte.
 * El margen solo se calcula si facturación y costos son del MISMO periodo y ambos están conciliados.
 */
declare(strict_types=1);
require_once __DIR__ . '/decisiones.php';

function cdo_indicadores(string $dominio): array {
  $fx = cdo_fuentes_idx();
  $q = cdo_db()->prepare('SELECT * FROM indicadores WHERE dominio=? ORDER BY concepto, nombre');
  $q->execute([$dominio]);
  return array_map(function ($i) use ($fx) {
    $f = $fx[$i['fuente_id']] ?? null;
    $i['valor'] = $i['valor'] === null ? null : (float)$i['valor'];
    $i['fuente'] = $f ? ['nombre' => $f['nombre'], 'disponible' => cdo_fuente_disponible($f), 'fecha_corte' => $f['fecha_corte'], 'indirecta' => (bool)$f['indirecta']] : null;
    return $i;
  }, $q->fetchAll());
}

/** Margen = facturación − costos, solo con periodos iguales y conciliados. Si no, explica por qué no se calcula. */
function cdo_margen(array $ind): array {
  $by = [];
  foreach ($ind as $i) $by[$i['concepto']] = $i;
  $fa = $by['facturacion'] ?? null; $co = $by['costos'] ?? null;
  if (!$fa || !$co || $fa['valor'] === null || $co['valor'] === null) return ['calculado' => false, 'motivo' => 'Falta facturación o costos del periodo'];
  if ($fa['periodo'] !== $co['periodo']) return ['calculado' => false, 'motivo' => "Periodos distintos: facturación {$fa['periodo']} y costos {$co['periodo']}"];
  if (!(int)$fa['conciliado'] || !(int)$co['conciliado']) return ['calculado' => false, 'motivo' => "Periodo {$fa['periodo']} sin conciliar"];
  return ['calculado' => true, 'periodo' => $fa['periodo'], 'valor' => $fa['valor'] - $co['valor'], 'nota' => 'Margen operativo simple de periodos conciliados; no es rentabilidad auditada'];
}

/** Cobertura de hoy a 6 días. Vacío = programada 0 o NULL; registra brechas programada→registrada→validada. */
function cdo_cobertura(): array {
  $hoy = cdo_today(); $fin = date('Y-m-d', strtotime('+6 day'));
  $q = cdo_db()->prepare('SELECT * FROM cobertura_turnos WHERE fecha BETWEEN ? AND ? ORDER BY fecha, uci, franja');
  $q->execute([$hoy, $fin]);
  $filas = $q->fetchAll();
  $vacios = [];
  foreach ($filas as &$r) {
    foreach (['programada', 'registrada', 'validada'] as $k) $r[$k] = $r[$k] === null ? null : (int)$r[$k];
    $dow = (int)date('N', strtotime($r['fecha'] . ' 12:00:00'));
    $r['fin_de_semana'] = $dow >= 5; // viernes a domingo
    $r['vacio'] = $r['programada'] === 0;
    if ($r['vacio']) $vacios[] = ['fecha' => $r['fecha'], 'uci' => $r['uci'], 'franja' => $r['franja'], 'fin_de_semana' => $r['fin_de_semana']];
  }
  unset($r);
  usort($vacios, fn($a, $b) => [!$a['fin_de_semana'], $a['fecha']] <=> [!$b['fin_de_semana'], $b['fecha']]);
  $fx = cdo_fuentes_idx();
  $src = fn($id) => isset($fx[$id]) ? ['nombre' => $fx[$id]['nombre'], 'disponible' => cdo_fuente_disponible($fx[$id]), 'fecha_corte' => $fx[$id]['fecha_corte']] : null;
  return ['desde' => $hoy, 'hasta' => $fin, 'filas' => $filas, 'vacios' => $vacios,
    'fuentes' => ['programada' => $src('turnos'), 'registrada' => $src('drive'), 'validada' => $src('siis')],
    'nota' => 'Programada = asignada en Koqoi; registrada = anotada en Drive; validada = con voucher en SIIS. Sin dato no significa sin cobertura.'];
}

function cdo_dominios(): array {
  $fx = cdo_fuentes_idx();
  $estadoFuentes = fn(array $ids) => array_map(fn($id) => isset($fx[$id]) ? ['id' => $id, 'nombre' => $fx[$id]['nombre'], 'disponible' => cdo_fuente_disponible($fx[$id]),
    'fecha_corte' => $fx[$id]['fecha_corte'], 'estado' => $fx[$id]['estado'], 'indirecta' => (bool)$fx[$id]['indirecta']] : null, $ids);
  $fin = cdo_indicadores('finanzas');
  return [
    'camas' => ['nombre' => CDO_DOMINIOS['camas'], 'fuentes' => $estadoFuentes(['orbit', 'siis', 'inventario']), 'indicadores' => cdo_indicadores('camas')],
    'finanzas' => ['nombre' => CDO_DOMINIOS['finanzas'], 'fuentes' => $estadoFuentes(['finanzas', 'inventario']), 'indicadores' => $fin, 'margen' => cdo_margen($fin)],
    'turnos' => ['nombre' => CDO_DOMINIOS['turnos'], 'fuentes' => $estadoFuentes(['turnos', 'drive', 'siis']), 'indicadores' => cdo_indicadores('turnos'), 'cobertura' => cdo_cobertura()],
    'calidad' => ['nombre' => CDO_DOMINIOS['calidad'], 'fuentes' => $estadoFuentes(['gmail', 'drive', 'calendar', 'academico']), 'indicadores' => cdo_indicadores('calidad')],
  ];
}

/** Lo que muestra la primera pantalla. */
function cdo_decidir_hoy(): array {
  return [
    'generado_en' => cdo_now(),
    'entorno' => cdo_config()['entorno'],
    'datos' => cdo_config()['datos'],
    'aviso' => cdo_sinteticos()
      ? 'DATOS SINTÉTICOS de demostración, en una base separada. Ninguna cifra ni persona es real.'
      : 'Solo datos de fuentes conectadas. Sin dato no es cero. Las alertas asistenciales urgentes siguen por sus canales institucionales.',
    'bandeja' => cdo_bandeja(),
    'dominios' => cdo_dominios(),
  ];
}
