# Bitácora — Carlos Guerrero y Carla Poveda (EFT ISY1102, Caso B Cuidarte+)

> Bitácora del equipo, compartida en el repositorio para que el equipo vea los cambios realizados. Se registra cada sesión de trabajo: lo que se hizo, los resultados con su evidencia, los problemas y lo que sigue.
> El plan está en `bitacora/PROGRAMA.md`. Los resultados oficiales del informe van en `evidencias/registro_ejecuciones.csv` y `evidencias/incidentes.csv`; esta bitácora solo los referencia.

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

**Próximo paso (Mié 2-12):** verificar versiones de Node/npm, k6 y Semgrep; luego ejecutar SEG-22 (`npm audit` + Semgrep).
