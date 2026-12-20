// Sizes are logical pixels before the user's accessibility scaling.
export function compactPhone(width, height) {
  return width < 360 || height < 740;
}
export function typeSize(size, compact) {
  if (size <= 15) return size;
  if (size <= 20) return Math.round(15 + (size - 15) * 0.7);
  if (size <= 30) return Math.round(19 + (size - 20) * (compact ? 0.6 : 0.75));
  return Math.min(
    compact ? 40 : 48,
    Math.round((compact ? 25 : 27) + (size - 30) * (compact ? 0.55 : 0.7)),
  );
}
export function artScale(id, w, h, max, width, height) {
  const small = compactPhone(width, height);
  const available = Math.min(width - 42, max);
  const title = h / w < 0.42;
  let heightLimit = height * (small ? 0.19 : 0.23);
  if (title) heightLimit = small ? 43 : 58;
  if (id === "welcome") heightLimit = height * 0.38;
  if (id === "home")
    heightLimit = height * (height < 690 ? 0.155 : small ? 0.17 : 0.19);
  if (id === "login" || id === "limit" || id === "saveFirst")
    heightLimit = height * 0.24;
  if (id === "chat" || id === "meet") heightLimit = height * 0.17;
  const widthLimit =
    max <= 145
      ? available
      : Math.min(available * (small ? 0.85 : 0.9), title ? 278 : 310);
  return Math.min(widthLimit / w, heightLimit / h);
}

// Measured safe area, in logical pixels. Never let the source PNG size the page.
export function deletionLayout(width, height, fontScale = 1) {
  const content = Math.max(0, Math.min(440, width - 32));
  const compact = height < 640 || width < 350 || fontScale > 1.2;
  const artHeight = Math.floor(
    Math.min(content / 1.5, 174, height * (compact ? 0.16 : 0.22)),
  );
  return {
    content,
    gap: compact ? 10 : 16,
    artHeight,
    artWidth: Math.floor(artHeight * 1.5),
  };
}
