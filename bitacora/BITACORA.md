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

**Próximo paso (Mié 2-12):** verificar versiones de Node/npm, k6 y Semgrep; luego ejecutar SEG-22 (`npm audit` + Semgrep).
