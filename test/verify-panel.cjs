// The panel: one kit Stack holding the board, the saturation slider and the
// presets, with every instruction in the board's tooltip and no help text in
// the panel itself; Channel Mixer's padding; the board's keys, focus and wheel
// following core's conventions; saturation stored on the slider's step.
const path = require("path");
const { initRuntime } = require(path.join(__dirname, ".build", "runtime.js"));
const { ColourCorrectionPanel } = require(path.join(__dirname, ".build", "Panel.js"));

let fails = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) fails++;
};

const Stack = function Stack() {};
const Slider = function Slider() {};
const Select = function Select() {};

global.window = { setTimeout: () => 1, clearTimeout: () => {}, devicePixelRatio: 1 };

const SELECTED = 0;
const SHORTCUT_HELD = 3;

// One render with hook state seeded by slot index (the panel's useState order:
// selected, size, pressing, shortcut modifier held). Setter calls and effects
// are recorded so a check can drive a handler and read what the panel asked for.
function render({ maskId = null, bag = {}, selected = null, held = false } = {}) {
  const seeds = [selected, 240, false, held];
  const sets = [];
  const effects = [];
  const patches = [];
  let slot = 0;
  const react = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState: (init) => {
      const i = slot++;
      return [i < seeds.length ? seeds[i] : init, (v) => sets.push([i, v])];
    },
    useRef: (init) => ({ current: init }),
    useEffect: (fn) => effects.push(fn),
  };
  initRuntime({
    react,
    components: { Slider },
    ui: { Select, Stack, tokens: { surface0: "var(--color-surface-0)" } },
    develop: {
      useParamScope: () => ({
        maskId,
        getParam: (k) => bag[k],
        getParams: () => bag,
        setParams: (patch) => patches.push(patch),
        commit: () => {},
      }),
    },
  });
  const root = ColourCorrectionPanel();
  const nodes = [];
  const walk = (node) => {
    if (!node || typeof node !== "object") return;
    nodes.push(node);
    for (const c of node.children || []) walk(c);
  };
  walk(root);
  const canvas = nodes.find((n) => n.type === "canvas");
  const picked = () => sets.filter(([i]) => i === SELECTED).map(([, v]) => v);
  const heldSets = () => sets.filter(([i]) => i === SHORTCUT_HELD).map(([, v]) => v);
  return { root, nodes, canvas, effects, patches, picked, heldSets };
}

const key = (k, mods = {}) => {
  const e = { key: k, shiftKey: false, ctrlKey: false, metaKey: false, prevented: false, ...mods };
  e.preventDefault = () => {
    e.prevented = true;
  };
  return e;
};

// ── markup ───────────────────────────────────────────────────────────────────
{
  const { root, nodes, canvas } = render();
  const texts = (node) => (node.children || []).filter((c) => typeof c === "string");
  check("the root is the kit's Stack", root.type === Stack);
  check(
    "in the dock: Channel Mixer's Stack, gap 6 and padding 12",
    root.props.gap === 6 && !!root.props.style && root.props.style.padding === 12,
    JSON.stringify(root.props.style),
  );
  check("the Stack holds the board, the slider and the presets", root.children.length === 3 && root.children[1].type === Slider && root.children[2].type === Select);
  check("no paragraph or loose text in the panel", !nodes.some((n) => n.type === "p") && nodes.every((n) => texts(n).length === 0));
  check("no inline font size anywhere", nodes.every((n) => !n.props.style || n.props.style.fontSize === undefined));
  check(
    "the board keeps core's keyboard focus ring (no inline outline to override :focus-visible or the strong ring)",
    !!canvas && !!canvas.props.style && !("outline" in canvas.props.style) && !("outlineStyle" in canvas.props.style),
    canvas && JSON.stringify(canvas.props.style),
  );
  check(
    "the board's tooltip carries every instruction",
    !!canvas &&
      canvas.props.title ===
        "Drag the light dot to tint highlights and the dark dot to tint shadows. Shift+wheel sets saturation. Arrow keys nudge the picked dot (Shift coarse, Ctrl fine); Page Up picks the light dot, Page Down the dark one. Double-click resets the picked dot, or everything when none is picked.",
    canvas && canvas.props.title,
  );
}
{
  const { root } = render({ maskId: "m1" });
  check("in a mask: no padding of its own (the mask card has it)", root.props.gap === 6 && root.props.style === undefined, JSON.stringify(root.props.style));
}

// ── keys ─────────────────────────────────────────────────────────────────────
{
  const none = render().canvas;
  check("nothing picked: the board leaves the app's shortcuts alone", none.props["data-keyboard-capture"] === undefined);
  const hi = render({ selected: "hi" }).canvas;
  check("a dot picked: the board takes its keys before the app's shortcuts (prev/next photo)", hi.props["data-keyboard-capture"] === "");

  for (const k of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) {
    const r = render({ selected: "hi" });
    const e = key(k);
    r.canvas.props.onKeyDown(e);
    check(`${k} nudges the picked dot and is consumed`, e.prevented && r.patches.length === 1);
  }

  const up = render();
  const pgUp = key("PageUp");
  up.canvas.props.onKeyDown(pgUp);
  check("Page Up picks the light dot", pgUp.prevented && up.picked().join() === "hi", up.picked().join());
  const down = render({ selected: "hi" });
  const pgDown = key("PageDown");
  down.canvas.props.onKeyDown(pgDown);
  check("Page Down picks the dark dot", pgDown.prevented && down.picked().join() === "lo", down.picked().join());

  const tabbed = render();
  tabbed.canvas.props.onFocus();
  check("focusing the board from the keyboard picks the light dot", tabbed.picked().join() === "hi", tabbed.picked().join());
  const kept = render({ selected: "lo" });
  kept.canvas.props.onFocus();
  check("focus keeps a dot already picked", kept.picked().length === 0);
  const clicked = render();
  clicked.canvas.props.onPointerDown({
    button: 0,
    pointerId: 1,
    clientX: 0,
    clientY: 0,
    currentTarget: { setPointerCapture: () => {}, focus: () => clicked.canvas.props.onFocus() },
  });
  check("a press on empty board picks nothing", clicked.picked().length === 0, clicked.picked().join());
}

// ── the app's Ctrl/Cmd shortcuts (undo, redo, copy, paste) ─────────────────────
// Core reads data-keyboard-capture as a text field and keeps Ctrl/Cmd+Z, Y, A,
// C, V and X for it, so the board must not carry it while Ctrl or Cmd is down.
{
  const held = render({ selected: "hi", held: true }).canvas;
  check("a dot picked with Ctrl or Cmd held: the board leaves Ctrl+Z / Ctrl+Y to the app", held.props["data-keyboard-capture"] === undefined);

  for (const [k, mods] of [
    ["Control", { ctrlKey: true }],
    ["Meta", { metaKey: true }],
  ]) {
    const r = render({ selected: "hi" });
    r.canvas.props.onKeyDown(key(k, mods));
    check(`pressing ${k} on the board hands the app its shortcuts`, r.heldSets().join() === "true", r.heldSets().join());
  }
  for (const k of ["Control", "Meta"]) {
    const r = render({ selected: "hi", held: true });
    r.canvas.props.onKeyUp(key(k));
    check(`releasing ${k} gives the board its arrows back`, r.heldSets().join() === "false", r.heldSets().join());
  }
  const left = render({ selected: "hi", held: true });
  left.canvas.props.onBlur();
  check("leaving the board forgets a held Ctrl", left.heldSets().join() === "false", left.heldSets().join());

  const pressed = render({ selected: "hi" });
  pressed.canvas.props.onPointerDown({
    button: 0,
    pointerId: 1,
    clientX: 0,
    clientY: 0,
    ctrlKey: true,
    metaKey: false,
    currentTarget: { setPointerCapture: () => {}, focus: () => {} },
  });
  check("a press with Ctrl already held hands the app its shortcuts", pressed.heldSets().join() === "true", pressed.heldSets().join());

  for (const [k, mods] of [
    ["z", { ctrlKey: true }],
    ["Z", { ctrlKey: true, shiftKey: true }],
    ["y", { ctrlKey: true }],
  ]) {
    const r = render({ selected: "hi", held: true });
    const e = key(k, mods);
    r.canvas.props.onKeyDown(e);
    check(`Ctrl+${mods.shiftKey ? "Shift+" : ""}${k.toUpperCase()} on the board is left to the app`, !e.prevented && r.patches.length === 0);
  }
  const fine = render({ selected: "hi", held: true });
  const ctrlArrow = key("ArrowUp", { ctrlKey: true });
  fine.canvas.props.onKeyDown(ctrlArrow);
  check("Ctrl+arrow still nudges the picked dot finely", ctrlArrow.prevented && fine.patches.length === 1);
}

// ── README ───────────────────────────────────────────────────────────────────
{
  const readme = require("fs").readFileSync(path.join(__dirname, "..", "README.md"), "utf8");
  check("the README does not promise Tab reaches the board (Tab hides the panels)", !/\bTab to the board\b/i.test(readme) && /Hide \/ show all panels/.test(readme));
  check("the README names Shift+Tab as a keyboard way onto the board", /Shift\+Tab\*{0,2} from/i.test(readme));
  // Tab order inside the panel: board, the slider's track, its value box,
  // Presets. One Shift+Tab from the value box only reaches the track.
  check(
    "the README sends Shift+Tab from the Saturation slider itself, not its value box",
    /Shift\+Tab\*{0,2} from the Saturation\s+slider(?!'s)\b/i.test(readme) && !/Shift\+Tab\*{0,2} from the Saturation\s+slider's value box/i.test(readme),
  );
  check(
    "the README says forward Tab from the board moves on to the slider, and hides the panels only from the header",
    /Tab\s+from\s+the\s+board\s+moves\s+on\s+to\s+the\s+Saturation\s+slider/i.test(readme) && /from the panel\s+header/i.test(readme) && !/Forward Tab hides the panels instead/i.test(readme),
  );
  check("the README does not say Tab never reaches the board (Shift+Tab does)", !/\bTab doesn't reach the board\b/i.test(readme) && !/click the board to give it the keys;/i.test(readme));
}

// ── wheel ────────────────────────────────────────────────────────────────────
{
  const r = render();
  const listeners = {};
  r.canvas.props.ref.current = {
    addEventListener: (type, fn) => (listeners[type] = fn),
    removeEventListener: () => {},
    getContext: () => null,
  };
  for (const fn of r.effects) fn();
  const wheel = (mods) => {
    const e = { deltaX: 0, deltaY: 100, shiftKey: false, prevented: false, ...mods };
    e.preventDefault = () => {
      e.prevented = true;
    };
    listeners.wheel(e);
    return e;
  };
  const plain = wheel({});
  check("a plain wheel over the board scrolls the panel and edits nothing", !plain.prevented && r.patches.length === 0);
  const shifted = wheel({ shiftKey: true });
  const sat = r.patches.length === 1 ? r.patches[0]["colour-correction.lab.saturation"] : undefined;
  check("Shift+wheel over the board steps saturation", shifted.prevented && sat === 0.9, String(sat));
}

// ── saturation slider ────────────────────────────────────────────────────────
{
  const r = render();
  const slider = r.nodes.find((n) => n.type === Slider);
  slider.props.onChange(1.234);
  const sat = r.patches.length === 1 ? r.patches[0]["colour-correction.lab.saturation"] : undefined;
  check("a typed saturation is stored on the slider's 0.01 step", sat === 1.23, String(sat));
}

console.log(fails ? `\n${fails} FAILURE(S)` : "\nALL PANEL CHECKS PASS");
process.exit(fails ? 1 : 0);
