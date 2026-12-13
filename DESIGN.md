---
name: Penny
description: A monthly budget built around the amount left to spend.
colors:
  ink: "#17191a"
  lime: "#c5ea5b"
  mint: "#f1fce7"
  white: "#ffffff"
  gray: "#51554e"
  line: "#e7e9e6"
  red: "#a62b27"
typography:
  balance: {fontFamily: Roboto Condensed, fontWeight: 700, fontSize: 40px, letterSpacing: -0.032em}
  action: {fontFamily: Roboto Condensed, fontWeight: 700, fontSize: 16px, letterSpacing: -0.032em}
  body: {fontFamily: Manrope, fontWeight: 500, fontSize: 15px}
rounded:
  panel: 24px
  field: 14px
  pill: 40px
  meter: 10px
spacing:
  row: 10px
  panel: 18px
  balance: 22px
components:
  action: {backgroundColor: "{colors.lime}", textColor: "{colors.ink}", rounded: "{rounded.pill}", typography: "{typography.action}"}
  round: {backgroundColor: "{colors.white}", size: 48px}
  field: {backgroundColor: "{colors.white}", rounded: "{rounded.field}", padding: 14px}
  balance: {backgroundColor: "{colors.ink}", textColor: "{colors.white}", rounded: "{rounded.panel}", padding: "{spacing.balance}"}
  meter: {backgroundColor: "{colors.line}", rounded: "{rounded.meter}", height: 9px}
---

# Design System: Penny

## Overview

**Creative North Star: "Monthly allocation"**

Penny answers one question first. How much can I still spend this month? The three-jar illustration introduces the app on lime. Inside, the largest number shows the remaining balance or the amount over budget.

**Key Characteristics**

- Bold ink illustration
- High contrast for money
- Rounded controls

## Colors

Lime marks selected destinations and primary actions. Ink anchors the balance panel and text. White panels sit on mint. Gray carries secondary text, and line separates content. Red flags errors and deletion.

## Typography

Use Space Grotesk Bold for the welcome headline and Roboto Condensed Bold for titles, actions and totals. Manrope Medium carries labels and explanations. The welcome headline scales with the viewport at 1.02 line height and −0.04em tracking. Let the balance shrink to fit one line.

## Layout

Center the single column within 550px. Keep tabs off setup screens. Use Home, Budget, Add, Goals and Insights consistently. Respect device safe areas. Pixel values represent logical units in Expo.

## Elevation & Depth

Use solid fills to separate the balance from supporting panels. Keep surfaces flat.

## Shapes

Pair rounded panels with circular icon controls and pill actions. Fields have tighter corners so adjacent inputs remain distinct.

## Components

- **Action** uses a minimum height of 54px and 18px side padding. Pressing fades controls to 80% opacity and scales them to 97% over 120ms. Skip scaling when reduced motion is on.
- **Round** uses white for month controls and lime for the active navigation destination. Inactive destinations show ink icons on white.
- **Field** uses 21px Roboto Condensed and a minimum height of 62px. Announce validation errors as alerts.
- **Balance** groups the status, amount, meter and spent versus budget figures.
- **Meter** fills with lime on neutral tracks. Cap the fill at 100%.

## Do's and Don'ts

### Do

- **Do** pair each icon button with an accessible name.
- **Do** preserve the spent and budget figures beneath the meter.

### Don't

- **Don't** rely on color alone to communicate an overrun.
