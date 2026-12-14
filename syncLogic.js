// Only advance a snapshot when exactly one side changed since confirmation.
export function direction(base, local, remote) {
  if (local === remote) return "clean";
  if (!base) return "conflict";
  if (base === remote) return "upload";
  if (base === local && remote) return "download";
  return "conflict";
}
