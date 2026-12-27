// Puts the frame around each page in src/pages and writes the site to docs/.
// Node only, nothing to install: `node tools/build.mjs`.
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const home = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(home, "src");
const out = join(home, "docs");
const SITE = "https://ztfo-mo.github.io/hearth-design/";
const REPO = "https://github.com/ztfo-mo/hearth-design";
const read = (path) => readFileSync(join(src, path), "utf8").trim();

// The order here is the order of the sidebar. `hold` draws nothing until the
// page's script has run, so the canvas never shows as a list first.
const PAGES = [
  { id: "overview", path: "", nav: "Overview", group: "Start", title: "A workbench for a household.", lead: "hearth keeps a home's plans, food and repairs in one place. Its look is called Bench: a warm wood page, paper cards on a plywood edge, and one orange.", about: "" },
  { id: "color", path: "color/", nav: "Color", group: "Foundations", title: "Color", script: "color.js", lead: "The page is wood, cards are paper and words are ink. One orange marks what to do next.", about: "Every color by its job, in light and dark." },
  { id: "type", path: "type/", nav: "Type", group: "Foundations", title: "Type", lead: "hearth uses one font in nine sizes. Size and weight show what matters most.", about: "One font, nine sizes, and how to set figures." },
  { id: "surfaces", path: "surfaces/", nav: "Surfaces", group: "Foundations", title: "Surfaces", lead: "A card is paper on plywood. A key stands on a ledge. Depth is a hard edge, not a soft blur.", about: "Cards, keys, corners, heights and spacing." },
  { id: "icons", path: "icons/", nav: "Icons and drawings", group: "Foundations", title: "Icons and drawings", script: "drawings.js", lead: "Thin line icons help people get around. Small solid drawings show the things in a house, all seen from the same corner.", about: "Every icon and drawing, and where each one goes." },
  { id: "drawing", path: "drawing/", nav: "How to draw", group: "Foundations", title: "How to draw", script: "grid.js", lead: "Every drawing follows the same grid, light, lines and colors, so a new one fits in with the rest.", about: "The rules and steps for making a new drawing." },
  { id: "motion", path: "motion/", nav: "Motion", group: "Foundations", title: "Motion", script: "pull.js", lead: "Motion is quick when it answers a tap and calm the rest of the time. Nobody has to wait for an animation to end.", about: "What moves, how fast, and what happens when motion is off." },
  { id: "voice", path: "voice/", nav: "Voice", group: "Foundations", title: "Voice", lead: "hearth uses short labels in plain words. If you would not text it to someone in the next room, rewrite it.", about: "Six rules for writing, and one word for each thing." },
  { id: "components", path: "components/", nav: "Component canvas", group: "Components", title: "Component canvas", script: "canvas.js", hold: true, lead: "Every part is on one sheet, and every part works. Drag the sheet around, zoom out, or read it as a list.", about: "Every part on one sheet, ready to try, and why there are no tabs." },
  { id: "page-types", path: "page-types/", nav: "Page types", group: "Patterns", title: "Page types", lead: "Every screen has one slim bar, always in the same order. Five types of page decide what goes in it.", about: "The bar, the five types of page, and what goes where." },
  { id: "screens", path: "screens/", nav: "Screens", group: "Patterns", title: "Screens", lead: "These are the most used screens of hearth and how each one is put together.", about: "The greeting, a task, trips, research, the pantry and more." },
  { id: "link-cards", path: "link-cards/", nav: "iMessage cards", group: "Patterns", title: "iMessage cards", lead: "A link to a card, sent in Messages, turns into a small card. It says what the card is and where it stands.", about: "What a link to a card shows in Messages." },
];
const GROUPS = [...new Set(PAGES.map((page) => page.group))];

const NAME = "hearth";
const SYMBOL = "M0 0H44V44H0ZM4 4V40H40V4ZM8 8H12V16H36V36H16V24H28V28H20V32H32V20H12V36H8ZM16 8H36V12H16Z";
// The same symbol as four lines, in the order a pulled page draws them, each
// with its length. As in hearth's lib/logo.ts.
const SYMBOL_LINES = {
  width: 4,
  lines: [
    { path: "M44 2H2V42H42V4", length: 160 },
    { path: "M36 10H16", length: 20 },
    { path: "M10 8V36", length: 28 },
    { path: "M12 18H34V34H18V26H28", length: 72 },
  ],
};
const SMALL = {
  left: "M10 3.5 5.5 8 10 12.5",
  right: "M6 3.5 10.5 8 6 12.5",
  down: "M3.5 6 8 10.5 12.5 6",
  share: "M8 10V2.25M5.25 4.75 8 2l2.75 2.75M5 7.5H4.25a1 1 0 0 0-1 1v4.25a1 1 0 0 0 1 1h7.5a1 1 0 0 0 1-1V8.5a1 1 0 0 0-1-1H11",
};
const PLACE = {
  today: "M19.5 12a7.5 7.5 0 1 1-15 0a7.5 7.5 0 1 1 15 0M12 7.6V12L15 13.8",
  kitchen: "M4.5 11.5H19.5A7.5 7.5 0 0 1 4.5 11.5ZM12 4.5V7.8M8.6 5.6V7.8M15.4 5.6V7.8",
  household: "M4.5 10.8L12 4.5L19.5 10.8V19.5H4.5ZM10 19.5V14.5H14V19.5",
  messages: "M5 5.5H19V15.5H11.5L8 18.8V15.5H5ZM9 10.5H15",
  search: "M17.5 11a6.5 6.5 0 1 1-13 0a6.5 6.5 0 1 1 13 0M15.7 15.7L20 20",
  profile: "M20 12a8 8 0 1 1-16 0a8 8 0 1 1 16 0M14.75 10a2.75 2.75 0 1 1-5.5 0a2.75 2.75 0 1 1 5.5 0M6.9 18.2A5.6 5.6 0 0 1 17.1 18.2",
  calendar: "M4.5 6H19.5V19.5H4.5ZM4.5 10.5H19.5M8.5 4V8M15.5 4V8",
  plus: "M12 5V19M5 12H19",
};

const word = read("word.txt");
const parts = {
  symbol: `<svg class="logo symbol" viewBox="0 0 44 44" aria-hidden="true"><path class="mark" d="${SYMBOL}"/></svg>`,
  logo: `<svg class="logo" viewBox="0 0 180 44" role="img" aria-label="${NAME}"><path class="mark" d="${SYMBOL}"/><path class="mark" d="M52 40H168V44H52Z"/><path class="word" d="${word}"/></svg>`,
  sample: read("parts/sample.html"),
};
for (const [name, path] of Object.entries(SMALL)) {
  parts[`icon ${name}`] = `<svg class="icon" viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`;
}
for (const [name, path] of Object.entries(PLACE)) {
  parts[`icon ${name}`] = `<svg class="icon icon--place" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
}
// The logo above a pulled page, with this much of its lines drawn, in percent.
for (const percent of [0, 25, 50, 75, 100]) {
  let left = (SYMBOL_LINES.lines.reduce((sum, { length }) => sum + length, 0) * percent) / 100;
  const lines = SYMBOL_LINES.lines.map(({ path, length }) => {
    const share = Math.min(1, Math.max(0, left / length));
    left -= length;
    return `<path d="${path}" stroke-dasharray="${length} ${length + 1}" stroke-dashoffset="${length * (1 - share)}"${share > 0 ? "" : ' visibility="hidden"'}/>`;
  });
  parts[`pull ${percent}`] = `<svg class="pull-symbol" viewBox="0 0 44 44" aria-hidden="true"><path d="${SYMBOL}" fill="currentColor" fill-rule="evenodd" opacity="0.35"/><g fill="none" stroke="currentColor" stroke-width="${SYMBOL_LINES.width}">${lines.join("")}</g></svg>`;
}
for (const file of readdirSync(join(src, "drawings"))) {
  parts[`draw ${file.replace(".svg", "")}`] = read(`drawings/${file}`);
}

function fill(html, root) {
  let text = html;
  // Twice, because a part may hold a part.
  for (let pass = 0; pass < 2; pass += 1) {
    text = text.replace(/\{\{([^}]+)\}\}/g, (_, name) => {
      if (name === "root") return root;
      if (name === "inside") return inside();
      if (!(name in parts)) throw new Error(`No part called "${name}"`);
      return parts[name];
    });
  }
  return text;
}

// The overview's list of pages, in the same groups and order as the sidebar.
function inside() {
  return GROUPS.slice(1)
    .map((group) => {
      const cards = PAGES.filter((page) => page.group === group)
        .map((page) => `<a class="card card--pad" href="./${page.path}"><h4 class="card-title">${page.nav}</h4><p class="quiet">${page.about}</p></a>`)
        .join("\n");
      return `<h3 class="small">${group}</h3>\n<div class="specimen grid">\n${cards}\n</div>`;
    })
    .join("\n");
}

// Links to every section of a page, so its contents always match it. A section
// without an id gets one from its heading. The canvas brings its own list.
function contents(html) {
  const links = [];
  const body = html.replace(/<section class="section"(?: id="([^"]+)")?>\s*<h2>([^<]+)<\/h2>/g, (_, id, heading) => {
    const name = id ?? heading.toLowerCase().replaceAll("'", "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    links.push(`<li><a class="text-link" href="#${name}">${heading}</a></li>`);
    return `<section class="section" id="${name}">\n<h2>${heading}</h2>`;
  });
  return `<nav aria-label="On this page"><ul class="jump">\n${links.join("\n")}\n</ul></nav>\n${body}`;
}

function nav(current, root) {
  return GROUPS
    .map((group) => {
      const links = PAGES.filter((page) => page.group === group)
        .map((page) => `<li><a href="${root}${page.path}"${page === current ? ' aria-current="page"' : ""}>${page.nav}</a></li>`)
        .join("\n");
      return `<p class="side-name">${group}</p>\n<ul>\n${links}\n</ul>`;
    })
    .join("\n");
}

function frame(page) {
  const root = page.path ? "../" : "./";
  const html = fill(read(`pages/${page.id}.html`), root);
  const body = page.path && !page.hold ? contents(html) : html;
  const title = page.path ? `${page.nav} · Design system · ${NAME}` : `Design system · ${NAME}`;
  const description = page.path ? page.lead : "Bench, the design system of hearth: color, type, surfaces, motion, drawings and parts.";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fcf9f3">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; base-uri 'none'; form-action 'none'">
<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="hearth">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${SITE}${page.path}">
<meta property="og:image" content="${SITE}assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The hearth logo, and the words: The design system of a household app.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}assets/og.png">
<link rel="icon" href="${root}assets/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${root}assets/tokens.css">
<link rel="stylesheet" href="${root}assets/parts.css">
<link rel="stylesheet" href="${root}assets/site.css">
<script src="${root}assets/theme.js"></script>
<script src="${root}assets/site.js" defer></script>${page.script ? `\n<script src="${root}assets/${page.script}" defer${page.hold ? ' blocking="render"' : ""}></script>` : ""}
</head>
<body class="${page.path ? "sub" : "first"}">
<a class="skip" href="#main">Skip to the page</a>
<header class="top">
<div class="top-in">
<a class="home" href="${root}">${parts.symbol}${parts.logo}<span>Design system</span></a>
<div class="seg" role="group" aria-label="Colors of this site">
<button type="button" data-theme-set="light" aria-pressed="true">Light</button>
<button type="button" data-theme-set="dark" aria-pressed="false">Dark</button>
</div>
</div>
</header>
<div class="frame">
<nav class="side" aria-label="Pages">
${nav(page, root)}
<p class="side-foot quiet">Everything shown is sample data.</p>
</nav>
<main id="main">
<p class="kicker">${page.path ? page.group : "Design system"}</p>
<h1>${page.title}</h1>
<p class="lead">${page.lead}</p>
${body}
<footer class="foot quiet">
<p>Bench, the design system of hearth. The household on these pages is invented.</p>
<a class="text-link" href="${REPO}">Code on GitHub</a>
</footer>
</main>
</div>
<p class="sr" id="said" role="status"></p>
</body>
</html>
`;
}

for (const page of PAGES) {
  mkdirSync(join(out, page.path), { recursive: true });
  writeFileSync(join(out, page.path, "index.html"), frame(page));
}
cpSync(join(src, "assets"), join(out, "assets"), { recursive: true });
writeFileSync(join(out, "404.html"), `${read("404.html")}\n`);
writeFileSync(join(out, ".nojekyll"), "");
console.log(`Wrote ${PAGES.length} pages and 404.html to docs/`);
