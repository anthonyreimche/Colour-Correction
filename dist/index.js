let C = null;
function ot(t) {
  C = t;
}
function g() {
  if (!C) throw new Error("[colour-correction] api used before activate()");
  return C;
}
const S = Object.freeze({
  loa: 0,
  lob: 0,
  hia: 0,
  hib: 0,
  saturation: 1
}), L = 40, O = -3, $ = 3, X = 0.01, nt = 0.1, et = 0.5, D = 0.05, at = 5, rt = 8, H = (t, o, n) => t < o ? o : t > n ? n : t, I = (t, o) => Math.round(Math.round(t / o) * o * 100) / 100;
function w(t) {
  const o = H(t, 0, 1);
  return o < 31308e-7 ? o * 12.92 : 1.055 * Math.pow(o, 1 / 2.4) - 0.055;
}
const A = [0.96422, 1, 0.82521], K = [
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
function ct(t) {
  const [o, n, e, r, s, h, l, c, u] = t, b = s * u - h * c, m = -(r * u - h * l), d = r * c - s * l, i = o * b + n * m + e * d;
  return [
    b / i,
    -(n * u - e * c) / i,
    (n * h - e * s) / i,
    m / i,
    (o * u - e * l) / i,
    -(o * h - e * r) / i,
    d / i,
    -(o * c - n * l) / i,
    (o * s - n * r) / i
  ];
}
const G = ct(K), y = 216 / 24389, x = 24389 / 27;
function it(t, o) {
  return [
    t[0] * o[0] + t[1] * o[1] + t[2] * o[2],
    t[3] * o[0] + t[4] * o[1] + t[5] * o[2],
    t[6] * o[0] + t[7] * o[1] + t[8] * o[2]
  ];
}
function st(t) {
  const [o, n, e] = t, r = (o + 16) / 116, s = n / 500 + r, h = r - e / 200, l = s * s * s, c = h * h * h, u = l > y ? l : (116 * s - 16) / x, b = o > x * y ? r * r * r : o / x, m = c > y ? c : (116 * h - 16) / x;
  return it(G, [u * A[0], b * A[1], m * A[2]]);
}
const N = [
  { id: "warm-tone", label: "Warm tone", params: { loa: 0, lob: 0, hia: 0, hib: 3, saturation: 1 } },
  { id: "warming-filter", label: "Warming filter", params: { loa: 3.55, lob: 0, hia: -0.95, hib: 4.5, saturation: 1 } },
  { id: "cooling-filter", label: "Cooling filter", params: { loa: -3.55, lob: 0, hia: 0.95, hib: -4.5, saturation: 1 } }
];
function lt(t, o, n, e) {
  const r = I(n, D), s = I(e, D);
  return o === "lo" ? { ...t, loa: r, lob: s } : { ...t, hia: r, hib: s };
}
function ut(t, o) {
  return o === "lo" ? { ...t, loa: 0, lob: 0 } : o === "hi" ? { ...t, hia: 0, hib: 0 } : { ...S };
}
function ft(t, o) {
  return o === 0 ? t : Y(t, t.saturation - nt * Math.sign(o));
}
function Y(t, o) {
  return { ...t, saturation: H(I(o, X), O, $) };
}
function ht(t, o) {
  if (E.filter((r) => t[r] !== o[r]).length < 2) return;
  const e = [];
  return (t.loa !== o.loa || t.lob !== o.lob) && e.push(`Shadows ${o.loa}, ${o.lob}`), (t.hia !== o.hia || t.hib !== o.hib) && e.push(`Highlights ${o.hia}, ${o.hib}`), t.saturation !== o.saturation && e.push(`Saturation ${o.saturation}`), e.join(" · ");
}
function bt(t, o) {
  return o.shiftKey ? ft(t, o.deltaY || o.deltaX) : null;
}
const dt = 53.390011;
function mt(t, o, n) {
  const e = dt, r = e * 0.05 * L;
  return [e, n * (r * (t - 0.5)), n * (r * (o - 0.5))];
}
function gt(t, o, n) {
  const e = st(mt(t, o, n));
  return [w(e[0]), w(e[1]), w(e[2])];
}
const V = "colour-correction", z = `${V}.lab`, E = ["hia", "hib", "loa", "lob", "saturation"], k = (t) => `${z}.${t}`;
function Z(t) {
  const o = {};
  for (const n of E) o[k(n)] = t[n];
  return o;
}
function B(t) {
  const o = { ...S };
  for (const n of E) {
    const e = t[k(n)];
    typeof e == "number" && Number.isFinite(e) && (o[n] = e);
  }
  return o;
}
function R(t) {
  const o = t.toPrecision(10);
  return o.includes("e") ? t.toFixed(12) : o;
}
function F(t) {
  return `mat3(${[0, 3, 6, 1, 4, 7, 2, 5, 8].map((n) => R(t[n])).join(", ")})`;
}
const _ = R(y), v = R(x), U = `vec3(${A.map(R).join(", ")})`, pt = `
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
  return t > ${_} ? pow(t, 1.0 / 3.0) : (${v} * t + 16.0) / 116.0;
}
vec3 ccLab(vec3 rgb) {
  const mat3 toXyz = ${F(K)};
  vec3 r = (toXyz * rgb) / ${U};
  vec3 f = vec3(ccF(r.x), ccF(r.y), ccF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 ccRgb(vec3 lab) {
  const mat3 toRgb = ${F(G)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  float fx3 = fx * fx * fx;
  float fz3 = fz * fz * fz;
  float xr = fx3 > ${_} ? fx3 : (116.0 * fx - 16.0) / ${v};
  float yr = lab.x > ${v} * ${_} ? fy * fy * fy : lab.x / ${v};
  float zr = fz3 > ${_} ? fz3 : (116.0 * fz - 16.0) / ${v};
  return toRgb * (vec3(xr, yr, zr) * ${U});
}
`, St = `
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
`, Et = {
  hia: "highlight a",
  hib: "highlight b",
  loa: "shadow a",
  lob: "shadow b",
  saturation: "saturation"
}, Pt = E.map((t) => ({
  key: t,
  glslType: "float",
  default: S[t],
  range: t === "saturation" ? { min: O, max: $, step: X } : { min: -L, max: L, step: D },
  label: Et[t]
}));
function vt() {
  return {
    id: z,
    name: "Colour Correction",
    phase: "display-adjust",
    space: { encoding: "perceptual" },
    glsl: St,
    helpers: pt,
    uniforms: Pt,
    // A mask's copy runs at the defaults until its board moves, so the gate
    // keeps an untouched mask bit-exact too.
    mask: { maskable: !0 },
    dormantWhen: Object.fromEntries(E.map((t) => [t, S[t]]))
  };
}
const xt = "Colour Correction", Tt = 300, W = ["lo", "hi"], _t = "Drag the light dot to tint highlights and the dark dot to tint shadows; hold Shift for fine control. Shift+wheel sets saturation. Arrow keys nudge the picked dot (Shift coarse, Ctrl fine); Page Up picks the light dot, Page Down the dark one. Double-click resets the picked dot, or everything when none is picked.";
function j() {
  const { createElement: t, useEffect: o, useRef: n } = g().react, { Slider: e, ColourPlane: r } = g().components, { Select: s, Stack: h } = g().ui, l = g().develop.useParamScope(), c = g().i18n.useT(), u = B(l.getParams()), b = () => B(l.getParams()), m = n(null), d = n(null), i = n(null), P = (a) => {
    i.current ?? (i.current = b()), l.setParams(Z(a));
  }, p = () => {
    const a = i.current;
    i.current = null;
    const f = a && ht(a, b());
    l.commit(xt, f ? { detail: f } : void 0);
  }, q = () => {
    d.current !== null && window.clearTimeout(d.current), d.current = window.setTimeout(() => {
      d.current = null, p();
    }, Tt);
  };
  o(
    () => () => {
      d.current !== null && (window.clearTimeout(d.current), p());
    },
    []
  ), o(() => {
    const a = m.current;
    if (!a) return;
    const f = (T) => {
      const M = bt(b(), T);
      M && (T.preventDefault(), P(M), q());
    };
    return a.addEventListener("wheel", f, { passive: !1 }), () => a.removeEventListener("wheel", f);
  }, [l.maskId]);
  const J = t(
    "div",
    { ref: m },
    t(r, {
      label: c("Colour board: light dot tints highlights, dark dot tints shadows"),
      title: c(_t),
      points: [
        { label: c("Shadows"), x: u.loa, y: u.lob, tone: "dark" },
        { label: c("Highlights"), x: u.hia, y: u.hib, tone: "light" }
      ],
      extent: L,
      cells: rt,
      joined: !0,
      pickRadius: at,
      keyStep: et,
      colour: (a, f) => gt(a, f, u.saturation),
      onChange: (a, f) => P(lt(b(), W[a], f.x, f.y)),
      onCommit: p,
      onReset: (a) => {
        P(ut(b(), a === null ? null : W[a])), p();
      }
    })
  ), Q = t(e, {
    label: c("Saturation"),
    value: u.saturation,
    min: O,
    max: $,
    step: 0.01,
    defaultValue: S.saturation,
    onChange: (a) => P(Y(b(), a)),
    onCommit: p
  }), tt = t(s, {
    value: "",
    ariaLabel: c("Presets"),
    options: [{ value: "", label: c("Presets…") }, ...N.map((a) => ({ value: a.id, label: c(a.label) }))],
    onChange: (a) => {
      const f = N.find((T) => T.id === a);
      f && (P({ ...f.params }), p());
    }
  });
  return t(h, { gap: 6, style: l.maskId === null ? { padding: 12 } : void 0 }, J, Q, tt);
}
const At = `${V}.panel`;
function yt() {
  const t = g().stores.useDevelopStore.getState();
  t.setDynParams(Z(S)), t.commitEdit("Colour Correction reset", { detail: "All settings" });
}
function Lt(t) {
  ot(t), t.registerProcessingStage(vt()), t.registerPanel({
    id: At,
    title: "Colour Correction",
    component: j,
    defaultDock: { module: "develop", direction: "right", order: 7, width: 268 },
    modules: ["develop"],
    onReset: yt,
    // The same panel edits a mask's correction in the Masking panel's Adjust tab.
    mask: { component: j, owns: E.map(k) }
  });
}
function Rt() {
  g().unregisterProcessingStage(z);
}
export {
  Lt as activate,
  Rt as deactivate
};
//# sourceMappingURL=index.js.map
