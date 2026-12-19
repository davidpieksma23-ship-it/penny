// Titles double as searchable instructions. Optional keywords cover everyday terms.
export const groups = [
  [
    "Set up your budget",
    "Accounts, income and monthly limits",
    [
      ["Set account balances", "Wallets", "bank cash wallets"],
      [
        "Plan monthly income and limits",
        "Income",
        "salary edit categories",
        { edit: true },
      ],
      [
        "Manage categories and limits",
        "Budget",
        "budget plan",
        { detail: true },
      ],
      ["Move a category limit", "Move", "reallocate rebalance"],
      [
        "Set up rollover",
        "Rollover",
        "roll over rollovers carry over unused remaining leftover carryover",
      ],
      ["Share a household budget", "Household", "family invite"],
    ],
  ],
  [
    "Bills and reminders",
    "Create a bill, mark it paid or set alerts",
    [
      [
        "Add a monthly bill",
        "Bills",
        "create rent electricity due date recurring",
        { create: true },
      ],
      ["Manage bills and mark paid", "Bills", "edit stop pay payment"],
      ["Set bill reminders", "Bills", "alerts notifications", { alerts: true }],
      ["See upcoming bills", "Upcoming", "due"],
      ["Review subscriptions", "Subscriptions", "renewals"],
      ["Open financial calendar", "Envelopes", "balances envelopes"],
    ],
  ],
  [
    "Record money",
    "Income, expenses and account transfers",
    [
      ["Record an expense", "Entry", "spend purchase"],
      ["Record income", "Entry", "salary donation received", { income: true }],
      ["Transfer between accounts", "Entry", "move funds", { transfer: true }],
      ["Review transactions", "Activity", "history search spending"],
      ["Check transaction alerts", "Advisor", "sms mpesa drafts notifications"],
      ["Import a CSV file", "ImportCSV", "upload"],
    ],
  ],
  [
    "Save and repay",
    "Goals, payday and debt",
    [
      ["Create a savings goal", "GoalForm", "add target"],
      ["Review savings goals", "Goals", "deposit"],
      ["Split payday income", "Payday", "salary"],
      ["Set a savings rule", "Rules", "automatic"],
      ["Plan debt repayment", "Debts", "loan"],
    ],
  ],
  [
    "Review and adjust",
    "Spending, forecasts and monthly reviews",
    [
      ["Check this week", "Week"],
      ["Review spending", "Insights", "report breakdown"],
      ["Review the month", "Review"],
      ["Plan for overspending", "Recovery", "recovery plan"],
      ["Forecast to payday", "Forecast"],
      ["Test a purchase", "Simulation", "what if afford"],
      ["Stress test the budget", "Stress"],
      ["Check net worth", "Worth"],
      ["Explore dashboard", "Home", "more tools", { detail: true }],
    ],
  ],
  [
    "Help and settings",
    "Penny, profile and backups",
    [
      ["Ask Penny", "Companion", "chat"],
      ["Meet Penny", "Studio"],
      ["Manage reminders", "Preferences", "alerts notifications"],
      ["Back up or restore", "Backup", "backup export"],
      ["Open settings", "Settings", "profile privacy", { detail: true }],
      ["Get help", "Help", "faq"],
    ],
  ],
];
export function findTasks(text) {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/);
  return groups
    .map(([name, hint, items]) => [
      name,
      hint,
      items.filter(([label, , keys = ""]) => {
        const haystack = (name + " " + label + " " + keys).toLowerCase();
        return words.every((w) => haystack.includes(w));
      }),
    ])
    .filter(([, , items]) => items.length);
}
