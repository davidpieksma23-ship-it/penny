import React, { useState } from "react";
import { Heart } from "lucide-react-native";
import {
  Shell,
  Field,
  Action,
  T,
  Section,
  Row,
  Link,
  useApp,
  gray,
} from "./ui";
import { uid, short } from "./data";
export function Memories() {
  const { db, p, today, save, choose } = useApp();
  const [id, pick] = useState(p?.entry),
    [note, set] = useState("");
  const items = db.rows.slice().sort((a, b) => b.day.localeCompare(a.day));
  const names = [
    "No purchase linked",
    ...items.map((t) => short(t.day) + " · " + t.name),
  ];
  const list = db.memories || [];
  return (
    <Shell title="Money memories" setup>
      <T>
        Remember what made a purchase worthwhile, or write about a milestone.
      </T>
      <Field
        label="Link a transaction"
        icon={Heart}
        value={names[1 + items.findIndex((t) => t.id === id)]}
        press={() =>
          choose(
            "Link a transaction",
            names,
            items.findIndex((t) => t.id === id) + 1,
            (i) => pick(items[i - 1]?.id),
          )
        }
      />
      <Field
        label="A moment to remember"
        icon={Heart}
        value={note}
        set={set}
        maxLength={240}
      />
      <T c={gray}>
        Memories are included in budget backups and excluded from AI summaries.
      </T>
      <Action
        title="Keep memory"
        disabled={!note.trim()}
        press={() => {
          save({
            grove: true,
            memories: [
              { id: uid(), note: note.trim(), entry: id, date: today },
              ...list,
            ],
          });
          set("");
          pick(undefined);
        }}
      />
      <Section title="Your story" />
      {list.map((m) => (
        <React.Fragment key={m.id}>
          <Row
            title={m.date}
            sub={
              items.find((t) => t.id === m.entry)?.name || "Personal milestone"
            }
          />
          <T>{m.note}</T>
          <Link
            title="Remove memory"
            press={() => save({ memories: list.filter((x) => x.id !== m.id) })}
          />
        </React.Fragment>
      ))}
    </Shell>
  );
}
