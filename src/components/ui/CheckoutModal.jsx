// src/components/ui/CheckoutModal.jsx
import { useState } from "react";
import {
  CheckCircle,
  Money,
  QrCode,
  SplitVertical,
  Tag,
} from "@phosphor-icons/react";
import { formatINR } from "../../utils/format";
import { notify } from "../../utils/toastController";
import Sheet, { OptionCard, PRIMARY_BTN, FOCUS } from "./Sheet";

const PAYMENT_OPTIONS = [
  { value: "Cash", label: "Cash", icon: Money },
  { value: "UPI/GPay", label: "UPI / GPay", icon: QrCode },
  { value: "Split", label: "Split", icon: SplitVertical },
];

const QUICK_DISCOUNTS = [10, 20, 50, 100];

function mapStoredPaymentToOption(paymentType) {
  if (!paymentType) return "Cash";
  const lower = String(paymentType).toLowerCase();
  if (lower.includes("split")) return "Split";
  if (lower.includes("upi") || lower.includes("gpay")) return "UPI/GPay";
  return "Cash";
}

function CheckoutForm({ screen, mode, onConfirm, submitting }) {
  const session = screen?.activeSession;
  const screenIdentifier = screen?.screenId || screen?.id || screen?._id;
  const isEarlyPayment = mode === "early_payment";

  const estimatedCost = Number(session?.estimatedCost || 0);
  const isAlreadyPrepaid = Boolean(session?.isPrepaid);
  const storedPaid = Number(session?.paidAmount || 0);
  const storedDiscount = Number(session?.discountAmount || 0);

  // If the session was prepaid and later extended, extensionDue reflects the extra cost added after prepay.
  const extensionDue = isAlreadyPrepaid
    ? Math.max(0, estimatedCost - (storedPaid + storedDiscount))
    : 0;

  const initialAmount = isEarlyPayment
    ? isAlreadyPrepaid
      ? storedPaid + extensionDue
      : estimatedCost
    : isAlreadyPrepaid
    ? storedPaid + extensionDue
    : estimatedCost;

  const initialPaymentOption = isAlreadyPrepaid
    ? mapStoredPaymentToOption(session?.paymentType)
    : "Cash";

  const [paymentType, setPaymentType] = useState(initialPaymentOption);
  const [amount, setAmount] = useState(() => String(initialAmount));
  const [cashAmount, setCashAmount] = useState(() => {
    if (isAlreadyPrepaid && initialPaymentOption === "Split") {
      return String(session?.splitDetails?.cashAmount ?? 0);
    }
    return "0";
  });
  const [upiAmount, setUpiAmount] = useState(() => {
    if (isAlreadyPrepaid && initialPaymentOption === "Split") {
      const cash = Number(session?.splitDetails?.cashAmount ?? 0);
      return String(Math.max(0, initialAmount - cash));
    }
    return String(initialAmount);
  });

  const numericAmount = Number(amount);
  const validAmount = Number.isFinite(numericAmount) ? numericAmount : 0;
  const appliedDiscount = Math.max(0, estimatedCost - validAmount);
  const appliedExtra = Math.max(0, validAmount - estimatedCost);

  const syncSplitForTotal = (newTotal) => {
    if (paymentType !== "Split") return;
    const cash = Math.min(Number(cashAmount) || 0, newTotal);
    setCashAmount(String(cash));
    setUpiAmount(String(Math.max(0, newTotal - cash)));
  };

  const handleTotalChange = (val) => {
    setAmount(val);
    const total = Number(val) || 0;
    syncSplitForTotal(total);
  };

  const applyQuickDiscount = (discountValue) => {
    const nextTotal = Math.max(0, estimatedCost - discountValue);
    setAmount(String(nextTotal));
    syncSplitForTotal(nextTotal);
  };

  const handleCashChange = (val) => {
    setCashAmount(val);
    const total = Number(amount) || 0;
    const cash = Number(val) || 0;
    setUpiAmount(String(Math.max(0, total - cash)));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitting) return;

    const finalCost = Number(amount);
    if (!Number.isFinite(finalCost) || finalCost < 0) return;

    let splitDetails = { cashAmount: 0, upiAmount: 0 };

    if (paymentType === "Split") {
      const cash = Number(cashAmount);
      const upi = Number(upiAmount);
      if (cash + upi !== finalCost) {
        notify.error("Cash + UPI amount must equal the final total.");
        return;
      }
      splitDetails = { cashAmount: cash, upiAmount: upi };
    }

    onConfirm({
      screenId: screenIdentifier,
      finalCost,
      discountAmount: Math.max(0, estimatedCost - finalCost),
      paymentType,
      splitDetails,
    });
  };

  const visibleDiscounts = QUICK_DISCOUNTS.filter((d) => d < estimatedCost);

  return (
    <form id="checkout-form" onSubmit={handleSubmit} className="space-y-4">
      {/* Session Summary Card */}
      <dl className="grid grid-cols-2 gap-4 rounded-xl border border-white/[0.08] bg-[#070910] p-3.5">
        <div className="min-w-0">
          <dt className="text-[11px] text-sub">
            Player ({session?.mode === "GTA6_Launch" ? "GTA 6" : session?.mode})
          </dt>
          <dd className="mt-0.5 truncate text-sm font-semibold text-main">
            {session?.player}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-[11px] text-sub">Duration</dt>
          <dd className="mt-0.5 font-mono text-sm font-bold tabular-nums text-main">
            {session?.duration}&nbsp;min
          </dd>
        </div>
      </dl>

      {/* Pre-Paid Receipt Banner (when session already has an early payment recorded) */}
      {isAlreadyPrepaid && (
        <div
          className={`rounded-xl border p-3 ${
            extensionDue > 0
              ? "border-warning/30 bg-warning/[0.06]"
              : "border-available/30 bg-available/[0.06]"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle
                size={16}
                weight="fill"
                aria-hidden="true"
                className={
                  extensionDue > 0 ? "text-warning" : "text-available"
                }
              />
              <span className="text-xs font-semibold text-main">
                Paid Early ({session.paymentType || "Cash"})
              </span>
            </div>
            <span className="font-mono text-xs font-bold tabular-nums text-available">
              {formatINR(storedPaid)}
            </span>
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[11px]">
            {extensionDue > 0 ? (
              <>
                <span className="text-sub">
                  Extended after pre-pay · Balance due
                </span>
                <span className="font-mono font-bold tabular-nums text-warning">
                  +{formatINR(extensionDue)}
                </span>
              </>
            ) : (
              <>
                <span className="text-sub">
                  {storedDiscount > 0
                    ? `Includes ${formatINR(storedDiscount)} discount`
                    : "Settled in full"}
                </span>
                <span className="font-mono font-semibold text-available">
                  ₹0 Due
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Payment Method */}
      <fieldset>
        <legend className="mb-1.5 text-xs font-medium text-main">
          Payment Method
        </legend>
        <div className="grid grid-cols-3 gap-2">
          {PAYMENT_OPTIONS.map(({ value, label, icon: Icon }) => (
            <OptionCard
              key={value}
              name="checkout-payment"
              value={value}
              checked={paymentType === value}
              onChange={() => {
                setPaymentType(value);
                if (value === "Split") {
                  const total = Number(amount) || 0;
                  const half = Math.round(total / 2);
                  setCashAmount(String(half));
                  setUpiAmount(String(total - half));
                }
              }}
            >
              <Icon size={18} aria-hidden="true" className="mb-1" />
              <span className="text-xs font-semibold">{label}</span>
            </OptionCard>
          ))}
        </div>
      </fieldset>

      {/* Final Amount + Quick Discounts */}
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="checkout-amount"
            className="text-xs font-medium text-main"
          >
            {isEarlyPayment ? "Amount Received" : "Final Amount"}
          </label>
          {appliedDiscount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-available/30 bg-available/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-available">
              <Tag size={11} weight="bold" aria-hidden="true" />
              -{formatINR(appliedDiscount)} off
            </span>
          )}
          {appliedExtra > 0 && (
            <span className="inline-flex items-center gap-1 rounded-md border border-primary-cyan/30 bg-primary-cyan/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-primary-cyan">
              +{formatINR(appliedExtra)} extra
            </span>
          )}
        </div>

        <div className="flex h-14 items-center gap-2 rounded-xl border border-white/[0.09] bg-[#070910] px-3.5 transition-colors duration-150 focus-within:border-primary-cyan/60 focus-within:ring-2 focus-within:ring-primary-cyan/20">
          <span aria-hidden="true" className="font-mono text-xl text-sub">
            ₹
          </span>
          <input
            id="checkout-amount"
            name="finalAmount"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            required
            autoComplete="off"
            value={amount}
            onChange={(e) => handleTotalChange(e.target.value)}
            className="w-full bg-transparent font-mono text-2xl font-bold tabular-nums text-available focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          {appliedDiscount > 0 && (
            <span className="shrink-0 font-mono text-xs tabular-nums text-sub line-through">
              {formatINR(estimatedCost)}
            </span>
          )}
        </div>

        {/* Quick Discount Pills */}
        {estimatedCost > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="mr-0.5 font-mono text-[10px] uppercase tracking-wider text-sub">
              Discount
            </span>
            <button
              type="button"
              onClick={() => applyQuickDiscount(0)}
              className={`h-7 cursor-pointer rounded-lg border px-2.5 font-mono text-[11px] font-semibold transition-colors touch-manipulation active:scale-[0.97] ${FOCUS} ${
                appliedDiscount === 0 && validAmount === estimatedCost
                  ? "border-primary-cyan/50 bg-primary-cyan/15 text-primary-cyan"
                  : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.18] hover:text-main"
              }`}
            >
              None
            </button>
            {visibleDiscounts.map((disc) => {
              const active = appliedDiscount === disc;
              return (
                <button
                  key={disc}
                  type="button"
                  onClick={() => applyQuickDiscount(disc)}
                  className={`h-7 cursor-pointer rounded-lg border px-2.5 font-mono text-[11px] font-semibold tabular-nums transition-colors touch-manipulation active:scale-[0.97] ${FOCUS} ${
                    active
                      ? "border-available/50 bg-available/15 text-available"
                      : "border-white/[0.08] bg-[#070910] text-sub hover:border-white/[0.18] hover:text-main"
                  }`}
                >
                  -₹{disc}
                </button>
              );
            })}
          </div>
        )}

        <p className="mt-1.5 text-[11px] text-sub">
          {isEarlyPayment
            ? `Estimated ${formatINR(estimatedCost)}. Timer stays running after recording payment.`
            : `Estimated ${formatINR(estimatedCost)}. Enter any custom amount or discount above.`}
        </p>
      </div>

      {/* Split Breakdown */}
      {paymentType === "Split" && (
        <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#070910] p-3">
          <h4 className="font-mono text-[10px] font-semibold uppercase tracking-wider text-primary-cyan">
            Split Breakdown
          </h4>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[11px] text-sub">
                Cash (₹)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={cashAmount}
                onChange={(e) => handleCashChange(e.target.value)}
                className="h-9 w-full rounded-lg border border-white/[0.09] bg-[#0b0e17] px-2.5 font-mono text-xs font-bold tabular-nums text-main focus:border-primary-cyan/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-sub">
                UPI / GPay (₹)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={upiAmount}
                readOnly
                className="h-9 w-full rounded-lg border border-white/[0.06] bg-[#0b0e17]/50 px-2.5 font-mono text-xs font-bold tabular-nums text-main/80 focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}
    </form>
  );
}

export default function CheckoutModal({
  screen,
  isOpen,
  onClose,
  onConfirm,
  mode = "checkout",
  modalKey = 0,
}) {
  const [submitting, setSubmitting] = useState(false);

  const session = screen?.activeSession;
  const screenIdentifier = screen?.screenId || screen?.id || screen?._id;
  const isEarlyPayment = mode === "early_payment";
  const isAlreadyPrepaid = Boolean(session?.isPrepaid);
  const estimatedCost = Number(session?.estimatedCost || 0);
  const storedPaid = Number(session?.paidAmount || 0);
  const storedDiscount = Number(session?.discountAmount || 0);
  const extensionDue = isAlreadyPrepaid
    ? Math.max(0, estimatedCost - (storedPaid + storedDiscount))
    : 0;

  const title = isEarlyPayment
    ? isAlreadyPrepaid
      ? "Update Early Payment"
      : "Record Early Payment"
    : "Checkout Session";

  const description = isEarlyPayment
    ? `${screen?.name || "Station"} · Timer keeps running`
    : screen?.name;

  const ctaLabel = submitting
    ? isEarlyPayment
      ? "Saving Payment..."
      : "Completing..."
    : isEarlyPayment
    ? isAlreadyPrepaid
      ? "Update Early Payment"
      : "Confirm Payment Received"
    : isAlreadyPrepaid && extensionDue === 0
    ? "End Session & Log"
    : "Complete Checkout";

  const handleConfirm = async (payload) => {
    try {
      setSubmitting(true);
      await onConfirm(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Sheet
      isOpen={isOpen && !!session}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <button
          type="submit"
          form="checkout-form"
          disabled={submitting}
          className={
            isEarlyPayment
              ? `flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-available text-xs font-bold text-[#05070E] shadow-[0_1px_0_0_rgba(255,255,255,0.28)_inset] cursor-pointer touch-manipulation transition-[filter,transform,opacity] duration-150 hover:brightness-110 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS} focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b0e17]`
              : PRIMARY_BTN
          }
        >
          {(isEarlyPayment || (isAlreadyPrepaid && extensionDue === 0)) && (
            <CheckCircle size={15} weight="bold" aria-hidden="true" />
          )}
          {ctaLabel}
        </button>
      }
    >
      {isOpen && session && (
        <CheckoutForm
          key={`${mode}-${screenIdentifier ?? "none"}-${modalKey}`}
          screen={screen}
          mode={mode}
          onConfirm={handleConfirm}
          submitting={submitting}
        />
      )}
    </Sheet>
  );
}
