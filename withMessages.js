const {
  withMainApplication,
  withAndroidManifest,
  withDangerousMod,
} = require("expo/config-plugins");
const fs = require("fs"),
  path = require("path");
module.exports = (config) => {
  withMainApplication(config, (c) => {
    const file = c.modResults,
      anchor = "PackageList(this).packages.apply {";
    if (!file.contents.includes(anchor)) throw Error("Missing package list");
    if (!file.contents.includes("PennyMessagesPackage()"))
      file.contents = file.contents.replace(
        anchor,
        anchor + "\n              add(PennyMessagesPackage())",
      );
    return c;
  });
  withAndroidManifest(config, (c) => {
    const queries = (c.modResults.manifest.queries ||= [{}]);
    if (!queries.length) queries.push({});
    const intents = (queries[0].intent ||= []);
    if (
      !intents.some((i) =>
        i.category?.some(
          (v) => v.$["android:name"] === "android.intent.category.LAUNCHER",
        ),
      )
    )
      intents.push({
        action: [{ $: { "android:name": "android.intent.action.MAIN" } }],
        category: [
          { $: { "android:name": "android.intent.category.LAUNCHER" } },
        ],
      });
    const app = c.modResults.manifest.application[0];
    app.receiver = (app.receiver || []).filter(
      (r) => r.$["android:name"] !== ".PennySms",
    );
    app.receiver.push({
      $: {
        "android:name": ".PennySms",
        "android:exported": "true",
        "android:permission": "android.permission.BROADCAST_SMS",
      },
      "intent-filter": [
        {
          action: [
            {
              $: { "android:name": "android.provider.Telephony.SMS_RECEIVED" },
            },
          ],
        },
      ],
    });
    app.activity = app.activity.filter(
      (a) => a.$["android:name"] !== ".PennyAmount",
    );
    app.activity.push({
      $: {
        "android:name": ".PennyAmount",
        "android:label": "Check with Penny",
        "android:exported": "true",
        "android:excludeFromRecents": "true",
        "android:noHistory": "true",
        "android:theme":
          "@android:style/Theme.Material.Light.Dialog.NoActionBar",
      },
      "intent-filter": [
        {
          action: [
            { $: { "android:name": "android.intent.action.PROCESS_TEXT" } },
          ],
          category: [
            { $: { "android:name": "android.intent.category.DEFAULT" } },
          ],
          data: [{ $: { "android:mimeType": "text/plain" } }],
        },
      ],
    });
    app.service = (app.service || []).filter(
      (a) => a.$["android:name"] !== ".PennyGuardTile",
    );
    app.service.push({
      $: {
        "android:name": ".PennyGuardTile",
        "android:label": "Check amount",
        "android:icon": "@android:drawable/ic_dialog_info",
        "android:permission": "android.permission.BIND_QUICK_SETTINGS_TILE",
        "android:exported": "true",
      },
      "intent-filter": [
        {
          action: [
            {
              $: {
                "android:name": "android.service.quicksettings.action.QS_TILE",
              },
            },
          ],
        },
      ],
    });
    const main = app.activity.find(
      (a) => a.$["android:name"] === ".MainActivity",
    );
    const filters = (main["intent-filter"] ||= []);
    if (
      !filters.some((f) =>
        f.action?.some(
          (a) => a.$["android:name"] === "android.intent.action.SEND",
        ),
      )
    )
      filters.push({
        action: [{ $: { "android:name": "android.intent.action.SEND" } }],
        category: [
          { $: { "android:name": "android.intent.category.DEFAULT" } },
        ],
        data: [{ $: { "android:mimeType": "text/plain" } }],
      });
    app.service = (app.service || []).filter(
      (s) => s.$["android:name"] !== ".PennyListener",
    );
    app.service.push({
      $: {
        "android:name": ".PennyListener",
        "android:exported": "false",
        "android:label": "Penny transaction review",
        "android:permission":
          "android.permission.BIND_NOTIFICATION_LISTENER_SERVICE",
      },
      "intent-filter": [
        {
          action: [
            {
              $: {
                "android:name":
                  "android.service.notification.NotificationListenerService",
              },
            },
          ],
        },
      ],
    });
    return c;
  });
  return withDangerousMod(config, [
    "android",
    async (c) => {
      const dest = path.join(
        c.modRequest.platformProjectRoot,
        "app/src/main/java/com/paytin/budget",
      );
      fs.mkdirSync(dest, { recursive: true });
      for (const n of fs.readdirSync(path.join(__dirname, "native")))
        fs.copyFileSync(path.join(__dirname, "native", n), path.join(dest, n));
      return c;
    },
  ]);
};
