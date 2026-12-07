<?php
// Servidor falso de la API de turnos para pruebas. Modo por archivo: MOCK_MODO = ok | invalido | 401
header('Content-Type: application/json');
$modo = trim((string)@file_get_contents(getenv('MOCK_DIR') . '/modo')) ?: 'ok';
file_put_contents(getenv('MOCK_DIR') . '/ultima_auth', $_SERVER['HTTP_AUTHORIZATION'] ?? '');
if (($_SERVER['HTTP_AUTHORIZATION'] ?? '') !== 'Bearer clave-falsa-de-prueba' || $modo === '401') { http_response_code(401); echo '{"error":"clave"}'; exit; }
if ($modo === 'invalido') { echo '{"fecha":"x"}'; exit; }
$f = $_GET['fecha'] ?? date('Y-m-d');
$sig = date('Y-m-d', strtotime("$f +1 day"));
$sab = date('N', strtotime("$f 12:00")) === '6';
echo json_encode(['fecha' => $f, 'zona_horaria' => 'America/Bogota', 'consultado_en' => date('c'), 'programacion_cargada' => true, 'programacion_dia_anterior_cargada' => true, 'criterio' => 'prueba',
  'ucis' => [
    ['codigo' => 'P1', 'nombre' => 'UCI Prueba 1', 'estado' => 'con_turnos', 'turnos' => [
      ['medico' => 'Médico Ficticio A', 'codigo_turno' => 'MT', 'fecha_programacion' => $f, 'inicio' => "{$f}T07:00:00-05:00", 'fin' => "{$f}T19:00:00-05:00", 'estado' => 'programado'],
      ...($sab ? [] : [['medico' => 'Médico Ficticio B', 'codigo_turno' => 'N', 'fecha_programacion' => $f, 'inicio' => "{$f}T19:00:00-05:00", 'fin' => "{$sig}T07:00:00-05:00", 'estado' => 'programado']])]],
    ['codigo' => 'P2', 'nombre' => 'UCI Prueba 2', 'estado' => 'sin_turnos_registrados', 'turnos' => []],
  ]]);
