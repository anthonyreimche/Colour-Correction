let w = null;
function tt(t) {
  w = t;
}
function p() {
  if (!w) throw new Error("[colour-correction] api used before activate()");
  return w;
}
const S = Object.freeze({
  loa: 0,
  lob: 0,
  hia: 0,
  hib: 0,
  saturation: 1
}), y = 40, I = -3, O = 3, j = 0.01, ot = 0.1, nt = 0.5, C = 0.05, et = 5, at = 8, X = (t, o, n) => t < o ? o : t > n ? n : t, D = (t, o) => Math.round(Math.round(t / o) * o * 100) / 100;
function R(t) {
  const o = X(t, 0, 1);
  return o < 31308e-7 ? o * 12.92 : 1.055 * Math.pow(o, 1 / 2.4) - 0.055;
}
const A = [0.96422, 1, 0.82521], H = [
  0.4360747,
  0.3850649,
  0.1430804,
  0.2225045,
  0.7168786,
  0.0606169,
  0.0139322,
  0.0971045,
  0.7141733
];
function rt(t) {
  const [o, n, e, r, i, h, s, l, u] = t, m = i * u - h * l, b = -(r * u - h * s), d = r * l - i * s, c = o * m + n * b + e * d;
  return [
    m / c,
    -(n * u - e * l) / c,
    (n * h - e * i) / c,
    b / c,
    (o * u - e * s) / c,
    -(o * h - e * r) / c,
    d / c,
    -(o * l - n * s) / c,
    (o * i - n * r) / c
  ];
}
const K = rt(H), T = 216 / 24389, v = 24389 / 27;
function ct(t, o) {
  return [
    t[0] * o[0] + t[1] * o[1] + t[2] * o[2],
    t[3] * o[0] + t[4] * o[1] + t[5] * o[2],
    t[6] * o[0] + t[7] * o[1] + t[8] * o[2]
  ];
}
function it(t) {
  const [o, n, e] = t, r = (o + 16) / 116, i = n / 500 + r, h = r - e / 200, s = i * i * i, l = h * h * h, u = s > T ? s : (116 * i - 16) / v, m = o > v * T ? r * r * r : o / v, b = l > T ? l : (116 * h - 16) / v;
  return ct(K, [u * A[0], m * A[1], b * A[2]]);
}
const M = [
  { id: "warm-tone", label: "Warm tone", params: { loa: 0, lob: 0, hia: 0, hib: 3, saturation: 1 } },
  { id: "warming-filter", label: "Warming filter", params: { loa: 3.55, lob: 0, hia: -0.95, hib: 4.5, saturation: 1 } },
  { id: "cooling-filter", label: "Cooling filter", params: { loa: -3.55, lob: 0, hia: 0.95, hib: -4.5, saturation: 1 } }
];
function st(t, o, n, e) {
  const r = D(n, C), i = D(e, C);
  return o === "lo" ? { ...t, loa: r, lob: i } : { ...t, hia: r, hib: i };
}
function lt(t, o) {
  return o === "lo" ? { ...t, loa: 0, lob: 0 } : o === "hi" ? { ...t, hia: 0, hib: 0 } : { ...S };
}
function ut(t, o) {
  return o === 0 ? t : G(t, t.saturation - ot * Math.sign(o));
}
function G(t, o) {
  return { ...t, saturation: X(D(o, j), I, O) };
}
function ft(t, o) {
  if (E.filter((r) => t[r] !== o[r]).length < 2) return;
  const e = [];
  return (t.loa !== o.loa || t.lob !== o.lob) && e.push(`Shadows ${o.loa}, ${o.lob}`), (t.hia !== o.hia || t.hib !== o.hib) && e.push(`Highlights ${o.hia}, ${o.hib}`), t.saturation !== o.saturation && e.push(`Saturation ${o.saturation}`), e.join(" · ");
}
function ht(t, o) {
  return o.shiftKey ? ut(t, o.deltaY || o.deltaX) : null;
}
const bt = 53.390011;
function dt(t, o, n) {
  const e = bt, r = e * 0.05 * y;
  return [e, n * (r * (t - 0.5)), n * (r * (o - 0.5))];
}
function mt(t, o, n) {
  const e = it(dt(t, o, n));
  return [R(e[0]), R(e[1]), R(e[2])];
}
const Y = "colour-correction", $ = `${Y}.lab`, E = ["hia", "hib", "loa", "lob", "saturation"], z = (t) => `${$}.${t}`;
function V(t) {
  const o = {};
  for (const n of E) o[z(n)] = t[n];
  return o;
}
function N(t) {
  const o = { ...S };
  for (const n of E) {
    const e = t[z(n)];
    typeof e == "number" && Number.isFinite(e) && (o[n] = e);
  }
  return o;
}
function L(t) {
  const o = t.toPrecision(10);
  return o.includes("e") ? t.toFixed(12) : o;
}
function B(t) {
  return `mat3(${[0, 3, 6, 1, 4, 7, 2, 5, 8].map((n) => L(t[n])).join(", ")})`;
}
const _ = L(T), P = L(v), F = `vec3(${A.map(L).join(", ")})`, gt = `
#if SL_PROCESS_VERSION >= 2
vec3 ccDecode(vec3 y) {
  vec3 a = abs(y);
  return sign(y) * mix(a / 12.92, pow((a + 0.055) / 1.055, vec3(2.4)), step(0.04045, a));
}
vec3 ccEncode(vec3 x) {
  vec3 a = abs(x);
  return sign(x) * mix(a * 12.92, 1.055 * pow(a, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, a));
}
#endif
float ccF(float t) {
  return t > ${_} ? pow(t, 1.0 / 3.0) : (${P} * t + 16.0) / 116.0;
}
vec3 ccLab(vec3 rgb) {
  const mat3 toXyz = ${B(H)};
  vec3 r = (toXyz * rgb) / ${F};
  vec3 f = vec3(ccF(r.x), ccF(r.y), ccF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 ccRgb(vec3 lab) {
  const mat3 toRgb = ${B(K)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  float fx3 = fx * fx * fx;
  float fz3 = fz * fz * fz;
  float xr = fx3 > ${_} ? fx3 : (116.0 * fx - 16.0) / ${P};
  float yr = lab.x > ${P} * ${_} ? fy * fy * fy : lab.x / ${P};
  float zr = fz3 > ${_} ? fz3 : (116.0 * fz - 16.0) / ${P};
  return toRgb * (vec3(xr, yr, zr) * ${F});
}
`, pt = `
{
  if (saturation != 1.0 || hia != 0.0 || hib != 0.0 || loa != 0.0 || lob != 0.0) {
#if SL_PROCESS_VERSION >= 2
    vec3 lab = ccLab(ccDecode(c));
#else
    vec3 lab = ccLab(srgbToLinear(clamp(c, 0.0, 1.0)));
#endif
    lab.y = saturation * (lab.y + lab.x * (hia - loa) * 0.01 + loa);
    lab.z = saturation * (lab.z + lab.x * (hib - lob) * 0.01 + lob);
#if SL_PROCESS_VERSION >= 2
    c = ccEncode(ccRgb(lab));
#else
    c = linearToSrgb(ccRgb(lab));
#endif
  }
}
`, St = {
  hia: "highlight a",
  hib: "highlight b",
  loa: "shadow a",
  lob: "shadow b",
  saturation: "saturation"
}, Et = E.map((t) => ({
  key: t,
  glslType: "float",
  default: S[t],
  range: t === "saturation" ? { min: I, max: O, step: j } : { min: -y, max: y, step: C },
  label: St[t]
}));
function Pt() {
  return {
    id: $,
    name: "Colour Correction",
    phase: "display-adjust",
    space: { encoding: "perceptual" },
    glsl: pt,
    helpers: gt,
    uniforms: Et,
    // A mask's copy runs at the defaults until its board moves, so the gate
    // keeps an untouched mask bit-exact too.
    mask: { maskable: !0 },
    dormantWhen: Object.fromEntries(E.map((t) => [t, S[t]]))
  };
}
const vt = "Colour Correction", xt = 300, U = ["lo", "hi"], _t = "Drag the light dot to tint highlights and the dark dot to tint shadows; hold Shift for fine control. Shift+wheel sets saturation. Arrow keys nudge the picked dot (Shift coarse, Ctrl fine); Page Up picks the light dot, Page Down the dark one. Double-click resets the picked dot, or everything when none is picked.";
function W() {
  const { createElement: t, useEffect: o, useRef: n } = p().react, { Slider: e, ColourPlane: r } = p().components, { Select: i, Stack: h } = p().ui, s = p().develop.useParamScope(), l = N(s.getParams()), u = () => N(s.getParams()), m = n(null), b = n(null), d = n(null), c = (a) => {
    d.current ?? (d.current = u()), s.setParams(V(a));
  }, g = () => {
    const a = d.current;
    d.current = null;
    const f = a && ft(a, u());
    s.commit(vt, f ? { detail: f } : void 0);
  }, Z = () => {
    b.current !== null && window.clearTimeout(b.current), b.current = window.setTimeout(() => {
      b.current = null, g();
    }, xt);
  };
  o(
    () => () => {
      b.current !== null && (window.clearTimeout(b.current), g());
    },
    []
  ), o(() => {
    const a = m.current;
    if (!a) return;
    const f = (x) => {
      const k = ht(u(), x);
      k && (x.preventDefault(), c(k), Z());
    };
    return a.addEventListener("wheel", f, { passive: !1 }), () => a.removeEventListener("wheel", f);
  }, [s.maskId]);
  const q = t(
    "div",
    { ref: m },
    t(r, {
      label: "Colour board: light dot tints highlights, dark dot tints shadows",
      title: _t,
      points: [
        { label: "Shadows", x: l.loa, y: l.lob, tone: "dark" },
        { label: "Highlights", x: l.hia, y: l.hib, tone: "light" }
      ],
      extent: y,
      cells: at,
      joined: !0,
      pickRadius: et,
      keyStep: nt,
      colour: (a, f) => mt(a, f, l.saturation),
      onChange: (a, f) => c(st(u(), U[a], f.x, f.y)),
      onCommit: g,
      onReset: (a) => {
        c(lt(u(), a === null ? null : U[a])), g();
      }
    })
  ), J = t(e, {
    label: "Saturation",
    value: l.saturation,
    min: I,
    max: O,
    step: 0.01,
    defaultValue: S.saturation,
    onChange: (a) => c(G(u(), a)),
    onCommit: g
  }), Q = t(i, {
    value: "",
    ariaLabel: "Presets",
    options: [{ value: "", label: "Presets…" }, ...M.map((a) => ({ value: a.id, label: a.label }))],
    onChange: (a) => {
      const f = M.find((x) => x.id === a);
      f && (c({ ...f.params }), g());
    }
  });
  return t(h, { gap: 6, style: s.maskId === null ? { padding: 12 } : void 0 }, q, J, Q);
}
const At = `${Y}.panel`;
function Tt() {
  const t = p().stores.useDevelopStore.getState();
  t.setDynParams(V(S)), t.commitEdit("Colour Correction reset", { detail: "All settings" });
}
function yt(t) {
  tt(t), t.registerProcessingStage(Pt()), t.registerPanel({
    id: At,
    title: "Colour Correction",
    component: W,
    defaultDock: { module: "develop", direction: "right", order: 7, width: 268 },
    modules: ["develop"],
    onReset: Tt,
    // The same panel edits a mask's correction in the Masking panel's Adjust tab.
    mask: { component: W, owns: E.map(z) }
  });
}
function Lt() {
  p().unregisterProcessingStage($);
}
export {
  yt as activate,
  Lt as deactivate
};
//# sourceMappingURL=index.js.map
