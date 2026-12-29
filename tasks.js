export const homeActions = [
  ["accounts", "Accounts", "Wallets"],
  ["spending", "Spending", "Activity"],
  ["Bills", "Bills", "Bills"],
];
// Titles double as searchable instructions. Optional keywords cover everyday terms.
export const groups = [
  [
    "Set up your budget",
    "Income, limits and rollover",
    [
      [
        "Set account balances",
        "Wallets",
        "accounts bank cash wallets balances",
      ],
      [
        "Plan monthly income and limits",
        "Income",
        "salary edit categories budget",
        { edit: true },
      ],
      ["Manage categories and limits", "Budget", "budget plan"],
      ["Budget templates", "Templates", "AI methods percentage split 50 30 20"],
      ["Move a category limit", "Move", "move money reallocate rebalance"],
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
    "Schedules, renewals and calendar",
    [
      [
        "Add a monthly bill",
        "Bills",
        "create rent electricity due date recurring",
        { create: true },
      ],
      ["Manage bills and mark paid", "Bills", "edit stop pay payment"],
      ["Set bill reminders", "Bills", "bill schedule", { alerts: true }],
      ["See upcoming bills", "Upcoming", "due"],
      [
        "Add a subscription",
        "Bills",
        "streaming recurring",
        { create: true, subscription: true },
      ],
      ["Review subscriptions", "Subscriptions", "renewals"],
      ["Open financial calendar", "Envelopes", "dates", { calendar: true }],
      ["Envelope balances", "Envelopes", "carryover"],
    ],
  ],
  [
    "Record money",
    "Quick entry, replay and imports",
    [
      ["Record an expense", "Entry", "spend purchase"],
      ["Record a refund", "Entry", "return", { refund: true }],
      [
        "Savings and reserves",
        "Wallets",
        "protected buffer pending",
        { reserves: true },
      ],
      ["Record income", "Entry", "salary donation received", { income: true }],
      ["Transfer between accounts", "Entry", "move funds", { transfer: true }],
      ["Spending replay", "Replay", "map calendar purchases"],
      ["WhatsApp", "WhatsApp", "share message"],
      ["Review transactions", "Activity", "history search spending activity"],
      [
        "Check transaction alerts",
        "Advisor",
        "sms mpesa m-pesa drafts notifications transaction detection",
        { tab: "alerts" },
      ],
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
      ["Savings near you", "Advisor", "country Kenya", { tab: "savings" }],
      ["Savings automation", "Rules", "automatic smart rules savings rule"],
      ["Plan debt repayment", "Debts", "loan"],
    ],
  ],
  [
    "Review and adjust",
    "Spending, forecasts and monthly reviews",
    [
      ["Check this week", "Week", "my week"],
      ["Review spending", "Insights", "report breakdown"],
      ["Review the month", "Review", "monthly review"],
      ["Plan for overspending", "Recovery", "recovery plan"],
      ["Forecast to payday", "Forecast"],
      ["Test a purchase", "Simulation", "what if afford purchase simulator"],
      ["Stress test the budget", "Stress"],
      ["Check net worth", "Worth"],
      ["Scenario planner", "Timeline", "financial time machine forecast"],
      ["Budget check-in", "Advisor", "review"],
      ["Plan changes", "Advisor", "edit income", { tab: "plan" }],
      ["Weekly reflection", "Reflection", "challenge"],
      ["Daily briefing", "Briefing", "dashboard"],
      ["30 or 90 day forecast", "Projection", "daily cash flow"],
      ["Financial planning", "PlanningHub", "payday scenarios"],
      ["Reports", "Insights", "reports trends", { detail: true }],
      ["Penny Wrapped", "Wrapped", "annual report"],
      ["Financial weather", "Coach", "recovery"],
      ["Wish list", "Wishes", "shopping later"],
    ],
  ],
  [
    "Help and settings",
    "Penny, profile and backups",
    [
      [
        "Penny Guard",
        "PennyGuard",
        "lock strict payment checks partner approval",
      ],
      ["Ask Penny", "Companion", "chat"],
      ["Meet Penny", "Studio", "penny s world challenges"],
      [
        "Manage reminders",
        "Preferences",
        "alerts notifications category threshold",
        { reminders: true },
      ],
      ["Backup & restore", "Backup", "back up google drive file json"],
      ["Preferences", "Preferences", "personality haptics widgets"],
      ["Integrations", "Settings", "connections", { page: "Integrations" }],
      [
        "Budget settings",
        "Settings",
        "currency categories cycle",
        { page: "Budget" },
      ],
      ["Edit profile", "Settings", "photo nickname", { page: "Edit profile" }],
      [
        "Open settings",
        "Settings",
        "profile privacy appearance theme colours colors",
        { detail: true },
      ],
      ["Get help", "Help", "faq support"],
      [
        "Import & export",
        "Settings",
        "export data csv files",
        { page: "Import & export" },
      ],
      [
        "Account & privacy",
        "Settings",
        "cloud security",
        { page: "Account & privacy" },
      ],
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
        const haystack = (label + " " + keys).toLowerCase();
        return words.every((w) => haystack.includes(w));
      }),
    ])
    .filter(([, , items]) => items.length);
}

// Keep form drafts and different filters independent. Only reuse browse screens.
export function backDistance(routes, name, params = {}) {
  if (
    ![
      "Home",
      "Directory",
      "Goals",
      "Budget",
      "Bills",
      "Upcoming",
      "Subscriptions",
      "Insights",
      "Activity",
      "Settings",
      "Studio",
      "Preferences",
      "Wallets",
      "Category",
      "Notifications",
      "Goal",
      "CheckIn",
    ].includes(name) ||
    params.create ||
    params.billId ||
    params.section ||
    params.alerts ||
    params.reserves
  )
    return -1;
  const i =
    routes
      .map((r, i) => [r, i])
      .reverse()
      .find(
        ([r]) =>
          r.name === name &&
          Object.keys(r.params || {}).length === Object.keys(params).length &&
          Object.entries(params).every(([k, v]) => r.params?.[k] === v),
      )?.[1] ?? -1;
  return i < 0 ? -1 : routes.length - 1 - i;
}
export function activeTab(routes) {
  for (const { name } of [...routes].reverse()) {
    if (name === "Directory") return "Directory";
    if (["Entry", "Home", "Budget", "Goals", "Settings"].includes(name))
      return name;
    if (
      ["Category", "Move", "WeeklyPlan", "Rollover", "Envelopes"].includes(name)
    )
      return "Budget";
    if (["Goal", "CheckIn", "Deposit", "Debts", "GoalForm"].includes(name))
      return "Goals";
    if (["Preferences", "Backup", "Legal"].includes(name)) return "Settings";
  }
  return "Home";
}
export function directoryTasks(query, demo) {
  const seen = new Set([
    "Budget",
    "Settings",
    "Goals",
    ...homeActions.map((a) => a[2]),
  ]);
  return findTasks(query)
    .map(([name, hint, items]) => [
      name,
      hint,
      items.filter(([, route, , params]) => {
        if (
          demo &&
          (params?.page === "Import & export" ||
            ["Backup", "Household", "ImportCSV"].includes(route))
        )
          return false;
        if (query.trim()) {
          const destination = params?.alerts
            ? "Preferences:reminders"
            : params?.reminders
              ? "Preferences:reminders"
              : JSON.stringify([route, params]);
          if (seen.has(destination)) return false;
          seen.add(destination);
          return true;
        }
        if (route === "Bills" && params?.create && !params.subscription)
          return true;
        if (route === "Advisor" && params?.tab) return params.tab !== "plan";
        if (seen.has(route)) return false;
        seen.add(route);
        return true;
      }),
    ])
    .filter(([, , items]) => items.length);
}
