import { MODES, DEFAULTS } from "./settings.js";
import { skin, scene } from "./skin.js";
const paths = {
  auto: "M12 2a10 10 0 1 1-9 6m5 8 4-10 4 10m-7-3h6M4 1v6M1 4h6",
  logo: "M12 2 3 12l9 10 9-10zM7 12l5-5 5 5-5 5z",
  art: "M4 20 16 3l5 4L7 21l-4 1zM14 6l5 4M3 4v5m-2-2.5h5m12 10v5m-2-2.5h5",
  light: "M4 19Q1 8 20 3q2 18-14 16m-3 3L15 10",
  fast: "M14 2 4 14h7l-1 8 10-12h-7z",
  anime: "m2 8 10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5",
  hq: "m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5zM19 2v5m-2.5-2.5h5",
  clean: "M3 12h2m3-4v8m4-12v16m4-11v6m4-5v4",
  soft: "M2 9q5-7 10 0t10 0M2 15q5-7 10 0t10 0",
  close: "M6 6l12 12M6 18 18 6",
  compare: "M12 3v18M9 5H4v14h5m6-14h5v14h-5",
  eye: "M2 12q10-15 20 0-10 15-20 0M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  arrow: "m6 9 6 6 6-6",
  open: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
};
const icon = (key, s = 18) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
export class EnhancementUI {
  constructor(parent, settings, onChange, popup = false) {
    this.history = [];
    this.popup = popup;
    this.host = document.createElement("anime-enhance-ui");
    this.host.toggleAttribute("data-popup", popup);
    this.root = this.host.attachShadow({ mode: "open" });
    this.root.innerHTML = `<style>${skin}
  .modes{grid-template-columns:repeat(6,minmax(0,1fr))}.modes button{grid-column:span 2}.modes [data-mode=art],.modes [data-mode=auto]{grid-column:span 3;flex-direction:row;padding:8px;gap:8px}.tag{font-size:10px;color:#c5bbdc;font-weight:400}.peek{touch-action:none;user-select:none}.peek[aria-pressed=true]{color:#cebcff;background:#413459}
  </style>
  <button class="pill" aria-expanded="false" aria-label="Настройки Anime Enhance" title="Anime Enhance">${icon("logo")}<span class="badge">AE</span></button>
  <section class="panel" hidden aria-label="Anime Enhance">
  <header class="hero">${scene}<div class="head"><div class="brand">Anime <span>Enhance</span></div><div class="message" role="status">Выключено</div></div><button class="switch" role="switch" aria-label="Улучшение видео"></button><button class="close" aria-label="Закрыть">${icon("close", 16)}</button></header>
  <div class="body">
  <div class="diag" hidden><span></span><details><summary>Подробности</summary><pre></pre></details></div>
  <div class="row"><span class="kicker">Режим</span><span class="res"></span></div>
  <div class="modes" role="group" aria-label="Режим">${Object.entries(MODES)
    .map(
      ([id, m]) =>
        `<button data-mode="${id}" title="${m.hint}">${icon(id)}${m.title}${id === "art" ? '<span class="tag">C4F16</span>' : ""}</button>`,
    )
    .join("")}</div>
  <select id="mode" hidden aria-label="Режим">${Object.entries(MODES)
    .map(([k, m]) => `<option value="${k}">${m.title}</option>`)
    .join("")}</select>
  <div class="hint"></div>
  <label class="row strength" for="strength">Сила эффекта <span class="value" id="strengthValue"></span></label>
  <input class="track" id="strength" type="range" min="0" max="100" step="1">
  <div class="tools"><label class="aux"><input id="compare" type="checkbox">${icon("compare", 16)}До и после</label>
  <button class="aux peek" title="Удерживай, чтобы увидеть исходный кадр" hidden>${icon("eye", 16)}Оригинал</button></div>
  <label class="comparison-controls row" hidden>Сравнение<select id="comparison"><option value="wipe">Граница</option><option value="side">Два кадра</option></select></label>
  <div class="split" hidden><div class="row"><span>Оригинал</span><span>Обработка</span></div><input class="track" id="split" type="range" min="0" max="100" aria-label="Положение границы"></div>
  <details class="advanced"><summary><span class="summary-label">Дополнительно</span><span class="brief"></span>${icon("arrow", 15)}</summary>
  <div class="inside"><div class="row"><label title="Вычисления с пониженной точностью на совместимых GPU"><input type="checkbox" id="fp16">Ускорение FP16</label><button class="reset">Сбросить</button></div>
  <div class="stats"></div><div class="chart" hidden><div class="row">Время кадра, мс<span class="chart-scale"></span></div><svg viewBox="0 0 268 42"><path/></svg></div></div></details>
  <button class="open" hidden>${icon("open", 16)}Настроить в плеере</button><div class="note" role="status"></div>
  </div></section>`;
    const $ = (this.$ = (s) => this.root.querySelector(s));
    $(".pill").onclick = () => this.open();
    $(".close").onclick = () => this.open(false);
    $(".switch").onclick = () => onChange({ enabled: !this.settings.enabled });
    for (const button of this.root.querySelectorAll("[data-mode]"))
      button.onclick = () => onChange({ mode: button.dataset.mode });
    $("#mode").onchange = (e) => onChange({ mode: e.target.value });
    $("#strength").oninput = (e) => onChange({ strength: +e.target.value });
    $("#split").oninput = (e) => onChange({ split: +e.target.value });
    $("#compare").onchange = (e) => onChange({ compare: e.target.checked });
    $("#comparison").onchange = (e) => onChange({ comparison: e.target.value });
    $("#fp16").onchange = (e) =>
      onChange({ precision: e.target.checked ? "f16" : "f32" });
    $(".reset").onclick = () =>
      onChange({ ...DEFAULTS, enabled: this.settings.enabled });
    $(".open").hidden = !popup;
    const peek = $(".peek");
    this.preview = (active) => {
      peek.setAttribute("aria-pressed", String(active));
      this.onPeek?.(active);
    };
    peek.onpointerdown = (e) => {
      peek.setPointerCapture(e.pointerId);
      this.preview(true);
    };
    peek.onkeydown = (e) => {
      if ([" ", "Enter"].includes(e.key)) this.preview(true);
    };
    peek.onlostpointercapture =
      peek.onpointerup =
      peek.onpointercancel =
      peek.onblur =
      peek.onkeyup =
        () => this.preview(false);
    for (const type of [
      "click",
      "dblclick",
      "mousedown",
      "mouseup",
      "pointerdown",
      "pointerup",
      "touchstart",
      "touchend",
      "keydown",
      "keyup",
      "wheel",
    ]) {
      this.root.addEventListener(type, (e) => {
        e.stopPropagation();
        if (type === "keydown" && e.key === "Escape" && !popup) {
          this.open(false);
          $(".pill").focus();
        }
      });
    }
    this.outside = (e) => {
      if (
        !popup &&
        !$(".panel").hidden &&
        !e.composedPath().includes(this.host)
      )
        this.open(false);
    };
    this.wake = () => {
      clearTimeout(this.idle);
      this.host.removeAttribute("data-idle");
      if (
        !popup &&
        $(".panel").hidden &&
        parent.querySelector("video")?.paused === false
      )
        this.idle = setTimeout(
          () => this.host.setAttribute("data-idle", ""),
          2200,
        );
    };
    if (!popup) {
      parent.addEventListener("pointermove", this.wake);
      parent.addEventListener("play", this.wake, true);
      parent.addEventListener("pause", this.wake, true);
      document.addEventListener("pointerdown", this.outside, true);
    }
    this.parent = parent;
    parent.append(this.host);
    this.update(settings);
    this.open(popup);
  }
  open(value = true) {
    this.$(".panel").hidden = !value;
    this.$(".pill").setAttribute("aria-expanded", String(value));
    if (value) this.drawChart();
    else this.preview(false);
    this.wake();
  }
  layout(height, width) {
    this.host.toggleAttribute("data-compact", height < 535);
    this.host.style.setProperty("--bound", Math.max(145, width - 24) + "px");
    this.$(".panel").style.maxHeight = Math.max(70, height - 26) + "px";
  }
  update(s) {
    const $ = this.$;
    this.settings = s;
    $(".switch").setAttribute("aria-checked", String(s.enabled));
    for (const b of this.root.querySelectorAll("[data-mode]"))
      b.setAttribute("aria-pressed", String(b.dataset.mode === s.mode));
    $("#mode").value = s.mode;
    $(".hint").textContent = MODES[s.mode].hint;
    for (const id of ["strength", "split"]) {
      $("#" + id).value = s[id];
      $("#" + id).style.setProperty("--fill", s[id] + "%");
    }
    $("#strengthValue").textContent = s.strength + "%";
    $("#compare").checked = s.compare;
    $(".comparison-controls").hidden = !s.compare;
    $("#comparison").value = s.comparison;
    $(".split").hidden = !s.compare || s.comparison === "side";
    $("#fp16").checked = s.precision === "f16";
    $("#fp16").disabled = s.mode === "light";
    $("#fp16").parentElement.style.opacity = s.mode === "light" ? ".45" : "1";
    this.resolution();
  }
  resolution() {
    const v = this.parent.querySelector("video"),
      scale = MODES[this.settings.mode].scale;
    this.$(".res").textContent = v?.videoHeight
      ? v.videoHeight + "p → " + v.videoHeight * scale + "p"
      : scale === 2
        ? "Увеличение 2×"
        : "Исходный размер";
  }
  status(state, message, detail = "") {
    const $ = this.$;
    this.host.dataset.state = state;
    $(".message").textContent =
      state === "error" ? "Обработка недоступна" : message;
    $(".pill").dataset.active = String(state === "active");
    $(".badge").textContent =
      state === "active"
        ? MODES[this.settings.mode].scale + "×"
        : state === "loading"
          ? "…"
          : state === "error"
            ? "!"
            : "AE";
    $(".diag").hidden = state !== "error";
    $(".diag span").textContent = state === "error" ? message : "";
    $(".diag pre").textContent = detail;
    $(".peek").hidden = this.popup || state !== "active";
    if (state !== "active") {
      $(".stats").textContent = $(".brief").textContent = "";
      this.history = [];
      $(".chart").hidden = true;
    }
    this.resolution();
  }
  stats({
    fps,
    ms,
    skipped,
    input,
    output,
    precision = "f32",
    paused = false,
  }) {
    const rate = paused ? "Пауза" : fps + " кадр/с";
    this.$(".brief").textContent = rate + " · " + ms + " мс";
    this.$(".stats").textContent =
      input.join("×") +
      " → " +
      output.join("×") +
      " · " +
      { gpu: "WebGPU", gl: "WebGL 2", f16: "FP16", f32: "FP32" }[precision] +
      (skipped > 1 ? " · пропущено " + skipped : "");
    if (!paused) {
      this.history.push(ms);
      if (this.history.length > 60) this.history.shift();
    }
    if (!this.$(".panel").hidden) this.drawChart();
  }
  drawChart() {
    this.$(".chart").hidden = !this.history.length;
    if (!this.history.length) return;
    const max = Math.max(50, ...this.history) * 1.1;
    const points = this.history
      .map(
        (ms, i) =>
          `${i ? "L" : "M"}${((i * 268) / 59).toFixed(1)},${(40 - Math.min(ms / max, 1) * 38).toFixed(1)}`,
      )
      .join(" ");
    this.$(".chart path").setAttribute("d", points);
    this.$(".chart-scale").textContent =
      `0–${Math.ceil(max)} · ${this.history.length}/60`;
  }
  destroy() {
    clearTimeout(this.idle);
    this.parent.removeEventListener("pointermove", this.wake);
    for (const event of ["play", "pause"])
      this.parent.removeEventListener(event, this.wake, true);
    this.host.ownerDocument.removeEventListener(
      "pointerdown",
      this.outside,
      true,
    );
    this.host.remove();
  }
}
