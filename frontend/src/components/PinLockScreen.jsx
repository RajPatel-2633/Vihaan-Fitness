import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Delete, Dumbbell, Lock, ShieldCheck } from "lucide-react";
import { useGymStore } from "../store/useGymStore";

const KEYPAD_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"];

export default function PinLockScreen() {
  const [digits, setDigits] = useState("");
  const [shakeKey, setShakeKey] = useState(0);

  const verifyPin = useGymStore((s) => s.verifyPin);
  const isVerifyingPin = useGymStore((s) => s.isVerifyingPin);
  const pinError = useGymStore((s) => s.pinError);
  const useMockData = useGymStore((s) => s.useMockData);

  const submitPin = useCallback(
    async (pinValue) => {
      const ok = await verifyPin(pinValue);
      if (!ok) {
        setShakeKey((k) => k + 1);
        setDigits("");
      }
    },
    [verifyPin]
  );

  const handleDigit = useCallback(
    (digit) => {
      if (isVerifyingPin) return;
      setDigits((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          setTimeout(() => submitPin(next), 120);
        }
        return next;
      });
    },
    [isVerifyingPin, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (isVerifyingPin) return;
    setDigits((prev) => prev.slice(0, -1));
  }, [isVerifyingPin]);

  const handleClear = useCallback(() => {
    if (isVerifyingPin) return;
    setDigits("");
  }, [isVerifyingPin]);

  // Support desktop keyboard input as well as touch keypad
  useEffect(() => {
    const onKeyDown = (e) => {
      if (/^\d$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      } else if (e.key === "Escape") {
        handleClear();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDigit, handleBackspace, handleClear]);

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-50 flex flex-col justify-between max-w-md mx-auto px-6 py-10 relative overflow-hidden">
      {/* Subtle ambient glow */}
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full bg-amber-500/10 blur-3xl" />

      {/* Branding */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-col items-center text-center pt-6 relative z-10"
      >
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 shadow-lg shadow-amber-500/20 mb-5">
          <div className="w-full h-full rounded-[14px] bg-zinc-950 flex items-center justify-center">
            <Dumbbell className="w-8 h-8 text-amber-400" strokeWidth={2.2} />
          </div>
        </div>

        <h1 className="text-2xl font-bold tracking-tight text-white">
          Vihaan Fitness
        </h1>
        <p className="text-sm text-zinc-400 mt-1 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-amber-400" />
          Enter 4-digit owner PIN
        </p>

        {/* PIN Dots */}
        <motion.div
          key={shakeKey}
          animate={
            shakeKey > 0 ? { x: [-8, 8, -6, 6, -3, 3, 0] } : { x: 0 }
          }
          transition={{ duration: 0.35 }}
          className="flex items-center gap-4 mt-8"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < digits.length;
            return (
              <motion.div
                key={idx}
                animate={{
                  scale: filled ? 1.12 : 1,
                }}
                className={`w-4 h-4 rounded-full border transition-colors ${
                  filled
                    ? "bg-amber-400 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.5)]"
                    : "bg-zinc-900 border-zinc-700"
                }`}
              />
            );
          })}
        </motion.div>

        <div className="h-6 mt-4 flex items-center justify-center">
          <AnimatePresence mode="wait">
            {pinError ? (
              <motion.p
                key="error"
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-xs font-medium text-rose-400"
              >
                {pinError}
              </motion.p>
            ) : isVerifyingPin ? (
              <motion.p
                key="verifying"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs font-medium text-amber-400"
              >
                Verifying PIN...
              </motion.p>
            ) : useMockData ? (
              <motion.p
                key="hint"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-zinc-500 flex items-center gap-1"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Demo mode • Try any 4 digits (e.g. 1234)
              </motion.p>
            ) : null}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Numeric Keypad */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.08 }}
        className="grid grid-cols-3 gap-3.5 max-w-[300px] w-full mx-auto pb-4 relative z-10"
      >
        {KEYPAD_KEYS.map((key) => {
          if (key === "clear") {
            return (
              <motion.button
                key="clear"
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={handleClear}
                disabled={isVerifyingPin || digits.length === 0}
                className="h-16 rounded-2xl text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:text-zinc-200 disabled:opacity-30 flex items-center justify-center transition-colors"
              >
                Clear
              </motion.button>
            );
          }

          if (key === "back") {
            return (
              <motion.button
                key="back"
                type="button"
                whileTap={{ scale: 0.92 }}
                onClick={handleBackspace}
                disabled={isVerifyingPin || digits.length === 0}
                aria-label="Backspace"
                className="h-16 rounded-2xl text-zinc-300 hover:text-white disabled:opacity-30 flex items-center justify-center transition-colors"
              >
                <Delete className="w-6 h-6" />
              </motion.button>
            );
          }

          return (
            <motion.button
              key={key}
              type="button"
              whileTap={{ scale: 0.93 }}
              onClick={() => handleDigit(key)}
              disabled={isVerifyingPin}
              className="h-16 rounded-2xl bg-zinc-900/90 border border-zinc-800/90 text-2xl font-semibold text-white hover:bg-zinc-800/80 active:bg-amber-500/20 active:border-amber-500/40 flex items-center justify-center transition-colors tabular-nums shadow-sm"
            >
              {key}
            </motion.button>
          );
        })}
      </motion.div>
    </div>
  );
}
