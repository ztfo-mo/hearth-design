// Runs before the page is drawn, so a visitor who chose dark sees no flash.
// Light is the default whatever the device says: it is the look being shown.
try {
  if (localStorage.getItem("bench-theme") === "dark") {
    document.documentElement.dataset.theme = "dark";
    // The browser's own edge takes the card color, like the bar.
    document.querySelector('meta[name="theme-color"]').content = "#26282b";
  }
} catch {
  // Storage is off. Light it is.
}
