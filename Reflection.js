import { Panel } from "./Panels";
import React, { useState } from "react";
import { View } from "react-native";
import { Coins, Heart } from "lucide-react-native";
import {
  Shell,
  T,
  H,
  Section,
  Field,
  Action,
  Row,
  Bar,
  Chips,
  Link,
  gray,
  useApp,
  s,
} from "./ui";
import { Penny } from "./Penny";
import { short, valid, round } from "./data";
import { compareSpending } from "./advice";
import { challengeStatus } from "./routines";
export function Reflection() {
  const { db, save, today, money, go } = useApp();
  const [type, pick] = useState(0),
    [target, set] = useState(""),
    [note, write] = useState("");
  const { current, previous, categories, start } = compareSpending(
    db,
    today,
    7,
  );
  const c = challengeStatus(db, today);
  const biggest = categories
    .filter((x) => x.current > x.previous)
    .sort((a, b) => b.current - b.previous - (a.current - a.previous))[0];
  const format = (n) => (c.type === "check" ? String(n) : money(n));
  const history = db.reflections || [];
  return (
    <Shell setup title="Weekly reflection">
      {db.showPenny !== false && (
        <Penny
          key={String(!!c?.success)}
          mood={c?.success ? "happy" : "encouraging"}
          look={db.look}
          personality={db.personality}
          still={db.still}
          celebrate={c?.success}
          size={88}
        />
      )}
      <Panel tone={4}>
        <T c={gray}>
          {short(start)} – {short(today)} · Net spending
        </T>
        <H>{money(current.spent)}</H>
        <T>
          {!current.count
            ? "Record purchases to see your week here."
            : !previous.count
              ? "There are no entries in the previous week for comparison."
              : biggest
                ? db.names[biggest.i] +
                  " increased the most, by " +
                  money(round(biggest.current - biggest.previous)) +
                  ". Was that a one-off expense?"
                : "No spending category increased over the previous seven days."}
        </T>
        <Row
          title="Added to goals"
          value={money(current.saved)}
          press={() => go("Goals")}
        />
      </Panel>
      <Panel tone={0}>
        <Section title="Seven-day challenge" />
        {c ? (
          <>
            <T b>
              {c.type === "check"
                ? "Check in on three days"
                : "Contribute to your savings goals"}
            </T>
            <T>
              {short(c.start)} – {short(c.end)} · {format(c.progress)} of{" "}
              {format(c.target)}
            </T>
            <Bar value={Math.min(1, c.progress / c.target)} />
            <T>
              {c.success
                ? "You reached your target. What helped you get there?"
                : c.expired
                  ? "Your week has ended. Start another when it suits you."
                  : "Every step counts. You can stop whenever you like."}
            </T>
            {!c.success && !c.expired && (
              <Action
                title={
                  c.type === "check" ? "Check in with Penny" : "Open goals"
                }
                press={() => go(c.type === "check" ? "Studio" : "Goals")}
              />
            )}
            <Link
              title={
                c.success || c.expired ? "Finish challenge" : "Stop challenge"
              }
              press={() => save({ challenge: null })}
            />
          </>
        ) : (
          <>
            <Chips
              items={["Check-ins", "Savings"]}
              index={type}
              change={pick}
            />
            {type === 0 ? (
              <T>
                Check in on three different days this week. They don’t need to
                be consecutive.
              </T>
            ) : (
              <>
                <Field
                  icon={Coins}
                  label="Savings target"
                  number
                  value={target}
                  set={set}
                />
                <T>
                  Contributions you record toward any goal from today will
                  count. This never sets money aside automatically.
                </T>
              </>
            )}
            <Action
              title="Start challenge"
              disabled={type === 1 && !valid(target)}
              press={() =>
                save({
                  challenge: {
                    type: type ? "save" : "check",
                    start: today,
                    target: type ? +target : 3,
                  },
                })
              }
            />
          </>
        )}
      </Panel>
      <Section title="A note for next week" />
      <Field
        icon={Heart}
        label="What would you keep or change?"
        value={note}
        set={write}
        maxLength={250}
      />
      <T c={gray}>
        Reflections stay out of AI requests and are included in budget backups.
      </T>
      <Action
        title="Save reflection"
        disabled={!note.trim()}
        press={() => {
          save({
            reflections: [{ date: today, note: note.trim() }, ...history],
          });
          write("");
        }}
      />
      {history.map((x, i) => (
        <View key={i} style={s.panel}>
          <T c={gray}>{x.date}</T>
          <T>{x.note}</T>
          <Link
            title="Remove reflection"
            press={() =>
              save({ reflections: history.filter((_, j) => i !== j) })
            }
          />
        </View>
      ))}
    </Shell>
  );
}
