import React from "react";
import {
  FlexWidget,
  TextWidget,
  registerWidgetTaskHandler,
  requestWidgetUpdate,
} from "react-native-android-widget";
import { forecast, fmt, iso } from "./data";
function card(name, db) {
  const f = db && forecast(db, iso());
  const title = name === "PennyDay" ? "Daily guide" : "Until payday";
  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: "match_parent",
        width: "match_parent",
        backgroundColor: "#EAE5FF",
        borderRadius: 22,
        padding: 12,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <TextWidget
        text={"Penny  ·  " + title}
        style={{ fontSize: 14, color: "#514966" }}
      />
      <TextWidget
        text={
          f
            ? fmt(
                name === "PennyDay" ? f.perDay : f.free,
                db.currency,
                false,
                db.locale,
              )
            : "Open Penny"
        }
        style={{ fontSize: 21, color: "#25263F" }}
      />
      {f && (
        <TextWidget
          text={"As of " + iso()}
          style={{ fontSize: 12, color: "#514966" }}
        />
      )}
    </FlexWidget>
  );
}
registerWidgetTaskHandler(
  async ({ widgetInfo, widgetAction, renderWidget }) => {
    if (widgetAction !== "WIDGET_DELETED")
      renderWidget(card(widgetInfo.widgetName, null));
  },
);
export function updateWidgets(db) {
  for (const widgetName of ["PennyDay", "PennyPay"])
    requestWidgetUpdate({
      widgetName,
      renderWidget: () => card(widgetName, db),
    }).catch(() => {});
}
