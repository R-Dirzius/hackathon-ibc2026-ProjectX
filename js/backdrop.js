/*
 * Decorative background: products, famous landmarks and country flags.
 * All drawn here as single-colour outlines, because green, yellow and red are kept for decisions.
 */
"use strict";

(() => {
  const path = (d) => `<path d="${d}"/>`;
  const flag = (code) =>
    path("M10 62V6M10 10c10-6 18 4 28 0s14-2 18 0v26c-4-2-8-4-18 0s-18-6-28 0") +
    `<text x="33" y="29">${code}</text>`;

  const ART = {
    // Landmarks
    eiffel: path("M32 4v8M28 12h8M29 12c0 18-5 34-15 48M35 12c0 18 5 34 15 48M24 36h16M20 46h24M23 60c3-10 15-10 18 0"),
    bigben: path("M24 60V20h16v40M22 20h20M24 20l8-15 8 15M18 60h28M32 25v4h3M28 42v10M36 42v10") + '<circle cx="32" cy="29" r="6"/>',
    torii: path("M6 12c16 6 36 6 52 0M12 24h40M18 16v44M46 16v44M32 17v7"),
    pyramids: path("M2 54l20-34 20 34zM33 39l11-11 18 26H42M22 20l6 34"),
    windmill: path("M24 60l4-32h8l4 32zM16 60h32M32 26L12 8M32 26L52 8M32 26L14 44M32 26l18 18M12 8l-6 6 18 14M52 8l6 6-18 14"),
    sagrada: path("M8 60V32c0-8 3-14 5-18 2 4 5 10 5 18v28M22 60V22c0-8 2-12 4-18 2 6 4 10 4 18v38M34 60V22c0-8 2-12 4-18 2 6 4 10 4 18v38M46 60V32c0-8 3-14 5-18 2 4 5 10 5 18v28M4 60h56"),
    pisa: `<g transform="rotate(8 32 34)">${path("M22 58l2-46h16l2 46zM23 22h18M23 32h18M23 42h18M27 12V6h10v6M18 58h28")}</g>`,
    gediminas: path("M18 60V28h28v32M16 28h32M18 28v-6h6v6M29 28v-6h6v6M40 28v-6h6v6M32 22V5h12v8H32M28 60V50a4 4 0 018 0v10M24 36v6M40 36v6M10 60h44"),
    // Products
    cheese: path("M6 34l34-20c11 3 18 11 18 20v18H6zM6 34h52") + '<circle cx="20" cy="43" r="4"/><circle cx="42" cy="45" r="3"/>',
    coffee: path("M12 26h34v16a14 14 0 01-14 14h-6a14 14 0 01-14-14zM46 30h4a8 8 0 010 16h-5M22 18c-3-5 3-6 0-11M32 18c-3-5 3-6 0-11"),
    croissant: path("M5 46c1-17 13-28 27-28s26 11 27 28l-13-5c-3-6-8-9-14-9s-11 3-14 9zM21 22l-3 14M43 22l3 14M32 18v14"),
    bottle: path("M27 4h10v10c0 5 7 8 7 16v27a3 3 0 01-3 3H23a3 3 0 01-3-3V30c0-8 7-11 7-16zM20 36h24M20 50h24"),
    yogurt: path("M16 22h32l-5 36H21zM13 15h38v7H13zM24 40c4-7 12-7 16 0M24 40c4 7 12 7 16 0"),
    snackbar: path("M12 22h40v22H12zM12 22L4 27v12l8 5M52 22l8 5v12l-8 5M22 22l-6 22M34 22l-6 22M46 22l-6 22"),
    bread: path("M10 30C3 26 8 14 20 14h24c12 0 17 12 10 16v24H10zM25 22l-6 9M37 22l-6 9M49 22l-6 9"),
    noodles: path("M5 34h54c0 14-12 24-27 24S5 48 5 34zM18 34c0-7 4-8 4-15M28 34c0-7 4-8 4-15M60 6L36 34M62 16L44 34"),
  };
  ["LT", "ES", "FR", "IT", "JP", "GB"].forEach((code) => { ART[code] = flag(code); });

  // [drawing, left %, top %, shown on phones too]
  const PLACES = [
    ["gediminas", 2, 15, true], ["cheese", 11, 31, true], ["ES", 3, 47, true], ["coffee", 10, 64, true], ["torii", 2, 80, true],
    ["LT", 18, 12, false], ["croissant", 20, 49, false], ["windmill", 17, 81, false],
    ["eiffel", 90, 14, true], ["snackbar", 82, 30, true], ["FR", 91, 46, true], ["bigben", 83, 63, true], ["yogurt", 90, 80, true],
    ["bottle", 74, 13, false], ["IT", 73, 48, false], ["bread", 76, 81, false],
    ["sagrada", 32, 24, false], ["JP", 62, 21, false], ["pyramids", 33, 68, true], ["noodles", 61, 69, true],
    ["pisa", 47, 43, false], ["GB", 47, 83, false],
  ];

  const layer = document.createElement("div");
  layer.className = "backdrop";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = PLACES.map(([name, x, y, phone], i) =>
    `<svg class="${phone ? "" : "wide-only"} ${x > 25 && x < 70 ? "middle" : ""}" viewBox="0 0 64 64" style="left:${x}%;top:${y}%;animation-delay:-${(i * 1.7).toFixed(1)}s">${ART[name]}</svg>`
  ).join("");
  document.body.prepend(layer);
})();
