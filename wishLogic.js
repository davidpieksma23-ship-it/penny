import { saved, valid } from "./data.js";
import { cents, major } from "./wallet.js";

export function parseWishPrice(input) {
  const raw = input.trim();
  const value = /^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(raw)
    ? raw.replaceAll(",", "")
    : raw;
  return valid(value) ? cents(Number(value)) : null;
}

export function wishProgress(wish, goals) {
  const goal = goals.find((g) => g.id === wish.goalId);
  if (!goal) return null;
  const amount = cents(saved(goal));
  return {
    goal,
    amount: major(amount),
    ratio: amount / wish.price,
    left: major(Math.max(0, wish.price - amount)),
  };
}

export function wishGoal(wish, id, deadline) {
  return {
    id,
    name: wish.name,
    target: major(wish.price),
    deadline,
    monthly: major(Math.ceil(wish.price / 6)),
    deposits: [],
    initial: 0,
  };
}
