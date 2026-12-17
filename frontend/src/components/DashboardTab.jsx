import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  IndianRupee,
  MessageCircle,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { useGymStore } from "../store/useGymStore";
import {
  buildWhatsAppReminderUrl,
  cleanIndianPhone,
  formatDate,
  formatINR,
  getMemberDueStatus,
} from "../utils/formatters";

const ATTENTION_FILTERS = [
  { id: "all", label: "All Pending" },
  { id: "overdue", label: "Overdue" },
  { id: "expiring", label: "Expiring (5 Days)" },
  { id: "partial", label: "Partial Due" },
];

export default function DashboardTab() {
  const [filter, setFilter] = useState("all");

  const dashboard = useGymStore((s) => s.dashboard);
  const openMemberDetail = useGymStore((s) => s.openMemberDetail);
  const openRecordPayment = useGymStore((s) => s.openRecordPayment);

  const { stats, attentionMembers = [] } = dashboard;

  const categorized = useMemo(() => {
    const counts = {
      all: attentionMembers.length,
      overdue: 0,
      expiring: 0,
      partial: 0,
    };

    const list = attentionMembers.map((member) => {
      const dueStatus = getMemberDueStatus(member);
      if (dueStatus.type === "overdue") counts.overdue += 1;
      if (dueStatus.type === "expiring") counts.expiring += 1;
      if ((member.balanceDue || 0) > 0) counts.partial += 1;
      return { member, dueStatus };
    });

    const filtered = list.filter(({ member, dueStatus }) => {
      if (filter === "overdue") return dueStatus.type === "overdue";
      if (filter === "expiring") return dueStatus.type === "expiring";
      if (filter === "partial") return (member.balanceDue || 0) > 0;
      return true;
    });

    return { counts, filtered };
  }, [attentionMembers, filter]);

  return (
    <div className="space-y-5">
      {/* Top KPI Row */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
        className="space-y-3"
      >
        {/* Primary Collection Card */}
        <div className="rounded-2xl bg-gradient-to-br from-zinc-900 via-zinc-900 to-zinc-900/90 border border-zinc-800 p-4 relative overflow-hidden shadow-lg">
          <div className="pointer-events-none absolute -right-8 -top-8 w-32 h-32 rounded-full bg-emerald-500/10 blur-2xl" />
          <div className="flex items-start justify-between gap-3 relative z-10">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                This Month&apos;s Collection
              </p>
              <p className="text-3xl font-extrabold text-white tracking-tight mt-1 tabular-nums">
                {formatINR(stats.monthlyCollection)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs">
            <span className="text-zinc-400">
              {stats.overdueCount > 0 ? (
                <span className="text-rose-400 font-medium">
                  {stats.overdueCount} overdue
                </span>
              ) : (
                <span className="text-emerald-400 font-medium">
                  0 overdue
                </span>
              )}
              {" • "}
              <span className="text-amber-300 font-medium">
                {stats.upcomingCount} due in 5 days
              </span>
            </span>
            <span className="text-[11px] text-zinc-500">Current month</span>
          </div>
        </div>

        {/* Secondary KPI Split Row */}
        <div className="grid grid-cols-2 gap-3">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.05 }}
            className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-3.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
                Active Members
              </span>
              <Users className="w-4 h-4 text-amber-400" />
            </div>
            <p className="text-2xl font-bold text-white mt-1.5 tabular-nums">
              {stats.activeMembers}
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.1 }}
            className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-3.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
                Pending Balance
              </span>
              <Wallet
                className={`w-4 h-4 ${
                  stats.totalPendingBalance > 0
                    ? "text-rose-400"
                    : "text-emerald-400"
                }`}
              />
            </div>
            <p
              className={`text-2xl font-bold mt-1.5 tabular-nums ${
                stats.totalPendingBalance > 0 ? "text-rose-400" : "text-white"
              }`}
            >
              {formatINR(stats.totalPendingBalance)}
            </p>
          </motion.div>
        </div>
      </motion.section>

      {/* Needs Attention Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">
              Needs Attention
            </h2>
          </div>
          <span className="text-xs font-medium text-zinc-400 tabular-nums">
            {categorized.filtered.length} member
            {categorized.filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        {/* Segmented Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {ATTENTION_FILTERS.map((item) => {
            const active = filter === item.id;
            const count = categorized.counts[item.id];
            return (
              <motion.button
                key={item.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setFilter(item.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                  active
                    ? "bg-amber-500 text-zinc-950 border-amber-400 shadow-sm shadow-amber-500/20"
                    : "bg-zinc-900/90 text-zinc-300 border-zinc-800 hover:border-zinc-700"
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full tabular-nums ${
                    active
                      ? "bg-zinc-950/20 text-zinc-950"
                      : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  {count}
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Attention Member Cards */}
        {categorized.filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-2xl bg-zinc-900/60 border border-zinc-800/80 p-8 text-center"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-3">
              {filter === "all" ? (
                <Sparkles className="w-6 h-6" />
              ) : (
                <CheckCircle2 className="w-6 h-6" />
              )}
            </div>
            <p className="text-sm font-semibold text-white">
              All caught up here!
            </p>
            <p className="text-xs text-zinc-400 mt-1">
              No members match this pending filter right now.
            </p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {categorized.filtered.map(({ member, dueStatus }, index) => {
              const isOverdue = dueStatus.type === "overdue";
              const isExpiring = dueStatus.type === "expiring";
              const hasBalance = (member.balanceDue || 0) > 0;
              const defaultPayMode =
                dueStatus.type === "partial" && hasBalance
                  ? "balance"
                  : "renewal";

              return (
                <motion.div
                  key={member._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.25,
                    delay: Math.min(index * 0.04, 0.28),
                  }}
                  className="rounded-2xl bg-zinc-900/90 border border-zinc-800 p-4 space-y-3.5 shadow-sm"
                >
                  {/* Top Info Row (Tappable for details) */}
                  <div
                    onClick={() => openMemberDetail(member._id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        openMemberDetail(member._id);
                      }
                    }}
                    className="flex items-start justify-between gap-3 cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-white group-hover:text-amber-300 transition-colors truncate">
                        {member.name}
                      </h3>
                      <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
                        +91 {cleanIndianPhone(member.phone)}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                          isOverdue
                            ? "bg-rose-500/15 border-rose-500/30 text-rose-300"
                            : isExpiring
                            ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                            : "bg-rose-500/15 border-rose-500/30 text-rose-300"
                        }`}
                      >
                        {dueStatus.label}
                      </span>

                      {hasBalance && dueStatus.type !== "partial" && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-300 tabular-nums">
                          +{formatINR(member.balanceDue)} Bal Due
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Meta Strip */}
                  <div className="flex items-center justify-between text-xs text-zinc-400 bg-zinc-950/60 rounded-xl px-3 py-2 border border-zinc-800/70">
                    <span className="flex items-center gap-1.5">
                      <CalendarClock className="w-3.5 h-3.5 text-zinc-500" />
                      Due:{" "}
                      <span className="text-zinc-200 font-medium">
                        {formatDate(member.nextDueDate)}
                      </span>
                    </span>
                    <span className="text-zinc-500">
                      {member.planMonths}{" "}
                      {member.planMonths === 1 ? "Month" : "Months"} Plan
                    </span>
                  </div>

                  {/* One-Tap Action Buttons */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() =>
                        openRecordPayment(member._id, defaultPayMode)
                      }
                      className="h-10 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm shadow-amber-500/15 transition-colors"
                    >
                      <IndianRupee className="w-3.5 h-3.5" strokeWidth={2.5} />
                      Collect Fee
                    </motion.button>

                    <motion.a
                      whileTap={{ scale: 0.97 }}
                      href={buildWhatsAppReminderUrl(member)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-10 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp Remind
                    </motion.a>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
