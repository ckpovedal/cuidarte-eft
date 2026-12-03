// Apoyo de CP-12: inicia o cierra la sesión de un rol en el Chrome de prueba (depuración remota),
// igual que lo hace la interfaz: guarda "token" y "user" en localStorage (FRONTEND/src/context/AuthContext.jsx).
// Uso: node --env-file=qa/.env qa/cp12-sesion.mjs <paciente|medico|salir|cache> [puerto=9222]
// No imprime ni guarda el token.

const [rol, puerto = "9222"] = process.argv.slice(2);
const api = (process.env.API_BASE_URL || "http://localhost:4445").replace(/\/+$/, "");
const front = (process.env.FRONTEND_URL || "http://localhost:3334").replace(/\/+$/, "");
const cuentas = {
  paciente: [process.env.QA_PACIENTE_A_USER, process.env.QA_PACIENTE_A_PASS],
  medico: [process.env.QA_MEDICO_USER, process.env.QA_MEDICO_PASS],
};
if (!["paciente", "medico", "salir", "cache"].includes(rol)) throw new Error("Acción inválida: use paciente, medico, salir o cache");

// Pestaña del frontend en el Chrome de prueba
const objetivos = await (await fetch(`http://127.0.0.1:${puerto}/json`)).json();
const pagina = objetivos.find((t) => t.type === "page" && t.url.startsWith(front));
if (!pagina) throw new Error(`No hay una pestaña de ${front} en el Chrome de prueba`);

const ws = new WebSocket(pagina.webSocketDebuggerUrl);
await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal; });
let n = 0;
const enviar = (method, params = {}) => new Promise((ok) => {
  const id = ++n;
  const oir = (ev) => { const m = JSON.parse(ev.data); if (m.id === id) { ws.removeEventListener("message", oir); ok(m); } };
  ws.addEventListener("message", oir);
  ws.send(JSON.stringify({ id, method, params }));
});

if (rol === "cache") {
  // Vacía solo la caché HTTP (no toca localStorage): mediciones en frío sin perder la sesión
  await enviar("Network.clearBrowserCache");
  console.log("Caché HTTP vaciada");
} else if (rol === "salir") {
  await enviar("Runtime.evaluate", { expression: "localStorage.removeItem('token'); localStorage.removeItem('user');" });
  console.log("Sesión cerrada en el Chrome de prueba");
} else {
  const [usuario, clave] = cuentas[rol];
  if (!usuario || !clave) throw new Error(`Faltan credenciales de ${rol} en qa/.env`);
  const r = await fetch(`${api}/autenticacion/login`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nombre_usuario: usuario, password: clave }),
  });
  if (r.status !== 200) throw new Error(`Login de ${rol} respondió ${r.status}`);
  const { token } = await r.json();
  const datos = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));
  const user = { nombre_usuario: usuario, ...datos };
  await enviar("Runtime.evaluate", {
    expression: `localStorage.setItem('token', ${JSON.stringify(token)}); localStorage.setItem('user', ${JSON.stringify(JSON.stringify(user))});`,
  });
  await enviar("Page.navigate", { url: `${front}/home` });
  console.log(`Sesión de ${rol} iniciada en el Chrome de prueba (rol en el token: ${datos.rolNombre})`);
}
ws.close();
