# SEG-25 · Lista de verificación de cumplimiento normativo

> Elaborada con apoyo de IA a partir de los registros; **revisada y aprobada por Carla el 03-12-2026**. **Actualización del 05-12-2026** con los casos y complementos de Carlos (CP-12, INC-CG-08 a 12): no cambia el resultado de ninguna exigencia; **aprobada por Carla el 05-12-2026**.

- **Caso:** SEG-25 (NFR-SEG-8), con prioridad Alta.
- **Leyes en el alcance del caso:** 19.628, 21.719, 20.584 y 21.663.
- **Vigencia (corrección del 03-12):** la Ley 21.719 está publicada, pero la Ley 21.855 (promulgada el 19-11-2026, artículo único, numeral 2) trasladó su entrada en vigencia al **15-10-2027**. Por eso, en la primera sección, los resultados se evalúan contra la **Ley 19.628, que rige hoy**, y frente a la 21.719 se leen como **brechas que deben cerrarse antes de esa fecha**.
- **Método:** no es una prueba nueva. Cada exigencia se contrasta **solo** con los casos ejecutados y los incidentes registrados en `evidencias/registro_ejecuciones_*.csv` e `incidentes_*.csv`, con datos al 03-12-2026, actualizados el 05-12-2026 con los registros de Carlos.
- **Resultados posibles:**
  - **Cumple:** la evidencia muestra que la exigencia se satisface.
  - **Parcial:** se satisface solo en parte, o con observaciones.
  - **No cumple:** hay incidentes que la contradicen.
  - **No evaluado:** ningún caso la cubre.
- **Límites:** es un análisis técnico de cumplimiento, no una opinión jurídica. Las exigencias están resumidas desde el marco normativo del apartado 2.2; los números de artículo deben verificarse en el texto oficial (BCN) antes de citarlos en el informe. Las obligaciones organizacionales, como la designación de responsables o la notificación a la Agencia, quedan fuera de la prueba: solo se evalúa si el sistema les da **soporte técnico**.

## Ley 19.628 (vigente) y Ley 21.719 (vigencia el 15-10-2027): protección de datos personales (los datos de salud son sensibles)

| # | Exigencia aplicable al sistema | Casos | Resultado propuesto | Evidencia |
|---|---|---|---|---|
| 1 | Seguridad de las credenciales de acceso a los datos | SEG-15, SEG-16, SEG-22, SEG-19 (complemento) | **No cumple** | Contraseñas en texto plano en los dos caminos de alta (INC-CP-20, **crítico**); comparación no constante detectada por Semgrep (INC-04); sin política de contraseñas (INC-CP-17); los usuarios semilla `admin`, `medico` y `paciente` entran con su nombre de usuario como contraseña (INC-CG-11) |
| 2 | Confidencialidad de los datos en tránsito | SEG-18, SEG-13 | **No cumple** | Solo HTTP, sin TLS (INC-CP-22); sin cabeceras de seguridad y CORS `*`, confirmado con curl y ZAP (INC-CP-23) |
| 3 | Protección de los datos sensibles en reposo y en los respaldos | SEG-20, SEG-24 | **No cumple** | RUT, datos de salud, diagnósticos y PDF en claro, sin `pgcrypto` (INC-CP-24); el respaldo queda sin cifrar (observación de EJ-CP-030) |
| 4 | Acceso a los datos solo por su titular y el personal autorizado | SEG-04, 07, 08, 09, 10, 11, 12 | **Cumple, con observaciones** | La API impide que un paciente vea los datos o documentos de otro (SEG-07, 10 y 11 aprobados); sin token responde 401 (SEG-04); la ruta estática no expone archivos (SEG-12). Observaciones: la interfaz muestra `/pacientes` al paciente (INC-CP-25, sin datos); catálogos públicos sin datos personales (INC-CP-19) |
| 5 | Autenticación y sesión seguras | SEG-01, 02, 03, 05, 06, 16, 17, FUN-02 (complemento) | **Parcial** | Login, rechazo de inyección SQL y de tokens falsificados correctos (SEG-01, 02, 03 y 05). Fallan el cierre de sesión y la revocación (INC-CP-16), el límite de intentos (INC-CP-21) y la política de contraseñas (INC-CP-17); el autorregistro no exige confirmar el correo (INC-CG-09) |
| 6 | Minimización: no exponer más datos de los necesarios | SEG-21, FUN-04, FUN-07, SEG-23 | **Parcial** | Los logs no contienen contraseñas ni tokens (SEG-23 aprobado). Los errores exponen mensajes internos de PostgreSQL (INC-CP-14); la auditoría guarda el RUT en el texto de la acción (observación de EJ-CP-034) |
| 7 | Soporte técnico para detectar y reportar vulneraciones (deber de informar brechas, Ley 21.719: exigible desde el 15-10-2027) | FUN-07, SEG-17, SEG-23 | **No cumple** | No se registran los intentos fallidos de login ni las descargas de documentos (INC-CP-27), y no hay límite ni alerta ante ataques de fuerza bruta (INC-CP-21): una brecha no dejaría rastro suficiente para informarla |

## Ley 20.584: derechos y deberes de los pacientes (ficha clínica)

| # | Exigencia aplicable al sistema | Casos | Resultado propuesto | Evidencia |
|---|---|---|---|---|
| 8 | Confidencialidad de la ficha: acceso solo de quienes participan en la atención | SEG-07, 08, 10, 11 | **Cumple, con observación** | Ningún paciente accede a la ficha de otro (SEG-10 y 11 aprobados). Observación: por diseño del ERS (RB-3), cualquier médico accede a cualquier paciente, sin verificar que participe en su atención (inconsistencia ya señalada en el apartado 2) |
| 9 | Integridad y conservación de la ficha clínica (no se pierde ni se altera la información) | FUN-03, FUN-05 | **No cumple** | La eliminación de exámenes es física y borra el registro (INC-10); la fecha de nacimiento se muestra con un día menos (INC-08). Positivo: editar un examen ya no borra la nota clínica (regresión de la EP3 corregida) |
| 10 | Acceso del paciente a su propia información | FUN-08, SEG-07 | **Parcial** | El paciente ve y descarga sus documentos (FUN-08, CP-11), pero el detalle de su examen responde 500 y la interfaz no lo muestra (INC-CP-13) |

## Ley 21.663: marco de ciberseguridad

| # | Exigencia aplicable al sistema | Casos | Resultado propuesto | Evidencia |
|---|---|---|---|---|
| 11 | Trazabilidad de las acciones críticas | FUN-07 | **No cumple** | No se registran la eliminación de usuarios, las descargas de documentos ni los intentos fallidos (INC-CP-27); al borrar un usuario, sus registros pierden el autor (INC-CP-28). Sí se registran altas, ediciones, subidas y la eliminación de exámenes |
| 12 | Medidas de seguridad proporcionales al riesgo (configuración y componentes) | SEG-19 (y su complemento), SEG-22 | **No cumple** | Puertos de la BD y de la API expuestos en todas las interfaces (INC-01); secretos y contraseña por defecto en la configuración versionada (INC-CP-30); dependencias con vulnerabilidades conocidas, 1 crítica (INC-02 e INC-03); la API se conecta a la BD como superusuario `postgres` (INC-CG-10) |
| 13 | Continuidad: respaldo y recuperación | SEG-24 | **Parcial** | El respaldo se restaura completo e íntegro (SEG-24 aprobado, y se usó en la práctica tras ZAP), pero no hay respaldo automático ni política de retención |
| 14 | Resiliencia: disponibilidad ante solicitudes maliciosas | SEG-14, SEG-21 | **No cumple** | Una subida malformada tumba el backend: 5 caídas durante el escaneo activo (INC-CP-31). Varias rutas responden 500 ante entradas inválidas (INC-CP-15) |

## Fuera del alcance de SEG-25 (informativo)

| Norma | Observación |
|---|---|
| Ley 20.422 (accesibilidad) | No está en el alcance del caso, por eso no suma al resumen. Las pruebas de accesibilidad muestran que **no se cumple**: contraste insuficiente en botones y enlaces principales en 9 de 10 páginas (3,48:1 y 3,98:1, bajo el mínimo 4,5:1 de WCAG 2.2 AA) y controles táctiles pequeños (CP-12, INC-CG-08); texto de menú, botones y contadores bajo los 12 px que pide el ERS (complemento de CP-12, INC-CG-12); un enlace sin nombre accesible (FUN-01, INC-CP-26). Afecta directamente a los adultos mayores, público prioritario del sistema |

## Resumen

| Ley | Cumple | Parcial | No cumple |
|---|---|---|---|
| 19.628 y 21.719 | 1 | 2 | 4 |
| 20.584 | 1 | 1 | 1 |
| 21.663 | 0 | 1 | 3 |
| **Total (14 exigencias)** | **2** | **4** | **8** |

**Conclusión:** el sistema **no cumple** la normativa de protección de datos ni la de ciberseguridad en su estado actual. Lo que funciona es la separación entre pacientes en la API. Lo más grave son las brechas en la protección de los datos sensibles: contraseñas en texto plano, ausencia de TLS y datos de salud sin cifrar. Le siguen la trazabilidad incompleta y la caída del servicio ante una solicitud malformada. Las brechas en la protección de los datos sensibles ya incumplen el deber de cuidado de la Ley 19.628, que rige hoy. Frente a la Ley 21.719, que entra en vigencia el 15-10-2027 (Ley 21.855), son además las brechas prioritarias que deben cerrarse antes de esa fecha, cuando la falta de medidas de seguridad sobre datos sensibles de salud quedará expuesta a sanciones elevadas.
