# Website Revision Playbook (Emil Kowalski + Impeccable)

This playbook distills **Emil Kowalski's Design Engineering principles** (Sonner, Vaul, `animations.dev`, `emil-design-eng`) and **Paul Bakaus's Impeccable craft floor** into a concrete checklist used to audit and revise our Apple Fitness Motion Demo.

## 1. Emil Kowalski's Design Engineering Rules

### Motion & Timing
- **Purposeful only**: Every motion has a clear job (spatial consistency for notifications, tactile press feedback on buttons, live physiological feedback on rings). Never animate keyboard-initiated shortcuts.
- **Custom easing curves** (never raw `ease-in` on UI):
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` for entrances/exits and tactile controls.
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` for on-screen morphs.
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` for iOS-style Vaul sheets.
- **Fast UI durations**: Buttons `100–160ms`, popovers `125–200ms`, UI transitions `<300ms`; drawers/toasts `300–450ms`.
- **Never `transition: all`**: Always specify exact GPU-composited properties (`transform`, `opacity`).
- **Never animate from `scale(0)`**: Start from `scale(0.95)` + `opacity: 0`.
- **Tactile press feedback**: Every pressable button uses `:active { transform: scale(0.97); }`.
- **Interruptible transitions**: Use CSS transitions or rAF-interpolated spring targets instead of restart-from-zero `@keyframes` for rapidly firing notifications and motion meters.
- **Hover gating**: Wrap hover effects in `@media (hover: hover) and (pointer: fine)` so touch devices don't get sticky hover states.
- **Reduced motion**: Respect `@media (prefers-reduced-motion: reduce)` by toning down transforms while preserving clarity.
- **Sonner invisible details**: Stacked depth (`translateY` + `scale`), swipe-to-dismiss, pause timers when tab is hidden (`document.hidden`), and clean burst capping.

## 2. Impeccable Craft Floor & Critique Rules

### Mode: Operate (Interactive App / Live Demo)
- **Scanability and precision lead**: The user (and demo audience) must understand the rings, motion status, and stillness alerts in under 2 seconds.
- **Contrast**: Body text >= 4.5:1, large display >= 3:1. On dark surfaces (`#1C1C1E`), tint secondary text cleanly (`#AEAEB2` / `#8E8E93`) — never muddy low-contrast grays.
- **No nested cards**: Avoid cards inside cards; use spacing, hairline dividers, or subtle surface steps.
- **No kicker/eyebrow clutter** above headings and no meaningless section numbers (`01`, `02`).
- **No Unicode/emoji icons**: Use crisp, consistent-stroke SVGs (`lucide-react` + custom ring SVGs).
- **No decorative glassmorphism or gradient text**: Use typography weight, scale, and Apple Fitness semantic ring colors instead.
- **Tabular numerals (`tabular-nums`)**: Every live counter (calories, minutes, steps, stillness countdown) uses `font-variant-numeric: tabular-nums` so numbers never jitter horizontally.
- **Browser surface polish**: Custom focus-visible rings, themed text selection, clean dark scrollbars, and verified responsive layouts at both **390x844 (Mobile)** and **1440x900 (Desktop)**.

## 3. Revision Workflow (Build -> Inspect -> Critique -> Revise -> Re-Verify)

1. **Build v1** using React + Vite + TypeScript + `sonner` + `vaul` + `lucide-react`.
2. **Render & Inspect** in the live browser at `1440x900` (PC) and `390x844` (Mobile); check console errors, layout spacing, contrast, and interactive motion/stillness states.
3. **Run Formal Critique** using Emil Kowalski's `Before | After | Why` table + Impeccable's craft floor checks.
4. **Apply Targeted Revisions (v2)** fixing every visual, interaction, motion, and responsiveness gap.
5. **Re-Verify** the revised build in the browser and document the verified evidence.
