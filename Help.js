import React, { useState } from "react";
import { View } from "react-native";
import { Plus, Minus, Cloud, ShieldCheck, Bell } from "lucide-react-native";
import {
  Shell,
  Btn,
  Action,
  Field,
  T,
  H,
  Row,
  useApp,
  s,
  ink,
  gray,
} from "./ui";
import { Print } from "./Paper";
import { pennyServer } from "./publicConfig";
const faqs = [
  [
    "How do I create and pay a bill?",
    "Open Bills from Home, then Add bill. Enter the name and amount, choose a frequency and first due date, then review before saving. Once you have paid, tap the bill, choose the account and select Mark paid today. Penny only records payments.",
    "Open bills",
    "Bills",
  ],
  [
    "How do I roll over unused money?",
    "Open Budget, then Rollover. Enable monthly reviews. Check each account against your actual balance. Resolve differences before you approve all or part of the available amount as protected savings.",
    "Review rollover",
    "Rollover",
  ],
  [
    "How do I move to another phone?",
    "On your old phone open Account & sync and check that Penny Cloud has your latest entries. Then sign in on the new phone using the same sign-in method. Keep the old app until you see the entries on the new phone.",
    "Account & sync",
    "Auth",
  ],
  [
    "Where are my missing entries?",
    "Open Account & sync and choose Find saved budgets. Compare entry counts and dates before replacing any copy. If you previously made a Drive backup, check that too.",
    "Find my copies",
    "Auth",
  ],
  [
    "How do I add income in chat?",
    "Tell Penny the amount and where it came from. For example, “I received 5000 from my family.” Check the income amount and wallet, then approve the entry.",
    "Ask Penny",
    "Companion",
  ],
  [
    "Why is my safe-to-spend amount lower than my balance?",
    "Start with spendable accounts. Subtract unpaid bills and subscriptions due today or overdue, protected savings, pending payments and your buffer. Divide what’s left by the days until payday. For freelance work, choose No fixed income in Budget. Penny uses your chosen number of weeks instead.",
    "See the breakdown",
    "Safe",
  ],
  [
    "Why didn’t Penny detect a payment?",
    "Search for Transaction alerts in More. Allow notification access and enable incoming SMS for M-PESA if available. Set up automatic recording with your current M-PESA, Ziidi, M-Shwari and KCB M-PESA balances. Matching transactions post when Penny is open or next unlocked. Allow Penny to run in the background. After force-stopping Penny, open it again. Check drafts before adding a missed payment manually.",
    "Budget check-in",
    "Advisor",
  ],
  [
    "Why aren’t bill alerts arriving?",
    "Allow notifications in your phone settings, check the bill date and enable reminders. Paid bills won’t alert again.",
    "Bill reminders",
    "Bills",
    { alerts: true },
  ],
  [
    "How do I keep chat history?",
    "Leave Save chats on in the chat menu. Signed-in budgets back up saved chats online. Open History to continue a conversation. Unsaved chats disappear when you leave.",
    "Open chat",
    "Companion",
  ],
  [
    "Can I attach a receipt?",
    "Use the picture icon in chat. Check the preview and remove private information before sending. ImageKit storage must be configured. Photo interpretation also needs a vision model.",
    "Open chat",
    "Companion",
  ],
  [
    "What if a reply is slow?",
    "Check your connection and sign-in. If a message fails, tap Retry online under that message. Review any pending entry before sending it again.",
  ],
];
export function Help() {
  const { go, demo, syncStatus, reset, replayTour } = useApp();
  const [tab, change] = useState("FAQ"),
    [query, type] = useState(""),
    [expanded, expand] = useState(""),
    [status, say] = useState("");
  const matches = faqs.filter(([q, a]) =>
    (q + " " + a).toLowerCase().includes(query.trim().toLowerCase()),
  );
  async function check() {
    say("Checking…");
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 15000);
    try {
      const r = await fetch(pennyServer + "/health", {
        signal: controller.signal,
      });
      const data = await r.json();
      if (!r.ok || !data.ok) throw Error();
      say(
        "Penny Cloud is reachable." +
          (data.guidance === false ? " AI is not configured." : "") +
          (data.chatImages === false
            ? " Photo storage is not configured."
            : ""),
      );
    } catch {
      say("Couldn’t reach Penny Cloud. Check your connection and try again.");
    } finally {
      clearTimeout(timer);
    }
  }
  return (
    <Shell setup title="Help">
      <Action
        light
        title="Replay Penny’s guided tour"
        press={() => {
          replayTour();
          reset("Home");
        }}
      />
      <View style={s.row}>
        {["FAQ", "Ask Penny", "Tools"].map((name) => (
          <Btn
            key={name}
            outer={s.fill}
            style={[
              s.center,
              {
                paddingVertical: 12,
                borderRadius: 16,
                backgroundColor: tab === name ? "#ffb982" : "#eee4d8",
              },
            ]}
            label={name}
            selected={tab === name}
            onPress={() => {
              type("");
              change(name);
            }}
          >
            <T b size={15} c="#17100f">
              {name}
            </T>
          </Btn>
        ))}
      </View>
      {tab === "FAQ" ? (
        <>
          <Field label="Search questions" value={query} set={type} />
          {matches.map(([q, a, title, page, params]) => (
            <View key={q}>
              <Btn
                label={q}
                onPress={() => expand(expanded === q ? "" : q)}
                style={[s.row, { paddingVertical: 12 }]}
              >
                <T b style={s.fill}>
                  {q}
                </T>
                {expanded === q ? (
                  <Minus color={ink} size={19} />
                ) : (
                  <Plus color={ink} size={19} />
                )}
              </Btn>
              {expanded === q && (
                <View style={{ gap: 12, paddingBottom: 12 }}>
                  <T c={gray}>{a}</T>
                  {!!page && (!demo || page !== "Auth") && (
                    <Action
                      light
                      title={title}
                      press={() => go(page, params)}
                    />
                  )}
                </View>
              )}
              <View style={s.rule} />
            </View>
          ))}
          {!matches.length && (
            <T>No matching questions. Try another word or ask Penny.</T>
          )}
        </>
      ) : tab === "Ask Penny" ? (
        <>
          <Print id="face" max={96} />
          <H size={21}>What can I help with?</H>
          <Field
            label="Your question"
            value={query}
            set={type}
            maxLength={360}
            multiline
          />
          <T c={gray}>
            Check your question in chat before sending it to Penny’s online AI.
            Leave out PINs and passwords.
          </T>
          <Action
            title="Open in chat"
            press={() => go("Companion", { question: query.trim() })}
          />
        </>
      ) : (
        <>
          <H size={20}>Connection and backups</H>
          <T>{syncStatus || "Check your connection to Penny Cloud."}</T>
          <Action
            light
            title="Check connection"
            press={check}
            disabled={status === "Checking…"}
          />
          {!!status && <T c={gray}>{status}</T>}
          {!demo && (
            <Row title="Account & sync" icon={Cloud} press={() => go("Auth")} />
          )}
          <Row
            title="Privacy"
            icon={ShieldCheck}
            press={() => go("Security")}
          />
          <Row
            title="Bill reminders"
            icon={Bell}
            press={() => go("Bills", { alerts: true })}
          />
        </>
      )}
    </Shell>
  );
}
