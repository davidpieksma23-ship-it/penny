export const effective = "29 December 2026";
const contact =
  "For privacy requests or questions about these terms, email Penny at keeystanley@gmail.com. Use a private message. Never send passwords, verification codes, statements or your budget file.";
export const documents = {
  privacy: {
    title: "Privacy Policy",
    summary:
      "You can budget as a guest. Signing in lets Penny back up your budget and restore it on another device. Online features share information as explained below.",
    sections: [
      [
        "Penny Guard",
        "Commitment rules, your nominated partner’s email and emergency unlock reasons are stored with your budget and can sync to Penny Cloud. Share your request code and account email only with your chosen partner. Approval does not provide access to balances. Payment shortcuts use launchable apps on this phone. The app list stays on this device. Penny does not read payment screens or control other apps.",
      ],
      [
        "What Penny stores",
        "Penny uses the details you enter to build your plan, calculate daily spending and show reminders. These may include your name, email, photo, currency, accounts, balances, transactions, goals, debts, bills, notes, reflections, chat history and preferences.",
      ],
      [
        "Spending replay and WhatsApp",
        "When you record a current transaction online or receive a fresh payment alert while Penny is open and grant foreground location access, Penny can attach your device’s location at entry time. Disable automatic pins in purchase details or revoke device permission. Pins and times sync with your budget. Viewing a pin shares coordinates and your IP with Google Maps. Animated routes request street tiles from OpenStreetMap. Store searches use the device geocoder. WhatsApp drafts share the recipient number and selected summary with WhatsApp. A linked Penny Business chat receives messages and your sender number through Meta. Penny stores a keyed phone identifier, link expiry, time zone and temporary message identifiers to prevent duplicate entries. Commands can save transactions directly to your cloud budget and return financial details to that chat. Send STOP or disconnect in Penny to unlink. Copies in WhatsApp remain under your control there.",
      ],
      [
        "Your device and account",
        "The Android app encrypts its local budget database and keeps the key in device storage protected by the operating system. The web version uses browser storage. Guest budgets can be lost if you uninstall or clear storage. Optional device unlock uses the system prompt. Penny does not receive your fingerprint or face template.",
      ],
      [
        "Cloud backup and sign-in",
        "Clerk handles account authentication, including linked Google or Apple sign-in. Penny uses verified account identifiers and session information to match your budget. With sync enabled, the budget travels over HTTPS to Penny Cloud on Render and is stored in Neon PostgreSQL. The server can read the backup. Check for backup confirmation before changing devices. Pausing sync leaves existing cloud copies in place.",
      ],
      [
        "Payment alerts and reminders",
        "If you enable Android notification access, Penny can read notification content. It checks supported payment alerts, including SMS previews, on your device and keeps drafts locally until review or clearing. Optional incoming SMS access lets Penny process new messages from supported mobile money senders on this phone, including when closed. It does not read the inbox or store raw message text. With separate background location permission, Penny can attach a recent precise device location at payment time even when closed. Optional smart categories check movement once about a minute later. The phone retains the distance in the draft, not the second coordinates. Android’s location provider may receive the payment coordinates to identify a nearby place. Opening a map shares the area with OpenStreetMap or the pin with Google Maps. Turn these options off in Transaction alerts or revoke permissions in Android settings. Entries you approve can sync with your budget. Revoke notification access in Android settings. Optional automatic recording compares new M-PESA, Ziidi, M-Shwari and KCB M-PESA receipts against your linked balances. Matching entries and reported balances can sync to your budget. Transaction previews may show amounts, balances and names. Hide them in Transaction alerts. Android controls lock-screen visibility. Reminders and widgets may display financial details on your device.",
      ],
      [
        "Photos, speech and AI",
        "Camera and photo access let you scan receipts or select images. Rollover screenshots are displayed locally during review. Penny does not send them to AI or include them in your budget backup. A missing expense you choose to record will sync like other entries. Uploaded chat images and profile photos may be stored through ImageKit. When you use Ask Penny, your message, recent conversation, relevant budget details and any submitted image may go to an AI provider such as Xkiro or Dahl. Budget templates send your goal, planning amount, category limits, spending totals and unpaid bill total to the AI provider. Public searches use general budgeting terms only. Your device’s speech service may process microphone audio. Online read-aloud may send reply text to ElevenLabs. Avoid including secrets or unnecessary personal details.",
      ],
      [
        "Sharing and optional services",
        "Household members can see details you share, such as shared expenses. If you authorize Google Drive, Penny can save and retrieve a separate budget backup in its app data folder. Icon searches may contact Iconify. Network providers may receive IP addresses and request details. Exported CSV and JSON files are unencrypted.",
      ],
      [
        "Why information is processed",
        "Penny uses information to provide requested features, maintain account security, diagnose failures and meet legal duties. Where applicable, the grounds are providing the service, your consent, legitimate interests in reliability and security, and legal obligations. Providers may process data outside your country. Their own policies may apply to services you use directly.",
      ],
      [
        "Retention and deletion",
        "Penny keeps your cloud budget while your account remains open. To request permanent deletion, go to Profile → Account & privacy → Account & sync → Delete account and confirm. This removes active Penny account records and associated cloud data. Uninstalling alone leaves the account open. Copies on other devices, files you exported, information others saved and separate Drive backups may remain. Delete those separately. Provider backups and security logs may persist for their retention periods or as required by law.",
      ],
      [
        "Your choices and rights",
        "Review or correct entries in the app, export a copy, manage sync and withdraw optional permissions in device settings. Depending on local law, you may also request access, correction, erasure, portability or limits on processing, object to processing or complain to your data protection authority. We may need to verify your identity before responding.",
      ],
      [
        "Children and updates",
        "Penny is intended for people who can lawfully use the service. If a child has provided personal data without required permission, contact the developer. Changes to this policy will appear here with a new effective date.",
      ],
      ["Contact Penny", contact],
    ],
  },
  terms: {
    title: "Terms & Conditions",
    summary:
      "Penny helps you plan and track money. You control your accounts and decide whether to act on a suggestion.",
    sections: [
      [
        "Using Penny",
        "These terms govern your use of Penny, including guest mode and Penny Cloud. By using Penny you agree to these terms. Use the service only if you can legally agree or have any required permission from a parent or guardian. If you disagree, do not use Penny.",
      ],
      [
        "Your account",
        "Provide accurate information, keep sign-in details and your device secure, and report suspected unauthorized access. Use only accounts and financial information you have permission to manage. You are responsible for the instructions and entries you confirm.",
      ],
      [
        "Planning and payments",
        "Penny is a budgeting tool. It does not hold deposits, pay bills, move money between banks, cancel subscriptions or lend money. Recording a transfer or releasing protected savings changes your plan or records only. Complete real payments and transfers through your financial provider.",
      ],
      [
        "Estimates and AI",
        "Daily guides, reminders, savings suggestions and forecasts depend on your records and assumptions. AI can make mistakes and alerts may arrive late or fail. Check balances, payment dates and calculations independently. Penny does not provide personalized investment, tax or legal advice.",
      ],
      [
        "Your data and sharing",
        "You retain your rights to your content. You authorize Penny and its providers to store, process and display it as needed for the features you use. Respect the privacy of others when importing receipts, sharing expenses or sending images. The Privacy Policy explains the data involved.",
      ],
      [
        "Backups and availability",
        "Cloud sync requires connectivity and may be interrupted. Keep a secure copy of important records and check backup status before removing the app. Third-party services may have separate terms or costs. Features may change or become unavailable.",
      ],
      [
        "Fair use and ownership",
        "You may use Penny for your own budgeting. Penny and its licensors retain rights to the software, artwork and branding. Do not misuse another person’s account, interfere with the service, bypass access controls or distribute the app without authorization, except as allowed by law or applicable licenses.",
      ],
      [
        "Ending use",
        "You may stop using Penny or delete your account in Account & sync. Export anything you need first. Permanent deletion cannot be undone. Access may be restricted to prevent abuse, protect users or comply with the law.",
      ],
      [
        "Responsibility and legal rights",
        "To the extent permitted by law, Penny does not guarantee uninterrupted operation or a particular financial result. Nothing in these terms excludes liability that cannot legally be excluded or limits mandatory consumer rights.",
      ],
      [
        "Changes and questions",
        "Revised terms will appear here with a new effective date. Where required, changes will be subject to notice or consent. " +
          contact,
      ],
    ],
  },
};
