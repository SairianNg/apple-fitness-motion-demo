# Design Critique & v2 Revision Log (Emil Kowalski + Impeccable)

Live browser inspection of v1 (`http://127.0.0.1:5173`) at desktop and mobile viewports plus source audit revealed concrete craft, performance, and layout issues.

## Emil Kowalski Design-Engineering Audit

| Before | After | Why |
| --- | --- | --- |
| `transition: height 180ms var(--ease-out)` on 60 timeline bars (`src/App.tsx`) | `height: 100%; transform: scaleY(...); transform-origin: bottom; transition: transform 180ms var(--ease-out)` | Animating `height` triggers layout + paint on 60 nodes every second; `transform: scaleY` stays on the GPU compositor |
| Infinite 60fps `requestAnimationFrame` loop in `useSmoothProgress` (`src/components/ActivityRings.tsx`) | Demand-driven rAF loop that cancels once settled (`Math.abs(diff) < 0.0008`) and wakes only when `target` changes | Eliminates idle CPU/battery burn while keeping buttery ring interpolation |
| Top-right Sonner `<Toaster />` overlapped the header controls & sensor pills on desktop | Desktop `<Toaster position="bottom-right" />` (mobile stays `top-center`) with `backdrop-filter: blur(20px)` on notification pills | Preserves spatial consistency without occluding primary controls (`Live`, `Settings`, `Mouse/Cam/Accel`) |
| Double semicolon typo `border: 1px solid var(--border-strong);;` in `src/styles/index.css` | Clean single semicolon + proper `:focus-visible` and `<kbd>` styling | Eliminates sloppy CSS artifacts |
| Rapid stillness alerts fired slowly (1.5s) without clear visual urgency in the sensor card | Escalating 1.15s cadence with `visibleToasts={5}` stacked depth + clear inline idle alert state | Directly fulfills Ryan's "a bunch of notification saying keep moving" demo moment |

## Impeccable Craft Floor Audit

| Issue Found | Fix Applied | Craft Principle |
| --- | --- | --- |
| 8x `404 /favicon.ico` console errors | Inline SVG Apple Fitness Activity Rings favicon in `index.html` | Zero console errors; cohesive browser tab identity |
| Hardcoded fake `sparkBars` array in Step Count card | Live 12-bucket activity bars computed from the real `timeline` stream | No decorative placeholder charts standing in for real data |
| Non-functional `ChevronRight` icons on Step Count & Step Distance cards | Removed misleading chevrons (cards are live readouts, not drill-down links) | Controls and affordances must never lie |
| Blank `#000000` webcam box before video stream frames arrive | Added `isWebcamReady` state with clean initializing indicator until first frame draws | Every state (loading, error, active, empty) must be intentional |
| Unbalanced column heights causing bottom card clipping on desktop | Balanced left/right column heights and compact spacing so the full dashboard fits cleanly in a 1440x900 viewport | Operate mode: scanability and zero awkward viewport clipping |

## v2 Craft-Check Follow-Ups (this pass)

| Issue Found | Fix Applied | Craft Principle |
| --- | --- | --- |
| Timeline bars keyed by `${sample.t}-${idx}` remounted all 60 nodes every second, so the new GPU `scaleY` transition never actually interpolated | Stable slot-index keys (`key={idx}`) on the fixed 60-slot chart, and bucket-index keys on the 12-bucket Step Count spark, so each tick transitions from the previous value | A transition on remounted nodes is dead motion; real interpolation must stay on the compositor |
| `scrollIntoView({ behavior: 'smooth' })` ignored `prefers-reduced-motion` | Checks `matchMedia('(prefers-reduced-motion: reduce)')` and falls back to `'auto'` | Reduced motion respected in JS as well as CSS |
| Camera loader spinner and bar transitions had no reduced-motion fallback | Added `.camera-loader` (paused under reduced motion) and `.timeline-bar`/`.spark-bar` to the reduced-motion transition reset | Motion is opt-out everywhere, not just on buttons |
| Webcam badge said "Optical Flow Active" while the camera was still initializing | Badge only renders once `isWebcamReady` is true; the loading overlay owns the preview until the first frame draws | Status copy must never claim a state the sensor is not in yet |
