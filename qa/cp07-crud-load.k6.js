// CP-07 · Carga CRUD con usuarios concurrentes (NFR-PERF-1 y NFR-PERF-3)
// Adaptado de referencia_ep3/tests/cp07-crud-load.k6.js a la API del EFT (rutas sin /api).
// Solo contra la instalación local. Las credenciales llegan por variables de entorno; nunca se escriben aquí.
//
// Variables:
//   BASE_URL           (por defecto http://localhost:4445; solo se acepta localhost o 127.0.0.1)
//   CP07_PERFIL        humo | carga   (humo = 5 usuarios por 30 s; carga = rampa a CP07_TOTAL_VUS)
//   CP07_TOTAL_VUS     (por defecto 200)      CP07_WRITER_VUS (por defecto 2)
//   CP07_DURATION      meseta del perfil carga (por defecto 5m)
//   CP07_MEDICO_USER / CP07_MEDICO_PASS  y  CP07_ADMIN_USER / CP07_ADMIN_PASS
//   CP07_PACIENTE_RUT  paciente ficticio dedicado (por defecto 99999999-9; se crea si no existe)

import http from "k6/http";
import { check, sleep } from "k6";

const base = __ENV.BASE_URL || "http://localhost:4445";
const perfil = __ENV.CP07_PERFIL || "humo";
const totalVus = Number(__ENV.CP07_TOTAL_VUS || 200);
const writerVus = Number(__ENV.CP07_WRITER_VUS || 2);
const duration = __ENV.CP07_DURATION || "5m";
const writeInterval = 10; // segundos entre ciclos CRUD de cada escritor
const rutPaciente = __ENV.CP07_PACIENTE_RUT || "99999999-9";
const MARCA = "CP07-LOAD";

if (!/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(base)) {
  throw new Error("BASE_URL debe ser la instalación local (localhost o 127.0.0.1). No se enviaron solicitudes.");
}
if (!["humo", "carga"].includes(perfil) || !(totalVus > writerVus && writerVus >= 1)) {
  throw new Error("Perfil CP-07 inválido. No se enviaron solicitudes.");
}

const lectores = perfil === "humo" ? 4 : totalVus - writerVus;
const escritores = perfil === "humo" ? 1 : writerVus;
const escenario = (exec, vus) =>
  perfil === "humo"
    ? { executor: "constant-vus", exec, vus, duration: "30s" }
    : {
        executor: "ramping-vus",
        exec,
        startVUs: 0,
        stages: [
          { duration: "1m", target: vus },   // rampa de subida
          { duration, target: vus },         // meseta
          { duration: "30s", target: 0 },    // bajada
        ],
        gracefulRampDown: "30s",
      };

const ops = ["health_read", "patients_read", "exam_list", "exam_create", "exam_read", "exam_update", "exam_delete"];
const thresholds = { http_req_duration: ["p(95)<300"], http_req_failed: ["rate<0.01"], checks: ["rate>0.99"] };
for (const op of ops) {
  thresholds[`http_req_duration{operation:${op}}`] = ["p(95)<300"];
  thresholds[`http_req_failed{operation:${op}}`] = ["rate<0.01"];
}

export const options = {
  scenarios: { lectores: escenario("readFlow", lectores), escritores: escenario("crudFlow", escritores) },
  thresholds,
  summaryTrendStats: ["avg", "min", "med", "p(90)", "p(95)", "p(99)", "max"],
};

function json(r) {
  if (r.status < 200 || r.status >= 300) return null;
  try { return r.json(); } catch { return null; }
}

function login(usuario, clave) {
  if (!usuario || !clave) throw new Error("Faltan credenciales en variables de entorno. No se envió la carga.");
  const r = http.post(`${base}/autenticacion/login`, JSON.stringify({ nombre_usuario: usuario, password: clave }), {
    headers: { "Content-Type": "application/json" },
    tags: { operation: "authentication" },
  });
  const body = json(r);
  if (r.status !== 200 || typeof body?.token !== "string") {
    throw new Error(`Login de ${usuario} falló (HTTP ${r.status}). Carga cancelada.`);
  }
  return body.token;
}

const auth = (token, extra = {}) => ({ headers: { Authorization: `Bearer ${token}`, ...extra } });

export function setup() {
  const medico = login(__ENV.CP07_MEDICO_USER, __ENV.CP07_MEDICO_PASS);
  const admin = login(__ENV.CP07_ADMIN_USER, __ENV.CP07_ADMIN_PASS);

  // Paciente ficticio dedicado: se busca por RUT y, si no existe, se crea una sola vez.
  let r = http.get(`${base}/pacientes/buscar/rut/${rutPaciente}`, auth(medico));
  let paciente = json(r);
  if (r.status === 404) {
    r = http.post(
      `${base}/pacientes`,
      JSON.stringify({
        rut: rutPaciente,
        primer_nombre: "Carga",
        apellido_paterno: "Sintetico",
        fecha_nacimiento: "1950-01-01",
        sexo: "O",
        email: "cp07.carga@example.test",
      }),
      auth(medico, { "Content-Type": "application/json" }),
    );
    paciente = json(r);
  }
  // PostgreSQL entrega los bigint como texto: se normalizan a número.
  const pacienteId = Number(paciente?.id);
  if (!Number.isInteger(pacienteId) || pacienteId <= 0) {
    throw new Error(`No se pudo obtener el paciente ficticio ${rutPaciente} (HTTP ${r.status}). Carga cancelada.`);
  }
  return { medico, admin, pacienteId };
}

export function readFlow(d) {
  const token = __VU % 2 === 0 ? d.medico : d.admin;

  const health = http.get(`${base}/`, { tags: { operation: "health_read" } });
  check(health, { "health responde 200": (r) => r.status === 200 });

  const pacientes = http.get(`${base}/pacientes`, { ...auth(token), tags: { operation: "patients_read" } });
  check(pacientes, {
    "listado de pacientes responde 200": (r) => r.status === 200,
    "listado de pacientes es un arreglo": (r) => Array.isArray(json(r)),
  });

  const examenes = http.get(`${base}/examenes/paciente/${d.pacienteId}`, { ...auth(token), tags: { operation: "exam_list" } });
  check(examenes, { "exámenes del paciente responde 200": (r) => r.status === 200 });

  sleep(1);
}

export function crudFlow(d) {
  const sufijo = `${MARCA}-${Date.now()}-${__VU}-${__ITER}`;
  const jsonMedico = auth(d.medico, { "Content-Type": "application/json" });

  // Alta (médico)
  const alta = http.post(
    `${base}/examenes`,
    JSON.stringify({ tipo_examen_medico_id: 1, paciente_id: d.pacienteId, notas: sufijo }),
    { ...jsonMedico, tags: { operation: "exam_create" } },
  );
  const creado = json(alta);
  const id = Number(creado?.id);
  if (!check(alta, { "alta responde 201 con id": (r) => r.status === 201 && Number.isInteger(id) && id > 0 })) {
    sleep(writeInterval);
    return;
  }
  const listar = () =>
    (json(http.get(`${base}/examenes/paciente/${d.pacienteId}`, { ...auth(d.medico), tags: { operation: "exam_read" } })) || [])
      .map((e) => ({ ...e, id: Number(e.id) }));
  const borrar = () => http.del(`${base}/examenes/${id}`, null, { ...auth(d.admin), tags: { operation: "exam_delete" } });

  // Consulta
  check(null, { "la consulta incluye el examen creado": () => listar().some((e) => e.id === id) });

  // Actualización (médico)
  const notaNueva = `${sufijo}-ACTUALIZADO`;
  const upd = http.put(`${base}/examenes/${id}`, JSON.stringify({ notas: notaNueva }), { ...jsonMedico, tags: { operation: "exam_update" } });
  check(upd, { "actualización responde 200": (r) => r.status === 200 });
  check(null, { "la consulta refleja la actualización": () => listar().some((e) => e.id === id && e.notas === notaNueva) });

  // Baja (solo admin en esta versión)
  const baja = borrar();
  check(baja, { "baja responde 200": (r) => r.status === 200 });
  check(null, { "el examen dado de baja no aparece": () => !listar().some((e) => e.id === id) });

  sleep(writeInterval);
}

// Verifica que la carga no dejó exámenes de prueba en la BD.
export function teardown(d) {
  const r = http.get(`${base}/examenes/paciente/${d.pacienteId}`, auth(d.medico));
  const restos = (json(r) || []).filter((e) => typeof e.notas === "string" && e.notas.startsWith(MARCA));
  console.log(`Limpieza: ${restos.length} examen(es) ${MARCA} remanentes en el paciente ${d.pacienteId}`);
}
