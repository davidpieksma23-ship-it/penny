import test from "node:test";
import assert from "node:assert/strict";
import { example } from "./data.js";
import { encode, decode } from "./wallet.js";
import { directoryTasks } from "./tasks.js";

test("retiring monthly locks preserves budgets, wishes, transactions and goals", () => {
  const db = {
    ...example(),
    wishes: [{ id: "a", price: 3200, date: "2027-01-02", name: "Book" }],
  };
  const old = {
    guardLock: { id: "old", cloud: true },
    guardHistory: [{ id: "old", reason: "private" }],
  };
  const snapshot = encode(db);
  assert.deepEqual(encode({ ...db, ...old }), snapshot);
  assert.deepEqual(
    decode({ ...snapshot, budget: { ...snapshot.budget, ...old } }),
    decode(snapshot),
  );
  assert.equal(directoryTasks("Penny Guard", false).length, 0);
});
