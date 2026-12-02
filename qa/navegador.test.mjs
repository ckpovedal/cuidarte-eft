// FUN-01 · Recorrido de la interfaz en el navegador por rol, página de ayuda y mensajes de error.
// Requerimientos: RF-2, RF-3, NFR-USAB-3 (ayuda) y NFR-USAB-4 (mensajes de error comprensibles).
// Adaptado de referencia_ep3/tests/browser.smoke.mjs a la interfaz nueva.
//
// Requisitos: Cuidarte+ levantado, Google Chrome instalado y @playwright/test instalado en qa/
//   (cd qa && npm install --save-dev @playwright/test). Usa el Chrome del equipo; no descarga navegadores.
// Ejecución (desde la raíz del repositorio, en cmd):
//   node --env-file=qa/.env --test qa/navegador.test.mjs
//
// qa/.env (NO se versiona): FRONTEND_URL (por defecto http://localhost:3334), QA_ADMIN_USER/PASS,
//   QA_MEDICO_USER/PASS, QA_PACIENTE_A_USER/PASS.
//
// Efectos sobre los datos: solo lectura (inicios de sesión y navegación). Genera eventos de auditoría de login.
// Evidencia: evidencias/AAAAMMDD_FUN-01_navegador.json y capturas en evidencias/capturas/AAAAMMDD_FUN-01_*.png.
// No se guardan tokens, contraseñas ni cuerpos de respuestas.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium } from "@playwright/test";

const env = process.env;
const base = (env.FRONTEND_URL || "http://localhost:3334").replace(/\/+$/, "");
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) {
  throw new Error("FRONTEND_URL debe apuntar a la instalación local. No se abrió el navegador.");
}
const cuentas = {
  paciente: [env.QA_PACIENTE_A_USER, env.QA_PACIENTE_A_PASS],
  medico: [env.QA_MEDICO_USER, env.QA_MEDICO_PASS],
  admin: [env.QA_ADMIN_USER, env.QA_ADMIN_PASS],
};
const faltan = Object.entries(cuentas).filter(([, [u, p]]) => !u || !p).map(([k]) => k);
if (faltan.length) throw new Error(`Faltan credenciales en qa/.env: ${faltan.join(", ")}. No se abrió el navegador.`);

const hoy = new Date().toISOString().slice(0, 10).replaceAll("-", "");
const dirCapturas = "evidencias/capturas";

// Pantallas del menú (components/Layout.jsx) y su título visible.
const PANTALLAS = {
  inicio: { ruta: "/home", titulo: /Bienvenido/ },
  pacientes: { ruta: "/pacientes", titulo: /Gestión de Pacientes/ },
  examenes: { ruta: "/examenes", titulo: /Exámenes Médicos/ },
  misResultados: { ruta: "/mis-resultados", titulo: /Mis Resultados Médicos/ },
  auditoria: { ruta: "/auditoria", titulo: /Auditoría/ },
  usuarios: { ruta: "/usuarios", titulo: /Gestión de Usuarios/ },
  ayuda: { ruta: "/ayuda", titulo: /Centro de Ayuda/ },
  acercaDe: { ruta: "/acerca-de", titulo: /Acerca de/ },
  privacidad: { ruta: "/politica-privacidad", titulo: /Política de Privacidad/ },
  terminos: { ruta: "/terminos-uso", titulo: /Términos de Uso/ },
};
const COMUNES = ["inicio", "ayuda", "acercaDe", "privacidad", "terminos"];
// Pantallas permitidas por rol según el menú del ERS y de Layout.jsx.
const PERMITIDAS = {
  paciente: [...COMUNES, "examenes", "misResultados"],
  medico: [...COMUNES, "pacientes", "examenes"],
  admin: [...COMUNES, "pacientes", "examenes", "auditoria", "usuarios"],
};
// Opciones de menú esperadas por rol (roles de cada ítem en components/Layout.jsx; el enlace tiene aria-label "Ir a <opción>").
const MENU = {
  paciente: ["Exámenes Médicos", "Mis Resultados"],
  medico: ["Pacientes", "Exámenes Médicos"],
  admin: ["Pacientes", "Exámenes Médicos", "Auditoría", "Usuarios"],
};
const RESTRINGIDAS = {
  paciente: ["pacientes", "auditoria", "usuarios"],
  medico: ["auditoria", "usuarios"],
  admin: [],
};
// Texto exacto de components/RoleGuard.jsx (Términos de Uso menciona "uso no autorizado" y no debe contar)
const NO_AUTORIZADO = /^No autorizado \(solo/;

// ---------- Evidencia ----------
const evidencia = { base, ejecutado: new Date().toISOString(), node: process.version, casos: {} };
const pasos = (clave) => (evidencia.casos[clave] ??= { pasos: [], estado: "Pendiente" }).pasos;

let browser;
test.before(async () => {
  await fs.mkdir(dirCapturas, { recursive: true });
  browser = await chromium.launch({ channel: "chrome", headless: true });
});
test.after(async () => {
  await browser?.close();
  const ruta = `evidencias/${hoy}_FUN-01_navegador.json`;
  await fs.writeFile(ruta, JSON.stringify(evidencia, null, 2));
  console.log(`Evidencia: ${ruta}`);
});

// Abre un contexto limpio y registra errores de JavaScript y respuestas 5xx de la API.
async function nuevaPagina(clave) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await context.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(`JS: ${e.message}`));
  page.on("response", (r) => {
    if (r.status() >= 500) errores.push(`HTTP ${r.status()} ${new URL(r.url()).pathname}`);
  });
  return { context, page, errores };
}

async function captura(page, nombre) {
  const ruta = `${dirCapturas}/${hoy}_FUN-01_${nombre}.png`;
  await page.screenshot({ path: ruta, fullPage: true });
  return ruta;
}

async function iniciarSesion(page, usuario, clave) {
  await page.goto(`${base}/login`);
  await page.getByTestId("input-nombre-usuario").fill(usuario);
  await page.getByTestId("input-password").fill(clave);
  await page.getByTestId("button-login").click();
}

// Visita una pantalla y devuelve lo observado (sin datos personales).
async function visitar(page, errores, nombre) {
  const { ruta, titulo } = PANTALLAS[nombre];
  const antes = errores.length;
  await page.goto(`${base}${ruta}`);
  await page.waitForLoadState("networkidle").catch(() => {});
  const url = new URL(page.url()).pathname;
  // Se busca un encabezado (no el texto del menú, que repite "Exámenes Médicos" o "Auditoría")
  const tieneTitulo = await page.getByRole("heading", { name: titulo }).first().isVisible().catch(() => false);
  const bloqueada = await page.getByText(NO_AUTORIZADO).first().isVisible().catch(() => false);
  return { pantalla: nombre, ruta, url, tieneTitulo, bloqueada, errores: errores.slice(antes) };
}

// ---------- Recorrido por rol ----------
for (const rol of ["paciente", "medico", "admin"]) {
  test(`FUN-01 recorrido como ${rol}`, async (t) => {
    const clave = `recorrido_${rol}`;
    const reg = pasos(clave);
    const fallas = [];
    const { context, page, errores } = await nuevaPagina(clave);
    try {
      const [usuario, pass] = cuentas[rol];
      await iniciarSesion(page, usuario, pass);
      const entro = await page.waitForURL(/\/home$/, { timeout: 10000 }).then(() => true, () => false);
      reg.push({ paso: "login", url: new URL(page.url()).pathname, ok: entro });
      if (!entro) fallas.push("no llegó a /home tras el login");

      // Menú visible según el rol: se espera a que cargue la barra "Navegación principal" y se leen sus enlaces
      const nav = page.getByRole("navigation", { name: "Navegación principal" });
      await nav.waitFor({ timeout: 10000 }).catch(() => {});
      await page.waitForLoadState("networkidle").catch(() => {});
      const enlaces = await nav.locator("a[aria-label^='Ir a ']")
        .evaluateAll((as) => as.map((a) => a.getAttribute("aria-label").slice(5)))
        .catch(() => []);
      const menu = {};
      for (const etiqueta of ["Pacientes", "Exámenes Médicos", "Mis Resultados", "Auditoría", "Usuarios"]) {
        menu[etiqueta] = enlaces.includes(etiqueta);
      }
      const esperado = MENU[rol];
      const sobran = Object.keys(menu).filter((m) => menu[m] && !esperado.includes(m));
      const faltanMenu = esperado.filter((m) => !menu[m]);
      reg.push({ paso: "menu", enlacesLeidos: enlaces, visibles: menu, esperado, ok: !sobran.length && !faltanMenu.length, captura: await captura(page, `${rol}_inicio`) });
      if (sobran.length || faltanMenu.length) fallas.push(`menú: sobran [${sobran}] faltan [${faltanMenu}]`);

      for (const nombre of PERMITIDAS[rol]) {
        const r = await visitar(page, errores, nombre);
        r.captura = await captura(page, `${rol}_${nombre}`);
        r.ok = r.url === PANTALLAS[nombre].ruta && r.tieneTitulo && !r.bloqueada && r.errores.length === 0;
        reg.push(r);
        if (!r.ok) fallas.push(`${nombre}: ${r.tieneTitulo ? "" : "sin título; "}${r.bloqueada ? "bloqueada; " : ""}${r.errores.join(", ")}`.replace(/[; ]+$/, ""));
      }

      for (const nombre of RESTRINGIDAS[rol]) {
        const r = await visitar(page, errores, nombre);
        r.captura = await captura(page, `${rol}_restringida_${nombre}`);
        // Esperado: la interfaz bloquea o redirige, y no muestra la pantalla
        r.ok = r.bloqueada || (r.url !== PANTALLAS[nombre].ruta) || !r.tieneTitulo;
        r.tipo = "acceso directo por URL a pantalla no permitida";
        reg.push(r);
        if (!r.ok) fallas.push(`${nombre}: el rol ${rol} ve la pantalla al entrar por URL`);
      }
    } finally {
      await context.close();
    }
    evidencia.casos[clave].estado = fallas.length ? "Fallido" : "Aprobado";
    evidencia.casos[clave].fallas = fallas;
    assert.deepEqual(fallas, [], fallas.join(" | "));
  });
}

// ---------- Mensajes de error (NFR-USAB-4) ----------
test("FUN-01 mensajes de error en el login", async () => {
  const clave = "mensajes_error";
  const reg = pasos(clave);
  const fallas = [];
  const { context, page } = await nuevaPagina(clave);
  try {
    // 1) Formulario vacío: validación en el cliente
    await page.goto(`${base}/login`);
    await page.getByTestId("button-login").click();
    const vacio = {
      usuario: await page.getByText("El nombre de usuario es requerido").isVisible().catch(() => false),
      clave: await page.getByText("La contraseña es requerida").isVisible().catch(() => false),
    };
    reg.push({ paso: "formulario vacío", mensajes: vacio, captura: await captura(page, "error_formulario_vacio") });
    if (!vacio.usuario || !vacio.clave) fallas.push("formulario vacío sin mensajes de campo");

    // 2) Credenciales incorrectas: mensaje comprensible y sin revelar si el usuario existe
    await iniciarSesion(page, cuentas.paciente[0], "Incorrecta-FUN01");
    // .first(): la interfaz muestra el aviso dos veces y Playwright exige un único elemento
    const toast = page.getByText("Credenciales inválidas").first();
    const visible = await toast.waitFor({ timeout: 5000 }).then(() => true, () => false);
    const url = new URL(page.url()).pathname;
    reg.push({ paso: "credenciales incorrectas", mensaje: visible ? "Credenciales inválidas" : null, avisosEnPantalla: await page.getByText("Credenciales inválidas").count(), url, captura: await captura(page, "error_credenciales") });
    if (!visible) fallas.push("sin mensaje ante credenciales incorrectas");
    if (url !== "/login") fallas.push("salió de /login con credenciales incorrectas");
  } finally {
    await context.close();
  }
  evidencia.casos[clave].estado = fallas.length ? "Fallido" : "Aprobado";
  evidencia.casos[clave].fallas = fallas;
  assert.deepEqual(fallas, [], fallas.join(" | "));
});
