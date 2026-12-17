$ErrorActionPreference = 'Stop'
$extensionFiles = @('manifest.json', 'background.js', 'toolbar.js', 'bridge.js', 'core.js', 'comments.js', 'excel.js', 'app.html', 'app.js', 'styles.css', 'README.md')
$extensionPaths = $extensionFiles | ForEach-Object { Join-Path $PSScriptRoot $_ }
$archivePath = Join-Path $PSScriptRoot 'SmartTeacher.zip'
Compress-Archive -LiteralPath $extensionPaths -DestinationPath $archivePath -Force -ErrorAction Stop
if (-not (Test-Path -LiteralPath $archivePath)) { throw 'The extension ZIP could not be created.' }
Write-Output 'Created SmartTeacher.zip (extension files and instructions only).'
