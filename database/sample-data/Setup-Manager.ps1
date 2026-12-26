# Start the local Spring Boot server first. Run this script from PowerShell.
# Use the demo password when prompted. Existing accounts are never reset.
$ErrorActionPreference = 'Stop'
$auth = 'http://127.0.0.1:8080/api/auth'
$secret = Read-Host 'Local manager password' -AsSecureString
if (!$secret.Length) { throw 'A password is required.' }

function Invoke-LocalAuth($route, $fields) {
    Invoke-RestMethod -Uri "$auth/$route" -Method Post -ContentType 'application/json' `
        -Body ($fields | ConvertTo-Json) -MaximumRedirection 0 -TimeoutSec 15
}

try {
    $login = @{
        username = 'manager'
        password = [System.Net.NetworkCredential]::new('', $secret).Password
    }
    $profile = @{
        firstName = 'Demo'
        lastName = 'Manager'
        email = 'manager@example.com'
        propertyName = 'Sample Hostel'
        propertyType = 'HOSTEL'
        address = '1 Main Street'
        city = 'Colombo'
        description = 'Local demo property'
    }

    try {
        $account = Invoke-LocalAuth 'login' $login
    } catch {
        if ([int]$_.Exception.Response.StatusCode -notin 400, 401, 403) { throw }
        Invoke-LocalAuth 'register/manager' ($login + $profile) | Out-Null
        $account = Invoke-LocalAuth 'login' $login
    }
    if ($account.role -ne 'PROPERTY_MANAGER' -or !$account.token) {
        throw 'Could not verify a property manager login.'
    }
    Write-Output 'Manager login verified. Open http://localhost:5173/login and sign in as manager.'
} finally {
    $secret.Dispose()
    Remove-Variable login, account -ErrorAction SilentlyContinue
}
