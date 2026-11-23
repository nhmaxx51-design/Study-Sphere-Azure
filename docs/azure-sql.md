# Connect Study Sphere to Azure SQL

These PowerShell commands create a new Azure SQL database and connect the Study Sphere app running on your computer. Use the Azure-ready project folder with `package-lock.json` and `scripts/init-azure-db.mjs`. You need Node.js 22.15 or later, Azure CLI, and a subscription where your Entra user can create SQL resources.

## Sign in

If Azure CLI is missing, install it with `winget install --exact --id Microsoft.AzureCLI` and reopen the VS Code terminal.

```powershell
az login
az account show --query '{Subscription:name,Id:id,Tenant:tenantId}' -o table
```

If needed, select your student subscription with `az account set --subscription "<subscription-id>"`. Confirm the subscription shown before creating resources.

## Create a server and database

Run this block once. The server name is generated once and printed. Retain it for later terminal sessions. This uses Microsoft Entra-only authentication and a firewall rule for your current public IPv4 address. The free-limit option requires an eligible subscription and a new database. AutoPause suspends the database for the rest of the month if the allowance is exhausted.

```powershell
$rg = "rg-study-sphere"
$location = "centralindia"
$server = "study-sphere-" + (Get-Random -Minimum 10000000 -Maximum 99999999)
$db = "StudySphere"

$me = az ad signed-in-user show -o json | ConvertFrom-Json
if (-not $me.id -or -not $me.userPrincipalName) { throw "Sign in as an Entra user with az login." }

az group create --name $rg --location $location -o none
if ($LASTEXITCODE -ne 0) { throw "Resource group creation failed." }

az sql server create -g $rg -n $server -l $location --enable-ad-only-auth --external-admin-principal-type User --external-admin-name $me.userPrincipalName --external-admin-sid $me.id --enable-public-network true --minimal-tls-version 1.2 -o none
if ($LASTEXITCODE -ne 0) { throw "SQL server creation failed." }
"Server name: $server"

az sql db create -g $rg -s $server -n $db --edition GeneralPurpose --family Gen5 --capacity 2 --compute-model Serverless --use-free-limit true --free-limit-exhaustion-behavior AutoPause -o none
if ($LASTEXITCODE -ne 0) { throw "Free-limit database creation failed. Check subscription eligibility or region before proceeding." }

$ip = (Invoke-RestMethod "https://api.ipify.org").Trim()
if ($ip -notmatch "^([0-9]{1,3}\.){3}[0-9]{1,3}$") { throw "Could not determine a public IPv4 address." }
az sql server firewall-rule create -g $rg -s $server -n AllowStudySphereClient --start-ip-address $ip --end-ip-address $ip -o none
if ($LASTEXITCODE -ne 0) { throw "SQL firewall rule creation failed." }
```

Verify the free-limit settings and firewall evidence.

```powershell
$id = az sql db show -g $rg -s $server -n $db --query id -o tsv
az rest --method get --url "https://management.azure.com$($id)?api-version=2025-01-01" --query 'properties.{Free:useFreeLimit,Limit:freeLimitExhaustionBehavior,Status:status}' -o table
az sql server firewall-rule list -g $rg -s $server -o table
```

## Initialize and start Study Sphere

In the Azure-ready project's VS Code terminal, run the following. If you used another terminal for provisioning, set `$server` to the printed server name and `$db` to `StudySphere` first.

```powershell
npm.cmd ci
if ($LASTEXITCODE -ne 0) { throw "Dependency installation failed." }

$env:STUDY_SPHERE_DB_PROVIDER = "azure"
$env:AZURE_SQL_SERVER = "$server.database.windows.net"
$env:AZURE_SQL_DATABASE = $db
$env:AZURE_TOKEN_CREDENTIALS = "AzureCliCredential"

npm.cmd run db:azure:init
if ($LASTEXITCODE -ne 0) { throw "Azure SQL initialization failed." }
npm.cmd start
```

Wait for `Database: Azure SQL` and open `http://127.0.0.1:3000`. Choose **Student demo** and **Sign in**. The initializer creates the schema and fresh demo records. Your previous SQLite progress needs a separate data migration if you want to transfer it.

If an idle serverless database reports error 40613, wait for it to resume and retry initialization. If your ISP changes your public IP, rerun the single-IP firewall rule with the new address. Stop the local app with Ctrl+C when done to allow idle auto-pause.

## Microsoft references

- [Azure SQL Database free offer](https://learn.microsoft.com/azure/azure-sql/database/free-tier)
- [Create a Microsoft Entra-only server](https://learn.microsoft.com/azure/azure-sql/database/authentication-azure-ad-only-authentication-create-server)
- [Azure SQL firewall rule commands](https://learn.microsoft.com/cli/azure/sql/server/firewall-rule)
