<#
KeyStack 1.3 local client for Windows PowerShell 5.1 and PowerShell 7+.

Every request is authenticated with the application credentials (name, ownerid,
secret) plus X-Timestamp and X-Nonce anti-replay headers. Client HWID defaults
to a SHA-256 digest of this machine's identifiers, and the binary hash defaults
to the SHA-256 of this script file.
#>
[CmdletBinding()]
param(
  [Parameter(Position = 0)]
  [string]$Mode = "help",
  [string]$ServerUrl = "",
  [string]$AppName = "",
  [string]$OwnerId = "",
  [string]$Secret = "",
  [string]$Version = "",
  [string]$BinaryHash = "",
  [string]$Hwid = "",
  [string]$Username = "",
  [string]$Password = "",
  [string]$LicenseKey = "",
  [string]$SessionId = "",
  [string]$SessionFile = "",
  [string]$ClientIp = "",
  [string]$VarName = "",
  [string]$VarScope = "",
  [string]$VarData = "",
  [string]$FileId = "",
  [string]$WebhookName = "",
  [string]$WebhookBody = "",
  [string]$Message = "",
  [string]$OfflineOut = "",
  [switch]$Json
)

$script:VarDataProvided = $PSBoundParameters.ContainsKey("VarData") -or ($null -ne [Environment]::GetEnvironmentVariable("KEYSTACK_VAR_DATA"))

function Get-Setting {
  param([string]$Value, [string]$EnvName, [string]$Default = "")
  if ($Value) { return $Value }
  $envValue = [Environment]::GetEnvironmentVariable($EnvName)
  if ($envValue) { return $envValue }
  return $Default
}

$ServerUrl = Get-Setting $ServerUrl "KEYSTACK_SERVER_URL" "http://localhost:3000"
$AppName = Get-Setting $AppName "KEYSTACK_APP_NAME"
$OwnerId = Get-Setting $OwnerId "KEYSTACK_OWNER_ID"
$Secret = Get-Setting $Secret "KEYSTACK_SECRET"
$Version = Get-Setting $Version "KEYSTACK_VERSION" "1.0.0"
$BinaryHash = Get-Setting $BinaryHash "KEYSTACK_BINARY_HASH"
$Hwid = Get-Setting $Hwid "KEYSTACK_HWID"
$Username = Get-Setting $Username "KEYSTACK_USERNAME"
$Password = Get-Setting $Password "KEYSTACK_PASSWORD"
$LicenseKey = Get-Setting $LicenseKey "KEYSTACK_LICENSE_KEY"
$SessionId = Get-Setting $SessionId "KEYSTACK_SESSION_ID"
$SessionFile = Get-Setting $SessionFile "KEYSTACK_SESSION_FILE"
$ClientIp = Get-Setting $ClientIp "KEYSTACK_CLIENT_IP"
$VarName = Get-Setting $VarName "KEYSTACK_VAR_NAME"
$VarScope = Get-Setting $VarScope "KEYSTACK_VAR_SCOPE" "global"
$FileId = Get-Setting $FileId "KEYSTACK_FILE_ID"
$WebhookName = Get-Setting $WebhookName "KEYSTACK_WEBHOOK_NAME"
$WebhookBody = Get-Setting $WebhookBody "KEYSTACK_WEBHOOK_BODY"
$Message = Get-Setting $Message "KEYSTACK_MESSAGE"
$OfflineOut = Get-Setting $OfflineOut "KEYSTACK_OFFLINE_OUT"

if ($script:VarDataProvided) {
  if (-not $PSBoundParameters.ContainsKey("VarData")) {
    $envVarData = [Environment]::GetEnvironmentVariable("KEYSTACK_VAR_DATA")
    if ($null -ne $envVarData) { $VarData = $envVarData }
  }
} else {
  $VarData = ""
}

try { Add-Type -AssemblyName System.Net.Http -ErrorAction SilentlyContinue } catch {}
try {
  [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.ServicePointManager]::SecurityProtocol -bor [System.Net.SecurityProtocolType]::Tls12
} catch {}

function Get-Sha256Hex {
  param([byte[]]$Bytes)
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try {
    $hash = $sha.ComputeHash($Bytes)
    return ([System.BitConverter]::ToString($hash) -replace "-", "").ToLowerInvariant()
  } finally {
    $sha.Dispose()
  }
}

function Get-MachineHwid {
  $parts = New-Object System.Collections.Generic.List[string]
  try {
    $machineGuid = (Get-ItemProperty -LiteralPath "HKLM:\SOFTWARE\Microsoft\Cryptography" -Name "MachineGuid" -ErrorAction Stop).MachineGuid
    if ($machineGuid) { $parts.Add([string]$machineGuid) }
  } catch {}
  try {
    $bios = Get-CimInstance -ClassName Win32_BIOS -ErrorAction Stop
    if ($bios -and $bios.SerialNumber) { $parts.Add([string]$bios.SerialNumber) }
  } catch {}
  try {
    $board = Get-CimInstance -ClassName Win32_BaseBoard -ErrorAction Stop
    if ($board -and $board.SerialNumber) { $parts.Add([string]$board.SerialNumber) }
  } catch {}
  try {
    $cpu = Get-CimInstance -ClassName Win32_Processor -ErrorAction Stop | Select-Object -First 1
    if ($cpu -and $cpu.ProcessorId) { $parts.Add([string]$cpu.ProcessorId) }
  } catch {}
  try {
    $disk = Get-CimInstance -ClassName Win32_LogicalDisk -Filter "DeviceID='C:'" -ErrorAction Stop
    if ($disk -and $disk.VolumeSerialNumber) { $parts.Add([string]$disk.VolumeSerialNumber) }
  } catch {}
  if ($parts.Count -eq 0) {
    if ($env:COMPUTERNAME) { $parts.Add([string]$env:COMPUTERNAME) }
    if ($env:USERNAME) { $parts.Add([string]$env:USERNAME) }
  }
  $material = ($parts.ToArray() | ForEach-Object { ([string]$_).Trim() }) -join "|"
  return Get-Sha256Hex ([System.Text.Encoding]::UTF8.GetBytes($material))
}

$script:ScriptPath = $PSCommandPath
if (-not $script:ScriptPath) { $script:ScriptPath = $MyInvocation.MyCommand.Path }
$script:ScriptSha256 = ""
if ($script:ScriptPath -and (Test-Path -LiteralPath $script:ScriptPath)) {
  $script:ScriptSha256 = Get-Sha256Hex ([System.IO.File]::ReadAllBytes($script:ScriptPath))
}
if (-not $BinaryHash) { $BinaryHash = $script:ScriptSha256 }
if (-not $Hwid) { $Hwid = Get-MachineHwid }

$trimmedServer = $ServerUrl.Trim().TrimEnd("/")
if ($trimmedServer -match "/api/1\.3$") {
  $script:ApiBase = $trimmedServer
} else {
  $script:ApiBase = "$trimmedServer/api/1.3"
}

function Stop-WithError {
  param([int]$Code, [string]$Text)
  [Console]::Error.WriteLine($Text)
  exit $Code
}

function Assert-Param {
  param([string]$Value, [string]$Name)
  if (-not $Value) {
    Stop-WithError 2 "Missing required parameter: $Name"
  }
}

function Require-AppCredentials {
  $missing = @()
  if (-not $AppName) { $missing += "-AppName (KEYSTACK_APP_NAME)" }
  if (-not $OwnerId) { $missing += "-OwnerId (KEYSTACK_OWNER_ID)" }
  if (-not $Secret) { $missing += "-Secret (KEYSTACK_SECRET)" }
  if ($missing.Count -gt 0) {
    Stop-WithError 2 ("Missing application credentials: " + ($missing -join ", "))
  }
}

function Get-SessionPath {
  if ($SessionFile) {
    if ([System.IO.Path]::IsPathRooted($SessionFile)) { return $SessionFile }
    return [System.IO.Path]::Combine((Get-Location).Path, $SessionFile)
  }
  $base = $env:LOCALAPPDATA
  if (-not $base) { $base = [System.IO.Path]::GetTempPath() }
  return [System.IO.Path]::Combine([System.IO.Path]::Combine($base, "KeyStack"), "session.json")
}

function Read-Session {
  $path = Get-SessionPath
  if (-not [System.IO.File]::Exists($path)) { return $null }
  try {
    $text = [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
    $obj = $text | ConvertFrom-Json
    if (-not $obj.sessionid) { return $null }
    $savedServer = [string]$obj.serverUrl
    if ($savedServer -and ($savedServer -ne $script:ApiBase)) { return $null }
    $savedApp = [string]$obj.appName
    if ($savedApp -and ($savedApp -ne $AppName)) { return $null }
    return [string]$obj.sessionid
  } catch {
    return $null
  }
}

function Save-Session {
  param([string]$Sid)
  if (-not $Sid) { return }
  $path = Get-SessionPath
  $dir = [System.IO.Path]::GetDirectoryName($path)
  if ($dir -and -not [System.IO.Directory]::Exists($dir)) {
    [void][System.IO.Directory]::CreateDirectory($dir)
  }
  $obj = [ordered]@{
    sessionid = $Sid
    serverUrl = $script:ApiBase
    appName = $AppName
    updatedAt = [DateTime]::UtcNow.ToString("o")
  }
  $text = $obj | ConvertTo-Json -Depth 4
  [System.IO.File]::WriteAllText($path, $text, [System.Text.UTF8Encoding]::new($false))
}

function Remove-SessionFile {
  $path = Get-SessionPath
  if ([System.IO.File]::Exists($path)) {
    [System.IO.File]::Delete($path)
  }
}

function Get-CurrentSession {
  if ($SessionId) { return $SessionId }
  return Read-Session
}

function Get-RequiredSession {
  $sid = Get-CurrentSession
  if (-not $sid) {
    Stop-WithError 2 "No saved session found. Run -Mode init, login, register, or license first, or pass -SessionId."
  }
  return $sid
}

function Get-UnixTimestamp {
  $epoch = [DateTime]::new(1970, 1, 1, 0, 0, 0, [DateTimeKind]::Utc)
  return [string][long][Math]::Floor(([DateTime]::UtcNow - $epoch).TotalSeconds)
}

function Invoke-Api {
  param([string]$Endpoint, [hashtable]$Payload)
  $jsonBody = $Payload | ConvertTo-Json -Depth 12 -Compress
  $uri = [System.Uri]::new("$($script:ApiBase)/$Endpoint")
  $request = [System.Net.Http.HttpRequestMessage]::new([System.Net.Http.HttpMethod]::Post, $uri)
  $content = [System.Net.Http.StringContent]::new($jsonBody, [System.Text.Encoding]::UTF8, "application/json")
  $request.Content = $content
  [void]$request.Headers.TryAddWithoutValidation("X-Timestamp", (Get-UnixTimestamp))
  [void]$request.Headers.TryAddWithoutValidation("X-Nonce", [Guid]::NewGuid().ToString("N"))
  if ($ClientIp) {
    [void]$request.Headers.TryAddWithoutValidation("X-Forwarded-For", $ClientIp)
  }
  $client = [System.Net.Http.HttpClient]::new()
  $client.Timeout = [TimeSpan]::FromSeconds(20)
  try {
    $response = $client.SendAsync($request).GetAwaiter().GetResult()
    $status = [int]$response.StatusCode
    $raw = $response.Content.ReadAsStringAsync().GetAwaiter().GetResult()
    $response.Dispose()
  } finally {
    $client.Dispose()
    $request.Dispose()
  }
  $parsed = $null
  if ($raw) {
    try { $parsed = $raw | ConvertFrom-Json } catch { $parsed = $null }
  }
  return [pscustomobject]@{
    Status = $status
    Raw = $raw
    Json = $parsed
  }
}

function Invoke-ApiOrExit {
  param([string]$Endpoint, [hashtable]$Payload)
  try {
    $result = Invoke-Api -Endpoint $Endpoint -Payload $Payload
  } catch {
    Stop-WithError 1 "Request to $Endpoint failed: $($_.Exception.Message)"
  }
  if ($result.Status -lt 200 -or $result.Status -ge 300) {
    $message = $result.Raw
    if ($result.Json -and $result.Json.PSObject.Properties["message"]) {
      $message = [string]$result.Json.message
    }
    if ($Json -and $result.Raw) {
      [Console]::Out.WriteLine($result.Raw)
    }
    [Console]::Error.WriteLine("HTTP $($result.Status): $message")
    exit 1
  }
  return $result
}

function New-BasePayload {
  return @{
    name = $AppName
    ownerid = $OwnerId
    secret = $Secret
    ver = $Version
    hash = $BinaryHash
  }
}

function Initialize-SessionIfNeeded {
  $existing = Get-CurrentSession
  if ($existing) { return $existing }
  $payload = New-BasePayload
  $payload.hwid = $Hwid
  $result = Invoke-ApiOrExit "init" $payload
  $sid = ""
  if ($result.Json -and $result.Json.sessionid) {
    $sid = [string]$result.Json.sessionid
  }
  if (-not $sid) {
    Stop-WithError 1 "init response did not include a sessionid."
  }
  Save-Session $sid
  return $sid
}

function Format-EnabledFeatures {
  param($Features)
  $names = @()
  if ($null -ne $Features) {
    foreach ($prop in $Features.PSObject.Properties) {
      if ($prop.Value -eq $true) { $names += $prop.Name }
    }
  }
  if ($names.Count -eq 0) { return "none" }
  return ($names -join ", ")
}

function Format-DateValue {
  param($Value)
  if ($null -eq $Value) { return "" }
  if ($Value -is [DateTime]) {
    return $Value.ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
  }
  if ($Value -is [DateTimeOffset]) {
    return $Value.UtcDateTime.ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
  }
  return [string]$Value
}

function Get-RawJsonProperty {
  param([string]$RawJson, [string]$Name)
  if (-not $RawJson) { return $null }
  $token = '"' + $Name + '":'
  $start = $RawJson.IndexOf($token)
  if ($start -lt 0) { return $null }
  $index = $start + $token.Length
  while ($index -lt $RawJson.Length -and [char]::IsWhiteSpace($RawJson[$index])) { $index += 1 }
  if ($index -ge $RawJson.Length) { return $null }
  $first = $RawJson[$index]
  if ($first -eq '{' -or $first -eq '[') {
    $open = $first
    $close = if ($first -eq '{') { '}' } else { ']' }
    $depth = 0
    $inString = $false
    $escape = $false
    for ($i = $index; $i -lt $RawJson.Length; $i++) {
      $ch = $RawJson[$i]
      if ($inString) {
        if ($escape) {
          $escape = $false
        } elseif ($ch -eq '\') {
          $escape = $true
        } elseif ($ch -eq '"') {
          $inString = $false
        }
        continue
      }
      if ($ch -eq '"') {
        $inString = $true
        continue
      }
      if ($ch -eq $open) {
        $depth += 1
      } elseif ($ch -eq $close) {
        $depth -= 1
        if ($depth -eq 0) {
          return $RawJson.Substring($index, $i - $index + 1)
        }
      }
    }
    return $null
  }
  $end = $RawJson.Length
  for ($i = $index; $i -lt $RawJson.Length; $i++) {
    $ch = $RawJson[$i]
    if ($ch -eq ',' -or $ch -eq '}') {
      $end = $i
      break
    }
  }
  return $RawJson.Substring($index, $end - $index).Trim()
}

function Write-AccountInfo {
  param($Info)
  if ($null -eq $Info) { return }
  [Console]::Out.WriteLine("Username: " + [string]$Info.username)
  [Console]::Out.WriteLine("HWID: " + [string]$Info.hwid)
  [Console]::Out.WriteLine("IP: " + [string]$Info.ip)
  [Console]::Out.WriteLine("Created: " + (Format-DateValue $Info.createdate))
  [Console]::Out.WriteLine("Last login: " + (Format-DateValue $Info.lastlogin))
  $subs = @($Info.subscriptions)
  if ($subs.Count -eq 0) {
    [Console]::Out.WriteLine("Subscriptions: none active")
    return
  }
  [Console]::Out.WriteLine("Subscriptions:")
  foreach ($sub in $subs) {
    $timeleft = [long]$sub.timeleftSeconds
    $leftText = "expired"
    if ($timeleft -lt 0) {
      $leftText = "lifetime"
    } elseif ($timeleft -gt 0) {
      $leftText = "$timeleft s remaining"
    }
    [Console]::Out.WriteLine("  - $($sub.subscription) (level $($sub.level), expires $(Format-DateValue $sub.expiry), $leftText)")
  }
}

function Show-Usage {
  $usage = @'
KeyStack 1.3 client

Usage:
  keystack-client.cmd -Mode <mode> [parameters]
  pwsh scripts/keystack-client.ps1 -Mode <mode> [parameters]

Modes:
  help      Show this help.
  hwid      Print this machine HWID and this script SHA-256.
  init      Create an app session and save it.
  register  Register a new user with a license key and activate the session.
  login     Log in an existing user and activate the session.
  license   Activate or resume a session from a license key.
  upgrade   Apply an unused license key to an existing user.
  check     Validate the saved session and print account info.
  var       Read a global variable, or read/write a per-user variable.
  file      Request a protected file download URL.
  webhook   Invoke a proxy webhook by name.
  log       Send a client log line to the app audit log.
  logout    Revoke the saved session.
  flags     Fetch remote feature flags.
  offline   Generate a signed offline license JSON.

Common parameters:
  -ServerUrl     Base URL (default http://localhost:3000, env KEYSTACK_SERVER_URL)
  -AppName       Application name (env KEYSTACK_APP_NAME)
  -OwnerId       Owner UID (env KEYSTACK_OWNER_ID)
  -Secret        Application secret (env KEYSTACK_SECRET)
  -Version       Client version (default 1.0.0, env KEYSTACK_VERSION)
  -BinaryHash    Binary SHA-256 (default: SHA-256 of this script, env KEYSTACK_BINARY_HASH)
  -Hwid          Device HWID (default: local machine HWID, env KEYSTACK_HWID)
  -Username      End-user username (env KEYSTACK_USERNAME)
  -Password      End-user password (env KEYSTACK_PASSWORD)
  -LicenseKey    License key (env KEYSTACK_LICENSE_KEY)
  -SessionId     Explicit session id (env KEYSTACK_SESSION_ID)
  -SessionFile   Session file path (default %LOCALAPPDATA%\KeyStack\session.json, env KEYSTACK_SESSION_FILE)
  -ClientIp      Optional X-Forwarded-For value for IP rule testing (env KEYSTACK_CLIENT_IP)
  -Json          Print the raw JSON response

Mode parameters:
  var:      -VarName <name> [-VarScope global|user] [-VarData <value>] (env KEYSTACK_VAR_NAME, KEYSTACK_VAR_SCOPE, KEYSTACK_VAR_DATA)
  file:     -FileId <id> (env KEYSTACK_FILE_ID)
  webhook:  -WebhookName <name> [-WebhookBody <json-or-text>] (env KEYSTACK_WEBHOOK_NAME, KEYSTACK_WEBHOOK_BODY)
  log:      -Message <text> (env KEYSTACK_MESSAGE)
  offline:  -OfflineOut <path> (env KEYSTACK_OFFLINE_OUT)

Examples:
  keystack-client.cmd -Mode hwid
  keystack-client.cmd -Mode license -LicenseKey KSTK-XXXX-XXXX-XXXX -ClientIp 198.51.100.10
  keystack-client.cmd -Mode check
  keystack-client.cmd -Mode flags -Json
  keystack-client.cmd -Mode logout

Exit codes: 0 success, 1 API or network error, 2 usage or configuration error.
'@
  [Console]::Out.WriteLine($usage)
}

$normalizedMode = $Mode.Trim().ToLowerInvariant()
if ($normalizedMode -eq "help") {
  Show-Usage
  exit 0
}

if ($normalizedMode -eq "hwid") {
  if ($Json) {
    $hwidInfo = [ordered]@{
      hwid = $Hwid
      scriptSha256 = $script:ScriptSha256
      scriptPath = $script:ScriptPath
    }
    [Console]::Out.WriteLine(($hwidInfo | ConvertTo-Json -Depth 4))
  } else {
    [Console]::Out.WriteLine("HWID: $Hwid")
    [Console]::Out.WriteLine("Script SHA-256: $($script:ScriptSha256)")
    [Console]::Out.WriteLine("Script: $($script:ScriptPath)")
  }
  exit 0
}

$knownModes = @("init", "register", "login", "license", "upgrade", "check", "var", "file", "webhook", "log", "logout", "flags", "offline")
if ($knownModes -notcontains $normalizedMode) {
  Stop-WithError 2 "Unknown mode '$Mode'. Run with -Mode help for usage."
}

Require-AppCredentials

if ($normalizedMode -eq "init") {
  $payload = New-BasePayload
  $payload.hwid = $Hwid
  $result = Invoke-ApiOrExit "init" $payload
  $sid = ""
  if ($result.Json -and $result.Json.sessionid) {
    $sid = [string]$result.Json.sessionid
  }
  if (-not $sid) {
    Stop-WithError 1 "init response did not include a sessionid."
  }
  Save-Session $sid
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine("Initialized session for $($result.Json.appinfo.name) v$($result.Json.appinfo.version)")
  [Console]::Out.WriteLine("Features: " + (Format-EnabledFeatures $result.Json.appinfo.features))
  [Console]::Out.WriteLine("Session saved to " + (Get-SessionPath))
  exit 0
}

if ($normalizedMode -eq "register") {
  Assert-Param $Username "-Username"
  Assert-Param $Password "-Password"
  Assert-Param $LicenseKey "-LicenseKey"
  $sid = Initialize-SessionIfNeeded
  $payload = New-BasePayload
  $payload.sessionid = $sid
  $payload.username = $Username
  $payload.pass = $Password
  $payload.key = $LicenseKey
  $payload.hwid = $Hwid
  $result = Invoke-ApiOrExit "register" $payload
  Save-Session $sid
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine([string]$result.Json.message)
  Write-AccountInfo $result.Json.info
  exit 0
}

if ($normalizedMode -eq "login") {
  Assert-Param $Username "-Username"
  Assert-Param $Password "-Password"
  $sid = Initialize-SessionIfNeeded
  $payload = New-BasePayload
  $payload.sessionid = $sid
  $payload.username = $Username
  $payload.pass = $Password
  $payload.hwid = $Hwid
  $result = Invoke-ApiOrExit "login" $payload
  Save-Session $sid
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine([string]$result.Json.message)
  Write-AccountInfo $result.Json.info
  exit 0
}

if ($normalizedMode -eq "license") {
  Assert-Param $LicenseKey "-LicenseKey"
  $sid = Initialize-SessionIfNeeded
  $payload = New-BasePayload
  $payload.sessionid = $sid
  $payload.key = $LicenseKey
  $payload.hwid = $Hwid
  $result = Invoke-ApiOrExit "license" $payload
  Save-Session $sid
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine([string]$result.Json.message)
  Write-AccountInfo $result.Json.info
  exit 0
}

if ($normalizedMode -eq "upgrade") {
  Assert-Param $Username "-Username"
  Assert-Param $LicenseKey "-LicenseKey"
  $payload = New-BasePayload
  $payload.username = $Username
  $payload.key = $LicenseKey
  $result = Invoke-ApiOrExit "upgrade" $payload
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine([string]$result.Json.message)
  Write-AccountInfo $result.Json.info
  exit 0
}

if ($normalizedMode -eq "check") {
  $sid = Get-RequiredSession
  $payload = New-BasePayload
  $payload.sessionid = $sid
  $result = Invoke-ApiOrExit "check" $payload
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine([string]$result.Json.message)
  [Console]::Out.WriteLine("Validated: $($result.Json.validated)")
  [Console]::Out.WriteLine("Expires at: " + (Format-DateValue $result.Json.expiresAt))
  Write-AccountInfo $result.Json.info
  exit 0
}

if ($normalizedMode -eq "var") {
  Assert-Param $VarName "-VarName"
  $scope = $VarScope.Trim().ToLowerInvariant()
  if (($scope -ne "global") -and ($scope -ne "user")) {
    Stop-WithError 2 "-VarScope must be 'global' or 'user'."
  }
  $payload = New-BasePayload
  $payload.var = $VarName
  $payload.scope = $scope
  $sid = Get-CurrentSession
  if ($scope -eq "user") {
    if (-not $sid) {
      Stop-WithError 2 "A saved session is required for user variables. Run login, register, or license first."
    }
    $payload.sessionid = $sid
  } elseif ($sid) {
    $payload.sessionid = $sid
  }
  if ($script:VarDataProvided) {
    $payload.data = $VarData
  }
  $result = Invoke-ApiOrExit "var" $payload
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  if ($result.Json.message) {
    [Console]::Out.WriteLine([string]$result.Json.message + " (" + [string]$result.Json.key + ")")
  }
  [Console]::Out.WriteLine("Key: " + [string]$result.Json.key)
  [Console]::Out.WriteLine("Value: " + [string]$result.Json.value)
  exit 0
}

if ($normalizedMode -eq "file") {
  Assert-Param $FileId "-FileId"
  $sid = Get-RequiredSession
  $payload = New-BasePayload
  $payload.sessionid = $sid
  $payload.fileid = $FileId
  $result = Invoke-ApiOrExit "file" $payload
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine("File: $($result.Json.file.name) ($($result.Json.file.sizeBytes) bytes)")
  [Console]::Out.WriteLine("SHA-256: $($result.Json.file.sha256)")
  [Console]::Out.WriteLine("Download URL: $($result.Json.file.downloadUrl)")
  [Console]::Out.WriteLine("Expires in: $($result.Json.file.expiresInSeconds) s")
  exit 0
}

if ($normalizedMode -eq "webhook") {
  Assert-Param $WebhookName "-WebhookName"
  $payload = New-BasePayload
  $payload.webname = $WebhookName
  $sid = Get-CurrentSession
  if ($sid) { $payload.sessionid = $sid }
  if ($WebhookBody) {
    $parsedBody = $null
    try { $parsedBody = $WebhookBody | ConvertFrom-Json } catch { $parsedBody = $null }
    if ($null -ne $parsedBody) {
      $payload.body = $parsedBody
    } else {
      $payload.body = $WebhookBody
    }
  }
  $result = Invoke-ApiOrExit "webhook" $payload
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine("Success: $($result.Json.success)")
  [Console]::Out.WriteLine("Status: $($result.Json.statusCode)")
  [Console]::Out.WriteLine("Response: $($result.Json.response)")
  exit 0
}

if ($normalizedMode -eq "log") {
  Assert-Param $Message "-Message"
  $payload = New-BasePayload
  $payload.message = $Message
  $payload.hwid = $Hwid
  if ($env:USERNAME) { $payload.pcuser = [string]$env:USERNAME }
  $sid = Get-CurrentSession
  if ($sid) { $payload.sessionid = $sid }
  $result = Invoke-ApiOrExit "log" $payload
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine([string]$result.Json.message)
  exit 0
}

if ($normalizedMode -eq "logout") {
  $sid = Get-RequiredSession
  $payload = New-BasePayload
  $payload.sessionid = $sid
  $result = Invoke-ApiOrExit "logout" $payload
  $saved = Read-Session
  if ($saved -and ($saved -eq $sid)) {
    Remove-SessionFile
  }
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine([string]$result.Json.message)
  exit 0
}

if ($normalizedMode -eq "flags") {
  $payload = New-BasePayload
  $sid = Get-CurrentSession
  if ($sid) { $payload.sessionid = $sid }
  $result = Invoke-ApiOrExit "flags" $payload
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
    exit 0
  }
  [Console]::Out.WriteLine("App version: $($result.Json.appVersion)")
  [Console]::Out.WriteLine("Paused: $($result.Json.paused)")
  $flagNames = @()
  if ($result.Json.flags) {
    $flagNames = @($result.Json.flags.PSObject.Properties | ForEach-Object { $_.Name })
  }
  if ($flagNames.Count -eq 0) {
    [Console]::Out.WriteLine("Flags: none")
    exit 0
  }
  [Console]::Out.WriteLine("Flags:")
  foreach ($flagName in $flagNames) {
    $flag = $result.Json.flags.$flagName
    $payloadText = ""
    if ($null -ne $flag.payload) {
      $payloadText = ($flag.payload | ConvertTo-Json -Depth 8 -Compress)
    }
    [Console]::Out.WriteLine("  ${flagName}: enabled=$($flag.enabled) killSwitch=$($flag.killSwitch) minVersion=$($flag.minVersion) payload=$payloadText")
  }
  exit 0
}

if ($normalizedMode -eq "offline") {
  Assert-Param $LicenseKey "-LicenseKey"
  $payload = New-BasePayload
  $payload.key = $LicenseKey
  $payload.hwid = $Hwid
  $result = Invoke-ApiOrExit "offline-license" $payload
  if ($Json) {
    [Console]::Out.WriteLine($result.Raw)
  } else {
    [Console]::Out.WriteLine([string]$result.Json.message)
    [Console]::Out.WriteLine("Filename: $($result.Json.filename)")
    [Console]::Out.WriteLine("Public key: $($result.Json.publicKey)")
    [Console]::Out.WriteLine("License payload:")
    [Console]::Out.WriteLine(($result.Json.license.payload | ConvertTo-Json -Depth 8))
    [Console]::Out.WriteLine("Signature: $($result.Json.license.signature)")
  }
  if ($OfflineOut) {
    $outPath = $OfflineOut
    if (-not [System.IO.Path]::IsPathRooted($outPath)) {
      $outPath = [System.IO.Path]::Combine((Get-Location).Path, $outPath)
    }
    if ([System.IO.Directory]::Exists($outPath)) {
      $outPath = [System.IO.Path]::Combine($outPath, [string]$result.Json.filename)
    }
    $outDir = [System.IO.Path]::GetDirectoryName($outPath)
    if ($outDir -and -not [System.IO.Directory]::Exists($outDir)) {
      [void][System.IO.Directory]::CreateDirectory($outDir)
    }
    $licText = Get-RawJsonProperty $result.Raw "license"
    if (-not $licText) {
      $licText = ($result.Json.license | ConvertTo-Json -Depth 12)
    }
    [System.IO.File]::WriteAllText($outPath, $licText, [System.Text.UTF8Encoding]::new($false))
    if (-not $Json) {
      [Console]::Out.WriteLine("Saved offline license to $outPath")
    }
  }
  exit 0
}
