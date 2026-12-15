"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Coins, MapPin, Package, Pencil, RotateCcw, Trash2, Truck } from "lucide-react";
import { useState } from "react";
import { creditBalance, deleteAddress, saveAddress, updateProfile, useAuth } from "@/lib/auth";
import { cn, formatDate, formatINR } from "@/lib/format";
import { canCancel, canReturn, orderProgress, syncOrderToShop, updateOrder, useOrders, type Order, type ReturnRequest } from "@/lib/orders";
import { AddressForm, emptyAddress, validateAddress, type AddressDraft } from "./AddressForm";
import { OrderTimeline } from "./OrderTimeline";

function useMyOrders() {
  const { user } = useAuth();
  const { orders } = useOrders();
  return user ? orders.filter((o) => o.phone === user.phone || o.address.phone === user.phone) : [];
}

/* ───────────── Dashboard ───────────── */
export function AccountDashboard() {
  const { user, credits, addresses } = useAuth();
  const orders = useMyOrders();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [saved, setSaved] = useState(false);
  if (!user) return null;
  const tiles = [
    { href: "/account/orders", label: "My Orders", value: `${orders.length} orders`, icon: Package },
    { href: "/track-order", label: "Track Order", value: "Live status", icon: Truck },
    { href: "/account/returns", label: "Return Order", value: "Reprint or refund", icon: RotateCcw },
    { href: "/account/credits", label: "Your Credits", value: formatINR(creditBalance(credits)), icon: Coins },
    { href: "/account/addresses", label: "Addresses", value: `${addresses.length} saved`, icon: MapPin },
  ];
  return (
    <div className="space-y-6">
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map(({ href, label, value, icon: Icon }) => (
          <li key={href}>
            <Link href={href} className="card flex h-full flex-col gap-2 p-4 hover:border-brand">
              <Icon className="size-6 text-brand" aria-hidden="true" />
              <span className="font-semibold">{label}</span>
              <span className="text-sm text-muted">{value}</span>
            </Link>
          </li>
        ))}
      </ul>
      <form
        className="card max-w-lg space-y-3 p-4 sm:p-5"
        onSubmit={(e) => {
          e.preventDefault();
          updateProfile({ name: name.trim(), email: email.trim() });
          setSaved(true);
        }}
      >
        <h2 className="font-bold">Profile</h2>
        <p className="text-sm text-muted">Mobile: +91 {user.phone}</p>
        <label className="block">
          <span className="label">Name</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        </label>
        <label className="block">
          <span className="label">Email</span>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <div className="flex items-center gap-3">
          <button className="btn-primary" type="submit">
            Save
          </button>
          {saved && (
            <span role="status" className="text-sm text-success">
              Saved
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

/* ───────────── Orders ───────────── */
export function OrdersList() {
  const orders = useMyOrders();
  if (!orders.length)
    return (
      <div className="card p-8 text-center">
        <p className="font-semibold">No orders yet</p>
        <Link href="/category/popular-products" className="btn-primary mt-4">
          Start shopping
        </Link>
      </div>
    );
  return (
    <ul className="space-y-4">
      {orders.map((o) => (
        <OrderCard key={o.id} order={o} />
      ))}
    </ul>
  );
}

function OrderCard({ order }: { order: Order }) {
  const [confirming, setConfirming] = useState(false);
  const p = orderProgress(order);
  return (
    <li className="card space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold">Order {order.id}</p>
          <p className="text-xs text-muted">
            Placed {formatDate(order.createdAt)} · {formatINR(order.totals.total)} · {order.payment.method === "online" ? "Paid online" : "Cash on delivery"}
          </p>
        </div>
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", p.status === "Cancelled" ? "bg-brand-50 text-sale" : p.status === "Delivered" ? "bg-brand-50 text-success" : "bg-brand-50 text-brand")}>
          {order.returnRequest ? `Return ${order.returnRequest.status.toLowerCase()}` : p.status}
        </span>
      </div>
      <OrderTimeline order={order} />
      <ul className="flex flex-wrap gap-3">
        {order.items.map((i) => (
          <li key={i.id} className="flex items-center gap-2 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={i.thumbnail ?? i.image} alt="" className="size-12 rounded-lg object-cover" />
            <span>
              {i.productName}
              <span className="block text-xs text-muted">
                {i.sizeLabel} × {i.quantity}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Link href={`/track-order?order=${order.id}`} className="btn-outline px-4 py-2">
          Track
        </Link>
        {canReturn(order) && (
          <Link href={`/account/returns?order=${order.id}`} className="btn-outline px-4 py-2">
            Return / reprint
          </Link>
        )}
        {canCancel(order) &&
          (confirming ? (
            <span className="flex items-center gap-2 text-sm">
              Cancel this order?
              <button
                type="button"
                className="btn-ghost px-3 py-2 text-sale"
                onClick={() => {
                  updateOrder(order.id, { cancelled: true });
                  void syncOrderToShop(order, { action: "cancel" });
                }}
              >
                Yes, cancel
              </button>
              <button type="button" className="btn-ghost px-3 py-2" onClick={() => setConfirming(false)}>
                Keep it
              </button>
            </span>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="btn-ghost px-4 py-2 text-sale">
              Cancel order
            </button>
          ))}
        {/* Demo helper so the returns flow can be tried without waiting days */}
        {!order.cancelled && p.status !== "Delivered" && (
          <button
            type="button"
            className="btn-ghost px-3 py-2 text-xs text-muted"
            onClick={() => updateOrder(order.id, { createdAt: new Date(Date.now() - 4 * 864e5).toISOString() })}
          >
            Demo: mark as delivered
          </button>
        )}
      </div>
      {order.cancelled && order.payment.method === "online" && (
        <p className="text-xs text-muted">Your refund of {formatINR(order.totals.total)} will reach the original payment method in 5–7 working days.</p>
      )}
    </li>
  );
}

/* ───────────── Returns ───────────── */
const REASONS = ["Arrived damaged", "Print quality issue", "Wrong item or size", "Photo placed incorrectly", "Changed my mind"];

export function ReturnsView() {
  const sp = useSearchParams();
  const orders = useMyOrders();
  const eligible = orders.filter(canReturn);
  const withRequests = orders.filter((o) => o.returnRequest);
  const [orderId, setOrderId] = useState(sp.get("order") ?? "");
  const [itemIds, setItemIds] = useState<string[]>([]);
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState("");
  const [resolution, setResolution] = useState<ReturnRequest["resolution"]>("replacement");
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<string>();
  const order = eligible.find((o) => o.id === orderId) ?? (eligible.length === 1 ? eligible[0] : undefined);

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">
        Something not right? You can request a free reprint, a refund, or store credit within 30 days of delivery. Personalised items can&apos;t be returned
        for a change of mind unless they arrive damaged or misprinted.{" "}
        <Link href="/returns" className="text-brand underline">
          Read our returns policy
        </Link>
        .
      </p>

      {done && (
        <p role="status" className="rounded-xl bg-brand-50 p-4 text-sm font-semibold text-success">
          Return requested for order {done}. We&apos;ll review it within 24 hours and update you by SMS and email.
        </p>
      )}

      {eligible.length === 0 ? (
        <div className="card p-6 text-sm">
          <p className="font-semibold">No orders are eligible for return right now.</p>
          <p className="mt-1 text-muted">Returns open once an order is delivered and stay open for 30 days.</p>
        </div>
      ) : (
        <form
          className="card space-y-4 p-4 sm:p-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!order) return setError("Choose an order.");
            if (!itemIds.length) return setError("Choose at least one item.");
            if (reason !== "Changed my mind" && details.trim().length < 10) return setError("Tell us a little about the problem (10+ characters).");
            if (reason === "Changed my mind") return setError("Personalised items can't be returned for a change of mind — but message us, we'll try to help.");
            const returnRequest = { itemIds, reason, details, resolution, createdAt: new Date().toISOString(), status: "Requested" as const };
            updateOrder(order.id, { returnRequest });
            void syncOrderToShop(order, { action: "return", returnRequest });
            setDone(order.id);
            setItemIds([]);
            setDetails("");
            setError(undefined);
          }}
        >
          <label className="block">
            <span className="label">Order</span>
            <select className="input" value={order?.id ?? ""} onChange={(e) => setOrderId(e.target.value)}>
              <option value="">Select an order</option>
              {eligible.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.id} · {formatDate(o.createdAt)} · {formatINR(o.totals.total)}
                </option>
              ))}
            </select>
          </label>
          {order && (
            <fieldset>
              <legend className="label">Items</legend>
              <div className="space-y-2">
                {order.items.map((i) => (
                  <label key={i.id} className="flex items-center gap-3 rounded-xl border border-line p-2 text-sm">
                    <input
                      type="checkbox"
                      className="size-4 accent-brand"
                      checked={itemIds.includes(i.id)}
                      onChange={(e) => setItemIds((ids) => (e.target.checked ? [...ids, i.id] : ids.filter((x) => x !== i.id)))}
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.thumbnail ?? i.image} alt="" className="size-10 rounded object-cover" />
                    {i.productName} — {i.sizeLabel} × {i.quantity}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <label className="block">
            <span className="label">Reason</span>
            <select className="input" value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label">What went wrong?</span>
            <textarea className="input" rows={3} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="A short description helps us fix it fast. You can send photos on WhatsApp." />
          </label>
          <fieldset>
            <legend className="label">What would you like?</legend>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["replacement", "Free reprint"],
                  ["refund", "Refund"],
                  ["credits", "Store credit (+10%)"],
                ] as const
              ).map(([v, l]) => (
                <label key={v} className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand-50 has-[:checked]:text-brand has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent">
                  <input type="radio" name="resolution" className="sr-only" checked={resolution === v} onChange={() => setResolution(v)} />
                  {l}
                </label>
              ))}
            </div>
          </fieldset>
          {error && (
            <p role="alert" className="text-sm text-sale">
              {error}
            </p>
          )}
          <button type="submit" className="btn-primary">
            Submit return request
          </button>
        </form>
      )}

      {withRequests.length > 0 && (
        <section>
          <h2 className="mb-2 font-bold">Your return requests</h2>
          <ul className="space-y-2 text-sm">
            {withRequests.map((o) => (
              <li key={o.id} className="card flex justify-between p-3">
                <span>
                  {o.id} · {o.returnRequest!.reason} · {o.returnRequest!.resolution}
                </span>
                <span className="font-semibold text-brand">{o.returnRequest!.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/* ───────────── Credits ───────────── */
export function CreditsView() {
  const { credits } = useAuth();
  const balance = creditBalance(credits);
  return (
    <div className="space-y-5">
      <div className="rounded-3xl bg-brand p-6 text-white">
        <p className="text-sm opacity-80">Available balance</p>
        <p className="font-sans font-bold tabular-nums tracking-tight text-4xl">{formatINR(balance)}</p>
        <p className="mt-2 text-sm opacity-90">1 credit = ₹1. Earn 5% back on every order and use credits at checkout.</p>
      </div>
      <section>
        <h2 className="mb-2 font-bold">History</h2>
        {credits.length === 0 ? (
          <p className="text-sm text-muted">No credit activity yet.</p>
        ) : (
          <ul className="card divide-y divide-line">
            {credits
              .filter((c) => c.amount !== 0)
              .map((c) => (
                <li key={c.id} className="flex justify-between p-3 text-sm">
                  <span>
                    {c.note}
                    <span className="block text-xs text-muted">{formatDate(c.date)}</span>
                  </span>
                  <span className={c.amount > 0 ? "font-semibold text-success" : "font-semibold text-sale"}>
                    {c.amount > 0 ? "+" : "−"}
                    {formatINR(Math.abs(c.amount))}
                  </span>
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ───────────── Addresses ───────────── */
export function AddressesView() {
  const { addresses } = useAuth();
  const [editing, setEditing] = useState<AddressDraft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <div className="space-y-4">
      {editing ? (
        <form
          className="card space-y-4 p-4 sm:p-5"
          onSubmit={(e) => {
            e.preventDefault();
            const errs = validateAddress(editing) as Record<string, string>;
            setErrors(errs);
            if (Object.keys(errs).length) return;
            saveAddress(editing);
            setEditing(null);
          }}
        >
          <h2 className="font-bold">{editing.id ? "Edit address" : "New address"}</h2>
          <AddressForm value={editing} onChange={setEditing} errors={errors} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-brand" checked={!!editing.isDefault} onChange={(e) => setEditing({ ...editing, isDefault: e.target.checked })} />
            Make this my default address
          </label>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              Save address
            </button>
            <button type="button" className="btn-outline" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="btn-outline" onClick={() => setEditing(emptyAddress())}>
          + Add a new address
        </button>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {addresses.map((a) => (
          <li key={a.id} className="card p-4 text-sm">
            <p className="font-bold">
              {a.name} <span className="ml-1 rounded bg-surface px-1.5 text-xs font-medium">{a.label}</span>
              {a.isDefault && <span className="ml-1 rounded bg-brand-50 px-1.5 text-xs font-medium text-brand">Default</span>}
            </p>
            <p className="mt-1 text-muted">
              {a.line1}
              {a.line2 && `, ${a.line2}`}
              <br />
              {a.city}, {a.state} {a.pincode}
              <br />
              {a.phone}
            </p>
            <div className="mt-3 flex gap-2">
              <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setEditing(a)}>
                <Pencil className="size-3.5" aria-hidden="true" /> Edit
              </button>
              <button type="button" className="btn-ghost px-3 py-1.5 text-xs text-sale" onClick={() => deleteAddress(a.id)}>
                <Trash2 className="size-3.5" aria-hidden="true" /> Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
      {addresses.length === 0 && !editing && <p className="text-sm text-muted">No saved addresses yet. Addresses you use at checkout can be saved here too.</p>}
    </div>
  );
}
