# Penny navigation · 3.3.36

Home, Budget, Add, Goals and More are the persistent controls. The Home avatar and More → Settings open the same profile. All tools has been retired. Keep the guided tour anchored to the actual More tab.

| Start | Path and behaviour |
| --- | --- |
| Home | Open the safe amount for its calculation. Accounts, Spending and Bills are intentional shortcuts to the same pages as More. Select recent activity to open the record. |
| More | Search locally by task, merchant, account, goal, bill or category. Planning contains forecasts and reports. Data & integrations links to sync, backups, imports, exports and WhatsApp. |
| Accounts | Select an account and swipe the balance or tap its name to switch. Activity and Overview use that account. The options menu holds reconciliation, reserve controls, CSV statement, archive and delete. |
| Protected savings | Assign links part of the existing total. Protect increases protection. Release lowers it. None creates a transfer. The shared total cannot fall below assigned funds. |
| Add | Tap to spend, hold for the action sheet or tap All entry types. Review transfers before recording. Use More options for receipt and voice capture. |
| Budget | Choose a week or month, select a category to add a matching expense, or open Adjust budget to edit limits and planning. The Move action in Add records a real-world transfer separately. |
| Bills | Switch between Upcoming, Paid and All. Pick an unpaid installment to record a payment. Manage schedules handles timing, reminder opt-out and pausing. A subscription is one monthly bill. |
| Spending | Activity, Analytics and Replay share the selected account and month. Search, sort and category selection belong to Activity. Replay shows dated spending with available locations. |
| Goals | Savings shows the goal dashboard, contribution and withdrawal history. Debts opens the payoff planner. Link a payment from a saved debt, then enter actual interest and fees when recording the bill. |
| Notifications | Action needed filters current items. Read shows previously opened items still in the inbox. Manage notifications opens the same preferences as the profile. |

## Regression checks

Run npm test. In a sample budget, assign part of an existing reserve, release a portion, record a transfer, pay a bill, add a weekly schedule and withdraw from a goal. Inspect persisted values after each action. Check the More search, account picker, spending tabs, profile avatar and long press on Add. Check device-only behaviours separately on Android, including system Back, notification permissions and voice or camera capture.
