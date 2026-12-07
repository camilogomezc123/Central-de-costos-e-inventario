# UCI Occidente 3D — avatares v7

Abre UCI_Occidente_3D_Avatares_v7_Abrir.html en Chrome o Edge o abre app/index.html en Live Server desde Visual Studio Code. En Inventario > Paciente / cama selecciona el avatar del cubículo desde la galería. Las selecciones se guardan en localStorage y aparecen en el visor 3D.

La colección contiene 5 modelos originales y 12 homenajes voxel a personajes de videojuegos y cuentos, más un jefe de enfermería víbora original. Los homenajes son aproximaciones no oficiales: **no incluyen recursos, marcas ni diseños licenciados**. Para publicar o usar la identidad exacta de personajes de Disney/Nintendo/Sega/Pokémon comercial o institucionalmente, obtener autorización de los titulares o sustituirlos por avatares propios.

Los avatares son exclusivamente decorativos y NO afectan estado clínico, plantillas de insumos, cálculos ni kardex. Los datos siguen almacenados solo en el navegador, sin sincronización.

## v8 — estilo bloque (Minecraft-like)

- **Camas estilo bloque**: patas y base de madera, colchón, almohada, cabecero/piecero y manta con textura pixelada. La manta toma el color del personaje.
- **Avatares estilo bloque**: cabeza cúbica 8×8×8 con cara en pixel-art, torso, brazos y bloques extra (gorras, orejas, coronas, pelo).
- **35 avatares** agrupados: Originales (6), Mundo Mario (13: Mario, Luigi, Peach, Daisy, Yoshi, Toad, Bowser, Wario, Waluigi, Rosalina, Boo, Donkey Kong, Goomba), Mundo Disney (13: Mickey, Minnie, Donald, Goofy, Elsa, Anna, Olaf, Moana, Ariel, Stitch, Simba, Woody, Buzz) y Otros juegos (Sonic, Pikachu, Kirby).
- La galería muestra miniaturas pixel-art de cada cara.
- Para **añadir un personaje** edita `app/avatares.js`: agrega un objeto con `face` (8 filas de 8 letras), `pal` (colores), `x` (bloques extra) y colores de `torso`, `sleeve`, `hand`, `blanket`.
- Tras cambiar archivos de `app/`, ejecuta `node build_bundle.js` para regenerar el HTML de un solo archivo.
- Las selecciones guardadas de la v7 siguen siendo válidas (se conservaron los mismos identificadores).

## v8.1 — equipo UCI y pacientes (de las ilustraciones)

- **Pacientes UCI** (avatares de cama): Paciente rizado, Paciente señora, Abuelo, Abuela y Paciente con barba, con bata de hospital y manta azul. El tubo (TOT/TQT), los vasoactivos, etc. siguen saliendo del estado clínico de la cama.
- **Equipo UCI de pie** en el centro del servicio, en estilo bloque: médico intensivista, médica, enfermera con cofia, enfermera auxiliar, jefe de enfermería, terapeuta respiratorio (con ventilador), fisioterapeuta (con caminador), enfermera pediátrica, logística (con caja), administrativa, servicios generales (trapero y carro), la Jefe Víbora y el robot asistente.
- Se rediseñaron el robot y la Jefe Víbora para que se parezcan a las ilustraciones.
- El equipo se define en `STAFF` dentro de `app/avatares.js` (posición `pos`, giro `rot`, cara, ropa y accesorios). Se puede ocultar desde código con `engine.setStaffVisible(false)`.

## v8.2 — formato aplicativo móvil (PWA)

En pantallas de celular (≤760 px) la app cambia sola a modo aplicativo:

- **Barra inferior**: 🧊 3D · 🛏 Cama · 📦 Inventario · 💲 Precios · ☰ Más (metodología, guía, exportar, instalar).
- **Barra superior compacta** con las UCI en chips deslizables.
- **3D casi a pantalla completa**: arrastra con un dedo para girar, **pellizca para acercar** y toca una cama. Abajo aparece una tarjeta con la cama seleccionada y su costo; al tocarla se abre la ficha.
- **Ficha de cama a pantalla completa** con botón “‹ Volver al 3D”.
- Enlaces directos: `index.html#3d`, `#bed`, `#inventory`, `#inputs`.

### Abrirla en el celular
1. Enciende Apache en XAMPP.
2. Con el celular en la misma red Wi-Fi abre: `http://<IP-del-PC>/Inventario%20UCIS/UCI_Occidente_3D_Avatares_v7/app/`
   (la IP del PC se ve con `ipconfig`; por ejemplo 192.168.x.x).
3. Android (Chrome): menú ⋮ → “Añadir a pantalla de inicio”. iPhone (Safari): Compartir → “Añadir a pantalla de inicio”.

**Instalación completa y modo sin conexión** (service worker `sw.js`) requieren **HTTPS** (o `localhost`). Para eso publica la carpeta `app/` en un hosting estático con HTTPS (GitHub Pages, Netlify, servidor del hospital con certificado). Al cambiar archivos sube la versión `CACHE` en `app/sw.js`.

El archivo único `UCI_Occidente_3D_Avatares_v7_Abrir.html` también trae el modo móvil (sin instalación/offline).
Los datos siguen guardándose solo en el navegador de cada dispositivo: lo que registres en el celular no se sincroniza con el PC (usa Exportar/Importar respaldo).

## v8.3 — navegación fácil y consolidado descargable

- **Pantalla de inicio** con 4 accesos grandes: Ver las UCI en 3D, Costo por paciente, Inventario y Descargar informes.
- **Lenguaje sencillo** en toda la app (sin «JSON», «kardex», «vóxel», etc.). Los términos técnicos quedan solo en los CSV avanzados.
- **Inventario simplificado**: 5 pestañas a la vista (Existencias, Pedir insumos, Consumo por cama, Consumo del área, Informes) y el resto en «⋯ Más opciones» (entradas y traslados, proyección, insumos por tipo de paciente, copia de seguridad).
- **Recorrido guiado** de 6 pasos la primera vez que se abre el 3D; se repite desde «?» (computador) o «Más → Recorrido guiado» (celular).
- **Ayudas ⓘ** junto a las cifras, aviso «✓ Guardado en este equipo» y botones de 44 px en pantallas táctiles.
- **Descargar consolidado** (botón arriba, en Inicio, en Inventario → Informes y en «Más» del celular): elige UCI y período, y descarga
  - **Excel (.xlsx)** con 9 hojas: Resumen, Costo por UCI, Costo por tipo de paciente, Costo por cama, Existencias hoy, Pedidos, Consumos por UCI, Entradas y salidas, Insumos sin precio. Se genera en el navegador, sin librerías.
  - **PDF / Imprimir**: resumen de 1 a 3 páginas (elegir «Guardar como PDF» en la ventana de impresión).
- El consolidado usa los datos guardados en **este** navegador (una sola persona).
- Código nuevo en `app/guia.js` y `app/guia.css`.

## v8.4 — día a día más rápido, gráficas y accesibilidad

- **Precios desde Excel**: en Inicio y en «Precios de insumos» → «⬇ Plantilla de precios» descarga un .xlsx con todos los insumos; se llena la columna amarilla «Precio nuevo» y se sube con «⬆ Subir precios desde Excel» (también acepta CSV). Antes de aplicar muestra una vista previa: precios nuevos, sin cambio, insumos no reconocidos y precios no válidos.
- **Indicador en Inicio**: «Precios completos: X de 150» con barra de avance.
- **Panel «Pendientes» en Inicio**, cada alerta lleva directo a resolverla: copia semanal, pedidos por despachar, insumos por debajo de la meta, ubicaciones sin conteo, UCI sin consumo hoy e insumos sin precio.
- **Pedido en 3 toques**: la cantidad sugerida sale de la proyección de 7 días según las camas en uso (o del histórico si no hay camas en uso); por defecto solo muestra lo que falta.
- **«Despachar pedidos»** para bodega: lista agrupada por UCI con «Despachar todo», por UCI o por línea.
- **Conteo rápido** (pensado para el celular): un insumo a la vez, botones grandes −10 / − / + / +10, «Guardar y seguir» (Enter con teclado) y barra de avance.
- **Buscador** en las tablas largas y filtro por defecto «Solo lo que me falta».
- **Gráficas** en Inicio y en el PDF: costo por día de cada UCI (barras), consumo por semana (línea, 8 semanas) y existencias contra la meta. Cada gráfica tiene «Ver datos en tabla».
- **Esta semana contra la anterior** (jueves a miércoles) con flechas ↑↓ en Inicio, en el Excel (hoja Resumen) y en el PDF.
- **Recordatorio de copia de seguridad** cada viernes (si hay datos y no se ha descargado desde el viernes). La copia ahora incluye también los ajustes de costos.
- **Deshacer el último registro** (conteo, consumo, pedido, despacho, entrada o carga de precios), con confirmación.
- **Modo claro** (botón ☀ arriba o «Más» en el celular) y **tamaño de texto** A− / A+; ambos se recuerdan.
- **Accesibilidad**: enlace «Saltar al contenido», navegación con flechas en las pestañas, foco visible, Escape cierra las ventanas y el foco no se escapa de ellas, mejor contraste en textos pequeños.
- Código nuevo en `app/mejoras.js` y `app/mejoras.css`.

## v8.5 — consumo de las UCI contra la bodega central

- Nueva pestaña **Inventario → «📊 Consumo vs. bodega»**: cruza lo que consumió cada UCI (consumo de camas + consumo del área) con lo que hay hoy en la **Bodega central**.
  - Por insumo: **días que alcanza la bodega** (existencias ÷ consumo promedio por día), lo que hay en bodega, promedio por día, total consumido, lo que despachó la bodega, lo que hay en las UCI y el consumo de cada UCI.
  - Primero aparece lo que alcanza menos de 7 días (▼) y lo que no está contado en bodega (?).
  - Filtros: período (7, 14, 30, 90 días o todo el historial), UCI y «Solo lo que alcanza menos de 7 días o está sin contar». Tiene buscador y botón «⬇ Descargar en Excel».
  - Gráfica «Consumo de cada UCI» (valor con precio o, si no hay precios, número de consumos).
- El **consolidado** trae la hoja «Consumo vs bodega» (Excel) y la tabla de los 15 insumos más urgentes (PDF).
- **Inicio** avisa cuántos insumos de la bodega central alcanzan para menos de 7 días según el consumo de los últimos 30 días.

## v8.6 — semana de jueves a miércoles, como el archivo de inventario

Se adapta la forma en que hoy se lleva el inventario en la hoja de cálculo (hojas INVENTARIO, CONSUMO, PRESTAMOS y una hoja diaria por UCI). La semana operativa va de **jueves a miércoles**.

- **🗓 Planilla semanal** (Inventario): la hoja de cada UCI. Insumo × días J‑V‑S‑D‑L‑M‑M, total de la semana y semana anterior. Se guarda al salir de la casilla; Enter y ↑↓ pasan de fila. Lo anotado se descuenta de la **bodega central** (las UCI toman directo de ella; se puede desactivar).
- **✅ Cierre y pedido**: la hoja INVENTARIO. Se escribe la existencia contada; la página muestra lo que **debería haber** y el **cuadre** (faltan / sobran). *Pedir* = cantidad sugerida − existencia, sin negativos (si sobra, lo dice). Guarda el cierre semanal, crea el **pedido a la bodega principal** en Excel y registra **lo que llegó** (entradas a bodega).
- **🤝 Préstamos**: presté / me prestaron, área, responsable, fecha, devolución o pago; suma o descuenta de la bodega central. Inicio avisa los préstamos sin devolver.
- **📏 Unidades y metas** (Más opciones): en qué se cuenta cada insumo (unidad suelta o empaque) y conversión de todo su historial; cantidad sugerida calculada = consumo semanal promedio × semanas de cobertura (1,5 por defecto). La conversión de unidades no se puede deshacer con «Deshacer».
- **📥 Importar / exportar el archivo de Excel** (Más opciones): lee el archivo descargado de Google Sheets (*Archivo → Descargar → Microsoft Excel*) con vista previa y casillas para elegir qué traer; avisa **errores de digitación** (valores muy por encima de lo normal) y fechas inválidas. Exporta en el mismo formato, con la hoja CONSUMO sumando el TOTAL correcto.
- **Alertas de digitación** al escribir en la planilla: si un valor es muy superior a lo normal, pide confirmación.
- **Inicio** avisa: cierre de la semana pendiente, pedidos a la bodega principal sin recibir, préstamos pendientes y metas por revisar.
- Los nombres de las personas de los préstamos se guardan solo en este equipo.

## v8.7 — ayudas al pasar el mouse en Inventario

- Al **pasar el mouse** (o moverse con Tab) sobre cada pestaña del inventario aparece una burbuja que explica para qué sirve: Existencias, Planilla semanal, Cierre y pedido, Conteo rápido, Pedir insumos, Despachar pedidos, Consumo vs. bodega, Préstamos, Consumo por cama, Consumo del área, Informes y las de «Más opciones» (Entradas y traslados, Proyección 7 días, Insumos por tipo de paciente, Unidades y metas, Importar/exportar Excel, copias de seguridad).
- También tienen ayuda las pestañas principales (Inicio, Recorrido 3D, Inventario, Precios, Cómo se calcula) y el selector «Ver».
- Debajo de las pestañas del inventario hay una franja **«¿Qué hace …?»** con la explicación de la pestaña abierta; así también se entiende en el celular, donde no hay mouse.
- Los textos se editan en `app/ayudas.js` (objeto `AYUDAS`).

## v8.8 — Google Sheets en vivo y costo mensual

La hoja de Google «LISTADO DE INVENTARIO» **no tiene precios**: tiene cantidades (consumo diario por UCI, existencias, pedidos). La app las cruza con el **precio por unidad** de cada insumo (Inventario → Existencias → Precio por unidad) y calcula el costo.

- Nueva pestaña **Inventario → 💰 Costo mensual**: costo de cada mes y de cada UCI, comparación con el mes anterior, insumos que más costaron e insumos consumidos **sin precio** (no suman hasta que les pongas precio).
- **Conexión en vivo**: la app consulta la hoja cada 2, 5, 15 o 60 minutos mientras está abierta (y al volver a la pestaña). Si cambia el consumo en la hoja o cambias un precio, el costo se recalcula solo. No duplica: cada lectura reemplaza lo importado antes. Si estás escribiendo en una casilla, espera y lo intenta después.

### Conectar la hoja (una vez, el dueño de la hoja)
La hoja es privada, así que el navegador no puede leerla directo. Se usa un puente de **solo lectura** con Google Apps Script:
1. En la hoja: **Extensiones → Apps Script**. Pega `google-apps-script/Codigo.gs` y cambia `CLAVE` por una clave larga.
2. **Implementar → Nueva implementación → Aplicación web**. Ejecutar como: *Yo*. Quién tiene acceso: *Cualquier persona*. Autoriza.
3. Copia la URL que termina en `/exec`.
4. En la app: **Inventario → 💰 Costo mensual → ☁ Conectar Google Sheets**, pega la URL y la clave → *Probar* → *Guardar y actualizar*.

Seguridad: sin la clave el puente no entrega nada; la hoja **PRESTAMOS no se envía** (tiene nombres de personas); la URL y la clave se guardan solo en el navegador de cada equipo (nunca en el código ni en GitHub). Para cortar el acceso: Apps Script → Implementar → Gestionar implementaciones → Archivar.

## v8.9 — Hojas del archivo y revisión mensual de variación de costos

### 📗 Hojas del archivo (Inventario → primera pestaña después de Existencias)
Es el mismo libro de Google Sheets con el que trabajan las auxiliares, para que cualquiera lo use sin aprender algo nuevo:
- **Pestañas abajo**, igual que en Google Sheets: PRESTAMOS · INVENTARIO · CONSUMO · UCIN · NEUROVASCULAR · GENERAL · RESPIRATORIA · CARDIOVASCULAR · TORRE C · QUIRÚRGICA · TORRE B · COORDINACIÓN - ADM. En el celular se elige la hoja en el selector «Hoja».
- **Hoja de cada UCI**: título «UNIDAD DE CUIDADOS INTENSIVOS … · MES …», bloques semanales **J V S D L M M** con la fecha, columna **TOTAL** por semana, **TOTAL MES** y **COSTO MES**. Los días en gris son del mes anterior o siguiente (como en la hoja). Se escribe directo en la casilla: se guarda sola (mismo registro que la Planilla semanal, con alerta si el valor es raro) y recalcula totales y costo. Enter / ↑ ↓ cambian de fila.
- **CONSUMO**: lo que gastaron todas las UCI por semana del mes, TOTAL MES, precio por unidad y costo del mes.
- **INVENTARIO**: cantidad sugerida y, por cada cierre semanal del mes, EXISTENCIA, PEDIR y consumo de cada UCI.
- **PRESTAMOS**: las dos tablas lado a lado («Solicitud de préstamo de UCI a otras áreas» y «Préstamo a otras áreas de la bodega UCI») con FECHA, INSUMO, CANTIDAD, PRESENTACIÓN, SERVICIO, RESPONSABLE, FECHA DE PAGO y QUIÉN RECIBE. Pendientes en amarillo.
- Encabezados azul oscuro y filas alternadas en azul claro, como el archivo.

### 📈 Revisión mensual de variación de costos (💰 Costo mensual)
- La app **guarda los precios vigentes de cada mes** (y cada cambio de precio con su fecha), así un mes ya cerrado se valora con los precios que tenía, no con los de hoy.
- **El primer uso de cada mes** consulta la hoja de Google (si está conectada), congela los precios del mes que terminó y avisa: «Revisión mensual de costos de … lista: N insumos con variación ≥ 20 %».
- En «Costo mensual» aparece **Variación frente al mes anterior**: diferencia total separada en **por cambio de consumo** y **por cambio de precio**, variación por UCI y tabla de insumos con variación ≥ 20 % (cantidad, precio y costo antes → ahora, y causa principal: consumo, precio, ambos, insumo nuevo o que dejó de usarse), más la lista de cambios de precio del mes.
- El umbral se cambia en `app/sheets-sync.js` (`VAR_PCT`). Antes de esta versión no había histórico de precios: los meses anteriores se valoran con el precio más cercano conocido.

## v9.0 — Modo fácil (para todo el personal)

Al abrir la app aparece una pantalla sencilla, con letra y botones grandes, pensada para cualquier persona:

1. **✏️ Anotar lo que se gastó hoy** — se elige la UCI una vez (botón de color), luego Hoy / Ayer y la lista de insumos con botones **−** y **+** (los que más usa esa UCI van primero, hay buscador). Antes de guardar muestra «¿Está bien?» y avisa si una cantidad es mucho más de lo normal.
2. **📦 Contar la bodega** — se escribe cuántos hay de cada insumo (lo no contado se deja vacío). Al guardar muestra **«Hay que pedir»** con las cantidades (cantidad sugerida − lo que hay). Queda como cierre de la semana.
3. **🤝 Prestar o pedir prestado** — dos botones (le prestamos / nos prestaron), 4 preguntas (qué, cuántos, qué área, quién) y la lista de pendientes con el botón «Ya lo devolvieron / Ya lo pagamos».
4. **💰 ¿Cuánto se gastó este mes?** — el total en plata, si es más o menos que el mes pasado y por qué (más cantidad o subieron precios), por UCI y lo que más subió.

Todo lo demás (3D, hojas del archivo, informes, Excel, unidades…) está en **⚙ Herramientas del coordinador**. Desde ahí, el botón verde **🏠 Modo fácil** vuelve a la pantalla sencilla. La app recuerda el último modo usado en cada equipo. Lo anotado en el modo fácil es exactamente lo mismo que en las pestañas completas (planilla, cierre, préstamos y costo).

## v9.2 — Modo fácil: la bodega envía a la UCI y la UCI ve su consolidado

- La primera vez el Modo fácil pregunta **¿Dónde trabajas?**: *Trabajo en la BODEGA* o *Trabajo en una UCI* (se cambia con «🔄 Cambiar» en el inicio).
  - **Bodega**: 🚚 Enviar a una UCI · 📦 Contar la bodega · 🤝 Préstamos · 💰 Gasto del mes.
  - **UCI**: ✏️ Anotar lo que se gastó · 📋 Mi UCI · 💰 Gasto del mes.
- **🚚 Enviar a una UCI**: se elige la UCI, se marcan cantidades con − y + (se ve cuánto hay en bodega) y antes de guardar se ve el **valor del envío en plata**. Sale de la bodega y entra a la UCI (movimiento «despacho»).
- **Desde el primer envío a una UCI, lo que esa UCI gasta se descuenta de lo que recibió** (no de la bodega). Lo anterior a esa fecha sigue como antes (descontado de la bodega). Al anotar, la app avisa si la UCI anota más de lo que tiene o algo que la bodega no le envió.
- **📋 Mi UCI**: recibido, gastado y lo que queda del mes en plata, insumo por insumo (recibió · gastó · quedan = valor) y los envíos de la bodega del mes.

## v9.3 — Datos compartidos, pacientes por cama y descuento diario automático

- **Todos los equipos ven los mismos datos**: la app guarda en el servidor (`app/api.php` → `data/estado.json`, fuera de la carpeta pública y fuera de GitHub). Cada equipo pide **la clave del personal una sola vez**. Sigue funcionando sin internet y se pone al día al volver la conexión (mezcla por registro, sin perder lo de nadie). Respaldo diario en `data/respaldos/`.
  - La clave está en `data/config.json` → `{"clave":"..."}` en el servidor. Para cambiarla se edita ese archivo; cada equipo la volverá a pedir.
  - Abierta como archivo (sin servidor) la app sigue guardando solo en ese equipo, como antes.
- **📥 Llegó el pedido central** (bodega): trae el último pedido hecho con las cantidades pedidas; se ajusta con − y + lo que de verdad llegó y **se suma a la bodega principal**.
- **🚚 Enviar a una UCI**: resta de la bodega y suma a la UCI (igual que v9.2).
- **🛏 Mis pacientes** (UCI): cama por cama se toca la condición: *Vacía · Estable · TOT · TQT · Vasoactivo · Piso*. Se ve cuánto gasta cada paciente al día.
- **Descuento automático cada día**: por cada cama ocupada, la app resta de la UCI los insumos diarios de su condición (los de eventos —curaciones, catéteres— se siguen anotando a mano). Si nadie abrió la app, se pone al día hasta 14 días. No se duplica aunque lo corran varios equipos. En **📋 Mi UCI** aparece «Hoy se descontaron solos…».
- Ojo: si además se importa el consumo de esas mismas camas desde Google Sheets o se registra «Consumo por cama» en el modo avanzado, se contaría dos veces.

## v9.4 — Reinicio general
- El servidor puede llevar todos los equipos a 0 (marca `epoch` en el estado): cada equipo, al ver una marca nueva, borra sus movimientos, conteos, camas, préstamos, cierres y pedidos, y conserva insumos, precios y plantillas. Lo anterior queda en ese equipo en `uci_antes_de_reinicio` y en el servidor en `data/respaldos/antes-del-reinicio-*.json`.

## v9.5 — Recorrido 3D con camas reales
- Las camas del 3D muestran la **condición real** marcada en cada UCI (aquí o en 🛏 Mis pacientes): Intubado (TOT), Traqueostomía, Vasoactivo, Estable, Para piso o **Vacía** (sin paciente ni equipos). Cambiarla en el 3D es lo mismo que en el Modo fácil: se comparte y se descuenta sola cada día.
- Un color fuerte por condición en la cama, la etiqueta, la lista y el Modo fácil: rojo TOT · naranja TQT · morado Vasoactivo · verde Estable · azul Piso · gris Vacía.
- Arriba, cifras reales de la UCI: camas ocupadas hoy, gasto de insumos hoy, gastado este mes y lo que le queda en insumos.
- Etiquetas grandes sin abreviaturas («Cama 2 · Traqueostomía»).
- **☰ Ver como lista**: cuadros de colores sin 3D, más liviano. En celulares abre así por defecto.
- Con datos compartidos ya no se pide la copia semanal (el servidor guarda un respaldo diario) y el aviso dice «Datos compartidos».

## v9.6 — Módulo Torre de gestión (torre-predictiva)
- Nueva pestaña **🏢 Torre de gestión** (en celular: ☰ Más → Torre de gestión). Trae el simulador del repositorio `camilogomezc123/torre-predictiva`: trayectoria individual, hospital 3D por pisos, bandeja de ronda, traslados, estancia y riesgos, predicción y costo, presupuesto, economía en salud (QALY/DALY) y fuentes.
- Va en `app/torre/` (copia de `index.html` y `src/`) y se abre en un marco aparte la primera vez que se entra, para que su código no se mezcle con el del inventario. También hay «Abrir en pantalla completa».
- Usa solo casos de demostración con códigos (sin nombres) y guarda en la pestaña (sessionStorage); no lee ni cambia los datos del inventario.
- En el archivo único `_Abrir.html` el módulo va adentro (base64) y funciona sin internet.
- Para actualizarlo: copiar de nuevo `index.html` y `src/*.js|css` del repositorio torre-predictiva a `app/torre/`, subir `CACHE` en `app/sw.js` y correr `node build_bundle.js`.

## v9.7 — Torre de gestión: nueva interfaz
- Un solo encabezado verde-azul con **6 grupos** en lugar de 13 pestañas: 🗓️ Hoy · 🧑‍⚕️ Pacientes · 💰 Costos y presupuesto · ❤️ Resultados en salud · 🧭 Cómo se conecta · 📚 Fuentes. Cada grupo muestra debajo sus partes con nombres en español (p. ej. «Seguimiento después de la UCI» en vez de «CDO Recovery Intelligence»).
- **Hoy** abre con el **panel del turno**: camas ocupadas por servicio con barra de color (verde/naranja/rojo), pendientes abiertos por tipo y traslados en espera con las horas. Debajo siguen la bandeja de ronda y el hospital 3D.
- Estilo claro con la letra y los colores de la app; tarjetas, botones y formularios más grandes y parejos.
- Todo va en `app/torre/src/cdo-shell.js` y `cdo-shell.css` (capa aparte). El simulador original solo cambió en una línea: `CdoRoundQueue.getState()` para leer la bandeja. Sus 7 pruebas siguen pasando.
- Al actualizar desde el repositorio torre-predictiva: conservar `cdo-shell.*`, sus dos líneas en `torre/index.html` y la línea `getState` en `round-queue.js`.

## v9.8 — Todo en uno: panel del coordinador y dos claves
- **Modo fácil = auxiliares.** El botón «🔒 Coordinador» ahora pide la clave del coordinador; con la clave del hospital no entra.
- **Dos claves en el servidor** (`data/config.json`, fuera de GitHub): `clave` (personal) y `claveCoordinador`. Sin `claveCoordinador`, la clave del personal sirve para todo, como antes.
  - Con la clave del personal se puede anotar gasto, contar, pedir, enviar, prestar y marcar camas. Los **insumos y precios, las plantillas, los ajustes, la revisión mensual y el reinicio** solo los cambia el coordinador: si otro equipo lo intenta, el servidor guarda lo demás y deja eso como estaba.
  - «🔒 Salir del coordinador» devuelve el equipo a la clave del personal y al Modo fácil.
- **Menú por tareas** (barra izquierda; en celular, barra abajo con hojas): 🏠 Hoy · 🛏 Pacientes y UCIs · 📦 Bodega e insumos · 💰 Costos y presupuesto · ⚙️ Ajustes y datos. Junta en un solo lugar las secciones de Inventario, el 3D, los precios y la Torre de gestión (marcada como «simulador»). Tiene buscador de opciones y recuerda la última parte abierta.
- **Hoy · Resumen del día** (datos reales): camas ocupadas, gasto de hoy, gastado en el mes, pedidos por despachar, préstamos sin devolver, qué UCI ya anotó el gasto de hoy y atajos.
- El título de arriba cambia según donde estés. Dentro de la app, la Torre ya no muestra su propio menú: la maneja el menú del coordinador.
- Archivos: `app/coord.js`, `app/coord.css`; cambios en `api.php`, `sync.js`, `facil.js` y `torre/src/cdo-shell.*`.

## v10.0 (rama de trabajo) — CDO Intelligence: «Decidir hoy»
- Nueva carpeta `app/cdo/`: vista única de coordinación con sesión por persona, roles (lector, coordinador, admin), auditoría y base de datos propia (MySQL en producción, SQLite en pruebas). Detalles en `app/cdo/README.md`.
- **Decidir hoy** es la primera pantalla: tarjetas con qué cambió, impacto, recomendación, responsable (solo si está confirmado), fecha límite y fuente con fecha de corte. Debajo: Delegado, Por verificar y Cerrado. Reutiliza la bandeja de decisiones (aprobar, delegar, posponer, rechazar, verificar).
- Cuatro dominios: Camas y flujo · Finanzas e inventario · Turnos · Calidad y docencia. Sin dato no es cero; el margen solo con periodos conciliados; cobertura programada / registrada / validada con los vacíos del fin de semana resaltados.
- DOT propone y nunca decide. Si la fuente deja de mostrar un pendiente, pasa a «Por verificar» (nunca a cerrado).
- Datos sintéticos solo en una base aparte (`data/cdo-sintetico.sqlite`) y con aviso morado en pantalla; la base real se niega a abrir si encuentra uno.
- En el menú del coordinador: Hoy → «CDO Intelligence · Decidir hoy» (no aparece en el archivo único sin servidor). Sube `CACHE` a v9.9.
- Pruebas: `php tests/cdo/run_tests.php` (69 pruebas funcionales, de seguridad y de la app existente).
