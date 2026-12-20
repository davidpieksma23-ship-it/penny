# Penny on WhatsApp

Penny needs one Meta WhatsApp Business Platform sender. Customers can chat from their existing personal numbers. No customer access token goes in the app.

## Activate on Render

Configure these service secrets through Render’s Environment page. Keep values out of Git, screenshots, links and chat.

- `WA_APP_SECRET` is the Meta app secret used for webhook signatures.
- `WA_ACCESS_TOKEN` is the server token with WhatsApp messaging permission for this number.
- `WA_PHONE_ID` is Meta’s numeric phone number ID.
- `WA_NUMBER` is the dedicated sender’s international number, digits only.
- `WA_VERIFY_TOKEN` is a long, randomly generated verification string shared with the Meta webhook configuration.

After deploying, check the whatsapp flag at /health. It checks configuration presence only. Configure the callback at https://budget-app-wikg.onrender.com/v1/whatsapp/webhook with the verification string and subscribe to messages on the WhatsApp Business account. The database role needs permission to create the two link and receipt tables in the penny schema on first use. Exercise a test number before enabling for customers.

## Link and test

Sign in, sync the budget, then open Profile → Account & privacy → WhatsApp. Enter your own international number and send the prepared single-use code from that same number to Penny. It expires after ten minutes. Never send someone else’s code. Anyone with access to your linked WhatsApp can record entries and see account names and spending guidance. Send STOP to unlink. Reconnect after 90 days or when changing time zones.

Use LIST to see account and category names. Examples with a Checking account and Groceries category include

- Spend 350 at Market for Groceries from Checking
- Spend 350 on Groceries from Checking
- Income 2000 from Client to Checking
- SAFE

Commands record immediately in the synced budget currency. Use keyboard dictation for voice input. Audio messages, arbitrary instructions, actual bank transfers and phone GPS access are unsupported. The transaction date and time follow the message timestamp in the time zone captured during linking. The phone syncs on its next connected refresh. Resolve conflicting edits in Account & sync.

If a confirmation is missing, check Spending before sending a new message. Retries of the same WhatsApp message ID cannot post twice, but a newly sent message has a new ID.
