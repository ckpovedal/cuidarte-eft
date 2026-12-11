// Gráficos del apartado 6.1 (figuras 6.1 y 6.2) a partir de los registros consolidados.
// Uso (desde la raíz del repositorio):  node qa/graficos_6_1.mjs
// Lee:    evidencias/registro_consolidado.csv, evidencias/incidentes_consolidado.csv, docs/informe/04_diseno_casos.md
// Genera: docs/informe/figuras/fig_6_1_resultados_por_tipo.png y fig_6_2_incidentes_por_severidad.png
//         (más sus .html fuente). Renderiza con Chrome en modo headless; ruta en CHROME o la predeterminada de Windows.
// Paleta validada con la skill dataviz: azul #257de0 / naranjo #f47230 (CVD ΔE 26,6) y rampa ordinal azul.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const RAIZ = process.cwd();
const SALIDA = resolve(RAIZ, "docs/informe/figuras");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";

function leerCsv(ruta) {
  const texto = readFileSync(resolve(RAIZ, ruta), "utf8").replace(/^\uFEFF/, "");
  const filas = [];
  let fila = [], campo = "", comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"' && texto[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ";") { fila.push(campo); campo = ""; }
    else if (c === "\n") { fila.push(campo.replace(/\r$/, "")); filas.push(fila); fila = []; campo = ""; }
    else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  const [enc, ...datos] = filas.filter((f) => f.length > 1);
  return datos.map((f) => Object.fromEntries(enc.map((k, j) => [k, f[j]])));
}

// ---------- Datos ----------
const TIPOS = [
  { pref: "SEG", nombre: "Seguridad (SEG)" },
  { pref: "FUN", nombre: "Funcional (FUN)" },
  { pref: "CP", nombre: "No funcional (CP)" },
];

const diseno = readFileSync(resolve(RAIZ, "docs/informe/04_diseno_casos.md"), "utf8");
const disenados = new Set(diseno.match(/\b(?:SEG|FUN|CP)-\d{2}\b/g));

const ejecuciones = leerCsv("evidencias/registro_consolidado.csv");
const estadoPorCaso = new Map(); // último estado de cada caso diseñado (sin complementos ni preparación)
for (const e of ejecuciones) {
  if (/\(/.test(e.Caso)) continue;
  estadoPorCaso.set(e.Caso.trim(), e.Estado.trim());
}

const porTipo = TIPOS.map((t) => {
  const casos = [...disenados].filter((c) => c.startsWith(t.pref + "-"));
  const est = casos.map((c) => estadoPorCaso.get(c));
  return {
    ...t,
    total: casos.length,
    aprobados: est.filter((s) => s === "Aprobado").length,
    fallidos: est.filter((s) => s === "Fallido").length,
    sinEjecutar: est.filter((s) => s === undefined).length,
  };
});

const incidentes = leerCsv("evidencias/incidentes_consolidado.csv");
const SEVERIDADES = ["Crítico", "Alto", "Medio", "Bajo"];
const porSeveridad = SEVERIDADES.map((s) => ({ nombre: s, n: incidentes.filter((i) => i.Severidad === s).length }));

// Control: lo que no cuadre se informa y detiene la generación.
const tot = porTipo.reduce((a, t) => ({ d: a.d + t.total, ap: a.ap + t.aprobados, f: a.f + t.fallidos, s: a.s + t.sinEjecutar }), { d: 0, ap: 0, f: 0, s: 0 });
const otros = [...estadoPorCaso.values()].filter((s) => s !== "Aprobado" && s !== "Fallido");
console.log("Por tipo:", porTipo.map((t) => `${t.pref} ${t.total}: ${t.aprobados} A / ${t.fallidos} F / ${t.sinEjecutar} sin ejecutar`).join(" · "));
console.log(`Total: ${tot.d} diseñados, ${tot.ap} aprobados, ${tot.f} fallidos, ${tot.s} sin ejecutar`);
console.log("Por severidad:", porSeveridad.map((s) => `${s.nombre} ${s.n}`).join(" · "), `(total ${incidentes.length})`);
if (otros.length) throw new Error("Estados no esperados: " + otros.join(", "));
if (tot.ap + tot.f + tot.s !== tot.d) throw new Error("Los estados no suman el total de casos diseñados");

// ---------- Estilo (paleta de referencia de la skill dataviz, modo claro) ----------
const C = {
  superficie: "#ffffff", tinta: "#191919", tinta2: "#666666", grilla: "#e7e7e7", eje: "#c2c2c2",
  aprobado: "#257de0", fallido: "#f47230", sinEjecutar: "#d9d9d9",
  rampa: ["#0f4a96", "#2370cd", "#519ced", "#84b9f3"], // Crítico → Bajo (ordinal validada)
};
const FUENTE = `"Segoe UI", system-ui, -apple-system, sans-serif`;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");

// Barra con extremo de datos redondeado (4px) y el lado de la base recto.
function barra(x, y, w, h, color, redondear) {
  if (!redondear || w < 8) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
  const r = 4;
  return `<path d="M${x},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x} Z" fill="${color}"/>`;
}

function ejeX(x0, escala, max, paso, yTop, yBase) {
  let s = "";
  for (let v = 0; v <= max; v += paso) {
    const x = x0 + v * escala;
    if (v > 0) s += `<line x1="${x}" y1="${yTop}" x2="${x}" y2="${yBase}" stroke="${C.grilla}" stroke-width="1"/>`;
    s += `<text x="${x}" y="${yBase + 18}" text-anchor="middle" font-size="12" fill="${C.tinta2}" style="font-variant-numeric:tabular-nums">${v}</text>`;
  }
  return s + `<line x1="${x0}" y1="${yTop}" x2="${x0}" y2="${yBase}" stroke="${C.eje}" stroke-width="1"/>`;
}

function pagina(titulo, subtitulo, ancho, alto, cuerpo, nota) {
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<style>html,body{margin:0;background:${C.superficie};}</style></head><body>
<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" font-family='${FUENTE}' role="img" aria-label="${esc(titulo)}">
<rect width="${ancho}" height="${alto}" fill="${C.superficie}"/>
<text x="24" y="34" font-size="18" font-weight="600" fill="${C.tinta}">${esc(titulo)}</text>
<text x="24" y="56" font-size="13" fill="${C.tinta2}">${esc(subtitulo)}</text>
${cuerpo}
<text x="24" y="${alto - 14}" font-size="11" fill="${C.tinta2}">${esc(nota)}</text>
</svg></body></html>`;
}

// ---------- Figura 6.1: resultados por tipo de prueba (barras apiladas horizontales) ----------
function figura61() {
  const ancho = 820, x0 = 190, anchoPlot = 540, max = 25, escala = anchoPlot / max;
  const yLeyenda = 84, yPlot = 112, altoBarra = 28, sep = 22, gap = 2;
  const yBase = yPlot + TIPOS.length * (altoBarra + sep) - sep + 8;
  const alto = yBase + 84;
  let s = "";
  // Leyenda (identidad nunca solo por color: además hay números en cada segmento)
  const items = [["Aprobados", C.aprobado], ["Fallidos", C.fallido], ["Sin ejecutar", C.sinEjecutar]];
  let lx = x0;
  for (const [nom, col] of items) {
    s += `<rect x="${lx}" y="${yLeyenda - 10}" width="12" height="12" rx="2" fill="${col}"/>`;
    s += `<text x="${lx + 18}" y="${yLeyenda}" font-size="13" fill="${C.tinta}">${nom}</text>`;
    lx += 18 + nom.length * 7.4 + 22;
  }
  s += ejeX(x0, escala, max, 5, yPlot - 6, yBase);
  porTipo.forEach((t, i) => {
    const y = yPlot + i * (altoBarra + sep);
    s += `<text x="${x0 - 12}" y="${y + altoBarra / 2 + 5}" text-anchor="end" font-size="13" fill="${C.tinta}">${esc(t.nombre)}</text>`;
    const segs = [[t.aprobados, C.aprobado, "#ffffff"], [t.fallidos, C.fallido, "#ffffff"], [t.sinEjecutar, C.sinEjecutar, C.tinta]].filter((z) => z[0] > 0);
    let x = x0;
    segs.forEach(([n, col, tinta], k) => {
      const w = n * escala - (k < segs.length - 1 ? gap : 0);
      s += barra(x, y, w, altoBarra, col, k === segs.length - 1);
      if (w >= 14) s += `<text x="${x + w / 2}" y="${y + altoBarra / 2 + 5}" text-anchor="middle" font-size="13" font-weight="600" fill="${tinta}">${n}</text>`;
      x += n * escala;
    });
    s += `<text x="${x0 + t.total * escala + 10}" y="${y + altoBarra / 2 + 5}" font-size="12" fill="${C.tinta2}">${t.total} casos</text>`;
  });
  s += `<text x="${x0 + anchoPlot / 2}" y="${yBase + 38}" text-anchor="middle" font-size="12" fill="${C.tinta2}">Número de casos</text>`;
  return pagina(
    "Resultados de los casos por tipo de prueba",
    `${tot.d} casos diseñados · ${tot.d - tot.s} ejecutados: ${tot.ap} aprobados y ${tot.f} fallidos · ${tot.s} sin ejecutar (CP-08, fuera de alcance)`,
    ancho, alto, s, "Fuente: evidencias/registro_consolidado.csv (estado de cada caso diseñado; no incluye los 4 complementos).");
}

// ---------- Figura 6.2: incidentes por severidad (barras horizontales, rampa ordinal) ----------
function figura62() {
  const ancho = 760, x0 = 110, anchoPlot = 520, max = 20, escala = anchoPlot / max;
  const yPlot = 84, altoBarra = 26, sep = 16;
  const yBase = yPlot + SEVERIDADES.length * (altoBarra + sep) - sep + 8;
  const alto = yBase + 84;
  let s = ejeX(x0, escala, max, 5, yPlot - 6, yBase);
  porSeveridad.forEach((sv, i) => {
    const y = yPlot + i * (altoBarra + sep);
    const w = sv.n * escala;
    s += `<text x="${x0 - 12}" y="${y + altoBarra / 2 + 5}" text-anchor="end" font-size="13" fill="${C.tinta}">${sv.nombre}</text>`;
    s += barra(x0, y, w, altoBarra, C.rampa[i], true);
    s += `<text x="${x0 + w + 8}" y="${y + altoBarra / 2 + 5}" font-size="13" font-weight="600" fill="${C.tinta}">${sv.n}</text>`;
  });
  s += `<text x="${x0 + anchoPlot / 2}" y="${yBase + 38}" text-anchor="middle" font-size="12" fill="${C.tinta2}">Número de incidentes</text>`;
  return pagina(
    "Incidentes por severidad",
    `${incidentes.length} incidentes, todos abiertos · numeración final INC-01 a INC-${String(incidentes.length).padStart(2, "0")}, ordenada por severidad`,
    ancho, alto, s, "Fuente: evidencias/incidentes_consolidado.csv. Escala de severidad del apartado 2.");
}

// ---------- Render ----------
mkdirSync(SALIDA, { recursive: true });
for (const [nombre, html] of [["fig_6_1_resultados_por_tipo", figura61()], ["fig_6_2_incidentes_por_severidad", figura62()]]) {
  const rutaHtml = resolve(SALIDA, nombre + ".html");
  writeFileSync(rutaHtml, html, "utf8");
  const [, w, h] = html.match(/<svg[^>]*width="(\d+)" height="(\d+)"/);
  execFileSync(CHROME, [
    "--headless", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2",
    `--window-size=${w},${h}`, `--screenshot=${resolve(SALIDA, nombre + ".png")}`, pathToFileURL(rutaHtml).href,
  ], { stdio: "ignore" });
  console.log("Generado:", `docs/informe/figuras/${nombre}.png`);
}
