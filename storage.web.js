import { migrate } from "./data";
import { decode } from "./wallet";
export const get = async (id) =>
  JSON.parse(localStorage.getItem("penny3." + id));
export const put = async (id, value) =>
  localStorage.setItem("penny3." + id, JSON.stringify(value));
export const session = {
  get: async () => sessionStorage.getItem("penny.session"),
  save: async (s) =>
    s
      ? sessionStorage.setItem("penny.session", s)
      : sessionStorage.removeItem("penny.session"),
};
export async function loadBudget() {
  const current = await get("budget");
  if (current) return decode(current);
  const v = JSON.parse(localStorage.getItem("penny:2")),
    old = JSON.parse(localStorage.getItem("paytin:1"));
  return v || (old ? migrate(old) : null);
}
