import React, { useState, useEffect, useRef } from "react";
import { View, StatusBar, Platform, Keyboard } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer, useNavigation } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useReducedMotion } from "react-native-reanimated";
import { useFonts } from "expo-font";
import { RobotoCondensed_700Bold } from "@expo-google-fonts/roboto-condensed/700Bold";
import { Manrope_500Medium } from "@expo-google-fonts/manrope/500Medium";
import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk/700Bold";
import * as Haptics from "expo-haptics";
import Store from "@react-native-async-storage/async-storage";
import { Check } from "lucide-react-native";
import { Context, T, Row, Sheet, s, mint, Calendar, white } from "./ui";
import {
  blank,
  migrate,
  example,
  iso,
  fmt,
  ledger,
  shift,
  monthName,
  pad,
} from "./data";
import { Welcome, Auth, Income, Plan, Ready } from "./Setup";
import {
  Home,
  Budget,
  Category,
  Move,
  Activity,
  Entry,
  Details,
  Bills,
} from "./Budget";
import {
  Goals,
  GoalForm,
  Goal,
  Deposit,
  Insights,
  Report,
  Notifications,
  Settings,
} from "./More";
const pages = {
  Welcome,
  Auth,
  Income,
  Plan,
  Ready,
  Home,
  Budget,
  Category,
  Move,
  Activity,
  Entry,
  Details,
  Bills,
  Goals,
  GoalForm,
  Goal,
  Deposit,
  Insights,
  Report,
  Notifications,
  Settings,
};
const Stack = createNativeStackNavigator(),
  key = "penny:2";
function Screen({ route, navigation }) {
  const app = React.useContext(Context),
    Page = pages[route.name];
  return (
    <Context.Provider
      value={{
        ...app,
        nav: navigation,
        p: route.params || {},
        go: (name, params) => navigation.push(name, params),
        reset: (name) => navigation.reset({ index: 0, routes: [{ name }] }),
      }}
    >
      <Page />
    </Context.Provider>
  );
}
export default function App() {
  const [fonts, fontError] = useFonts({
    Title: RobotoCondensed_700Bold,
    Body: Manrope_500Medium,
    Display: SpaceGrotesk_700Bold,
  });
  const [user, setUser] = useState(),
    [sample, setSample] = useState(example),
    [demo, setDemo] = useState(false),
    [m, month] = useState(iso().slice(0, 7)),
    [modal, popup] = useState(null),
    [error, warn] = useState(""),
    [undo, deleted] = useState(null);
  const reduced = useReducedMotion(),
    queue = useRef(Promise.resolve());
  useEffect(() => {
    Store.multiGet([key, "paytin:1"])
      .then(([[, v], [, old]]) =>
        setUser(v ? JSON.parse(v) : old ? migrate(JSON.parse(old)) : null),
      )
      .catch(() => warn("Unable to read saved data. Reopen Penny."));
  }, []);
  const db = demo ? sample : user || blank(),
    today = demo ? "2026-12-13" : iso(),
    now = today.slice(0, 7),
    L = ledger(db, m, today);
  function save(changes) {
    const next = { ...db, ...changes };
    if (demo) setSample(next);
    else {
      setUser(next);
      queue.current = queue.current
        .then(() => Store.setItem(key, JSON.stringify(next)))
        .catch(() => warn("Changes could not be saved on this device."));
    }
    if (Platform.OS !== "web")
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
  }
  function begin(isDemo) {
    setDemo(isDemo);
    month(isDemo ? "2026-12" : iso().slice(0, 7));
    deleted(null);
    if (isDemo) setSample(example());
  }
  const money = (v, full) => fmt(v, db.currency, !!full);
  function choose(title, items, selected, apply) {
    Keyboard.dismiss();
    popup({ title, items, selected, apply });
  }
  function when(title, selected, apply, until) {
    Keyboard.dismiss();
    popup({ title, selected, apply, until, calendar: true });
  }
  function monthPicker() {
    const values = Array.from({ length: 24 }, (_, i) => shift(now, -i));
    choose(
      "Choose month",
      values.map((x) => monthName(x, true)),
      values.indexOf(m),
      (i) => month(values[i]),
    );
  }
  function restore() {
    if (undo) {
      save({ rows: [undo, ...db.rows] });
      deleted(null);
    }
  }
  const pick = (i) => {
    popup(null);
    modal.apply(i);
  };
  if (fontError || (!user && error && user === undefined))
    return (
      <View style={[s.fill, s.center]}>
        <T>{error || "Unable to load fonts."}</T>
      </View>
    );
  if (!fonts || user === undefined)
    return <View style={[s.fill, { backgroundColor: mint }]} />;
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <Context.Provider
        value={{
          user,
          demo,
          db,
          m,
          L,
          today,
          now,
          save,
          begin,
          money,
          choose,
          when,
          month,
          monthPicker,
          undo,
          deleted,
          restore,
          clearUndo: () => deleted(null),
        }}
      >
        {error && <T>{error}</T>}
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animation: reduced ? "none" : "default",
              contentStyle: { backgroundColor: mint },
            }}
          >
            {Object.keys(pages).map((name) => (
              <Stack.Screen key={name} name={name} component={Screen} />
            ))}
          </Stack.Navigator>
        </NavigationContainer>
        {modal && (
          <Sheet title={modal.title} close={() => popup(null)}>
            {modal.calendar ? (
              <View style={s.panel}>
                <Calendar
                  m={m}
                  choose={pick}
                  selected={modal.selected}
                  until={modal.until}
                />
              </View>
            ) : (
              modal.items.map((v, i) => (
                <Row
                  key={i}
                  title={v}
                  icon={i === modal.selected ? Check : null}
                  arrow={false}
                  press={() => pick(i)}
                />
              ))
            )}
          </Sheet>
        )}
      </Context.Provider>
    </SafeAreaProvider>
  );
}
