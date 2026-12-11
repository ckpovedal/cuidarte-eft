# 7. Propuesta de mejora y plan de mantenimiento

> **Borrador de trabajo (IA, 01-12-2026). Carla revisó y aprobó el 03-12-2026 lo redactado hasta ese momento. El 03-12-2026 se completó la §7.1 con los incidentes registrados (39 al 04-12-2026, tras los complementos de ese día) y se llenaron las marcas `[COMPLETAR]` (§7.2.5 y §7.3). Carla aprobó el apartado completo el 06-12-2026. Aprobado por Carlos el 11-12-2026.**
> Base: plan de mantenimiento y Figura 1 del ciclo de pruebas anterior (`referencia_ep3/EP3_Informe_final.pdf`, §3.5 y cap. 7), actualizados con las herramientas de la versión 2.0 y los resultados registrados.
> **Regla:** solo se citan incidentes que figuran en `evidencias/incidentes_<persona>.csv`. Registros consolidados el 11-12-2026 con `qa/consolidar_registros.py`: los incidentes usan la **numeración final** (INC-01 a INC-39, por severidad); la equivalencia con el ID de trabajo está en `evidencias/incidentes_consolidado.csv`.

## 7.1 Propuesta de mejora

La versión 2.0 registra **39 incidentes**: **2 críticos, 11 altos, 20 medios y 6 bajos**. Los incidentes críticos y los altos impiden recomendar el paso a producción, según el criterio de salida del plan (apartado 3) y el ERS ("pruebas de penetración sin hallazgos críticos"). Cada corrección debe validarse con la prueba de regresión indicada y volver a pasar por los controles de la sección 7.3 antes de considerarse cerrada.

### 7.1.1 Hoja de ruta: cuatro frentes de corrección

Los incidentes comparten causas. Por eso se agrupan en frentes que pueden corregirse juntos, en este orden de prioridad:

| Orden | Frente | Incidentes | Por qué va en este orden |
|---|---|---|---|
| 1 | **Credenciales y sesión** | INC-01 (+ INC-15), INC-02, INC-06, INC-07, INC-08, INC-32, INC-04 | Con contraseñas en texto plano, un administrador con contraseña igual a su nombre de usuario, sin límite de intentos y sin cierre de sesión, cualquier otra protección se puede eludir suplantando a un usuario. Es la única categoría con incidentes críticos (los dos) |
| 2 | **Protección de los datos en tránsito, en reposo y en la configuración** | INC-09, INC-10, INC-13, INC-03, INC-31, INC-26, INC-23, INC-35 | Los datos de salud viajan y se guardan sin cifrar, la API usa a la BD como superusuario, y el despliegue expone la BD y usa secretos por defecto. Es la brecha principal frente a la Ley 19.628 y, desde el 15-10-2027, frente a la Ley 21.719 |
| 3 | **Integridad y trazabilidad de la ficha clínica** | INC-05, INC-11, INC-30, INC-12, INC-24, INC-22, INC-16, INC-18 | Borrado físico de exámenes, auditoría incompleta y caídas del backend afectan la ficha íntegra que exige la Ley 20.584 y la trazabilidad que exige la Ley 21.663 |
| 4 | **Funcionalidad, rendimiento, accesibilidad y mantenibilidad** | INC-27, INC-28, INC-29, INC-33, INC-14, INC-17, INC-19, INC-20, INC-21, INC-25, INC-34, INC-36, INC-37, INC-39, INC-38 | No exponen datos, pero afectan a los usuarios (sobre todo a los adultos mayores que usan el celular) y al costo de los cambios futuros |

**Efecto cruzado a considerar:** hoy el login responde en 18 ms (CP-01, p95) **porque no aplica hash a la contraseña**. Al corregir INC-01 con bcrypt, el login será más lento por diseño. Por eso CP-01 debe repetirse después de esa corrección: si supera los 300 ms, se ajusta el coste de bcrypt dentro de los márgenes seguros o se acuerda con CreaLab un umbral específico para el login, pero no se renuncia al hash.

### 7.1.2 Incidentes críticos y altos (bloquean el paso a producción)

| Incidente | Severidad | Propuesta de remediación | Prueba de regresión | Fundamento |
|---|---|---|---|---|
| **INC-01** Contraseñas guardadas en texto plano (usuarios semilla y nuevos). **INC-15** es la misma falla vista desde el código: el login compara con `!==` | **Crítico** | Aplicar bcrypt (coste ≥ 10) al registrar y al cambiar la contraseña, verificar con `bcrypt.compare` (comparación en tiempo constante), migrar las contraseñas existentes y forzar su cambio | SEG-15: todas las contraseñas con formato `$2b$` y 60 caracteres; Semgrep sin `node_timing_attack`; **repetir CP-01** | NFR-SEG-2 y restricción bcrypt del ERS; Ley 19.628 (deber de cuidado); OWASP A04 y A07 |
| **INC-02** Los usuarios semilla, incluido `admin`, tienen como contraseña su nombre de usuario, y toda instalación desde el `docker-compose.yml` los crea | **Crítico** | Quitar los usuarios semilla del dump de producción o crearlos con contraseñas aleatorias y cambio obligatorio al primer ingreso; dejar los datos de prueba en un script solo para QA | Complemento de SEG-19: ningún usuario inicial entra con credenciales triviales | NFR-SEG-2; OWASP A07 (credenciales por defecto); Ley 19.628 |
| **INC-13** La API se conecta a la BD como `postgres`, superusuario y dueño de todas las tablas | Alto | Crear un rol de aplicación sin superusuario ni DDL, con permisos solo sobre sus tablas y sin UPDATE ni DELETE sobre la auditoría; versionar su creación | Complemento de SEG-19: el rol de la API no es superusuario y no puede ejecutar DDL | ISO/IEC 27001 A.8.2; OWASP A02; Ley 19.628 |
| **INC-06** No existe cierre de sesión ni revocación de tokens (`POST /autenticacion/logout` → 404) | Alto | Implementar el cierre de sesión con revocación (lista de revocación o versión de sesión en la BD), tokens de acceso de corta vigencia y *refresh token* | SEG-06: tras cerrar sesión, el token responde 401 | RF-1.2; NFR-SEG-9; OWASP A07 |
| **INC-07** El registro acepta contraseñas que no cumplen la política (cortas o sin complejidad) | Alto | Validar en el backend el largo mínimo configurable (12 por defecto) y la complejidad, con el mismo mensaje en el frontend | SEG-16: ambas contraseñas débiles → 400 | Restricción del ERS; RF-2.1; OWASP A07 |
| **INC-08** El login no limita los intentos fallidos (15 intentos sin bloqueo) | Alto | Limitar intentos por cuenta y por IP (bloqueo temporal o espera progresiva tras 5 fallos) y registrar los fallos en la auditoría | SEG-17: respuesta 429 o bloqueo tras N intentos | RF-1.1; OWASP A07; Ley 19.628 |
| **INC-04** Dependencias del backend con 1 vulnerabilidad crítica y 4 altas, entre ellas `jws`, que verifica los tokens | Alto | `npm audit fix`; actualizar `express` y `jsonwebtoken`; fijar versiones con `package-lock.json` y reconstruir la imagen | SEG-22: `npm audit --omit=dev --audit-level=high` sin hallazgos; repetir SEG-01 a 11 | OWASP A03; Ley 19.628 (deber de cuidado) |
| **INC-09** Solo HTTP: credenciales, tokens y datos clínicos viajan sin cifrar | Alto | Publicar solo a través de un proxy inverso con TLS 1.2 o superior; redirigir HTTP a HTTPS con HSTS | SEG-18: HTTPS operativo, HTTP redirige, cabecera HSTS presente | NFR-SEG-1; Ley 20.584 (confidencialidad); OWASP A04 |
| **INC-10** Datos sensibles sin cifrar en reposo: RUT, alergias, enfermedades, diagnósticos y documentos PDF | Alto | Cifrar las columnas sensibles y los documentos (AES-256-GCM en la aplicación o pgcrypto), con la clave fuera de la BD; cifrar el volumen y los respaldos | SEG-20: los valores almacenados no son legibles sin la clave | NFR-SEG-3; Ley 19.628 (datos sensibles); Ley 20.584 (reserva de la ficha) |
| **INC-03** Puertos de los 3 servicios, incluida la BD, publicados en todas las interfaces | Alto | Ligar los puertos a `127.0.0.1` y no publicar el de la BD (solo red interna de Docker) | SEG-19: la BD sin puerto publicado | OWASP A02; ISO/IEC 27001 A.8.20 |
| **INC-05** La eliminación de exámenes es física: el antecedente clínico se pierde de forma irreversible | Alto | Eliminación lógica (fecha y autor de la baja), excluir los registros dados de baja de las consultas y pedir confirmación en la interfaz | FUN-05: tras eliminar, el registro persiste marcado y no aparece en la ficha | RF-3.3; Ley 20.584 (conservación de la ficha) |
| **INC-11** La auditoría no registra la eliminación de usuarios, las descargas de documentos ni los intentos fallidos de login | Alto | Registrar esas acciones (quién, qué y cuándo) dentro de la misma transacción de la acción | FUN-07: cada acción crítica deja su registro | RF-5.1; NFR-SEG-6; Ley 21.663 (trazabilidad); OWASP A09 |
| **INC-12** Una solicitud *multipart* incompleta hace caer el backend (5 caídas durante el escaneo activo) | Alto | Capturar los errores de multer/busboy con un middleware de errores y responder 400; limitar tamaño y forma del *multipart*; registrar y no caer ante excepciones no controladas | SEG-14: repetir el escaneo activo sin reinicios del contenedor | NFR-SEG-5; OWASP A10; Ley 21.663 (continuidad del servicio) |

### 7.1.3 Incidentes medios (próxima iteración planificada)

| Incidente | Propuesta de remediación | Prueba de regresión |
|---|---|---|
| **INC-31** Secretos por defecto en `docker-compose.yml` y contraseña de la BD publicada en el README | Exigir las variables (`${JWT_SECRET:?…}`) para que el despliegue falle si faltan; quitar la contraseña del README | SEG-19 |
| **INC-26** Sin cabeceras de seguridad, tecnología revelada y CORS abierto a cualquier origen | `helmet` y `x-powered-by` desactivado en Express; cabeceras y `server_tokens off` en nginx; CORS limitado al origen del frontend | SEG-18; SEG-13 (ZAP pasivo) |
| **INC-23** Los errores 500 devuelven el mensaje interno de PostgreSQL | Mensaje genérico con identificador de error; detalle solo en el log del servidor | FUN-08; SEG-21 |
| **INC-24** Entradas malformadas provocan 500 en vez de 400 | Validar parámetros de ruta y cuerpo antes de consultar la BD | SEG-21; SEG-14 |
| **INC-22** El paciente no puede abrir el detalle de su examen (`GET /examenes/:id` → 500) | Corregir la consulta para el rol paciente y agregar una prueba automatizada por rol | FUN-08; SEG-10 |
| **INC-30** Al eliminar un usuario, sus registros de auditoría pierden el autor | Conservar en la auditoría el identificador y el nombre del autor, o eliminar usuarios de forma lógica | FUN-07 |
| **INC-16** Se acepta un RUT con dígito verificador inválido | Validar el módulo 11 en el backend y en el frontend | FUN-03 |
| **INC-18** La fecha de nacimiento se muestra con un día menos | Formatear la fecha como texto `AAAA-MM-DD`, sin convertirla a hora UTC | FUN-03 |
| **INC-27** Con 200 usuarios, p95 de 1.030 ms (listados y alta sobre los 1.000 ms; 0 % de errores) | Paginación del listado de pacientes, índices en las claves de búsqueda, revisión de consultas y del pool de conexiones | CP-07 en un ambiente de QA dedicado |
| **INC-28** En el celular, las páginas con sesión tardan 5,3 a 5,5 s (LCP); todas cargan 499 KB de JavaScript | Dividir el paquete por rutas (carga diferida), comprimir y cachear los recursos, mostrar el contenido antes de terminar las consultas | CP-12 |
| **INC-29** Contraste insuficiente en botones y enlaces (3,48:1 y 3,98:1; WCAG exige 4,5:1) y controles táctiles pequeños | Ajustar los colores del tema y agrandar los controles a 24×24 px como mínimo | CP-12 (accesibilidad) |
| **INC-14** Dependencias del frontend con 6 vulnerabilidades altas en producción | Actualizar `axios`, `react-router-dom`, `vite` y `postcss`; reconstruir la imagen | SEG-22; FUN-01 |
| **INC-17** La edición de pacientes falla si se dejan vacíos dos campos opcionales | No enviar campos vacíos o aceptar nulos en la validación del backend | FUN-03 |
| **INC-19** El médico no puede eliminar exámenes, aunque el ERS lo permite | Alinear el permiso con el ERS (o corregir el ERS) y agregar la opción con confirmación | FUN-05 |
| **INC-20** Solo se aceptan PDF; el ERS permite también DOC, PPT, JPG y PNG | Aceptar los formatos del ERS validando el tipo real del archivo y responder 400 con un mensaje claro | FUN-06 |
| **INC-21** Los documentos se guardan dentro de la BD y no en un almacenamiento interno referenciado | Guardar los archivos fuera del directorio público y registrar en la BD la ruta, el tipo, el tamaño y un hash de integridad, o formalizar el cambio en el ERS | FUN-06; SEG-12 |
| **INC-25** El administrador no puede eliminar usuarios (500 con detalle interno) | Corregir la eliminación considerando roles, pacientes y auditoría | FUN-04 |
| **INC-32** El autorregistro no exige confirmar el correo: la cuenta queda activa de inmediato | Estado de verificación y enlace de confirmación de un solo uso y con vencimiento; sin acceso hasta confirmar | Complemento de FUN-02 |
| **INC-33** Textos bajo los 12 px del ERS (menú, botones, etiquetas y contadores entre 10,5 y 11,4 px) | Tamaño base del tema que garantice al menos 12 px (idealmente 14 a 16 px para adultos mayores) | Complemento de CP-12 |
| INC-15 | Se corrige junto con INC-01 (ver §7.1.2) | SEG-15; SEG-22 |

### 7.1.4 Incidentes bajos (según disponibilidad)

| Incidente | Propuesta de remediación |
|---|---|
| **INC-35** `GET /roles` y `GET /tipo-examen` responden sin autenticación | Exigir autenticación o documentar que son catálogos públicos sin datos personales |
| **INC-36** La pantalla `/pacientes` no tiene control de rol en la interfaz (la API sí restringe) | Proteger las rutas de pacientes con el guardia de rol que ya existe en el frontend |
| **INC-37** El enlace de inicio se anuncia como "Ir a undefined" en lectores de pantalla | Agregar la etiqueta "Inicio" al ítem del menú |
| **INC-34** Los errores de validación se muestran con un mensaje genérico | Mostrar el mensaje de cada campo junto al campo correspondiente |
| **INC-39** El contrato OpenAPI no refleja la API real e incluye esquemas de otro sistema | Validar la especificación contra las rutas reales con pruebas de contrato y publicar `/docs` solo en entornos internos |
| **INC-38** La versión no se construye ni se levanta desde un clon limpio en Windows | Crear la carpeta de documentos en el Dockerfile en vez de copiarla; `.gitattributes` con `*.sh text eol=lf`; build desde clon limpio en el pipeline |

## 7.2 Plan de mantenimiento

### 7.2.1 Objetivo

Cuidarte+ seguirá cambiando: CreaLab agregará funciones y corregirá defectos, sus dependencias publicarán nuevas vulnerabilidades y la normativa evolucionará. Por ejemplo, la Ley 21.719 de protección de datos personales entra en vigencia el 15-10-2027 y eleva las exigencias de seguridad para los datos de salud; las brechas detectadas en SEG-25 deben cerrarse antes de esa fecha mediante mantenimiento adaptativo. El plan busca que el nivel de calidad, seguridad y cumplimiento alcanzado **no se degrade entre versiones**. Para eso, la verificación pasa de ser una actividad puntual a un conjunto de controles **automáticos, periódicos y con criterios de bloqueo explícitos**.

### 7.2.2 Tipos de mantenimiento aplicados a Cuidarte+

| Tipo | Qué abarca | Ejemplo concreto en Cuidarte+ | Cómo protege calidad, seguridad y cumplimiento |
|---|---|---|---|
| **Correctivo** | Corregir defectos detectados en pruebas o en producción | Aplicar bcrypt a las contraseñas (INC-01) y volver a medir el login (CP-01), porque el hash lo hará más lento | Cada corrección exige su prueba de regresión, para que no reaparezca ni rompa otra función |
| **Preventivo** | Anticiparse a fallas antes de que ocurran | Revisión semanal de dependencias: las vulnerabilidades de INC-04 aparecieron en bibliotecas de terceros, **sin cambios en el código propio** | Detecta riesgos nuevos aunque nadie haya modificado el sistema |
| **Adaptativo** | Ajustar el sistema a cambios del entorno (leyes, plataformas, navegadores) | Cerrar antes del 15-10-2027 las brechas de SEG-25 frente a la Ley 21.719: notificación de brechas, registro de tratamientos y atención de derechos de los titulares | Mantiene la conformidad legal a lo largo del ciclo de vida |
| **Perfectivo** | Mejorar atributos de calidad sin cambiar la función | Centralizar la verificación del JWT, hoy repetida en cada archivo de rutas, dividir el paquete de JavaScript (INC-28) y mejorar el contraste (INC-29) | Reduce el costo y el riesgo de los cambios futuros (mantenibilidad, ISO/IEC 25010) |

### 7.2.3 Actividades, frecuencia y responsables

| Actividad | Frecuencia o activador | Responsable | Criterio de bloqueo o umbral | Evidencia | Norma o buena práctica |
|---|---|---|---|---|---|
| Análisis de dependencias (`npm audit`, SCA) | Cada cambio (pipeline CI), semanal y antes de cada versión | Desarrollo | Bloquea si hay vulnerabilidades **críticas o altas** en producción | Reporte JSON de npm audit | OWASP A03:2025 |
| Análisis estático (Semgrep, SAST) | Cada cambio (pipeline CI) | Desarrollo | Bloquea con hallazgos de severidad ERROR no clasificados como falso positivo | Reporte JSON de Semgrep con la clasificación de cada hallazgo | OWASP A04, A05 y A07; ISO/IEC 25010 (mantenibilidad) |
| Pruebas de autorización por API | Cada cambio (pipeline CI) | QA | 100 % de los casos SEG-01 a 11 aprobados | Log de `node:test` | Ley 20.584 arts. 12 y 13; OWASP A01 |
| Revisión de configuración (puertos, secretos, TLS, cabeceras) | Cada cambio de `docker-compose.yml`, `.env.example` o nginx | Infraestructura | Sin secretos por defecto; BD sin puerto publicado; TLS activo | Salida de SEG-18 y SEG-19 | OWASP A02:2025; ISO/IEC 27001 A.8.9 |
| Build desde un clon limpio | Cada cambio de Dockerfile, `docker-compose.yml` o scripts de BD | Desarrollo | La aplicación se construye y levanta sin pasos manuales | Log del build | ISO/IEC 25010 (portabilidad); ISO/IEC 27001 A.8.32 |
| DAST con OWASP ZAP | Pasivo en cada versión; activo autenticado mensual sobre QA | Seguridad | 0 alertas altas y **0 reinicios del backend** durante el escaneo | Reporte HTML/JSON y contador de reinicios | OWASP A02, A05 y A10 |
| Carga (k6) y rendimiento web (Lighthouse) | Antes de cada versión mayor | QA | p95 < 300 ms; error < 1 %; carga móvil < 2 s | Resumen k6; reporte Lighthouse | NFR-PERF-1 a 3; ISO/IEC 25010 |
| Accesibilidad | Cada versión con cambios de interfaz; prueba con usuarios mayores una vez al año | QA / UX | Sin fallas de contraste, etiquetas ni tamaño de controles | Reporte Lighthouse; acta de la prueba con usuarios | NFR-USAB; WCAG 2.2; Ley 20.422 |
| Compatibilidad | Antes de cada versión con cambios de interfaz | QA | Login y páginas principales sin desborde ni errores en Chrome, Edge y Firefox (y Safari, en un equipo con macOS) | Capturas y resumen por navegador | NFR-COMPAT-1 y 2 |
| Respaldo y prueba de restauración | Respaldo diario; restauración de prueba trimestral | Infraestructura | Restauración completa y verificada | Registro con hash y resultado | NFR-SEG-7; ISO/IEC 27001 A.8.13; Ley 20.584 (ficha íntegra) |
| Rotación de secretos (`JWT_SECRET`, clave de BD) | Semestral o ante un incidente | Seguridad | Secretos nuevos y distintos de los valores por defecto | Registro de rotación | ISO/IEC 27001 A.8.24 |
| Revisión de auditoría, accesos y retención | Mensual | Administrador / encargado de datos | Accesos revisados; cuentas sin uso desactivadas | Informe de revisión | Ley 20.584; Ley 21.719; ISO/IEC 27001 A.5.18 |
| Regresión de incidentes corregidos | Cada corrección | QA | El caso que originó el incidente aprueba | `incidentes_<persona>.csv` actualizado | ISO/IEC/IEEE 29119-3 |
| Revisión normativa | Anual y ante cambios legales | Equipo y asesoría legal | Brechas de cumplimiento identificadas y planificadas | Acta de revisión | Leyes 19.628, 21.719, 20.584 y 21.663 |

### 7.2.4 Plazos de corrección según severidad

Para que la severidad se traduzca en acción, cada nivel tiene un plazo máximo de corrección:

| Severidad | Criterio (escala del apartado 2) | Plazo máximo | ¿Bloquea el paso a producción? | Incidentes en la versión 2.0 |
|---|---|---|---|---|
| Crítico | Expone datos de salud o credenciales sin control | Inmediato (antes de 72 h) | Sí | 1 |
| Alto | Compromete la autenticación, la autorización o la integridad clínica | Antes de la siguiente versión | Sí | 12 |
| Medio | Afecta el desempeño, la usabilidad o una función secundaria | Próxima iteración planificada | No, con riesgo aceptado y registrado | 20 |
| Bajo | Compatibilidad u operación, sin impacto en datos | Según disponibilidad | No | 6 |

### 7.2.5 Análisis: cómo el plan sostiene la calidad, la seguridad y el cumplimiento

- **Continuidad de la calidad.** Al automatizar las pruebas, volver a verificar después de un cambio tiene un costo casi nulo. En la versión 2.0, el script de autorización ejecutó **14 casos y 92 solicitudes en 1,4 segundos**; con el promedio de 49,5 segundos por acción medido en el ciclo de pruebas anterior, hacerlo a mano tomaría unos 76 minutos. La carga de CP-07 (más de 90.000 solicitudes de 200 usuarios simultáneos) y la compatibilidad de CP-09 (45 combinaciones de navegador, página y tamaño de pantalla, en unos 3 minutos) simplemente no son realizables a mano. Por eso estas pruebas pueden ejecutarse en cada cambio, y no solo antes de una entrega.
- **Continuidad de la seguridad.** El resultado de SEG-22 justifica el control preventivo: el backend tiene 1 vulnerabilidad crítica y 4 altas en dependencias de producción (INC-04) que **no provienen del código de CreaLab**, sino de bibliotecas de terceros. Una de ellas (`jws`) está en el mecanismo que verifica los tokens de sesión. Sin una revisión periódica de dependencias, el sistema se degrada aunque nadie lo modifique. El escaneo activo mostró además que la resistencia no es solo cuestión de vulnerabilidades: una solicitud malformada hizo caer el backend cinco veces (INC-12), y por eso el criterio del DAST incluye cero reinicios.
- **Continuidad del cumplimiento.** La Ley 21.719, que entra en vigencia el 15-10-2027 (Ley 21.855), eleva las exigencias: medidas de seguridad proporcionales al riesgo, deber de reportar brechas a la nueva Agencia de Protección de Datos Personales y sanciones más altas cuando se trata de datos sensibles. Por su parte, la Ley 21.663 obliga a los prestadores institucionales de salud, que son los clientes de CreaLab, a reportar incidentes de ciberseguridad al CSIRT Nacional. Para cumplir esas obligaciones, la revisión de auditoría, el respaldo con restauración probada y la revisión normativa anual son indispensables: sin trazabilidad no se puede saber qué datos fueron afectados en una brecha, y hoy la auditoría no registra ni las descargas de documentos ni los intentos fallidos de login (INC-11).
- **El juicio humano sigue siendo necesario.** En SEG-22, Semgrep reportó un XSS que, al revisarlo, resultó un falso positivo. En CP-12, una primera medición de Lighthouse entregó tiempos irreales porque la caché del navegador no se vació, y se descartó y repitió en frío. Por eso el criterio de bloqueo de SAST exige **clasificar** cada hallazgo, y toda medición automática se revisa antes de informarse. Esto evita tanto ignorar la herramienta por exceso de ruido como confiar en un resultado que no corresponde.

### 7.2.6 Evaluación del plan: limitaciones y condiciones

| Limitación o condición | Efecto | Tratamiento propuesto |
|---|---|---|
| El repositorio entregado no tiene pipeline de CI ni pruebas unitarias propias | Los controles "en cada cambio" no se pueden ejecutar todavía | Implementar el pipeline (por ejemplo, GitHub Actions) reutilizando los scripts de `qa/`, que ya son repetibles |
| La versión no se construye desde un clon limpio en Windows (INC-38) | Cualquier integrante nuevo o un servidor de CI parte con un ambiente roto | Corregir el Dockerfile y los finales de línea, y agregar el build desde clon limpio como primer control del pipeline |
| La configuración entregada trae valores por defecto (`JWT_SECRET` y contraseña de la BD en `docker-compose.yml`, INC-31) | Un despliegue sin `.env` queda con secretos conocidos | Hacer que el despliegue falle si faltan los secretos, en vez de usar valores por defecto |
| Las pruebas de carga y de rendimiento web se ejecutaron en el mismo equipo que la aplicación | Los tiempos medidos pueden diferir de los de producción | Repetir CP-07 y CP-12 en un ambiente de QA dedicado antes de cada versión mayor |
| Las pruebas con adultos mayores (CP-08) requieren participantes reales, y Safari requiere un equipo con macOS | La accesibilidad automática no reemplaza la prueba con usuarios, y la compatibilidad no cubre el motor de Safari | Planificar la prueba con usuarios una vez al año, con consentimiento informado, y agregar Safari a la matriz cuando se disponga del equipo |
| Lighthouse 13 ya no evalúa el tamaño mínimo de fuente (12 px del ERS) | Ese criterio quedaría fuera del control automático | Se cubrió con una medición propia en la prueba de navegador (complemento de CP-12, INC-33); mantenerla en el pipeline |
| Las reglas de Semgrep no detectan problemas de diseño (por ejemplo, la verificación del JWT repetida en cada ruta) | Parte de la mantenibilidad queda fuera del control automático | Revisión de código por pares en cada cambio de autenticación |

## 7.3 Integración de controles de seguridad automatizados

El diagrama muestra el ciclo de controles que debe recorrer cada cambio de Cuidarte+. Cada paso indica la herramienta, el **criterio de bloqueo** y la norma que lo respalda. Respecto del ciclo de pruebas anterior, se incorporan el SCA con `npm audit`, el SAST con Semgrep, la revisión de configuración y el build desde un clon limpio, y cada etapa lleva un criterio de bloqueo explícito. El retorno desde la corrección al inicio representa la mejora continua: una corrección solo se cierra cuando vuelve a pasar todos los controles.

```mermaid
flowchart LR
    C1["1 · Código y secretos<br/>Git · .env fuera del repo · build desde clon limpio<br/><i>ISO 27001 A.8.4 · Ley 19.628</i>"]
    C2["2 · SCA: npm audit<br/>⛔ críticas/altas en producción<br/><i>OWASP A03</i>"]
    C3["3 · SAST: Semgrep<br/>⛔ ERROR no clasificado<br/><i>OWASP A04 · A05 · A07</i>"]
    C4["4 · Revisión de configuración<br/>puertos · secretos · TLS · cabeceras<br/>⛔ secreto por defecto o BD expuesta<br/><i>OWASP A02</i>"]
    C5["5 · Ambiente de prueba aislado<br/>Docker · datos ficticios<br/><i>ISO 27001 A.8.31 · Ley 19.628</i>"]
    C6["6 · Autorización por API<br/>node:test · roles e IDOR<br/>⛔ cualquier caso fallido<br/><i>OWASP A01 · Ley 20.584</i>"]
    C7["7 · Funcional y compatibilidad<br/>Chrome · Edge · Firefox<br/><i>ISO 25010 · NFR-COMPAT</i>"]
    C8["8 · Rendimiento y accesibilidad<br/>k6 · Lighthouse<br/>⛔ p95 ≥ 300 ms o error ≥ 1 %<br/><i>NFR-PERF · WCAG 2.2</i>"]
    C9["9 · DAST: OWASP ZAP<br/>pasivo y activo autenticado<br/>⛔ alertas altas o caídas<br/><i>OWASP A02 · A05 · A10</i>"]
    C10["10 · Registro de resultados<br/>registro_ejecuciones_*.csv · incidentes_*.csv<br/><i>ISO/IEC/IEEE 29119-3 · RF-5.1</i>"]
    C11["11 · Corrección y regresión<br/>plazo según severidad<br/><i>ISO 25010 · Ley 21.719</i>"]
    OK(["Versión apta para producción"])

    subgraph F1["Antes de ejecutar"]
        direction TB
        C1 --> C2 --> C3 --> C4
    end
    subgraph F2["Pruebas en ambiente aislado"]
        direction TB
        C5 --> C6 --> C7 --> C8 --> C9
    end
    subgraph F3["Registro y cierre"]
        direction TB
        C10 -- "sin bloqueos" --> OK
        C10 -- "con incidentes" --> C11
        C11 -. "mejora continua" .-> V(["↺ Vuelve al control 1"])
    end
    F1 --> F2 --> F3
```

*Figura X. Integración de controles de seguridad automatizados y su respaldo normativo. ⛔ = criterio que bloquea el avance.*

*Imagen para el Word: `docs/informe/figuras/fig_7_3_controles.png`, generada desde este bloque con `node qa/diagramas_mermaid.mjs`. Por su ancho, conviene insertarla en una página horizontal o a todo el ancho de la página.*

| Control | Qué asegura | Herramienta en la versión 2.0 | Resultado en esta iteración |
|---|---|---|---|
| 1 · Código y secretos | Que las credenciales no se filtren y que el ambiente se pueda reconstruir | `.gitignore`, `.env.example`, Docker Compose | **Bloquearía:** la versión no se construye desde un clon limpio en Windows (INC-38) |
| 2 · SCA | Que no se despliegan dependencias con vulnerabilidades conocidas | `npm audit` | **Bloquearía:** INC-04 (backend, 1 crítica y 4 altas) e INC-14 (frontend, 6 altas) |
| 3 · SAST | Detectar lógica insegura antes de ejecutar | Semgrep 1.186.0 | **Bloquearía:** INC-15 (comparación de contraseñas, confirmada como texto plano en INC-01); 1 falso positivo descartado |
| 4 · Configuración | Despliegue sin secretos por defecto, servicios no expuestos y TLS activo | docker CLI, curl | **Bloquearía:** sin TLS (INC-09), sin cabeceras y CORS abierto (INC-26), puertos expuestos (INC-03), secretos y usuarios semilla por defecto (INC-31, INC-02) y API conectada como superusuario de la BD (INC-13) |
| 5 · Ambiente aislado | Que las pruebas no expongan datos reales | Docker Compose local, datos ficticios | Aplicado en todas las pruebas |
| 6 · Autorización | Acceso mínimo necesario por rol | Script de API (`node:test`) | **Bloquearía:** 9 de 14 casos aprobados; fallan el cierre de sesión (INC-06), la política de contraseñas (INC-07), las rutas sin autenticación (INC-35) y las entradas malformadas (INC-24). El aislamiento entre pacientes resistió: ninguna solicitud cruzada entregó datos ajenos |
| 7 · Funcional y compatibilidad | Flujos correctos en los navegadores objetivo | Navegador (manual y automatizado); Chrome, Edge y Firefox | Compatibilidad **aprobada** (CP-09, 45/45); los casos funcionales registran fallas, entre ellas la eliminación física de exámenes (INC-05) y la auditoría incompleta (INC-11) |
| 8 · Rendimiento y accesibilidad | Tiempos y accesibilidad del ERS | k6 2.4.0, Lighthouse 13.7.0 | **Bloquearía:** p95 de 1.030 ms con 200 usuarios (INC-27), carga móvil de 5,3 a 5,5 s (INC-28), contraste insuficiente (INC-29) y texto bajo 12 px (INC-33) |
| 9 · DAST | Configuración y resistencia en ejecución | OWASP ZAP (pasivo y activo autenticado) | **Bloquearía:** 0 alertas altas, pero el backend se cayó 5 veces durante el escaneo activo (INC-12) |
| 10 · Registro | Trazabilidad requisito → caso → ejecución → incidente | CSV de ejecuciones e incidentes por persona, consolidados para el informe | Aplicado: cada ejecución tiene su evidencia y cada falla su incidente |
| 11 · Corrección y regresión | Cierre verificable de cada incidente | Mismos scripts del ciclo | Responsabilidad de CreaLab; hoja de ruta y regresiones propuestas en la §7.1 |
