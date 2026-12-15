/**
 * The dashboard's list-and-form sections (coupons, gift cards, templates…): their fields and the
 * columns of their lists. Plain data, used both by the form in the browser (RecordManager) and by
 * the server action that checks and saves it (admin/record-actions.ts).
 */
import { realCategories } from "@/data/categories";

export type FieldType = "text" | "textarea" | "number" | "money" | "select" | "toggle" | "date" | "image" | "email" | "tel" | "rating" | "product";

export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  required?: boolean;
  placeholder?: string;
  hint?: string;
  /** spans both columns of the form */
  full?: boolean;
  default?: string | number | boolean;
}

export type ColumnType = "text" | "money" | "date" | "badge" | "toggle" | "rating" | "image" | "font" | "orderLink" | "proofLink" | "number";
export interface ColumnDef {
  key: string;
  label: string;
  type?: ColumnType;
  /** badge colours by value */
  tones?: Record<string, "green" | "amber" | "red" | "blue" | "slate" | "purple" | "teal">;
  /** read from the row's computed `meta` instead of its data */
  meta?: boolean;
}

export interface SectionDef {
  collection: string;
  /** "coupon", "gift card"… */
  noun: string;
  fields: FieldDef[];
  columns: ColumnDef[];
  search: string[];
  /** this field is the record's id (e.g. a coupon's code) */
  idField?: string;
  idCase?: "upper" | "lower";
  /** a quick filter above the list */
  filter?: { key: string; label: string };
  /** where uploads for image fields go (Cloudinary sub-folder) */
  uploadFolder?: string;
  empty: string;
  /** the storefront reads this section: refresh it on save */
  affectsStore?: boolean;
}

const opts = (...xs: string[]) => xs.map((x) => ({ value: x, label: x }));
const categoryOptions = [{ value: "all", label: "All products" }, ...realCategories.map((c) => ({ value: c.slug, label: c.name }))];
const occasionOptions = [
  ["birthday", "Birthday"],
  ["anniversary", "Anniversary"],
  ["wedding", "Wedding"],
  ["valentines", "Valentine's Day"],
  ["mothers-day", "Mother's Day"],
  ["fathers-day", "Father's Day"],
  ["housewarming", "Housewarming"],
  ["baby", "Baby"],
  ["corporate", "Corporate"],
  ["festive", "Festive"],
  ["just-because", "Just because"],
].map(([value, label]) => ({ value, label }));
export const OCCASION_LABEL = Object.fromEntries(occasionOptions.map((o) => [o.value, o.label]));

export const SECTIONS = {
  coupons: {
    collection: "coupons",
    noun: "coupon",
    idField: "code",
    idCase: "upper",
    affectsStore: true,
    empty: "No coupons yet. Add one and customers can use it in the cart straight away.",
    search: ["code", "label"],
    filter: { key: "kind", label: "Type" },
    fields: [
      { key: "code", label: "Code", type: "text", required: true, placeholder: "DIWALI20", hint: "What customers type in the cart." },
      { key: "kind", label: "Type", type: "select", required: true, default: "percent", options: [
        { value: "percent", label: "% off" },
        { value: "flat", label: "₹ off" },
        { value: "shipping", label: "Free delivery" },
      ] },
      { key: "label", label: "Description", type: "text", required: true, full: true, placeholder: "20% off for Diwali (up to ₹300)", hint: "Shown to customers in the offers list." },
      { key: "value", label: "Discount", type: "number", default: 10, hint: "Percent for % off, rupees for ₹ off. Not used for free delivery." },
      { key: "maxDiscount", label: "Most it can take off (₹)", type: "money", hint: "For % off. Leave empty for no limit." },
      { key: "minSubtotal", label: "Minimum order (₹)", type: "money", default: 0 },
      { key: "expiresAt", label: "Last day", type: "date", hint: "Leave empty to keep it running." },
      { key: "active", label: "Active", type: "toggle", default: true },
      { key: "showInOffers", label: "List it in the cart's offers", type: "toggle", default: true, hint: "Off = a secret code only people you tell can use." },
    ],
    columns: [
      { key: "code", label: "Code" },
      { key: "label", label: "Description" },
      { key: "kind", label: "Type", type: "badge", tones: { percent: "blue", flat: "purple", shipping: "teal" } },
      { key: "minSubtotal", label: "Min. order", type: "money" },
      { key: "expiresAt", label: "Last day", type: "date" },
      { key: "uses", label: "Used", type: "number", meta: true },
      { key: "active", label: "Active", type: "toggle" },
    ],
  },
  gift_cards: {
    collection: "gift_cards",
    noun: "gift card",
    idField: "code",
    idCase: "upper",
    empty: "No gift cards yet. Create one for a customer, a giveaway or a corporate order.",
    search: ["code", "recipientName", "recipientEmail", "senderName"],
    filter: { key: "status", label: "Status" },
    fields: [
      { key: "code", label: "Code", type: "text", placeholder: "Leave empty to create one", hint: "Leave empty and a code is made for you." },
      { key: "status", label: "Status", type: "select", default: "Active", options: opts("Active", "Redeemed", "Disabled") },
      { key: "amount", label: "Value (₹)", type: "money", required: true },
      { key: "balance", label: "Balance left (₹)", type: "money", hint: "Starts at the full value." },
      { key: "recipientName", label: "For", type: "text" },
      { key: "recipientEmail", label: "Their email", type: "email" },
      { key: "senderName", label: "From", type: "text" },
      { key: "expiresAt", label: "Valid until", type: "date" },
      { key: "message", label: "Message", type: "textarea", full: true },
    ],
    columns: [
      { key: "code", label: "Code" },
      { key: "recipientName", label: "For" },
      { key: "amount", label: "Value", type: "money" },
      { key: "balance", label: "Balance", type: "money" },
      { key: "expiresAt", label: "Valid until", type: "date" },
      { key: "status", label: "Status", type: "badge", tones: { Active: "green", Redeemed: "slate", Disabled: "red" } },
    ],
  },
  banners: {
    collection: "banners",
    noun: "banner",
    affectsStore: true,
    empty: "No banners yet. A banner shows as a strip above the store's menu — great for sales and festival offers.",
    search: ["text", "link"],
    fields: [
      { key: "text", label: "Message", type: "text", required: true, full: true, placeholder: "Diwali sale: 20% off all frames with code DIWALI20" },
      { key: "link", label: "Link", type: "text", placeholder: "/category/wall-photo-frames" },
      { key: "linkLabel", label: "Link text", type: "text", placeholder: "Shop now" },
      { key: "tone", label: "Colour", type: "select", default: "blue", options: [
        { value: "blue", label: "Brand blue" },
        { value: "rose", label: "Soft rose" },
        { value: "dark", label: "Navy" },
      ] },
      { key: "active", label: "Show on the store", type: "toggle", default: true },
      { key: "startsAt", label: "From", type: "date", hint: "Leave empty to start now." },
      { key: "endsAt", label: "Until", type: "date", hint: "Leave empty to keep it up." },
    ],
    columns: [
      { key: "text", label: "Message" },
      { key: "tone", label: "Colour", type: "badge", tones: { blue: "blue", rose: "red", dark: "slate" } },
      { key: "startsAt", label: "From", type: "date" },
      { key: "endsAt", label: "Until", type: "date" },
      { key: "active", label: "Showing", type: "toggle" },
    ],
  },
  reviews: {
    collection: "reviews",
    noun: "review",
    affectsStore: true,
    empty: "No reviews added yet. Add reviews customers send you (WhatsApp, email, Google) and publish them on the product page.",
    search: ["author", "title", "body", "productSlug"],
    filter: { key: "status", label: "Status" },
    fields: [
      { key: "productSlug", label: "Product", type: "product", required: true, full: true },
      { key: "author", label: "Customer name", type: "text", required: true, placeholder: "Priya S." },
      { key: "rating", label: "Stars", type: "rating", required: true, default: 5 },
      { key: "title", label: "Headline", type: "text", full: true },
      { key: "body", label: "Review", type: "textarea", required: true, full: true },
      { key: "status", label: "Status", type: "select", default: "Published", options: opts("Pending", "Published", "Hidden") },
      { key: "date", label: "Date", type: "date", required: true },
      { key: "reply", label: "Your reply (shown under the review)", type: "textarea", full: true },
    ],
    columns: [
      { key: "productName", label: "Product", meta: true },
      { key: "author", label: "Customer" },
      { key: "rating", label: "Stars", type: "rating" },
      { key: "title", label: "Headline" },
      { key: "date", label: "Date", type: "date" },
      { key: "status", label: "Status", type: "badge", tones: { Pending: "amber", Published: "green", Hidden: "slate" } },
    ],
  },
  bulk_quotes: {
    collection: "bulk_quotes",
    noun: "quote",
    empty: "No bulk or corporate requests yet. Log enquiries for Diwali hampers, employee gifts, weddings and events here.",
    search: ["company", "contactName", "email", "phone", "products"],
    filter: { key: "status", label: "Status" },
    fields: [
      { key: "company", label: "Company / event", type: "text", required: true },
      { key: "contactName", label: "Contact person", type: "text", required: true },
      { key: "phone", label: "Phone", type: "tel" },
      { key: "email", label: "Email", type: "email" },
      { key: "products", label: "What they want", type: "textarea", required: true, full: true, placeholder: "200 logo mugs + 200 desk calendars, gift-wrapped" },
      { key: "quantity", label: "Quantity", type: "number" },
      { key: "budgetPerUnit", label: "Budget per piece (₹)", type: "money" },
      { key: "neededBy", label: "Needed by", type: "date" },
      { key: "status", label: "Status", type: "select", default: "New", options: opts("New", "Quoted", "Won", "Lost") },
      { key: "quoteAmount", label: "Our quote (₹)", type: "money" },
      { key: "notes", label: "Notes", type: "textarea", full: true },
    ],
    columns: [
      { key: "company", label: "Company" },
      { key: "contactName", label: "Contact" },
      { key: "quantity", label: "Qty", type: "number" },
      { key: "neededBy", label: "Needed by", type: "date" },
      { key: "quoteAmount", label: "Quote", type: "money" },
      { key: "status", label: "Status", type: "badge", tones: { New: "blue", Quoted: "purple", Won: "green", Lost: "slate" } },
    ],
  },
  templates: {
    collection: "templates",
    noun: "template",
    uploadFolder: "templates",
    empty: "No design templates yet. Add ready-made layouts (birthday collage, anniversary frame…) that customers can start from.",
    search: ["name", "tags", "description"],
    filter: { key: "category", label: "Category" },
    fields: [
      { key: "name", label: "Name", type: "text", required: true, placeholder: "Birthday collage — 6 photos" },
      { key: "category", label: "For", type: "select", default: "all", options: categoryOptions },
      { key: "image", label: "Preview", type: "image", full: true },
      { key: "photoSlots", label: "Photos it needs", type: "number", default: 1 },
      { key: "tags", label: "Tags", type: "text", placeholder: "birthday, kids, colourful" },
      { key: "description", label: "Description", type: "textarea", full: true },
      { key: "featured", label: "Featured", type: "toggle", default: false },
      { key: "active", label: "Active", type: "toggle", default: true },
    ],
    columns: [
      { key: "image", label: "", type: "image" },
      { key: "name", label: "Name" },
      { key: "categoryName", label: "For", meta: true },
      { key: "photoSlots", label: "Photos", type: "number" },
      { key: "featured", label: "Featured", type: "toggle" },
      { key: "active", label: "Active", type: "toggle" },
    ],
  },
  fonts: {
    collection: "fonts",
    noun: "font",
    empty: "No fonts yet. Add the text styles customers can pick for names and messages.",
    search: ["name", "family"],
    filter: { key: "style", label: "Style" },
    fields: [
      { key: "name", label: "Name customers see", type: "text", required: true, placeholder: "Elegant script" },
      { key: "family", label: "Font family", type: "text", required: true, placeholder: "Great Vibes", hint: "The exact font name, e.g. from Google Fonts." },
      { key: "style", label: "Style", type: "select", default: "Script", options: opts("Script", "Handwritten", "Serif", "Sans", "Display", "Kids") },
      { key: "source", label: "Source", type: "select", default: "Google Fonts", options: opts("Google Fonts", "Uploaded", "System") },
      { key: "sampleText", label: "Sample text", type: "text", full: true, default: "Happy Birthday, Ananya!" },
      { key: "active", label: "Available", type: "toggle", default: true },
    ],
    columns: [
      { key: "name", label: "Name" },
      { key: "family", label: "Preview", type: "font" },
      { key: "style", label: "Style", type: "badge", tones: {} },
      { key: "source", label: "Source" },
      { key: "active", label: "Available", type: "toggle" },
    ],
  },
  clipart: {
    collection: "clipart",
    noun: "clipart",
    uploadFolder: "clipart",
    empty: "No clipart yet. Upload hearts, balloons, diyas and stickers customers can add to their designs.",
    search: ["name", "group"],
    filter: { key: "group", label: "Group" },
    fields: [
      { key: "name", label: "Name", type: "text", required: true, placeholder: "Gold heart" },
      { key: "group", label: "Group", type: "select", default: "Love", options: opts("Love", "Birthday", "Festive", "Kids", "Wedding", "Shapes", "Other") },
      { key: "image", label: "Image (PNG with a clear background works best)", type: "image", required: true, full: true },
      { key: "active", label: "Available", type: "toggle", default: true },
    ],
    columns: [
      { key: "image", label: "", type: "image" },
      { key: "name", label: "Name" },
      { key: "group", label: "Group", type: "badge", tones: {} },
      { key: "active", label: "Available", type: "toggle" },
    ],
  },
  addons: {
    collection: "addons",
    noun: "add-on",
    uploadFolder: "addons",
    empty: "No add-ons yet. Add gift wrap, greeting cards, gift boxes or chocolates that go with an order.",
    search: ["name", "description"],
    filter: { key: "kind", label: "Type" },
    fields: [
      { key: "name", label: "Name", type: "text", required: true, placeholder: "Premium gift wrap" },
      { key: "kind", label: "Type", type: "select", default: "Gift wrap", options: opts("Gift wrap", "Greeting card", "Gift box", "Chocolates", "Flowers", "Other") },
      { key: "price", label: "Price (₹)", type: "money", required: true },
      { key: "appliesTo", label: "Offered with", type: "select", default: "all", options: categoryOptions },
      { key: "image", label: "Photo", type: "image", full: true },
      { key: "description", label: "Description", type: "textarea", full: true },
      { key: "active", label: "Available", type: "toggle", default: true },
    ],
    columns: [
      { key: "image", label: "", type: "image" },
      { key: "name", label: "Name" },
      { key: "kind", label: "Type", type: "badge", tones: {} },
      { key: "price", label: "Price", type: "money" },
      { key: "appliesToName", label: "Offered with", meta: true },
      { key: "active", label: "Available", type: "toggle" },
    ],
  },
  occasion_dates: {
    collection: "occasion_dates",
    noun: "date",
    empty: "No dates yet. Add festivals and gifting days (Rakhi, Diwali, Karwa Chauth…) to plan stock and offers ahead.",
    search: ["name", "notes"],
    fields: [
      { key: "name", label: "Occasion", type: "text", required: true, placeholder: "Raksha Bandhan" },
      { key: "date", label: "Date", type: "date", required: true },
      { key: "occasion", label: "Gift category", type: "select", default: "festive", options: occasionOptions },
      { key: "remindDaysBefore", label: "Start promoting (days before)", type: "number", default: 21 },
      { key: "notes", label: "Plan", type: "textarea", full: true, placeholder: "Banner + RAKHI15 coupon, push photo cushions and mugs" },
    ],
    columns: [
      { key: "name", label: "Occasion" },
      { key: "date", label: "Date", type: "date" },
      { key: "daysLeft", label: "Days left", meta: true },
      { key: "occasionName", label: "Gifts", meta: true },
      { key: "notes", label: "Plan" },
    ],
  },
  newsletter: {
    collection: "newsletter",
    noun: "subscriber",
    idField: "email",
    idCase: "lower",
    empty: "No subscribers yet. Everyone who signs up in the store's footer shows up here.",
    search: ["email", "source"],
    filter: { key: "status", label: "Status" },
    fields: [
      { key: "email", label: "Email", type: "email", required: true, full: true },
      { key: "source", label: "Where they signed up", type: "text", default: "Added by hand" },
      { key: "status", label: "Status", type: "select", default: "Subscribed", options: opts("Subscribed", "Unsubscribed") },
    ],
    columns: [
      { key: "email", label: "Email" },
      { key: "source", label: "Source" },
      { key: "joined", label: "Joined", type: "date", meta: true },
      { key: "status", label: "Status", type: "badge", tones: { Subscribed: "green", Unsubscribed: "slate" } },
    ],
  },
  returns: {
    collection: "returns",
    noun: "case",
    empty: "No returns or reprints. Customers' requests from their account page land here, and you can log your own.",
    search: ["orderId", "items", "reason", "details"],
    filter: { key: "status", label: "Status" },
    fields: [
      { key: "orderId", label: "Order", type: "text", required: true, placeholder: "KS123456" },
      { key: "kind", label: "Type", type: "select", default: "Reprint", options: opts("Reprint", "Return", "Refund") },
      { key: "items", label: "Items", type: "text", full: true },
      { key: "reason", label: "Reason", type: "select", required: true, default: "Damaged in transit", options: opts("Damaged in transit", "Print quality issue", "Wrong item", "Wrong photo / text", "Missing item", "Changed my mind", "Other") },
      { key: "resolution", label: "Customer wants", type: "select", default: "replacement", options: [
        { value: "replacement", label: "A reprint" },
        { value: "refund", label: "A refund" },
        { value: "credits", label: "Store credits" },
      ] },
      { key: "details", label: "Details", type: "textarea", full: true },
      { key: "status", label: "Status", type: "select", default: "Requested", options: opts("Requested", "Approved", "Reprinting", "Refunded", "Completed", "Rejected") },
      { key: "amount", label: "Refund amount (₹)", type: "money" },
      { key: "notes", label: "Team notes", type: "textarea", full: true },
    ],
    columns: [
      { key: "orderId", label: "Order", type: "orderLink" },
      { key: "kind", label: "Type", type: "badge", tones: { Reprint: "purple", Return: "blue", Refund: "amber" } },
      { key: "items", label: "Items" },
      { key: "reason", label: "Reason" },
      { key: "opened", label: "Opened", type: "date", meta: true },
      { key: "status", label: "Status", type: "badge", tones: { Requested: "amber", Approved: "blue", Reprinting: "teal", Refunded: "green", Completed: "green", Rejected: "slate" } },
    ],
  },
  proofs: {
    collection: "proofs",
    noun: "proof",
    uploadFolder: "proofs",
    empty: "No proofs yet. Upload a preview of a customer's design and send them a link to approve it before printing.",
    search: ["orderId", "itemName", "note", "customerComment"],
    filter: { key: "status", label: "Status" },
    fields: [
      { key: "orderId", label: "Order", type: "text", required: true, placeholder: "KS123456" },
      { key: "itemName", label: "Item", type: "text", required: true, placeholder: "Photo mug — 11 oz" },
      { key: "imageUrl", label: "Proof image", type: "image", required: true, full: true },
      { key: "note", label: "Message to the customer", type: "textarea", full: true, default: "Here's how your gift will look. Please approve it, or tell us what to change." },
      { key: "status", label: "Status", type: "select", default: "Sent", options: opts("Draft", "Sent", "Approved", "Changes requested") },
      { key: "customerComment", label: "Customer's reply", type: "textarea", full: true },
    ],
    columns: [
      { key: "imageUrl", label: "", type: "image" },
      { key: "orderId", label: "Order", type: "orderLink" },
      { key: "itemName", label: "Item" },
      { key: "status", label: "Status", type: "badge", tones: { Draft: "slate", Sent: "amber", Approved: "green", "Changes requested": "red" } },
      { key: "customerComment", label: "Customer's reply" },
      { key: "link", label: "Customer link", type: "proofLink", meta: true },
    ],
  },
} satisfies Record<string, SectionDef>;

export type SectionKey = keyof typeof SECTIONS;

/* ───────────── settings pages ───────────── */

export const SETTINGS_FORMS = {
  store: {
    title: "Store details",
    fields: [
      { key: "storeName", label: "Store name", type: "text", required: true },
      { key: "email", label: "Support email", type: "email" },
      { key: "phone", label: "Phone", type: "tel" },
      { key: "whatsapp", label: "WhatsApp number (with 91)", type: "tel", placeholder: "919000000000" },
      { key: "address", label: "Address (printed on packing slips)", type: "textarea", full: true },
      { key: "gstin", label: "GSTIN", type: "text", placeholder: "29ABCDE1234F1Z5" },
      { key: "invoicePrefix", label: "Invoice prefix", type: "text" },
      { key: "packingNote", label: "Thank-you note on the packing slip", type: "textarea", full: true },
    ],
  },
  shipping: {
    title: "Delivery charges",
    fields: [
      { key: "freeShippingThreshold", label: "Free delivery on orders from (₹)", type: "money", required: true },
      { key: "shippingFee", label: "Standard delivery (₹)", type: "money", required: true },
      { key: "expressFee", label: "Express delivery, extra (₹)", type: "money", required: true },
      { key: "codFee", label: "Cash on delivery fee (₹)", type: "money", required: true },
      { key: "defaultCourier", label: "Usual courier", type: "text", placeholder: "Delhivery" },
      { key: "trackingUrlTemplate", label: "Tracking link", type: "text", full: true, hint: "{awb} is replaced with the tracking number, e.g. https://www.delhivery.com/track/package/{awb}" },
    ],
  },
  payments: {
    title: "Payment options",
    fields: [
      { key: "codEnabled", label: "Offer cash on delivery", type: "toggle" },
      { key: "codMaxOrder", label: "Cash on delivery only up to (₹)", type: "money", hint: "0 = no limit." },
    ],
  },
} satisfies Record<string, { title: string; fields: FieldDef[] }>;

export type SettingsKey = keyof typeof SETTINGS_FORMS;
