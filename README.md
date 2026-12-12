# Colour Correction for Safelight

A [Safelight](https://github.com/anthonyreimche/SafeLight) extension for quick
split-toning in Develop: tint the shadows and the highlights separately on an
a/b colour board, and set the global saturation, all in Lab.

## What it does

The module works in Lab and leaves lightness alone. It shifts the two colour
axes, a (green ↔ red) and b (blue ↔ yellow), by a **shadow tint** that applies
in full at L = 0 and a **highlight tint** that applies in full at L = 100,
blending linearly in between; then it multiplies both axes by a global
**saturation**. Two equal tints give the whole image a cast; two different ones
split-tone it; saturation 0 is monochrome and a negative saturation turns every
colour into its complement.

### The colour board

The board is the a/b plane at a mid grey: +a to the right, +b upward, an 8×8
swatch grid that follows the saturation. The **dark dot** is the shadow tint,
the **light dot** the highlight tint, and a line joins them.

- **Hover** picks the dot under the pointer (within five units; when both sit
  together, the light dot on top wins); **drag** moves it, and hold **Shift**
  while dragging for fine control.
- **Double-click** resets the picked dot, or everything — saturation
  included — when nothing is picked.
- **Shift+wheel** over the board steps saturation by 0.1. A plain wheel
  scrolls the panel, as it does over every Safelight control.
- **Arrow keys** nudge the picked dot by 0.5; Shift makes it ×10, Ctrl ×0.1.
  While a dot is picked the board keeps its arrows, so ← and → nudge the dot
  instead of changing the photo.
- **Keyboard:** click the board, or press **Shift+Tab** from the Saturation
  slider (twice from its value box), to give it the keys; arriving by
  Shift+Tab picks the light dot, and the board shows Safelight's focus ring.
  **Page Up** then picks the light dot and **Page Down** the dark one. Tab
  from the board moves on to the Saturation slider. Tab from the panel
  header hides the panels instead, because Tab is Safelight's
  *Hide / show all panels* shortcut. Ctrl+Z, redo and the app's other Ctrl
  shortcuts keep working while the board has focus.
- Dot positions are stored in steps of 0.05 (the finest nudge) and
  saturation in steps of 0.01, so a typed value lands on the slider's step.
- **Saturation** slider, −3 to 3 (double-click resets to 1).
- **Presets**: Warm tone, Warming filter, Cooling filter, with the original
  module's exact values.
- Right-click the panel header for *Reset to defaults*.
- **In masks:** add Colour Correction to a mask from the Masking panel's
  Adjust tab to split-tone or set the saturation inside that mask only. The
  mask's Colour Correction is the whole panel: the board, the saturation
  slider and the presets, applied to the mask's own values. It needs the
  current processing: on a photo edited in an earlier Safelight, use Update
  processing first.

The board is Safelight's own colour plane (from 1.2.0, on Safelight 3.2.10 or
newer), on the panel's themed surface, so it behaves like Safelight's other
colour controls and your knob style shapes its dots. The dots stay dark and
light grey because they mean something: the light dot is the highlights, the
dark dot the shadows. Hover the board for a reminder of the controls.

## The math

```
a' = saturation · (a + L · (hia − loa) / 100 + loa)
b' = saturation · (b + L · (hib − lob) / 100 + lob)
L' = L
```

where `(loa, lob)` is the shadow tint, `(hia, hib)` the highlight tint, the
board spans ±40 on both axes and saturation runs from −3 to 3. Every number in
the panel (the board mapping, the pick radius, the wheel and arrow steps, the
preset values) is the original module's.

### How it runs in Safelight

The stage runs in Safelight's display-adjust phase, on the display-encoded
colour after the tone pipeline and before vignette and grain. Per pixel it
decodes with the host's transfer function, converts to D50 Lab through the
Bradford-adapted sRGB matrices, applies the formula, and encodes back. On
photos at the current processing, nothing is clipped on the way: values past
white and colours outside sRGB, including any the shift creates, pass on to the
tools after it; the photo is clipped only on output. On photos at older
processing, the colour reaching the stage is already clipped to [0, 1]. At the
defaults the stage is dormant and an untouched photo renders bit for bit
unchanged. There is no pre-pass; the cost is a handful of instructions per
pixel.

### Differences from the original module

- The original module takes the Lab of its input profile; Safelight converts
  from its display sRGB. Neutrals match exactly, tints match for an sRGB
  working space, and very saturated colours can differ slightly in hue angle.
- No blend modes. Masks come from Safelight's Masking panel (see *In masks*
  above) rather than masks drawn on the module.

### Tests

`npm test` runs on the CPU: the model against a transcription of the original
module's `process()` on a grid of Lab values and parameter sets, the Lab
plumbing (grey is neutral, sRGB 0.5 is L = 53.39, exact round trips), the
presets verbatim, the edits the board's gestures make (drags and nudges
landing on the dot step, resets, wheel clamps), Shift-only wheel stepping,
values snapped to their steps, the swatch colours, and the param-bag contract.
The board's mapping, picking and keys are Safelight's colour plane, whose own
tests pin them to this extension's earlier board. A second script pins
the GPU stage's contract: the phase, the five uniforms and their defaults, the
gate and the dormant values that idle the shader at the defaults, zero texture
fetches, no bare integer literals, that the stage runs inside masks, and that
the shader's matrices are formatted from the model's constants so the two can
never drift apart. A third checks the registration: the panel serves masks too
and owns exactly the five keys it writes and the stage reads. A fourth checks
the panel: the kit's Stack with the dock's padding (none inside a mask), the
controls in the board's tooltip rather than in panel text, the board as
Safelight's colour plane with the original module's extent, cells, pick radius,
arrow step and cell colours, its drags, nudges and resets stored as before, a
plain wheel left to the panel, and typed saturation snapped to the slider's
step.

`npm run test:gpu` runs the stage through a Safelight checkout's WebGL harness
(headless Chromium on SwiftShader): the shader compiles inside the develop
program, an untouched photo is a bit-exact no-op, the presets plus stronger
edits render to within half-float capture precision of the model, and a mask's
correction lands inside the mask to the same precision while every pixel
outside it stays bit for bit as the photo's own correction left it. It needs
the Safelight repository beside this one (or `SAFELIGHT_CORE=<path>`) with its
dev dependencies installed.

## Install

Install from the Safelight **Extensions** window, or load this folder via
Developer Tools ▸ Extensions during development. A **Colour Correction** panel
appears in Develop (right dock). Build from source with `npm install && npm run
build` (outputs `dist/index.js`). Needs Safelight 3.2.11 or newer.

## Languages

From 1.3.0, on Safelight 3.2.11 or newer, the panel follows Safelight's language: English, French, German, Simplified Chinese and Traditional Chinese. The translations are in `locales/`, keyed by the English text. Undo's step names stay in English, because they are saved with the edit.

## License & credits

**GPL-3.0-or-later.** The algorithm and UI are a reimplementation of
darktable's color correction module (`src/iop/colorcorrection.c`), which is
GPL-3.0; this extension is licensed under the GPL to respect that. darktable is
© its authors — see
[darktable-org/darktable](https://github.com/darktable-org/darktable). This is
an independent port and is not affiliated with or endorsed by the darktable
project.
