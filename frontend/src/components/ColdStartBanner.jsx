import { AnimatePresence, motion } from "motion/react";
import { Loader2, Server } from "lucide-react";
import { useGymStore } from "../store/useGymStore";

export default function ColdStartBanner() {
  const isColdStarting = useGymStore((s) => s.isColdStarting);

  return (
    <AnimatePresence>
      {isColdStarting && (
        <motion.div
          initial={{ opacity: 0, y: -16, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -16, height: 0 }}
          transition={{ duration: 0.25 }}
          className="overflow-hidden px-4 pt-2"
        >
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3.5 py-2.5 flex items-center gap-3 text-amber-200 shadow-lg shadow-amber-950/20">
            <div className="relative flex items-center justify-center shrink-0">
              <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium leading-snug text-amber-100">
                Waking up Vihaan Fitness server, please wait ~45 seconds...
              </p>
            </div>
            <Server className="w-4 h-4 text-amber-400/70 shrink-0" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
