import React, { useState, useEffect, useRef } from "react";
import {
  View,
  ScrollView,
  TextInput,
  StatusBar,
  Platform,
  KeyboardAvoidingView,
  BackHandler,
} from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useAnimatedScrollHandler,
  useSharedValue,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Store from "@react-native-async-storage/async-storage";
import { useFonts } from "expo-font";
import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk/700Bold";
import { Manrope_500Medium } from "@expo-google-fonts/manrope/500Medium";
import {
  House,
  Utensils,
  CarFront,
  ShoppingBag,
  Clapperboard,
  Zap,
  BriefcaseBusiness,
  ArrowUpRight,
  ArrowDownLeft,
  ChartNoAxesColumn,
  Plus,
  Wallet,
  ChevronRight,
  ChevronLeft,
  ArrowLeft,
  X,
  ReceiptText,
  Star,
  BadgeDollarSign,
  Pencil,
} from "lucide-react-native";
import {
  T,
  Btn,
  s,
  ink,
  lime,
  mint,
  white,
  gray,
  line,
  red,
  Welcome,
} from "./ui";
import {
  months,
  label,
  date,
  money,
  sum,
  seed,
  limits,
  categories,
} from "./data";
const icons = [
  House,
  Utensils,
  CarFront,
  ShoppingBag,
  Clapperboard,
  Zap,
  BriefcaseBusiness,
];
const Stack = createNativeStackNavigator(),
  key = "paytin:1";
const Context = React.createContext();
const today = months[0] + "-" + String(date.getDate()).padStart(2, "0");
function Action({ title, press, style }) {
  return (
    <Btn onPress={press} style={[s.pill, style]}>
      <T b size={16}>
        {title}
      </T>
    </Btn>
  );
}
function Round({ icon: Icon, label, press, active }) {
  return (
    <Btn
      label={label}
      selected={active}
      onPress={press}
      style={[
        s.round,
        active !== undefined && { backgroundColor: active ? lime : ink },
      ]}
    >
      <Icon size={22} color={active === false ? white : ink} />
    </Btn>
  );
}
function Meter({ value, dark }) {
  return (
    <View
      style={{
        height: 9,
        backgroundColor: dark ? gray : line,
        borderRadius: 10,
        overflow: "hidden",
      }}
    >
      <View
        style={{
          width: Math.min(100, value * 100) + "%",
          height: 9,
          backgroundColor: dark ? lime : ink,
          borderRadius: 10,
        }}
      />
    </View>
  );
}
function Intro({ navigation }) {
  const { db, enter } = React.useContext(Context);
  return (
    <Welcome
      demo={() => {
        enter(true);
        navigation.replace("Main");
      }}
      start={() => {
        enter(false);
        navigation.replace("Main", { setup: !db });
      }}
    />
  );
}
function Chart({ rows, m, setM }) {
  const data = months
    .slice(0, 6)
    .reverse()
    .map((id) => {
      const list = rows.filter((t) => t.day.startsWith(id));
      return [
        id,
        sum(list.filter((t) => t.cat === 6)),
        sum(list.filter((t) => t.cat !== 6)),
      ];
    });
  const max = Math.max(1, ...data.flatMap((a) => a.slice(1)));
  return (
    <View style={s.panel}>
      <T b size={21}>
        Cash flow
      </T>
      <View style={s.row}>
        {[lime, ink].map((color, i) => (
          <View style={s.row} key={color}>
            <View
              style={{
                width: 12,
                height: 12,
                borderRadius: 3,
                backgroundColor: color,
              }}
            />
            <T size={13}>{i ? "Expenses" : "Income"}</T>
          </View>
        ))}
      </View>
      <View style={s.split}>
        {data.map(([id, a, b]) => (
          <View key={id} style={s.fill}>
            <Btn
              label={
                label(id) + " income " + money(a) + " expenses " + money(b)
              }
              selected={id === m}
              onPress={() => setM(id)}
              style={{ alignItems: "center", gap: 8 }}
            >
              <View
                style={{
                  height: 160,
                  flexDirection: "row",
                  gap: 3,
                  alignItems: "flex-end",
                }}
              >
                {[a, b].map((v, i) => (
                  <View
                    key={i}
                    style={{
                      backgroundColor: i ? ink : lime,
                      borderRadius: 5,
                      width: 13,
                      height: (160 * v) / max,
                    }}
                  />
                ))}
              </View>
              <View
                style={{
                  padding: 5,
                  borderRadius: 12,
                  backgroundColor: id === m ? lime : white,
                }}
              >
                <T b size={12}>
                  {label(id, "short")}
                </T>
              </View>
            </Btn>
          </View>
        ))}
      </View>
    </View>
  );
}
function Main({ navigation, route }) {
  const { current: db, demo } = React.useContext(Context);
  const [page, tab] = useState(0),
    [m, setM] = useState(months[0]),
    [q, search] = useState("");
  const safe = useSafeAreaInsets(),
    idx = months.indexOf(m),
    rows = db.rows
      .filter((t) => t.day.startsWith(m))
      .sort((a, b) => b.day.localeCompare(a.day));
  const caps = db.budgets[m] || db.base,
    total = sum(caps.map((amount) => ({ amount }))),
    spent = sum(rows.filter((t) => t.cat !== 6)),
    income = sum(rows.filter((t) => t.cat === 6));
  const list =
    page === 1
      ? rows.filter((t) => t.name.toLowerCase().includes(q.toLowerCase()))
      : rows.slice(0, 6);
  const sheet = (mode, t) =>
    navigation.navigate("Editor", {
      mode,
      m,
      caps,
      t,
      setup: !!route.params?.setup,
    });
  useEffect(() => {
    if (route.params?.setup) {
      sheet("Set budget");
      navigation.setParams({ setup: false });
    }
  }, [route.params?.setup]);
  const scroll = useRef(),
    y = useSharedValue(0),
    reduce = useReducedMotion();
  const handler = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const motion = useAnimatedStyle(() => {
    const progress = reduce ? 0 : Math.max(0, Math.min(y.value / 200, 1));
    return {
      transform: [
        { scale: 1 - progress * 0.07 },
        { translateY: progress * 20 },
      ],
      opacity: 1 - progress * 0.5,
    };
  });
  const compact = useAnimatedStyle(() => ({
    opacity: reduce ? 0 : Math.min(1, Math.max(0, (y.value - 150) / 55)),
  }));
  function go(i) {
    scroll.current?.scrollTo({ y: 0, animated: false });
    tab(i);
    search("");
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page) {
        go(0);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [page]);
  return (
    <SafeAreaView
      style={[s.fill, { backgroundColor: mint }]}
      edges={["top", "left", "right"]}
    >
      <View
        style={{ width: "100%", maxWidth: 620, alignSelf: "center", flex: 1 }}
      >
        <View style={[s.split, { paddingHorizontal: 18, paddingVertical: 10 }]}>
          <Round
            icon={page ? ArrowLeft : BadgeDollarSign}
            label={page ? "Back" : "Welcome screen"}
            press={() => (page ? go(0) : navigation.replace("Welcome"))}
          />
          <View style={s.fill}>
            <T size={13} c={gray}>
              {demo ? "Demo budget" : "My budget"}
            </T>
            <T b size={20}>
              {
                [
                  "Welcome back, Stalon",
                  "Transactions",
                  "Statistics",
                  "Budgets",
                ][page]
              }
            </T>
          </View>
          {page === 0 && (
            <Animated.View style={compact}>
              <T b>{money(total - spent)}</T>
            </Animated.View>
          )}
        </View>
        <Animated.ScrollView
          ref={scroll}
          onScroll={handler}
          scrollEventThrottle={16}
          contentContainerStyle={{
            paddingHorizontal: 18,
            gap: 16,
            paddingBottom: 16,
          }}
          showsVerticalScrollIndicator={false}
        >
          <View style={s.split}>
            <Btn
              label="Previous month"
              style={s.round}
              onPress={() => setM(months[(idx + 1) % 6])}
            >
              <ChevronLeft color={ink} />
            </Btn>
            <T b size={18}>
              {label(m)}
            </T>
            <Btn
              label="Next month"
              style={s.round}
              onPress={() => setM(months[(idx + 5) % 6])}
            >
              <ChevronRight color={ink} />
            </Btn>
          </View>
          {(page === 0 || page === 3) && (
            <Animated.View
              style={[
                s.panel,
                { backgroundColor: ink, padding: 22, gap: 16 },
                motion,
              ]}
            >
              <View style={s.split}>
                <T c={white}>
                  {total >= spent ? "Left to spend" : "Over budget"}
                </T>
                <Btn
                  style={[s.row, { paddingVertical: 8 }]}
                  onPress={() => sheet("Edit budget")}
                >
                  <Pencil size={16} color={lime} />
                  <T b c={lime}>
                    Edit budget
                  </T>
                </Btn>
              </View>
              <View style={s.split}>
                <T
                  style={{ flexShrink: 1 }}
                  b
                  size={40}
                  c={white}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {money(Math.abs(total - spent), true)}
                </T>
                <Star color={lime} fill={lime} size={28} />
              </View>
              <Meter value={spent / total} dark />
              <View style={s.split}>
                <T size={13} c={white}>
                  {money(spent)} spent
                </T>
                <T size={13} c={white}>
                  {money(total)} budget
                </T>
              </View>
            </Animated.View>
          )}
          {page === 0 && (
            <View style={s.split}>
              {[ArrowUpRight, ArrowDownLeft, Wallet, ReceiptText].map(
                (Icon, i) => (
                  <View key={i} style={s.fill}>
                    <Btn
                      style={[
                        s.center,
                        {
                          backgroundColor: i === 0 ? lime : white,
                          borderRadius: 28,
                          minHeight: 80,
                          gap: 6,
                        },
                      ]}
                      onPress={() =>
                        i < 2
                          ? sheet(i ? "Add income" : "Add expense")
                          : go(i === 2 ? 3 : 1)
                      }
                    >
                      <Icon color={ink} size={22} />
                      <T size={12} b>
                        {["Expense", "Income", "Budgets", "History"][i]}
                      </T>
                    </Btn>
                  </View>
                ),
              )}
            </View>
          )}
          {page === 2 && (
            <>
              <View style={s.row}>
                {["Income", "Expenses"].map((v, i) => (
                  <View
                    key={v}
                    style={[
                      s.panel,
                      s.fill,
                      { backgroundColor: i ? ink : lime },
                    ]}
                  >
                    <T c={i ? lime : ink}>{v}</T>
                    <T
                      b
                      size={23}
                      adjustsFontSizeToFit
                      numberOfLines={1}
                      c={i ? white : ink}
                    >
                      {money(i ? spent : income, true)}
                    </T>
                  </View>
                ))}
              </View>
              <Chart rows={db.rows} m={m} setM={setM} />
              <View style={[s.split, { padding: 8 }]}>
                <T b size={18}>
                  Net cash flow
                </T>
                <T b size={20}>
                  {money(income - spent, true)}
                </T>
              </View>
            </>
          )}
          {page < 2 && (
            <>
              <View style={s.split}>
                {page === 0 ? (
                  <>
                    <T b size={21}>
                      Recent activity
                    </T>
                    <Btn
                      style={[s.row, { paddingVertical: 12 }]}
                      onPress={() => go(1)}
                    >
                      <T b>See all</T>
                      <ChevronRight size={18} color={ink} />
                    </Btn>
                  </>
                ) : (
                  <TextInput
                    style={[s.field, s.fill]}
                    placeholder="Search transactions"
                    placeholderTextColor={gray}
                    value={q}
                    onChangeText={search}
                  />
                )}
              </View>
              <View style={s.panel}>
                {!list.length && (
                  <T>
                    {q
                      ? "No matches. Try a different name."
                      : "No activity yet. Tap + to record a transaction."}
                  </T>
                )}
                {list.map((t, i) => {
                  const Icon = icons[t.cat];
                  return (
                    <Btn
                      key={t.id}
                      onPress={() => sheet("Edit transaction", t)}
                      style={[
                        s.row,
                        {
                          paddingBottom: 12,
                          borderBottomWidth: i === list.length - 1 ? 0 : 1,
                          borderColor: line,
                        },
                      ]}
                    >
                      <View style={[s.round, { backgroundColor: ink }]}>
                        <Icon size={21} color={white} />
                      </View>
                      <View style={s.fill}>
                        <T b numberOfLines={1}>
                          {t.name}
                        </T>
                        <T size={12} c={gray}>
                          {t.day === today
                            ? "Today"
                            : new Date(t.day + "T12:00").toLocaleDateString(
                                "en-US",
                                { month: "short", day: "numeric" },
                              )}{" "}
                          · {categories[t.cat] || "Income"}
                        </T>
                      </View>
                      <T b>
                        {t.cat === 6 ? "+" : "−"}
                        {money(t.amount, true)}
                      </T>
                    </Btn>
                  );
                })}
              </View>
            </>
          )}
          {page !== 1 && (
            <>
              <T b size={21}>
                Category budgets
              </T>
              <View style={s.panel}>
                {categories.map((c, i) => {
                  const used = sum(rows.filter((t) => t.cat === i));
                  return (
                    <View key={c} style={{ gap: 9, paddingVertical: 6 }}>
                      <View style={s.split}>
                        <T b>{c}</T>
                        <T size={13} c={used > caps[i] ? red : gray}>
                          {money(used)} / {money(caps[i])}
                        </T>
                      </View>
                      <Meter value={used / caps[i]} />
                    </View>
                  );
                })}
              </View>
            </>
          )}
          <Action
            title={demo ? "Exit demo" : "Back to welcome"}
            press={() => navigation.replace("Welcome")}
            style={{ backgroundColor: white }}
          />
        </Animated.ScrollView>
        <View
          style={[
            s.row,
            {
              marginTop: 10,
              alignSelf: "center",
              marginBottom: safe.bottom + 14,
              backgroundColor: ink,
              padding: 8,
              borderRadius: 50,
              gap: 6,
            },
          ]}
        >
          {[House, ReceiptText, Plus, ChartNoAxesColumn, Wallet].map(
            (icon, i) => (
              <Round
                key={i}
                icon={icon}
                label={
                  [
                    "Home",
                    "Transactions",
                    "Add transaction",
                    "Statistics",
                    "Budgets",
                  ][i]
                }
                active={i === 2 ? undefined : page === (i > 2 ? i - 1 : i)}
                press={() =>
                  i === 2 ? sheet("Add transaction") : go(i > 2 ? i - 1 : i)
                }
              />
            ),
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
function Editor({ navigation, route }) {
  const { mode, m, caps, t, setup } = route.params,
    { current: db, save } = React.useContext(Context);
  const budget = mode.includes("budget"),
    [values, change] = useState(caps.map(String)),
    [name, setName] = useState(t?.name || ""),
    [amount, setAmount] = useState(t ? String(t.amount) : ""),
    [cat, setCat] = useState(t?.cat ?? (mode === "Add income" ? 6 : 1)),
    [day, setDay] = useState(
      t?.day.slice(-2) || (m === months[0] ? today.slice(-2) : "01"),
    ),
    [error, warn] = useState(""),
    [confirm, ask] = useState(false);
  const valid = (v) => /^\d{1,6}(\.\d{1,2})?$/.test(v) && Number(v) > 0;
  async function submit(remove = false) {
    let next = { ...db };
    if (budget) {
      if (!values.every(valid))
        return warn(
          "Enter a positive amount under $1 million for each category.",
        );
      next.budgets = { ...db.budgets, [m]: values.map(Number) };
      if (setup) next.base = values.map(Number);
    } else {
      next.rows = db.rows.filter((r) => r.id !== t?.id);
      if (!remove) {
        if (!name.trim() || !valid(amount))
          return warn("Enter a name and a positive amount up to $999,999.99.");
        const stamp = m + "-" + day.padStart(2, "0");
        if (
          !/^\d{1,2}$/.test(day) ||
          +day < 1 ||
          stamp > today ||
          new Date(stamp + "T12:00").getDate() !== Number(day)
        )
          return warn("Choose a valid day up to today.");
        next.rows.unshift({
          name: name.trim(),
          amount: Number(amount),
          day: stamp,
          cat,
          id: t?.id || String(Date.now()),
        });
      }
    }
    try {
      await save(next);
      if (Platform.OS !== "web")
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
      navigation.goBack();
    } catch {
      warn("Could not save on this device. Try again.");
    }
  }
  function field(text, value, handler, numeric = true) {
    return (
      <View key={text} style={{ gap: 6 }}>
        <T b>{text}</T>
        <TextInput
          style={s.field}
          accessibilityLabel={text}
          value={value}
          maxLength={numeric ? 9 : 48}
          keyboardType={numeric ? "decimal-pad" : "default"}
          onChangeText={handler}
        />
      </View>
    );
  }
  return (
    <SafeAreaView style={[s.fill, { backgroundColor: mint }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={s.fill}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            width: "100%",
            maxWidth: 560,
            alignSelf: "center",
            padding: 22,
            gap: 16,
          }}
        >
          <View style={s.split}>
            <T b size={24}>
              {mode}
            </T>
            <Round icon={X} label="Close" press={() => navigation.goBack()} />
          </View>
          <T c={gray}>{label(m)} · USD</T>
          {budget ? (
            <>
              {categories.map((c, i) =>
                field(c, values[i], (v) =>
                  change(values.map((old, j) => (i === j ? v : old))),
                ),
              )}
              <T b size={20}>
                Total{" "}
                {money(
                  sum(
                    values.map((v) => ({ amount: valid(v) ? Number(v) : 0 })),
                  ),
                )}
              </T>
            </>
          ) : (
            <>
              <View style={s.row}>
                {["Expense", "Income"].map((v, i) => (
                  <Action
                    key={v}
                    title={v}
                    style={{
                      backgroundColor: (cat === 6) === !!i ? lime : white,
                    }}
                    press={() => setCat(i ? 6 : 1)}
                  />
                ))}
              </View>
              {field(cat === 6 ? "Source" : "Merchant", name, setName, false)}
              {field("Amount ($)", amount, setAmount)}
              {field("Day of month", day, setDay)}
              {cat !== 6 && (
                <View style={[s.row, { flexWrap: "wrap" }]}>
                  {categories.map((c, i) => (
                    <Action
                      key={c}
                      title={c}
                      press={() => setCat(i)}
                      style={{ backgroundColor: cat === i ? lime : white }}
                    />
                  ))}
                </View>
              )}
            </>
          )}
          {error && (
            <T c={red} accessibilityRole="alert">
              {error}
            </T>
          )}
          <Action
            title={budget ? "Save budget" : "Save transaction"}
            press={() => submit()}
          />
          {t && (
            <Btn
              style={[s.pill, { backgroundColor: white }]}
              onPress={() => (confirm ? submit(true) : ask(true))}
            >
              <T c={red} b>
                {confirm ? "Confirm deletion" : "Delete transaction"}
              </T>
            </Btn>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export default function App() {
  const [loaded, fontError] = useFonts({
    Title: SpaceGrotesk_700Bold,
    Body: Manrope_500Medium,
  });
  const [db, set] = useState(undefined),
    [demo, enter] = useState(false),
    [sample, setSample] = useState({ rows: seed, base: limits, budgets: {} }),
    [failed, fail] = useState(false);
  useEffect(() => {
    Store.getItem(key)
      .then((raw) => set(JSON.parse(raw)))
      .catch(() => fail(true));
  }, []);
  const reduce = useReducedMotion();
  async function save(next) {
    if (demo) setSample(next);
    else {
      await Store.setItem(key, JSON.stringify(next));
      set(next);
    }
  }
  if (failed || fontError)
    return (
      <View style={[s.fill, s.center]}>
        <T>Unable to load Paytin. Reopen the app.</T>
      </View>
    );
  if (!loaded || db === undefined)
    return <View style={[s.fill, { backgroundColor: lime }]} />;
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <Context.Provider
        value={{
          db,
          demo,
          enter,
          save,
          current: demo
            ? sample
            : db || { rows: [], base: limits, budgets: {} },
        }}
      >
        <NavigationContainer>
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animation: reduce ? "none" : "default",
            }}
          >
            <Stack.Screen name="Welcome" component={Intro} />
            <Stack.Screen name="Main" component={Main} />
            <Stack.Screen
              name="Editor"
              component={Editor}
              options={{ presentation: "modal" }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </Context.Provider>
    </SafeAreaProvider>
  );
}
