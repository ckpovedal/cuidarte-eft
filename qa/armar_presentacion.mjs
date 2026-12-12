// Arma la presentación de la EFT como PowerPoint editable:
// docs/entrega/Presentacion_EFT_Cuidarte.pptx
// Mismo contenido, colores y notas del orador que la versión en Claude.
// Uso: node qa/armar_presentacion.mjs
import pptxgen from "pptxgenjs";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SALIDA = path.join(RAIZ, "docs", "entrega", "Presentacion_EFT_Cuidarte.pptx");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "pres-eft-"));

// ---------- Fondos degradados (PNG generado sin dependencias) ----------
function png(ancho, alto, pixel) {
  const filas = Buffer.alloc((ancho * 3 + 1) * alto);
  for (let y = 0; y < alto; y++) {
    const o = y * (ancho * 3 + 1);
    filas[o] = 0;
    for (let x = 0; x < ancho; x++) {
      const [r, g, b] = pixel(x / (ancho - 1), y / (alto - 1));
      filas[o + 1 + x * 3] = r;
      filas[o + 2 + x * 3] = g;
      filas[o + 3 + x * 3] = b;
    }
  }
  const trozo = (tipo, datos) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(datos.length);
    const td = Buffer.concat([Buffer.from(tipo), datos]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(ancho, 0);
  ihdr.writeUInt32BE(alto, 4);
  ihdr[8] = 8; // bits
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    trozo("IHDR", ihdr),
    trozo("IDAT", zlib.deflateSync(filas)),
    trozo("IEND", Buffer.alloc(0)),
  ]);
}
const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
// Degradado diagonal con 2 o 3 paradas.
function fondo(nombre, colores) {
  const cs = colores.map(hex);
  const buf = png(1280, 720, (u, v) => {
    const t = Math.min(1, Math.max(0, u * 0.64 + v * 0.36));
    const tramos = cs.length - 1;
    const k = Math.min(tramos - 1, Math.floor(t * tramos));
    const f = t * tramos - k;
    return cs[k].map((c, i) => Math.round(c + (cs[k + 1][i] - c) * f));
  });
  const p = path.join(TMP, nombre + ".png");
  fs.writeFileSync(p, buf);
  return p;
}

// ---------- Temas (los mismos de la versión en Claude) ----------
const T = {
  cover: { bg: ["14213D", "173B4F", "1F6F6F"], h: "F7F5EF", b: "D5E1EA", a: "8FD6CC", card: "1D3050", line: "2E4A6E", muted: "AFC2D3", oscuro: true },
  cream: { bg: ["F7F5EF", "EEE9DC"], h: "14213D", b: "4A5568", a: "1F6F6F", card: "FFFDF8", line: "DDD6C4", muted: "5F6B7A" },
  mist: { bg: ["E6F1EF", "F7F5EF"], h: "14213D", b: "44515F", a: "1F6F6F", card: "FBFDFC", line: "C9DEDA", muted: "5A6875" },
  sand: { bg: ["FBF3E6", "F2E1C4"], h: "2A1E17", b: "554539", a: "A6402A", card: "FFF9F0", line: "E6CFAA", muted: "6B5A4C" },
  navy: { bg: ["14213D", "23345C"], h: "F7F5EF", b: "CBD7E6", a: "8FD6CC", card: "1F2F52", line: "34497A", muted: "A9B9CF", oscuro: true },
  lavender: { bg: ["ECEEF8", "F7F5EF"], h: "14213D", b: "444B63", a: "3B4A8C", card: "FCFCFF", line: "CDD2EA", muted: "5A6078" },
  indigo: { bg: ["1E2650", "3B4A8C"], h: "F7F5EF", b: "D3D8F0", a: "F2C879", card: "283266", line: "4A5AA0", muted: "B5BCDF", oscuro: true },
  teal: { bg: ["0E3F42", "1A6B6B"], h: "F7F5EF", b: "CFE7E4", a: "F2C879", card: "135052", line: "2C7E7C", muted: "A9D2CD", oscuro: true },
};
for (const [k, t] of Object.entries(T)) t.img = fondo(k, t.bg);

// ---------- Presentación ----------
const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13,333 × 7,5 in
pres.title = "Cuidarte+ v2.0 · Presentación EFT";
pres.author = "Carla Poveda L. y Carlos Guerrero U.";
pres.subject = "EFT ISY1102 · Caso B";
pres.theme = { headFontFace: "Segoe UI Semibold", bodyFontFace: "Segoe UI" };

const X0 = 0.75;
const W = 11.83;
const CAB = "Segoe UI Semibold";
const CUE = "Segoe UI";

// Diseños: claro y oscuro, con marcador de antetítulo, título y número de lámina.
for (const [nombre, oscuro] of [["CLARO", false], ["OSCURO", true]]) {
  pres.defineSlideMaster({
    title: nombre,
    margin: [0.5, 0.75, 0.5, 0.75],
    slideNumber: { x: 12.0, y: 6.85, w: 0.58, h: 0.3, fontFace: CUE, fontSize: 11, color: oscuro ? "A9B9CF" : "5F6B7A", align: "right" },
    objects: [
      { placeholder: { options: { name: "antetitulo", type: "body", x: X0, y: 0.55, w: 9.0, h: 0.35, fontFace: CUE, fontSize: 12, bold: true, charSpacing: 3, margin: 0, valign: "bottom" }, text: "" } },
      { placeholder: { options: { name: "titulo", type: "title", x: X0, y: 0.92, w: W, h: 0.85, fontFace: CAB, fontSize: 32, color: oscuro ? "F7F5EF" : "14213D", margin: 0, valign: "top", align: "left" }, text: "" } },
    ],
  });
}
pres.defineSlideMaster({ title: "PORTADA", margin: [0.5, 0.75, 0.5, 0.75], objects: [] });

// ---------- Ayudas ----------
function lamina(tema, { diseno, seccion, antetitulo, titulo, expone, pie }) {
  const t = T[tema];
  const s = pres.addSlide({ masterName: diseno ?? (t.oscuro ? "OSCURO" : "CLARO"), sectionTitle: seccion });
  s.background = { path: t.img };
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.14, h: 7.5, fill: { color: t.a }, line: { color: t.a, width: 0 }, objectName: "Barra" });
  if (antetitulo) s.addText(antetitulo.toUpperCase(), { placeholder: "antetitulo", color: t.a });
  if (titulo) s.addText(titulo, { placeholder: "titulo", align: "left" });
  if (expone)
    s.addText(`Expone: ${expone}`, { x: 9.33, y: 0.3, w: 3.25, h: 0.35, fontFace: CUE, fontSize: 12, bold: true, color: t.a, align: "right", margin: 0, isTextBox: true, objectName: "Expone" });
  if (pie) s.addText(pie, { x: X0, y: 6.85, w: 11.0, h: 0.3, fontFace: CUE, fontSize: 11, color: t.muted, margin: 0, isTextBox: true, objectName: "Pie" });
  return { s, t };
}
function tarjeta(s, t, x, y, w, h, opc = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x, y, w, h, rectRadius: 0.12,
    fill: { color: opc.fill ?? t.card },
    line: { color: opc.line ?? t.line, width: opc.lineW ?? 1 },
    objectName: opc.nombre ?? "Tarjeta",
  });
}
const txt = (s, texto, o) => s.addText(texto, { fontFace: CUE, margin: 0, isTextBox: true, valign: "top", ...o });
const r = (text, options = {}) => ({ text, options });


// ---------- 1. Portada ----------
{
  const t = T.cover;
  pres.addSection({ title: "Carla" });
  const s = pres.addSlide({ masterName: "PORTADA", sectionTitle: "Carla" });
  s.background = { path: t.img };
  s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 0.14, h: 7.5, fill: { color: t.a }, line: { color: t.a, width: 0 }, objectName: "Barra" });
  txt(s, "EVALUACIÓN FINAL TRANSVERSAL · ISY1102 · CASO B", { x: X0, y: 0.9, w: 10, h: 0.35, fontSize: 12, bold: true, charSpacing: 3, color: t.a });
  txt(s, "Control de calidad, seguridad y cumplimiento normativo de Cuidarte+", { x: X0, y: 1.4, w: W, h: 2.2, fontFace: CAB, fontSize: 44, color: t.h });
  txt(s, "Iteración de pruebas sobre la versión 2.0", { x: X0, y: 3.25, w: 10, h: 0.5, fontSize: 18, color: t.b });
  txt(s, "Carla Poveda L. · Carlos Guerrero U.", { x: X0, y: 5.45, w: 8.5, h: 0.45, fontFace: CAB, fontSize: 18, color: t.h });
  txt(s, "Ingeniería en Informática · Sección 003V · Docente: Mauricio Velasquez Silva", { x: X0, y: 5.95, w: 8.8, h: 0.35, fontSize: 13, color: t.b });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.95, y: 5.65, w: 2.63, h: 0.5, rectRadius: 0.25, fill: { color: t.a }, line: { color: t.a, width: 0 }, objectName: "Fecha" });
  txt(s, "14 de diciembre de 2026", { x: 9.95, y: 5.65, w: 2.63, h: 0.5, fontSize: 13, bold: true, color: "14213D", align: "center", valign: "middle" });
  s.addNotes(`Expone: Carla (≈15 s).
"Somos Carla Poveda y Carlos Guerrero. Presentamos la nueva iteración de control de calidad, seguridad y cumplimiento normativo sobre Cuidarte+ 2.0."`);
}

// ---------- 2. Introducción ----------
{
  const { s, t } = lamina("cream", { seccion: "Carla", antetitulo: "1 · Introducción", titulo: "Una versión nueva que trata datos de salud", expone: "Carla", pie: "Cuidarte+ v2.0 · React, API Express y PostgreSQL 15 en Docker Compose" });
  const items = [
    ["Nuevas funciones", "Autorregistro, gestión de usuarios por el administrador y varios archivos por examen (ERS v2.0)."],
    ["Correcciones declaradas", "CreaLab informa que corrigió vulnerabilidades del ciclo anterior: se comprueba con pruebas de regresión."],
    ["Control de acceso por roles", "Administrador, médico y paciente: cada uno debe ver solo lo que le corresponde."],
  ];
  items.forEach(([h, p], i) => {
    const y = 2.0 + i * 1.55;
    tarjeta(s, t, X0, y, 6.6, 1.38);
    txt(s, h, { x: X0 + 0.3, y: y + 0.2, w: 6.0, h: 0.4, fontFace: CAB, fontSize: 16, color: t.h });
    txt(s, p, { x: X0 + 0.3, y: y + 0.62, w: 6.0, h: 0.66, fontSize: 14, color: t.b });
  });
  tarjeta(s, t, 7.6, 2.0, 4.98, 4.48, { fill: "14213D", line: "14213D" });
  txt(s, "POR QUÉ IMPORTA LA CALIDAD", { x: 7.9, y: 2.3, w: 4.4, h: 0.35, fontSize: 12, bold: true, charSpacing: 3, color: "8FD6CC" });
  txt(s, "Un fallo aquí no es una molestia: expone datos de salud, que la Ley 19.628 califica como sensibles.", { x: 7.9, y: 2.75, w: 4.4, h: 1.5, fontSize: 18, color: "F7F5EF" });
  txt(s, "El ciclo responde tres preguntas:", { x: 7.9, y: 4.5, w: 4.4, h: 0.35, fontSize: 13, color: "CBD7E6" });
  txt(s, [
    r("¿Cumple el ERS 2.0?", { bullet: { type: "number" }, breakLine: true }),
    r("¿Se corrigieron los incidentes anteriores?", { bullet: { type: "number" }, breakLine: true }),
    r("¿Respeta la ley vigente y la Ley 21.719 (15-10-2027)?", { bullet: { type: "number" } }),
  ], { x: 7.9, y: 4.9, w: 4.4, h: 1.45, fontSize: 14, color: "F7F5EF", paraSpaceAfter: 4 });
  s.addNotes(`Expone: Carla (≈35 s). Indicador IE2: rol de la calidad.
Cuidarte+ 2.0 trae funciones nuevas, correcciones que CreaLab declara haber hecho y un control de acceso por roles más estricto.
La calidad no es solo que el sistema funcione: como trata datos de salud, un defecto de seguridad o de cumplimiento afecta a los pacientes y a CreaLab. Por eso el ciclo responde tres preguntas: si cumple el ERS, si se corrigió lo anterior y si respeta la ley.`);
}

// ---------- 3. Estrategia ----------
{
  const { s, t } = lamina("mist", { seccion: "Carla", antetitulo: "2 · Reajustes de la estrategia y el enfoque", titulo: "Estrategia mixta basada en riesgo", expone: "Carla", pie: "Fuera de alcance: prueba con adultos mayores (CP-08), cubierta en parte por Lighthouse" });
  const cab = (x) => ({ text: x, options: { bold: true, color: t.h, fill: { color: t.line } } });
  const filas = [
    [cab("#"), cab("Riesgo priorizado"), cab("Respaldo")],
    ["1", { text: "Acceso indebido a datos de salud", options: { bold: true } }, "Ley 20.584 y 19.628; OWASP A01"],
    ["2", "Credenciales y sesión", "NFR-SEG-2 y 9; OWASP A07"],
    ["3", "Integridad y trazabilidad", "Ley 20.584 (ficha íntegra); RF-5.1"],
    ["4", "Configuración y entradas", "NFR-SEG-5; OWASP A02 y A05"],
    ["5", "Rendimiento, usabilidad y compatibilidad", "NFR-PERF, USAB, COMPAT; ISO/IEC 25010"],
  ];
  s.addTable(filas, { x: X0, y: 2.0, w: 6.9, colW: [0.5, 3.0, 3.4], fontFace: CUE, fontSize: 13, color: t.b, border: { type: "solid", pt: 0.75, color: t.line }, fill: { color: t.card }, rowH: 0.5, valign: "middle", margin: [0.04, 0.1, 0.04, 0.1], objectName: "Prioridades" });
  txt(s, "Lo repetible (API, carga, escaneos) se automatiza; lo que requiere juicio (recorridos y revisión de resultados) es manual.", { x: X0, y: 5.55, w: 6.9, h: 0.75, fontSize: 13, color: t.muted });
  const x2 = 7.95, w2 = 4.63;
  tarjeta(s, t, x2, 2.0, w2, 1.6);
  txt(s, "23 → 40 casos", { x: x2 + 0.3, y: 2.2, w: w2 - 0.6, h: 0.75, fontFace: CAB, fontSize: 36, color: t.a });
  txt(s, "18 reutilizados · 7 de regresión · 15 nuevos", { x: x2 + 0.3, y: 3.0, w: w2 - 0.6, h: 0.4, fontSize: 13, color: t.b });
  tarjeta(s, t, x2, 3.8, w2, 1.2);
  txt(s, [r("Pruebas unitarias → SAST y SCA. ", { bold: true, color: t.a }), r("El código es ajeno: se audita con Semgrep y npm audit.")], { x: x2 + 0.3, y: 3.98, w: w2 - 0.6, h: 0.9, fontSize: 14, color: t.b });
  tarjeta(s, t, x2, 5.2, w2, 1.2);
  txt(s, [r("El despliegue es parte del producto. ", { bold: true, color: t.a }), r("Puertos, secretos y TLS se prueban tal como se entregan.")], { x: x2 + 0.3, y: 5.38, w: w2 - 0.6, h: 0.9, fontSize: 14, color: t.b });
  s.addNotes(`Expone: Carla (≈45 s). Indicador IE4: estrategia, con seguridad y normativa justificadas.
Mantuvimos una estrategia mixta basada en riesgo: el orden de las pruebas responde al daño sobre datos de salud. La prioridad 1 es el acceso indebido a la ficha clínica, que prohíben las leyes 20.584 y 19.628.
Ajustes: pasamos de 23 a 40 casos. Como el código es nuevo y ajeno, las pruebas unitarias se reemplazaron por análisis estático y de dependencias, y la configuración del despliegue se prueba como parte del producto. La prueba con adultos mayores quedó fuera de alcance porque requiere participantes reales.`);
}

// ---------- 4. Tipos de prueba ----------
{
  const { s, t } = lamina("cream", { seccion: "Carla", antetitulo: "3 · Reajustes de las pruebas", titulo: "Cada tipo de prueba nace de un requerimiento o una ley", expone: "Carla", pie: "40 casos: 25 de seguridad, 8 funcionales y 7 no funcionales" });
  const tipos = [
    ["Funcional", "RF-1 a RF-5 del ERS (8 casos).", "el médico pierde la nota clínica al eliminar un examen."],
    ["Seguridad: acceso", "NFR-SEG, OWASP A01, Ley 20.584.", "un paciente vería la ficha clínica de otro."],
    ["Seguridad: configuración", "bcrypt y TLS del ERS, Ley 19.628.", "una filtración entrega las contraseñas legibles."],
    ["No funcional", "NFR-PERF, USAB y COMPAT; Ley 20.422.", "el adulto mayor espera más de 5 s en su celular."],
    ["Normativo", "leyes 19.628, 21.719, 20.584 y 21.663.", "sanciones y deber de reportar brechas."],
    ["Regresión", "CreaLab declara haber corregido.", "volver a perder controles que ya existían."],
  ];
  const cw = 3.78, ch = 2.1, gap = 0.245;
  tipos.forEach(([h, o, im], i) => {
    const x = X0 + (i % 3) * (cw + gap), y = 2.0 + Math.floor(i / 3) * (ch + 0.25);
    tarjeta(s, t, x, y, cw, ch);
    txt(s, h, { x: x + 0.28, y: y + 0.2, w: cw - 0.56, h: 0.4, fontFace: CAB, fontSize: 16, color: t.h });
    txt(s, [r("Origen: ", { bold: true, color: t.a }), r(o)], { x: x + 0.28, y: y + 0.66, w: cw - 0.56, h: 0.6, fontSize: 14, color: t.b });
    txt(s, [r("Impacto: ", { bold: true, color: t.a }), r(im)], { x: x + 0.28, y: y + 1.3, w: cw - 0.56, h: 0.65, fontSize: 13, color: t.muted });
  });
  s.addNotes(`Expone: Carla (≈40 s). Indicador IE6: tipos de prueba, origen e impacto.
Cada tipo de prueba nace de un requerimiento o de una ley. Las funcionales verifican los flujos del ERS; por ejemplo, eliminar un examen lo borra físicamente. Las de seguridad atacan el control de acceso y revisan contraseñas, TLS y cifrado. Las no funcionales miden los umbrales del ERS, clave para los adultos mayores. La normativa contrasta las leyes con los resultados, y la regresión comprueba lo que CreaLab dice haber corregido.`);
}

// ---------- 5. Trazabilidad ----------
{
  const { s, t } = lamina("sand", { seccion: "Carla", antetitulo: "3 · Ejecución de las pruebas", titulo: "Del requerimiento al incidente, sin saltos", expone: "Carla", pie: "Registro único: evidencias/registro_consolidado.csv (anexo B del informe)" });
  const pasos = [["Requerimiento", "ERS 2.0 o ley"], ["Caso", "40 diseñados"], ["Ejecución", "CSV + evidencia"], ["Incidente", "severidad y norma"]];
  const pw = 2.55, ag = 0.543;
  pasos.forEach(([h, p], i) => {
    const x = X0 + i * (pw + ag);
    tarjeta(s, t, x, 2.0, pw, 0.85);
    txt(s, h, { x: x + 0.22, y: 2.08, w: pw - 0.44, h: 0.38, fontFace: CAB, fontSize: 16, color: t.h });
    txt(s, p, { x: x + 0.22, y: 2.46, w: pw - 0.44, h: 0.32, fontSize: 13, color: t.b });
    if (i < 3) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + pw + 0.1, y: 2.3, w: ag - 0.2, h: 0.26, fill: { color: t.a }, line: { color: t.a, width: 0 }, objectName: "Flecha" });
  });
  const cab = (x) => ({ text: x, options: { bold: true, color: t.h, fill: { color: t.line } } });
  s.addTable([
    [cab("Requerimiento"), cab("Caso"), cab("Herramienta"), cab("Ejecución"), cab("Resultado")],
    ["RF-4.2", "SEG-11 descarga ajena", "Script de API", "EJ-CP-020", "Aprobado: 403, sin datos"],
    ["NFR-SEG-2 (bcrypt)", "SEG-15 contraseñas", "Consulta a la BD", "EJ-CP-024", { text: [r("Fallido → "), r("INC-01, crítico", { bold: true })] }],
    ["NFR-PERF-1", "CP-07 carga", "k6", "EJ-CG-006", "Fallido → INC-27, medio"],
  ], { x: X0, y: 3.15, w: W, colW: [2.35, 2.45, 2.0, 1.75, 3.28], fontFace: CUE, fontSize: 13, color: t.b, border: { type: "solid", pt: 0.75, color: t.line }, fill: { color: t.card }, rowH: 0.42, valign: "middle", margin: [0.04, 0.1, 0.04, 0.1], objectName: "Ejemplos" });
  const stats = [["39 / 40", "casos ejecutados (97,5 %)", t.h], ["49", "ejecuciones con evidencia", t.h], ["15", "aprobados", t.h], ["24", "fallidos, cada uno con su incidente", t.a]];
  stats.forEach(([n, c, col], i) => {
    const x = X0 + i * 2.96;
    txt(s, n, { x, y: 5.2, w: 2.8, h: 0.75, fontFace: CAB, fontSize: 40, color: col });
    txt(s, c, { x, y: 5.95, w: 2.8, h: 0.6, fontSize: 13, color: t.b });
  });
  s.addNotes(`Expone: Carla (≈45 s). Indicador IE8: ejecución con secuencia y trazabilidad (el de mayor peso).
Ejecutamos del 1 al 4 de diciembre, en orden de prioridad. Cada ejecución une cuatro piezas: requerimiento, caso, evidencia e incidente. Por ejemplo, SEG-15 prueba que las contraseñas usen bcrypt, como exige NFR-SEG-2; están en texto plano, y eso es el incidente crítico INC-01.
Resultado: 39 de 40 casos ejecutados, 49 ejecuciones con evidencia, 15 aprobados y 24 fallidos.`);
}

// ---------- 6. Incidentes ----------
{
  const { s, t } = lamina("navy", { seccion: "Carla", antetitulo: "4 · Incidentes funcionales y de seguridad", titulo: "39 incidentes: 2 críticos, 11 altos, 20 medios y 6 bajos", expone: "Carla", pie: "Detalle por incidente: apartados 6 y 7 del informe" });
  const sev = [["Crítico", 2, "E8836A"], ["Alto", 11, "F2C879"], ["Medio", 20, "8FD6CC"], ["Bajo", 6, "A9B9CF"]];
  sev.forEach(([n, v, col], i) => {
    const y = 2.15 + i * 0.6;
    txt(s, n, { x: X0, y, w: 1.1, h: 0.4, fontSize: 14, bold: true, color: "F7F5EF", valign: "middle" });
    const bw = (v / 20) * 3.3;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 1.95, y: y + 0.03, w: bw, h: 0.34, rectRadius: 0.05, fill: { color: col }, line: { color: col, width: 0 }, objectName: `Barra ${n}` });
    txt(s, String(v), { x: 1.95 + bw + 0.12, y, w: 0.6, h: 0.4, fontSize: 14, bold: true, color: "F7F5EF", valign: "middle" });
  });
  txt(s, "Todos abiertos. Severidad según el daño sobre datos de salud (apartado 2).", { x: X0, y: 4.65, w: 5.4, h: 0.6, fontSize: 13, color: t.muted });
  const x2 = 6.65, w2 = 5.93;
  tarjeta(s, t, x2, 2.0, w2, 1.85, { line: "E8836A", lineW: 1.5 });
  txt(s, "Los 2 críticos", { x: x2 + 0.3, y: 2.15, w: w2 - 0.6, h: 0.4, fontFace: CAB, fontSize: 16, color: t.h });
  txt(s, [
    r("INC-01 ", { bold: true, color: "F7F5EF" }), r("Contraseñas guardadas en texto plano.", { breakLine: true }),
    r("INC-02 ", { bold: true, color: "F7F5EF" }), r("Usuarios iniciales, incluido el administrador, con contraseña igual al nombre de usuario."),
  ], { x: x2 + 0.3, y: 2.6, w: w2 - 0.6, h: 1.15, fontSize: 14, color: t.b, paraSpaceAfter: 4 });
  tarjeta(s, t, x2, 4.05, w2, 1.3);
  txt(s, "Funcionales destacados", { x: x2 + 0.3, y: 4.18, w: w2 - 0.6, h: 0.4, fontFace: CAB, fontSize: 16, color: t.h });
  txt(s, "Eliminación física de exámenes (INC-05) · auditoría sin descargas ni intentos fallidos (INC-11) · la interfaz no controla el rol (INC-36).", { x: x2 + 0.3, y: 4.6, w: w2 - 0.6, h: 0.7, fontSize: 13, color: t.b });
  tarjeta(s, t, X0, 5.6, W, 0.95, { fill: "2B3F6B", line: "2B3F6B" });
  txt(s, [r("Regresión: ", { bold: true, color: t.a }), r("de 11 incidentes anteriores, solo 2 se corrigieron. Se perdieron el hash bcrypt, HTTPS y el cifrado que la versión anterior sí tenía.")], { x: X0 + 0.3, y: 5.6, w: W - 0.6, h: 0.95, fontSize: 14, color: "F7F5EF", valign: "middle" });
  s.addNotes(`Expone: Carla (≈45 s). Contenido 4 y cierre de la parte de Carla.
Las fallas originaron 39 incidentes. Los dos críticos son de credenciales: contraseñas en texto plano y un administrador cuya contraseña es su nombre de usuario. En lo funcional, los exámenes se borran físicamente y la auditoría no registra descargas.
Lo más importante: de 11 incidentes anteriores solo 2 se corrigieron, y se perdieron controles que antes existían. Paso a Carlos.`);
}

// ---------- 7. Herramientas ----------
pres.addSection({ title: "Carlos" });
{
  const { s, t } = lamina("lavender", { seccion: "Carlos", antetitulo: "4 · Cómo se detectaron: enfoques de seguridad", titulo: "Cuatro enfoques: cada uno ve lo que otro no ve", expone: "Carlos", pie: "La herramienta detecta; la persona valida antes de informar" });
  const h = [
    ["SAST · Semgrep", "Caja blanca: busca patrones inseguros en el código, sin ejecutarlo.", "el login compara la contraseña en texto plano (INC-15); un XSS resultó falso positivo."],
    ["SCA · npm audit", "Revisa las dependencias contra vulnerabilidades conocidas (CVE).", "backend con 1 crítica y 4 altas (INC-04); frontend con 6 altas (INC-14)."],
    ["DAST · OWASP ZAP", "Caja negra: ataca la aplicación en ejecución, en modo pasivo y activo autenticado.", "0 alertas altas, pero el backend se cayó 5 veces durante el escaneo (INC-12)."],
    ["Autorización · script de API", "Prueba cada rol contra cada ruta, de forma repetible (node:test).", "14 casos y 92 solicitudes en 1,4 s; ningún paciente vio datos de otro."],
  ];
  const cw = 5.79, ch = 2.1;
  h.forEach(([ti, p, hal], i) => {
    const x = X0 + (i % 2) * (cw + 0.25), y = 2.0 + Math.floor(i / 2) * (ch + 0.25);
    tarjeta(s, t, x, y, cw, ch);
    txt(s, ti, { x: x + 0.3, y: y + 0.2, w: cw - 0.6, h: 0.4, fontFace: CAB, fontSize: 16, color: t.h });
    txt(s, p, { x: x + 0.3, y: y + 0.64, w: cw - 0.6, h: 0.62, fontSize: 14, color: t.b });
    txt(s, [r("Hallazgo: ", { bold: true, color: t.a }), r(hal)], { x: x + 0.3, y: y + 1.3, w: cw - 0.6, h: 0.65, fontSize: 13, color: t.muted });
  });
  s.addNotes(`Expone: Carlos (≈45 s). Indicador IE10: enfoques y herramientas de seguridad.
Usamos cuatro enfoques porque cada uno ve algo distinto. Semgrep lee el código sin ejecutarlo y confirmó la comparación en texto plano; también dio un falso positivo que descartamos. npm audit encontró dependencias con vulnerabilidades críticas y altas. ZAP atacó la aplicación en ejecución: sin alertas altas, pero el backend se cayó 5 veces. Y el script de API hizo 92 solicitudes en 1,4 segundos. La herramienta detecta; la persona valida.`);
}

// ---------- 8. No funcionales ----------
{
  const { s, t } = lamina("sand", { seccion: "Carlos", antetitulo: "4 · Incidentes no funcionales", titulo: "Funciona, pero no cumple los umbrales del ERS", expone: "Carlos", pie: "Origen: NFR-PERF, NFR-USAB y NFR-COMPAT del ERS; Ley 20.422 (accesibilidad)" });
  const c = [
    ["Carga · k6", "200 usuarios simultáneos", "1.030 ms", "p95, frente a 300 ms del ERS. 0 % de errores (INC-27)."],
    ["Celular · Lighthouse", "Inicio del paciente, perfil móvil", "5,3 s", "en mostrar el contenido principal, frente a 2 s; rendimiento 66/100 (INC-28)."],
    ["Accesibilidad", "Público: adultos mayores", "< 12 px", "textos bajo el mínimo del ERS y botones con contraste insuficiente (INC-29, INC-33)."],
  ];
  const cw = 3.78;
  c.forEach(([h, sub, n, cap], i) => {
    const x = X0 + i * (cw + 0.245);
    tarjeta(s, t, x, 2.0, cw, 3.3);
    txt(s, h, { x: x + 0.28, y: 2.2, w: cw - 0.56, h: 0.4, fontFace: CAB, fontSize: 16, color: t.h });
    txt(s, sub, { x: x + 0.28, y: 2.62, w: cw - 0.56, h: 0.4, fontSize: 14, color: t.b });
    txt(s, n, { x: x + 0.28, y: 3.4, w: cw - 0.56, h: 0.8, fontFace: CAB, fontSize: 40, color: t.a });
    txt(s, cap, { x: x + 0.28, y: 4.25, w: cw - 0.56, h: 0.95, fontSize: 13, color: t.b });
  });
  tarjeta(s, t, X0, 5.55, W, 0.95, { fill: "2A1E17", line: "2A1E17" });
  txt(s, [r("Compatibilidad: cumple. ", { bold: true, color: "F2C879" }), r("45 de 45 combinaciones correctas en Chrome, Edge y Firefox. Una prueba solo funcional habría aprobado esta versión.")], { x: X0 + 0.3, y: 5.55, w: W - 0.6, h: 0.95, fontSize: 14, color: "FBF3E6", valign: "middle" });
  s.addNotes(`Expone: Carlos (≈35 s). Indicador IE6: impacto de las pruebas no funcionales.
Funcionar no es lo mismo que cumplir. Con 200 usuarios no hubo errores, pero el p95 triplicó el umbral de 300 ms. En el celular, la página del paciente tarda 5,3 segundos frente a 2, y hay textos pequeños y poco contraste. Para adultos mayores eso es una barrera. La compatibilidad sí cumple.`);
}

// ---------- 9. Normativos ----------
{
  const { s, t } = lamina("teal", { seccion: "Carlos", antetitulo: "4 · Incidentes normativos y legales", titulo: "De 14 exigencias legales, solo 2 se cumplen", expone: "Carlos", pie: "Ley 21.719 vigente desde el 15-10-2027 (Ley 21.855); hasta entonces rige la Ley 19.628" });
  [["2", "se cumplen", t.h], ["4", "se cumplen en parte", t.h], ["8", "no se cumplen", t.a]].forEach(([n, c, col], i) => {
    const x = X0 + i * 2.4;
    txt(s, n, { x, y: 1.95, w: 2.2, h: 0.8, fontFace: CAB, fontSize: 44, color: col });
    txt(s, c, { x, y: 2.75, w: 2.2, h: 0.35, fontSize: 13, color: t.b });
  });
  txt(s, "Lista de verificación SEG-25", { x: 9.0, y: 2.75, w: 3.58, h: 0.35, fontSize: 13, color: t.muted, align: "right" });
  const cab = (x) => ({ text: x, options: { bold: true, color: "F7F5EF", fill: { color: "135052" } } });
  const ley = (n, extra) => ({ text: [r(n, { bold: true, color: "F7F5EF" }), ...(extra ? [r(" " + extra)] : [])] });
  s.addTable([
    [cab("Ley"), cab("Exige"), cab("Brecha encontrada")],
    [ley("19.628", "(vigente)"), "Cuidado de datos sensibles", "Contraseñas legibles, sin TLS, datos de salud sin cifrar"],
    [ley("21.719", "(15-10-2027)"), "Seguridad según el riesgo; reportar brechas", "Las mismas brechas: deben cerrarse antes de esa fecha"],
    [ley("20.584"), "Ficha clínica íntegra", "Eliminación física de exámenes (INC-05)"],
    [ley("21.663"), "Reportar incidentes", "Auditoría incompleta: no se sabría qué datos se vieron (INC-11)"],
    [ley("20.422"), "Accesibilidad", "Contraste y tamaño de texto (INC-29, INC-33)"],
  ], { x: X0, y: 3.4, w: W, colW: [2.4, 3.9, 5.53], fontFace: CUE, fontSize: 13, color: t.b, border: { type: "solid", pt: 0.75, color: t.line }, fill: { color: "11494B" }, rowH: 0.48, valign: "middle", margin: [0.04, 0.1, 0.04, 0.1], objectName: "Leyes" });
  s.addNotes(`Expone: Carlos (≈35 s). Contenido 4: incidentes normativos y legales.
De 14 exigencias legales, solo 2 se cumplen. Las contraseñas legibles, la falta de TLS y los datos sin cifrar ya incumplen la Ley 19.628, y son la prioridad antes de que rija la Ley 21.719, en octubre de 2027. Además, el borrado físico choca con la ficha íntegra de la Ley 20.584.`);
}

// ---------- 10. Mejora ----------
{
  const { s, t } = lamina("lavender", { seccion: "Carlos", antetitulo: "5 · Propuestas de mejora", titulo: "Hoja de ruta en cuatro frentes, por severidad", expone: "Carlos", pie: "Efecto cruzado: con bcrypt el login será más lento; CP-01 se repite tras la corrección" });
  const f = [
    ["1 · Credenciales y sesión", "bcrypt, sin usuarios semilla, cierre de sesión y límite de intentos.", "INC-01, 02, 06, 07 y 08: incluye los 2 críticos"],
    ["2 · Protección de los datos", "TLS, cifrado en reposo, BD con permisos mínimos y secretos obligatorios.", "INC-09, 10, 13 y 31: brecha principal frente a la ley"],
    ["3 · Integridad y trazabilidad", "Eliminación lógica, auditoría completa y manejo común de errores.", "INC-05, 11, 12 y 24: ficha clínica íntegra"],
    ["4 · Rendimiento y accesibilidad", "Paginación, carga liviana en el celular, contraste y build reproducible.", "INC-27, 28, 29 y 38: usuarios y costo de cambio"],
  ];
  const cw = 5.79, ch = 1.6;
  f.forEach(([h, p, m], i) => {
    const x = X0 + (i % 2) * (cw + 0.25), y = 2.0 + Math.floor(i / 2) * (ch + 0.22);
    tarjeta(s, t, x, y, cw, ch);
    txt(s, h, { x: x + 0.3, y: y + 0.17, w: cw - 0.6, h: 0.4, fontFace: CAB, fontSize: 16, color: t.h });
    txt(s, p, { x: x + 0.3, y: y + 0.58, w: cw - 0.6, h: 0.6, fontSize: 14, color: t.b });
    txt(s, m, { x: x + 0.3, y: y + 1.17, w: cw - 0.6, h: 0.32, fontSize: 13, color: t.muted });
  });
  const pills = [["Crítico: antes de 72 h", "A6402A", "FBF3E6", 2.55], ["Alto: antes de la siguiente versión", "3B4A8C", "F7F5EF", 3.6], ["Medio: próxima iteración", "CDD2EA", "14213D", 2.7], ["Bajo: según disponibilidad", "E6E3DA", "14213D", 2.73]];
  let px = X0;
  for (const [tx, bg, fg, w] of pills) {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: px, y: 5.82, w, h: 0.48, rectRadius: 0.24, fill: { color: bg }, line: { color: bg, width: 0 }, objectName: "Plazo" });
    txt(s, tx, { x: px, y: 5.82, w, h: 0.48, fontSize: 13, bold: true, color: fg, align: "center", valign: "middle" });
    px += w + 0.083;
  }
  s.addNotes(`Expone: Carlos (≈35 s). Contenido 5: propuestas de mejora.
Los incidentes comparten causas, por eso los agrupamos en cuatro frentes. Primero credenciales y sesión, donde están los críticos: bcrypt, cierre de sesión y límite de intentos. Luego protección de datos, integridad de la ficha y rendimiento. Cada severidad tiene plazo: los críticos antes de 72 horas.`);
}

// ---------- 11. Mantenimiento ----------
{
  const { s, t } = lamina("indigo", { seccion: "Carlos", antetitulo: "5 · Plan de mantenimiento", titulo: "11 controles que todo cambio debe pasar", expone: "Carlos", pie: "ISO/IEC 25010 · ISO/IEC 27001 · ISO/IEC/IEEE 29119-3 · OWASP Top 10:2025" });
  const etapas = [
    ["Antes de ejecutar", ["1 · Código y secretos", "2 · SCA (npm audit)", "3 · SAST (Semgrep)", "4 · Configuración"]],
    ["En ambiente aislado", ["5 · Datos ficticios", "6 · Autorización (API)", "7 · Funcional y navegadores", "8 · Carga y accesibilidad", "9 · DAST (OWASP ZAP)"]],
    ["Registro y cierre", ["10 · Registro trazable", "11 · Corrección y regresión"]],
  ];
  const pw = 3.55, ag = 0.59;
  etapas.forEach(([h, items], i) => {
    const x = X0 + i * (pw + ag);
    tarjeta(s, t, x, 2.0, pw, 3.3);
    txt(s, h, { x: x + 0.25, y: 2.17, w: pw - 0.5, h: 0.35, fontSize: 13, bold: true, color: t.a });
    txt(s, items.map((it, k) => r(it, { breakLine: k < items.length - 1 })), { x: x + 0.25, y: 2.6, w: pw - 0.5, h: 2.1, fontSize: 14, color: "F7F5EF", paraSpaceAfter: 6 });
    if (i < 2) s.addShape(pres.shapes.RIGHT_ARROW, { x: x + pw + 0.12, y: 3.52, w: ag - 0.24, h: 0.26, fill: { color: t.a }, line: { color: t.a, width: 0 }, objectName: "Flecha" });
  });
  txt(s, "Un crítico o alto abierto bloquea el paso a producción; la corrección vuelve al control 1.", { x: X0 + 2 * (pw + ag) + 0.25, y: 3.75, w: pw - 0.5, h: 1.4, fontSize: 13, color: t.muted });
  const bandas = [
    [r("Cada cambio: ", { bold: true, color: "F2C879" }), r("SCA, SAST y autorización. "), r("Cada versión: ", { bold: true, color: "F2C879" }), r("DAST y carga.")],
    [r("Adaptativo: ", { bold: true, color: "F2C879" }), r("revisión normativa anual; Ley 21.719 antes del 15-10-2027.")],
  ];
  bandas.forEach((b, i) => {
    const x = X0 + i * (5.79 + 0.25);
    tarjeta(s, t, x, 5.55, 5.79, 0.9, { fill: "283266", line: "283266" });
    txt(s, b, { x: x + 0.25, y: 5.55, w: 5.29, h: 0.9, fontSize: 14, color: "F7F5EF", valign: "middle" });
  });
  s.addNotes(`Expone: Carlos (≈45 s). Indicador IE12: mantenimiento con estándares y normas.
Para que la calidad no se degrade, todo cambio pasa por 11 controles: primero secretos, dependencias, análisis estático y configuración; luego, en un ambiente aislado, autorización, pruebas funcionales, carga y ZAP; y al final registro y regresión. Un crítico o alto abierto bloquea el paso a producción. Se apoya en ISO 25010, ISO 27001, ISO 29119 y OWASP, e incluye una revisión normativa anual.`);
}

// ---------- 12. Conclusión ----------
{
  const { s, t } = lamina("cover", { diseno: "OSCURO", seccion: "Carlos", antetitulo: "6 · Conclusión", titulo: "Cuidarte+ 2.0 aún no está lista para tratar datos de salud en producción", expone: "Carlos" });
  const c = [
    ["Calidad", "Funciona en tres navegadores, pero no cumple los umbrales de rendimiento ni de accesibilidad."],
    ["Seguridad", "El aislamiento entre pacientes resiste; las credenciales y los datos de salud no están protegidos."],
    ["Cumplimiento", "2 de 14 exigencias. La hoja de ruta permite cumplir la Ley 19.628 hoy y la 21.719 antes del 15-10-2027."],
  ];
  const cw = 3.78;
  c.forEach(([h, p], i) => {
    const x = X0 + i * (cw + 0.245);
    tarjeta(s, t, x, 2.6, cw, 2.15);
    txt(s, h, { x: x + 0.28, y: 2.8, w: cw - 0.56, h: 0.4, fontFace: CAB, fontSize: 16, color: t.h });
    txt(s, p, { x: x + 0.28, y: 3.25, w: cw - 0.56, h: 1.35, fontSize: 14, color: t.b });
  });
  txt(s, "Corregir los 2 críticos y los 11 altos, y repetir la batería completa.", { x: X0, y: 5.35, w: 8.6, h: 0.9, fontSize: 18, color: t.h, valign: "middle" });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 9.95, y: 5.55, w: 2.63, h: 0.5, rectRadius: 0.25, fill: { color: t.a }, line: { color: t.a, width: 0 }, objectName: "Cierre" });
  txt(s, "Gracias · Preguntas", { x: 9.95, y: 5.55, w: 2.63, h: 0.5, fontSize: 13, bold: true, color: "14213D", align: "center", valign: "middle" });
  s.addNotes(`Expone: Carlos (≈25 s). Contenido 6: conclusión.
Cuidarte+ 2.0 todavía no está lista para producción: funciona, pero no cumple los umbrales; protege el acceso entre pacientes, pero no las credenciales ni los datos; y cumple solo 2 de 14 exigencias legales. Recomendamos corregir los críticos y altos, y repetir la batería completa. Gracias.`);
}

await pres.writeFile({ fileName: SALIDA });
fs.rmSync(TMP, { recursive: true, force: true });
console.log(`Presentación generada: ${path.relative(RAIZ, SALIDA)} (${Math.round(fs.statSync(SALIDA).size / 1024)} KB)`);
