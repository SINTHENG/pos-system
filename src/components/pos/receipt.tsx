import { Store } from "lucide-react";
import type { Customer, Order, PaymentMethod } from "@/types";
import type { StoreSettings } from "@/store/settings-store";
import { formatCurrency, formatDate } from "@/lib/utils";

function formatPaymentLabel(method?: PaymentMethod | string): string {
  switch (method) {
    case "CASH":
      return "Cash";
    case "QR":
      return "ABA / KHQR";
    case "CARD":
      return "Card";
    default:
      return method || "Other";
  }
}

export function Receipt({
  order,
  customer,
  settings,
}: {
  order: Order;
  customer?: Customer;
  settings: StoreSettings;
}) {
  const money = (n: number) => formatCurrency(n, settings.currency);

  const items = order.items ?? [];
  const itemsSubtotal = items.reduce(
    (sum, item) => sum + Number(item.price ?? 0) * Number(item.quantity ?? 0),
    0,
  );
  const subtotal =
    typeof order.subtotal === "number" && !Number.isNaN(order.subtotal) && order.subtotal > 0
      ? order.subtotal
      : +itemsSubtotal.toFixed(2);
  const discount = Number(order.discount ?? 0);
  const tax = Number(order.tax ?? 0);
  const total = Number(
    order.totalAmount ?? order.total ?? Math.max(0, +(subtotal - discount + tax).toFixed(2)),
  );
  const amountPaid =
    typeof order.amountPaid === "number" && !Number.isNaN(order.amountPaid)
      ? order.amountPaid
      : total;
  const change =
    typeof order.changeAmount === "number" && !Number.isNaN(order.changeAmount)
      ? Math.max(0, order.changeAmount)
      : Math.max(0, +(amountPaid - total).toFixed(2));

  const storeName = settings.storeName?.trim() || "ITE Mart";
  const welcomeMessage = settings.receiptHeader?.trim() || "Welcome to Modern Mart";
  const footerMessage = settings.receiptFooter?.trim() || "Thank you for shopping with us!";
  const orderLabel = order.orderNumber
    ? order.id && order.orderNumber !== order.id
      ? `${order.orderNumber} (${order.id})`
      : order.orderNumber
    : order.id;

  return (
    <div className="print-area receipt-paper mx-auto w-full max-w-[302px] rounded-lg border border-gray-200 bg-white p-4 font-mono text-xs leading-relaxed text-black shadow-xs print:max-w-[80mm] print:rounded-none print:border-0 print:shadow-none">
      {/* 1. Receipt Header */}
      <div className="text-center">
        {settings.showReceiptLogo &&
          (settings.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={settings.logoUrl}
              alt={`${storeName} logo`}
              className="mx-auto mb-2 h-12 w-12 object-contain"
            />
          ) : (
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-xl border-2 border-black">
              <Store size={20} strokeWidth={2} />
            </div>
          ))}
        <p className="text-base font-bold tracking-wide uppercase">{storeName}</p>
        {settings.address && <p className="mt-0.5 text-[11px]">{settings.address}</p>}
        {settings.phone && <p className="text-[11px]">Tel: {settings.phone}</p>}
        {welcomeMessage && <p className="mt-1.5 text-[11px] font-medium">{welcomeMessage}</p>}
      </div>

      <hr className="my-2.5 border-0 border-t border-dashed border-black" />

      {/* 2. Order Information */}
      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between gap-2">
          <span>Order #:</span>
          <span className="text-right font-bold">{orderLabel}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Cashier:</span>
          <span className="text-right">{order.cashierName ?? order.cashierId}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Date &amp; Time:</span>
          <span className="text-right">{formatDate(order.createdAt)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Customer:</span>
          <span className="text-right">{customer?.name ?? "Walk-in Customer"}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Payment:</span>
          <span className="text-right font-semibold">{formatPaymentLabel(order.paymentMethod)}</span>
        </div>
      </div>

      <hr className="my-2.5 border-0 border-t border-dashed border-black" />

      {/* 3. Order Items */}
      <div className="space-y-2">
        {items.length === 0 ? (
          <p className="text-center text-[11px]">No items</p>
        ) : (
          items.map((item, idx) => {
            const qty = Number(item.quantity ?? 0);
            const price = Number(item.price ?? 0);
            const lineSubtotal = qty * price;
            return (
              <div key={`${item.productId}-${idx}`} className="space-y-0.5">
                <p className="font-medium break-words">{item.name}</p>
                <div className="flex justify-between gap-2 text-[11px]">
                  <span>
                    {qty} × {money(price)}
                  </span>
                  <span className="font-medium tabular-nums">{money(lineSubtotal)}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <hr className="my-2.5 border-0 border-t border-dashed border-black" />

      {/* 4. Payment Summary */}
      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between gap-2">
          <span>Subtotal</span>
          <span className="tabular-nums">{money(subtotal)}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span>Tax</span>
          <span className="tabular-nums">{money(tax)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between gap-2">
            <span>Discount</span>
            <span className="tabular-nums">-{money(discount)}</span>
          </div>
        )}
        <div className="my-1 border-t border-dashed border-black/60 pt-1.5 flex justify-between gap-2 text-sm font-bold">
          <span>TOTAL</span>
          <span className="tabular-nums">{money(total)}</span>
        </div>
        <div className="flex justify-between gap-2 pt-0.5">
          <span>Amount Paid</span>
          <span className="tabular-nums">{money(amountPaid)}</span>
        </div>
        {change > 0 && (
          <div className="flex justify-between gap-2 font-semibold">
            <span>Change</span>
            <span className="tabular-nums">{money(change)}</span>
          </div>
        )}
      </div>

      <hr className="my-2.5 border-0 border-t border-dashed border-black" />

      {/* 5. Receipt Footer */}
      <p className="text-center text-[11px] font-medium">{footerMessage}</p>
    </div>
  );
}
