# Penny

Monthly budgeting front end for Expo SDK 54. Install the signed Android APK from [GitHub Releases](https://github.com/keeystanley-ops/budget-app/releases). The application ID stays compatible with Paytin v1.0.0. Installing over the previous app allows Penny to import existing local spending limits and entries.

## Run locally

Use Node 22 LTS and npm. Run `npm ci`, then `npm start` for a compatible Expo client or `npm run web` for the browser. Run `npm test` to verify calculations and migration. Run `npx expo export --platform all` to bundle.

**Try demo** opens December 13, 2026. Tap the profile photo for Settings. **Get started** leads through the account preview to monthly planning. Returning users can open their local budget without a login.

## Important limits

Use sample data. Authentication and recovery screens validate form input only. They never transmit or store passwords, send emails or protect stored entries. Personal data stays in unencrypted AsyncStorage on this device. Demo data is separate and temporary. Notification preferences affect the in-app inbox. Changing currency relabels amounts without foreign exchange conversion. Monthly pay is grouped on the selected pay date. Additional income is recorded separately and can be allocated by editing the monthly plan.

## Android release

Bump the app version and Android versionCode, run tests and push a matching version tag such as v1.1.0. GitHub Actions checks out the tagged commit, builds a release APK, signs it using the existing Actions secrets, verifies it and uploads the APK and SHA-256 checksum to Releases. A manual dispatch can retry an existing tag. The workflow never replaces existing assets. Keep the signing identity for updates. A GitHub connection with repository write access is required to push.

## Screen review

Original illustrations and the demo portrait were extracted from the supplied Penny_Budgeting_App.pdf. Screens are native components. The review follows no-ai-design-slop and the PDF’s final consistency notes.

| Screen | Issue addressed |
| --- | --- |
| 01 Welcome | Replaced the unrelated wallet scene with the three jars and one primary action. |
| 02 Income | Clarified that the amount covers a full month even for weekly pay. |
| 03 Plan | Removed setup tabs and blocked saving unassigned income. |
| 04 Confirmation | Separated spending and reserved savings before opening Home. |
| 05 Home | Added unpaid bills and the amount remaining afterward. |
| 06 Budget | Added text for fully used and over-limit categories. |
| 07 Category | Reconciled weekly bars with actual purchases. |
| 08 Transfer | Displayed old and proposed limits and protected spent money. |
| 09 Activity | Reused the same dates, merchants and amounts across lists. |
| 10 Entry | Reduced artwork so the amount stays near the top. |
| 11 Details | Separated deletion from editing and offered undo. |
| 12 Bills | Highlighted actual due dates and excluded payments from outstanding totals. |
| 13 Goals | Derived combined progress from goal balances. |
| 14 Create goal | Calculated monthly contributions from the deadline. |
| 15 Goal detail | Reconciled the history with the monthly savings allocation. |
| 16 Contribution | Showed both the resulting balance and unassigned savings. |
| 17 Insights | Omitted future weeks and labeled the reporting cutoff. |
| 18 Report | Used consistent category totals and a working CSV export. |
| 19 Notifications | Calculated due dates and respected in-app preferences. |
| 20 Settings | Kept one demo identity and explained local storage limits. |
| Sign in | Identified preview mode and added password visibility. |
| Create account | Kept setup optional and used sample input guidance. |
| Recovery | Made the simulated outcome explicit without claiming email delivery. |
