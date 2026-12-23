[CmdletBinding()]
param(
    [string]$AdbPath,
    [string]$OutputDirectory = (Join-Path $env:LOCALAPPDATA 'Fido2Inventory')
)
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$registryPaths = @(
    'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*',
    'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*'
)
$classic = Get-ItemProperty $registryPaths -ErrorAction SilentlyContinue |
    Where-Object DisplayName |
    Select-Object @{n='Name';e={$_.DisplayName}}, DisplayVersion, Publisher |
    Sort-Object Name,DisplayVersion -Unique
$classic | Export-Csv (Join-Path $OutputDirectory 'windows-classic.csv') -NoTypeInformation -Encoding UTF8
Get-AppxPackage | Select-Object Name,Version,PackageFamilyName |
    Sort-Object Name -Unique |
    Export-Csv (Join-Path $OutputDirectory 'windows-appx.csv') -NoTypeInformation -Encoding UTF8
if (-not $AdbPath) {
    $command = Get-Command adb -ErrorAction SilentlyContinue
    if ($command) { $AdbPath = $command.Source }
}
if ($AdbPath) {
    if (-not (Test-Path -LiteralPath $AdbPath)) { throw 'adb.exe не найден.' }
    $devices = @(& $AdbPath devices)
    if ($LASTEXITCODE -ne 0) { throw 'ADB не смог получить список устройств.' }
    $connected = @($devices | Where-Object { $_ -match '^\S+\s+device\s*$' })
    if ($connected.Count -eq 1) {
        $userId = (& $AdbPath shell am get-current-user).Trim()
        if ($userId -notmatch '^\d+$') { throw 'Не удалось определить пользователя Android.' }
        $packages = @(& $AdbPath shell pm list packages --user $userId 2>&1)
        if ($packages -match 'Error:|Exception') { throw 'Android отказал в чтении списка пакетов.' }
        if ($LASTEXITCODE -ne 0) { throw 'Не удалось прочитать пакеты Android.' }
        $packages | Where-Object { $_ -match '^package:' } |
            ForEach-Object { ($_ -replace '^package:', '').Trim() } |
            Sort-Object -Unique | Set-Content -Encoding utf8 (Join-Path $OutputDirectory 'android-packages.txt')
        Write-Host 'Список Android сохранён.'
    } elseif ($connected.Count -gt 1) {
        Write-Warning 'Подключено несколько устройств. Оставьте одно и повторите запуск.'
    } else { Write-Warning 'Нет разрешённого устройства Android. Проверьте adb devices.' }
} else { Write-Host 'ADB не найден. Для Android укажите -AdbPath.' }
Write-Host "Результаты: $OutputDirectory"


