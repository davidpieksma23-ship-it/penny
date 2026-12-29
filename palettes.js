// Dark variants use light writing surfaces for forms and account details.
function palette(
  id,
  name,
  canvas,
  paper,
  ink,
  accent,
  chart,
  tones,
  dark = false,
) {
  return {
    id,
    name,
    canvas,
    paper,
    ink,
    accent,
    chart,
    tones,
    dark,
    heading: dark ? "#ffffff" : ink,
    selected: id === "original" ? "#ffdfb5" : tones[0],
    colors:
      id === "original"
        ? [
            "#ffda32",
            "#ff8fb8",
            "#80d7ff",
            "#ffbe99",
            "#dcafff",
            accent,
            chart,
            paper,
          ]
        : [...tones, accent, chart, paper],
  };
}
export const themes = [
  palette(
    "original",
    "Penny Original",
    "#fcf5ec",
    "#fcf5ec",
    "#100d0b",
    "#ff711f",
    "#2457ef",
    ["#ffeba1", "#ffd4e1", "#ccecff", "#e9d8ff", "#d6f3df"],
  ),
  palette(
    "apricot",
    "Apricot Cream",
    "#fff3dc",
    "#fff3dc",
    "#341b0b",
    "#ff984d",
    "#9b3c0a",
    ["#ffe397", "#ffceb5", "#ffdbac", "#ffe9c0", "#f4dfa0"],
  ),
  palette(
    "matcha",
    "Matcha Milk",
    "#f2f6e8",
    "#f2f6e8",
    "#122c18",
    "#92cf70",
    "#236437",
    ["#cce7aa", "#dcf1bd", "#b8dfbc", "#e1edc5", "#c5ebd7"],
  ),
  palette(
    "lavender",
    "Lavender Fog",
    "#f7efff",
    "#f7efff",
    "#32133f",
    "#cc94f0",
    "#763491",
    ["#e1baff", "#f5d4f0", "#d9ceff", "#ebdcff", "#e4cded"],
  ),
  palette(
    "espresso",
    "Espresso Gold",
    "#130d0b",
    "#fff6ec",
    "#21130d",
    "#ffec72",
    "#975731",
    ["#ffec72", "#e9b18c", "#f0cfaa", "#efdccc", "#eedab2"],
    true,
  ),
];
export const resolveTheme = (id) =>
  themes.find((t) => t.id === id) || themes[0];
