export const tourSteps = [
  [
    "safe",
    "Hello, I’m Penny!",
    "Start here to see what’s safe to spend. Tap the amount to see how bills and savings affect it.",
  ],
  [
    "accounts",
    "Start with your accounts",
    "Open Accounts to set your wallet and bank balances. This gives Penny a starting point.",
  ],
  [
    "budget",
    "Plan the month",
    "Open Budget, then Edit monthly plan to set your income and divide it into spending limits.",
  ],
  [
    "Bills",
    "Never miss a bill",
    "Choose Bills, then Add bill. Set the amount and due date. Review, save and turn on reminders.",
  ],
  [
    "Rollover",
    "Keep unused limits",
    "Preview next month’s limits in Rollover. Turn it on to carry unused limits forward.",
  ],
  [
    "add",
    "Record money in or out",
    "Use Add for a purchase, income or transfer. Recording a transfer here won’t move money at your bank.",
  ],
  [
    "tools",
    "Find anything in Penny",
    "Open All tools and search for a task like rent or savings. You can replay this tour from Help.",
  ],
];
export function spotlight(box, width, height) {
  const x = Math.max(4, box.x - 4),
    y = Math.max(4, box.y - 4);
  const right = Math.min(width - 4, box.x + box.w + 4),
    bottom = Math.min(height - 4, box.y + box.h + 4);
  if (right - x < 24 || bottom - y < 24) return null;
  return { x, y, right, bottom, above: y > height - bottom };
}
