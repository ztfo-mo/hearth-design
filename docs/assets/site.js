// What every page shares: the theme switch and the small live parts.
(() => {
  const root = document.documentElement;
  const all = (selector, from = document) => [...from.querySelectorAll(selector)];

  // One of a group is on. `pick` is a button; the rest of its group turn off.
  function press(pick, group) {
    for (const button of group) button.setAttribute("aria-pressed", String(button === pick));
  }

  // A finger's press. Safari on iPhone skips :active unless the page listens for
  // touches, and a quick tap can be over before it is drawn. So a tap marks what
  // it hit, and keeps the mark long enough to see. A scroll drops it at once.
  const HELD = 140;
  let lift = () => {};
  document.addEventListener("touchstart", () => {}, { passive: true });
  document.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "mouse" || !event.isPrimary) return;
    lift();
    const part = event.target.closest("button, summary, a.card");
    if (!part) return;
    const since = performance.now();
    part.classList.add("is-down");
    lift = () => part.classList.remove("is-down");
    const mine = lift;
    const up = (end) => {
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      if (end.type === "pointercancel") mine();
      else setTimeout(() => { if (lift === mine) mine(); }, Math.max(0, HELD - (performance.now() - since)));
    };
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
  });

  // Light and dark
  const themes = all("[data-theme-set]");
  const current = () => (root.dataset.theme === "dark" ? "dark" : "light");
  press(themes.find((button) => button.dataset.themeSet === current()), themes);
  for (const button of themes) {
    button.addEventListener("click", () => {
      const theme = button.dataset.themeSet;
      if (theme === "dark") root.dataset.theme = "dark";
      else delete root.dataset.theme;
      // The card color of each theme, as in tokens.css.
      document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#26282b" : "#fcf9f3";
      press(button, themes);
      try {
        localStorage.setItem("bench-theme", theme);
      } catch {
        // Not kept for the next page. Nothing else depends on it.
      }
    });
  }

  // Segmented controls and tab bars. What they change listens for "pick".
  for (const group of all("[data-pick]")) {
    const buttons = all("button", group);
    for (const button of buttons) {
      button.addEventListener("click", () => {
        press(button, buttons);
        group.dispatchEvent(new CustomEvent("pick", { bubbles: true, detail: button.value }));
      });
    }
  }
  for (const group of all("[data-shows]")) {
    const target = document.getElementById(group.dataset.shows);
    group.addEventListener("pick", (event) => {
      for (const part of all("[data-view]", target)) part.hidden = part.dataset.view !== event.detail;
    });
  }

  // Pickers. The tapped choice is hidden on close, so the row takes the focus.
  for (const picker of all(".picker")) {
    const row = picker.querySelector("summary");
    picker.addEventListener("pick", () => {
      row.querySelector("b").textContent = picker.querySelector('[aria-pressed="true"]').textContent;
      picker.open = false;
      row.focus();
    });
  }

  // Folds. In a group marked data-one-open, opening one closes the others.
  const unfold = (button, open) => {
    button.setAttribute("aria-expanded", String(open));
    document.getElementById(button.getAttribute("aria-controls")).hidden = !open;
  };
  for (const button of all(".fold [aria-expanded]")) {
    button.addEventListener("click", () => {
      const open = button.getAttribute("aria-expanded") !== "true";
      const group = button.closest("[data-one-open]");
      if (group) for (const one of all(".fold [aria-expanded]", group)) unfold(one, false);
      unfold(button, open);
    });
  }

  // A step on a task: one tap says it is done, the next takes it back.
  for (const button of all(".step-tap")) {
    button.addEventListener("click", () => {
      const marked = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(marked));
      button.nextElementSibling.hidden = !marked;
    });
  }

  // How much is left: the key opens three choices in its place, and one closes them.
  for (const state of all(".state:has(.state-choices)")) {
    const [now, choices] = [state.querySelector(".key"), state.querySelector(".state-choices")];
    const buttons = all("button", choices);
    now.addEventListener("click", () => {
      now.hidden = true;
      choices.hidden = false;
      buttons.find((button) => button.value === state.dataset.state).focus({ preventScroll: true });
    });
    for (const button of buttons) {
      button.addEventListener("click", () => {
        press(button, buttons);
        for (const one of buttons) one.classList.toggle("key--outline", one !== button);
        state.dataset.state = button.value;
        now.textContent = button.value;
        now.setAttribute("aria-label", `${state.dataset.name}: ${button.value}. Change it`);
        choices.hidden = true;
        now.hidden = false;
        now.focus({ preventScroll: true });
      });
    }
  }

  // Things read from a photo. Fix opens the fields in place of the two keys.
  // Right, Save and Remove only show what the app would say, and Undo goes back.
  for (const item of all(".review:has(form)")) {
    const [ask, form, said] = ["ask", "form", "said"].map((part) => item.querySelector(`[data-part="${part}"]`));
    const show = (part) => {
      for (const one of [ask, form, said]) one.hidden = one !== part;
      part.querySelector("input, button").focus({ preventScroll: true });
    };
    form.addEventListener("submit", (event) => event.preventDefault());
    for (const button of all("[data-review]", item)) {
      button.addEventListener("click", () => {
        const what = button.dataset.review;
        if (what === "fix") return show(form);
        if (what === "undo") return show(ask);
        said.querySelector("span").textContent = what;
        show(said);
      });
    }
  }

  // Dialogs. The browser holds the focus inside and gives it back on close.
  for (const button of all("[data-open]")) {
    button.addEventListener("click", () => document.getElementById(button.dataset.open).showModal());
  }
  for (const button of all("[data-close]")) {
    button.addEventListener("click", () => {
      const dialog = button.closest("dialog");
      dialog.close();
      const said = document.getElementById(`${dialog.id}-said`);
      if (said) said.textContent = button.dataset.close;
    });
  }

  // Copy a name
  const said = document.getElementById("said");
  for (const button of all("[data-copy]")) {
    const words = button.textContent;
    button.addEventListener("click", async () => {
      let result = "Copied";
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
      } catch {
        result = "Could not copy";
      }
      button.textContent = result;
      said.textContent = `${result}: ${button.dataset.copy}`;
      setTimeout(() => {
        button.textContent = words;
      }, 1500);
    });
  }

  // Rows that light a pin on a picture. The list is the control.
  for (const demo of all("[data-pins]")) {
    const rows = all("button.row", demo);
    for (const row of rows) {
      row.addEventListener("click", () => {
        press(row, rows);
        for (const pin of all(".pin", demo)) pin.classList.toggle("is-on", pin.textContent === row.value);
      });
    }
  }

  // Durations and curves
  for (const button of all("[data-play]")) {
    const target = document.getElementById(button.dataset.play);
    button.addEventListener("click", () => target.classList.toggle("is-there"));
  }

  // Something that plays once: every tap starts it again from the beginning.
  for (const button of all("[data-replay]")) {
    const target = document.getElementById(button.dataset.replay);
    button.addEventListener("click", () => {
      target.classList.remove("is-playing");
      void target.offsetWidth;
      target.classList.add("is-playing");
    });
  }

  // Reduce Motion, tried on this page only
  const still = document.getElementById("still");
  still?.addEventListener("change", () => root.classList.toggle("still", still.checked));

  // On a narrow screen the nav is a row: bring the current page into view.
  const nav = document.querySelector(".side");
  const here = nav?.querySelector("[aria-current]");
  if (here && nav.scrollWidth > nav.clientWidth) {
    nav.scrollLeft = here.getBoundingClientRect().left - nav.getBoundingClientRect().left - 20;
  }
})();
