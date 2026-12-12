// Arma el informe del EFT en Word (.docx) desde los apartados en Markdown de docs/informe/.
//
// - Quita los encabezados de borrador (bloque ">" bajo cada título) y las notas internas.
// - Reemplaza los bloques Mermaid por sus imágenes (docs/informe/figuras/, ver qa/diagramas_mermaid.mjs).
// - Numera las figuras (1.1, 6.1, 6.2, 7.1, G.1 a G.11) e inserta las capturas del anexo G.
// - Formato del encargo: títulos Arial 14, cuerpo Arial 11 con interlineado 1,5, márgenes normales,
//   portada con integrantes, carrera, sección, docente y fecha.
//
// Uso: node qa/armar_word.mjs            -> docs/entrega/Informe_EFT_Cuidarte.docx
// El índice se actualiza al abrir el documento en Word (o con qa/exportar_pdf.ps1, que además genera el PDF).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { marked } from "marked";
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableOfContents,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
  ExternalHyperlink,
  SectionType,
} from "docx";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dirInforme = path.join(raiz, "docs", "informe");
const dirSalida = path.join(raiz, "docs", "entrega");
const archivoSalida = path.join(dirSalida, "Informe_EFT_Cuidarte.docx");

// ---------------------------------------------------------------- portada
const PORTADA = {
  institucion: "Duoc UC",
  asignatura: "ISY1102 · Seguridad y Calidad en el Desarrollo de Software",
  evaluacion: "Evaluación Final Transversal · Encargo (Caso B)",
  titulo: "Control de calidad, seguridad y cumplimiento normativo de Cuidarte+",
  subtitulo: "Iteración de pruebas sobre la versión 2.0",
  integrantes: ["Carla Poveda L.", "Carlos Guerrero U."],
  carrera: "Ingeniería en Informática",
  seccion: "003V",
  grupo: "X",
  docente: "Mauricio Velasquez Silva",
  fecha: "14 de diciembre de 2026",
};

// ---------------------------------------------------------------- página y estilo
const CM = 567; // DXA por centímetro
const A4 = { width: 11906, height: 16838 };
const MARGEN = { top: Math.round(2.5 * CM), bottom: Math.round(2.5 * CM), left: 3 * CM, right: 3 * CM };
const ANCHO_VERTICAL = A4.width - MARGEN.left - MARGEN.right; // 8504 DXA ≈ 15 cm
const ANCHO_HORIZONTAL = A4.height - MARGEN.left - MARGEN.right;
const ALTO_HORIZONTAL = A4.width - MARGEN.top - MARGEN.bottom;
const FUENTE = "Arial";
const MONO = "Consolas";
const COLOR_TITULO = "1F3864";
const COLOR_CABECERA_TABLA = "D9E2F3";

// ---------------------------------------------------------------- preprocesamiento del Markdown
const APARTADOS = [
  "01_introduccion.md",
  "02_clasificacion_requerimientos.md",
  "03_plan_pruebas.md",
  "04_diseno_casos.md",
  "05_ejecucion.md",
  "06_resultados.md",
  "07_mejora_mantenimiento.md",
  "08_conclusiones.md",
  "09_anexos.md",
];

// Diagramas Mermaid -> imagen (en orden de aparición por archivo).
const MERMAID = {
  "01_introduccion.md": [{ img: "figuras/fig_1_arquitectura.png" }],
  "07_mejora_mantenimiento.md": [{ img: "figuras/fig_7_3_controles.png", horizontal: true }],
};

const ANEXO_G = `
**Figura G.2.** Sin límite de intentos (SEG-17 / INC-08): la cuenta inicia sesión normalmente después de 15 intentos fallidos.

![](../../evidencias/capturas/20261202_SEG-17_login_tras_intentos.png)

**Figura G.3.** Eliminación física de un examen (FUN-05 / INC-05): \`DELETE /examenes/3\` responde 200 con \`"deleted": true\` y el registro no queda marcado como eliminado, sino que desaparece de la BD.

![](../../evidencias/capturas/20261201_FUN-05_6b_delete_admin_200.png)

**Figura G.4.** Resumen del escaneo activo autenticado de OWASP ZAP sobre la API, segunda corrida (SEG-14): 0 alertas altas, 1 media y 4 bajas.

![](figuras/fig_G4_zap_activo_resumen.png)

**Figura G.5.** Mensaje interno de la BD enviado al cliente (FUN-08 / INC-23): el detalle del examen responde 500 con el texto del error de PostgreSQL en el campo \`glosa\`.

![](figuras/fig_G5_respuesta_500.png)

**Figura G.6.** Pantalla de gestión de pacientes visible para un usuario con rol paciente (FUN-01 / INC-36). La API bloquea las operaciones, pero la interfaz no controla el rol.

![](../../evidencias/capturas/20261202_FUN-01_paciente_restringida_pacientes.png)

**Figura G.7.** Pantalla de auditoría del administrador (FUN-07 / INC-11): registra inicios de sesión y cambios de usuario, pero no la eliminación de usuarios, las descargas de documentos ni los intentos fallidos de login.

![](../../evidencias/capturas/20261203_FUN-07_pantalla_auditoria_1.png)

**Figura G.8 como tabla.** Carga con 200 usuarios (CP-07 / INC-27): p95 por operación frente al umbral de 300 ms del ERS, según el resumen de k6 (\`evidencias/20261203_CP-07_k6_carga.txt\`). Ninguna operación registró errores (0,00 %).

| Operación | p95 | Umbral | Resultado |
|---|---|---|---|
| Alta de examen | 1.340 ms | < 300 ms | No cumple |
| Listado de pacientes | 1.140 ms | < 300 ms | No cumple |
| Exámenes del paciente (listado) | 1.060 ms | < 300 ms | No cumple |
| Consulta de examen | 425 ms | < 300 ms | No cumple |
| Estado del servicio (\`/health\`) | 265 ms | < 300 ms | Cumple |
| Actualización de examen | 228 ms | < 300 ms | Cumple |
| Baja de examen | 41 ms | < 300 ms | Cumple |
| **Todas las solicitudes** | **1.030 ms** | **< 300 ms** | **No cumple** |

**Figura G.9.** Lighthouse en perfil móvil, inicio del paciente (CP-12 / INC-28): rendimiento 66 y LCP de 5,3 s, frente al máximo de 2 s del ERS.

![](figuras/fig_G9_lighthouse_paciente_movil.png)

**Figura G.10.** Compatibilidad en Firefox, móvil de 390 px de ancho (CP-09): "Mis resultados" del paciente.

![](../../evidencias/20261203_CP-09_compatibilidad/firefox_paciente_mis-resultados_movil.png)

**Figura G.11.** Compatibilidad en Edge, escritorio (CP-09): exámenes del médico.

![](../../evidencias/20261203_CP-09_compatibilidad/edge_medico_examenes_escritorio.png)
`;

function preprocesar(nombre, md) {
  let lineas = md.replace(/\r\n/g, "\n").split("\n");

  // 1. Encabezado de borrador: bloque ">" inmediatamente bajo el título del apartado.
  const iTitulo = lineas.findIndex((l) => l.startsWith("# "));
  let j = iTitulo + 1;
  while (j < lineas.length && lineas[j].trim() === "") j++;
  if (lineas[j]?.startsWith(">")) {
    let k = j;
    while (k < lineas.length && lineas[k].startsWith(">")) k++;
    lineas.splice(j, k - j);
  }

  // 2. Notas internas para el armado.
  lineas = lineas.filter(
    (l) =>
      !/^\*Imagen para el Word:/.test(l) &&
      !/^\*Las figuras se generan desde/.test(l) &&
      !/^\*Al armar el Word:/.test(l),
  );

  let texto = lineas.join("\n");

  // 3. Bloques Mermaid -> imagen.
  const reemplazos = [...(MERMAID[nombre] ?? [])];
  texto = texto.replace(/```mermaid\n[\s\S]*?```/g, () => {
    const r = reemplazos.shift();
    if (!r) throw new Error(`Bloque Mermaid sin imagen asignada en ${nombre}`);
    return `![${r.horizontal ? "HORIZONTAL" : ""}](${r.img})`;
  });

  // 4. Numeración de figuras.
  texto = texto
    .replace("*Figura 1. Arquitectura", "*Figura 1.1. Arquitectura")
    .replace("*Figura X. Integración", "*Figura 7.1. Integración");

  // 5. Anexo G: capturas después de la tabla de la figura G.1.
  if (nombre === "09_anexos.md") {
    texto = texto.replace(
      "**Figura G.1 como tabla**",
      "**Figura G.1 como tabla.** Contraseñas en texto plano (SEG-15 / INC-01, crítico)",
    );
    // Como en el cuerpo del informe, la leyenda va debajo de la imagen (las tablas G.1 y G.8 la llevan arriba).
    const capturas = ANEXO_G.replace(/(\*\*Figura G\.\d+\.\*\*[^\n]*)\n\n(!\[\]\([^)]*\))/g, "$2\n\n$1");
    texto = texto.trimEnd() + "\n" + capturas;
  }
  return texto;
}

// ---------------------------------------------------------------- utilidades
const ENTIDADES = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&#x27;": "'" };
const desescapar = (s) => s.replace(/&(amp|lt|gt|quot|#39|#x27);/g, (m) => ENTIDADES[m]);

function tamanoPng(archivo) {
  const b = fs.readFileSync(archivo);
  if (b.toString("ascii", 1, 4) !== "PNG") throw new Error(`No es PNG: ${archivo}`);
  return { ancho: b.readUInt32BE(16), alto: b.readUInt32BE(20), datos: b };
}

const dxaAPx = (dxa) => Math.round((dxa / 1440) * 96);

// ---------------------------------------------------------------- inline
function runs(tokens, fmt = {}) {
  const out = [];
  for (const t of tokens ?? []) {
    switch (t.type) {
      case "text":
      case "escape":
        if (t.tokens?.length) out.push(...runs(t.tokens, fmt));
        else out.push(texto(desescapar(t.text), fmt));
        break;
      case "strong":
        out.push(...runs(t.tokens, { ...fmt, bold: true }));
        break;
      case "em":
        out.push(...runs(t.tokens, { ...fmt, italics: true }));
        break;
      case "del":
        out.push(...runs(t.tokens, { ...fmt, strike: true }));
        break;
      case "codespan":
        out.push(texto(desescapar(t.text), { ...fmt, mono: true }));
        break;
      case "br":
        out.push(new TextRun({ break: 1 }));
        break;
      case "link": {
        const hijos = runs(t.tokens, { ...fmt, link: true });
        out.push(new ExternalHyperlink({ link: t.href, children: hijos }));
        break;
      }
      case "html":
        out.push(texto(desescapar(t.text.replace(/<br\s*\/?>/g, " ")), fmt));
        break;
      default:
        out.push(texto(desescapar(t.raw ?? ""), fmt));
    }
  }
  return out;
}

function texto(s, fmt) {
  return new TextRun({
    text: s,
    bold: fmt.bold,
    italics: fmt.italics,
    strike: fmt.strike,
    font: fmt.mono ? MONO : FUENTE,
    size: fmt.size ?? (fmt.mono ? Math.max((fmt.base ?? 22) - 2, 14) : fmt.base),
    color: fmt.link ? "0563C1" : undefined,
    underline: fmt.link ? {} : undefined,
  });
}

// ---------------------------------------------------------------- bloques
let instanciaLista = 0;

function esLeyenda(tok) {
  // Párrafos "*Figura …*" o "**Figura …**" (y "**Figura G.1 como tabla**").
  return tok.type === "paragraph" && /^(\*\*|\*)Figura\s/.test(tok.raw.trim());
}

function imagenSola(tok) {
  return tok.type === "paragraph" && tok.tokens?.length === 1 && tok.tokens[0].type === "image";
}

function bloqueImagen(tok, ctx) {
  const img = tok.tokens[0];
  const archivo = path.resolve(dirInforme, img.href);
  const { ancho, alto, datos } = tamanoPng(archivo);
  const horizontal = img.text === "HORIZONTAL";
  const maxAnchoPx = dxaAPx(horizontal ? ANCHO_HORIZONTAL : ANCHO_VERTICAL);
  const maxAltoPx = dxaAPx(horizontal ? ALTO_HORIZONTAL - 1.6 * CM : 20 * CM);
  // Las capturas angostas (móvil) no se estiran: se muestran a un tercio del ancho.
  const objetivo = ancho < 600 ? Math.min(maxAnchoPx * 0.34, ancho) : maxAnchoPx;
  let w = objetivo;
  let h = (alto / ancho) * w;
  if (h > maxAltoPx) {
    h = maxAltoPx;
    w = (ancho / alto) * h;
  }
  const imagen = new ImageRun({ type: "png", data: datos, transformation: { width: Math.round(w), height: Math.round(h) } });
  // Con leyenda: imagen y leyenda en un mismo párrafo, para que Word no pueda separarlas entre páginas.
  const leyenda = ctx.leyenda
    ? [new TextRun({ break: 1 }), new TextRun({ text: "", size: 8, break: 1 }), ...runs(ctx.leyenda.tokens, { base: 18 })]
    : [];
  return {
    horizontal,
    parrafo: new Paragraph({
      alignment: AlignmentType.CENTER,
      keepLines: true,
      spacing: { before: 120, after: ctx.leyenda ? 240 : 120, line: 240 },
      children: [imagen, ...leyenda],
    }),
  };
}

function parrafoLeyenda(tok, keepNext) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    keepNext,
    keepLines: true,
    spacing: { before: 60, after: 240, line: 276 },
    children: runs(tok.tokens, { base: 18 }),
  });
}

function anchosColumnas(tabla, anchoTotal, base) {
  const n = tabla.header.length;
  const largo = Array(n).fill(0);
  const palabra = Array(n).fill(0);
  const filas = [tabla.header, ...tabla.rows];
  for (const fila of filas)
    fila.forEach((c, i) => {
      const s = desescapar(c.text).replace(/[*`]/g, "");
      largo[i] = Math.max(largo[i], Math.min(s.length, 160) + 4);
      // Palabra más larga (sin cortar rutas ni identificadores largos en exceso).
      const p = Math.max(0, ...s.split(/[\s/]+/).map((w) => w.length));
      palabra[i] = Math.max(palabra[i], Math.min(p, 16));
    });
  // Mínimo: que la palabra más larga de la columna quepa sin partirse (aprox. 0,55 em por carácter).
  const dxaPorCaracter = base * 5.5;
  let minimos = palabra.map((p) => Math.round(p * dxaPorCaracter + 140));
  const sumaMin = minimos.reduce((a, b) => a + b, 0);
  if (sumaMin > anchoTotal * 0.97) minimos = minimos.map((m) => Math.floor((m * anchoTotal * 0.97) / sumaMin));
  // El resto se reparte con peso en raíz, para que las columnas de texto largo no aplasten a las cortas.
  const resto = anchoTotal - minimos.reduce((a, b) => a + b, 0);
  const peso = largo.map((l) => Math.sqrt(l));
  const suma = peso.reduce((a, b) => a + b, 0);
  const anchos = minimos.map((m, i) => m + Math.floor((peso[i] / suma) * resto));
  anchos[anchos.indexOf(Math.max(...anchos))] += anchoTotal - anchos.reduce((a, b) => a + b, 0);
  return anchos;
}

function bloqueTabla(tok) {
  const n = tok.header.length;
  const base = n >= 9 ? 14 : n >= 7 ? 15 : n >= 5 ? 16 : 18; // 7 / 7,5 / 8 / 9 pt
  const anchos = anchosColumnas(tok, ANCHO_VERTICAL, base);
  const borde = { style: BorderStyle.SINGLE, size: 4, color: "8EA0BF" };
  const bordes = { top: borde, bottom: borde, left: borde, right: borde };
  // Las tablas cortas no se parten entre páginas (evita una fila sola en la página siguiente).
  // Solo las tablas pequeñas van enteras; las demás pueden partirse, pero sin dejar
  // la primera ni la última fila sola en una página.
  const totalTexto = tok.rows.flat().reduce((s, c) => s + c.text.length, 0);
  const juntas = tok.rows.length <= 8 && totalTexto < 600;
  const unirConSiguiente = (r) => juntas || r === 0 || r === nFilas - 2;
  const celda = (c, i, cabecera, ultima, r = -1) =>
    new TableCell({
      width: { size: anchos[i], type: WidthType.DXA },
      borders: bordes,
      verticalAlign: VerticalAlign.TOP,
      margins: { top: 50, bottom: 50, left: 80, right: 80 },
      shading: cabecera ? { type: ShadingType.CLEAR, color: "auto", fill: COLOR_CABECERA_TABLA } : undefined,
      children: [
        new Paragraph({
          spacing: { before: 0, after: 0, line: 240 },
          keepNext: cabecera || (!ultima && unirConSiguiente(r)),
          children: runs(c.tokens, { base, bold: cabecera || undefined }),
        }),
      ],
    });
  const nFilas = tok.rows.length;
  return new Table({
    width: { size: ANCHO_VERTICAL, type: WidthType.DXA },
    layout: TableLayoutType.FIXED, // Word no debe ensanchar la tabla más allá del margen
    columnWidths: anchos,
    rows: [
      new TableRow({ tableHeader: true, cantSplit: true, children: tok.header.map((c, i) => celda(c, i, true, false)) }),
      ...tok.rows.map(
        (f, r) => new TableRow({ cantSplit: true, children: f.map((c, i) => celda(c, i, false, r === nFilas - 1, r)) }),
      ),
    ],
  });
}

function bloqueCodigo(tok) {
  const lineas = desescapar(tok.text).split("\n");
  return lineas.map(
    (l, i) =>
      new Paragraph({
        shading: { type: ShadingType.CLEAR, color: "auto", fill: "F2F2F2" },
        spacing: { before: i === 0 ? 120 : 0, after: i === lineas.length - 1 ? 160 : 0, line: 240 },
        indent: { left: 200 },
        keepNext: i < lineas.length - 1,
        children: [new TextRun({ text: l || " ", font: MONO, size: 17 })],
      }),
  );
}

function bloqueLista(tok, nivel = 0, instancia = null) {
  const ref = tok.ordered ? "numerada" : "vinietas";
  const inst = instancia ?? ++instanciaLista;
  const out = [];
  for (const item of tok.items) {
    let primero = true;
    for (const sub of item.tokens) {
      if (sub.type === "list") {
        out.push(...bloqueLista(sub, nivel + 1, sub.ordered ? ++instanciaLista : inst));
      } else if (sub.type === "text" || sub.type === "paragraph") {
        out.push(
          new Paragraph({
            numbering: primero ? { reference: ref, level: nivel, instance: inst } : undefined,
            indent: primero ? undefined : { left: 720 * (nivel + 1) },
            spacing: { before: 0, after: 80, line: 360 },
            children: runs(sub.tokens ?? [{ type: "text", text: sub.text }]),
          }),
        );
        primero = false;
      } else if (sub.type !== "space") {
        out.push(...bloques([sub]));
      }
    }
  }
  return out;
}

// Devuelve una lista de "piezas": párrafos/tablas, o marcadores de sección horizontal.
function bloques(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const siguiente = tokens.slice(i + 1).find((x) => x.type !== "space");
    switch (t.type) {
      case "space":
      case "hr":
        break;
      case "heading": {
        const nivel = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4][
          Math.min(t.depth, 4) - 1
        ];
        out.push(new Paragraph({ heading: nivel, children: runs(t.tokens) }));
        break;
      }
      case "paragraph":
        if (imagenSola(t)) {
          const conLeyenda = siguiente && esLeyenda(siguiente) ? siguiente : null;
          const r = bloqueImagen(t, { leyenda: conLeyenda });
          // La figura horizontal (7.1) va sola en una página horizontal; las demás, en el flujo normal.
          out.push(r.horizontal ? { seccionHorizontal: [r.parrafo] } : r.parrafo);
          if (conLeyenda) i = tokens.indexOf(conLeyenda);
        } else if (esLeyenda(t)) {
          // Leyenda antes de la imagen o tabla (anexo G) o después (cuerpo): se mantiene junto al elemento.
          const antes = siguiente && (imagenSola(siguiente) || siguiente.type === "table");
          out.push(parrafoLeyenda(t, antes));
        } else {
          out.push(
            new Paragraph({
              spacing: { before: 0, after: 160, line: 360 },
              keepNext: siguiente?.type === "table" || siguiente?.type === "list" || siguiente?.type === "code",
              children: runs(t.tokens),
            }),
          );
        }
        break;
      case "list":
        out.push(...bloqueLista(t));
        break;
      case "table":
        out.push(bloqueTabla(t));
        // Separador tras la tabla; antes de un título o al final del apartado sobra
        // (si la tabla llena la página, empujaría una página en blanco).
        if (siguiente && siguiente.type !== "heading")
          out.push(new Paragraph({ spacing: { before: 0, after: 120, line: 240 }, children: [] }));
        break;
      case "code":
        out.push(...bloqueCodigo(t));
        break;
      case "blockquote":
        out.push(
          ...bloques(t.tokens).map((p) => p), // sin estilo especial (no quedan citas tras el preprocesamiento)
        );
        break;
      case "html":
        break;
      default:
        throw new Error(`Bloque no soportado: ${t.type}`);
    }
  }
  return out;
}

// ---------------------------------------------------------------- portada e índice
function portada() {
  const p = (text, opts = {}) =>
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: opts.before ?? 0, after: opts.after ?? 120, line: 300 },
      children: [new TextRun({ text, font: FUENTE, size: opts.size ?? 24, bold: opts.bold, color: opts.color })],
    });
  const fila = (etiqueta, valor) =>
    new Paragraph({
      alignment: AlignmentType.LEFT,
      indent: { left: 2 * CM },
      spacing: { before: 0, after: 100, line: 300 },
      children: [
        new TextRun({ text: `${etiqueta}: `, font: FUENTE, size: 24, bold: true }),
        new TextRun({ text: valor, font: FUENTE, size: 24 }),
      ],
    });
  return [
    p(PORTADA.institucion, { size: 32, bold: true, color: COLOR_TITULO, before: 600 }),
    p(PORTADA.asignatura, { size: 24 }),
    p(PORTADA.evaluacion, { size: 24, after: 1800 }),
    p(PORTADA.titulo, { size: 40, bold: true, color: COLOR_TITULO, after: 200 }),
    p(PORTADA.subtitulo, { size: 28, after: 2200 }),
    new Paragraph({
      indent: { left: 2 * CM },
      spacing: { before: 0, after: 100, line: 300 },
      children: [new TextRun({ text: "Integrantes:", font: FUENTE, size: 24, bold: true })],
    }),
    ...PORTADA.integrantes.map(
      (n) =>
        new Paragraph({
          indent: { left: 3 * CM },
          spacing: { before: 0, after: 60, line: 300 },
          children: [new TextRun({ text: n, font: FUENTE, size: 24 })],
        }),
    ),
    new Paragraph({ spacing: { after: 100 }, children: [] }),
    fila("Carrera", PORTADA.carrera),
    fila("Sección", PORTADA.seccion),
    fila("Grupo", PORTADA.grupo),
    fila("Docente", PORTADA.docente),
    fila("Fecha", PORTADA.fecha),
  ];
}

function indice() {
  return [
    new Paragraph({
      spacing: { before: 0, after: 240 },
      children: [new TextRun({ text: "Índice", font: FUENTE, size: 28, bold: true, color: COLOR_TITULO })],
    }),
    new TableOfContents("Índice", { hyperlink: true, headingStyleRange: "1-2" }),
  ];
}

// ---------------------------------------------------------------- documento
function encabezado() {
  return new Header({
    children: [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "8EA0BF", space: 4 } },
        children: [
          new TextRun({
            text: "Cuidarte+ v2.0 · Control de calidad, seguridad y cumplimiento normativo",
            font: FUENTE,
            size: 16,
            color: "595959",
          }),
        ],
      }),
    ],
  });
}

function pie() {
  return new Footer({
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ children: ["Página ", PageNumber.CURRENT, " de ", PageNumber.TOTAL_PAGES], font: FUENTE, size: 18 }),
        ],
      }),
    ],
  });
}

function construir() {
  // Cuerpo: todos los apartados, cada uno en página nueva.
  const piezas = [];
  for (const nombre of APARTADOS) {
    const md = preprocesar(nombre, fs.readFileSync(path.join(dirInforme, nombre), "utf8"));
    const tokens = marked.lexer(md);
    const cuerpo = bloques(tokens);
    piezas.push(...cuerpo);
  }

  // Separa en secciones: vertical / horizontal (figura 7.1) / vertical.
  const propsVertical = {
    page: { size: { width: A4.width, height: A4.height }, margin: MARGEN },
  };
  const propsHorizontal = {
    page: { size: { width: A4.width, height: A4.height, orientation: PageOrientation.LANDSCAPE }, margin: MARGEN },
  };
  const secciones = [];
  let actual = [];
  for (const pz of piezas) {
    if (pz.seccionHorizontal) {
      secciones.push({ properties: { ...propsVertical, type: SectionType.NEXT_PAGE }, children: actual });
      secciones.push({ properties: { ...propsHorizontal, type: SectionType.NEXT_PAGE }, children: pz.seccionHorizontal });
      actual = [];
    } else actual.push(pz);
  }
  secciones.push({ properties: { ...propsVertical, type: SectionType.NEXT_PAGE }, children: actual });
  for (const s of secciones) {
    s.headers = { default: encabezado() };
    s.footers = { default: pie() };
  }

  const doc = new Document({
    creator: "Carla Poveda L. y Carlos Guerrero U.",
    title: "Control de calidad, seguridad y cumplimiento normativo de Cuidarte+",
    description: "Informe del EFT ISY1102, Caso B",
    styles: {
      // Índice con interlineado sencillo (el cuerpo usa 1,5).
      paragraphStyles: [1, 2].map((n) => ({
        id: `TOC${n}`,
        name: `toc ${n}`,
        basedOn: "Normal",
        next: "Normal",
        run: { font: FUENTE, size: 22, bold: n === 1 },
        paragraph: { spacing: { before: n === 1 ? 120 : 0, after: 40, line: 264 }, indent: { left: (n - 1) * 280 } },
      })),
      default: {
        document: { run: { font: FUENTE, size: 22 }, paragraph: { spacing: { line: 360 } } },
        heading1: {
          run: { font: FUENTE, size: 28, bold: true, color: COLOR_TITULO },
          paragraph: { spacing: { before: 0, after: 240, line: 300 }, keepNext: true, keepLines: true, pageBreakBefore: true },
        },
        heading2: {
          run: { font: FUENTE, size: 28, bold: true, color: COLOR_TITULO },
          paragraph: { spacing: { before: 360, after: 160, line: 300 }, keepNext: true, keepLines: true },
        },
        heading3: {
          run: { font: FUENTE, size: 24, bold: true, color: "2F5496" },
          paragraph: { spacing: { before: 240, after: 120, line: 300 }, keepNext: true, keepLines: true },
        },
        heading4: {
          run: { font: FUENTE, size: 22, bold: true, italics: true },
          paragraph: { spacing: { before: 200, after: 100, line: 300 }, keepNext: true, keepLines: true },
        },
      },
    },
    numbering: {
      config: [
        {
          reference: "vinietas",
          levels: [0, 1, 2].map((l) => ({
            level: l,
            format: LevelFormat.BULLET,
            text: ["•", "–", "◦"][l],
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720 * (l + 1), hanging: 360 } } },
          })),
        },
        {
          reference: "numerada",
          levels: [0, 1, 2].map((l) => ({
            level: l,
            format: [LevelFormat.DECIMAL, LevelFormat.LOWER_LETTER, LevelFormat.LOWER_ROMAN][l],
            text: `%${l + 1}.`,
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720 * (l + 1), hanging: 360 } } },
          })),
        },
      ],
    },
    sections: [
      // Portada sin encabezado ni pie.
      { properties: propsVertical, children: portada() },
      // Índice.
      {
        properties: { ...propsVertical, type: SectionType.NEXT_PAGE },
        headers: { default: encabezado() },
        footers: { default: pie() },
        children: indice(),
      },
      ...secciones,
    ],
  });
  return doc;
}

fs.mkdirSync(dirSalida, { recursive: true });
const buffer = await Packer.toBuffer(construir());
fs.writeFileSync(archivoSalida, buffer);
console.log(`Word generado: ${path.relative(raiz, archivoSalida)} (${(buffer.length / 1024).toFixed(0)} KB)`);
