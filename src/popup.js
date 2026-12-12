import { DEFAULTS, normalizeSettings } from "./settings.js";
import { EnhancementUI } from "./ui.js";
const api = globalThis.browser ?? globalThis.chrome,
  key = "animeEnhanceSettings";
let settings = DEFAULTS;
const panel = new EnhancementUI(
  document.body,
  settings,
  (patch) => {
    render({ ...settings, ...patch });
    api?.storage?.local
      .set({ [key]: settings })
      .catch(() => note("Не удалось записать настройки."));
  },
  true,
);
function note(text) {
  panel.$(".note").textContent = text;
}
function render(value) {
  settings = normalizeSettings(value);
  panel.update(settings);
  panel.status(
    settings.enabled ? "active" : "off",
    settings.enabled ? "Включено для AnimeLib" : "Выключено",
  );
  note(
    !navigator.gpu && settings.mode !== "light"
      ? "Нет WebGPU. Выбери «Лёгкий»."
      : "",
  );
}
panel.$(".open").onclick = async () => {
  try {
    const [tab] = await api.tabs.query({ currentWindow: true, active: true });
    if (
      (await api.tabs.sendMessage(tab.id, { type: "ANIME_ENHANCE_OPEN" }))
        ?.found
    ) {
      window.close();
      return;
    }
  } catch {}
  note(
    "Открой серию на AnimeLib и запусти видео. Если вкладка уже открыта, обнови её.",
  );
};
render(settings);
api?.storage?.local
  .get(key)
  .then((r) => render(r[key]))
  .catch(() => note("Настройки недоступны."));
api?.storage?.onChanged.addListener((changes, area) => {
  if (area === "local" && changes[key]) render(changes[key].newValue);
});
