export const MODES = Object.freeze({
  auto: {
    title: "Подобрать автоматически",
    hint: "Снизит нагрузку, если кадры пропускаются",
    scale: 2,
    engine: "Автоматический выбор",
  },
  fast: {
    title: "Сохранить рисунок",
    hint: "Для чёткого видео без шума",
    scale: 2,
    engine: "Anime4K CNNx2M",
    cost: "средняя",
  },
  anime: {
    title: "Сделать линии чётче",
    hint: "Подчеркнёт размытые контуры",
    scale: 2,
    engine: "Anime4K CNNM + CNNx2M",
    cost: "средняя",
  },
  cu: {
    title: "Уменьшить шум",
    hint: "Сгладит зерно и выделит края",
    scale: 2,
    engine: "CuNNy-fast-DS",
    cost: "средняя",
  },
  light: {
    title: "Снизить нагрузку",
    hint: "Если видео идёт рывками",
    scale: 2,
    engine: "Кубический фильтр",
    cost: "низкая",
  },
  art: {
    title: "Уточнить тонкие линии",
    hint: "Для мелких деталей в 480p и 720p",
    scale: 2,
    engine: "ArtCNN C4F16",
    cost: "высокая",
    extra: true,
  },
  clean: {
    title: "Смягчить следы сжатия",
    hint: "Если видны квадратики",
    scale: 2,
    engine: "Anime4K DenoiseCNNx2VL",
    cost: "высокая",
    extra: true,
  },
  hq: {
    title: "Усилить мелкие детали",
    hint: "Для мощных видеокарт",
    scale: 2,
    engine: "Anime4K CNNVL + CNNx2VL",
    cost: "очень высокая",
    extra: true,
  },
  soft: {
    title: "Смягчить резкие края",
    hint: "Оставит исходный размер кадра",
    scale: 1,
    engine: "Anime4K CNNSoftM",
    cost: "средняя",
    extra: true,
  },
});

// Don't try to infer compression or drawing style from dimensions alone.
export function autoProfile(width, height, gpu) {
  if (width * height >= 3840 * 2160) return "original";
  if (!gpu || width * height > 1920 * 1080 || width > 2730) return "light";
  return "cu";
}

export const DEFAULTS = Object.freeze({
  enabled: false,
  mode: "auto",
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
