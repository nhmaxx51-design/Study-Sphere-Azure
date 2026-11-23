
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { isIPv4 } from "node:net";
import { createInterface } from "node:readline/promises";
import { setTimeout as delay } from "node:timers/promises";
import { parseArgs } from "node:util";

const windows = process.platform === "win32";
const az = windows ? "az.cmd" : "az";
const npm = windows ? "npm.cmd" : "npm";
const guid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const group = "rg-study-sphere";
const database = "StudySphere";

function run(program, args, {
  capture = false,
  env = process.env
} = {}) {

  if (windows && program.endsWith(".cmd")) {
    const literal = value =>
      "'" + String(value).replaceAll("'", "''") + "'";

    const command =
      "[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false); & " +
      [program, ...args].map(literal).join(" ") +
      "; exit $LASTEXITCODE";

    args = [
      "-NoProfile",
      "-EncodedCommand",
      Buffer.from(command, "utf16le").toString("base64")
    ];

    program = "powershell.exe";
  }

  return spawnSync(program, args, {
    encoding: "utf8",
    env,
    stdio: [
      "inherit",
      capture ? "pipe" : "inherit",
      capture ? "pipe" : "inherit"
    ]
  });
}

function requireSuccess(result, message) {
  if (result.error) {
    throw new Error(`${message}: ${result.error.message}`);
  }

  if (result.status !== 0) {
    const details = [
      result.stderr,
      result.stdout
    ].filter(Boolean).join("\n").trim();

    throw new Error(
      details ? `${message}\n${details}` : message
    );
  }

  return result.stdout;
}

function azure(args, output = "none") {
  const result = run(
    az,
    [...args, "--only-show-errors", "--output", output],
    { capture: true }
  );

  const stdout = requireSuccess(
    result,
    `Azure command failed: az ${args.slice(0, 3).join(" ")}`
  );

  if (output !== "json") return undefined;

  try {
    return JSON.parse(stdout);
  } catch {
    throw new Error(
      `Azure returned invalid JSON for: az ${args.slice(0, 3).join(" ")}`
    );
  }
}

async function selectSubscription(tenant, preferred, browser) {

  if (tenant) {
    console.log("Complete Microsoft sign-in and MFA if prompted.");

    const env = {
      ...process.env,
      AZURE_CORE_LOGIN_EXPERIENCE_V2: "off"
    };

    if (browser && windows) {
      env.AZURE_CORE_ENABLE_BROKER_ON_WINDOWS = "false";
    }

    requireSuccess(
      run(
        az,
        ["login", "--tenant", tenant, "--output", "none"],
        { env }
      ),
      "Azure sign-in failed"
    );
  }

  const accounts = azure(
    ["account", "list", "--all"],
    "json"
  ).filter(account =>
    account.state === "Enabled" &&
    (!tenant ||
      account.tenantId.toLowerCase() === tenant.toLowerCase())
  );

  if (preferred) {
    const matching = accounts.find(account =>
      account.id.toLowerCase() === preferred.toLowerCase()
    );

    if (!matching) {
      throw new Error(
        "Requested Azure subscription not found. Run az login."
      );
    }

    return matching;
  }

  if (!accounts.length) {
    throw new Error("No enabled subscription found. Run az login.");
  }

  if (accounts.length === 1) return accounts[0];

  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout
  });

  try {
    accounts.forEach((account, i) =>
      console.log(`${i + 1}. ${account.name} — ${account.id}`)
    );

    const index = Number(
      await terminal.question("Subscription number: ")
    );

    if (!Number.isInteger(index) || !accounts[index - 1]) {
      throw new Error("Invalid subscription selection.");
    }

    return accounts[index - 1];
  } finally {
    terminal.close();
  }
}

function verifyFreeDatabase(dbArgs) {

  const db = azure([
    "sql",
    "db",
    "show",
    ...dbArgs,
    "--name",
    database
  ], "json");

  const tier = String(db.sku?.tier ?? "").toLowerCase();
  const sku = String(db.sku?.name ?? "").toLowerCase();

  // Supports legacy Azure SQL Free edition.
  // Legacy Free does not require AutoPause.

  if (tier === "free" && sku === "free") {
    console.log(
      `Verified LEGACY FREE database: ${db.name} (${db.status})`
    );
    return;
  }

  // Verify modern Azure SQL free-limit settings.

  const rest = azure([
    "rest",
    "--method",
    "get",
    "--url",
    `https://management.azure.com${db.id}?api-version=2025-01-01`
  ], "json");

  if (
    rest.properties?.useFreeLimit === true &&
    rest.properties?.freeLimitExhaustionBehavior === "AutoPause"
  ) {
    console.log(
      `Verified MODERN FREE-LIMIT database: ${db.name} (${db.status})`
    );
    return;
  }

  throw new Error(
    `Database ${db.name} (tier: ${db.sku?.tier ?? "unknown"}, ` +
    `SKU: ${db.sku?.name ?? "unknown"}) ` +
    "is not verified as free. Setup stopped to avoid unapproved database charges."
  );
}

function prepareDatabase(account, location, ip) {

  const suffix = createHash("sha256")
    .update(account.id.toLowerCase())
    .digest("hex")
    .slice(0, 16);

  const server = "study-sphere-" + suffix;

  const serverArgs = [
    "--resource-group", group,
    "--name", server
  ];

  const dbArgs = [
    "--resource-group", group,
    "--server", server
  ];

  console.log("Checking resource group...");

  if (!azure([
    "group",
    "exists",
    "--name",
    group
  ], "json")) {

    azure([
      "group",
      "create",
      "--name", group,
      "--location", location
    ]);
  }

  console.log("Checking Azure SQL server...");

  const servers = azure([
    "sql",
    "server",
    "list",
    "--resource-group",
    group
  ], "json");

  if (!servers.some(item => item.name === server)) {

    const me = azure([
      "ad",
      "signed-in-user",
      "show"
    ], "json");

    if (!me.id || !me.userPrincipalName) {
      throw new Error(
        "Sign in as a Microsoft Entra user who can manage Azure SQL."
      );
    }

    azure([
      "sql",
      "server",
      "create",
      ...serverArgs,
      "--location", location,
      "--enable-ad-only-auth",
      "--external-admin-principal-type", "User",
      "--external-admin-name", me.userPrincipalName,
      "--external-admin-sid", me.id,
      "--enable-public-network", "true",
      "--minimal-tls-version", "1.2"
    ]);
  }

  console.log("Checking StudySphere database...");

  const databases = azure([
    "sql",
    "db",
    "list",
    ...dbArgs
  ], "json");

  if (!databases.some(item => item.name === database)) {

    console.log(
      "Trying modern Azure SQL database with free limit and AutoPause..."
    );

    try {
      azure([
        "sql",
        "db",
        "create",
        ...dbArgs,
        "--name", database,
        "--edition", "GeneralPurpose",
        "--family", "Gen5",
        "--capacity", "2",
        "--compute-model", "Serverless",
        "--use-free-limit", "true",
        "--free-limit-exhaustion-behavior", "AutoPause"
      ]);

    } catch (error) {

      if (
        !/ProvisioningDisabled|DreamSpark|only free database edition/i
          .test(error.message)
      ) {
        throw error;
      }

      console.log(
        "Subscription rejected modern free-limit database."
      );

      console.log("Trying legacy Free edition instead...");

      try {
        azure([
          "sql",
          "db",
          "create",
          ...dbArgs,
          "--name", database,
          "--edition", "Free",
          "--service-objective", "Free"
        ]);

      } catch (legacyError) {
        throw new Error(
          "Modern and legacy free Azure SQL database creation both failed. " +
          "No paid database was requested.\n" +
          legacyError.message
        );
      }
    }

  } else {
    console.log(
      "Existing StudySphere database found; no new database created."
    );
  }

  // Verify the database is free before connecting.

  verifyFreeDatabase(dbArgs);

  console.log("Configuring client IP firewall rule...");

  azure([
    "sql",
    "server",
    "firewall-rule",
    "create",
    ...dbArgs,
    "--name", "AllowStudySphereClient",
    "--start-ip-address", ip,
    "--end-ip-address", ip
  ]);

  return server;
}

async function initialize(env) {

  for (let attempt = 1; attempt <= 3; attempt++) {

    const result = run(
      process.execPath,
      ["scripts/init-azure-db.mjs"],
      {
        capture: true,
        env
      }
    );

    if (result.status === 0) {
      if (result.stdout) {
        process.stdout.write(result.stdout);
      }

      console.log(
        "StudySphere database initialization completed."
      );
      return;
    }

    const error = [
      result.stderr,
      result.stdout,
      result.error?.message
    ].filter(Boolean).join("\n").trim() ||
      "Database initialization failed.";

    if (
      !/40613|is not currently available/i.test(error) ||
      attempt === 3
    ) {
      throw new Error(error);
    }

    console.log(
      "Database unavailable; retrying after 10 seconds..."
    );

    await delay(10000);
  }
}

async function main() {

  const { values } = parseArgs({
    options: {
      tenant: { type: "string" },
      subscription: { type: "string" },
      location: {
        type: "string",
        default: "centralindia"
      },
      browser: { type: "boolean" }
    }
  });

  for (const key of ["tenant", "subscription"]) {
    if (values[key] && !guid.test(values[key])) {
      throw new Error(
        `--${key} requires an Azure GUID.`
      );
    }
  }

  if (!/^[a-z0-9]+$/.test(values.location)) {
    throw new Error(
      "Use an Azure region code such as centralindia."
    );
  }

  if (
    !existsSync("package-lock.json") ||
    !existsSync("scripts/init-azure-db.mjs")
  ) {
    throw new Error(
      "Run this command inside the Study-Sphere-Azure project folder."
    );
  }

  const [major, minor] =
    process.versions.node.split(".").map(Number);

  if (major < 22 || (major === 22 && minor < 15)) {
    throw new Error(
      "Install Node.js 22.15 or later."
    );
  }

  requireSuccess(
    run(az, ["version"], { capture: true }),
    "Azure CLI is unavailable. Open a fresh VS Code terminal with Azure CLI installed."
  );

  const account = await selectSubscription(
    values.tenant,
    values.subscription,
    values.browser
  );

  azure([
    "account",
    "set",
    "--subscription",
    account.id
  ]);

  const active = azure([
    "account",
    "show"
  ], "json");

  if (
    active.id?.toLowerCase() !== account.id.toLowerCase() ||
    active.tenantId?.toLowerCase() !==
      account.tenantId.toLowerCase()
  ) {
    throw new Error(
      "Selected Azure subscription or tenant does not match."
    );
  }

  console.log(
    "Using Azure subscription: " + account.name
  );

  requireSuccess(
    run(
      npm,
      ["ci", "--no-audit", "--no-fund"]
    ),
    "Could not install dependencies."
  );

  const response = await fetch(
    "https://api.ipify.org",
    {
      signal: AbortSignal.timeout(10000)
    }
  );

  const ip = (await response.text()).trim();

  if (!response.ok || !isIPv4(ip)) {
    throw new Error(
      "Could not determine this computer's public IPv4 address."
    );
  }

  const server = prepareDatabase(
    account,
    values.location,
    ip
  );

  const env = {
    ...process.env,
    STUDY_SPHERE_DB_PROVIDER: "azure",
    AZURE_SQL_SERVER: server + ".database.windows.net",
    AZURE_SQL_DATABASE: database,
    AZURE_TOKEN_CREDENTIALS: "AzureCliCredential"
  };

  console.log("Initializing database...");

  await initialize(env);

  console.log("Starting StudySphere application...");

  requireSuccess(
    run(
      process.execPath,
      ["src/server.mjs"],
      { env }
    ),
    "StudySphere server stopped."
  );
}

main().catch(error => {
  console.error("\nSETUP ERROR:");
  console.error(error.message);
  process.exitCode = 1;
});
