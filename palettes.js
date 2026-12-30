const original = {
  id: "original",
  name: "Penny Original",
  canvas: "#fcf5ec",
  paper: "#fcf5ec",
  ink: "#100d0b",
  accent: "#ff711f",
  chart: "#2457ef",
  tones: ["#ffeba1", "#ffd4e1", "#ccecff", "#e9d8ff", "#d6f3df"],
  dark: false,
  heading: "#100d0b",
  selected: "#ffdfb5",
  colors: [
    "#ffda32", "#ff8fb8", "#80d7ff", "#ffbe99", "#dcafff",
    "#ff711f", "#2457ef", "#fcf5ec",
  ],
};

export const themes = [original];
export const resolveTheme = () => original;
