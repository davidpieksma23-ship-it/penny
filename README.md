# Paytin

A mobile-first personal budget built with Expo SDK 54, React Native and Reanimated. The welcome illustration was generated for this project from the supplied Paytin reference.

## Run

Use Node 22 LTS, npm and a compatible Expo client or simulator.

```sh
npm ci
npm start
```

Press a for Android or i for the iOS simulator on macOS. Use `npm run web` for the browser version. Run `npx expo export --platform all` to bundle all three targets.

## Walkthrough

- **Try demo** opens six months of browsable sample activity. Changes stay in the current session.
- **Get started** opens a clean account. Adjust the suggested USD limits and save. Those first limits become defaults. Subsequent edits affect the selected month.
- Use the month arrows, add income or expenses, and tap a transaction to edit or delete it. The chart compares income with expenses. Tap a month to inspect its totals.
- Tap the Paytin symbol on Home to switch between demo and personal data.

Personal entries use unencrypted AsyncStorage on this device. Clearing app storage removes them. This front-end prototype has no bank connection, login, backup or sync. Use test data only.

## Screen review with no-ai-design-slop

| Screen | Risk reviewed and change |
| --- | --- |
| Welcome | Generic finance art and vague buttons. Used a custom wallet illustration and separated the sample path from setup. |
| Home | Competing totals and obscured activity. Kept the remaining amount prominent, condensed it into the header on scroll and reserved space for navigation. |
| History | Ambiguous numeric dates. Used named months and made the full row open the transaction. |
| Budgets | Progress bars can hide an overrun. Kept spent and limit values together and highlighted excess spending. |
| Statistics | Unlabeled bars and decorative charts. Paired the bars with a legend and exact totals for the selected month. |
| Budget setup and editing | Unclear scope. Displayed the month, currency and running total. |
| Transaction entry and editing | Destructive and primary actions competed. Gave deletion a neutral background and required confirmation. |
