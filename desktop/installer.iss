#ifndef AppVersion
  #define AppVersion "1.0.0"
#endif
#define Root AddBackslash(SourcePath) + ".."

[Setup]
AppId={{0C6ED302-DCE8-4E91-989D-97BB4BA961A6}
AppName=ChefControl
AppVersion={#AppVersion}
AppPublisher=ChefControl
DefaultDirName={localappdata}\Programs\ChefControl
DefaultGroupName=ChefControl
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
OutputDir={#Root}\dist
OutputBaseFilename=ChefControl-Setup-{#AppVersion}-Windows-x64
SetupIconFile={#Root}\build\chefcontrol.ico
UninstallDisplayIcon={app}\ChefControl.exe
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
AppMutex=ChefControl.Desktop
CloseApplications=no
RestartApplications=no
DisableProgramGroupPage=yes
InfoBeforeFile={#Root}\desktop\installation.txt

[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Tasks]
Name: "desktopicon"; Description: "Criar atalho na área de trabalho"; GroupDescription: "Atalhos:"

[Files]
Source: "{#Root}\dist\ChefControl\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "{#Root}\.build-tools\MicrosoftEdgeWebView2RuntimeInstallerX64.exe"; Flags: dontcopy

[Icons]
Name: "{group}\ChefControl"; Filename: "{app}\ChefControl.exe"
Name: "{autodesktop}\ChefControl"; Filename: "{app}\ChefControl.exe"; Tasks: desktopicon
Name: "{group}\Dados do ChefControl"; Filename: "{localappdata}\ChefControl"

[Run]
Filename: "{app}\ChefControl.exe"; Description: "Abrir ChefControl"; Flags: nowait postinstall skipifsilent

[Code]
function RuntimeVersion(RootKey: Integer; Key: String): Boolean;
var Version: String;
begin
  Result := RegQueryStringValue(RootKey, Key, 'pv', Version) and
    (Version <> '') and (Version <> '0.0.0.0');
end;

function HasWebView2: Boolean;
var Key: String;
begin
  Key := 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';
  Result := RuntimeVersion(HKCU, Key) or RuntimeVersion(HKLM32, Key) or RuntimeVersion(HKLM64, Key);
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
var Code: Integer;
begin
  Result := '';
  if not HasWebView2 then begin
    ExtractTemporaryFile('MicrosoftEdgeWebView2RuntimeInstallerX64.exe');
    if not Exec(ExpandConstant('{tmp}\MicrosoftEdgeWebView2RuntimeInstallerX64.exe'),
      '/silent /install', '', SW_HIDE, ewWaitUntilTerminated, Code) then begin
      Result := 'Não foi possível instalar o Microsoft Edge WebView2 Runtime.';
      Exit;
    end;
    if not HasWebView2 then
      Result := 'O WebView2 Runtime não está disponível. Reinicie o Windows e execute o instalador novamente.';
  end;
end;
