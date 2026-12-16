# Penny bottom navigation · 3.0.1

The current app uses Outfit, a charcoal dock, lavender selection and ivory icons. Keep those 3.0 choices in the navigation. The older 2.6 design notes describe the previous release. The current five controls are Home, Insights, Add, Goals and Settings. Add opens the transaction form and has no selected state.

## Design guidance

Run `npx skills install -y` from the project root to restore the four skills from skills-lock.json. Read their SKILL.md files before editing the interface. Preserve the existing design system and use UI UX Pro Max only if there is none. Use Impeccable for composition, Animate Expo for purposeful feedback, and No AI Design Slop for the last inspection.

Keep glass inside the button boundary. Supporting iOS versions use the native glass API. Android, older iOS and web use two static translucent gradients over the opaque rail. The highlights model light on the button without live background sampling. Keep the icon above the optical layers. The active tab has a lavender lens and stronger stroke. Inactive controls use ivory. The Add glyph is lavender on a neutral lens. Each target is at least 48 units high and takes one fifth of the available width on supported phone sizes. Keep the bottom safe area clear. Switching tabs is immediate. Press feedback takes 120 ms with no scaling when motion is reduced.

## No AI Design Slop review

These notes concern only the shared bottom controls. All of the corrections below live in the shared navigation or route configuration.

| Screen | Flag and correction |
|---|---|
| Home | Home and Add both looked selected. Only Home gets the filled lavender lens. |
| Budget | No tab reflected the current section. The budget now belongs to Home. |
| Category | The old Budget index had no visible peer. The category inherits Home. |
| Move money | A hidden tab index lost the selected state. Use the same Home lens as Budget. |
| Spending | The center action competed with Home. Its lavender plus now sits on an unselected lens. |
| Bill calendar | The missing Budget destination left a blank state. Home stays selected. |
| Safe to spend | The breakdown had no location cue. Keep Home selected. |
| Payday | The prior plus could imply a new deposit. The Home lens marks the section separately. |
| Recovery plan | An unselected dock made recovery feel detached. Home now anchors the budgeting flow. |
| Notifications | There was no selected section. The Home bell opens this view and Home stays selected. |
| Insights | Competing lavender fills weakened hierarchy. Only the chart tab is filled. |
| Report | A numeric index duplicated the section mapping. Report shares the Insights selection. |
| Forecast | No section was marked. Insights now identifies the analytical view. |
| What if? | Add looked active in a simulation. Insights identifies this as analysis. |
| Stress test | A missing selection obscured context. The chart icon is active. |
| Net worth | The screen had no selected tab. Its history is grouped under Insights. |
| Monthly review | A blank selection broke continuity with Insights. Keep the chart selected. |
| Goals | Two fills competed with the goal progress. Retain a single selected target. |
| Goal detail | Duplicate tab logic could drift. Inherit the Goals selection. |
| Debt planner | The planner lacked a location cue. Goals now stays selected. |
| Settings | Repeated presses pushed duplicate screens. A repeated press now keeps the current screen. |
| Privacy & sync | Account settings lacked a selected destination. The profile icon stays selected. |
| Smart rules | The dock gave no configuration cue. Keep Settings active. |
| Import | Add looked selected during file review. Mark Settings and leave Add as an action. |
| Add expense | A second bottom bar would compete with Save. Keep the form footer unchanged. |

The same exclusion applies to chat input, setup, sign-in, confirmation sheets and editing forms. Their primary actions remain solid.
