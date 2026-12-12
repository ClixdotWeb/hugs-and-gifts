/**
 * Each phone's body size and camera layout, for its case: the size of the printable back and the
 * 3D model. Sizes are the phone's height × width in mm (published dimensions, rounded); camera
 * positions are fractions of the phone's width, measured from the top-left of the back, so one
 * layout fits every size of the same family.
 */
export interface Lens {
  x: number;
  y: number;
  r: number;
}
export interface CameraLayout {
  /** the raised camera island, if any */
  island?: { shape: "rect" | "circle" | "pill"; x: number; y: number; w: number; h: number; full?: boolean };
  lenses: Lens[];
  flash?: { x: number; y: number };
}
export interface PhoneSpec {
  /** body size in inches */
  w: number;
  h: number;
  /** corner radius as a fraction of the width */
  r: number;
  cam: CameraLayout;
  /** a flip phone, shown folded with its cover screen */
  flip?: boolean;
}

const MM = 1 / 25.4;
const L = (x: number, y: number, r = 0.085): Lens => ({ x, y, r });

/* camera layouts, by family */
const IPHONE_PRO: CameraLayout = {
  island: { shape: "rect", x: 0.05, y: 0.04, w: 0.47, h: 0.47 },
  lenses: [L(0.175, 0.16), L(0.175, 0.39), L(0.39, 0.275)],
  flash: { x: 0.41, y: 0.1 },
};
const IPHONE_17_PRO: CameraLayout = {
  island: { shape: "rect", x: 0.03, y: 0.03, w: 0.94, h: 0.43, full: true },
  lenses: [L(0.16, 0.135), L(0.16, 0.345), L(0.36, 0.24)],
  flash: { x: 0.8, y: 0.17 },
};
const IPHONE_AIR: CameraLayout = {
  island: { shape: "rect", x: 0.03, y: 0.04, w: 0.94, h: 0.25, full: true },
  lenses: [L(0.17, 0.165)],
  flash: { x: 0.33, y: 0.165 },
};
const IPHONE_DIAGONAL: CameraLayout = {
  island: { shape: "rect", x: 0.05, y: 0.04, w: 0.41, h: 0.41 },
  lenses: [L(0.16, 0.15, 0.08), L(0.34, 0.33, 0.08)],
  flash: { x: 0.36, y: 0.12 },
};
const IPHONE_VERTICAL_PAIR: CameraLayout = {
  island: { shape: "rect", x: 0.05, y: 0.04, w: 0.41, h: 0.41 },
  lenses: [L(0.16, 0.15, 0.08), L(0.16, 0.33, 0.08)],
  flash: { x: 0.36, y: 0.13 },
};
const IPHONE_PILL: CameraLayout = {
  island: { shape: "pill", x: 0.06, y: 0.04, w: 0.23, h: 0.47 },
  lenses: [L(0.175, 0.155, 0.08), L(0.175, 0.385, 0.08)],
  flash: { x: 0.37, y: 0.15 },
};
const IPHONE_SINGLE: CameraLayout = { lenses: [L(0.15, 0.12, 0.085)], flash: { x: 0.29, y: 0.12 } };
const SAMSUNG_S: CameraLayout = { lenses: [L(0.15, 0.12, 0.075), L(0.15, 0.31, 0.075), L(0.15, 0.5, 0.075)], flash: { x: 0.31, y: 0.12 } };
const SAMSUNG_ULTRA: CameraLayout = {
  lenses: [L(0.15, 0.12, 0.08), L(0.15, 0.32, 0.08), L(0.15, 0.52, 0.08), L(0.33, 0.32, 0.065)],
  flash: { x: 0.33, y: 0.13 },
};
const SAMSUNG_PILL: CameraLayout = {
  island: { shape: "pill", x: 0.07, y: 0.04, w: 0.2, h: 0.58 },
  lenses: [L(0.17, 0.14, 0.07), L(0.17, 0.33, 0.07), L(0.17, 0.52, 0.07)],
  flash: { x: 0.34, y: 0.14 },
};
const FLIP: CameraLayout = {
  island: { shape: "rect", x: 0.05, y: 0.05, w: 0.9, h: 0.66 },
  lenses: [L(0.14, 0.14, 0.07), L(0.32, 0.14, 0.07)],
  flash: { x: 0.47, y: 0.14 },
};
const PIXEL_VISOR: CameraLayout = {
  island: { shape: "rect", x: 0.02, y: 0.16, w: 0.96, h: 0.2, full: true },
  lenses: [L(0.17, 0.26, 0.065), L(0.35, 0.26, 0.065), L(0.53, 0.26, 0.065)],
  flash: { x: 0.72, y: 0.26 },
};
const PIXEL_9: CameraLayout = {
  island: { shape: "pill", x: 0.12, y: 0.12, w: 0.76, h: 0.22 },
  lenses: [L(0.3, 0.23, 0.065), L(0.48, 0.23, 0.065), L(0.66, 0.23, 0.065)],
  flash: { x: 0.79, y: 0.23 },
};
const PIXEL_FLAT: CameraLayout = { lenses: [L(0.15, 0.12, 0.07), L(0.32, 0.12, 0.07)], flash: { x: 0.46, y: 0.12 } };
const CIRCLE_CENTRE: CameraLayout = {
  island: { shape: "circle", x: 0.22, y: 0.06, w: 0.56, h: 0.56 },
  lenses: [L(0.4, 0.2, 0.075), L(0.6, 0.2, 0.075), L(0.4, 0.42, 0.075), L(0.6, 0.42, 0.075)],
};
const CIRCLE_LEFT: CameraLayout = {
  island: { shape: "circle", x: 0.06, y: 0.05, w: 0.5, h: 0.5 },
  lenses: [L(0.22, 0.2, 0.075), L(0.4, 0.2, 0.075), L(0.31, 0.38, 0.075)],
  flash: { x: 0.62, y: 0.12 },
};
const SQUARE_LEFT: CameraLayout = {
  island: { shape: "rect", x: 0.05, y: 0.04, w: 0.43, h: 0.43 },
  lenses: [L(0.16, 0.15, 0.072), L(0.34, 0.15, 0.072), L(0.16, 0.33, 0.072)],
  flash: { x: 0.34, y: 0.33 },
};
const PILL_LEFT: CameraLayout = {
  island: { shape: "pill", x: 0.06, y: 0.04, w: 0.22, h: 0.5 },
  lenses: [L(0.17, 0.15, 0.075), L(0.17, 0.36, 0.075)],
  flash: { x: 0.36, y: 0.15 },
};
const PILL_CENTRE: CameraLayout = {
  island: { shape: "pill", x: 0.28, y: 0.08, w: 0.44, h: 0.16 },
  lenses: [L(0.4, 0.16, 0.06), L(0.6, 0.16, 0.06)],
};
const NOTHING_3: CameraLayout = { lenses: [L(0.2, 0.14, 0.07), L(0.36, 0.22, 0.07), L(0.2, 0.32, 0.07)], flash: { x: 0.5, y: 0.12 } };

/** [id pattern, height mm, width mm, corner radius, layout] — the first match wins */
const TABLE: [RegExp, number, number, number, CameraLayout][] = [
  // Apple
  [/^iphone-17-pro-max$/, 163, 78, 0.17, IPHONE_17_PRO],
  [/^iphone-17-pro$/, 150, 71.9, 0.17, IPHONE_17_PRO],
  [/^iphone-17-air$/, 156.2, 74.7, 0.17, IPHONE_AIR],
  [/^iphone-17$/, 149.6, 71.5, 0.17, IPHONE_PILL],
  [/^iphone-16-pro-max$/, 163, 77.6, 0.17, IPHONE_PRO],
  [/^iphone-16-pro$/, 149.6, 71.5, 0.17, IPHONE_PRO],
  [/^iphone-16-plus$/, 160.9, 77.8, 0.17, IPHONE_PILL],
  [/^iphone-16$/, 147.6, 71.6, 0.17, IPHONE_PILL],
  [/^iphone-16e$/, 146.7, 71.5, 0.17, IPHONE_SINGLE],
  [/^iphone-15-pro-max$/, 159.9, 76.7, 0.17, IPHONE_PRO],
  [/^iphone-15-pro$/, 146.6, 70.6, 0.17, IPHONE_PRO],
  [/^iphone-15-plus$/, 160.9, 77.8, 0.17, IPHONE_DIAGONAL],
  [/^iphone-15$/, 147.6, 71.6, 0.17, IPHONE_DIAGONAL],
  [/^iphone-14-pro-max$/, 160.7, 77.6, 0.17, IPHONE_PRO],
  [/^iphone-14-pro$/, 147.5, 71.5, 0.17, IPHONE_PRO],
  [/^iphone-14-plus$/, 160.8, 78.1, 0.16, IPHONE_DIAGONAL],
  [/^iphone-14$/, 146.7, 71.5, 0.16, IPHONE_DIAGONAL],
  [/^iphone-13-pro-max$/, 160.8, 78.1, 0.16, IPHONE_PRO],
  [/^iphone-13-pro$/, 146.7, 71.5, 0.16, IPHONE_PRO],
  [/^iphone-13-mini$/, 131.5, 64.2, 0.16, IPHONE_DIAGONAL],
  [/^iphone-13$/, 146.7, 71.5, 0.16, IPHONE_DIAGONAL],
  [/^iphone-12$/, 146.7, 71.5, 0.15, IPHONE_VERTICAL_PAIR],
  [/^iphone-11$/, 150.9, 75.7, 0.17, IPHONE_VERTICAL_PAIR],
  // Samsung
  [/^galaxy-s25-ultra$/, 162.8, 77.6, 0.08, SAMSUNG_ULTRA],
  [/^galaxy-s24-ultra$/, 162.3, 79, 0.05, SAMSUNG_ULTRA],
  [/^galaxy-s25-plus$/, 158.4, 75.8, 0.14, SAMSUNG_S],
  [/^galaxy-s25$/, 146.9, 70.5, 0.14, SAMSUNG_S],
  [/^galaxy-s24-fe$/, 162, 77.3, 0.13, SAMSUNG_S],
  [/^galaxy-s24$/, 147, 70.6, 0.14, SAMSUNG_S],
  [/^galaxy-a(56|36)$/, 162.5, 77.8, 0.13, SAMSUNG_PILL],
  [/^galaxy-(a16|m35|f55)$/, 164, 77.8, 0.12, SAMSUNG_S],
  [/^galaxy-z-flip-6$/, 85.1, 71.9, 0.14, FLIP],
  // Google
  [/^pixel-9-pro-xl$/, 162.8, 76.6, 0.16, PIXEL_9],
  [/^pixel-9-pro$/, 152.8, 72, 0.16, PIXEL_9],
  [/^pixel-9a$/, 154.7, 73.3, 0.16, PIXEL_FLAT],
  [/^pixel-9$/, 152.8, 72, 0.16, PIXEL_9],
  [/^pixel-8-pro$/, 162.6, 76.5, 0.15, PIXEL_VISOR],
  [/^pixel-(8|8a|7a)$/, 151.5, 71.5, 0.15, PIXEL_VISOR],
  // OnePlus
  [/^oneplus-(13|12|12r|11r)$/, 163, 75.8, 0.13, CIRCLE_LEFT],
  [/^oneplus-13r$/, 161.7, 75.8, 0.13, SQUARE_LEFT],
  [/^oneplus-nord/, 162.6, 75.1, 0.13, PILL_LEFT],
  // Xiaomi, Redmi, Poco
  [/^xiaomi-14-ultra$/, 161.4, 75.3, 0.12, CIRCLE_CENTRE],
  [/^xiaomi-14-civi$/, 157.2, 72.8, 0.13, PILL_LEFT],
  [/^xiaomi-(15|14)$/, 152.3, 71.5, 0.13, SQUARE_LEFT],
  [/^redmi-14c$/, 171.9, 77.8, 0.12, CIRCLE_LEFT],
  [/^redmi-note-14$/, 162.4, 75.7, 0.12, PILL_LEFT],
  [/^redmi-/, 162.5, 74.4, 0.12, SQUARE_LEFT],
  [/^poco-(m7-pro|m6)$/, 162, 75.7, 0.12, PILL_LEFT],
  [/^poco-/, 160.3, 75.2, 0.12, SQUARE_LEFT],
  // Vivo, iQOO, Oppo, Realme
  [/^vivo-x200/, 162.4, 75.6, 0.13, CIRCLE_CENTRE],
  [/^vivo-(v50|v40)$/, 163.3, 75, 0.13, PILL_LEFT],
  [/^vivo-/, 165, 76, 0.12, CIRCLE_LEFT],
  [/^iqoo-(13|neo-10r)$/, 163.4, 76.7, 0.12, SQUARE_LEFT],
  [/^iqoo-/, 163.5, 75.9, 0.12, PILL_LEFT],
  [/^oppo-find-x8$/, 157.4, 73.9, 0.13, CIRCLE_CENTRE],
  [/^oppo-reno-12$/, 161.9, 74.1, 0.13, PILL_LEFT],
  [/^oppo-reno-13/, 162.8, 76.2, 0.13, SQUARE_LEFT],
  [/^oppo-/, 165.7, 76, 0.12, CIRCLE_LEFT],
  [/^realme-gt-7-pro$/, 162.5, 76.9, 0.12, SQUARE_LEFT],
  [/^realme-/, 163, 75.6, 0.12, CIRCLE_CENTRE],
  // Nothing, Motorola
  [/^nothing-phone-3$/, 160.6, 75.6, 0.14, NOTHING_3],
  [/^nothing-phone-(3a|2a)$/, 163.5, 76.5, 0.14, PILL_CENTRE],
  [/^nothing-cmf/, 164, 78, 0.13, PIXEL_FLAT],
  [/^moto-edge/, 161.2, 72.4, 0.13, SQUARE_LEFT],
  [/^moto-/, 161.9, 73.1, 0.12, PILL_LEFT],
];

/** the spec for a phone model id (a case size id); unknown ids get a typical 6.5-inch phone */
export function phoneSpec(id?: string): PhoneSpec {
  const row = id ? TABLE.find(([re]) => re.test(id)) : undefined;
  const [, hmm, wmm, r, cam] = row ?? [null, 161, 75, 0.13, SQUARE_LEFT];
  return { w: +(wmm * MM).toFixed(2), h: +(hmm * MM).toFixed(2), r, cam, flip: cam === FLIP };
}
