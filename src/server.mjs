import { createServer } from "node:http";
import { Readable } from "node:stream";
import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { sqlite } from "./data/sqlite.mjs";
import { createSite } from "./core/site.mjs";
import { assetType } from "./core/types.mjs";

const flags = Object.fromEntries(process.argv.slice(2).reduce((pairs, argument, i, list) => {
  if (argument === "--host" || argument === "--port") pairs.push([argument.slice(2), list[i + 1]]);
  return pairs;
}, []));
const address = flags.host || process.env.HOST || "127.0.0.1";
const port = Number(flags.port || process.env.PORT || 3000);
const provider = process.env.STUDY_SPHERE_DB_PROVIDER || "sqlite";
let db;
try {
  if (provider === "azure") {
    const { openAzureDatabase } = await import("./data/azure.mjs");
    db = await openAzureDatabase();
    await db.verifySchema();
  } else if (provider === "sqlite") {
    const file = resolve(process.env.STUDY_SPHERE_DB || "data/study-sphere.sqlite");
    mkdirSync(dirname(file), { recursive: true });
    db = sqlite(file);
  } else {
    throw new Error("Set STUDY_SPHERE_DB_PROVIDER to sqlite or azure.");
  }
} catch (error) {
  if (db) await db.close();
  console.error(error.message);
  process.exit(1);
}

const app = createSite(async path => {
  if (!/^\/(?:[a-zA-Z0-9_-]+\/)?[a-zA-Z0-9_.-]+$/.test(path) || path.includes("..")) return null;
  const type = assetType(path);
  if (!type) return null;
  try {
    return { body: await readFile(new URL("./public" + path, import.meta.url)), type,
      filename: path.startsWith("/submission/") ? path.split("/").pop() : undefined };
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
});

const server = createServer(async (incoming, outgoing) => {
  try {
    const host = incoming.headers.host || `${address}:${port}`;
    const scheme = incoming.headers["x-forwarded-proto"] === "https" ? "https" : "http";
    const origin = process.env.STUDY_SPHERE_ORIGIN || `${scheme}://${host}`;
    if (!incoming.url?.startsWith("/") || incoming.url.startsWith("//")) {
      outgoing.writeHead(400).end("Invalid request path");
      return;
    }
    const options = { method: incoming.method, headers: incoming.headers };
    if (incoming.method !== "GET" && incoming.method !== "HEAD") {
      options.body = Readable.toWeb(incoming);
      options.duplex = "half";
    }
    const response = await app(new Request(origin + incoming.url, options), db);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(outgoing);
    else outgoing.end();
  } catch (error) {
    console.error("Study Sphere server error", error);
    if (!outgoing.headersSent) outgoing.writeHead(500);
    outgoing.end("Internal server error");
  }
});

server.listen(port, address, () => {
  console.log(`Study Sphere ready at http://${address}:${server.address().port}`);
  console.log(provider === "azure" ? "Database: Azure SQL" : "Database: local SQLite");
});
server.on("close", () => { void db.close(); });
