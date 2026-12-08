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

/* Has any household result come in? The rules and the product lock from then on. */
function hasData(test) {
  return test.observations.length > 0 || Boolean(test.counts);
}

function scoreMeasures(test, raw) {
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

  return { measures, overall, deciding: overall ? measures.filter((m) => m.verdict === overall) : [] };
}

/* Results typed in by hand: counts of households. */
function countedResults(test) {
  const { households, used, paid, sameMoment } = test.counts;
  const of = (count) => ({ count, total: households });
  return {
    ...scoreMeasures(test, { use: of(used), pay: of(paid), moment: of(sameMoment) }),
    entered: true,
    households,
    weekTotals: { week1: households, week2: households },
    moments: [],
    topMoment: null,
  };
}

function computeResults(test, observations = test.observations) {
  if (test.counts) return countedResults(test);

  const byHousehold = new Map();
  observations.forEach((o) => {
    if (!byHousehold.has(o.household)) byHousehold.set(o.household, []);
    byHousehold.get(o.household).push(o);
  });

  const week1 = observations.filter((o) => o.week === 1);
  const week2 = observations.filter((o) => o.week === 2);

  // Households offered it for breakfast and for dessert are not expected to share a time,
  // so each household is compared with the others in its own position.
  const moments = test.positions
    .map((name, i) => {
      const tally = {};
      let households = 0;
      byHousehold.forEach((logs, id) => {
        if (positionIndex(test, id) !== i) return;
        households += 1;
        const m = usualMoment(logs);
        if (m) tally[m] = (tally[m] || 0) + 1;
      });
      const [moment, count] = Object.entries(tally).sort((a, b) => b[1] - a[1])[0] || [null, 0];
      return { name, moment, count, households };
    })
    .filter((group) => group.households);

  const raw = {
    use: { count: week1.filter((o) => o.times >= 3).length, total: week1.length },
    pay: { count: week2.filter((o) => o.paid).length, total: week2.length },
    moment: { count: moments.reduce((sum, g) => sum + g.count, 0), total: byHousehold.size },
  };

  return {
    ...scoreMeasures(test, raw),
    households: byHousehold.size,
    weekTotals: { week1: week1.length, week2: week2.length },
    moments,
    topMoment: moments.length === 1 ? moments[0].moment : null,
  };
}

/* Counts households, not notes, so one household cannot count twice. */
function evidenceFor(test, assumptionId) {
  const linked = test.observations.filter((o) => o.assumptionId === assumptionId);
  const households = (list) => new Set(list.map((o) => o.household)).size;
  return {
    confirms: households(linked.filter((o) => o.verdict === "confirms")),
    disproves: households(linked.filter((o) => o.verdict === "disproves")),
    households: households(linked),
  };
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

/*
 * Quick check before a test, with no AI. The person answers the five template claims and
 * fixed rules rate the idea. It is only as good as the answers.
 */
const ANSWERS = [
  { value: "Likely true", label: "Yes" },
  { value: "Unsure", label: "Not sure" },
  { value: "Likely wrong", label: "No" },
];
const HABIT_CLAIMS = ["a1", "a3"]; // a moment in the day, and the habit itself

const QUICK_RULES = [
  "Unlikely: the moment or the habit is missing, or three or more answers are No.",
  "Not convincing yet: otherwise, fewer than three answers are Yes.",
  "Promising: no answer is No and at least four are Yes.",
  "Promising, with changes: everything else.",
];

function answerLabel(verdict) {
  return ANSWERS.find((a) => a.value === verdict)?.label || null;
}

function quickCheck(assumptions) {
  const left = assumptions.filter((a) => !a.verdict).length;
  if (left) return { rating: null, left };

  const yes = assumptions.filter((a) => a.verdict === "Likely true").length;
  const no = assumptions.filter((a) => a.verdict === "Likely wrong");
  const habitMissing = no.some((a) => HABIT_CLAIMS.includes(a.id));

  let rating = "Promising, with changes";
  let why = "At least three answers are Yes, but something still needs work.";
  if (habitMissing || no.length >= 3) {
    rating = "Unlikely";
    why = habitMissing ? "People do not have the moment or the habit yet." : "Three or more answers are No.";
  } else if (yes < 3) {
    rating = "Not convincing yet";
    why = "Fewer than three answers are a clear Yes.";
  } else if (!no.length && yes >= 4) {
    rating = "Promising";
    why = "No answer is No and at least four are Yes.";
  }

  // Check a No before a Not sure, and the habit claims before the others.
  const weight = (a) => (a.verdict === "Likely wrong" ? 0 : 2) + (HABIT_CLAIMS.includes(a.id) ? 0 : 1);
  const risk = assumptions.filter((a) => a.verdict !== "Likely true").sort((a, b) => weight(a) - weight(b))[0] || null;
  return { rating, why, risk, left: 0 };
}

/* True while a test still has the template claims, which a person answers. */
function isSelfCheck(test) {
  return !test.isDemo && !test.aiView && Boolean(test.assumptions[0]?.self);
}
