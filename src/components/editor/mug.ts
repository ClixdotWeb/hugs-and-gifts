/** mug body size from its print: a sublimation wrap covers about 80% of the way round */
export function mugDims(w: number, h: number) {
  const r = w / (0.8 * 2 * Math.PI); // 8 in wrap → 3.2 in across (11 oz); 8.6 in → 3.4 in (15 oz)
  const H = h + 0.6; // 3.2 in print → 3.8 in tall
  return { r, H, span: w / r };
}
