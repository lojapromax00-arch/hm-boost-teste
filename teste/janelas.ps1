# Cria tres programinhas de teste. Rodar no Windows PowerShell 5.1 (so ASCII).
$d = $args[0]; New-Item -ItemType Directory -Force $d | Out-Null
$base = 'using System; using System.Windows.Forms; static class P { [STAThread] static void Main() { CORPO } }'
$r = 'System.Windows.Forms', 'System.Drawing', 'System'
Add-Type -TypeDefinition $base.Replace('CORPO', 'Application.Run(new Form { Text = "bonzinho" });') -ReferencedAssemblies $r -OutputAssembly "$d\bonzinho.exe" -OutputType WindowsApplication
Add-Type -TypeDefinition $base.Replace('CORPO', 'var f = new Form { Text = "teimoso" }; f.FormClosing += (s, e) => { e.Cancel = true; }; Application.Run(f);') -ReferencedAssemblies $r -OutputAssembly "$d\teimoso.exe" -OutputType WindowsApplication
Add-Type -TypeDefinition $base.Replace('CORPO', 'System.Threading.Thread.Sleep(120000);') -ReferencedAssemblies $r -OutputAssembly "$d\semjanela.exe" -OutputType WindowsApplication
Get-ChildItem $d | ForEach-Object { $_.Name }
