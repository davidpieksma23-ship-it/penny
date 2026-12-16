import React, { useState, useRef, useEffect } from "react";
import { Linking } from "react-native";
import { Coins } from "lucide-react-native";
import { Section, Shell, H, T, Field, Action, Row, useApp, gray } from "./ui";
import { fmt, valid, round } from "./data";
import { currencies, Select } from "./Setup";
const resources = {
  USD: [
    "Budget for the full purchase price including local sales tax.",
    "Consumer Financial Protection Bureau",
    "https://www.consumerfinance.gov/consumer-tools/budgeting/",
  ],
  GBP: [
    "Check whether Council Tax payments cover ten or twelve months before setting a monthly reserve.",
    "MoneyHelper",
    "https://www.moneyhelper.org.uk/",
  ],
  EUR: [
    "Check conversion charges when paying in a different currency abroad.",
    "European Central Bank",
    "https://www.ecb.europa.eu/",
  ],
  KES: [
    "Track mobile money withdrawal fees separately from transfers.",
    "Central Bank of Kenya",
    "https://www.centralbank.go.ke/",
  ],
  NGN: [
    "Review transfer fees and keep irregular remittances separate from confirmed pay.",
    "Central Bank of Nigeria",
    "https://www.cbn.gov.ng/",
  ],
  ZAR: [
    "Include monthly account fees when comparing bank accounts.",
    "Financial Sector Conduct Authority",
    "https://www.fsca.co.za/",
  ],
  GHS: [
    "Add cash-out fees to mobile money spending estimates.",
    "Bank of Ghana",
    "https://www.bog.gov.gh/",
  ],
  INR: [
    "Check UPI mandates when listing upcoming recurring bills.",
    "Reserve Bank of India",
    "https://www.rbi.org.in/",
  ],
  CAD: [
    "Set aside the full cost including applicable provincial and federal sales taxes.",
    "Financial Consumer Agency of Canada",
    "https://www.canada.ca/en/financial-consumer-agency.html",
  ],
  AUD: [
    "Convert weekly rent to an average month by multiplying by 52 and dividing by 12.",
    "Moneysmart",
    "https://moneysmart.gov.au/",
  ],
  UGX: [
    "Record mobile money charges separately so transfers balance.",
    "Bank of Uganda",
    "https://www.bou.or.ug/",
  ],
  TZS: [
    "Compare cash-out costs with merchant payment charges before budgeting.",
    "Bank of Tanzania",
    "https://www.bot.go.tz/",
  ],
};
export function Region() {
  const { db, save, today, go } = useApp();
  const [to, target] = useState(db.currency === "USD" ? "EUR" : "USD"),
    [amount, set] = useState(""),
    [rate, quote] = useState(""),
    [msg, say] = useState("");
  const key = to + db.currency,
    cache = db.rates?.[key],
    value = rate || cache?.rate || "";
  const ok = /^\d{1,8}(\.\d{1,8})?$/.test(value) && +value > 0;
  const result = valid(amount) && ok ? round(+amount * +value) : null;
  const info = resources[db.currency];
  const sequence = useRef(0);
  useEffect(
    () => () => {
      sequence.current++;
    },
    [db, to],
  );
  async function refresh() {
    const current = ++sequence.current;
    try {
      say("Checking rates…");
      const res = await fetch(
        "https://api.frankfurter.dev/v2/rate/" + to + "/" + db.currency,
      );
      if (!res.ok) throw Error();
      const r = await res.json();
      if (sequence.current !== current) return;
      if (
        r.base !== to ||
        r.quote !== db.currency ||
        !Number.isFinite(r.rate) ||
        r.rate <= 0 ||
        !/^\d{4}-\d\d-\d\d$/.test(r.date)
      )
        throw Error();
      save({
        rates: {
          ...db.rates,
          [key]: { rate: String(r.rate), date: r.date, source: "Frankfurter" },
        },
      });
      quote("");
      say("");
    } catch {
      if (sequence.current !== current) return;
      say("No live rate available. Use a saved or manual rate.");
    }
  }
  return (
    <Shell title="Currency and region" setup>
      <Select
        label="Purchase currency"
        items={currencies.filter((c) => c !== db.currency)}
        value={to}
        set={(t) => {
          target(t);
          quote("");
          say("");
        }}
      />
      <Field
        label={"Price in " + to}
        icon={Coins}
        number
        currency={to}
        value={amount}
        set={set}
      />
      <Field
        label={db.currency + " per " + to}
        icon={Coins}
        value={rate}
        placeholder={cache?.rate || "Exchange rate"}
        set={quote}
      />
      {!!cache && (
        <T c={gray}>
          {cache.source} · {cache.date} · {cache.rate} {db.currency} per {to}
        </T>
      )}
      {result !== null && (
        <>
          <H>{fmt(result, db.currency, true, db.locale)}</H>
          <T>
            Estimate before card fees. Check the final amount before saving.
          </T>
          <Action
            title="Review converted expense"
            disabled={!valid(String(result))}
            press={() =>
              go("Entry", {
                amount: String(result),
                note: amount + " " + to + " at " + value,
              })
            }
          />
        </>
      )}
      <Action
        title="Remember manual rate"
        disabled={!ok || !rate}
        press={() => {
          save({
            rates: {
              ...db.rates,
              [key]: { rate, date: today, source: "Manual" },
            },
          });
          quote("");
        }}
      />
      <Action title="Get reference rate" press={refresh} />
      <T c={gray}>
        Requests only the currency pair from Frankfurter. Saved rates work
        offline.
      </T>
      {!!msg && <T>{msg}</T>}
      {info && (
        <>
          <Section title={db.currency + " budgeting tip"} />
          <T>{info[0]}</T>
          <Row
            title={info[1]}
            sub="Open official website"
            press={() =>
              Linking.openURL(info[2]).catch(() =>
                say("Unable to open the website."),
              )
            }
          />
        </>
      )}
    </Shell>
  );
}
