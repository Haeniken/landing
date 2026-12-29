// Each experiment belongs to the visible language of a single article.
(() => {
  const language = document.documentElement.lang;
  const article = document.querySelector(`.article-language.lang-${language}`);
  const numbers = new Intl.NumberFormat(language);
  const metrics = (panel, values) => {
    panel.querySelectorAll(".eg-metrics b").forEach((value, i) => {
      value.textContent = values[i];
    });
  };
  function bind(name, update) {
    const panel = article.querySelector(`.eg-${name}`);
    if (!panel) return;
    const control = panel.querySelector("input, select");
    const render = () => update(panel, control);
    panel.addEventListener("input", render);
    render();
  }

  bind("bags", (panel, control) => {
    const count = control.valueAsNumber;
    panel.querySelectorAll(".eg-icons svg").forEach((bag, i) => {
      bag.classList.toggle("is-equipped", i < count);
    });
    metrics(panel, [1719 + 17 * count, 23973 + 170 * count, 680 - 170 * count].map(numbers.format));
  });

  bind("cast", (panel, control) => {
    metrics(panel, [`${100 - control.valueAsNumber}%`, `${control.value}%`, "100%"]);
  });

  // Re-scoring fixed positions. Each row gives two groups of returns and
  // two counts of matching captures, in the same order as the select.
  bind("orders", (panel, control) => {
    const result = [[303, 91, 89, 23], [185, 44, 89, 23], [60, 61, 87, 23]][control.selectedIndex];
    panel.querySelectorAll(".eg-line").forEach((bar, i) => {
      bar.querySelector("b").textContent = result[i];
      bar.querySelector("rect").setAttribute("width", (100 * result[i]) / 303);
    });
    panel.querySelector(".eg-match b").textContent = `${result[2]} / 92 · ${result[3]} / 23`;
  });

  bind("history", (panel, control) => {
    // Public ElgraciaCore snapshot, 2026-12-29. Daily commits by author date,
    // with a subset touching PlayerBots. November 1 through December 29.
    const all = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 35, 0, 0, 0, 3, 0, 0, 0, 15, 0, 0, 6, 10, 4, 6, 23, 0, 0, 0, 0, 0, 4, 0, 26, 0, 0, 43, 2, 19, 33, 47, 17, 4, 2, 8, 10, 7, 4];
    const bots = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 1, 0, 0, 3, 2, 0, 0, 0, 0, 0, 1, 0, 3, 0, 0, 31, 1, 7, 9, 28, 9, 1, 2, 8, 7, 5, 1];
    const day = control.valueAsNumber;
    const date = new Date(Date.UTC(2026, 10, 1 + day)).toLocaleDateString(language === "en" ? "en-GB" : "ru-RU", {
      day: "numeric", month: "short", timeZone: "UTC",
    });
    control.setAttribute("aria-valuetext", date);
    panel.querySelector(".eg-chart path").setAttribute("transform", `translate(${day * 10 + 5} 0)`);
    metrics(panel, [date, all[day], bots[day]]);
  });

  bind("meadow", (panel, control) => {
    const map = panel.querySelector(".eg-map");
    map.style.setProperty("--split", `${control.value}%`);
    map.classList.toggle("show-grid", panel.querySelector('input[type="checkbox"]').checked);
  });
})();
