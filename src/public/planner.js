const ui = {
  gate: document.querySelector("#gate"),
  gateMessage: document.querySelector("#gate-message"),
  gateLink: document.querySelector("#gate-link"),
  retry: document.querySelector("#retry"),
  planner: document.querySelector("#planner"),
  filters: Array.from(document.querySelectorAll("[data-filter]")),
  tasks: document.querySelector("#tasks"),
  count: document.querySelector("#task-count"),
  empty: document.querySelector("#empty"),
  emptyTitle: document.querySelector("#empty-title"),
  emptyDetail: document.querySelector("#empty-detail"),
  form: document.querySelector("#add-task"),
  fields: document.querySelector("#add-fields"),
  title: document.querySelector("#title"),
  course: document.querySelector("#course"),
  due: document.querySelector("#due"),
  suggestionsPanel: document.querySelector("#suggestions-panel"),
  suggestions: document.querySelector("#suggestions"),
  toast: document.querySelector("#toast"),
  dialog: document.querySelector("#delete-dialog"),
  deleteCopy: document.querySelector("#delete-copy"),
};

let tasks = [];
let courses = [];
let csrfToken = "";
let filter = "open";
let working = false;
let toDelete = null;
let messageTimer;
const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeZone: "UTC" });

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, label, text, handler) {
  const node = element("button", className, text);
  node.type = "button";
  node.title = label;
  node.setAttribute("aria-label", label);
  node.addEventListener("click", handler);
  return node;
}

async function request(path, body) {
  const options = { cache: "no-store" };
  if (body !== undefined) {
    options.method = "POST";
    options.headers = { "Content-Type": "application/json", "X-CSRF-Token": csrfToken };
    options.body = JSON.stringify(body);
  }
  const response = await fetch("/api/" + path, options);
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.error || "The request could not be completed.");
    error.status = response.status;
    throw error;
  }
  return data;
}

function showGate(message, action) {
  ui.planner.hidden = true;
  ui.gate.hidden = false;
  ui.gateMessage.textContent = message;
  ui.gateLink.hidden = action !== "dashboard";
  ui.retry.hidden = action !== "retry";
}

function notify(message, isError = false) {
  clearTimeout(messageTimer);
  ui.toast.dataset.error = String(isError);
  ui.toast.textContent = message;
  messageTimer = setTimeout(() => { ui.toast.textContent = ""; }, isError ? 9000 : 4600);
}

function sortTasks(a, b) {
  if (a.completed !== b.completed) return a.completed ? 1 : -1;
  if (a.completed) return b.completedAt.localeCompare(a.completedAt) || b.id - a.id;
  if (a.dueDate !== b.dueDate) {
    if (!a.dueDate) return 1;
    if (!b.dueDate) return -1;
    return a.dueDate.localeCompare(b.dueDate);
  }
  return b.id - a.id;
}

function localDate() {
  const date = new Date();
  const pad = value => String(value).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}

function taskDate(date, completed) {
  const today = localDate();
  const label = dateLabel.format(new Date(date + "T00:00:00Z"));
  const node = element("time", "", label);
  node.dateTime = date;
  if (!completed && date < today) {
    node.textContent = "Overdue · " + label;
    node.classList.add("late");
  } else if (!completed && date === today) {
    node.textContent = "Due today";
    node.classList.add("today");
  }
  return node;
}

function taskItem(task) {
  const item = element("li", task.completed ? "task is-complete" : "task");
  const checkLabel = "Complete " + task.title;
  const toggle = button("task-check", checkLabel, "", () => toggleTask(task));
  toggle.setAttribute("aria-pressed", String(task.completed));
  toggle.dataset.taskId = String(task.id);
  toggle.disabled = working;

  const text = element("div");
  text.append(element("p", "task-title", task.title));
  const details = element("div", "task-meta");
  const subject = courses.find(course => course.slug === task.courseSlug)?.subject ?? task.courseTitle;
  if (subject) details.append(element("span", "task-subject", subject));
  if (task.dueDate) details.append(taskDate(task.dueDate, task.completed));
  if (details.childElementCount) text.append(details);

  const remove = button("task-delete", "Delete " + task.title, "×", () => {
    toDelete = task;
    ui.deleteCopy.textContent = task.title;
    ui.dialog.returnValue = "";
    ui.dialog.showModal();
  });
  remove.disabled = working;
  item.append(toggle, text, remove);
  return item;
}

function renderTasks() {
  const open = tasks.filter(task => !task.completed).length;
  const done = tasks.length - open;
  ui.count.textContent = open + " to do · " + done + " done";
  for (const control of ui.filters) {
    control.setAttribute("aria-pressed", String(control.dataset.filter === filter));
  }
  const visible = tasks.filter(task => filter === "all" || task.completed === (filter === "done")).sort(sortTasks);
  ui.tasks.replaceChildren(...visible.map(taskItem));
  ui.empty.hidden = visible.length !== 0;
  if (visible.length) return;
  const emptyState = filter === "done"
    ? ["No completed tasks", "Finished tasks will show up here."]
    : tasks.length
      ? ["You're caught up", "Add a task when you're ready for your next session."]
      : ["Plan your next session", ui.suggestionsPanel.hidden ? "Add a task to get started." : "Add a task of your own or pick an unfinished lesson."];
  ui.emptyTitle.textContent = emptyState[0];
  ui.emptyDetail.textContent = emptyState[1];
}

function renderSuggestions(suggestions) {
  ui.suggestionsPanel.hidden = !suggestions.length;
  ui.suggestions.replaceChildren(...suggestions.map(suggestion => {
    const item = element("li", "suggestion");
    const lesson = element("a", "", suggestion.lessonTitle);
    lesson.href = "/#courses/" + encodeURIComponent(suggestion.courseSlug) + "/lesson/" + encodeURIComponent(suggestion.lessonId);
    lesson.append(element("small", "", suggestion.subject || suggestion.courseTitle));
    const pick = button("suggestion-add", "Use in a task: " + suggestion.lessonTitle, "+", () => {
      ui.title.value = "Review: " + suggestion.lessonTitle;
      if (ui.title.value.length > ui.title.maxLength) ui.title.value = suggestion.lessonTitle.slice(0, ui.title.maxLength);
      ui.title.setCustomValidity("");
      ui.course.value = suggestion.courseSlug;
      ui.title.focus();
    });
    item.append(lesson, pick);
    return item;
  }));
}

async function load() {
  showGate("Loading your study plan…");
  try {
    const session = await request("session");
    if (!session.user) {
      showGate("Sign in as a student to open your study plan.", "dashboard");
      return;
    }
    if (session.user.role !== "student") {
      showGate("Study Planner is available for student accounts.", "dashboard");
      return;
    }
    csrfToken = session.csrfToken;
    const data = await request("study-plan");
    tasks = data.tasks;
    courses = data.courses;
    ui.course.options.length = 1;
    for (const course of courses) ui.course.add(new Option(course.subject, course.slug));
    renderSuggestions(data.suggestions);
    renderTasks();
    ui.gate.hidden = true;
    ui.planner.hidden = false;
  } catch (error) {
    if (error.status === 401) showGate("Your session expired. Sign in to open your study plan.", "dashboard");
    else showGate("Your study plan could not load.", "retry");
  }
}

async function mutate(work, onSuccess) {
  if (working) return;
  working = true;
  ui.fields.disabled = true;
  for (const control of ui.tasks.querySelectorAll("button")) control.disabled = true;
  let result;
  try {
    result = await work();
  } catch (error) {
    if (error.status === 401) showGate("Your session expired. Sign in to open your study plan.", "dashboard");
    else notify(error.message || "Your task could not be saved.", true);
  } finally {
    working = false;
    ui.fields.disabled = false;
    for (const control of ui.tasks.querySelectorAll("button")) control.disabled = false;
  }
  if (result) onSuccess(result);
}

function focusTasks(id) {
  const toggle = ui.tasks.querySelector("[data-task-id='" + id + "']");
  const first = ui.tasks.querySelector(".task-check");
  const currentFilter = ui.filters.find(control => control.dataset.filter === filter);
  (toggle || first || currentFilter)?.focus();
}

function toggleTask(task) {
  mutate(
    () => request("study-plan/" + task.id, { completed: !task.completed }),
    result => {
      tasks = tasks.map(item => item.id === task.id ? result.task : item);
      renderTasks();
      focusTasks(task.id);
      notify(result.task.completed ? "Task completed." : "Task moved back to To do.");
    },
  );
}

ui.retry.addEventListener("click", load);
for (const control of ui.filters) {
  control.addEventListener("click", () => {
    filter = control.dataset.filter;
    renderTasks();
  });
}
ui.form.addEventListener("submit", event => {
  event.preventDefault();
  const title = ui.title.value.trim();
  if (!title) {
    ui.title.setCustomValidity("Enter a task name.");
    ui.title.reportValidity();
    return;
  }
  const body = { title, courseSlug: ui.course.value, dueDate: ui.due.value };
  mutate(
    () => request("study-plan", body),
    result => {
      tasks.push(result.task);
      if (filter === "done") filter = "open";
      ui.form.reset();
      renderTasks();
      ui.title.focus();
      notify("Task added to your plan.");
    },
  );
});
ui.title.addEventListener("input", () => ui.title.setCustomValidity(""));
ui.dialog.addEventListener("close", () => {
  const selected = toDelete;
  toDelete = null;
  if (!selected || ui.dialog.returnValue !== "delete") return;
  mutate(
    () => request("study-plan/" + selected.id + "/delete", {}),
    () => {
      tasks = tasks.filter(task => task.id !== selected.id);
      renderTasks();
      focusTasks(selected.id);
      notify("Task deleted.");
    },
  );
});

load();
