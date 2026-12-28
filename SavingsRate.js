import React, { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { Panel } from "./Panels";
import { T, H, Field, Link, useApp } from "./ui";
import { request } from "./cloud";
import { session } from "./storage";
import { useIdentity } from "./Identity";
export const earns = (w) =>
  w.kind === "Savings" ||
  /savings?|ziidi|m[ -]?shwari|kcb[ -]?m[ -]?pesa|money market|fixed deposit|\bmmf\b/i.test(
    w.name,
  );
export function rateError(r = {}) {
  if (r.apr && (!/^\d+(\.\d{1,4})?$/.test(r.apr) || +r.apr > 100))
    return "Enter an annual percentage from 0 to 100.";
  if (
    r.link &&
    !/^https:\/\/([a-z0-9-]+\.)+[a-z]{2,}(\/[^?#\s]*)?$/i.test(r.link)
  )
    return "Use a public HTTPS page without query parameters or fragments.";
}
export function RateFields({ value: r = {}, set }) {
  return (
    <Panel tone={3}>
      <H size={19}>Interest · optional</H>
      <T>Enter the annual rate or add a public page to check it.</T>
      <Field
        label="Annual interest (%)"
        keyboardType="decimal-pad"
        placeholder="4.00"
        value={r.apr || ""}
        set={(apr) => set({ ...r, apr, pending: null })}
      />
      <Field
        label="Public rate link"
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="https://…"
        value={r.link || ""}
        set={(link) =>
          set({ apr: r.apr, link: link.trim(), product: r.product })
        }
      />
      {!!r.link && (
        <>
          <Field
            label="Product (optional)"
            maxLength={100}
            placeholder="e.g. Ziidi"
            value={r.product || ""}
            set={(product) => set({ apr: r.apr, link: r.link, product })}
          />
          <T size={14}>
            When signed in, Penny checks daily while active. Penny receives the
            link and sends public excerpts and the product to AI. Never paste
            private links or personal details. Clear the link to stop.
          </T>
        </>
      )}
    </Panel>
  );
}
function patch(save, w, change) {
  save((db) => {
    const target = db.wallets?.find((a) => a.id === w.id);
    if (
      !target ||
      target.archived ||
      JSON.stringify(target.rate) !== JSON.stringify(w.rate)
    )
      return;
    return {
      wallets: db.wallets.map((a) =>
        a === target ? { ...a, rate: { ...a.rate, ...change } } : a,
      ),
    };
  });
}
export function RateMonitor() {
  const { db, save, demo } = useApp(),
    identity = useIdentity(),
    busy = useRef(false);
  useEffect(() => {
    if (demo || !db?.wallets?.some((w) => w.rate?.link && !w.archived)) return;
    let active = true;
    async function check() {
      if (busy.current || AppState.currentState === "background") return;
      busy.current = true;
      try {
        const auth = identity?.account || JSON.parse(await session.get());
        if (!auth?.token || !auth.base) return;
        for (const w of db.wallets) {
          const r = w.rate;
          if (
            !active ||
            !r?.link ||
            w.archived ||
            Date.now() - r.at < (r.failed ? 3600000 : 86400000)
          )
            continue;
          let result;
          try {
            const { percent, quote } = await request(
              auth.base,
              "savings-rate",
              { link: r.link, product: r.product || "" },
              auth.token,
            );
            if (!Number.isFinite(percent) || !quote) throw Error();
            result = {
              failed: false,
              quote,
              pending:
                r.apr !== "" && r.apr != null && +r.apr === percent
                  ? null
                  : percent,
            };
          } catch {
            result = { failed: true, pending: null };
          }
          if (active) patch(save, w, { ...result, at: Date.now() });
        }
      } catch {
      } finally {
        busy.current = false;
      }
    }
    check();
    const timer = setInterval(check, 60000),
      sub = AppState.addEventListener("change", (state) => {
        if (state === "active") check();
      });
    return () => {
      active = false;
      clearInterval(timer);
      sub.remove();
    };
  }, [db?.wallets, demo, identity?.account]);
  return null;
}
export function RateCard({ w, display }) {
  const { save, go } = useApp(),
    r = w.rate || {};
  if (w.archived || !earns(w)) return null;
  return (
    <Panel tone={3}>
      <H size={19}>{r.apr ? r.apr + "% per year" : "Savings interest"}</H>
      {!!r.apr && (
        <T>
          About {display((Math.max(0, w.value) * Number(r.apr)) / 10000, true)}{" "}
          a year at this balance, before tax and fees. Estimate only.
        </T>
      )}
      {!!r.link && (
        <>
          <T size={14}>
            {r.failed
              ? "Couldn’t verify the rate. Check the public link or enter it manually."
              : r.at
                ? "Checked " + new Date(r.at).toLocaleDateString()
                : "Waiting for an online check · Sign in required"}
          </T>
          {r.pending != null && (
            <>
              <H size={19}>Found {r.pending}% per year</H>
              <T>{r.quote}</T>
              <Link
                title={"Use " + r.pending + "%"}
                press={() =>
                  patch(save, w, { apr: String(r.pending), pending: null })
                }
              />
              <Link
                title="Dismiss"
                press={() => patch(save, w, { pending: null })}
              />
            </>
          )}
          {!!r.at && (
            <Link
              title="Check again"
              press={() => patch(save, w, { at: 0, pending: null })}
            />
          )}
        </>
      )}
      <Link
        title="Edit interest"
        press={() => go("Wallets", { edit: w.name })}
      />
    </Panel>
  );
}
