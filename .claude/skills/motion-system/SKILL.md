---
name: motion-system
description: How Corpus moves. Read before adding or changing any animation, transition or landing-page effect in this repo.
---

# Corpus motion system

Motion here has a job: show what the product does, or confirm what the user just did. Decoration that
moves on its own is the exception, and there is exactly one of it per page.

## The signature moment
The landing hero replays Corpus answering two questions (src/components/LiveAsk.tsx): a question types itself, retrieval sweeps and lights the passages it will cite, the answer streams with citations tied to those passages, then a data question becomes SQL and a bar chart grows. One 17 s loop that dissolves before restarting.

Keep it a pure function of elapsed time (derive every state from `t`), pause it when off-screen
(IntersectionObserver), and show its most telling frame, static, under `prefers-reduced-motion`.

## Where motion lives
- Hero: LiveAsk (signature).
- App: answer streaming, citation chips appearing as claims complete, the retrieval inspector, upload progress, chart entrances (ECharts), button press feedback.

## Tokens
Colours come from :root in src/styles.css (--brand teal, --accent violet, --brand-soft; dark theme via prefers-color-scheme). Serif display (--serif) only for the one italic word in headings. Ease tokens: --ease, --spring.

## Rules
- Animate `transform` and `opacity` only (`clip-path` and SVG `stroke-dashoffset` are fine). Never `width`, `height`, `top`, `left` or `transition: all`.
- Curves: entering/exiting `cubic-bezier(0.23, 1, 0.32, 1)`; moving on screen `cubic-bezier(0.77, 0, 0.175, 1)`; colour/hover `ease`; constant motion `linear`. Never `ease-in` on UI.
- Durations: press 100-160 ms, popovers 150-250 ms, panels 200-400 ms. Explanatory landing motion may be longer.
- Enter from `scale(0.95-0.97)` + `opacity: 0`, never `scale(0)`. Exit the way you entered.
- Hover motion only inside `@media (hover: hover) and (pointer: fine)`. Buttons get press feedback (`scale(0.97)` on `:active`).
- No fade-and-slide-up on every section and no hover lift on every card: that is the generic look this project avoids.
- Anything a user can trigger repeatedly uses transitions (they retarget), not keyframes (they restart).
- Every animation ships with its `prefers-reduced-motion` variant: fewer and gentler, opacity instead of movement.
- Check the result in a browser: watch it at 2-5x slower, and on a phone width.
