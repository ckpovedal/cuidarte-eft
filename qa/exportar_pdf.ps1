# Abre el Word generado por qa/armar_word.mjs, actualiza el índice, lo guarda
# y exporta el PDF de entrega (formato del encargo: ET_SECCION_GRUPO_X.pdf).
# Requiere Microsoft Word instalado. La ventana de Word aparece mientras corre: no cerrarla.
# Uso: .\qa\exportar_pdf.ps1 [-Grupo X] [-Seccion 003V]
#
# Por qué está armado así (Word 16.0 en este equipo):
# - Las llamadas de guardado (SaveAs2/Save) hechas desde el mismo proceso que inició Word
#   no vuelven nunca, aunque no haya ningún diálogo. Hechas desde otro proceso que se conecta
#   a esa instancia (GetActiveObject), funcionan. Por eso este script abre Word y delega el
#   guardado y la exportación a un trabajo en segundo plano (otro proceso).
# - Word no guarda en su lugar el archivo que genera la librería docx: se guarda una copia
#   (que Word normaliza) y esa copia reemplaza al original.
# - Al cerrarse después de exportar, Word suele cortar la conexión (RPC_E_DISCONNECTED);
#   el PDF ya está escrito, así que ese error se ignora.
param([string]$Grupo = "X", [string]$Seccion = "003V", [int]$TiempoMaximo = 240)

$ErrorActionPreference = "Stop"
$raiz = Split-Path -Parent $PSScriptRoot
$docx = Join-Path $raiz "docs\entrega\Informe_EFT_Cuidarte.docx"
$tmp = Join-Path $raiz "docs\entrega\~normalizado.docx"
$pdf = Join-Path $raiz ("docs\entrega\ET_{0}_GRUPO_{1}.pdf" -f $Seccion, $Grupo)
if (-not (Test-Path $docx)) { throw "No existe $docx; ejecute antes: node qa/armar_word.mjs" }
# Con otro Word abierto, GetActiveObject podría conectarse a esa instancia (y a un documento ajeno).
if (Get-Process WINWORD -ErrorAction SilentlyContinue) { throw "Cierre todas las ventanas de Word antes de ejecutar este script" }
foreach ($f in $tmp, $pdf) { if (Test-Path $f) { Remove-Item $f -Force } }

# 1. Este proceso inicia Word y abre el documento en solo lectura.
$word = New-Object -ComObject Word.Application
$pidWord = (Get-Process WINWORD | Sort-Object StartTime -Descending | Select-Object -First 1).Id
$word.Visible = $true
$word.DisplayAlerts = 0
[void]$word.Documents.Open($docx, $false, $true, $false)

# 2. Otro proceso se conecta a esa instancia, guarda, actualiza el índice y exporta.
$trabajo = Start-Job -ArgumentList $tmp, $pdf -ScriptBlock {
    param($tmp, $pdf)
    $w = [Runtime.InteropServices.Marshal]::GetActiveObject("Word.Application")
    $fondo = $w.Options.BackgroundSave
    $w.Options.BackgroundSave = $false
    $d = $w.Documents.Item(1)
    $d.SaveAs2($tmp, 16)   # 16 = wdFormatDocumentDefault (.docx)
    foreach ($t in $d.TablesOfContents) { $t.Update() }
    $d.Save()
    "Páginas: {0}" -f $d.ComputeStatistics(2)
    # 17 = PDF; calidad de impresión; todo el documento; solo contenido; propiedades; IRM;
    # 1 = marcadores desde los títulos; etiquetas de estructura; fuentes en mapa de bits; sin PDF/A
    $d.ExportAsFixedFormat($pdf, 17, $false, 0, 0, 1, 1, 0, $true, $true, 1, $true, $true, $false)
    try { $w.Options.BackgroundSave = $fondo; $d.Close($false); $w.Quit() } catch { }
}
$terminado = Wait-Job $trabajo -Timeout $TiempoMaximo
$salida = Receive-Job $trabajo -ErrorAction SilentlyContinue
Remove-Job $trabajo -Force
try { [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($word) } catch { }
Start-Sleep -Seconds 2
Get-Process -Id $pidWord -ErrorAction SilentlyContinue | Stop-Process -Force   # solo la instancia de este script

if (-not $terminado) { throw "Word no terminó en $TiempoMaximo s" }
if (-not (Test-Path $pdf) -or -not (Test-Path $tmp)) { throw "Word no generó el PDF o la copia del documento" }
# Word puede tardar unos segundos en soltar el archivo: se reintenta, y el original se
# reemplaza solo cuando la copia se pudo leer completa (nunca se borra antes).
for ($i = 0; $i -lt 30; $i++) {
    try {
        [IO.File]::Copy($tmp, $docx, $true)
        Remove-Item $tmp -Force
        break
    } catch { Start-Sleep -Seconds 1 }
}
if (Test-Path $tmp) { throw "No se pudo reemplazar $docx; la versión actualizada quedó en $tmp" }
Get-ChildItem (Split-Path $docx) -Filter '~$*' -Force | Remove-Item -Force -ErrorAction SilentlyContinue

$salida
"Word actualizado: $docx"
"PDF generado: $pdf ({0:N0} KB)" -f ((Get-Item $pdf).Length / 1KB)
