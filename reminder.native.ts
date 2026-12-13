import * as N from "expo-notifications";
import { Platform } from "react-native";

export async function permit() {
  if (Platform.OS === "android")
    await N.setNotificationChannelAsync("commitments", {
      name: "Bill reminders",
      importance: N.AndroidImportance.DEFAULT,
    });
  return (await N.requestPermissionsAsync()).granted;
}
type Reminder = { date: string };
let queue = Promise.resolve();
export function reminders(list: Reminder[], hour: number) {
  queue = queue
    .catch(() => {})
    .then(async () => {
      await N.cancelAllScheduledNotificationsAsync();
      for (const { date } of list.slice(0, 48)) {
        const at = new Date(date + "T00:00:00");
        at.setHours(hour);
        if (at.getTime() > Date.now())
          await N.scheduleNotificationAsync({
            content: {
              title: "Penny",
              body: "A bill is due today. Open Penny to review it.",
            },
            trigger: {
              type: N.SchedulableTriggerInputTypes.DATE,
              date: at,
              channelId: "commitments",
            },
          });
      }
    });
  return queue;
}
