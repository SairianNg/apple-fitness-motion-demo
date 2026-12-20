# Research & Wireframes: Apple Fitness Motion Demo (for Ryan)

## 1. What Ryan Means (Requirements Analysis)

From Ryan's messages:
- *"vibecode an app that have the ui of the apple fitness app w the activity ring"*
- *"and the ring will move when the app detect motion"*
- *"and if theres no motion there will be a bunch of notification saying keep moving"*
- *"just for one demonstration"*

### Core Interpretation
Ryan needs a **live-demo-ready web app** that immediately reads as **Apple Fitness (iOS 18+ dark UI)** and proves a reactive motion loop on both **phone** and **laptop/PC**:

1. **Authentic Apple Fitness UI**
   - Pure OLED black canvas (`#000000`), elevated charcoal cards (`#1C1C1E`), subtle hairline borders (`rgba(255,255,255,0.08)`), tabular numerals (`font-variant-numeric: tabular-nums`), and Apple's three iconic concentric **Activity Rings**:
     - **Move** (Outer): `#FA114F` -> `#FF3B6B` (Active Calories, `kcal`)
     - **Exercise** (Middle): `#92E82A` -> `#B4FF39` (Active Minutes, `min`)
     - **Stand** (Inner): `#00D5FF` -> `#38F2FF` (Stand Hours / Motion Bursts, `hr`)
   - Rings must support **>100% overlap** with subtle tip shadow/highlight just like watchOS/iOS.
   - Clean Summary layout: Date header + `Summary` title, hero Activity Rings card, modular metric cards (Step Count, Step Distance, Motion Sensor Telemetry, Sessions/History), and bottom tab bar on mobile / clean sidebar-or-two-column workspace on PC.

2. **Multi-Modal Motion Detection (Works on Mobile & PC)**
   Because this is for *one live demonstration*, relying on a single sensor is risky (e.g., iOS Safari blocks `DeviceMotionEvent` without a gesture, laptops lack accelerometers, projectors may not have a webcam). The app should support **4 seamless motion sources** selectable from a Demo Control Drawer:
   - **Device Accelerometer (`DeviceMotionEvent`)**: Primary on mobile; includes explicit iOS permission trigger and high-pass gravity filter.
   - **Webcam Optical Motion (`getUserMedia`)**: Primary hands-free mode on PC; computes lightweight 64x48 grayscale frame-differencing locally (never uploaded) with live motion energy bar.
   - **Pointer / Keyboard Activity**: Zero-permission PC fallback so simply moving the mouse or waving the trackpad drives the rings.
   - **Demo Simulator Controls**: One-tap **Simulate Burst**, **Hold to Move**, and **Force Stillness** buttons so Ryan can reliably trigger both the ring progression and the "Keep moving" notification flood on cue.

3. **Stillness -> "Keep Moving" Notification Flood**
   - When motion intensity stays below threshold for a configurable grace window (default **3.5 seconds** for crisp live demos), the app enters an **Idle / Stillness** state.
   - It dispatches an escalating stack of **Sonner-powered Apple Fitness notifications** ("Keep moving!", "No motion detected — keep moving!", "Your Move ring is waiting. Keep moving!", etc.) at an accelerating cadence (every 1.4s, capping cleanly with stacked depth) + optional Web Notifications API + optional subtle Web Audio chime.
   - The moment motion resumes, the stillness timer resets, the rings surge forward smoothly, and a brief "Motion detected" confirmation can clear or quiet the nagging stack.

---

## 2. Mobile Wireframe (390 x 844 — iPhone Viewport)

```text
+---------------------------------------+
| 9:41                         [===] 5G |  <- iOS Status Safe Area
|                                       |
|  SATURDAY, DEC 20                     |  <- Uppercase muted date
|  Summary                       ( R )  |  <- Large bold title + Demo/Avatar button
+---------------------------------------+
|  [● Live: Accelerometer]  [Idle: 0s]  |  <- Compact status pill + sensor switch
+---------------------------------------+
| +-----------------------------------+ |
| | Activity Rings                 >  | |
| |                                   | |
| |   +-----------+   Move            | |
| |   |  (( O ))  |   248/400 KCAL    | |
| |   |   Rings   |   Exercise        | |
| |   +-----------+   19/30 MIN       | |
| |                   Stand           | |
| |                   7/12 HRS        | |
| |                                   | |
| |   [====== Motion Energy ===   ]   | |  <- Live motion bar inside card
| +-----------------------------------+ |
|                                       |
| +----------------+ +----------------+ |
| | Step Count   > | | Step Distance> | |
| | Today          | | Today          | |
| | 4,218          | | 3.14 KM        | |
| | ||..|||..||    | | ||..|||..||    | |
| +----------------+ +----------------+ |
|                                       |
| +-----------------------------------+ |
| | Motion Detector              >    | |
| | Source: Phone / Cam / Pointer     | |
| | [ Hold to Move ]  [ Test Alerts ] | |
| +-----------------------------------+ |
|                                       |
| +-----------------------------------+ |
| | Sessions                     >    | |
| | Live Motion Demo       248 KCAL   | |
| +-----------------------------------+ |
+---------------------------------------+
|  [◎ Summary]   [⚡ Demo]   [⚙ Setup] |  <- Bottom Tab Bar (Vaul sheet for Setup)
+---------------------------------------+

Notification Overlay (Top-Center Sonner Stack on Stillness):
+---------------------------------------+
|  +---------------------------------+  |
|  | (◎) Fitness             now     |  |
|  | Keep moving!                    |  |
|  | No motion detected for 6s.      |  |
|  +---------------------------------+  |
|    +-----------------------------+    |  <- Stacked depth (scale 0.95, Y +10px)
|      +-------------------------+      |  <- Stacked depth (scale 0.90, Y +20px)
+---------------------------------------+
```

### Mobile Design Notes
- Single-column vertical rhythm with `16px` horizontal padding and `12px` card gaps.
- **Activity Rings card** sits immediately above the fold, pairing the `144px` concentric SVG ring graphic on the left with stacked `Move / Exercise / Stand` readouts on the right (matching iOS 18 Fitness).
- **Vaul bottom drawer** opens from the Setup/Demo button for sensor switching, sensitivity slider, stillness delay slider (`2s`–`10s`), and audio/browser notification toggles without cluttering the Summary screen.

---

## 3. PC / Desktop Wireframe (1440 x 900 — Desktop Viewport)

```text
+------------------------------------------------------------------------------+
|  (◎) Fitness   |  SATURDAY, DEC 20 — Summary       [● Sensor: Webcam v] [⚙]  |
+------------------------------------------------------------------------------+
|                                                                              |
|  +------------------------------------+  +--------------------------------+  |
|  |  Activity Rings                    |  |  Live Motion Sensor            |  |
|  |                                    |  |  [  Webcam Preview / Motion  ] |  |
|  |       .---"""---.                  |  |  [   Optical Flow Canvas     ] |  |
|  |     .'  .-"""-.  '.                |  |  Motion Energy: [█████░░░] 64% |  |
|  |    /   / .---. \   \               |  |  Stillness:     0.0s / 3.5s    |  |
|  |   |   | |  O  | |   |              |  |                                |  |
|  |    \   \ '---' /   /               |  |  Source: [Cam][Mouse][Accel]   |  |
|  |     '.  '-...-'  .'                |  |  [ Hold to Move ] [Force Idle] |
|  |       '---...---'                  |  +--------------------------------+  |
|  |                                    |                                      |
|  |  MOVE        EXERCISE      STAND   |  +--------------+ +--------------+   |
|  |  248/400     19/30         7/12    |  | Step Count   | | Distance     |   |
|  |  KCAL        MIN           HRS     |  | 4,218        | | 3.14 KM      |   |
|  +------------------------------------+  | ||..|||..||  | | ||..|||..||  |   |
|                                          +--------------+ +--------------+   |
|  +------------------------------------+                                      |
|  |  Activity Timeline (Last 60s)      |  +--------------------------------+  |
|  |  ▁▂▅▇█▇▅▂▁▁▁▁▁▁▃▆█▇▅▃▁             |  |  Notification Feed (3 sent)    |  |
|  |  Active: 42s   Still Alerts: 4     |  |  • Keep moving! (12s ago)      |  |
|  +------------------------------------+  |  • Don't stop now! (14s ago)   |  |
|                                          +--------------------------------+  |
+------------------------------------------------------------------------------+
                                            [Top-Right Sonner Toast Stack]
```

### PC / Desktop Design Notes
- Asymmetric **12-column (7 / 5 split)** centered container (`max-width: 1180px`) so the hero Activity Rings command the left focal column while live motion sensing, quick demo triggers, and secondary cards anchor the right.
- Top-right **Sonner notification stack** mirrors macOS/iOS Fitness alerts cleanly without covering the Activity Rings.
- Keyboard shortcuts (`Space` = hold to simulate motion, `I` = force idle alert burst, `R` = reset rings) with **zero keyboard-action UI animation lag** per Emil Kowalski's rules.
