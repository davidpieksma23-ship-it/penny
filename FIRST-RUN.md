# Penny 3.0.3 · onboarding and account review

Penny uses the existing palette, Outfit type, animated pet and responsive sizing. Coral actions guide setup and teal actions manage authentication. These full-screen flows keep glass in the dashboard navigation only.

| Screen | Audit finding and change |
|---|---|
| Welcome | Several equal entry points made it hard to choose. Create account is primary, sign-in is outlined, and guest and demo are text actions. |
| Personalization | The old profile form mixed financial and personal questions. A name and three tone choices come first. Nickname and country are optional. |
| Priorities | A dropdown hid alternatives. Each choice now has an icon and checked state. Skip retains the default budget approach. |
| Payday | Keep the illustration small and the pay cycle and currency visible. Expected pay stays separate from posted income. |
| Starting balance | Separate savings from unpaid bills. Optional recurring bills and savings goals expand on demand. |
| Plan | Show spendable cash and deductions first. Category editing remains available behind Edit amounts, and validation reveals it when needed. |
| Sign in | Removed the separate marketing card. Email, password, recovery, registration and guest access share one compact flow. |
| Registration | Show the password requirement once and keep provider selection secondary. |
| Verify email | Six visual cells share one input for Clerk. Existing Penny codes use a ten-character field. Users can resend or change email. |
| Forgot password | Request the email alone. No password field or unrelated budgeting prompts. |
| Reset password | Confirm the new password before sending the code. A mismatch is shown inline. |
| Signed in | Cloud setup opens a review. Upload, replacement and automatic sync still need confirmation. Existing account controls remain accessible. |

## Data and verification

The plan preview and saved budget share the same construction and payday calculation. Bills entered as a single amount are held as pending payments until cleared in Accounts. Exclude separately scheduled bills from that total. The forecast excludes expected income and avoids adding the proposed savings target as a second cash deduction.

The browser walkthrough used temporary demo data and an in-memory Penny server with an isolated test inbox. It covered signup, resend, verification, sign-out, reset, password mismatch and subsequent sign-in. Clerk adapter tests use test doubles for code delivery, second factor, recovery retry and invalid sessions. Live Clerk delivery and physical-device keyboard behavior require separate verification.
