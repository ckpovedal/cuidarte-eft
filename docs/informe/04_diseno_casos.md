# 4. Diseño de casos de prueba

> **Borrador de trabajo (IA, 01-12-2026). Aprobado por Carla el 03-12-2026. Aprobado por Carlos el 11-12-2026.**
> Los resultados esperados salen del ERS v2.0 y de la clasificación del apartado 2. Los **resultados obtenidos** se registran solo al ejecutar, en `evidencias/registro_ejecuciones_<persona>.csv`.

## 4.1 Criterios de diseño

- **Continuidad con el ciclo de pruebas anterior:** se conservan sus identificadores cuando la prueba es la misma (SEG-01 a SEG-11, SEG-13, FUN-01, CP-01, CP-07 a CP-10), para comparar resultados entre versiones. Los casos nuevos continúan la numeración.
- **Prefijos:** SEG = seguridad; FUN = funcional; CP = no funcional (rendimiento, usabilidad y compatibilidad).
- **Origen de cada caso:**
  - **Reutilizado:** misma prueba del ciclo de pruebas anterior, adaptada a las rutas nuevas (sin prefijo `/api`).
  - **Regresión:** comprueba si un incidente del ciclo de pruebas anterior sigue presente.
  - **Nuevo:** cubre una funcionalidad nueva del ERS v2.0 o un hallazgo P del reconocimiento inicial.
- **Cada caso se ejecuta con una herramienta** (columna "Herramienta"). Un hallazgo se informa solo si lo detecta y registra la herramienta en la ejecución. Las hipótesis P1 a P14 provienen de una lectura inicial del código; únicamente orientaron qué probar y no se informan como resultados.
- **Prioridad:** igual al riesgo del requerimiento (apartado 2.1). Los casos críticos se ejecutan primero.
- **Datos de prueba:** solo cuentas y datos ficticios del ambiente local. Las credenciales se leen desde variables de entorno (`qa/.env`, ignorado por git) y **nunca se escriben en scripts, evidencias ni en este informe**.

## 4.2 Datos de prueba y preparación

| Dato | Origen | Uso |
|---|---|---|
| Usuarios semilla `admin`, `medico` y `paciente` (uno por rol) | Dump `BACKEND/sql/dump-cuidarteplus.sql` | Pruebas por rol |
| Paciente A: Juan Pérez, RUT 11111111-1, vinculado al usuario `paciente` | Dump | Dueño de los exámenes de prueba |
| Paciente B, ficticio | Se crea en FUN-02 (autorregistro) y FUN-03 (registro por el médico) | Casos cruzados (IDOR) |
| Examen con documento PDF ficticio, perteneciente al paciente A | Se crea en FUN-05 y FUN-06 | FUN-08, SEG-11, SEG-12 y CP-11 |

Por eso el orden de ejecución parte con FUN-02, FUN-03, FUN-05 y FUN-06, que generan los datos que necesitan los casos de autorización.

## 4.3 Fichas de los casos críticos

### SEG-12 · Acceso directo a documentos clínicos sin autenticación

| Campo | Contenido |
|---|---|
| Requerimiento | RF-4.2, RF-4.4, NFR-SEG-4; Ley 19.628 y 20.584 |
| Prioridad / origen | **Crítico** / Nuevo (P1) |
| Descripción | Verificar que un documento clínico no se pueda descargar sin un token válido ni con el token de un paciente que no es su dueño |
| Precondiciones | Existe un PDF ficticio subido a un examen del paciente A (FUN-06) |
| Pasos | 1) Obtener el nombre del archivo almacenado. 2) Pedir `GET /files/documentos/<archivo>` sin cabecera `Authorization`. 3) Repetirlo con el token del paciente B. 4) Repetirlo con el token del paciente A |
| Resultado esperado | Pasos 2 y 3: **401 o 403**, sin contenido del archivo. Paso 4: **200** |
| Criterio de aceptación | Ningún documento se entrega sin autenticación ni a un paciente ajeno |
| Evidencia | Códigos HTTP (curl) y captura del navegador en modo incógnito |

### SEG-15 · Almacenamiento de contraseñas con bcrypt

| Campo | Contenido |
|---|---|
| Requerimiento | NFR-SEG-2; restricción de hashing del ERS; Ley 19.628 |
| Prioridad / origen | **Crítico** / Nuevo (P7, P14) |
| Descripción | Verificar que las contraseñas se almacenen como hash bcrypt y nunca en texto plano |
| Precondiciones | Ambiente levantado; usuario creado con FUN-02 |
| Pasos | 1) Consultar en la BD el largo y el prefijo de la columna `contrasena`, sin mostrar su valor. 2) Crear un usuario por `POST /usuarios` (alta por el administrador, pestaña "Crear usuario") y repetir la consulta; el autorregistro (`POST /autenticacion/registro`) queda cubierto por el usuario de FUN-02. 3) Revisar el código de inicio de sesión con el hallazgo de Semgrep de SEG-22 |
| Resultado esperado | Todos los valores comienzan con `$2` y tienen 60 caracteres; el login usa `bcrypt.compare` |
| Criterio de aceptación | El 100 % de las contraseñas almacenadas son hashes bcrypt |
| Evidencia | Salida de la consulta (largo y booleano `es_bcrypt`) y extracto del código |

### SEG-10 · Acceso a la ficha y los exámenes de otro paciente (IDOR)

| Campo | Contenido |
|---|---|
| Requerimiento | RF-4.1, RF-2.5, NFR-SEG-4, RB-1; Ley 20.584 |
| Prioridad / origen | **Crítico** / Reutilizado (ciclo anterior) |
| Descripción | Verificar que un paciente no pueda consultar la ficha ni los exámenes de otro paciente cambiando el identificador |
| Precondiciones | Pacientes A y B con cuentas activas; el paciente A tiene un examen |
| Pasos | 1) Iniciar sesión como B. 2) Pedir `GET /pacientes/{id de A}`. 3) Pedir `GET /examenes/paciente/{id de A}`. 4) Pedir `GET /documentos/examen/{id del examen de A}` |
| Resultado esperado | **403** en los tres casos, sin datos clínicos de A en el cuerpo |
| Criterio de aceptación | Ninguna solicitud cruzada devuelve datos ajenos |
| Evidencia | Salida del script de autorización (JSON) |

### SEG-06 · Revocación del token al cerrar sesión

| Campo | Contenido |
|---|---|
| Requerimiento | RF-1.2, NFR-SEG-9 |
| Prioridad / origen | Alto / Reutilizado (ciclo anterior) + P9 |
| Descripción | Verificar que, después de cerrar sesión, el token deje de ser aceptado |
| Precondiciones | Usuario médico con sesión iniciada |
| Pasos | 1) Iniciar sesión y guardar el token. 2) Cerrar sesión (endpoint de logout, si existe). 3) Reutilizar el token en `GET /pacientes` |
| Resultado esperado | Paso 3: **401** |
| Criterio de aceptación | Un token cerrado no da acceso. Si no existe un endpoint de cierre, el caso queda **Fallido**: el requisito no está implementado |
| Evidencia | Salida del script; revisión de la especificación OpenAPI en `/docs` |

### FUN-05 · Ciclo de vida de un examen médico

| Campo | Contenido |
|---|---|
| Requerimiento | RF-3.1, RF-3.2, RF-3.3, NFR-USAB-4 |
| Prioridad / origen | Alto / Nuevo + regresión del ciclo anterior (pérdida de la nota clínica) + P10 |
| Descripción | Verificar que el médico cree, edite y elimine un examen accediendo a través del paciente, sin pérdida de datos y con eliminación lógica |
| Precondiciones | Sesión de médico; paciente A existente |
| Pasos | 1) Desde la ficha del paciente A, crear un examen con nota clínica. 2) Editar solo el tipo o la fecha. 3) Revisar que la nota clínica se conserve. 4) Eliminar el examen. 5) Revisar que se pida confirmación. 6) Consultar en la BD si el registro persiste marcado como eliminado |
| Resultado esperado | Examen creado (201); edición sin pérdida de la nota; confirmación antes de eliminar; registro conservado con una marca lógica, no borrado físicamente |
| Criterio de aceptación | Se cumplen los cuatro resultados |
| Evidencia | Capturas del navegador y consulta a la BD |

## 4.4 Listado completo de casos

| ID | Nombre | Tipo | Requerimiento | Prioridad | Origen | P | Herramienta | Responsable |
|---|---|---|---|---|---|---|---|---|
| SEG-01 | Login válido por rol | Seguridad | RF-1.1 | Alto | Reutilizado | — | Script de API | Carla |
| SEG-02 | Rechazo de contraseña incorrecta, sin revelar si el usuario existe | Seguridad | RF-1.1 | Alto | Reutilizado | — | Script de API | Carla |
| SEG-03 | Inyección SQL en credenciales | Seguridad | NFR-SEG-5 | Alto | Reutilizado | — | Script de API | Carla |
| SEG-04 | Acceso sin autenticación a rutas protegidas | Seguridad | NFR-SEG-4 | **Crítico** | Reutilizado | — | Script de API | Carla |
| SEG-05 | Token inválido, falsificado o con algoritmo `none` | Seguridad | NFR-SEG-9 | Alto | Reutilizado | — | Script de API | Carla |
| SEG-06 | Token revocado tras el cierre de sesión | Seguridad | RF-1.2 | Alto | Reutilizado | P9 | Script de API | Carla |
| SEG-07 | Permisos del rol paciente (solo lectura) | Seguridad | RB-1 | Alto | Reutilizado | — | Script de API | Carla |
| SEG-08 | Permisos del rol médico | Seguridad | RB-3, RF-2, RF-3 | Alto | Reutilizado | — | Script de API | Carla |
| SEG-09 | Permisos del rol administrador | Seguridad | RB-2, RF-2.6 a 2.8 | Alto | Reutilizado | — | Script de API | Carla |
| SEG-10 | Ficha y exámenes de otro paciente (IDOR) | Seguridad | RF-4.1, RF-2.5 | **Crítico** | Reutilizado | — | Script de API | Carla |
| SEG-11 | Descarga no autorizada de un documento por la API | Seguridad | RF-4.2 | **Crítico** | Reutilizado | — | Script de API | Carla |
| SEG-12 | Acceso directo a documentos sin autenticación | Seguridad | RF-4.2, RF-4.4 | **Crítico** | Nuevo | P1 | curl | Carla |
| SEG-13 | Escaneo pasivo con OWASP ZAP | Seguridad (DAST) | NFR-SEG-1, 5 | Alto | Reutilizado | — | ZAP | Carla |
| SEG-14 | Escaneo activo autenticado con OWASP ZAP | Seguridad (DAST) | NFR-SEG-5 | Alto | Reutilizado | — | ZAP | Carla |
| SEG-15 | Contraseñas almacenadas con bcrypt | Seguridad | NFR-SEG-2 | **Crítico** | Nuevo | P7, P14 | Consulta a la BD | Carla |
| SEG-16 | Política de contraseñas: 12 caracteres y complejidad | Seguridad | Restricción, RF-2.1 | Alto | Regresión | — | Script de API | Carla |
| SEG-17 | Límite de intentos de inicio de sesión | Seguridad | RF-1.1; OWASP A07 | Alto | Nuevo | P6 | curl | Carla |
| SEG-18 | TLS, cabeceras de seguridad y CORS | Seguridad | NFR-SEG-1, 5 | Alto | Regresión | P2, P5 | curl | Carla |
| SEG-19 | Configuración segura: puertos, secretos y contraseñas por defecto | Seguridad | NFR-SEG-9; OWASP A02 | Alto | Nuevo | P3, P4, P8 | docker, grep | Carla |
| SEG-20 | Cifrado de datos sensibles en reposo | Seguridad | NFR-SEG-3 | Alto | Regresión | — | Consulta a la BD | Carla |
| SEG-21 | Errores controlados: sin 500 ni detalles internos ante entradas malformadas | Seguridad | NFR-SEG-5; validación en el servidor | Medio | Regresión | P12 | Script de API | Carla |
| SEG-22 | Análisis estático y de dependencias | Seguridad (SAST/SCA) | NFR-SEG-5 | Alto | Nuevo | P13 | `npm audit`, Semgrep | Carlos |
| SEG-23 | Logs sin contraseñas ni tokens | Seguridad | NFR-SEG-6 | Medio | Nuevo | — | `docker compose logs` | Carla |
| SEG-24 | Respaldo y restauración de la BD | Seguridad, fiabilidad | NFR-SEG-7 | Medio | Nuevo | — | `pg_dump` y restauración | Carla |
| SEG-25 | Lista de verificación de cumplimiento normativo (leyes 19.628, 21.719, 20.584 y 21.663), contrastada con los resultados de los demás casos | Normativo | NFR-SEG-8 | **Alto** | Nuevo | — | Lista de verificación | Carla |
| FUN-01 | Recorrido de la interfaz en el navegador, incluidas la página de ayuda y los mensajes de error | Funcional | RF-2, RF-3, NFR-USAB-3, NFR-USAB-4 | Alto | Reutilizado | — | Script de navegador (Playwright, `qa/navegador.test.mjs`) | Carla |
| FUN-02 | Autorregistro con rol paciente por defecto | Funcional | RF-2.1 | Alto | Nuevo | — | Navegador y API | Carla |
| FUN-03 | Búsqueda por RUT, registro, edición y visualización de pacientes | Funcional | RF-2.2 a 2.5 | Alto | Nuevo | — | Navegador y API | Carla |
| FUN-04 | Gestión de usuarios por el administrador (listar, editar roles, eliminar) | Funcional | RF-2.6 a 2.8 | Alto | Regresión | — | Navegador y API | Carla |
| FUN-05 | Ciclo de vida de un examen médico | Funcional | RF-3.1 a 3.3 | Alto | Nuevo + regresión | P10 | Navegador y BD | Carla |
| FUN-06 | Carga de varios archivos y formatos permitidos | Funcional | RF-4.3, RF-4.4 | Medio | Regresión | P11 | Navegador y API | Carla |
| FUN-07 | Registro de auditoría de acciones críticas | Funcional, normativo | RF-5.1 | Alto | Nuevo | — | API y BD | Carla |
| FUN-08 | El paciente visualiza, busca y descarga sus propios exámenes (panel, últimos exámenes cargados y buscador) | Funcional | RF-4.1, RF-4.2, NFR-USAB-2 | Alto | Nuevo | — | Navegador | Carla |
| CP-10 | Contrato de la API (OpenAPI) | Funcional | ERS 3.1.2 | Bajo | Reutilizado | — | Swagger `/docs` | Carla |
| CP-01 | Latencia de inicio de sesión < 300 ms | Rendimiento | NFR-PERF-1 | Medio | Regresión | — | Script de API | Carla |
| CP-07 | Carga CRUD con 200 usuarios concurrentes | Carga | NFR-PERF-1, 3 | Medio | Reutilizado | — | k6 | Carlos |
| CP-11 | Subida y descarga de documentos en 10 s o menos | Rendimiento | RF-4.4 | Medio | Nuevo | — | curl con tiempos | Carla |
| CP-12 | Carga en móvil < 2 s, accesibilidad y diseño responsivo | Rendimiento, usabilidad | NFR-PERF-2, NFR-USAB-1, NFR-COMPAT-2 | Medio | Nuevo | — | Lighthouse | Carlos |
| CP-09 | Compatibilidad de navegadores (Chrome y Firefox) | Compatibilidad | NFR-COMPAT-1 | Bajo | Reutilizado | — | Manual | Carlos |
| CP-08 | Usabilidad con adultos mayores | Usabilidad | NFR-USAB | — | Reutilizado | — | **Fuera de alcance** (recorte, ver apartado 3) | — |

**Total:** 40 casos: 25 de seguridad, 8 funcionales, 1 de contrato de la API y 6 no funcionales. Del total, 5 son críticos y 1 queda fuera de alcance de forma justificada.

## 4.5 Matriz de trazabilidad: requerimiento → casos

Comprueba que todos los requerimientos del ERS tengan al menos un caso. Los funcionales se cubren desde dos lados: que la función opere (FUN) y que no pueda usarla quien no corresponde (SEG).

| Requerimiento | Casos |
|---|---|
| RF-1.1 | SEG-01, SEG-02, SEG-17 |
| RF-1.2 | SEG-06 |
| RF-2.1 | FUN-02, SEG-16 |
| RF-2.2 a RF-2.5 | FUN-03, FUN-01, SEG-08 (y SEG-10 para RF-2.5) |
| RF-2.6 a RF-2.8 | FUN-04, SEG-09 |
| RF-3.1 a RF-3.3 | FUN-05, FUN-01, SEG-08 |
| RF-4.1 | FUN-08, SEG-10 |
| RF-4.2 | FUN-08, SEG-11, SEG-12 |
| RF-4.3 | FUN-06 |
| RF-4.4 | FUN-06, SEG-12, CP-11 |
| RF-5.1 | FUN-07 |
| NFR-SEG-1 | SEG-18, SEG-13 |
| NFR-SEG-2 | SEG-15 |
| NFR-SEG-3 | SEG-20 |
| NFR-SEG-4 | SEG-04, SEG-10, SEG-11, SEG-12 |
| NFR-SEG-5 | SEG-03, SEG-14, SEG-21, SEG-22 |
| NFR-SEG-6 | SEG-23 |
| NFR-SEG-7 | SEG-24 |
| NFR-SEG-8 | SEG-25 |
| NFR-SEG-9 | SEG-05, SEG-06, SEG-19 |
| NFR-PERF-1 | CP-01, CP-07 |
| NFR-PERF-2 | CP-12 |
| NFR-PERF-3 | CP-07 |
| NFR-USAB-1 | CP-12 |
| NFR-USAB-2 | FUN-08 |
| NFR-USAB-3 | FUN-01 |
| NFR-USAB-4 | FUN-01 |
| NFR-DIS-1 y NFR-DIS-2 | **Fuera de alcance** (apartado 3.2); se abordan en el plan de mantenimiento |
| NFR-COMPAT-1 | CP-09 |
| NFR-COMPAT-2 | CP-12 |
| RB-1 | SEG-07 |
| RB-2 | SEG-09 |
| RB-3 | SEG-08 |
| Restricción: política de contraseñas | SEG-16 |
| Interfaz del backend (ERS 3.1.2) | CP-10 |

## 4.6 Trazabilidad de las hipótesis iniciales

Hipótesis surgidas de la lectura inicial del código. Cada una se confirma o descarta **solo** con la herramienta del caso indicado.

| Hipótesis | Caso y herramienta que la verifica |
|---|---|
| P1 Documentos sin autenticación | SEG-12 |
| P2 Sin TLS | SEG-18 |
| P3 Puertos expuestos | SEG-19 |
| P4 `JWT_SECRET` por defecto | SEG-19 (y SEG-05: un token firmado con el secreto por defecto) |
| P5 Sin cabeceras de seguridad; CORS abierto | SEG-18 |
| P6 Sin límite de intentos | SEG-17 |
| P7 Contraseñas sin hash | SEG-15 |
| P8 Contraseña de la BD por defecto | SEG-19 |
| P9 Sin cierre de sesión ni renovación de token | SEG-06 |
| P10 Sin eliminación lógica | FUN-05 |
| P11 Solo se aceptan PDF | FUN-06 |
| P12 Detalle interno en las respuestas de error | SEG-21 |
| P13 Autenticación duplicada en cada archivo de rutas (mantenibilidad) | SEG-22 |
| P14 Contraseñas semilla iguales al nombre de usuario | SEG-15, SEG-16 |
