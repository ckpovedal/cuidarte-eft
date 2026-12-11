# Contexto para asistentes de IA — Examen Final Transversal (EFT) ISY1102, Caso B Cuidarte+

> **Lee solo este archivo para empezar.** No releas los PDF de `docs/` salvo que una tarea lo requiera; su contenido relevante está resumido aquí.
> Actualizado: 2026-12-01 (P7 y P8 agregados; puerto del frontend corregido a 3334; estado de verificación).

## 1. Equipo y plazo

- Integrantes: Carla Poveda L. y Carlos Guerrero U. Sección 003V, docente Mauricio Velasquez Silva, carrera Ingeniería en Informática.
- **Presentación: lunes 14-12-2026** (originalmente el 7-12; fecha modificada). Verificar en AVA la hora límite de subida del PDF, que puede ser anterior.
- Entrega: PDF `ET_SECCION_GRUPO_X.pdf` por AVA.

## 2. Qué se evalúa

- Encargo (informe) grupal: 8 %. Presentación individual: **32 %**. Son 10 minutos por grupo, **expone cada integrante**, y luego hay 5 minutos de preguntas. La nota de la presentación depende de lo que cada uno demuestre.
- Los indicadores y pesos son iguales en el encargo y la presentación:

| Indicador | Peso |
|---|---|
| Plan de pruebas (introducción, alcance, objetivos, estrategia, recursos, cronograma) vinculado a requerimientos y normativa | **24 %** |
| Tipos de prueba (funcionales, no funcionales, seguridad, rendimiento…) y su propósito | 19 % |
| Enfoques y herramientas de prueba de seguridad y su función en la detección de vulnerabilidades | 19 % |
| Importancia de la calidad, la seguridad y el cumplimiento legal, con ejemplos | 14 % |
| Cumplimiento legal y normativo dentro del proceso de desarrollo | 12 % |
| Plan de mantenimiento (continuidad de calidad, seguridad y cumplimiento) | 12 % |

**Conclusión:** cerca del 62 % es documental. Priorizar plan, clasificación y tipos de prueba por sobre la automatización.

### Apartados obligatorios del informe

1. Introducción y contexto (empresa CreaLab, objetivos, arquitectura).
2. Clasificación de requerimientos (funcionales, no funcionales, seguridad, normativos).
3. Ajustes del plan de pruebas (estrategia, tipos, criterios de aceptación, herramientas).
4. Diseño de casos de prueba (entradas, salidas esperadas, resultados).
5. Ejecución de pruebas (diseñadas y automatizadas, con registro de resultados).
6. Resultados, evidencias y capturas, con análisis de hallazgos.
7. Propuesta de mejora.
8. Conclusiones sobre calidad, seguridad y cumplimiento normativo.
9. Anexos.

Formato: títulos Arial **14**, cuerpo Arial 11, interlineado 1,5, márgenes normales. Portada con nombres completos, carrera, sección, docente y fecha. Lenguaje formal técnico.

### Contenidos de la presentación

Introducción; reajustes de la estrategia y del enfoque del plan; reajustes de las pruebas efectuadas; incidentes funcionales, no funcionales, normativos y legales; resumen de las propuestas de mejora.

## 3. El sistema (código nuevo, no es el de la EP3)

- Stack: React + Vite + Tailwind (servido por nginx) → API Express → PostgreSQL 15, cargado desde `BACKEND/sql/dump-cuidarteplus.sql`.
- Levantar según la guía oficial (`docs/1. EFT_Estudiante Levantamiento imágenes en docker`): con Docker iniciado, `docker compose up -d` (o `docker-compose up -d`) desde la raíz, comprobar en Docker Desktop los 3 contenedores y abrir el frontend y `/docs`. Los puertos reales están en el `.env` raíz, no en los valores por defecto del compose. Contenedores `cuidarteplus-postgres-et`, `cuidarteplus-backend-et` y `cuidarteplus-frontend-et`.
- URL: frontend `http://localhost:3334`; API `http://localhost:4445` (Swagger en `/docs`); BD `localhost:15443`. Los puertos se configuran en `.env`.
- Rutas de la API, **sin prefijo `/api`**: `/autenticacion`, `/usuarios`, `/pacientes`, `/examenes`, `/documentos`, `/tipo-examen`, `/auditoria`, `/roles`. Además se sirven archivos estáticos en `/files/documentos`.
- Roles (ERS): Administrador, Médico, Paciente y visitante anónimo (solo registro). **Cada usuario pertenece a una o más empresas.**
- Novedades según el ERS: registro de usuarios RF-2.1 a RF-2.8, varios archivos por examen, navegación de exámenes a través del paciente y control de acceso por rol más estricto. El curso indica que se **corrigieron vulnerabilidades** de la versión anterior.
- Requerimientos: RF-1 (autenticación y sesión), RF-2 (registro), RF-3 (exámenes), RF-4 (visualización), RF-5 (auditoría); NFR-SEG-1 a 9, NFR-PERF-1 a 3, NFR-USAB-1 a 4, NFR-DIS-1 y 2, NFR-COMPAT-1 y 2; RB-1 a RB-3. Restricciones: contraseña de 12 caracteres configurable, bcrypt, TLS en todo y documentos fuertemente controlados.

## 4. Hipótesis iniciales (lectura de código; **no son hallazgos**)

> **Regla:** los hallazgos del informe los detectan las **herramientas** (ZAP, Semgrep, `npm audit`, k6, Lighthouse y los scripts de API y navegador). La IA no busca vulnerabilidades leyendo el código. Estas hipótesis solo orientaron el diseño de casos (`docs/informe/04_diseno_casos.md` §4.5) y no se amplían.

| # | Hallazgo | Requerimiento afectado |
|---|---|---|
| P1 | **`/files/documentos` sirve los documentos clínicos como estáticos, aparentemente sin autenticación** | NFR-SEG-4, Ley 19.628 y 20.584 — posible **crítico** |
| P2 | Todo funciona sobre HTTP, sin TLS | NFR-SEG-1 |
| P3 | Puertos publicados en todas las interfaces, incluida la BD (15443) | Configuración segura (OWASP A02) |
| P4 | `JWT_SECRET` con valor por defecto en `docker-compose.yml` | NFR-SEG-9, OWASP A02/A04 |
| P5 | Sin Helmet (cabeceras de seguridad) y `cors()` abierto a cualquier origen | NFR-SEG-5, OWASP A02 |
| P6 | Sin límite de intentos visible en el login | OWASP A07 |
| P7 | **Contraseñas sin hash**: el login compara en texto plano (`BACKEND/src/routes/auth.js`, `user.contrasena !== password`) y no hay bcrypt en el backend; `/usuarios` recibe `contrasena_hash` del cliente y lo guarda tal cual | Restricción bcrypt del ERS, NFR-SEG, OWASP A04/A07, Ley 19.628 — posible **crítico** |
| P8 | La BD usa `postgres/postgres` por defecto: el `.env` raíz no define `POSTGRES_PASSWORD` y el README la publica | OWASP A02/A07; agrava P3 |
| P9 | No hay ruta de cierre de sesión ni de renovación de token (refresh); el JWT dura 2 h | RF-1.2, NFR-SEG-9 |
| P10 | No se ve eliminación lógica en las rutas (el ERS exige eliminación lógica con confirmación) | RF-3.3 |
| P11 | La subida solo acepta `application/pdf`; el ERS pide PDF, DOC, PPT, JPG y PNG | RF-4.3 |
| P12 | Las respuestas de error devuelven `err.message` | NFR-SEG-5 |
| P13 | Verificación del JWT duplicada en cada archivo de rutas, sin middleware común | Mantenibilidad |
| P14 | Usuarios semilla con contraseña igual al nombre de usuario | NFR-SEG-2, política de contraseñas |

### Estado de verificación (actualizar al ejecutar)

| # | Estado | Evidencia |
|---|---|---|
| P1 | **No confirmado** 02-12: la ruta estática existe sin autenticación, pero la carpeta está vacía porque los PDF se guardan en la BD; responde 404 sin listar | EJ-CP-025 (SEG-12, aprobado con observación) |
| P2 | **Confirmado** 02-12: https falla en la API y en el frontend | EJ-CP-027, INC-CP-22 |
| P3 | **Confirmado** 01-12: los 3 servicios en `0.0.0.0` e IPv6 `[::]`, incluida la BD (15443) | EJ-001, INC-01; `evidencias/20261201_P3_puertos.txt` |
| P4 | **Confirmado en la configuración** 03-12: el compose trae un `JWT_SECRET` por defecto conocido; en este ambiente no se usa porque el `.env` lo define | EJ-CP-037, INC-CP-30 |
| P5 | **Confirmado** 02-12: sin cabeceras de seguridad, `X-Powered-By` y `Server` con versión, CORS `*` | EJ-CP-027, INC-CP-23 |
| P6 | **Confirmado** 02-12: 15 intentos fallidos sin bloqueo ni 429 | EJ-CP-026, INC-CP-21 |
| P7 | **Confirmado** 02-12: las 4 contraseñas en texto plano (Semgrep lo anticipó en INC-04) | EJ-CP-024, INC-CP-20 |
| P8 | **Confirmado en la configuración** 03-12: `POSTGRES_PASSWORD` por defecto `postgres` en el compose y publicada en el README; en este ambiente no se usa | EJ-CP-037, INC-CP-30 |
| P9 | **Confirmado** 01-12: no existe `POST /autenticacion/logout` y el token sigue válido | SEG-06, INC-CP-16 |
| P10 | **Confirmado** 01-12: el DELETE de exámenes es físico | EJ-007, INC-10 |
| P11 | **Confirmado** 01-12: PNG y DOCX rechazados | EJ-CP-008, INC-CP-11 |
| P12 | **Confirmado** 01-12: errores 500 con detalles internos de PostgreSQL | EJ-CP-022, INC-CP-14 y 15 |
| P13 | Fuera del alcance de las pruebas (mantenibilidad); se menciona en el apartado 7 si Carlos lo considera | — |
| P14 | **Confirmado** 04-12 (Carlos): `admin`, `medico` y `paciente` inician sesión con la contraseña igual al nombre de usuario (se registró solo el código HTTP) | EJ-CG-012, INC-CG-11; `evidencias/20261204_SEG-19_credenciales_semilla.txt` |

## 5. Qué se reutiliza de la EP3

Todo está copiado en este repositorio, en la carpeta `referencia_ep3/`:

- `referencia_ep3/EP3_Informe_final.pdf` y `EP3_Presentacion_final.pptx`: **metodología y textos** reutilizables (criterios ISO/IEC 25010, OWASP Top 10:2025, leyes 19.628, 20.584, 21.663 y 21.719 —publicada; entra en vigencia el 15-10-2027 según la Ley 21.855; hasta entonces rige la 19.628—, escala de criticidad, estrategia por riesgo, diagrama de 10 controles y plan de mantenimiento).
- `referencia_ep3/tests/`: **scripts que hay que adaptar** a las rutas nuevas. `api.test.js` y `api-complemento.test.js` (autorización AUT-01 a AUT-11), `cp07-crud-load.k6.js` (carga) y `browser.smoke.mjs` (navegador).
- `referencia_ep3/PROCEDIMIENTO_ZAP.md`: **procedimiento de ZAP** (pasivo y activo autenticado) con las diferencias para el EFT. Los reportes de la EP3 están en `referencia_ep3/zap/`.
- `referencia_ep3/matriz_incidentes_EP2_EP3.csv`: incidentes de la evaluación anterior.
- **Incidentes de la EP3 que hay que volver a probar** (¿siguen en el código nuevo?): pérdida de la nota clínica al editar, datos personales sin cifrar, tramos sin TLS, login sobre 300 ms, autorregistro sin correo, edición limitada de usuarios, validación de archivos DOC/PPT, largo de contraseña fijo, privilegios de BD compartidos, CSP permisiva y error 500 ante entradas malformadas.
- Retroalimentación de la EP2 que sigue vigente: relacionar cada prueba no funcional con su propósito y contexto, y dar ejemplos concretos al explicar la estrategia.

## 6. Plan y división

> **Cronograma vigente por caso:** `docs/informe/03_plan_pruebas.md` §3.9. La tabla siguiente es la división original por día.

| Día | Carla | Carlos |
|---|---|---|
| Mar 1-12 | Repositorio, este archivo, levantar la aplicación | Levantar la aplicación |
| Mié 2-12 | Clasificación de requerimientos y ajuste del plan de pruebas | Análisis estático: `npm audit` + ESLint de seguridad o Semgrep |
| Jue 3-12 | Diseño de casos; adaptar y ejecutar autorización/API | k6 CRUD; Lighthouse en escritorio y móvil |
| Vie 4-12 | ZAP pasivo y activo; regresión de incidentes de la EP3 | Tablas de resultados de sus pruebas |
| Sáb 5-12 | Armar el informe (una sola vez, con las tablas) | Mejora, mantenimiento y conclusiones |
| Dom 6-12 | Presentación, guion individual y ensayo | Igual |

### Tablero de avance (actualizar al cerrar cada tarea)

Orden de trabajo: clasificación (apartado 2) → ajustes del plan (3) → diseño de casos (4) → ejecución por caso, según el cronograma de §3.9 del plan (5) → resultados (6) → mejora y mantenimiento (7) → conclusiones (8) → armar el informe → presentación.

| # | Tarea | Apartado del informe | Responsable | Estado | Archivo |
|---|---|---|---|---|---|
| T1 | Levantar la aplicación | — | Carla | **Hecho** 01-12 | — |
| T2 | Ejecución de los casos de Carla (preparación de datos → SEG → FUN → CP) | 5–6 | Carla (ejecuta), IA (comandos y registro) | **Hecho** 03-12: EJ-001 SEG-19 (fallido), EJ-002 FUN-02 (aprobado), EJ-006 FUN-03 (fallido; INC-05 a 08), EJ-007 FUN-05 (fallido; INC-09 y 10), EJ-CP-008 FUN-06 (fallido; INC-CP-11 y 12), EJ-CP-009 FUN-08 (fallido; INC-CP-13 y 14); EJ-CP-010 a 023 con el script de autorización (9 aprobados, 5 fallidos; INC-CP-15 a 19), EJ-CP-024 SEG-15 (fallido: contraseñas en texto plano; INC-CP-20 crítico), EJ-CP-025 SEG-12 (aprobado: la ruta estática está vacía, con observación), EJ-CP-026 SEG-17 (fallido: sin límite de intentos; INC-CP-21), EJ-CP-027 SEG-18 (fallido: sin TLS, sin cabeceras y CORS abierto; INC-CP-22 y 23), EJ-CP-028 SEG-20 (fallido: datos sensibles sin cifrar; INC-CP-24), EJ-CP-029 SEG-23 (aprobado), EJ-CP-030 SEG-24 (aprobado con observaciones), EJ-CP-031 CP-11 (aprobado), EJ-CP-032 FUN-01 con Playwright (fallido; INC-CP-25 y 26), EJ-CP-033 FUN-04 (fallido: el DELETE borra pero responde 500; INC-CP-18), EJ-CP-034 FUN-07 (fallido: auditoría incompleta; INC-CP-27 y 28), EJ-CP-035 CP-10 (fallido: contrato incompleto; INC-CP-29). EJ-CP-036 SEG-15 paso 2 (fallido: POST /usuarios también en texto plano). EJ-CP-037 SEG-19 complemento (fallido; INC-CP-30), EJ-CP-038 SEG-13 ZAP pasivo (fallido: 0 altas, 5 medias; INC-CP-23). EJ-CP-039 SEG-14 ZAP activo (fallido: el backend se cae 5 veces; INC-CP-31). EJ-CP-040 SEG-14 segunda corrida sin POST /documentos (fallido: sin caídas, 6 errores 500). BD restaurada al respaldo previo a ZAP (1 examen, 3 documentos, 6 usuarios). EJ-CP-041 SEG-25 lista normativa (fallido: 2 cumplen, 4 parciales, 8 no cumplen). **Casos de Carla terminados** | `evidencias/registro_ejecuciones_<persona>.csv` |
| T3 | Clasificación de requerimientos | 2 | Carla + IA | **Aprobado por Carla 03-12** (2.6 reducida a 7 inconsistencias del ERS que cambian las pruebas). **Aprobado por Carlos 11-12** | `docs/informe/02_clasificacion_requerimientos.md` |
| T4 | Ajustes del plan de pruebas | 3 | Carla + IA | **Aprobado por Carla 03-12** (cronograma y riesgos redactados para CreaLab). **Aprobado por Carlos 11-12** | `docs/informe/03_plan_pruebas.md` |
| T5 | Diseño de casos | 4 | Carla + IA | Borrador IA 01-12 (40 casos; se agregaron FUN-08 y SEG-25 tras la revisión de trazabilidad). **Aprobado por Carla 03-12** (tras revisarlo; el "aprobado 01-12" anterior era un error). **Aprobado por Carlos 11-12** | `docs/informe/04_diseno_casos.md` |
| T6 | Análisis estático (`npm audit`, Semgrep) | 5–6 | Carlos | **Hecho** 01-12: SEG-22 Fallido (EJ-003 a 005; INC-02 a 04) | `evidencias/20261201_SEG-22_*`, `qa/SEG-22_sast_sca.ps1` |
| T7 | Autorización/API (adaptar scripts de la EP3) | 5–6 | Carla | **Hecho** 01-12: ejecutado por Carla (EJ-CP-010 a 023) | `qa/api-autorizacion.test.mjs`, `qa/T7_T9_comandos.md` |
| T8 | k6 y Lighthouse | 5–6 | Carlos | En curso: **CP-07 Fallido** 03-12 (EJ-CG-006, INC-CG-06: p95 1.030 ms con 200 usuarios, 0 % de errores); ambiente no reproducible desde clon limpio (EJ-CG-007, INC-CG-05). **CP-12 Fallido** 03-12 (EJ-CG-008; INC-CG-07: LCP móvil de 5,3 a 5,5 s en páginas con sesión; INC-CG-08: contraste insuficiente). **CP-09 Aprobado** 03-12 (EJ-CG-009: Chrome, Edge y Firefox, 45/45). **T8 terminada** Complementos 04-12 (EJ-CG-010 a 013; INC-CG-09 a 12): correo sin confirmar, BD como superusuario, credenciales semilla triviales y texto bajo 12 px | `qa/cp07-crud-load.k6.js`, `evidencias/20261203_CP-07_*` |
| T9 | ZAP pasivo y activo; regresión de la EP3 | 5–6 | Carla | **Hecho** 03-12: SEG-13 (EJ-CP-038) y SEG-14 en 2 corridas (EJ-CP-039 y 040), desde WSL con `--add-host=host.docker.internal:host-gateway`; BD restaurada después | `evidencias/20261203_SEG-1[34]_zap/` |
| T10 | Mejora, mantenimiento y conclusiones | 7–8 | Carlos | **Borradores completos** 03-12: apartado 7 (35 incidentes, hoja de ruta en 4 frentes) y apartado 8 (conclusiones por ISO/IEC 25010, seguridad, cumplimiento normativo en el proceso y limitaciones). **Apartados 7 y 8 aprobados por Carla 06-12 y por Carlos 11-12.** | `docs/informe/07_mejora_mantenimiento.md`, `docs/informe/08_conclusiones.md` |
| T13 | Introducción y contexto | 1 | Carlos + IA | Borrador IA 01-12; aprobado por Carla 03-12 (corregida la vigencia de la Ley 21.719 y el propósito); **Aprobado por Carlos 11-12** | `docs/informe/01_introduccion.md` |
| T11 | Armar el informe (Word → PDF) | todos | Carla | Pendiente. **Borradores IA de los apartados 5, 6 y 9 listos** 03-12 (apartados 5, 6 y 9 **aprobados por Carla 06-12**; en 6.5 las figuras quedan referenciadas y se muestran en el anexo G) (`docs/informe/05_ejecucion.md`, `06_resultados.md`, `09_anexos.md`); **aprobados también por Carlos 11-12**, con el anexo F (uso de IA) incluido. Falta: consolidar, gráficos, diagramas y Word | — |
| T12 | Presentación y guiones individuales | — | Ambos | Pendiente | — |

Recortes deliberados: sin matriz completa de compatibilidad ni pruebas con usuarios reales; Lighthouse cubre rendimiento, accesibilidad y responsividad.

## 7. Reglas para cualquier IA en este proyecto

1. **Sin ejecución no hay resultado.** No presentar como ejecutado nada sin log o captura. Distinguir siempre entre ejecutado, parcial y pendiente. En la EP2 una IA inventó resultados; esto no puede repetirse.
2. **Límite de 45 minutos por herramienta.** Si no funciona, se documenta como limitación y se sigue. Nada de "etapas" de preparación sin fin.
3. **La persona ejecuta y pega solo resúmenes** (`head -40`, conteos). Si Carla pide el paso a paso, entregar los comandos explicados sin ejecutarlos.
4. **No instalar herramientas sin autorización** de la persona.
5. **Secretos:** los `.env` no se versionan (están en `.gitignore`; usar `.env.example`). No escribir credenciales en código, logs ni evidencias.
6. Las pruebas se ejecutan solo contra la instalación local con datos de prueba. Puertos locales, nunca servicios externos.
7. **Registro de resultados** (fuente única para los apartados 5 y 6 del informe; nada se informa si no está aquí):
   - **Un registro por persona; cada uno escribe solo en los suyos** (así no hay conflictos en git):
     - `evidencias/registro_ejecuciones_carla.csv` y `evidencias/registro_ejecuciones_carlos.csv`: **una fila por ejecución**, con caso, requerimiento, tipo de prueba, herramienta, resultado esperado y obtenido, estado, ruta de la evidencia e incidente asociado.
     - `evidencias/incidentes_carla.csv` y `evidencias/incidentes_carlos.csv`: **una fila por incidente**, con severidad (Crítico/Alto/Medio/Bajo), origen (nuevo del EFT o regresión de la EP3), recomendación y estado (Abierto/Corregido/Aceptado).
   - **IDs nuevos con iniciales:** Carla `EJ-CP-008`, `INC-CP-11`…; Carlos `EJ-CG-006`, `INC-CG-05`… (cada uno continúa su propia numeración). Los IDs anteriores al 01-12 (EJ-001 a 007, INC-01 a 10) se conservan sin cambios.
   - **Consolidación para el informe:** `python3 qa/consolidar_registros.py` une los archivos y genera `evidencias/registro_consolidado.csv` e `incidentes_consolidado.csv`, con los incidentes renumerados por severidad (INC-01 el más grave) y la columna "ID de trabajo" para la trazabilidad. Se ejecuta una sola vez, al armar el informe; los consolidados no se editan a mano.
   - Estados de una ejecución: **Aprobado** (el sistema cumple), **Fallido** (no cumple; genera o actualiza un INC), **Parcial**, **Bloqueado** (no se pudo ejecutar; se anota el motivo) y **Pendiente**.
   - Archivos crudos en `evidencias/` con el nombre `AAAAMMDD_<caso>_<descripción>.<ext>`; capturas en `evidencias/capturas/` con el mismo patrón; scripts en `qa/`.
   - CSV separados por `;` y con BOM UTF-8, para abrirlos en Excel. Antes de versionar una evidencia, revisar que no contenga tokens ni contraseñas.
   - El campo "Caso" usa los ID del apartado 4 (SEG-xx, FUN-xx, CP-xx). Las hipótesis P se cruzan con su caso en §4.5 de ese apartado.
8. `git status` muestra unos 31 archivos modificados que solo difieren en los saltos de línea (CRLF/LF). No commitearlos; se resolverá con un `.gitattributes`.
