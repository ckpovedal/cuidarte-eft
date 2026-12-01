import { chromium } from "@playwright/test";
import fs from "node:fs/promises";

// Validar la contraseña antes de iniciar Chrome
const password = process.env.TEST_PASSWORD;

if (!password) {
  throw new Error("Debe configurarse TEST_PASSWORD para ejecutar QA.");
}
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await fs.mkdir("evidencias", { recursive: true });
try {
  await page.goto("https://localhost:18443");
  await page.getByLabel("Nombre de usuario o correo").fill("qa.doctor");
  await page
    .getByLabel("Contraseña", { exact: true })
    .fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page
    .getByRole("heading", { name: "Una mirada a tu centro de salud" })
    .waitFor();
  await page.screenshot({
    path: "evidencias/inicio-desktop.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Ver pacientes", exact: false })
    .click();
  await page.getByRole("button").filter({ hasText: "Paciente QA Alfa" }).click();
  await page
    .getByRole("heading", { name: "Exámenes médicos", exact: true })
    .waitFor();
  await page.getByRole("button", { name: "Registrar examen" }).click();
  await page.getByLabel("Tipo de examen").fill("Control visual Chrome");
  await page.getByRole("button", { name: "Guardar examen" }).click();
  await page
    .getByRole("heading", { name: "Control visual Chrome", exact: true })
    .waitFor();
  await page.screenshot({
    path: "evidencias/ficha-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "evidencias/ficha-movil-chrome.png",
    fullPage: true,
  });
  const noOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth <= innerWidth,
  );
  if (!noOverflow)
    throw new Error("Desbordamiento horizontal en viewport móvil");
  await page
    .getByRole("article")
    .filter({ hasText: "Control visual Chrome" })
    .getByRole("button", { name: "Eliminar", exact: true })
    .click();
  await page.getByRole("button", { name: "Confirmar", exact: true }).click();
  await page
    .getByRole("heading", { name: "Control visual Chrome", exact: true })
    .waitFor({ state: "detached" });
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.getByRole("button", { name: "Iniciar sesión" }).waitFor();
  if (errors.length) throw new Error(errors.join("\n"));
  await fs.writeFile(
    "evidencias/browser-smoke.json",
    JSON.stringify(
      {
        executedAt: new Date().toISOString(),
        browser: await browser.version(),
        engine: "Chromium, canal Chrome local",
        viewports: [
          [1440, 1000],
          [390, 844],
        ],
        horizontalOverflow: false,
        errors,
        passed: true,
        scope:
          "Smoke de un navegador; no representa CP-09 completo ni evaluación humana CP-08",
      },
      null,
      2,
    ),
  );
  console.log(
    "Smoke Chrome aprobado: login, ficha, alta/baja examen, móvil sin overflow, logout.",
  );
} catch (error) {
  await page.screenshot({
    path: "evidencias/browser-smoke-error.png",
    fullPage: true,
  }).catch(() => {});

  console.error("URL actual:", page.url());
  console.error("Título:", await page.title().catch(() => ""));
  console.error(
    "Contenido visible:",
    (await page.locator("body").innerText().catch(() => "")).slice(0, 3000)
  );

  throw error;
} finally {
  await browser.close();
}
