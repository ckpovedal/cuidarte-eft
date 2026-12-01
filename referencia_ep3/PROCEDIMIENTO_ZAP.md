# Procedimiento OWASP ZAP usado en la EP3 (para adaptar en el EFT)

En la EP3 (23-11-2026) funcionó así, después de muchos intentos fallidos con redes aisladas. Ejecutar en **WSL**, con Docker.

## Idea clave

- **No conectar ZAP a la red de la aplicación.** Se escanea desde fuera, por el puerto publicado y con `--network host`, igual que un usuario externo.
- Antes de escanear, verificar que la aplicación no tenga salida de red, para que no pueda alcanzar la API de administración de ZAP. En la EP3 la app estaba en una red `internal: true`. **En el EFT hay que revisar `docker-compose.yml`:** si los contenedores tienen salida a internet, se documenta como riesgo residual o se usa una red `internal` en un override local.
- Imagen verificada: `ghcr.io/zaproxy/zaproxy@sha256:9624669db72f54d86c4b46a7064518bd9bf79d8c61a4c31befa9923489f328af`. Pesa cerca de 1,5 GB; pedir autorización antes de descargarla.

## Diferencias con el EFT

| | EP3 | EFT (adaptar) |
|---|---|---|
| Frontend | `https://localhost:18443` (Caddy con TLS) | `http://localhost:3333` (nginx, sin TLS) |
| API | mismo origen, con prefijo `/api` | `http://localhost:4445`, **sin prefijo** |
| Login | `POST /api/auth/login` | revisar `/autenticacion` en Swagger (`/docs`) |
| OpenAPI | `GET /api/openapi.json` | archivo `BACKEND/src/openapi.json` |
| SNI | hubo que agregar `default_sni` a Caddy | no aplica (sin TLS) |

## 1. Escaneo pasivo (Baseline), unos 3 minutos

```bash
Z="evidencias/zap_pasivo_$(date +%Y%m%d)"; mkdir -p "$Z" && chmod 777 "$Z"
IMG=ghcr.io/zaproxy/zaproxy@sha256:9624669db72f54d86c4b46a7064518bd9bf79d8c61a4c31befa9923489f328af
date -Is | tee "$Z/inicio.txt"
docker run --rm --network host -v "$PWD/$Z":/zap/wrk:rw $IMG \
  zap-baseline.py -t http://localhost:3333 -m 2 -I \
  -r reporte_zap.html -J reporte_zap.json -w reporte_zap.md 2>&1 | tee "$Z/ejecucion_zap.log"
```

- Baseline no ataca: recorre el sitio y analiza las respuestas (cabeceras, cookies, CSP, fuga de información). Solo cubre lo que ve sin sesión.
- Repetir con `-t http://localhost:4445` para la API.

## 2. Escaneo activo autenticado, unos 20 minutos

⚠️ Envía ataques reales y **modifica datos**. Solo contra la instalación local, con un respaldo previo de la BD.

1. Respaldo: `docker exec <contenedor-postgres> pg_dump -U <usuario> -d <bd> -Fc > ~/respaldo_antes_zap.dump`, fuera del repositorio.
2. Preparar la especificación: copiar `BACKEND/src/openapi.json`, **quitar la ruta de cierre de sesión** (si no, ZAP revoca su propio token) y fijar `servers` a `[{"url": "http://localhost:4445"}]`.
3. Obtener un token con una cuenta de prueba del rol médico mediante `curl` al login. Guardarlo solo en una variable de la terminal, nunca en un archivo.
4. Ejecutar:

```bash
docker run --rm --network host -v "$PWD/$Z":/zap/wrk:rw \
  -e ZAP_AUTH_HEADER_VALUE="Bearer $TOKEN" -e ZAP_AUTH_HEADER_SITE="localhost" \
  $IMG zap-api-scan.py -t /zap/wrk/openapi_escaneo.json -f openapi -I \
  -z "-config scanner.maxScanDurationInMins=15" \
  -r reporte_zap_activo.html -J reporte_zap_activo.json -w reporte_zap_activo.md \
  2>&1 | tee "$Z/ejecucion_zap_activo.log"
```

5. Revocar el token con logout y luego `unset TOKEN`.
6. Contar en la tabla de auditoría los accesos denegados durante el escaneo: demuestra que el control de acceso resistió.

## Resultados de la EP3, como punto de comparación

- Pasivo: 0 altas, 2 medias (CSP con comodín y `unsafe-inline`), 2 bajas (faltaban Permissions-Policy y COEP), 62 reglas aprobadas.
- Activo: 0 altas, 1 media (posible cadena de formato, probable falso positivo), 2 bajas (errores 500 ante entradas malformadas), 119 reglas aprobadas, 250 accesos denegados en la auditoría.
- Reportes completos: `referencia_ep3/zap/`.
