# Programa de trabajo — Carlos Guerrero y Carla Poveda (EFT ISY1102, Caso B Cuidarte+)

> Creado: 2026-12-01. Presentación: **lunes 14-12-2026** (originalmente el 7-12; fecha modificada). Antes, verificar en AVA la hora límite para subir `ET_SECCION_GRUPO_X.pdf`.
> Los avances se anotan en `bitacora/BITACORA.md`. El programa sirve para que **cualquiera de los dos pueda tomar la posta** y seguir desde donde quedó el otro.

## 0. Cómo tomar la posta

1. Lee la **última entrada** de `bitacora/BITACORA.md`, sobre todo su "Próximo paso".
2. Revisa en la tabla de tareas (§2) cuáles están **En curso** o **Pendiente**.
3. Mira las últimas filas de `evidencias/registro_ejecuciones_<persona>.csv` y `evidencias/incidentes_<persona>.csv`: indican qué caso se ejecutó y con qué resultado.
4. Antes de ejecutar, haz `git pull`. Al terminar, agrega tu entrada en la bitácora (con tu nombre), actualiza el estado en §2 y haz commit y push.
5. Si dejas algo a medias, escribe en la bitácora **exactamente** dónde quedó: el comando, el archivo y el error.

## 1. Qué se evalúa (rúbrica del Encargo, Caso B)

Encargo grupal: 8 %. Presentación **individual: 32 %**. La nota de cada uno depende de lo que exponga y de cómo responda las preguntas.

| Indicador | Peso | Dónde se demuestra | Responsable principal |
|---|---|---|---|
| IE7 Plan de pruebas (introducción, alcance, objetivos, estrategia, recursos, cronograma), vinculado a requerimientos y normas | 24 % | Apartado 3 (`docs/informe/03_plan_pruebas.md`) | Carla |
| IE5 Tipos de prueba y su propósito | 19 % | §3.5 y §3.5.1 del plan; ejecución de las pruebas no funcionales (k6, Lighthouse, compatibilidad) | Carla (plan) / Carlos (ejecución) |
| IE9 Enfoques y herramientas de seguridad y su función | 19 % | §3.7; SAST/SCA (Semgrep, `npm audit`), DAST (ZAP) y pruebas de autorización | Carlos (SAST/SCA) / Carla (ZAP y API) |
| IE3 Importancia de la calidad, la seguridad y el cumplimiento legal, con ejemplos | 14 % | Conclusiones (apartado 8) | Carlos |
| IE1 Cumplimiento legal y normativo dentro del proceso de desarrollo | 12 % | Apartados 2, 7 y 8 | Ambos |
| IE11 Plan de mantenimiento (continuidad de calidad, seguridad y cumplimiento) | 12 % | Mejora y mantenimiento (apartado 7) | Carlos |

## 2. Tareas (tablero de `docs/CONTEXTO_IA.md` y casos del apartado 4)

Actualizar la columna **Estado** al cerrar cada tarea: Pendiente / En curso / Hecho / Bloqueado.

| ID | Tarea | Casos | Herramienta | Responsable | Estado | Entregable |
|---|---|---|---|---|---|---|
| T1 | Levantar la aplicación | — | Docker Compose | Carla | Hecho 01-12 | — |
| T2 | Ejecución de casos de Carla (preparación de datos → SEG → FUN → CP) | FUN-01 a 08; SEG-01 a 21, 23 a 25; CP-01, CP-10, CP-11 | Scripts de API, curl, psql, navegador | Carla | **Hecho 03-12** (EJ-001, 002, 006, 007 y EJ-CP-008 a 041) | `evidencias/registro_ejecuciones_carla.csv` |
| T3 | Clasificación de requerimientos | — | — | Carla | **Aprobado por ambos** (Carla 03-12, Carlos 11-12) | `docs/informe/02_clasificacion_requerimientos.md` |
| T4 | Ajustes del plan de pruebas | — | — | Carla | **Aprobado por ambos** (Carla 03-12, Carlos 11-12) | `docs/informe/03_plan_pruebas.md` |
| T5 | Diseño de casos (40: se agregaron FUN-08 y SEG-25) | — | — | Carla | **Aprobado por ambos** (Carla 03-12, Carlos 11-12) | `docs/informe/04_diseno_casos.md` |
| T6 | Análisis estático y de dependencias | SEG-22 | `npm audit`, Semgrep | Carlos | **Hecho 01-12** (EJ-003 a 005; INC-02 a 04) | `evidencias/20261201_SEG-22_*` |
| T7 | Autorización/API (script adaptado a rutas sin `/api`) | SEG-01 a 11, 16, 21; CP-01 | `node:test` + fetch | Carla (ejecuta) / Carlos (script) | **Hecho 02-12** (EJ-CP-010 a 023: 9 de 14 aprobados) | `qa/api-autorizacion.test.mjs`, `evidencias/20261202_T7_api_autorizacion.json` |
| T8a | Carga CRUD con 200 usuarios | CP-07 | k6 (adaptar `referencia_ep3/tests/cp07-crud-load.k6.js`) | Carlos | **Hecho 03-12: Fallido** (EJ-CG-006 y 007; INC-CG-05 y 06) | `qa/cp07-crud-load.k6.js`, `evidencias/20261203_CP-07_*` |
| T8b | Carga móvil, accesibilidad, responsividad | CP-12 | Lighthouse | Carlos | **Hecho 03-12: Fallido** (EJ-CG-008; INC-CG-07 y 08) | `evidencias/20261203_CP-12_lighthouse/` |
| T8c | Compatibilidad de navegadores | CP-09 | Chrome, Edge y Firefox | Carlos | **Hecho 03-12: Aprobado** (EJ-CG-009, 45/45) | `evidencias/20261203_CP-09_compatibilidad/` |
| T8d | Complementos para cerrar puntos no evaluados | FUN-02, SEG-19 y CP-12 (complementos) | API, Docker, psql, navegadores | Carlos | **Hecho 04-12: 4 Fallidos** (EJ-CG-010 a 013; INC-CG-09 a 12: correo sin confirmar, BD como superusuario, `admin`/`admin` y texto bajo 12 px) | `evidencias/20261204_*` |
| T9 | ZAP pasivo y activo; regresión del ciclo anterior | SEG-13, 14 | OWASP ZAP (Docker) | Carla | **Hecho 03-12: Fallido** (EJ-CP-038 a 040; 5 caídas del backend, INC-CP-31) | `evidencias/20261203_SEG-1[34]_zap/` |
| T10 | Propuesta de mejora, plan de mantenimiento y conclusiones | — | Base del ciclo anterior | Carlos | **Borradores completos** 03-12 (apartados 7 y 8; 7 actualizado al 04-12 con 39 incidentes); **aprobados por ambos** (Carla 06-12, Carlos 11-12) | `docs/informe/07_mejora_mantenimiento.md`, `08_conclusiones.md` |
| T13 | Introducción y contexto (apartado 1) | — | ERS v2.0 | Carlos | **Aprobado por ambos** (Carla 03-12, Carlos 11-12) | `docs/informe/01_introduccion.md` |
| T11 | Armar el informe (Word → PDF) | — | — | Carla | En curso: **apartados 1 a 9 aprobados por ambos** (11-12), con el anexo F (uso de IA) incluido; falta consolidar registros, gráficos e imágenes de diagramas, y el Word | `ET_SECCION_GRUPO_X.pdf` |
| T12 | Presentación y guiones individuales | — | — | Ambos | Pendiente | Diapositivas + guiones |

## 3. Cronograma (según `03_plan_pruebas.md` §3.9)

> **Estado al 11-12:** los apartados 1 a 9 están aprobados por ambos y la presentación pasó al **lunes 14-12-2026**. Queda: severidad de INC-CG-11, consolidación de registros, gráficos, Word y presentación.
>
> **Estado al 04-12:** las pruebas terminaron un día antes de lo previsto (39 de 40 casos y 4 complementos). Queda: revisión cruzada de los apartados 1 a 9, consolidación de registros, gráficos, Word y presentación.

| Día | Carla | Carlos | Criterio de "hecho" |
|---|---|---|---|
| **Mar 1-12** | Levantar el ambiente, clasificación, plan y diseño de casos | Revisar el código, programa y bitácora | ✔ |
| **Mié 2-12** | Preparación de datos (FUN-02, 03, 05, 06); SEG-12, 15, 17, 18, 19 | Verificar herramientas (Node/npm, k6, Semgrep; **pedir autorización antes de instalar**) y ejecutar **SEG-22** | Filas EJ e INC registradas |
| **Jue 3-12** | Scripts de autorización (SEG-01 a 11, 16, 21) y CP-01 | **CP-07** k6 (prueba de humo → 200 VU) y **CP-12** Lighthouse | Resúmenes y reportes guardados |
| **Vie 4-12** | ZAP (SEG-13, 14); FUN-01, 04, 07, 08; SEG-20, 23, 24; CP-11 | **CP-09**; tablas de resultados de sus casos | Tablas listas para el apartado 6 |
| **Sáb 5-12** | Lista de verificación normativa (SEG-25); resultados, comparación con la EP3, armado del informe | **Mejora, mantenimiento y conclusiones** (apartados 7 y 8) | Informe completo |
| **Dom 6-12** | Presentación, guion y ensayo | Igual | Guiones cronometrados |
| ~~Lun 7-12~~ **Lun 14-12** | Presentación del examen (fecha modificada) | Presentación del examen (fecha modificada) | — |

**Holgura:** si hay atraso, se recorta en este orden: CP-09 → Lighthouse de escritorio → k6 a 200 VU (si se ejecuta con menos VU, se documenta como limitación). **No se recortan** los casos de prioridad 1 y 2 (criterio de salida del plan), SEG-22 ni los apartados 7 y 8, porque sostienen IE9, IE11, IE3 e IE1.

## 4. Reglas del equipo (de `docs/CONTEXTO_IA.md` §7)

1. **Sin ejecución no hay resultado.** Todo lo que se informe debe tener una evidencia en `evidencias/` y una fila en `registro_ejecuciones_<persona>.csv`.
2. **45 minutos como máximo por herramienta.** Si no funciona, se documenta como limitación y se pasa a lo siguiente.
3. **La persona ejecuta los comandos** y pega solo resúmenes. La IA prepara los comandos y lleva el registro.
4. **No instalar nada sin autorización.**
5. **Sin secretos** en código, logs, evidencias ni en esta bitácora. Revisar antes de versionar.
6. Solo contra la instalación local, con datos ficticios.
7. Nombres de evidencia: `AAAAMMDD_<caso>_<descripción>.<ext>`. CSV separados por `;`, con BOM UTF-8.
8. Al cerrar cada sesión: `docker compose down`, porque los puertos quedan publicados en todas las interfaces.

## 5. Ideas para la presentación (completar el domingo)

- **Carla:** plan de pruebas y sus ajustes respecto de la EP3 (IE7), estrategia basada en riesgo, pruebas de autorización y ZAP (IE9) e incidentes encontrados.
- **Carlos:**
  - **Enfoques de seguridad (IE9):** SAST (Semgrep, caja blanca), SCA (`npm audit`, dependencias con CVE) y DAST (ZAP). Qué encuentra cada uno y qué no, con un ejemplo real de los resultados.
  - **Pruebas no funcionales (IE5):** propósito y contexto de cada una. Ejemplo: los adultos mayores entran desde el celular, por eso Lighthouse con un umbral de 2 s.
  - **Mantenimiento (IE11):** controles automatizados en el pipeline (diagrama de 11 controles del apartado 7.3) y cómo mantienen el cumplimiento de la Ley 21.719, que entra en vigencia el 15-10-2027 (Ley 21.855).
