# Penny 2.6 · Clerk and cloud activation

## What to provide

- The public Clerk publishable key for the selected Expo application and the HTTPS origin of Penny Cloud. The application ID alone cannot initialize the SDK.
- For Penny chat, provide the provider documentation, endpoint, model name, authentication header name, request and response examples with invented values, source format, data retention and limits. Enter private credentials directly in your hosting provider’s secret manager.
- Email and password with email verification are the initial sign-in methods. Decide later whether to add social providers, phone or username.

## Development

1. Authenticate on the development machine with `npx -y clerk@latest auth login`. In the project run `npx -y clerk@latest whoami --json`. Confirm the selected application is app_3NRko6IpHo8UoD9BDZVvqkv24hZ. If unlinked, run `npx -y clerk@latest link --app app_3NRko6IpHo8UoD9BDZVvqkv24hZ`. Stop if linked to another app. For missing development keys only, use `npx -y clerk@latest env pull`. Never commit environment files.
2. Enable email, password, email-code verification and password reset in Clerk. Set EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY and EXPO_PUBLIC_PENNY_SERVER on the Expo build host. Run `npx -y clerk@latest doctor` and restart Expo. Penny 2.7 defaults to the supplied Clerk development application and https://budget-app-wikg.onrender.com. These variables override the public testing defaults. Existing accounts can select Use an existing Penny account on the login screen. Use matching production settings on both sides before handling real customer data.
3. Deploy the server before enabling sync. Install locked dependencies with `npm ci --prefix deploy --omit=dev --ignore-scripts`. In the hosting environment set CLERK_SECRET_KEY and CLERK_ISSUER for that same instance. Use the exact HTTPS issuer origin without trailing slash. Set WEB_ORIGIN for the trusted web client. Keep SMTP_URL and MAIL_FROM for existing users. Run `docker compose -f deploy/compose.yaml up -d --build` behind TLS. Check /health, then test an authenticated budget request.
4. Sign up your first test user, verify the email, return after a restart, test reset and sign-out. Use a disposable test budget. Check for a cloud copy before uploading. Test explicit sync, two-device conflicts, airplane mode and guest access. Verify the original account still opens separately.
5. For production use `npx -y clerk@latest deploy status --mode agent` and follow the indicated steps. Set only the two EXPO_PUBLIC values as GitHub Actions repository variables and build a new signed release. These values are embedded at build time. Never put a secret into Expo or the APK.

## Data and rollout

Native SQLCipher holds the local ledger. Penny Cloud uses Neon Postgres when DATABASE_URL is set. Follow the Render setup in README.md first. Self-hosted deployments can also use SQLite with a persistent ledger volume and one writer. Use encrypted disks and encrypted scheduled SQLite backups. Verify restoration on an isolated volume before rollout. Clerk manages identities. The API verifies the token, issuer, session and primary email. It maps issuer and subject to the existing database model. A conflicting email or changed address pauses access for manual review.

No live users have been imported. Keep existing sessions and password flows available. Before a future cutover, back up the database, verify ownership, preserve external IDs, check password hash compatibility and require a reset if necessary. Test a small cohort before retiring old sessions. Existing SQLite data requires a separate verified import before switching stores.

## Penny guidance

Set DAHL_API_KEY only in the hosting secret manager. Restart Penny Cloud after rotating keys. This selects MiniMaxAI/MiniMax-M2.7 at https://inference.dahl.global/v1/chat/completions. The server rejects simultaneous DAHL_API_KEY and AI_KEY configuration. With a disposable budget, sign in, enable online guidance for the visit and ask a question. Confirm the answer appears under Online guidance and that disabling consent keeps the next question offline.

For a different provider, unset DAHL_API_KEY. AI_ENDPOINT, AI_MODEL and AI_KEY belong on the server. The current adapter expects OpenAI-compatible chat completions. The app can use offline calculations without these settings. Test consent and inspect synthetic requests for only the approved summary before enabling an external provider. Keep external factual research disabled until sources are supported. The model cannot authorize ledger changes.
