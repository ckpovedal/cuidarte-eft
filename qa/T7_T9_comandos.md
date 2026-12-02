# T7 y T9 · Comandos de ejecución (autorización/API y OWASP ZAP)

> Preparado el 01-12-2026. Todavía no se ha ejecutado nada. Los comandos son de **PowerShell** y se ejecutan desde la raíz del repositorio, con Cuidarte+ levantado (`docker compose up -d`).
> Al terminar cada caso: guardar la evidencia en `evidencias/`, agregar la fila EJ en `registro_ejecuciones_<persona>.csv` (y un INC si corresponde) y escribir la entrada en `bitacora/BITACORA.md`.

## 0. Requisitos previos

1. **Datos de prueba** (§4.2 del diseño de casos):
   - FUN-02 creó el paciente B (`qa_paciente_b`, RUT 22222222-2).
   - **FUN-05 y FUN-06** deben crear un examen con un PDF ficticio para el paciente A (RUT 11111111-1).
   - Sin esos datos, SEG-10 queda Parcial y SEG-11 queda Bloqueado.
2. **Credenciales**, solo en `qa/.env`, que no se versiona:
   ```powershell
   Copy-Item qa/.env.example qa/.env
   notepad qa/.env        # completar las contraseñas de las 4 cuentas de prueba
   ```

## 1. T7 · Script de autorización (SEG-01 a 11, SEG-16, SEG-21 y CP-01)

```powershell
node --env-file=qa/.env --test qa/api-autorizacion.test.mjs
```

- **Duración:** menos de 1 minuto.
- **Evidencia:** `evidencias/AAAAMMDD_T7_api_autorizacion.json`. Guarda, por cada caso, el estado y cada solicitud con código esperado y obtenido, tiempo de respuesta y si hubo fuga de detalle interno. **No guarda tokens, contraseñas ni datos clínicos.**
- **Resumen en pantalla:** al final se imprime una línea por caso con su estado (Aprobado, Fallido, Parcial o Bloqueado) y el motivo. Esa tabla es la que se pega en el chat.
- **Efectos sobre los datos:**
  - El script es de solo lectura, salvo dos intentos que **deberían ser rechazados**: SEG-07 (el paciente intenta crear un examen) y SEG-16 (registro con contraseñas débiles).
  - Si el sistema los acepta, el caso queda Fallido y el script borra lo creado usando la cuenta de admin.
- **SEG-06:** la especificación OpenAPI no declara una ruta de cierre de sesión. El script prueba `POST /autenticacion/logout`, y la respuesta real es la que define el resultado.

## 2. SEG-12 · Acceso directo a documentos en `/files/documentos` (curl)

```powershell
# 1) ¿Qué archivos hay en la carpeta que se sirve como estática?
docker exec cuidarteplus-backend-et ls -la /app/uploads/documentos | Tee-Object evidencias/$(Get-Date -Format yyyyMMdd)_SEG-12_listado.txt

# 2) Por cada archivo listado (reemplazar <archivo>), pedirlo SIN sesión:
curl.exe -s -o NUL -w "%{http_code} %{content_type} %{size_download}\n" http://localhost:4445/files/documentos/<archivo>
```

- **Resultado esperado:** 401 o 403. Un **200 con contenido** confirma la hipótesis P1 y es **crítico**.
- **Si la carpeta está vacía:** registrar que los documentos no se guardan en disco y que la ruta estática no expone archivos. Quedan cubiertos por SEG-11. En la evidencia hay que dejar el listado vacío.

## 3. SEG-17 · Límite de intentos de inicio de sesión (curl)

Usar una cuenta **creada solo para esta prueba**: si el sistema la bloquea, no debe afectar a las demás.

```powershell
$u = 'qa_seg17'   # registrarla antes por /autenticacion/registro o desde la interfaz
1..15 | ForEach-Object {
  curl.exe -s -o NUL -w "%{http_code}\n" -X POST http://localhost:4445/autenticacion/login `
    -H "Content-Type: application/json" -d "{\`"nombre_usuario\`":\`"$u\`",\`"password\`":\`"Incorrecta-$_\`"}"
} | Tee-Object evidencias/$(Get-Date -Format yyyyMMdd)_SEG-17_intentos.txt
```

- **Resultado esperado:** después de N intentos fallidos aparece un 429 o un bloqueo temporal.
- **Si los 15 intentos devuelven 401:** el sistema no limita los intentos y el caso es Fallido (OWASP A07).

## 4. T9 · OWASP ZAP

**Imagen:** `ghcr.io/zaproxy/zaproxy:stable`, ya descargada. Su digest es el mismo que se verificó en la EP3:
`sha256:9624669db72f54d86c4b46a7064518bd9bf79d8c61a4c31befa9923489f328af`. Hay que comprobarlo antes de usarla:

```powershell
docker image inspect ghcr.io/zaproxy/zaproxy:stable --format '{{index .RepoDigests 0}}'
```

**Cómo llega ZAP a la aplicación:** ZAP corre en su propio contenedor, en la red por defecto de Docker, y alcanza la aplicación por los puertos publicados mediante `host.docker.internal`, igual que un usuario externo. **No** se conecta a la red `cuidarteplus-network`. Como la API de administración de ZAP no se publica en el host, la aplicación no puede alcanzarla, y así se evita el problema que detuvo los primeros intentos de la EP3.

```powershell
$IMG = 'ghcr.io/zaproxy/zaproxy@sha256:9624669db72f54d86c4b46a7064518bd9bf79d8c61a4c31befa9923489f328af'
$Z = "evidencias/$(Get-Date -Format yyyyMMdd)_SEG-13_zap"
New-Item -ItemType Directory -Force $Z | Out-Null
```

### 4.1 SEG-13 · Escaneo pasivo (Baseline), unos 3 minutos por objetivo

No ataca: recorre el sitio y analiza las respuestas (cabeceras, cookies, CSP, fuga de información).

```powershell
Get-Date -Format o | Out-File "$Z/inicio.txt"
# Frontend
docker run --rm -v "${PWD}/${Z}:/zap/wrk:rw" $IMG zap-baseline.py `
  -t http://host.docker.internal:3334 -m 2 -I `
  -r pasivo_frontend.html -J pasivo_frontend.json -w pasivo_frontend.md | Tee-Object "$Z/pasivo_frontend.log"
# API
docker run --rm -v "${PWD}/${Z}:/zap/wrk:rw" $IMG zap-baseline.py `
  -t http://host.docker.internal:4445 -m 2 -I `
  -r pasivo_api.html -J pasivo_api.json -w pasivo_api.md | Tee-Object "$Z/pasivo_api.log"
```

**Resumen para el chat:** `Select-String -Path "$Z/pasivo_*.md" -Pattern '^\| (High|Medium|Low|Informational)'`

### 4.2 SEG-14 · Escaneo activo autenticado, unos 20 minutos

⚠️ **Envía ataques reales y modifica datos.** Solo contra la instalación local y con un respaldo previo.

```powershell
# 1) Respaldo de la BD, FUERA del repositorio (contiene datos de prueba)
$PGU = (Get-Content .env | Select-String '^POSTGRES_USER=').ToString().Split('=')[1]; if (-not $PGU) { $PGU = 'postgres' }
docker exec cuidarteplus-postgres-et pg_dump -U $PGU -d cuidarteplus -Fc -f /tmp/antes_zap.dump
docker cp cuidarteplus-postgres-et:/tmp/antes_zap.dump "$env:USERPROFILE\antes_zap_$(Get-Date -Format yyyyMMdd_HHmm).dump"

# 2) Especificación para el escaneo: servidor apuntando a host.docker.internal
$spec = Get-Content BACKEND/src/openapi.json -Raw | ConvertFrom-Json
$spec.servers = @(@{ url = 'http://host.docker.internal:4445' })
$spec | ConvertTo-Json -Depth 100 | Set-Content "$Z/openapi_escaneo.json" -Encoding utf8
# (La especificación no trae ruta de logout, así que ZAP no puede revocar su propio token.)

# 3) Token del rol médico, solo en una variable de esta terminal (nunca en un archivo)
$cred = @{ nombre_usuario = 'medico'; password = (Read-Host 'Contraseña médico') } | ConvertTo-Json
$TOKEN = (Invoke-RestMethod -Method Post -Uri http://localhost:4445/autenticacion/login -ContentType 'application/json' -Body $cred).token

# 4) Escaneo activo (máximo 15 min de escaneo)
Get-Date -Format o | Out-File "$Z/inicio_activo.txt"
docker run --rm -v "${PWD}/${Z}:/zap/wrk:rw" `
  -e ZAP_AUTH_HEADER_VALUE="Bearer $TOKEN" -e ZAP_AUTH_HEADER_SITE="host.docker.internal" `
  $IMG zap-api-scan.py -t /zap/wrk/openapi_escaneo.json -f openapi -I `
  -z "-config scanner.maxScanDurationInMins=15" `
  -r activo.html -J activo.json -w activo.md | Tee-Object "$Z/activo.log"
Get-Date -Format o | Out-File "$Z/fin_activo.txt"

# 5) Borrar el token de la sesión
Remove-Variable TOKEN, cred
```

**Después del escaneo:**

- **Cómo resistieron los controles:** contar en la auditoría las acciones registradas durante el escaneo. Es el mismo indicador de la EP3, donde hubo 250 accesos denegados.
  ```powershell
  docker exec cuidarteplus-postgres-et psql -U $PGU -d cuidarteplus -c "SELECT split_part(accion, ':', 1) AS tipo, count(*) FROM auditoria WHERE created_at >= now() - interval '30 minutes' GROUP BY 1 ORDER BY 2 DESC;"
  ```
  Si la columna de fecha no se llama `created_at`, revisarla con `\d auditoria`.
- **Restaurar la BD**, si el escaneo dejó datos basura que afecten las pruebas siguientes: usar `pg_restore --clean` con el respaldo del paso 1.
- **Errores 500 en el reporte activo:** cruzarlos con SEG-21, que corresponde al incidente INC-13 de la EP3.

### 4.3 Antes de versionar la evidencia de ZAP

- Revisar que `activo.log` y los reportes **no contengan el token**. ZAP puede registrar la cabecera Authorization en los mensajes:
  ```powershell
  Select-String -Path "$Z/*" -Pattern 'Bearer ey' -List
  ```
  Si aparece, reemplazar el token por `Bearer [REDACTADO]` antes del commit.
- `openapi_escaneo.json` se puede versionar, porque no contiene secretos.

## 5. Comparación con la EP3 (para el apartado 6)

| | EP3 (23-11-2026) | EFT |
|---|---|---|
| Pasivo | 0 altas, 2 medias, 2 bajas, 62 reglas aprobadas | `[COMPLETAR]` |
| Activo | 0 altas, 1 media, 2 bajas, 119 reglas aprobadas, 250 accesos denegados | `[COMPLETAR]` |
| Autorización | 11/11 casos, 46 solicitudes | `[COMPLETAR]` |
