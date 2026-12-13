import { prepareKodik } from "./kodik.js";
import {
  MODES,
  autoProfile,
  DEFAULTS,
  normalizeSettings,
  allowedFrame,
} from "./settings.js";
import { VideoRenderer } from "./renderer.js";
import { EnhancementUI } from "./ui.js";

const storageKey = "animeEnhanceSettings";
const api = globalThis.browser ?? globalThis.chrome;
const storage = api?.storage?.local;
const demo =
  location.hostname === "localhost" &&
  document.documentElement?.hasAttribute("data-ae-demo");
const allowed =
  demo ||
  allowedFrame({
    hostname: location.hostname,
    topFrame: window.top === window,
    ancestors: Array.from(location.ancestorOrigins || []),
    referrer: document.referrer,
  });

function messageFor(error) {
  const text = error?.message || String(error);
  if (
    error?.name === "SecurityError" ||
    /cross.origin|taint|origin.clean/i.test(text)
  )
    return location.hostname.endsWith("kodikplayer.com")
      ? "Нет доступа к кадрам Kodik. Обнови вкладку и запусти серию заново. Если ошибка повторится, выбери другую озвучку."
      : "Плеер не разрешает обработку кадров этого видео";
  if (/WEBGL/.test(text)) return "WebGL 2 недоступен. Выбери режим WebGPU";
  if (/WEBGPU|GPU_UNAVAILABLE|GPU_CONTEXT/.test(text))
    return "WebGPU недоступен. Выбери «Снизить нагрузку»";
  if (/VIDEO_NOT_READY/.test(text))
    return "Запусти видео — обработка подключится после загрузки кадра";
  if (/RESOLUTION_LIMIT/.test(text))
    return "Выбранное разрешение превышает предел видеокарты";
  if (/GPU_LOST/.test(text))
    return "Соединение с видеокартой потеряно. Выключи и включи обработку";
  if (/FP16_UNAVAILABLE/.test(text))
    return "Видеокарта не поддерживает FP16. Сними галочку в «Дополнительно»";
  return "Обработка недоступна. Исходное видео продолжает работать";
}

class VideoEnhancement {
  constructor(video, settings, save) {
    this.video = video;
    this.parent = video.parentElement;
    this.settings = settings;
    this.save = save;
    this.generation = 0;
    this.changedPosition = getComputedStyle(this.parent).position === "static";
    if (this.changedPosition) {
      this.oldPosition = this.parent.style.position;
      this.parent.style.position = "relative";
    }
    this.ui = new EnhancementUI(this.parent, settings, (update) =>
      this.save(update),
    );
    this.ui.onPeek = (active) => {
      if (this.canvas && this.renderer?.firstFrame) {
        this.canvas.style.visibility = active ? "hidden" : "visible";
        if (this.comparisonLabels)
          this.comparisonLabels.style.visibility = active
            ? "hidden"
            : "visible";
      }
    };
    this.layout = () => {
      // The native player has a floating pair of navigation buttons.
      // Keep them accessible even in a short player or a narrow column.
      const native = location.hostname === "animelib.org";
      const wide = native && this.video.offsetWidth >= 480;
      const right = wide ? 106 : 12;
      const inset = native
        ? wide
          ? 12
          : 62
        : window !== window.top && !document.fullscreenElement
          ? Math.min(68, Math.floor(this.video.offsetHeight * 0.18))
          : 12;
      this.ui.host.style.top = inset + "px";
      this.ui.host.style.right = right + "px";
      this.ui.layout(
        this.video.offsetHeight - inset + 12,
        this.video.offsetWidth - right + 12,
      );
      if (!this.canvas) return;
      const style = getComputedStyle(this.video);
      // Kodik gives the video z-index 1. Keep the adjacent canvas on
      // the same layer as the video, below the player controls.
      const z = style.zIndex === "auto" ? "0" : style.zIndex;
      this.comparisonLabels.style.zIndex = z;
      Object.assign(this.canvas.style, {
        zIndex: z,
        left: `${this.video.offsetLeft}px`,
        top: `${this.video.offsetTop}px`,
        width: `${this.video.offsetWidth}px`,
        height: `${this.video.offsetHeight}px`,
        objectFit: style.objectFit,
        objectPosition: style.objectPosition,
        borderRadius: style.borderRadius,
      });
      if (this.comparisonLabels)
        Object.assign(this.comparisonLabels.style, {
          left: `${this.video.offsetLeft}px`,
          top: `${this.video.offsetTop}px`,
          width: `${this.video.offsetWidth}px`,
          height: `${this.video.offsetHeight}px`,
        });
    };
    const layout = this.layout;
    this.layout = () => {
      layout();
      this.updateComparison();
    };
    this.restart = () => {
      this.layout();
      this.ui.resolution();
      if (this.settings.enabled) this.scheduleStart();
    };
    this.clear = () => {
      this.retry = false;
      this.forceGL = false;
      this.autoMode = null;
      this.stop();
      if (this.settings.enabled)
        this.ui.status("loading", "Загружается видео…");
    };
    for (const event of ["loadedmetadata", "loadeddata", "resize"])
      video.addEventListener(event, this.restart);
    video.addEventListener("emptied", this.clear);
    this.resize = new ResizeObserver(this.layout);
    this.resize.observe(video);
    this.resize.observe(this.parent);
    this.visibility = () => this.layout();
    document.addEventListener("fullscreenchange", this.visibility);
    this.apply(settings);
  }

  apply(settings) {
    if (
      settings.mode !== this.settings.mode ||
      settings.precision !== this.settings.precision ||
      !settings.enabled
    ) {
      this.autoMode = null;
      this.retry = false;
      this.forceGL = false;
    }
    const rebuild =
      !this.renderer ||
      this.renderer.settings.mode !==
        (settings.mode === "auto"
          ? this.autoMode ||
            autoProfile(
              this.video.videoWidth,
              this.video.videoHeight,
              !!navigator.gpu,
            )
          : settings.mode) ||
      settings.precision !== this.settings.precision;
    const profileChanged = this.settings.mode !== settings.mode;
    this.settings = settings;
    this.ui.update(settings);
    this.updateComparison();
    if (!settings.enabled) {
      this.stop();
      this.ui.status("off", "Обработка выключена");
      return;
    }
    if (rebuild) this.scheduleStart();
    else {
      this.renderer.update(this.actual());
      if (profileChanged && this.renderer.firstFrame) {
        this.ui.activeProfile(this.actual().mode);
        this.ui.status(
          "active",
          settings.mode === "auto"
            ? "Авто · " + MODES[this.actual().mode].title
            : "Обработка включена",
        );
      }
    }
  }

  actual() {
    return this.settings.mode !== "auto"
      ? this.settings
      : {
          ...this.settings,
          mode:
            this.autoMode ||
            autoProfile(
              this.video.videoWidth,
              this.video.videoHeight,
              !!navigator.gpu,
            ),
        };
  }

  scheduleStart(delay = 120) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.start(), delay);
  }

  async start() {
    if (!this.settings.enabled || !this.video.isConnected) return;
    if (
      this.renderer &&
      (this.renderer.width !== this.video.videoWidth ||
        this.renderer.height !== this.video.videoHeight)
    )
      this.autoMode = null;
    const actual = this.actual();
    if (actual.mode === "original") {
      this.stop();
      this.ui.status("original", "Авто · исходное видео 4K");
      return;
    }
    if (
      this.renderer?.active &&
      this.renderer.width === this.video.videoWidth &&
      this.renderer.height === this.video.videoHeight &&
      this.renderer.settings.mode === actual.mode &&
      this.renderer.settings.precision === this.settings.precision
    )
      return;
    this.stop();
    if (this.video.readyState < 2 || !this.video.videoWidth) {
      this.ui.status("loading", "Запусти видео — ожидаю первый кадр");
      return;
    }
    const generation = ++this.generation;
    this.canvas = document.createElement("canvas");
    this.canvas.setAttribute("aria-hidden", "true");
    this.canvas.dataset.animeEnhance = "";
    this.canvas.hidden = true;
    Object.assign(this.canvas.style, {
      position: "absolute",
      zIndex: "0",
      pointerEvents: "none",
      background: "#000",
      visibility: "hidden",
    });
    this.video.after(this.canvas);
    this.comparisonLabels = document.createElement("div");
    this.comparisonLabels.setAttribute("aria-hidden", "true");
    Object.assign(this.comparisonLabels.style, {
      position: "absolute",
      pointerEvents: "none",
      zIndex: "1",
      display: "none",
    });
    for (const text of ["До", "После"]) {
      const label = document.createElement("span");
      label.textContent = text;
      Object.assign(label.style, {
        position: "absolute",
        top: "12px",
        padding: "4px 8px",
        borderRadius: "5px",
        background: "#171620dd",
        color: "#eaf7f4",
        font: "11px system-ui",
      });
      this.comparisonLabels.append(label);
    }
    this.canvas.after(this.comparisonLabels);
    this.layout();
    this.ui.status("loading", "Подготовка шейдеров…");
    const current = () =>
      generation === this.generation && this.settings.enabled;
    this.renderer = new VideoRenderer(this.video, this.canvas, actual, {
      onFirstFrame: () => {
        if (!current()) return;
        this.canvas.hidden = false;
        this.canvas.style.visibility = "visible";
        this.updateComparison();
        this.ui.status(
          "active",
          this.settings.mode === "auto"
            ? "Авто · " + MODES[actual.mode].title
            : "Обработка включена",
        );
        this.overload = 0;
        this.ui.activeProfile(actual.mode);
      },
      onStats: (stats) => {
        if (!current()) return;
        this.ui.stats(stats);
        if (
          this.settings.mode !== "auto" ||
          stats.paused ||
          actual.mode === "light"
        )
          return;
        this.overload = stats.skipped > 1 ? this.overload + 1 : 0;
        if (this.overload >= 2) {
          this.autoMode = "light";
          this.scheduleStart();
        }
      },
      onError: (error) => {
        if (current()) this.showError(error);
      },
    });
    try {
      await this.renderer.initialize(this.forceGL);
    } catch (error) {
      if (current()) this.showError(error);
    }
  }

  showError(error) {
    // A lost adapter during a mode switch can be transient in Chrome.
    const msg = error?.message || "";
    if (
      !this.retry &&
      /external Instance reference|GPU_LOST|Invalid Texture/i.test(msg)
    ) {
      this.retry = true;
      this.stop();
      this.ui.status("loading", "Восстанавливаю обработку…");
      this.scheduleStart(450);
      return;
    }
    if (
      this.actual().mode === "light" &&
      !this.forceGL &&
      !/VIDEO_NOT_READY|RESOLUTION_LIMIT/.test(msg) &&
      error?.name !== "SecurityError"
    ) {
      this.forceGL = true;
      this.stop();
      this.scheduleStart();
      return;
    }

    if (
      this.settings.mode === "auto" &&
      this.actual().mode !== "light" &&
      error?.name !== "SecurityError" &&
      !/VIDEO_NOT_READY|RESOLUTION_LIMIT/.test(error?.message)
    ) {
      this.autoMode = "light";
      this.stop();
      this.scheduleStart();
      return;
    }
    this.stop();
    this.ui.status(
      "error",
      messageFor(error),
      `${error?.name || "Error"}: ${error?.message || String(error)}`,
    );
    console.info("[Anime Enhance]", error);
  }

  updateComparison() {
    if (!this.comparisonLabels) return;
    const box = this.comparisonLabels.style;
    if (
      this.video.videoWidth &&
      this.video.offsetWidth &&
      getComputedStyle(this.video).objectFit === "contain"
    ) {
      const factor = Math.min(
        this.video.offsetWidth / this.video.videoWidth,
        this.video.offsetHeight / this.video.videoHeight,
      );
      const w = factor * this.video.videoWidth,
        h = factor * this.video.videoHeight;
      Object.assign(box, {
        left: this.video.offsetLeft + (this.video.offsetWidth - w) / 2 + "px",
        top: this.video.offsetTop + (this.video.offsetHeight - h) / 2 + "px",
        width: w + "px",
        height: h + "px",
      });
    }
    this.comparisonLabels.style.display =
      this.settings.compare && this.renderer?.firstFrame ? "block" : "none";
    const [before, after] = this.comparisonLabels.children;
    before.style.left = "12px";
    before.style.top = after.style.top =
      this.settings.comparison === "side" ? "calc(25% + 10px)" : "12px";
    after.style.left = `calc(${this.settings.comparison === "side" ? 50 : this.settings.split}% + 12px)`;
    before.hidden =
      this.settings.comparison !== "side" && this.settings.split < 10;
    after.hidden =
      this.settings.comparison !== "side" && this.settings.split > 90;
  }

  stop() {
    clearTimeout(this.timer);
    this.generation++;
    this.renderer?.dispose();
    this.renderer = null;
    this.canvas?.remove();
    this.canvas = null;
    this.comparisonLabels?.remove();
    this.comparisonLabels = null;
  }

  destroy() {
    this.stop();
    for (const event of ["loadedmetadata", "loadeddata", "resize"])
      this.video.removeEventListener(event, this.restart);
    this.video.removeEventListener("emptied", this.clear);
    document.removeEventListener("fullscreenchange", this.visibility);
    this.resize.disconnect();
    this.ui.destroy();
    if (this.changedPosition && this.parent.style.position === "relative")
      this.parent.style.position = this.oldPosition;
  }
}

if (allowed) {
  if (!demo && location.hostname !== "animelib.org") prepareKodik(document);
  let settings = { ...DEFAULTS };
  let controller;
  let pending;
  let saveTimer;
  const apply = (value) => {
    settings = normalizeSettings(value);
    controller?.apply(settings);
  };
  const save = (patch) => {
    apply({ ...settings, ...patch });
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      storage?.set({ [storageKey]: settings }).catch(() => {});
    }, 150);
  };
  const selectVideo = () => {
    const videos = [...document.querySelectorAll("video")].filter((video) => {
      const rect = video.getBoundingClientRect();
      return (
        rect.width >= 160 &&
        rect.height >= 90 &&
        getComputedStyle(video).visibility !== "hidden" &&
        !video.closest(".creative-player, .vast-player, .preload-html")
      );
    });
    return (
      videos.find((video) => video.classList.contains("zk_ar")) ||
      videos.sort(
        (a, b) =>
          b.getBoundingClientRect().width * b.getBoundingClientRect().height -
          a.getBoundingClientRect().width * a.getBoundingClientRect().height,
      )[0]
    );
  };
  const scan = () => {
    pending = null;
    const onWatchPage = /\/anime\/[^/]+\/watch\/?$/.test(location.pathname);
    const video =
      demo || location.hostname !== "animelib.org" || onWatchPage
        ? selectVideo()
        : undefined;
    if (
      controller?.video === video &&
      video?.isConnected &&
      controller.parent === video.parentElement &&
      controller.ui.host.isConnected
    )
      return;
    controller?.destroy();
    controller = video ? new VideoEnhancement(video, settings, save) : null;
  };
  const scheduleScan = () => {
    if (pending) return;
    pending = setTimeout(scan, 250);
  };
  storage
    ?.get(storageKey)
    .then((result) => {
      apply(result[storageKey]);
      scheduleScan();
    })
    .catch(() => {});
  if (api?.storage?.onChanged) {
    api.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[storageKey])
        apply(changes[storageKey].newValue);
    });
  }
  if (api?.runtime?.onMessage) {
    api.runtime.onMessage.addListener((message, sender, respond) => {
      if (message?.type === "ANIME_ENHANCE_INFO" && controller) {
        respond({
          width: controller.video.videoWidth,
          height: controller.video.videoHeight,
        });
        return;
      }
      if (message?.type === "ANIME_ENHANCE_OPEN") {
        if (!controller) return false;
        controller?.ui.open();
        respond({
          found: Boolean(controller),
          state: controller?.ui.host.dataset.state,
        });
      }
    });
  }
  new MutationObserver(scheduleScan).observe(document, {
    childList: true,
    subtree: true,
  });
  window.addEventListener("resize", scheduleScan);
  window.addEventListener("pagehide", () => {
    clearTimeout(pending);
    pending = null;
    controller?.destroy();
    controller = null;
  });
  window.addEventListener("pageshow", scheduleScan);
  if (demo) {
    // The local diagnostic fixture uses the same public UI and renderer.
    document.addEventListener("anime-enhance-demo-settings", (event) =>
      save(event.detail),
    );
  }
  scheduleScan();
}
