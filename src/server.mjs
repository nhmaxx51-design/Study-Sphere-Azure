
import { createServer } from "node:http";
import { Readable } from "node:stream";
import { mkdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { sqlite } from "./data/sqlite.mjs";
import { createSite } from "./core/site.mjs";
import { assetType } from "./core/types.mjs";

const isVercel = Boolean(process.env.VERCEL);

const flags = Object.fromEntries(
  process.argv.slice(2).reduce((pairs, argument, i, list) => {
    if (argument === "--host" || argument === "--port") {
      pairs.push([argument.slice(2), list[i + 1]]);
    }
    return pairs;
  }, [])
);

const address =
  flags.host || process.env.HOST || "127.0.0.1";

const port = Number(
  flags.port || process.env.PORT || 3000
);

const provider = isVercel ? "sqlite" : (process.env.STUDY_SPHERE_DB_PROVIDER || "sqlite");

let dbPromise;

function getDatabase() {
  if (!dbPromise) {
    dbPromise = (async () => {
      if (provider === "azure") {
        const { openAzureDatabase } =
          await import("./data/azure.mjs");

        const db = await openAzureDatabase();

        try {
          await db.verifySchema();
          return db;
        } catch (error) {
          await db.close();
          throw error;
        }
      }
      if (provider === "sqlite") {

        const file = resolve(
          process.env.STUDY_SPHERE_DB ||
          (isVercel ? "/tmp/study-sphere.sqlite" : "data/study-sphere.sqlite")
        );

        mkdirSync(dirname(file), {
          recursive: true
        });

        return sqlite(file);
      }

      throw new Error(
        "Set STUDY_SPHERE_DB_PROVIDER to sqlite or azure."
      );
    })().catch(error => {
      dbPromise = undefined;
      throw error;
    });
  }

  return dbPromise;
}

const app = createSite(async path => {
  if (
    !/^\/(?:[a-zA-Z0-9_-]+\/)?[a-zA-Z0-9_.-]+$/.test(path) ||
    path.includes("..")
  ) {
    return null;
  }

  const type = assetType(path);

  if (!type) return null;

  try {
    return {
      body: await readFile(
        new URL("./public" + path, import.meta.url)
      ),
      type,
      filename: path.startsWith("/submission/")
        ? path.split("/").pop()
        : undefined
    };
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
});

export default async function handler(incoming, outgoing) {
  try {
    const db = await getDatabase();

    const host =
      incoming.headers.host || `${address}:${port}`;

    const scheme =
      incoming.headers["x-forwarded-proto"] === "https"
        ? "https"
        : "http";

    const origin =
      process.env.STUDY_SPHERE_ORIGIN ||
      `${scheme}://${host}`;

    if (
      !incoming.url?.startsWith("/") ||
      incoming.url.startsWith("//")
    ) {
      outgoing.writeHead(400);
      outgoing.end("Invalid request path");
      return;
    }

    const options = {
      method: incoming.method,
      headers: incoming.headers
    };

    if (
      incoming.method !== "GET" &&
      incoming.method !== "HEAD"
    ) {
      options.body = Readable.toWeb(incoming);
      options.duplex = "half";
    }

    const response = await app(
      new Request(origin + incoming.url, options),
      db
    );

    outgoing.writeHead(
      response.status,
      Object.fromEntries(response.headers)
    );

    if (response.body) {
      Readable.fromWeb(response.body).pipe(outgoing);
    } else {
      outgoing.end();
    }

  } catch (error) {
    console.error("StudySphere request failed:", error);

    if (!outgoing.headersSent) {
      outgoing.writeHead(500, {
        "content-type": "text/plain; charset=utf-8"
      });
    }

    outgoing.end(
      "StudySphere server error. Check deployment logs."
    );
  }
}

// Start a persistent HTTP server only when running locally.
if (!isVercel) {
  try {
    await getDatabase();

    const server = createServer(handler);

    server.listen(port, address, () => {
      console.log(
        `Study Sphere ready at http://${address}:${server.address().port}`
      );

      console.log(
        provider === "azure"
          ? "Database: Azure SQL"
          : "Database: local SQLite"
      );
    });

    server.on("close", () => {
      if (dbPromise) {
        void dbPromise
          .then(db => db.close())
          .catch(console.error);
      }
    });

  } catch (error) {
    console.error("StudySphere startup error:", error);
    process.exitCode = 1;
  }
}
