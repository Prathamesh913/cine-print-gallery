# Mobile rounded drawer (lightbox bottom sheet)

The mobile details sheet is built on `rounded-drawer` + `iphone-geometry`. It is
the only piece of the UI whose layout depends on Safari's browser chrome, so it
is also the easiest to break by "just" changing a wrapper, a z-index or a body
style. This document is the guardrail: read it before touching anything around
the sheet.

## Where it lives

- `src/components/Lightbox.tsx` - `RoundedDrawerProvider` and parts, the
  environment hook (`useDrawerEnvironment`), `MobileViewportLock`, the peek
  trigger, and the footer action buttons.
- `src/lib/drawer-browser.ts` - browser identification (`classifyDrawerBrowser`)
  that stamps `html[data-drawer-browser]` and `html[data-drawer-display]`.
- `src/styles.css` - drawer theme variables, the `html.lightbox-open` body
  shell, the non-Safari shell extension, the footer inset rule and the sheet
  size override.
- `node_modules/rounded-drawer` and `node_modules/iphone-geometry` - detection,
  geometry and motion.

## How the geometry chain works

1. `useDrawerEnvironment` samples `detectEnvironment()`. Safari **animates its
   toolbar** whenever the viewport changes (scroll-to-top on mount, modal scroll
   locks, rotation), and a sample taken mid-animation is not valid. The hook
   publishes stabilized samples on every viewport event (including inset
   caching during toolbar-mode flicker), and keeps sampling until two consecutive
   reads agree after **every** viewport change, not only at mount. It uses
   `useLayoutEffect` so the first publish happens before paint.
2. `RoundedDrawerProvider` mounts only after the hook has an environment, and
   always receives it through the `environment` prop. **Never** omit the prop
   (the provider’s internal `subscribeEnvironment` does not apply inset caching).
3. `canRenderUnderToolbar(env)` decides whether screen alignment is possible:
   iPhone + Safari + iOS 26+ + a known screen-corner profile + a finite
   `topInset`.
   - `topInset` only exists when Safari's toolbar mode is recognised
     (`compact`, `bottom` or `top`). An unrecognised mode means no alignment.
4. When aligned, the provider writes on `<html>`: `drawer-under-toolbar`,
   `data-safari-toolbar-mode`, and the `--rd-*` variables:
   - `--rd-screen-bottom` = `screenHeight - topInset` (the physical bottom of
     the screen in the document's coordinate space)
   - `--rd-visible-bottom` = the top of the Safari toolbar
   - `--rd-half-screen`, `--rd-toolbar-side-inset`, `--rd-compact-expanded-bottom`
5. `RoundedDrawer` computes `screenAligned = springMotion && underToolbar`. When
   true, the layer gets `rd-screen-aligned` (which collapses it with
   `display: contents`) and the sheet's SVG path is drawn with the screen's
   corner profile.
6. The footer is aligned with the visible toolbar in CSS
   (`.rd-screen-aligned .lightbox-drawer-footer`).

## Browser identification and the two display paths

`classifyDrawerBrowser(env)` is the single decision point. It uses
`iphone-geometry`'s UA-derived `env.isSafari` (which excludes `CriOS`, `FxiOS`,
`EdgiOS`, `OPiOS`, `DuckDuckGo`, etc.) plus `canRenderUnderToolbar(env)`, and
stamps `<html>` with `data-drawer-browser="safari" | "other"` and
`data-drawer-display="screen-aligned" | "viewport-extended"`:

- **Safari (`screen-aligned`)** - the path above: `--rd-screen-bottom` extends
  past `100dvh` to the physical screen bottom, the sheet draws screen corners
  under the translucent toolbar, and the body shell stays `100dvh`.
- **Other iOS browsers (`viewport-extended`)** - the drawer stays unaligned and
  anchored at `100dvh` so the peek bar sits _above_ their bottom navigation,
  but `html.lightbox-open body`, `.lightbox-root`, and the drawer layer extend to
  `100lvh` (scoped to `html[data-drawer-browser="other"]`). This closes the strip
  where the underlying gallery otherwise bleeds through below the peek and
  behind the translucent browser bar. Never apply these rules to Safari.

## Invariants - do not break these

- **One provider per document.** Never mount a second `RoundedDrawerProvider`.
- **Never put the drawer below another overlay.** The drawer layer is `z-50`
  (`--n: 50`). Anything opened _from_ the sheet (share modal, collection modal)
  must portal to `document.body` with a higher z-index. A modal nested inside
  the lightbox root (`z-40`) can never paint above the drawer, no matter its own
  z-index.
- **Do not wrap the provider in an ancestor with `transform`, `filter`,
  `perspective`, `will-change` or `contain`.** Those create containing blocks
  for fixed descendants and move the sheet relative to the screen.
- **Do not clip the portal.** No `overflow: hidden` on wrapper elements between
  `<body>` and the drawer. (`body` itself is safe: its overflow propagates to
  the viewport.)
- **Do not set `position: fixed` on `html`/`body`,** and do not remove the
  `html.lightbox-open body` shell (`position: relative`, `height: 100dvh`,
  `overflow: hidden`). It is what makes iOS Safari composite the sheet beneath
  the translucent toolbar instead of painting a solid band.
- **Never replace `--rd-screen-bottom` / `--rd-visible-bottom` with `100dvh`.**
  `100dvh` ends at the toolbar; the whole point is to go past it.
- **Keep `viewport-fit=cover` in the viewport meta tag.** Without it the
  corner/safe-area data is wrong.
- **The document must stay at scroll origin while `html.lightbox-open` is set.**
  The aligned drawer is not fixed: the layer collapses to `display: contents`
  and `.rd-drawer-viewport` is `position: absolute` at the document origin, so
  _any_ document scroll moves the entire sheet up out from under the toolbar.
  `overflow: hidden` does not prevent programmatic or focus-driven scrolling -
  `MobileViewportLock` pins `scrollY` to 0 while the shell is locked, and every
  `focus()` call in this flow must pass `{ preventScroll: true }`.
- **Do not animate the sheet with `height`/`width`.** The drawer moves with
  `transform` (`--drawer-motion-y`, springs).
- **Keep the footer inset rule.** On narrow iPhones `--rd-toolbar-side-inset`
  can equal `--rd-inset`; the `max(16px, ...)` keeps the 2-column action grid
  inside the sheet.

## How it has broken before

| Symptom                                                                                                                   | Root cause                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sheet ends above the Safari toolbar (square/standard bottom corners, black band below)                                    | The environment sample was taken mid toolbar transition (`mode` unknown -> `topInset` null -> `canRenderUnderToolbar` false). Once the body locks, no further event fires to correct it. Fixed by settling on every viewport change.                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Same symptom right after closing the share modal                                                                          | **The document scrolled, not the environment.** `ShareModal` restored focus to the Share button inside the sheet, and Safari scrolls the document to reveal a focused element. The sheet is anchored to the document origin, so a ~90px scroll lifted the whole sheet above the toolbar; reopening Details reset `scrollY` (the `MobileViewportLock` reset effect), which is why "the second try works". Fixed with `focus({ preventScroll: true })` plus the scroll pin. Device telemetry during this bug showed `drawer-under-toolbar`, `mode: compact`, `--rd-screen-bottom: 797px` and `rd-screen-aligned` all correct the entire time - do not chase the environment for this symptom.     |
| Gallery background / "Explore all posters" visible below the peek and behind the bottom bar in Chrome/Firefox/Edge on iOS | `canRenderUnderToolbar` is false for non-Safari browsers, so the lightbox body, root, and drawer layer all stopped at `100dvh` — above the physical bottom of the display. Fixed by identifying the browser via `env.isSafari` and extending only the `data-drawer-browser="other"` shell to `100lvh`, keeping the Safari screen-aligned path untouched.                                                                                                                                                                                                                                                                                                                                        |
| Environment churn during Share (disproven)                                                                                | An earlier fix froze the last aligned environment while Share was open and resynced after close. Device telemetry showed the environment never changed (`compact`, aligned, `--rd-screen-bottom` constant), so the freeze was reverted. Share must still pass `lockDocumentScroll={false}`; it must never set `document.body.style.overflow` on top of `html.lightbox-open`.                                                                                                                                                                                                                                                                                                                    |
| Rounded drawer correct on the second poster open, wrong on the first                                                      | While `drawerEnv` was still `null` during the settle window, `environment={undefined}` made the provider use its raw `subscribeEnvironment` path (no inset caching) and its layout effect could run before the hook’s first publish. Fixed by mounting the provider only after the hook publishes and always passing `environment`.                                                                                                                                                                                                                                                                                                                                                             |
| Share modal opens _behind_ the sheet                                                                                      | `ShareModal` was nested in the lightbox root's stacking context (`z-40`) while the drawer layer is `z-50` outside it. Fixed by portaling the modal to `body` (`z-100`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Sheet title not aligned with the key/value rows                                                                           | The sheet body had `px-1` while the header/footer sat at the content edge. One left edge only.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Toolbar band painted a solid colour                                                                                       | Body shell / toolbar sampling; see `html.lightbox-open` rules.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Layout looks right in DevTools but wrong on the phone                                                                     | Rect/`--rd-*` values can be correct while the _layer_ is not screen-aligned. Always check `rd-screen-aligned` and the rendered corner shape, not just numbers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Geometry is correct but the strip behind the toolbar stays black on the first open                                        | Seen on iPhone 14 / iOS 27 while the toolbar was still animating from the scroll-to-top: `drawer-under-toolbar`, `mode: compact`, `--rd-screen-bottom: 797px`, sheet bottom `789` and `rd-screen-aligned` were all correct, and the ancestor chain (sheet -> `.rd-drawer-viewport` -> `display: contents` layer -> body 699px, used overflow propagated to the viewport) clips nothing. The strip painted only after a later repaint (opening/closing the share modal). It did not reproduce on every run, so verify with a screenshot or screen recording - the numbers alone cannot tell you whether Safari painted the strip. Do not "fix" this by patching the environment or the geometry. |

## How to change it safely

1. Make the change.
2. Test on a **real iPhone in Safari**. Chromium reports `mode: not-applicable`
   and can never validate screen alignment.
3. Check all of these flows: peek bar, open sheet, share open + close, rotate,
   scroll the page behind, reopen.
4. Inspect the values below. Expected when aligned:
   - `<html>` has `drawer-under-toolbar` and `data-safari-toolbar-mode="compact|bottom|top"`.
   - `--rd-screen-bottom` is a pixel value > `--rd-visible-bottom`.
   - `.rd-drawer-layer` has `rd-screen-aligned`.
   - The sheet's bottom is `--rd-screen-bottom - 8px` (the `--rd-inset`), i.e.
     under the toolbar.
5. If the sheet sits above the toolbar, capture the four values above plus the
   iPhone model and iOS version before changing code.

## Debugging recipe

- Serve the production output locally (Nitro `vercel` preset + a tiny Node
  adapter) and expose it to the phone through a tunnel. A dev build changes the
  timing and can hide sampling races.
- Read the values from the device: inject a small probe that posts
  `drawer-under-toolbar`, `data-safari-toolbar-mode`, `--rd-screen-bottom`,
  `--rd-visible-bottom`, the layer classes, the sheet rect **and `window.scrollY`**
  back to the adapter (or render them in a temporary overlay). The scroll
  position is what exposed the Share regression; without it the environment
  values look perfectly healthy.
- Compare a required state against it, then remove the probe before merging.
