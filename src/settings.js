export const MODES = Object.freeze({
  auto: {
    title: "Авто",
    scale: 2,
    hint: "Начинает с «Баланса» и снижает нагрузку, если GPU не успевает.",
  },
  art: {
    title: "ArtCNN",
    scale: 2,
    hint: "ArtCNN C4F16 · Восстанавливает тонкие линии по яркости, сохраняя цвет исходника.",
  },
  light: {
    title: "Лёгкий",
    scale: 2,
    hint: "Чёткие края без нейросети. Минимальная нагрузка на GPU.",
  },
  fast: {
    title: "Быстрый",
    scale: 2,
    hint: "Anime4K M · Один проход модели для чистого видео.",
  },
  anime: {
    title: "Баланс",
    scale: 2,
    hint: "Anime4K M · Восстановление контуров и увеличение вдвое.",
  },
  hq: {
    title: "Детали",
    scale: 2,
    hint: "Anime4K VL · Для тонких линий. Высокая нагрузка на GPU.",
  },
  clean: {
    title: "Без шума",
    scale: 2,
    hint: "Denoise VL · Сглаживает шум сжатия. Может смягчить текстуры.",
  },
  soft: {
    title: "Мягкий",
    scale: 1,
    hint: "Anime4K Soft · Смягчает контуры без увеличения разрешения.",
  },
});

export const DEFAULTS = Object.freeze({
  enabled: false,
  mode: "anime",
  strength: 100,
  compare: false,
  comparison: "wipe",
  split: 50,
  precision: "f32",
});

export function normalizeSettings(value = {}) {
  if (!value || typeof value !== "object") value = {};
  const number = (v, fallback) =>
    Number.isFinite(Number(v))
      ? Math.min(100, Math.max(0, Number(v)))
      : fallback;
  return {
    enabled:
      typeof value.enabled === "boolean" ? value.enabled : DEFAULTS.enabled,
    mode:
      value.mode === "sharp"
        ? "soft"
        : Object.hasOwn(MODES, value.mode)
          ? value.mode
          : DEFAULTS.mode,
    strength: number(value.strength, DEFAULTS.strength),
    compare:
      typeof value.compare === "boolean" ? value.compare : DEFAULTS.compare,
    comparison: value.comparison === "side" ? "side" : "wipe",
    split: number(value.split, DEFAULTS.split),
    precision: value.precision === "f16" ? "f16" : "f32",
  };
}

export function allowedFrame({
  hostname,
  topFrame,
  ancestors = [],
  referrer = "",
}) {
  if (hostname === "animelib.org") return true;
  if (hostname !== "kodikplayer.com" && !hostname.endsWith(".kodikplayer.com"))
    return false;
  if (topFrame) return false;
  return [...ancestors, referrer].some((origin) => {
    try {
      return new URL(origin).hostname === "animelib.org";
    } catch {
      return false;
    }
  });
}

export function outputSize(width, height, mode, limit) {
  const scale = MODES[mode]?.scale ?? 1;
  const size = [width * scale, height * scale];
  if (!width || !height) throw new Error("VIDEO_NOT_READY");
  if (Math.max(...size) > limit) throw new Error("RESOLUTION_LIMIT");
  // Deliberately never reduce the user's selected output resolution.
  return size;
}
