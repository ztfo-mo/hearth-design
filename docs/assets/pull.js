// A page pulled down to refresh, on a sample phone. The numbers and the sums
// are hearth's own (lib/pull.ts, lib/logo.ts, components/pull-to-refresh.tsx).
// Here a slider stands in for the finger, and the refresh is pretend.
(() => {
  const PULL_FULL = 180; // How far the finger goes for a refresh, in px
  const PULL_MOST = 340; // The furthest the page itself comes down, in px
  const SPRING_MS = 500;
  const SPEED = 16;
  const DAMPING = 0.6;
  const LINES_FROM = 0.4; // The logo has been whole in sight for a moment at this share
  const SLOW = 600; // A refresh that takes longer than this shows in the bar
  const SCREEN = 844; // The height of the phone this one stands in for
  const PRETEND = 3000; // How long the pretend refresh takes

  function pageOffset(by, screen) {
    if (by <= 0 || screen <= 0) return 0;
    return Math.min(PULL_MOST, (0.55 * by * screen) / (screen + 0.55 * by));
  }
  function springOffset(from, ms) {
    if (ms >= SPRING_MS) return 0;
    const t = Math.max(0, ms) / 1000;
    const turn = SPEED * Math.sqrt(1 - DAMPING * DAMPING);
    const lean = (DAMPING * SPEED) / turn;
    return from * Math.exp(-DAMPING * SPEED * t) * (Math.cos(turn * t) + lean * Math.sin(turn * t));
  }
  const clamp = (n) => Math.min(1, Math.max(0, n));

  const page = document.getElementById("pull-page");
  const space = page.querySelector(".pull-space");
  const symbol = space.querySelector("svg");
  const group = symbol.querySelector("g");
  const lines = [...group.children].map((line) => ({ line, length: parseFloat(line.getAttribute("stroke-dasharray")) }));
  const whole = lines.reduce((sum, { length }) => sum + length, 0);
  const emblem = page.querySelector(".bar .symbol");
  const finger = document.getElementById("pull-finger");
  const said = document.getElementById("pull-said");

  const less = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => less.matches || document.documentElement.classList.contains("still");

  let at = { share: 0, offset: 0 };
  let frame = 0;
  let late = 0;
  let done = 0;

  function draw(next) {
    at = next;
    const part = clamp((at.share - LINES_FROM) / (1 - LINES_FROM));
    let left = whole * part;
    for (const { line, length } of lines) {
      const share = still() ? 1 : clamp(left / length);
      left -= length;
      line.setAttribute("stroke-dashoffset", length * (1 - share));
      line.setAttribute("visibility", share > 0 ? "inherit" : "hidden");
    }
    group.setAttribute("opacity", still() ? part : 1);
    symbol.style.transform = `translateY(${Math.max(2, (at.offset - 28) / 2) - at.offset}px)`;
    space.style.visibility = at.offset > 0 ? "visible" : "hidden";
    page.style.translate = at.offset === 0 ? "" : `0 ${at.offset}px`;
  }

  function pullTo(by) {
    draw({ share: Math.min(1, by / PULL_FULL), offset: pageOffset(by, SCREEN) });
    finger.value = by;
    finger.setAttribute("aria-valuetext", `${Math.round(by)}px`);
  }

  function goHome() {
    const from = at;
    if (from.offset === 0 || still()) return draw({ share: 0, offset: 0 });
    const began = performance.now();
    const step = (now) => {
      const ms = now - began;
      if (ms >= SPRING_MS) return draw({ share: 0, offset: 0 });
      draw({ share: from.share, offset: springOffset(from.offset, ms) });
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }

  function settle() {
    clearTimeout(late);
    clearTimeout(done);
    if (!emblem.classList.contains("is-waiting")) return;
    // From the grey it has got to, back to its own colour, without a jump.
    const mark = emblem.querySelector(".mark");
    const fill = getComputedStyle(mark).fill;
    emblem.classList.remove("is-waiting");
    if (!still()) mark.animate([{ fill }, { fill: getComputedStyle(mark).fill }], 150);
  }

  function refresh() {
    settle();
    said.textContent = "Refreshing. This sample is slow, so the emblem shows it.";
    late = setTimeout(() => emblem.classList.add("is-waiting"), SLOW);
    done = setTimeout(() => {
      settle();
      said.textContent = "Refreshed.";
    }, PRETEND);
  }

  function letGo() {
    cancelAnimationFrame(frame);
    const { share } = at;
    finger.value = 0;
    finger.setAttribute("aria-valuetext", "0px");
    goHome();
    if (share === 1) refresh();
    else if (share > 0) said.textContent = "Let go before the logo was whole, so nothing is refreshed.";
  }

  finger.addEventListener("input", () => {
    cancelAnimationFrame(frame);
    pullTo(Number(finger.value));
  });
  document.getElementById("pull-let-go").addEventListener("click", letGo);

  // A second and a half down to a little past full, a short hold, then let go.
  document.getElementById("pull-play").addEventListener("click", () => {
    cancelAnimationFrame(frame);
    said.textContent = "";
    const began = performance.now();
    const step = (now) => {
      const ms = now - began;
      if (ms >= 1700) return letGo();
      pullTo(210 * clamp(ms / 1500));
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  });

  pullTo(0);
})();
