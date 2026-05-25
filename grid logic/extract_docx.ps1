Add-Type -AssemblyName "System.IO.Compression.FileSystem"
$zipPath = "D:\relai-world\relai-world-forked-2\grid logic\RELAI_GRID_Scoring_Framework.docx"
$zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
$entry = $zip.Entries | Where-Object { $_.FullName -eq "word/document.xml" }
$stream = $entry.Open()
$reader = New-Object System.IO.StreamReader($stream)
$content = $reader.ReadToEnd()
$reader.Close()
$zip.Dispose()
$content | Set-Content -Path "D:\relai-world\relai-world-forked-2\grid logic\doc_content.xml" -Encoding utf8
