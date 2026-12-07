# CDO Intelligence · Centro de Comando de Coordinación Médica

Vista única de coordinación dentro de la app de inventario UCI (no es una app aparte). Se abre desde el menú del coordinador: **Hoy → CDO Intelligence · Decidir hoy**, o en `/cdo/`.

## Qué hay en esta carpeta

| Pieza | Archivo | Qué hace |
| --- | --- | --- |
| Interfaz | `index.html`, `cdo.js`, `cdo.css` | «Decidir hoy», Tablero completo (10 secciones), Bandeja, Capacidad, Fuentes, Proyectos, Informes, Auditoría |
| API | `api.php` | JSON con sesión por persona, roles, CSRF y auditoría |
| Base y esquema | `lib/base.php` | MySQL (producción) o SQLite (pruebas); tablas de usuarios, sesiones, auditoría, fuentes, sincronizaciones, decisiones, indicadores, cobertura, capacidad, proyectos e informes |
| Acceso | `lib/auth.php` | Claves con hash, cookie HttpOnly + SameSite=Strict, bloqueo tras 5 intentos |
| Bandeja | `lib/decisiones.php` | Aprobar, delegar, posponer, rechazar y verificar cumplimiento; agrupa en Decidir hoy / Delegado / Por verificar / Cerrado |
| DOT | `lib/dot.php` | Recopila, cruza, prioriza y **propone**; nunca decide |
| Dominios | `lib/dominios.php` | Camas y flujo · Finanzas e inventario · Turnos · Calidad y docencia |
| Conectores | `lib/inventario.php`, `lib/turnos.php` | Inventario de la app (interno) y API de turnos de Koqoi (solo lectura) |
| Capacidad | `lib/capacidad.php` | Instaladas frente a operativas, con fuente y motivo |
| Tablero e informe | `lib/tablero.php` | Tablero de los miércoles e informe semanal |
| Tareas | `bin/*.php` | Informe del miércoles, sincronización, crear usuario, respaldo, datos sintéticos (solo por consola) |

## Reglas que el código hace cumplir

- **Sin dato no es cero.** Un valor que la fuente no entregó se guarda como NULL y se muestra «sin dato».
- **Un pendiente no se cierra solo.** Si la fuente deja de mostrar un problema, la tarjeta pasa a «Por verificar»; solo una persona la cierra, con evidencia. Una fuente caída o con corte viejo no puede marcar nada como resuelto.
- **Sintéticos aparte.** Los datos de demostración van en `data/cdo-sintetico.sqlite`, solo con `"entorno":"pruebas","datos":"sinteticos"`. La base real se niega a abrir si encuentra un registro sintético, y en modo sintético no se leen fuentes reales.
- **Finanzas por concepto.** Costos, gastos, facturación, recaudo, presupuesto y existencias van separados. El margen solo se calcula si facturación y costos son del mismo periodo y están conciliados.
- **Responsable solo si está confirmado.** Una propuesta de DOT no muestra responsable hasta que alguien la aprueba o la delega.
- **Decisiones clínicas e institucionales** exigen marcar «Autorizo esta decisión como responsable humano».
- **Tres verificaciones de acceso por fuente**: acceso manual, lectura en solo consulta y ejecución programada sin supervisión. Una lectura exitosa marca solo lo que de verdad ocurrió.
- **Urgencias asistenciales** siguen por sus canales institucionales; CDO no envía correos ni mensajes.

## Probar en el computador (datos sintéticos)

Requisitos: PHP 8.1+ con `pdo_sqlite` y `curl`.

```bash
mkdir -p /tmp/cdo-demo
echo '{"entorno":"pruebas","datos":"sinteticos"}' > /tmp/cdo-demo/cdo.json
CDO_DATA_DIR=/tmp/cdo-demo CDO_CLAVE_DEMO='una-clave-de-12-o-mas' php app/cdo/bin/cargar_sinteticos.php
CDO_DATA_DIR=/tmp/cdo-demo php -S 127.0.0.1:8080 -t app
# Abrir http://127.0.0.1:8080/cdo/  · usuario coordinador.demo (o lector.demo) con la clave de arriba
```

Los tres escenarios aparecen solos:

1. **Dato vigente**: «Asignar médico para la noche del sábado en UCI Demo 2» (turnos con corte de hoy; el vacío se ve en rojo en la grilla del fin de semana).
2. **Fuente no disponible**: «Confirmar el estado de los traslados bloqueados» (ORBIT con corte de hace 3 días; la tarjeta lo dice y los indicadores de camas quedan «sin dato»).
3. **Pendiente ya resuelto**: «Completar el precio de 12 insumos» en «Por verificar» (la fuente ya no lo muestra, pero sigue abierto hasta que alguien lo verifique).

Pruebas automáticas (funcionales, seguridad y humo de la app existente): `php tests/cdo/run_tests.php`.

## Paso a pruebas y producción (solo con aprobación)

1. Respaldo: `php app/cdo/bin/respaldo.php` y copia de `app/` y `data/` del hosting.
2. Crear `data/cdo.json` fuera de la carpeta pública: `{"entorno":"pruebas"}` (o `"produccion"`), y en producción `"db": {"dsn": "mysql:host=…;dbname=…;charset=utf8mb4", "usuario": "…", "clave": "…"}`.
3. Crear personas: `php app/cdo/bin/crear_usuario.php usuario "Nombre" coordinador` (la clave se pide por consola).
4. Turnos: generar una clave propia en el servidor de turnos (`php artisan turnos:api-key cdo-intelligence --output=/ruta/privada/clave.txt`) y ponerla en `data/cdo.json` → `"turnos": {"url": "https://gruposdetrabajo.koqoi.com/api/v1/turnos", "clave": "…"}`.
5. Tareas programadas del hosting (Colombia es UTC−5 todo el año):
   - Informe del miércoles 7:00 a. m.: `0 7 * * 3 php …/app/cdo/bin/informe_semanal.php` (o `0 12 * * 3` si el servidor está en UTC).
   - Sincronización: `0 6-22 * * * php …/app/cdo/bin/sincronizar.php`.
   Si la tarea no corre, el primer acceso del miércoles después de las 7:00 genera el informe.

Nunca subir a GitHub `data/`, exportaciones de ORBIT o SIIS, nombres de pacientes, credenciales ni cifras financieras o laborales reales: el repositorio es público.
