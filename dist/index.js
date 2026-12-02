let B = null;
function Dt(t) {
  B = t;
}
function R() {
  if (!B) throw new Error("[colour-correction] api used before activate()");
  return B;
}
const T = Object.freeze({
  loa: 0,
  lob: 0,
  hia: 0,
  hib: 0,
  saturation: 1
}), P = 40, H = -3, F = 3, it = 0.01, _t = 0.1, Lt = 0.5, U = 0.05, q = 5, L = 8, I = (t, o, n) => t < o ? o : t > n ? n : t, K = (t, o) => Math.round(Math.round(t / o) * o * 100) / 100;
function N(t) {
  const o = I(t, 0, 1);
  return o < 31308e-7 ? o * 12.92 : 1.055 * Math.pow(o, 1 / 2.4) - 0.055;
}
const x = [0.96422, 1, 0.82521], lt = [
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
function It(t) {
  const [o, n, r, c, s, f, h, a, m] = t, S = s * m - f * a, d = -(c * m - f * h), u = c * a - s * h, b = o * S + n * d + r * u;
  return [
    S / b,
    -(n * m - r * a) / b,
    (n * f - r * s) / b,
    d / b,
    (o * m - r * h) / b,
    -(o * f - r * c) / b,
    u / b,
    -(o * a - n * h) / b,
    (o * s - n * c) / b
  ];
}
const ut = It(lt), k = 216 / 24389, _ = 24389 / 27;
function Ct(t, o) {
  return [
    t[0] * o[0] + t[1] * o[1] + t[2] * o[2],
    t[3] * o[0] + t[4] * o[1] + t[5] * o[2],
    t[6] * o[0] + t[7] * o[1] + t[8] * o[2]
  ];
}
function Ot(t) {
  const [o, n, r] = t, c = (o + 16) / 116, s = n / 500 + c, f = c - r / 200, h = s * s * s, a = f * f * f, m = h > k ? h : (116 * s - 16) / _, S = o > _ * k ? c * c * c : o / _, d = a > k ? a : (116 * f - 16) / _;
  return Ct(ut, [m * x[0], S * x[1], d * x[2]]);
}
const J = [
  { id: "warm-tone", label: "Warm tone", params: { loa: 0, lob: 0, hia: 0, hib: 3, saturation: 1 } },
  { id: "warming-filter", label: "Warming filter", params: { loa: 3.55, lob: 0, hia: -0.95, hib: 4.5, saturation: 1 } },
  { id: "cooling-filter", label: "Cooling filter", params: { loa: -3.55, lob: 0, hia: 0.95, hib: -4.5, saturation: 1 } }
];
function Q(t, o) {
  return 0.5 * (o + o * t / P);
}
function tt(t, o) {
  return (2 * I(t, 0, o) - o) * P / o;
}
function xt(t, o, n) {
  const r = q * q, c = (t.loa - o) * (t.loa - o) + (t.lob - n) * (t.lob - n), s = (t.hia - o) * (t.hia - o) + (t.hib - n) * (t.hib - n);
  return c < r && c < s ? "lo" : s < r && s <= c ? "hi" : null;
}
function ft(t, o, n, r) {
  const c = K(n, U), s = K(r, U);
  return o === "lo" ? { ...t, loa: c, lob: s } : { ...t, hia: c, hib: s };
}
function kt(t, o) {
  return o === "lo" ? { ...t, loa: 0, lob: 0 } : o === "hi" ? { ...t, hia: 0, hib: 0 } : { ...T };
}
function Mt(t, o, n, r) {
  const c = I((o === "lo" ? t.loa : t.hia) + n, -P, P), s = I((o === "lo" ? t.lob : t.hib) + r, -P, P);
  return ft(t, o, c, s);
}
function $t(t, o) {
  return o === 0 ? t : dt(t, t.saturation - _t * Math.sign(o));
}
function dt(t, o) {
  return { ...t, saturation: I(K(o, it), H, F) };
}
function zt(t, o) {
  return o.shiftKey ? $t(t, o.deltaY || o.deltaX) : null;
}
const Nt = 53.390011;
function Bt(t, o, n) {
  const r = Nt, c = r * 0.05 * P;
  return [r, n * (c * (t / (L - 1) - 0.5)), n * (c * (o / (L - 1) - 0.5))];
}
function Ut(t, o, n) {
  const r = Ot(Bt(t, o, n));
  return [N(r[0]), N(r[1]), N(r[2])];
}
const bt = "colour-correction", W = `${bt}.lab`, C = ["hia", "hib", "loa", "lob", "saturation"], X = (t) => `${W}.${t}`;
function ht(t) {
  const o = {};
  for (const n of C) o[X(n)] = t[n];
  return o;
}
function ot(t) {
  const o = { ...T };
  for (const n of C) {
    const r = t[X(n)];
    typeof r == "number" && Number.isFinite(r) && (o[n] = r);
  }
  return o;
}
function M(t) {
  const o = t.toPrecision(10);
  return o.includes("e") ? t.toFixed(12) : o;
}
function nt(t) {
  return `mat3(${[0, 3, 6, 1, 4, 7, 2, 5, 8].map((n) => M(t[n])).join(", ")})`;
}
const O = M(k), D = M(_), et = `vec3(${x.map(M).join(", ")})`, Kt = `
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
  return t > ${O} ? pow(t, 1.0 / 3.0) : (${D} * t + 16.0) / 116.0;
}
vec3 ccLab(vec3 rgb) {
  const mat3 toXyz = ${nt(lt)};
  vec3 r = (toXyz * rgb) / ${et};
  vec3 f = vec3(ccF(r.x), ccF(r.y), ccF(r.z));
  return vec3(116.0 * f.y - 16.0, 500.0 * (f.x - f.y), 200.0 * (f.y - f.z));
}
vec3 ccRgb(vec3 lab) {
  const mat3 toRgb = ${nt(ut)};
  float fy = (lab.x + 16.0) / 116.0;
  float fx = lab.y / 500.0 + fy;
  float fz = fy - lab.z / 200.0;
  float fx3 = fx * fx * fx;
  float fz3 = fz * fz * fz;
  float xr = fx3 > ${O} ? fx3 : (116.0 * fx - 16.0) / ${D};
  float yr = lab.x > ${D} * ${O} ? fy * fy * fy : lab.x / ${D};
  float zr = fz3 > ${O} ? fz3 : (116.0 * fz - 16.0) / ${D};
  return toRgb * (vec3(xr, yr, zr) * ${et});
}
`, Ht = `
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
`, Ft = {
  hia: "highlight a",
  hib: "highlight b",
  loa: "shadow a",
  lob: "shadow b",
  saturation: "saturation"
}, Wt = C.map((t) => ({
  key: t,
  glslType: "float",
  default: T[t],
  range: t === "saturation" ? { min: H, max: F, step: it } : { min: -P, max: P, step: U },
  label: Ft[t]
}));
function Xt() {
  return {
    id: W,
    name: "Colour Correction",
    phase: "display-adjust",
    space: { encoding: "perceptual" },
    glsl: Ht,
    helpers: Kt,
    uniforms: Wt,
    // A mask's copy runs at the defaults until its board moves, so the gate
    // keeps an untouched mask bit-exact too.
    mask: { maskable: !0 },
    dormantWhen: Object.fromEntries(C.map((t) => [t, T[t]]))
  };
}
const p = 5, rt = 3, ct = 5, Yt = "rgb(153,153,153)", Gt = "rgb(26,26,26)", jt = "rgb(230,230,230)", Vt = (t) => `rgb(${Math.round(t[0] * 255)},${Math.round(t[1] * 255)},${Math.round(t[2] * 255)})`;
function at(t, o, n, r, c) {
  t.beginPath(), t.arc(o, n, r, 0, Math.PI * 2), t.fillStyle = c, t.fill();
}
function Zt(t, o, n, r) {
  t.clearRect(0, 0, o, o);
  const c = o - 2 * p, s = (a) => Math.round(c * a / L);
  for (let a = 0; a < L; a++) {
    const m = p + c - s(a), S = p + c - s(a + 1);
    for (let d = 0; d < L; d++) {
      const u = p + s(d), b = p + s(d + 1);
      t.fillStyle = Vt(Ut(d, a, n.saturation)), t.fillRect(u, S + 1, b - u - 1, m - S - 1);
    }
  }
  const f = (a) => p + Q(a, c), h = (a) => p + c - Q(a, c);
  t.lineWidth = 2, t.strokeStyle = Yt, t.beginPath(), t.moveTo(f(n.loa), h(n.lob)), t.lineTo(f(n.hia), h(n.hib)), t.stroke(), at(t, f(n.loa), h(n.lob), r === "lo" ? ct : rt, Gt), at(t, f(n.hia), h(n.hib), r === "hi" ? ct : rt, jt);
}
function qt(t, o, n) {
  const r = n - 2 * p;
  return { a: tt(t - p, r), b: tt(r - (o - p), r) };
}
const Jt = "Colour Correction", Qt = 300, to = 3, oo = 10, no = 0.1, eo = {
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0]
}, ro = {
  PageUp: "hi",
  PageDown: "lo"
}, co = "Drag the light dot to tint highlights and the dark dot to tint shadows. Shift+wheel sets saturation. Arrow keys nudge the picked dot (Shift coarse, Ctrl fine); Page Up picks the light dot, Page Down the dark one. Double-click resets the picked dot, or everything when none is picked.";
function st() {
  const { createElement: t, useEffect: o, useRef: n, useState: r } = R().react, { Slider: c } = R().components, { Select: s, Stack: f, tokens: h } = R().ui, a = R().develop.useParamScope(), m = a.getParams(), S = ot(m), d = () => ot(a.getParams()), [u, b] = r(null), [y, gt] = r(240), [mt, Y] = r(!1), [St, G] = r(!1), j = n(null), $ = n(null), A = n(null), E = n(null), v = (e) => a.setParams(ht(e)), w = () => a.commit(Jt), V = () => {
    E.current !== null && window.clearTimeout(E.current), E.current = window.setTimeout(() => {
      E.current = null, w();
    }, Qt);
  };
  o(
    () => () => {
      E.current !== null && (window.clearTimeout(E.current), w());
    },
    []
  ), o(() => {
    const e = j.current;
    if (!e) return;
    const i = new ResizeObserver((l) => {
      const g = l[0].contentRect.width;
      g > 0 && gt(Math.round(g));
    });
    return i.observe(e), () => i.disconnect();
  }, []), o(() => {
    const e = $.current;
    if (!e) return;
    const i = (l) => {
      const g = zt(d(), l);
      g && (l.preventDefault(), v(g), V());
    };
    return e.addEventListener("wheel", i, { passive: !1 }), () => e.removeEventListener("wheel", i);
  }, [a.maskId]), o(() => {
    const e = $.current;
    if (!e) return;
    const i = window.devicePixelRatio || 1;
    e.width = y * i, e.height = y * i;
    const l = e.getContext("2d");
    l && (l.setTransform(i, 0, 0, i, 0, 0), Zt(l, y, S, u));
  }, [m, u, y]);
  const pt = (e) => {
    const i = e.currentTarget.getBoundingClientRect(), l = i.width > 0 ? y / i.width : 1;
    return qt((e.clientX - i.left) * l, (e.clientY - i.top) * l, y);
  }, Pt = (e) => {
    const { a: i, b: l } = pt(e), g = A.current;
    if (g) {
      if (!u || !g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < to) return;
      g.moved = !0, v(ft(d(), u, i, l));
      return;
    }
    b(xt(S, i, l));
  }, z = (e) => G(e.ctrlKey || e.metaKey), yt = (e) => {
    e.button === 0 && (z(e), e.currentTarget.setPointerCapture(e.pointerId), A.current = { x: e.clientX, y: e.clientY, moved: !1 }, e.currentTarget.focus({ preventScroll: !0 }), Y(!0));
  }, Et = () => {
    A.current || u || b("hi");
  }, Z = () => {
    const e = A.current;
    A.current = null, Y(!1), e != null && e.moved && w();
  }, vt = () => {
    v(kt(d(), u)), w();
  }, wt = (e) => {
    z(e);
    const i = ro[e.key];
    if (i) {
      e.preventDefault(), b(i);
      return;
    }
    const l = eo[e.key];
    if (!l || !u) return;
    e.preventDefault();
    const g = Lt * (e.shiftKey ? oo : e.ctrlKey ? no : 1);
    v(Mt(d(), u, l[0] * g, l[1] * g)), V();
  }, Rt = t(
    "div",
    { ref: j, style: { width: "100%" } },
    t("canvas", {
      ref: $,
      tabIndex: 0,
      // Core's bare-key shortcuts (←/→ change the photo) defer to the board
      // while it owns the arrows, and only then: with no dot picked they reach
      // the app as usual.
      "data-keyboard-capture": u && !St ? "" : void 0,
      title: co,
      "aria-label": "Colour board: light dot tints highlights, dark dot tints shadows",
      style: {
        width: y,
        height: y,
        display: "block",
        borderRadius: 4,
        background: h.surface0,
        touchAction: "none",
        cursor: mt && u ? "grabbing" : u ? "grab" : "default"
      },
      onPointerDown: yt,
      onPointerMove: Pt,
      onPointerUp: Z,
      onPointerCancel: Z,
      onDoubleClick: vt,
      onKeyDown: wt,
      onKeyUp: z,
      onFocus: Et,
      onBlur: () => G(!1)
    })
  ), Tt = t(c, {
    label: "Saturation",
    value: S.saturation,
    min: H,
    max: F,
    step: 0.01,
    defaultValue: T.saturation,
    onChange: (e) => v(dt(d(), e)),
    onCommit: w
  }), At = t(s, {
    value: "",
    ariaLabel: "Presets",
    options: [{ value: "", label: "Presets…" }, ...J.map((e) => ({ value: e.id, label: e.label }))],
    onChange: (e) => {
      const i = J.find((l) => l.id === e);
      i && (v({ ...i.params }), w());
    }
  });
  return t(f, { gap: 6, style: a.maskId === null ? { padding: 12 } : void 0 }, Rt, Tt, At);
}
const ao = `${bt}.panel`;
function so() {
  const t = R().stores.useDevelopStore.getState();
  t.setDynParams(ht(T)), t.commitEdit("Colour Correction reset");
}
function io(t) {
  Dt(t), t.registerProcessingStage(Xt()), t.registerPanel({
    id: ao,
    title: "Colour Correction",
    component: st,
    defaultDock: { module: "develop", direction: "right", order: 7, width: 268 },
    modules: ["develop"],
    onReset: so,
    // The same panel edits a mask's correction in the Masking panel's Adjust tab.
    mask: { component: st, owns: C.map(X) }
  });
}
function lo() {
  R().unregisterProcessingStage(W);
}
export {
  io as activate,
  lo as deactivate
};
//# sourceMappingURL=index.js.map
