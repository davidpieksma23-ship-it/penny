import React, { useState } from "react";
import { View } from "react-native";
import {
  Gift,
  Plus,
  Armchair,
  EllipsisVertical,
  CalendarDays,
  Coins,
  ChevronRight,
  ChevronLeft,
  Check,
  Pencil,
  Trash2,
} from "lucide-react-native";
import {
  Shell,
  Sheet,
  T,
  Action,
  Link,
  Btn,
  Field,
  Row,
  Circle,
  Calendar,
  Bar,
  useApp,
  s,
  palette,
  gray,
  red,
} from "./ui";
import { forecast, uid, monthName, shift, stamp } from "./data";
import { later } from "./projections";
import { major } from "./wallet";
import { parseWishPrice, wishProgress, wishGoal } from "./wishLogic";

function reviewDate(date) {
  return new Date(date + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function Editor({ wish, close }) {
  const { today, save, db } = useApp();
  const [name, setName] = useState(wish?.name || "");
  const [price, setPrice] = useState(wish ? String(major(wish.price)) : "");
  const [date, setDate] = useState(wish?.date || later(today, 2));
  const [month, show] = useState(null);
  const amount = parseWishPrice(price);
  const old = date < today && date !== wish?.date;
  function submit() {
    if (!name.trim() || !amount || old) return;
    const entry = {
      id: wish?.id || uid(),
      name: name.trim(),
      price: amount,
      date,
    };
    if (
      save((current) => {
        const list = current.wishes || [];
        return {
          wishes: wish
            ? list.map((w) => (w.id === entry.id ? { ...w, ...entry } : w))
            : [entry, ...list],
        };
      }) !== false
    )
      close();
  }
  return (
    <Sheet title={wish ? "Edit wish" : "New wish"} close={close}>
      <Field
        label="Wish name"
        icon={Gift}
        value={name}
        set={setName}
        placeholder="Furnish house"
      />
      <Field
        label={"Price (" + db.currency + ")"}
        icon={Coins}
        keyboardType="decimal-pad"
        value={price}
        set={setPrice}
        maxLength={16}
        placeholder="0.00"
      />
      {!!price && !amount && (
        <T c={red} size={14}>
          Enter a positive price with up to two decimal places.
        </T>
      )}
      {wish?.goalId && (
        <T size={14} c={gray}>
          Editing a wish leaves its savings goal unchanged.
        </T>
      )}
      <T b>Review in</T>
      <View style={s.row}>
        {[1, 2, 30].map((n) => {
          const d = later(today, n),
            on = date === d,
            label = n === 1 ? "1 day" : n + " days";
          return (
            <Btn
              key={n}
              label={label}
              selected={on}
              outer={s.fill}
              style={[
                s.row,
                s.center,
                {
                  gap: 3,
                  minHeight: 48,
                  borderRadius: 14,
                  backgroundColor: on ? palette.tones[0] : palette.paper,
                  borderWidth: 1,
                  borderColor: on ? palette.tones[0] : palette.ink,
                },
              ]}
              onPress={() => {
                setDate(d);
                show(null);
              }}
            >
              <T size={14} b>
                {label}
              </T>
              {on && <Check size={15} />}
            </Btn>
          );
        })}
      </View>
      <Row
        title={"Review on " + reviewDate(date)}
        icon={CalendarDays}
        press={() => show(month ? null : date.slice(0, 7))}
      />
      {month && (
        <>
          <View style={s.split}>
            <Circle
              label="Previous month"
              icon={ChevronLeft}
              press={() => show(shift(month, -1))}
            />
            <T b>{monthName(month, true)}</T>
            <Circle
              label="Next month"
              icon={ChevronRight}
              press={() => show(shift(month, 1))}
            />
          </View>
          <Calendar
            m={month}
            selected={month === date.slice(0, 7) ? Number(date.slice(-2)) : 0}
            choose={(day) => {
              setDate(stamp(month, day));
              show(null);
            }}
          />
        </>
      )}
      {old && <T c={red}>Choose today or a future date.</T>}
      <T size={14} c={gray}>
        {db.wishPing
          ? "Wish list reminders are on."
          : "For phone alerts, enable Wish list review in Reminders."}
      </T>
      <Action
        title={wish ? "Save changes" : "Save wish"}
        disabled={!name.trim() || !amount || old}
        press={submit}
      />
    </Sheet>
  );
}

function WishCard({ wish: w, menu }) {
  const { db, today, money, go, save } = useApp();
  const amount = major(w.price),
    f = forecast(db, today, amount),
    progress = wishProgress(w, db.goals);
  const Icon = /house|furni|sofa|chair/i.test(w.name) ? Armchair : Gift;
  const fmt = (v) => (db.hidden ? "••••" : money(v));
  function create() {
    if (progress) return go("Goal", { id: progress.goal.id });
    const goal = wishGoal(w, uid(), shift(today.slice(0, 7), 6));
    if (
      save((current) => {
        const wish = current.wishes?.find((x) => x.id === w.id);
        if (!wish || wishProgress(wish, current.goals)) return null;
        return {
          goals: [...current.goals, goal],
          wishes: current.wishes.map((x) =>
            x.id === w.id ? { ...x, goalId: goal.id } : x,
          ),
        };
      }) !== false
    )
      go("Goal", { id: goal.id });
  }
  return (
    <View
      style={{
        backgroundColor: "#fffcf8",
        padding: 16,
        borderRadius: 22,
        gap: 12,
        borderColor: "#44240918",
        borderWidth: 1,
      }}
    >
      <View style={s.row}>
        <View
          style={[
            s.center,
            {
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: palette.tones[0],
            },
          ]}
        >
          <Icon size={24} />
        </View>
        <T b size={21} style={s.fill}>
          {w.name}
        </T>
        <Circle
          icon={EllipsisVertical}
          label={"Options for " + w.name}
          press={menu}
        />
      </View>
      <T b size={26}>
        {fmt(amount)}
      </T>
      <View style={s.row}>
        <CalendarDays size={18} />
        <T style={s.fill}>
          {w.date <= today ? "Ready to review" : "Review " + reviewDate(w.date)}
        </T>
      </View>
      {!db.hidden && progress && (
        <View style={{ gap: 7 }}>
          <T b>
            {fmt(progress.amount)} saved ·{" "}
            {progress.left ? fmt(progress.left) + " to go" : "Target reached"}
          </T>
          <Bar value={progress.ratio} dark />
        </View>
      )}
      {!db.hidden && (
        <View
          style={{
            backgroundColor:
              f && !f.reviewHold
                ? f.free < 0
                  ? "#ffeadc"
                  : "#dff3e6"
                : palette.tones[0],
            padding: 14,
            gap: 5,
            borderRadius: 16,
          }}
        >
          <T b size={15}>
            If you buy today
          </T>
          {!f || f.reviewHold ? (
            <T>Check Safe to spend for an estimate.</T>
          ) : (
            <>
              <T b size={21} c={f.free < 0 ? red : "#176043"}>
                {fmt(Math.abs(f.free))}
                {f.free < 0 ? " short" : " left"}
              </T>
              <T size={14}>
                {f.free < 0
                  ? "Adding a wish doesn’t spend or reserve money."
                  : fmt(f.perDay) + " per day after this purchase"}
              </T>
            </>
          )}
        </View>
      )}
      <View
        style={[s.row, { flexWrap: "wrap", justifyContent: "space-between" }]}
      >
        <Action
          light
          title={progress ? "View savings goal" : "Create savings goal"}
          press={create}
        />
        <Link
          title="Save instead"
          press={() => go("Coach", { price: String(amount), wish: w.id })}
        />
      </View>
      {!progress && (
        <T size={13} c={gray}>
          New goals start with a six-month deadline. You can edit it anytime.
        </T>
      )}
    </View>
  );
}

export function Wishes() {
  const { db, save, money } = useApp(),
    list = db.wishes || [];
  const [modal, set] = useState(null),
    close = () => set(null);
  const selected = list.find((w) => w.id === modal?.id);
  const add = () => set({ type: "edit" });
  return (
    <Shell
      setup
      title="Wish list"
      right={<Circle icon={Plus} label="New wish" press={add} />}
      footer={<Action title="Add wish" icon={Plus} press={add} />}
    >
      <View
        style={[
          s.split,
          {
            padding: 16,
            backgroundColor:
              palette.id === "original" ? "#f5e8da" : palette.tones[3],
            borderRadius: 16,
            flexWrap: "wrap",
          },
        ]}
      >
        <T b>
          {list.length} {list.length === 1 ? "wish" : "wishes"}
        </T>
        <T b>
          {db.hidden
            ? "••••"
            : money(major(list.reduce((n, w) => n + w.price, 0)))}{" "}
          total
        </T>
      </View>
      {!list.length && (
        <View style={[s.center, { paddingVertical: 52, gap: 12 }]}>
          <Gift size={42} />
          <T b size={23}>
            What’s on your list?
          </T>
          <T c={gray} style={{ textAlign: "center" }}>
            Add a wish to see how buying it would affect your daily spending.
          </T>
        </View>
      )}
      {list.map((w) => (
        <WishCard
          key={w.id}
          wish={w}
          menu={() => set({ type: "menu", id: w.id })}
        />
      ))}
      {modal?.type === "edit" && (!modal.id || selected) && (
        <Editor wish={selected} close={close} />
      )}
      {selected && modal.type === "menu" && (
        <Sheet title="Wish options" close={close}>
          <T b>{selected.name}</T>
          <Row
            title="Edit wish"
            icon={Pencil}
            press={() => set({ ...modal, type: "edit" })}
          />
          <Row
            title="Remove wish"
            icon={Trash2}
            press={() => set({ ...modal, type: "delete" })}
          />
        </Sheet>
      )}
      {selected && modal.type === "delete" && (
        <Sheet title="Remove wish?" close={close}>
          <T>
            Remove {selected.name} from your list? Your goals and savings will
            stay intact.
          </T>
          <Action
            title="Remove wish"
            press={() => {
              save((current) => ({
                wishes: (current.wishes || []).filter(
                  (x) => x.id !== selected.id,
                ),
              }));
              close();
            }}
          />
          <Action title="Cancel" light press={close} />
        </Sheet>
      )}
    </Shell>
  );
}
