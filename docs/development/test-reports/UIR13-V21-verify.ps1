# Run from F:\committee-management in a dedicated PowerShell process.
$ErrorActionPreference='Stop'
$root=(Resolve-Path .).Path
if ($root -ne 'F:\committee-management') {throw 'Unexpected root'}
$mongo=Join-Path $env:TEMP 'CFD13-20261221-1600\mongod.exe'
if (!(Test-Path -LiteralPath $mongo)) {throw 'Isolated test binary missing'}
$o=Join-Path $env:TEMP ('UIR13-V21-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $o | Out-Null
Write-Output $o
git status -sb
git diff --check
if($LASTEXITCODE){throw 'Diff check failed'}
$tests=(Get-ChildItem client/tests/*.test.js,server/tests/*.test.js | Where-Object Name -NotMatch '^C(\d|FD)').FullName
node --experimental-test-module-mocks --test --test-concurrency=1 @tests
if($LASTEXITCODE){throw 'Automated tests failed'}
$env:VITE_API_URL='/api'
$env:VITE_SOCKET_URL='/'
$env:REVIEW_BUILD='0'
Push-Location client
try {
    node --input-type=module -e "import {build} from 'vite';await build({envFile:false,build:{outDir:process.argv[1]}})" "$o/pwa"
    if($LASTEXITCODE){throw 'Build failed'}
} finally {Pop-Location}
node server/tests/m29Replica.mjs $mongo
if($LASTEXITCODE){throw 'Messaging replica failed'}
foreach($case in 'Quota','--account-api','--membership','--v21','--next-installment','--expenses','--corrections','CFD13'){
    $folder=Join-Path $o $case
    New-Item -ItemType Directory -Path $folder | Out-Null
    Copy-Item -LiteralPath "$o/pwa" -Destination "$folder/dist" -Recurse
    $options=if($case.StartsWith('--') -and $case -ne '--account-api'){@('CFD13',$case)}else{@($case)}
    node server/tests/m29Replica.mjs $mongo "$folder/dist" @options
    if($LASTEXITCODE){throw "Replica check failed $case"}
}
# Check schedule and release holds without inferring acceptance or Git write authority.
Select-String -Path docs/development/STATUS.md,docs/development/ROADMAP.md,docs/development/TASK-REGISTRY.md -SimpleMatch 'UIR.13 V2.1'
git status -sb
