import sql from "mssql";

const execute = Symbol("execute");

function azureConfig(env) {
  const server = env.AZURE_SQL_SERVER?.trim();
  const database = env.AZURE_SQL_DATABASE?.trim();
  if (!server || !/^[a-z0-9-]+\.database\.windows\.net$/i.test(server) || !database) {
    throw new Error("Set AZURE_SQL_SERVER to your Azure SQL FQDN and AZURE_SQL_DATABASE to its database name.");
  }
  return {
    server,
    database,
    authentication: { type: "azure-active-directory-default", options: {} },
    options: { encrypt: true, trustServerCertificate: false, enableArithAbort: true, abortTransactionOnError: true },
    connectionTimeout: 45000,
    requestTimeout: 30000,
    pool: { max: 8, min: 0, idleTimeoutMillis: 30000 },
  };
}

export function parameterizeAzureSql(statement, values) {
  let index = 0;
  const tokens = /'(?:''|[^'])*'|"(?:""|[^"])*"|\[(?:\]\]|[^\]])*\]|--[^\r\n]*|\/\*[\s\S]*?\*\/|\?/g;
  const query = statement.replace(tokens, token => token === "?" ? "@p" + index++ : token);
  if (index !== values.length) throw new RangeError("SQL placeholder and value counts differ.");
  return query;
}

function statementRequest(target, query, values) {
  const request = new sql.Request(target);
  for (const [index, value] of values.entries()) request.input("p" + index, value);
  return request.query(query);
}

export function openAzureDatabase(env = process.env) {
  return connectSqlServer(azureConfig(env));
}

export async function connectSqlServer(config) {
  const pool = new sql.ConnectionPool(config);
  pool.on("error", error => console.error("Study Sphere Azure SQL pool error:", error.message));
  try {
    await pool.connect();
  } catch (error) {
    await pool.close().catch(() => {});
    throw new Error("Azure SQL connection failed. Check Azure CLI sign-in, database name, and the server firewall. " + error.message, { cause: error });
  }

  async function withTransaction(work, isolation = sql.ISOLATION_LEVEL.READ_COMMITTED) {
    const transaction = new sql.Transaction(pool);
    let rolledBack = false;
    transaction.on("rollback", () => { rolledBack = true; });
    await transaction.begin(isolation);
    try {
      const result = await work(transaction);
      await transaction.commit();
      return result;
    } catch (error) {
      if (!rolledBack) await transaction.rollback().catch(() => {});
      throw error;
    }
  }

  return {
    dialect: "azure",
    prepare(statement) {
      return {
        bind(...values) {
          const query = parameterizeAzureSql(statement, values);
          const invoke = target => statementRequest(target, query, values);
          const run = async target => {
            const result = await invoke(target);
            return { changes: (result.rowsAffected ?? []).reduce((total, rows) => total + rows, 0) };
          };
          return {
            async first() { return (await invoke(pool)).recordset?.[0] ?? null; },
            async all() { return { results: (await invoke(pool)).recordset ?? [] }; },
            run: () => run(pool),
            [execute]: run,
          };
        },
      };
    },
    batch(statements) {
      return withTransaction(async transaction => {
        const results = [];
        for (const statement of statements) results.push(await statement[execute](transaction));
        return results;
      });
    },
    migrate(batches) {
      return withTransaction(async transaction => {
        const raw = query => new sql.Request(transaction).batch(query);
        await raw(`
          DECLARE @lock_result int;
          EXEC @lock_result = sys.sp_getapplock @Resource = 'study-sphere-migrations',
            @LockMode = 'Exclusive', @LockOwner = 'Transaction', @LockTimeout = 20000;
          IF @lock_result < 0 THROW 50001, 'Could not lock the Study Sphere schema.', 1;
          IF OBJECT_ID('dbo.study_sphere_schema_versions', 'U') IS NULL
            CREATE TABLE dbo.study_sphere_schema_versions (version int NOT NULL PRIMARY KEY);
        `);
        const current = await raw("SELECT version FROM dbo.study_sphere_schema_versions WHERE version = 1");
        if (current.recordset.length) return false;
        for (const batch of batches) await raw(batch);
        await raw("INSERT INTO dbo.study_sphere_schema_versions (version) VALUES (1)");
        return true;
      });
    },
    async verifySchema() {
      const versions = await new sql.Request(pool).query(`
        IF OBJECT_ID('dbo.study_sphere_schema_versions', 'U') IS NULL
          SELECT CAST(0 AS int) AS version;
        ELSE
          EXEC(N'SELECT ISNULL(MAX(version), 0) AS version FROM dbo.study_sphere_schema_versions');`);
      if (versions.recordset?.[0]?.version !== 1) {
        throw new Error("Initialize the Azure SQL schema with npm.cmd run db:azure:init before starting the app.");
      }
    },
    close: () => pool.close(),
  };
}
