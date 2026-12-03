# 7. Propuesta de mejora y plan de mantenimiento

> **Borrador de trabajo (IA, 01-12-2026). Carla revisó y aprobó el 03-12-2026 lo redactado hasta hoy. Pendiente: Carlos completa las marcas `[COMPLETAR]` y lo revisa; lo que agregue debe volver a pasar por Carla.**
> Base: plan de mantenimiento y Figura 1 del ciclo de pruebas anterior (`referencia_ep3/EP3_Informe_final.pdf`, §3.5 y cap. 7), actualizados con las herramientas de la versión 2.0 y los resultados ya registrados (SEG-19 y SEG-22).
> **Regla:** solo se citan incidentes que figuran en `evidencias/incidentes_<persona>.csv`. Las marcas `[COMPLETAR: …]` se llenan cuando existan los resultados correspondientes.

## 7.1 Propuesta de mejora

Las propuestas se ordenan por severidad. Cada corrección debe validarse con la prueba de regresión indicada y volver a pasar por los controles del diagrama de la sección 7.3 antes de considerarse cerrada.

| Incidente | Severidad | Propuesta de remediación | Prueba de regresión | Fundamento |
|---|---|---|---|---|
| INC-02 Dependencias del backend con 1 vulnerabilidad crítica y 4 altas en producción (entre ellas `jws`, que usa `jsonwebtoken` para verificar los tokens) | Alto | Ejecutar `npm audit fix` y actualizar `express` y `jsonwebtoken` a versiones corregidas. Fijar las versiones con `package-lock.json` y reconstruir la imagen | `npm audit --omit=dev --audit-level=high` sin hallazgos; repetir la batería de autorización (SEG-01 a 11) para confirmar que la actualización no rompió la sesión | OWASP A03:2025; Ley 21.719 (seguridad del tratamiento) |
| INC-01 Puertos del frontend, la API y la BD publicados en todas las interfaces | Alto | Ligar los puertos a `127.0.0.1` en ambientes locales y no publicar el de la BD, dejándola solo en la red interna de Docker | Repetir SEG-19: `docker compose ps` muestra la BD sin puerto publicado | OWASP A02:2025; ISO/IEC 27001 A.8.20 (seguridad de redes) |
| INC-03 Dependencias del frontend con 6 vulnerabilidades altas en producción | Medio | Actualizar `axios`, `react-router-dom`, `vite` y `postcss`; ejecutar `npm audit fix` y reconstruir la imagen | `npm audit --omit=dev --audit-level=high` sin hallazgos; repetir FUN-01 en el navegador | OWASP A03:2025 |
| INC-04 El login compara la contraseña con `!==` contra el valor almacenado | Medio `[COMPLETAR: severidad final tras SEG-15]` | Almacenar las contraseñas con bcrypt (coste ≥ 12) y verificarlas con `bcrypt.compare`, que compara en tiempo constante. Migrar las contraseñas existentes forzando un cambio en el siguiente inicio de sesión | SEG-15: la columna `contrasena` contiene hashes `$2b$`; Semgrep sin el hallazgo `node_timing_attack` | Restricción bcrypt del ERS; NFR-SEG-2; OWASP A04 y A07; Ley 19.628 |

`[COMPLETAR: agregar los incidentes que surjan de SEG-01 a 25, FUN, CP-07, CP-09, CP-11, CP-12 y ZAP, con el mismo formato.]`

## 7.2 Plan de mantenimiento

### 7.2.1 Objetivo

Cuidarte+ seguirá cambiando: CreaLab agregará funciones y corregirá defectos, sus dependencias publicarán nuevas vulnerabilidades y la normativa evolucionará. Por ejemplo, la Ley 21.719 de protección de datos personales entra en vigencia el 15-10-2027 y eleva las exigencias de seguridad para los datos de salud; las brechas detectadas en SEG-25 deben cerrarse antes de esa fecha mediante mantenimiento adaptativo. El plan busca que el nivel de calidad, seguridad y cumplimiento alcanzado **no se degrade entre versiones**. Para eso, la verificación pasa de ser una actividad puntual a un conjunto de controles **automáticos, periódicos y con criterios de bloqueo explícitos**.

### 7.2.2 Tipos de mantenimiento aplicados a Cuidarte+

| Tipo | Qué abarca | Ejemplo concreto en Cuidarte+ | Cómo protege calidad, seguridad y cumplimiento |
|---|---|---|---|
| **Correctivo** | Corregir defectos detectados en pruebas o en producción | Reemplazar la comparación de contraseñas por bcrypt (INC-04) | Cada corrección exige su prueba de regresión, para que no reaparezca ni rompa otra función |
| **Preventivo** | Anticiparse a fallas antes de que ocurran | Revisión semanal de dependencias: las vulnerabilidades de INC-02 aparecieron en bibliotecas de terceros, **sin cambios en el código propio** | Detecta riesgos nuevos aunque nadie haya modificado el sistema |
| **Adaptativo** | Ajustar el sistema a cambios del entorno (leyes, plataformas, navegadores) | Adecuarse a la Ley 21.719: procedimiento de notificación de brechas, registro de tratamientos y atención de derechos de los titulares | Mantiene la conformidad legal a lo largo del ciclo de vida |
| **Perfectivo** | Mejorar atributos de calidad sin cambiar la función | Centralizar la verificación del JWT, hoy repetida en cada archivo de rutas (hipótesis P13), y mejorar la accesibilidad según Lighthouse (CP-12) | Reduce el costo y el riesgo de los cambios futuros (mantenibilidad, ISO/IEC 25010) |

### 7.2.3 Actividades, frecuencia y responsables

| Actividad | Frecuencia o activador | Responsable | Criterio de bloqueo o umbral | Evidencia | Norma o buena práctica |
|---|---|---|---|---|---|
| Análisis de dependencias (`npm audit`, SCA) | Cada cambio (pipeline CI), semanal y antes de cada versión | Desarrollo | Bloquea si hay vulnerabilidades **críticas o altas** en producción | Reporte JSON de npm audit | OWASP A03:2025 |
| Análisis estático (Semgrep, SAST) | Cada cambio (pipeline CI) | Desarrollo | Bloquea con hallazgos de severidad ERROR no clasificados como falso positivo | Reporte JSON de Semgrep con la clasificación de cada hallazgo | OWASP A04, A05 y A07; ISO/IEC 25010 (mantenibilidad) |
| Pruebas de autorización por API | Cada cambio (pipeline CI) | QA | 100 % de los casos SEG-01 a 11 aprobados | Log de `node:test` | Ley 20.584 arts. 12 y 13; OWASP A01 |
| Revisión de configuración (puertos, secretos, TLS, cabeceras) | Cada cambio de `docker-compose.yml`, `.env.example` o nginx | Infraestructura | Sin secretos por defecto; BD sin puerto publicado; TLS activo | Salida de SEG-18 y SEG-19 | OWASP A02:2025; ISO/IEC 27001 A.8.9 |
| DAST con OWASP ZAP | Pasivo en cada versión; activo autenticado mensual sobre QA | Seguridad | 0 alertas altas | Reporte HTML/JSON | OWASP A02, A05 y A10 |
| Carga (k6) y rendimiento web (Lighthouse) | Antes de cada versión mayor | QA | p95 < 300 ms; error < 1 %; carga móvil < 2 s | Resumen k6; reporte Lighthouse | NFR-PERF-1 a 3; ISO/IEC 25010 |
| Accesibilidad | Cada versión con cambios de interfaz; prueba con usuarios mayores una vez al año | QA / UX | Sin fallas de contraste, etiquetas ni tamaño de controles | Reporte Lighthouse; acta de la prueba con usuarios | NFR-USAB; WCAG 2.2; Ley 20.422 |
| Respaldo y prueba de restauración | Respaldo diario; restauración de prueba trimestral | Infraestructura | Restauración completa y verificada | Registro con hash y resultado | NFR-SEG-7; ISO/IEC 27001 A.8.13; Ley 20.584 (ficha íntegra) |
| Rotación de secretos (`JWT_SECRET`, clave de BD) | Semestral o ante un incidente | Seguridad | Secretos nuevos y distintos de los valores por defecto | Registro de rotación | ISO/IEC 27001 A.8.24 |
| Revisión de auditoría, accesos y retención | Mensual | Administrador / encargado de datos | Accesos revisados; cuentas sin uso desactivadas | Informe de revisión | Ley 20.584; Ley 21.719; ISO/IEC 27001 A.5.18 |
| Regresión de incidentes corregidos | Cada corrección | QA | El caso que originó el incidente aprueba | `incidentes_<persona>.csv` actualizado | ISO/IEC/IEEE 29119-3 |
| Revisión normativa | Anual y ante cambios legales | Equipo y asesoría legal | Brechas de cumplimiento identificadas y planificadas | Acta de revisión | Leyes 19.628, 21.719, 20.584 y 21.663 |

### 7.2.4 Plazos de corrección según severidad

Para que la severidad se traduzca en acción, cada nivel tiene un plazo máximo de corrección:

| Severidad | Criterio (escala del apartado 2) | Plazo máximo | ¿Bloquea el paso a producción? |
|---|---|---|---|
| Crítico | Expone datos de salud o credenciales sin control | Inmediato (antes de 72 h) | Sí |
| Alto | Compromete la autenticación, la autorización o la integridad clínica | Antes de la siguiente versión | Sí |
| Medio | Afecta el desempeño, la usabilidad o una función secundaria | Próxima iteración planificada | No, con riesgo aceptado y registrado |
| Bajo | Compatibilidad u operación, sin impacto en datos | Según disponibilidad | No |

### 7.2.5 Análisis: cómo el plan sostiene la calidad, la seguridad y el cumplimiento

- **Continuidad de la calidad.** Al automatizar las pruebas, volver a verificar después de un cambio tiene un costo casi nulo. En el ciclo de pruebas anterior, las 46 solicitudes de autorización se ejecutaron en menos de 3 segundos, frente a unos 38 minutos estimados en forma manual. Por eso pueden ejecutarse en cada cambio, y no solo antes de una entrega. `[COMPLETAR: tiempos de la versión 2.0 cuando se ejecuten T7 y CP-07.]`
- **Continuidad de la seguridad.** El resultado de SEG-22 justifica el control preventivo: el backend tiene 1 vulnerabilidad crítica y 4 altas en dependencias de producción (INC-02) que **no provienen del código de CreaLab**, sino de bibliotecas de terceros. Una de ellas (`jws`) está en el mecanismo que verifica los tokens de sesión. Sin una revisión periódica de dependencias, el sistema se degrada aunque nadie lo modifique.
- **Continuidad del cumplimiento.** La Ley 21.719, que entra en vigencia el 15-10-2027 (Ley 21.855), eleva las exigencias: medidas de seguridad proporcionales al riesgo, deber de reportar brechas a la nueva Agencia de Protección de Datos Personales y sanciones más altas cuando se trata de datos sensibles. Por su parte, la Ley 21.663 obliga a los prestadores institucionales de salud, que son los clientes de CreaLab, a reportar incidentes de ciberseguridad al CSIRT Nacional. Para cumplir esas obligaciones, la revisión de auditoría, el respaldo con restauración probada y la revisión normativa anual son indispensables: sin trazabilidad no se puede saber qué datos fueron afectados en una brecha.
- **El juicio humano sigue siendo necesario.** En SEG-22, Semgrep reportó un XSS que, al revisarlo, resultó un falso positivo. Por eso el criterio de bloqueo de SAST exige **clasificar** cada hallazgo, en lugar de bloquear por cualquier alerta. Esto evita que el equipo termine ignorando la herramienta por exceso de ruido.

### 7.2.6 Evaluación del plan: limitaciones y condiciones

| Limitación o condición | Efecto | Tratamiento propuesto |
|---|---|---|
| El repositorio entregado no tiene pipeline de CI ni pruebas unitarias propias | Los controles "en cada cambio" no se pueden ejecutar todavía | Implementar el pipeline (por ejemplo, GitHub Actions) reutilizando los scripts de `qa/`, que ya son repetibles |
| La configuración entregada trae valores por defecto (`JWT_SECRET` y contraseña de la BD en `docker-compose.yml`) | Un despliegue sin `.env` queda con secretos conocidos | Hacer que el despliegue falle si faltan los secretos, en vez de usar valores por defecto |
| Las pruebas de carga se ejecutan en el mismo equipo que la aplicación | Los tiempos medidos pueden diferir de los de producción | Repetir CP-07 en un ambiente de QA dedicado antes de cada versión mayor |
| Las pruebas con adultos mayores (CP-08) requieren participantes reales | La accesibilidad automática no reemplaza la prueba con usuarios | Planificarlas una vez al año, con consentimiento informado |
| Las reglas de Semgrep no detectan problemas de diseño (por ejemplo, P13) | Parte de la mantenibilidad queda fuera del control automático | Revisión de código por pares en cada cambio de autenticación |

## 7.3 Integración de controles de seguridad automatizados

El diagrama muestra el ciclo de controles que debe recorrer cada cambio de Cuidarte+. Cada paso indica la herramienta, el **criterio de bloqueo** y la norma que lo respalda. Respecto del ciclo de pruebas anterior, se incorporan el SCA con `npm audit`, el SAST con Semgrep y la revisión de configuración, y cada etapa lleva un criterio de bloqueo explícito. El retorno desde la corrección al inicio representa la mejora continua: una corrección solo se cierra cuando vuelve a pasar todos los controles.

```mermaid
flowchart TB
    C1["1 · Código y secretos<br/>Git · .env fuera del repo · .env.example<br/><i>ISO 27001 A.8.4 · Ley 19.628</i>"]
    C2["2 · SCA: npm audit<br/>⛔ críticas/altas en producción<br/><i>OWASP A03</i>"]
    C3["3 · SAST: Semgrep<br/>⛔ ERROR no clasificado<br/><i>OWASP A04 · A05 · A07</i>"]
    C4["4 · Revisión de configuración<br/>puertos · secretos · TLS · cabeceras<br/>⛔ secreto por defecto o BD expuesta<br/><i>OWASP A02</i>"]
    C5["5 · Ambiente de prueba aislado<br/>Docker · datos ficticios<br/><i>ISO 27001 A.8.31 · Ley 19.628</i>"]
    C6["6 · Autorización por API<br/>node:test · roles e IDOR<br/>⛔ cualquier caso fallido<br/><i>OWASP A01 · Ley 20.584</i>"]
    C7["7 · Funcional y compatibilidad<br/>navegador Chrome y Firefox<br/><i>ISO 25010 · NFR-COMPAT</i>"]
    C8["8 · Rendimiento y accesibilidad<br/>k6 · Lighthouse<br/>⛔ p95 ≥ 300 ms o error ≥ 1 %<br/><i>NFR-PERF · WCAG 2.2</i>"]
    C9["9 · DAST: OWASP ZAP<br/>pasivo y activo autenticado<br/>⛔ alertas altas<br/><i>OWASP A02 · A05 · A10</i>"]
    C10["10 · Registro de resultados<br/>registro_ejecuciones_*.csv · incidentes_*.csv<br/><i>ISO/IEC/IEEE 29119-3 · RF-5.1</i>"]
    C11["11 · Corrección y regresión<br/>plazo según severidad<br/><i>ISO 25010 · Ley 21.719</i>"]
    OK(["Versión apta para producción"])

    C1 --> C2 --> C3 --> C4 --> C5 --> C6 --> C7 --> C8 --> C9 --> C10
    C10 -- "sin bloqueos" --> OK
    C10 -- "con incidentes" --> C11
    C11 -. "mejora continua" .-> C1
```

*Figura X. Integración de controles de seguridad automatizados y su respaldo normativo. ⛔ = criterio que bloquea el avance. Para Word, exportar como imagen, por ejemplo desde mermaid.live.*

| Control | Qué asegura | Herramienta en la versión 2.0 | Estado en esta iteración |
|---|---|---|---|
| 1 · Código y secretos | Que las credenciales no se filtren por el repositorio | `.gitignore`, `.env.example` | Aplicado |
| 2 · SCA | Que no se despliegan dependencias con vulnerabilidades conocidas | `npm audit` | **Ejecutado:** EJ-003 y EJ-004 → INC-02 e INC-03 |
| 3 · SAST | Detectar lógica insegura antes de ejecutar | Semgrep 1.186.0 | **Ejecutado:** EJ-005 → INC-04 (1 falso positivo descartado) |
| 4 · Configuración | Despliegue sin secretos por defecto, servicios no expuestos y TLS activo | docker CLI, curl | **Parcial:** SEG-19 ejecutado (INC-01); SEG-18 `[COMPLETAR]` |
| 5 · Ambiente aislado | Que las pruebas no expongan datos reales | Docker Compose local, datos ficticios | Aplicado |
| 6 · Autorización | Acceso mínimo necesario por rol | Scripts de API (`node:test`) | `[COMPLETAR: T7]` |
| 7 · Funcional y compatibilidad | Flujos correctos en los navegadores objetivo | Chrome y Firefox | `[COMPLETAR: FUN, CP-09]` |
| 8 · Rendimiento y accesibilidad | Tiempos y accesibilidad del ERS bajo carga | k6 2.4.0, Lighthouse | `[COMPLETAR: CP-07, CP-12]` |
| 9 · DAST | Configuración y resistencia en ejecución | OWASP ZAP | `[COMPLETAR: SEG-13, SEG-14]` |
| 10 · Registro | Trazabilidad requisito → caso → ejecución → incidente | CSV de ejecuciones e incidentes | Aplicado |
| 11 · Corrección y regresión | Cierre verificable de cada incidente | Mismos scripts del ciclo | Responsabilidad de CreaLab; propuesto en 7.1 |
