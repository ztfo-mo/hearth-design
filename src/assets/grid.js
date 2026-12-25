// How to draw: the turning wall and the paint picker.
(() => {
  // The wall. At 0 it is flat; at 100 it sits on the grid.
  const range = document.getElementById("turn");
  const front = document.getElementById("demo-front");
  const side = document.getElementById("demo-side");
  const readout = document.getElementById("turn-said");
  const FRONT_WIDTH = 14;
  function turn() {
    const t = range.value / 100;
    const across = 6.6 - 1.1 * t;
    const drop = 2.7 * t;
    const [x, y] = [40, 74];
    front.setAttribute("transform", `matrix(${across} ${drop} 0 -6.6 ${x} ${y})`);
    side.setAttribute(
      "transform",
      `matrix(${5.5 * t} ${-2.7 * t} 0 -6.6 ${x + across * FRONT_WIDTH} ${y + drop * FRONT_WIDTH})`,
    );
    readout.textContent = `matrix(${across.toFixed(1)} ${drop.toFixed(1)} 0 -6.6)`;
  }
  range.addEventListener("input", turn);
  turn();

  // Paint. One value colours the corner: the darker wall is 0.9 of the light one.
  const room = document.getElementById("paint-room");
  const [dark, light] = [room.querySelector('[data-wall="dark"]'), room.querySelector('[data-wall="light"]')];
  document.getElementById("paint-list").addEventListener("pick", ({ detail: hex }) => {
    for (const wall of [dark, light]) {
      if (hex) {
        wall.removeAttribute("stroke");
        wall.removeAttribute("stroke-dasharray");
      } else {
        wall.setAttribute("stroke", "#7f7f7e");
        wall.setAttribute("stroke-dasharray", "3 3");
      }
    }
    light.setAttribute("fill", hex || "none");
    dark.setAttribute("fill", hex ? shade(hex) : "none");
  });
  function shade(hex) {
    const parts = [1, 3, 5].map((at) => Math.round(parseInt(hex.slice(at, at + 2), 16) * 0.9));
    return `#${parts.map((part) => part.toString(16).padStart(2, "0")).join("")}`;
  }
})();
