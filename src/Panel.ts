// The Colour Correction panel: darktable's colour board (colorcorrection.c gui
// — draw / motion_notify / button_press / scrolled / key_press) as core's
// ColourPlane, the saturation slider and darktable's presets.
//
// The plane does the board's gestures: hovering picks the dot under the
// pointer and a drag moves it (Shift for fine control); double-click resets
// the picked dot, or everything when none is picked; arrow keys nudge the
// picked dot (Shift coarse, Ctrl fine) and Page Up / Page Down pick the light /
// dark dot, which keyboard focus also does. Shift+wheel over the board steps
// saturation and a plain wheel scrolls the panel, as on every core control; it
// commits after a short pause so one gesture is one undo entry. Rendered with
// the host's React through createElement — no JSX, nothing to resolve at
// bundle time.
//
// It edits whatever useParamScope hands it: the photo's bag in the dock, a
// mask's in the Masking panel's Adjust tab. Nothing here measures or picks from
// the photo, so a mask gets the whole panel, presets included.

import { api } from "./runtime";
import {
  BOARD_MAX,
  CELLS,
  DEFAULT_PARAMS,
  NUDGE_STEP,
  PICK_RADIUS,
  PRESETS,
  SATURATION_MAX,
  SATURATION_MIN,
  bagPatch,
  describeChange,
  boardWheel,
  cellColour,
  moveDot,
  readParams,
  resetDot,
  setSaturation,
  type Dot,
  type Params,
} from "./model";

const COMMIT_LABEL = "Colour Correction";
/** Shift+wheel: one gesture, one undo entry. */
const COMMIT_DELAY_MS = 300;

/** The board's points, in drawing order: the light dot on top. */
const DOTS: readonly Dot[] = ["lo", "hi"];

const TOOLTIP =
  "Drag the light dot to tint highlights and the dark dot to tint shadows; hold Shift for fine control. Shift+wheel sets saturation. Arrow keys nudge the picked dot (Shift coarse, Ctrl fine); Page Up picks the light dot, Page Down the dark one. Double-click resets the picked dot, or everything when none is picked.";

export function ColourCorrectionPanel() {
  const { createElement: h, useEffect, useRef } = api().react;
  const { Slider, ColourPlane } = api().components;
  const { Select, Stack } = api().ui;
  const scope = api().develop.useParamScope();
  const t = api().i18n.useT();

  const params = readParams(scope.getParams());
  // Edits are relative (a notch) or must keep the other four values, and wheel
  // repeats outrun React's renders, so they start from the bag the scope holds
  // now rather than this render's snapshot.
  const live = (): Params => readParams(scope.getParams());

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const commitTimer = useRef<number | null>(null);

  const stepStart = useRef<Params | null>(null);

  const apply = (next: Params) => {
    stepStart.current ??= live();
    scope.setParams(bagPatch(next));
  };
  const commit = () => {
    const start = stepStart.current;
    stepStart.current = null;
    const detail = start && describeChange(start, live());
    scope.commit(COMMIT_LABEL, detail ? { detail } : undefined);
  };
  const commitSoon = () => {
    if (commitTimer.current !== null) window.clearTimeout(commitTimer.current);
    commitTimer.current = window.setTimeout(() => {
      commitTimer.current = null;
      commit();
    }, COMMIT_DELAY_MS);
  };

  useEffect(
    () => () => {
      if (commitTimer.current === null) return;
      window.clearTimeout(commitTimer.current);
      commit();
    },
    [],
  );

  // Attached natively and non-passive so a Shift+wheel does not also scroll
  // the dock; React's onWheel is passive and cannot preventDefault. The Masking
  // panel keeps this instance when another mask is selected, so the listener
  // follows the scope.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const next = boardWheel(live(), e);
      if (!next) return;
      e.preventDefault();
      apply(next);
      commitSoon();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [scope.maskId]);

  const board = h(
    "div",
    { ref: wrapRef },
    h(ColourPlane, {
      label: t("Colour board: light dot tints highlights, dark dot tints shadows"),
      title: t(TOOLTIP),
      points: [
        { label: t("Shadows"), x: params.loa, y: params.lob, tone: "dark" },
        { label: t("Highlights"), x: params.hia, y: params.hib, tone: "light" },
      ],
      extent: BOARD_MAX,
      cells: CELLS,
      joined: true,
      pickRadius: PICK_RADIUS,
      keyStep: NUDGE_STEP,
      colour: (u: number, v: number) => cellColour(u, v, params.saturation),
      onChange: (index: number, at: { x: number; y: number }) => apply(moveDot(live(), DOTS[index], at.x, at.y)),
      onCommit: commit,
      onReset: (index: number | null) => {
        apply(resetDot(live(), index === null ? null : DOTS[index]));
        commit();
      },
    }),
  );

  const saturation = h(Slider, {
    label: t("Saturation"),
    value: params.saturation,
    min: SATURATION_MIN,
    max: SATURATION_MAX,
    step: 0.01,
    defaultValue: DEFAULT_PARAMS.saturation,
    onChange: (v: number) => apply(setSaturation(live(), v)),
    onCommit: commit,
  });

  const presets = h(Select, {
    value: "",
    ariaLabel: t("Presets"),
    options: [{ value: "", label: t("Presets…") }, ...PRESETS.map((p) => ({ value: p.id, label: t(p.label) }))],
    onChange: (id: string) => {
      const preset = PRESETS.find((p) => p.id === id);
      if (!preset) return;
      apply({ ...preset.params });
      commit();
    },
  });

  // Channel Mixer's layout: the dock's 12 px inset, none inside a mask's card,
  // which has its own.
  return h(Stack, { gap: 6, style: scope.maskId === null ? { padding: 12 } : undefined }, board, saturation, presets);
}
