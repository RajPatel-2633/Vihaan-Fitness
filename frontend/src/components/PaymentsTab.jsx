import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Calendar,
  CreditCard,
  IndianRupee,
  ReceiptIndianRupee,
  Smartphone,
  Wallet,
} from "lucide-react";
import { useGymStore } from "../store/useGymStore";
import {
  formatDate,
  formatINR,
  formatShortDate,
} from "../utils/formatters";

const MODE_FILTERS = ["All", "UPI", "Cash", "Card", "Other"];

const MODE_BADGE_STYLES = {
  UPI: "bg-amber-500/15 border-amber-500/30 text-amber-300",
  Cash: "bg-emerald-500/15 border-emerald-500/30 text-emerald-300",
  Card: "bg-sky-500/15 border-sky-500/30 text-sky-300",
  Other: "bg-zinc-800 border-zinc-700 text-zinc-300",
};

export default function PaymentsTab() {
  const [modeFilter, setModeFilter] = useState("All");

  const payments = useGymStore((s) => s.payments);
  const openMemberDetail = useGymStore((s) => s.openMemberDetail);
  const openRecordPayment = useGymStore((s) => s.openRecordPayment);

  const filteredPayments = useMemo(() => {
    const sorted = [...payments].sort(
      (a, b) => new Date(b.paymentDate) - new Date(a.paymentDate)
    );
    if (modeFilter === "All") return sorted;
    return sorted.filter((p) => p.paymentMode === modeFilter);
  }, [payments, modeFilter]);

  const totalDisplayed = useMemo(
    () =>
      filteredPayments.reduce(
        (sum, p) => sum + (Number(p.amountPaid) || 0),
        0
      ),
    [filteredPayments]
  );

  return (
    <div className="space-y-4">
      {/* Ledger Header Card */}
      <div className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
            {modeFilter === "All"
              ? "Total Logged Collections"
              : `${modeFilter} Collections`}
          </p>
          <p className="text-2xl font-bold text-white mt-0.5 tabular-nums">
            {formatINR(totalDisplayed)}
          </p>
          <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
            {filteredPayments.length} transaction
            {filteredPayments.length === 1 ? "" : "s"}
          </p>
        </div>

        <motion.button
          type="button"
          whileTap={{ scale: 0.96 }}
          onClick={() => openRecordPayment(null, "renewal")}
          className="h-10 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 shrink-0 shadow-sm shadow-amber-500/20 transition-colors"
        >
          <IndianRupee className="w-3.5 h-3.5" strokeWidth={2.5} />
          Record Fee
        </motion.button>
      </div>

      {/* Mode Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
        {MODE_FILTERS.map((mode) => {
          const active = modeFilter === mode;
          return (
            <motion.button
              key={mode}
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setModeFilter(mode)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors shrink-0 ${
                active
                  ? "bg-amber-500 text-zinc-950 border-amber-400"
                  : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200"
              }`}
            >
              {mode}
            </motion.button>
          );
        })}
      </div>

      {/* Payment Ledger List */}
      {filteredPayments.length === 0 ? (
        <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-8 text-center">
          <div className="w-12 h-12 rounded-2xl bg-zinc-800 text-zinc-400 flex items-center justify-center mx-auto mb-3">
            <ReceiptIndianRupee className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-white">No payments found</p>
          <p className="text-xs text-zinc-400 mt-1">
            Tap &ldquo;Record Fee&rdquo; to log a membership payment.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredPayments.map((payment, index) => {
            const memberObj =
              typeof payment.memberId === "object" ? payment.memberId : null;
            const memberId = memberObj?._id || payment.memberId;
            const memberName = memberObj?.name || "Member";
            const hasRemaining = (payment.balanceRemaining || 0) > 0;
            const modeClass =
              MODE_BADGE_STYLES[payment.paymentMode] || MODE_BADGE_STYLES.Other;

            return (
              <motion.div
                key={payment._id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(index * 0.03, 0.24),
                }}
                onClick={() => memberId && openMemberDetail(memberId)}
                className="rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 p-3.5 space-y-2.5 cursor-pointer transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {memberName}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-xs text-zinc-400">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-zinc-500" />
                        {formatDate(payment.paymentDate)}
                      </span>
                      {payment.periodStart && payment.periodEnd ? (
                        <span className="text-zinc-500 truncate">
                          • {formatShortDate(payment.periodStart)} –{" "}
                          {formatShortDate(payment.periodEnd)}
                        </span>
                      ) : (
                        <span className="text-zinc-500">• Balance Payment</span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-base font-bold text-emerald-400 tabular-nums">
                      +{formatINR(payment.amountPaid)}
                    </p>
                    {hasRemaining ? (
                      <p className="text-[11px] font-medium text-rose-400 tabular-nums">
                        Bal: {formatINR(payment.balanceRemaining)}
                      </p>
                    ) : (
                      <p className="text-[11px] text-zinc-500">Settled</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/70">
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border ${modeClass}`}
                  >
                    <ModeIcon mode={payment.paymentMode} />
                    {payment.paymentMode}
                  </span>

                  {payment.notes && (
                    <p className="text-[11px] text-zinc-400 truncate max-w-[220px]">
                      {payment.notes}
                    </p>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ModeIcon({ mode }) {
  if (mode === "UPI") return <Smartphone className="w-2.5 h-2.5" />;
  if (mode === "Card") return <CreditCard className="w-2.5 h-2.5" />;
  return <Wallet className="w-2.5 h-2.5" />;
}
