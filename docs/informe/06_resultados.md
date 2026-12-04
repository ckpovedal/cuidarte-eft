# 6. Resultados, evidencias y análisis de hallazgos

> **Borrador de trabajo (IA, 03-12-2026). Pendiente: revisión de Carlos y de Carla.**
> Fuentes: registros de ejecución e incidentes al 03-12-2026, evidencias en `evidencias/` y el informe del ciclo de pruebas anterior. Los identificadores son de trabajo y se reemplazan al consolidar (ver apartado 5).

## 6.1 Resumen de resultados

| Indicador | Resultado |
|---|---|
| Casos diseñados | 40 |
| Casos ejecutados | 39 (97,5 %) |
| Aprobados | 15 |
| Fallidos | 24 |
| Sin ejecutar | 1 (CP-08, usabilidad con adultos mayores; fuera de alcance) |
| Ejecuciones registradas | 49, cada una con su evidencia (incluye 4 complementos del 04-12) |
| Incidentes | 39: **1 crítico**, 12 altos, 20 medios y 6 bajos, todos abiertos |

**Resultados por tipo de prueba:**

| Tipo | Casos | Aprobados | Fallidos | Sin ejecutar |
|---|---|---|---|---|
| Seguridad (SEG) | 25 | 11 | 14 | 0 |
| Funcional (FUN) | 8 | 1 | 7 | 0 |
| No funcional: rendimiento, usabilidad y compatibilidad (CP) | 7 | 3 | 3 | 1 |
| **Total** | **40** | **15** | **24** | **1** |

`[FIGURA SUGERIDA: gráfico de barras apiladas con aprobados y fallidos por tipo de prueba, y otro con los incidentes por severidad. Se pueden generar a partir de las tablas anteriores.]`

## 6.2 Resultados por área

### Autorización y sesión (script de autorización, 14 casos, 92 solicitudes en 1,4 s)

- **Lo que resiste:** el login por rol, el rechazo de credenciales incorrectas sin revelar si el usuario existe, la inyección SQL en el login, los tokens falsificados o sin firma, los permisos de cada rol y la descarga de documentos (propio 200, ajeno 403, sin sesión 401). En el acceso cruzado entre pacientes (SEG-10), 5 de 6 solicitudes respondieron 403 y la sexta respondió 500, pero **ninguna entregó datos de otro paciente**.
- **Lo que falla:**
  - No existe cierre de sesión: `POST /autenticacion/logout` responde 404 (INC-CP-16).
  - El registro acepta contraseñas que no cumplen la política (INC-CP-17).
  - Dos catálogos responden sin autenticación (INC-CP-19).
  - Las entradas malformadas producen errores 500, dos de ellos con detalle interno (INC-CP-14 y 15).
  - El login no limita los intentos: 15 intentos fallidos seguidos sin bloqueo, y luego la cuenta entra normalmente (SEG-17, INC-CP-21).

### Protección de los datos

- **Contraseñas (SEG-15, crítico):** las contraseñas de los 5 usuarios revisados, creados por los dos caminos de alta, están en **texto plano**, sin formato bcrypt (INC-CP-20). El análisis estático ya lo anticipaba desde el código: el login compara la contraseña con `!==` (INC-04).
- **En tránsito (SEG-18):** solo HTTP en la API y el frontend; HTTPS no responde en ningún puerto (INC-CP-22).
- **En reposo (SEG-20):** RUT, alergias, enfermedades crónicas, grupo sanguíneo, diagnósticos y documentos PDF se guardan en claro; la BD no tiene extensiones de cifrado (INC-CP-24).
- **Archivos (SEG-12):** la ruta estática `/files/documentos` no expone archivos porque la carpeta está vacía; los documentos se guardan dentro de la BD (INC-CP-12).
- **Logs y respaldo (SEG-23, SEG-24):** los logs no contienen contraseñas ni tokens, y el respaldo se restaura completo e íntegro. Observación: el respaldo queda sin cifrar y contiene las contraseñas en texto plano.

### Configuración y análisis dinámico (OWASP ZAP)

- **Configuración (SEG-19):** los tres servicios, incluida la BD, se publican en todas las interfaces de red (INC-01), y el `docker-compose.yml` trae valores por defecto conocidos para el secreto JWT y la contraseña de la BD (INC-CP-30). Además:
  - La API se conecta a la BD como **`postgres`, superusuario**, dueño de todas las tablas y único rol con login (INC-CG-10). Cualquier inyección o secreto filtrado daría control total del servidor de BD.
  - Los usuarios semilla del dump, **incluido `admin`, entran con la contraseña igual a su nombre de usuario**, y toda instalación hecha desde el `docker-compose.yml` los crea (INC-CG-11).
- **ZAP pasivo (SEG-13):** 0 alertas altas. Frontend: 3 medias (sin CSP, sin protección contra *clickjacking*, sin SRI). API: 2 medias (CORS abierto a cualquier origen, CSP sin directiva de respaldo). Confirma con otra herramienta lo detectado con curl en SEG-18 (INC-CP-23).
- **ZAP activo autenticado (SEG-14):** 0 alertas altas y 116 reglas aprobadas: no prosperaron la inyección SQL, XSS, inyección de comandos, *path traversal* ni XXE. Pero **el backend se cayó 5 veces** ante una solicitud *multipart* incompleta en la subida de documentos (INC-CP-31). Una segunda corrida sin esa operación cubrió 62 endpoints sin caídas y registró 6 errores 500.

### Funcionalidad

- **Pacientes (FUN-02, FUN-03):**
  - El autorregistro crea la cuenta con rol paciente, pero **no exige confirmar el correo**: la cuenta entra de inmediato (INC-CG-09).
  - Se aceptó un RUT con dígito verificador inválido (INC-05).
  - La edición falla con dos campos opcionales vacíos (INC-06).
  - La fecha de nacimiento se muestra con un día menos (INC-08).
- **Exámenes y documentos (FUN-05, FUN-06, FUN-08):**
  - Editar un examen conserva la nota clínica.
  - La eliminación es **física** (INC-10) y el médico no puede eliminar (INC-09).
  - Solo se aceptan PDF (INC-CP-11).
  - El paciente no puede abrir el detalle de su examen: responde 500 con el mensaje interno de la BD (INC-CP-13 y 14).
- **Usuarios y auditoría (FUN-04, FUN-07):**
  - El administrador edita rol y correo.
  - La eliminación responde 500 con detalle interno aunque sí borra al usuario (INC-CP-18).
  - La auditoría **no registra** la eliminación de usuarios, las descargas de documentos ni los intentos fallidos de login (INC-CP-27).
  - Al borrar un usuario, sus registros pierden el autor (INC-CP-28).
- **Interfaz (FUN-01):** médico y administrador sin errores; mensajes de error correctos. Un paciente que escribe la URL ve la pantalla de gestión de pacientes, aunque la API bloquea las operaciones (INC-CP-25), y un enlace del menú no tiene nombre accesible (INC-CP-26).
- **Contrato de la API (CP-10):** la especificación OpenAPI omite rutas y respuestas reales, y contiene esquemas de otro sistema (INC-CP-29).

### Rendimiento, accesibilidad y compatibilidad

| Caso | Umbral del ERS | Resultado | Estado |
|---|---|---|---|
| CP-01 Latencia del login | < 300 ms | p95 de 18 ms (sin hash de contraseña; ver §6.4) | Aprobado |
| CP-11 Subida y descarga de documentos | ≤ 10 s | 9,5 MB en 0,20 s de subida y entre 0,12 y 0,21 s de descarga (ambiente local) | Aprobado |
| CP-07 Carga con 200 usuarios | p95 < 300 ms; error < 1 % | 90.148 solicitudes con **0 % de errores**, pero p95 de **1.030 ms**. No cumplen: listado de pacientes 1.143 ms, exámenes del paciente 1.064 ms, alta 1.346 ms y consulta 425 ms (INC-CG-06) | Fallido |
| CP-12 Carga en móvil | < 2 s | Login 1,40 s y lista de pacientes 1,38 s cumplen; inicio del paciente 5,32 s, Mis resultados 5,33 s y Exámenes 5,54 s no cumplen (INC-CG-07) | Fallido |
| CP-12 Accesibilidad | Contraste y controles adecuados | Puntajes de 93 a 100, pero contraste insuficiente en 9 de 10 páginas (3,48:1 y 3,98:1 frente a 4,5:1) y 2 controles táctiles pequeños (INC-CG-08) | Fallido |
| CP-12 Tamaño de fuente (complemento) | ≥ 12 px | Solo el login cumple. En las demás páginas, menú y botones con 11,4 px, etiqueta de rol con 11 px y contadores con 10,5 px, igual en Chrome, Edge y Firefox (INC-CG-12) | Fallido |
| CP-09 Compatibilidad | Chrome, Firefox, Safari y Edge; responsivo | 45/45 combinaciones correctas en Chrome, Edge y Firefox, en escritorio, tablet y móvil. Safari no probado | Aprobado |

### Cumplimiento normativo (SEG-25)

De 14 exigencias de las leyes 19.628, 21.719, 20.584 y 21.663 contrastadas con los resultados: **2 se cumplen** (acceso a los datos solo por su titular y confidencialidad entre pacientes, ambas con observaciones), **4 se cumplen en parte** y **8 no se cumplen**. El detalle por exigencia está en la evidencia de SEG-25 (anexo B).

## 6.3 Análisis de hallazgos

Los 39 incidentes no son independientes. Al agruparlos aparecen cinco causas comunes, que orientan la hoja de ruta del apartado 7:

1. **Faltan controles de seguridad transversales.** Hash y política de contraseñas, credenciales iniciales seguras, TLS, cabeceras de seguridad, límite de intentos, cierre de sesión, cifrado de datos y mínimo privilegio en la BD son controles que se aplican una vez para todo el sistema. Su ausencia explica el incidente crítico (INC-CP-20) y 7 de los 12 altos (INC-CP-16, 17, 21, 22 y 24, INC-CG-10 e INC-CG-11). Son también los que más impacto tienen frente a la Ley 19.628.
2. **No hay un manejo común de errores.** Los errores 500 ante entradas malformadas, los mensajes internos de PostgreSQL enviados al cliente y la caída del backend por una solicitud *multipart* incompleta (INC-CP-14, 15, 18 y 31) muestran que cada ruta maneja, o no maneja, sus propias excepciones. Un middleware de errores común corregiría varios incidentes a la vez.
3. **Hay distancia entre el ERS y la implementación.** La eliminación lógica, los formatos de documento permitidos, el cierre de sesión, el almacenamiento interno de documentos y la eliminación por el médico están en el ERS pero no en la versión entregada (INC-10, CP-11, CP-16, CP-12 e INC-09). Esto sugiere que los criterios de aceptación del ERS no se verificaron antes de la entrega.
4. **El rendimiento no se diseñó para la concurrencia ni para el celular.** El sistema es estable (0 % de errores con 200 usuarios), pero los listados sin paginación y un único paquete de JavaScript de 499 KB lo vuelven lento justamente en los escenarios del ERS: muchos usuarios a la vez y pacientes desde el celular.
5. **El sistema no se puede reproducir con facilidad.** No se construye desde un clon limpio en Windows (INC-CG-05) y su contrato de API no coincide con la API real (INC-CP-29). Ambos encarecen cada corrección futura.

**Lo que funciona bien:** el control de acceso de la API. Ninguna de las pruebas de acceso cruzado, tokens falsificados, inyección SQL ni los ataques activos de ZAP logró obtener datos ajenos. Es la base sobre la que deben construirse las correcciones.

## 6.4 Comparación con el ciclo de pruebas anterior

CreaLab informó que la versión 2.0 corrige vulnerabilidades de la versión anterior. Se volvieron a probar los incidentes del ciclo anterior con los casos de regresión:

| Incidente del ciclo anterior | Resultado en la versión 2.0 | Estado |
|---|---|---|
| Editar la ficha borraba la nota clínica | La nota se conserva al editar (FUN-05) | **Corregido** |
| La edición de usuarios solo cambiaba el rol | El administrador edita rol y correo (FUN-04) | **Corregido** |
| Login sobre 300 ms (252 a 388 ms) | 18 ms (CP-01), pero porque **ya no se aplica hash** a la contraseña (SEG-15) | Aprobado por la razón equivocada |
| Tramos internos sin TLS (la versión anterior publicaba por HTTPS) | Ningún tramo usa TLS (SEG-18) | **Empeoró** |
| CSP permisiva (comodín y `unsafe-inline`) | No hay CSP ni otras cabeceras de seguridad (SEG-13 y 18) | **Empeoró** |
| Largo mínimo de contraseña no configurable | No se aplica ninguna política de contraseñas (SEG-16) | **Empeoró** |
| RUT, nombre y correo sin cifrar (la nota clínica sí estaba cifrada) | Ningún dato sensible está cifrado, incluidos los datos de salud y los documentos (SEG-20) | **Empeoró** |
| La validación no distinguía DOC de PPT | Ahora solo se aceptan PDF (FUN-06) | Persiste, con otro alcance |
| Entradas malformadas producían error 500, sin fuga de información | Error 500 con mensajes internos de la BD y caída del backend (SEG-14 y 21) | **Empeoró** |
| El autorregistro no enviaba correo de confirmación | La cuenta sigue quedando activa sin confirmar el correo, y no hay servicio de correo (complemento de FUN-02) | Persiste |
| Privilegios de BD compartidos (en QA ya se usaba un rol de aplicación sin DDL) | La API se conecta como `postgres`, superusuario y dueño de todas las tablas (complemento de SEG-19) | **Empeoró** |

**Resultados de las herramientas en ambos ciclos:**

| Prueba | Ciclo anterior | Versión 2.0 |
|---|---|---|
| Autorización por API | 11/11 casos aprobados | 9/14 aprobados; el aislamiento entre pacientes se mantiene |
| ZAP pasivo | 0 altas, 2 medias, 2 bajas | 0 altas, 5 medias, 10 bajas (frontend y API) |
| ZAP activo | 0 altas, 1 media, 2 bajas, sin caídas | 0 altas, 1 media, 4 bajas, **5 caídas del backend** |
| Carga con 200 usuarios | p95 de 12,5 ms, 0 % de errores | p95 de 1.030 ms, 0 % de errores |

**Conclusión de la comparación:** la versión 2.0 corrigió dos defectos funcionales, pero **perdió controles de seguridad que la versión anterior tenía**: el hash bcrypt de las contraseñas, la publicación por HTTPS, el cifrado de la nota clínica, la CSP y el rol de BD con permisos mínimos. De los 11 incidentes del ciclo anterior que se volvieron a probar, 2 se corrigieron, 6 empeoraron, 2 persisten y 1 aprueba por una razón equivocada. Por eso cada nueva versión debe volver a pasar por todos los controles del plan, y no solo por los relacionados con lo que cambió.

## 6.5 Evidencias y capturas

Cada ejecución tiene su evidencia original en `evidencias/` (anexo B). Para el informe se proponen las siguientes figuras:

| Figura sugerida | Archivo | Qué muestra |
|---|---|---|
| Contraseñas en texto plano | `evidencias/20261202_SEG-15_contrasenas_bd.txt` (como tabla o captura) | Largo y formato de las contraseñas almacenadas, sin mostrar valores |
| Eliminación física de un examen | `evidencias/capturas/20261201_FUN-05_6b_delete_admin_200.png` | DELETE responde 200 y el registro desaparece de la BD |
| Mensaje interno de la BD enviado al cliente | `evidencias/capturas/20261201_FUN-08_4d_respuesta_500.png` | Error 500 con el mensaje de PostgreSQL |
| Sin límite de intentos | `evidencias/capturas/20261202_SEG-17_login_tras_intentos.png` | La cuenta entra normalmente después de 15 intentos fallidos |
| Pantalla de pacientes visible para un paciente | `evidencias/capturas/20261202_FUN-01_paciente_restringida_pacientes.png` | Falta el control de rol en la interfaz |
| Auditoría incompleta | `evidencias/capturas/20261203_FUN-07_pantalla_auditoria_1.png` | Registros de auditoría visibles para el administrador |
| Resumen de ZAP activo | `evidencias/20261203_SEG-14_zap/activo2.html` (captura del resumen de alertas) | 0 altas; alertas medias y bajas |
| Carga con 200 usuarios | `evidencias/20261203_CP-07_k6_carga.txt` (tabla de umbrales) | p95 por operación frente al umbral de 300 ms |
| Lighthouse en móvil | `evidencias/20261203_CP-12_lighthouse/paciente_home_movil.report.html` (captura del resumen) | Rendimiento y LCP del inicio del paciente |
| Compatibilidad | `evidencias/20261203_CP-09_compatibilidad/firefox_paciente_mis-resultados_movil.png` y `edge_medico_examenes_escritorio.png` | La misma pantalla en distintos navegadores y tamaños |
