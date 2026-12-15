import type { OrderRow } from "@/components/admin/OrderTools";
import type { ShopOrder } from "@/lib/shop-types";

type Item = ShopOrder["items"][number];

/** the best picture of an item: the finished design, the customer's photo, or the product */
export const itemImage = (i: Item) => i.uploads?.preview ?? i.thumbnail ?? i.uploads?.photos[0]?.url ?? i.image;

export const toOrderRow = (o: ShopOrder): OrderRow => ({
  id: o.id,
  createdAt: o.createdAt,
  name: o.address.name,
  phone: o.phone,
  city: o.address.city,
  items: o.items.reduce((n, i) => n + i.quantity, 0),
  itemNames: o.items.map((i) => `${i.productName}${i.quantity > 1 ? ` × ${i.quantity}` : ""}`).join(", "),
  total: o.totals.total,
  payment: o.payment.method,
  paid: o.payment.status === "paid",
  stage: o.stage,
  thumb: o.items[0] && itemImage(o.items[0]),
});
