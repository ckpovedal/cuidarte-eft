# CP-07 · Carga CRUD con k6 (NFR-PERF-1: p95 < 300 ms; NFR-PERF-3: 200 usuarios concurrentes)
# Uso, desde la raíz del repositorio y con Cuidarte+ levantado:
#   .\qa\CP-07_carga.ps1 -Perfil humo     -> 5 usuarios por 30 s (comprueba que el script funciona)
#   .\qa\CP-07_carga.ps1 -Perfil carga    -> rampa a 200 usuarios, meseta de 5 min (unos 7 min en total)
# Pide las credenciales sin mostrarlas en pantalla; no quedan guardadas en ningún archivo.

param(
    [ValidateSet('humo','carga')] [string]$Perfil = 'humo',
    [int]$Usuarios = 200,
    [string]$Meseta = '5m'
)

function Read-Secreto([string]$texto) {
    $s = Read-Host $texto -AsSecureString
    [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))
}

# Credenciales: primero qa/.env (mismo archivo del script de autorización, ignorado por git); si no, se piden
if (Test-Path 'qa/.env') {
    $qa = @{}
    Get-Content 'qa/.env' | Where-Object { $_ -match '^\s*([A-Z_]+)\s*=\s*(.*)$' } | ForEach-Object { $qa[$matches[1]] = $matches[2].Trim() }
    if (-not $env:CP07_MEDICO_USER -and $qa.QA_MEDICO_USER) { $env:CP07_MEDICO_USER = $qa.QA_MEDICO_USER }
    if (-not $env:CP07_MEDICO_PASS -and $qa.QA_MEDICO_PASS -and $qa.QA_MEDICO_PASS -ne 'CAMBIAR') { $env:CP07_MEDICO_PASS = $qa.QA_MEDICO_PASS }
    if (-not $env:CP07_ADMIN_USER  -and $qa.QA_ADMIN_USER)  { $env:CP07_ADMIN_USER  = $qa.QA_ADMIN_USER }
    if (-not $env:CP07_ADMIN_PASS  -and $qa.QA_ADMIN_PASS -and $qa.QA_ADMIN_PASS -ne 'CAMBIAR') { $env:CP07_ADMIN_PASS = $qa.QA_ADMIN_PASS }
}
if (-not $env:CP07_MEDICO_USER) { $env:CP07_MEDICO_USER = Read-Host 'Usuario médico' }
if (-not $env:CP07_MEDICO_PASS) { $env:CP07_MEDICO_PASS = Read-Secreto 'Contraseña médico' }
if (-not $env:CP07_ADMIN_USER)  { $env:CP07_ADMIN_USER  = Read-Host 'Usuario admin' }
if (-not $env:CP07_ADMIN_PASS)  { $env:CP07_ADMIN_PASS  = Read-Secreto 'Contraseña admin' }

$env:BASE_URL       = 'http://localhost:4445'
$env:CP07_PERFIL    = $Perfil
$env:CP07_TOTAL_VUS = "$Usuarios"
$env:CP07_DURATION  = $Meseta

$fecha = Get-Date -Format 'yyyyMMdd'
$base  = "evidencias/${fecha}_CP-07_k6_$Perfil"

# Contexto de la medición (afecta la validez de los tiempos)
"Fecha: $(Get-Date -Format 'yyyy-MM-dd HH:mm') | perfil=$Perfil usuarios=$Usuarios meseta=$Meseta" | Out-File "$base.contexto.txt" -Encoding utf8
"$(k6 version)"                                                    | Out-File "$base.contexto.txt" -Encoding utf8 -Append
"Contenedores en ejecución: $((docker ps -q | Measure-Object).Count)" | Out-File "$base.contexto.txt" -Encoding utf8 -Append
docker ps --format '{{.Names}}'                                    | Out-File "$base.contexto.txt" -Encoding utf8 -Append

# Ejecución: el resumen legible queda en .txt y el detalle en .json
cmd /c "k6 run --include-system-env-vars --summary-export $base.json qa\cp07-crud-load.k6.js > $base.txt 2>&1"
$codigo = $LASTEXITCODE

# El resumen JSON de k6 incluye setup_data con los tokens de sesión: se tapan antes de guardar la evidencia
if (Test-Path "$base.json") {
    $j = Get-Content "$base.json" -Raw | ConvertFrom-Json
    if ($j.setup_data) { foreach ($p in 'medico','admin') { if ($j.setup_data.$p) { $j.setup_data.$p = '[REDACTADO]' } } }
    [IO.File]::WriteAllText((Join-Path $PWD "$base.json"), ($j | ConvertTo-Json -Depth 50), (New-Object Text.UTF8Encoding $false))
}

# Resumen para pegar en el chat (sin tokens ni contraseñas)
Get-Content "$base.txt" | Select-String 'THRESHOLDS' -Context 0,40 | ForEach-Object { $_.Line; $_.Context.PostContext }
Get-Content "$base.txt" | Select-String 'checks|http_req_duration\.|http_req_failed|vus_max|iterations|Limpieza' | ForEach-Object { $_.Line.Trim() }
"Código de salida de k6: $codigo (0 = umbrales cumplidos; 99 = algún umbral no se cumplió)"

# Limpia las credenciales de la sesión
Remove-Item Env:CP07_MEDICO_PASS, Env:CP07_ADMIN_PASS -ErrorAction SilentlyContinue
