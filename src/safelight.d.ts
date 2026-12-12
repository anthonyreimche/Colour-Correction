// The slice of SafeLight's extension API this extension touches. Extensions are
// standalone bundles, so the host's types are declared here rather than
// imported; each declaration mirrors src/extensions/types.ts in the app.

import type { ComponentType, CSSProperties, ReactNode } from "react";

export type GlslType =
  | "float" | "int" | "bool"
  | "vec2" | "vec3" | "vec4"
  | "ivec2" | "ivec3" | "ivec4"
  | "mat3" | "mat4"
  | "sampler2D";

export interface UniformDeclaration {
  key: string;
  glslType: GlslType;
  default: number | number[] | boolean;
  range?: { min: number; max: number; step?: number };
  label?: string;
}

export type ProcessingPhase =
  | "geometry"
  | "decode"
  | "noise-reduction"
  | "scene-linear"
  | "tone-map"
  | "display-adjust"
  | "effects"
  | "output-encode";

/** The values a processing stage receives and hands back. */
export interface StageSpace {
  /** "linear": proportional to light. "perceptual": the sRGB curve extended both
   *  ways (sign kept, no ceiling), so display-style maths still sees what lies
   *  beyond [0, 1]. */
  encoding: "linear" | "perceptual";
  /** Default "rec709", the core's working primaries. */
  primaries?: "rec709" | "rec2020";
}

/** A GLSL fragment spliced into the develop shader. Display-space phases
 *  read and write `vec3 c`, the display-encoded colour; uniform keys and
 *  helper function names are namespaced by the host at identifier boundaries. */
export interface ProcessingStageContribution {
  id: string;
  name: string;
  phase: ProcessingPhase;
  priority?: number;
  glsl: string;
  helpers?: string;
  uniforms: UniformDeclaration[];
  presetScope?: "global" | "per-image";
  /** Opt into full-information values. Omitted, a display-domain stage is handed
   *  `c` clipped to [0, 1] on process version 2, the clip written ahead of its
   *  block and outside its own gate. Hosts before process versions ignore it. */
  space?: StageSpace;
  /** Runs the stage again inside each mask whose bag holds its keys, with that
   *  mask's values, blended by its coverage (Safelight 3.1.0, process version 2
   *  photos). */
  mask?: { maskable: true };
  /** Uniform key → value: while every listed uniform holds its value the stage
   *  is a no-op, and the host leaves it out of the program (Safelight 3.2.1;
   *  older builds ignore it). */
  dormantWhen?: Readonly<Record<string, number>>;
}

export interface PanelDockDefault {
  module: "library" | "develop";
  direction: "left" | "right";
  order?: number;
  width?: number;
  height?: number;
}

export interface PanelContribution {
  id: string;
  title: string;
  component: ComponentType;
  order?: number;
  defaultDock?: PanelDockDefault;
  /** The modules the panel may be docked in; omitted, every module (Safelight 3.2.8). */
  modules?: readonly string[];
  onReset?: () => void;
  /** Offers the panel in a mask's Adjust tab: each mask that adds it renders
   *  `component`, which edits that mask's values through useParamScope. `owns`
   *  lists every qualified key it writes, seeded on add and cleared on remove. */
  mask?: { component: ComponentType; order?: number; owns: readonly string[] };
}

/** The params a panel edits: the photo's bag, or one mask's (maskId set).
 *  Reads see the store as it is now, not as the render was handed it. */
export interface ParamScope {
  maskId: string | null;
  getParam(key: string): unknown;
  /** The stored values by qualified key, without defaults. */
  getParams(): Readonly<Record<string, unknown>>;
  setParams(patch: Record<string, unknown>): void;
  commit(label: string, options?: { detail?: string }): void;
}

export interface SliderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  /** Double-clicking the track resets to this. */
  defaultValue?: number;
  onChange: (value: number) => void;
  onCommit?: () => void;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  options?: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  title?: string;
}

export type Rgb = readonly [number, number, number];

/** A point on the plane. Needs Safelight 3.2.10. */
export interface ColourPlanePoint {
    /** Its name for screen readers, such as "Shadows". */
    label: string;
    /** From -extent at the left to +extent at the right. */
    x: number;
    /** From -extent at the bottom to +extent at the top. */
    y: number;
    /** "light" or "dark" for a point whose brightness means something, such
     *  as a highlight and a shadow tint; the theme's marker face otherwise. */
    tone?: "light" | "dark";
}

export interface ColourPlaneProps {
    /** The board's accessible name, such as "Colour board". */
    label: string;
    /** Later points draw over earlier ones and win a tie when picked. */
    points: readonly ColourPlanePoint[];
    /** Both axes run from -extent to +extent. */
    extent: number;
    /** The colour of the cell at `u` from 0 at the left to 1 at the right and
     *  `v` from 0 at the bottom to 1 at the top, ends included: display sRGB
     *  0 to 1. */
    colour(u: number, v: number): Rgb;
    /** Cells along each side. Default 8. */
    cells?: number;
    /** A line joins the points in order. */
    joined?: boolean;
    /** How near, in plane units, the pointer picks a point. Default extent / 8. */
    pickRadius?: number;
    /** One arrow key's move, in plane units; Shift moves 10 times as far and
     *  Ctrl a tenth. Default extent / 80. */
    keyStep?: number;
    /** Live while a drag lasts, and once for each key. Points come clamped to
     *  the plane; snap them to a step of your own if you keep one. */
    onChange(index: number, point: {
        x: number;
        y: number;
    }): void;
    /** A drag ended, or a run of keys: commit one undo step. */
    onCommit?(): void;
    /** A double-click: `index` is the picked point, or null with none picked. */
    onReset?(index: number | null): void;
    /** Tooltip for the board, such as what its points set. */
    title?: string;
}

export interface DevelopState {
  /** Extension params by qualified key ("<stageId>.<uniform>"). Each value is
   *  whatever the owning extension wrote, so the host can only type it as
   *  unknown; readParams narrows this extension's own keys. */
  paramBag: Record<string, unknown>;
  setDynParams(patch: Record<string, unknown>): void;
  commitEdit(label: string, options?: { detail?: string }): Promise<void>;
}

export interface DevelopStore {
  <T>(selector: (state: DevelopState) => T): T;
  getState(): DevelopState;
}

export interface SafelightAPI {
  version: 1;
  extensionId: string;
  /** The app's React instance — extensions must use it, not a copy of their own. */
  react: typeof import("react");
  registerProcessingStage(c: ProcessingStageContribution): void;
  unregisterProcessingStage(id: string): void;
  registerPanel(c: PanelContribution): void;
  /** This extension's translations: locales/<code>.json, keyed by the English
   *  text, read before activate. A key no file has shows as English, its
   *  placeholders filled. Registered text (titles, settings) is translated by
   *  Safelight under the same English keys. Needs Safelight 3.2.11. */
  i18n: {
    t(key: string, values?: Readonly<Record<string, string | number>>): string;
    useT(): (key: string, values?: Readonly<Record<string, string | number>>) => string;
    language(): string;
    useLanguage(): string;
    onChange(listener: (language: string) => void): () => void;
  };
  components: {
    Slider: ComponentType<SliderProps>;
    ColourPlane: ComponentType<ColourPlaneProps>;
  };
  stores: {
    useDevelopStore: DevelopStore;
  };
  develop: {
    /** The mask's scope inside a mask's Adjust tab, the photo's anywhere else. */
    useParamScope(): ParamScope;
  };
  /** Shared, theme-styled UI kit (core ≥ 2.4.3). */
  ui: {
    Select: ComponentType<SelectProps>;
    /** A flex column; gap defaults to 8. */
    Stack: ComponentType<{ children?: ReactNode; gap?: number; style?: CSSProperties }>;
    tokens: {
      surface0: string;
    };
  };
}

export interface ExtensionModule {
  activate(api: SafelightAPI): void;
  deactivate?(): void;
}
