// The component board: a large sheet to move around on, or a plain list.
// Without this script the page is the list, and nothing is missing.
(() => {
  const canvas = document.querySelector(".canvas");
  const scroller = canvas.querySelector(".scroller");
  const sizer = canvas.querySelector(".sizer");
  const board = canvas.querySelector(".board");
  const panels = [...board.querySelectorAll(".panel")];
  const reset = canvas.querySelector('[data-zoom="reset"]');
  const views = [...canvas.querySelectorAll("[data-canvas]")];
  const STEPS = [0.5, 0.75, 1, 1.25];
  let scale = 1;
  let at = 0;

  const isBoard = () => canvas.classList.contains("is-board");

  function size() {
    if (!isBoard()) {
      board.style.transform = "";
      sizer.style.width = sizer.style.height = "";
      return;
    }
    board.style.transform = `scale(${scale})`;
    sizer.style.width = `${board.offsetWidth * scale}px`;
    sizer.style.height = `${board.offsetHeight * scale}px`;
    reset.textContent = `${scale * 100}%`;
  }

  function show(view) {
    canvas.classList.toggle("is-board", view === "board");
    document.body.classList.toggle("has-board", view === "board");
    for (const button of views) button.setAttribute("aria-pressed", String(button.dataset.canvas === view));
    size();
  }

  function zoom(next) {
    // Keep what is in the middle of the view in the middle.
    const middle = [
      (scroller.scrollLeft + scroller.clientWidth / 2) / scale,
      (scroller.scrollTop + scroller.clientHeight / 2) / scale,
    ];
    scale = next;
    size();
    scroller.scrollLeft = middle[0] * scale - scroller.clientWidth / 2;
    scroller.scrollTop = middle[1] * scale - scroller.clientHeight / 2;
  }

  function goTo(index) {
    at = (index + panels.length) % panels.length;
    const panel = panels[at];
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = calm ? "auto" : "smooth";
    if (isBoard()) {
      const [to, from] = [panel.getBoundingClientRect(), scroller.getBoundingClientRect()];
      scroller.scrollBy({ left: to.left - from.left - 24, top: to.top - from.top - 24, behavior });
    } else {
      panel.scrollIntoView({ behavior, block: "start" });
    }
    panel.focus({ preventScroll: true });
  }

  for (const button of views) button.addEventListener("click", () => show(button.dataset.canvas));
  for (const button of canvas.querySelectorAll("[data-step]")) {
    button.addEventListener("click", () => goTo(at + Number(button.dataset.step)));
  }
  for (const button of canvas.querySelectorAll("[data-zoom]")) {
    button.addEventListener("click", () => {
      const move = { in: 1, out: -1 }[button.dataset.zoom];
      if (!move) return zoom(1);
      zoom(STEPS[Math.min(Math.max(STEPS.indexOf(scale) + move, 0), STEPS.length - 1)]);
    });
  }
  for (const link of document.querySelectorAll(".jump a")) {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      if (isBoard()) canvas.scrollIntoView({ block: "nearest" });
      goTo(panels.findIndex((panel) => `#${panel.id}` === link.getAttribute("href")));
    });
  }

  // Drag the sheet with a mouse. A finger and a trackpad scroll it already.
  let drag = null;
  scroller.addEventListener("pointerdown", (event) => {
    if (!isBoard() || event.pointerType !== "mouse" || event.button !== 0) return;
    if (event.target.closest("button, a, input, textarea, label, summary, dialog")) return;
    if (event.target === scroller && (event.offsetX > scroller.clientWidth || event.offsetY > scroller.clientHeight)) return;
    drag = { x: event.clientX + scroller.scrollLeft, y: event.clientY + scroller.scrollTop };
    scroller.setPointerCapture(event.pointerId);
    scroller.classList.add("is-dragging");
  });
  scroller.addEventListener("pointermove", (event) => {
    if (!drag) return;
    scroller.scrollLeft = drag.x - event.clientX;
    scroller.scrollTop = drag.y - event.clientY;
  });
  for (const end of ["pointerup", "pointercancel"]) {
    scroller.addEventListener(end, () => {
      drag = null;
      scroller.classList.remove("is-dragging");
    });
  }

  // Folds and boxes that open change the height of the sheet.
  new ResizeObserver(size).observe(board);
  canvas.querySelector(".controls").hidden = false;
  show(matchMedia("(min-width: 800px)").matches ? "board" : "list");
})();
