const storageKey = "study-sphere.practice.completed.v1";
const labs = [
  { id: "azure-data", slug: "dp-900", subject: "DP-900", title: "Choose an Azure data service",
    intro: "Match each workload with the Azure or Microsoft cloud data service that best fits it.", render: azureExercise },
  { id: "access-control", slug: "cloud-security", subject: "Cloud Security", title: "Build a least-privilege policy",
    intro: "Assign the minimum permissions each role needs. Students read materials and submit their own work. Instructors read and publish materials and view course scores. Reviewers only view course scores.", render: accessExercise },
  { id: "capacity", slug: "system-design", subject: "System Design", title: "Size the platform for peak traffic",
    intro: "Choose a cache hit rate and replica count. The application must keep serving peak traffic at 80% utilization or lower after losing one replica.", render: capacityExercise },
  { id: "query", slug: "dbms", subject: "DBMS", title: "Build a course scores query",
    intro: "Use the SQL clauses to show the average score of submitted attempts for each course, highest average first.", render: queryExercise },
];

const azureCases = [
  { id: "orders", title: "Course enrollments", prompt: "Record students and enrollments with relationships, constraints, and all-or-nothing writes.",
    solution: "sql", why: "Azure SQL Database supports relational tables, constraints, and ACID transactions." },
  { id: "assets", title: "PDF study guides", prompt: "Store large objects such as PDFs and lecture recordings and download them by object key.",
    solution: "blob", why: "Azure Blob Storage stores objects such as documents, audio, and video." },
  { id: "catalog", title: "Global study activity", prompt: "Store evolving JSON events with database-managed replication across multiple regions.",
    solution: "cosmos", why: "Azure Cosmos DB for NoSQL manages JSON items, partitioning, and geographic replication." },
  { id: "analysis", title: "Term analytics", prompt: "Run SQL analytics on curated data from several systems for reporting and dashboards.",
    solution: "fabric", why: "Fabric Warehouse supports SQL analytics across curated, integrated datasets." },
];

const permissionRoles = [
  { label: "Student", allowed: ["read", "submit"] },
  { label: "Instructor", allowed: ["read", "publish", "scores"] },
  { label: "Reviewer", allowed: ["scores"] },
];
const rights = [
  ["read", "Read materials"],
  ["submit", "Submit own work"],
  ["publish", "Publish materials"],
  ["scores", "View course scores"],
];

const attempts = [
  ["DP-900", "Asha", 85, "submitted"], ["DP-900", "Ravi", 79, "submitted"],
  ["DP-900", "Jaya", 95, "draft"],
  ["Cloud Security", "Asha", 72, "submitted"], ["Cloud Security", "Ravi", 88, "submitted"],
  ["System Design", "Jaya", 74, "submitted"], ["System Design", "Asha", 85, "submitted"],
  ["DBMS", "Jaya", 92, "submitted"], ["DBMS", "Ravi", 96, "submitted"],
  ["DBMS", "Asha", 40, "draft"],
];
const queryParts = {
  projection: {
    label: "SELECT",
    choices: [
      ["", "Choose columns"], ["mean", "course, AVG(score) AS average_score"],
      ["count", "course, COUNT(*) AS attempt_count"], ["rows", "student, score"],
    ],
  },
  filter: {
    label: "WHERE",
    choices: [
      ["", "All statuses"], ["submitted", "status = 'submitted'"], ["draft", "status = 'draft'"],
    ],
  },
  group: { label: "GROUP BY", choices: [["", "No grouping"], ["course", "course"]] },
  order: { label: "ORDER BY", choices: [["", "No ordering"], ["desc", "Second column descending"], ["asc", "Second column ascending"]] },
};

const memory = {
  azure: {},
  access: permissionRoles.map(() => new Set()),
  capacity: { cache: 20, replicas: 2 },
  query: { projection: "", filter: "", group: "", order: "" },
};
const completed = loadProgress();
const menu = document.querySelector("#lab-menu");
const panel = document.querySelector("#lab-content");
const progress = document.querySelector("#lab-progress");
const progressLabel = document.querySelector("#progress-label");
const account = document.querySelector("#account");
const buttons = new Map();

function element(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function link(label, href) {
  const anchor = element("a", "text-link", label);
  anchor.href = href;
  return anchor;
}

function selectInput(choices, value) {
  const input = element("select");
  for (const [id, label] of choices) {
    const option = element("option", "", label);
    option.value = id;
    input.append(option);
  }
  input.value = value;
  return input;
}

function checkButton(label) {
  const button = element("button", "action", label);
  button.type = "submit";
  return element("div", "action-row", button);
}

function statusBox() {
  const node = element("p", "feedback");
  node.setAttribute("role", "status");
  return node;
}

function feedback(node, message, complete) {
  node.className = "feedback " + (complete ? "good" : "needs");
  node.textContent = message;
}

function clearFeedback(node) {
  node.className = "feedback";
  node.textContent = "";
}

function table(headers, rows, className = "") {
  const head = element("thead", "", element("tr", "", ...headers.map(header => {
    const cell = element("th", "", header);
    cell.scope = "col";
    return cell;
  })));
  const body = element("tbody", "", ...rows);
  const data = element("table", "exercise-table " + className, head, body);
  const wrap = element("div", "table-wrap", data);
  wrap.tabIndex = 0;
  wrap.setAttribute("role", "region");
  return wrap;
}

function dataTable(headers, rows, label) {
  const wrapped = table(headers, rows.map(values => element("tr", "",
    ...values.map(value => element("td", "", String(value))))));
  wrapped.setAttribute("aria-label", label);
  return wrapped;
}

function loadProgress() {
  try {
    const values = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return new Set(Array.isArray(values) ? values.filter(id => labs.some(lab => lab.id === id)) : []);
  } catch {
    return new Set();
  }
}

function updateProgress() {
  progress.value = completed.size;
  progress.textContent = completed.size + " of " + labs.length;
  progressLabel.textContent = completed.size + " of " + labs.length + " labs completed";
  for (const lab of labs) {
    const status = buttons.get(lab.id)?.status;
    if (status) {
      status.hidden = !completed.has(lab.id);
      status.textContent = completed.has(lab.id) ? "Completed" : "";
    }
  }
}

function markComplete(id) {
  completed.add(id);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...completed]));
  } catch {
    document.querySelector(".hero-progress p").textContent = "Progress will reset when you close this page.";
  }
  updateProgress();
}

function azureExercise(done) {
  const choices = [
    ["", "Select a service"], ["sql", "Azure SQL Database"],
    ["blob", "Azure Blob Storage"], ["cosmos", "Azure Cosmos DB"], ["fabric", "Microsoft Fabric Warehouse"],
  ];
  const form = element("form", "exercise");
  const cases = element("div", "case-grid");
  const status = statusBox();
  const items = azureCases.map(workload => {
    const input = selectInput(choices, memory.azure[workload.id] || "");
    const label = element("label", "", workload.title);
    input.id = "azure-" + workload.id;
    label.htmlFor = input.id;
    const description = element("p", "", workload.prompt);
    description.id = input.id + "-description";
    const result = element("p", "case-feedback");
    result.id = input.id + "-feedback";
    input.setAttribute("aria-describedby", description.id + " " + result.id);
    input.addEventListener("change", () => {
      memory.azure[workload.id] = input.value;
      result.textContent = "";
      clearFeedback(status);
    });
    cases.append(element("div", "case", element("h3", "", label), description, input, result));
    return { workload, input, result };
  });
  form.append(cases, checkButton("Check matches"), status);
  form.addEventListener("submit", event => {
    event.preventDefault();
    let count = 0;
    for (const { workload, input, result } of items) {
      const correct = input.value === workload.solution;
      result.className = "case-feedback " + (correct ? "good" : "needs");
      result.textContent = correct ? workload.why : input.value ? "Revisit the key workload requirement." : "Choose a service for this workload.";
      if (correct) count += 1;
    }
    const passed = count === items.length;
    feedback(status, passed ? "All four matches are correct. Lab completed." : count + " of 4 matches are correct.", passed);
    if (passed) done();
  });
  return form;
}

function accessExercise(done) {
  const status = statusBox();
  const hints = element("ul", "rights-notes");
  const form = element("form", "exercise");
  const cells = [];
  const rows = permissionRoles.map(({ label, allowed }, index) => {
    const roleHeader = element("th", "", label);
    roleHeader.scope = "row";
    const row = element("tr", "", roleHeader);
    for (const [id, right] of rights) {
      const input = element("input");
      input.type = "checkbox";
      input.checked = memory.access[index].has(id);
      input.setAttribute("aria-label", label + ", " + right.toLowerCase());
      input.addEventListener("change", () => {
        if (input.checked) memory.access[index].add(id);
        else memory.access[index].delete(id);
        clearFeedback(status);
        hints.replaceChildren();
        for (const entry of cells) entry.cell.className = "";
      });
      const cell = element("td", "", input);
      row.append(cell);
      cells.push({ cell, input, expected: allowed.includes(id), label, right });
    }
    return row;
  });
  const grid = table(["Role", ...rights.map(([, label]) => label)], rows, "rights-table");
  grid.setAttribute("aria-label", "Editable course workspace permissions");
  form.append(grid, checkButton("Check policy"), status, hints);
  form.addEventListener("submit", event => {
    event.preventDefault();
    hints.replaceChildren();
    const needsChange = cells.filter(({ input, expected }) => input.checked !== expected);
    for (const { cell, input, expected, label, right } of cells) {
      cell.className = input.checked === expected ? "" : input.checked ? "over" : "under";
      if (input.checked !== expected) {
        hints.append(element("li", "", (input.checked ? "Remove" : "Grant") + " “" + right + "” for " + label.toLowerCase() + "."));
      }
    }
    const passed = needsChange.length === 0;
    feedback(status, passed ? "Every role has the permissions it needs. Lab completed." : "Adjust " + needsChange.length + " permission assignments.", passed);
    if (passed) done();
  });
  return form;
}

function capacityExercise(done) {
  const form = element("form", "exercise");
  const inputs = element("div", "model-inputs");
  const metrics = element("dl", "metric-grid");
  const status = statusBox();
  const traffic = 1000 * 12 / 60;
  const readFraction = 0.6;
  const replicaLimit = 70;
  const targetUtilization = 0.8;
  const formatter = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
  const scoreFields = ["Peak traffic", "After cache", "Capacity after one failure"].map(label => {
    const value = element("dd");
    metrics.append(element("div", "", element("dt", "", label), value));
    return value;
  });

  const sliders = [
    { field: "cache", label: "Eligible read cache hit rate", min: 0, max: 80, step: 5, suffix: "%" },
    { field: "replicas", label: "Application replicas", min: 2, max: 4, step: 1, suffix: "" },
  ];
  for (const { field, label, min, max, step, suffix } of sliders) {
    const slider = element("input");
    slider.type = "range";
    slider.min = min;
    slider.max = max;
    slider.step = step;
    slider.value = memory.capacity[field];
    const value = element("output", "", slider.value + suffix);
    slider.id = "capacity-" + field;
    value.htmlFor = slider.id;
    slider.addEventListener("input", () => {
      memory.capacity[field] = Number(slider.value);
      value.value = slider.value + suffix;
      slider.setAttribute("aria-valuetext", value.value);
      clearFeedback(status);
      updateMetrics();
    });
    slider.setAttribute("aria-valuetext", value.value);
    inputs.append(element("label", "", element("span", "model-label", element("span", "", label), value), slider));
  }
  const startingPoint = element("p", "prompt-helper", "Model 1,000 active learners, 12 requests per learner each minute, and 60% cacheable course reads. Each application replica handles 70 requests per second. The budget allows up to four replicas.");
  const formula = element("p", "formula", "Traffic after cache removes only cache hits on eligible reads. Safe capacity multiplies the surviving replica count by 70 requests per second and the 80% utilization target.");
  form.append(startingPoint, inputs, metrics, formula, checkButton("Check capacity"), status);
  updateMetrics();
  form.addEventListener("submit", event => {
    event.preventDefault();
    const { origin, safe } = calculate();
    const passed = origin <= safe + Number.EPSILON;
    feedback(status, passed
      ? "The remaining replicas can handle peak traffic within the utilization target. Lab completed."
      : "The replicas have insufficient capacity after a failure. Increase cache hits or add a replica.", passed);
    if (passed) done();
  });
  return form;

  function calculate() {
    const origin = traffic * (1 - readFraction * memory.capacity.cache / 100);
    const safe = (memory.capacity.replicas - 1) * replicaLimit * targetUtilization;
    return { origin, safe };
  }

  function updateMetrics() {
    const { origin, safe } = calculate();
    [traffic, origin, safe].forEach((value, index) => {
      scoreFields[index].textContent = formatter.format(value) + " req/s";
    });
  }
}

function queryExercise(done) {
  const form = element("form", "exercise");
  const controls = element("div", "query-controls");
  const code = element("code");
  const preview = element("pre", "query-code", code);
  preview.tabIndex = 0;
  preview.setAttribute("aria-label", "SQL query preview");
  const status = statusBox();
  const result = element("div", "result-region");
  const sample = element("details", "query-data", element("summary", "", "View the ten sample attempts"),
    dataTable(["Course", "Student", "Score", "Status"], attempts, "Sample attempts"));

  for (const [field, { label, choices }] of Object.entries(queryParts)) {
    const input = selectInput(choices, memory.query[field]);
    input.addEventListener("change", () => {
      memory.query[field] = input.value;
      drawQuery();
      clearFeedback(status);
      result.replaceChildren();
    });
    controls.append(element("label", "", label, input));
  }
  form.append(sample, controls, preview, checkButton("Run query"), status, result);
  drawQuery();

  form.addEventListener("submit", event => {
    event.preventDefault();
    result.replaceChildren();
    const { projection, filter, group, order } = memory.query;
    if (!projection) {
      feedback(status, "Choose columns in SELECT before running the query.", false);
      return;
    }
    if (projection !== "rows" && !group) {
      feedback(status, "Group by course when selecting both the course and an aggregate.", false);
      return;
    }
    if (projection === "rows" && group) {
      feedback(status, "Raw student scores do not have one value per course. Remove grouping or select an aggregate.", false);
      return;
    }

    const selected = attempts.filter(row => !filter || row[3] === filter);
    let data;
    let headers;
    if (projection === "rows") {
      headers = ["Student", "Score"];
      data = selected.map(([, student, score]) => [student, score]);
    } else {
      const groups = new Map();
      for (const [course, , score] of selected) {
        const values = groups.get(course) || [];
        values.push(score);
        groups.set(course, values);
      }
      headers = projection === "mean" ? ["Course", "average_score"] : ["Course", "attempt_count"];
      data = Array.from(groups, ([course, values]) => [course, projection === "mean"
        ? values.reduce((sum, value) => sum + value, 0) / values.length : values.length]);
    }
    if (order) {
      const direction = order === "desc" ? -1 : 1;
      data.sort((left, right) => direction * (left[1] - right[1]));
    }
    result.append(element("h3", "table-heading", "Query result"), dataTable(headers, data, "Query result"));
    const passed = projection === "mean" && filter === "submitted" && group === "course" && order === "desc";
    feedback(status, passed ? "Your query shows submitted averages by course, highest first. Lab completed."
      : "The query ran. Compare its output with the requested aggregate, filter, and sort order.", passed);
    if (passed) done();
  });
  return form;

  function drawQuery() {
    const { projection, filter, group, order } = memory.query;
    const columns = queryParts.projection.choices.find(([id]) => id === projection)[1];
    const sortColumn = { mean: "average_score", count: "attempt_count", rows: "score" }[projection];
    const lines = ["SELECT " + (projection ? columns : "/* choose columns */"), "FROM attempts"];
    if (filter) lines.push("WHERE status = '" + filter + "'");
    if (group) lines.push("GROUP BY course");
    if (order && sortColumn) lines.push("ORDER BY " + sortColumn + " " + order.toUpperCase());
    code.textContent = lines.join("\n") + ";";
  }
}

function chooseLab(lab) {
  for (const [id, { button }] of buttons) button.setAttribute("aria-pressed", String(id === lab.id));
  const title = element("h2", "", lab.title);
  title.id = "exercise-title";
  const heading = element("div", "lab-head", element("div", "lab-meta",
    element("span", "subject", lab.subject), link("Review course", "/#courses/" + lab.slug)), title, element("p", "", lab.intro));
  panel.replaceChildren(heading, lab.render(() => markComplete(lab.id)));
}

for (const lab of labs) {
  const status = element("span", "lab-tab-status");
  const button = element("button", "lab-tab", element("span", "lab-tab-subject", lab.subject),
    element("span", "lab-tab-title", lab.title), status);
  button.type = "button";
  button.setAttribute("aria-controls", "lab-content");
  button.addEventListener("click", () => {
    history.replaceState(null, "", "#" + lab.id);
    chooseLab(lab);
  });
  buttons.set(lab.id, { button, status });
  menu.append(button);
}

function labFromHash() {
  return labs.find(lab => "#" + lab.id === window.location.hash);
}

window.addEventListener("hashchange", () => {
  const lab = labFromHash();
  if (lab) chooseLab(lab);
});
chooseLab(labFromHash() || labs[0]);
updateProgress();

try {
  const response = await fetch("/api/session", { credentials: "same-origin", headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Session unavailable");
  const session = await response.json();
  if (session.user?.name) account.textContent = "Signed in as " + session.user.name;
  else account.append("Guest practice · ", link("Sign in to Study Sphere", "/#dashboard"));
} catch {
  account.append(link("Sign in to Study Sphere", "/#dashboard"));
}
