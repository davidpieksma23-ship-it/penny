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
                [
                  "Financial planning",
                  "Payday and forecasts",
                  () => go("PlanningHub"),
                  I.ChartSpline,
                ],
                [
                  "Reports",
                  "Spending and net worth",
                  () => go("Insights", { detail: true }),
                  I.ChartNoAxesColumn,
                ],
                [
                  "Penny’s world",
                  "Check-ins and challenges",
                  () => go("Studio"),
                  I.Sun,
                ],
                [
                  "Settings",
                  "Profile and preferences",
                  () => go("Settings"),
                  I.Settings,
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
          </Arrive>
        </>
      )}
    </Shell>
  );
}
