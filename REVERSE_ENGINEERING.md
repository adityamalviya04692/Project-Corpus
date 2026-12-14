# Reverse Engineering Dossier: ProductLab AI & Project Corpus

Generated using **REA (Reverse Engineer Anything)** browser captures (`capture_browser_scenario`), exported script analysis (`export_web_scripts`, `analyze_javascript_application`), stylesheet inspection, and live browser interaction.

---

## 1. Evidence & Provenance Ledger

| Target | REA Evidence IDs | Artifacts Inspected |
| :--- | :--- | :--- |
| `https://www.productlabai.pl/en?ref=designdetails.io` | `ev_40571539cc892c796805c29f266d82456fa6cd0459e263e6d5d863b9f696ec36` (Scenario), `ev_e30fc84bc3b9acb2bebd04586c935b336982d09a08d1b7758fd9fdb6e402a052` (JS Graph) | 10 Next.js Turbopack JS chunks (`3dmbcw6l53fyx.js`, `005zz_h13dqjo.js`, `18y7_89zxoajc.js`, etc.), 2 CSS sheets, DOM (`5.53 MB`), live `1440x900` session |
| `https://adityamalviya04692.github.io/Project-Corpus/` | `ev_0461f21afd5f3c77aab81433179cc5edf2bf411b6e0e9ec97d9b90bf57b9766e` (Scenario), `ev_6f65e3a340270372f1966bb001f1c6c76933d21fe9bad9966b0ab7bdd99640b4` (Export), `ev_fe131442f56ffb38602ad50720be4cd6508548ba7e86a8c092dd4615d8ab6272` (JS Graph) | `index-kV2R0x71.js` (`374 KB`), `rolldown-runtime-BCiCTKAo.js`, `index-CLwkCzaP.css` (`39.8 KB`), `favicon.svg`, Google Fonts, live `#/`, `#/app`, `#/app?samples` |

---

## 2. ProductLab AI (`productlabai.pl/en`) — Complete Section, Motion & Asset Map

### Global Architecture & Systems
- **Editorial Grid & Crossing Dots (`Q` / `EditorialGridOverlay`)**: Dynamically measures every `[data-grid="top|bottom|left|right"]` element via `ResizeObserver` + `MutationObserver` + `document.fonts.ready`, merges overlapping segments, draws 1px SVG lines (`text-line`), and places `r="3"` background-filled circles at every line intersection.
- **Header & Scroll Collapse (`s8`)**:
  - Sticky 3-column grid (`sticky top-0 z-30`).
  - When `window.scrollY > 24` in `read` mode: left `Design Practice` SVG logo fades out (`opacity-0`, `duration-300`), and right `Log in` + `Free trainings` animate smoothly (`width: 0 -> auto`, `300ms`, `cubic-bezier(0.22, 1, 0.36, 1)`) inside the central `.glass` capsule (`backdrop-filter: blur(xl)`).
- **Logo Glitch Animation (`sm`)**: Every `5–12s` (randomized interval), the `Design Practice` SVG splits into horizontal `<clipPath>` bands that jitter horizontally (`dx * 80/96`).
- **Circular View Transition (`q`)**: Switching between `Read` and `Chat` triggers `document.startViewTransition()` with a `700ms` `cubic-bezier(0.65, 0, 0.35, 1)` `clipPath: circle(0px at x y) -> circle(hypot_radius at x y)` radiating from the clicked button/orb center.
- **WebGL2 Fluid OKLab Mesh Shader (`O`)**: `#version 300 es` fragment shader computing 2 layers of 3-octave simplex FBM domain warping (`u_warp=1`, `u_warpScale=0.4`), inverse-distance anchor blending in **OKLab** color space (`u_blend=4`), highlight bloom (`u_bloom=0.5`), filmic tone clamp, and temporal dithering grain (`u_grain=1`). Supports pointer attraction (`V = {strength: 0.9, reach: 0.7, follow: 8, settle: 5}`) and offscreen `toDataURL('image/png')` snapshot baking (`e0`).
- **SVG Grain Overlay (`Y`)**: Inline `feTurbulence` (`fractalNoise`, `baseFrequency="0.85"`, `numOctaves="3"`, `200px 200px`, `opacity-64`).
- **2D Rigid-Body Physics Orbs (`ts` + `BotAvatar`)**:
  - Each `"Chat with the course assistant"` orb runs a `240 Hz` sub-stepped physics loop with gravity (`2600`), scroll-velocity vertical impulse (`useSpring(useVelocity(scrollY))`), collision against every `[data-surface="text"]` line rect and `[data-surface="box"]` rounded box, `0.3` bounce restitution, rolling angular spin (`vx / r * 180/pi`), ball-to-ball collisions, hover-to-pause, pointer grab-and-throw (100ms velocity trail), and automatic respawn from above if dropped off-section.
- **Scroll Reveals (`G` / `data-reveal`)**: `opacity: 0, y: 48` -> `opacity: 1, y: 0`, `duration: 0.8`, `delay: 0.15 * idx`, `ease: [0.22, 1, 0.36, 1]`, `viewport: { once: true, margin: "0px 0px -15% 0px" }`.

### Chat & Bottom-of-Viewport Behavior (Verified in Bundle + Live Browser)
- **No fixed bottom-edge popup bar exists in the original `productlabai.pl` bundle**: Confirmed by both live pointer hover at `y = 890`/`870` and full static inspection of `103_script_3dmbcw6l53fyx.js`, `101_script_18y7_89zxoajc.js`, and `100_script_005zz_h13dqjo.js`.
- **Actual chat & bottom interactions in `productlabai.pl`**:
  1. Physics orbs fall off the bottom of a section (`e.y + radius > height`) and respawn from above (`tc`), or sit at section edges (`data-ball-start`).
  2. In pinned scroll-driven chat sections (`lR`), pausing scroll for `1500ms` fades in an animated mouse-wheel `"Scroll down"` hint (`lV`) at bottom-left alongside the bottom-right `"Chat with Syllabus"` pill.
  3. In full-screen `ChatMode` (`100_script_005zz_h13dqjo.js`), `MessageScroller` uses CSS `scroll-timeline: --chat-scroll y` + `.chat-fade-top` top mask, auto-scrolls to the bottom on new messages, and slides `BotAvatar` (`size=48`) along the left rail (`type: "spring", visualDuration: 0.5, bounce: 0.15`) to align with the latest reply.
- *Enhancement in our Corpus redesign*: We preserve all three authentic mechanisms **and** add an intentional mouse-at-bottom-edge proximity dock (`clientY >= innerHeight - 76`) so hovering the bottom edge offers one-click entry into Corpus Assistant.

### Section-by-Section Inventory & Media Assets
1. **Hero (`s4` / `lN` / `lD`)**: Calligraphic pen-stroke SVG `LAB AI` draw (`nl`), subtitle reveal, `"Join the waiting list"` (`bg-brand-blue`), teaser card (`/videos/intro-teaser.mp4`, poster `/hero/teaser-poster.jpg`) opening modal `/videos/intro.mp4`, and 7 partner SVGs (`/partners/LeoBur.svg`, `justjoinit.svg`, `mamastudio.svg`, `Huncwot.svg`, `deloitte.svg`, `X-kom.svg`, `studiootwarte.svg`).
2. **Who is this course for? (`r4`)**: 6 persona cards with live pointer-pull WebGL2 orbs + physics orb.
3. **Does this sound like you? (`so` / `lR`)**: Pinned sticky `surface-light` card (`ResizeObserver`-centered) scrubbing 5 chat bubbles word-by-word over `12 * x` track height.
4. **What changes can you expect? (`ng` / `nh`)**: 8s auto-advancing `switcher-progress` accordion synced to 4 animated right-hand stages (`nm`: rotating `/expect/figma-logo.png` ring, 7-planet orbit, 6×6 shuffling matrix, diagonal 10-card stack).
5. **How is AI changing designers' work? (`su`)**: 4-column stat grid (`91%`, `75%`, `50%`, `65%`).
6. **#program Schedule (`sG` / `sQ`)**: `Timeline` horizontal drag-to-scroll snap carousel + bottom jump strip (`maskImage` edge fade) + `Calendar` 7-col table toggle + `.live-dot` pulse.
7. **Preparation (`lG`)**: 12s auto-advancing accordion + 7 tool rows (`claude`, `figma`, `lovable`, `vercel`, `zed`/`cursor`/`vscode`, `terminal`, `github` SVGs).
8. **Pricing & 14-Day Guarantee (`l4` / `l2` / `l0`)**: 2 WebGL2 cards, Paulina video (`/videos/paulina-macha.mp4`, poster `/publisher/paulina-poster.jpg`), and 14 orbs doing a staggered Mexican wave (`delay: 0.08 * i`, hover spring `-60%`).
9. **Meet your mentor (`lI`)**: Sticky Damian portrait video (`/videos/damian-macha.mp4`, poster `/mentor/poster.png`) + pinned scroll-driven chat story.
10. **Free trainings (`r3`)**: Scroll-linked parallax (`y: [5%, -5%] scale(1.1)`) on `/videos/szkolenia-workflow.mp4` + signup form.
11. **Did we miss anything? (`th`)**: `"Ask Syllabus"` CTA + physics orb.
12. **Publisher (`sa`)**: Aga (`/videos/aga-macha.mp4`) + Paulina (`/videos/paulina-macha.mp4`) videos + Design Practice podcast CTA.
13. **Footer (`sM`)**: Giant `PRODUCT LAB AI` calligraphic wordmark + resting orb.
14. **Cookie Banner (`v`)**: Bottom-right `.glass` fixed toast.
15. **Audio**: `0` `<audio>` elements observed on `productlabai.pl`.
16. **Fonts**: `SuisseIntl_Regular_WebS`, `Lyno Stan`, `Lyno Ulys`, `Lyno Walt`, `Geist Mono`.

---

## 3. Project Corpus (`adityamalviya04692.github.io/Project-Corpus/`) — Redesigned Integration

- **Matched Reference Color Palette**: Adopted `productlabai.pl`'s exact `:root` theme (`#0f0f0f` editorial canvas, `#ffffff` foreground, `#fffe73` yellow primary pills/accents, `#b8cbfa` periwinkle blue CTAs/progress bars, `#ff612d` live indicator dot, `surface-light` WebGL2 pastel gradients `#b8cbfa` / `#fffe73` / `#ffffff`, and all 6 ProductLab persona orb palettes) paired with Corpus's `Geist`, `Geist Mono`, and `Instrument Serif` italic typography.
- **Landing Section Matched**: Corpus logo, live status pill, `"Ask your documents. Query your data."`, dual CTAs (`Try it with samples`, `Use my own files`), checklist, and 17-second looping RAG + DuckDB-WASM workspace demo window.
- **Full Interactive Workspace (`WorkspaceMode`)**: Reached via circular View Transition from Header (`Read | Workspace`), any rolling Corpus Orb, or bottom-edge proximity dock — featuring live file upload, chunking sliders, hybrid BM25 + cosine + MMR retrieval with clickable source passage drawer, side-by-side doc comparison, in-browser SQL + charts + IQR outlier profiler + `dbt schema.yml` contract generator, and live Golden Question `hit@1 / hit@3 / MRR` evaluation.
