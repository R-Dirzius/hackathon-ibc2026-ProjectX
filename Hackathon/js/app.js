/* App state (memory only), routing and events. */
"use strict";

const state = {
  demos: {},       // scenario key -> test, built on first use
  custom: null,    // the test made with "New test"
  current: "go",   // "go" | "adapt" | "stop" | "custom"
};

function currentTest() {
  if (state.current === "custom") return state.custom;
  return (state.demos[state.current] ||= buildDemoTest(state.current));
}

const ROUTES = {
  start: () => viewStart(),
  map: (t) => viewMap(t),
  assumptions: (t) => viewAssumptions(t),
  dashboard: (t) => viewDashboard(t),
  card: (t) => viewCard(t),
};

function routeName() {
  const name = location.hash.replace(/^#\//, "");
  return ROUTES[name] ? name : "start";
}

function render() {
  const name = routeName();
  const main = document.getElementById("main");
  main.innerHTML = ROUTES[name](currentTest());
  document.body.dataset.route = name;

  document.querySelectorAll("[data-nav]").forEach((a) => {
    if (a.dataset.nav === name) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
  document.querySelectorAll("[data-scenario]").forEach((b) => {
    b.setAttribute("aria-pressed", String(b.dataset.scenario === state.current));
  });
  document.getElementById("own-test").hidden = state.current !== "custom";
}

/* Redraw without losing the reader's place. */
function refresh() {
  const y = window.scrollY;
  render();
  window.scrollTo(0, y);
}

function go(route) {
  if (location.hash === "#/" + route) {
    render();
    window.scrollTo(0, 0);
  } else {
    location.hash = "#/" + route;
  }
}

function formMessage(form, text) {
  const el = form.querySelector(".form-msg");
  if (el) el.textContent = text;
}

const ACTIONS = {
  print: () => window.print(),
  theme: (el) => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    // The button names the mode you get by pressing it.
    el.textContent = next === "dark" ? "☀ Light" : "☾ Dark";
    el.setAttribute("aria-label", `Switch to ${next === "dark" ? "light" : "dark"} mode`);
  },
  "undo-signoff": () => { currentTest().signOff = null; refresh(); },
  scenario: (el) => { state.current = el.dataset.scenario; refresh(); },

  "new-test": () => {
    if (state.custom?.observations.length && !window.confirm("Replace your current new test? Its observations will be lost.")) return;
    state.custom = blankTest();
    state.current = "custom";
    go("map");
  },
  "continue-test": () => { state.current = "custom"; go("dashboard"); },
  "open-demo": () => {
    if (state.current === "custom") state.current = "go";
    go("dashboard");
  },
  "fill-example": () => {
    const { product, home, target, habit, positions } = buildDemoTest("go");
    Object.assign(currentTest(), { product, home, target, habit, positions });
    refresh();
  },

  "add-position": () => {
    const t = currentTest();
    if (t.positions.length < 3 && !t.observations.length) t.positions.push("");
    refresh();
    document.querySelector(`[data-position="${t.positions.length - 1}"]`)?.focus();
  },
  "remove-position": (el) => {
    const t = currentTest();
    if (!t.observations.length) t.positions.splice(Number(el.dataset.index), 1);
    refresh();
  },

  status: (el) => {
    const { id, status } = el.dataset;
    currentTest().assumptions.find((a) => a.id === id).status = status;
    refresh();
    document.querySelector(`[data-id="${id}"][data-status="${status}"]`)?.focus({ preventScroll: true });
  },
};

const FORMS = {
  map: (form) => {
    const test = currentTest();
    if (!mapReady(test)) return formMessage(form, "Fill in every box and at least one position.");
    test.positions = test.positions.map((p) => p.trim()).filter(Boolean);
    if (!test.isDemo) {
      // New sample suggestions when the description changes, unless a person has already checked some.
      const key = JSON.stringify([test.product, test.home, test.target, test.positions[0]]);
      const untouched = test.assumptions.every((a) => a.status === "Unchecked") && !test.observations.length;
      if (!test.assumptions.length || (untouched && key !== test.assumptionKey)) {
        test.assumptions = sampleAssumptions(test);
        test.assumptionKey = key;
      }
    }
    go("assumptions");
  },

  signoff: (form) => {
    const name = form.elements.name.value.trim();
    if (!name) return formMessage(form, "Type your name to confirm.");
    currentTest().signOff = {
      name,
      date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
    };
    refresh();
  },
  rules: (form) => {
    const test = currentTest();
    if (test.observations.length) return;
    const next = {};
    for (const m of MEASURES) {
      const goRaw = form.elements[m.id + "-go"].value;
      const adaptRaw = form.elements[m.id + "-adapt"].value;
      const g = Number(goRaw);
      const a = Number(adaptRaw);
      if (goRaw === "" || adaptRaw === "" || a < 0 || g > 100 || a >= g) {
        return formMessage(form, `Check “${m.label}”: use 0 to 100, with “Stop under” lower than “Go at”.`);
      }
      next[m.id] = { go: g, adapt: a };
    }
    test.thresholds = next;
    refresh();
    formMessage(document.querySelector('[data-form="rules"]'), "Rules saved.");
  },
};

document.addEventListener("click", (event) => {
  const el = event.target.closest("[data-action]");
  if (el && ACTIONS[el.dataset.action]) ACTIONS[el.dataset.action](el);
});

document.addEventListener("submit", (event) => {
  const form = event.target.closest("[data-form]");
  if (!form) return;
  event.preventDefault();
  FORMS[form.dataset.form]?.(form);
});

document.addEventListener("input", (event) => {
  const el = event.target;
  const test = currentTest();
  if (el.dataset.field) test[el.dataset.field] = el.value;
  if (el.dataset.position !== undefined) test.positions[Number(el.dataset.position)] = el.value;
});

window.addEventListener("hashchange", () => {
  render();
  window.scrollTo(0, 0);
});
