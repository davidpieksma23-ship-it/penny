import { espressoScreens } from "./Espresso";
import { PennyGuard } from "./PennyGuard";
import { blocked, popupPlan } from "./guardLogic";
import { currencies } from "./currencies";
import { CurrencyPicker } from "./CurrencyPicker";
import { RateMonitor } from "./SavingsRate";
import { Templates } from "./Templates";
import { resolveTheme } from "./palettes";
import { processInbox } from "./mobileLedger";
import { Launch } from "./Launch";
import { SavingsJar } from "./MoneyMotion";
import { Choices } from "./AccountPicker";
import { saved } from "./data";
import { Arrive } from "./Motion";
import { linkedDebts } from "./wallet";
import { AccountView } from "./AccountView";
import { activeTab, backDistance } from "./tasks";
import { FundsSheet } from "./FundsSheet";
import { attachPoint, capturePoint, stampNew } from "./purchaseCapture";
import * as Network from "expo-network";
import * as Location from "expo-location";
import { Legal } from "./LegalScreens";
import { AccountDeleted } from "./DeleteAccount";
import { Help } from "./Help";
import { receiptTarget } from "./receiptLogic";
import { Advisor } from "./Advisor";
import { Portrait } from "./Portrait";
import { edition } from "./Edition";
import { planningScreens } from "./Planning";
import { Identity } from "./Identity";
import { Backup } from "./Backup";
import { Reflection } from "./Reflection";
import { remindersFor } from "./routines";
import { Trends } from "./Trends";
import { updateWidgets } from "./Widget";
import { Household } from "./Household";
import { useSync } from "./sync";
import { Memories } from "./Memories";
import { Envelopes, Rollover } from "./Envelopes";
import { Coach } from "./Coach";
import { Briefing, Studio, Closet, Timeline, Wishes, Wrapped } from "./Life";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { reminders } from "./reminder";
import { Debts } from "./Debts";
import React, { useState, useEffect, useRef } from "react";
import {
  View,
  StatusBar,
  NativeModules,
  Platform,
  Keyboard,
  DeviceEventEmitter,
  Linking,
  AppState,
  useColorScheme,
} from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { NavigationContainer, StackActions } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useReducedMotion } from "react-native-reanimated";
import { useFonts } from "expo-font";
import { Outfit_800ExtraBold } from "@expo-google-fonts/outfit/800ExtraBold";
import { Outfit_600SemiBold } from "@expo-google-fonts/outfit/600SemiBold";

import * as Haptics from "expo-haptics";
import { loadBudget, get, put } from "./storage";
import { encode, insufficientFunds } from "./wallet";
import { Auth, Lock, Security } from "./Account";
import { Wallets, Forecast, Companion, Preferences, ImportCSV } from "./Tools";
import { Check } from "lucide-react-native";
import { Context, theme, T, Row, Sheet, s, mint, Calendar } from "./ui";
import { MonthPicker } from "./MonthPicker";
import { blank, example, iso, fmt, ledger } from "./data";
import {
  Welcome,
  Personal,
  Priorities,
  Opening,
  Income,
  Plan,
  Ready,
} from "./Setup";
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
import { depthPages } from "./Depth";
import { Replay, WhatsApp } from "./Replay";
const guardPermit = Symbol("Penny Guard");
const pages = {
  PennyGuard,
  Templates,
  AccountView,
  Replay,
  WhatsApp,
  Portrait,
  ...depthPages,
  CheckIn: Goal,
  Directory: edition.Directory,
  Help,
  ...planningScreens,
  Briefing,
  Studio,
  Coach,
  Trends,
  Reflection,
  Backup,
  Household,
  Memories,
  Envelopes,
  Rollover,
  Closet,
  Timeline,
  Wishes,
  Wrapped,
  Welcome,
  Personal,
  Priorities,
  Opening,
  Debts,
  Wallets,
  Forecast,
  Companion,
  Advisor,
  Preferences,
  ImportCSV,
  Security,
  Auth,
  AccountDeleted,
  Legal,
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
const Stack = createNativeStackNavigator();
function Screen({ route, navigation }) {
  const app = React.useContext(Context),
    Page =
      (app.appearance.id === "espresso" &&
        !app.tour &&
        !Object.keys(route.params || {}).length &&
        espressoScreens[route.name]) ||
      (!route.params?.detail &&
        !route.params?.section &&
        edition[route.name]) ||
      pages[route.name];
  return (
    <Context.Provider
      value={{
        ...app,
        nav: navigation,
        p: route.params || {},
        active: activeTab(navigation.getState().routes),
        switchTab: (name) => {
          if (route.name === name && !Object.keys(route.params || {}).length)
            return;
          if (name === "Entry" && route.name === "Entry") return;
          if (name === "Entry") return navigation.push(name);
          app.month(app.now);
          const routes =
            name === "Home" ? [{ name }] : [{ name: "Home" }, { name }];
          navigation.reset({ routes, index: routes.length - 1 });
        },
        go: (name, params) => {
          if (name === "Bills" && params?.alerts) {
            name = "Preferences";
            params = { reminders: true };
          }
          const distance = backDistance(
            navigation.getState().routes,
            name,
            params,
          );
          if (distance > 0) return navigation.pop(distance);
          if (distance < 0) navigation.push(name, params);
        },
        reset: (name) => navigation.reset({ index: 0, routes: [{ name }] }),
      }}
    >
      <Page />
    </Context.Provider>
  );
}
export default function App() {
  return (
    <Identity>
      <BudgetApp />
    </Identity>
  );
}
function BudgetApp() {
  const [launched, setLaunched] = useState(false);
  const [fonts, fontError] = useFonts({
    Title: require("@expo-google-fonts/fredoka/700Bold/Fredoka_700Bold.ttf"),
    Body: Outfit_600SemiBold,
  });
  const [tour, showTour] = useState(false);
  const [receipt, acknowledge] = useState(null);
  useEffect(() => {
    if (!receipt) return;
    const timer = setTimeout(
      () => acknowledge(null),
      receipt.detail ? 4000 : receipt.jar ? 2400 : 1800,
    );
    return () => clearTimeout(timer);
  }, [receipt]);
  const [user, setUser] = useState(),
    [sample, setSample] = useState(example),
    [demo, setDemo] = useState(false),
    [m, month] = useState(iso().slice(0, 7)),
    [modal, popup] = useState(null),
    [error, warn] = useState(""),
    [undo, deleted] = useState(null);
  const reduced = useReducedMotion(),
    queue = useRef(Promise.resolve());
  const [billStatus, reportBills] = useState(""),
    [alertRun, refresh] = useState(0);
  const refreshAlerts = () => refresh((n) => n + 1);
  const [hour, setHour] = useState(new Date().getHours());
  const [draft, setDraft] = useState(null),
    [locked, lock] = useState(false),
    [guard, guarded] = useState(false),
    [date, setDate] = useState(iso());
  const [inAuth, setInAuth] = useState(false);
  const [home, atHome] = useState(true);
  const navigationRef = useRef(null);
  const [reviewRequested, requestReview] = useState(false);
  const [ready, setReady] = useState(false);
  const [shared, receive] = useState("");
  useEffect(() => {
    const active = (state) =>
      NativeModules.PennyMessages?.foregroundPins?.(
        state === "active" &&
          !!user &&
          !demo &&
          !locked &&
          user.autoPins !== false,
      );
    active(AppState.currentState);
    const sub = AppState.addEventListener("change", active);
    return () => {
      sub.remove();
      active("background");
    };
  }, [!!user, user?.autoPins, locked, demo]);
  useEffect(() => {
    if (user?.autoPins === false)
      NativeModules.PennyMessages?.disablePins?.().catch(() => {});
  }, [user?.autoPins]);
  useEffect(() => {
    if (Platform.OS !== "android" || !NativeModules.PennyMessages?.sharedText)
      return;
    const sub = DeviceEventEmitter.addListener("PennySharedText", receive);
    NativeModules.PennyMessages.sharedText()
      .then((v) => {
        if (v) receive(v);
      })
      .catch(() => {});
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (
      !ready ||
      !shared ||
      locked ||
      !user ||
      inAuth ||
      demo ||
      !navigationRef.current?.isReady()
    )
      return;
    navigationRef.current.dispatch(StackActions.push("WhatsApp", { shared }));
    receive("");
  }, [ready, shared, locked, user, inAuth, demo]);
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const open = (url) => {
      const id = receiptTarget(url);
      if (id) requestReview(id);
    };
    Linking.getInitialURL()
      .then(open)
      .catch(() => {});
    const instant = DeviceEventEmitter.addListener("PennyTransaction", (id) => {
      if (
        AppState.currentState === "active" &&
        !currentBudget.current?.mobileLedger &&
        navigationRef.current?.getCurrentRoute()?.name === "Home"
      )
        requestReview(id || true);
    });
    const sub = Linking.addEventListener("url", (e) => open(e.url));
    return () => {
      instant.remove();
      sub.remove();
    };
  }, []);
  useEffect(() => {
    if (!ready || !reviewRequested || locked || !user || demo) return;
    requestReview(false);
    const recorded = user.rows.find((t) => t.sourceId === reviewRequested);
    if (recorded) {
      navigationRef.current?.navigate("Details", { id: recorded.id });
      return;
    }
    navigationRef.current?.navigate("Advisor", {
      receiptId: reviewRequested === true ? null : reviewRequested,
      opened: Date.now(),
    });
  }, [ready, reviewRequested, locked, user, demo]);
  const syncStatus = useSync(
    user,
    !inAuth && !demo && !locked && !modal && !error,
    async (value) => {
      deleted(null);
      setUser(value);
      await persist("budget", encode(value));
    },
  );
  const [appearance, setAppearance] = useState(null);
  useEffect(() => {
    get("appearance")
      .then(resolveTheme)
      .catch(() => resolveTheme())
      .then(setAppearance);
  }, []);
  function chooseTheme(next) {
    setAppearance(next);
    persist("appearance", next.id);
  }
  const [widgetFigures, showWidgets] = useState(false);
  useEffect(() => {
    get("widgetFigures")
      .then((x) => showWidgets(!!x))
      .catch(() => {});
  }, []);
  useEffect(() => {
    updateWidgets(
      widgetFigures && !guard && !demo && !user?.hidden ? user : null,
    );
  }, [widgetFigures, guard, demo, user, date, home]);
  const system = useColorScheme();
  useEffect(() => {
    Promise.all([loadBudget(), get("draft"), get("guard"), get("homeTourSeen")])
      .then(([value, pending, requireLock, seen]) => {
        showTour(!value && !seen);
        setDraft(pending);
        guarded(!!requireLock);
        lock(!!requireLock);
        setUser(value);
      })
      .catch(() =>
        warn(
          "Unable to open saved data. Use the signed native build and unlock this device.",
        ),
      );
  }, []);
  useEffect(() => {
    const t = setInterval(() => {
      setDate(iso());
      setHour(new Date().getHours());
    }, 30000);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        setDate(iso());
        refreshAlerts();
      }
      if (state === "background" && guard) lock(true);
    });
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [guard]);
  function persist(id, value) {
    const task = queue.current.then(() => put(id, value));
    queue.current = task.catch(() =>
      warn("Could not save changes on this device. Check available space."),
    );
    return task;
  }
  function resume(value) {
    setDraft(value);
    persist("draft", value);
  }
  const [freshBudget] = useState(blank);
  const db = demo ? sample : user || freshBudget,
    dark = false,
    today = demo ? "2026-12-13" : date,
    now = today.slice(0, 7),
    L = ledger(db, m, today);
  useEffect(() => {
    const bridge = NativeModules.PennyMessages;
    if (!ready || !bridge?.refreshGuard) return;
    let plan = "";
    if (user && !demo) {
      try {
        plan = JSON.stringify(popupPlan(user, today));
      } catch {}
    }
    bridge.refreshGuard(plan).catch(() => {});
  }, [ready, user, demo, today]);
  useEffect(() => {
    if (!user || Platform.OS === "web") return;
    let live = true;
    reportBills("");
    reminders(
      remindersFor(user, date),
      user.hour ?? 9,
      user.reminderMinute ?? 0,
    )
      .then((status) => {
        if (live) reportBills(status);
      })
      .catch(() => {
        if (live)
          reportBills(
            "Scheduling failed. Check phone settings and try a test notification.",
          );
      });
    return () => {
      live = false;
    };
  }, [
    alertRun,
    user?.rollFrom,
    user?.healthPing,
    user?.wallets,
    user?.base,
    user?.plans,
    user?.protectedMinor,
    user?.bufferMinor,
    user?.pendingMinor,
    user?.confirmed,
    user?.remind,
    user?.reviewSubs,
    user?.goals,
    user?.payPing,
    user?.weekPing,
    user?.wishPing,
    user?.hour,
    user?.reminderMinute,
    user?.bills,
    user?.rows,
    user?.wishes,
    user?.frequency,
    user?.payday,
    user?.secondDay,
    user?.anchor,
    user?.planned,
    date,
  ]);
  useEffect(() => {
    month(now);
  }, [now]);
  theme(appearance || resolveTheme());
  const currentBudget = useRef(db);
  currentBudget.current = db;
  // Native capture queues receipts while closed. Only the unlocked budget writes the ledger.
  const mobile = user?.mobileLedger;
  useEffect(() => {
    if (user && !demo && !mobile)
      NativeModules.PennyMessages?.smartPlaces?.(false).catch(() => {});
  }, [!!user, demo, mobile]);
  useEffect(() => {
    const bridge = NativeModules.PennyMessages;
    if (!bridge || !mobile || !ready || demo || locked || inAuth) return;
    let live = true,
      timer;
    const check = async () => {
      if (!live || AppState.currentState !== "active") return;
      try {
        const state = await bridge.status();
        if (
          !live ||
          AppState.currentState !== "active" ||
          currentBudget.current.mobileLedger !== mobile
        )
          return;
        const change = processInbox(currentBudget.current, state);
        if (change) save(change, true);
        // Wait for the pin and the second copy of a multipart confirmation.
        if (
          JSON.parse(state.queue).some(
            (t) =>
              Date.now() - t.receivedAt < (t.checkingPlace ? 70000 : 12000) &&
              !currentBudget.current.rows.some((r) => r.sourceId === t.id),
          )
        )
          schedule();
      } catch {
        /* Keep the original draft available for manual review. */
      }
    };
    function schedule() {
      clearTimeout(timer);
      timer = setTimeout(check, 1400);
    }
    const incoming = DeviceEventEmitter.addListener(
      "PennyTransaction",
      schedule,
    );
    const resumed = AppState.addEventListener("change", (state) => {
      if (state === "active") check();
    });
    check();
    return () => {
      live = false;
      clearTimeout(timer);
      incoming.remove();
      resumed.remove();
    };
  }, [mobile, ready, demo, locked, inAuth]);
  function save(changes, record = false, draftPayment) {
    const current = currentBudget.current;
    if (typeof changes === "function") changes = changes(current);
    if (!changes) return;
    if (
      record !== guardPermit &&
      blocked(current, { ...current, ...changes })
    ) {
      acknowledge({
        text: "Monthly budget locked",
        detail: "Open Penny Guard to move funds or unlock.",
      });
      return false;
    }
    if (changes.rows && !changes.debts) {
      const debts = linkedDebts(current, changes.rows);
      if (debts !== current.debts) changes = { ...changes, debts };
    }
    const issue = insufficientFunds(current, changes);
    if (issue) {
      Keyboard.dismiss();
      popup({ funds: { issue, ...draftPayment } });
      return false;
    }
    if (record === true && changes.rows && !demo) {
      const stamped = stampNew(current.rows, changes.rows, new Date());
      changes = { ...changes, rows: stamped.rows };
      if (stamped.ids.size && current.autoPins !== false) {
        const targets = new Map(
          stamped.rows
            .filter((t) => stamped.ids.has(t.id))
            .map((t) => [t.id, t]),
        );
        let reason;
        capturePoint(Network, Location, (message) => {
          reason = message;
        }).then((pin) => {
          const latest = currentBudget.current;
          if (
            !latest ||
            latest.autoPins === false ||
            !latest.rows.some((t) => targets.has(t.id))
          )
            return;
          if (!pin) {
            acknowledge({ text: "Saved without a pin", detail: reason });
            return;
          }
          save((db) => attachPoint(db.rows, targets, pin));
        });
      }
    }
    const next = { ...current, ...changes };
    currentBudget.current = next;
    if (record === true && changes.rows?.length > current.rows.length) {
      const t = changes.rows[0];
      acknowledge({
        text: t.to
          ? "Transfer recorded"
          : t.bill
            ? "Payment recorded"
            : t.refund
              ? "Refund recorded"
              : t.cat === -1
                ? "Income recorded"
                : "Expense recorded",
      });
    }
    const contribution = changes.goals?.some((g) => {
      const old = current.goals.find((o) => o.id === g.id);
      return (
        old && g.deposits.length > old.deposits.length && saved(g) > saved(old)
      );
    });
    if (contribution || changes.protectedMinor > (current.protectedMinor || 0))
      acknowledge({
        jar: true,
        id: Date.now(),
        text: contribution ? "Goal contribution saved" : "Savings protected",
      });
    if (demo) setSample(next);
    else {
      setUser(next);
      const persisted = persist("budget", encode(next));
      if (record === true && changes.rows && next.mobileLedger) {
        const ids = changes.rows
          .slice(0, Math.max(0, changes.rows.length - current.rows.length))
          .filter((t) => t.automatic && t.sourceId)
          .map((t) => t.sourceId);
        if (ids.length)
          persisted
            .then(() => NativeModules.PennyMessages.markRecorded(ids))
            .catch(() => {});
      }
    }
    if (
      Platform.OS !== "web" &&
      db.haptics !== false &&
      (changes.rows || changes.goals || changes.plans)
    )
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
  }
  function begin(isDemo) {
    setDemo(isDemo);
    month(isDemo ? "2026-12" : iso().slice(0, 7));
    deleted(null);
    if (isDemo) setSample(example(true));
  }
  const money = (v, full) => fmt(v, db.currency, !!full, db.locale);
  function choose(title, items, selected, apply) {
    Keyboard.dismiss();
    popup({ title, items, selected, apply });
  }
  function when(title, selected, apply, until) {
    Keyboard.dismiss();
    popup({ title, selected, apply, until, calendar: true });
  }
  function monthPicker() {
    Keyboard.dismiss();
    popup({ title: "Choose month", months: true, apply: month });
  }
  function restore() {
    if (undo) {
      if (
        !db.rows.some((t) => t.id === undo.id) &&
        save({ rows: [undo, ...db.rows] }) === false
      )
        return;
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
  if (!appearance || !launched || !fonts || user === undefined)
    return (
      <Launch
        ready={!!appearance && fonts && user !== undefined}
        still={user?.still}
        finish={setLaunched}
      />
    );
  return (
    <GestureHandlerRootView style={s.fill}>
      <SafeAreaProvider>
        <StatusBar
          barStyle={appearance.dark ? "light-content" : "dark-content"}
        />
        <Context.Provider
          value={{
            tour,
            replayTour: () => showTour(true),
            finishTour: () => {
              showTour(false);
              persist("homeTourSeen", true);
            },
            billStatus,
            refreshAlerts,
            appearance,
            chooseTheme,
            widgetFigures,
            toggleWidgets: async () => {
              await put("widgetFigures", !widgetFigures);
              showWidgets(!widgetFigures);
            },
            syncStatus,
            applyGuard: (snapshot, patch) =>
              snapshot === currentBudget.current &&
              save(patch, guardPermit) !== false,
            user,
            hour,
            dark,
            resume,
            draft,
            guard,
            guarded,
            lock,
            replaceBudget: async (value) => {
              await persist("budget", value ? encode(value) : null);
              deleted(null);
              month(iso().slice(0, 7));
              setUser(value);
            },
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
          <RateMonitor />
          <NavigationContainer
            ref={navigationRef}
            onReady={() => setReady(true)}
            onStateChange={(state) => {
              if (state.routes[state.index]?.name === "Home") month(now);
              atHome(state.routes[state.index]?.name === "Home");
              setInAuth(state.routes[state.index]?.name === "Auth");
            }}
          >
            <Stack.Navigator
              initialRouteName={user ? "Home" : "Welcome"}
              screenOptions={{
                headerShown: false,
                animation: reduced || db.still ? "none" : "default",
                contentStyle: { backgroundColor: mint },
              }}
            >
              {Object.keys(pages).map((name) => (
                <Stack.Screen
                  options={
                    [
                      "Home",
                      "Budget",
                      "Goals",
                      "Insights",
                      "Directory",
                      "Settings",
                    ].includes(name)
                      ? { animation: reduced || db.still ? "none" : "fade" }
                      : name === "Companion" && !reduced && !db.still
                        ? { animation: "slide_from_right" }
                        : {}
                  }
                  key={name}
                  name={name}
                  component={Screen}
                />
              ))}
            </Stack.Navigator>
          </NavigationContainer>
          {receipt && !locked && (
            <View
              pointerEvents="none"
              style={{ position: "absolute", alignSelf: "center", bottom: 106 }}
            >
              <Arrive kind="pop">
                {receipt.jar && <SavingsJar key={receipt.id} />}
                <View
                  style={{
                    paddingHorizontal: 18,
                    paddingVertical: 12,
                    borderRadius: 22,
                    backgroundColor: receipt.detail
                      ? appearance.tones[0]
                      : "#c9edbc",
                  }}
                >
                  <T b accessibilityLiveRegion="polite">
                    {receipt.detail ? "" : "✓ "}
                    {receipt.text}
                  </T>
                  {receipt.detail && <T size={14}>{receipt.detail}</T>}
                </View>
              </Arrive>
            </View>
          )}
          {modal?.funds && !locked && (
            <FundsSheet {...modal.funds} close={() => popup(null)} />
          )}
          {modal &&
            !modal.funds &&
            !locked &&
            (modal.items === currencies ? (
              <Sheet title="Currency" close={() => popup(null)} scroll={false}>
                <CurrencyPicker
                  selected={modal.selected}
                  pick={pick}
                  settings={modal.title !== "Currency"}
                />
              </Sheet>
            ) : /^(select |choose |from |to )?account$/i.test(modal.title) &&
              modal.items?.length &&
              modal.items.every((n) => db.accounts.includes(n)) ? (
              <Choices
                title={modal.title}
                names={modal.items}
                value={modal.items[modal.selected]}
                close={() => popup(null)}
                select={(name) => pick(modal.items.indexOf(name))}
              />
            ) : (
              <Sheet title={modal.title} close={() => popup(null)}>
                {modal.months ? (
                  <MonthPicker selected={m} now={now} pick={pick} />
                ) : modal.calendar ? (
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
            ))}
          {locked && <Lock />}
        </Context.Provider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
