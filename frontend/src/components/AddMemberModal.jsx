import { useState } from "react";
import { motion } from "motion/react";
import { Loader2, UserPlus } from "lucide-react";
import { useGymStore } from "../store/useGymStore";
import {
  addMonthsToDate,
  formatINR,
  toDateInputValue,
} from "../utils/formatters";
import BottomSheet from "./BottomSheet";

const PLAN_OPTIONS = [1, 3, 6, 12];
const PAYMENT_MODES = ["Cash", "UPI", "Card", "Other"];

export default function AddMemberModal() {
  const isAddMemberOpen = useGymStore((s) => s.isAddMemberOpen);
  const closeAddMember = useGymStore((s) => s.closeAddMember);

  return (
    <BottomSheet
      isOpen={isAddMemberOpen}
      onClose={closeAddMember}
      title="Add New Member"
      subtitle="Register member & optional initial fee"
    >
      {isAddMemberOpen && <AddMemberForm />}
    </BottomSheet>
  );
}

function AddMemberForm() {
  const addMember = useGymStore((s) => s.addMember);
  const isSubmitting = useGymStore((s) => s.isSubmitting);

  const todayStr = toDateInputValue(new Date());

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [joinDate, setJoinDate] = useState(todayStr);
  const [planMonths, setPlanMonths] = useState(1);
  const [nextDueDate, setNextDueDate] = useState(() =>
    toDateInputValue(addMonthsToDate(new Date(), 1))
  );
  const [dueOverridden, setDueOverridden] = useState(false);

  const [totalFee, setTotalFee] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentMode, setPaymentMode] = useState("UPI");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");

  const handleJoinDateChange = (val) => {
    setJoinDate(val);
    if (!dueOverridden && val) {
      setNextDueDate(toDateInputValue(addMonthsToDate(val, planMonths)));
    }
  };

  const handlePlanChange = (months) => {
    setPlanMonths(months);
    if (!dueOverridden && joinDate) {
      setNextDueDate(toDateInputValue(addMonthsToDate(joinDate, months)));
    }
  };

  const handleDueDateChange = (val) => {
    setDueOverridden(true);
    setNextDueDate(val);
  };

  const numericFee = totalFee !== "" ? Math.max(0, Number(totalFee) || 0) : 0;
  const numericPaid =
    amountPaid !== "" ? Math.max(0, Number(amountPaid) || 0) : 0;
  const previewBalance =
    totalFee !== "" ? Math.max(0, numericFee - numericPaid) : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (!name.trim()) {
      setFormError("Please enter member's full name.");
      return;
    }
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10) {
      setFormError("Please enter a valid 10-digit phone number.");
      return;
    }

    await addMember({
      name: name.trim(),
      phone: digits.slice(-10),
      joinDate,
      planMonths,
      nextDueDate,
      totalFee: totalFee === "" ? undefined : numericFee,
      amountPaid: totalFee === "" ? 0 : numericPaid,
      paymentMode,
      notes: notes.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {formError && (
        <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-200">
          {formError}
        </div>
      )}

      {/* Name & Phone */}
      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Rohit Deshpande"
            className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/60"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1">
            Phone Number (WhatsApp) *
          </label>
          <div className="flex items-center h-11 rounded-xl bg-zinc-950 border border-zinc-800 focus-within:border-amber-500/60 overflow-hidden">
            <span className="px-3 text-xs font-semibold text-zinc-400 border-r border-zinc-800 h-full flex items-center bg-zinc-900/60">
              +91
            </span>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
              placeholder="98XXXXXXXX"
              className="flex-1 h-full px-3 bg-transparent text-sm text-white placeholder:text-zinc-600 focus:outline-none tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Plan Duration Quick Chips */}
      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1.5">
          Plan Duration
        </label>
        <div className="grid grid-cols-4 gap-2">
          {PLAN_OPTIONS.map((months) => {
            const active = planMonths === months;
            return (
              <motion.button
                key={months}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => handlePlanChange(months)}
                className={`h-10 rounded-xl text-xs font-semibold border transition-colors ${
                  active
                    ? "bg-amber-500 text-zinc-950 border-amber-400"
                    : "bg-zinc-950 text-zinc-300 border-zinc-800 hover:border-zinc-700"
                }`}
              >
                {months} {months === 1 ? "Mo" : "Mos"}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Dates */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1">
            Join Date
          </label>
          <input
            type="date"
            value={joinDate}
            onChange={(e) => handleJoinDateChange(e.target.value)}
            className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500/60"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1">
            Next Due Date
          </label>
          <input
            type="date"
            value={nextDueDate}
            onChange={(e) => handleDueDateChange(e.target.value)}
            className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:outline-none focus:border-amber-500/60"
          />
        </div>
      </div>

      {/* Optional Initial Fee Section */}
      <div className="rounded-2xl bg-zinc-950/70 border border-zinc-800 p-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-zinc-200">
            Initial Fee (Optional)
          </span>
          {totalFee !== "" && (
            <span
              className={`text-[11px] font-semibold tabular-nums ${
                previewBalance > 0 ? "text-rose-400" : "text-emerald-400"
              }`}
            >
              Balance Due: {formatINR(previewBalance)}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-zinc-500 mb-1">
              Total Fee (₹)
            </label>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={totalFee}
              onChange={(e) => setTotalFee(e.target.value)}
              placeholder="e.g. 1500"
              className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/60 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] text-zinc-500 mb-1">
              Amount Paid (₹)
            </label>
            <input
              type="number"
              min="0"
              inputMode="numeric"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              placeholder="e.g. 1500"
              className="w-full h-10 px-3 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/60 tabular-nums"
            />
          </div>
        </div>

        {totalFee !== "" && (
          <div className="grid grid-cols-4 gap-1.5 pt-1">
            {PAYMENT_MODES.map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPaymentMode(mode)}
                className={`h-8 rounded-lg text-[11px] font-semibold border transition-colors ${
                  paymentMode === mode
                    ? "bg-amber-500/20 border-amber-500/50 text-amber-300"
                    : "bg-zinc-900 border-zinc-800 text-zinc-400"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Notes */}
      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1">
          Notes (Optional)
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Batch timing, fitness goal, or installment note..."
          className="w-full p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-amber-500/60 resize-none"
        />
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
            <UserPlus className="w-4 h-4" strokeWidth={2.4} />
            Save Member
          </>
        )}
      </motion.button>
    </form>
  );
}
