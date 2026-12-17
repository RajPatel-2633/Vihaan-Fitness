import { motion } from "motion/react";
import { Dumbbell, Lock, RefreshCw } from "lucide-react";
import { useGymStore } from "../store/useGymStore";
import ColdStartBanner from "./ColdStartBanner";
import BottomNav from "./BottomNav";
import Toast from "./Toast";

export default function AppShell({ children }) {
  const lockApp = useGymStore((s) => s.lockApp);
  const useMockData = useGymStore((s) => s.useMockData);
  const loadAllData = useGymStore((s) => s.loadAllData);
  const isLoadingDashboard = useGymStore((s) => s.isLoadingDashboard);

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-50">
      <div className="max-w-md mx-auto min-h-dvh pb-24 flex flex-col relative">
        {/* Sticky Glassmorphic Header */}
        <header className="sticky top-0 z-30 bg-zinc-950/80 backdrop-blur-xl border-b border-zinc-800/80 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 p-[1.5px] shadow-md shadow-amber-500/15 shrink-0">
                <div className="w-full h-full rounded-[10px] bg-zinc-950 flex items-center justify-center">
                  <Dumbbell
                    className="w-4.5 h-4.5 text-amber-400"
                    strokeWidth={2.3}
                  />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold tracking-tight text-white truncate">
                    Vihaan Fitness
                  </h1>
                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-md border ${
                      useMockData
                        ? "bg-amber-500/10 border-amber-500/25 text-amber-300"
                        : "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                    }`}
                  >
                    {useMockData ? "Demo" : "Live"}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 leading-none mt-0.5">
                  Gym Fee &amp; Member Manager
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!useMockData && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.92 }}
                  onClick={loadAllData}
                  aria-label="Refresh data"
                  className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white transition-colors"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${
                      isLoadingDashboard ? "animate-spin text-amber-400" : ""
                    }`}
                  />
                </motion.button>
              )}
              <motion.button
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={lockApp}
                title="Lock app"
                aria-label="Lock app"
                className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-amber-400 transition-colors"
              >
                <Lock className="w-4 h-4" />
              </motion.button>
            </div>
          </div>
        </header>

        {/* Render Cold-Start Wake-Up Banner */}
        <ColdStartBanner />

        {/* Main Screen Content */}
        <main className="flex-1 px-4 pt-4">{children}</main>

        <Toast />
        <BottomNav />
      </div>
    </div>
  );
}
