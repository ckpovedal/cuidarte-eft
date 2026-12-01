import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

/*
 * Prueba integrada de solo lectura para Cuidarte+ QA.
 * No crea, modifica ni elimina pacientes, exámenes ni documentos.
 * Sí genera sesiones y eventos de auditoría durante login, consultas,
 * descargas y logout. Esos registros permanecen en la base de datos.
 *
 * Variables requeridas:
 * TEST_BASE_URL
 * QA_DOCTOR_PASSWORD
 * QA_PATIENT_A_PASSWORD
 * QA_PATIENT_B_PASSWORD
 * QA_ADMIN_PASSWORD
 */

const base = process.env.TEST_BASE_URL?.replace(/\/+$/, "");
const passwords = {
  doctor: process.env.QA_DOCTOR_PASSWORD,
  patientA: process.env.QA_PATIENT_A_PASSWORD,
  patientB: process.env.QA_PATIENT_B_PASSWORD,
  admin: process.env.QA_ADMIN_PASSWORD,
};
const enabled = Boolean(
  base && passwords.doctor && passwords.patientA && passwords.patientB && passwords.admin,
);

test(
  "API QA: autenticación, permisos, aislamiento, documentos, OpenAPI y auditoría (solo lectura)",
  { skip: !enabled },
  async () => {
    const evidence = [];
    const tokens = {};
    let completed = false;

    async function call(method, path, options = {}) {
      const { token, body, expected = 200, binary = false } = options;
      const started = performance.now();
      const response = await fetch(`${base}${path}`, {
        method,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const contentType = response.headers.get("content-type") || "";
      let payload = null;
      if (response.status !== 204) {
        payload = binary
          ? Buffer.from(await response.arrayBuffer())
          : contentType.includes("application/json")
            ? await response.json()
            : await response.text();
      }
      evidence.push({
        method,
        path,
        status: response.status,
        expected,
        durationMs: Math.round((performance.now() - started) * 100) / 100,
        at: new Date().toISOString(),
      });
      assert.equal(
        response.status,
        expected,
        `${method} ${path}: ${Buffer.isBuffer(payload) ? `[binario ${payload.length} bytes]` : JSON.stringify(payload)}`,
      );
      return { payload, headers: response.headers };
    }

    async function login(key, username, password, role) {
      const { payload } = await call("POST", "/api/auth/login", {
        body: { username, password },
      });
      assert.ok(payload.token, `No se recibió token para ${username}`);
      assert.equal(payload.user.role, role);
      tokens[key] = payload.token;
      return payload;
    }

    try {
      // Cuentas fixture QA; no se usan usuarios legacy ni claves por defecto.
      await login("doctor", "qa.doctor", passwords.doctor, "medico");
      await login("patientA", "qa.patient.a", passwords.patientA, "paciente");
      await login("patientB", "qa.patient.b", passwords.patientB, "paciente");
      await login("admin", "qa.admin", passwords.admin, "administrador");

      // Autenticación: credencial incorrecta y recurso sin token.
      await call("POST", "/api/auth/login", {
        body: { username: "qa.doctor", password: "CredencialIncorrecta-QA-2026!" },
        expected: 401,
      });
      await call("GET", "/api/pacientes", { expected: 401 });

      // Localizar fixtures por identificadores estables, no por IDs autoincrementales.
      const { payload: allPatients } = await call("GET", "/api/pacientes", {
        token: tokens.doctor,
      });
      const patientA = allPatients.find((p) => p.rut === "QA-ONLY-ALFA");
      const patientB = allPatients.find((p) => p.rut === "QA-ONLY-BETA");
      assert.ok(patientA, "No se encontró el fixture QA-ONLY-ALFA");
      assert.ok(patientB, "No se encontró el fixture QA-ONLY-BETA");

      // Cada paciente solo obtiene su propia ficha.
      const { payload: listA } = await call("GET", "/api/pacientes", {
        token: tokens.patientA,
      });
      const { payload: listB } = await call("GET", "/api/pacientes", {
        token: tokens.patientB,
      });
      assert.equal(listA.length, 1);
      assert.equal(listB.length, 1);
      assert.equal(listA[0].id, patientA.id);
      assert.equal(listB[0].id, patientB.id);
      await call("GET", `/api/pacientes/${patientB.id}`, {
        token: tokens.patientA,
        expected: 403,
      });
      await call("GET", `/api/pacientes/${patientA.id}`, {
        token: tokens.patientB,
        expected: 403,
      });

      // Pacientes: lectura de exámenes propios.
      const { payload: examsA } = await call(
        "GET",
        `/api/pacientes/${patientA.id}/examenes`,
        { token: tokens.patientA },
      );
      const { payload: examsB } = await call(
        "GET",
        `/api/pacientes/${patientB.id}/examenes`,
        { token: tokens.patientB },
      );
      assert.ok(examsA.some((e) => e.type === "QA-FIXTURE-ALFA"));
      assert.ok(examsB.some((e) => e.type === "QA-FIXTURE-BETA"));

      // Médico: lectura clínica de ambos pacientes según RB-3 del caso.
      const { payload: doctorExamsA } = await call(
        "GET",
        `/api/pacientes/${patientA.id}/examenes`,
        { token: tokens.doctor },
      );
      const { payload: doctorExamsB } = await call(
        "GET",
        `/api/pacientes/${patientB.id}/examenes`,
        { token: tokens.doctor },
      );
      assert.ok(doctorExamsA.some((e) => e.type === "QA-FIXTURE-ALFA"));
      assert.ok(doctorExamsB.some((e) => e.type === "QA-FIXTURE-BETA"));

      // Descargar documentos propios y rechazar documentos ajenos.
      const documentA = examsA.find((e) => e.type === "QA-FIXTURE-ALFA")?.document_id;
      const documentB = examsB.find((e) => e.type === "QA-FIXTURE-BETA")?.document_id;
      assert.ok(documentA, "No se encontró el documento del fixture Alfa");
      assert.ok(documentB, "No se encontró el documento del fixture Beta");
      const ownA = await call("GET", `/api/documentos/${documentA}`, {
        token: tokens.patientA,
        binary: true,
      });
      assert.ok(Buffer.isBuffer(ownA.payload));
      assert.ok(ownA.payload.length > 0);
      assert.match(ownA.headers.get("content-type") || "", /application\/pdf/i);
      const ownB = await call("GET", `/api/documentos/${documentB}`, {
        token: tokens.patientB,
        binary: true,
      });
      assert.ok(Buffer.isBuffer(ownB.payload));
      assert.ok(ownB.payload.length > 0);
      await call("GET", `/api/documentos/${documentB}`, {
        token: tokens.patientA,
        expected: 403,
      });
      await call("GET", `/api/documentos/${documentA}`, {
        token: tokens.patientB,
        expected: 403,
      });

      // Restricciones por rol.
      await call("GET", "/api/usuarios", {
        token: tokens.patientA,
        expected: 403,
      });
      await call("GET", "/api/auditoria", {
        token: tokens.doctor,
        expected: 403,
      });
      const { payload: audit } = await call(
        "GET",
        "/api/auditoria?action=access_denied",
        { token: tokens.admin },
      );
      assert.ok(Array.isArray(audit));

      // Contrato OpenAPI y estructura de respuesta de Patient.
      const { payload: specification } = await call("GET", "/api/openapi.json");
      const schema = specification?.components?.schemas?.Patient;
      assert.ok(schema?.properties, "No se encontró components.schemas.Patient");
      const { payload: patientResult } = await call(
        "GET",
        `/api/pacientes/${patientA.id}`,
        { token: tokens.doctor },
      );
      if (Array.isArray(schema.required)) {
        assert.deepEqual(
          Object.keys(patientResult).sort(),
          schema.required.slice().sort(),
        );
      }
      for (const [field, definition] of Object.entries(schema.properties)) {
        if (!(field in patientResult)) continue;
        assert.equal(
          definition.type === "integer"
            ? Number.isInteger(patientResult[field])
            : typeof patientResult[field] === definition.type,
          true,
          `Tipo inesperado para ${field}`,
        );
      }
      assert.match(patientResult.birth_date, /^\d{4}-\d{2}-\d{2}$/);

      // Guardar el token del médico para comprobarlo después del logout.
      const doctorToken = tokens.doctor;
      for (const key of ["doctor", "patientA", "patientB", "admin"]) {
        await call("POST", "/api/auth/logout", {
          token: tokens[key],
          expected: 204,
        });
        delete tokens[key];
      }
      await call("GET", "/api/pacientes", {
        token: doctorToken,
        expected: 401,
      });

      completed = true;
    } finally {
      // Cierre de respaldo si una aserción falla antes del logout normal.
      for (const token of Object.values(tokens)) {
        try {
          await fetch(`${base}/api/auth/logout`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          });
        } catch {
          // Mantener el error original de la prueba.
        }
      }
      await fs.mkdir("evidencias", { recursive: true });
      await fs.writeFile(
        `evidencias/api-qa-readonly-${Date.now()}.json`,
        JSON.stringify(
          {
            base,
            testType: "read-only-business-data",
            completed,
            executedAt: new Date().toISOString(),
            requests: evidence,
            note:
              "No crea, modifica ni elimina pacientes, exámenes o documentos. " +
              "Genera sesiones y eventos de auditoría durante su ejecución.",
          },
          null,
          2,
        ),
      );
    }
  },
);
