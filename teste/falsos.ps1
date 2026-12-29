# Monta Steam, CS2 e LoL de mentira: so os nomes, as pastas e os arquivos que o app le. Nenhum jogo de verdade.
$s = 'C:\Program Files (x86)\Steam'; $g = "$s\steamapps\common\Counter-Strike Global Offensive\game"; $u = "$s\userdata\11111111"; $l = 'C:\Riot Games'
New-Item -ItemType Directory -Force C:\hmteste\saida, C:\hmteste\fora, "$g\bin\win64", "$g\csgo\cfg", "$u\config", "$u\730\local\cfg", "$l\League of Legends\Game", "$l\Riot Client" | Out-Null
$vs = & "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe" -latest -prerelease -property installationPath
Push-Location $PSScriptRoot
cmd /c "call `"$vs\VC\Auxiliary\Build\vcvarsall.bat`" $(if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64_x64' } else { 'x64' }) >nul && cl /nologo /O2 /EHsc jogo.cpp /Fe:C:\hmteste\jogo.exe && cl /nologo /O2 /EHsc /std:c++17 quadros.cpp /Fe:C:\hmteste\quadros.exe && cl /nologo /O2 /EHsc falso.cpp /Fe:C:\hmteste\falso.exe && cl /nologo /O2 /EHsc /std:c++17 acesso.cpp /Fe:C:\hmteste\acesso.exe"
Pop-Location
Copy-Item C:\hmteste\jogo.exe "$g\bin\win64\cs2.exe"; Copy-Item C:\hmteste\jogo.exe "$l\League of Legends\Game\League of Legends.exe"
New-Item -ItemType Directory -Force "$s\steamapps\common\HM Teste" | Out-Null; Copy-Item C:\hmteste\quadros.exe "$s\steamapps\common\HM Teste\hmteste.exe"
foreach ($x in "$s\steam.exe", "$l\League of Legends\LeagueClient.exe", "$l\League of Legends\LeagueClientUx.exe", "$l\Riot Client\RiotClientServices.exe", 'C:\hmteste\fora\chrome.exe', 'C:\hmteste\fora\Discord.exe') { Copy-Item C:\hmteste\falso.exe $x }
New-Item HKCU:\Software\Valve\Steam -Force | Out-Null
Set-ItemProperty HKCU:\Software\Valve\Steam SteamPath 'c:/program files (x86)/steam'; Set-ItemProperty HKCU:\Software\Valve\Steam SteamExe 'c:/program files (x86)/steam/steam.exe'
$n = "`n"; $t = "`t"
function G($p, $x) { [IO.File]::WriteAllText($p, $x, (New-Object Text.UTF8Encoding $false)) }
G "$s\steamapps\libraryfolders.vdf" "`"libraryfolders`"$n{$n$t`"0`"$n$t{$n$t$t`"path`"$t$t`"C:\\Program Files (x86)\\Steam`"$n$t}$n}$n"
G "$s\steamapps\appmanifest_730.acf" "`"AppState`"$n{$n$t`"appid`"$t$t`"730`"$n$t`"name`"$t$t`"Counter-Strike 2`"$n$t`"StateFlags`"$t$t`"4`"$n$t`"installdir`"$t$t`"Counter-Strike Global Offensive`"$n$t`"SizeOnDisk`"$t$t`"35000000000`"$n}$n"
$a = "`"UserLocalConfigStore`"$n{$n$t`"Software`"$n$t{$n$t$t`"Valve`"$n$t$t{$n$t$t$t`"Steam`"$n$t$t$t{$n$t$t$t$t`"apps`"$n$t$t$t$t{$n"
$a += "$t$t$t$t$t`"570`"$n$t$t$t$t$t{$n$t$t$t$t$t$t`"LaunchOptions`"$t$t`"-dota`"$n$t$t$t$t$t}$n$t$t$t$t$t`"730`"$n$t$t$t$t$t{$n$t$t$t$t$t$t`"LastPlayed`"$t$t`"1798000000`"$n$t$t$t$t$t$t`"Playtime`"$t$t`"5400`"$n$t$t$t$t$t$t`"LaunchOptions`"$t$t`"-novid`"$n$t$t$t$t$t}$n"
$a += "$t$t$t$t}$n$t$t$t}$n$t$t}$n$t}$n}$n"; G "$u\config\localconfig.vdf" $a
G "$g\csgo\cfg\autoexec.cfg" "// meu autoexec`r`nbind `"k`" `"say oi`"`r`nsensitivity `"1.7`"`r`n"
$tec = ''; foreach ($k in 'w +forward', 'a +left', 's +back', 'd +right', 'SPACE +jump', 'CTRL +duck', 'SHIFT +sprint', 'e +use', 'r +reload', 'g drop', 'b buymenu', 'TAB +showscores', '1 slot1', '2 slot2', '3 slot3', '4 slot4', '5 slot5', 'q lastinv', 'MOUSE1 +attack', 'MOUSE2 +attack2', 'MWHEELUP invprev', 'MWHEELDOWN invnext', 'v +voicerecord') { $a, $b = $k -split ' ', 2; $tec += "$t$t`"$a`"$t$t`"$b`"$n" }
G "$g\csgo\cfg\user_keys_default.vcfg" "`"config`"$n{$n$t`"bindings`"$n$t{$n$tec$t$t`"f`"$t$t`"+lookatweapon`"$n$t$t`"x`"$t$t`"slot12`"$n$t$t`"z`"$t$t`"radio`"$n$t$t`"h`"$t$t`"switchhands`"$n$t}$n}$n"
G "$u\730\local\cfg\cs2_user_convars_0_slot0.vcfg" "`"config`"$n{$n$t`"convars`"$n$t{$n$t$t`"sensitivity`"$t$t`"1.700000`"$n$t$t`"cl_prefer_lefthanded`"$t$t`"false`"$n$t$t`"cl_radar_scale`"$t$t`"0.700000`"$n$t$t`"volume`"$t$t`"0.300000`"$n$t$t`"fps_max`"$t$t`"0`"$n$t}$n}$n"
G "$u\730\local\cfg\cs2_user_keys_0_slot0.vcfg" "`"config`"$n{$n$t`"bindings`"$n$t{$n$t$t`"k`"$t$t`"say oi`"$n$t$t`"f`"$t$t`"+lookatweapon`"$n$t$t`"w`"$t$t`"+forward`"$n$t}$n}$n"
$v = "`"video.cfg`"$n{$n"; foreach ($k in 'Version 15', 'VendorID 4318', 'setting.defaultres 1920', 'setting.defaultresheight 1080', 'setting.fullscreen 0', 'setting.nowindowborder 1', 'setting.aspectratiomode 1', 'setting.mat_vsync 1', 'setting.msaa_samples 8', 'setting.videocfg_shadow_quality 3', 'setting.videocfg_dynamic_shadows 1', 'setting.videocfg_texture_detail 2', 'setting.r_texturefilteringquality 5', 'setting.shaderquality 1', 'setting.videocfg_particle_detail 3', 'setting.videocfg_ao_detail 3', 'setting.videocfg_hdr_detail 3', 'setting.videocfg_fsr_detail 0', 'setting.r_low_latency 2') { $p = $k.Split(' '); $v += "$t`"$($p[0])`"$t$t`"$($p[1])`"$n" }
G "$u\730\local\cfg\cs2_video.txt" "$v}$n"
Get-ChildItem C:\hmteste, $s, $l -Recurse -File | Select-Object FullName, Length | Format-Table -AutoSize
# As maquinas do GitHub vem com o relatorio de erros do Windows desligado; num PC de casa ele vem ligado.
$w = 'HKLM:\SOFTWARE\Microsoft\Windows\Windows Error Reporting'; Get-ItemProperty $w | Select-Object Disabled, DontShowUI | Format-List
Set-ItemProperty $w Disabled 0 -Type DWord; Set-ItemProperty $w DontShowUI 1 -Type DWord; Set-Service WerSvc -StartupType Manual
# Windows 11 novo: a tela "Choose privacy settings" fica por cima de tudo e nenhum jogo vai para a frente.
$o = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\OOBE'; New-Item $o -Force | Out-Null; Set-ItemProperty $o DisablePrivacyExperience 1 -Type DWord
Get-Process | Where-Object MainWindowTitle | Select-Object Name, MainWindowTitle | Format-Table -AutoSize
Get-Process WWAHost, UserOOBEBroker, CloudExperienceHostBroker, WebExperienceHostApp -ErrorAction SilentlyContinue | ForEach-Object { "fechei $($_.Name)"; Stop-Process -Id $_.Id -Force }
