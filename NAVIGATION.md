# Penny workflow review · 3.3.34

The five persistent controls are Home, Budget, Add, Goals and Profile. The current section has a peach highlight and a selected accessibility state. Add opens a transaction form. A tab change starts in the current month, with Home behind the selected tab. Reopening the same list from a child returns to that list. A different filter, schedule or draft is a separate destination.

## Findings and corrections

| Journey | Friction | Revised path |
| --- | --- | --- |
| Home → All tools | Searching a group name matched unrelated rows. Browsing repeated primary destinations. | Browse by task group. Search individual actions and synonyms, including refunds. Demo results exclude unavailable tools before the empty state is evaluated. |
| Budget → Category | Planning actions pushed the period selector and balances off screen. Category options opened another overview. | Period and spending first. Tap a category to review that period. Monthly details offer limits, alerts and filtered transactions. Flexible weekly details open weekly targets. |
| Budget → Move budget limits | The action sounded like a bank transfer. | Reallocate category limits here. Use Add → Move for transfers between accounts. |
| Home → Spending | A large chart preceded search. Category filters were hard to undo. | Search and filters stay near the top. Clear filters in one tap. Open By week for the chart and Breakdown for category totals. Reports and trends has a Back button. |
| Home → Bills | The payment action followed schedule fields. It was easy to edit a bill while trying to pay it. | Open an unpaid bill, choose the paying account and record payment. Schedule edits have their own view. Stopping a schedule requires confirmation. Paid schedules remain editable. |
| Notifications or forecast → Bill | Selecting a bill opened the list without identifying the payment. | Resolve the bill by ID and occurrence. Open overdue or pending payments directly. Future renewals open schedule editing only. |
| Goals → Savings goal | A carousel hid the other goals. Check-in and history repeated progress and contributions. | All goals are visible in one list. The selected goal shows the target, pace, check-in, contribution action and expandable history. |
| Profile → Preferences | Personalisation repeated motion and haptic controls. Reminder controls lived in separate sheets. | Preferences owns interaction settings and links to Penny’s world. Notifications and reminders contains in-app and supported phone settings. |
| Profile → Budget settings | The tile looked like a second Budget tab. | Currency, categories, cycle and rules are settings. Home → Accounts owns account management. |

## Regression checks

Run npm test, including tasks.test.mjs. Use a sample budget on a narrow viewport. Check both periods, filtered activity, Reports and trends, two different goals, a bill and subscription, cancellation from each sheet, notification settings, and a search for refund. Confirm Back returns to the originating list and no cancelled action changes balances. On Android, check hardware Back and device notification permission states separately.
