"use strict";

const targetOrigin = new URL(location.href).origin;
const allowedLanguages = new Set(["javascript", "python", "sql"]);
const executionLimitMs = 6500;
let running = null;

function reply(runId, status, detail = {}) {
  window.parent.postMessage({ service: "selunara-runner", runId, status, ...detail }, targetOrigin);
}

function finish(run, status, detail = {}) {
  if (running !== run) return;
  clearTimeout(run.timer);
  run.worker.terminate();
  URL.revokeObjectURL(run.url);
  running = null;
  reply(run.id, status, detail);
}

function execute(data) {
  if (running) finish(running, "cancelled");
  if (!allowedLanguages.has(data.language) || typeof data.code !== "string" || data.code.length > 60000 ||
      typeof data.stdin !== "string" || data.stdin.length > 12000 ||
      !Array.isArray(data.scripts) || data.scripts.length < 1 || data.scripts.length > 3 ||
      data.scripts.some(script => typeof script !== "string" || script.length > 950000) ||
      (data.language === "sql" && (!(data.wasm instanceof ArrayBuffer) || data.wasm.byteLength > 1000000))) {
    reply(data.runId, "error", { message: "The runtime or source exceeded the studio limit." });
    return;
  }

  const source = new Blob(data.scripts.flatMap(script => [script, "\n;\n"]), { type: "text/javascript" });
  const url = URL.createObjectURL(source);
  let worker;
  try {
    worker = new Worker(url);
  } catch {
    URL.revokeObjectURL(url);
    reply(data.runId, "error", { message: "This browser could not open the isolated worker." });
    return;
  }

  const run = { id: data.runId, worker, url, messages: 0, sent: 0 };
  running = run;
  run.timer = setTimeout(() => finish(run, "timeout", { message: "Execution exceeded the 6.5-second limit." }), executionLimitMs);
  worker.onmessage = ({ data: result }) => {
    if (running !== run || !result || typeof result !== "object") return;
    if (result.kind === "stdout" && typeof result.text === "string") {
      run.messages += 1;
      run.sent += result.text.length;
      if (run.messages > 320 || run.sent > 28000) {
        finish(run, "error", { message: "The program exceeded the studio output limit." });
        return;
      }
      reply(run.id, "stdout", { text: result.text });
      return;
    }
    if (result.kind === "done") {
      finish(run, "done", { results: Array.isArray(result.results) ? result.results : undefined });
      return;
    }
    if (result.kind === "error" && typeof result.message === "string") {
      finish(run, "error", { message: result.message.slice(0, 8000) });
    }
  };
  worker.onerror = event => {
    event.preventDefault();
    finish(run, "error", { message: event.message || "The coding runtime could not start." });
  };
  worker.onmessageerror = () => finish(run, "error", { message: "The runtime returned unreadable output." });
  const job = { language: data.language, code: data.code, stdin: data.stdin, wasm: data.wasm };
  if (job.wasm instanceof ArrayBuffer) worker.postMessage(job, [job.wasm]);
  else worker.postMessage(job);
}

window.addEventListener("message", event => {
  if (event.source !== window.parent || event.origin !== targetOrigin) return;
  const data = event.data;
  if (!data || data.service !== "selunara-studio" || typeof data.runId !== "string") return;
  if (data.action === "run") execute(data);
  if (data.action === "cancel" && running?.id === data.runId) finish(running, "cancelled");
});

reply("", "ready");
