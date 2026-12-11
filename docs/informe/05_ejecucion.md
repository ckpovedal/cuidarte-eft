# 5. Ejecución de pruebas

> **Borrador de trabajo (IA, 03-12-2026). Aprobado por Carla el 06-12-2026. Aprobado por Carlos el 11-12-2026.**
> Fuente única: `evidencias/registro_ejecuciones_carla.csv` y `registro_ejecuciones_carlos.csv` (49 ejecuciones al 04-12-2026). Registros consolidados el 11-12-2026 con `qa/consolidar_registros.py`: los incidentes usan la **numeración final** (INC-01 a INC-39, por severidad); la equivalencia con el ID de trabajo está en `evidencias/incidentes_consolidado.csv`. Las ejecuciones conservan su ID (EJ-…), que es el de `evidencias/registro_consolidado.csv`.

## 5.1 Ambiente y condiciones de ejecución

Todas las pruebas se ejecutaron sobre la **versión 2.0 de Cuidarte+ instalada localmente** desde el `docker-compose.yml` entregado por CreaLab, con tres contenedores (frontend con nginx, API con Express y PostgreSQL 15), y **solo con datos ficticios**. Ninguna prueba se dirigió a un ambiente distinto del local.

| Elemento | Detalle |
|---|---|
| Equipos | Dos equipos con Windows 11 y WSL2 (uno por integrante): Docker Desktop en el de Carlos y Docker Engine en WSL2 en el de Carla |
| Aplicación | Puertos 3334 (frontend), 4445 (API) y 15443 (BD), configurados en un `.env` local no versionado, con secretos generados para el ambiente de pruebas |
| Datos de prueba | Usuarios semilla del dump (`admin`, `medico` y `paciente`), pacientes y exámenes ficticios creados en FUN-02, FUN-03, FUN-05 y FUN-06, y documentos ficticios de `qa/datos/` |
| Credenciales | Solo en `qa/.env`, ignorado por git. Ningún script, evidencia ni este informe contiene contraseñas o tokens; los reportes se revisaron antes de versionarse |
| Condiciones de medición | Para las pruebas de rendimiento (CP-07, CP-12) se detuvieron los demás contenedores del equipo, de modo que solo se ejecutara Cuidarte+ |

## 5.2 Cronograma ejecutado

| Fecha | Ejecución | Responsable |
|---|---|---|
| Mar 01-12 | Configuración segura de puertos (SEG-19); preparación de datos y casos funcionales (FUN-02, 03, 05, 06 y 08); análisis estático y de dependencias (SEG-22) | Carla y Carlos |
| Mié 02-12 | Script de autorización (SEG-01 a 11, 16, 21 y CP-01); almacenamiento de contraseñas, archivos, límite de intentos, transporte, cifrado, logs y respaldo (SEG-12, 15, 17, 18, 20, 23 y 24); transferencia de documentos (CP-11); recorrido de interfaz (FUN-01) | Carla |
| Jue 03-12 | Gestión de usuarios y auditoría (FUN-04 y 07); contrato de la API (CP-10); OWASP ZAP pasivo y activo (SEG-13 y 14); secretos por defecto (SEG-19); lista normativa (SEG-25); carga (CP-07), rendimiento web y accesibilidad (CP-12) y compatibilidad (CP-09) | Carla y Carlos |
| Vie 04-12 | Complementos para cerrar puntos no evaluados: regresiones de confirmación por correo y de privilegios de BD, credenciales de los usuarios semilla (hipótesis P14) y tamaño mínimo de fuente | Carlos |

Se ejecutaron **39 de los 40 casos** diseñados, un día antes de lo previsto en el cronograma del plan (apartado 3). El caso restante, la prueba de usabilidad con adultos mayores (CP-08), quedó fuera del alcance porque requiere participantes reales; su cobertura parcial la entrega la auditoría de accesibilidad de CP-12.

## 5.3 Herramientas utilizadas

| Herramienta y versión | Enfoque | Casos |
|---|---|---|
| Script de autorización `qa/api-autorizacion.test.mjs` (`node:test` + `fetch`, Node 24) | Autorización y sesión, caja negra | SEG-01 a 11, 16, 21; CP-01 |
| Script de navegador `qa/navegador.test.mjs` (Playwright 1.65 con Chrome) | Funcional de interfaz | FUN-01 |
| Script de compatibilidad `qa/cp09-compatibilidad.mjs` (Chrome 158, Edge 158 y Firefox 161) | Compatibilidad y diseño responsivo | CP-09 |
| `npm audit` (npm 11.19.1) | SCA (dependencias) | SEG-22 |
| Semgrep 1.186.0 (224 reglas: JavaScript, Node.js, OWASP Top 10, React y secretos) | SAST, caja blanca | SEG-22 |
| OWASP ZAP (imagen verificada por digest, la misma del ciclo anterior) | DAST pasivo y activo autenticado | SEG-13, SEG-14 |
| k6 2.4.0 | Carga y rendimiento | CP-07 |
| Lighthouse 13.7.0 con Chrome 158 | Rendimiento web y accesibilidad | CP-12 |
| curl, psql, Docker CLI | Configuración, transporte y almacenamiento | SEG-12, 15, 17 a 20, 23, 24; CP-11 |
| Navegador con DevTools y Swagger (`/docs`) | Funcional manual | FUN-02 a 08; CP-10 |

## 5.4 Pruebas automatizadas

| Script | Qué automatiza | Volumen | Tiempo de ejecución |
|---|---|---|---|
| Autorización y API | Login por rol, inyección SQL, tokens falsificados, permisos por rol, acceso cruzado entre pacientes, política de contraseñas, entradas malformadas y latencia del login | 14 casos, 92 solicitudes | 1,4 s |
| Carga (k6) | 198 usuarios de lectura y 2 de escritura (alta, consulta, modificación y baja de exámenes) | 90.148 solicitudes, 120.068 verificaciones | 7 min |
| Rendimiento web (Lighthouse) | 5 páginas en móvil y escritorio, con sesión iniciada y caché vaciada antes de cada medición | 10 mediciones | ≈ 5 min |
| Compatibilidad | Login por el formulario real y 5 páginas en 3 tamaños de pantalla | 45 combinaciones en 3 navegadores | ≈ 3 min |
| Navegador (FUN-01) | Recorrido por rol, páginas restringidas y mensajes de error | 3 roles, 30 capturas | — |
| OWASP ZAP | Análisis pasivo del frontend y la API; ataques activos sobre las 26 operaciones de la especificación OpenAPI | 2 objetivos pasivos; 2 corridas activas | ≈ 3 a 15 min por corrida |

Todos los scripts están en `qa/` (anexo C) y pueden volver a ejecutarse tras cada corrección.

## 5.5 Registro de ejecuciones

| ID | Fecha | Ejecutor | Caso | Tipo de prueba | Herramienta | Estado | Incidentes |
|---|---|---|---|---|---|---|---|
| EJ-001 | 01-12 | Carla | SEG-19 | Configuración | docker | Fallido | INC-03 |
| EJ-002 | 01-12 | Carla | FUN-02 | Funcional | Navegador, psql | Aprobado | — |
| EJ-003 | 01-12 | Carlos | SEG-22 | SCA (backend) | npm audit | Fallido | INC-04 |
| EJ-004 | 01-12 | Carlos | SEG-22 | SCA (frontend) | npm audit | Fallido | INC-14 |
| EJ-005 | 01-12 | Carlos | SEG-22 | SAST | Semgrep | Fallido | INC-15 |
| EJ-006 | 01-12 | Carla | FUN-03 | Funcional | Navegador, psql | Fallido | INC-16, INC-17, INC-34, INC-18 |
| EJ-007 | 01-12 | Carla | FUN-05 | Funcional y regresión | Navegador, Swagger, psql | Fallido | INC-19, INC-05 |
| EJ-CP-008 | 01-12 | Carla | FUN-06 | Funcional y regresión | Navegador, psql | Fallido | INC-20, INC-21 |
| EJ-CP-009 | 01-12 | Carla | FUN-08 | Funcional | Navegador, DevTools | Fallido | INC-22, INC-23 |
| EJ-CP-010 | 02-12 | Carla | SEG-01 | Autorización y sesión | Script de autorización | Aprobado | — |
| EJ-CP-011 | 02-12 | Carla | SEG-02 | Autorización y sesión | Script de autorización | Aprobado | — |
| EJ-CP-012 | 02-12 | Carla | SEG-03 | Autorización y sesión | Script de autorización | Aprobado | — |
| EJ-CP-013 | 02-12 | Carla | SEG-04 | Autorización y sesión | Script de autorización | Fallido | INC-35 |
| EJ-CP-014 | 02-12 | Carla | SEG-05 | Autorización y sesión | Script de autorización | Aprobado | — |
| EJ-CP-015 | 02-12 | Carla | SEG-06 | Autorización y sesión | Script de autorización | Fallido | INC-06 |
| EJ-CP-016 | 02-12 | Carla | SEG-07 | Autorización y sesión | Script de autorización | Aprobado | — |
| EJ-CP-017 | 02-12 | Carla | SEG-08 | Autorización y sesión | Script de autorización | Aprobado | — |
| EJ-CP-018 | 02-12 | Carla | SEG-09 | Autorización y sesión | Script de autorización | Aprobado | — |
| EJ-CP-019 | 02-12 | Carla | SEG-10 | Autorización y sesión | Script de autorización | Fallido | INC-22 |
| EJ-CP-020 | 02-12 | Carla | SEG-11 | Autorización y sesión | Script de autorización | Aprobado | — |
| EJ-CP-021 | 02-12 | Carla | SEG-16 | Autorización y sesión | Script de autorización | Fallido | INC-07, INC-25 |
| EJ-CP-022 | 02-12 | Carla | SEG-21 | Autorización y sesión | Script de autorización | Fallido | INC-23, INC-24 |
| EJ-CP-023 | 02-12 | Carla | CP-01 | Rendimiento | Script de autorización | Aprobado | — |
| EJ-CP-024 | 02-12 | Carla | SEG-15 | Almacenamiento de credenciales | psql | Fallido | INC-01 |
| EJ-CP-025 | 02-12 | Carla | SEG-12 | Acceso directo a archivos | curl, navegador | Aprobado | — |
| EJ-CP-026 | 02-12 | Carla | SEG-17 | Autenticación | curl | Fallido | INC-08 |
| EJ-CP-027 | 02-12 | Carla | SEG-18 | Transporte y cabeceras | curl | Fallido | INC-09, INC-26 |
| EJ-CP-028 | 02-12 | Carla | SEG-20 | Datos en reposo | psql | Fallido | INC-10 |
| EJ-CP-029 | 02-12 | Carla | SEG-23 | Registro de eventos | docker compose logs | Aprobado | — |
| EJ-CP-030 | 02-12 | Carla | SEG-24 | Respaldo y recuperación | pg_dump, pg_restore | Aprobado | — |
| EJ-CP-031 | 02-12 | Carla | CP-11 | Rendimiento (documentos) | curl | Aprobado | — |
| EJ-CP-032 | 02-12 | Carla | FUN-01 | Funcional y usabilidad | Playwright | Fallido | INC-36, INC-37 |
| EJ-CP-033 | 03-12 | Carla | FUN-04 | Funcional | Navegador, psql | Fallido | INC-25, INC-23 |
| EJ-CP-034 | 03-12 | Carla | FUN-07 | Funcional y normativo | psql, navegador | Fallido | INC-11, INC-30 |
| EJ-CP-035 | 03-12 | Carla | CP-10 | Contrato de la API | Swagger, curl | Fallido | INC-39 |
| EJ-CP-036 | 03-12 | Carla | SEG-15 | Almacenamiento de credenciales | psql | Fallido | INC-01, INC-07 |
| EJ-CP-037 | 03-12 | Carla | SEG-19 | Configuración | grep, docker | Fallido | INC-31 |
| EJ-CP-038 | 03-12 | Carla | SEG-13 | DAST pasivo | OWASP ZAP | Fallido | INC-26 |
| EJ-CP-039 | 03-12 | Carla | SEG-14 | DAST activo | OWASP ZAP | Fallido | INC-12, INC-24, INC-26 |
| EJ-CP-040 | 03-12 | Carla | SEG-14 | DAST activo (2.ª corrida) | OWASP ZAP | Fallido | INC-12, INC-24, INC-26 |
| EJ-CP-041 | 03-12 | Carla | SEG-25 | Normativo | Lista de verificación | Fallido | (cita los existentes) |
| EJ-CG-006 | 03-12 | Carlos | CP-07 | Carga y rendimiento | k6 | Fallido | INC-27 |
| EJ-CG-007 | 03-12 | Carlos | CP-07 (ambiente) | Configuración y despliegue | Docker Compose | Fallido | INC-38 |
| EJ-CG-008 | 03-12 | Carlos | CP-12 | Rendimiento web y accesibilidad | Lighthouse | Fallido | INC-28, INC-29 |
| EJ-CG-009 | 03-12 | Carlos | CP-09 | Compatibilidad | Chrome, Edge, Firefox | Aprobado | — |
| EJ-CG-010 | 04-12 | Carlos | FUN-02 (complemento) | Funcional (regresión) | Solicitudes a la API | Fallido | INC-32 |
| EJ-CG-011 | 04-12 | Carlos | SEG-19 (complemento) | Configuración (regresión) | Docker CLI, psql | Fallido | INC-13 |
| EJ-CG-012 | 04-12 | Carlos | SEG-19 (complemento) | Credenciales por defecto | Solicitudes a la API | Fallido | INC-02 |
| EJ-CG-013 | 04-12 | Carlos | CP-12 (complemento) | Accesibilidad (tamaño de fuente) | Chrome, Edge, Firefox | Fallido | INC-33 |

Las cuatro ejecuciones "complemento" no cambian el estado de los casos diseñados: cierran puntos que quedaron sin evaluar (dos regresiones del ciclo anterior, la hipótesis P14 y el tamaño de fuente que Lighthouse 13 ya no mide) y se informan junto al caso más cercano.

El detalle de cada ejecución (entrada, resultado esperado, resultado obtenido y ruta de la evidencia) está en los registros CSV (anexo B).

## 5.6 Desviaciones y re-ejecuciones

Durante la ejecución se presentaron situaciones que obligaron a repetir o ajustar una prueba. Se documentan porque afectan la validez de los resultados:

| Caso | Situación | Tratamiento |
|---|---|---|
| CP-07 (ambiente) | La versión no se construyó desde un clon limpio en Windows: faltaba una carpeta copiada por el Dockerfile y el script de inicio de la BD tenía saltos de línea CRLF, por lo que la BD quedó vacía | Se corrigió solo en el ambiente local, sin modificar el código entregado, y se registró como incidente (INC-38) |
| CP-07 | La primera prueba de humo falló por un error del script de carga (los identificadores llegan como texto desde PostgreSQL) | Se corrigió el script; la prueba de humo posterior pasó con 0 % de errores antes de la carga con 200 usuarios |
| CP-12 | La primera corrida entregó tiempos irreales (LCP de 0,10 s en móvil) porque la opción que conserva la sesión impedía vaciar la caché del navegador | Se descartó para rendimiento, se agregó el vaciado de caché antes de cada medición y se repitieron las 10 mediciones en frío. La corrida descartada se conserva con su motivo |
| CP-12 | Una medición falló por un error de la herramienta (`NO_FCP`) | Se repitió con el mismo procedimiento y quedó anotada en el contexto de la evidencia |
| CP-09 | La primera corrida no evaluó Firefox por un error del script, y la segunda se hizo con las listas vacías | Se corrigió el script y se creó un examen ficticio para cubrir tablas con datos; ambas corridas previas se conservan con su motivo |
| SEG-14 | En la primera corrida activa, el backend se cayó 5 veces y el escaneo terminó con cobertura parcial | Se registró como incidente (INC-12) y se hizo una segunda corrida sin la operación que provocaba la caída, para cubrir el resto de la API. Después se restauró la BD desde el respaldo previo |
| SEG-15 y SEG-19 | Cada caso tenía un paso pendiente después de la primera ejecución | Se completaron en una segunda ejecución (EJ-CP-036 y EJ-CP-037) |
| FUN-01 | El script de navegador necesitó 3 corridas de ajuste | Se informa solo la corrida final |
