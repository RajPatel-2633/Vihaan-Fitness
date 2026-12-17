import { useState } from "react";
import { motion } from "motion/react";
import { Check, Loader2 } from "lucide-react";
import { useGymStore } from "../store/useGymStore";
import { addMonthsToDate, toDateInputValue } from "../utils/formatters";
import BottomSheet from "./BottomSheet";

const PLAN_OPTIONS = [1, 3, 6, 12];

export default function EditMemberModal() {
  const editingMember = useGymStore((s) => s.editingMember);
  const closeEditMember = useGymStore((s) => s.closeEditMember);

  return (
    <BottomSheet
      isOpen={Boolean(editingMember)}
      onClose={closeEditMember}
      title="Edit Member"
      subtitle={editingMember ? `Updating ${editingMember.name}` : ""}
    >
      {editingMember && (
        <EditMemberForm key={editingMember._id} member={editingMember} />
      )}
    </BottomSheet>
  );
}

function EditMemberForm({ member }) {
  const updateMember = useGymStore((s) => s.updateMember);
  const isSubmitting = useGymStore((s) => s.isSubmitting);

  const [name, setName] = useState(member.name || "");
  const [phone, setPhone] = useState(member.phone || "");
  const [planMonths, setPlanMonths] = useState(member.planMonths || 1);
  const [nextDueDate, setNextDueDate] = useState(
    toDateInputValue(member.nextDueDate)
  );
  const [balanceDue, setBalanceDue] = useState(String(member.balanceDue ?? 0));
  const [status, setStatus] = useState(member.status || "active");
  const [notes, setNotes] = useState(member.notes || "");

  const extendDays = (days) => {
    const base = nextDueDate ? new Date(nextDueDate) : new Date();
    base.setDate(base.getDate() + days);
    setNextDueDate(toDateInputValue(base));
  };

  const extendMonths = (months) => {
    const base = nextDueDate ? new Date(nextDueDate) : new Date();
    setNextDueDate(toDateInputValue(addMonthsToDate(base, months)));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    await updateMember(member._id, {
      name: name.trim(),
      phone: phone.replace(/\D/g, "").slice(-10) || phone.trim(),
      planMonths: Number(planMonths) || 1,
      nextDueDate,
      balanceDue: Math.max(0, Number(balanceDue) || 0),
      status,
      notes: notes.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1">
          Full Name
        </label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-500/60"
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1">
          Phone Number
        </label>
        <input
          type="tel"
          inputMode="numeric"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
          className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-500/60 tabular-nums"
        />
      </div>

      {/* Plan Duration */}
      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1.5">
          Plan Duration
        </label>
        <div className="grid grid-cols-4 gap-2">
          {PLAN_OPTIONS.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setPlanMonths(m)}
              className={`h-9 rounded-xl text-xs font-semibold border transition-colors ${
                planMonths === m
                  ? "bg-amber-500 text-zinc-950 border-amber-400"
                  : "bg-zinc-950 text-zinc-300 border-zinc-800"
              }`}
            >
              {m} {m === 1 ? "Mo" : "Mos"}
            </button>
          ))}
        </div>
      </div>

      {/* Next Due Date + Quick Extend */}
      <div className="space-y-2">
        <label className="block text-xs font-medium text-zinc-400">
          Next Due Date
        </label>
        <input
          type="date"
          required
          value={nextDueDate}
          onChange={(e) => setNextDueDate(e.target.value)}
          className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-500/60"
        />
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-zinc-500">Quick extend:</span>
          <button
            type="button"
            onClick={() => extendDays(7)}
            className="px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
          >
            +7 Days
          </button>
          <button
            type="button"
            onClick={() => extendMonths(1)}
            className="px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
          >
            +1 Month
          </button>
          <button
            type="button"
            onClick={() => extendMonths(3)}
            className="px-2.5 py-1 rounded-lg bg-zinc-800 border border-zinc-700 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
          >
            +3 Months
          </button>
        </div>
      </div>

      {/* Balance Due & Status */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1">
            Balance Due (₹)
          </label>
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={balanceDue}
            onChange={(e) => setBalanceDue(e.target.value)}
            className="w-full h-11 px-3.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-500/60 tabular-nums"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-400 mb-1">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full h-11 px-3 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-500/60"
          >
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-zinc-400 mb-1">
          Notes
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:outline-none focus:border-amber-500/60 resize-none"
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
            <Check className="w-4 h-4" strokeWidth={2.5} />
            Save Changes
          </>
        )}
      </motion.button>
    </form>
  );
}
