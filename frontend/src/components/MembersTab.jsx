import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  ChevronRight,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useGymStore } from "../store/useGymStore";
import {
  cleanIndianPhone,
  formatDate,
  formatINR,
  getMemberDueStatus,
} from "../utils/formatters";

const STATUS_FILTERS = [
  { id: "active", label: "Active" },
  { id: "inactive", label: "Inactive" },
  { id: "all", label: "All" },
];

export default function MembersTab() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");

  const members = useGymStore((s) => s.members);
  const useMockData = useGymStore((s) => s.useMockData);
  const fetchMembers = useGymStore((s) => s.fetchMembers);
  const openMemberDetail = useGymStore((s) => s.openMemberDetail);
  const openAddMember = useGymStore((s) => s.openAddMember);

  // In Phase 2, keep backend search synced when typing/changing status filter
  useEffect(() => {
    if (useMockData) return;
    const timer = setTimeout(() => {
      fetchMembers({ search, status: statusFilter });
    }, 250);
    return () => clearTimeout(timer);
  }, [search, statusFilter, useMockData, fetchMembers]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...members]
      .filter((m) => {
        if (statusFilter !== "all" && m.status !== statusFilter) return false;
        if (!q) return true;
        return (
          m.name.toLowerCase().includes(q) ||
          String(m.phone).toLowerCase().includes(q)
        );
      })
      .sort((a, b) => new Date(a.nextDueDate) - new Date(b.nextDueDate));
  }, [members, search, statusFilter]);

  return (
    <div className="space-y-4">
      {/* Sticky Search + Filter Header */}
      <div className="sticky top-[61px] z-20 -mx-4 px-4 pt-1 pb-3 bg-zinc-950/90 backdrop-blur-xl border-b border-zinc-800/60 space-y-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or 10-digit phone..."
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-zinc-900 border border-zinc-800 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-amber-500/60 transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={openAddMember}
            className="h-11 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs flex items-center gap-1.5 shrink-0 shadow-sm shadow-amber-500/20 transition-colors"
          >
            <UserPlus className="w-4 h-4" strokeWidth={2.3} />
            <span>Add</span>
          </motion.button>
        </div>

        {/* Status Filter Pills + Count */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {STATUS_FILTERS.map((item) => {
              const active = statusFilter === item.id;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setStatusFilter(item.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    active
                      ? "bg-zinc-100 text-zinc-950 border-white"
                      : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </motion.button>
              );
            })}
          </div>
          <span className="text-xs text-zinc-500 tabular-nums">
            {filteredMembers.length} member
            {filteredMembers.length === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      {/* Member Directory List */}
      {filteredMembers.length === 0 ? (
        <div className="rounded-2xl bg-zinc-900/60 border border-zinc-800 p-8 text-center mt-2">
          <div className="w-12 h-12 rounded-2xl bg-zinc-800 text-zinc-400 flex items-center justify-center mx-auto mb-3">
            <Users className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-white">No members found</p>
          <p className="text-xs text-zinc-400 mt-1">
            Try clearing your search or tap &ldquo;+ Add&rdquo; to register a new member.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredMembers.map((member, index) => {
            const dueStatus = getMemberDueStatus(member);
            const hasBalance = (member.balanceDue || 0) > 0;

            let badgeClasses =
              "bg-emerald-500/15 border-emerald-500/30 text-emerald-300";
            if (dueStatus.type === "overdue" || dueStatus.type === "partial") {
              badgeClasses = "bg-rose-500/15 border-rose-500/30 text-rose-300";
            } else if (dueStatus.type === "expiring") {
              badgeClasses =
                "bg-amber-500/15 border-amber-500/30 text-amber-300";
            } else if (dueStatus.type === "inactive") {
              badgeClasses = "bg-zinc-800 border-zinc-700 text-zinc-400";
            }

            return (
              <motion.button
                key={member._id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.22,
                  delay: Math.min(index * 0.03, 0.24),
                }}
                whileTap={{ scale: 0.97 }}
                onClick={() => openMemberDetail(member._id)}
                className="w-full text-left rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 p-3.5 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-white truncate">
                      {member.name}
                    </h3>
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 shrink-0">
                      {member.planMonths}M
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-zinc-400 mt-1 tabular-nums">
                    <span>{cleanIndianPhone(member.phone)}</span>
                    <span className="text-zinc-600">•</span>
                    <span>Due {formatDate(member.nextDueDate)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badgeClasses}`}
                    >
                      {dueStatus.label}
                    </span>
                    {hasBalance && dueStatus.type !== "partial" && (
                      <span className="text-[10px] font-semibold text-rose-400 tabular-nums">
                        Bal: {formatINR(member.balanceDue)}
                      </span>
                    )}
                  </div>
                  <ChevronRight className="w-4 h-4 text-zinc-600" />
                </div>
              </motion.button>
            );
          })}
        </div>
      )}
    </div>
  );
}
