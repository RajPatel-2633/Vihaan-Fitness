import { useEffect } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useGymStore } from "./store/useGymStore";
import PinLockScreen from "./components/PinLockScreen";
import AppShell from "./components/AppShell";
import DashboardTab from "./components/DashboardTab";
import MembersTab from "./components/MembersTab";
import PaymentsTab from "./components/PaymentsTab";
import MemberDetailSheet from "./components/MemberDetailSheet";
import AddMemberModal from "./components/AddMemberModal";
import EditMemberModal from "./components/EditMemberModal";
import RecordPaymentModal from "./components/RecordPaymentModal";

export function App() {
  const isAuthenticated = useGymStore((s) => s.isAuthenticated);
  const activeTab = useGymStore((s) => s.activeTab);
  const wakeUpServer = useGymStore((s) => s.wakeUpServer);
  const loadAllData = useGymStore((s) => s.loadAllData);

  // Ping /api/v1/health early to wake Render free-tier server if needed
  useEffect(() => {
    wakeUpServer();
  }, [wakeUpServer]);

  // Load gym data whenever authenticated
  useEffect(() => {
    if (isAuthenticated) {
      loadAllData();
    }
  }, [isAuthenticated, loadAllData]);

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">
        {!isAuthenticated ? (
          <motion.div
            key="pin-lock"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <PinLockScreen />
          </motion.div>
        ) : (
          <motion.div
            key="main-app"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <AppShell>
              <AnimatePresence mode="wait">
                {activeTab === "dashboard" && (
                  <motion.div
                    key="tab-dashboard"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                  >
                    <DashboardTab />
                  </motion.div>
                )}

                {activeTab === "members" && (
                  <motion.div
                    key="tab-members"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                  >
                    <MembersTab />
                  </motion.div>
                )}

                {activeTab === "payments" && (
                  <motion.div
                    key="tab-payments"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                  >
                    <PaymentsTab />
                  </motion.div>
                )}
              </AnimatePresence>
            </AppShell>

            {/* Slide-up Bottom Sheet Modals */}
            <MemberDetailSheet />
            <AddMemberModal />
            <EditMemberModal />
            <RecordPaymentModal />
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

export default App;
