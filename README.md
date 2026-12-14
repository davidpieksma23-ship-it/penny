# Penny Cloud

This repository contains the authentication and database service. Use Node 24 and run `npm ci`, `npm run build`, `npm test`, then `npm start`. The health check at `GET /health` queries the database. Render supplies PORT and requires DATABASE_URL.

## Storage

Use a pooled Neon DATABASE_URL with TLS for requests. For a new database, set DATABASE_URL_UNPOOLED to a direct connection and run `npm run migrate` to create the penny schema. This does not import existing records. Outside Render the server can use a persistent SQLite file at PENNY_DB. Tests default to in-memory SQLite. Only use PENNY_TEST_DATABASE_URL with a disposable PostgreSQL database named penny_test_*.

## Authentication

Set CLERK_ISSUER and CLERK_SECRET_KEY on the server. The API checks Clerk sessions, verified email and stable account identity. Existing email accounts use SMTP_URL and MAIL_FROM for verification and recovery. Set WEB_ORIGIN for trusted browser clients.

The headless clerkAuth.js helper accepts Clerk SDK sign-in and sign-up resources. publicConfig.js contains public testing defaults. Keep private credentials in the hosting environment. Existing AI provider settings can stay there for future use. This service no longer sends requests to AI providers.

Authenticated budget and household endpoints remain available for existing stored data. No application screens or mobile builds are included.
