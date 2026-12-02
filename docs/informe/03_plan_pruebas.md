# 3. Ajustes del plan de pruebas

> **Borrador de trabajo (IA, 01-12-2026). Pendiente de revisión por Carla.**
> Base: el plan de pruebas de la EP3 (`referencia_ep3/EP3_Informe_final.pdf`, apartado 3), ajustado a la versión 2.0 del ERS y al código entregado para el EFT.

## 3.1 Introducción y objetivos

El plan de la EP3 validó una versión anterior de Cuidarte+ que tenía proxy HTTPS, cifrado de datos en reposo y pruebas unitarias propias. CreaLab entregó una **versión nueva del código**, con funciones agregadas en el ERS 2.0, e informa que **corrigió vulnerabilidades** de la versión anterior. El plan se ajusta para responder dos preguntas: si la versión nueva cumple el ERS 2.0 y si los incidentes de la EP3 quedaron efectivamente corregidos.

**Objetivos:**
1. Verificar los requerimientos funcionales RF-1 a RF-5, priorizando los que exponen datos de salud (apartado 2).
2. Detectar vulnerabilidades con herramientas de seguridad estáticas (SAST/SCA) y dinámicas (DAST y pruebas de autorización), relacionándolas con OWASP Top 10:2025.
3. Medir los umbrales no funcionales del ERS: 300 ms en operaciones CRUD, 200 usuarios concurrentes, carga móvil en menos de 2 s y subida o descarga en 10 s o menos.
4. Comprobar por regresión si los 13 incidentes de la EP3 siguen presentes.
5. Evaluar el cumplimiento de las leyes 19.628, 21.719 (vigente desde el 1-12-2026), 20.584 y 21.663.

## 3.2 Alcance

| Dentro del alcance | Fuera del alcance (con justificación) |
|---|---|
| API REST: `/autenticacion`, `/usuarios`, `/pacientes`, `/examenes`, `/documentos`, `/tipo-examen`, `/auditoria`, `/roles` y archivos en `/files/documentos` | **Pruebas con 5 adultos mayores (CP-08):** requieren participantes reales y consentimiento; no son viables en el plazo. Se reemplazan parcialmente por la auditoría de accesibilidad de Lighthouse (CP-12) |
| Interfaz React: login, registro, pacientes, exámenes, documentos, usuarios y auditoría | **Safari y Edge (NFR-COMPAT-1):** se prueban Chrome y Firefox, que cubren los motores Blink y Gecko |
| Base de datos PostgreSQL 15: almacenamiento de contraseñas, cifrado y respaldo | **Disponibilidad de 99,5 % mensual (NFR-DIS-1):** no se puede medir en un ambiente local en una semana; se aborda en el plan de mantenimiento |
| Configuración de despliegue: `docker-compose.yml` y variables de entorno | **Corrección de los defectos:** el plan detecta y propone mitigaciones; la corrección es responsabilidad de CreaLab |
| Regresión de los incidentes de la EP3 | Ambientes distintos del local y datos reales |

## 3.3 Ajustes respecto del plan de la EP3

| Aspecto | Plan EP3 | Ajuste EFT | Motivo |
|---|---|---|---|
| Sistema bajo prueba | Versión anterior, con Caddy y HTTPS | Versión nueva, publicada por HTTP directo (puertos 3334, 4445 y 15443) | Código nuevo entregado para el EFT |
| Requerimientos | ERS anterior | ERS 2.0: registro RF-2.1 a 2.8, varios archivos por examen, acceso al examen a través del paciente y usuarios por empresa | Cambio de alcance del área de negocios (ERS v2.0, 24-06-2026) |
| Casos | 23 casos | 40 casos: 18 reutilizados, 7 de regresión y 15 nuevos (apartado 4) | Cubrir las funciones nuevas y la regresión |
| Rutas en los scripts | Prefijo `/api` | Sin prefijo (`/autenticacion`, `/pacientes`…) | Estructura de la API nueva |
| Regresión | No aplicaba | Cada incidente de la EP3 se vuelve a probar con su caso | CreaLab declara haber corregido vulnerabilidades |
| Pruebas unitarias | 4 pruebas propias (`node:test`) | Se reemplazan por análisis estático y de dependencias (SEG-22) | El código nuevo no trae pruebas unitarias; probar internamente un código ajeno tiene poco valor en el plazo |
| Análisis estático | Revisión por reglas y manual | Semgrep (SAST) y `npm audit` (SCA) | Detección con herramientas repetibles y con trazabilidad a OWASP |
| Configuración de despliegue | Ambiente QA aislado en red interna | Se prueba la configuración tal como se entrega (SEG-19) | En la versión nueva, la configuración también es parte del producto que se evalúa |
| Registro de resultados | Logs JSON y matriz de incidentes | Registro único de ejecuciones e incidentes (`evidencias/*.csv`), con ID de caso y evidencia por fila | Trazabilidad requisito → caso → ejecución → incidente |
| Retroalimentación de la EP2 | Se agregó el propósito de las pruebas no funcionales | Se mantiene (§3.5) y cada prioridad de la estrategia lleva un ejemplo concreto (§3.4) | Sigue siendo un criterio de evaluación |

## 3.4 Estrategia de pruebas

Se mantiene una **estrategia mixta basada en riesgo**. Lo repetible (API, autorización, carga y escaneos) se ejecuta con herramientas automatizadas; lo que requiere juicio (recorridos funcionales y revisión de resultados) se ejecuta de forma manual. El orden de prioridad responde al daño que cada falla puede causar sobre datos de salud:

| Prioridad | Riesgo | Ejemplo concreto en la versión EFT | Casos | Justificación normativa |
|---|---|---|---|---|
| 1 | Acceso indebido a datos de salud | Un documento clínico pedido directamente por su URL, sin iniciar sesión, debe responder 401 | SEG-04, 10, 11 y 12 | Ley 20.584, arts. 12 y 13; Ley 19.628; OWASP A01 |
| 2 | Credenciales y sesión | Una contraseña debe quedar guardada como hash bcrypt, nunca legible en la BD | SEG-01 a 06, 15 a 17 y 19 | NFR-SEG-2 y 9; Ley 21.719 (seguridad del tratamiento); OWASP A04 y A07 |
| 3 | Integridad y trazabilidad | Editar un examen no debe borrar la nota clínica, y eliminarlo debe ser lógico y quedar auditado | FUN-05, FUN-07, SEG-20 y 24 | Ley 20.584 (ficha íntegra); RF-5.1; Ley 21.663 |
| 4 | Configuración y entrada de datos | Una entrada malformada debe responder 400 sin detalles internos, no 500 | SEG-13, 14, 18, 21 y 22 | NFR-SEG-5; OWASP A02, A05 y A10 |
| 5 | Rendimiento, usabilidad y compatibilidad | 200 usuarios concurrentes con p95 < 300 ms en altas, consultas y bajas | CP-01, 07, 09, 11 y 12 | NFR-PERF, NFR-USAB y NFR-COMPAT; ISO/IEC 25010 |

**Etapas:**
1. Preparación de datos de prueba (FUN-02, FUN-03, FUN-05 y FUN-06).
2. Análisis estático y de dependencias.
3. Pruebas de API, autorización y configuración.
4. Pruebas funcionales en el navegador.
5. Pruebas de rendimiento y carga.
6. Análisis dinámico con ZAP (pasivo y activo autenticado).
7. Registro de resultados e incidentes.
8. Comparación con la EP3 y propuesta de mejora.

**Criterios de entrada:**
- Aplicación levantada desde el `docker-compose.yml` entregado, con los 3 contenedores en ejecución y la BD saludable.
- Solo datos ficticios.
- Credenciales en variables de entorno no versionadas.

**Criterios de salida:**
- 100 % de los casos de prioridad 1 y 2 ejecutados.
- Cada ejecución registrada con su evidencia.
- Cada falla con su incidente, severidad y mitigación propuesta.

**Criterios de suspensión:**
- Riesgo de exponer información real o de afectar un ambiente distinto del local.
- Una herramienta que no funciona después de **45 minutos** se documenta como limitación y se continúa con el siguiente caso.

## 3.5 Tipos de prueba y propósito

| Tipo | Propósito | Aplicación en Cuidarte+ EFT | Casos |
|---|---|---|---|
| Funcional | Verificar que cada operación produce el resultado especificado | Registro, pacientes, exámenes, documentos, usuarios y auditoría | FUN-01 a 08, CP-10 |
| Seguridad: autorización y sesión (caja negra) | Atacar el control de acceso desde fuera, como un usuario malicioso | Pacientes que piden datos ajenos, tokens falsos o revocados, roles sin permiso | SEG-01 a 12, 16 y 17 |
| Seguridad: configuración y almacenamiento | Detectar configuraciones inseguras y datos sensibles sin proteger | Puertos, secretos por defecto, TLS, cabeceras, hash de contraseñas y cifrado | SEG-15, 18 a 20, 23 y 24 |
| Seguridad: SAST y SCA (caja blanca) | Encontrar patrones inseguros en el código y dependencias vulnerables sin ejecutarlo | Semgrep sobre el backend y el frontend; `npm audit` sobre ambos | SEG-22 |
| Seguridad: DAST | Analizar las respuestas HTTP reales en busca de vulnerabilidades | ZAP pasivo y activo autenticado sobre la especificación OpenAPI | SEG-13 y 14 |
| Rendimiento y carga | Medir tiempos y estabilidad frente a los umbrales del ERS | Login, CRUD con 200 usuarios, subida y descarga, carga móvil | CP-01, 07, 11 y 12 |
| Usabilidad y accesibilidad | Evaluar si el público objetivo puede usar la interfaz | Auditoría de accesibilidad con Lighthouse (contraste, etiquetas y tamaños) | CP-12 (CP-08 fuera de alcance) |
| Compatibilidad | Verificar el comportamiento en navegadores y pantallas | Chrome y Firefox; móvil y escritorio | CP-09, CP-12 |
| Cumplimiento normativo | Verificar que el tratamiento de datos de salud cumple la ley | Lista de verificación de las leyes 19.628, 21.719, 20.584 y 21.663, contrastada con los resultados de los demás casos | SEG-25 |
| Regresión | Confirmar si los defectos de la versión anterior fueron corregidos | Incidentes de la EP3, cada uno asociado a un caso | Casos marcados como "Regresión" en el apartado 4 |

### 3.5.1 Pruebas no funcionales: propósito y contexto

| Prueba | Propósito | Contexto en Cuidarte+ | Umbral |
|---|---|---|---|
| Carga | Verificar que el sistema mantiene tiempos y no falla con la concurrencia esperada | En horario de atención, médicos y pacientes consultan exámenes a la vez | 200 usuarios; p95 < 300 ms; error < 1 % |
| Latencia | Medir el tiempo de cada operación frente a un umbral | Un login lento retrasa la atención; en la EP3 superó los 300 ms | < 300 ms (NFR-PERF-1) |
| Transferencia de documentos | Medir la subida y descarga de archivos clínicos | El médico adjunta resultados durante la consulta | ≤ 10 s (RF-4.4) |
| Carga móvil y accesibilidad | Comprobar que la interfaz sirve al usuario objetivo en su dispositivo | Pacientes adultos mayores que entran desde el celular | < 2 s (NFR-PERF-2); sin fallas de contraste ni de etiquetas |
| Seguridad | Comprobar la confidencialidad, la integridad y el control de acceso | Datos de salud, sensibles según la Ley 19.628 | 0 hallazgos críticos (criterio del ERS) |
| Recuperación | Verificar que los datos se pueden restaurar tras una falla | La ficha clínica debe conservarse íntegra (Ley 20.584) | Restauración completa y verificada |
| Mantenibilidad | Evaluar si el sistema se puede modificar y volver a probar con bajo costo | Futuras correcciones y cambios normativos (Ley 21.719) | Sin hallazgos altos de SAST |

## 3.6 Criterios de aceptación

Un caso se considera **aprobado** cuando se cumplen todos los criterios que le aplican:

- **Funcional:** la operación produce el resultado esperado, persiste correctamente y respeta RB-1 a RB-3.
- **Seguridad:**
  - El servidor responde 401 sin autenticación válida y 403 sin permiso.
  - No entrega datos protegidos ni detalles internos.
  - La acción queda auditada.
  - Las contraseñas se guardan como hash bcrypt.
- **No funcional:** se cumplen los umbrales del ERS (p95 < 300 ms, error < 1 %, 200 usuarios, ≤ 10 s en documentos y < 2 s en móvil).
- **Normativo:** el tratamiento de los datos de salud respeta el acceso mínimo necesario, la confidencialidad y la integridad; las pruebas usan solo datos ficticios.
- **Versión completa:** el ERS exige "pruebas de penetración sin hallazgos críticos". Un solo incidente crítico abierto impide recomendar el paso a producción.

## 3.7 Herramientas

| Herramienta | Enfoque | Función en la detección | Casos | Responsable |
|---|---|---|---|---|
| Semgrep (reglas de Node.js, Express y OWASP) | SAST, caja blanca | Encuentra patrones inseguros en el código fuente sin ejecutarlo | SEG-22 | Carlos |
| `npm audit` | SCA | Detecta dependencias con vulnerabilidades conocidas (CVE) | SEG-22 | Carlos |
| Scripts de API (`node:test` + fetch, adaptados de la EP3) | Autorización, caja negra | Ataca el control de acceso y la sesión desde fuera, como un usuario malicioso | SEG-01 a 11, 16, 21 y CP-01 | Carla |
| curl | Configuración y transporte | Inspecciona cabeceras, CORS, TLS, códigos HTTP y tiempos de transferencia | SEG-12, 17, 18 y CP-11 | Carla |
| psql y Docker CLI | Almacenamiento y configuración | Revisa el hash de las contraseñas, el cifrado, los puertos, los secretos y el respaldo | SEG-15, 19, 20, 23 y 24 | Carla |
| OWASP ZAP (imagen Docker) | DAST, caja negra | Analiza respuestas HTTP reales: cabeceras, cookies, inyección y divulgación de información | SEG-13 y 14 | Carla |
| k6 | Carga y rendimiento | Detecta degradación, errores o caídas bajo concurrencia | CP-07 | Carlos |
| Lighthouse (Chrome DevTools) | Rendimiento y accesibilidad | Mide la carga móvil, el contraste, las etiquetas y la vista responsiva | CP-12 | Carlos |
| Playwright con Chrome (`qa/navegador.test.mjs`, adaptado de la EP3) | Funcional automatizado, caja negra | Recorre la interfaz por rol, detecta pantallas sin control de acceso, errores de JavaScript y respuestas 5xx, y valida los mensajes de error | FUN-01 | Carla |
| Navegador (Chrome y Firefox) | Funcional y compatibilidad | Detecta errores visibles y fallas del flujo | FUN-01 a 08, CP-09 | Carla y Carlos |

La versión de cada herramienta se registra al ejecutarla.

## 3.8 Recursos

- **Recursos humanos:**
  - Carla Poveda: analista de QA y de seguridad dinámica. Diseña los casos, ejecuta las pruebas de API, configuración, ZAP y funcionales, y consolida el informe.
  - Carlos Guerrero: analista de seguridad estática y de rendimiento. Ejecuta SAST/SCA, k6, Lighthouse y compatibilidad, y redacta la mejora y el mantenimiento.
- **Recursos técnicos:**
  - Equipos con Windows 11 y WSL2.
  - Docker Engine 29 y Docker Compose v5.
  - Imagen de OWASP ZAP (ya disponible).
  - Chrome y Firefox.
  - Node.js v24 en Windows (equipo de Carla), para los scripts de API. Solo usan módulos incluidos en Node (`node:test` y `fetch`), sin instalar dependencias.
  - Equipo de Carlos: k6 (usado en la EP3) y Lighthouse (incluido en Chrome). *Por confirmar:* Semgrep, que no se usó en la EP3.
- **Entorno:**
  - Instalación local desde el `docker-compose.yml` entregado, con datos semilla y ficticios.
  - Secretos en `.env` no versionados.
  - Los contenedores se detienen al terminar cada sesión, porque los puertos quedan publicados en todas las interfaces.

## 3.9 Cronograma

| Fecha | Actividad | Responsable |
|---|---|---|
| Mar 1-12 | Levantar el ambiente; clasificación de requerimientos; diseño de casos; ajuste del plan | Carla |
| Mié 2-12 | Preparación de datos (FUN-02, 03, 05 y 06); SEG-12, 15, 17, 18 y 19; SAST/SCA (SEG-22) | Carla / Carlos |
| Jue 3-12 | Scripts de autorización (SEG-01 a 11, 16 y 21) y CP-01; k6 (CP-07); Lighthouse (CP-12) | Carla / Carlos |
| Vie 4-12 | ZAP pasivo y activo (SEG-13 y 14); FUN-01, 04, 07 y 08; SEG-20, 23 y 24; CP-11; CP-09 | Carla / Carlos |
| Sáb 5-12 | Lista de verificación normativa (SEG-25); resultados, comparación con la EP3, mejora, mantenimiento y conclusiones; armado del informe | Ambos |
| Dom 6-12 | Presentación, guiones individuales y ensayo | Ambos |
| Lun 7-12 | Presentación del examen | Ambos |

## 3.10 Supuestos y riesgos del plan

| Supuesto o riesgo | Tratamiento |
|---|---|
| El ERS indica "un documento por examen" (RF-4.3), pero también "múltiples archivos" | Se prueban varios archivos, según la descripción general del producto |
| El ERS no cuantifica la "corta vigencia" del JWT | Se toma como referencia 15 minutos o menos con refresh token (recomendación de OWASP) |
| RB-3 permite que un médico vea a cualquier paciente; la Ley 20.584 restringe el acceso a quienes participan en la atención | Se prueba RB-3 tal como está escrita y se informa la diferencia como observación normativa |
| Plazo de 6 días | Prioridad por riesgo, límite de 45 minutos por herramienta y recortes explícitos (§3.2) |
| Semgrep sin confirmar en el equipo de Carlos | Confirmar el miércoles; alternativa sin instalar: imagen Docker oficial de Semgrep. Si falla, se documenta la limitación |
