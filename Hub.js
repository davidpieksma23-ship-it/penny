import React, { useState } from "react";
import * as I from "lucide-react-native";
import { Shell, Row, Field, T, useApp, Link } from "./ui";
import { Tiles } from "./Panels";
import { Arrive } from "./Motion";
import { searchPenny } from "./navigation";
export function Directory() {
  const { db, go, demo, now } = useApp(),
    [query, type] = useState(""),
    [limit, more] = useState(20);
  const results = searchPenny(db, query, now, demo);
  return (
    <Shell title="More">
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
      {query.trim() ? (
        <>
          <Link title="Clear search" press={() => type("")} />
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
                ["Payday", "Split your income", () => go("Payday"), I.Wallet],
                [
                  "Cash flow",
                  "Forecasts and scenarios",
                  () => go("Projection"),
                  I.ChartSpline,
                ],
                [
                  "Monthly review",
                  "Income and spending",
                  () => go("Review"),
                  I.CalendarDays,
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
              title="Settings"
              sub="Profile, preferences, data and help"
              icon={I.Settings}
              press={() => go("Settings")}
            />
          </Arrive>
        </>
      )}
    </Shell>
  );
}
