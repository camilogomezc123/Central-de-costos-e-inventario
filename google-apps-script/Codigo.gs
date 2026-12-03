/**
 * UCI Occidente 3D · Puente de SOLO LECTURA: Google Sheets → aplicación
 *
 * Qué hace: entrega a la app, en formato JSON, el contenido de las hojas del archivo
 * «LISTADO DE INVENTARIO» (INVENTARIO, CONSUMO y una hoja por UCI) para que la app
 * calcule el costo mensual con los precios que tiene cargados. No modifica la hoja.
 *
 * Instalación (una sola vez, la hace el dueño de la hoja):
 *  1. Abre la hoja de Google → Extensiones → Apps Script.
 *  2. Borra lo que haya, pega este archivo y cambia CLAVE por una clave larga y difícil.
 *  3. Guardar → Implementar → Nueva implementación → tipo «Aplicación web».
 *       - Ejecutar como: Yo
 *       - Quién tiene acceso: Cualquier persona
 *     Autoriza el acceso cuando Google lo pida (solo lectura de esta hoja).
 *  4. Copia la URL que termina en /exec y pégala en la app:
 *       Inventario → 💰 Costo mensual → Conectar Google Sheets (URL + la misma CLAVE).
 *
 * Seguridad:
 *  - Sin la CLAVE el puente no entrega datos.
 *  - La hoja PRESTAMOS NO se envía porque contiene nombres de personas.
 *  - Para cortar el acceso: Implementar → Gestionar implementaciones → Archivar.
 *  - Si cambias la CLAVE, cámbiala también en cada equipo que use la app.
 */
const CLAVE = 'cambia-esta-clave';
const HOJAS_EXCLUIDAS = ['PRESTAMOS', 'PRÉSTAMOS'];

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (!CLAVE || CLAVE === 'cambia-esta-clave') return json_({ ok: false, error: 'Falta configurar la CLAVE en el script.' });
  if (String(p.clave || '') !== CLAVE) return json_({ ok: false, error: 'Clave incorrecta.' });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheets = ss.getSheets()
    .filter(s => HOJAS_EXCLUIDAS.indexOf(s.getName().trim().toUpperCase()) < 0 && !s.isSheetHidden())
    .map(s => {
      const range = s.getDataRange();
      const values = range.getValues();
      const shown = range.getDisplayValues();
      // números como números; fechas y textos tal como se ven en la hoja
      const rows = values.map((r, i) => r.map((v, j) => (v instanceof Date ? shown[i][j] : v)));
      return { name: s.getName(), rows: rows };
    });
  return json_({ ok: true, title: ss.getName(), served: new Date().toISOString(), timezone: ss.getSpreadsheetTimeZone(), sheets: sheets });
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
