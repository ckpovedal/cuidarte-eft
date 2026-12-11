# 8. Conclusiones sobre calidad, seguridad y cumplimiento normativo

> **Borrador de trabajo (IA, 03-12-2026). Aprobado por Carla el 06-12-2026. Aprobado por Carlos el 11-12-2026.**
> Fuentes: registros de ejecución e incidentes (`evidencias/registro_ejecuciones_*.csv` e `incidentes_*.csv`, al 04-12-2026), lista de verificación normativa SEG-25 y el informe del ciclo de pruebas anterior (`referencia_ep3/EP3_Informe_final.pdf`). Los identificadores de incidentes son de trabajo y se reemplazan al consolidar.

## 8.1 Grado de cumplimiento de la versión 2.0

Se ejecutaron **39 de los 40 casos** diseñados, en 49 ejecuciones registradas con su evidencia (incluidos 4 complementos que cerraron puntos sin evaluar). **15 casos aprobaron y 24 fallaron**. El único caso sin ejecutar es la prueba de usabilidad con adultos mayores (CP-08), que requiere participantes reales y quedó fuera del alcance acordado. Las fallas originaron **39 incidentes: 2 críticos, 11 altos, 20 medios y 6 bajos**.

| Característica (ISO/IEC 25010) | Grado de cumplimiento | Evidencia principal |
|---|---|---|
| **Seguridad** | **No cumple** | Contraseñas en texto plano y administrador con contraseña igual a su nombre de usuario (ambos críticos), API conectada a la BD como superusuario, sin TLS, datos de salud sin cifrar, sin cierre de sesión ni límite de intentos. Sí resiste la inyección SQL, los tokens falsificados y el acceso de un paciente a los datos de otro |
| **Adecuación funcional** | Parcial | Registro, búsqueda y edición de pacientes y exámenes funcionan, pero la eliminación de exámenes es física, la auditoría omite acciones críticas, solo se aceptan PDF y el paciente no puede abrir el detalle de su examen |
| **Fiabilidad** | Parcial | El respaldo se restaura completo (SEG-24), pero una solicitud malformada hace caer el backend (5 caídas durante el escaneo activo) |
| **Eficiencia de desempeño** | No cumple | Estable con 200 usuarios (0 % de errores), pero con un p95 de 1.030 ms frente a 300 ms; en el celular, las páginas con sesión tardan más de 5 s frente a 2 s |
| **Usabilidad y accesibilidad** | Parcial | Puntajes de accesibilidad entre 93 y 100, pero con contraste insuficiente en los botones principales, textos bajo los 12 px que exige el ERS y mensajes de error genéricos, precisamente donde más afecta a los adultos mayores |
| **Compatibilidad** | **Cumple** | Login y páginas principales correctos en Chrome, Edge y Firefox, en escritorio, tablet y móvil (45/45). Safari no se probó |
| **Mantenibilidad** | Parcial | La versión no se construye desde un clon limpio en Windows, el contrato OpenAPI no refleja la API real y hay secretos por defecto en la configuración |

En el plano normativo, la lista de verificación (SEG-25) contrasta 14 exigencias de las leyes 19.628, 21.719, 20.584 y 21.663 con los resultados: **2 se cumplen, 4 se cumplen en parte y 8 no se cumplen**.

**Conclusión general:** la versión 2.0 de Cuidarte+ **no está en condiciones de tratar datos de salud en producción**. El ERS exige "pruebas de penetración sin hallazgos críticos", y el criterio de salida del plan impide recomendar el paso a producción con incidentes críticos abiertos. Se mantiene esta recomendación hasta que se corrijan los dos incidentes críticos y los once altos y se vuelva a ejecutar la batería completa de pruebas.

## 8.2 La calidad: funcionar no es lo mismo que cumplir

Los resultados muestran que la calidad de un software no se reduce a que "funcione". Tres ejemplos de esta versión:

- **Funciona, pero no cumple el requerimiento no funcional.** En la prueba de carga, el 100 % de las 120.068 verificaciones funcionales fueron correctas: el sistema no perdió datos ni falló. Aun así, el tiempo de respuesta (p95 de 1.030 ms) más que triplicó el umbral de 300 ms del ERS. Una prueba solo funcional habría aprobado esta versión.
- **Funciona, pero excluye a parte de sus usuarios.** La interfaz es correcta en tres navegadores y tres tamaños de pantalla, pero un paciente que entra desde un celular con conexión lenta espera más de 5 segundos, y los botones principales no alcanzan el contraste mínimo. Para un sistema cuyo público son en buena parte adultos mayores, eso es un defecto de calidad, no un detalle estético.
- **Funciona hoy, pero cuesta mantenerlo.** La aplicación no se construye desde un repositorio limpio en Windows. El defecto no afecta al usuario final, pero sí a cada persona o servidor que tenga que reconstruir el sistema para corregirlo, y por eso encarece todas las mejoras futuras.

Medir la calidad con un modelo explícito (ISO/IEC 25010) y umbrales del ERS permitió convertir impresiones en resultados verificables y priorizables.

## 8.3 La seguridad: lo que resiste y lo que se perdió

El control de acceso de la API es la fortaleza de esta versión. Ningún paciente pudo ver la ficha, los exámenes ni los documentos de otro paciente cambiando el identificador. Los tokens falsificados y sin firma fueron rechazados, la inyección SQL en el login no prosperó y el escaneo activo con OWASP ZAP no encontró vulnerabilidades altas.

Sin embargo, la seguridad de un sistema la define su eslabón más débil, y en esta versión ese eslabón está en las credenciales y en la protección de los datos:

- Las contraseñas se guardan en **texto plano**. Un respaldo filtrado o un acceso indebido a la base de datos entregaría directamente las credenciales de todos los usuarios.
- Las credenciales, los tokens y los datos clínicos viajan **sin cifrar** (solo HTTP), y los datos de salud se guardan **sin cifrar**.
- Los usuarios iniciales, **incluido el administrador, entran con la contraseña igual a su nombre de usuario**, y la API se conecta a la base de datos como **superusuario**: una sola falla daría control total de los datos.
- No hay cierre de sesión ni límite de intentos, por lo que una contraseña débil o un token robado dan acceso prolongado.

**Comparación con la versión anterior.** CreaLab informó que la versión 2.0 corrigió vulnerabilidades de la versión anterior. Las pruebas confirman una corrección: editar un examen ya no borra la nota clínica. Pero también muestran que **se perdieron controles que la versión anterior sí tenía**: el hash bcrypt de las contraseñas, la publicación por HTTPS, el cifrado de la nota clínica y un rol de base de datos con permisos mínimos. Esto explica que el inicio de sesión hoy responda en 18 ms frente a los 252 a 388 ms del ciclo anterior: no es una mejora de rendimiento, sino la ausencia del hash. Es la razón por la que cada versión debe volver a pasar por **todos** los controles, y no solo por los relacionados con lo que cambió.

## 8.4 El cumplimiento normativo como parte del proceso de desarrollo

Las leyes que rigen a Cuidarte+ no son un requisito que se revise al final: en este ciclo actuaron en cada etapa del proceso.

| Etapa | Cómo intervino la normativa | Ejemplo en Cuidarte+ |
|---|---|---|
| Requerimientos | Las leyes se traducen en requerimientos verificables | La Ley 20.584 exige conservar la ficha clínica íntegra; el ERS lo concreta como "eliminación lógica con confirmación" (RF-3.3) |
| Diseño de pruebas | La estrategia prioriza por riesgo legal | El acceso indebido a datos de salud (Ley 20.584, arts. 12 y 13) fue la prioridad 1 del plan, con casos dedicados al acceso entre pacientes |
| Ejecución | Las pruebas detectan incumplimientos concretos | FUN-05 mostró que la eliminación de exámenes es física: el antecedente clínico se pierde, en contra de la Ley 20.584 (INC-05) |
| Mantenimiento | La normativa cambia y el sistema debe adaptarse | La Ley 21.855 trasladó la vigencia de la Ley 21.719 al 15-10-2027; el plan incorpora una revisión normativa periódica y fija esa fecha como plazo para cerrar las brechas |

Hoy rige la Ley 19.628, y las brechas de protección de datos (credenciales en texto plano, sin TLS y datos de salud sin cifrar) ya incumplen su deber de cuidado sobre datos sensibles. Frente a la Ley 21.719, esas mismas brechas son las prioritarias antes del 15-10-2027, cuando la falta de medidas de seguridad sobre datos de salud quedará expuesta a sanciones elevadas y a la obligación de informar las vulneraciones. A su vez, la trazabilidad incompleta (no se registran las descargas de documentos ni los intentos fallidos de login) impediría saber qué datos se vieron afectados en una brecha, y con ello cumplir el deber de reportar incidentes que la Ley 21.663 impone a los prestadores de salud, que son los clientes de CreaLab.

La conclusión para el proceso es que **el cumplimiento se verifica igual que la calidad y la seguridad**: con requerimientos medibles, casos de prueba trazables a cada ley y evidencia registrada. La lista de verificación SEG-25 no es una opinión jurídica, sino el contraste de cada exigencia legal con los resultados de las pruebas.

## 8.5 Valor del proceso de pruebas y limitaciones

- **Automatización con evidencia.** El script de autorización ejecutó 14 casos y 92 solicitudes en 1,4 segundos, y la carga simuló 200 usuarios simultáneos, algo imposible de reproducir a mano. Cada resultado quedó registrado con su evidencia, de modo que CreaLab puede repetir las mismas pruebas después de cada corrección.
- **El juicio humano sigue siendo necesario.** El análisis estático reportó un XSS que resultó ser un falso positivo, y una primera medición de rendimiento web entregó tiempos irreales porque la caché del navegador no se vació. Ambos resultados se revisaron antes de informarse. La herramienta detecta, pero la persona valida.
- **Limitaciones.** No se ejecutó la prueba con usuarios mayores (CP-08) ni se probó Safari. Las pruebas de carga y de rendimiento web corrieron en el mismo equipo que la aplicación, y la herramienta de rendimiento web ya no evalúa el tamaño mínimo de fuente del ERS. Estas limitaciones quedan cubiertas en el plan de mantenimiento (apartado 7).

**En síntesis:** Cuidarte+ 2.0 separa correctamente los datos entre pacientes y funciona en los navegadores objetivo, pero todavía no protege las credenciales ni los datos de salud como lo exigen su ERS y la ley vigente. La hoja de ruta del apartado 7 ordena las correcciones para que el sistema pueda cumplir con la Ley 19.628 hoy y con la Ley 21.719 antes del 15-10-2027.
