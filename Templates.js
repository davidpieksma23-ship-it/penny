import React, { useState } from "react";
import { View, Linking, ActivityIndicator } from "react-native";
import { Sparkles, ExternalLink } from "lucide-react-native";
import {
  Shell,
  H,
  T,
  Action,
  Row,
  Field,
  Link,
  useApp,
  s,
  palette,
} from "./ui";
import { request } from "./cloud";
import { session } from "./storage";
import { useIdentity } from "./Identity";
import { valid, short, monthName } from "./data";
import { major, cents } from "./wallet";
import { templateContext, distribute, applyTemplate } from "./templatePlan";

function splitSummary(plan) {
  if (!plan.groups) return "";
  const groups = new Map();
  plan.groups.forEach((g, i) =>
    groups.set(g, (groups.get(g) || 0) + plan.percent[i]),
  );
  return [...groups].map(([k, v]) => k + " " + v + "%").join(" · ");
}
export function Templates() {
  const { db, today, m, p, money, save, nav, demo } = useApp(),
    identity = useIdentity();
  const weekly = !!p.weekly;
  const info = templateContext(db, today, m, weekly);
  const [amount, setAmount] = useState(
      info.initial ? String(major(info.initial)) : "",
    ),
    [goal, setGoal] = useState(""),
    [busy, wait] = useState(false),
    [error, warn] = useState(""),
    [result, put] = useState(null),
    [choice, choose] = useState(null),
    [fields, edit] = useState([]);
  const period = weekly
    ? short(info.start) + " – " + short(info.end)
    : monthName(m, true);
  const total = cents(+amount);
  const stale =
    result && JSON.stringify(result.context) !== JSON.stringify(info);
  const left =
    total - fields.reduce((n, v) => n + (valid(v, true) ? cents(+v) : 0), 0);
  const ready =
    !!choice && !stale && !left && fields.every((v) => valid(v, true));
  const remaining = fields.reduce(
    (n, v, i) => n + Math.max(0, cents(+v) - cents(info.categories[i].spent)),
    0,
  );
  async function generate() {
    if (busy || !valid(amount)) return;
    wait(true);
    warn("");
    put(null);
    try {
      const auth = identity?.account || JSON.parse(await session.get());
      if (demo || !auth?.token || !auth.base)
        throw Error("Sign in to Penny to generate online templates.");
      const { period, currency, categories, unpaid, flexible } = info;
      const response = await request(
        auth.base,
        "templates",
        {
          goal: goal.trim(),
          amount: +amount,
          period,
          currency,
          categories,
          unpaid,
          flexible,
        },
        auth.token,
      );
      if (
        !Array.isArray(response?.plans) ||
        !response.plans.length ||
        response.plans.some(
          (plan) =>
            plan.percent?.length !== categories.length ||
            !distribute(total, plan.percent),
        )
      )
        throw Error("No verified templates returned. Try again.");
      put({ ...response, context: info });
    } catch (e) {
      warn(
        e.status === 401
          ? "Sign in to Penny to generate online templates."
          : e.message || "Could not generate templates. Try again.",
      );
    } finally {
      wait(false);
    }
  }
  function apply() {
    if (!ready) return;
    let done = false;
    save((current) => {
      const changes = applyTemplate(
        current,
        today,
        m,
        result.context,
        amount,
        fields,
      );
      done = !!changes;
      return changes;
    });
    if (done) nav.goBack();
    else warn("Your plan changed. Generate new options first.");
  }
  const card = (tone) => ({
    backgroundColor: palette.tones[tone],
    padding: 15,
    borderRadius: 20,
    gap: 7,
  });
  return (
    <Shell
      key={choice ? "review" : "generate"}
      title="Budget templates"
      footer={
        choice ? (
          <Action
            title={"Apply to " + period}
            disabled={!ready}
            press={apply}
          />
        ) : undefined
      }
    >
      <View style={card(0)}>
        <T b>{period}</T>
        <H size={24}>{choice?.name || "How should we split it?"}</H>
        <T>
          {choice
            ? money(+amount) + " · " + choice.why
            : "Plan the whole " +
              info.period +
              ", including what you’ve already spent. You can budget before income arrives."}
        </T>
      </View>
      {!choice ? (
        <React.Fragment>
          <Field
            label={"Amount to plan (" + db.currency + ")"}
            value={amount}
            set={(v) => {
              setAmount(v);
              put(null);
              warn("");
            }}
            editable={!busy}
            number
            selectTextOnFocus
            placeholder="0"
          />
          <Field
            label="What matters to you?"
            placeholder="Try 50/30/20 or help me save more"
            value={goal}
            editable={!busy}
            set={(v) => {
              setGoal(v);
              put(null);
              warn("");
            }}
            multiline
            maxLength={360}
          />
          {!!amount && !valid(amount) && (
            <T>Enter an amount above zero, using up to two decimal places.</T>
          )}
          {!result && (
            <T size={14}>
              Penny searches public budgeting guides. Its AI receives your goal,
              amount, category limits, spending and unpaid bill totals. Leave
              personal details out.
            </T>
          )}
          {busy && (
            <View style={s.row}>
              <ActivityIndicator />
              <T style={s.fill}>Checking guides and calculating options…</T>
            </View>
          )}
          {!result && (
            <Action
              icon={Sparkles}
              title="Generate templates"
              disabled={busy || !valid(amount)}
              press={generate}
            />
          )}
          {result && (
            <>
              <H size={22}>Compare your options</H>
              {result.plans.map((plan, i) => (
                <View key={i} style={card([2, 4, 3][i % 3])}>
                  <H size={20}>{plan.name}</H>
                  {!!plan.groups && <T b>{splitSummary(plan)}</T>}
                  <T>{plan.why}</T>
                  <T b>
                    {money(major(distribute(total, plan.percent).at(-1)))} for
                    savings
                  </T>
                  <Action
                    title="Review & edit"
                    light
                    disabled={!!stale}
                    press={() => {
                      choose(plan);
                      edit(
                        distribute(total, plan.percent).map((n) =>
                          String(major(n)),
                        ),
                      );
                    }}
                  />
                </View>
              ))}
              <Link title="Generate other options" press={generate} />
              <T b>Research sources</T>
              {result.sources.map((src) => (
                <Row
                  key={src.url}
                  title={src.title}
                  icon={ExternalLink}
                  press={() =>
                    Linking.openURL(src.url).catch(() =>
                      warn("Unable to open source."),
                    )
                  }
                />
              ))}
            </>
          )}
        </React.Fragment>
      ) : (
        <>
          <Link
            title="Compare other options"
            press={() => {
              choose(null);
              edit([]);
            }}
          />
          <T>
            These targets replace this {info.period}’s limits. Savings are a
            target. No money moves.
          </T>
          {info.categories.map((c, i) => (
            <View key={i} style={{ gap: 4 }}>
              <Field
                label={c.name + " · " + choice.percent[i] + "% suggested"}
                number
                selectTextOnFocus
                value={fields[i]}
                set={(v) => edit(fields.map((old, j) => (j === i ? v : old)))}
              />
              <T size={14}>
                Current target {money(c.limit)} ·{" "}
                {i === fields.length - 1 ? "Saved" : "Spent"} {money(c.spent)}
              </T>
              {+fields[i] < c.spent && (
                <T b>
                  Already above this target by{" "}
                  {money(c.spent - Number(fields[i]))}
                </T>
              )}
            </View>
          ))}
          <View style={card(2)}>
            <T b>
              {!fields.every((v) => valid(v, true))
                ? "Enter a valid amount for each category."
                : left === 0
                  ? "Fully allocated · " + money(+amount)
                  : money(major(Math.abs(left))) +
                    (left > 0 ? " left to assign" : " over your total")}
            </T>
            {info.unpaid > 0 && (
              <T>
                Unpaid bills this {info.period} · {money(info.unpaid)}. Check
                that the limits cover them.
              </T>
            )}
            {ready && info.free != null && remaining > cents(info.free) && (
              <T>
                Unspent targets exceed today’s available cash. This plan doesn’t
                increase Safe to spend.
              </T>
            )}
          </View>
        </>
      )}
      {!!stale && <T>Budget details changed. Generate fresh options.</T>}
      {!!error && <T accessibilityRole="alert">{error}</T>}
    </Shell>
  );
}
