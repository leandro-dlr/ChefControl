param(
    [string]$Version = '1.0.0',
    [switch]$SkipDependencies
)
$ErrorActionPreference = 'Stop'
if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw 'Use uma versao no formato 1.0.0.' }
$projectRoot = Split-Path -Parent $PSScriptRoot
$python = Join-Path $projectRoot 'chef-control-back/.venv/Scripts/python.exe'

function Assert-Exit([string]$Step) {
    if ($LASTEXITCODE -ne 0) { throw "Falha em $Step (codigo $LASTEXITCODE)." }
}

Push-Location $projectRoot
try {
    if (-not (Test-Path -LiteralPath $python)) {
        & python -m venv chef-control-back/.venv
        Assert-Exit 'criacao do ambiente Python'
    }
    if (-not $SkipDependencies) {
        & $python -m pip install -r desktop/requirements.txt
        Assert-Exit 'dependencias Python'
        Push-Location chef-control-front
        try { & npm.cmd ci; Assert-Exit 'dependencias frontend' } finally { Pop-Location }
    }
    & "$PSScriptRoot/get-windows-build-tools.ps1"
    $previousApiUrl = $env:VITE_API_URL
    $env:VITE_API_URL = '/api'
    Push-Location chef-control-front
    try { & npm.cmd run build; Assert-Exit 'build da interface' }
    finally { Pop-Location; $env:VITE_API_URL = $previousApiUrl }
    & node desktop/generate-icon.mjs
    Assert-Exit 'icone'
    & $python -c "from PIL import Image; Image.open('build/chefcontrol.png').save('build/chefcontrol.ico', sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])"
    Assert-Exit 'icone Windows'
    & $python -m PyInstaller --noconfirm --clean --distpath dist --workpath build/pyinstaller desktop/ChefControl.spec
    Assert-Exit 'empacotamento'

    $smokeDir = Join-Path $projectRoot ('build/smoke-' + [guid]::NewGuid().ToString('N'))
    $exe = Join-Path $projectRoot 'dist/ChefControl/ChefControl.exe'
    $process = Start-Process -FilePath $exe -ArgumentList @('--smoke-test', "--data-dir=`"$smokeDir`"") -WindowStyle Hidden -Wait -PassThru
    if ($process.ExitCode -ne 0 -or -not (Test-Path -LiteralPath (Join-Path $smokeDir 'smoke-result.json'))) {
        throw "O aplicativo empacotado falhou na verificacao. Consulte $smokeDir/chefcontrol.log."
    }
    $process = Start-Process -FilePath $exe -ArgumentList @('--smoke-ui', "--data-dir=`"$smokeDir`"") -WindowStyle Hidden -Wait -PassThru
    if ($process.ExitCode -ne 0 -or -not (Test-Path -LiteralPath (Join-Path $smokeDir 'smoke-ui-result.json'))) {
        throw "A janela nativa falhou na verificacao. Consulte $smokeDir/chefcontrol.log."
    }
    & '.build-tools/InnoSetup/ISCC.exe' /Q "/DAppVersion=$Version" desktop/installer.iss
    Assert-Exit 'instalador'
    $installer = Join-Path $projectRoot "dist/ChefControl-Setup-$Version-Windows-x64.exe"
    (Get-FileHash -LiteralPath $installer -Algorithm SHA256).Hash | Set-Content -LiteralPath "$installer.sha256" -Encoding ascii
    Write-Host "Instalador gerado: $installer"
} finally { Pop-Location }
