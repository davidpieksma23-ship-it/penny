# Penny 3.0.2 screen review

The review used Penny’s demo budget in Expo web. The compact viewport measured 320 × 640. The table gives the bottom edge of each label, measured in CSS pixels from the top of the screen at the initial scroll position. The navigation rail begins near 574 on views that have it. Long histories and optional settings still scroll.

| Screen | Problem found | Adjustment | Before → after |
|---|---|---|---|
| Home | The daily figure clipped and Budget was below the fold | Fit the amount to available width and shorten the header, character scene and microphone control | Budget 710 → 518 |
| Goals | The illustration extended past its panel | Reserve room for the goal name and cap artwork | New goal 587 → 465 |
| Insights | The percentage dominated the view | Pair month with title, shorten the plot and size the percentage like other totals | Monthly review 758 → 516 |
| Add | The save action came after all optional fields | Pin the button and validation message above the bottom inset | Save expense 889 → 619 |
| Welcome | The last action needed a small scroll | Reduce introduction padding and illustration height | No scrolling at this size |
| Profile setup | Continue followed the optional questions | Pin Continue and keep questions scrollable | 821 → 619 |
| Income | Large art pushed the fields down | Scale artwork and pin Continue with errors | 797 → 619 |
| Opening balance | Optional commitments pushed the next step down | Keep See my plan visible | 1069 → 619 |
| Draft | Approval was below the category list | Keep Approve plan visible while reviewing limits | 775 → 619 |

## Other screen checks

- Chat and replies. The field’s minimum width pushed the conversation sideways. Allow it to shrink and keep the composer anchored above the inset.
- Safe to spend. Reduce the total and line icons while preserving the calculation.
- Accounts. Fit the spendable total to the available panel width and compact repeated rows.
- Spending. Keep the seven-day chart and reduce the gap to the transaction history.
- Bills. Use the shared total scale and compact header to expose more of the calendar.
- Payday. Reduce the illustration and keep received money above the assignment breakdown.
- Smart rules. Scale the bolt down so the rule is the focus.
- Forecast. Give the graph a smaller responsive height and fit long balances.
- Budget. Reduce the category icon size, progress bars and repeated vertical padding.
- Recovery. Fit the shortfall amount without enlarging the surrounding text.
- Debt. Apply the compact plot size to the payoff schedule.
- Monthly review. Reduce the ring and center the rate. Give the summary more room.
- Purchase simulation. Use the shared row scale for before and after values.
- Net worth. Size the signed amount by its formatted length.
- Stress test. Shorten the illustration and give the runway number the shared total size.
- Transaction details. Cap headings and retain labeled controls for correction.
- Navigation. Keep 48-unit touch targets and lighten icon strokes. Glass remains limited to navigation controls.

## Regression cases

Try the demo, ask Penny about a $100 purchase and return to Home. Add income of 987654321.25 to test a long amount. Verify the input, confirmation, dashboard and daily guide. Try saving an empty expense and continuing without valid income. The error should appear beside the action. Check the software keyboard, system text size and bottom insets on a physical phone before drawing conclusions about hardware behavior.
