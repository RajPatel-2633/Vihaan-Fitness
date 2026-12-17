import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { CalendarCheck, IndianRupee, Loader2 } from "lucide-react";
import { useGymStore } from "../store/useGymStore";
import {
  addMonthsToDate,
  cleanIndianPhone,
  formatDate,
  formatINR,
  toDateInputValue,
} from "../utils/formatters";
import BottomSheet from "./BottomSheet";

const PLAN_OPTIONS = [1, 3, 6, 12];
const PAYMENT_MODES = ["UPI", "Cash", "Card", "Other"];

const SUGGESTED_FEES = {
  1: 1500,
  3: 4500,
  6: 8000,
  12: 14000,
};

export default function RecordPaymentModal() {
  const paymentModal = useGymStore((s) => s.paymentModal);
  const closeRecordPayment = useGymStore((s) => s.closeRecordPayment);
  const members = useGymStore((s) => s.members);

  const preselected = members.find((m) => m._id === paymentModal.memberId);

  return (
    <BottomSheet
      isOpen={paymentModal.isOpen}
      onClose={closeRecordPayment}
      title="Record Payment"
      subtitle={
        preselected
          ? `${preselected.name} • +91 ${cleanIndianPhone(preselected.phone)}`
          : "Select a member & log fee payment"
      }
    >
      {paymentModal.isOpen && (
        <RecordPaymentForm
          key={`${paymentModal.memberId || "picker"}-${paymentModal.defaultMode}`}
          initialMemberId={paymentModal.memberId}
          defaultMode={paymentModal.defaultMode}
        />
      )}
    </BottomSheet>
  );
}

function RecordPaymentForm({ initialMemberId, defaultMode }) {
  const members = useGymStore((s) => s.members);
  const recordPayment = useGymStore((s) => s.recordPayment);
  const isSubmitting = useGymStore((s) => s.isSubmitting);

  const activeFirstMembers = useMemo(
    () =>
      [...members].sort((a, b) => {
        if (a.status !== b.status) return a.status === "active" ? -1 : 1;
        return a.name.localeCompare(b.name);
      }),
    [members]
  );

  const [memberId, setMemberId] = useState(
    initialMemberId || activeFirstMembers[0]?._id || ""
  );
  const selectedMember = useMemo(
    () => members.find((m) => m._id === memberId) || null,
    [members, memberId]
  );

  const [isRenewal, setIsRenewal] = useState(defaultMode !== "balance");

  const defaultMonths = selectedMember?.planMonths || 1;
  const [planMonths, setPlanMonths] = useState(defaultMonths);
  const [totalFee, setTotalFee] = useState(
    String(SUGGESTED_FEES[defaultMonths] || 1500)
  );
  const [amountPaid, setAmountPaid] = useState(
    defaultMode === "balance"
      ? String(selectedMember?.balanceDue || 0)
      : String(SUGGESTED_FEES[defaultMonths] || 1500)
  );
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [paymentDate, setPaymentDate] = useState(toDateInputValue(new Date()));
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  const handleMemberChange = (nextId) => {
    setMemberId(nextId);
    const m = members.find((item) => item._id === nextId);
    if (!m) return;
    if (isRenewal) {
      const mMonths = m.planMonths || 1;
      const suggested = SUGGESTED_FEES[mMonths] || 1500;
      setPlanMonths(mMonths);
      setTotalFee(String(suggested));
      setAmountPaid(String(suggested));
    } else {
      setAmountPaid(String(m.balanceDue || 0));
    }
  };

  const handleModeSwitch = (renewalMode) => {
    setIsRenewal(renewalMode);
    setError("");
    if (renewalMode) {
      const mMonths = selectedMember?.planMonths || planMonths || 1;
      const suggested = SUGGESTED_FEES[mMonths] || 1500;
      setPlanMonths(mMonths);
      setTotalFee(String(suggested));
      setAmountPaid(String(suggested));
    } else {
      setAmountPaid(String(selectedMember?.balanceDue || 0));
    }
  };

  const handlePlanSelect = (months) => {
    setPlanMonths(months);
    const suggested = SUGGESTED_FEES[months] || 1500;
    setTotalFee(String(suggested));
    setAmountPaid(String(suggested));
  };

  const numericFee = Math.max(0, Number(totalFee) || 0);
  const numericPaid = Math.max(0, Number(amountPaid) || 0);
  const currentBalanceDue = selectedMember?.balanceDue || 0;

  const liveBalanceRemaining = isRenewal
    ? Math.max(0, numericFee - numericPaid)
    : Math.max(0, currentBalanceDue - numericPaid);

  const previewNewDueDate = useMemo(() => {
    if (!selectedMember || !isRenewal) return null;
    const payDateObj = paymentDate ? new Date(paymentDate) : new Date();
    const currentDueObj = selectedMember.nextDueDate
      ? new Date(selectedMember.nextDueDate)
      : null;
    const baseDate =
      currentDueObj && currentDueObj > payDateObj ? currentDueObj : payDateObj;
    return addMonthsToDate(baseDate, planMonths);
  }, [selectedMember, isRenewal, paymentDate, planMonths]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!memberId) {
      setError("Please select a member.");
      return;
    }
    if (amountPaid === "" || Number(amountPaid) < 0) {
      setError("Please enter a valid amount paid.");
      return;
    }
    if (isRenewal && (totalFee === "" || Number(totalFee) < 0)) {
      setError("Please enter the total plan fee.");
      return;
    }
    if (!isRenewal && Number(amountPaid) <= 0) {
      setError("Enter an amount greater than ₹0 to clear balance.");
      return;
    }

    await recordPayment({
      memberId,
      totalFee: isRenewal ? numericFee : currentBalanceDue,
      amountPaid: numericPaid,
      paymentMode,
      paymentDate,
      planMonths: isRenewal ? planMonths : undefined,
      isRenewal,
      notes: notes.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Mode Toggle */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-950 border border-zinc-800">
        <button
          type="button"
          onClick={() => handleModeSwitch(true)}
          className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
            isRenewal
              ? "bg-amber-500 text-zinc-950 shadow-sm"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          New Renewal
        </button>
        <button
          type="button"
          onClick={() => handleModeSwitch(false)}
          className={`h-9 rounded-lg text-xs font-semibold transition-colors ${
            !isRenewal
              ? "bg-amber-500 text-zinc-950 shadow-sm"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          Clear Pending Balance
        </button>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-200">
          {error}
        </div>
      )}

      {/* Member Selector (if not locked or allows switching) */}
      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1">
          Member
        </label>
        <select
          value={memberId}
          onChange={(e) => handleMemberChange(e.target.value)}
          className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-500/60"
        >
          {activeFirstMembers.map((m) => (
            <option key={m._id} value={m._id}>
              {m.name} ({cleanIndianPhone(m.phone)})
              {m.balanceDue > 0 ? ` — Bal ${formatINR(m.balanceDue)}` : ""}
            </option>
          ))}
        </select>
      </div>

      {isRenewal ? (
        <>
          {/* Plan Months Quick Chips */}
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">
              Renewal Plan
            </label>
            <div className="grid grid-cols-4 gap-2">
              {PLAN_OPTIONS.map((m) => (
                <motion.button
                  key={m}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => handlePlanSelect(m)}
                  className={`h-10 rounded-xl text-xs font-semibold border transition-colors ${
                    planMonths === m
                      ? "bg-amber-500 text-zinc-950 border-amber-400"
                      : "bg-zinc-950 text-zinc-300 border-zinc-800"
                  }`}
                >
                  {m} {m === 1 ? "Mo" : "Mos"}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Fee Inputs */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Total Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                required
                inputMode="numeric"
                value={totalFee}
                onChange={(e) => setTotalFee(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-500/60 tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">
                Amount Paid (₹)
              </label>
              <input
                type="number"
                min="0"
                required
                inputMode="numeric"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-500/60 tabular-nums"
              />
            </div>
          </div>

          {/* Live Renewal Preview Banner */}
          <div className="rounded-xl bg-zinc-950/80 border border-zinc-800 p-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-zinc-500 flex items-center gap-1">
                <CalendarCheck className="w-3.5 h-3.5 text-amber-400" />
                New Next Due Date
              </p>
              <p className="text-sm font-semibold text-white mt-0.5">
                {previewNewDueDate ? formatDate(previewNewDueDate) : "—"}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-zinc-500">Cycle Balance</p>
              <p
                className={`text-sm font-bold mt-0.5 tabular-nums ${
                  liveBalanceRemaining > 0
                    ? "text-rose-400"
                    : "text-emerald-400"
                }`}
              >
                {formatINR(liveBalanceRemaining)}
              </p>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Clear Pending Balance Box */}
          <div className="rounded-xl bg-zinc-950/80 border border-zinc-800 p-3.5 flex items-center justify-between">
            <div>
              <p className="text-[11px] text-zinc-500 uppercase tracking-wider">
                Current Balance Due
              </p>
              <p
                className={`text-xl font-bold mt-0.5 tabular-nums ${
                  currentBalanceDue > 0 ? "text-rose-400" : "text-emerald-400"
                }`}
              >
                {formatINR(currentBalanceDue)}
              </p>
            </div>
            {currentBalanceDue > 0 && (
              <button
                type="button"
                onClick={() => setAmountPaid(String(currentBalanceDue))}
                className="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold"
              >
                Pay Full
              </button>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-zinc-400">
                Amount Paid Toward Balance (₹)
              </label>
              <span className="text-[11px] text-zinc-400 tabular-nums">
                Remaining:{" "}
                <strong
                  className={
                    liveBalanceRemaining > 0
                      ? "text-rose-400"
                      : "text-emerald-400"
                  }
                >
                  {formatINR(liveBalanceRemaining)}
                </strong>
              </span>
            </div>
            <input
              type="number"
              min="0"
              required
              inputMode="numeric"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-500/60 tabular-nums"
            />
            <p className="text-[11px] text-zinc-500 mt-1.5">
              Next due date remains{" "}
              <span className="text-zinc-300">
                {selectedMember ? formatDate(selectedMember.nextDueDate) : "—"}
              </span>
              .
            </p>
          </div>
        </>
      )}

      {/* Payment Mode & Date */}
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1.5">
            Payment Mode
          </label>
          <div className="grid grid-cols-4 gap-2">
            {PAYMENT_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPaymentMode(mode)}
                className={`h-9 rounded-xl text-xs font-semibold border transition-colors ${
                  paymentMode === mode
                    ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
                    : "bg-zinc-950 border-zinc-800 text-zinc-400"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Payment Date
            </label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500/60"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. GPay ref"
              className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/60"
            />
          </div>
        </div>
      </div>

      <motion.button
        type="submit"
        whileTap={{ scale: 0.97 }}
        disabled={isSubmitting}
        className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 transition-colors disabled:opacity-50"
      >
        {isSubmitting ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <>
            <IndianRupee className="w-4 h-4" strokeWidth={2.5} />
            Confirm Payment ({formatINR(numericPaid)})
          </>
        )}
      </motion.button>
    </form>
  );
}
