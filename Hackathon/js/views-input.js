/* Start, Habit Map and Assumptions. */
"use strict";

const STATUSES = ["Unchecked", "Confirmed", "Wrong"];

function mapReady(test) {
  return [test.product, test.home, test.target, test.habit].every((v) => v.trim()) &&
    test.positions.some((p) => p.trim());
}

function needsMap() {
  return `
    <section class="card">
      <h2>Fill in the Habit Map first</h2>
      <p class="muted">Describe the product and the habit it needs, then save.</p>
      <a class="btn" href="#/map">Go to Habit Map</a>
    </section>`;
}

function viewStart() {
  return `
    <section class="hero">
      <h1>In 30 days, see if a new country will <em>use it again and pay for more</em>.</h1>
      <button class="btn" data-action="new-test">New test</button>
      ${state.custom ? `<button class="btn secondary" data-action="continue-test">Continue your new test</button>` : ""}
      <button class="btn secondary" data-action="open-demo">Open demo: curd snack in Spain</button>
    </section>
    <ol class="steps narrow">
      <li>Describe the habit your product needs</li>
      <li>Check the risky assumptions</li>
      <li>Local students watch what households do</li>
      <li>Read the result: Go, Adapt or Stop</li>
    </ol>
    <p class="muted narrow">We don’t ask people if they like it. AI suggests; people confirm and decide.</p>`;
}

function viewMap(test) {
  const locked = test.observations.length > 0;
  const positions = test.positions.map((p, i) => `
    <div class="position-input">
      <input data-position="${i}" value="${esc(p)}" aria-label="Position ${i + 1}" maxlength="40"
        placeholder="${["e.g. Dessert", "e.g. Breakfast", "e.g. After-sport snack"][i]}" ${locked ? "disabled" : ""}>
      ${!locked && test.positions.length > 1
        ? `<button type="button" class="btn secondary small" data-action="remove-position" data-index="${i}" aria-label="Remove position ${i + 1}">✕</button>`
        : ""}
    </div>`).join("");

  const field = (key, label, placeholder) => `
    <label for="f-${key}">${label}</label>
    <input id="f-${key}" data-field="${key}" value="${esc(test[key])}" placeholder="${placeholder}" maxlength="60" autocomplete="off">`;

  return `
    <div class="narrow">
      <h1>Habit Map</h1>
      <p class="muted">What are you testing, and what must already happen in people’s day?</p>
      <form data-form="map" class="card" novalidate>
        ${field("product", "Product", "e.g. Lithuanian curd cheese snack")}
        ${field("home", "Home country", "e.g. Lithuania")}
        ${field("target", "Target country", "e.g. Spain")}
        <label for="f-habit">What must a customer already do for this product to make sense?</label>
        <textarea id="f-habit" data-field="habit" maxlength="220" placeholder="e.g. Eat a chilled sweet dairy snack several times a week">${esc(test.habit)}</textarea>

        <fieldset class="field">
          <legend>Positions to compare (up to 3)</legend>
          ${positions}
          ${!locked && test.positions.length < 3
            ? `<button type="button" class="btn secondary small" data-action="add-position">+ Add position</button>`
            : ""}
          <p class="muted"><small>${locked
            ? "Positions are locked: households have already been given one."
            : "Households are given one position each, in turn by household number."}</small></p>
        </fieldset>

        <button class="btn" type="submit">Save and see assumptions</button>
        <p class="form-msg" role="status"></p>
      </form>
      ${!test.isDemo && !test.product ? `<button class="btn secondary" data-action="fill-example">Fill with the example</button>` : ""}
    </div>`;
}

function viewAssumptions(test) {
  if (!test.assumptions.length) return `<div class="narrow"><h1>Assumptions</h1>${needsMap()}</div>`;

  const checked = test.assumptions.filter((a) => a.status !== "Unchecked").length;
  const cards = test.assumptions.map((a) => {
    const ai = aiCheck(test, a.id);
    const open = a.status === "Unchecked";
    return `
      <article class="card assumption">
        <span class="tag ai">AI suggested${open ? " · not verified" : ""}</span>
        ${open ? "" : `<span class="tag person">Marked ${a.status.toLowerCase()} by a person</span>`}
        <p>${esc(a.text)}</p>
        <div class="ai-check">
          <strong>AI check: ${ai.verdict}</strong>
          <span>${ai.reason}</span>
        </div>
        <h3>Your check</h3>
        <div class="seg" role="group" aria-label="Your check">
          ${STATUSES.map((s) => `<button type="button" data-action="status" data-id="${a.id}" data-status="${s}" aria-pressed="${a.status === s}">${s}</button>`).join("")}
        </div>
      </article>`;
  }).join("");

  return `
    <div class="narrow">
      <h1>Risky assumptions</h1>
      <p class="muted">AI checked ${test.assumptions.length} · A person checked ${checked}</p>
      <div class="note-box">
        <p><strong>AI-suggested and not yet verified.</strong></p>
        <p>AI suggests each claim, then checks it against Scout notes. Both are simulated: no real AI calls. The AI check is advice; only a person can mark a claim Confirmed or Wrong.</p>
      </div>
      ${cards}
      <a class="btn" href="#/dashboard">Next: Dashboard</a>
    </div>`;
}

