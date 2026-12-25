import * as N from "expo-notifications";
import { Platform } from "react-native";

N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});
async function channel() {
  if (Platform.OS !== "android") return true;
  const c = await N.setNotificationChannelAsync("commitments", {
    name: "Penny reminders",
    importance: N.AndroidImportance.DEFAULT,
  });
  return c?.importance !== N.AndroidImportance.NONE;
}
export async function permit() {
  return (await channel()) && (await N.requestPermissionsAsync()).granted;
}
export async function testAlert() {
  if (!(await permit())) throw Error("Permission denied");
  await N.scheduleNotificationAsync({
    content: {
      title: "Penny",
      body: "Psst… it’s Penny! Your reminders are ready. 💌",
      sound: "default",
    },
    trigger: Platform.OS === "android" ? { channelId: "commitments" } : null,
  });
}
type Reminder = { date: string; body: string; bill?: boolean };
let queue = Promise.resolve("");
export function reminders(list: Reminder[], hour: number, minute = 0) {
  queue = queue
    .catch(() => "")
    .then(async () => {
      const allowed =
        (await channel()) && (await N.getPermissionsAsync()).granted;
      await N.cancelAllScheduledNotificationsAsync();
      if (!allowed)
        return "Notifications blocked. Allow Penny and its reminder channel in phone settings.";
      const bills = new Map<string, Date>();
      let count = 0;
      for (const { date, body, bill } of list) {
        const at = new Date(date + "T00:00:00");
        at.setHours(hour, minute);
        if (at.getTime() <= Date.now()) continue;
        if (count >= 60) break;
        const id = await N.scheduleNotificationAsync({
          content: { title: "With love, Penny 🐾", body, sound: "default" },
          trigger: {
            type: N.SchedulableTriggerInputTypes.DATE,
            date: at,
            channelId: "commitments",
          },
        });
        if (bill) bills.set(id, at);
        count++;
      }
      if (!bills.size)
        return list.some((r) => r.bill)
          ? "No upcoming alert in the current schedule. Check your due date and time."
          : "Bill alerts on. No pending bills in the next six months.";
      const pending = new Set(
        (await N.getAllScheduledNotificationsAsync()).map((n) => n.identifier),
      );
      const verified = [...bills].filter(([id]) => pending.has(id));
      if (!verified.length) throw Error("No confirmed reminders");
      return "Bill alerts scheduled · Next " + verified[0][1].toLocaleString();
    });
  return queue;
}
