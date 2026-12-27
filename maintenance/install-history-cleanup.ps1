#requires -Version 5.1
# Run as the interactive user. Do not require a password, SYSTEM or elevated privileges.
[CmdletBinding()]
param([ValidateRange(1, 100)][int]$Keep = 3, [ValidateRange(15, 43200)][int]$MinAgeMinutes = 30)
$ErrorActionPreference = 'Stop'
$taskName = 'EndlessRealm-Build-Retention'
$cleaner = Join-Path $PSScriptRoot 'clean-history.ps1'
$root = Split-Path -Parent $PSScriptRoot
$exe = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
if (!(Test-Path -LiteralPath $cleaner -PathType Leaf) -or
    !(Test-Path -LiteralPath (Join-Path $root 'tools\build-mini.mjs') -PathType Leaf) -or
    !(Test-Path -LiteralPath (Join-Path $root '.git') -PathType Container) -or
    !(Test-Path -LiteralPath (Join-Path $root 'releases') -PathType Container)) {
    throw 'Install only from the main EndlessRealm workspace.'
}
$user = [Security.Principal.WindowsIdentity]::GetCurrent()
$existing = Get-ScheduledTask -TaskName $taskName -TaskPath '\' -ErrorAction SilentlyContinue
if ($existing -and ($existing.Actions.Count -ne 1 -or $existing.Actions[0].Execute -ne $exe -or
    !$existing.Actions[0].Arguments.Contains('"' + $cleaner + '"') -or
    $existing.Principal.UserId -notin @($user.Name, $user.User.Value, $env:USERNAME))) {
    throw 'A different scheduled task already uses this name.'
}
$arguments = '-NoLogo -NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy RemoteSigned -File "{0}" -Apply -Scheduled -Keep {1} -MinAgeMinutes {2}' -f $cleaner,$Keep,$MinAgeMinutes
$action = New-ScheduledTaskAction -Execute $exe -Argument $arguments -WorkingDirectory $root
$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddHours(1) -RepetitionInterval (New-TimeSpan -Hours 1)
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 1) -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId $user.User.Value -LogonType Interactive -RunLevel Limited
$options = @{
    TaskName = $taskName
    Action = $action
    Trigger = $trigger
    Settings = $settings
    Principal = $principal
    Description = 'Prune verified duplicate files of inactive EndlessRealm builds. Keep all release packages.'
}
if ($existing) { $options.Force = $true }
Register-ScheduledTask @options | Select-Object TaskName, State
