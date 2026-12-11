# 2. Clasificación de requerimientos

> **Borrador de trabajo (IA, 01-12-2026). Aprobado por Carla el 03-12-2026. Aprobado por Carlos el 11-12-2026.**
> La columna "Observación preliminar" registra **hipótesis** de la lectura inicial del código y regresiones del ciclo de pruebas anterior por comprobar. **No son resultados**: solo orientan el diseño de casos, y se confirman o descartan con la herramienta de cada caso (apartados 4 a 6).

## 2.1 Criterios de clasificación

Cada requerimiento del ERS v2.0 (24-06-2026) se clasifica en cuatro categorías: **funcional**, **no funcional**, **seguridad** y **normativo**. Un mismo requerimiento puede pertenecer a más de una; por ejemplo, el inicio de sesión es funcional y también de seguridad. Para cada requerimiento se indica además:

- **Característica ISO/IEC 25010** que se evalúa: adecuación funcional, eficiencia de desempeño, compatibilidad, usabilidad, fiabilidad, seguridad o mantenibilidad.
- **Norma o ley** relacionada, cuando corresponde.
- **Riesgo**, que define la prioridad de prueba:
  - **Crítico:** expone datos de salud o credenciales sin control. Bloquea la puesta en producción.
  - **Alto:** compromete la autenticación, la autorización o la integridad de los datos clínicos.
  - **Medio:** afecta el desempeño, la usabilidad o una función secundaria sin exponer datos.
  - **Bajo:** afecta la compatibilidad o la operación, sin impacto directo en datos ni accesos.

## 2.2 Marco normativo aplicable

| Norma | Qué exige al sistema | Requerimientos vinculados |
|---|---|---|
| Ley 19.628, sobre protección de la vida privada | Tratamiento lícito y seguro de datos personales; los datos de salud son datos sensibles | NFR-SEG-2, 3, 4 y 8; RF-4 |
| Ley 21.719, de protección de datos personales (publicada; entra en vigencia el 15-10-2027 según la Ley 21.855; hasta entonces rige la Ley 19.628) | Seguridad del tratamiento, minimización, deber de informar brechas y sanciones elevadas para datos sensibles | NFR-SEG-1 a 8; RF-5.1 |
| Ley 20.584, de derechos y deberes de los pacientes | Confidencialidad de la ficha clínica; acceso solo a quienes participan en la atención | RF-2.5, RF-4, RB-3, NFR-SEG-4 |
| Ley 21.663, ley marco de ciberseguridad | Gestión de incidentes, trazabilidad y medidas de seguridad proporcionales al riesgo | RF-5.1, NFR-SEG-6 y 7, NFR-DIS |
| Ley 20.422, de igualdad de oportunidades e inclusión de personas con discapacidad | Accesibilidad de los servicios | NFR-USAB-1 a 4 |
| OWASP Top 10:2025 | Referencia técnica para las pruebas de seguridad | NFR-SEG-1 a 9 |
| ISO/IEC 25010 | Modelo de calidad del producto | Todos |

## 2.3 Requerimientos funcionales

| ID | Requerimiento (resumen) | Clase | ISO 25010 | Norma | Riesgo | Tipo de prueba | Observación preliminar |
|---|---|---|---|---|---|---|---|
| RF-1.1 | Inicio de sesión con usuario y contraseña; genera un JWT | Funcional, seguridad | Adecuación funcional; seguridad (autenticidad) | 19.628, OWASP A07 | **Alto** | Funcional de API; seguridad (fuerza bruta) | P6: sin límite de intentos. P7: compara la contraseña en texto plano |
| RF-1.2 | Cierre de sesión y revocación de tokens | Funcional, seguridad | Seguridad (autenticidad) | OWASP A07 | **Alto** | Funcional de API; seguridad (reutilizar el token después del cierre) | P9: no se encontró ninguna ruta de cierre de sesión ni de renovación (refresh) en el backend |
| RF-2.1 | Autorregistro con usuario, contraseña y correo; rol paciente por defecto | Funcional, seguridad | Adecuación funcional; seguridad | 19.628 | **Alto** | Funcional; validación de la política de contraseñas | Regresión del ciclo anterior: autorregistro sin verificación de correo y largo de contraseña fijo |
| RF-2.2 | Médico o administrador busca un paciente | Funcional | Adecuación funcional | 20.584 | Medio | Funcional; autorización por rol | — |
| RF-2.3 | Médico o administrador registra un paciente | Funcional | Adecuación funcional | 19.628 | Alto | Funcional; validación de entradas (RUT) | Regresión del ciclo anterior: error 500 ante entradas malformadas |
| RF-2.4 | Médico o administrador edita un paciente | Funcional | Adecuación funcional; fiabilidad | 19.628 | Alto | Funcional; integridad de datos | — |
| RF-2.5 | Médico o administrador visualiza un paciente | Funcional, seguridad | Seguridad (confidencialidad) | 20.584 | **Alto** | Autorización (el paciente no debe ver a otros pacientes) | — |
| RF-2.6 | El administrador lista los usuarios | Funcional, seguridad | Seguridad (confidencialidad) | 19.628 | Alto | Autorización por rol | — |
| RF-2.7 | El administrador edita usuarios y asigna roles | Funcional, seguridad | Seguridad (integridad) | OWASP A01 | **Alto** | Autorización; escalamiento de privilegios | P7: la API recibe `contrasena_hash` desde el cliente y lo guarda tal cual. Regresión del ciclo anterior: edición limitada de usuarios |
| RF-2.8 | El administrador elimina usuarios | Funcional, seguridad | Seguridad (integridad) | OWASP A01 | Alto | Autorización por rol | — |
| RF-3.1 | El médico registra un examen a un paciente | Funcional | Adecuación funcional | 20.584 | Alto | Funcional CRUD | — |
| RF-3.2 | El médico edita el examen y sus documentos | Funcional | Adecuación funcional; fiabilidad | 20.584 | Alto | Funcional CRUD; integridad | Regresión del ciclo anterior: pérdida de la nota clínica al editar |
| RF-3.3 | El médico elimina un examen o sus documentos (eliminación lógica con confirmación) | Funcional | Adecuación funcional; fiabilidad | 20.584 (conservación de la ficha) | Alto | Funcional: comprobar que el registro persiste marcado como eliminado | P10: no se encontró ninguna marca de eliminación lógica en las rutas |
| RF-4.1 | El paciente visualiza **sus** exámenes | Funcional, seguridad | Seguridad (confidencialidad) | 19.628, 20.584 | **Crítico** | Autorización (IDOR: un paciente pide exámenes ajenos) | — |
| RF-4.2 | El paciente descarga los documentos de sus exámenes | Funcional, seguridad | Seguridad (confidencialidad) | 19.628, 20.584 | **Crítico** | Autorización; acceso directo a archivos | P1: `/files/documentos` sirve los archivos sin autenticación |
| RF-4.3 | Adjuntar documentos PDF, DOC, PPT, JPG o PNG | Funcional | Adecuación funcional | — | Medio | Funcional con cada formato; rechazo de formatos no permitidos | P11: el backend solo acepta `application/pdf`. Regresión del ciclo anterior: validación de DOC/PPT |
| RF-4.4 | Documentos en almacenamiento interno, referenciados en la BD; subida y descarga en 10 s o menos | Funcional, no funcional | Adecuación funcional; eficiencia | 19.628 | Alto | Funcional; rendimiento (tiempo de subida y descarga) | P1 |
| RF-5.1 | Auditoría de acciones críticas (creación, edición, eliminación, subida y descarga) | Funcional, normativo | Seguridad (trazabilidad, no repudio) | 21.663, 21.719 | **Alto** | Funcional: cada acción crítica genera su registro | Hay inserciones de auditoría en las rutas principales; falta comprobar que cubra la descarga directa por `/files` |

## 2.4 Requerimientos no funcionales

### Seguridad (NFR-SEG)

| ID | Requerimiento | Clase | Norma | Riesgo | Tipo de prueba y herramienta | Observación preliminar |
|---|---|---|---|---|---|---|
| NFR-SEG-1 | TLS en todas las comunicaciones | Seguridad, normativo | 21.719; OWASP A04 | **Alto** | Revisión de configuración; cabeceras (curl); ZAP | P2: todo funciona sobre HTTP |
| NFR-SEG-2 | Hash de contraseñas con bcrypt | Seguridad, normativo | 19.628; OWASP A04 | **Crítico** | Revisión de código; consulta a la BD | P7: no hay bcrypt en el backend |
| NFR-SEG-3 | Cifrado de datos sensibles en reposo | Seguridad, normativo | 19.628, 21.719 | Alto | Consulta a la BD | Regresión del ciclo anterior: datos personales sin cifrar |
| NFR-SEG-4 | Control de acceso por rol en el backend | Seguridad | OWASP A01 | **Crítico** | Pruebas de autorización automatizadas (adaptar AUT-01 a AUT-11) | P1 |
| NFR-SEG-5 | Protección contra CSRF, XSS e inyección SQL; validación y saneamiento | Seguridad | OWASP A05 | Alto | ZAP activo autenticado; Semgrep | P5: sin Helmet y con CORS abierto |
| NFR-SEG-6 | Gestión segura de logs | Seguridad | 21.663 | Medio | Revisión de logs: que no registren contraseñas ni tokens | El backend usa `morgan("dev")` |
| NFR-SEG-7 | Políticas de respaldo y recuperación | Seguridad, mantenibilidad | 21.663 | Medio | Prueba de respaldo y restauración (`pg_dump` y restauración) | — |
| NFR-SEG-8 | Cumplimiento de la normativa de datos personales | Normativo | 19.628, 21.719, 20.584 | **Alto** | Lista de verificación legal | Depende de NFR-SEG-1 a 4 |
| NFR-SEG-9 | Sesión mediante JWT | Seguridad | OWASP A07 | Alto | Prueba de token manipulado, expirado o firmado con el secreto por defecto | P4: `JWT_SECRET` con valor por defecto en el compose. El token dura 2 h; el ERS pide "corta vigencia" |

Criterio de aceptación del ERS: auditoría con lista de verificación y pruebas de penetración **sin hallazgos críticos**.

### Rendimiento (NFR-PERF)

| ID | Requerimiento | Riesgo | Tipo de prueba y herramienta | Observación |
|---|---|---|---|---|
| NFR-PERF-1 | CRUD simple en menos de 300 ms bajo carga normal | Medio | Carga con k6 (p95) | Regresión del ciclo anterior: el login tardaba entre 252 y 388 ms |
| NFR-PERF-2 | Página principal en menos de 2 s en conexión móvil promedio | Medio | Lighthouse, perfil móvil | — |
| NFR-PERF-3 | 200 usuarios concurrentes | Medio | k6 con 200 VU | — |

### Usabilidad y accesibilidad (NFR-USAB)

| ID | Requerimiento | Riesgo | Tipo de prueba y herramienta |
|---|---|---|---|
| NFR-USAB-1 | Tipografía legible, contraste y controles grandes para adultos mayores | Medio | Lighthouse (accesibilidad); revisión manual |
| NFR-USAB-2 | Flujos claros de registro y visualización | Medio | Recorrido guiado (prueba de navegador) |
| NFR-USAB-3 | Ayuda contextual y mensajes de error amigables | Bajo | Revisión manual de mensajes |
| NFR-USAB-4 | Flujo paciente → exámenes del paciente | Medio | Prueba de navegador |

Normativa: Ley 20.422. El ERS pide pruebas con 5 usuarios mayores; **no se harán** en el período de pruebas acordado (recorte deliberado, ver apartado 3).

### Disponibilidad, mantenimiento y compatibilidad

| ID | Requerimiento | Riesgo | Tratamiento |
|---|---|---|---|
| NFR-DIS-1 | Disponibilidad de 99,5 % mensual | Bajo | No se puede medir en un ambiente local durante el período de pruebas acordado. Se aborda en el plan de mantenimiento (monitoreo) |
| NFR-DIS-2 | Ventanas de mantenimiento y migraciones seguras | Bajo | Plan de mantenimiento |
| NFR-COMPAT-1 | Últimas 2 versiones de Chrome, Firefox, Safari y Edge | Bajo | Recorte: Chrome y Firefox |
| NFR-COMPAT-2 | Responsivo en móviles y tablets | Medio | Lighthouse móvil; modo responsivo del navegador |

## 2.5 Reglas de negocio y restricciones

| ID | Regla o restricción | Clase | Riesgo | Tipo de prueba | Observación |
|---|---|---|---|---|---|
| RB-1 | El paciente solo tiene permisos de lectura | Seguridad | **Alto** | Autorización: el paciente intenta crear, editar y eliminar | — |
| RB-2 | El administrador tiene acceso completo | Funcional | Medio | Autorización | — |
| RB-3 | El médico ve la información clínica de **cualquier** paciente | Seguridad, normativo | Alto | Autorización | Choca con la Ley 20.584 (acceso solo de quienes atienden al paciente) y con la pertenencia de usuarios a empresas. Se reporta como observación normativa |
| Restricción | Contraseña de 12 caracteres como mínimo (configurable), con mayúsculas, minúsculas, número y símbolo | Seguridad | Alto | Validación de entradas | Regresión del ciclo anterior: largo fijo |
| Restricción | Validación de entradas en el servidor para todos los endpoints | Seguridad | Alto | Entradas malformadas | Regresión del ciclo anterior: error 500 |
| Restricción | Swagger con pruebas básicas de los endpoints críticos | Mantenibilidad | Bajo | Revisión de `/docs` | — |

## 2.6 Inconsistencias detectadas en el ERS

Al leer el ERS v2.0 se encontraron inconsistencias en el propio documento. No son fallas del sistema, sino hallazgos sobre la calidad del requerimiento. Abajo están las que cambian lo que se prueba o cómo se juzga el resultado; para cada una, el equipo fijó un supuesto que el plan de pruebas aplica (apartado 3).

| # | Inconsistencia | Dónde (ERS) | Supuesto o tratamiento en las pruebas |
|---|---|---|---|
| 1 | RF-5.1 pide auditar la creación, edición y eliminación de "clientes y contratos" (restos de otro sistema, que el glosario llama "Atlas") y no nombra a los pacientes ni a los exámenes | RF-5.1, 1.3 | Se prueban las acciones críticas equivalentes de Cuidarte+: pacientes, exámenes, usuarios y documentos (FUN-07) |
| 2 | "Cada usuario debe pertenecer a una o más empresas", pero ningún requerimiento define las empresas y el modelo de datos entregado no las tiene | 2.3 | No se prueba; queda como observación |
| 3 | RF-4.3 permite "un documento por registro de examen", pero la descripción general exige "múltiples archivos" | 2.2 frente a RF-4.3 | Se prueban varios archivos por examen, el cambio anunciado en esta versión |
| 4 | RF-3 asigna la gestión de exámenes solo al médico, mientras que 2.3 y RB-2 se la dan también al administrador | RF-3 frente a 2.3 y RB-2 | Se acepta que el administrador también gestione exámenes; la autorización se prueba contra RB-1 y RB-2 |
| 5 | Se supone una integración de correo "para verificación" y RF-2.1 habla de "confirmar su registro", pero ningún requerimiento exige el envío ni la confirmación | 2.5 frente a RF-2.1 | Se prueba el autorregistro sin verificación de correo y se registra como observación |
| 6 | RB-3 permite que el médico vea la información clínica de **cualquier** paciente; la Ley 20.584 limita el acceso a la ficha a quienes participan en la atención | RB-3 frente a NFR-SEG-8 | Se prueba lo que dice RB-3 y la diferencia se reporta como observación normativa (SEG-25, exigencia 8) |
| 7 | El JWT debe ser "de corta vigencia", sin una duración definida | 3.1.2, NFR-SEG-9 | 15 minutos o menos, con *refresh token*, según la recomendación de OWASP |

Hay además inconsistencias menores que no cambian las pruebas:
- Requisitos sin un criterio medible: el puntaje de usabilidad, el número configurable de usuarios concurrentes y la forma de medir el 99,5 % de disponibilidad.
- El resumen anuncia una matriz de trazabilidad que el documento no incluye.
- Erratas de forma: el texto de plantilla "[Nombre del proyecto]", "TSL" por TLS y "RUL" por URL.

## 2.7 Resumen

| Categoría | Cantidad | Críticos | Altos |
|---|---|---|---|
| Funcionales (RF) | 18 | 2 | 14 |
| Seguridad (NFR-SEG) | 9 | 2 | 5 |
| Rendimiento (NFR-PERF) | 3 | 0 | 0 |
| Usabilidad (NFR-USAB) | 4 | 0 | 0 |
| Disponibilidad y compatibilidad | 4 | 0 | 0 |
| Reglas de negocio | 3 | 0 | 2 |

**Prioridad de prueba:** los 4 requerimientos críticos (RF-4.1, RF-4.2, NFR-SEG-2 y NFR-SEG-4) y los vinculados a datos de salud se prueban primero. Esta es la base de la estrategia por riesgo del apartado 3.
