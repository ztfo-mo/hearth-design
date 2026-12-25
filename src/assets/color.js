// The swatches are read from tokens.css, light and dark, so the hex and the
// contrast on the page are always the ones in use.
(() => {
  const GROUPS = [
    ["Orange", [
      ["Orange", "primary", "The main key, the tab you are on and a ticked box. In light, also the space above a pulled page", "primary-foreground", "its text"],
      ["On orange", "primary-foreground", "Words on an orange key", "primary", "orange"],
      ["Ledge", "primary-down", "The edge an orange key stands on. In dark, also the space above a pulled page"],
      ["Badge", "badge", "Behind the white words of a badge", "badge-foreground", "its words"],
      ["Mark", "mark", "The logo's symbol and the focus ring", "card", "paper"],
    ]],
    ["Wood and paper", [
      ["Wood", "background", "The page"],
      ["Paper", "card", "Every card"],
      ["Pressed", "accent", "A row or a key under a thumb"],
      ["Ply, light", "ply-light", "The pale layers in a card's edge"],
      ["Ply, dark", "ply-dark", "The dark layers in a card's edge"],
      ["Under a drawing", "contact", "The flat shade where a drawing stands on a card"],
      ["Under a drawing on wood", "contact-page", "The flat shade where a drawing stands on the page"],
    ]],
    ["Ink", [
      ["Ink", "foreground", "Words", "card", "paper"],
      ["Quiet ink", "muted-foreground", "The second line of a row", "background", "wood"],
    ]],
    ["Lines", [
      ["Between rows", "border", "The line between two rows, never the edge of a control"],
      ["Around a card", "edge", "Paper's own outline", "card", "paper"],
      ["Around a control", "input", "Fields and outline keys", "card", "paper"],
    ]],
    ["Statuses", [
      ["Waiting", "status-wait", "Something needs a person", "status-wait-bg", "its tint"],
      ["Done", "status-done", "Finished", "status-done-bg", "its tint"],
      ["Alert", "status-alert", "Something is late, failed or about to be removed", "status-alert-bg", "its tint"],
    ]],
  ];

  function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((at) => {
      const part = parseInt(hex.slice(at, at + 2), 16) / 255;
      return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  function contrast(one, two) {
    const [high, low] = [luminance(one), luminance(two)].sort((a, b) => b - a);
    // Rounded down, so a figure is never better than the truth.
    return (Math.floor(((high + 0.05) / (low + 0.05)) * 10) / 10).toFixed(1);
  }
  function make(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  const box = document.getElementById("swatches");
  const read = {};
  for (const theme of ["light", "dark"]) {
    const probe = box.appendChild(make("i", theme));
    const styles = getComputedStyle(probe);
    read[theme] = Object.fromEntries(
      GROUPS.flatMap(([, items]) => items.flatMap(([, token, , against]) => [token, against]))
        .filter(Boolean)
        .map((token) => [token, styles.getPropertyValue(`--${token}`).trim()]),
    );
    probe.remove();
  }

  for (const [name, items] of GROUPS) {
    box.append(make("h3", "small", name));
    const list = box.appendChild(make("ul", "card rows"));
    for (const [label, token, use, against, surface] of items) {
      const row = list.appendChild(make("li", "row swatch"));
      const words = row.appendChild(make("div"));
      words.append(make("b", "", label), make("code", "", `--${token}`), make("span", "quiet", use));
      for (const theme of ["light", "dark"]) {
        const hex = read[theme][token];
        const side = row.appendChild(make("div", "swatch-side"));
        const chip = side.appendChild(make("span", "chip"));
        chip.style.background = hex;
        const facts = side.appendChild(make("span"));
        facts.append(make("small", "", theme === "light" ? "Light" : "Dark"), make("code", "", hex));
        if (against) facts.append(make("small", "", `${contrast(hex, read[theme][against])}:1 on ${surface}`));
      }
    }
  }
})();
