import React, { useState, useEffect } from "react";
import { View } from "react-native";
import { Field, Btn, T, Link, gray, s, ink, lime, useMotionOff } from "./ui";
import { CategoryArt, available } from "./CategoryArt";
import { catalogNames, defaultIcons } from "./categories";
const favorites = [
  ...defaultIcons,
  "HeartHandshake",
  "Utensils",
  "Coffee",
  "GraduationCap",
  "HeartPulse",
  "PawPrint",
  "Baby",
  "Shirt",
  "Car",
  "Gift",
  "Dumbbell",
  "Plane",
  "Briefcase",
  "Church",
  "Wifi",
  "Smartphone",
  "HandCoins",
  "Stethoscope",
  "Fuel",
  "Music",
  "Pizza",
  "Flower2",
  "BookOpen",
  "Bike",
  "Building2",
  "Scissors",
  "CupSoda",
  "ShoppingBag",
  "Ticket",
  "Folder",
];
const synonyms = {
  HeartHandshake: "donations charity giving",
  Utensils: "food restaurant meals",
  GraduationCap: "school education fees",
  PawPrint: "pets",
  HeartPulse: "health medical",
  Smartphone: "phone airtime data",
  Shirt: "clothes clothing",
  Dumbbell: "gym fitness",
  Church: "tithe",
  Car: "transport taxi",
  House: "housing rent",
  ShoppingCart: "groceries",
  Gamepad2: "fun games",
  ReceiptText: "bills",
};
const label = (name) => name.replace(/([a-z])([A-Z])/g, "$1 $2");
let online;
export function IconPicker({ value, select, cancel }) {
  const [names, load] = useState(online),
    [query, type] = useState(""),
    [page, turn] = useState(0),
    [status, report] = useState("Loading online icons…"),
    [retry, again] = useState(0);
  useEffect(() => {
    if (online) return;
    const controller = new AbortController();
    let live = true;
    const timeout = setTimeout(() => controller.abort(), 8000);
    report("Loading online icons…");
    fetch("https://api.iconify.design/collection?prefix=lucide", {
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((data) => {
        const catalog = catalogNames(data).filter((n) => available.has(n));
        if (!catalog.length) throw Error();
        online = catalog;
        if (live) load(catalog);
      })
      .catch(() => {
        if (live) report("Offline · using device icons");
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      live = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [retry]);
  const q = query.trim().toLowerCase();
  const results = [...new Set([...favorites, ...(names || available)])].filter(
    (n) =>
      available.has(n) &&
      (label(n) + " " + n + " " + (synonyms[n] || ""))
        .toLowerCase()
        .includes(q),
  );
  const still = useMotionOff();
  const start = page * 20;
  return (
    <>
      <Field
        label="Search icons"
        placeholder="Food, pets, travel…"
        value={query}
        set={(v) => {
          type(v);
          turn(0);
        }}
      />
      <T c={gray} size={14}>
        {names ? "Lucide via Iconify · " + results.length + " icons" : status}
      </T>
      {status.startsWith("Offline") && !names && (
        <Link title="Retry online" press={() => again(retry + 1)} />
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
        {results.slice(start, start + 20).map((n) => (
          <Btn
            outer={{ width: "20%" }}
            style={[
              s.center,
              {
                minHeight: 50,
                borderRadius: 14,
                backgroundColor: n === value ? lime : "transparent",
              },
            ]}
            label={"Use " + label(n)}
            selected={n === value}
            key={n}
            onPress={() => select(n)}
          >
            <CategoryArt name={n} size={25} color={ink} still={still || !q} />
          </Btn>
        ))}
      </View>
      {!results.length && <T>Try another icon name.</T>}
      <View style={s.split}>
        {page > 0 ? (
          <Link title="Previous" press={() => turn(page - 1)} />
        ) : (
          <View />
        )}
        {start + 20 < results.length && (
          <Link title="Next icons" press={() => turn(page + 1)} />
        )}
      </View>
      <Link title="Back to categories" press={cancel} />
    </>
  );
}
