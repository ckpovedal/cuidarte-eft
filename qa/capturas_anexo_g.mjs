// Capturas del anexo G que provienen de reportes HTML (no de capturas de pantalla):
//   G.4  resumen de alertas del escaneo activo de OWASP ZAP (segunda corrida, SEG-14)
//   G.9  resumen de Lighthouse en móvil del inicio del paciente (CP-12, INC-28)
// Abre los reportes locales con Playwright (Chromium) y guarda PNG en docs/informe/figuras/.
// Uso: node qa/capturas_anexo_g.mjs
import { chromium } from "@playwright/test";
import { pathToFileURL, fileURLToPath } from "node:url";
import path from "node:path";

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const salida = path.join(raiz, "docs", "informe", "figuras");

// Usa el Chrome instalado en el equipo (no requiere descargar los navegadores de Playwright).
const navegador = await chromium.launch({ channel: "chrome" });
try {
  // G.4: el reporte de ZAP es estático; se captura desde el inicio hasta el fin del resumen de alertas.
  {
    const pagina = await navegador.newPage({ viewport: { width: 1100, height: 900 } });
    await pagina.goto(pathToFileURL(path.join(raiz, "evidencias", "20261203_SEG-14_zap", "activo2.html")).href);
    const alto = await pagina.evaluate(() => {
      // Fin de la tabla de alertas (primera tabla después del encabezado "Alerts"/"Summary of Alerts").
      const tablas = [...document.querySelectorAll("table")];
      const t = tablas.find((x) => /Risk Level|Nivel de riesgo/i.test(x.innerText)) ?? tablas[0];
      const r = t.getBoundingClientRect();
      return Math.ceil(r.bottom + window.scrollY + 16);
    });
    await pagina.screenshot({
      path: path.join(salida, "fig_G4_zap_activo_resumen.png"),
      clip: { x: 0, y: 0, width: 1100, height: Math.min(alto, 1600) },
    });
    await pagina.close();
  }

  // G.9: el reporte de Lighthouse se dibuja con JavaScript; se espera a que aparezcan los indicadores.
  {
    const pagina = await navegador.newPage({ viewport: { width: 1000, height: 900 } });
    await pagina.goto(
      pathToFileURL(path.join(raiz, "evidencias", "20261203_CP-12_lighthouse", "paciente_home_movil.report.html")).href,
    );
    await pagina.waitForSelector(".lh-metrics-container, .lh-metric", { timeout: 30000 });
    await pagina.waitForTimeout(1500); // animación de los indicadores
    const caja = await pagina.evaluate(() => {
      const fin = document.querySelector(".lh-metrics-container") ?? document.querySelector(".lh-metric");
      const r = fin.getBoundingClientRect();
      return Math.ceil(r.bottom + window.scrollY + 24);
    });
    await pagina.screenshot({
      path: path.join(salida, "fig_G9_lighthouse_paciente_movil.png"),
      clip: { x: 0, y: 0, width: 1000, height: Math.min(caja, 1800) },
    });
    await pagina.close();
  }
} finally {
  await navegador.close();
}
console.log("Capturas guardadas en", salida);
