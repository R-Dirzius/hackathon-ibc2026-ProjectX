/* All data in this file is fictional and exists only for the demo. */
"use strict";

const MOMENTS = ["Morning", "Midday", "Afternoon", "Evening", "Night"];
const PLANNED_HOUSEHOLDS = 60;
const DEFAULT_THRESHOLDS = {
  use: { go: 50, adapt: 25 },
  pay: { go: 30, adapt: 15 },
  moment: { go: 50, adapt: 30 },
};

const DEMO_ASSUMPTIONS = [
  { id: "a1", text: "Households already eat chilled dairy at breakfast, so a curd snack can join that meal." },
  { id: "a2", text: "People see sweet curd cheese as a treat, not as a cooking ingredient." },
  { id: "a3", text: "After lunch or dinner, people will swap yogurt or fruit for it." },
  { id: "a4", text: "People who do sport want a protein snack right after training." },
  { id: "a5", text: "Households buy chilled dairy every week, so a short shelf life is fine." },
  { id: "a6", text: "A price near €1 per piece feels fair next to yogurt." },
];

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
    status: { a1: "Confirmed", a2: "Confirmed", a3: "Wrong", a4: "Confirmed", a5: "Confirmed", a6: "Unchecked" },
    notes: [
      { group: 0, week: 1, used: true, count: 9, a: "a1", v: "confirms", note: "Ate it with coffee before school and work." },
      { group: 1, week: 1, used: true, count: 6, a: "a2", v: "confirms", note: "“Like a small cheesecake.” Kids asked for it." },
      { group: 1, week: 2, used: false, count: 4, a: "a3", v: "disproves", note: "Fruit stayed on the table after lunch." },
      { group: 2, week: 1, used: true, count: 5, a: "a4", v: "confirms", note: "Took one in the gym bag, ate it next morning too." },
      { group: 0, week: 2, paid: true, count: 7, a: "a5", v: "confirms", note: "Added it to the weekly dairy shop." },
      { group: 1, week: 2, paid: false, count: 3, a: "a6", v: "disproves", note: "Said a yogurt pack is cheaper." },
    ],
  },
  adapt: {
    groups: [
      { used: 11, paid: 3, moments: { Morning: 12, Afternoon: 5, Midday: 3 } },
      { used: 8, paid: 3, moments: { Evening: 9, Afternoon: 6, Midday: 3, none: 2 } },
      { used: 15, paid: 7, moments: { Afternoon: 16, Evening: 3, Midday: 1 } },
    ],
    status: { a1: "Wrong", a2: "Confirmed", a3: "Wrong", a4: "Confirmed", a5: "Unchecked", a6: "Unchecked" },
    notes: [
      { group: 0, week: 1, used: false, count: 6, a: "a1", v: "disproves", note: "Breakfast is coffee and toast. It stayed in the fridge." },
      { group: 2, week: 1, used: true, count: 9, a: "a4", v: "confirms", note: "Ate it straight after padel. Liked the protein." },
      { group: 1, week: 1, used: true, count: 4, a: "a2", v: "confirms", note: "Tasted sweet and nice, “a proper snack”." },
      { group: 1, week: 2, used: false, count: 5, a: "a3", v: "disproves", note: "Dessert is still fruit or yogurt." },
      { group: 0, week: 2, paid: false, count: 5, a: "a6", v: "disproves", note: "Liked it, but would not pay €1 for one." },
      { group: 2, week: 2, paid: true, count: 5, a: "a6", v: "confirms", note: "Paid for a pack of four without asking the price." },
    ],
  },
  stop: {
    groups: [
      { used: 6, paid: 1, moments: { Morning: 6, Midday: 4, Afternoon: 3, none: 7 } },
      { used: 10, paid: 4, moments: { Evening: 15, Afternoon: 2, none: 3 } },
      { used: 6, paid: 1, moments: { Evening: 5, Afternoon: 4, Midday: 4, Morning: 2, none: 5 } },
    ],
    status: { a1: "Wrong", a2: "Wrong", a3: "Unchecked", a4: "Wrong", a5: "Confirmed", a6: "Wrong" },
    notes: [
      { group: 0, week: 1, used: false, count: 8, a: "a1", v: "disproves", note: "Too heavy and sweet for breakfast." },
      { group: 2, week: 1, used: false, count: 7, a: "a2", v: "disproves", note: "Expected salty cheese. Did not like the texture." },
      { group: 2, week: 2, used: false, count: 6, a: "a4", v: "disproves", note: "Drinks a shake after training instead." },
      { group: 1, week: 1, used: true, count: 4, a: "a3", v: "confirms", note: "One piece after dinner, instead of ice cream." },
      { group: 1, week: 2, paid: false, count: 7, a: "a6", v: "disproves", note: "Would eat it if free, not buy it." },
      { group: 1, week: 2, used: true, count: 3, a: "a5", v: "confirms", note: "Shops for dairy twice a week anyway." },
    ],
  },
};

function buildDemoObservations(spec) {
  const observations = [];
  spec.groups.forEach((group, g) => {
    const moments = [];
    Object.entries(group.moments).forEach(([m, n]) => {
      for (let i = 0; i < n; i++) moments.push(m === "none" ? null : m);
    });
    for (let slot = 0; slot < 20; slot++) {
      // (slot * 7) % 20 shuffles household numbers so IDs do not look patterned.
      const number = g + 1 + 3 * ((slot * 7) % 20);
      const household = "ES-" + String(number).padStart(3, "0");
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
    product: "Lithuanian curd cheese snack",
    home: "Lithuania",
    target: "Spain",
    habit: "Take a chilled, sweet dairy snack from the fridge several times a week, and buy it again with the weekly shop.",
    positions: ["Breakfast", "Dessert", "After-sport snack"],
    assumptions: DEMO_ASSUMPTIONS.map((a) => ({ ...a, status: spec.status[a.id] })),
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
    observations: [],
    thresholds: structuredClone(DEFAULT_THRESHOLDS),
    signOff: null,
  };
}

/* Stand-in for AI desk research: fixed templates, no real AI call. */
function sampleAssumptions(test) {
  const texts = [
    `People in ${test.target} already have a regular moment for “${test.positions[0].toLowerCase()}”.`,
    `Shoppers in ${test.target} understand what ${test.product} is without an explanation.`,
    `The habit you described is already common in ${test.target}.`,
    `Households would swap something they buy today for ${test.product}.`,
    `People in ${test.target} will pay a similar price to the one in ${test.home}.`,
  ];
  return texts.map((text, i) => ({ id: "a" + (i + 1), text, status: "Unchecked" }));
}
