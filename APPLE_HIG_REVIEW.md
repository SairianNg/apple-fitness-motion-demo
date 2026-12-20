# Design Review: Apple Fitness Motion Demo (v2 → v3)

Reviewed using **dickwu/apple-design-skill** (`SKILL.md`, `references/tokens.md`, `references/hig/liquid-glass.md`).  
*Scope note:* Because this is a web app (React + Vite) emulating iOS/macOS Apple Fitness, Apple's foundations (accessibility, color, typography, layout, Liquid Glass layer discipline, writing) and HIG principles apply directly; native SwiftUI/UIKit APIs are translated to semantic CSS/HTML equivalents. Citations to HIG pages not bundled in the repository reflect the skill's page map.

## Summary

**Rating (v2 before revision): Needs work → Target (v3): Excellent.**  
The single job of this screen is to demonstrate live motion-driven Apple Activity Rings and an escalating "Keep moving!" stillness notification stack. Its signature element is the concentric Activity Rings card; v2 had strong motion engineering and layout balance, but carried accessibility target-size gaps, a crowded multi-color control bar, a tab bar mixing navigation with modal actions, and missing Reduced Transparency / Increased Contrast support.

## Critical (Accessibility — Lens 1)

1. **Sub-minimum touch targets on mobile**
   - **What:** Sensor pills (`Mouse`, `Cam`, `Accel`) rendered at ~26px height, header Settings button at `36×36px`, and `SetupDrawer` close button at `32×32px`.
   - **Why:** `accessibility.md › Mobility` and `buttons.md › Best practices` (Apple text via `tokens.md`): iOS default hit region is `44×44 pt` (`28×28 pt` minimum); macOS default is `28×28 pt`.
   - **Fix:** Enforce `min-height: 44px; min-width: 44px` on mobile icon buttons and tab items, and upgrade the sensor switcher to a `36px` (desktop) / `40px` (mobile) Apple Segmented Control.

2. **Small crimson text & button contrast below 4.5:1**
   - **What:** `#FA114F` on `#1C1C1E` computes to **4.26:1** (used on 12px `Alerts` count and `Stillness Timer`), and `#FFFFFF` on `#FA114F` (`Force Idle` 13px button) computes to **3.99:1**.
   - **Why:** `accessibility.md › Vision` (Apple text): text up to 17 pt requires **4.5:1** contrast; `tokens.md` recommends 4.5:1 across all text.
   - **Fix:** Introduce `--ring-move-text: #FF6B8E` (**6.8:1** computed on `#1C1C1E`, **5.7:1** on tinted `#401A26`) for small Move-colored text and the tinted `Force Idle` button label, and raise `Reset Rings` text to `rgba(235, 235, 245, 0.85)`.

3. **Missing Reduced Transparency & Increased Contrast states**
   - **What:** Translucent notification pills and mobile tab bar had no `@media (prefers-reduced-transparency: reduce)` opaque fallback or `@media (prefers-contrast: more)` border/label boost.
   - **Why:** `accessibility.md › Vision` and `liquid-glass.md › Review checklist #5`: "Reduce Transparency gets an opaque fallback, Increase Contrast gets stronger fills and borders."
   - **Fix:** Add explicit `@media (prefers-reduced-transparency: reduce)` and `@media (prefers-contrast: more)` rules in `src/styles/index.css`.

## Improvements (Platform Conventions, Liquid Glass, Copy — Lenses 2, 4, 5)

- **[High] Tab bar mixed navigation with modal action** (`tab-bars.md › Best practices`: *"Use a tab bar to support navigation, not to provide actions."*)  
  **Fix:** Mobile floating Liquid Glass tab bar now strictly navigates (`Summary`, `Sensor`, `Alerts`) with `aria-current="page"`. Demo Setup lives cleanly in the top-right navigation bar button.
- **[High] Too many prominent tinted controls in one card** (`buttons.md`, `liquid-glass.md › Color on glass`: keep prominent colored fills to one per view, never a row of them).  
  **Fix:** Replaced the neon-cyan sensor pills with a monochrome **Apple Segmented Control** (`role="group"` + `aria-pressed`), kept **Hold to Move** as the single prominent green primary action (`#92E82A` with `#000000` text, **13.7:1**), and styled **Force Idle** as a crimson-tinted secondary control.
- **[Medium] Liquid Glass layer polish on floating controls** (`materials.md › Liquid Glass`, `liquid-glass.md`):  
  **Fix:** Applied Regular Liquid Glass (`backdrop-filter: blur(24px) saturate(1.4)`, translucent fill, 1px hairline highlight) exclusively to the floating functional layer (mobile floating tab bar pill, floating Sonner notifications, Vaul sheet) while keeping all content cards opaque `#1C1C1E`.
- **[Medium] Technical jargon in Setup copy** (`writing.md`: names come from what people recognize, not how the system is built).  
  **Fix:** Renamed sensor descriptions from *"Local 64x48 grayscale optical frame-differencing"* / *"DeviceMotion sensor with gravity filter"* to *"Camera Motion — Detects movement in front of your camera locally"* and *"Phone Motion — Uses your phone's motion sensor when you walk or shake"*.

## Craft Notes (Lens 3)

- **[Medium] Remove one accessory (`branding.md`):** Removed the redundant `<MiniActivityRings />` icon next to `<h1>Summary</h1>` in the top header. In Apple Fitness, `Summary` stands alone in `34px` Bold Large Title, letting the hero Activity Rings card act as the unmistakable signature element.
- **[Low] Concentric radii & Apple Dynamic Type (`tokens.md`, `live-activities.md`):** Aligned card radius to `22px` with `12px–14px` inner controls and semantic `--label` / `--label-2` (`rgba(235, 235, 245, 0.65)`) tokens.

## What Works (Preserved)

- Demand-driven `requestAnimationFrame` ring interpolation with >100% overlap tip shadow.
- GPU-composited `transform: scaleY` 60-second timeline and 12-bucket live Step Count sparkbar.
- Sonner `bottom-right` (desktop) / `top-center` (mobile) stacked notification depth and Vaul drag-to-dismiss sheet.
- `tabular-nums` across all live metrics and zero-animation keyboard shortcuts (`Space`, `I`, `R`).
