$ErrorActionPreference = 'Stop'
$extensionFiles = @('manifest.json', 'background.js', 'toolbar.js', 'icon.js', 'bridge.js', 'core.js', 'comments.js', 'excel.js', 'pdf.js', 'app.html', 'app.js', 'styles.css', 'privacy.html', 'README.md', 'LICENSE', 'icons/icon-16.png', 'icons/icon-32.png', 'icons/icon-48.png', 'icons/icon-128.png')
$archivePath = Join-Path $PSScriptRoot 'SmartTeacher.zip'
foreach ($file in $extensionFiles) {
    if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot $file) -PathType Leaf)) { throw "Missing release file: $file" }
}
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path -LiteralPath $archivePath) { Remove-Item -LiteralPath $archivePath }
$archive = [System.IO.Compression.ZipFile]::Open($archivePath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($file in $extensionFiles) {
        [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, (Join-Path $PSScriptRoot $file), $file, [System.IO.Compression.CompressionLevel]::Optimal)
    }
} finally { $archive.Dispose() }
$archive = [System.IO.Compression.ZipFile]::OpenRead($archivePath)
try {
    $actual = @($archive.Entries | ForEach-Object { $_.FullName })
    if (Compare-Object ($extensionFiles | Sort-Object) ($actual | Sort-Object)) { throw 'Unexpected ZIP contents.' }
} finally { $archive.Dispose() }
Write-Output "Created and verified SmartTeacher.zip ($($extensionFiles.Count) allowlisted files)."
Get-FileHash -LiteralPath $archivePath -Algorithm SHA256
