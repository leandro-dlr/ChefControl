$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$projectRoot = Split-Path -Parent $PSScriptRoot
$toolsDir = Join-Path $projectRoot '.build-tools'
New-Item -ItemType Directory -Path $toolsDir -Force | Out-Null

function Get-SignedTool([string]$Url, [string]$Destination, [string]$Publisher) {
    if (-not (Test-Path -LiteralPath $Destination)) {
        $downloadPath = "$Destination.partial.exe"
        Invoke-WebRequest -Uri $Url -OutFile $downloadPath -UseBasicParsing
        $downloadSignature = Get-AuthenticodeSignature -LiteralPath $downloadPath
        if ($downloadSignature.Status -ne 'Valid' -or $downloadSignature.SignerCertificate.Subject -notlike "*$Publisher*") {
            throw "Assinatura digital invalida para $downloadPath."
        }
        Move-Item -LiteralPath $downloadPath -Destination $Destination
    }
    $signature = Get-AuthenticodeSignature -LiteralPath $Destination
    if ($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notlike "*$Publisher*") {
        throw "Assinatura digital invalida para $Destination. Baixe novamente do fornecedor oficial."
    }
}

$compiler = Join-Path $toolsDir 'InnoSetup/ISCC.exe'
if (-not (Test-Path -LiteralPath $compiler)) {
    $innoInstaller = Join-Path $toolsDir 'innosetup-7.1.1-x64.exe'
    Get-SignedTool 'https://github.com/jrsoftware/issrc/releases/download/is-7_1_1/innosetup-7.1.1-x64.exe' $innoInstaller 'Pyrsys B.V.'
    $innoDir = Join-Path $toolsDir 'InnoSetup'
    $process = Start-Process -FilePath $innoInstaller -ArgumentList @('/PORTABLE=1', '/CURRENTUSER', '/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', '/SP-', "/DIR=`"$innoDir`"") -WindowStyle Hidden -Wait -PassThru
    if ($process.ExitCode -ne 0 -or -not (Test-Path -LiteralPath $compiler)) {
        throw "Falha ao preparar o compilador Inno Setup: $($process.ExitCode)"
    }
}

# The full Microsoft installer is embedded so installing ChefControl also works offline.
Get-SignedTool 'https://go.microsoft.com/fwlink/?linkid=2124701' (Join-Path $toolsDir 'MicrosoftEdgeWebView2RuntimeInstallerX64.exe') 'Microsoft Corporation'
Write-Host 'Ferramentas de empacotamento prontas.'
