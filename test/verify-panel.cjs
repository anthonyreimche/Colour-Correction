// The panel: one kit Stack holding core's colour board (ColourPlane), the
// saturation slider and the presets, with every instruction in the board's
// tooltip and no help text in the panel itself; Channel Mixer's padding;
// Shift+wheel over the board stepping saturation; and the board's edits
// stored as 1.1.3 stored them. Core's ColourPlane turns the pointer and keys
// into points with 1.1.3's board maths, picking and keys (its own tests pin
// them); these pin that the panel stores what the plane hands it, as 1.1.3 did.
const path = require("path");
const M = require(path.join(__dirname, ".build", "model.js"));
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
const ColourPlane = function ColourPlane() {};

global.window = { setTimeout: () => 1, clearTimeout: () => {}, devicePixelRatio: 1 };

const TOOLTIP =
  "Drag the light dot to tint highlights and the dark dot to tint shadows; hold Shift for fine control. Shift+wheel sets saturation. Arrow keys nudge the picked dot (Shift coarse, Ctrl fine); Page Up picks the light dot, Page Down the dark one. Double-click resets the picked dot, or everything when none is picked.";

// One render. Effects and every scope write and commit are recorded, so a
// check can drive a handler and read what the panel asked for.
function render({ maskId = null, bag = {}, follow = false } = {}) {
  const effects = [];
  const patches = [];
  const commits = [];
  const details = [];
  const react = {
    createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
    useState: (init) => [typeof init === "function" ? init() : init, () => {}],
    useRef: (init) => ({ current: init }),
    useEffect: (fn) => effects.push(fn),
  };
  initRuntime({
    react,
    components: { Slider, ColourPlane },
    ui: { Select, Stack },
    i18n: { useT: () => (key) => key },
    develop: {
      useParamScope: () => ({
        maskId,
        getParam: (k) => bag[k],
        getParams: () => bag,
        setParams: (patch) => {
          patches.push(patch);
          if (follow) Object.assign(bag, patch);
        },
        commit: (label, options) => {
          commits.push(label);
          details.push(options && options.detail);
        },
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
  const plane = nodes.find((n) => n.type === ColourPlane);
  return { root, nodes, plane, effects, patches, commits, details };
}

const P = (loa, lob, hia, hib, saturation = 1) => M.bagPatch({ loa, lob, hia, hib, saturation });

// ── markup ───────────────────────────────────────────────────────────────────
{
  const { root, nodes, plane } = render();
  const texts = (node) => (node.children || []).filter((c) => typeof c === "string");
  check("the root is the kit's Stack", root.type === Stack);
  check(
    "in the dock: Channel Mixer's Stack, gap 6 and padding 12",
    root.props.gap === 6 && !!root.props.style && root.props.style.padding === 12,
    JSON.stringify(root.props.style),
  );
  check("the Stack holds the board, the slider and the presets", root.children.length === 3 && root.children[1].type === Slider && root.children[2].type === Select);
  check("the board is core's ColourPlane, with no canvas of its own", !!plane && !nodes.some((n) => n.type === "canvas"));
  check("no paragraph or loose text in the panel", !nodes.some((n) => n.type === "p") && nodes.every((n) => texts(n).length === 0));
  check("no inline font size anywhere", nodes.every((n) => !n.props.style || n.props.style.fontSize === undefined));
  check("the board's tooltip carries every instruction", plane.props.title === TOOLTIP, plane.props.title);
  check("the board keeps its name for screen readers", plane.props.label === "Colour board: light dot tints highlights, dark dot tints shadows");
}
{
  const { root } = render({ maskId: "m1" });
  check("in a mask: no padding of its own (the mask card has it)", root.props.gap === 6 && root.props.style === undefined, JSON.stringify(root.props.style));
}

// ── the board ────────────────────────────────────────────────────────────────
{
  const { plane } = render({ bag: P(-3.55, 0, 0.95, -4.5, 1.2) });
  const p = plane.props;
  check("darktable's board: +-40 a/b, 8x8 cells, the dots joined", p.extent === 40 && p.cells === 8 && p.joined === true);
  check("darktable's pick radius (5) and arrow step (0.5)", p.pickRadius === 5 && p.keyStep === 0.5);
  check(
    "the dark dot is the shadow tint, then the light dot the highlight tint, drawn on top",
    JSON.stringify(p.points) ===
      JSON.stringify([
        { label: "Shadows", x: -3.55, y: 0, tone: "dark" },
        { label: "Highlights", x: 0.95, y: -4.5, tone: "light" },
      ]),
    JSON.stringify(p.points),
  );
  const L = 53.390011;
  let worst = 0;
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const spread = 1.2 * L * 0.05 * 40;
      const rgb = M.linearSrgbFromLab([L, spread * (i / 7 - 0.5), spread * (j / 7 - 0.5)]).map(M.linearToSrgb);
      const got = p.colour(i / 7, j / 7);
      worst = Math.max(worst, ...got.map((v, k) => Math.abs(v - rgb[k])));
    }
  }
  check("each cell is darktable's board colour at the saturation", worst < 1e-12, `max ${worst.toExponential(1)}`);
}

// ── edits: stored as 1.1.3 stored them ───────────────────────────────────────
{
  const r = render({ bag: P(1, 2, 3, 4, 1.5) });
  r.plane.props.onChange(1, { x: -24.999999680678794, y: 12.333 });
  const hi = r.patches[0];
  check("a drag of the light dot lands on the dot step", hi[M.paramKey("hia")] === -25 && hi[M.paramKey("hib")] === 12.35 && hi[M.paramKey("loa")] === 1, JSON.stringify(hi));
  r.plane.props.onChange(0, { x: 5.0249, y: -7 });
  const lo = r.patches[1];
  check("a drag of the dark dot moves the shadow tint only", lo[M.paramKey("loa")] === 5 && lo[M.paramKey("lob")] === -7 && lo[M.paramKey("hia")] === 3, JSON.stringify(lo));
  r.plane.props.onChange(1, { x: 0.1 + 0.2, y: 4 });
  check("a nudge leaves no float dust", r.patches[2][M.paramKey("hia")] === 0.3, String(r.patches[2][M.paramKey("hia")]));
  check("no commit while the gesture runs", r.commits.length === 0);
  r.plane.props.onCommit();
  check("the gesture's end commits as Colour Correction", r.commits.join() === "Colour Correction");
}
{
  const r = render({ bag: P(1, 2, 3, 4, 1.5), follow: true });
  r.plane.props.onChange(0, { x: 5, y: -7 });
  r.plane.props.onChange(0, { x: 6, y: -8 });
  r.plane.props.onCommit();
  check("a dot drag's step says where the dot ended", r.details[0] === "Shadows 6, -8", String(r.details[0]));
  r.plane.props.onChange(1, { x: 9, y: 5 });
  r.plane.props.onCommit();
  check("each gesture's detail starts from its own start", r.details[1] === "Highlights 9, 5", String(r.details[1]));
  r.plane.props.onReset(null);
  check("resetting everything lists what moved", r.details[2] === "Shadows 0, 0 · Highlights 0, 0 · Saturation 1", String(r.details[2]));
}
{
  const r = render({ bag: P(1, 2, 3, 4, 1.5), follow: true });
  const sat = r.nodes.find((n) => n.props && n.props.label === "Saturation");
  sat.props.onChange(2);
  sat.props.onCommit();
  check("a saturation step alone has no detail", r.details[0] === undefined);
}
{
  for (const [index, want, name] of [
    [0, [0, 0, 3, 4, 1.5], "the shadow dot only"],
    [1, [1, 2, 0, 0, 1.5], "the highlight dot only"],
    [null, [0, 0, 0, 0, 1], "everything, saturation included"],
  ]) {
    const r = render({ bag: P(1, 2, 3, 4, 1.5) });
    r.plane.props.onReset(index);
    const got = M.readParams(r.patches[0] || {});
    check(
      `double-click on ${index === null ? "nothing" : index === 0 ? "the dark dot" : "the light dot"} resets ${name}, as one step`,
      JSON.stringify([got.loa, got.lob, got.hia, got.hib, got.saturation]) === JSON.stringify(want) && r.commits.length === 1,
      JSON.stringify(got),
    );
  }
}

// ── README ───────────────────────────────────────────────────────────────────
{
  const readme = require("fs").readFileSync(path.join(__dirname, "..", "README.md"), "utf8");
  check("the README does not promise Tab reaches the board (Tab hides the panels)", !/\bTab to the board\b/i.test(readme) && /Hide \/ show all panels/.test(readme));
  check("the README names Shift+Tab as a keyboard way onto the board", /Shift\+Tab\*{0,2} from/i.test(readme));
  check(
    "the README sends Shift+Tab from the Saturation slider itself, not its value box",
    /Shift\+Tab\*{0,2} from the Saturation\s+slider(?!'s)\b/i.test(readme) && !/Shift\+Tab\*{0,2} from the Saturation\s+slider's value box/i.test(readme),
  );
  check(
    "the README says forward Tab from the board moves on to the slider, and hides the panels only from the header",
    /Tab\s+from\s+the\s+board\s+moves\s+on\s+to\s+the\s+Saturation\s+slider/i.test(readme) && /from the panel\s+header/i.test(readme) && !/Forward Tab hides the panels instead/i.test(readme),
  );
  check("the README does not say Tab never reaches the board (Shift+Tab does)", !/\bTab doesn't reach the board\b/i.test(readme) && !/click the board to give it the keys;/i.test(readme));
  check("the README names Shift for a fine drag", /hold\s+\*{0,2}Shift\*{0,2}\s+while\s+dragging/i.test(readme));
}

// ── wheel ────────────────────────────────────────────────────────────────────
{
  const r = render();
  const wrap = r.root.children[0];
  const listeners = {};
  wrap.props.ref.current = {
    addEventListener: (type, fn) => (listeners[type] = fn),
    removeEventListener: () => {},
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
  check("the wheel's board wraps core's board", wrap.children[0].type === ColourPlane);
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
