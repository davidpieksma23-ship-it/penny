export const services = {
  mpesa: "M-PESA",
  ziidi: "Ziidi",
  mshwari: "M-Shwari",
  kcb: "KCB M-PESA",
};
export function serviceKey(name) {
  const normalize = (s) => s.toLowerCase().replace(/[ -]/g, "");
  return Object.keys(services).find(
    (key) => normalize(services[key]) === normalize(name || ""),
  );
}
