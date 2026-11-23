import { handleApi, responseHeaders } from "../api.mjs";

const runnerPath = "/studio-runner.html";
const runnerScriptTag = '<script src="/studio-runner.js" defer></script>';
const assetDecoder = new TextDecoder();

function decodeAsset(body) {
  return typeof body === "string" ? body : assetDecoder.decode(body);
}

async function isolateRunnerAsset(getAsset, asset) {
  const script = await getAsset("/studio-runner.js");
  const shell = decodeAsset(asset.body);
  if (!script || !shell.includes(runnerScriptTag)) throw new Error("Coding Studio runner assets are incomplete.");
  const source = decodeAsset(script.body).replace(/\r\n?/g, "\n");
  if (/<\/script/i.test(source)) throw new Error("Coding Studio runner cannot be embedded safely.");
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(source)));
  const digest = btoa(String.fromCharCode(...hash));
  return {
    ...asset,
    body: shell.replace(runnerScriptTag, () => "<script>" + source + "</script>"),
    csp: `default-src 'none'; script-src 'sha256-${digest}' 'unsafe-eval' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src 'none'; frame-ancestors 'self'; frame-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; sandbox allow-scripts`,
  };
}

function assetHeaders(path, asset) {
  const headers = responseHeaders();
  if (path === "/studio.html") {
    headers["Content-Security-Policy"] += "; frame-src 'self'";
  } else if (path === runnerPath) {
    delete headers["X-Frame-Options"];
    headers["Content-Security-Policy"] = asset.csp;
  }
  return {
    ...headers,
    "Content-Type": asset.type,
    "Cache-Control": "no-cache",
    "X-Selunara-Asset": "1",
    ...(asset.filename ? { "Content-Disposition": "attachment; filename=" + asset.filename } : {}),
  };
}

export function createSite(getAsset) {
  return async (request, db) => {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) return handleApi(request, db);
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method not allowed", { status: 405, headers: responseHeaders() });
    }

    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    const staticAsset = await getAsset(path);
    if (!staticAsset) return new Response("Page not found", { status: 404, headers: responseHeaders() });
    const asset = path === runnerPath ? await isolateRunnerAsset(getAsset, staticAsset) : staticAsset;

    return new Response(request.method === "HEAD" ? null : asset.body, {
      headers: assetHeaders(path, asset),
    });
  };
}
