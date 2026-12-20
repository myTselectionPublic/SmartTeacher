$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
node (Join-Path $PSScriptRoot 'verify-release.mjs')
if ($LASTEXITCODE) { throw 'Rebuild SmartTeacher.zip first.' }
$version = (Get-Content -Raw (Join-Path $root 'manifest.json') | ConvertFrom-Json).version
$files = @(
    'SmartTeacher.zip', 'store/SUBMISSION.md', 'store/VALIDATION.md',
    'store-assets/store-icon-128.png', 'store-assets/promo-440x280.png',
    'store-assets/marquee-1400x560.png', 'store-assets/01-scoring-1280x800.png',
    'store-assets/02-class-overview-1280x800.png', 'store-assets/03-comments-1280x800.png',
    'store-assets/04-graph-1280x800.png', 'store-assets/05-subjects-1280x800.png'
)
$folder = New-Item -ItemType Directory -Force -Path (Join-Path $root 'dist')
$target = Join-Path $folder.FullName "SmartTeacher-$version-store-kit.zip"
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$stream = [System.IO.File]::Create($target)
try {
    $zip = [System.IO.Compression.ZipArchive]::new($stream, [System.IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($name in $files) {
            [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $root $name), $name)
        }
    } finally { $zip.Dispose() }
} finally { $stream.Dispose() }
$zip = [System.IO.Compression.ZipFile]::OpenRead($target)
try {
    if (Compare-Object $files $zip.Entries.FullName) { throw 'Unexpected store kit contents.' }
    foreach ($entry in $zip.Entries) {
        $inputStream = $entry.Open()
        try {
            $expected = Get-FileHash -LiteralPath (Join-Path $root $entry.FullName)
            if ((Get-FileHash -InputStream $inputStream).Hash -ne $expected.Hash) { throw $entry.FullName }
        } finally { $inputStream.Dispose() }
    }
} finally { $zip.Dispose() }
Write-Output "Verified $target. Extract the kit and upload only SmartTeacher.zip as the extension."
