# SEG-22 · Análisis estático (SAST) y de dependencias (SCA)
# Requerimiento: NFR-SEG-5 · OWASP A03 (cadena de suministro) / A05 (inyección) · Hipótesis cruzada: P13
# Uso (desde la raíz del repositorio, en PowerShell):
#   .\qa\SEG-22_sast_sca.ps1            -> ejecuta npm audit y Semgrep
#   .\qa\SEG-22_sast_sca.ps1 -SoloAudit -> ejecuta solo npm audit (si Semgrep no está autorizado)
# No modifica el código ni instala dependencias del proyecto. Las evidencias quedan en evidencias/.

param([switch]$SoloAudit)

$ErrorActionPreference = 'Continue'
$fecha = Get-Date -Format 'yyyyMMdd'
$ev    = 'evidencias'

# --- 0. Versiones de las herramientas (se registran en la evidencia) ---
$versiones = "$ev/${fecha}_SEG-22_versiones.txt"
"Fecha: $(Get-Date -Format 'yyyy-MM-dd HH:mm')"   | Out-File $versiones -Encoding utf8
"node $(node -v) | npm $(npm -v)"                   | Out-File $versiones -Encoding utf8 -Append
"$(docker --version)"                               | Out-File $versiones -Encoding utf8 -Append

# --- 1. SCA: npm audit (lee package-lock.json; consulta el registro de npm) ---
foreach ($p in 'BACKEND','FRONTEND') {
    $base = "$ev/${fecha}_SEG-22_npm_audit_$($p.ToLower())"
    Push-Location $p
    npm audit --json        | Out-File "../$base.json"          -Encoding utf8   # detalle completo
    npm audit               | Out-File "../$base.txt"           -Encoding utf8   # legible, todas las dependencias
    npm audit --omit=dev    | Out-File "../${base}_prod.txt"    -Encoding utf8   # solo dependencias de producción
    Pop-Location

    $v = (Get-Content "$base.json" -Raw | ConvertFrom-Json).metadata.vulnerabilities
    "npm audit $p -> critical=$($v.critical) high=$($v.high) moderate=$($v.moderate) low=$($v.low) total=$($v.total)"
}

if ($SoloAudit) { return }

# --- 2. SAST: Semgrep con la imagen oficial de Docker (requiere autorización para descargarla) ---
$img = 'semgrep/semgrep:latest'
"semgrep $(docker run --rm $img semgrep --version)" | Out-File $versiones -Encoding utf8 -Append

$sg = "$ev/${fecha}_SEG-22_semgrep"
docker run --rm -v "${PWD}:/src" -w /src $img semgrep scan `
    --config p/javascript --config p/nodejsscan --config p/owasp-top-ten `
    --config p/react --config p/secrets `
    --metrics=off `
    --json-output="$sg.json" --text-output="$sg.txt" `
    BACKEND/src FRONTEND/src

# Resumen por severidad y por regla (esto es lo que se pega en el chat)
$r = (Get-Content "$sg.json" -Raw | ConvertFrom-Json).results
"Semgrep -> total=$($r.Count)"
$r | Group-Object { $_.extra.severity } | ForEach-Object { "  $($_.Name): $($_.Count)" }
$r | Group-Object check_id | Sort-Object Count -Descending |
     ForEach-Object { "  $($_.Count) x $($_.Name)" } | Select-Object -First 15
