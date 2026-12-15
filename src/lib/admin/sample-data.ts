/**
 * Sample data that fills the dashboard so every page can be tried before real orders come in:
 * orders in every stage over the last month, customers, proofs, a return, coupons, gift cards,
 * reviews, enquiries, templates, fonts, clipart, add-ons, festival dates and subscribers.
 * Customers' names, phones and emails are made up (example.com). Every record created is listed in
 * _meta/sample-data, so "Remove sample data" deletes exactly those and nothing else.
 * Nothing here reaches shoppers: sample coupons and the banner are switched off, and sample reviews
 * stay Pending (only published reviews show on the store).
 * Server only.
 */
import { brand } from "@/config/brand";
import { getProduct, products } from "@/data/products";
import type { CartItem } from "@/lib/cart";
import type { ShopOrder, Stage } from "@/lib/shop-types";
import { deleteRecord, getRecord, listRecords, putRecord } from "./store";

const META = "sample-data";

interface SampleMeta {
  state: "loaded" | "removed";
  at: string;
  records: [string, string][];
}

const PEOPLE = [
  { name: "Priya Sharma", city: "Bengaluru", state: "Karnataka", pin: "560034", line: "42, 5th Cross, Koramangala" },
  { name: "Arjun Mehta", city: "Mumbai", state: "Maharashtra", pin: "400050", line: "B-1203, Sea Breeze, Bandra West" },
  { name: "Ananya Iyer", city: "Chennai", state: "Tamil Nadu", pin: "600020", line: "7, 2nd Main Road, Adyar" },
  { name: "Rohan Gupta", city: "New Delhi", state: "Delhi", pin: "110017", line: "D-45, Malviya Nagar" },
  { name: "Sneha Reddy", city: "Hyderabad", state: "Telangana", pin: "500081", line: "Plot 18, Madhapur" },
  { name: "Kabir Singh", city: "Pune", state: "Maharashtra", pin: "411001", line: "11, Koregaon Park Lane 6" },
  { name: "Meera Nair", city: "Kochi", state: "Kerala", pin: "682016", line: "Rose Villa, MG Road" },
  { name: "Vikram Rao", city: "Jaipur", state: "Rajasthan", pin: "302001", line: "23, C-Scheme" },
  { name: "Fatima Khan", city: "Lucknow", state: "Uttar Pradesh", pin: "226001", line: "9, Hazratganj" },
];
const phoneOf = (i: number) => `98765${String(43210 + i * 7).padStart(5, "0")}`;
const emailOf = (name: string) => `${name.toLowerCase().replace(/\s+/g, ".")}@example.com`;

type Line = [slug: string, qty: number, text?: string, lowRes?: boolean];
interface SampleOrder {
  daysAgo: number;
  who: number;
  stage: Stage;
  lines: Line[];
  pay: "online" | "cod";
  express?: boolean;
  coupon?: "WELCOME10" | "FREESHIP";
  paid?: boolean;
  courier?: string;
  ret?: { reason: string; details: string };
  note?: string;
}

const ORDERS: SampleOrder[] = [
  { daysAgo: 0.15, who: 0, stage: "New", lines: [["gallery-wrap-canvas", 1]], pay: "online", coupon: "WELCOME10" },
  { daysAgo: 0.5, who: 1, stage: "Checking photos", lines: [["photo-cushion-with-filler", 1], ["classic-white-photo-mug", 2, "Happy Anniversary, Ma & Pa"]], pay: "cod", note: "Customer asked for gift wrapping." },
  { daysAgo: 1.1, who: 2, stage: "Checking photos", lines: [["moon-photo-lamp", 1, undefined, true]], pay: "online" },
  { daysAgo: 1.6, who: 3, stage: "Awaiting proof", lines: [["story-book-starring-you", 1, "Aarav's Big Adventure"]], pay: "online" },
  { daysAgo: 2.2, who: 4, stage: "Printing", lines: [["magic-colour-change-mug", 1], ["photo-coasters-set", 1]], pay: "online" },
  { daysAgo: 2.9, who: 5, stage: "Printing", lines: [["photo-jigsaw-puzzle", 1]], pay: "cod", express: true },
  { daysAgo: 3.4, who: 6, stage: "Quality check", lines: [["photo-fridge-magnets", 2]], pay: "online", coupon: "FREESHIP" },
  { daysAgo: 4.1, who: 7, stage: "Packed", lines: [["logo-polo-t-shirt", 10]], pay: "online", note: "Office order: deliver to reception." },
  { daysAgo: 5, who: 8, stage: "Packed", lines: [["photo-mouse-pad", 1], ["personalised-name-pencils", 2, "Zoya"]], pay: "cod" },
  { daysAgo: 7, who: 0, stage: "Shipped", lines: [["classic-white-photo-mug", 1, "World's best Nani"]], pay: "online", courier: "Delhivery" },
  { daysAgo: 9, who: 1, stage: "Shipped", lines: [["photo-luggage-tags", 1]], pay: "cod", courier: "Blue Dart" },
  { daysAgo: 12, who: 2, stage: "Delivered", lines: [["gallery-wrap-canvas", 1]], pay: "online", courier: "Delhivery" },
  { daysAgo: 16, who: 4, stage: "Delivered", lines: [["photo-cushion-with-filler", 2]], pay: "online", courier: "Delhivery", ret: { reason: "Damaged in transit", details: "One cushion cover arrived with a small tear on the zip side." } },
  { daysAgo: 20, who: 6, stage: "Delivered", lines: [["moon-photo-lamp", 1]], pay: "online", courier: "Blue Dart" },
  { daysAgo: 24, who: 5, stage: "Delivered", lines: [["magic-colour-change-mug", 1]], pay: "cod", paid: true, courier: "Delhivery" },
  { daysAgo: 27, who: 3, stage: "Cancelled", lines: [["photo-mouse-pad", 1]], pay: "online" },
];

const ORDER_STEPS: Stage[] = ["New", "Checking photos", "Awaiting proof", "Printing", "Quality check", "Packed", "Shipped", "Delivered"];

function buildOrder(o: SampleOrder, n: number, now: number): ShopOrder | undefined {
  const at = (days: number) => new Date(now - days * 864e5).toISOString();
  const person = PEOPLE[o.who];
  const items: CartItem[] = [];
  for (const [slug, qty, text, lowRes] of o.lines) {
    const p = getProduct(slug) ?? products.find((x) => x.slug.includes(slug.split("-")[1] ?? slug));
    if (!p) continue;
    const size = p.sizes[0];
    const named = p.personalisation.photoSlots.length === 0;
    const img = p.images[0];
    items.push({
      id: `ci_s${n}_${items.length}`,
      productSlug: p.slug,
      productName: p.name,
      image: img,
      sizeId: size.id,
      sizeLabel: size.label,
      unit: p.unit,
      unitPrice: size.price,
      unitMrp: size.mrp,
      quantity: Math.min(qty, p.maxQuantity),
      maxQuantity: p.maxQuantity,
      personalText: text,
      lowResWarning: lowRes,
      // the product photo stands in for the customer's own photo
      uploads: named || !img ? undefined : { photos: [{ url: img, publicId: "", width: lowRes ? 640 : 2400, height: lowRes ? 480 : 1800, name: `photo-${n + 1}.jpg` }] },
    });
  }
  if (!items.length) return undefined;
  const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const couponDiscount = o.coupon === "WELCOME10" ? Math.min(Math.round(subtotal * 0.1), 200) : 0;
  const free = subtotal >= brand.freeShippingThreshold || o.coupon === "FREESHIP";
  const shipping = (free ? 0 : brand.shippingFee) + (o.express ? brand.expressFee : 0);
  const codFee = o.pay === "cod" ? brand.codFee : 0;
  const total = subtotal - couponDiscount + shipping + codFee;
  const created = o.daysAgo;
  const stageIdx = ORDER_STEPS.indexOf(o.stage);
  const history: ShopOrder["history"] = [{ at: at(created), text: `Order placed (${o.pay === "cod" ? "cash on delivery" : "paid online"})` }];
  const reached = o.stage === "Cancelled" ? [] : ORDER_STEPS.slice(1, stageIdx + 1);
  reached.forEach((s, i) => history.push({ at: at(created - ((i + 1) * created) / (reached.length + 1)), text: s === "Printing" ? "Photos checked and approved" : `Moved to ${s}` }));
  if (o.stage === "Cancelled") history.push({ at: at(created - 0.2), text: "Cancelled by the customer" });
  const personalised = items.filter((i) => i.uploads || i.personalText);
  const checked = stageIdx >= ORDER_STEPS.indexOf("Awaiting proof");
  const shippedAt = o.courier ? at(Math.max(0, created - 2.5)) : undefined;
  const id = `KS${String(100101 + n * 37)}`;
  return {
    id,
    createdAt: at(created),
    phone: phoneOf(o.who),
    email: emailOf(person.name),
    items,
    address: { id: "guest", name: person.name, phone: phoneOf(o.who), line1: person.line, city: person.city, state: person.state, pincode: person.pin, label: "Home" },
    delivery: o.express ? "express" : "standard",
    payment: { method: o.pay, status: o.pay === "online" || o.paid || o.stage === "Delivered" ? "paid" : "pending", reference: o.pay === "online" ? `pay_sample${n}` : undefined },
    totals: { subtotal, couponDiscount, couponCode: o.coupon, credits: 0, shipping, codFee, total },
    estimatedDelivery: at(created - (o.express ? 3 : 6)),
    cancelled: o.stage === "Cancelled" || undefined,
    returnRequest: o.ret ? { itemIds: [items[0].id], reason: o.ret.reason, details: o.ret.details, resolution: "replacement", createdAt: at(created - 7), status: "Requested" } : undefined,
    stage: o.stage,
    itemChecks: Object.fromEntries(personalised.map((i) => [i.id, checked ? "approved" : "pending"])),
    shipment: o.courier ? { courier: o.courier, awb: `${o.courier === "Blue Dart" ? "BD" : "DL"}${String(7700012 + n * 913)}`, trackingUrl: o.courier === "Delhivery" ? `https://www.delhivery.com/track/package/DL${String(7700012 + n * 913)}` : undefined, shippedAt, deliveredAt: o.stage === "Delivered" ? at(Math.max(0, created - 6)) : undefined } : undefined,
    notes: o.note ? [{ at: at(created - 0.05), text: o.note }] : [],
    history: o.courier ? [...history, { at: shippedAt!, text: `Shipped with ${o.courier}` }] : history,
  };
}

/** the next date (YYYY-MM-DD) a fixed-date occasion falls on */
function nextDate(month: number, day: number, now: Date) {
  let d = new Date(now.getFullYear(), month, day);
  if (d.getTime() < now.getTime() - 864e5) d = new Date(now.getFullYear() + 1, month, day);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** writes every sample record and remembers what it wrote */
export async function loadSampleData() {
  const now = Date.now();
  const today = new Date();
  const written: [string, string][] = [];
  const put = async (collection: string, id: string, data: unknown, createdAt?: string) => {
    if (await getRecord(collection, id)) return; // never overwrite anything real
    await putRecord(collection, id, data, createdAt);
    written.push([collection, id]);
  };
  const ago = (d: number) => new Date(now - d * 864e5).toISOString();

  const orders = ORDERS.map((o, i) => buildOrder(o, i, now)).filter((o): o is ShopOrder => !!o);
  for (const o of orders) await put("orders", o.id, o, o.createdAt);
  const byIdx = (i: number) => orders[Math.min(i, orders.length - 1)];

  // a proof waiting for the customer, and one they approved
  const proofOrder = orders.find((o) => o.stage === "Awaiting proof");
  if (proofOrder)
    await put("proofs", "psample1", { orderId: proofOrder.id, itemName: proofOrder.items[0].productName, imageUrl: proofOrder.items[0].image, note: "Here's how your story book cover will look. Please approve it, or tell us what to change.", status: "Sent" }, ago(1.2));
  const printing = orders.find((o) => o.stage === "Printing");
  if (printing)
    await put("proofs", "psample2", { orderId: printing.id, itemName: printing.items[0].productName, imageUrl: printing.items[0].image, note: "Your mug design is ready to check.", status: "Approved", customerComment: "Love it, please go ahead!", respondedAt: ago(1.9) }, ago(2.1));

  const returned = orders.find((o) => o.returnRequest);
  if (returned) await put("returns", `R-${returned.id}`, { orderId: returned.id, kind: "Reprint", items: `${returned.items[0].productName} × 1`, reason: "Damaged in transit", details: returned.returnRequest!.details, resolution: "replacement", status: "Approved", notes: "Reprint approved. Send with the next Delhivery pickup." }, ago(9));
  await put("returns", "sample-ret-2", { orderId: byIdx(11).id, kind: "Refund", items: `${byIdx(11).items[0].productName} × 1`, reason: "Print quality issue", details: "Colours look darker than the preview.", resolution: "refund", status: "Requested" }, ago(2));

  // inactive, so customers can't use them until you switch them on
  await put("coupons", "DIWALI20", { code: "DIWALI20", label: "20% off for Diwali (up to ₹300)", kind: "percent", value: 20, maxDiscount: 300, minSubtotal: 999, active: false, showInOffers: true });
  await put("coupons", "RAKHI15", { code: "RAKHI15", label: "15% off Rakhi gifts", kind: "percent", value: 15, minSubtotal: 499, active: false, showInOffers: false });

  await put("gift_cards", "GIFT-SAMP-0001", { code: "GIFT-SAMP-0001", amount: 1000, balance: 1000, recipientName: "Riya", recipientEmail: "riya@example.com", senderName: "Priya Sharma", message: "Happy birthday! Make something lovely.", status: "Active" }, ago(6));
  await put("gift_cards", "GIFT-SAMP-0002", { code: "GIFT-SAMP-0002", amount: 2000, balance: 450, recipientName: "Acme Technologies team", senderName: "Acme HR", status: "Active" }, ago(18));
  await put("gift_cards", "GIFT-SAMP-0003", { code: "GIFT-SAMP-0003", amount: 500, balance: 0, recipientName: "Karan", status: "Redeemed" }, ago(30));

  await put("banners", "sample-banner", { text: "Diwali sale: 20% off frames & canvases with code DIWALI20", link: "/category/wall-photo-frames", linkLabel: "Shop now", tone: "rose", active: false }, ago(3));

  // pending, so they never show on the store; replace them with your customers' real words
  const reviewed = [byIdx(11), byIdx(13), byIdx(14)];
  const words = [
    { author: "Ananya I.", rating: 5, title: "Colours are spot on", body: "The canvas looks exactly like the preview. Packed really well too." },
    { author: "Meera N.", rating: 5, title: "Gave my mother happy tears", body: "The moon lamp glows so softly with our family photo on it." },
    { author: "Kabir S.", rating: 4, title: "Fun gift", body: "The colour-change effect is great. Delivery took a day longer than shown." },
  ];
  for (let i = 0; i < reviewed.length; i++)
    await put("reviews", `sample-review-${i + 1}`, { productSlug: reviewed[i].items[0].productSlug, ...words[i], status: "Pending", date: reviewed[i].createdAt.slice(0, 10) }, ago(5 - i));

  await put("bulk_quotes", "sample-bulk-1", { company: "Acme Technologies", contactName: "Neha Kapoor", phone: "9876512345", email: "neha.k@example.com", products: "250 logo mugs + 250 desk calendars, gift-wrapped with a thank-you card", quantity: 250, budgetPerUnit: 650, neededBy: nextDate(today.getMonth(), today.getDate() + 30, today), status: "Quoted", quoteAmount: 152500, notes: "Wants a sample mug before confirming." }, ago(4));
  await put("bulk_quotes", "sample-bulk-2", { company: "Sharma–Verma wedding", contactName: "Ritika Sharma", phone: "9876598765", products: "120 photo coasters as return gifts", quantity: 120, budgetPerUnit: 180, status: "New" }, ago(1));
  await put("bulk_quotes", "sample-bulk-3", { company: "Green Valley School", contactName: "Mr. Thomas", email: "office@example.com", products: "Annual day: 400 name pencil sets", quantity: 400, budgetPerUnit: 90, status: "Won", quoteAmount: 34000 }, ago(20));

  const pics = (slug: string) => getProduct(slug)?.images[0];
  await put("templates", "sample-tpl-1", { name: "Birthday collage — 6 photos", category: "wall-photo-frames", image: pics("gallery-wrap-canvas"), photoSlots: 6, tags: "birthday, colourful", description: "Six photos around a big “Happy Birthday”.", featured: true, active: true });
  await put("templates", "sample-tpl-2", { name: "Anniversary mug — names & date", category: "home-decoratives", image: pics("classic-white-photo-mug"), photoSlots: 1, tags: "anniversary, couple", description: "One photo with both names and the wedding date underneath.", featured: false, active: true });
  await put("templates", "sample-tpl-3", { name: "Baby's first year", category: "wall-decoratives", image: pics("gallery-wrap-canvas"), photoSlots: 12, tags: "baby, milestones", description: "Twelve months, twelve photos.", featured: true, active: false });

  const fonts = [
    ["Elegant script", "Great Vibes", "Script", "Happy Anniversary"],
    ["Friendly handwriting", "Pacifico", "Handwritten", "With love, Ammu"],
    ["Classic serif", "Playfair Display", "Serif", "The Sharma Family"],
    ["Clean modern", "Poppins", "Sans", "Team Acme 2027"],
    ["Playful kids", "Baloo 2", "Kids", "Aarav's Lunch Box"],
  ];
  for (const [i, [name, family, style, sampleText]] of fonts.entries()) await put("fonts", `sample-font-${i + 1}`, { name, family, style, source: "Google Fonts", sampleText, active: true }, ago(10 - i));
  const clip = [
    ["Red heart", "heart", "Love"],
    ["Blue balloon", "balloon", "Birthday"],
    ["Gold star", "star", "Kids"],
    ["Diwali diya", "diya", "Festive"],
    ["Little crown", "crown", "Birthday"],
  ];
  for (const [i, [name, file, group]] of clip.entries()) await put("clipart", `sample-clip-${i + 1}`, { name, group, image: `/clipart/${file}.svg`, active: true }, ago(10 - i));

  const addons = [
    ["Premium gift wrap", "Gift wrap", 49, "all", "Shimmer paper with a satin ribbon."],
    ["Greeting card with your message", "Greeting card", 29, "all", "Handwritten-style card tucked into the parcel."],
    ["Rigid gift box", "Gift box", 99, "home-decoratives", "Magnetic-lid box for mugs and lamps."],
    ["Chocolate box (6 pcs)", "Chocolates", 149, "all", "Assorted chocolates, not sent in summer months."],
  ] as const;
  for (const [i, [name, kind, price, appliesTo, description]] of addons.entries()) await put("addons", `sample-addon-${i + 1}`, { name, kind, price, appliesTo, description, active: i !== 3 }, ago(8 - i));

  const dates = [
    ["Christmas", 11, 25, "festive", "Push ornaments, mugs and photo calendars. Banner from 1 Dec."],
    ["New Year", 0, 1, "festive", "Desk calendars and diaries for corporate clients."],
    ["Valentine's Day", 1, 14, "valentines", "Heart frames, cushions, couple mugs. LOVE10 coupon."],
    ["Women's Day", 2, 8, "just-because", "Corporate orders for women employees."],
    ["Teachers' Day", 8, 5, "corporate", "Name pens and engraved plaques for schools."],
  ] as const;
  for (const [i, [name, m, d, occasion, notes]] of dates.entries()) await put("occasion_dates", `sample-date-${i + 1}`, { name, date: nextDate(m, d, today), occasion, remindDaysBefore: 21, notes }, ago(15 - i));

  const subs = ["priya.sharma", "neha.k", "rahul.verma", "ishaan.dev", "pooja.menon", "aditi.joshi"];
  for (const [i, s] of subs.entries()) await put("newsletter", `${s}@example.com`, { email: `${s}@example.com`, source: "Website footer", status: i === 5 ? "Unsubscribed" : "Subscribed" }, ago(25 - i * 4));

  await putRecord<SampleMeta>("_meta", META, { state: "loaded", at: new Date().toISOString(), records: written });
  return written.length;
}

/** deletes exactly the records the sample data added */
export async function removeSampleData() {
  const meta = await getRecord<SampleMeta>("_meta", META);
  const list = meta?.data.records ?? [];
  for (const [collection, id] of list) await deleteRecord(collection, id);
  await putRecord<SampleMeta>("_meta", META, { state: "removed", at: new Date().toISOString(), records: [] });
  return list.length;
}

export async function sampleDataState(): Promise<"none" | "loaded" | "removed"> {
  const meta = await getRecord<SampleMeta>("_meta", META);
  return meta ? meta.data.state : "none";
}

/** fills an empty dashboard with sample data once, the first time it opens */
export async function ensureSampleData() {
  if ((await sampleDataState()) !== "none") return;
  // a shop that already has real orders doesn't need samples
  if ((await listRecords("orders")).length) {
    await putRecord<SampleMeta>("_meta", META, { state: "removed", at: new Date().toISOString(), records: [] });
    return;
  }
  await loadSampleData();
}
