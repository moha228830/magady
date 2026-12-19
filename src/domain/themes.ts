/**
 * The looks the merchant can choose from. A theme is a list of color values in src/app/themes.css; to add one, write its
 * block there and its line here. No page or component changes.
 */
export const THEMES = {
  cobalt: { label: "أزرق", about: "مع كحلي وأصفر ليموني", chrome: "#1f3bff" },
  "cobalt-night": { label: "أزرق ليلي", about: "نفس الألوان بخلفية غامقة", chrome: "#141b45" },
  crimson: { label: "أحمر", about: "مع أسود وأصفر", chrome: "#d9142b" },
  emerald: { label: "أخضر", about: "مع أخضر غامق وذهبي", chrome: "#007a4d" },
} as const satisfies Record<string, { label: string; about: string; /** the phone browser's own bar */ chrome: string }>;
export type ThemeId = keyof typeof THEMES;
export const DEFAULT_THEME: ThemeId = "cobalt";
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
export const isTheme = (v: unknown): v is ThemeId => typeof v === "string" && Object.hasOwn(THEMES, v);
