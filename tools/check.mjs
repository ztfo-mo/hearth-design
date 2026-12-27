// Reads the built site in docs/ and fails on anything that would break on a
// static host or should not be public: `node tools/check.mjs`.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const docs = join(dirname(fileURLToPath(import.meta.url)), "..", "docs");
const files = readdirSync(docs, { recursive: true }).map((name) => join(docs, name)).filter((path) => statSync(path).isFile());
const problems = [];
const fail = (file, text) => problems.push(`${relative(docs, file)}: ${text}`);
const all = (text, pattern) => [...text.matchAll(pattern)];
const ids = (html) => all(html, /\sid="([^"]+)"/g).map((match) => match[1]);

// The one outside address a page may link to: this site's own code.
const REPO = "https://github.com/ztfo-mo/hearth-design";
const PRIVATE = [
  ["email address", /[\w.+-]+@[\w-]+\.[a-z]{2,}/gi],
  ["phone number", /(?:\+?1[ .-]?)?\(?\b\d{3}\)?[ .-]\d{3}[ .-]\d{4}\b/g],
  ["street address", /\b\d+\s+(?:[NSEW]\.?\s+)?[A-Z][a-z]+\s+(?:St|Street|Ave|Avenue|Rd|Road|Dr|Drive|Ln|Lane|Ct|Court|Blvd|Way|Cir|Circle|Trl|Trail|Pl|Place|Cv|Cove)\b/g],
  ["real size", /\b\d+(?:\.\d+)?\s*(?:ft|feet|foot|inches|sq)\b/gi],
];

for (const file of files) {
  if (!/\.(html|css|js|svg)$/.test(file)) continue;
  const text = readFileSync(file, "utf8");
  // Coordinates in a drawing are runs of numbers, so leave those out here.
  const words = text.replace(/\s(?:d|points)="[^"]*"/g, " ");
  for (const [name, pattern] of PRIVATE) for (const match of all(words, pattern)) fail(file, `looks like a ${name}: ${match[0]}`);
  for (const match of all(text, /(?:https?:)?\/\/[a-z0-9-]+\.[a-z0-9.-]+[^\s"')]*/gi)) {
    if (match[0] !== "http://www.w3.org/2000/svg" && match[0] !== REPO &&!match[0].startsWith("https://ztfo-mo.github.io/hearth-design/")) fail(file, `outside address ${match[0]}`);
  }
  if (file.endsWith(".css")) {
    for (const match of all(text, /url\(|@import/g)) fail(file, `loads something with ${match[0]}`);
  }
  if (!file.endsWith(".html")) continue;

  const list = ids(text);
  for (const id of new Set(list.filter((id, index) => list.indexOf(id) !== index))) fail(file, `id used twice: ${id}`);
  if (all(text, /<h1[\s>]/g).length !== 1) fail(file, "needs exactly one h1");
  if (text.includes("{{")) fail(file, "a placeholder was not filled");
  if (!text.includes(`href="${REPO}"`)) fail(file, "needs the link to the code");
  for (const match of all(text, /<img\b[^>]*>/g)) if (!/\salt="[^"]+"/.test(match[0])) fail(file, "a picture has no alt text");
  for (const match of all(text, /\s(?:aria-controls|aria-labelledby|data-open|data-play|data-shows)="([^"]+)"/g)) {
    if (!list.includes(match[1])) fail(file, `points at a missing id: ${match[1]}`);
  }
  for (const match of all(text, /\s(?:href|src)="([^"]*)"/g)) {
    if (match[1] === REPO) continue;
    const [path, anchor] = match[1].split("#");
    if (path.startsWith("/")) { fail(file, `not a relative link: ${match[1]}`); continue; }
    let target = path ? resolve(dirname(file), path) : file;
    if (existsSync(target) && statSync(target).isDirectory()) target = join(target, "index.html");
    if (!existsSync(target)) fail(file, `broken link: ${match[1]}`);
    else if (anchor && !ids(readFileSync(target, "utf8")).includes(anchor)) fail(file, `no such anchor: ${match[1]}`);
  }
  // Words people see: no loose four-digit number except the year.
  const seen = text.replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ");
  for (const match of all(seen, /\b\d{4,5}\b/g)) if (match[0] !== "2026") fail(file, `loose number in the text: ${match[0]}`);
}

// The house and Bing may move, but only calmly: one style, holding nothing but slow
// loops of transform and opacity that stop under Reduce Motion, and the groups
// it moves. The same rule as lib/records/drawing.ts in the app.
const NUMBER = "-?\\d{1,4}(?:\\.\\d{1,2})?";
const MOVE = `(?:translate\\(${NUMBER}px,${NUMBER}px\\)|rotate\\(${NUMBER}deg\\)|scale\\(${NUMBER}\\))`;
const OPACITY = "opacity:(?:0|1|0\\.\\d{1,2})";
const FRAME = `\\d{1,3}(?:\\.\\d{1,2})?%\\{(?:transform:${MOVE}(?: ${MOVE}){0,2}(?:;${OPACITY})?|${OPACITY})\\}`;
const RULE = [
  `@keyframes [a-z][a-z0-9-]*\\{(?:${FRAME})+\\}`,
  "\\.[a-z][a-z0-9-]*\\{animation:[a-z][a-z0-9-]* (?:[4-9]|[1-5]\\d|60)s (?:linear|ease-in-out) infinite\\}",
  "\\.[a-z][a-z0-9-]*\\{animation-delay:-\\d{1,2}(?:\\.\\d{1,2})?s\\}",
].join("|");
const MOTION = new RegExp(`<style>\\s*@media \\(prefers-reduced-motion:no-preference\\)\\{(?:\\s*(?:${RULE}))+\\s*\\}\\s*</style>`);
const PLACED = /<g(?: class="[a-z0-9 -]+")?(?: transform="(?:(?:translate|rotate|scale)\([-\d. ]+\) ?)+")?/g;

for (const name of ["house", "bing", "jeep"]) {
  const file = join(docs, `assets/${name}.svg`);
  const plain = readFileSync(file, "utf8").replace(MOTION, "").replace(PLACED, "<g");
  for (const match of all(plain, /<!--|<(?:style|script|animate\w*|set)\b|<(?:title|desc|metadata|text|image|pattern)\b|\s(?:id|class|transform|data-[\w-]+|inkscape:\w+)=/g)) fail(file, `left inside: ${match[0]}`);
}

// An empty page drawing always moves a little. It may also lean, stretch and
// turn about its own edge, but the rest of the rule is the same.
const V = "-?(?:\\d+(?:\\.\\d+)?|\\.\\d+)";
const TURN = `(?:none|(?:rotate|skewX|skewY)\\(${V}(?:deg)?\\)|translate[XY]?\\(${V}(?:px)?(?:,${V}(?:px)?)?\\)|(?:scale[XY]?|matrix)\\(${V}(?:,${V}){0,5}\\))`;
const STEP = `(?:transform:${TURN}(?: ${TURN})*(?:;opacity:${V})?|opacity:${V})`;
const LOOP = [
  `@keyframes [a-z][\\w-]*\\{(?:\\d{1,3}%(?:,\\d{1,3}%)*\\{${STEP}\\})+\\}`,
  "\\.[a-z][\\w-]*\\{transform-box:fill-box;transform-origin:[-\\w.%() ]+;animation:[a-z][\\w-]* (?:[4-9]|[1-5]\\d|60)s (?:linear|ease-in-out) infinite\\}",
].join("|");
const EMPTY = new RegExp(`<style>\\s*@media \\(prefers-reduced-motion:no-preference\\)\\{(?:\\s*(?:${LOOP}))+\\s*\\}\\s*</style>`);
const empties = files.filter((path) => /assets[\\/]empty[\\/][\w-]+\.svg$/.test(path));
if (!empties.length) problems.push("assets/empty: no drawings");
for (const file of empties) {
  const text = readFileSync(file, "utf8");
  if (!EMPTY.test(text)) fail(file, "needs one slow loop that stops under Reduce Motion");
  const plain = text.replace(EMPTY, "").replace(/<g class="[\w -]+"/g, "<g");
  for (const match of all(plain, /<!--|<(?:style|script|animate\w*|set|title|desc|metadata|text|image|pattern|filter|\w+Gradient)\b|\s(?:id|class|style|data-[\w-]+|on\w+|(?:xlink:)?href)=/g)) fail(file, `left inside: ${match[0]}`);
}

// Colors: these drawings use only what the How to draw page lists.
const page = readFileSync(join(docs, "drawing/index.html"), "utf8").match(/<ul class="specimen card colors">[\s\S]*?<\/ul>/);
const listed = new Set(all(page ? page[0] : "", /#[0-9a-f]{6}\b/gi).map((match) => match[0].toLowerCase()));
for (const file of [...empties, join(docs, "assets/bing.svg"), join(docs, "assets/jeep.svg")]) {
  const used = new Set(all(readFileSync(file, "utf8"), /#[0-9a-f]{3,8}\b/gi).map((match) => match[0].toLowerCase()));
  for (const color of used) if (!listed.has(color)) fail(file, `color not on the list: ${color}`);
}

// Taps: Safari on iPhone does not show :active by itself, so every pressed look
// also has the class that site.js puts on what a finger is touching.
for (const file of files.filter((path) => path.endsWith(".css"))) {
  const text = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, selector] of all(text, /([^{};]+)\{/g)) {
    const parts = selector.split(",").map((part) => part.trim());
    for (const part of parts) {
      if (!part.includes(":active")) continue;
      const twin = part.replace(":active", ".is-down");
      if (!parts.some((other) => other === twin || other === twin.replace(".key", "button.key"))) fail(file, `a finger would not show ${part}, add ${twin}`);
    }
  }
}
const shared = readFileSync(join(docs, "assets/site.js"), "utf8");
for (const part of ['"touchstart"', '"pointerdown"', 'classList.add("is-down")']) {
  if (!shared.includes(part)) problems.push(`assets/site.js: a finger's press needs ${part}`);
}

// Contrast, from the token file itself.
const css = readFileSync(join(docs, "assets/tokens.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const themes = { light: {}, dark: {} };
for (const [, selector, body] of all(css, /([^{}]+)\{([^{}]*)\}/g)) {
  const values = Object.fromEntries(all(body, /--([\w-]+):\s*(#[0-9a-f]{6})\b/gi).map((match) => [match[1], match[2]]));
  Object.assign(/dark/.test(selector) ? themes.dark : themes.light, values);
}
const light = (hex) => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => {
  const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const PAIRS = [
  ["foreground", "background", 4.5], ["foreground", "card", 4.5], ["foreground", "secondary", 4.5], ["foreground", "accent", 4.5],
  ["muted-foreground", "background", 4.5], ["muted-foreground", "card", 4.5], ["primary-foreground", "primary", 4.5], ["badge-foreground", "badge", 4.5],
  ["status-wait", "status-wait-bg", 4.5], ["status-done", "status-done-bg", 4.5], ["status-alert", "status-alert-bg", 4.5],
  // Keys and fields sit on cards. Around a card on wood the edge is only decoration (2.88 in light).
  ["edge", "card", 3], ["input", "card", 3], ["ring", "card", 3], ["ring", "background", 3],
];
// The white logo above a pulled page: a drawing, so 3 is enough.
const PULLED = { light: "primary", dark: "primary-down" };
let lowest = Infinity;
for (const [name, theme] of Object.entries({ light: themes.light, dark: { ...themes.light, ...themes.dark } })) {
  for (const [front, back, least] of PAIRS) {
    if (!theme[front] || !theme[back]) { problems.push(`tokens.css: ${name} has no ${theme[front] ? back : front}`); continue; }
    const value = contrast(theme[front], theme[back]);
    if (least === 4.5) lowest = Math.min(lowest, value);
    if (value < least) problems.push(`tokens.css: ${name} ${front} on ${back} is ${value.toFixed(2)}, needs ${least}`);
  }
  const white = contrast("#ffffff", theme[PULLED[name]]);
  if (white < 3) problems.push(`tokens.css: ${name} white on ${PULLED[name]} is ${white.toFixed(2)}, needs 3`);
}

if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`${files.length} files are fine. Lowest contrast for words is ${lowest.toFixed(2)}.`);
