/* Start, Habit Map and Assumptions. */
"use strict";

function mapReady(test) {
  return [test.product, test.home, test.target, test.habit].every((v) => v.trim()) &&
    test.positions.some((p) => p.trim());
}

function needsMap() {
  return `
    <section class="card">
      <h2>Fill in the Habit Map first</h2>
      <p class="muted">Describe the product and the habit it needs, then save.</p>
      <a class="btn" href="#map">Go to Habit Map</a>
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
      <li>AI judges the risky assumptions</li>
      <li>Local students watch what households do</li>
      <li>Read the result: Go, Adapt or Stop</li>
    </ol>
    <p class="muted narrow">We don’t ask people if they like it. AI judges the assumptions; what households do decides the result.</p>`;
}

function viewMap(test) {
  const locked = hasData(test);
  const positions = test.positions.map((p, i) => `
    <div class="position-input">
      <input data-position="${i}" value="${esc(p)}" aria-label="Position ${i + 1}" maxlength="40"
        placeholder="${["e.g. Dessert", "e.g. Breakfast", "e.g. After-sport snack"][i]}" ${locked ? "disabled" : ""}>
      ${!locked && test.positions.length > 1
        ? `<button type="button" class="btn secondary small" data-action="remove-position" data-index="${i}" aria-label="Remove position ${i + 1}">✕</button>`
        : ""}
    </div>`).join("");

  // Once households have tested it, the product being tested cannot change.
  const field = (key, label, placeholder) => `
    <label for="f-${key}">${label}</label>
    <input id="f-${key}" data-field="${key}" value="${esc(test[key])}" placeholder="${placeholder}" maxlength="60" autocomplete="off" ${locked ? "disabled" : ""}>`;

  return `
    <div class="narrow">
      <h1>Habit Map</h1>
      <p class="muted">What are you testing, and what must already happen in people’s day?</p>
      ${locked ? `
        <div class="note-box">
          <p><strong>This test is locked.</strong> Households have already tried this product, so it cannot be swapped.</p>
          <button class="btn" data-action="new-test">Test your own product</button>
        </div>` : ""}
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
            ? "Product, countries and positions are locked: households have already tested them."
            : "Households are given one position each, in turn by household number."}</small></p>
        </fieldset>

        <button class="btn" type="submit">Save and see assumptions</button>
        <p class="form-msg" role="status"></p>
      </form>
      ${!test.isDemo && !test.product ? `<button class="btn secondary" data-action="fill-example">Fill with the example</button>` : ""}
    </div>`;
}

function assumptionsSource(view) {
  if (!view) return "These are template claims. AI has not judged them yet.";
  return view.live
    ? "Claude wrote these just now from general knowledge. No sources were checked, so they can be wrong or out of date."
    : "Claude, an AI, wrote this judgement in advance from general knowledge. No sources were checked, so it can be wrong or out of date.";
}

/* Own tests get the agent where it can run. Otherwise the single AI question, or a note. */
function aiPanels(test) {
  const view = aiView(test) ? aiViewPanel(test) : "";
  if (!test.isDemo && liveAI.agent) return agentPanel(test) + view;
  return view || liveAIPanel(test);
}

function answerButtons(test, assumption) {
  const locked = hasData(test) ? "disabled" : "";
  const buttons = ANSWERS.map((answer) => `
    <button type="button" data-action="answer" data-id="${assumption.id}" data-value="${answer.value}"
      aria-pressed="${assumption.verdict === answer.value}" ${locked}>${answer.label}</button>`).join("");
  return `<div class="answers" role="group" aria-label="Is this true?">${buttons}</div>`;
}

function quickCheckPanel(test) {
  if (!isSelfCheck(test)) return "";
  const q = quickCheck(test.assumptions);
  return `
    <section class="card">
      <span class="tag">Your answers and fixed rules, no AI</span>
      <h2>Quick check: ${q.rating || `${q.left} answer${q.left > 1 ? "s" : ""} to go`}</h2>
      ${q.rating
        ? `<p>${q.why}</p>${q.risk ? `<p><strong>Check first:</strong> ${esc(q.risk.text)}</p>` : ""}`
        : `<p class="muted"><a href="#assumptions">Answer all five claims</a> to get a rating.</p>`}
      <details><summary>How it is worked out</summary><ul class="sources">${QUICK_RULES.map((r) => `<li>${r}</li>`).join("")}</ul></details>
      <p class="muted"><small>A guess before the test. Households decide the result.</small></p>
    </section>`;
}

function viewAssumptions(test) {
  if (!test.assumptions.length) return `<div class="narrow"><h1>Assumptions</h1>${needsMap()}</div>`;

  // While the agent works, show what it has written so far.
  const draft = test.agent?.draft?.assumptions;
  const self = !draft?.length && isSelfCheck(test);
  const cards = (draft?.length ? draft : test.assumptions).map((a) => {
    const e = evidenceFor(test, a.id);
    return `
      <article class="card assumption">
        ${self ? "" : verdictTag(a.verdict)}
        <p>${esc(a.text)}</p>
        ${self ? answerButtons(test, a) : ""}
        ${a.why ? `<p class="why">AI: ${esc(a.why)}</p>` : ""}
        <p class="evidence">Scouts saw: ${e.households ? `${e.confirms} households for · ${e.disproves} against` : "nothing yet"}</p>
      </article>`;
  }).join("");

  return `
    <div class="narrow">
      <h1>Risky assumptions</h1>
      <p class="muted">${self
        ? "Is each claim true? Answer all five for a quick rating."
        : "AI judges these from its own knowledge. No person has to check them."}</p>
      <div class="note-box">
        <p><strong>${self ? "Template claims, answered by you." : "AI-suggested and not verified."}</strong></p>
        <p>${self
          ? hasData(test) ? "Your answers are locked because the household results are in." : "No AI is used for this rating. Answer honestly: it is only as good as your answers."
          : assumptionsSource(draft?.length ? { live: true } : aiView(test))}</p>
      </div>
      ${self ? "" : aiPanels(test)}
      ${cards}
      ${self ? quickCheckPanel(test) + aiPanels(test) : ""}
      <a class="btn" href="#dashboard">Next: Dashboard</a>
    </div>`;
}
