import { palette } from "./ui";
import { Pocket } from "./MoneyMotion";
import React, { useState } from "react";
import { View } from "react-native";
import {
  Wallet,
  Layers,
  Landmark,
  Smartphone,
  PiggyBank,
  Banknote,
  CreditCard,
  Check,
  Search,
} from "lucide-react-native";
import { Btn, Row, Sheet, T, Field, gray, s, useApp } from "./ui";
import { totals, major } from "./wallet";

const icons = {
  Bank: Landmark,
  Cash: Banknote,
  Savings: PiggyBank,
  "Mobile money": Smartphone,
  "Credit card": CreditCard,
};
const colors = ["#e6d6ff", "#c9edff", "#b6efd9", "#ffd4e1", "#ffe49d"];

export function AccountPicker({ value, onChange, onOpen }) {
  const { db } = useApp();
  const [open, setOpen] = useState(false);
  const current = db.wallets?.find((w) => w.name === value);
  return (
    <>
      <Row
        title={value || "All accounts"}
        icon={value ? icons[current?.kind] || Wallet : Layers}
        press={() => {
          onOpen?.();
          setOpen(true);
        }}
      />
      {open && (
        <Choices
          value={value}
          close={() => setOpen(false)}
          select={(name) => {
            setOpen(false);
            onChange(name);
          }}
        />
      )}
    </>
  );
}

export function Choices({ value, close, select, names, title }) {
  const { db, money } = useApp();
  const [hidden, hide] = useState(!!db.hidden),
    [query, search] = useState("");
  const accounts = db.confirmed ? totals(db) : null;
  const wallets = new Map(accounts?.values.map((w) => [w.name, w]));
  const options = names ?? db.accounts;
  const matches = options.filter((name) =>
    name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function option(name, index) {
    const all = name === null,
      selected = name === value,
      w = wallets.get(name);
    const amount = all
      ? db.accounts.every((n) => wallets.has(n))
        ? accounts?.net
        : null
      : w?.value;
    const Icon = all ? Layers : icons[w?.kind] || Wallet;
    const title = all ? "All accounts" : name;
    const sub = all
      ? db.accounts.length +
        (db.accounts.length === 1 ? " account" : " accounts")
      : w?.archived
        ? "Archived"
        : w?.kind || "Account";
    const balance =
      amount == null
        ? "Unconfirmed"
        : hidden
          ? "••••"
          : money(major(amount), true);
    return (
      <Btn
        key={all ? "all" : "account-" + name}
        selected={selected}
        label={[title, sub, balance].join(", ")}
        onPress={() => select(name)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 11,
          padding: 12,
          borderRadius: 19,
          borderWidth: 1.5,
          borderColor: selected
            ? palette.id === "original"
              ? "#fb701e"
              : palette.accent
            : "#e8dfd2",
          backgroundColor:
            palette.id === "original"
              ? selected
                ? "#ffead6"
                : "#fffdf7"
              : selected
                ? palette.tones[3]
                : palette.paper,
        }}
      >
        <View
          style={[
            s.center,
            {
              width: 42,
              height: 42,
              borderRadius: 14,
              backgroundColor:
                palette.id === "original"
                  ? all
                    ? "#ffda45"
                    : colors[index % colors.length]
                  : palette.tones[all ? 0 : index % 5],
            },
          ]}
        >
          <Icon color="#211911" size={22} />
        </View>
        <View style={s.fill}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              flexWrap: "wrap",
              justifyContent: "space-between",
              columnGap: 8,
            }}
          >
            <T b size={17} style={{ flexShrink: 1 }}>
              {title}
            </T>
            <T b size={16} style={{ flexShrink: 1 }}>
              {balance}
            </T>
          </View>
          <T size={14} c={gray}>
            {sub}
          </T>
        </View>
        <View
          style={[
            s.center,
            {
              width: 23,
              height: 23,
              borderRadius: 12,
              borderWidth: 1.5,
              borderColor: selected ? palette.accent : "#bdb2a4",
              backgroundColor: selected ? palette.accent : "transparent",
            },
          ]}
        >
          {selected && <Check color="#211911" strokeWidth={3} size={16} />}
        </View>
      </Btn>
    );
  }

  return (
    <Sheet
      title={title || (names ? "Switch account" : "Filter by account")}
      close={close}
    >
      <Pocket hidden={hidden} hide={hide}>
        <T b>{hidden ? "Balances hidden" : "Current balances"}</T>
      </Pocket>
      {options.length > 5 && (
        <Field
          icon={Search}
          label="Search accounts"
          value={query}
          set={search}
        />
      )}
      {!names && !query.trim() && option(null, -1)}
      {matches.map((name) => option(name, options.indexOf(name)))}
      {!matches.length && !!query.trim() && <T>No matching accounts.</T>}
    </Sheet>
  );
}
