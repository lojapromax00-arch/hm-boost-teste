# So na maquina descartavel do GitHub: no Windows 11 o menu Iniciar abre sozinho por cima do jogo. Tira o menu do caminho e prova com um jogo curto.
$ErrorActionPreference = 'Continue'
foreach ($n in 'Microsoft.Windows.StartMenuExperienceHost_cw5n1h2txyewy', 'MicrosoftWindows.Client.CBS_cw5n1h2txyewy') {
  $p = "C:\Windows\SystemApps\$n"; $x = if ($n -like '*Start*') { 'StartMenuExperienceHost' } else { 'SearchHost' }; $e = "$p\$x.exe"
  if (Test-Path $e) {
    takeown /f $e | Out-Null; icacls $e /grant 'Administrators:F' | Out-Null
    Get-Process $x -ErrorAction SilentlyContinue | Stop-Process -Force
    try { Rename-Item $e "$x.fora" -ErrorAction Stop; "tirei $x" } catch { "nao tirei ${x}: $_" }
    Get-Process $x -ErrorAction SilentlyContinue | Stop-Process -Force
  } else { "sem $e" }
}
Add-Type -Name F -Namespace W -MemberDefinition '[DllImport("user32.dll")] public static extern System.IntPtr GetForegroundWindow(); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(System.IntPtr h, out uint p);'
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Frente { $p = 0; [void][W.F]::GetWindowThreadProcessId([W.F]::GetForegroundWindow(), [ref]$p); (Get-Process -Id $p -ErrorAction SilentlyContinue).ProcessName }
function Foto($n) { $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object System.Drawing.Bitmap $b.Width, $b.Height; [System.Drawing.Graphics]::FromImage($i).CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("C:\hmteste\saida\$n.png") }
New-Item -ItemType Directory -Force C:\hmteste\saida | Out-Null
"antes do jogo na frente: $(Frente)"; Foto 'frente-antes'
$j = Start-Process 'C:\Program Files (x86)\Steam\steamapps\common\Counter-Strike Global Offensive\game\bin\win64\cs2.exe' -ArgumentList '20', '0', '120', '2', 'C:\hmteste\saida\frente.txt' -PassThru
Start-Sleep 12; "com o jogo na frente: $(Frente)"; Foto 'frente-jogo'; $j.WaitForExit(20000) | Out-Null
$t = Get-Content C:\hmteste\saida\frente.txt; "segundos na frente: $(@($t -match 'na frente').Count), atras: $(@($t -match 'atras').Count)"; $t[-1]
if ((Test-Path 'C:\Windows\explorer.exe') -and -not (Get-Process explorer -ErrorAction SilentlyContinue)) { Start-Process explorer.exe }
