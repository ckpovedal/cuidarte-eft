// Exporta a PNG los diagramas Mermaid del informe (apartados 1 y 7) para el Word.
// Uso (desde la raíz del repositorio):  node qa/diagramas_mermaid.mjs
// Toma el bloque ```mermaid de cada .md (fuente única: si se edita el diagrama, se vuelve a ejecutar).
// Paso 1: Chrome headless carga Mermaid 11 desde jsdelivr y devuelve el SVG renderizado (--dump-dom).
// Paso 2: el SVG se inserta en una página local, sin red, y se captura a su tamaño exacto (escala 3, apta para impresión).
// Genera en docs/informe/figuras/: fig_1_arquitectura.png y fig_7_3_controles.png (más su .svg).

import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";

const RAIZ = process.cwd();
const SALIDA = resolve(RAIZ, "docs/informe/figuras");
const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const MERMAID = "https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs";
const FUENTE = `"Segoe UI", system-ui, sans-serif`;

const DIAGRAMAS = [
  { md: "docs/informe/01_introduccion.md", salida: "fig_1_arquitectura" },
  { md: "docs/informe/07_mejora_mantenimiento.md", salida: "fig_7_3_controles" },
];

const tmp = mkdtempSync(join(tmpdir(), "diagramas-"));
const chrome = (args, opts = {}) =>
  execFileSync(CHROME, ["--headless", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${join(tmp, "perfil")}`, ...args], {
    encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"], ...opts,
  });

mkdirSync(SALIDA, { recursive: true });
try {
  for (const d of DIAGRAMAS) {
    const md = readFileSync(resolve(RAIZ, d.md), "utf8");
    const bloques = [...md.matchAll(/```mermaid\r?\n([\s\S]*?)```/g)];
    if (bloques.length !== 1) throw new Error(`${d.md}: se esperaba 1 bloque mermaid y hay ${bloques.length}`);
    const codigo = bloques[0][1];

    // Paso 1: render con Mermaid y serialización XML del SVG
    const pagina1 = join(tmp, d.salida + "_render.html");
    writeFileSync(pagina1, `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>
<script type="module">
import mermaid from "${MERMAID}";
mermaid.initialize({ startOnLoad: false, theme: "neutral", securityLevel: "strict",
  themeVariables: { fontFamily: '${FUENTE}', fontSize: "15px" },
  flowchart: { htmlLabels: true, curve: "basis", padding: 14, nodeSpacing: 34, rankSpacing: 46, wrappingWidth: 320 } });
const codigo = ${JSON.stringify(codigo)};
try {
  const { svg } = await mermaid.render("diagrama", codigo);
  const cont = document.createElement("div"); cont.innerHTML = svg; document.body.appendChild(cont);
  const el = cont.querySelector("svg");
  const vb = el.viewBox.baseVal;
  const out = document.createElement("script"); out.type = "text/plain"; out.id = "resultado";
  out.textContent = JSON.stringify({ ok: true, w: vb.width, h: vb.height, svg: new XMLSerializer().serializeToString(el) });
  document.body.appendChild(out);
} catch (e) {
  const out = document.createElement("script"); out.type = "text/plain"; out.id = "resultado";
  out.textContent = JSON.stringify({ ok: false, error: String(e) }); document.body.appendChild(out);
}
</script></body></html>`, "utf8");
    const dom = chrome(["--virtual-time-budget=20000", "--dump-dom", pathToFileURL(pagina1).href]);
    const m = dom.match(/<script type="text\/plain" id="resultado">([\s\S]*?)<\/script>/);
    if (!m) throw new Error(`${d.salida}: Mermaid no respondió (¿sin conexión a jsdelivr?)`);
    const r = JSON.parse(m[1]);
    if (!r.ok) throw new Error(`${d.salida}: error de Mermaid: ${r.error}`);

    // Paso 2: captura local al tamaño exacto del diagrama
    const pad = 16, w = Math.ceil(r.w + 2 * pad), h = Math.ceil(r.h + 2 * pad);
    const svg = r.svg.replace(/<svg([^>]*?)\sstyle="[^"]*"/, `<svg$1 style="display:block"`)
                     .replace(/<svg([^>]*?)\swidth="[^"]*"/, `<svg$1 width="${r.w}" height="${r.h}"`);
    writeFileSync(resolve(SALIDA, d.salida + ".svg"), svg, "utf8");
    const pagina2 = join(tmp, d.salida + ".html");
    writeFileSync(pagina2, `<!DOCTYPE html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#fff}body{padding:${pad}px}</style></head><body>${svg}</body></html>`, "utf8");
    chrome(["--force-device-scale-factor=3", `--window-size=${w},${h}`, `--screenshot=${resolve(SALIDA, d.salida + ".png")}`, pathToFileURL(pagina2).href]);
    console.log(`Generado: docs/informe/figuras/${d.salida}.png (${w}×${h} px lógicos, escala 3)`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
