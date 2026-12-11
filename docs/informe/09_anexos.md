# 9. Anexos

> **Borrador de trabajo (IA, 03-12-2026). Aprobado por Carla el 06-12-2026 (anexo F en versión corta y anexo G de capturas). Aprobado por Carlos el 11-12-2026, con correcciones de hecho en los anexos C y E.**
> Las rutas son relativas a la raíz del repositorio del proyecto. Antes de entregar, verificar que cada ruta exista y que ninguna evidencia contenga credenciales ni tokens.

## Anexo A. Referencias

**Documentos del proyecto**

- CreaLab SpA (2026). *Especificación de Requerimientos de Software – Sistema de exámenes médicos Cuidarte+*, versión 2.0 (24-06-2026).
- Guerrero, C. y Poveda, C. (2026). *Informe de seguridad y calidad de software – Cuidarte+*, ciclo de pruebas anterior (23-11-2026).

**Normativa chilena** (Biblioteca del Congreso Nacional, https://www.bcn.cl/leychile)

- Ley N.º 19.628, sobre protección de la vida privada.
- Ley N.º 21.719, que regula la protección y el tratamiento de los datos personales y crea la Agencia de Protección de Datos Personales.
- Ley N.º 21.855, que traslada la entrada en vigencia de la Ley N.º 21.719 al 15-10-2027.
- Ley N.º 20.584, que regula los derechos y deberes de las personas en relación con acciones vinculadas a su atención en salud.
- Ley N.º 21.663, ley marco de ciberseguridad.
- Ley N.º 20.422, que establece normas sobre igualdad de oportunidades e inclusión social de personas con discapacidad.

**Estándares**

- ISO/IEC 25010:2023. *Systems and software engineering – Product quality model*.
- ISO/IEC 27001:2022. *Information security management systems – Requirements*.
- ISO/IEC/IEEE 29119-3:2021. *Software testing – Test documentation*.
- OWASP Foundation (2025). *OWASP Top 10:2025*. https://owasp.org/Top10/
- W3C (2023). *Web Content Accessibility Guidelines (WCAG) 2.2*. https://www.w3.org/TR/WCAG22/

**Herramientas**

- OWASP ZAP, https://www.zaproxy.org · Semgrep, https://semgrep.dev · k6, https://k6.io · Lighthouse, https://developer.chrome.com/docs/lighthouse · Playwright, https://playwright.dev · npm audit, https://docs.npmjs.com/cli/commands/npm-audit

## Anexo B. Índice de evidencias

Registros de resultados (fuente única de los apartados 5 y 6):

| Archivo | Contenido |
|---|---|
| `evidencias/registro_ejecuciones_carla.csv` y `registro_ejecuciones_carlos.csv` | Una fila por ejecución: caso, requerimiento, herramienta, resultado esperado y obtenido, estado, evidencia e incidente |
| `evidencias/incidentes_carla.csv` y `incidentes_carlos.csv` | Una fila por incidente: hallazgo, requerimiento, norma, severidad, caso, evidencia, recomendación y estado |
| `evidencias/registro_consolidado.csv` e `incidentes_consolidado.csv` | Versión consolidada para el informe, generada con `qa/consolidar_registros.py` (identificadores definitivos) |

Evidencias por caso:

| Caso | Evidencia |
|---|---|
| SEG-01 a 11, 16, 21; CP-01 | `evidencias/20261202_T7_api_autorizacion.json` |
| SEG-12 | `evidencias/20261202_SEG-12_listado.txt`, `20261202_SEG-12_acceso_anonimo.txt`, `capturas/20261202_SEG-12_incognito.png` |
| SEG-13 | `evidencias/20261203_SEG-13_zap/` (reportes HTML, JSON y MD del frontend y la API) |
| SEG-14 | `evidencias/20261203_SEG-14_zap/` (dos corridas, especificaciones usadas y registro de caídas); `20261203_SEG-14_restauracion_bd.txt` |
| SEG-15 | `evidencias/20261202_SEG-15_contrasenas_bd.txt`, `20261203_SEG-15_paso2_post_usuarios.txt`, `capturas/20261203_SEG-15_paso2_usuario_creado.png` |
| SEG-17 | `evidencias/20261202_SEG-17_intentos.txt`, `capturas/20261202_SEG-17_login_tras_intentos.png` |
| SEG-18 | `evidencias/20261202_SEG-18_tls_cabeceras_cors.txt` |
| SEG-19 | `evidencias/20261201_P3_puertos.txt`, `20261203_SEG-19_secretos_por_defecto.txt`; complementos: `20261204_SEG-19_privilegios_bd.txt`, `20261204_SEG-19_credenciales_semilla.txt` |
| SEG-20 | `evidencias/20261202_SEG-20_cifrado_reposo.txt` |
| SEG-22 | `evidencias/20261201_SEG-22_*` (npm audit del backend y del frontend, Semgrep y versiones) |
| SEG-23 | `evidencias/20261202_SEG-23_logs.txt` |
| SEG-24 | `evidencias/20261202_SEG-24_respaldo_restauracion.txt` |
| SEG-25 | `evidencias/20261203_SEG-25_lista_verificacion_normativa.md` |
| FUN-01 | `evidencias/20261202_FUN-01_navegador.json`, `capturas/20261202_FUN-01_*.png` (30 capturas) |
| FUN-02 | `evidencias/20261201_FUN-02_rol_bd.txt`, `capturas/20261201_FUN-02_inicio_paciente.png`; complemento: `20261204_FUN-02_regresion_confirmacion_correo.txt` |
| FUN-03 | `evidencias/20261201_FUN-03_pacientes_bd.txt`, `capturas/20261201_FUN-03_*.png` |
| FUN-04 | `evidencias/20261203_FUN-04_antes.txt`, `20261203_FUN-04_despues.txt`, `capturas/20261203_FUN-04_*.png` |
| FUN-05 | `evidencias/20261201_FUN-05_examenes_bd_*.txt`, `capturas/20261201_FUN-05_*.png` |
| FUN-06 | `evidencias/20261201_FUN-06_documentos_bd.txt`, `20261201_FUN-06_uploads_disco.txt`, `capturas/20261201_FUN-06_*.png` |
| FUN-07 | `evidencias/20261203_FUN-07_auditoria_bd.txt`, `capturas/20261203_FUN-07_pantalla_auditoria_*.png` |
| FUN-08 | `evidencias/capturas/20261201_FUN-08_*.png` |
| CP-07 | `evidencias/20261203_CP-07_k6_carga.*`, `20261203_CP-07_k6_humo.*`, `20261203_CP-07_build_clon_limpio.txt` |
| CP-09 | `evidencias/20261203_CP-09_compatibilidad/` (45 capturas, `resultados.json`, `resumen.csv` y corridas previas con su motivo) |
| CP-10 | `evidencias/20261203_CP-10_openapi.json`, `20261203_CP-10_contrato.txt`, `capturas/20261203_CP-10_swagger_*.png` |
| CP-11 | `evidencias/20261202_CP-11_tiempos.txt` |
| CP-12 | `evidencias/20261203_CP-12_lighthouse/` (10 reportes HTML y JSON, `resumen.csv`, `contexto.txt` y corrida descartada con su motivo); complemento de tamaño de fuente: `evidencias/20261204_CP-12_fuente/` |

## Anexo C. Scripts de prueba

Todos los scripts están en `qa/`, leen las credenciales desde `qa/.env` (no versionado; plantilla en `qa/.env.example`) y solo aceptan como destino la instalación local.

| Script | Casos | Qué hace | Cómo se ejecuta |
|---|---|---|---|
| `api-autorizacion.test.mjs` | SEG-01 a 11, 16, 21; CP-01 | Pruebas de autorización y API por rol, con un resultado por caso y evidencia sin tokens | `node --env-file=qa/.env --test qa/api-autorizacion.test.mjs` |
| `navegador.test.mjs` | FUN-01 | Recorrido de la interfaz por rol con Playwright y capturas | `node --env-file=qa/.env --test qa/navegador.test.mjs` |
| `SEG-22_sast_sca.ps1` | SEG-22 | `npm audit` del backend y del frontend, y Semgrep en Docker | `.\qa\SEG-22_sast_sca.ps1` |
| `cp07-crud-load.k6.js` y `CP-07_carga.ps1` | CP-07 | Prueba de humo y carga con 200 usuarios; limpieza de los datos de prueba y de los tokens en la evidencia | `.\qa\CP-07_carga.ps1 -Perfil humo` / `-Perfil carga` |
| `CP-12_lighthouse.ps1` y `cp12-sesion.mjs` | CP-12 | 10 mediciones de Lighthouse con sesión iniciada y caché vaciada antes de cada una | `.\qa\CP-12_lighthouse.ps1 -Automatico` |
| `cp09-compatibilidad.mjs` | CP-09; CP-12 (tamaño de fuente) | Login por la interfaz y recorrido en Chrome, Edge y Firefox, en tres tamaños de pantalla; mide también el tamaño de fuente del texto visible. La variable `CP09_SALIDA` permite guardar en otra carpeta | `node --env-file=qa/.env qa/cp09-compatibilidad.mjs` |
| `T7_T9_comandos.md` | SEG-12, 13, 14, 17 | Comandos de curl y de OWASP ZAP (pasivo y activo autenticado), con respaldo previo de la BD | Paso a paso en el documento |
| `consolidar_registros.py` | — | Une los registros por persona y renumera los incidentes por severidad para el informe | `python3 qa/consolidar_registros.py` |
| `graficos_6_1.mjs` | — | Genera las figuras 6.1 y 6.2 desde los registros consolidados y comprueba que los estados sumen los 40 casos diseñados | `node qa/graficos_6_1.mjs` |
| `diagramas_mermaid.mjs` | — | Exporta a PNG los diagramas Mermaid de los apartados 1 y 7, tomados directamente de los archivos del informe | `node qa/diagramas_mermaid.mjs` |
| `datos/` | FUN-06, CP-11 | Documentos e imagen ficticios para las pruebas de carga de archivos | — |

## Anexo D. Fragmentos de código relacionados con los hallazgos

Los fragmentos se incluyen como respaldo de hallazgos que **ya detectó una herramienta o una prueba**; no son hallazgos nuevos.

**D.1 Comparación de la contraseña en el login** (`BACKEND/src/routes/auth.js`, líneas 20 a 23). Detectado por Semgrep (INC-15) y confirmado en la BD por SEG-15 (INC-01):

```js
const user = result.rows[0];
if (user.contrasena !== password) {
  return res.status(401).json({ error: "Credenciales inválidas" });
}
```

La contraseña recibida se compara directamente con el valor almacenado, lo que solo es posible si se guarda sin hash. La corrección propuesta es `bcrypt.compare(password, user.contrasena)`.

**D.2 Valores por defecto de los secretos** (`docker-compose.yml`, líneas 7 y 35). Detectado por SEG-19 (INC-31):

```yaml
POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-postgres}
- JWT_SECRET=${JWT_SECRET:-your-secret-key-change-in-production}
```

Si falta el `.env`, el despliegue usa en silencio secretos conocidos. La corrección propuesta es `${JWT_SECRET:?debe definirse}`, que hace fallar el despliegue.

**D.3 CORS abierto y ruta estática sin autenticación** (`BACKEND/src/app.js`, líneas 21 y 43). Detectados por SEG-18, SEG-13 y SEG-12 (INC-26 y observación de EJ-CP-025):

```js
app.use(cors());
app.use("/files/documentos", express.static(uploadsDir));
```

`cors()` sin opciones acepta solicitudes de cualquier origen. La ruta estática no expone archivos hoy porque la carpeta está vacía, pero lo haría si el almacenamiento pasara a disco.

## Anexo E. Ambiente y versiones

| Componente | Versión |
|---|---|
| Sistema operativo | Windows 11 con WSL2 |
| Docker | Docker Desktop, motor 29.7.2 (equipo de Carlos); Docker Engine 29 en WSL2 (equipo de Carla, usado también para OWASP ZAP) |
| Cuidarte+ | Versión 2.0 entregada por CreaLab (PostgreSQL 15, Node.js, Express 4.19, React 19, nginx) |
| Node.js | 24.19.0 (scripts de autorización y navegador) y 26.13.1 (scripts de compatibilidad y rendimiento web) |
| Navegadores | Google Chrome 158, Microsoft Edge 158, Mozilla Firefox 161 |
| Herramientas | npm 11.19.1, Semgrep 1.186.0, OWASP ZAP (imagen `sha256:9624669d…`), k6 2.4.0, Lighthouse 13.7.0, Playwright 1.65 |

## Anexo F. Declaración de uso de herramientas de inteligencia artificial

En este trabajo se usó un asistente de inteligencia artificial como apoyo:

1. **Para qué se usó:** redactar borradores de los apartados del informe, adaptar los scripts de prueba y preparar los comandos de ejecución y de registro.
2. **Quién ejecutó las pruebas:** todas las pruebas las ejecutaron los integrantes del equipo sobre la instalación local. Cada resultado informado proviene de una herramienta (scripts de API, Playwright, OWASP ZAP, Semgrep, `npm audit`, k6, Lighthouse, consultas a la BD) y tiene su evidencia en `evidencias/` (anexo B). Antes de registrar un resultado se revisó: por ejemplo, un falso positivo del análisis estático y una medición de rendimiento afectada por la caché del navegador se detectaron y corrigieron antes de informarse.
3. **Revisión:** ambos integrantes revisaron y aprobaron cada apartado.

## Anexo G. Capturas de las pruebas

Figuras de los hallazgos de mayor impacto, citadas en el apartado 6.5. Cada una indica su caso e incidente; la evidencia completa está en la ruta indicada (anexo B).

| Figura | Caso / incidente | Archivo | Qué muestra |
|---|---|---|---|
| **G.1.** Contraseñas en texto plano | SEG-15 / INC-01 (crítico) | `evidencias/20261202_SEG-15_contrasenas_bd.txt` y `20261203_SEG-15_paso2_post_usuarios.txt` (como tabla) | Largo almacenado y formato de las contraseñas, sin mostrar valores |
| **G.2.** Sin límite de intentos | SEG-17 / INC-08 | `evidencias/capturas/20261202_SEG-17_login_tras_intentos.png` | La cuenta entra normalmente después de 15 intentos fallidos |
| **G.3.** Eliminación física de un examen | FUN-05 / INC-05 | `evidencias/capturas/20261201_FUN-05_6b_delete_admin_200.png` | DELETE responde 200 y el registro desaparece de la BD |
| **G.4.** Resumen del escaneo activo de OWASP ZAP | SEG-14 (segunda corrida) | `evidencias/20261203_SEG-14_zap/activo2.html` (captura del resumen de alertas) | 0 alertas altas; alertas medias y bajas |
| **G.5.** Mensaje interno de la BD enviado al cliente | FUN-08 / INC-23 | `evidencias/capturas/20261201_FUN-08_4d_respuesta_500.png` | Error 500 con el mensaje de PostgreSQL |
| **G.6.** Pantalla de pacientes visible para un paciente | FUN-01 / INC-36 | `evidencias/capturas/20261202_FUN-01_paciente_restringida_pacientes.png` | Falta el control de rol en la interfaz |
| **G.7.** Auditoría incompleta | FUN-07 / INC-11 | `evidencias/capturas/20261203_FUN-07_pantalla_auditoria_1.png` | Registros de auditoría visibles para el administrador |
| **G.8.** Carga con 200 usuarios | CP-07 / INC-27 | `evidencias/20261203_CP-07_k6_carga.txt` (como tabla de umbrales) | p95 por operación frente al umbral de 300 ms |
| **G.9.** Lighthouse en móvil | CP-12 / INC-28 | `evidencias/20261203_CP-12_lighthouse/paciente_home_movil.report.html` (captura del resumen) | Rendimiento y LCP del inicio del paciente |
| **G.10.** Compatibilidad en Firefox, móvil | CP-09 | `evidencias/20261203_CP-09_compatibilidad/firefox_paciente_mis-resultados_movil.png` | Mis resultados del paciente en 390 px de ancho |
| **G.11.** Compatibilidad en Edge, escritorio | CP-09 | `evidencias/20261203_CP-09_compatibilidad/edge_medico_examenes_escritorio.png` | Exámenes del médico en escritorio |

**Figura G.1 como tabla** (se consultó solo el largo y si el valor tiene formato bcrypt, sin leer las contraseñas):

| Usuario | Camino de alta | Largo almacenado | ¿Formato bcrypt? |
|---|---|---|---|
| admin | Usuario semilla | 5 | No |
| medico | Usuario semilla | 6 | No |
| paciente | Usuario semilla | 8 | No |
| qa_paciente_b | Autorregistro | 12 | No |
| qa_seg15 | Alta por el administrador (`POST /usuarios`) | 9 | No |

*Un hash bcrypt tiene 60 caracteres y empieza con `$2`; el largo almacenado coincide con el de la contraseña escrita.*

*Al armar el Word: insertar cada imagen bajo su título, revisar que ninguna muestre contraseñas, tokens ni carpetas personales.*
