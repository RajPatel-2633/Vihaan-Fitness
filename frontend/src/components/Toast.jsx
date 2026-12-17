import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { useGymStore } from "../store/useGymStore";

export default function Toast() {
  const toast = useGymStore((s) => s.toast);
  const clearToast = useGymStore((s) => s.clearToast);

  return (
    <div className="fixed bottom-24 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={`pointer-events-auto max-w-sm w-full rounded-2xl px-4 py-3 border backdrop-blur-xl shadow-xl flex items-center gap-3 ${
              toast.type === "error"
                ? "bg-rose-950/90 border-rose-500/40 text-rose-100"
                : "bg-zinc-900/95 border-emerald-500/40 text-zinc-50"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <p className="text-xs font-medium flex-1">{toast.message}</p>
            <button
              type="button"
              onClick={clearToast}
              className="text-zinc-400 hover:text-white p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
