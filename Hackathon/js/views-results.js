/* Dashboard and Habit Card. */
"use strict";

function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const VERDICT_WORD = { go: "GO", adapt: "ADAPT", stop: "STOP" };
const VERDICT_MEANING = {
  go: "The habit is there. Plan the launch.",
  adapt: "There is interest. Change the offer and test again.",
  stop: "The habit is not there. Do not launch like this.",
};

function pill(verdict) {
  return verdict
    ? `<span class="pill is-${verdict}">${VERDICT_WORD[verdict]}</span>`
    : `<span class="pill is-none">NO DATA</span>`;
}

function earlyWarning(r) {
  const low = Math.min(r.weekTotals.week1, r.weekTotals.week2);
  if (!r.overall || low >= PLANNED_HOUSEHOLDS) return "";
  return `<p class="warn">Early signal only: ${r.weekTotals.week1} of ${PLANNED_HOUSEHOLDS} households logged for week 1 and ${r.weekTotals.week2} for week 2.</p>`;
}

function zoneBar(m) {
  const { go, adapt } = m.thresholds;
  return `
    <div class="zones" aria-hidden="true">
      <i class="is-stop" style="width:${adapt}%"></i>
      <i class="is-adapt" style="width:${go - adapt}%"></i>
      <i class="is-go" style="width:${100 - go}%"></i>
      ${m.pct === null ? "" : `<b style="left:${m.pct}%"></b>`}
    </div>
    <p class="legend">Stop under ${adapt}% · Adapt ${adapt}% to under ${go}% · Go ${go}%+</p>`;
}

function measureCard(m, r) {
  let detail = "Nothing logged yet.";
  if (m.total) {
    detail = m.id === "moment"
      ? r.topMoment
        ? `${m.count} of ${m.total} households use it in the ${r.topMoment.toLowerCase()}.`
        : `None of ${m.total} households has used it yet.`
      : `${m.count} of ${m.total} households.`;
  }
  return `
    <article class="card measure">
      <header><h3>${m.label}</h3>${pill(m.verdict)}</header>
      <p class="big">${m.pct === null ? "–" : m.pct + "%"}</p>
      <p>${detail}</p>
      ${zoneBar(m)}
    </article>`;
}

function positionTable(test) {
  if (!test.observations.length || test.positions.length < 2) return "";
  const rows = test.positions.map((name, i) => {
    const r = computeResults(test, test.observations.filter((o) => positionIndex(test, o.household) === i));
    const cells = r.measures.map((m) => `
      <div class="cell">
        <span class="cell-label">${m.short}</span>
        <strong>${m.pct === null ? "–" : m.pct + "%"}</strong>
        ${pill(m.verdict)}
        ${m.id === "moment" && r.topMoment ? `<small>${r.topMoment}</small>` : ""}
      </div>`).join("");
    return `<div class="position-row"><h3>${esc(name)} <small>${r.households} households</small></h3><div class="cells">${cells}</div></div>`;
  }).join("");
  return `
    <section class="card">
      <h2>Compare positions</h2>
      <p class="muted">For learning only. The decision above uses all households together.</p>
      ${rows}
    </section>`;
}

function rulesPanel(test) {
  const locked = test.observations.length > 0;
  const rows = MEASURES.map((m) => {
    const t = test.thresholds[m.id];
    return `
      <fieldset class="rule" ${locked ? "disabled" : ""}>
        <legend>${m.label}</legend>
        <label>Go at (%)<input type="number" min="1" max="100" inputmode="numeric" value="${t.go}" name="${m.id}-go"></label>
        <label>Stop under (%)<input type="number" min="0" max="99" inputmode="numeric" value="${t.adapt}" name="${m.id}-adapt"></label>
      </fieldset>`;
  }).join("");
  return `
    <section class="card">
      <h2>Decision rules <span class="tag">${locked ? "🔒 Locked" : "Open until the first observation"}</span></h2>
      <p class="muted">The weakest of the three measures decides. ${locked
        ? "Rules locked when the first observation was logged, so nobody can move the goalposts."
        : "Agree the numbers now. They lock when the first observation is logged."}</p>
      <form data-form="rules" novalidate>
        ${rows}
        ${locked ? "" : `<button class="btn secondary" type="submit">Save rules</button><p class="form-msg" role="status"></p>`}
      </form>
    </section>`;
}

function signOffPanel(test, r) {
  if (!r.overall) return "";
  if (test.signOff) {
    return `
      <section class="card signoff">
        <h2>Confirmed by a person</h2>
        <p><strong>${esc(test.signOff.name)}</strong> confirmed <strong>${VERDICT_WORD[r.overall]}</strong> on ${test.signOff.date}.</p>
        <button class="btn secondary" data-action="undo-signoff">Undo</button>
      </section>`;
  }
  return `
    <section class="card signoff">
      <h2>Your call</h2>
      <p class="muted">The rules give a result. A person reads the evidence and confirms the decision.</p>
      <form data-form="signoff" novalidate>
        <label for="signer">Your name</label>
        <input id="signer" name="name" autocomplete="off" placeholder="Name of the manager">
        <button class="btn" type="submit">Confirm ${VERDICT_WORD[r.overall]}</button>
        <p class="form-msg" role="status"></p>
      </form>
    </section>`;
}

function viewDashboard(test) {
  const r = computeResults(test);
  const hero = r.overall
    ? `<section class="verdict is-${r.overall}">
         <p class="eyebrow">Result of the locked rules</p>
         <p class="word">${VERDICT_WORD[r.overall]}</p>
         <p>${VERDICT_MEANING[r.overall]}</p>
         <p class="why">${r.deciding.length === r.measures.length
           ? `All three measures are at ${VERDICT_WORD[r.overall]}.`
           : `Decided by the weakest: ${r.deciding.map((m) => m.label.toLowerCase()).join(" and ")}.`}</p>
       </section>`
    : `<section class="verdict is-none">
         <p class="eyebrow">Result</p>
         <p class="word">NOT YET</p>
         <p>A decision needs Scout observations from week 1 and week 2.</p>
         <p class="why">This version has no screen for adding them. The demo scenarios include sample observations.</p>
       </section>`;

  return `
    <h1>Dashboard</h1>
    <p class="muted">${testLine(test)} · ${r.households} households logged</p>
    ${hero}
    ${earlyWarning(r)}
    <div class="grid3">${r.measures.map((m) => measureCard(m, r)).join("")}</div>
    ${signOffPanel(test, r)}
    ${positionTable(test)}
    ${rulesPanel(test)}
    <a class="btn" href="#/card">See the Habit Card</a>`;
}

function testLine(test) {
  return test.product
    ? `${esc(test.product)} · ${esc(test.home)} → ${esc(test.target)}`
    : "New test, not described yet";
}

function viewCard(test) {
  const r = computeResults(test);

  const results = r.measures.map((m) => `
    <tr>
      <th scope="row">${m.label}</th>
      <td class="num">${m.pct === null ? "–" : m.pct + "%"}<small>${m.total ? `${m.count} of ${m.total}` : ""}</small></td>
      <td class="rule-text">Go ${m.thresholds.go}%+<br>Stop under ${m.thresholds.adapt}%</td>
      <td>${pill(m.verdict)}</td>
    </tr>`).join("");

  const claims = test.assumptions.length
    ? test.assumptions.map((a) => {
        const e = evidenceFor(test, a.id);
        return `
          <tr>
            <td>${esc(a.text)}</td>
            <td class="seen">${e.confirms || e.disproves ? `${e.confirms} for · ${e.disproves} against` : "No notes"}<br><strong>AI: ${aiCheck(test, a.id).verdict.toLowerCase()}</strong></td>
            <td><span class="status status-${a.status.toLowerCase()}">${a.status}</span></td>
          </tr>`;
      }).join("")
    : `<tr><td colspan="3">No assumptions yet.</td></tr>`;

  const notes = topNotes(test, 3)
    .map((n) => `<li>${esc(n.note)} <small>(${n.count} household${n.count > 1 ? "s" : ""})</small></li>`)
    .join("");

  const confirmed = test.signOff && r.overall
    ? `Confirmed by <strong>${esc(test.signOff.name)}</strong> on ${test.signOff.date}`
    : `Not yet confirmed by a person. Name and date: ______________________`;

  return `
    <div class="no-print card-actions">
      <button class="btn" data-action="print">Print or save as PDF</button>
      <a class="btn secondary" href="#/dashboard">Back to Dashboard</a>
    </div>
    <article class="sheet">
      <header class="sheet-head">
        <div>
          <p class="eyebrow">Habit Card</p>
          <h1>${test.product ? esc(test.product) : "New test"}</h1>
          <p>${esc(test.home || "Home")} → ${esc(test.target || "Target")} · ${r.households} households · 30-day test</p>
        </div>
        <span class="demo-badge">Demo data</span>
      </header>

      <div class="sheet-top">
        <section>
          <h2>The habit needed</h2>
          <p class="habit">${test.habit ? esc(test.habit) : "Not described yet."}</p>
          <p><small>Positions compared: ${test.positions.filter(Boolean).map(esc).join(", ") || "none yet"}</small></p>
        </section>
        <div class="stamp is-${r.overall || "none"}">
          <span>${r.overall ? VERDICT_WORD[r.overall] : "NOT YET"}</span>
          <small>${r.overall ? "Weakest measure decides" : "Not enough data"}</small>
        </div>
      </div>
      ${earlyWarning(r)}

      <section>
        <h2>Three results</h2>
        <table class="results"><tbody>${results}</tbody></table>
      </section>

      <section>
        <h2>What AI claimed, and what Scouts saw</h2>
        <table class="claims">
          <thead><tr><th>AI claimed <small>(sample desk research)</small></th><th>Scouts saw · AI check</th><th>Person's check</th></tr></thead>
          <tbody>${claims}</tbody>
        </table>
        ${notes ? `<h3>Heard most often</h3><ul>${notes}</ul>` : ""}
      </section>

      <footer>
        <p>${confirmed}</p>
        <p><small>AI suggests and checks (simulated). People confirm and decide. All data on this card is fictional.</small></p>
      </footer>
    </article>`;
}
