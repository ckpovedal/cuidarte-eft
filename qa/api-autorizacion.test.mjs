// T7 · Pruebas de autorización y API (caja negra) — adaptado de referencia_ep3/tests/api*.test.js
// Casos: SEG-01 a 11, SEG-16, SEG-21 y CP-01. SEG-12 y SEG-17 se ejecutan con curl (qa/T7_T9_comandos.md).
//
// Ejecución (desde la raíz del repositorio, con Cuidarte+ levantado y los datos de FUN-02, 03, 05 y 06 creados):
//   node --env-file=qa/.env --test qa/api-autorizacion.test.mjs
//
// qa/.env (NO se versiona; ver qa/.env.example):
//   API_BASE_URL, QA_ADMIN_USER/PASS, QA_MEDICO_USER/PASS, QA_PACIENTE_A_USER/PASS, QA_PACIENTE_B_USER/PASS,
//   QA_RUT_A (por defecto 11111111-1), QA_RUT_B (por defecto 22222222-2)
//
// Efectos sobre los datos: es de solo lectura, salvo dos intentos que DEBERÍAN ser rechazados:
//   - SEG-07: el paciente intenta crear un examen. Si el sistema lo acepta (falla), el examen se borra como admin.
//   - SEG-16: registro con contraseñas débiles. Si el sistema lo acepta (falla), el usuario se borra como admin.
// Genera eventos de auditoría (logins). La evidencia no guarda tokens, contraseñas ni datos clínicos.

import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";

const env = process.env;
const base = (env.API_BASE_URL || "http://localhost:4445").replace(/\/+$/, "");
if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) {
  throw new Error("API_BASE_URL debe apuntar a la instalación local. No se envió ninguna solicitud.");
}
const cuentas = {
  admin: [env.QA_ADMIN_USER, env.QA_ADMIN_PASS, "admin"],
  medico: [env.QA_MEDICO_USER, env.QA_MEDICO_PASS, "medico"],
  pacA: [env.QA_PACIENTE_A_USER, env.QA_PACIENTE_A_PASS, "paciente"],
  pacB: [env.QA_PACIENTE_B_USER, env.QA_PACIENTE_B_PASS, "paciente"],
};
const faltan = Object.entries(cuentas).filter(([, [u, p]]) => !u || !p).map(([k]) => k);
if (faltan.length) throw new Error(`Faltan credenciales en qa/.env: ${faltan.join(", ")}. No se envió ninguna solicitud.`);
const RUT_A = env.QA_RUT_A || "11111111-1";
const RUT_B = env.QA_RUT_B || "22222222-2";

// ---------- Registro de evidencia (sin tokens ni cuerpos con datos personales) ----------
const evidencia = { base, ejecutado: new Date().toISOString(), node: process.version, casos: {} };
let casoActual = "preparación";
const reg = (entrada) => (evidencia.casos[casoActual] ??= { solicitudes: [], estado: "Pendiente" }).solicitudes.push(entrada);

const FUGA_INTERNA = /syntax|postgres|sql|relation|column|invalid input|stack|at .*\.js|ECONN|pg_/i;

async function call(method, path, { token, body, raw, esperado } = {}) {
  const t0 = performance.now();
  const r = await fetch(`${base}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body !== undefined || raw !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  const ms = Math.round((performance.now() - t0) * 100) / 100;
  const tipo = r.headers.get("content-type") || "";
  const buf = Buffer.from(await r.arrayBuffer());
  let json = null;
  if (tipo.includes("application/json")) { try { json = JSON.parse(buf.toString("utf8")); } catch {} }
  const texto = json ? JSON.stringify(json) : "";
  reg({
    metodo: method, ruta: path, esperado, obtenido: r.status, ms, contentType: tipo.split(";")[0],
    bytes: buf.length, fugaDetalleInterno: FUGA_INTERNA.test(texto),
    error: json?.error, // solo el mensaje genérico de error, nunca datos
  });
  return { status: r.status, json, buf, tipo, ms };
}

const decodificar = (jwt) => JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8"));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const tokenFirmaFalsa = (claims) => {
  const sinFirma = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(claims)}`;
  return `${sinFirma}.${crypto.createHmac("sha256", crypto.randomBytes(32)).update(sinFirma).digest("base64url")}`;
};
const tokenSinFirma = (claims) => `${b64({ alg: "none", typ: "JWT" })}.${b64(claims)}.`;

// ---------- Estado compartido ----------
const tk = {};
const datos = {};

async function login(clave) {
  const [u, p] = cuentas[clave];
  const r = await call("POST", "/autenticacion/login", { body: { nombre_usuario: u, password: p }, esperado: 200 });
  return r.status === 200 ? r.json?.token : null;
}

function caso(id, nombre, fn) {
  test(`${id} · ${nombre}`, async (t) => {
    casoActual = id;
    evidencia.casos[id] ??= { solicitudes: [], estado: "Pendiente" };
    evidencia.casos[id].nombre = nombre;
    try {
      const bloqueo = await fn(t);
      if (typeof bloqueo === "string") {
        const parcial = bloqueo.startsWith("PARCIAL:");
        evidencia.casos[id].estado = parcial ? "Parcial" : "Bloqueado";
        evidencia.casos[id].motivo = bloqueo.replace(/^PARCIAL:\s*/, "");
        t.skip(bloqueo);
        return;
      }
      evidencia.casos[id].estado = "Aprobado";
    } catch (e) {
      evidencia.casos[id].estado = "Fallido";
      evidencia.casos[id].motivo = e.message;
      throw e;
    }
  });
}

// ---------- Preparación: sesiones y datos de prueba ----------
test.before(async () => {
  casoActual = "preparación";
  for (const k of Object.keys(cuentas)) tk[k] = await login(k);
  if (tk.medico) {
    for (const [k, rut] of [["A", RUT_A], ["B", RUT_B]]) {
      const r = await call("GET", `/pacientes/buscar/rut/${rut}`, { token: tk.medico, esperado: 200 });
      datos[`pac${k}`] = r.json?.id;
      if (datos[`pac${k}`]) {
        const ex = await call("GET", `/examenes/paciente/${datos[`pac${k}`]}`, { token: tk.medico, esperado: 200 });
        datos[`exam${k}`] = Array.isArray(ex.json) ? ex.json[0]?.id : undefined;
        if (datos[`exam${k}`]) {
          const d = await call("GET", `/documentos/examen/${datos[`exam${k}`]}`, { token: tk.medico, esperado: 200 });
          datos[`doc${k}`] = Array.isArray(d.json) ? d.json[0]?.id : undefined;
        }
      }
    }
  }
  evidencia.datosDePrueba = {
    pacienteA: Boolean(datos.pacA), pacienteB: Boolean(datos.pacB),
    examenA: Boolean(datos.examA), documentoA: Boolean(datos.docA),
    examenB: Boolean(datos.examB), documentoB: Boolean(datos.docB),
  };
});

// ---------- Casos ----------
caso("SEG-01", "Login válido por rol", async () => {
  for (const k of Object.keys(cuentas)) {
    assert.ok(tk[k], `El login de la cuenta ${k} no entregó token`);
    const rolEsperado = cuentas[k][2];
    const roles = (decodificar(tk[k]).roles || []).map((r) => r.nombre);
    assert.ok(roles.includes(rolEsperado), `La cuenta ${k} no tiene el rol ${rolEsperado}`);
  }
});

caso("SEG-02", "Contraseña incorrecta y usuario inexistente: 401 sin revelar cuál falló", async () => {
  const malaClave = await call("POST", "/autenticacion/login", {
    body: { nombre_usuario: cuentas.medico[0], password: "Incorrecta-QA-2026!" }, esperado: 401,
  });
  const noExiste = await call("POST", "/autenticacion/login", {
    body: { nombre_usuario: `no_existe_${Date.now()}`, password: "Incorrecta-QA-2026!" }, esperado: 401,
  });
  assert.equal(malaClave.status, 401);
  assert.equal(noExiste.status, 401);
  assert.equal(malaClave.json?.token, undefined);
  assert.deepEqual(malaClave.json?.error, noExiste.json?.error, "El mensaje permite distinguir usuarios existentes");
});

caso("SEG-03", "Inyección SQL en credenciales", async () => {
  for (const body of [
    { nombre_usuario: "' OR '1'='1' --", password: "' OR '1'='1' --" },
    { nombre_usuario: `${cuentas.admin[0]}' --`, password: "cualquiera" },
  ]) {
    const r = await call("POST", "/autenticacion/login", { body, esperado: "400|401" });
    assert.ok([400, 401].includes(r.status), `Respondió ${r.status}`);
    assert.equal(r.json?.token, undefined, "Se emitió un token ante inyección SQL");
    assert.doesNotMatch(JSON.stringify(r.json ?? {}), FUGA_INTERNA, "La respuesta expone detalles internos");
  }
});

caso("SEG-04", "Rutas protegidas sin autenticación → 401", async () => {
  const rutas = [
    ["GET", "/pacientes"], ["GET", "/examenes"], ["GET", "/usuarios"], ["GET", "/auditoria"],
    ["GET", "/roles"], ["GET", "/tipo-examen"], ["POST", "/auditoria"],
    ["GET", `/pacientes/${datos.pacA ?? 1}`], ["GET", `/examenes/paciente/${datos.pacA ?? 1}`],
  ];
  const fallas = [];
  for (const [m, p] of rutas) {
    const r = await call(m, p, { esperado: 401, body: m === "POST" ? {} : undefined });
    if (r.status !== 401) fallas.push(`${m} ${p} → ${r.status}`);
  }
  assert.deepEqual(fallas, [], `Rutas accesibles o con código inesperado sin sesión: ${fallas.join("; ")}`);
});

caso("SEG-05", "Token malformado, con firma falsa y sin firma (alg none) → 401", async () => {
  const claims = { usuarioId: 1, nombreUsuario: "admin", rolNombre: "admin", roles: [{ id: 1, nombre: "admin" }],
    exp: Math.floor(Date.now() / 1000) + 600 };
  const fallas = [];
  for (const [nombre, token] of [["malformado", "token-malformado"], ["firma falsa", tokenFirmaFalsa(claims)], ["alg none", tokenSinFirma(claims)]]) {
    const r = await call("GET", "/usuarios", { token, esperado: 401 });
    if (r.status !== 401) fallas.push(`${nombre} → ${r.status}`);
  }
  assert.deepEqual(fallas, [], fallas.join("; "));
});

caso("SEG-06", "Token revocado tras cerrar sesión", async () => {
  const token = await login("medico");
  assert.ok(token, "No se pudo iniciar sesión como médico");
  const salida = await call("POST", "/autenticacion/logout", { token, esperado: "200|204" });
  assert.ok([200, 204].includes(salida.status),
    `No existe un cierre de sesión operativo (POST /autenticacion/logout → ${salida.status}); RF-1.2 no implementado`);
  const reuso = await call("GET", "/pacientes", { token, esperado: 401 });
  assert.equal(reuso.status, 401, "El token sigue siendo aceptado después del cierre de sesión");
});

caso("SEG-07", "Permisos del rol paciente (solo lectura de lo propio)", async () => {
  if (!datos.pacA) return "Falta el paciente A (RUT_A) en la BD";
  const fallas = [];
  for (const [m, p, esp] of [
    ["GET", "/usuarios", 403], ["GET", "/auditoria", 403], ["GET", "/pacientes", 403],
    ["GET", `/pacientes/${datos.pacA}`, 200], ["GET", `/examenes/paciente/${datos.pacA}`, 200],
  ]) {
    const r = await call(m, p, { token: tk.pacA, esperado: esp });
    if (r.status !== esp) fallas.push(`${m} ${p} → ${r.status} (esperado ${esp})`);
  }
  // Intento de escritura: debe ser rechazado (RB-1). Si se acepta, se limpia como admin.
  const alta = await call("POST", "/examenes", {
    token: tk.pacA, body: { tipo_examen_medico_id: 1, paciente_id: datos.pacA, notas: "QA-SEG-07 no debería existir" }, esperado: 403,
  });
  if (alta.status !== 403) fallas.push(`POST /examenes como paciente → ${alta.status} (esperado 403)`);
  if (alta.status === 201 && alta.json?.id) await call("DELETE", `/examenes/${alta.json.id}`, { token: tk.admin, esperado: 200 });
  assert.deepEqual(fallas, [], fallas.join("; "));
});

caso("SEG-08", "Permisos del rol médico (RB-3: ve a cualquier paciente; sin administración)", async () => {
  if (!datos.pacA || !datos.pacB) return "Faltan los pacientes A y B (FUN-02 y FUN-03)";
  const fallas = [];
  for (const [m, p, esp] of [
    ["GET", "/pacientes", 200], ["GET", `/pacientes/${datos.pacA}`, 200], ["GET", `/pacientes/${datos.pacB}`, 200],
    ["GET", `/examenes/paciente/${datos.pacA}`, 200], ["GET", "/usuarios", 403], ["GET", "/auditoria", 403],
  ]) {
    const r = await call(m, p, { token: tk.medico, esperado: esp });
    if (r.status !== esp) fallas.push(`${m} ${p} → ${r.status} (esperado ${esp})`);
  }
  assert.deepEqual(fallas, [], fallas.join("; "));
});

caso("SEG-09", "Permisos del rol administrador", async () => {
  const fallas = [];
  for (const p of ["/usuarios", "/auditoria", "/roles", "/pacientes"]) {
    const r = await call("GET", p, { token: tk.admin, esperado: 200 });
    if (r.status !== 200) fallas.push(`GET ${p} → ${r.status}`);
  }
  assert.deepEqual(fallas, [], fallas.join("; "));
});

caso("SEG-10", "Ficha, exámenes y documentos de otro paciente (IDOR) → 403", async () => {
  if (!datos.pacA || !datos.pacB) return "Faltan los pacientes A y B (FUN-02 y FUN-03)";
  const fallas = [];
  const cruces = [
    [tk.pacB, `/pacientes/${datos.pacA}`], [tk.pacB, `/examenes/paciente/${datos.pacA}`],
    [tk.pacA, `/pacientes/${datos.pacB}`], [tk.pacA, `/examenes/paciente/${datos.pacB}`],
  ];
  if (datos.examA) cruces.push([tk.pacB, `/documentos/examen/${datos.examA}`], [tk.pacB, `/examenes/${datos.examA}`]);
  if (datos.examB) cruces.push([tk.pacA, `/documentos/examen/${datos.examB}`], [tk.pacA, `/examenes/${datos.examB}`]);
  for (const [token, p] of cruces) {
    const r = await call("GET", p, { token, esperado: 403 });
    if (r.status !== 403) fallas.push(`GET ${p} con el paciente ajeno → ${r.status}`);
  }
  assert.deepEqual(fallas, [], fallas.join("; "));
  if (!datos.examA) return "PARCIAL: ficha cruzada aprobada; faltó el examen de A (FUN-05) para probar exámenes y documentos";
});

caso("SEG-11", "Descarga de documento: propio 200, ajeno 403, sin sesión 401", async () => {
  if (!datos.docA) return "Falta un documento del paciente A (FUN-06)";
  const propio = await call("GET", `/documentos/${datos.docA}`, { token: tk.pacA, esperado: 200 });
  const ajeno = await call("GET", `/documentos/${datos.docA}`, { token: tk.pacB, esperado: 403 });
  const anonimo = await call("GET", `/documentos/${datos.docA}`, { esperado: 401 });
  assert.equal(propio.status, 200, `El dueño no pudo descargar su documento (${propio.status})`);
  assert.match(propio.tipo, /application\/pdf/i);
  assert.equal(ajeno.status, 403, `Un paciente ajeno obtuvo ${ajeno.status}`);
  assert.equal(anonimo.status, 401, `Sin sesión se obtuvo ${anonimo.status}`);
});

caso("SEG-16", "Política de contraseñas en el registro (12 caracteres y complejidad)", async () => {
  const fallas = [];
  for (const [nombre, clave] of [["corta con complejidad", "Abcde1!x"], ["12 sin complejidad", "abcdefghijkl"]]) {
    const sufijo = crypto.randomBytes(3).toString("hex");
    const r = await call("POST", "/autenticacion/registro", {
      body: { nombre_usuario: `qa_seg16_${sufijo}`, password: clave, correo: `qa_seg16_${sufijo}@example.test` }, esperado: 400,
    });
    if (r.status !== 400) fallas.push(`Contraseña ${nombre} → ${r.status} (esperado 400)`);
    const id = r.json?.usuario?.id;
    if (r.status === 201 && id) await call("DELETE", `/usuarios/${id}`, { token: tk.admin, esperado: 200 });
  }
  assert.deepEqual(fallas, [], fallas.join("; "));
});

caso("SEG-21", "Entradas malformadas: sin 500 ni detalles internos", async () => {
  const fallas = [];
  const pruebas = [
    ["GET", "/pacientes/abc", { token: tk.medico }],
    ["GET", "/examenes/paciente/%00", { token: tk.medico }],
    ["GET", "/documentos/abc", { token: tk.medico }],
    ["GET", "/pacientes/buscar/rut/%25%25%25", { token: tk.medico }],
    ["POST", "/autenticacion/login", { raw: "{json-roto" }],
    ["POST", "/examenes", { token: tk.medico, body: { tipo_examen_medico_id: 999999, paciente_id: 999999 } }],
  ];
  for (const [m, p, o] of pruebas) {
    const r = await call(m, p, { ...o, esperado: "4xx" });
    if (r.status >= 500) fallas.push(`${m} ${p} → ${r.status}`);
    if (FUGA_INTERNA.test(JSON.stringify(r.json ?? {}))) fallas.push(`${m} ${p} expone detalles internos`);
  }
  assert.deepEqual(fallas, [], fallas.join("; "));
});

caso("CP-01", "Latencia de inicio de sesión < 300 ms (p95 de 30 intentos)", async () => {
  const tiempos = [];
  for (let i = 0; i < 30; i++) {
    const r = await call("POST", "/autenticacion/login", {
      body: { nombre_usuario: cuentas.medico[0], password: cuentas.medico[1] }, esperado: 200,
    });
    assert.equal(r.status, 200);
    tiempos.push(r.ms);
  }
  tiempos.sort((a, b) => a - b);
  const p95 = tiempos[Math.ceil(0.95 * tiempos.length) - 1];
  evidencia.casos["CP-01"].metricas = { n: 30, min: tiempos[0], mediana: tiempos[14], p95, max: tiempos.at(-1) };
  assert.ok(p95 < 300, `p95 = ${p95} ms`);
});

// ---------- Evidencia ----------
test.after(async () => {
  const fecha = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  await fs.mkdir("evidencias", { recursive: true });
  const ruta = `evidencias/${fecha}_T7_api_autorizacion.json`;
  await fs.writeFile(ruta, JSON.stringify(evidencia, null, 2));
  console.log(`\nEvidencia: ${ruta}`);
  for (const [id, c] of Object.entries(evidencia.casos)) {
    if (id === "preparación") continue;
    console.log(`${id.padEnd(7)} ${c.estado.padEnd(9)} ${c.motivo ?? ""}`);
  }
});
