import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs/promises";

/*
 * Complemento de tests/api.test.js para los casos de autorización que la
 * ejecución del 21-11-2026 no cubrió: AUT-03, AUT-04, AUT-05, AUT-09 y AUT-11.
 *
 * Prueba de solo lectura: no crea, modifica ni elimina pacientes, exámenes
 * ni documentos. Genera sesiones y eventos de auditoría.
 *
 * Variables requeridas (mismas que tests/api.test.js):
 * TEST_BASE_URL, QA_DOCTOR_PASSWORD, QA_PATIENT_A_PASSWORD,
 * QA_PATIENT_B_PASSWORD, QA_ADMIN_PASSWORD
 */

const base = process.env.TEST_BASE_URL?.replace(/\/+$/, "");
const passwords = {
  patientA: process.env.QA_PATIENT_A_PASSWORD,
  admin: process.env.QA_ADMIN_PASSWORD,
};
const enabled = Boolean(base && passwords.patientA && passwords.admin);

// Firma un JWT HS256 con una clave aleatoria, distinta del secreto real.
function forgedToken(claims) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const unsigned = `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}`;
  const signature = crypto
    .createHmac("sha256", crypto.randomBytes(32))
    .update(unsigned)
    .digest("base64url");
  return `${unsigned}.${signature}`;
}

// Token sin firma (alg "none"): debe ser rechazado.
function unsignedToken(claims) {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(claims)}.`;
}

test(
  "API QA complemento: inyección SQL, acceso sin sesión, tokens falsos, administrador y documento sin sesión",
  { skip: !enabled },
  async () => {
    const evidence = [];
    const tokens = {};
    let completed = false;

    async function call(method, path, options = {}) {
      const { token, body, expected = [200], caseId } = options;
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
      if (response.status !== 204)
        payload = contentType.includes("application/json")
          ? await response.json()
          : await response.text();
      evidence.push({
        caseId,
        method,
        path,
        status: response.status,
        expected: expected.length === 1 ? expected[0] : expected,
        durationMs: Math.round((performance.now() - started) * 100) / 100,
        at: new Date().toISOString(),
      });
      assert.ok(
        expected.includes(response.status),
        `${caseId} ${method} ${path}: ${response.status} ${JSON.stringify(payload)}`,
      );
      return payload;
    }

    try {
      // AUT-03: inyección SQL en credenciales; sin token ni error SQL expuesto.
      for (const body of [
        { username: "' OR '1'='1' --", password: "' OR '1'='1' --" },
        { username: "qa.admin' --", password: "cualquiera" },
      ]) {
        const payload = await call("POST", "/api/auth/login", {
          body,
          expected: [400, 401],
          caseId: "AUT-03",
        });
        assert.equal(payload?.token, undefined, "Se emitió token ante inyección SQL");
        assert.doesNotMatch(
          JSON.stringify(payload),
          /syntax|postgres|sql|relation|column/i,
          "La respuesta expone detalles de base de datos",
        );
      }

      // AUT-04: recursos protegidos sin cabecera Authorization.
      for (const path of ["/api/me", "/api/usuarios", "/api/auditoria"])
        await call("GET", path, { expected: [401], caseId: "AUT-04" });

      // AUT-05: tokens malformado, con firma falsa y sin firma.
      const claims = {
        sub: "1",
        role: "administrador",
        iss: "cuidarte",
        exp: Math.floor(Date.now() / 1000) + 600,
      };
      for (const token of ["token-malformado", forgedToken(claims), unsignedToken(claims)])
        await call("GET", "/api/usuarios", { token, expected: [401], caseId: "AUT-05" });

      // AUT-09: el administrador accede a la gestión de usuarios.
      const admin = await call("POST", "/api/auth/login", {
        body: { username: "qa.admin", password: passwords.admin },
        caseId: "AUT-09",
      });
      tokens.admin = admin.token;
      const users = await call("GET", "/api/usuarios", {
        token: tokens.admin,
        caseId: "AUT-09",
      });
      assert.ok(Array.isArray(users) && users.length > 0);

      // AUT-11: descarga de documento sin sesión. El ID se obtiene como paciente A.
      const patientA = await call("POST", "/api/auth/login", {
        body: { username: "qa.patient.a", password: passwords.patientA },
        caseId: "AUT-11",
      });
      tokens.patientA = patientA.token;
      const me = await call("GET", "/api/me", { token: tokens.patientA, caseId: "AUT-11" });
      const [ownPatient] = await call("GET", "/api/pacientes", {
        token: tokens.patientA,
        caseId: "AUT-11",
      });
      assert.ok(ownPatient && me, "No se encontró la ficha propia del paciente A");
      const exams = await call("GET", `/api/pacientes/${ownPatient.id}/examenes`, {
        token: tokens.patientA,
        caseId: "AUT-11",
      });
      const documentId = exams.find((e) => e.document_id)?.document_id;
      assert.ok(documentId, "No se encontró documento del fixture Alfa");
      await call("GET", `/api/documentos/${documentId}`, {
        expected: [401],
        caseId: "AUT-11",
      });

      for (const key of Object.keys(tokens)) {
        await call("POST", "/api/auth/logout", {
          token: tokens[key],
          expected: [204],
          caseId: "cierre",
        });
        delete tokens[key];
      }
      completed = true;
    } finally {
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
        `evidencias/api-qa-complemento-${Date.now()}.json`,
        JSON.stringify(
          {
            base,
            testType: "read-only-authorization-complement",
            completed,
            executedAt: new Date().toISOString(),
            requests: evidence,
            note:
              "Complementa tests/api.test.js (AUT-03, AUT-04, AUT-05, AUT-09, AUT-11). " +
              "No crea, modifica ni elimina datos clínicos; genera sesiones y auditoría.",
          },
          null,
          2,
        ),
      );
    }
  },
);
