// Icons and drawings: the size pickers.
(() => {
  document.getElementById("icon-size").addEventListener("pick", (event) => {
    document.getElementById("icon-set").style.setProperty("--icon-size", `${event.detail}px`);
  });
  document.getElementById("thing-size").addEventListener("pick", (event) => {
    document.getElementById("thing-set").style.setProperty("--thing-size", `${event.detail}px`);
  });
})();
