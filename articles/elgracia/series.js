// Each experiment belongs to the visible language of a single article.
(() => {
  const language = document.documentElement.lang;
  const article = document.querySelector(`.article-language.lang-${language}`);
  // Keep the floating return button clear of controls on narrow screens.
  const rocket = document.querySelector("[data-return-to-top]");
  if (rocket && "IntersectionObserver" in window) {
    const visible = new Set();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      rocket.classList.toggle("eg-over-panel", visible.size > 0);
    });
    for (const panel of article.querySelectorAll(".eg-panel, .eg-puzzle")) observer.observe(panel);
  }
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

  bind("sample", (panel, control) => {
    const n = control.valueAsNumber;
    const percent = new Intl.NumberFormat(language, { maximumFractionDigits: 1 });
    const miss = (count, total) => percent.format(100 * (1 - count / total) ** n) + "%";
    metrics(panel, [numbers.format(n), miss(196, 246008), miss(58, 250885)]);
    panel.querySelectorAll(".eg-line").forEach((line, i) => {
      const rate = i ? 58 / 250885 : 196 / 246008;
      const chance = 100 * (1 - (1 - rate) ** n);
      line.querySelector("rect").setAttribute("width", chance);
      line.querySelector("b").textContent = percent.format(chance) + "%";
    });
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

  // The article carries an anonymised recording. No names, accounts or live API.
  const replay = article.querySelector(".eg-replay");
  if (replay) {
    const en = language === "en";
    const t = (ru, english) => en ? english : ru;
    const find = (selector) => replay.querySelector(selector);
    const verdict = find(".eg-verdict");
    const start = async () => {
      const response = await fetch("/assets/elgracia/arathi-20261228.json");
      if (!response.ok) throw new Error("Missing replay");
      // One row per second. Scores, then 15 players per team. Null repeats a position.
      const rows = await response.json();
      const frames = [];
      for (const row of rows) {
        const previous = frames.at(-1);
        frames.push(row.slice(2).map((value, i) => value ?? previous[i]));
      }
      const time = find('input[type="range"]');
      const join = find('input[type="checkbox"]:not(.eg-show-labels)');
      const player = find("select");
      const [back, play, forward] = replay.querySelectorAll(".eg-transport button");
      const readings = replay.querySelectorAll(".eg-readings b");
      const [blue, red] = replay.querySelectorAll(".eg-score b");
      const last = frames.length - 1;
      const clock = (s) => [Math.floor(s / 60), s % 60].map(v => String(v).padStart(2, "0")).join(":");
      // Coordinates are tenths of a yard. North is up and east is right.
      const point = ([x, y]) => [1320 - y / 10, 1380 - x / 10];
      const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 10;
      const labels = [...replay.querySelectorAll(".eg-battlemap span")];
      const bases = Array.from(replay.querySelectorAll(".eg-bases g"), (base) => {
        const { e: x, f: y } = base.transform.baseVal.getItem(0).matrix;
        return { x, y };
      });
      const units = frames[0].map((_, i) => {
        if (i) {
          const team = i < 15 ? t("Альянс", "Alliance") : t("Орда", "Horde");
          player.add(new Option(team + " " + String(i % 15 + 1).padStart(2, "0")));
        }
        const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
        shape.setAttribute("d", i < 15 ? "M-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0" : "M-10 0 0 -10 10 0 0 10Z");
        shape.setAttribute("fill", i < 15 ? "#73d5da" : "#ff7657");
        find(".eg-units").append(shape);
        return shape;
      });
      const yards = new Intl.NumberFormat(language, { maximumFractionDigits: 1 });
      let timer;
      function stop() {
        clearInterval(timer);
        timer = null;
        play.textContent = t("Пуск", "Play");
      }
      function draw(second) {
        const now = Math.max(0, Math.min(last, second));
        time.value = now;
        const id = player.selectedIndex;
        const current = frames[now][id];
        const stamp = clock(now);
        find(".eg-clock b").textContent = stamp;
        time.setAttribute("aria-valuetext", stamp);
        back.disabled = now === 0;
        forward.disabled = now === last;
        if (now === last) stop();
        blue.textContent = rows[now][0];
        red.textContent = rows[now][1];
        for (const [i, state] of frames[now].entries()) {
          units[i].setAttribute("transform", "translate(" + point(state) + ")");
          units[i].setAttribute("opacity", state[3] ? "1" : ".2");
        }
        const focus = find(".eg-focus");
        focus.setAttribute("visibility", "visible");
        const [px, py] = point(current);
        focus.setAttribute("transform", "translate(" + [px, py] + ")");
        // A label can move above its base to keep the tracked player in view.
        // Leave the Smithy room between the two northern and two southern bases.
        const [stables, smithy, farm, mill, mine] = bases.map(({ x, y }) =>
          Math.abs(px - x) < 133 && py - y > 26 && py - y < 138
        );
        const middle = smithy || mill;
        const above = [stables || middle, middle, farm, mill, mine || middle];
        labels.forEach((label, i) => {
          label.classList.toggle("eg-above", above[i]);
        });
        focus.classList.toggle("eg-fallen", !current[3]);
        let track = "", gaps = "", jump = 0;
        for (let s = Math.max(1, now - 29); s <= now; s++) {
          const a = frames[s - 1][id];
          const b = frames[s][id];
          const d = distance(a, b);
          if (!d) continue;
          const line = "M" + point(a) + "L" + point(b);
          if (a[3] && b[3] && d < 45) track += line;
          else {
            gaps += line;
            jump = Math.max(d, jump);
          }
        }
        find(".eg-track").setAttribute("d", track);
        find(".eg-jump").setAttribute("d", join.checked ? gaps : "");
        readings[0].textContent = current[3] + "%";
        readings[1].textContent = yards.format(now ? distance(frames[now - 1][id], current) : 0) + t(" ярд.", " yd");
        let text = current[3] ? t("Белая линия показывает путь за последние 30 секунд.", "The white trail covers the last 30 seconds.") :
          t("Здоровье на нуле. Позиция в записи остаётся.", "Health is zero. The recording still has a position.");
        if (jump) {
          text = t("Разрыв в следе за 30 с", "Gap in the 30 s trail") + " · " + yards.format(jump) +
            (join.checked ? t(" ярд. Пунктир соединяет точки, между которыми путь неизвестен.", " yd. The dashed line joins samples with no known route.") :
              t(" ярд. Неизвестный отрезок убран.", " yd. The unknown segment has been omitted."));
        }
        if (verdict.textContent !== text) verdict.textContent = text;
      }
      replay.querySelectorAll(":disabled").forEach(el => { el.disabled = false; });
      back.onclick = () => { stop(); draw(time.valueAsNumber - 1); };
      forward.onclick = () => { stop(); draw(time.valueAsNumber + 1); };
      play.onclick = () => {
        if (timer) return stop();
        if (time.valueAsNumber === last) draw(0);
        play.textContent = t("Пауза", "Pause");
        timer = setInterval(() => draw(time.valueAsNumber + 1), 1000);
      };
      time.oninput = () => { stop(); draw(time.valueAsNumber); };
      join.onchange = player.onchange = () => draw(time.valueAsNumber);
      replay.querySelectorAll(".eg-scenes button").forEach((button, i) => {
        button.onclick = () => { stop(); player.selectedIndex = 0; draw([134, 144, 150, 181][i]); };
      });
      document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
      new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); }).observe(replay);
      draw(time.valueAsNumber);
    };
    new IntersectionObserver(([entry], observer) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      start().catch(() => { verdict.textContent = t("Не удалось открыть запись. Обновите страницу.", "Couldn’t open the recording. Reload the page."); });
    }, { rootMargin: "600px" }).observe(replay);
  }

  // Only C moves. Its barycentric weight controls both height and texture shift.
  bind("willow", panel => {
    const [lift, shift] = panel.querySelectorAll("input");
    const h = lift.valueAsNumber, s = shift.valueAsNumber / 100;
    const en = language === "en";
    const cm = en ? " cm" : " см", px = en ? " px" : " пикс.";
    panel.hidden = false;
    panel.querySelectorAll("label b").forEach((value, i) => {
      const control = i ? shift : lift;
      value.textContent = control.value + (i ? px : cm);
      control.setAttribute("aria-valuetext", value.textContent);
    });
    const keep = en ? "Keep" : "Оставить", drop = en ? "Drop" : "Убрать";
    metrics(panel, [h / 2 + cm, shift.valueAsNumber / 2 + px, h || s ? keep : drop]);

    panel.querySelectorAll("svg").forEach((svg, i) => {
      const path = (name, d) => svg.querySelector("." + name).setAttribute("d", d);
      const project = (x, y, w) => [160 + 126 * (x - y), 207 - 56 * (x + y) - 1.32 * h * w];
      // Inverse texture mapping: u = x - s*w, v = y. Split along AC or DB.
      const point = (u, v) => {
        const w = i ? Math.max(0, (u + v - 1) / (1 - s)) : Math.min(v, u / (1 - s));
        return project(u + s * w, v, w);
      };
      const a = project(0, 0, 0), b = project(1, 0, 0);
      const c = project(1, 1, 1), d = project(0, 1, 0);
      path("eg-surface", "M" + [a, b, c, d].join(" ") + "Z");
      path("eg-shade", "M" + [i ? d : a, b, c].join(" ") + "Z");
      path("eg-cut", "M" + (i ? [b, d] : [a, c]).join(" "));
      svg.querySelectorAll("text")[2].setAttribute("y", c[1] - 10);
      svg.querySelector("circle").setAttribute("cy", i ? b[1] : (a[1] + c[1]) / 2);

      // A straight line on the texture can bend where it crosses the cut.
      const line = (u, v, x, y) => {
        const side = (p, q) => i ? p + q - 1 : p - (1 - s) * q;
        const start = side(u, v), end = side(x, y);
        const t = start === end ? 0 : start / (start - end);
        const mid = t > 0 && t < 1 ? point(u + (x - u) * t, v + (y - v) * t) + " " : "";
        return "M" + point(u, v) + "L" + mid + point(x, y);
      };
      let grid = "", veins = line(.5, .03, .5, .93);
      for (let k = 1; k < 5; k++) {
        const v = k / 5;
        grid += line(0, v, 1 - s * v, v);
        grid += line(v, 0, v, s ? Math.min(1, (1 - v) / s) : 1);
        for (const side of [-1, 1]) veins += line(.5, v, .5 + side * .12 * Math.sin(Math.PI * (v + .07)), v + .07);
      }
      const edge = [];
      for (let j = 0; j <= 48; j++) {
        const t = j * Math.PI / 24;
        edge.push(point(.5 + .18 * Math.sin(t) * Math.abs(Math.sin(t)), .51 - .44 * Math.cos(t)));
      }
      path("eg-grid", grid);
      path("eg-leaf", "M" + edge.join(" ") + "Z");
      path("eg-veins", veins);
    });
  });

  // Byte counts from the December audit. Select order: known source, missing, current.
  bind("repair", (panel) => {
    const ru = language === "ru";
    const format = new Intl.NumberFormat(language, { maximumFractionDigits: 1 });
    const quantity = (bytes) => {
      if (!bytes) return ru ? "0 Б" : "0 B";
      const i = bytes >= 1e9 ? 2 : bytes >= 1e6 ? 1 : 0;
      const units = ru ? ["кБ", "МБ", "ГБ"] : ["kB", "MB", "GB"];
      return format.format(bytes / 1000 ** (i + 1)) + " " + units[i];
    };
    const slider = panel.querySelector("input");
    const rate = slider.valueAsNumber;
    const speed = rate + (ru ? " Мбит/с" : " Mbps");
    slider.disabled = false;
    slider.setAttribute("aria-valuetext", speed);
    panel.querySelector(".eg-rate b").textContent = speed;
    const duration = (bytes) => {
      const t = (bytes * 8) / (rate * 1e6);
      if (t > 0 && t < 1) return ru ? "< 1 с" : "< 1 s";
      const seconds = Math.round(t);
      const min = Math.floor(seconds / 60);
      return (min ? min + (ru ? " мин " : " min ") : "") + (seconds % 60) + (ru ? " с" : " s");
    };
    let total = 0;
    let needed = 0;
    panel.querySelectorAll(".eg-archive").forEach((row) => {
      const select = row.querySelector("select");
      select.disabled = false;
      const full = Number(row.dataset.full);
      const bytes = [Number(row.dataset.delta), full, 0][select.selectedIndex];
      row.querySelector("rect").setAttribute("width", (100 * bytes) / full);
      row.querySelector("span").textContent = quantity(bytes);
      total += full;
      needed += bytes;
    });
    const pct = 100 * (1 - needed / total);
    const saved = needed && pct > 99.9 ? "> " + format.format(99.9) : format.format(pct);
    const values = [quantity(needed), duration(needed), quantity(total), duration(total)];
    panel.querySelectorAll(".eg-repair-total b").forEach((item, i) => {
      item.textContent = values[i];
    });
    panel.querySelector(".eg-repair-total strong").textContent =
      (ru ? "Экономия " : "You save ") + quantity(total - needed) + " (" + saved + "%)";
  });
})();
