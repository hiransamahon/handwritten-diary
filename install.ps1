# Installs the built Diary desktop app (run `npm run build` first):
#  - copies dist\Diary-win32-x64 to %LOCALAPPDATA%\Programs\Diary
#  - creates "Diary" shortcuts on the Desktop and in the Start menu
# Your pages and photos live in %APPDATA%\Diary and are not touched by reinstalling.

$ErrorActionPreference = 'Stop'
$src = Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) 'dist\Diary-win32-x64'
if (-not (Test-Path (Join-Path $src 'Diary.exe'))) { throw "Build not found at $src. Run: npm run build" }

$dest = Join-Path $env:LOCALAPPDATA 'Programs\Diary'
$running = Get-Process Diary -ErrorAction SilentlyContinue | Where-Object { $_.Path -like "$dest*" }
if ($running) { throw 'Diary is open. Close it, then run the install again.' }

if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
New-Item -ItemType Directory -Force $dest | Out-Null
Copy-Item (Join-Path $src '*') $dest -Recurse -Force

$exe = Join-Path $dest 'Diary.exe'
$shell = New-Object -ComObject WScript.Shell
$targets = @(
  (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Diary.lnk'),
  (Join-Path ([Environment]::GetFolderPath('Programs')) 'Diary.lnk')
)
foreach ($t in $targets) {
  $lnk = $shell.CreateShortcut($t)
  $lnk.TargetPath = $exe
  $lnk.Arguments = ''
  $lnk.WorkingDirectory = $dest
  $lnk.IconLocation = "$exe,0"
  $lnk.Description = 'Diary'
  $lnk.Save()
}

Write-Output "Installed to $dest"
Write-Output "Shortcuts: $($targets -join ', ')"
