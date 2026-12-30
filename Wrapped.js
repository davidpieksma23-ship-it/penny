import React, { useEffect, useMemo, useState } from "react";
import { View, Share, Platform, AppState } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { useIsFocused } from "@react-navigation/native";
import {
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Play,
  Pause,
  Share2,
  Star,
  Sparkles,
  ArrowDownLeft,
  ArrowUpRight,
  PiggyBank,
  CalendarDays,
  Store,
} from "lucide-react-native";
import {
  Shell,
  Btn,
  T,
  Action,
  Chips,
  s,
  useApp,
  useMotionOff,
  palette,
  gray,
} from "./ui";
import { Arrive } from "./Motion";
import { Penny } from "./Penny";
import { short } from "./data";
import { wrappedStory } from "./wrappedLogic";

const titles = {
  intro: "Your money story",
  flow: "Money in & out",
  shops: "Top merchants",
  days: "Biggest spending days",
  goals: "Your savings",
  summary: "Your recap",
};
const tones = { intro: 0, flow: 2, shops: 1, days: 3, goals: 4, summary: 0 };
function Stat({ label, value, Icon, delay = 0 }) {
  return (
    <Arrive
      delay={delay}
      style={[
        s.row,
        {
          padding: 13,
          borderRadius: 17,
          backgroundColor: "#ffffffb8",
          flexWrap: "wrap",
        },
      ]}
    >
      <Icon size={20} />
      <T size={15} style={{ flexGrow: 1 }}>
        {label}
      </T>
      <T b size={18}>
        {value}
      </T>
    </Arrive>
  );
}
export function Wrapped() {
  const { db, today, money } = useApp();
  const [period, pick] = useState(1),
    [step, set] = useState(0),
    [playing, play] = useState(false),
    [note, tell] = useState("");
  const reduced = useMotionOff(),
    focused = useIsFocused();
  const r = useMemo(() => wrappedStory(db, today, period), [db, today, period]);
  const end = r.pages.length - 1,
    index = Math.min(step, end),
    page = r.pages[index],
    last = index === end;
  const fmt = (v) => (db.hidden ? "••••" : money(v, true));
  function move(i) {
    play(false);
    set(Math.min(end, Math.max(0, i)));
    tell("");
  }
  useEffect(() => {
    if (!focused || reduced || last) {
      play(false);
      return;
    }
    if (!playing) return;
    const timer = setTimeout(() => set(index + 1), 7000);
    const sub = AppState.addEventListener("change", (v) => {
      if (v !== "active") play(false);
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [focused, reduced, playing, index, last]);
  const swipe = Gesture.Pan()
    .runOnJS(true)
    .activeOffsetX([-18, 18])
    .failOffsetY([-16, 16])
    .onEnd((e) => {
      if (Math.abs(e.translationX) > 40)
        move(index + (e.translationX < 0 ? 1 : -1));
    });
  async function share() {
    play(false);
    try {
      if (Platform.OS === "web") {
        if (navigator.share) await navigator.share({ text: r.share });
        else {
          await navigator.clipboard.writeText(r.share);
          tell("Recap copied without amounts.");
        }
      } else await Share.share({ message: r.share });
    } catch (e) {
      if (e.name !== "AbortError") tell("Couldn’t share. " + r.share);
    }
  }
  const ranking = page === "days" ? r.days : r.merchants;
  const intro = page === "intro";
  const stats = (
    <>
      <Stat
        label="Income received"
        value={fmt(r.income)}
        Icon={ArrowDownLeft}
        delay={70}
      />
      <Stat
        label="Net spending"
        value={fmt(r.spent)}
        Icon={ArrowUpRight}
        delay={145}
      />
      {page === "summary" && (
        <Stat
          label="Net goal contributions"
          value={fmt(r.saved)}
          Icon={PiggyBank}
          delay={215}
        />
      )}
    </>
  );
  return (
    <Shell
      title="Penny Wrapped"
      setup
      footer={
        <>
          <View style={s.row}>
            <Btn
              label="Previous slide"
              onPress={() => move(index - 1)}
              disabled={!index}
              style={[
                s.center,
                {
                  width: 52,
                  height: 52,
                  borderRadius: 17,
                  backgroundColor: "#efe4d6",
                },
              ]}
            >
              <ArrowLeft />
            </Btn>
            <View style={s.fill}>
              <Action
                title={last ? "Replay" : intro ? "Start my story" : "Next"}
                icon={last ? RotateCcw : ArrowRight}
                press={() => move(last ? 0 : index + 1)}
              />
            </View>
          </View>
          <Action
            light
            title="Share without amounts"
            icon={Share2}
            press={share}
          />
          {note && <T size={14}>{note}</T>}
        </>
      }
    >
      <Chips
        items={["7 days", "Month", "Year"]}
        index={period}
        change={(i) => {
          pick(i);
          move(0);
        }}
      />
      <View style={[s.row, { gap: 5 }]}>
        {r.pages.map((key, i) => (
          <Btn
            key={key}
            label={"Slide " + (i + 1) + ": " + titles[key]}
            selected={index === i}
            outer={s.fill}
            style={{ justifyContent: "center", height: 44 }}
            onPress={() => move(i)}
          >
            <View
              style={{
                height: 5,
                borderRadius: 5,
                backgroundColor: i <= index ? palette.ink : "#e4d8cb",
              }}
            />
          </Btn>
        ))}
        {!reduced && !last && (
          <Btn
            label={playing ? "Pause story" : "Play story"}
            onPress={() => play(!playing)}
            style={[
              s.center,
              {
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: "#efe4d6",
              },
            ]}
          >
            {playing ? <Pause size={19} /> : <Play size={19} />}
          </Btn>
        )}
      </View>
      <GestureDetector gesture={swipe} touchAction="pan-y">
        <View collapsable={false}>
          <Arrive
            key={page + period}
            kind="slide"
            style={{
              backgroundColor: palette.tones[tones[page]],
              borderRadius: 30,
              padding: 20,
              gap: 12,
              minHeight: 375,
              justifyContent: "center",
            }}
          >
            <View style={s.split}>
              <T b size={14}>
                {r.span}
              </T>
              <T b size={14}>
                {index + 1} / {end + 1}
              </T>
            </View>
            <T accessibilityLiveRegion="polite" b size={29}>
              {titles[page]}
            </T>
            {intro && (
              <>
                <View style={[s.center, { paddingVertical: 9 }]}>
                  <Star
                    color="#c56817"
                    style={{ position: "absolute", left: 12, top: 30 }}
                  />
                  <Sparkles
                    color="#c56817"
                    size={30}
                    style={{ position: "absolute", right: 14, bottom: 28 }}
                  />
                  {db.showPenny !== false ? (
                    <Penny
                      size={146}
                      mood="happy"
                      look={db.look}
                      still={reduced}
                    />
                  ) : (
                    <CalendarDays size={86} />
                  )}
                </View>
                <Arrive kind="pop" delay={100}>
                  <T size={38} b style={{ textAlign: "center" }}>
                    {r.entries}
                  </T>
                </Arrive>
                <T style={{ textAlign: "center" }}>
                  {r.count
                    ? "Transfers excluded"
                    : "No income or spending recorded yet."}
                </T>
              </>
            )}
            {page === "flow" && (
              <>
                <T size={35} b>
                  {fmt(Math.abs(r.net))}
                </T>
                <T>
                  {db.hidden
                    ? "Income minus net spending"
                    : r.net < 0
                      ? "More spent than received"
                      : r.net > 0
                        ? "More received than spent"
                        : "Income and net spending were equal."}
                </T>
                {stats}
                <T size={14}>
                  Refunds reduce spending. This comparison excludes transfers
                  and goal contributions.
                </T>
              </>
            )}
            {(page === "shops" || page === "days") &&
              ranking.map(([key, value], i) => {
                const Icon = page === "days" ? CalendarDays : Store;
                return (
                  <Arrive key={key} delay={80 * i} style={{ gap: 7 }}>
                    <View style={s.row}>
                      <Icon size={19} />
                      <T b style={s.fill}>
                        {page === "days"
                          ? short(key)
                          : db.hidden
                            ? "Merchant " + (i + 1)
                            : key}
                      </T>
                      <T b style={{ maxWidth: "50%" }}>
                        {fmt(value)}
                      </T>
                    </View>
                    {!db.hidden && (
                      <View
                        style={{
                          height: 8,
                          borderRadius: 8,
                          backgroundColor: "#ffffffad",
                        }}
                      >
                        <View
                          style={{
                            height: 8,
                            borderRadius: 8,
                            width: (100 * value) / ranking[0][1] + "%",
                            backgroundColor: "#43233d",
                          }}
                        />
                      </View>
                    )}
                  </Arrive>
                );
              })}
            {page === "goals" && (
              <>
                <Arrive kind="pop" style={s.center}>
                  <PiggyBank size={84} />
                </Arrive>
                <T b size={34}>
                  {fmt(r.saved)}
                </T>
                <T>Contributions minus withdrawals during this period.</T>
              </>
            )}
            {page === "summary" && (
              <>
                <T>{r.entries} · Transfers excluded</T>
                {stats}
                <T size={14}>
                  Shared recaps include only the dates and entry count.
                </T>
              </>
            )}
          </Arrive>
        </View>
      </GestureDetector>
      <T size={14} c={gray} style={{ textAlign: "center" }}>
        {last
          ? "End of your story"
          : playing
            ? "Playing · 7 seconds per slide"
            : "Swipe or use the arrows"}
      </T>
    </Shell>
  );
}
