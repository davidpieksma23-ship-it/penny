export type Debt = {
  id: string;
  name: string;
  balance: number;
  minimum: number;
  apr: number;
};
export type Strategy = "Snowball" | "Avalanche";

// Balances, monthly payments and interest are in integer minor units.
// Fixed payment envelope rolls released minimums into the next debt.
export function payoff(debts: Debt[], extra: number, strategy: Strategy) {
  const loans = debts
    .map((d) => ({ ...d }))
    .sort((a, b) =>
      strategy === "Snowball" ? a.balance - b.balance : b.apr - a.apr,
    );
  const payment = loans.reduce((total, d) => total + d.minimum, extra);
  let interest = 0;
  for (let month = 1; month <= 600; month++) {
    let pool = payment;
    for (const d of loans) {
      const charge = Math.round((d.balance * d.apr) / 1200);
      interest += charge;
      d.balance += charge;
      const min = Math.min(d.balance, d.minimum);
      pool -= min;
      d.balance -= min;
    }
    for (const d of loans) {
      const pay = Math.min(d.balance, pool);
      d.balance -= pay;
      pool -= pay;
    }
    if (loans.every((d) => d.balance === 0))
      return { months: month, interest, first: loans[0]?.name };
  }
  return null;
}
