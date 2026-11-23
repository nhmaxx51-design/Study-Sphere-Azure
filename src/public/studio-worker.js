(() => {
  "use strict";

  const send = self.postMessage.bind(self);
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
  const disabledApis = [
    "fetch", "XMLHttpRequest", "WebSocket", "WebTransport", "EventSource", "importScripts",
    "Worker", "SharedWorker", "BroadcastChannel", "postMessage", "close",
    "indexedDB", "caches",
  ];

  function lockDownGlobals() {
    for (const name of disabledApis) {
      try {
        Object.defineProperty(self, name, { value: undefined, writable: false, configurable: false });
      } catch {
        // The worker's CSP independently denies all network connections.
      }
    }
  }

  function stringify(value) {
    if (typeof value === "string") return value;
    if (typeof value === "object" && value !== null) {
      try {
        return JSON.stringify(value, (_, entry) => typeof entry === "bigint" ? String(entry) : entry, 2);
      } catch {
        return Object.prototype.toString.call(value);
      }
    }
    return String(value);
  }

  function outputWriter() {
    let characters = 0;
    let messages = 0;
    return text => {
      const chunk = String(text);
      characters += chunk.length;
      messages += 1;
      if (characters > 26000 || messages > 300) throw new Error("Output limit reached.");
      send({ kind: "stdout", text: chunk });
    };
  }

  async function javaScript(code, read, output) {
    const write = (...values) => output(values.map(stringify).join(" ") + "\n");
    const console = Object.freeze({ log: write, info: write, warn: write, error: write, table: write, dir: write });
    const program = new AsyncFunction("input", "print", "console", '"use strict";\n' + code + '\n//# sourceURL=selunara-user.js');
    const answer = await program(read, write, console);
    if (answer !== undefined) output(stringify(answer) + "\n");
  }

  async function python(code, read, output) {
    const sk = globalThis.Sk;
    if (!sk) throw new Error("Python runtime is unavailable.");
    sk.configure({
      output,
      read(path) {
        if (Object.hasOwn(sk.builtinFiles.files, path)) return sk.builtinFiles.files[path];
        throw new Error("The module is unavailable in this browser runtime: " + path);
      },
      inputfun(prompt) {
        if (prompt) output(prompt);
        return Promise.resolve(read());
      },
      inputfunTakesPrompt: true,
      __future__: sk.python3,
      execLimit: 4300,
      yieldLimit: 100,
    });
    await sk.misceval.asyncToPromise(() => sk.importMainWithBody("<studio>", false, code, true));
  }

  function sqlValue(value) {
    if (value instanceof Uint8Array) return "[Binary " + value.length + " bytes]";
    if (typeof value === "string" && value.length > 250) return value.slice(0, 250) + "…";
    return value;
  }

  async function sqlite(code, wasm) {
    if (typeof initSqlJs !== "function") throw new Error("SQLite runtime is unavailable.");
    const SQL = await initSqlJs({ wasmBinary: new Uint8Array(wasm) });
    const db = new SQL.Database();
    try {
      db.run("PRAGMA hard_heap_limit=33554432; PRAGMA max_page_count=512; PRAGMA temp_store=MEMORY;");
      const result = db.exec(code);
      return result.slice(0, 6).map(({ columns, values }) => ({
        columns: columns.slice(0, 12).map(sqlValue),
        rows: values.slice(0, 80).map(row => row.slice(0, 12).map(sqlValue)),
        moreRows: Math.max(0, values.length - 80),
        moreColumns: Math.max(0, columns.length - 12),
      }));
    } finally {
      db.close();
    }
  }

  function describeError(error, language) {
    const message = error instanceof Error ? error.name + ": " + error.message : String(error);
    if (language === "javascript" && error?.stack) {
      const location = error.stack.match(/selunara-user\.js:(\d+):(\d+)/);
      if (location) return message + "\nLine " + Math.max(1, Number(location[1]) - 3) + ", column " + location[2];
    }
    return message;
  }

  self.onmessage = async ({ data }) => {
    self.onmessage = null;
    lockDownGlobals();
    const { language, code, stdin, wasm } = data;
    const inputLines = stdin ? stdin.replace(/\r\n?/g, "\n").split("\n") : [];
    let position = 0;
    const read = () => inputLines[position++] ?? "";
    const output = outputWriter();
    try {
      let results;
      if (language === "javascript") await javaScript(code, read, output);
      if (language === "python") await python(code, read, output);
      if (language === "sql") results = await sqlite(code, wasm);
      send({ kind: "done", results });
    } catch (error) {
      send({ kind: "error", message: describeError(error, language) });
    }
  };
})();
