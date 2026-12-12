// Colour Correction in the interface's language (Safelight 3.2.11, #326). Its
// text is keyed by the English: the panel reads it through api.i18n, and what
// it registers (the panel's title) Safelight translates under the same key.
// Every locale file translates every key the extension shows, with the same
// placeholders, and nothing else; the panel draws in the language in use,
// while Undo's step name, saved with the edit, stays English.
const fs = require("fs");
const path = require("path");
const { ColourCorrectionPanel } = require(path.join(__dirname, ".build", "Panel.js"));
const { activate } = require(path.join(__dirname, ".build", "index.js"));
const manifest = require(path.join(__dirname, "..", "safelight.json"));

let fails = 0;
const check = (name, ok, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (!ok) fails++;
};

const LOCALES = path.join(__dirname, "..", "locales");
const locale = (code) => JSON.parse(fs.readFileSync(path.join(LOCALES, `${code}.json`), "utf8"));
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();

const Stack = function Stack() {};
const Slider = function Slider() {};
const Select = function Select() {};
const ColourPlane = function ColourPlane() {};
global.window = { setTimeout: () => 1, clearTimeout: () => {}, devicePixelRatio: 1 };

const asked = new Set();
const panels = [];
const commits = [];

function host(messages, maskId = null) {
  const t = (key, values) => {
    asked.add(key);
    return (messages[key] ?? key).replace(/\{(\w+)\}/g, (token, name) => (values && name in values ? String(values[name]) : token));
  };
  return {
    react: {
      createElement: (type, props, ...children) => ({ type, props: props || {}, children }),
      useRef: (init) => ({ current: init }),
      useEffect: () => {},
    },
    registerProcessingStage: () => {},
    registerPanel: (p) => panels.push(p),
    unregisterProcessingStage: () => {},
    components: { Slider, ColourPlane },
    ui: { Select, Stack },
    i18n: { t, useT: () => t },
    develop: {
      useParamScope: () => ({
        maskId,
        getParam: () => undefined,
        getParams: () => ({}),
        setParams: () => {},
        commit: (label) => commits.push(label),
      }),
    },
  };
}

const files = fs.readdirSync(LOCALES).map((f) => f.replace(/\.json$/, "")).sort();
check("declares exactly the languages it ships", JSON.stringify([...manifest.languages.available].sort()) === JSON.stringify(files), files.join());
check("needs the Safelight that reads them", manifest.minAppVersion === "3.2.11", manifest.minAppVersion);

// Every key: what activate registers, and what the panel asks for in the dock
// and in a mask.
for (const maskId of [null, "m1"]) {
  activate(host({}, maskId));
  ColourCorrectionPanel();
}
const keys = new Set([manifest.name, ...panels.map((p) => p.title), ...asked]);
for (const code of manifest.languages.available) {
  const table = locale(code);
  const missing = [...keys].filter((k) => !(k in table));
  const unused = Object.keys(table).filter((k) => !keys.has(k));
  const differing = [...keys].filter((k) => k in table && placeholders(table[k]) !== placeholders(k));
  check(`${code} translates every key it shows`, missing.length === 0, missing.join(" | "));
  check(`${code} has no unused keys`, unused.length === 0, unused.join(" | "));
  check(`${code} keeps every placeholder`, differing.length === 0, differing.join(" | "));
}

{
  const fr = locale("fr");
  activate(host(fr));
  const root = ColourCorrectionPanel();
  const [board, slider, presets] = root.children;
  const plane = board.children[0];
  check("the board's name and tooltip are in the language in use", plane.props.label === fr["Colour board: light dot tints highlights, dark dot tints shadows"] && plane.props.title.startsWith("Faites glisser"));
  check("so are its dots", plane.props.points.map((p) => p.label).join() === [fr.Shadows, fr.Highlights].join());
  check("so is the slider", slider.props.label === fr.Saturation, slider.props.label);
  check(
    "so are the presets",
    presets.props.ariaLabel === fr.Presets && presets.props.options.map((o) => o.label).join() === [fr["Presets…"], fr["Warm tone"], fr["Warming filter"], fr["Cooling filter"]].join(),
  );
  commits.length = 0;
  slider.props.onCommit();
  check("Undo's step name stays English", commits.join() === "Colour Correction", commits.join());
}

console.log(fails ? `\n${fails} FAILURE(S)` : "\nALL I18N CHECKS PASS");
process.exit(fails ? 1 : 0);
