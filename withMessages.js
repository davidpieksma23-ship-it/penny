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
    const app = c.modResults.manifest.application[0];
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
