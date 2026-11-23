const view = document.querySelector("#view");
const shell = document.querySelector("#mission-shell");
const account = document.querySelector("#account");
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const details = new Map();
const drafts = new Map();
const results = new Map();
const submitting = new Set();

let session;
let catalog;
let currentSlug = null;
let routeVersion = 0;

class RequestError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function api(path, options) {
  const response = await fetch("/api" + path, {
    credentials: "same-origin",
    ...options,
    headers: { Accept: "application/json", ...options?.headers },
  });
  const data = await response.json().catch(() => null);
  if (response.ok && data) return data;
  const error = data?.error || data?.message;
  throw new RequestError(typeof error === "string" ? error : "Study Sphere could not complete the request.", response.status);
}

function element(tag, className, ...children) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

function link(text, href, className = "text-link") {
  const node = element("a", className, text);
  node.href = href;
  return node;
}

function button(text, className = "button", action) {
  const node = element("button", className, text);
  node.type = "button";
  if (action) node.addEventListener("click", action);
  return node;
}

function show(node, busy = false) {
  view.setAttribute("aria-busy", String(busy));
  view.replaceChildren(node);
}

function loading(message) {
  const text = element("p", "message-panel glass", message);
  text.setAttribute("role", "status");
  show(text, true);
}

function showMessage(title, description, action) {
  const message = element("section", "message-panel glass",
    element("h2", "", title), element("p", "", description));
  if (action) message.append(action);
  show(message);
}

function showSignIn() {
  account.hidden = true;
  showMessage("Sign in to open missions", "Your Study Sphere account keeps mission scores and attempts together.",
    link("Sign in", "/", "button"));
}

function showError(error, retry) {
  if (error.status === 401) {
    session = null;
    showSignIn();
    return;
  }
  showMessage("We couldn't load this view",
    error instanceof RequestError ? error.message : "Check the connection to Study Sphere and try again.",
    button("Try again", "button", retry));
}

function tags(subjects) {
  return element("div", "tags", ...(subjects || []).map(subject => element("span", "tag", subject)));
}

function focusHeading(heading) {
  heading.tabIndex = -1;
  heading.focus();
}

function summaryText(count, singular, plural = singular + "s") {
  return count + " " + (count === 1 ? singular : plural);
}

function missionHref(slug) {
  return "#mission/" + encodeURIComponent(slug);
}

function missionCard(item) {
  const count = Number(item.attemptCount) || 0;
  const record = count
    ? (item.bestScore == null ? summaryText(count, "attempt") : "Best " + item.bestScore + "%")
    : summaryText(item.stepCount, "decision");
  const head = element("div", "card-head", element("span", "kicker", item.difficulty || "Scenario"), element("span", "quiet", record));
  const action = session.user.role === "student" ? count ? "Try again" : "Open mission" : "Preview mission";
  const card = link("", missionHref(item.slug), "mission-card glass");
  card.append(head, element("h3", "", item.title), element("p", "", item.description), tags(item.subjects),
    element("div", "card-footer", element("strong", "", action),
      element("span", "quiet", count ? summaryText(count, "attempt") : "")));
  return card;
}

function renderCatalog(focus) {
  if (!catalog?.length) {
    showMessage("No missions available", "Mission scenarios will appear here when they are available.");
    return;
  }
  const heading = element("h2", "", "Choose a scenario");
  const section = element("section", "",
    element("div", "section-heading", heading, element("p", "", summaryText(catalog.length, "mission"))),
    element("div", "mission-grid", ...catalog.map(missionCard)));
  show(section);
  if (focus) focusHeading(heading);
}

function draftFor(slug) {
  if (!drafts.has(slug)) drafts.set(slug, { index: 0, answers: new Map() });
  return drafts.get(slug);
}

function historyPanel(recent) {
  const section = element("aside", "history glass", element("h3", "", "Recent attempts"));
  if (!recent?.length) {
    section.append(element("p", "message", "No attempts yet."));
    return section;
  }
  const items = recent.map(attempt => {
    let recordTime = "Just submitted";
    if (attempt.createdAt) {
      const date = new Date(attempt.createdAt);
      if (Number.isFinite(date.getTime())) recordTime = dateFormat.format(date);
    }
    const time = element("time", "", recordTime);
    if (attempt.createdAt) time.dateTime = attempt.createdAt;
    return element("li", "attempt", element("strong", "", attempt.score + " / " + attempt.total), time);
  });
  section.append(element("ul", "", ...items));
  return section;
}

function resultsPanel(data, result, focus) {
  const heading = element("h3", "", "Mission results");
  const score = element("p", "result-score", result.score + " / " + result.total + " correct · " + result.percentage + "%");
  const expected = new Map(data.steps.map(step => [step.id, step]));
  const reviews = result.results.map(entry => {
    const step = expected.get(entry.stepId);
    const outcome = element("span", "result-outcome" + (entry.correct ? " correct" : ""),
      entry.correct ? "Correct" : "Review this decision");
    return element("li", "", element("div", "metadata", outcome, element("span", "tag", step?.subject || "Review")),
      element("h4", "", step?.prompt || "Decision"), element("p", "", entry.explanation));
  });
  const retry = button("Retry mission", "button", () => {
    drafts.delete(data.mission.slug);
    results.delete(data.mission.slug);
    renderDetail(data, true, true);
  });
  const section = element("section", "workbench glass",
    element("div", "result-head", heading, score), element("ol", "result-list", ...reviews),
    element("div", "actions secondary-actions", retry, link("All missions", "#all", "button secondary")));
  if (focus) heading.dataset.focus = "true";
  return section;
}

function formPanel(data, focusStep) {
  const { mission, steps } = data;
  const draft = draftFor(mission.slug);
  const editable = session.user.role === "student";
  const working = submitting.has(mission.slug);
  const step = steps[draft.index];
  const form = element("form", "workbench glass mission-form");
  const progress = element("p", "progress-label");
  progress.setAttribute("aria-live", "polite");
  const strip = element("nav", "step-strip");
  strip.setAttribute("aria-label", "Mission decisions");

  const stepButtons = steps.map((_, index) => {
    const control = button(String(index + 1), "", () => {
      draft.index = index;
      renderDetail(data, false, true);
    });
    if (index === draft.index) control.setAttribute("aria-current", "step");
    strip.append(control);
    return control;
  });

  function renderProgress() {
    progress.textContent = "Decision " + (draft.index + 1) + " of " + steps.length +
      (editable ? " · " + draft.answers.size + " answered" : "");
    stepButtons.forEach((control, index) => {
      const answered = draft.answers.has(steps[index].id);
      control.setAttribute("aria-label", "Decision " + (index + 1) + (answered ? ", answered" : ""));
      control.dataset.answered = answered ? "yes" : "no";
    });
  }
  renderProgress();

  const question = element("span", "step-question", step.prompt);
  question.id = "mission-question";
  if (focusStep) question.dataset.focus = "true";
  const legend = element("legend", "", element("span", "tag step-subject", step.subject), question);
  const choices = element("div", "choices");
  const error = element("p", "feedback-error");
  error.setAttribute("role", "alert");
  for (const [index, option] of step.options.entries()) {
    const choice = element("input");
    choice.type = "radio";
    choice.name = "mission-choice";
    choice.value = String(index);
    choice.checked = draft.answers.get(step.id) === index;
    choice.disabled = !editable || working;
    choice.addEventListener("change", () => {
      if (!choice.checked) return;
      draft.answers.set(step.id, index);
      error.textContent = "";
      renderProgress();
    });
    choices.append(element("label", "choice", choice, element("span", "", option)));
  }

  const previous = button("Previous", "button secondary", () => {
    draft.index -= 1;
    renderDetail(data, false, true);
  });
  previous.disabled = draft.index === 0;
  let forward;
  if (draft.index < steps.length - 1) {
    forward = button("Next decision", "button", () => {
      draft.index += 1;
      renderDetail(data, false, true);
    });
  } else if (editable) {
    forward = button(working ? "Submitting…" : "Submit mission");
    forward.type = "submit";
    forward.disabled = working;
  } else {
    forward = link("All missions", "#all", "button");
  }

  form.append(progress, strip);
  if (!editable) form.append(element("p", "message", "Instructor preview. You can review the steps and answer choices."));
  form.append(element("fieldset", "", legend, choices), error, element("div", "actions", previous, forward));
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!editable || working) return;
    const missing = steps.findIndex(item => !draft.answers.has(item.id));
    if (missing !== -1) {
      draft.index = missing;
      renderDetail(data, false, true, "Choose an answer for each decision before submitting.");
      return;
    }
    submitMission(data, draft);
  });
  return form;
}

function renderDetail(data, focusHeadingRequested = false, focusStep = false, errorMessage = "") {
  const { mission, steps, recentAttempts } = data;
  const heading = element("h2", "", mission.title);
  const header = element("header", "detail-heading", element("p", "quiet", mission.difficulty || "Scenario"),
    heading, element("p", "muted", mission.description), tags(mission.subjects));
  const section = element("section", "", link("All missions", "#all"), header);
  const result = results.get(mission.slug);
  const primary = result ? resultsPanel(data, result, focusStep)
    : steps.length ? formPanel(data, focusStep)
      : element("div", "message-panel glass", "This mission has no decisions yet.");
  if (errorMessage) {
    const feedback = primary.querySelector(".feedback-error");
    if (feedback) feedback.textContent = errorMessage;
  }
  section.append(element("div", "detail-grid", primary, historyPanel(recentAttempts)));
  show(section);
  const destination = primary.querySelector("[data-focus='true']");
  if (destination) focusHeading(destination);
  else if (focusHeadingRequested) focusHeading(heading);
}

async function submitMission(data, draft) {
  const slug = data.mission.slug;
  if (submitting.has(slug)) return;
  submitting.add(slug);
  renderDetail(data);
  try {
    const answers = data.steps.map(step => ({ stepId: step.id, optionIndex: draft.answers.get(step.id) }));
    const result = await api("/missions/" + encodeURIComponent(slug) + "/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": session.csrfToken },
      body: JSON.stringify({ answers }),
    });
    results.set(slug, result);
    data.recentAttempts = [{ score: result.score, total: result.total, createdAt: result.createdAt }, ...(data.recentAttempts || [])].slice(0, 6);
    catalog = null;
    submitting.delete(slug);
    if (slug === currentSlug) renderDetail(data, false, true);
  } catch (error) {
    submitting.delete(slug);
    if (error.status === 401) {
      session = null;
      showSignIn();
    } else if (slug === currentSlug) {
      renderDetail(data, false, true,
        error instanceof RequestError ? error.message : "Your answers are still here. Check the connection and try again.");
    }
  }
}

function slugFromLocation() {
  const match = /^#mission\/([a-z0-9-]{1,120})$/.exec(location.hash);
  return match ? match[1] : null;
}

async function route(focus = false) {
  if (!session) {
    showSignIn();
    return;
  }
  const version = ++routeVersion;
  const slug = slugFromLocation();
  currentSlug = slug;
  shell.dataset.route = slug ? "detail" : "catalog";
  try {
    if (!slug) {
      if (!catalog) {
        loading("Loading missions…");
        const response = await api("/missions");
        if (version !== routeVersion) return;
        catalog = response.missions;
      }
      renderCatalog(focus);
      return;
    }
    if (!details.has(slug)) {
      loading("Opening mission…");
      const response = await api("/missions/" + encodeURIComponent(slug));
      if (version !== routeVersion) return;
      details.set(slug, response);
    }
    renderDetail(details.get(slug), focus);
  } catch (error) {
    if (version === routeVersion) showError(error, () => route(focus));
  }
}

async function start() {
  loading("Loading missions…");
  try {
    const response = await api("/session");
    session = response.user ? response : null;
    if (session) {
      account.textContent = session.user.name || (session.user.role === "student" ? "Student" : "Instructor");
      account.hidden = false;
    }
    await route();
  } catch (error) {
    showError(error, start);
  }
}

window.addEventListener("hashchange", () => {
  if (location.hash !== "#content") route(true);
});
start();
