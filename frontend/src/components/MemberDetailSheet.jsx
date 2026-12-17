import { useState } from "react";
import { motion } from "motion/react";
import {
  Calendar,
  Edit3,
  IndianRupee,
  Loader2,
  MessageCircle,
  Phone,
  Power,
  ReceiptIndianRupee,
  Trash2,
} from "lucide-react";
import { useGymStore } from "../store/useGymStore";
import {
  buildWhatsAppReminderUrl,
  cleanIndianPhone,
  formatDate,
  formatINR,
  formatShortDate,
  getMemberDueStatus,
} from "../utils/formatters";
import BottomSheet from "./BottomSheet";

export default function MemberDetailSheet() {
  const selectedMemberId = useGymStore((s) => s.selectedMemberId);
  const member = useGymStore((s) => s.selectedMemberDetail);
  const payments = useGymStore((s) => s.selectedMemberPayments);
  const isLoadingDetail = useGymStore((s) => s.isLoadingDetail);
  const isSubmitting = useGymStore((s) => s.isSubmitting);

  const closeMemberDetail = useGymStore((s) => s.closeMemberDetail);
  const openRecordPayment = useGymStore((s) => s.openRecordPayment);
  const openEditMember = useGymStore((s) => s.openEditMember);
  const toggleMemberStatus = useGymStore((s) => s.toggleMemberStatus);
  const deleteMember = useGymStore((s) => s.deleteMember);

  const isOpen = Boolean(selectedMemberId);

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={closeMemberDetail}
      title={member?.name || "Member Details"}
      subtitle={
        member ? `+91 ${cleanIndianPhone(member.phone)}` : "Loading profile..."
      }
    >
      {isOpen && (
        <MemberDetailBody
          key={selectedMemberId}
          member={member}
          payments={payments}
          isLoadingDetail={isLoadingDetail}
          isSubmitting={isSubmitting}
          onRecordPayment={() => {
            if (!member) return;
            const mode =
              (member.balanceDue || 0) > 0 &&
              getMemberDueStatus(member).type === "partial"
                ? "balance"
                : "renewal";
            openRecordPayment(member._id, mode);
          }}
          onEdit={() => member && openEditMember(member)}
          onToggleStatus={() => member && toggleMemberStatus(member)}
          onDelete={() => member && deleteMember(member._id)}
        />
      )}
    </BottomSheet>
  );
}

function MemberDetailBody({
  member,
  payments,
  isLoadingDetail,
  isSubmitting,
  onRecordPayment,
  onEdit,
  onToggleStatus,
  onDelete,
}) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!member) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-zinc-400 gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
        <p className="text-xs">Loading member details...</p>
      </div>
    );
  }

  const dueStatus = getMemberDueStatus(member);
  const isInactive = member.status === "inactive";
  const hasBalance = (member.balanceDue || 0) > 0;

  let badgeStyle = "bg-emerald-500/15 border-emerald-500/30 text-emerald-300";
  if (dueStatus.type === "overdue" || dueStatus.type === "partial") {
    badgeStyle = "bg-rose-500/15 border-rose-500/30 text-rose-300";
  } else if (dueStatus.type === "expiring") {
    badgeStyle = "bg-amber-500/15 border-amber-500/30 text-amber-300";
  } else if (isInactive) {
    badgeStyle = "bg-zinc-800 border-zinc-700 text-zinc-400";
  }

  return (
    <div className="space-y-5">
      {/* Status & Quick Contact Strip */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span
          className={`text-xs font-semibold px-3 py-1 rounded-full border ${badgeStyle}`}
        >
          {dueStatus.label}
        </span>

        <div className="flex items-center gap-2">
          <a
            href={`tel:+91${cleanIndianPhone(member.phone)}`}
            className="h-8 px-3 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-medium flex items-center gap-1.5 hover:bg-zinc-700 transition-colors"
          >
            <Phone className="w-3.5 h-3.5 text-amber-400" />
            Call
          </a>
          <a
            href={buildWhatsAppReminderUrl(member)}
            target="_blank"
            rel="noopener noreferrer"
            className="h-8 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-medium flex items-center gap-1.5 hover:bg-emerald-500/20 transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp
          </a>
        </div>
      </div>

      {/* Membership Overview Grid */}
      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3">
          <p className="text-[11px] text-zinc-500">Next Due Date</p>
          <p className="text-sm font-semibold text-white mt-0.5">
            {formatDate(member.nextDueDate)}
          </p>
        </div>

        <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3">
          <p className="text-[11px] text-zinc-500">Balance Due</p>
          <p
            className={`text-sm font-bold mt-0.5 tabular-nums ${
              hasBalance ? "text-rose-400" : "text-emerald-400"
            }`}
          >
            {hasBalance ? formatINR(member.balanceDue) : "₹0 (Clear)"}
          </p>
        </div>

        <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3">
          <p className="text-[11px] text-zinc-500">Current Plan</p>
          <p className="text-sm font-semibold text-white mt-0.5">
            {member.planMonths} {member.planMonths === 1 ? "Month" : "Months"}
          </p>
        </div>

        <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3">
          <p className="text-[11px] text-zinc-500">Joined On</p>
          <p className="text-sm font-semibold text-white mt-0.5">
            {formatDate(member.joinDate)}
          </p>
        </div>
      </div>

      {member.notes && (
        <div className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3">
          <p className="text-[11px] text-zinc-500 uppercase tracking-wider font-medium">
            Notes
          </p>
          <p className="text-xs text-zinc-300 mt-1 leading-relaxed">
            {member.notes}
          </p>
        </div>
      )}

      {/* Primary & Secondary Actions */}
      <div className="space-y-2">
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onRecordPayment}
          className="w-full h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-amber-500/15 transition-colors"
        >
          <IndianRupee className="w-4 h-4" strokeWidth={2.5} />
          Record Payment
        </motion.button>

        <div className="grid grid-cols-2 gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onEdit}
            className="h-10 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-amber-400" />
            Edit / Extend Date
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            disabled={isSubmitting}
            onClick={onToggleStatus}
            className={`h-10 rounded-xl border font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 ${
              isInactive
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20"
                : "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <Power className="w-3.5 h-3.5" />
            {isInactive ? "Mark Active" : "Mark Inactive"}
          </motion.button>
        </div>
      </div>

      {/* Payment History Section */}
      <div className="space-y-2.5 pt-2 border-t border-zinc-800/80">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
            <ReceiptIndianRupee className="w-3.5 h-3.5 text-amber-400" />
            Payment History
          </h3>
          <span className="text-[11px] text-zinc-500 tabular-nums">
            {payments.length} record{payments.length === 1 ? "" : "s"}
          </span>
        </div>

        {isLoadingDetail ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-amber-400" />
          </div>
        ) : payments.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4 text-center rounded-xl bg-zinc-950/50 border border-zinc-800/60">
            No payments recorded for this member yet.
          </p>
        ) : (
          <div className="space-y-2">
            {payments.map((p) => (
              <div
                key={p._id}
                className="rounded-xl bg-zinc-950/70 border border-zinc-800/80 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">
                      {p.paymentMode}
                    </span>
                    <span className="text-[11px] text-zinc-500 flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {formatDate(p.paymentDate)}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5 truncate">
                    {p.periodStart && p.periodEnd
                      ? `Plan: ${formatShortDate(p.periodStart)} – ${formatShortDate(p.periodEnd)}`
                      : p.notes || "Balance clearance"}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-emerald-400 tabular-nums">
                    {formatINR(p.amountPaid)}
                  </p>
                  {p.balanceRemaining > 0 && (
                    <p className="text-[10px] text-rose-400 tabular-nums">
                      Bal: {formatINR(p.balanceRemaining)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Member with Inline Confirmation */}
      <div className="pt-2 border-t border-zinc-800/80">
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="w-full h-10 rounded-xl text-rose-400 hover:bg-rose-500/10 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Member
          </button>
        ) : (
          <div className="rounded-xl bg-rose-950/40 border border-rose-500/30 p-3 space-y-2.5">
            <p className="text-xs text-rose-200 text-center">
              Delete <strong>{member.name}</strong> and all payment logs? This
              cannot be undone.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="h-9 rounded-lg bg-zinc-800 text-zinc-200 text-xs font-semibold"
              >
                Cancel
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.96 }}
                disabled={isSubmitting}
                onClick={onDelete}
                className="h-9 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  "Confirm Delete"
                )}
              </motion.button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
