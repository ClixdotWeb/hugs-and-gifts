/**
 * Delivery estimate by PIN code — demo logic based on the first digits of the PIN.
 * Replace with your courier's serviceability API (Shiprocket, Delhivery …).
 */
const METRO_PREFIXES = ["11", "40", "56", "60", "70", "50", "41", "38"];

export function estimateDelivery(pincode: string, dispatchDays: number, express = false, from = new Date()) {
  if (!/^[1-9]\d{5}$/.test(pincode)) return { ok: false as const, error: "Enter a valid 6-digit PIN code." };
  const metro = METRO_PREFIXES.includes(pincode.slice(0, 2));
  const remote = ["79", "19", "74", "18"].includes(pincode.slice(0, 2));
  let transit = metro ? 2 : remote ? 6 : 4;
  if (express) transit = Math.max(1, transit - 2);
  const minDays = dispatchDays + transit;
  const maxDays = minDays + (metro ? 1 : 2);
  const add = (d: number) => {
    const x = new Date(from);
    let added = 0;
    while (added < d) {
      x.setDate(x.getDate() + 1);
      if (x.getDay() !== 0) added++; // no deliveries on Sunday
    }
    return x;
  };
  return {
    ok: true as const,
    earliest: add(minDays),
    latest: add(maxDays),
    codAvailable: !remote,
    zone: metro ? "Metro" : remote ? "Remote" : "Regional",
  };
}
