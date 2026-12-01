/** Time-of-day lighting for the realm map, based on the visitor's local clock. */
export type Tod = "day" | "dusk" | "night";

export const TOD_LABEL: Record<Tod, string> = { day: "Morning", dusk: "Golden hour", night: "Night" };

/** Morning 5:00–11:59 · afternoon 12:00–17:59 · night 18:00–4:59 */
export const todFromHour = (h: number): Tod => (h >= 5 && h < 12 ? "day" : h >= 12 && h < 18 ? "dusk" : "night");

/** ?time=day|dusk|night previews a specific look. */
export const todOverride = (): Tod | null => {
  const q = new URLSearchParams(window.location.search).get("time");
  return q === "day" || q === "dusk" || q === "night" ? q : null;
};

export const currentTod = (): Tod => todOverride() ?? todFromHour(new Date().getHours());

export const nextTod = (t: Tod): Tod => (t === "day" ? "dusk" : t === "dusk" ? "night" : "day");
