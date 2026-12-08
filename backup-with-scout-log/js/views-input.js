/* Start, Habit Map, Assumptions and Scout Log. */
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
      <li>Local students log what households do</li>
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
    const e = evidenceFor(test, a.id);
    const open = a.status === "Unchecked";
    return `
      <article class="card assumption">
        <span class="tag ai">AI suggested${open ? " · not verified" : ""}</span>
        ${open ? "" : `<span class="tag person">Marked ${a.status.toLowerCase()} by a person</span>`}
        <p>${esc(a.text)}</p>
        <p class="evidence">Scout notes: ${e.confirms} confirm · ${e.disproves} disprove</p>
        <div class="seg" role="group" aria-label="Your check">
          ${STATUSES.map((s) => `<button type="button" data-action="status" data-id="${a.id}" data-status="${s}" aria-pressed="${a.status === s}">${s}</button>`).join("")}
        </div>
      </article>`;
  }).join("");

  return `
    <div class="narrow">
      <h1>Risky assumptions</h1>
      <p class="muted">${checked} of ${test.assumptions.length} checked by a person</p>
      <div class="note-box">
        <p><strong>AI-suggested and not yet verified.</strong></p>
        <p>Sample desk research: this prototype makes no real AI calls. Only a person can mark a claim Confirmed or Wrong.</p>
      </div>
      ${cards}
      <a class="btn" href="#/log">Next: Scout log</a>
    </div>`;
}

function viewLog(test) {
  if (!mapReady(test) || !test.assumptions.length) return `<div class="narrow"><h1>Scout log</h1>${needsMap()}</div>`;

  const flash = state.flash;
  state.flash = "";

  const choice = (name, value, label, checked = false, extra = "") =>
    `<label><input type="radio" name="${name}" value="${value}" ${checked ? "checked" : ""} ${extra}><span>${label}</span></label>`;

  const recent = state.recent
    .filter((entry) => entry.testId === test.id && test.observations.includes(entry.obs))
    .slice(0, 5)
    .map(({ obs }) => `<li>${esc(obs.household)} · week ${obs.week} · used ${obs.times}× ${obs.moment ? `(${obs.moment.toLowerCase()})` : ""} · ${obs.paid ? "paid for more" : "did not pay"}</li>`)
    .join("");

  return `
    <div class="narrow">
      <h1>Scout log</h1>
      <p class="muted">Record what the household did, not whether they say they like it.</p>
      ${flash ? `<div class="note-box" role="status"><p><strong>${esc(flash)}</strong></p><p><a href="#/dashboard">See the Dashboard</a></p></div>` : ""}
      <form data-form="log" class="card" novalidate>
        <label for="household">Household ID</label>
        <input id="household" name="household" placeholder="e.g. ${test.isDemo ? "ES-061" : "HH-001"}" maxlength="12" autocomplete="off" autocapitalize="characters">
        <p class="muted"><small id="position-hint">Their position appears here.</small></p>

        <fieldset class="field">
          <legend>Test week</legend>
          <div class="choices weeks">${[1, 2, 3, 4].map((w) => choice("week", w, "Week " + w, w === state.week)).join("")}</div>
        </fieldset>

        <fieldset class="field">
          <legend>Times used this week</legend>
          <div class="stepper">
            <button type="button" data-action="step" data-by="-1" aria-label="One less">−</button>
            <input name="times" type="number" inputmode="numeric" min="0" max="50" value="0" aria-label="Times used this week">
            <button type="button" data-action="step" data-by="1" aria-label="One more">+</button>
          </div>
        </fieldset>

        <fieldset class="field">
          <legend>Moment of day (usual one)</legend>
          <div class="choices">${MOMENTS.map((m) => choice("moment", m, m, false, "disabled")).join("")}</div>
        </fieldset>

        <fieldset class="field">
          <legend>Paid for more?</legend>
          <div class="choices">${choice("paid", "yes", "Yes")}${choice("paid", "no", "No")}</div>
        </fieldset>

        <label for="note">Short note</label>
        <textarea id="note" name="note" maxlength="140" placeholder="What did you see?"></textarea>

        <label for="assumption">Does this test an assumption?</label>
        <select id="assumption" name="assumption">
          <option value="">No</option>
          ${test.assumptions.map((a, i) => `<option value="${a.id}">${i + 1}. ${esc(a.text)}</option>`).join("")}
        </select>
        <div id="verdict-block" hidden>
          <p class="note-box" id="assumption-text"></p>
          <div class="choices">${choice("verdict", "confirms", "Confirms it")}${choice("verdict", "disproves", "Disproves it")}</div>
        </div>

        <button class="btn" type="submit">Save observation</button>
        <p class="form-msg" role="alert"></p>
      </form>
      ${recent ? `<section class="card"><h2>You just logged</h2><ul>${recent}</ul></section>` : ""}
    </div>`;
}
