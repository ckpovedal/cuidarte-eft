import http from "k6/http";
import { check, sleep } from "k6";

// Perfil de lectura intensiva y escritura CRUD acotada para el clon temporal.
// No usar contra la QA activa ni cambiar BASE_URL.
const base = __ENV.BASE_URL || "http://cp07-app:3000";
const totalVus = Number(__ENV.CP07_TOTAL_VUS || 200);
const writerVus = Number(__ENV.CP07_WRITER_VUS || 2);
const duration = __ENV.CP07_DURATION || "15m";
const writeInterval = Number(__ENV.CP07_WRITE_INTERVAL_SECONDS || 60);
const maxWriterCycles = Number(__ENV.CP07_MAX_WRITER_CYCLES || 15);

if (base !== "http://cp07-app:3000") {
  throw new Error("BASE_URL debe apuntar exclusivamente al servicio QA temporal cp07.");
}
if (
  !Number.isInteger(totalVus) ||
  !Number.isInteger(writerVus) ||
  totalVus <= writerVus ||
  writerVus < 1 ||
  !Number.isInteger(writeInterval) ||
  writeInterval < 1 ||
  !Number.isInteger(maxWriterCycles) ||
  maxWriterCycles < 1
) {
  throw new Error("Perfil CP-07 inválido; no se enviaron solicitudes.");
}

export const options = {
  scenarios: {
    readers: {
      executor: "constant-vus",
      exec: "readFlow",
      vus: totalVus - writerVus,
      duration,
    },
    writers: {
      executor: "constant-vus",
      exec: "crudFlow",
      vus: writerVus,
      duration,
    },
  },
  thresholds: {
    http_req_duration: ["p(95)<300"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate==1"],
    "http_req_duration{operation:health_read}": ["p(95)<300"],
    "http_req_duration{operation:patients_read}": ["p(95)<300"],
    "http_req_duration{operation:exam_create}": ["p(95)<300"],
    "http_req_duration{operation:exam_read}": ["p(95)<300"],
    "http_req_duration{operation:exam_update}": ["p(95)<300"],
    "http_req_duration{operation:exam_delete}": ["p(95)<300"],
    "http_req_failed{operation:health_read}": ["rate<0.01"],
    "http_req_failed{operation:patients_read}": ["rate<0.01"],
    "http_req_failed{operation:exam_create}": ["rate<0.01"],
    "http_req_failed{operation:exam_read}": ["rate<0.01"],
    "http_req_failed{operation:exam_update}": ["rate<0.01"],
    "http_req_failed{operation:exam_delete}": ["rate<0.01"],
  },
};

function json(response) {
  if (response.status < 200 || response.status >= 300) return null;
  try {
    return response.json();
  } catch {
    return null;
  }
}

function login(username, password) {
  if (!password) throw new Error(`Falta credencial sintética para ${username}; no se enviaron solicitudes.`);
  const response = http.post(
    `${base}/api/auth/login`,
    JSON.stringify({ username, password }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { operation: "authentication" },
    },
  );
  const body = json(response);
  if (response.status !== 200 || typeof body?.token !== "string" || body.token.length === 0) {
    throw new Error(`Login QA temporal de ${username} falló (HTTP ${response.status}); token omitido.`);
  }
  return body.token;
}

export function setup() {
  const tokens = [
    login("qa.doctor", __ENV.QA_DOCTOR_PASSWORD),
    login("qa.admin", __ENV.QA_ADMIN_PASSWORD),
  ];
  const patientResponse = http.get(`${base}/api/pacientes?q=99999999-9`, {
    headers: { Authorization: `Bearer ${tokens[0]}` },
    tags: { operation: "pilot_patient_lookup" },
  });
  const patients = json(patientResponse);
  const matches = Array.isArray(patients)
    ? patients.filter((item) => item.rut === "99999999-9")
    : [];
  if (patientResponse.status !== 200 || matches.length !== 1 || !Number.isInteger(matches[0]?.id)) {
    throw new Error("No se identificó exactamente el paciente sintético dedicado; carga cancelada.");
  }
  return { tokens, patientId: matches[0].id };
}

function headers(data) {
  return { Authorization: `Bearer ${data.tokens[(__VU - 1) % data.tokens.length]}` };
}

export function readFlow(data) {
  const auth = headers(data);
  const health = http.get(`${base}/api/health`, {
    tags: { operation: "health_read" },
  });
  check(health, { "health responde 200": (response) => response.status === 200 });

  const patients = http.get(`${base}/api/pacientes`, {
    headers: auth,
    tags: { operation: "patients_read" },
  });
  const body = json(patients);
  check(patients, {
    "listado de pacientes responde 200": (response) => response.status === 200,
    "listado de pacientes es un arreglo JSON": () => Array.isArray(body),
  });
  sleep(1);
}

function examRequest(method, examId, data, payload, operation) {
  return http.request(
    method,
    `${base}/api/examenes/${examId}`,
    payload === undefined ? undefined : JSON.stringify(payload),
    {
      headers: { ...headers(data), "Content-Type": "application/json" },
      tags: { operation },
    },
  );
}

function cleanupCreatedExam(examId, data) {
  const response = examRequest(
    "DELETE",
    examId,
    data,
    { confirm: true },
    "exam_delete",
  );
  check(response, {
    "limpieza dirigida del examen creado responde 204": (result) => result.status === 204,
  });
}

export function crudFlow(data) {
  if (__ITER >= maxWriterCycles) {
    sleep(writeInterval);
    return;
  }

  const auth = headers(data);
  const suffix = `${Date.now()}-${__VU}-${__ITER}`;
  const initialExam = {
    type: `CP07-LOAD-${suffix}`,
    exam_date: new Date().toISOString().slice(0, 10),
    notes: "Registro sintético temporal de carga CP-07.",
  };
  const created = http.post(
    `${base}/api/pacientes/${data.patientId}/examenes`,
    JSON.stringify(initialExam),
    {
      headers: { ...auth, "Content-Type": "application/json" },
      tags: { operation: "exam_create" },
    },
  );
  const createdBody = json(created);
  const createdOk = check(created, {
    "alta de examen responde 201": (response) => response.status === 201,
    "alta devuelve un ID entero": () => Number.isInteger(createdBody?.id),
  });
  if (!createdOk) {
    sleep(writeInterval);
    return;
  }

  const examId = createdBody.id;
  const beforeUpdate = http.get(`${base}/api/pacientes/${data.patientId}/examenes`, {
    headers: auth,
    tags: { operation: "exam_read" },
  });
  const beforeBody = json(beforeUpdate);
  const readOk = check(beforeUpdate, {
    "consulta de examen responde 200": (response) => response.status === 200,
    "consulta incluye el examen recién creado": () =>
      Array.isArray(beforeBody) && beforeBody.some((item) => item.id === examId),
  });
  if (!readOk) {
    cleanupCreatedExam(examId, data);
    sleep(writeInterval);
    return;
  }

  const updatedExam = {
    ...initialExam,
    type: `${initialExam.type}-ACTUALIZADO`,
    notes: "Registro sintético actualizado durante carga CP-07.",
  };
  const updated = examRequest("PUT", examId, data, updatedExam, "exam_update");
  if (!check(updated, { "actualización de examen responde 200": (response) => response.status === 200 })) {
    cleanupCreatedExam(examId, data);
    sleep(writeInterval);
    return;
  }

  const afterUpdate = http.get(`${base}/api/pacientes/${data.patientId}/examenes`, {
    headers: auth,
    tags: { operation: "exam_read" },
  });
  const updatedBody = json(afterUpdate);
  const updateVisible = check(afterUpdate, {
    "consulta después de actualizar responde 200": (response) => response.status === 200,
    "la consulta refleja el examen actualizado": () =>
      Array.isArray(updatedBody) &&
      updatedBody.some((item) => item.id === examId && item.type === updatedExam.type),
  });
  if (!updateVisible) {
    cleanupCreatedExam(examId, data);
    sleep(writeInterval);
    return;
  }

  const deleted = examRequest("DELETE", examId, data, { confirm: true }, "exam_delete");
  if (!check(deleted, { "baja lógica responde 204": (response) => response.status === 204 })) {
    sleep(writeInterval);
    return;
  }

  const afterDelete = http.get(`${base}/api/pacientes/${data.patientId}/examenes`, {
    headers: auth,
    tags: { operation: "exam_read" },
  });
  const remaining = json(afterDelete);
  check(afterDelete, {
    "consulta después de baja responde 200": (response) => response.status === 200,
    "el examen dado de baja no aparece": () =>
      Array.isArray(remaining) && !remaining.some((item) => item.id === examId),
  });
  sleep(writeInterval);
}
