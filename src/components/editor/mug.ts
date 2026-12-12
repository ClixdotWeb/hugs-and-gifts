/** mug body size from its print: a sublimation wrap covers about 80% of the way round */
export function mugDims(w: number, h: number) {
  const r = w / (0.8 * 2 * Math.PI); // 8 in wrap → 3.2 in across (11 oz); 8.6 in → 3.4 in (15 oz)
  const H = h + 0.6; // 3.2 in print → 3.8 in tall
  return { r, H, span: w / r };
}

/**
 * The rounded "belly" mug (the Classic White Photo Mug): widest just below the middle, a rim a
 * little narrower than the belly, a softly rounded base. About as tall as it is wide (11 oz:
 * 3.4 in across, 3.2 in tall). The photo sits on the belly, covering the middle 60% of its height.
 */
export function bellyDims(w: number, h: number) {
  const D = 3.4 * (h / 3.2);
  const r = D / 2;
  const H = D * 0.94;
  const band = H * 0.6;
  // keep the photo's proportions: its width round the belly matches its height on the side
  const span = Math.min((band * (w / h)) / r, Math.PI * 1.7);
  return { r, H, band, span };
}

/** radius of the belly mug at height fraction t (0 = base, 1 = rim), as a fraction of the widest */
export const BELLY_PROFILE: [number, number][] = [
  [0.6, 0],
  [0.8, 0.05],
  [0.93, 0.18],
  [0.99, 0.36],
  [1.0, 0.48],
  [0.985, 0.64],
  [0.955, 0.8],
  [0.915, 0.94],
  [0.9, 1.0],
];

export function mugShape(w: number, h: number, variant?: string) {
  if (variant === "belly") {
    const d = bellyDims(w, h);
    return { r: d.r, H: d.H, span: d.span };
  }
  return mugDims(w, h);
}
