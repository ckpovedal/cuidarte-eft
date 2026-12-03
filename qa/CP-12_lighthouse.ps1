# CP-12 · Carga en móvil, accesibilidad y diseño responsivo con Lighthouse
# Requerimientos: NFR-PERF-2 (página principal < 2 s en conexión móvil promedio),
#                 NFR-USAB-1 (tipografía legible ≥ 12 px, contraste, controles grandes), NFR-COMPAT-2 (responsivo)
#
# Uso (desde la raíz del repositorio, con Cuidarte+ levantado; lo ejecuta la persona porque pide iniciar sesión):
#   .\qa\CP-12_lighthouse.ps1
# Requiere Lighthouse CLI vía npx (se descarga en la caché de npm, no en el proyecto) y Google Chrome.
#
# Funcionamiento: abre un Chrome con un perfil TEMPORAL y depuración remota (puerto 9222). Para las páginas con
# sesión, el script pausa para que la persona inicie sesión en esa ventana; Lighthouse mide sobre la misma sesión
# (--disable-storage-reset). Al final cierra Chrome y borra el perfil temporal.
# Móvil = emulación por defecto de Lighthouse (teléfono de gama media, 4G lento simulado). Escritorio = --preset=desktop.

param([string]$Frontend = 'http://localhost:3334', [string]$LighthouseVersion = '13.7.0', [switch]$Automatico)
# -Automatico: inicia sesión por la API con qa/.env (qa/cp12-sesion.mjs) en vez de pedirlo a la persona
function Abrir-Sesion([string]$rol) {
    if ($Automatico) { node --env-file=qa/.env qa/cp12-sesion.mjs $rol $puerto; if ($LASTEXITCODE -ne 0) { throw "No se pudo iniciar la sesión de $rol" }; Start-Sleep -Seconds 3 }
    else { Read-Host "`nEn la ventana de Chrome que se abrió, INICIA SESIÓN COMO $($rol.ToUpper()) (si hay otra sesión, ciérrala antes) y presiona Enter aquí" }
}

$ErrorActionPreference = 'Stop'
$chrome = @("$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
            "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { throw 'No se encontró Google Chrome.' }
if ($Frontend -notmatch '^http://(localhost|127\.0\.0\.1):\d+$') { throw 'Solo se mide la instalación local.' }

$fecha = Get-Date -Format 'yyyyMMdd'
$dir = "evidencias/${fecha}_CP-12_lighthouse"
New-Item -ItemType Directory -Force $dir | Out-Null
$perfil = Join-Path $env:TEMP "cp12-chrome-$(Get-Random)"
$puerto = 9222

"Fecha: $(Get-Date -Format 'yyyy-MM-dd HH:mm') | Chrome $((Get-Item $chrome).VersionInfo.ProductVersion) | Lighthouse $LighthouseVersion" |
    Out-File "$dir/contexto.txt" -Encoding utf8
"Contenedores en ejecución: $((docker ps --format '{{.Names}}') -join ', ')" | Out-File "$dir/contexto.txt" -Encoding utf8 -Append

$proc = Start-Process $chrome -PassThru -ArgumentList @("--remote-debugging-port=$puerto", "--user-data-dir=$perfil",
    '--no-first-run', '--no-default-browser-check', "$Frontend/login")
Start-Sleep -Seconds 3

function Medir([string]$rol, [string]$ruta, [string]$formato) {
    $nombre = "${rol}_$($ruta.Trim('/').Replace('/', '-'))_$formato"
    $salida = Join-Path $dir $nombre
    $argsLh = @('--yes', "lighthouse@$LighthouseVersion", "$Frontend$ruta", "--port=$puerto", '--disable-storage-reset',
              '--only-categories=performance,accessibility,best-practices,seo', '--output=json', '--output=html',
              "--output-path=$salida", '--quiet')
    if ($formato -eq 'escritorio') { $argsLh += '--preset=desktop' }
    if ($Automatico) { node --env-file=qa/.env qa/cp12-sesion.mjs cache $puerto | Out-Null }   # medición en frío
    Write-Host "  Midiendo $rol $ruta ($formato)..."
    & npx @argsLh
    if ($LASTEXITCODE -ne 0) { Write-Warning "Lighthouse falló en $ruta ($formato)" }
}

# 1) Página pública (la "página principal" de NFR-PERF-2 para un usuario sin sesión)
foreach ($f in 'movil', 'escritorio') { Medir 'publico' '/login' $f }

# 2) Paciente (público objetivo: adultos mayores, a menudo desde el celular)
Abrir-Sesion 'paciente'
foreach ($r in '/home', '/mis-resultados') { foreach ($f in 'movil', 'escritorio') { Medir 'paciente' $r $f } }

# 3) Médico
if ($Automatico) { node --env-file=qa/.env qa/cp12-sesion.mjs salir $puerto }; Abrir-Sesion 'medico'
foreach ($r in '/pacientes', '/examenes') { foreach ($f in 'movil', 'escritorio') { Medir 'medico' $r $f } }

Stop-Process -Id $proc.Id -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2
Remove-Item -Recurse -Force $perfil -ErrorAction SilentlyContinue

# ---------- Resumen (lo que se pega en el chat) ----------
# Nota: Lighthouse 13 ya no incluye las auditorías 'font-size' ni 'viewport'; se usa 'meta-viewport'.
$auditorias = 'color-contrast', 'label', 'button-name', 'link-name', 'target-size', 'meta-viewport', 'image-alt', 'html-has-lang'
$filas = foreach ($j in Get-ChildItem "$dir/*.report.json") {
    $r = Get-Content $j.FullName -Raw -Encoding UTF8 | ConvertFrom-Json
    $fila = [ordered]@{
        pagina        = $j.BaseName -replace '\.report$', ''
        rendimiento   = [math]::Round(100 * $r.categories.performance.score)
        accesibilidad = [math]::Round(100 * $r.categories.accessibility.score)
        buenas_pract  = [math]::Round(100 * $r.categories.'best-practices'.score)
        FCP_s         = [math]::Round($r.audits.'first-contentful-paint'.numericValue / 1000, 2)
        LCP_s         = [math]::Round($r.audits.'largest-contentful-paint'.numericValue / 1000, 2)
        TBT_ms        = [math]::Round($r.audits.'total-blocking-time'.numericValue)
        CLS           = [math]::Round($r.audits.'cumulative-layout-shift'.numericValue, 3)
        url_final     = $r.finalDisplayedUrl
    }
    $fallas = foreach ($a in $auditorias) { $x = $r.audits.$a; if ($x -and $x.score -ne $null -and $x.score -lt 1) { $a } }
    $fila.auditorias_fallidas = ($fallas -join ' ')
    [pscustomobject]$fila
}
$filas | Export-Csv "$dir/resumen.csv" -Delimiter ';' -NoTypeInformation -Encoding UTF8
$filas | Format-Table pagina, rendimiento, accesibilidad, LCP_s, FCP_s, TBT_ms, CLS, auditorias_fallidas -AutoSize | Out-String -Width 220

# Si url_final no es la ruta pedida (por ejemplo, volvió a /login), la sesión no estaba activa: repetir esa medición.
$filas | Where-Object { $_.pagina -notlike 'publico*' -and $_.url_final -like '*/login*' } |
    ForEach-Object { Write-Warning "$($_.pagina) terminó en /login: la sesión no estaba activa" }

# Los reportes no deben contener tokens de sesión
$tok = Get-ChildItem $dir -Recurse -File | Select-String -Pattern 'eyJ[\w-]{10,}\.[\w-]{10,}' -List
if ($tok) { Write-Warning "Hay posibles tokens en: $($tok.Filename -join ', '). Revisar antes del commit." } else { 'Revisión de tokens: sin coincidencias.' }
