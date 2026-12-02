# Andol macOS DMG 多线程下载脚本
# 用法：右键 -> 使用 PowerShell 运行，或 powershell -ExecutionPolicy Bypass -File download-mac.ps1

param(
    [ValidateSet('arm64', 'x64')]
    [string]$Arch = 'arm64',
    [int]$Parts = 8
)

$ErrorActionPreference = 'Stop'
$base = "https://github.com/jc19980701/andol-ai-agent/releases/download/mac-v1.0.0-7"
$fileName = "Andol-Mac-1.0.0-$Arch.dmg"
$url = "$base/$fileName"
$outFile = Join-Path $PSScriptRoot $fileName

Write-Host "下载: $fileName"
Write-Host "分段数: $Parts"

# 获取文件大小
$req = [System.Net.HttpWebRequest]::Create($url)
$req.Method = 'HEAD'
$req.AllowAutoRedirect = $true
$resp = $req.GetResponse()
$total = $resp.ContentLength
$resp.Close()
Write-Host "文件大小: $([math]::Round($total / 1MB, 1)) MB"

$chunk = [int][math]::Ceiling($total / $Parts)
$tempDir = Join-Path $env:TEMP "andol-dl-$Arch"
New-Item -ItemType Directory -Force -Path $tempDir | Out-Null

# 并行下载各段
$jobs = @()
for ($i = 0; $i -lt $Parts; $i++) {
    $start = $i * $chunk
    $end = [math]::Min($start + $chunk - 1, $total - 1)
    if ($start -gt $total - 1) { break }
    $partFile = Join-Path $tempDir "part$i"
    $jobs += Start-Job -ScriptBlock {
        param($u, $s, $e, $f)
        $r = [System.Net.HttpWebRequest]::Create($u)
        $r.Method = 'GET'
        $r.AddRange($s, $e)
        $r.AllowAutoRedirect = $true
        $r.Timeout = 300000
        $rs = $r.GetResponse()
        $fs = [System.IO.File]::Create($f)
        $rs.GetResponseStream().CopyTo($fs)
        $fs.Close(); $rs.Close()
    } -ArgumentList $url, $start, $end, $partFile
    Write-Host "  段 $i : $start - $end"
}

Write-Host "等待下载完成..."
$jobs | Wait-Job | Out-Null
foreach ($j in $jobs) {
    $err = $j.ChildJobs[0].JobErrorHistory
    if ($err) { Write-Warning "某段下载失败: $err" }
}
$jobs | Remove-Job

# 合并
Write-Host "合并文件..."
$out = [System.IO.File]::Create($outFile)
for ($i = 0; $i -lt $Parts; $i++) {
    $partFile = Join-Path $tempDir "part$i"
    if (Test-Path $partFile) {
        $in = [System.IO.File]::OpenRead($partFile)
        $in.CopyTo($out)
        $in.Close()
        Remove-Item $partFile -Force
    }
}
$out.Close()
Write-Host "完成: $outFile ($([math]::Round((Get-Item $outFile).Length / 1MB, 1)) MB)"
