# Bitácora — Carlos Guerrero y Carla Poveda (EFT ISY1102, Caso B Cuidarte+)

> Bitácora del equipo, compartida en el repositorio para que el equipo vea los cambios realizados. Se registra cada sesión de trabajo: lo que se hizo, los resultados con su evidencia, los problemas y lo que sigue.
> El plan está en `bitacora/PROGRAMA.md`. Los resultados oficiales del informe van en `evidencias/registro_ejecuciones_<persona>.csv` y `evidencias/incidentes_<persona>.csv`; esta bitácora solo los referencia.

Formato de cada entrada:

```
## AAAA-MM-DD — <título> (<Carlos | Carla>)
**Tareas:** T?
**Hecho:**
**Resultados / evidencias:** (EJ-xxx, INC-xx, ruta)
**Problemas / decisiones:**
**Próximo paso:**
```

---

## 2026-12-01 — Revisión inicial y programa de trabajo (Carlos)
**Tareas:** preparación

**Hecho:**
- Revisión del repositorio: Cuidarte+ (React/Vite + nginx → API Express → PostgreSQL 15, con Docker Compose y puertos 3334, 4445 y 15443).
- Lectura de la rúbrica (`docs/1. EFT_Estudiante Caso_B Encargo.pdf`): 9 apartados obligatorios; indicadores IE7 24 %, IE5 19 %, IE9 19 %, IE3 14 %, IE1 12 % e IE11 12 %.
- Lectura de `docs/informe/03_plan_pruebas.md` y del apartado 4 (38 casos). Mis casos son SEG-22, CP-07, CP-12 y CP-09, más T10 (mejora, mantenimiento y conclusiones).
- Creados `bitacora/PROGRAMA.md` y esta bitácora.

**Resultados / evidencias:** ninguno todavía. El equipo lleva EJ-001 / INC-01 (P3, puertos expuestos), ejecutado por Carla.

**Problemas / decisiones:**
- El README decía "Caso A" y frontend en 3333; lo correcto es Caso B y 3334. Carlos ya corrigió "Caso B" en `README.md` (cambio local, sin commitear); el puerto 3333 sigue igual. No es un hallazgo de prueba, solo una inconsistencia de la documentación.
- Falta confirmar con Carla la asignación de T6, T8 y T10 (figura "Pendiente (confirmar con él)").

**Sincronización con el equipo:** bitácora, programa y corrección del README subidos a `main` (commit 6c0738b, tras integrar el commit de Carla 0f03753). Programa actualizado con sus cambios: 40 casos (se agregaron FUN-08 y SEG-25, la lista de verificación normativa) y FUN-02 aprobado (EJ-002).

**Preparación de SEG-22:** se revisaron las herramientas: Node v26.13.1, npm 11.19.1, Docker 29.7.2 y k6 instalados; Semgrep **no** está instalado, así que se usará la imagen Docker `semgrep/semgrep` si Carlos lo autoriza. Script listo en `qa/SEG-22_sast_sca.ps1` (todavía no ejecutado).

**Revisión de recursos de Docker (equipo de Carlos):**
- Disco: 149 GB libres en C:, y el disco virtual de Docker usa 27 GB de 1 TB. Las pruebas necesitan alrededor de 3 GB (imagen de Semgrep y build de los 3 contenedores de Cuidarte+). ZAP (3,75 GB) e `grafana/k6` ya están descargados. **Espacio suficiente.**
- RAM: Docker tiene 11,6 GB y 8 CPU. Hay **33 contenedores de otros proyectos encendidos** que usan unos 6,9 GB; pueden distorsionar las mediciones de rendimiento (CP-07, CP-12).
- Los contenedores de Cuidarte+ EFT todavía no existen en este equipo. Hay que levantarlos con `docker compose up -d` antes de CP-07, CP-12 y CP-09; SEG-22 no los necesita.

---

## 2026-12-01 — SEG-22: análisis estático y de dependencias (Carlos)
**Tareas:** T6

**Hecho:**
- Carlos autorizó la imagen Docker de Semgrep. Se ejecutó `qa/SEG-22_sast_sca.ps1` completo (21:59). Herramientas: npm 11.19.1, Semgrep 1.186.0 (224 reglas sobre 61 archivos).

**Resultados / evidencias:** SEG-22 **Fallido**.
- **EJ-003, npm audit del BACKEND:** 10 vulnerabilidades (1 crítica, 7 altas, 2 moderadas); 7 de ellas en producción. Entre las de producción está `jws`, que usa `jsonwebtoken` para verificar los tokens → **INC-02 (Alto)**.
- **EJ-004, npm audit del FRONTEND:** 25 vulnerabilidades; 8 en producción (6 altas). La crítica (`cross-spawn`) es solo de desarrollo → **INC-03 (Medio)**.
- **EJ-005, Semgrep:** 2 hallazgos.
  - XSS en `documentos.js:201`: **falso positivo** tras revisarlo (consulta parametrizada; la respuesta es un PDF descargable).
  - Comparación de la contraseña con `!==` en `auth.js:21` → **INC-04 (Medio)**. Se cruza con P7; falta confirmarlo en la BD con SEG-15 (Carla).
  - `p/secrets` sin hallazgos. P13 no es detectable con estas reglas (limitación).
- Las evidencias están en `evidencias/20261201_SEG-22_*` y se revisaron: no contienen secretos.

**Problemas / decisiones:**
- Severidades propuestas según la escala del apartado 2: INC-02 Alto (afecta la verificación de los tokens de autenticación), INC-03 Medio (frontend, sin acceso directo a datos) e INC-04 Medio, a revisar tras SEG-15.
- Se actualizó el tablero (T6) y el estado de P7 en `docs/CONTEXTO_IA.md`.

---

## 2026-12-01 — Preparación de CP-07 (Carlos)
**Tareas:** T8a

**Hecho:**
- Se adaptó el script k6 de la EP3 a la API del EFT: `qa/cp07-crud-load.k6.js`, con el ejecutor `qa/CP-07_carga.ps1`. Se validó con `k6 inspect` (compila; el perfil de carga suma 198 lectores y 2 escritores, 200 en total). **No se ejecutó carga.**
- Cambios respecto de la EP3:
  - Rutas sin `/api`.
  - Login con `nombre_usuario`.
  - Health en `GET /`.
  - Alta en `POST /examenes`.
  - Baja **solo por admin**, con respuesta 200 (antes 204 con baja lógica).
  - Paciente ficticio `99999999-9`, que se crea si no existe.
  - Meseta de 5 min en vez de 15.
  - Verificación de restos al final (`teardown`).
- k6 v2.4.0. No existe `.env` en el equipo de Carlos: hay que crearlo desde `.env.example` antes de levantar.

**Problemas / decisiones:**
- La baja de exámenes es física (`DELETE FROM`) y no lógica; eso es materia de FUN-05/P10 (Carla). CP-07 solo mide tiempos.
- Limitación a declarar: k6 se ejecuta en el mismo equipo que los contenedores, así que comparten CPU.

---

## 2026-12-01 — Borradores: introducción y plan de mantenimiento (Carlos)
**Tareas:** T10 (adelanto) y apartado 1 (sin dueño)

**Hecho:**
- `docs/informe/01_introduccion.md`: empresa y sistema, objetivos (ERS v2.0), tabla de módulos y riesgos, arquitectura especificada y entregada (diagrama Mermaid) y tabla de diferencias a verificar (SEG-18, 19 y 12).
- `docs/informe/07_mejora_mantenimiento.md`:
  - 7.1 Mejora: INC-01 a 04.
  - 7.2 Plan de mantenimiento: tipos de mantenimiento con ejemplos, actividades con criterio de bloqueo, plazos según severidad, análisis de continuidad y evaluación de limitaciones.
  - 7.3 Diagrama de 11 controles con criterios de bloqueo (Mermaid) y su estado en esta iteración.
- Base: EP3 (§3.5 y cap. 7) y ERS v2.0.

**Problemas / decisiones:**
- Solo se citan incidentes registrados. Lo que depende de pruebas pendientes queda marcado `[COMPLETAR: …]`.
- Los diagramas están en Mermaid; para Word hay que exportarlos como imagen.
- Verificar en BCN las afirmaciones legales del §7.2.5 (Ley 21.719: notificación a la Agencia; Ley 21.663: reporte al CSIRT Nacional).

---

## 2026-12-01 — Preparación de T7 (autorización/API) y T9 (ZAP) (Carlos, para Carla)
**Tareas:** T7, T9 (preparación; **nada ejecutado**)

**Hecho:**
- `qa/api-autorizacion.test.mjs`: une los dos scripts de la EP3, adaptados a la API nueva. Cubre SEG-01 a 11, SEG-16, SEG-21 y CP-01, con un subtest por caso: una falla no detiene los demás.
  - Estados: Aprobado, Fallido, Parcial o Bloqueado.
  - Guarda su evidencia en `evidencias/AAAAMMDD_T7_api_autorizacion.json`, sin tokens ni datos clínicos.
  - Credenciales en `qa/.env`, ignorado por git. Hay un `qa/.env.example` como plantilla.
  - Validado: compila y, si faltan credenciales, aborta sin enviar solicitudes.
- `qa/T7_T9_comandos.md`: pasos de T7, SEG-12 y SEG-17 con curl, y ZAP pasivo (SEG-13) y activo autenticado (SEG-14) en PowerShell. ZAP llega a la aplicación por `host.docker.internal`, sin conectarse a la red de la aplicación. Incluye respaldo previo de la BD y revisión de tokens antes de versionar.
- La imagen de ZAP ya está en el equipo de Carlos, con el mismo digest verificado en la EP3.

**Problemas / decisiones:**
- La especificación OpenAPI no declara una ruta de logout. SEG-06 prueba `POST /autenticacion/logout` y el resultado real decide.
- SEG-10 y SEG-11 necesitan que FUN-05 y FUN-06 creen un examen con PDF para el paciente A.

**Próximo paso (Jue 3-12):** antes de CP-07 y CP-12, detener los contenedores de otros proyectos y levantar Cuidarte+ con `docker compose up -d`. Luego adaptar el script k6 de la EP3 (CP-07) a las rutas sin `/api`.

---

## 2026-12-01 — Plan, diseño y primera ronda de ejecución (Carla)
**Tareas:** T1, T2, T3, T4, T5, T7

**Hecho:**
- Ambiente levantado según la guía oficial (WSL, `docker compose up -d`): frontend en 3334, API en 4445 y BD en 15443.
- Borradores de los apartados 2 (clasificación de requerimientos), 3 (plan ajustado respecto de la EP3) y 4 (40 casos, con matriz de trazabilidad requerimiento → casos). FUN-08 y SEG-25 se agregaron al revisar la trazabilidad.
- Preparación de datos: paciente B (`qa_paciente_b`, id 21), paciente C (id 22), examen id 2 del paciente A con 2 PDF ficticios (documentos 2 y 3). Archivos de prueba en `qa/datos/`.
- Ejecutados por navegador, DevTools, Swagger y psql: SEG-19, FUN-02, FUN-03, FUN-05, FUN-06 y FUN-08.
- Ejecutado el script de Carlos `qa/api-autorizacion.test.mjs` (Node v24 de Windows, desde cmd): 14 casos en 1,5 s.
- Registros separados por persona (`evidencias/*_carla.csv` / `*_carlos.csv`, IDs con iniciales) y script `qa/consolidar_registros.py` para unificarlos al armar el informe.

**Resultados / evidencias:**
- 20 ejecuciones: 10 aprobadas y 10 fallidas (EJ-001, 002, 006, 007 y EJ-CP-008 a 023). Detalle en `evidencias/registro_ejecuciones_carla.csv`.
- 16 incidentes (INC-01, INC-05 a 10, INC-CP-11 a 19). Los altos: INC-01 (puertos expuestos), INC-10 (borrado físico de exámenes), INC-CP-16 (sin cierre de sesión) e INC-CP-17 (sin política de contraseñas).
- Lo que funciona bien: el control de acceso entre pacientes (SEG-07, 10 y 11 sin exposición de datos), login, inyección SQL y tokens falsos rechazados, y CP-01 con p95 de 18 ms.
- Regresiones de la EP3: la pérdida de la nota clínica al editar **está corregida** (FUN-05); siguen la validación de formatos de archivo (INC-CP-11), el largo de contraseña (INC-CP-17) y los errores 500 ante entradas malformadas (INC-CP-15).

**Problemas / decisiones:**
- Choque de IDs con los registros de Carlos al trabajar en paralelo: se renumeraron los de Carla y se separaron los registros por persona.
- La limpieza de SEG-16 no pudo borrar los usuarios 5 y 6 (DELETE /usuarios → 500, INC-CP-18). Quedan en la BD y se reutilizan en FUN-04.
- No se guardan capturas que muestren tokens (bloque Curl de Swagger) ni carpetas personales.

**Próximo paso (Mié 2-12):** `docker compose up -d` y bloque rápido: SEG-15 y SEG-12 (críticos), SEG-17, 18, 20, 23 y 24 y CP-11. Después FUN-01, 04 y 07, CP-10 y ZAP (SEG-13 y 14). Avance del equipo: 21 de 39 casos (54 %).

---

## 2026-12-02 — Segunda ronda de ejecución (Carla)
**Tareas:** T2

**Hecho:**
- Bloque de seguridad con curl, psql y Docker CLI: SEG-15, 12, 17, 18, 20, 23 y 24. Rendimiento: CP-11.
- FUN-01 automatizado con **Playwright** (`qa/navegador.test.mjs`, adaptado de `browser.smoke.mjs` de la EP3). Recorre la interfaz como paciente, médico y admin, entra por URL a las pantallas no permitidas y revisa los mensajes de error del login. Usa el Chrome del equipo en modo headless y se ejecuta desde cmd con `node --env-file=qa/.env --test qa/navegador.test.mjs`. Hicieron falta 3 corridas de ajuste del script por falsos positivos de los selectores.
- `@playwright/test` quedó instalado en `qa/` (`qa/package.json` y `qa/package-lock.json`; `qa/node_modules` está ignorado). Se agregó Playwright a la tabla 3.7 del plan y al listado 4.4.
- Se corrigió el paso 2 de la ficha de SEG-15: citaba `POST /usuarios`, que no existe; el registro es `POST /autenticacion/registro`.
- Se actualizó el estado de las hipótesis P1 a P14 en `docs/CONTEXTO_IA.md`.

**Resultados / evidencias:**
- 9 ejecuciones: EJ-CP-024 a 032, con 4 aprobadas (SEG-12, SEG-23, SEG-24 y CP-11) y 5 fallidas (SEG-15, 17, 18 y 20, y FUN-01).
- 7 incidentes nuevos, INC-CP-20 a 26:
  - **INC-CP-20 (Crítico):** contraseñas en texto plano.
  - **Altos:** INC-CP-21 (sin límite de intentos de login), INC-CP-22 (sin TLS; regresión de la INC-02 de la EP3) e INC-CP-24 (datos de salud y PDF sin cifrar en la BD; regresión de la INC-04 de la EP3).
  - **Medio:** INC-CP-23 (sin cabeceras de seguridad y CORS `*`).
  - **Bajos:** INC-CP-25 (el paciente ve `/pacientes` al entrar por URL; la API sí bloquea) e INC-CP-26 (el enlace de inicio se anuncia como "Ir a undefined").
- Aprobados con observaciones:
  - SEG-12: la ruta `/files/documentos` sigue montada sin autenticación, aunque está vacía.
  - SEG-24: no hay respaldo automático y el respaldo queda sin cifrar.
  - CP-11: la subida y la descarga de 9,5 MB toman 0,2 s, pero en un ambiente local.
- Los respaldos de SEG-24 y el PDF de 9,5 MB de CP-11 no se guardaron en el repositorio. El documento 4 quedó agregado al examen 2.
- Avance del equipo: **30 de 39 casos (77 %)**, 14 aprobados y 16 fallidos, con 26 incidentes.

**Problemas / decisiones:**
- SEG-17: el primer intento se corrió contra un usuario que aún no existía. Se usó la cuenta `qa_seg17b` (id 8); `qa_seg17` (id 7) quedó sin usar.
- Los usuarios 5 y 6 de SEG-16 ya no están en la BD, y las cuentas nuevas recibieron los id 7 y 8. El `DELETE /usuarios` probablemente sí borró aunque respondió 500. Quedó anotado en INC-CP-18 y se confirma en FUN-04.
- SEG-19 (01-12) solo cubrió los puertos (P3). Faltan P4 (`JWT_SECRET` por defecto) y P8 (contraseña por defecto de la BD).
- npm se instaló por error en la raíz porque `qa/` no tenía `package.json`. Se corrigió y la raíz quedó como estaba.

**Para Carlos:**
- SEG-15 confirma la sospecha de Semgrep de tu **INC-04** (comparación con `!==` en `auth.js:21`). Recomendación: mantener INC-04 como incidente propio (Medio, ataque de tiempo) y completar su columna "Seguimiento" en `evidencias/incidentes_carlos.csv` con "Confirmado con SEG-15 (EJ-CP-024, INC-CP-20)". En el informe sirve como ejemplo de triangulación: el SAST lo detecta en el código y la prueba sobre la BD lo confirma.
- En `07_mejora_mantenimiento.md` ya se pueden llenar los `[COMPLETAR]` de INC-04 (severidad tras SEG-15), de SEG-18 (fila 4 · Configuración: Fallido, INC-CP-22 y 23) y de T7 (fila 6 · Autorización), con los incidentes INC-CP-11 a 26.
- Siguen sin registro CP-07 (k6), CP-12 (Lighthouse) y CP-09 (navegadores). Son los únicos casos pendientes de tu parte.

**Próximo paso (Jue 3-12):** `docker compose up -d`; FUN-04 (admin, confirma INC-CP-18), FUN-07 (auditoría), CP-10 (Swagger), completar SEG-19 (P4 y P8) y ZAP (SEG-13 y 14). SEG-25 el sábado.

---

## 2026-12-03 — Tercera ronda: cierre de los casos de Carla
**Tareas:** T2, T9

**Hecho:**
- FUN-04 (usuarios, admin), FUN-07 (auditoría), CP-10 (contrato OpenAPI), SEG-15 paso 2 (alta por `POST /usuarios`), complemento de SEG-19 (secretos por defecto, P4 y P8), SEG-13 (ZAP pasivo) y SEG-14 (ZAP activo autenticado, 2 corridas).
- **SEG-25:** lista de verificación normativa de 14 exigencias (leyes 19.628, 21.719, 20.584 y 21.663), contrastada solo con casos e incidentes registrados. Carla la revisó y aprobó. Archivo: `evidencias/20261203_SEG-25_lista_verificacion_normativa.md`.
- ZAP desde WSL: la imagen de la EP3 estaba en el equipo **sin etiqueta**, y se usa por su digest (`sha256:9624669d…`). Con Docker Engine en WSL hace falta `--add-host=host.docker.internal:host-gateway`.
- Antes del escaneo activo se hizo un respaldo de la BD fuera del repositorio. Después se restauró para borrar los 542 exámenes basura que creó ZAP, con verificación en `evidencias/20261203_SEG-14_restauracion_bd.txt`.

**Resultados / evidencias:**
- 9 ejecuciones: EJ-CP-033 a 041, todas fallidas.
- 5 incidentes nuevos, INC-CP-27 a 31:
  - **INC-CP-27 (Alto):** la auditoría no registra la eliminación de usuarios, las descargas ni los intentos fallidos.
  - **INC-CP-28 (Medio):** al borrar un usuario, sus registros de auditoría quedan sin autor.
  - **INC-CP-29 (Bajo):** el contrato OpenAPI está incompleto y tiene esquemas de otro sistema.
  - **INC-CP-30 (Medio):** secretos y contraseña por defecto en `docker-compose.yml` y en el README.
  - **INC-CP-31 (Alto):** una subida multipart incompleta tumba el backend (5 caídas durante el escaneo activo).
- Confirmaciones:
  - FUN-04 confirma INC-CP-18: el `DELETE /usuarios` **sí borra** pero responde 500.
  - SEG-15 paso 2: el alta por el administrador también guarda la contraseña en texto plano (INC-CP-20) y acepta 9 caracteres (INC-CP-17).
  - ZAP pasivo confirma INC-CP-23 con otra herramienta.
- ZAP frente a la EP3:
  - **Pasivo:** 0 altas, 5 medias y 10 bajas; la EP3 tuvo 0, 2 y 2. La CSP de la EP3 (débil) ya no existe.
  - **Activo:** 0 altas, 1 media y 4 bajas, con 116 reglas aprobadas, sin SQLi, XSS ni inyección de comandos. En la EP3 fueron 0, 1 y 2, sin caídas.
- SEG-25: 2 exigencias cumplen, 4 parcialmente y 8 no cumplen.
- **Avance del equipo: 36 de 39 casos (92 %)**, 14 aprobados y 22 fallidos, con 31 incidentes (1 crítico, 10 altos, 15 medios y 5 bajos). **Todos los casos de Carla están ejecutados.**

**Problemas / decisiones:**
- El 02-12 la IA "corrigió" la ficha de SEG-15 diciendo que `POST /usuarios` no existía, porque buscó en un archivo equivocado. CP-10 mostró que sí existe: se revirtió la ficha y se ejecutó el paso 2 pendiente (EJ-CP-036).
- SEG-14 se repitió sin `POST /documentos` para no tumbar el backend y lograr cobertura completa. La caída quedó documentada en la primera corrida.
- Datos de prueba al cierre: `qa_seg17` (id 7) se eliminó en FUN-04 y `qa_seg15` (id 9) se creó en SEG-15. La BD está en el estado previo a ZAP: 1 examen, 3 documentos, 6 usuarios y 24 pacientes.

**Para Carlos:**
- **Tus casos son los únicos pendientes:** CP-07 (k6), CP-12 (Lighthouse) y CP-09 (navegadores). El informe se arma el sábado.
- **SEG-25:** si quieres agregar algo a la lista normativa, hazlo en `evidencias/20261203_SEG-25_lista_verificacion_normativa.md`. En particular:
  - La fila informativa de la **Ley 20.422** (accesibilidad) espera tu CP-12 (Lighthouse).
  - Si tus casos generan incidentes que afecten alguna fila, agrégalos en la columna Evidencia y avísale a Carla para revisar el resultado de esa fila.
- **INC-04:** sigue pendiente completar su "Seguimiento" con "Confirmado con SEG-15 (EJ-CP-024 y 036, INC-CP-20)", como se pidió en la entrada del 02-12.
- **Apartado 7** (`07_mejora_mantenimiento.md`): ya están todos los resultados para llenar los `[COMPLETAR]`, incluidas la fila 9 · DAST (SEG-13 y 14) y la tabla de comparación con la EP3 de `qa/T7_T9_comandos.md` §5.
- **ZAP desde Docker en WSL:** los comandos de `qa/T7_T9_comandos.md` §4 asumen Docker Desktop. En WSL hay que agregar `--add-host=host.docker.internal:host-gateway`.
- **Corrección normativa (verificada por Carla en BCN LeyChile):** la **Ley 21.855**, promulgada el 19-11-2026, trasladó la entrada en vigencia de la Ley 21.719 al **15-10-2027** (artículo único, numeral 2). Hoy rige la Ley 19.628. Ya se corrigieron los apartados 1, 2 y 3 y SEG-25. **Actualización 03-12:** a pedido de Carla, la IA ya corrigió `07_mejora_mantenimiento.md` (§7.2.1, que ahora vincula la ley con las brechas de SEG-25 y el mantenimiento adaptativo, y la línea 67) y `bitacora/PROGRAMA.md` línea 80; revisa que estés de acuerdo con la redacción. Enfoque acordado: frente a la 21.719, los incumplimientos son **brechas que deben cerrarse antes del 15-10-2027**.
- **Redacción para CreaLab (acordado por Carla el 03-12):** el informe se dirige a CreaLab, no al curso. En los apartados 1 a 4 se reemplazó "EP3" por **"ciclo de pruebas anterior"** ("ciclo anterior" en tablas), "EFT" por **"versión 2.0"** y "examen" (de la evaluación) por "presentación de resultados a CreaLab"; además, "plazo" se cambió por **"período de pruebas acordado"** y el plazo dejó de figurar como riesgo. En `07_mejora_mantenimiento.md` la IA ya aplicó este vocabulario a pedido de Carla (§7.2.5, §7.3 y la tabla de controles); úsalo también en lo que completes. Los CSV de evidencias no se tocan; al pasar sus textos al informe se usa la misma redacción.
- **Revisión de los apartados 1, 2, 3, 4 y 7 (pendiente tuya):** Carla aprobó el 03-12 los apartados 1 (introducción), 2 (clasificación) y 3 (plan), y la lista SEG-25. Después revisó y aprobó también el apartado 4 (diseño de casos) y lo redactado del apartado 7. **Solo falta tu revisión de los documentos existentes: apartados 1, 2, 3, 4 y 7** antes de armar el Word el sábado; el encabezado de cada archivo dice "Pendiente: revisión de Carlos". Cambios del 03-12 que conviene mirar: 1.4 "Propósito del informe" nuevo, 1.3 con los resultados de las pruebas, 2.6 reducida a 7 inconsistencias del ERS, el cronograma y los riesgos de 3.9 y 3.10, y en el 7 la §7.2.1 y la línea 67 (Ley 21.719) y §7.3 (vocabulario). Si estás de acuerdo, cambia el encabezado a "Aprobado por Carla y Carlos" y actualiza T3, T4, T5, T10 y T13 del tablero; si no, anota tus observaciones aquí.

**Próximo paso (Vie 4-12 / Sáb 5-12):** Carlos ejecuta CP-07, CP-12 y CP-09. El sábado se consolidan los registros con `python3 qa/consolidar_registros.py` y se arma el informe en Word.

---

## 2026-12-03 — CP-07: carga con 200 usuarios (Carlos)
**Tareas:** T8a

**Hecho:**
- Ambiente en el equipo de Carlos: `.env` creado con secretos aleatorios; los 33 contenedores de otros proyectos se detuvieron (lista en `%USERPROFILE%\contenedores_detenidos_20261203_1918.txt`) y quedaron solo los 3 de Cuidarte+.
- Prueba de humo (5 usuarios, 30 s): 0 % de errores, p95 de 31,7 ms y 482 de 482 verificaciones.
- Carga (200 usuarios: rampa de 1 min, meseta de 5 min y bajada de 30 s) con k6 v2.4.0.

**Resultados / evidencias:**
- **EJ-CG-006, CP-07 Fallido → INC-CG-06 (Medio).** 90.148 solicitudes, 0 % de errores y 100 % de verificaciones: el sistema es estable, pero el p95 global es de 1.030 ms.
  - No cumplen el umbral de 300 ms: listado de pacientes (1.143 ms), exámenes del paciente (1.064 ms), alta de examen (1.346 ms) y consulta (425 ms).
  - Cumplen: health (265 ms), actualización (228 ms) y baja (41 ms).
  - Limpieza: 0 exámenes de prueba remanentes.
- **EJ-CG-007 → INC-CG-05 (Bajo).** La versión no se puede levantar desde un clon limpio en Windows:
  1. El Dockerfile copia `BACKEND/uploads/`, que git ignora, y el build falla.
  2. `init-db.sh` queda con saltos CRLF, PostgreSQL no lo ejecuta y la BD se crea vacía (login con error 500).
  - Se resolvió localmente sin tocar el código versionado.
- Evidencias: `evidencias/20261203_CP-07_*`. Los tokens JWT que k6 guarda en `setup_data` se taparon, y `qa/CP-07_carga.ps1` ahora lo hace solo.
- INC-04 se vinculó con INC-CP-20 en su columna "Seguimiento". En INC-02 se corrigió la referencia a la Ley 21.719.

**Problemas / decisiones:**
- Se corrigió `qa/cp07-crud-load.k6.js`: PostgreSQL entrega los identificadores `bigint` como texto. Era un error del script, no de la aplicación.
- **No commitear `BACKEND/sql/init-db.sh`:** aparece modificado solo por la conversión local a LF.
- Las contraseñas semilla son iguales al nombre de usuario (observado al revisar las evidencias; cruza con P14 y SEG-15/16 de Carla).
- Limitación: k6 y los contenedores compartieron el mismo equipo.

**Próximo paso:** CP-12 (Lighthouse) con Cuidarte+ todavía levantado; después CP-09 y volver a encender los otros contenedores.

**Actualización 03-12 (Carlos), preparación de CP-12 y CP-09:**
- Con autorización de Carlos se instaló **Firefox 161.0.1** (winget, hash verificado) para CP-09. Edge 158 ya estaba instalado, y el ERS también lo exige.
- Con autorización de Carlos se descargó **Lighthouse 13.7.0** (`npx`, a la caché de npm; no queda en el proyecto).
- Script listo: `qa/CP-12_lighthouse.ps1`, con 10 mediciones (`/login`; paciente en `/home` y `/mis-resultados`; médico en `/pacientes` y `/examenes`; móvil y escritorio). Lo ejecuta Carlos, porque pide iniciar sesión en un Chrome con perfil temporal.
- Se hizo una medición de prueba de `/login` fuera de la evidencia, solo para verificar que la herramienta funciona. No se registra como resultado.

---

## 2026-12-03 — CP-12: Lighthouse en móvil y escritorio (Carlos)
**Tareas:** T8b

**Hecho:**
- Se hicieron 10 mediciones con Lighthouse 13.7.0 y Chrome 158: `/login`; `/home` y `/mis-resultados` como paciente; `/pacientes` y `/examenes` como médico; cada una en móvil y en escritorio.
- Se agregó el modo `-Automatico`: `qa/cp12-sesion.mjs` inicia sesión por la API con `qa/.env` y deja el token en el `localStorage` del Chrome de prueba (igual que la interfaz). Antes de cada medición vacía la caché HTTP.
- **Primera corrida descartada para rendimiento:** `--disable-storage-reset` (necesario para mantener la sesión) también impedía vaciar la caché, y los recursos se sirvieron desde ella (LCP de `/login` en móvil: 0,10 s, irreal). Se apartó en `descartada_cache_caliente/` con su `MOTIVO.txt` y se repitió todo en frío.

**Resultados / evidencias:** **EJ-CG-008, CP-12 Fallido.**
- **Rendimiento en móvil (NFR-PERF-2, LCP < 2 s):** `/login` 1,40 s y `/pacientes` 1,38 s cumplen. **No cumplen** `/home` del paciente (5,32 s), `/mis-resultados` (5,33 s) y `/examenes` (5,54 s) → **INC-CG-07 (Medio)**. Todas las páginas cargan el mismo paquete de 499 KB de JavaScript.
- **Accesibilidad:** puntajes entre 93 y 100, pero **contraste insuficiente en 9 de 10 mediciones**. Blanco sobre `#3293ba` da 3,48:1 y blanco sobre `#c5652c` (botón Entrar) da 3,98:1; WCAG exige 4,5:1. Además hay 2 controles táctiles pequeños en `/examenes` en móvil → **INC-CG-08 (Medio)**, por Ley 20.422 y WCAG 2.2.
- `meta-viewport` está correcta en todas las páginas. En escritorio, el LCP va de 0,39 a 1,35 s.
- Evidencias en `evidencias/20261203_CP-12_lighthouse/`: 10 reportes HTML y JSON, `resumen.csv` y `contexto.txt`. Sin tokens.

**Problemas / decisiones:**
- Lighthouse 13 ya no trae las auditorías `font-size` ni `viewport`. El mínimo de 12 px del ERS no lo verifica la herramienta; se declara como limitación. El script ahora usa `meta-viewport`.
- La medición de `/pacientes` en móvil falló una vez con `NO_FCP` (error de la herramienta). Se repitió y quedó anotado en `contexto.txt`.

**Próximo paso:** CP-09 (Chrome, Edge y Firefox); después, volver a encender los contenedores de otros proyectos, completar el apartado 7 y redactar el 8.

---

## 2026-12-03 — CP-09: compatibilidad en Chrome, Edge y Firefox (Carlos)
**Tareas:** T8c

**Hecho:**
- `qa/cp09-compatibilidad.mjs`, sin dependencias, controla Chrome y Edge por CDP y Firefox por WebDriver BiDi, que viene integrado en Firefox.
- Inicia sesión por el formulario real como paciente y como médico, y recorre 5 páginas en 3 tamaños de pantalla en cada navegador, con captura de cada una.
- **Corrida 1 apartada:** la parte de Firefox no se evaluó por un error del script (`script.evaluate` de BiDi no admite `await` en el nivel superior). Ya está corregido.
- **Corrida 2 apartada:** los tres navegadores aprobaron, pero con listas vacías, porque la BD de Carlos es nueva y no tenía exámenes.
- Se creó un examen ficticio, QA-CP09 (id 67), para el paciente A, y se repitió la corrida.

**Resultados / evidencias:** **EJ-CG-009, CP-09 Aprobado.** 45 de 45 combinaciones correctas.
- Login por la interfaz OK en los 3 navegadores y los 2 roles.
- Ninguna página con desborde horizontal, sin contenido o con errores de JavaScript.
- Evidencias en `evidencias/20261203_CP-09_compatibilidad/`: 45 capturas, `resultados.json` y `resumen.csv`.

**Problemas / decisiones:**
- En la corrida 1, Edge registró **una vez** una excepción JS en `/mis-resultados` en móvil (`reading 'isInitialized'`). No se repitió en las dos corridas siguientes, así que se informa como observación y no como incidente.
- Limitaciones: Safari no se probó (requiere macOS), y el diseño responsivo se evaluó por el ancho de la ventana.

**Próximo paso:** decidir si se vuelven a encender los contenedores de otros proyectos. Después, completar los `[COMPLETAR]` del apartado 7 con todos los incidentes y redactar el apartado 8. **Con esto quedan ejecutados todos los casos de Carlos.**

---

## 2026-12-03 — Apartado 7 completo (Carlos)
**Tareas:** T10

**Hecho:**
- §7.1 reescrita con los **35 incidentes** (1 crítico, 10 altos, 18 medios y 6 bajos):
  - Hoja de ruta en 4 frentes: credenciales y sesión; protección de datos y configuración; integridad y trazabilidad clínica; funcionalidad, rendimiento, accesibilidad y mantenibilidad.
  - Tablas por severidad con remediación, prueba de regresión y fundamento.
- Se llenaron todas las marcas `[COMPLETAR]`:
  - §7.2.5: T7 ejecutó 14 casos y 92 solicitudes en 1,4 s, frente a unos 76 min a mano; también se citan CP-07, CP-09 y CP-12.
  - §7.3: resultado de cada control en esta iteración.
- Se agregaron al plan el build desde clon limpio, la compatibilidad y el criterio "0 reinicios" en el DAST. Se actualizaron los ejemplos de mantenimiento y las limitaciones (Safari, `font-size` de Lighthouse 13).
- **Efecto cruzado documentado:** CP-01 hoy da 18 ms porque no hay hash; al aplicar bcrypt (INC-CP-20) hay que volver a medirlo.
- Se mantuvo el vocabulario acordado con Carla ("ciclo de pruebas anterior", "versión 2.0").

**Problemas / decisiones:**
- Los identificadores son de trabajo. Al consolidar, `qa/consolidar_registros.py` los renumera y hay que reemplazarlos en el apartado 7 usando la columna "ID de trabajo".
- **Lo agregado debe volver a pasar por la revisión de Carla.**

**Próximo paso:** redactar el apartado 8 (conclusiones).

---

## 2026-12-03 — Apartado 8: conclusiones (Carlos)
**Tareas:** T10

**Hecho:**
- Borrador de `docs/informe/08_conclusiones.md`:
  - 8.1 Grado de cumplimiento: 39 de 40 casos ejecutados, 15 aprobados y 24 fallidos; 35 incidentes; una tabla por característica ISO/IEC 25010; SEG-25 (2 cumplen, 4 parciales y 8 no cumplen); recomendación de no pasar a producción.
  - 8.2 Calidad (IE3): funcionar no es lo mismo que cumplir. Ejemplos: CP-07, CP-12 y CP-09, e INC-CG-05.
  - 8.3 Seguridad: lo que resiste (aislamiento entre pacientes, inyección SQL, tokens falsificados, ZAP sin altas) y **lo que se perdió respecto de la versión anterior** (bcrypt, HTTPS y cifrado de la nota clínica). El login de 18 ms no es una mejora: es la ausencia del hash.
  - 8.4 El cumplimiento normativo dentro del proceso (IE1): tabla por etapa (requerimientos, diseño, ejecución y mantenimiento) con ejemplos; leyes 19.628, 21.719, 20.584 y 21.663.
  - 8.5 Valor de la automatización, juicio humano y limitaciones.

**Problemas / decisiones:**
- Pendiente la revisión de Carla.
- Sugerencia para Carla: en SEG-25, la fila de la Ley 20.422 dice que CP-12 está pendiente. Ya se ejecutó (INC-CG-08, contraste insuficiente) y puede incorporarse.

**Próximo paso:** revisión de los apartados 1 a 4, 7 y 8 por ambos; consolidar los registros y armar el informe en Word (sábado 5-12).

---

## 2026-12-03 — Borradores de los apartados 5, 6 y 9 (Carlos)
**Tareas:** T11 (preparación)

**Hecho:**
- `docs/informe/05_ejecucion.md`: ambiente y condiciones; cronograma ejecutado (39 de 40 casos, un día antes de lo previsto); herramientas y versiones; scripts automatizados con su volumen y tiempo; registro de las 45 ejecuciones; desviaciones y repeticiones (clon limpio, caché caliente en CP-12, corridas de CP-09, caídas en SEG-14).
- `docs/informe/06_resultados.md`:
  - Resumen y resultados por tipo: SEG 11/14, FUN 1/7, CP 3/3 y 1 sin ejecutar.
  - Resultados por área.
  - **Análisis de hallazgos en 5 causas comunes.**
  - **Comparación con el ciclo anterior:** 2 corregidos, 5 empeoraron, 1 aprobado por la razón equivocada (CP-01) y 2 no evaluados.
  - 10 figuras sugeridas con su ruta.
- `docs/informe/09_anexos.md`: A referencias (incluida la Ley 21.855); B índice de evidencias por caso (rutas verificadas); C scripts; D fragmentos de código que respaldan hallazgos ya detectados por las herramientas; E ambiente y versiones; F declaración de uso de IA (**a decidir entre los dos**).

**Problemas / decisiones:**
- Se corrigieron dos errores propios al revisar: los días del cronograma (el 01-12-2026 es martes) y un conteo del análisis (5 altos, no 6).
- Los identificadores siguen siendo de trabajo; al consolidar hay que reemplazarlos en los apartados 5, 6, 7 y 8.

**Próximo paso:** revisión de los apartados 1 a 9 por ambos; consolidar los registros; generar los gráficos de §6.1; armar el Word (sábado 5-12).

---

## 2026-12-04 — Complementos: regresiones pendientes, P14 y tamaño de fuente (Carlos)
**Tareas:** T8d; actualización de los apartados 5 a 9 y del programa

**Hecho:**
- **EJ-CG-010, regresión "autorregistro sin correo de confirmación" → INC-CG-09 (Medio).** El registro da 201 y el login 200 de inmediato. No hay estado de verificación ni servicio de correo. **Persiste.**
- **EJ-CG-011, regresión "privilegios de BD compartidos" → INC-CG-10 (Alto).** La API se conecta como `postgres`, superusuario y dueño de las 8 tablas, y es el único rol con login. **Empeoró** respecto del ciclo anterior.
- **EJ-CG-012, hipótesis P14 → INC-CG-11 (Alto).** `admin`, `medico` y `paciente` entran con la contraseña igual al nombre de usuario. **Sería Crítico si el dump se usa en producción; decidir con Carla.**
- **EJ-CG-013, tamaño de fuente (complemento de CP-12) → INC-CG-12 (Medio).** Solo `/login` cumple los 12 px. El menú y los botones miden 11,4 px, la etiqueta de rol 11 px y los contadores 10,5 px, igual en Chrome, Edge y Firefox. Se agregó la medición a `qa/cp09-compatibilidad.mjs`, con la variable `CP09_SALIDA` para no sobrescribir la evidencia de CP-09.
- Se registraron como **complementos** de FUN-02, SEG-19 y CP-12: no cambian el estado de los casos diseñados (siguen 15 aprobados y 24 fallidos).
- **Total actualizado:** 49 ejecuciones y **39 incidentes** (1 crítico, 12 altos, 20 medios y 6 bajos). Se actualizaron los apartados 5, 6 (incluida la comparación con el ciclo anterior: 2 corregidos, 6 empeoraron, 2 persisten y 1 aprobado por la razón equivocada), 7, 8 y 9, `PROGRAMA.md` y el tablero.

**Problemas / decisiones:**
- Los errores de JavaScript de esta corrida no son defectos de la app: una consulta interrumpida por la propia prueba en Edge, y la fuente Rubik que no se pudo descargar de `fonts.gstatic.com` en Firefox. Lo segundo se anota como observación: la app depende de un servicio externo para su tipografía.
- Error propio corregido: al insertar las filas nuevas en el apartado 7, dos quedaron pegadas a la fila siguiente; se separaron y se verificó la cuenta de filas.

**Próximo paso:** revisión cruzada de los apartados 1 a 9; Carla debe actualizar la fila de la Ley 20.422 en SEG-25 con CP-12 e INC-CG-12; consolidar los registros y armar el Word.

---

## 2026-12-06 — Revisión de los apartados 5 a 9 y de SEG-25 (Carla)
**Tareas:** T10, T11

**Hecho:**
- **SEG-25 actualizada (05-12) y aprobada por Carla:** fila de la Ley 20.422 con CP-12 (INC-CG-08), tamaño de fuente (INC-CG-12) y FUN-01 (INC-CP-26), con resultado orientativo "no se cumple"; se sumaron INC-CG-11 a la exigencia 1, INC-CG-09 a la 5 e INC-CG-10 a la 12. **Ninguna exigencia cambió de resultado** (2 cumplen, 4 parciales, 8 no cumplen).
- **Apartados 5, 6, 7, 8 y 9 aprobados por Carla el 06-12.** Con esto Carla aprobó los 9 apartados y SEG-25.
- **§6.5 y anexo G:** la tabla de §6.5 lista las 11 figuras con su caso, incidente y ubicación; las imágenes van en el **anexo G** (G.1 a G.11), para no alargar el cuerpo. La tabla de contraseñas de SEG-15 (sin valores) es la figura G.1.
- **Anexo F (uso de IA):** Carla propone **incluirlo en versión corta** (para qué se usó, que las pruebas las ejecutó el equipo con evidencia de herramienta, y que ambos aprobaron cada apartado). Ya está redactado así en `09_anexos.md`.

**Para Carlos:**
- **Confirma el anexo F.** Si no estás de acuerdo con incluirlo, anótalo aquí; en ese caso el anexo G pasa a ser F y hay que actualizar las referencias de §6.5.
- **Tu revisión sigue pendiente en los apartados 1 a 8** (los encabezados dicen "Pendiente: revisión de Carlos"). Los cambios de Carla en tus apartados son §6.5 (figuras al anexo G) y el anexo F.
- **Gráficos de §6.1 e imágenes de los diagramas** de los apartados 1 y 7: siguen asignados a ti.
- **Severidad de INC-CG-11:** sigue en Alto, pendiente de decidir entre los dos.

**Al armar el Word (checklist):** quitar los encabezados "Borrador de trabajo (IA)…", las notas en cursiva "Al armar el Word…", las marcas `[FIGURA SUGERIDA]` y las rutas internas que no aporten; reemplazar los "6.x" por la numeración definitiva; consolidar los registros con `python3 qa/consolidar_registros.py` y reemplazar los ID de trabajo (INC-CP-…, INC-CG-…) por los definitivos en los apartados 5 a 8 y en SEG-25.

**Próximo paso:** consolidar y armar el Word; presentación del lunes 7-12.

---

## 2026-12-11 — Sincronización con GitHub, verificación de los anexos y aprobación de Carlos (Carlos)
**Tareas:** T3, T4, T5, T10, T11, T13 (revisión y aprobación)

> **Cambio de fecha:** la presentación del examen se movió del lunes 7-12 al **lunes 14-12-2026**. Se actualizaron `PROGRAMA.md`, `docs/CONTEXTO_IA.md` y el cronograma del plan (§3.9 del apartado 3). En la entrada de Carla del 06-12 se mantiene la fecha original, porque era la vigente en ese momento.

**Hecho:**
- Se integró el commit de Carla del 06-12 (`db4d708`) sin conflictos, con lo que quedaron al día la entrada de Carla, la aprobación de los apartados 5 a 9, la SEG-25 actualizada, el anexo F corto y el anexo G.
- **Se verificó el apartado 9 contra los registros y las evidencias:**
  - **Rutas (anexos B, C, D y G):** todas las rutas citadas existen, incluidos los 12 scripts y archivos de `qa/`. Las únicas que faltan son `registro_consolidado.csv` e `incidentes_consolidado.csv`, que son esperables porque se generan al consolidar.
  - **Cobertura del anexo B:** cada una de las 49 ejecuciones de los registros tiene su evidencia en el anexo, incluidos los 4 complementos del 04-12. Los conteos coinciden: 30 capturas de FUN-01, 45 de CP-09, y 10 HTML y 10 JSON de CP-12.
  - **Anexo D:** los fragmentos y sus números de línea coinciden con el código (`auth.js` 20 a 23, `docker-compose.yml` 7 y 35, `app.js` 21 y 43).
  - **Anexo E:** las versiones coinciden con las evidencias: Node 24.19.0 en T7 y FUN-01, Node 26.13.1 y npm 11.19.1, Semgrep 1.186.0, Chrome 158.0.8127.88, Edge 158.0.4370.45, Firefox 161.0.1, Lighthouse 13.7.0, Playwright ^1.65.2, Express ^4.19.2 y React ^19.1.1.
  - **Anexo G:** los 11 incidentes y casos coinciden con los CSV, incluida la severidad crítica de INC-CP-20. Los valores de la tabla G.1 (5, 6, 8, 12 y 9, ninguno bcrypt) coinciden con las dos evidencias de SEG-15, y la vista móvil de G.10 mide efectivamente 390 px.
  - **Anexo A:** cada norma y estándar listado se cita en el cuerpo del informe; ISO 27001 y 29119-3, por ejemplo, aparecen en el apartado 7.
- **Correcciones aplicadas:**
  - Anexo E y §5.1: decían "Docker Desktop" para ambos equipos, pero Carla trabajó con Docker Engine en WSL2 (entrada del 03-12; el apartado 3 dice "Docker Engine 29"). Ahora se indica qué usó cada equipo.
  - Anexo C: el comando de `navegador.test.mjs` decía "Ver el encabezado del script" y ahora es el comando real.

**Relevancia de cada anexo** (con los indicadores de la rúbrica):
- **A (referencias):** necesario; respalda IE1 (normativa) y todas las citas del informe.
- **B (índice de evidencias):** el más importante, porque hace verificable cada resultado de los apartados 5 y 6 (IE5 e IE7).
- **C (scripts):** relevante para la reproducibilidad y para el valor de la automatización (§7.2.5 y §8.5).
- **D (fragmentos de código):** relevante y acotado: solo respalda hallazgos que ya detectó una herramienta.
- **E (ambiente y versiones):** necesario para la reproducibilidad y para declarar las limitaciones.
- **F (uso de IA):** se recomienda incluirlo en la versión corta que propuso Carla, por transparencia; lo que dice concuerda con lo registrado en esta bitácora. **Confirmado por Carlos el 11-12: el anexo F se incluye** y el anexo G mantiene su letra.
- **G (capturas):** relevante, porque pone a la vista los hallazgos de mayor impacto. Se sugiere evaluar unir G.10 y G.11 en una sola figura de compatibilidad: CP-09 aprobó sin incidentes y aporta menos que los hallazgos. Es opcional.

**Problemas / decisiones:**
- Los identificadores de los anexos B, D y G son de trabajo. Al consolidar hay que reemplazarlos, igual que en los apartados 5 a 8.
- Las correcciones de §5.1 y de los anexos C y E son de hecho y no cambian ningún resultado, pero **Carla debe verlas**, porque ya había aprobado esos apartados.

**Aprobación de Carlos (11-12):**
- Antes de aprobar se revisó la coherencia de los apartados 1 a 8: las cifras coinciden en todos (49 ejecuciones; 39 de 40 casos, 15 aprobados y 24 fallidos; 39 incidentes: 1 crítico, 12 altos, 20 medios y 6 bajos), no quedan marcas `[COMPLETAR]` ni `[PARA DECIDIR]` y no hay totales antiguos (35 o 31 incidentes).
- **Apartados 1 a 9 aprobados por Carlos.** Los encabezados ahora dicen "Aprobado por Carla el … y por Carlos el 11-12-2026"; se actualizaron T3, T4, T5, T10, T11 y T13 en `PROGRAMA.md` y en `docs/CONTEXTO_IA.md`. **Con esto, los 9 apartados están aprobados por ambos.**
- Anexo F confirmado (ver arriba).

**Para Carla:**
- Revisa las correcciones de hecho de §5.1 y de los anexos C y E (Docker por equipo y comando de `navegador.test.mjs`).
- Queda por decidir entre los dos la **severidad de INC-CG-11** (credenciales semilla iguales al nombre de usuario). Carlos propone subirla a **Crítico**; el detalle está en la sección siguiente.

### Propuesta para Carla: severidad de INC-CG-11 (Alto → Crítico)

> **No se ha cambiado nada:** el CSV, los apartados y los gráficos siguen con INC-CG-11 en Alto hasta que Carla responda. **Carla: anota aquí tu decisión** ("De acuerdo con Crítico" o "Mantener en Alto", con tus observaciones).
>
> **Decisión de Carla (11-12): De acuerdo con Crítico.** Ya aplicado (ver la entrada siguiente).

**El hallazgo (EJ-CG-012, `evidencias/20261204_SEG-19_credenciales_semilla.txt`):** el dump entregado crea `admin`, `medico` y `paciente` con la contraseña igual al nombre de usuario, y los tres inician sesión y reciben un token (HTTP 200).

**Argumentos para Crítico:**
1. **Encaja en la escala del propio informe (§2.1).** Crítico es lo que "expone datos de salud o credenciales sin control. Bloquea la puesta en producción"; Alto es lo que "compromete la autenticación, la autorización o la integridad". Con `admin`/`admin`, cualquiera accede como administrador a todos los pacientes, exámenes y PDF clínicos.
2. **Toda instalación los crea.** `docker compose up` los genera siempre y no hay `.env` ni variable que lo evite. En INC-CP-30 (secretos por defecto, Medio), en cambio, el `.env` sí reemplaza los valores.
3. **Nada advierte que haya que cambiarlas.** El README no presenta estos usuarios como de demostración ni pide cambiar las contraseñas, y el sistema no obliga a cambiarlas en el primer inicio de sesión. La condición de la nota actual ("sería Crítico si el dump se usa en producción") ya se cumple con lo que entregó CreaLab, porque nada separa los datos de prueba de los de producción.
4. **Coherencia con INC-CP-20 (Crítico).** Para aprovechar las contraseñas en texto plano hay que leer la BD primero. INC-CG-11 se aprovecha desde la pantalla de login, al primer intento y sin herramientas. Sería incoherente dejar en una severidad menor el incidente más fácil de explotar.

**Argumento para mantener Alto:** tratar a los usuarios semilla como datos de prueba que un operador cambiaría al instalar. Es débil, porque nada en lo entregado lo indica.

**Si se acepta Crítico, cambia lo siguiente:**
- **Conteo:** pasa de 1 crítico, 12 altos, 20 medios y 6 bajos a **2 críticos, 11 altos, 20 medios y 6 bajos** (39 incidentes en total, igual que hoy).
- **Archivos:**
  - `evidencias/incidentes_carlos.csv`: severidad y seguimiento.
  - Apartados 5, 6 y 8: conteos. En §6.3, "7 de los 12 altos" pasa a "los 2 críticos y 6 de los 11 altos".
  - Apartado 7: INC-CG-11 pasa a la tabla de críticos, dentro del frente 1 ("Credenciales y sesión").
  - `PROGRAMA.md`, `docs/CONTEXTO_IA.md` y esta bitácora.
- **SEG-25 no cambia:** INC-CG-11 ya figura en la exigencia 1, que sigue en "No cumple".
- **Gráficos de §6.1:** se generan **después** de esta decisión, para no rehacerlos.

**Próximo paso (antes del lunes 14-12):** que Carla responda sobre la severidad de INC-CG-11; generar los gráficos de §6.1 y las imágenes de los diagramas de los apartados 1 y 7; consolidar los registros con `python3 qa/consolidar_registros.py` y reemplazar los ID de trabajo; armar el Word y el PDF; preparar la presentación y los guiones individuales.

---

## 2026-12-11 — INC-CG-11 a Crítico y validación de las correcciones de Carlos (Carla)
**Tareas:** T10, T11

**Hecho:**
- **Correcciones de Carlos aprobadas por Carla:** §5.1 y anexo E (Docker Desktop en el equipo de Carlos y Docker Engine en WSL2 en el de Carla) y anexo C (comando real de `navegador.test.mjs`). Son correctas y no requieren más cambios.
- **INC-CG-11 sube de Alto a Crítico**, según la propuesta de Carlos. Se verificó además que el `README.md` no menciona los usuarios semilla ni pide cambiar sus contraseñas. Cambios aplicados:
  - `evidencias/incidentes_carlos.csv`: severidad "Crítico" y el motivo en "Seguimiento" (solo cambió esa fila).
  - Conteo nuevo: **39 incidentes: 2 críticos, 11 altos, 20 medios y 6 bajos.**
  - Apartado 6: tabla resumen y §6.3 ("los 2 incidentes críticos y 6 de los 11 altos").
  - Apartado 7: conteo de §7.1, frente 1 ("incidentes críticos (los dos)") y severidad en la tabla de §7.1.2.
  - Apartado 8: conteo, fila de Seguridad y conclusión general ("los dos incidentes críticos y los once altos").
  - SEG-25, exigencia 1: se anota que INC-CG-11 es crítico (el resultado sigue en "No cumple").

**Para Carlos:**
- Puedes generar los **gráficos de §6.1** con el conteo nuevo (2, 11, 20 y 6).
- El siguiente paso es **consolidar** (`python3 qa/consolidar_registros.py`): con la severidad ya decidida, la numeración final no debería cambiar.

**Próximo paso (antes del lunes 14-12):** consolidar y reemplazar los ID de trabajo; gráficos y diagramas; armar el Word y el PDF; presentación y guiones.

---

## 2026-12-11 — Consolidación de registros e ID definitivos (Carla)
**Tareas:** T11

**Hecho:**
- `python3 qa/consolidar_registros.py` (con INC-CG-11 ya en Crítico): **49 ejecuciones y 39 incidentes**. Generó `evidencias/registro_consolidado.csv` e `incidentes_consolidado.csv` (se versionan; el anexo B los cita).
- **Numeración final por severidad:** INC-01 y 02 críticos (INC-CP-20 e INC-CG-11), INC-03 a 13 altos, INC-14 a 33 medios e INC-34 a 39 bajos. La equivalencia está en la columna "ID de trabajo" de `incidentes_consolidado.csv`.
- **Se reemplazaron 278 menciones** de ID de trabajo por los finales, de una sola vez (sin cadenas de reemplazo), en los apartados 1 y 5 a 9 y en SEG-25. Las listas abreviadas ("INC-CP-11, 12" o "INC-CG-08 a 12") se escribieron completas. Se verificó que los 39 incidentes finales aparecen en el informe y que no queda ningún ID con iniciales. Las ejecuciones conservan su ID (EJ-…).
- Las notas internas de los apartados 5, 6 y 7 ahora dicen que los ID son finales.
- **Los CSV por persona, la bitácora y `CONTEXTO_IA.md` mantienen los ID de trabajo** (son registros históricos).
- **Verificación posterior (a pedido de Carla):**
  - Los reemplazos son exactos: al repetirlos sobre una copia previa, los archivos coinciden línea por línea (solo difieren las 3 notas internas editadas a mano).
  - Apartado 5: el incidente y el estado de cada una de las 49 filas coinciden con `registro_consolidado.csv`.
  - Apartado 7: cada incidente aparece una sola vez en la tabla de frentes (39 de 39), y cada fila de §7.1.2 a §7.1.4 está bajo la severidad correcta.
  - §6.5 y anexo G: el caso de cada figura coincide con el caso de su incidente.
  - Conteos "2 críticos, 11 altos, 20 medios y 6 bajos" iguales en los apartados 6, 7 y 8.
- **Correcciones durante la verificación:**
  - Se quitó del "Seguimiento" de INC-CG-11 (`incidentes_carlos.csv`) la credencial escrita, que había agregado la IA; ahora dice "las credenciales del administrador semilla". Regla del proyecto: no escribir contraseñas en las evidencias.
  - `qa/consolidar_registros.py` leía sus propias salidas (`incidentes_consolidado.csv` coincide con `incidentes_*.csv`) y fallaba al ejecutarse por segunda vez. Ahora las omite; se volvió a ejecutar con el mismo resultado.

**Para Carlos:** si citas incidentes en los gráficos, la presentación o los guiones, usa la numeración final (INC-01 a 39).

**Próximo paso:** gráficos de §6.1 y diagramas (Carlos); armar el Word y el PDF; presentación del 14-12.

---

## 2026-12-11 — Revisión de la consolidación y gráficos de §6.1 (Carlos)
**Tareas:** T11

**Hecho:**
- **Se revisó la consolidación de Carla de forma independiente:**
  - `incidentes_consolidado.csv`: 39 incidentes (2 críticos, 11 altos, 20 medios y 6 bajos), numerados de INC-01 a INC-39 sin saltos y en orden de severidad.
  - `registro_consolidado.csv`: 49 ejecuciones.
  - En el informe no queda ningún ID de trabajo, aparecen los 39 incidentes finales y ninguno con número 40 o mayor; tampoco quedan conteos antiguos.
  - La severidad de cada fila del apartado 7 coincide con el consolidado. Equivalencias revisadas en el anexo D: INC-15 corresponde a Semgrep y INC-31 a los secretos por defecto.
  - **Sin observaciones.**
- **Gráficos de §6.1** en `docs/informe/figuras/`, cada uno con su HTML fuente:
  - **Figura 6.1** (`fig_6_1_resultados_por_tipo.png`): barras apiladas de aprobados, fallidos y sin ejecutar por tipo. SEG 11/14, FUN 1/7, CP 3/3/1.
  - **Figura 6.2** (`fig_6_2_incidentes_por_severidad.png`): incidentes por severidad, 2, 11, 20 y 6.
- **Script `qa/graficos_6_1.mjs`:** lee los CSV consolidados, calcula los conteos y se detiene si los estados no suman los 40 casos diseñados de `04_diseno_casos.md`. Las cifras que calculó coinciden con las tablas de §6.1. Usa Node y el Chrome del equipo, porque no hay Python en el equipo de Carlos.
- En §6.1 se reemplazó la marca `[FIGURA SUGERIDA]` por las dos figuras con su leyenda, y el script se agregó al anexo C.

**Problemas / decisiones:**
- **Colores:**
  - Aprobado y fallido van en azul y naranjo, y no en verde y rojo, porque el par verde/rojo no pasó la validación para daltonismo (ΔE 4,0 en deuteranopía); azul/naranjo da ΔE 26,6.
  - La severidad usa una escala de un solo tono, más oscura cuanto más grave.
  - Cada segmento y cada barra lleva su número, así que la información no depende solo del color.
- **Primer render corregido:** el segmento "1 aprobado" de FUN no mostraba su número por falta de ancho, y el título del eje quedaba pegado a la nota de fuente. Se ajustaron el ancho y los márgenes y se revisó de nuevo la imagen.

**Próximo paso (antes del lunes 14-12):** imágenes de los diagramas Mermaid de los apartados 1 y 7; armar el Word y el PDF; presentación y guiones individuales.

---

## 2026-12-11 — Imágenes de los diagramas de los apartados 1 y 7 (Carlos)
**Tareas:** T11

**Hecho:**
- **Script `qa/diagramas_mermaid.mjs`:** toma el bloque Mermaid de cada `.md`, que sigue siendo la fuente única, lo renderiza con Mermaid 11 (cargado desde jsdelivr en el Chrome del equipo, sin instalar nada) y lo captura en PNG a escala 3, apto para impresión. Guarda también el SVG. Quedó agregado al anexo C.
- Imágenes generadas en `docs/informe/figuras/`:
  - `fig_1_arquitectura.png`: arquitectura entregada (apartado 1).
  - `fig_7_3_controles.png`: los 11 controles automatizados (§7.3).
- Los pies de figura de los apartados 1 y 7 ya no dicen "exportar desde mermaid.live": ahora indican la imagen y el comando que la genera.

**Problemas / decisiones:**
- **Diagrama de §7.3 rediseñado. Carla debe revisarlo:**
  - El original era una columna vertical de 11 cajas (558 × 1851 px); en una hoja A4 el texto habría quedado de unos 5 pt, ilegible.
  - Ahora se presenta en **tres columnas**: "Antes de ejecutar" (1 a 4), "Pruebas en ambiente aislado" (5 a 9) y "Registro y cierre" (10 y 11). Mide 1485 × 948 px.
  - La flecha punteada de 11 a 1 se reemplazó por una salida "mejora continua → ↺ Vuelve al control 1". La flecha hacia atrás desordenaba las columnas al diagramar.
  - **No cambiaron los controles, sus textos, criterios de bloqueo ni normas**; tampoco las salidas "sin bloqueos" y "con incidentes". El texto de §7.3 ("el retorno desde la corrección al inicio representa la mejora continua") sigue siendo válido.
- En ambos diagramas se amplió el ancho de las etiquetas, para que no se cortaran "React 19 + Vite + MUI + Tailwind" ni "error ≥ 1 %".
- Por su ancho, la figura de §7.3 conviene insertarla en una **página horizontal** o a todo el ancho de la página.

**Próximo paso (antes del lunes 14-12):** que Carla revise el nuevo formato del diagrama de §7.3; armar el Word y el PDF con las figuras de `docs/informe/figuras/`; presentación y guiones individuales.


---

## 2026-12-12 — Revisión de los gráficos y diagramas de Carlos (Carla)
**Tareas:** T11

**Hecho:**
- Carla revisó y **aprobó** las figuras de `docs/informe/figuras/`: 6.1 (resultados por tipo), 6.2 (incidentes por severidad), arquitectura del apartado 1 y el **nuevo formato en tres columnas del diagrama de §7.3** (mismos 11 controles, criterios y normas; se inserta en página horizontal o a todo el ancho).
- **No queda nada pendiente de aprobación:** los 9 apartados, SEG-25, la consolidación y las figuras están aprobados por ambos.

**Al armar el Word:** numerar la figura de §7.3 (hoy "Figura X") y los "6.x" del anexo G; quitar los encabezados de borrador y las notas internas. Opcional: fijar la versión exacta de Mermaid en `qa/diagramas_mermaid.mjs` (hoy `mermaid@11`) si se vuelven a generar los diagramas.

**Próximo paso (antes del lunes 14-12):** armar el Word y el PDF, subirlo a AVA, y preparar la presentación y los guiones individuales.
