"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, Loader2, QrCode, RefreshCw } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { paymentService } from "@/services";
import { formatCurrency } from "@/lib/utils";

interface BakongQrModalProps {
  open: boolean;
  orderId: string | number;
  orderNumber?: string;
  qrPayload: string;
  totalAmount: number;
  currency: string;
  onPaid: () => void;
  onCancel: () => void;
}

function BakongQrModalContent({
  orderId,
  orderNumber,
  qrPayload,
  totalAmount,
  currency,
  onPaid,
  onCancel,
}: Omit<BakongQrModalProps, "open">) {
  const [checking, setChecking] = useState(false);
  const [paid, setPaid] = useState(false);
  const [pollError, setPollError] = useState<string | null>(null);
  const inFlightRef = useRef(false);
  const completedRef = useRef(false);
  const onPaidRef = useRef(onPaid);

  useEffect(() => {
    onPaidRef.current = onPaid;
  }, [onPaid]);

  const pollStatus = useCallback(async () => {
    if (!orderId || inFlightRef.current || completedRef.current) return;
    inFlightRef.current = true;
    setChecking(true);
    try {
      const res = await paymentService.checkBakongStatus(orderId);
      setPollError(null);
      const isPaid = Boolean(
        res.paid || res.isPaid || res.status === "PAID" || res.status === "COMPLETED",
      );
      if (isPaid && !completedRef.current) {
        completedRef.current = true;
        setPaid(true);
        onPaidRef.current();
      }
    } catch (e) {
      setPollError((e as { message?: string })?.message ?? "Checking payment status...");
    } finally {
      inFlightRef.current = false;
      setChecking(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (!orderId) return;
    const timer = setInterval(() => {
      void pollStatus();
    }, 3000);

    return () => {
      clearInterval(timer);
    };
  }, [orderId, pollStatus]);

  return (
    <Modal
      open
      onClose={onCancel}
      title={orderNumber ? `Bakong KHQR · ${orderNumber}` : "Bakong KHQR Payment"}
      className="max-w-sm"
    >
      <div className="flex flex-col items-center space-y-4 text-center">
        <div className="w-full rounded-xl bg-rose-600 px-4 py-2.5 text-white shadow-xs">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-90">
            <QrCode size={14} />
            <span>KHQR · Bakong</span>
          </div>
          <p className="mt-0.5 text-2xl font-bold">{formatCurrency(totalAmount, currency)}</p>
        </div>

        {/* Always keep white backdrop so QR scanners read cleanly even in night mode */}
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          {qrPayload ? (
            <QRCodeSVG value={qrPayload} size={210} level="M" includeMargin />
          ) : (
            <div className="flex h-[210px] w-[210px] items-center justify-center text-xs text-gray-500">
              Generating QR...
            </div>
          )}
        </div>

        <div className="w-full space-y-1">
          {paid ? (
            <div className="flex items-center justify-center gap-2 text-sm font-semibold text-emerald-600">
              <CheckCircle2 size={18} />
              <span>Payment received! Completing order...</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2 text-xs text-muted">
              <Loader2 size={14} className="animate-spin text-primary" />
              <span>Waiting for Bakong scan (auto-checking every 3s)...</span>
            </div>
          )}
          <p className="text-[11px] text-muted">Order ID: {String(orderId)}</p>
          {pollError && <p className="text-[11px] text-amber-600">{pollError}</p>}
        </div>

        <div className="flex w-full gap-2 border-t border-border pt-3">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={onCancel}
            disabled={paid}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="flex-1"
            onClick={() => void pollStatus()}
            disabled={checking || paid}
          >
            <RefreshCw size={14} className={checking ? "animate-spin" : ""} />
            {checking ? "Checking..." : "Check Now"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function BakongQrModal({ open, ...props }: BakongQrModalProps) {
  if (!open) return null;
  return <BakongQrModalContent {...props} />;
}
