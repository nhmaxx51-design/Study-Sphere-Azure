const languages = {
  javascript: {
    filename: "main.js",
    detail: "JavaScript · Browser worker",
    examples: [
      ["Capacity estimator", [
        "// System Design: estimate peak requests per second.",
        "const activeLearners = 1_000;",
        "const requestsPerMinute = 12;",
        "const peak = activeLearners * requestsPerMinute / 60;",
        "const capacityPerReplica = 70;",
        "const replicas = Math.ceil(peak / capacityPerReplica);",
        "",
        "console.log('Peak traffic:', peak, 'requests/second');",
        "console.log('Minimum replicas:', replicas);",
        "",
      ].join("\n")],
      ["Read a line of input", [
        "// Add a learner name in Program input before running.",
        "const name = input().trim() || 'learner';",
        "print('Welcome to Study Sphere, ' + name + '!');",
        "",
      ].join("\n")],
    ],
  },
  python: {
    filename: "main.py",
    detail: "Python · Skulpt browser runtime",
    engines: ["/studio-python.js", "/studio-python-stdlib.js"],
    examples: [
      ["Learning score summary", [
        "# DP-900: turn transactional scores into an analytics summary.",
        "scores = [68, 75, 83, 91, 94]",
        "average = sum(scores) / len(scores)",
        "passed = [score for score in scores if score >= 75]",
        "",
        "print('Average score:', round(average, 1))",
        "print('Passed:', len(passed), 'of', len(scores))",
        "",
      ].join("\n")],
      ["Read two values", [
        "# Add two whole numbers on separate lines in Program input.",
        "completed = int(input('Completed lessons: '))",
        "total = int(input('Total lessons: '))",
        "print('Progress:', round(completed * 100 / total), '%')",
        "",
      ].join("\n")],
    ],
  },
  sql: {
    filename: "queries.sql",
    detail: "SQLite · In-memory database",
    engines: ["/studio-sql.js"],
    examples: [
      ["Course score analytics", [
        "-- DBMS: aggregate submitted scores with GROUP BY.",
        "CREATE TABLE attempts(course TEXT NOT NULL, score INTEGER);",
        "INSERT INTO attempts VALUES",
        "  ('DP-900', 76), ('DP-900', 92),",
        "  ('DBMS', 88), ('DBMS', 96),",
        "  ('Cloud Security', 82);",
        "",
        "SELECT course, COUNT(*) AS attempts,",
        "       ROUND(AVG(score), 1) AS average_score",
        "FROM attempts",
        "GROUP BY course",
        "ORDER BY average_score DESC;",
        "",
      ].join("\n")],
      ["Join students and enrollments", [
        "CREATE TABLE students(id INTEGER PRIMARY KEY, name TEXT);",
        "CREATE TABLE enrollments(student_id INTEGER, course TEXT);",
        "INSERT INTO students VALUES (1, 'Asha'), (2, 'Ravi');",
        "INSERT INTO enrollments VALUES (1, 'DBMS'), (2, 'DP-900');",
        "",
        "SELECT students.name, enrollments.course",
        "FROM students",
        "JOIN enrollments ON students.id = enrollments.student_id;",
        "",
      ].join("\n")],
    ],
  },
  html: {
    filename: "index.html",
    detail: "HTML and CSS · Isolated preview",
    examples: [
      ["Cloud access card", [
        "<style>",
        "  .access-card { max-width: 380px; margin: 30px auto;",
        "    padding: 24px; border-radius: 16px; color: #f7edff;",
        "    background: linear-gradient(135deg, #24183c, #513778); }",
        "  .role { color: #d9c1ff; letter-spacing: .08em; }",
        "</style>",
        "",
        '<article class="access-card">',
        '  <p class="role">STUDENT</p>',
        "  <h1>Course access</h1>",
        "  <p>Read materials and submit your own work.</p>",
        "</article>",
        "",
      ].join("\n")],
      ["Semantic course table", [
        "<style>",
        "  table { border-collapse: collapse; width: 100%; }",
        "  td, th { border-bottom: 1px solid #ddd; padding: 10px; }",
        "  thead { background: #ede7fa; }",
        "</style>",
        "<table>",
        "  <caption>Study Sphere lesson progress</caption>",
        '  <thead><tr><th scope="col">Course</th><th scope="col">Completed</th></tr></thead>',
        "  <tbody><tr><td>DBMS</td><td>4 of 6</td></tr></tbody>",
        "</table>",
        "",
      ].join("\n")],
    ],
  },
};

const byId = id => document.getElementById(id);
const editor = byId("source");
const input = byId("stdin");
const runButton = byId("run");
const stopButton = byId("stop");
const examples = byId("examples");
const output = byId("output");
const empty = byId("empty");
const sqlResults = byId("sql-results");
const preview = byId("preview");
const status = byId("status");
const notice = byId("notice");
const clearButton = byId("clear");
const languageButtons = [...document.querySelectorAll("[data-language]")];
const drafts = readDrafts();
const cache = new Map();
const runner = document.createElement("iframe");
runner.setAttribute("sandbox", "allow-scripts");
runner.title = "Isolated code runner";
runner.referrerPolicy = "no-referrer";
runner.hidden = true;
let resolveRunner;
const runnerReady = new Promise(resolve => { resolveRunner = resolve; });
let active = null;
let language = null;
let undo = null;
let saveTimer;
let noticeTimer;

function readDrafts() {
  try {
    const saved = JSON.parse(localStorage.getItem("selunara-studio-drafts-v1") || "{}");
    if (saved && typeof saved === "object") {
      return Object.fromEntries(Object.entries(saved)
        .filter(([mode, state]) => Object.hasOwn(languages, mode) && state &&
          typeof state.code === "string" && state.code.length <= 60000 &&
          typeof state.stdin === "string" && state.stdin.length <= 12000));
    }
  } catch {
    return {};
  }
  return {};
}

function persistDraft() {
  drafts[language] = { code: editor.value, stdin: input.value };
  try {
    localStorage.setItem("selunara-studio-drafts-v1", JSON.stringify(drafts));
  } catch {
    byId("editor-hint").textContent = "Run with Ctrl + Enter · Drafts are available until this page closes";
  }
}

function draftChanged() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(persistDraft, 250);
}

function refreshLines() {
  const count = editor.value.split("\n").length;
  const numbers = byId("line-numbers");
  numbers.textContent = Array.from({ length: count }, (_, i) => i + 1).join("\n");
  numbers.parentElement.scrollTop = editor.scrollTop;
}

function setStatus(text, state = "ready") {
  status.textContent = text;
  status.dataset.state = state;
}

function showNotice(text) {
  clearTimeout(noticeTimer);
  notice.textContent = text;
  noticeTimer = setTimeout(() => { notice.textContent = ""; }, 2800);
}

function resetOutput() {
  output.hidden = true;
  output.textContent = "";
  output.classList.remove("has-error");
  sqlResults.hidden = true;
  sqlResults.replaceChildren();
  preview.hidden = true;
  preview.removeAttribute("srcdoc");
  empty.hidden = false;
  empty.textContent = language === "html" ? "Run the preview to see the page here." : "Run your code to see its output here.";
  byId("run-time").textContent = "";
  clearButton.hidden = true;
}

function addOutput(text, error = false) {
  empty.hidden = true;
  output.hidden = false;
  output.classList.toggle("has-error", error || output.classList.contains("has-error"));
  output.append(text);
  output.scrollTop = output.scrollHeight;
  clearButton.hidden = false;
}

function showSqlResults(results) {
  for (const [index, result] of results.slice(0, 6).entries()) {
    if (!result || !Array.isArray(result.columns) || !Array.isArray(result.rows)) continue;
    const columns = result.columns.slice(0, 12);
    const table = document.createElement("table");
    const caption = table.createCaption();
    const remaining = Number(result.moreRows) || 0;
    const remainingColumns = Number(result.moreColumns) || 0;
    caption.textContent = "Result " + (index + 1) + (remaining ? " · " + remaining + " more rows" : "") +
      (remainingColumns ? " · " + remainingColumns + " more columns" : "");
    const header = table.createTHead().insertRow();
    for (const value of columns) {
      const cell = document.createElement("th");
      cell.scope = "col";
      cell.textContent = cellText(value);
      header.append(cell);
    }
    const body = table.createTBody();
    for (const values of result.rows.slice(0, 80)) {
      if (!Array.isArray(values)) continue;
      const row = body.insertRow();
      for (const value of values.slice(0, columns.length)) row.insertCell().textContent = cellText(value);
    }
    const wrapper = document.createElement("div");
    wrapper.className = "result-table";
    wrapper.tabIndex = 0;
    wrapper.setAttribute("role", "region");
    wrapper.setAttribute("aria-label", caption.textContent);
    wrapper.append(table);
    sqlResults.append(wrapper);
  }
  if (sqlResults.childElementCount) {
    sqlResults.hidden = false;
    empty.hidden = true;
    clearButton.hidden = false;
  }
}

function cellText(value) {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  return typeof value === "string" ? value.slice(0, 250) : "";
}

function selectLanguage(next) {
  if (next === language) return;
  if (language) {
    clearTimeout(saveTimer);
    persistDraft();
  }
  if (active) cancelRun();
  language = next;
  const settings = languages[language];
  for (const button of languageButtons) button.setAttribute("aria-pressed", String(button.dataset.language === language));
  byId("filename").textContent = settings.filename;
  byId("language-detail").textContent = settings.detail;
  byId("run-label").textContent = language === "html" ? "Run preview" : "Run code";
  byId("result-title").textContent = language === "html" ? "Preview" : "Output";
  byId("result-detail").textContent = language === "html" ? "Rendered HTML and CSS"
    : language === "sql" ? "Query results and errors" : "Program output and errors";
  input.closest("details").hidden = language === "html" || language === "sql";
  examples.replaceChildren(...settings.examples.map(([label], index) => new Option(label, String(index))));
  editor.value = drafts[next]?.code ?? settings.examples[0][1];
  input.value = drafts[next]?.stdin || "";
  undo = null;
  byId("reset").textContent = "Reset";
  editor.scrollTop = 0;
  refreshLines();
  resetOutput();
  setStatus("Ready");
}

function replaceSource(text) {
  undo = editor.value;
  editor.value = text;
  editor.scrollTop = 0;
  byId("reset").textContent = "Undo edit";
  refreshLines();
  persistDraft();
}

async function loadAsset(path, signal, binary = false) {
  if (cache.has(path)) return cache.get(path);
  const response = await fetch(path, { signal, credentials: "same-origin" });
  if (!response.ok) throw new Error("Could not load the coding runtime.");
  const asset = binary ? await response.arrayBuffer() : await response.text();
  cache.set(path, asset);
  return asset;
}

function waitForRunner() {
  let timeout;
  const deadline = new Promise((_, reject) => {
    timeout = setTimeout(() => reject(new Error("The isolated runner did not load. Reload this page and try again.")), 4800);
  });
  return Promise.race([runnerReady, deadline]).finally(() => clearTimeout(timeout));
}

function finishRun(job, label, kind = "ready") {
  if (active !== job) return;
  clearTimeout(job.timeout);
  active = null;
  runButton.disabled = false;
  stopButton.hidden = true;
  setStatus(label, kind);
  const seconds = ((performance.now() - job.began) / 1000).toFixed(2);
  byId("run-time").textContent = seconds + " s";
}

function cancelRun() {
  const job = active;
  if (!job) return;
  job.controller.abort();
  runner.contentWindow?.postMessage({ service: "selunara-studio", action: "cancel", runId: job.id }, "*");
  addOutput((output.textContent ? "\n" : "") + "Execution stopped.");
  finishRun(job, "Stopped");
}

function renderPreview(code) {
  const before = performance.now();
  const safe = sanitizeHtml(code);
  const policy = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'";
  preview.srcdoc = '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta http-equiv="Content-Security-Policy" content="' + policy + '">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<style>body{margin:14px;font:16px/1.5 system-ui,sans-serif;color:#1a132a;background:#fff}img{max-width:100%}</style>' +
    "</head><body>" + safe.html + "</body></html>";
  empty.hidden = true;
  preview.hidden = false;
  clearButton.hidden = false;
  setStatus("Preview ready", "passed");
  byId("run-time").textContent = ((performance.now() - before) / 1000).toFixed(2) + " s";
  if (safe.removed) showNotice("Preview disabled unsupported or network-capable HTML.");
}

function sanitizeHtml(code) {
  const allowedElements = new Set([
    "a", "article", "aside", "b", "blockquote", "br", "caption", "code", "dd", "details", "div",
    "dl", "dt", "em", "figcaption", "figure", "footer", "header", "h1", "h2", "h3", "h4", "h5", "h6",
    "hr", "i", "img", "kbd", "li", "main", "mark", "nav", "ol", "p", "pre", "s", "section", "small",
    "span", "strong", "style", "sub", "summary", "sup", "table", "tbody", "td", "th", "thead", "time", "tr", "u", "ul",
  ]);
  const allowedAttributes = new Set([
    "alt", "class", "colspan", "datetime", "dir", "height", "id", "lang", "open", "role", "rowspan", "scope", "style", "title", "width",
  ]);
  const template = document.createElement("template");
  template.innerHTML = code;
  let removed = 0;
  for (const node of template.content.querySelectorAll("*")) {
    if (node.namespaceURI !== "http://www.w3.org/1999/xhtml" || !allowedElements.has(node.localName)) {
      node.remove();
      removed += 1;
      continue;
    }
    for (const { name, value } of [...node.attributes]) {
      const inlineImage = node.localName === "img" && name === "src" &&
        /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(value);
      const fragment = node.localName === "a" && name === "href" && /^#[\w.-]*$/.test(value);
      if (allowedAttributes.has(name) || /^aria-[a-z0-9-]+$/.test(name) || inlineImage || fragment) continue;
      node.removeAttribute(name);
      removed += 1;
    }
  }
  return { html: template.innerHTML, removed };
}

async function run() {
  if (active) return;
  clearTimeout(saveTimer);
  persistDraft();
  resetOutput();
  const code = editor.value;
  if (!code.trim()) {
    setStatus("Missing code", "error");
    addOutput("Enter your code or load an example.", true);
    editor.focus();
    return;
  }
  if (language === "html") {
    renderPreview(code);
    return;
  }

  const currentLanguage = language;
  const job = { id: crypto.randomUUID(), controller: new AbortController(), began: performance.now() };
  active = job;
  runButton.disabled = true;
  stopButton.hidden = false;
  setStatus("Loading runtime", "running");
  empty.textContent = "Preparing the coding environment…";
  try {
    const signal = job.controller.signal;
    const files = [...(languages[currentLanguage].engines || []), "/studio-worker.js"];
    const [scripts, wasm] = await Promise.all([
      Promise.all(files.map(path => loadAsset(path, signal))),
      currentLanguage === "sql" ? loadAsset("/studio-sql.wasm", signal, true) : undefined,
      waitForRunner(),
    ]);
    if (active !== job) return;
    setStatus("Running", "running");
    empty.textContent = "Waiting for output…";
    job.timeout = setTimeout(() => {
      if (active !== job) return;
      runner.contentWindow?.postMessage({ service: "selunara-studio", action: "cancel", runId: job.id }, "*");
      addOutput("No response from the execution environment.", true);
      finishRun(job, "Timed out", "error");
    }, 8000);
    const binary = wasm?.slice(0);
    const payload = {
      service: "selunara-studio", action: "run", runId: job.id,
      language: currentLanguage, code, stdin: input.value, scripts, wasm: binary,
    };
    runner.contentWindow.postMessage(payload, "*", binary ? [binary] : []);
  } catch (error) {
    if (active !== job) return;
    addOutput(error.message || "The coding runtime could not start.", true);
    finishRun(job, "Unable to run", "error");
  }
}

window.addEventListener("message", event => {
  if (event.source !== runner.contentWindow || event.origin !== "null") return;
  const data = event.data;
  if (!data || data.service !== "selunara-runner") return;
  if (data.status === "ready") resolveRunner();
  const job = active;
  if (!job || data.runId !== job.id) return;
  if (data.status === "stdout" && typeof data.text === "string") {
    addOutput(data.text.slice(0, 28000));
  } else if (data.status === "done") {
    if (Array.isArray(data.results)) showSqlResults(data.results);
    if (!output.textContent && sqlResults.hidden) addOutput("The program finished without printing output.");
    finishRun(job, "Completed", "passed");
  } else if (data.status === "error" || data.status === "timeout") {
    addOutput((output.textContent ? "\n" : "") + String(data.message || "Runtime error.").slice(0, 8000), true);
    finishRun(job, data.status === "timeout" ? "Timed out" : "Error", "error");
  }
});

editor.addEventListener("input", () => {
  if (undo !== null) {
    undo = null;
    byId("reset").textContent = "Reset";
  }
  refreshLines();
  draftChanged();
});
editor.addEventListener("scroll", () => { byId("line-numbers").parentElement.scrollTop = editor.scrollTop; });
editor.addEventListener("keydown", event => {
  if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
    event.preventDefault();
    run();
  }
});
input.addEventListener("input", draftChanged);
window.addEventListener("pagehide", () => { if (language) persistDraft(); });
for (const button of languageButtons) button.addEventListener("click", () => selectLanguage(button.dataset.language));
runButton.addEventListener("click", run);
stopButton.addEventListener("click", cancelRun);
clearButton.addEventListener("click", () => {
  resetOutput();
  if (!active) setStatus("Ready");
});
byId("load-example").addEventListener("click", () => {
  replaceSource(languages[language].examples[Number(examples.value)][1]);
  showNotice("Example loaded.");
});
byId("reset").addEventListener("click", () => {
  if (undo === null) {
    replaceSource(languages[language].examples[0][1]);
    showNotice("Starter code restored.");
    return;
  }
  editor.value = undo;
  undo = null;
  byId("reset").textContent = "Reset";
  refreshLines();
  persistDraft();
  showNotice("Previous draft restored.");
});
byId("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(editor.value);
    showNotice("Code copied.");
  } catch {
    editor.focus();
    editor.select();
    showNotice("Code selected. Use your device's copy command.");
  }
});
byId("download").addEventListener("click", () => {
  const file = new Blob([editor.value], { type: "text/plain; charset=utf-8" });
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = languages[language].filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showNotice("Code download started.");
});

selectLanguage("javascript");
runner.src = "/studio-runner.html";
document.body.append(runner);
