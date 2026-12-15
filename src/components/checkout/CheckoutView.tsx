"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Banknote, CreditCard, Lock, MapPin, Truck, Zap } from "lucide-react";
import { useState } from "react";
import { getProduct } from "@/data/products";
import { AddressForm, emptyAddress, validateAddress, type AddressDraft } from "@/components/account/AddressForm";
import { PriceBreakdown } from "@/components/cart/PriceBreakdown";
import { addCredit, creditBalance, saveAddress, useAuth, type Address } from "@/lib/auth";
import { cartSums, clearCart, useCart } from "@/lib/cart";
import { estimateDelivery } from "@/lib/delivery";
import { cn, formatDate, formatINR } from "@/lib/format";
import { newOrderId, saveOrder, type Order } from "@/lib/orders";
import { uploadOrderPhotos } from "@/lib/photo-upload";
import { useHydrated } from "@/lib/persisted-store";
import { computeTotals, type DeliverySpeed, type PaymentMethod } from "@/lib/pricing";
import { useStoreConfig } from "@/lib/store-config-client";
import { brand } from "@/config/brand";

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void; on: (ev: string, cb: (r: unknown) => void) => void };
  }
}

function loadRazorpayScript() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

async function sendOrderToShop(order: Order) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(order) });
      if (res.ok || res.status === 400) return;
    } catch {
      /* try again */
    }
    await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
  }
}

export function CheckoutView() {
  const router = useRouter();
  const hydrated = useHydrated();
  const cart = useCart();
  const { user, addresses, credits } = useAuth();
  const [selectedAddr, setSelectedAddr] = useState<string | "new">("");
  const [draft, setDraft] = useState<AddressDraft>(emptyAddress);
  const [saveForLater, setSaveForLater] = useState(true);
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [delivery, setDelivery] = useState<DeliverySpeed>("standard");
  const [payment, setPayment] = useState<PaymentMethod>("online");
  const [placing, setPlacing] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string>();
  const [mockPay, setMockPay] = useState<{ total: number; resolve: (ok: boolean) => void } | null>(null);
  const [payError, setPayError] = useState<string>();

  const { pricing, config } = useStoreConfig();
  const payments = config?.payments;
  const balance = user ? creditBalance(credits) : 0;
  const sums = cartSums(cart.items);
  const totals = computeTotals({
    subtotal: sums.subtotal,
    mrpTotal: sums.mrpTotal,
    couponCode: cart.couponCode || undefined,
    creditsToUse: cart.useCredits ? balance : 0,
    creditsAvailable: balance,
    delivery,
    payment,
    config: pricing,
  });

  const addrId = selectedAddr || addresses.find((a) => a.isDefault)?.id || (addresses.length ? addresses[0].id : "new");
  const usingSaved = addrId !== "new" && addresses.some((a) => a.id === addrId);
  const address: AddressDraft = usingSaved ? addresses.find((a) => a.id === addrId)! : draft;
  const dispatchDays = Math.max(1, ...cart.items.map((i) => getProduct(i.productSlug)?.dispatchDays ?? 2));

  if (!hydrated) return <div className="h-96 animate-pulse rounded-2xl bg-surface" aria-busy="true" aria-label="Loading checkout" />;
  if (cart.items.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-line p-12 text-center">
        <p className="font-semibold">Your cart is empty.</p>
        <Link href="/" className="btn-primary mt-4">
          Continue shopping
        </Link>
      </div>
    );
  }

  // Dates are only computed in the browser (after the hydration guard above).
  const eta = (speed: DeliverySpeed) => estimateDelivery(address.pincode, dispatchDays, speed === "express");
  const etaStd = eta("standard");
  const codOff = payments ? !payments.codEnabled : false;
  const codOverLimit = !!payments && payments.codMaxOrder > 0 && totals.total > payments.codMaxOrder;
  const codAllowed = (!etaStd.ok || etaStd.codAvailable) && !codOff && !codOverLimit;

  const placeOrder = async () => {
    setPayError(undefined);
    const e: Record<string, string> = { ...(usingSaved ? {} : (validateAddress(draft) as Record<string, string>)) };
    const contactEmail = user?.email || email;
    if (!/^\S+@\S+\.\S+$/.test(contactEmail)) e.email = "Enter an email for your order updates.";
    setErrors(e);
    if (Object.keys(e).length) {
      document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
      return;
    }
    if (payment === "cod" && !codAllowed) {
      setPayError("Cash on delivery isn't available for this order. Please pay online.");
      return;
    }
    setPlacing(true);
    const orderId = newOrderId();
    let reference: string | undefined;

    // send the customer's photos to Cloudinary first: if that fails nothing has been charged yet
    let items = cart.items;
    try {
      const uploaded = await uploadOrderPhotos(orderId, cart.items, (done, total) => setUploadStatus(`Uploading photos ${done}/${total}…`));
      if (uploaded) items = uploaded;
    } catch {
      setPayError("We couldn't upload your photos. Check your connection and try again. You have not been charged.");
      setUploadStatus(undefined);
      setPlacing(false);
      return;
    }
    setUploadStatus(undefined);

    if (payment === "online") {
      try {
        const res = await fetch("/api/payments/razorpay/order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lines: cart.items.map((i) => ({ productSlug: i.productSlug, sizeId: i.sizeId, shapeId: i.shapeId, quantity: i.quantity })),
            couponCode: cart.couponCode || undefined,
            credits: totals.credits,
            delivery,
            receipt: orderId,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Payment could not be started.");

        if (data.mode === "mock") {
          const ok = await new Promise<boolean>((resolve) => setMockPay({ total: data.total, resolve }));
          setMockPay(null);
          if (!ok) throw new Error("Payment was cancelled. You have not been charged.");
          reference = `test_pay_${Date.now().toString(36)}`;
        } else {
          if (!(await loadRazorpayScript()) || !window.Razorpay) throw new Error("Couldn't load the payment window. Check your connection.");
          reference = await new Promise<string>((resolve, reject) => {
            const rzp = new window.Razorpay!({
              key: data.keyId,
              amount: data.amount,
              currency: "INR",
              name: brand.name,
              description: `Order ${orderId}`,
              order_id: data.orderId,
              prefill: { name: address.name, email: contactEmail, contact: address.phone },
              theme: { color: brand.colors.primary },
              handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
                const v = await fetch("/api/payments/razorpay/verify", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(r),
                }).then((x) => x.json());
                if (v.verified) resolve(r.razorpay_payment_id);
                else reject(new Error("We couldn't verify the payment. If money was deducted it will be refunded."));
              },
              modal: { ondismiss: () => reject(new Error("Payment was cancelled. You have not been charged.")) },
            });
            rzp.on("payment.failed", () => reject(new Error("Payment failed. Please try another method.")));
            rzp.open();
          });
        }
      } catch (err) {
        setPayError((err as Error).message);
        setPlacing(false);
        return;
      }
    }

    // Save address for next time
    let finalAddress: Address;
    if (usingSaved) finalAddress = address as Address;
    else if (user && saveForLater) {
      const id = saveAddress(draft);
      finalAddress = { ...draft, id };
    } else finalAddress = { ...draft, id: "guest" };

    const est = estimateDelivery(finalAddress.pincode, dispatchDays, delivery === "express");
    const order: Order = {
      id: orderId,
      createdAt: new Date().toISOString(),
      phone: user?.phone ?? finalAddress.phone,
      email: contactEmail,
      items,
      address: finalAddress,
      delivery,
      payment: { method: payment, status: payment === "online" ? "paid" : "pending", reference },
      totals: {
        subtotal: totals.subtotal,
        couponDiscount: totals.couponDiscount,
        couponCode: totals.coupon?.code,
        credits: totals.credits,
        shipping: totals.shipping,
        codFee: totals.codFee,
        total: totals.total,
      },
      estimatedDelivery: est.ok ? est.latest.toISOString() : new Date(Date.now() + 7 * 864e5).toISOString(),
    };
    saveOrder(order);
    // send the order to the shop (the dashboard's Orders); the customer has already paid, so a
    // failure here doesn't stop them — the order is still on their account page
    setUploadStatus("Confirming your order…");
    await sendOrderToShop(order);
    if (user) {
      if (totals.credits > 0) addCredit(-totals.credits, `Used on order ${orderId}`);
      addCredit(Math.floor(totals.total * 0.05), `5% back on order ${orderId}`);
    }
    clearCart();
    router.push(`/checkout/success?order=${orderId}`);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
      <div className="space-y-4">
        {/* 1. Contact & address */}
        <Step n={1} title="Delivery address" icon={MapPin}>
          {!user && (
            <p className="mb-3 rounded-lg bg-surface px-3 py-2 text-sm">
              Checking out as a guest.{" "}
              <Link href="/account/login?next=/checkout" className="font-semibold text-brand hover:underline">
                Log in
              </Link>{" "}
              to use saved addresses and credits.
            </p>
          )}
          {addresses.length > 0 && (
            <fieldset className="mb-4 space-y-2">
              <legend className="sr-only">Choose a saved address</legend>
              {addresses.map((a) => (
                <label key={a.id} className={cn("flex cursor-pointer gap-3 rounded-xl border p-3 text-sm", addrId === a.id ? "border-brand bg-brand-50" : "border-line")}>
                  <input type="radio" name="addr" checked={addrId === a.id} onChange={() => setSelectedAddr(a.id)} className="mt-1 accent-brand" />
                  <span>
                    <strong>{a.name}</strong> <span className="rounded bg-white px-1.5 text-xs">{a.label}</span>
                    <span className="block text-muted">
                      {a.line1}
                      {a.line2 && `, ${a.line2}`}, {a.city}, {a.state} {a.pincode} · {a.phone}
                    </span>
                  </span>
                </label>
              ))}
              <label className={cn("flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm font-semibold", addrId === "new" ? "border-brand bg-brand-50" : "border-line")}>
                <input type="radio" name="addr" checked={addrId === "new"} onChange={() => setSelectedAddr("new")} className="accent-brand" />
                Deliver to a new address
              </label>
            </fieldset>
          )}
          {!usingSaved && (
            <>
              <AddressForm value={draft} onChange={setDraft} errors={errors} />
              {user && (
                <label className="mt-3 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={saveForLater} onChange={(e) => setSaveForLater(e.target.checked)} className="size-4 accent-brand" />
                  Save this address to my account
                </label>
              )}
            </>
          )}
          {!user?.email && (
            <label className="mt-4 block max-w-sm">
              <span className="label">Email for order updates</span>
              <input
                type="email"
                autoComplete="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? "err-email" : undefined}
              />
              {errors.email && (
                <span id="err-email" className="mt-1 block text-xs text-sale">
                  {errors.email}
                </span>
              )}
            </label>
          )}
        </Step>

        {/* 2. Delivery */}
        <Step n={2} title="Delivery speed" icon={Truck}>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Delivery speed</legend>
            {(["standard", "express"] as const).map((speed) => {
              const e = eta(speed);
              return (
                <label key={speed} className={cn("flex cursor-pointer gap-3 rounded-xl border p-3", delivery === speed ? "border-brand bg-brand-50" : "border-line")}>
                  <input type="radio" name="delivery" checked={delivery === speed} onChange={() => setDelivery(speed)} className="mt-1 accent-brand" />
                  <span className="text-sm">
                    <span className="flex items-center gap-1.5 font-semibold">
                      {speed === "express" && <Zap className="size-4 text-accent-700" aria-hidden="true" />}
                      {speed === "standard" ? "Standard" : "Express"}
                      <span className="font-normal text-muted">
                        · {speed === "standard" ? (totals.subtotal >= pricing.freeShippingThreshold || totals.coupon?.kind === "shipping" ? "Free" : formatINR(pricing.shippingFee)) : `+${formatINR(pricing.expressFee)}`}
                      </span>
                    </span>
                    <span className="block text-muted">
                      {e.ok
                        ? `Arrives ${formatDate(e.earliest, { day: "numeric", month: "short" })} – ${formatDate(e.latest, { day: "numeric", month: "short" })}`
                        : "Enter your PIN code to see dates"}
                    </span>
                  </span>
                </label>
              );
            })}
          </fieldset>
        </Step>

        {/* 3. Payment */}
        <Step n={3} title="Payment" icon={CreditCard}>
          <fieldset className="space-y-3">
            <legend className="sr-only">Payment method</legend>
            <label className={cn("flex cursor-pointer gap-3 rounded-xl border p-3", payment === "online" ? "border-brand bg-brand-50" : "border-line")}>
              <input type="radio" name="pay" checked={payment === "online"} onChange={() => setPayment("online")} className="mt-1 accent-brand" />
              <span className="text-sm">
                <span className="font-semibold">Pay online — UPI, cards, net banking, wallets</span>
                <span className="block text-muted">Secured by Razorpay · Test mode: no real money is charged</span>
              </span>
            </label>
            <label className={cn("flex gap-3 rounded-xl border p-3", !codAllowed ? "cursor-not-allowed opacity-50" : "cursor-pointer", payment === "cod" ? "border-brand bg-brand-50" : "border-line")}>
              <input type="radio" name="pay" disabled={!codAllowed} checked={payment === "cod"} onChange={() => setPayment("cod")} className="mt-1 accent-brand" />
              <span className="text-sm">
                <span className="flex items-center gap-1.5 font-semibold">
                  <Banknote className="size-4" aria-hidden="true" /> Cash on delivery <span className="font-normal text-muted">· +{formatINR(pricing.codFee)}</span>
                </span>
                <span className="block text-muted">{codAllowed ? "Pay when your order arrives" : codOff ? "Not available right now" : codOverLimit ? `Available on orders up to ${formatINR(payments!.codMaxOrder)}` : "Not available for this PIN code"}</span>
              </span>
            </label>
          </fieldset>
        </Step>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-36" aria-label="Order summary">
        <div className="card p-4">
          <h2 className="mb-3 font-bold">
            Order summary <span className="font-normal text-muted">({sums.count} items)</span>
          </h2>
          <ul className="mb-4 space-y-3">
            {cart.items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 text-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={i.thumbnail ?? i.image} alt="" className="size-12 rounded-lg object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{i.productName}</span>
                  <span className="text-xs text-muted">
                    {i.sizeLabel} × {i.quantity}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <PriceBreakdown t={totals} />
          {payError && (
            <p role="alert" className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-sale">
              {payError}
            </p>
          )}
          <button type="button" onClick={placeOrder} disabled={placing} className="btn-primary mt-4 w-full py-3 text-base">
            <Lock className="size-4" aria-hidden="true" />
            {placing ? (uploadStatus ?? "Processing…") : payment === "online" ? `Pay ${formatINR(totals.total)}` : `Place order · ${formatINR(totals.total)}`}
          </button>
          <p className="mt-2 text-center text-xs text-muted">
            By placing your order you agree to our{" "}
            <Link href="/terms" className="underline">
              terms
            </Link>
            .
          </p>
        </div>
      </aside>

      {/* sticky mobile pay bar */}
      <div className="h-20 lg:hidden" aria-hidden="true" />
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-3 border-t border-line bg-white/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lift backdrop-blur lg:hidden">
        <div className="flex-1">
          <p className="text-xs text-muted">Total to pay</p>
          <p className="font-sans font-bold tabular-nums tracking-tight text-xl">{formatINR(totals.total)}</p>
        </div>
        <button type="button" onClick={placeOrder} disabled={placing} className="btn-primary px-6 py-3">
          <Lock className="size-4" aria-hidden="true" />
          {placing ? (uploadStatus ?? "Processing…") : payment === "online" ? "Pay now" : "Place order"}
        </button>
      </div>

      {mockPay && <MockPaymentSheet total={mockPay.total} onResult={mockPay.resolve} />}
    </div>
  );
}

function Step({ n, title, icon: Icon, children }: { n: number; title: string; icon: React.ComponentType<{ className?: string }>; children: React.ReactNode }) {
  return (
    <section className="card p-4 sm:p-5" aria-labelledby={`step-${n}`}>
      <h2 id={`step-${n}`} className="mb-4 flex items-center gap-2 font-bold">
        <span className="flex size-7 items-center justify-center rounded-full bg-brand text-sm text-white">{n}</span>
        <Icon className="size-4 text-muted" aria-hidden="true" />
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Shown when Razorpay keys are not configured — simulates a test payment. */
function MockPaymentSheet({ total, onResult }: { total: number; onResult: (ok: boolean) => void }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/50 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="mock-pay-title">
      <div className="w-full max-w-sm rounded-t-3xl bg-white p-6 sm:rounded-3xl">
        <p className="text-xs font-bold uppercase tracking-widest text-accent-700">Test mode</p>
        <h2 id="mock-pay-title" className="mt-1 text-2xl">
          Simulated payment
        </h2>
        <p className="mt-2 text-sm text-muted">
          Razorpay test keys aren&apos;t configured, so this sheet stands in for the payment window. No money moves.
        </p>
        <p className="my-5 text-center font-sans font-bold tabular-nums tracking-tight text-3xl sm:text-4xl">{formatINR(total)}</p>
        <div className="grid gap-2">
          <button type="button" autoFocus onClick={() => onResult(true)} className="btn-primary py-3">
            Simulate successful payment
          </button>
          <button type="button" onClick={() => onResult(false)} className="btn-outline py-3">
            Simulate failure / cancel
          </button>
        </div>
      </div>
    </div>
  );
}
