# Penny 2.5.1

[Android releases](https://github.com/keeystanley-ops/budget-app/releases) · [Screen review](REVIEW.md) · [Visual system](DESIGN.md)

Penny is a native Expo SDK 54 budget companion. **Get started** opens guest setup. **Try demo** uses an isolated December 2026 budget. Tap the balance for its calculation, Penny for guidance and the profile for settings.
Open **Penny’s world** from Home to personalise your companion, record a check-in, review spending or explore a purchase. Saved scenarios leave your ledger untouched. In the companion chat, try “Spent 25 on lunch” and review the proposed entry before saving.


## Penny 2.5.1

- **Penny’s world → Weekly reflection** compares spending with the previous seven days and tracks an optional challenge. Check in on three distinct days or choose a savings contribution target.
- **Settings → Appearance & Penny** selects the category threshold and native reminder types. Choose bill, payday, Sunday or wish-list reminders. Penny combines events on the same date. The app schedules up to 60 dates ahead and refreshes them when you open it.
- **Settings → Restore budget** reviews a trusted JSON export before replacing the local copy. A previous copy stays on the device for recovery. Restore pauses automatic sync and device reminders. Exported JSON files are plaintext and include notes. Keep them private.

- **Insights → Spending changes** compares the last 7, 30, 90 or 365 days with the preceding interval. Tap a bar to inspect a time range or a category to inspect the entries. Recurring cost review uses three monthly charges with the same name. Selecting a candidate estimates a full year at its latest price.
- **Goals → Debt planner** shows the effect of extra payments and six months of the projected schedule at a time. Estimates assume the total monthly payment stays fixed as individual balances reach zero.
- **Penny’s world → Financial weather** excludes linked bills from the daily spending average. Enter the remaining cost of essentials under Recovery mode to see a shortfall or weekly spending limits. This simulation never writes to the ledger.
- **Account & sync → Shared household** can split a purchase between its payer and selected members. Deploy the updated server to enable the controls. Back up the server database before upgrading. On startup the server adds the participants column if missing. Existing purchases remain unsplit. The payer takes the first remainder cent and subsequent cents go in email order. Repayment estimates use only the selected month's split expenses and do not track completed repayments. Removing a member revokes access and keeps past splits. Deleting an account removes that payer’s purchases and clears splits containing their email.

## Run and test

Use Node 22.13 or newer and `npm ci`. Run `npm test` for TypeScript checks, financial tests and a local server integration test. Use `npm run android` or `npm run ios` with the platform SDK. SQLCipher requires a native build. Expo Go cannot open the encrypted budget. Run `npm run web` for an unencrypted browser preview with sample data. Export with `npx expo export --platform all`.

## Using the forecast

- Enter current account balances including all transactions already recorded. Reconcile by tapping an account. A negative balance represents debt. Excluded wallets count toward net worth only.
- Enter protected savings held inside spendable balances. Update this amount when moving reserved funds. Monthly targets and goal contributions track plans and progress separately. They do not withdraw money.
- Add commitments under Bills. Unpaid commitments from the confirmation month carry forward until paid. A payment reduces the paying account and clears that occurrence. Payments on the next payday are outside the current estimate.
- Record each actual paycheck as income. Expected income never increases available cash. An irregular next payday can be set this month or next. Update it when paid.
- Transactions use two-decimal precision. A currency change relabels amounts without exchange conversion. Format preferences control number display. The interface is in English.
- Import CSV from Settings or Activity. Map a date (YYYY-MM-DD), name and signed amount. Negative means expense, positive means income. Select one account and expense category per batch. Check duplicate and invalid counts before importing. Reconcile after importing history already included in a starting balance.
- The debt planner estimates payoff independently of the wallet ledger. Enter minimum payments as bills to include them in forecasts.

## Native storage

Budget snapshots are stored in SQLCipher using a random key in SecureStore. Plans, balances, goals, debts and transaction values persist as integer hundredths. The legacy adapter reads Paytin and Penny records, preserves the originals in an encrypted backup and checks the saved snapshot before removing the old AsyncStorage keys. Confirm missing pay and cash details on first launch after upgrading. Export before uninstalling, which can remove the key. Optional device authentication uses the system biometric prompt with device credentials as fallback. Web preview uses browser storage. JSON and CSV exports are unencrypted.

## Render with Neon Postgres

Use Node 24. The Expo app contacts Penny Cloud over HTTPS. Only the backend connects to PostgreSQL. Never put a database URL or secret key in EXPO_PUBLIC variables.

1. In the linked workspace run `neon login`, then `neon deploy`. On a fresh checkout first run `neon init -y --org-id org-misty-rice-24632124 --project-id solitary-brook-35456702 --branch production --services postgres` if unlinked. The generated config keeps Clerk as the identity provider. Keep the local .neon and environment files private.
2. Run `npm run migrate` once from a trusted terminal. It uses DATABASE_URL_UNPOOLED and installs the versioned postgres.sql in the penny schema. A direct DATABASE_URL also works. This creates tables without copying any existing SQLite data. Back up and migrate existing server records separately before switching a populated deployment.
3. On the existing Render Node web service use the repo root, Node 24, build command `npm ci`, start command `npm start`, and health path `/health`. Set DATABASE_URL to the pooled Neon URL including its TLS parameters in Render Environment. The automatic RENDER=true flag selects the API on 0.0.0.0 and PORT. Missing DATABASE_URL stops startup to protect financial data from ephemeral disk loss. Health returns 503 when the schema is absent or unavailable.
4. Configure Clerk and the optional Dahl API as described in [CLERK.md](CLERK.md). Set EXPO_PUBLIC_PENNY_SERVER on the mobile build host to the published HTTPS service origin. Local `npm start` still runs Expo. For local backend testing use `npm run server`.
5. Run `npm test` and `npm run build`. For PostgreSQL integration tests use a fresh disposable database named penny_test_* only. Apply the migration to that database and set PENNY_TEST_DATABASE_URL to its connection string before running `node --test cloud.test.mjs`. Tests write synthetic accounts and expect an empty database.

## Optional server

The app can use a self-hosted Node service. No production host or provider credentials are included. This implementation uses Node SQLite and SMTP. Supabase remains a possible later deployment choice. Set the following on the **server only**.

| Variable | Use |
| --- | --- |
| `PENNY_DB` | Persistent SQLite filename, defaults to penny.sqlite |
| `PORT` | Loopback port, defaults to 3030 |
| `SMTP_URL`, `MAIL_FROM` | Trusted SMTP transport URL and sender for verification and password reset codes |
| `WEB_ORIGIN` | Exact allowed web origin if using a web client |
| `CLERK_SECRET_KEY`, `CLERK_ISSUER` | Clerk backend secret and exact HTTPS issuer for the same instance |
| `DAHL_API_KEY` | Optional Dahl credential for MiniMaxAI/MiniMax-M2.7. Leave AI_KEY unset when using Dahl. |
| `AI_ENDPOINT`, `AI_KEY`, `AI_MODEL` | Optional HTTPS chat completions endpoint, server secret and model |

Run `npm run server` behind a TLS reverse proxy with rate limits. Protect the database and backups with encrypted disk storage and restricted access. Cloud snapshots are readable by the server operator. Use a trusted server. Set its origin in Sign in or build with `EXPO_PUBLIC_PENNY_SERVER` containing the public HTTPS origin only. Loopback HTTP is supported for local browser tests. Deployments need independent security and recovery review before handling real financial information.

Email codes expire in ten minutes. Passwords are salted and hashed with scrypt. Sessions last 30 days and are revoked on logout or password reset. Deleting an account removes the server copy and leaves the device copy. **Check cloud copy** retrieves the signed-in account’s snapshot. Uploading or downloading requires confirmation. Uploads include the checked revision. Conflicting edits require another check. After a confirmed upload or a check showing identical copies, you can enable automatic sync. While Home is active, it checks every 30 seconds, retries after interruptions and pauses on conflicting edits. Compare the snapshots and export local changes before explicitly replacing a copy. Automatic sync does not merge individual entries or run while the app is closed.

**Shared household** uses an independent monthly limit and spending ledger. Owners grant access to registered email addresses. Members open the board using the owner’s email, post purchases and refresh to see changes. Participants see shared entries and member emails. Revocation prevents future access. Account deletion removes the owned board and the deleted member’s shared purchases.

## New tools since 2.1

- **Penny’s world → Financial weather** shows the daily pace, reserve controls, recovery guidance and a hypothetical spending twin. Save Instead protects funds within a spendable account.
- **Budget → Envelopes and calendar** shows planned and actual events. Rollover applies to unused spending allocations from the activation month. It never increases income. Subscription suggestions need three similar monthly charges.
- **Add** supports a two-category split into independently editable entries. On native devices you can scan a receipt, select a photo or dictate an English expense. Review the draft before saving. Speech recognition can use an online device service. The Android scanner uses bundled Latin text recognition.
- **Money memories** links journal entries to purchases. Check-ins and memories unlock scenes. Personality affects tap reactions.
- **Settings → Currency and region** converts a purchase into the primary currency using a manual rate or a dated Frankfurter reference rate. Regional resources follow the primary currency.
- Android launchers can add Daily guide and Until payday widgets. Amounts are hidden by default. Enable figures on this device in Settings and open Penny to refresh. A launcher can retain a rendered snapshot. Avoid enabling figures on a shared phone.

Online guidance is off by default. When enabled for a visit, a question and summary go to the configured server. The AI request excludes transaction lists, merchants, notes and account identifiers. Avoid including identifying details in the question. Chat has no Penny daily quota. Provider limits and usage charges still apply. Local calculations remain visible when the provider is unavailable. The assistant has no tools to change a budget or retrieve external facts.

## Optional container deployment

Run these from the repository root with the server environment variables above configured on the host. The installer verifies the pinned mail dependency on the host before the image is built. The image contains the server and its mail dependency. Credentials stay outside the build context.

```sh
npm ci --prefix deploy --omit=dev --ignore-scripts --no-audit --no-fund
docker compose -p penny -f deploy/compose.yaml up --build -d
curl --fail http://127.0.0.1:3030/health
```

The compose service listens on host loopback. Put it behind a rate-limited HTTPS reverse proxy before connecting the app. The health endpoint checks service availability only. Verify mail delivery and coaching separately. Keep the named database volume on encrypted storage, back it up before upgrades and test recovery. Use a dedicated deployment location and restrict access to the Docker host.

## Android release

Increment the app, package and lockfile versions and Android versionCode. Push the tested commit on main and its matching version tag. GitHub Actions builds the standalone APK, signs it using the existing Paytin secrets, verifies its signature and application identity, and publishes it with a SHA-256 file. Retry an existing tag through manual dispatch. Preserve the current certificate and package ID.

### Optional ElevenLabs replies (3.2.4)

Create a permitted voice in ElevenLabs. On the Render backend only, set
`ELEVENLABS_API_KEY` (text-to-speech access) and `ELEVENLABS_VOICE_ID`
(the ID from your voice library), then redeploy. Keep secrets out of Expo
and Git. The bundled greeting is independent and never uploaded by the app.

Sign in, open Ask Penny, enable Speak replies and opt into ElevenLabs voice.
Only the reply text goes to the voice provider, including any amounts in it.
The choice resets on leaving the screen. The authenticated /v1/voice route
allows 10 attempts per UTC day per user per running process, up to 900
characters per attempt. Set a provider spending cap as restarts reset counters.
Device speech is the fallback when synthesis requests fail.

### Social sign-in (3.2.5)

Enable Google and Apple for sign-in and sign-up in Clerk social connections.
Allow the native redirect URL `com.paytin.budget://sso-callback` in the same
Clerk instance. Configure provider credentials there, never in Expo. For web,
also allow the deployed origin with path /sso-callback and serve the app at
that path. Verify both new and returning accounts on a device.

Screen review
- Sign in and registration showed infrastructure choices. Both now use the same outlined social buttons under the primary email action.
- Account & sync exposed the endpoint. The email identifies the account.
- Profile repeated account and currency entries. One grouped list separates budget currency from exchange rates.
- Privacy led back to Profile. It opens the dedicated controls directly.

### Chat and profile (3.2.6)

Deploy this revision to Render before using the new provider routes.

- ImageKit uploads use the server-only IMAGEKIT_PRIVATE_KEY. Allow private file upload, list and delete access. The backend stores a private file in /penny/avatars. The budget contains its own inline copy for offline use. Removing the local photo does not delete the remote copy. Account deletion checks for and removes the matching ImageKit file when configured.
- Use a Google OAuth client in Clerk with the Google Drive API enabled in Google Cloud. Allow the https://www.googleapis.com/auth/drive.appdata scope in OAuth consent and the existing native callback in Clerk. Connect or renew Google permissions from Profile. The server requests the linked account token through Clerk. Drive holds one manual backup per Penny identity in appDataFolder. Replacements require confirmation. A restore disables sync and retains the previous local snapshot. Independent Drive backups remain after deleting Penny. The server request limit is 4 MiB.
- Verify a real provider round trip with a disposable account before production. No Sentry configuration in this release.

Screen review
- Chat had competing settings and a single reply. A pinned composer, chronological thread and menu keep the conversation visible.
- History separates threads and offers search. Existing saved messages form one previous thread. New chats save by default unless disabled. Online guidance sends the current question and summary only.
- Profile groups photo and Drive actions with the account. Deletion is separated below the groups with explicit confirmation.
- Photo distinguishes local selection from private upload. Drive separates checking a snapshot from replacing either copy.

### Sync review (3.2.7)

- Home used fixed artwork beside PENNY. It now shows the saved profile photo, keeping the original mascot as the fallback.
- Account & sync had several equally prominent actions. The account identity and Penny Cloud comparison now come first, followed by linked services and account controls.
- Drive used the sign-in email as a proxy for storage access. Only a successful API call shows a connected state. Renewal checks the verified Google account ID, and the server selects its matching token. Deploy the updated server and app together. For Google OAuth use custom Google credentials in Clerk with Drive API enabled, the drive.appdata scope allowed and the native callback allowlisted.
- Manual export and import work independently of Drive authorization. The JSON file contains sensitive information, so only share it to a private destination. It is separate from the automatic Penny Cloud copy and the private appDataFolder snapshot.

### Ask Penny reactions (3.2.8)

Chat review found one static face for every reply and a four-week plan appearing even for a shortfall. New replies use expressive cat stickers with brief, reduced-motion-aware animation. The purchase shortcut appears only for a comfortable forecast. A local check handles recognised prices, cautions when at least half the remaining cash goes on one purchase with multiple days left, and pushes back firmly on shortfalls. It leaves the ledger untouched.

The English rules cover simple purchases, progress and a car goal dialogue. Price, current car savings and monthly deposits are separate steps. The timeline assumes a fixed price with no interest or withdrawals. Ambiguous questions may need rephrasing. The online prompt update requires deploying the corresponding server revision.

### Online chat and stickers (3.2.9)

- Ask Penny previously mixed locally written replies and online answers. The chat now asks for permission before sending the first question on a visit. It requires a signed-in session and an online response. Failed or interrupted messages can be retried in place. No offline AI replies are generated. Previously saved conversations remain readable. The server caches recent identical replies per account for the same UTC day. Eviction never prevents a new request.
- New and saved answers are cleaned for display and speech. Plain-language instructions and verified purchase and goal facts require the updated server. The local budget and forecasts still work without a network connection.
- The chat uses 13 locally redrawn finance stickers based on the supplied references. New stickers animate unless reduced motion is on. The compact Profile footer credits Stalon Wangechi above the navigation bar.
