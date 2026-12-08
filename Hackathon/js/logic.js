/* Scoring rules. No screen code here. */
"use strict";

const VERDICTS = ["stop", "adapt", "go"]; // weakest first

const MEASURES = [
  { id: "use", label: "Used 3+ times in week 1", short: "Used 3+ times" },
  { id: "pay", label: "Paid for more in week 2", short: "Paid for more" },
  { id: "moment", label: "Used at the same moment of day", short: "Same moment" },
];

/* Integer comparison, so 30 of 60 is exactly 50% with no rounding surprises. */
function verdictFor(count, total, t) {
  if (!total) return null;
  if (count * 100 >= t.go * total) return "go";
  if (count * 100 >= t.adapt * total) return "adapt";
  return "stop";
}

function householdNumber(id) {
  const digits = id.match(/(\d+)\D*$/);
  if (digits) return Number(digits[1]);
  return [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
}

/* Households are given a position in turn: 1st, 2nd, 3rd, 1st, ... */
function positionIndex(test, householdId) {
  const k = test.positions.length;
  return (((householdNumber(householdId) - 1) % k) + k) % k;
}

/* A household's usual moment: the most frequent one, ties go to the latest week. */
function usualMoment(logs) {
  const tally = {};
  let best = null;
  [...logs].sort((a, b) => a.week - b.week).forEach((o) => {
    if (!o.moment || o.times < 1) return;
    tally[o.moment] = (tally[o.moment] || 0) + 1;
    if (!best || tally[o.moment] >= tally[best]) best = o.moment;
  });
  return best;
}

function computeResults(test, observations = test.observations) {
  const byHousehold = new Map();
  observations.forEach((o) => {
    if (!byHousehold.has(o.household)) byHousehold.set(o.household, []);
    byHousehold.get(o.household).push(o);
  });

  const week1 = observations.filter((o) => o.week === 1);
  const week2 = observations.filter((o) => o.week === 2);

  const momentCounts = {};
  byHousehold.forEach((logs) => {
    const m = usualMoment(logs);
    if (m) momentCounts[m] = (momentCounts[m] || 0) + 1;
  });
  const [topMoment, topCount] =
    Object.entries(momentCounts).sort((a, b) => b[1] - a[1])[0] || [null, 0];

  const raw = {
    use: { count: week1.filter((o) => o.times >= 3).length, total: week1.length },
    pay: { count: week2.filter((o) => o.paid).length, total: week2.length },
    moment: { count: topCount, total: byHousehold.size },
  };

  const measures = MEASURES.map((m) => {
    const { count, total } = raw[m.id];
    return {
      ...m,
      count,
      total,
      // Rounded down, so a displayed number never looks like it reached a threshold it missed.
      pct: total ? Math.floor((count * 100) / total) : null,
      verdict: verdictFor(count, total, test.thresholds[m.id]),
      thresholds: test.thresholds[m.id],
    };
  });

  const complete = measures.every((m) => m.verdict);
  const overall = complete
    ? VERDICTS[Math.min(...measures.map((m) => VERDICTS.indexOf(m.verdict)))]
    : null;

  return {
    measures,
    overall,
    deciding: overall ? measures.filter((m) => m.verdict === overall) : [],
    households: byHousehold.size,
    weekTotals: { week1: week1.length, week2: week2.length },
    topMoment,
  };
}

function evidenceFor(test, assumptionId) {
  const linked = test.observations.filter((o) => o.assumptionId === assumptionId);
  return {
    confirms: linked.filter((o) => o.verdict === "confirms").length,
    disproves: linked.filter((o) => o.verdict === "disproves").length,
  };
}

/*
 * Stand-in for an AI check: a counting rule over Scout notes, no real AI call.
 * It only advises. A person sets the status.
 */
const AI_CHECK_MIN_NOTES = 3;

function aiCheck(test, assumptionId) {
  const { confirms, disproves } = evidenceFor(test, assumptionId);
  const total = confirms + disproves;
  if (total < AI_CHECK_MIN_NOTES) {
    return {
      verdict: "Can’t tell yet",
      reason: total ? `Only ${total} Scout note${total > 1 ? "s" : ""} about this.` : "No Scout notes about this.",
    };
  }
  if (confirms * 100 >= total * 70) {
    return { verdict: "Looks confirmed", reason: `${confirms} of ${total} Scout notes support it.` };
  }
  if (confirms * 100 <= total * 30) {
    return { verdict: "Looks wrong", reason: `${disproves} of ${total} Scout notes go against it.` };
  }
  return { verdict: "Mixed", reason: `${confirms} Scout notes for, ${disproves} against.` };
}

/* The most repeated Scout notes, with how many households said it. */
function topNotes(test, limit) {
  const tally = new Map();
  test.observations.forEach((o) => {
    if (!o.note) return;
    if (!tally.has(o.note)) tally.set(o.note, new Set());
    tally.get(o.note).add(o.household);
  });
  return [...tally.entries()]
    .map(([note, households]) => ({ note, count: households.size }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
