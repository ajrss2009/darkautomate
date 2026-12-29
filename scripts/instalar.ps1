<#
  INSTALADOR DO DARK AUTOMATE (pasta de destino, modo portátil)

  Leva para a pasta escolhida:
    1) o app (a pasta win-unpacked: executável, recursos, workflows, ffmpeg, plugins) — sem os backups *.bak;
    2) os dados do app numa pasta FilmForgeData ao lado do executável: configurações (chaves cifradas para a pasta),
       BIBLIOTECA (personagens, histórias, kits, dobras), SKILLS, rotas, agentes, canais, plugins, banco e os workflows
       do ComfyUI — pelo próprio app (--export-portable), a partir do perfil que está em uso neste PC;
    3) as ferramentas da pasta de trabalho que viajam (yt-dlp etc.; ambientes Python *venv* ficam: são do PC);
    4) as LoRAs dos estilos de imagem no Wan2GP (models/loras/loras.json: disco → link compartilhado → Civitai com CIVITAI_TOKEN).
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
Say '1/4 copiando o app…'
robocopy $App $Target /E /R:1 /W:1 /NFL /NDL /NJH /NJS /NP /XD FilmForgeData /XF '*.bak' '*.bak-*' 'app.asar.pre-*' | Out-Null
if ($LASTEXITCODE -ge 8) { Fail "robocopy falhou (código $LASTEXITCODE)" }

# ── 2) dados: configurações, biblioteca, skills, rotas, plugins, banco ──
$Data = Join-Path $Target 'FilmForgeData'
$HasData = Test-Path (Join-Path $Data 'appdata\settings.json')
if ($HasData -and -not $AtualizarDados) {
  Say '2/4 o destino já tem FilmForgeData — dados mantidos (use -AtualizarDados para exportar de novo)' 'Yellow'
} else {
  Say '2/4 exportando configurações, biblioteca e skills deste PC…'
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
  Say '3/4 copiando ferramentas (sem ambientes Python)…'
  robocopy $wsTools (Join-Path $Data 'workspace\tools') /E /R:1 /W:1 /NFL /NDL /NJH /NJS /NP /XD '*venv*' '__pycache__' | Out-Null
  if ($LASTEXITCODE -ge 8) { Fail "cópia das ferramentas falhou (código $LASTEXITCODE)" }
} else { Say '3/4 sem ferramentas na pasta de trabalho' }

# ── 4) LoRAs dos estilos de imagem (models/loras/loras.json) em <Wan2GP>/loras/<família> ──
#    ordem: arquivo em models/loras do repositório → link de "mirrors" (Google Drive compartilhado etc.) → Civitai (precisa de $env:CIVITAI_TOKEN)
function Get-GDriveUrl([string]$u) {
  # link compartilhado do Drive (…/file/d/<id>/view ou ?id=<id>) → download direto (confirm=t pula o aviso de arquivo grande)
  $m = [regex]::Match($u, '/d/([\w-]+)|[?&]id=([\w-]+)')
  if ($m.Success) { $id = if ($m.Groups[1].Value) { $m.Groups[1].Value } else { $m.Groups[2].Value }; return "https://drive.usercontent.google.com/download?id=$id&export=download&confirm=t" }
  return $u
}
$manifest = @((Join-Path $Here '..\models\loras\loras.json'), (Join-Path $Here 'models\loras\loras.json')) | Where-Object { Test-Path $_ } | Select-Object -First 1
$w2g = if ($settings -and $settings.wan2gp -and $settings.wan2gp.root) { $settings.wan2gp.root } else { $null }
if ($manifest -and $w2g -and (Test-Path $w2g)) {
  Say '4/4 LoRAs dos estilos de imagem…'
  $repoLoras = Split-Path -Parent $manifest
  foreach ($l in (Get-Content $manifest -Raw | ConvertFrom-Json).loras) {
    $to = Join-Path $w2g ("loras\" + $l.family + "\" + $l.file)
    if (Test-Path $to) { continue }
    New-Item -ItemType Directory -Force (Split-Path -Parent $to) | Out-Null
    $local = Join-Path $repoLoras ($l.family + "\" + $l.file)
    if (Test-Path $local) { Copy-Item $local $to; Say "  $($l.file): copiada do disco"; continue }
    if ($l.optional) { continue }   # opcional: só se já estiver no disco
    $urls = @($l.mirrors | ForEach-Object { Get-GDriveUrl $_ })
    if ($env:CIVITAI_TOKEN) { $urls += "$($l.download)?token=$($env:CIVITAI_TOKEN)" }
    $ok = $false
    foreach ($u in $urls) {
      try {
        Invoke-WebRequest -Uri $u -OutFile "$to.part" -UseBasicParsing
        if ($l.sha256 -and (Get-FileHash "$to.part" -Algorithm SHA256).Hash -ne $l.sha256) { Remove-Item "$to.part"; Say "  $($l.file): hash diferente em $($u.Split('?')[0])" 'Yellow'; continue }
        Move-Item "$to.part" $to; $ok = $true; Say "  $($l.file): baixada"; break
      } catch { Remove-Item "$to.part" -ErrorAction SilentlyContinue; Say "  $($l.file): falhou em $($u.Split('?')[0])" 'Yellow' }
    }
    if (-not $ok) { Say "  $($l.file): baixe à mão em $($l.page) e ponha em $to (ou defina CIVITAI_TOKEN / um link em mirrors)" 'Yellow' }
  }
} else { Say '4/4 LoRAs: sem Wan2GP configurado ou sem models/loras/loras.json — pulando' }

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
