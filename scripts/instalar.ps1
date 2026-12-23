<#
  INSTALADOR DO DARK AUTOMATE (pasta de destino, modo portátil)

  Leva para a pasta escolhida:
    1) o app (a pasta win-unpacked: executável, recursos, workflows, ffmpeg, plugins) — sem os backups *.bak;
    2) os dados do app numa pasta FilmForgeData ao lado do executável: configurações (chaves cifradas para a pasta),
       BIBLIOTECA (personagens, histórias, kits, dobras), SKILLS, rotas, agentes, canais, plugins, banco e os workflows
       do ComfyUI — pelo próprio app (--export-portable), a partir do perfil que está em uso neste PC;
    3) as ferramentas da pasta de trabalho que viajam (yt-dlp etc.; ambientes Python *venv* ficam: são do PC).
  Com a pasta FilmForgeData ao lado, o app abre em modo portátil: copie a pasta para outro PC ou pendrive e tudo vem junto.

  Uso:
    Instalar.cmd                              (pergunta a pasta)
    Instalar.cmd D:\Apps                      (instala em D:\Apps\Dark Automate)
    powershell -File instalar.ps1 -Destino D:\Apps [-AtualizarDados] [-CopiarProjetos] [-SemAtalho]

    -AtualizarDados  destino que já tem FilmForgeData: exporta de novo o perfil deste PC (sem isso, os dados de lá ficam)
    -CopiarProjetos  copia também os projetos (podem ter muitos GB); sem isso, o app instalado usa a pasta de projetos atual
    -SemAtalho       não cria o atalho na Área de Trabalho
  Todos os caminhos são relativos à pasta deste script.
#>
param(
  [string]$Destino,
  [switch]$AtualizarDados,
  [switch]$CopiarProjetos,
  [switch]$SemAtalho
)
$ErrorActionPreference = 'Stop'
$Exe = 'Dark Automate.exe'
$Here = Split-Path -Parent $MyInvocation.MyCommand.Path

function Say([string]$m, [string]$c = 'Gray') { Write-Host $m -ForegroundColor $c }
function Fail([string]$m) { Say "ERRO: $m" 'Red'; if ($Host.Name -eq 'ConsoleHost') { Read-Host 'Enter para sair' | Out-Null }; exit 1 }

# ── origem: o script ao lado do executável, dentro de win-unpacked, ou na pasta do release ──
$App = @($Here, (Join-Path $Here 'win-unpacked'), (Join-Path $Here '..\win-unpacked'), (Join-Path $Here '..\release\win-unpacked')) |
  Where-Object { Test-Path (Join-Path $_ $Exe) } | Select-Object -First 1
if (-not $App) { Fail "não achei '$Exe' ao lado deste script nem em win-unpacked" }
$App = (Resolve-Path $App).Path
Say "Origem do app: $App"

# ── destino ──
if (-not $Destino) {
  Add-Type -AssemblyName System.Windows.Forms
  $dlg = New-Object System.Windows.Forms.FolderBrowserDialog
  $dlg.Description = 'Escolha a pasta onde o Dark Automate será instalado (uma pasta "Dark Automate" é criada dentro dela)'
  $dlg.ShowNewFolderButton = $true
  if ($dlg.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { Say 'Cancelado.'; exit 0 }
  $Destino = $dlg.SelectedPath
}
$Destino = [System.IO.Path]::GetFullPath($Destino)
# a pasta escolhida já é a do app (tem o .exe ou se chama "Dark Automate") → instala nela mesma
$Target = if ((Test-Path (Join-Path $Destino $Exe)) -or ((Split-Path -Leaf $Destino) -eq 'Dark Automate')) { $Destino } else { Join-Path $Destino 'Dark Automate' }
if ($Target.TrimEnd('\') -ieq $App.TrimEnd('\')) { Fail 'o destino é a própria pasta de origem' }
Say "Destino: $Target" 'Cyan'

# ── o app não pode estar aberto (arquivos em uso e banco sendo gravado) ──
if (Get-Process -Name 'Dark Automate' -ErrorAction SilentlyContinue) { Fail 'feche o Dark Automate antes de instalar' }

# ── 1) o app (sem os backups do app.asar) ──
New-Item -ItemType Directory -Force -Path $Target | Out-Null
Say '1/3 copiando o app…'
robocopy $App $Target /E /R:1 /W:1 /NFL /NDL /NJH /NJS /NP /XD FilmForgeData /XF '*.bak' '*.bak-*' 'app.asar.pre-*' | Out-Null
if ($LASTEXITCODE -ge 8) { Fail "robocopy falhou (código $LASTEXITCODE)" }

# ── 2) dados: configurações, biblioteca, skills, rotas, plugins, banco ──
$Data = Join-Path $Target 'FilmForgeData'
$HasData = Test-Path (Join-Path $Data 'appdata\settings.json')
if ($HasData -and -not $AtualizarDados) {
  Say '2/3 o destino já tem FilmForgeData — dados mantidos (use -AtualizarDados para exportar de novo)' 'Yellow'
} else {
  Say '2/3 exportando configurações, biblioteca e skills deste PC…'
  $args2 = @('--export-portable', "`"$Target`"")
  if (-not $CopiarProjetos) { $args2 += '--keep-projects' }
  $p = Start-Process -FilePath (Join-Path $App $Exe) -ArgumentList $args2 -Wait -PassThru -WindowStyle Hidden
  if ($p.ExitCode -ne 0 -or -not (Test-Path (Join-Path $Data 'appdata\settings.json'))) { Fail "a exportação do perfil falhou (código $($p.ExitCode))" }
  if ($CopiarProjetos) {
    $anchor = Get-Content (Join-Path $env:APPDATA 'filmforge\anchor.json') -Raw -ErrorAction SilentlyContinue | ConvertFrom-Json
    $proj = if ($anchor -and $anchor.projectsDir) { $anchor.projectsDir } else { $null }
    if ($proj -and (Test-Path $proj)) {
      Say "    copiando os projetos de $proj (pode demorar)…"
      robocopy $proj (Join-Path $Data 'workspace\projects') /E /R:1 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
      if ($LASTEXITCODE -ge 8) { Fail "cópia dos projetos falhou (código $LASTEXITCODE)" }
    } else { Say '    pasta de projetos não encontrada — projetos não copiados' 'Yellow' }
  }
}

# ── 3) ferramentas da pasta de trabalho que viajam (yt-dlp…); ambientes Python ficam ──
$settings = Get-Content (Join-Path $env:APPDATA 'filmforge\settings.json') -Raw -ErrorAction SilentlyContinue | ConvertFrom-Json
$wsTools = if ($settings -and $settings.workspace) { Join-Path $settings.workspace 'tools' } else { $null }
if ($wsTools -and (Test-Path $wsTools)) {
  Say '3/3 copiando ferramentas (sem ambientes Python)…'
  robocopy $wsTools (Join-Path $Data 'workspace\tools') /E /R:1 /W:1 /NFL /NDL /NJH /NJS /NP /XD '*venv*' '__pycache__' | Out-Null
  if ($LASTEXITCODE -ge 8) { Fail "cópia das ferramentas falhou (código $LASTEXITCODE)" }
} else { Say '3/3 sem ferramentas na pasta de trabalho' }

# ── atalho ──
if (-not $SemAtalho) {
  try {
    $sh = New-Object -ComObject WScript.Shell
    $lnk = $sh.CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Dark Automate (portátil).lnk'))
    $lnk.TargetPath = Join-Path $Target $Exe; $lnk.WorkingDirectory = $Target; $lnk.Save()
  } catch { Say "atalho não criado: $($_.Exception.Message)" 'Yellow' }
}

$size = [math]::Round(((Get-ChildItem $Target -Recurse -File -ErrorAction SilentlyContinue | Measure-Object Length -Sum).Sum / 1GB), 2)
Say "Instalado em $Target ($size GB). Abra '$Exe' dessa pasta: ele usa a FilmForgeData ao lado (modo portátil)." 'Green'
