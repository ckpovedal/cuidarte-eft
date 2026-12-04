// CP-09 · Compatibilidad de navegadores y diseño responsivo (NFR-COMPAT-1 y NFR-COMPAT-2)
// Navegadores: Google Chrome y Microsoft Edge (motor Blink, protocolo CDP) y Mozilla Firefox (motor Gecko, WebDriver BiDi
// nativo desde Firefox 129). No requiere dependencias: usa los navegadores instalados y el WebSocket de Node.
//
// Uso (raíz del repositorio, Cuidarte+ levantado):
//   node --env-file=qa/.env qa/cp09-compatibilidad.mjs
// En cada navegador: login por el formulario real (paciente y luego médico) y recorrido de las páginas principales en
// escritorio (1366×768), tablet (768×1024) y móvil (390×844). Por página: contenido visible, sin desborde horizontal,
// errores de JavaScript y una captura. Evidencia: evidencias/AAAAMMDD_CP-09_compatibilidad/ (sin tokens ni contraseñas).

import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const front = (process.env.FRONTEND_URL || "http://localhost:3334").replace(/\/+$/, "");
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(front)) throw new Error("Solo se prueba la instalación local");
const cuentas = {
  paciente: [process.env.QA_PACIENTE_A_USER, process.env.QA_PACIENTE_A_PASS],
  medico: [process.env.QA_MEDICO_USER, process.env.QA_MEDICO_PASS],
};
for (const [rol, [u, p]] of Object.entries(cuentas)) if (!u || !p) throw new Error(`Faltan credenciales de ${rol} en qa/.env`);

const PF = process.env.ProgramFiles, PF86 = process.env["ProgramFiles(x86)"];
const todos = [
  { id: "chrome", motor: "Blink", proto: "cdp", puerto: 9301, exe: `${PF}\\Google\\Chrome\\Application\\chrome.exe` },
  { id: "edge", motor: "Blink", proto: "cdp", puerto: 9302, exe: `${PF86}\\Microsoft\\Edge\\Application\\msedge.exe` },
  { id: "firefox", motor: "Gecko", proto: "bidi", puerto: 9303, exe: `${PF}\\Mozilla Firefox\\firefox.exe` },
];
// CP09_NAVEGADORES=chrome,firefox limita la corrida (por defecto, los tres)
const filtro = (process.env.CP09_NAVEGADORES || "").split(",").map((s) => s.trim()).filter(Boolean);
const navegadores = filtro.length ? todos.filter((n) => filtro.includes(n.id)) : todos;
const vistas = { escritorio: [1366, 768], tablet: [768, 1024], movil: [390, 844] };
const recorridos = { paciente: ["/home", "/mis-resultados"], medico: ["/pacientes", "/examenes"] };

const fecha = new Date().toISOString().slice(0, 10).replaceAll("-", "");
// CP09_SALIDA permite guardar en otra carpeta (por ejemplo, para el complemento de tamaño de fuente de CP-12)
const dir = process.env.CP09_SALIDA || `evidencias/${fecha}_CP-09_compatibilidad`;
await fs.mkdir(dir, { recursive: true });
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- Conexión genérica por WebSocket (CDP y BiDi comparten el formato id/method/params) ----------
async function conectar(url, alEvento) {
  const ws = new WebSocket(url);
  await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = () => mal(new Error(`No se pudo conectar a ${url}`)); });
  let n = 0;
  const pendientes = new Map();
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pendientes.has(m.id)) { const { ok, mal } = pendientes.get(m.id); pendientes.delete(m.id);
      (m.error || m.type === "error") ? mal(new Error(JSON.stringify(m.error ?? m.message))) : ok(m.result); }
    else if (m.method) alEvento(m.method, m.params);
  };
  const enviar = (method, params = {}) => new Promise((ok, mal) => { const id = ++n; pendientes.set(id, { ok, mal });
    ws.send(JSON.stringify({ id, method, params })); });
  return { enviar, cerrar: () => ws.close() };
}

// ---------- Adaptadores: misma interfaz para CDP (Chrome/Edge) y BiDi (Firefox) ----------
async function abrirCDP(nav, errores) {
  let objetivos = [];
  for (let i = 0; i < 40 && !objetivos.some((t) => t.type === "page"); i++) {
    try { objetivos = await (await fetch(`http://127.0.0.1:${nav.puerto}/json`)).json(); } catch { await espera(250); }
  }
  const pagina = objetivos.find((t) => t.type === "page");
  if (!pagina) throw new Error(`${nav.id}: no se encontró una pestaña`);
  const c = await conectar(pagina.webSocketDebuggerUrl, (m, p) => {
    if (m === "Runtime.exceptionThrown") errores.push({ tipo: "excepción", texto: p.exceptionDetails?.exception?.description?.split("\n")[0] ?? p.exceptionDetails?.text });
    if (m === "Runtime.consoleAPICalled" && p.type === "error") errores.push({ tipo: "console.error", texto: p.args?.map((a) => a.value ?? a.description).join(" ").slice(0, 200) });
  });
  await c.enviar("Runtime.enable"); await c.enviar("Page.enable");
  return {
    ir: (url) => c.enviar("Page.navigate", { url }),
    evaluar: async (expr) => (await c.enviar("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.value,
    vista: ([w, h]) => c.enviar("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 800 }),
    captura: async () => (await c.enviar("Page.captureScreenshot", { format: "png" })).data,
    version: async () => (await (await fetch(`http://127.0.0.1:${nav.puerto}/json/version`)).json()).Browser,
    cerrar: c.cerrar,
  };
}

async function abrirBiDi(nav, errores) {
  let c;
  for (let i = 0; i < 60 && !c; i++) { try { c = await conectar(`ws://127.0.0.1:${nav.puerto}/session`, (m, p) => {
    if (m === "log.entryAdded" && p.level === "error") errores.push({ tipo: p.type === "javascript" ? "excepción" : "console.error", texto: String(p.text).slice(0, 200) });
  }); } catch { await espera(500); } }
  if (!c) throw new Error("firefox: WebDriver BiDi no respondió");
  const sesion = await c.enviar("session.new", { capabilities: {} });
  await c.enviar("session.subscribe", { events: ["log.entryAdded"] });
  const ctx = (await c.enviar("browsingContext.getTree", {})).contexts[0].context;
  return {
    ir: (url) => c.enviar("browsingContext.navigate", { context: ctx, url, wait: "complete" }),
    evaluar: async (expr) => {
      // script.evaluate no admite await en el nivel superior: se envuelve en una función asíncrona
      const r = await c.enviar("script.evaluate", { expression: `(async () => JSON.stringify(await (${expr})))()`, target: { context: ctx }, awaitPromise: true });
      return r.type === "success" && r.result?.value !== undefined ? JSON.parse(r.result.value) : undefined;
    },
    vista: ([w, h]) => c.enviar("browsingContext.setViewport", { context: ctx, viewport: { width: w, height: h } }),
    captura: async () => (await c.enviar("browsingContext.captureScreenshot", { context: ctx })).data,
    version: async () => `Firefox/${sesion.capabilities.browserVersion}`,
    cerrar: async () => { try { await c.enviar("session.end", {}); } catch {} c.cerrar(); },
  };
}

// ---------- Acciones comunes ----------
async function cargar(b, url) {
  await b.ir(url);
  for (let i = 0; i < 40; i++) { if ((await b.evaluar("document.readyState")) === "complete") break; await espera(250); }
  await espera(2000); // la SPA consulta la API después de cargar
}

async function loginUI(b, rol) {
  const [usuario, clave] = cuentas[rol];
  await b.evaluar("(localStorage.clear(), true)");
  await cargar(b, `${front}/login`);
  const formulario = await b.evaluar("!!document.querySelector('input[name=nombre_usuario]') && !!document.querySelector('[data-testid=button-login]')");
  if (!formulario) return { ok: false, motivo: "No se encontró el formulario de login" };
  // Escribir como lo haría una persona (setter nativo + evento input, compatible con Formik/React) y enviar
  await b.evaluar(`(() => {
    const poner = (sel, val) => { const el = document.querySelector(sel);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('blur', { bubbles: true })); };
    poner('input[name=nombre_usuario]', ${JSON.stringify(usuario)});
    poner('input[name=password]', ${JSON.stringify(clave)});
    setTimeout(() => document.querySelector('[data-testid=button-login]').click(), 300);
    return true; })()`);
  for (let i = 0; i < 40; i++) {
    await espera(250);
    const estado = await b.evaluar("({ ruta: location.pathname, sesion: !!localStorage.getItem('token') })");
    if (estado?.sesion && estado.ruta !== "/login") return { ok: true, ruta: estado.ruta };
  }
  return { ok: false, motivo: "La interfaz no inició sesión en 10 s" };
}

const inspeccion = `({
  ruta: location.pathname,
  anchoVentana: window.innerWidth,
  anchoDocumento: document.documentElement.scrollWidth,
  desborde: document.documentElement.scrollWidth > window.innerWidth + 1,
  caracteresVisibles: (document.body.innerText || '').trim().length,
  titulo: (document.querySelector('h1,h2,h3,h4,h5') || {}).innerText || '',
  // Tamaño de fuente del texto visible (ERS 3.1.1: mínimo 12 px)
  ...(() => { const chicos = []; let min = Infinity;
    for (const el of document.body.querySelectorAll('*')) {
      const propio = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!propio || !el.getClientRects().length) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
      const px = parseFloat(cs.fontSize); if (px < min) min = px;
      if (px < 12 && chicos.length < 5) chicos.push(el.tagName.toLowerCase() + ' ' + px + 'px: ' + el.textContent.trim().slice(0, 40)); }
    return { fuenteMinimaPx: min === Infinity ? null : min, textosMenoresA12: chicos }; })()
})`;

// ---------- Ejecución ----------
const resultados = { ejecutado: new Date().toISOString(), frontend: front, navegadores: [] };
for (const nav of navegadores) {
  const reg = { navegador: nav.id, motor: nav.motor, version: null, login: {}, paginas: [], errores: [] };
  resultados.navegadores.push(reg);
  const perfil = await fs.mkdtemp(path.join(os.tmpdir(), `cp09-${nav.id}-`));
  const args = nav.proto === "cdp"
    ? [`--remote-debugging-port=${nav.puerto}`, `--user-data-dir=${perfil}`, "--headless=new", "--no-first-run", "--no-default-browser-check", "about:blank"]
    : ["--remote-debugging-port", String(nav.puerto), "-profile", perfil, "-no-remote", "-headless", "about:blank"];
  const proc = spawn(nav.exe, args, { stdio: "ignore" });
  const errores = [];
  let b;
  try {
    b = nav.proto === "cdp" ? await abrirCDP(nav, errores) : await abrirBiDi(nav, errores);
    reg.version = await b.version();
    console.log(`\n== ${nav.id} (${reg.version}) ==`);

    // Página pública
    for (const [vista, tam] of Object.entries(vistas)) {
      await b.vista(tam); errores.length = 0;
      await cargar(b, `${front}/login`);
      const info = await b.evaluar(inspeccion);
      await fs.writeFile(`${dir}/${nav.id}_publico_login_${vista}.png`, Buffer.from(await b.captura(), "base64"));
      reg.paginas.push({ rol: "publico", pagina: "/login", vista, ...info, errores: [...errores] });
    }
    // Roles con sesión iniciada por la interfaz
    for (const [rol, rutas] of Object.entries(recorridos)) {
      await b.vista(vistas.escritorio); errores.length = 0;
      reg.login[rol] = await loginUI(b, rol);
      console.log(`  login ${rol}: ${reg.login[rol].ok ? "OK → " + reg.login[rol].ruta : "FALLA: " + reg.login[rol].motivo}`);
      if (!reg.login[rol].ok) continue;
      for (const ruta of rutas) for (const [vista, tam] of Object.entries(vistas)) {
        await b.vista(tam); errores.length = 0;
        await cargar(b, `${front}${ruta}`);
        const info = await b.evaluar(inspeccion);
        await fs.writeFile(`${dir}/${nav.id}_${rol}_${ruta.slice(1)}_${vista}.png`, Buffer.from(await b.captura(), "base64"));
        reg.paginas.push({ rol, pagina: ruta, vista, ...info, errores: [...errores] });
      }
    }
  } catch (e) {
    reg.fallaHerramienta = e.message;
    console.log(`  ERROR de herramienta en ${nav.id}: ${e.message}`);
  } finally {
    try { await b?.cerrar(); } catch {}
    try { execFileSync("taskkill", ["/PID", String(proc.pid), "/T", "/F"], { stdio: "ignore" }); } catch {}
    await espera(1500);
    await fs.rm(perfil, { recursive: true, force: true }).catch(() => {});
  }
  for (const p of reg.paginas) {
    const marca = [p.desborde ? "DESBORDE" : "", p.caracteresVisibles < 30 ? "SIN-CONTENIDO" : "", p.ruta !== p.pagina ? `REDIRIGE→${p.ruta}` : "",
      p.errores.length ? `${p.errores.length} error(es) JS` : ""].filter(Boolean).join(" ");
    console.log(`  ${p.rol.padEnd(8)} ${p.pagina.padEnd(16)} ${p.vista.padEnd(10)} ancho ${String(p.anchoDocumento).padStart(4)}/${String(p.anchoVentana).padEnd(4)} ${marca || "ok"}`);
  }
}

// Evidencia (sin credenciales: el JSON solo guarda rutas, medidas y mensajes de error)
await fs.writeFile(`${dir}/resultados.json`, JSON.stringify(resultados, null, 2));
const filas = [["navegador", "version", "rol", "pagina", "vista", "ancho_documento", "ancho_ventana", "desborde", "contenido_visible", "ruta_final", "errores_js"]];
for (const r of resultados.navegadores) for (const p of r.paginas)
  filas.push([r.navegador, r.version, p.rol, p.pagina, p.vista, p.anchoDocumento, p.anchoVentana, p.desborde, p.caracteresVisibles >= 30, p.ruta, p.errores.length]);
await fs.writeFile(`${dir}/resumen.csv`, "﻿" + filas.map((f) => f.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(";")).join("\n"));
console.log(`\nEvidencia: ${dir}`);
