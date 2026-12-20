import React, { useState } from "react";
import * as I from "lucide-react-native";
import { Shell, Row, Field, T, Sheet, useApp, Link, H } from "./ui";
import { Tiles } from "./Panels";
import { Arrive } from "./Motion";
import { searchPenny } from "./navigation";
const panels = {
  Planning: [
    ["Payday", "Payday"],
    ["Cash-flow forecast", "Projection"],
    ["Purchase simulator", "Simulation"],
    ["Financial time machine", "Timeline"],
    ["Stress test", "Stress"],
    ["Net worth", "Worth"],
    ["Monthly review", "Review"],
    ["Payday forecast", "Forecast"],
    ["Savings near you", "Advisor", { tab: "savings" }],
  ],
  "Data & integrations": [
    ["Cloud and security", "Settings", { page: "Account & privacy" }],
    ["Back up or restore", "Backup"],
    ["Import transactions", "ImportCSV"],
    ["Export and manage data", "Settings", { page: "Data & help" }],
    ["WhatsApp", "WhatsApp"],
    ["Transaction detection", "Advisor", { tab: "alerts" }],
  ],
};
export function Directory() {
  const { db, go, demo, now, p } = useApp(),
    [query, type] = useState(""),
    [limit, more] = useState(20);
  const results = p.panel ? panels[p.panel] : searchPenny(db, query, now, demo);
  return (
    <Shell title={p.panel || "More"}>
      {!p.panel && (
        <Field
          icon={I.Search}
          label="Search Penny"
          placeholder="Account, transaction or task"
          value={query}
          set={(v) => {
            type(v);
            more(20);
          }}
        />
      )}
      {query.trim() || p.panel ? (
        <>
          {!p.panel && <Link title="Clear search" press={() => type("")} />}
          {!results.length && (
            <T>No results. Try a merchant or a shorter name.</T>
          )}
          {results
            .slice(0, limit)
            .map(([title, route, params, sub], i) =>
              demo && ["Backup", "ImportCSV"].includes(route) ? null : (
                <Row
                  key={i}
                  title={title}
                  sub={sub}
                  press={() => go(route, params)}
                />
              ),
            )}
          {results.length > limit && (
            <Link title="Show more" press={() => more(limit + 20)} />
          )}
        </>
      ) : (
        <>
          <Arrive>
            <Tiles
              items={[
                [
                  "Accounts",
                  "Balances and transfers",
                  () => go("Wallets"),
                  I.Wallet,
                ],
                [
                  "Bills",
                  "Payments and renewals",
                  () => go("Bills"),
                  I.ReceiptText,
                ],
                [
                  "Spending",
                  "Activity and analytics",
                  () => go("Activity"),
                  I.ChartNoAxesColumn,
                ],
                [
                  "Calendar",
                  "Dates and envelopes",
                  () => go("Envelopes", { calendar: true }),
                  I.CalendarDays,
                ],
                [
                  "Planning",
                  "Forecasts and reports",
                  () => go("Directory", { panel: "Planning" }),
                  I.ChartSpline,
                ],
                [
                  "Penny’s world",
                  "Check-ins and challenges",
                  () => go("Studio"),
                  I.Sun,
                ],
              ]}
            />
          </Arrive>
          <Arrive delay={80}>
            {!demo && (
              <Row
                title="Household"
                icon={I.Users}
                press={() => go("Household")}
              />
            )}
            <Row
              title="Data & integrations"
              icon={I.Database}
              press={() => go("Directory", { panel: "Data & integrations" })}
            />
            <Row
              title="Settings"
              icon={I.Settings}
              press={() => go("Settings")}
            />
            <Row
              title="Help & support"
              icon={I.CircleHelp}
              press={() => go("Help")}
            />
          </Arrive>
        </>
      )}
    </Shell>
  );
}
