---
name: Penny
description: A payday forecast with a companion who helps explain what’s available to spend.
colors:
  ink: "#242032"
  canvas: "#f5f3fa"
  lavender: "#c5c7fa"
  surface: "#ffffff"
  muted: "#5d586b"
  line: "#e8e5ef"
  shortfall: "#a32741"
  income: "#196958"
  selected: "#eeedff"
  cover: "#d7e6ff"
  dark-ink: "#faf6ff"
  dark-canvas: "#242335"
  dark-lavender: "#655c9b"
  dark-surface: "#302e43"
  dark-muted: "#d1ccdf"
  dark-line: "#514c65"
  dark-shortfall: "#ff9da2"
  dark-income: "#9be6cb"
  dark-selected: "#474563"
  dark-cover: "#28263e"
  sky: "#c4d9fa"
  lilac: "#e2dffa"
  peach: "#ffe2d3"
  cream: "#fff8ea"
  shell-sky: "#d0dffa"
  shell-lilac: "#eee6f6"
  shell-peach: "#fff0e2"
  shell-cream: "#faf8f7"
  dusk: "#242843"
  plum: "#373047"
  twilight: "#201f30"
  midnight: "#191925"
  violet: "#8074cd"
  inverse-track: "#817c91"
typography:
  welcome: {fontFamily: Manrope, fontWeight: 800, fontSize: 50px, letterSpacing: -1.7px}
  balance: {fontFamily: Manrope, fontWeight: 500, fontSize: 54px, letterSpacing: -1.25px}
  heading: {fontFamily: Manrope, fontWeight: 800, fontSize: 31px, letterSpacing: -0.018em}
  section: {fontFamily: Manrope, fontWeight: 800, fontSize: 21px, letterSpacing: -0.018em}
  action: {fontFamily: Manrope, fontWeight: 800, fontSize: 17px, letterSpacing: -0.018em}
  body: {fontFamily: Manrope, fontWeight: 500, fontSize: 16px}
  label: {fontFamily: Manrope, fontWeight: 500, fontSize: 14px}
  input: {fontFamily: Manrope, fontWeight: 800, fontSize: 18px}
rounded:
  box: 14px
  tab: 16px
  tile: 18px
  panel: 21px
  inverse: 24px
  round: 25px
  sheet: 28px
  chip: 32px
  pill: 50px
  meter: 12px
spacing:
  split: 8px
  stack: 10px
  row: 12px
  section: 14px
  panel: 16px
  gutter: 18px
  sheet: 20px
components:
  action: {backgroundColor: "{colors.ink}", textColor: "{colors.surface}", rounded: "{rounded.pill}", typography: "{typography.action}", padding: 10px 18px}
  action-light: {backgroundColor: "{colors.surface}", textColor: "{colors.ink}", rounded: "{rounded.pill}", typography: "{typography.action}", padding: 10px 18px}
  round: {backgroundColor: "{colors.surface}", rounded: "{rounded.round}", size: 46px}
  field: {backgroundColor: "{colors.surface}", textColor: "{colors.ink}", rounded: "{rounded.tile}", padding: 10px 16px, typography: "{typography.input}"}
  chip-selected: {backgroundColor: "{colors.lavender}", textColor: "{colors.ink}", rounded: "{rounded.chip}"}
  tab-selected: {backgroundColor: "{colors.selected}", textColor: "{colors.ink}", rounded: "{rounded.tab}"}
  panel: {backgroundColor: "{colors.surface}", rounded: "{rounded.panel}", padding: "{spacing.panel}"}
  balance: {textColor: "{colors.ink}", typography: "{typography.balance}"}
  meter: {backgroundColor: "{colors.line}", rounded: "{rounded.meter}", height: 8px}
  penny: {size: 148px}
---

# Design System: Penny

## Overview

**Creative North Star: "Between now and payday"**

Penny greets you against a sky that fades from blue through lavender to peach and cream. On Home, the companion sits above the amount available until payday. The date and daily allowance give that number context.

Keep the forecast visible directly on the sky. A tap on the amount reveals the calculation. Separate panels hold lists and details, with the monthly plan below recent activity.

**Key Characteristics**

- A changing sky behind a single column
- A quiet, centered amount with an explicit time horizon
- An expressive companion drawn in native SVG
- Rounded controls with high contrast for primary actions

## Colors

Light and Dark use paired roles from `theme()` in `ui.js`. System follows the device setting. The `dark-` prefix identifies the corresponding dark value.

- **Ink and surface** switch from deep plum on white to pale text on a dark panel. Reverse the pair for primary actions and the central Add control.
- **Lavender** marks selected chips, flagged days and weekly bars. Use the softer selected tone for the active tab and undo strip. In the source, `lime`, `mint`, `white` and `pale` map to lavender, canvas, surface and selected.
- **Muted and line** carry supporting text and separators. Use shortfall for negative forecasts and errors, and income for incoming transactions.
- **Atmosphere** runs vertically. Welcome uses sky, lilac, peach and cream at 0%, 40%, 73% and 100%. Inside the app, use their shell variants at 0%, 24%, 49% and 82%. Dark uses dusk, plum, twilight and midnight with the same stop positions for each screen.

## Typography

Manrope Medium carries body copy, labels and the Home balance. Manrope ExtraBold carries headings, controls and field values. The welcome and balance sizes in the tokens are upper limits. Welcome scales to 11.7% of viewport width. Fit the balance to one line using the smaller of 54 and 410 divided by its character count, then shrink to fit the available width.

## Layout

Measurements are logical Expo units. Center the shell within 550px, respect safe areas and use the gutter on both sides. Stack sections 14px apart. Welcome narrows to 480px with 26px side padding. Size Penny there to the smallest of 364px, 88% of viewport width and 43% of viewport height. Keep setup free of bottom navigation.

## Elevation & Depth

Use flat panels, thin separators and the gradient for depth. Penny floats above a soft radial shadow. The suggestion row uses a translucent white wash. Sheets sit over a 40% black scrim and can occupy up to 85% of the screen height.

## Shapes

Use tighter corners on icon boxes and fields than on surrounding panels. Reserve full pills for actions and segmented choices. Round the top corners of sheets and center a 40px by 4px drag handle above the heading.

## Components

- **Penny** has a cream body, rosy cheeks, lavender shading and a gold star coin. Keep the shadow and sparkles separate from the moving body and blinking eyes. Home uses a 152px companion whose expression follows the guidance. Tapping opens the conversation. Without a custom press action, Penny waves and bounces. Rest begins after 45 seconds of inactivity. Pause animation off screen and respect reduced motion.
- **Forecast** displays “Available until payday” or “Shortfall before payday”. Expand it to show spendable balances less unpaid bills due before payday and protected savings. When details are missing, show “Confirm your payday” and a confirmation action. Mask amounts and suppress the suggestion when Home amounts are hidden.
- **Actions** have a 54px minimum height. The outlined variant uses a 1px ink border. Welcome increases the primary control to 60px. Pressed controls fade to 80% and scale to 97% over 120ms. Disabled controls use 50% opacity. Reduced motion keeps the fade immediate and skips scaling.
- **Fields and rows** use a 62px minimum height and a 24px leading icon when present. An editable field changes its 1px border from line to ink on focus. Format valid money on blur. Announce validation errors as alerts.
- **Chips** share a row equally with 6px gaps and a 44px minimum height. The grouped variant reverses ink and surface for the selected choice.
- **Navigation** places Add between Home, Budget, Goals and Insights. Add uses a 30px plus inside a 52px wide ink pill. The other tabs pair a 23px icon with a 12px label and increase the selected stroke weight.
- **Meters** clamp fill to 0–100%. Standard meters use violet on line. Inverse meters use lavender on the inverse track and grow to 10px high.

## Do's and Don'ts

### Do

- **Do** pair each icon button with an accessible name.
- **Do** show the payday date and daily allowance together when a forecast is available.
- **Do** keep the monthly spending figures beside their meter.

### Don't

- **Don't** rely on color or Penny’s expression alone to communicate a shortfall.
- **Don't** include expected pay in available money before it is recorded.
