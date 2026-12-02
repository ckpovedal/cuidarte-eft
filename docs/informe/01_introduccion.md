# 1. Introducción y contexto del sistema

> **Borrador de trabajo (IA, 01-12-2026). Pendiente de revisión por Carlos y Carla.**
> Fuentes: encargo del EFT (Caso B), ERS v2.0 (24-06-2026), código y `docker-compose.yml` entregados, e informe de la EP3. Los datos de arquitectura salen de los archivos de configuración; ninguna afirmación sobre el comportamiento en ejecución se da por verificada aquí (eso corresponde a los apartados 5 y 6).

## 1.1 La empresa y el sistema

CreaLab SpA es una empresa especializada en soluciones tecnológicas para pymes. Desarrolla **Cuidarte+**, una plataforma web que permite a clínicas y centros médicos gestionar la información de sus pacientes y visualizar los resultados de sus exámenes médicos. Como la plataforma trata datos de salud, que la Ley N.º 19.628 califica como **datos sensibles**, la organización enfrenta exigencias crecientes de seguridad, privacidad y cumplimiento regulatorio. Esas exigencias aumentan desde el 1 de diciembre de 2026, fecha en que entra en vigencia la Ley N.º 21.719 de protección de datos personales.

Durante el semestre, el equipo ejecutó el control de calidad de una versión anterior de Cuidarte+ (evaluaciones EP1 a EP3). Para este examen, CreaLab entregó una **versión nueva** con tres tipos de cambios:

- **Nuevas funcionalidades:**
  - Autorregistro de usuarios (RF-2.1).
  - Gestión de usuarios por el administrador (RF-2.6 a 2.8).
  - Varios archivos por examen.
  - Acceso a los exámenes a través del registro del paciente (NFR-USAB-4).
- **Corrección de vulnerabilidades** detectadas en la versión anterior.
- **Control de acceso por roles más estricto.**

Estos cambios exigen una nueva iteración del proceso de calidad y seguridad, que es el objeto de este informe.

## 1.2 Objetivos del sistema

Según el ERS v2.0, Cuidarte+ debe:

1. Permitir a los **médicos** registrar y gestionar pacientes y exámenes médicos, con sus documentos clínicos (RF-2.2 a 2.5, RF-3 y RF-4.3).
2. Permitir a los **pacientes** visualizar y descargar sus propios exámenes y documentos (RF-4.1 y 4.2).
3. Permitir a los **administradores** supervisar, auditar y administrar los usuarios y los datos del sistema (RF-2.6 a 2.8 y RF-5).
4. Garantizar el **cumplimiento de la normativa de protección de datos** y de los estándares de seguridad (NFR-SEG-1 a 9).
5. Ser **accesible desde computadores, tablets y teléfonos móviles**, con especial atención a los adultos mayores, que son una parte importante de los usuarios finales (NFR-USAB y NFR-COMPAT).

| Módulo | Función | Riesgo principal | Requerimientos |
|---|---|---|---|
| Autenticación | Inicio y cierre de sesión con token JWT | Suplantación y acceso indebido | RF-1, NFR-SEG-2 y 9 |
| Registro y gestión de usuarios | Autorregistro como paciente; el administrador edita roles y elimina cuentas | Asignación indebida de privilegios | RF-2.1, RF-2.6 a 2.8 |
| Gestión de pacientes | Búsqueda, creación, edición y eliminación | Exposición o alteración de datos personales | RF-2.2 a 2.5 |
| Exámenes médicos y documentos | Registro de exámenes con documentos adjuntos (PDF con datos sensibles) | Acceso a documentos ajenos; pérdida de la ficha clínica | RF-3, RF-4 |
| Auditoría | Registro de acciones críticas y alertas de seguridad | Acciones sin trazabilidad | RF-5.1, NFR-SEG-6 |

Roles (ERS 2.3): **administrador**, **médico**, **paciente** y **visitante anónimo**, que solo accede al registro. Cada usuario pertenece a una o más empresas.

## 1.3 Arquitectura

### Arquitectura especificada (ERS v2.0, capítulo 4)

Aplicación web en tres capas:

- **Frontend:** React con Material UI y Tailwind.
- **Backend:** API REST en Node.js con Express, con autenticación mediante JWT.
- **Base de datos:** PostgreSQL.

El ERS exige **TLS en todas las comunicaciones**: HTTPS entre el navegador y la API, y TLS entre la API y la base de datos. También exige almacenar los documentos en un *storage* interno referenciado desde la base de datos.

### Arquitectura entregada (versión evaluada)

```mermaid
flowchart LR
    U["Navegador<br/>(médico, paciente, admin)"]
    subgraph Docker["Docker Compose · red cuidarteplus-network"]
        F["cuidarteplus-frontend-et<br/>React 19 + Vite + MUI + Tailwind<br/>servido por nginx<br/>puerto host 3334"]
        B["cuidarteplus-backend-et<br/>Node.js + Express 4<br/>JWT · yup · multer<br/>Swagger en /docs<br/>puerto host 4445"]
        D[("cuidarteplus-postgres-et<br/>PostgreSQL 15<br/>puerto host 15443")]
        S[["Volumen BACKEND/uploads<br/>documentos clínicos"]]
    end
    U -- "HTTP" --> F
    U -- "HTTP · API REST + JWT" --> B
    B -- "SQL (pg)" --> D
    B --- S
```

*Figura 1. Arquitectura de la versión entregada, según `docker-compose.yml`, los Dockerfile y el código fuente. Para el informe en Word se debe exportar como imagen, por ejemplo desde mermaid.live.*

| Capa | Tecnología | Detalle de la versión entregada |
|---|---|---|
| Frontend | React 19, Vite, Material UI 7, Tailwind, axios, react-router 7 | SPA compilada y servida por nginx en el contenedor `cuidarteplus-frontend-et` |
| Backend | Node.js, Express 4.19, jsonwebtoken 9, pg 8, yup, multer, swagger-ui-express | Rutas sin prefijo `/api`: `/autenticacion`, `/usuarios`, `/pacientes`, `/examenes`, `/documentos`, `/tipo-examen`, `/auditoria` y `/roles`. Documentación OpenAPI en `/docs` |
| Base de datos | PostgreSQL 15 (alpine) | Se inicializa desde `BACKEND/sql/dump-cuidarteplus.sql`, con datos semilla y usuarios de prueba por rol |
| Documentos | Volumen de Docker `BACKEND/uploads` | Archivos servidos también como estáticos en `/files/documentos` |
| Despliegue | Docker Compose, 3 contenedores | Puertos y secretos configurados en el archivo `.env` (no versionado) |

**Diferencias entre lo especificado y lo entregado, a verificar con pruebas:**

| Diferencia observada en la configuración | Requerimiento | Caso que la verifica |
|---|---|---|
| Los puertos publicados son HTTP; no hay proxy TLS en el `docker-compose.yml` | NFR-SEG-1 | SEG-18 |
| Los puertos de los 3 servicios, incluida la base de datos, se publican en el host | Configuración segura | SEG-19 (**ejecutado**: EJ-001, INC-01) |
| Los documentos se sirven además como archivos estáticos en `/files/documentos` | NFR-SEG-4; RF-4.4 | SEG-12 |

Estas diferencias orientan la estrategia por riesgo del plan de pruebas (apartado 3). Su confirmación y su severidad se informan en los apartados 5 y 6.

## 1.4 Propósito y estructura del informe

Este informe documenta una **nueva iteración del control de calidad, seguridad y cumplimiento normativo** sobre la versión entregada. Responde dos preguntas:

1. ¿Cumple la versión nueva los requerimientos del ERS v2.0?
2. ¿Quedaron efectivamente corregidos los incidentes detectados en la EP3?

Estructura:

- **Apartado 2:** clasifica los requerimientos.
- **Apartado 3:** ajusta el plan de pruebas.
- **Apartado 4:** presenta los 40 casos diseñados.
- **Apartados 5 y 6:** registran la ejecución, las evidencias y el análisis de los hallazgos.
- **Apartado 7:** propone mejoras y un plan de mantenimiento, con el diagrama de controles automatizados.
- **Apartado 8:** concluye sobre el grado de cumplimiento.
- **Apartado 9:** reúne los anexos.
