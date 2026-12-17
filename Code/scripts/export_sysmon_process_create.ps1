[CmdletBinding()]
param (
    [Parameter(Mandatory)][string]$RunFolder,
    [Parameter(Mandatory)][string]$OutputFile
)

$ErrorActionPreference = 'Stop'
$folder = (Get-Item -LiteralPath $RunFolder).FullName
$report = Get-Content -LiteralPath (Join-Path $folder 'run.json') -Raw | ConvertFrom-Json
$capture = Join-Path $folder 'sysmon.evtx'
$channel = 'Microsoft-Windows-Sysmon/Operational'
$provider = 'Microsoft-Windows-Sysmon'
if ($report.status -ne 'COMPLETED' -or $report.export.channel -ne $channel -or
    $report.export.run_id -ne $report.run_id -or -not $report.time_window_utc -or
    -not $report.export.evtx_sha256) {
    throw 'Choose a completed M03 run folder with a Sysmon export and a recorded window.'
}
if ((Get-FileHash -LiteralPath $capture -Algorithm SHA256).Hash -ne $report.export.evtx_sha256) {
    throw 'The capture hash differs from the report.'
}
if ([IO.Path]::GetExtension($OutputFile) -ne '.json') {
    throw 'Choose a new .json output file.'
}
$culture = [Globalization.CultureInfo]::InvariantCulture
$window = $report.time_window_utc
$start = if ($window.start -is [datetime]) { $window.start.ToUniversalTime() }
    else { [DateTimeOffset]::Parse($window.start, $culture).UtcDateTime }
$end = if ($window.end -is [datetime]) { $window.end.ToUniversalTime() }
    else { [DateTimeOffset]::Parse($window.end, $culture).UtcDateTime }
$flush = [int]$window.flush_sec
if ($end -lt $start -or $flush -lt 0 -or $flush -gt 3600) {
    throw 'The report has an invalid execution window or flush interval.'
}
$format = 'yyyy-MM-ddTHH:mm:ss.fffffffZ'
$startText = $start.ToString($format, $culture)
$endText = $end.AddSeconds($flush).ToString($format, $culture)
$filter = "*[System[Provider[@Name='$provider'] and EventID=1 and TimeCreated[@SystemTime >= '$startText' and @SystemTime <= '$endText']]]"
$events = @(Get-WinEvent -Path $capture -FilterXPath $filter -Oldest -MaxEvents 1001)
if ($events.Count -gt 1000) {
    throw 'The recorded window contains more than 1,000 Process Create events.'
}

$documents = @(foreach ($event in $events) {
    [xml]$xml = $event.ToXml()
    $system = $xml.Event.System
    if ($system.Channel -ne $channel) {
        throw 'A selected event belongs to a different channel.'
    }
    $fields = [ordered]@{}
    foreach ($entry in $xml.Event.EventData.Data) {
        $fields.Add($entry.GetAttribute('Name'), $entry.InnerText)
    }
    @{ Event = [ordered]@{
        System = [ordered]@{
            Provider = $provider
            EventID = 1
            EventRecordID = [long]$event.RecordId
            TimeCreated = $system.TimeCreated.GetAttribute('SystemTime')
            Channel = $channel
            Computer = [string]$system.Computer
        }
        EventData = $fields
    } }
})
$json = ConvertTo-Json -InputObject $documents -Depth 7
$bytes = [Text.UTF8Encoding]::new($false).GetBytes($json + [Environment]::NewLine)
if ($bytes.Length -gt 1MB) {
    throw 'The derived JSON exceeds the Detection runs limit of 1 MiB.'
}
$destination = [IO.Path]::GetFullPath($OutputFile)
$file = [IO.File]::Open($destination, [IO.FileMode]::CreateNew)
try { $file.Write($bytes, 0, $bytes.Length) } finally { $file.Dispose() }
Write-Output ("Exported {0} Process Create events to {1}" -f $documents.Count, $destination)
