/* All data in this file is fictional and exists only for the demo. */
"use strict";

const PLANNED_HOUSEHOLDS = 60;
const DEFAULT_THRESHOLDS = {
  use: { go: 50, adapt: 25 },
  pay: { go: 30, adapt: 15 },
  moment: { go: 50, adapt: 30 },
};

/*
 * For the demo product the AI judgement was written in advance by Claude, from general
 * knowledge, so the demo never has to wait. No sources were checked.
 * Other products are judged live (see live-ai.js).
 */
const DEMO_PRODUCT = "Lithuanian curd cheese snack";
const DEMO_TARGET = "Spain";

const DEMO_ASSUMPTIONS = [
  { id: "a1", text: "Households already eat chilled dairy at breakfast, so a curd snack can join that meal.",
    verdict: "Likely wrong", why: "A typical Spanish breakfast is coffee with milk plus toast or biscuits." },
  { id: "a2", text: "People see sweet curd cheese as a treat, not as a cooking ingredient.",
    verdict: "Unsure", why: "Cheesecake is popular and fresh curd with honey is known, but a coated curd bar is unfamiliar." },
  { id: "a3", text: "After lunch or dinner, people will swap yogurt or fruit for it.",
    verdict: "Likely wrong", why: "Fruit and yogurt are settled, everyday desserts." },
  { id: "a4", text: "People who do sport want a protein snack right after training.",
    verdict: "Likely true", why: "High-protein dairy has become a common supermarket shelf." },
  { id: "a5", text: "Households buy chilled dairy every week, so a short shelf life is fine.",
    verdict: "Likely true", why: "Dairy is a regular part of the household shop." },
  { id: "a6", text: "A price near €1 per piece feels fair next to yogurt.",
    verdict: "Likely wrong", why: "A pot of supermarket yogurt usually costs well under €1." },
];

const DEMO_AI_VIEW = {
  live: false,
  rating: "Promising, with changes",
  summary: "Most Spanish shoppers do not know this snack, and yogurt and fruit are cheap habits to beat. The best opening is a protein snack after sport.",
  next: "Watch the price. Also consider testing the merienda, the mid-afternoon snack.",
};

function isDemoProduct(test) {
  const same = (a, b) => a.trim().toLowerCase() === b.toLowerCase();
  return same(test.product, DEMO_PRODUCT) && same(test.target, DEMO_TARGET);
}

/* Null when the AI has not judged this idea. */
function aiView(test) {
  return test.aiView || null;
}

/*
 * Each scenario describes 3 groups of 20 households, one group per position
 * (Breakfast, Dessert, After-sport snack).
 *   used:    households that used it 3+ times in week 1
 *   paid:    households that paid for more in week 2
 *   moments: moment of day each household used it ("none" = never used)
 */
const SCENARIOS = {
  go: {
    groups: [
      { used: 15, paid: 9, moments: { Morning: 18, Midday: 2 } },
      { used: 10, paid: 6, moments: { Evening: 11, Morning: 6, Midday: 2, none: 1 } },
      { used: 13, paid: 8, moments: { Morning: 11, Afternoon: 7, Evening: 2 } },
    ],
    notes: [
      { group: 0, week: 1, used: true, count: 12, a: "a1", v: "confirms", note: "Ate it with the morning coffee." },
      { group: 1, week: 1, used: true, count: 10, a: "a2", v: "confirms", note: "Ate it straight from the wrapper as a sweet snack." },
      { group: 1, week: 2, used: false, count: 10, a: "a3", v: "disproves", note: "Ate fruit after lunch. The snack stayed in the fridge." },
      { group: 2, week: 1, used: true, count: 11, a: "a4", v: "confirms", note: "Packed one in the gym bag and ate it after training." },
      { group: 0, week: 2, paid: true, count: 9, a: "a5", v: "confirms", note: "Bought more during the weekly dairy shop." },
      { group: 2, week: 2, paid: true, count: 3, a: "a5", v: "confirms", note: "Bought more during the weekly dairy shop." },
      { group: 1, week: 2, paid: false, count: 4, a: "a6", v: "disproves", note: "Bought a yogurt pack instead of more snacks." },
    ],
  },
  adapt: {
    groups: [
      { used: 11, paid: 3, moments: { Morning: 12, Afternoon: 5, Midday: 3 } },
      { used: 8, paid: 3, moments: { Evening: 9, Afternoon: 6, Midday: 3, none: 2 } },
      { used: 15, paid: 7, moments: { Afternoon: 16, Evening: 3, Midday: 1 } },
    ],
    notes: [
      { group: 0, week: 1, used: false, count: 9, a: "a1", v: "disproves", note: "Had coffee and toast at breakfast and skipped the snack." },
      { group: 0, week: 2, paid: false, count: 3, a: "a1", v: "disproves", note: "Had coffee and toast at breakfast and skipped the snack." },
      { group: 2, week: 1, used: true, count: 12, a: "a4", v: "confirms", note: "Ate it straight after padel." },
      { group: 1, week: 1, used: true, count: 8, a: "a2", v: "confirms", note: "Ate it straight from the wrapper as a snack." },
      { group: 1, week: 2, used: false, count: 11, a: "a3", v: "disproves", note: "Had fruit or yogurt for dessert. The snack stayed in the fridge." },
      { group: 2, week: 2, paid: true, count: 7, a: "a6", v: "confirms", note: "Paid for a pack of four." },
      { group: 0, week: 2, paid: false, count: 6, a: "a6", v: "disproves", note: "Was offered more at €1 each and did not buy." },
      { group: 2, week: 2, used: true, count: 3, a: "a2", v: "confirms", note: "Ate it straight from the wrapper as a snack." },
      { group: 1, week: 2, used: true, count: 4, a: "a5", v: "confirms", note: "Bought chilled dairy again within the week." },
    ],
  },
  stop: {
    groups: [
      { used: 6, paid: 1, moments: { Morning: 6, Midday: 4, Afternoon: 3, none: 7 } },
      { used: 10, paid: 4, moments: { Evening: 15, Afternoon: 2, none: 3 } },
      { used: 6, paid: 1, moments: { Evening: 5, Afternoon: 4, Midday: 4, Morning: 2, none: 5 } },
    ],
    notes: [
      { group: 0, week: 1, used: false, count: 12, a: "a1", v: "disproves", note: "Had toast or cereal at breakfast. The snack stayed in the fridge." },
      { group: 2, week: 1, used: false, count: 12, a: "a2", v: "disproves", note: "Left the pack unopened or threw part of it away." },
      { group: 2, week: 2, used: false, count: 11, a: "a4", v: "disproves", note: "Drank a shake after training. The snack stayed untouched." },
      { group: 1, week: 1, used: true, count: 4, a: "a3", v: "confirms", note: "Ate one after dinner instead of ice cream." },
      { group: 0, week: 2, used: true, count: 5, a: "a5", v: "confirms", note: "Bought other chilled dairy twice that week." },
      { group: 2, week: 2, used: true, count: 5, a: "a5", v: "confirms", note: "Bought other chilled dairy twice that week." },
      { group: 1, week: 2, paid: false, count: 12, a: "a6", v: "disproves", note: "Was offered more at €1 each and did not buy." },
    ],
  },
};

function buildDemoObservations(spec, prefix = "ES") {
  const observations = [];
  spec.groups.forEach((group, g) => {
    const moments = [];
    Object.entries(group.moments).forEach(([m, n]) => {
      for (let i = 0; i < n; i++) moments.push(m === "none" ? null : m);
    });
    for (let slot = 0; slot < 20; slot++) {
      // (slot * 7) % 20 shuffles household numbers so IDs do not look patterned.
      const number = g + 1 + 3 * ((slot * 7) % 20);
      const household = prefix + "-" + String(number).padStart(3, "0");
      const moment = moments[slot];
      const used = slot < group.used;
      const paid = slot < group.paid;
      const week1 = used ? 3 + (slot % 3) : moment ? slot % 3 : 0;
      const week2 = !moment ? 0 : paid ? 2 + (slot % 3) : used ? 1 + (slot % 4) : 1;
      [[1, week1, false], [2, week2, paid]].forEach(([week, times, paidMore]) => {
        observations.push({
          household, week, times,
          moment: times > 0 ? moment : null,
          paid: paidMore,
          note: "", assumptionId: null, verdict: null,
          group: g, usedWeek1: used, paidWeek2: paid,
        });
      });
    }
  });

  spec.notes.forEach((n) => {
    observations
      .filter((o) =>
        o.group === n.group && o.week === n.week && !o.note &&
        (n.used === undefined || o.usedWeek1 === n.used) &&
        (n.paid === undefined || o.paidWeek2 === n.paid))
      .slice(0, n.count)
      .forEach((o) => Object.assign(o, { note: n.note, assumptionId: n.a, verdict: n.v }));
  });

  return observations.map(({ group, usedWeek1, paidWeek2, ...o }) => o);
}

function buildDemoTest(key) {
  const spec = SCENARIOS[key];
  return {
    id: key,
    isDemo: true,
    product: DEMO_PRODUCT,
    home: "Lithuania",
    target: DEMO_TARGET,
    habit: "Take a chilled, sweet dairy snack from the fridge several times a week, and buy it again with the weekly shop.",
    positions: ["Breakfast", "Dessert", "After-sport snack"],
    assumptions: DEMO_ASSUMPTIONS.map((a) => ({ ...a })),
    aiView: DEMO_AI_VIEW,
    observations: buildDemoObservations(spec),
    thresholds: structuredClone(DEFAULT_THRESHOLDS),
    signOff: null,
  };
}

function blankTest() {
  return {
    id: "custom",
    isDemo: false,
    product: "", home: "", target: "", habit: "",
    positions: [""],
    assumptions: [],
    aiView: null,
    observations: [],
    thresholds: structuredClone(DEFAULT_THRESHOLDS),
    signOff: null,
  };
}

/*
 * Fictional observations for a new test. For the demo product they are the Adapt demo.
 * For anything else the notes are worded to fit any product and line up with the
 * assumptions from sampleAssumptions(). The numbers are the same either way.
 */
const SAMPLE_NOTES = [
  { group: 2, week: 1, used: true, count: 12, a: "a1", v: "confirms", note: "Used it at a time they already have a snack or meal." },
  { group: 0, week: 1, used: false, count: 9, a: "a2", v: "disproves", note: "Left it unopened until the Scout explained what it was." },
  { group: 1, week: 1, used: false, count: 3, a: "a2", v: "disproves", note: "Left it unopened until the Scout explained what it was." },
  { group: 1, week: 1, used: true, count: 8, a: "a3", v: "confirms", note: "Reached for it without being reminded." },
  { group: 0, week: 1, used: true, count: 4, a: "a3", v: "confirms", note: "Reached for it without being reminded." },
  { group: 1, week: 2, used: false, count: 2, a: "a4", v: "disproves", note: "Kept using what they bought before." },
  { group: 2, week: 2, paid: true, count: 7, a: "a5", v: "confirms", note: "Paid for more at the usual price." },
  { group: 0, week: 2, paid: false, count: 6, a: "a5", v: "disproves", note: "Was offered more at the usual price and did not buy." },
];

function sampleObservations(test) {
  if (test.aiView === DEMO_AI_VIEW) return buildDemoObservations(SCENARIOS.adapt);
  return buildDemoObservations({ groups: SCENARIOS.adapt.groups, notes: SAMPLE_NOTES }, "HH");
}

/* Stand-in for AI desk research: fixed templates, no real AI call. */
function sampleAssumptions(test) {
  if (isDemoProduct(test)) return DEMO_ASSUMPTIONS.map((a) => ({ ...a }));
  const texts = [
    `People in ${test.target} already have a regular moment for “${test.positions[0].toLowerCase()}”.`,
    `Shoppers in ${test.target} understand what ${test.product} is without an explanation.`,
    `The habit you described is already common in ${test.target}.`,
    `Households would swap something they buy today for ${test.product}.`,
    `People in ${test.target} will pay a similar price to the one in ${test.home}.`,
  ];
  return texts.map((text, i) => ({ id: "a" + (i + 1), text, verdict: null, why: "" }));
}
