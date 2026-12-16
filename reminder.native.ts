import * as N from "expo-notifications";
import { Platform } from "react-native";

export async function permit() {
  if (Platform.OS === "android")
    await N.setNotificationChannelAsync("commitments", {
      name: "Penny reminders",
      importance: N.AndroidImportance.DEFAULT,
    });
  return (await N.requestPermissionsAsync()).granted;
}
type Reminder = { date: string; body: string };
let queue = Promise.resolve();
export function reminders(list: Reminder[], hour: number) {
  queue = queue
    .catch(() => {})
    .then(async () => {
      await N.cancelAllScheduledNotificationsAsync();
      for (const { date, body } of list.slice(0, 60)) {
        const at = new Date(date + "T00:00:00");
        at.setHours(hour);
        if (at.getTime() > Date.now())
          await N.scheduleNotificationAsync({
            content: {
              title: "Penny",
              body,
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
