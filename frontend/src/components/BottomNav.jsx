import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  IndianRupee,
  LayoutDashboard,
  Plus,
  ReceiptIndianRupee,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useGymStore } from "../store/useGymStore";

const TABS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "members", label: "Members", icon: Users },
  { id: "payments", label: "Payments", icon: ReceiptIndianRupee },
];

export default function BottomNav() {
  const [isQuickMenuOpen, setIsQuickMenuOpen] = useState(false);

  const activeTab = useGymStore((s) => s.activeTab);
  const setActiveTab = useGymStore((s) => s.setActiveTab);
  const openAddMember = useGymStore((s) => s.openAddMember);
  const openRecordPayment = useGymStore((s) => s.openRecordPayment);

  const handleQuickAddMember = () => {
    setIsQuickMenuOpen(false);
    openAddMember();
  };

  const handleQuickPayment = () => {
    setIsQuickMenuOpen(false);
    openRecordPayment(null, "renewal");
  };

  return (
    <>
      {/* Backdrop for quick-action menu */}
      <AnimatePresence>
        {isQuickMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsQuickMenuOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-[2px]"
          />
        )}
      </AnimatePresence>

      {/* Quick Action Floating Popover */}
      <AnimatePresence>
        {isQuickMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            transition={{ type: "spring", damping: 24, stiffness: 320 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-[340px] bg-zinc-900 border border-zinc-800 rounded-2xl p-2 shadow-2xl grid grid-cols-2 gap-2"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleQuickPayment}
              className="flex flex-col items-center justify-center gap-1.5 py-3.5 px-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 hover:bg-amber-500/20 transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-amber-500 text-zinc-950 flex items-center justify-center shadow-md shadow-amber-500/25">
                <IndianRupee className="w-5 h-5" strokeWidth={2.4} />
              </div>
              <span className="text-xs font-semibold text-white">
                Record Payment
              </span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handleQuickAddMember}
              className="flex flex-col items-center justify-center gap-1.5 py-3.5 px-3 rounded-xl bg-zinc-800/80 border border-zinc-700/80 text-zinc-100 hover:bg-zinc-800 transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-zinc-700 text-amber-400 flex items-center justify-center">
                <UserPlus className="w-5 h-5" strokeWidth={2.2} />
              </div>
              <span className="text-xs font-semibold text-white">
                Add Member
              </span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fixed Bottom Nav */}
      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none"
      >
        <div className="pointer-events-auto w-full max-w-md bg-zinc-950/90 backdrop-blur-xl border-t border-zinc-800/90 px-3 pt-2 pb-safe">
          <div className="grid grid-cols-4 items-center gap-1">
            {/* Dashboard */}
            <NavTabButton
              tab={TABS[0]}
              isActive={activeTab === TABS[0].id}
              onClick={() => {
                setIsQuickMenuOpen(false);
                setActiveTab(TABS[0].id);
              }}
            />

            {/* Members */}
            <NavTabButton
              tab={TABS[1]}
              isActive={activeTab === TABS[1].id}
              onClick={() => {
                setIsQuickMenuOpen(false);
                setActiveTab(TABS[1].id);
              }}
            />

            {/* Floating / Center-Right Quick Action + Button */}
            <div className="flex justify-center">
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={() => setIsQuickMenuOpen((o) => !o)}
                aria-label="Quick actions"
                className={`-mt-6 w-14 h-14 rounded-2xl flex items-center justify-center shadow-lg transition-all border ${
                  isQuickMenuOpen
                    ? "bg-zinc-800 border-zinc-600 text-white rotate-45 shadow-black/40"
                    : "bg-gradient-to-br from-amber-400 to-amber-600 border-amber-300/50 text-zinc-950 shadow-amber-500/25"
                }`}
              >
                {isQuickMenuOpen ? (
                  <X className="w-6 h-6 -rotate-45" strokeWidth={2.5} />
                ) : (
                  <Plus className="w-7 h-7" strokeWidth={2.6} />
                )}
              </motion.button>
            </div>

            {/* Payments */}
            <NavTabButton
              tab={TABS[2]}
              isActive={activeTab === TABS[2].id}
              onClick={() => {
                setIsQuickMenuOpen(false);
                setActiveTab(TABS[2].id);
              }}
            />
          </div>
        </div>
      </nav>
    </>
  );
}

function NavTabButton({ tab, isActive, onClick }) {
  const Icon = tab.icon;
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={`relative flex flex-col items-center justify-center py-1.5 px-2 rounded-xl transition-colors ${
        isActive ? "text-amber-400" : "text-zinc-500 hover:text-zinc-300"
      }`}
    >
      {isActive && (
        <motion.span
          layoutId="activeTabPill"
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
          className="absolute inset-0 rounded-xl bg-amber-500/10 border border-amber-500/20"
        />
      )}
      <Icon className="w-5 h-5 relative z-10" strokeWidth={isActive ? 2.3 : 1.9} />
      <span className="text-[11px] font-medium mt-0.5 relative z-10">
        {tab.label}
      </span>
    </motion.button>
  );
}
