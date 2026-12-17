import { create } from "zustand";
import {
  USE_MOCK_DATA,
  apiClient,
  setColdStartListener,
  setUnauthorizedListener,
} from "../api/client";
import {
  INITIAL_MOCK_MEMBERS,
  INITIAL_MOCK_PAYMENTS,
} from "../data/mockData";
import { addMonthsToDate } from "../utils/formatters";

const PIN_STORAGE_KEY = "vf_pin";

function readSavedPin() {
  try {
    const saved = localStorage.getItem(PIN_STORAGE_KEY) || "";
    return /^\d{4}$/.test(saved) ? saved : "";
  } catch {
    return "";
  }
}

function savePinToStorage(pin) {
  try {
    if (pin) {
      localStorage.setItem(PIN_STORAGE_KEY, pin);
    } else {
      localStorage.removeItem(PIN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota / private mode errors
  }
}

function computeMockDashboard(members, payments) {
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const fiveDaysFromNow = new Date(now);
  fiveDaysFromNow.setDate(fiveDaysFromNow.getDate() + 5);
  fiveDaysFromNow.setHours(23, 59, 59, 999);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const activeMembersList = members.filter((m) => m.status === "active");

  const attentionMembers = activeMembersList
    .filter((m) => {
      const due = new Date(m.nextDueDate);
      return due <= fiveDaysFromNow || (m.balanceDue || 0) > 0;
    })
    .sort((a, b) => new Date(a.nextDueDate) - new Date(b.nextDueDate));

  const overdueCount = attentionMembers.filter(
    (m) => new Date(m.nextDueDate) < startOfToday
  ).length;
  const upcomingCount = attentionMembers.filter(
    (m) => new Date(m.nextDueDate) >= startOfToday
  ).length;
  const totalPendingBalance = attentionMembers.reduce(
    (sum, m) => sum + (Number(m.balanceDue) || 0),
    0
  );

  const monthlyCollection = payments
    .filter((p) => new Date(p.paymentDate) >= startOfMonth)
    .reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);

  return {
    stats: {
      activeMembers: activeMembersList.length,
      monthlyCollection,
      overdueCount,
      upcomingCount,
      totalPendingBalance,
    },
    attentionMembers,
  };
}

function enrichPaymentsWithMembers(payments, members) {
  const memberMap = new Map(members.map((m) => [m._id, m]));
  return [...payments]
    .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))
    .map((p) => {
      if (p.memberId && typeof p.memberId === "object") {
        return p;
      }
      const m = memberMap.get(p.memberId);
      return {
        ...p,
        memberId: m
          ? { _id: m._id, name: m.name, phone: m.phone }
          : { _id: p.memberId, name: "Former Member", phone: "" },
      };
    });
}

const initialPin = readSavedPin();
const initialDashboard = computeMockDashboard(
  INITIAL_MOCK_MEMBERS,
  INITIAL_MOCK_PAYMENTS
);

export const useGymStore = create((set, get) => {
  // Wire global API listeners for Phase 2
  setColdStartListener((isSlow) => {
    set({ isColdStarting: isSlow });
  });

  setUnauthorizedListener((msg) => {
    savePinToStorage("");
    set({
      pin: "",
      isAuthenticated: false,
      pinError: msg || "Invalid PIN. Please enter your 4-digit PIN.",
    });
  });

  return {
    // Mode flag exposed for transparency
    useMockData: USE_MOCK_DATA,

    // Auth / PIN state
    pin: initialPin,
    isAuthenticated: Boolean(initialPin),
    isVerifyingPin: false,
    pinError: "",

    // Cold-start & Loading state
    isColdStarting: false,
    isLoadingDashboard: false,
    isLoadingMembers: false,
    isLoadingPayments: false,
    isLoadingDetail: false,
    isSubmitting: false,

    // Navigation & Modals
    activeTab: "dashboard",
    selectedMemberId: null,
    selectedMemberDetail: null,
    selectedMemberPayments: [],
    isAddMemberOpen: false,
    editingMember: null,
    paymentModal: {
      isOpen: false,
      memberId: null,
      defaultMode: "renewal",
    },

    // Toast feedback
    toast: null,

    // Domain Data
    members: USE_MOCK_DATA ? INITIAL_MOCK_MEMBERS : [],
    payments: USE_MOCK_DATA
      ? enrichPaymentsWithMembers(INITIAL_MOCK_PAYMENTS, INITIAL_MOCK_MEMBERS)
      : [],
    dashboard: USE_MOCK_DATA
      ? initialDashboard
      : {
          stats: {
            activeMembers: 0,
            monthlyCollection: 0,
            overdueCount: 0,
            upcomingCount: 0,
            totalPendingBalance: 0,
          },
          attentionMembers: [],
        },

    // --- UI Helpers ---
    setActiveTab: (tab) => set({ activeTab: tab }),

    showToast: (message, type = "success") => {
      const id = Date.now();
      set({ toast: { id, message, type } });
      setTimeout(() => {
        if (get().toast?.id === id) {
          set({ toast: null });
        }
      }, 3200);
    },

    clearToast: () => set({ toast: null }),

    openAddMember: () => set({ isAddMemberOpen: true }),
    closeAddMember: () => set({ isAddMemberOpen: false }),

    openEditMember: (member) => set({ editingMember: member }),
    closeEditMember: () => set({ editingMember: null }),

    openRecordPayment: (memberId = null, defaultMode = "renewal") =>
      set({
        paymentModal: {
          isOpen: true,
          memberId,
          defaultMode,
        },
      }),
    closeRecordPayment: () =>
      set({
        paymentModal: {
          isOpen: false,
          memberId: null,
          defaultMode: "renewal",
        },
      }),

    closeMemberDetail: () =>
      set({
        selectedMemberId: null,
        selectedMemberDetail: null,
        selectedMemberPayments: [],
      }),

    // --- Health & Auth ---
    wakeUpServer: async () => {
      if (USE_MOCK_DATA) return;
      try {
        await apiClient.checkHealth();
      } catch {
        // Ignore silent warm-up failures; actual requests will surface errors
      }
    },

    verifyPin: async (enteredPin) => {
      if (!/^\d{4}$/.test(enteredPin)) {
        set({ pinError: "Enter a 4-digit PIN" });
        return false;
      }

      set({ isVerifyingPin: true, pinError: "" });
      try {
        if (!USE_MOCK_DATA) {
          await apiClient.verifyPin(enteredPin);
        }
        savePinToStorage(enteredPin);
        set({
          pin: enteredPin,
          isAuthenticated: true,
          isVerifyingPin: false,
          pinError: "",
        });
        await get().loadAllData();
        return true;
      } catch (err) {
        set({
          isVerifyingPin: false,
          pinError: err.message || "Incorrect PIN. Try again.",
        });
        return false;
      }
    },

    lockApp: () => {
      savePinToStorage("");
      set({
        pin: "",
        isAuthenticated: false,
        pinError: "",
        selectedMemberId: null,
      });
    },

    // --- Data Loaders ---
    loadAllData: async () => {
      if (USE_MOCK_DATA) {
        const { members, payments } = get();
        set({
          dashboard: computeMockDashboard(members, payments),
          payments: enrichPaymentsWithMembers(payments, members),
        });
        return;
      }

      await Promise.all([
        get().fetchDashboard(),
        get().fetchMembers(),
        get().fetchPayments(),
      ]);
    },

    fetchDashboard: async () => {
      if (USE_MOCK_DATA) {
        const { members, payments } = get();
        set({ dashboard: computeMockDashboard(members, payments) });
        return;
      }
      set({ isLoadingDashboard: true });
      try {
        const data = await apiClient.getDashboard();
        set({ dashboard: data });
      } catch (err) {
        get().showToast(err.message || "Failed to load dashboard", "error");
      } finally {
        set({ isLoadingDashboard: false });
      }
    },

    fetchMembers: async (filters = {}) => {
      if (USE_MOCK_DATA) return;
      set({ isLoadingMembers: true });
      try {
        const members = await apiClient.getMembers(filters);
        set({ members });
      } catch (err) {
        get().showToast(err.message || "Failed to load members", "error");
      } finally {
        set({ isLoadingMembers: false });
      }
    },

    fetchPayments: async () => {
      if (USE_MOCK_DATA) return;
      set({ isLoadingPayments: true });
      try {
        const payments = await apiClient.getPayments();
        set({ payments });
      } catch (err) {
        get().showToast(err.message || "Failed to load payments", "error");
      } finally {
        set({ isLoadingPayments: false });
      }
    },

    openMemberDetail: async (memberId) => {
      const existing = get().members.find((m) => m._id === memberId) || null;
      if (USE_MOCK_DATA) {
        const memberPayments = get()
          .payments.filter((p) => {
            const pid =
              typeof p.memberId === "object" ? p.memberId?._id : p.memberId;
            return pid === memberId;
          })
          .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate));

        set({
          selectedMemberId: memberId,
          selectedMemberDetail: existing,
          selectedMemberPayments: memberPayments,
        });
        return;
      }

      set({
        selectedMemberId: memberId,
        selectedMemberDetail: existing,
        selectedMemberPayments: [],
        isLoadingDetail: true,
      });
      try {
        const data = await apiClient.getMemberById(memberId);
        set({
          selectedMemberDetail: data.member,
          selectedMemberPayments: data.payments || [],
        });
      } catch (err) {
        get().showToast(err.message || "Could not load member details", "error");
      } finally {
        set({ isLoadingDetail: false });
      }
    },

    // --- Mutations ---
    addMember: async (formValues) => {
      set({ isSubmitting: true });
      try {
        if (USE_MOCK_DATA) {
          const start = formValues.joinDate
            ? new Date(formValues.joinDate)
            : new Date();
          const months = Number(formValues.planMonths) || 1;
          const due = formValues.nextDueDate
            ? new Date(formValues.nextDueDate)
            : addMonthsToDate(start, months);

          const hasInitialFee =
            formValues.totalFee !== undefined && formValues.totalFee !== "";
          const fee = hasInitialFee
            ? Math.max(0, Number(formValues.totalFee))
            : 0;
          const paid = hasInitialFee
            ? Math.max(0, Number(formValues.amountPaid) || 0)
            : 0;
          const balanceDue = Math.max(0, fee - paid);

          const newMember = {
            _id: `mem_${Date.now()}`,
            name: formValues.name.trim(),
            phone: formValues.phone.trim(),
            joinDate: start.toISOString(),
            planMonths: months,
            nextDueDate: due.toISOString(),
            balanceDue,
            status: "active",
            notes: (formValues.notes || "").trim(),
          };

          const updatedMembers = [newMember, ...get().members];
          let updatedPayments = get().payments;

          if (hasInitialFee && fee > 0) {
            const newPayment = {
              _id: `pay_${Date.now()}`,
              memberId: {
                _id: newMember._id,
                name: newMember.name,
                phone: newMember.phone,
              },
              totalFee: fee,
              amountPaid: paid,
              balanceRemaining: balanceDue,
              paymentMode: formValues.paymentMode || "Cash",
              paymentDate: start.toISOString(),
              periodStart: start.toISOString(),
              periodEnd: due.toISOString(),
              notes: "Initial registration fee",
            };
            updatedPayments = [newPayment, ...updatedPayments];
          }

          set({
            members: updatedMembers,
            payments: enrichPaymentsWithMembers(updatedPayments, updatedMembers),
            dashboard: computeMockDashboard(updatedMembers, updatedPayments),
            isAddMemberOpen: false,
          });
          get().showToast(`${newMember.name} added to Vihaan Fitness`);
          return newMember;
        }

        const created = await apiClient.createMember(formValues);
        set({ isAddMemberOpen: false });
        await get().loadAllData();
        get().showToast(`${created.name} added to Vihaan Fitness`);
        return created;
      } catch (err) {
        get().showToast(err.message || "Failed to add member", "error");
        throw err;
      } finally {
        set({ isSubmitting: false });
      }
    },

    updateMember: async (id, updates) => {
      set({ isSubmitting: true });
      try {
        if (USE_MOCK_DATA) {
          const updatedMembers = get().members.map((m) =>
            m._id === id
              ? {
                  ...m,
                  ...updates,
                  name: updates.name !== undefined ? updates.name.trim() : m.name,
                  phone:
                    updates.phone !== undefined ? updates.phone.trim() : m.phone,
                  notes:
                    updates.notes !== undefined ? updates.notes.trim() : m.notes,
                  nextDueDate: updates.nextDueDate
                    ? new Date(updates.nextDueDate).toISOString()
                    : m.nextDueDate,
                }
              : m
          );
          const updatedMember = updatedMembers.find((m) => m._id === id);
          const updatedPayments = enrichPaymentsWithMembers(
            get().payments,
            updatedMembers
          );

          set({
            members: updatedMembers,
            payments: updatedPayments,
            dashboard: computeMockDashboard(updatedMembers, updatedPayments),
            selectedMemberDetail:
              get().selectedMemberId === id
                ? updatedMember
                : get().selectedMemberDetail,
            editingMember: null,
          });
          get().showToast("Member details updated");
          return updatedMember;
        }

        const updated = await apiClient.updateMember(id, updates);
        set({
          editingMember: null,
          selectedMemberDetail:
            get().selectedMemberId === id ? updated : get().selectedMemberDetail,
        });
        await get().loadAllData();
        get().showToast("Member details updated");
        return updated;
      } catch (err) {
        get().showToast(err.message || "Failed to update member", "error");
        throw err;
      } finally {
        set({ isSubmitting: false });
      }
    },

    toggleMemberStatus: async (member) => {
      const nextStatus = member.status === "active" ? "inactive" : "active";
      await get().updateMember(member._id, { status: nextStatus });
    },

    deleteMember: async (id) => {
      set({ isSubmitting: true });
      try {
        if (USE_MOCK_DATA) {
          const target = get().members.find((m) => m._id === id);
          const updatedMembers = get().members.filter((m) => m._id !== id);
          const updatedPayments = get().payments.filter((p) => {
            const pid =
              typeof p.memberId === "object" ? p.memberId?._id : p.memberId;
            return pid !== id;
          });

          set({
            members: updatedMembers,
            payments: updatedPayments,
            dashboard: computeMockDashboard(updatedMembers, updatedPayments),
            selectedMemberId: null,
            selectedMemberDetail: null,
            selectedMemberPayments: [],
            editingMember: null,
          });
          get().showToast(
            `${target?.name || "Member"} and payment history deleted`
          );
          return;
        }

        await apiClient.deleteMember(id);
        set({
          selectedMemberId: null,
          selectedMemberDetail: null,
          selectedMemberPayments: [],
          editingMember: null,
        });
        await get().loadAllData();
        get().showToast("Member and payment history deleted");
      } catch (err) {
        get().showToast(err.message || "Failed to delete member", "error");
        throw err;
      } finally {
        set({ isSubmitting: false });
      }
    },

    recordPayment: async (payload) => {
      set({ isSubmitting: true });
      try {
        if (USE_MOCK_DATA) {
          const {
            memberId,
            totalFee,
            amountPaid,
            paymentMode = "Cash",
            paymentDate,
            planMonths,
            isRenewal = true,
            notes = "",
          } = payload;

          const member = get().members.find((m) => m._id === memberId);
          if (!member) throw new Error("Member not found");

          const paid = Math.max(0, Number(amountPaid) || 0);
          const payDate = paymentDate ? new Date(paymentDate) : new Date();

          let newPayment;
          let updatedMember;

          if (isRenewal) {
            const fee = Math.max(0, Number(totalFee) || 0);
            const months = Number(planMonths) || member.planMonths || 1;
            const cycleBalance = Math.max(0, fee - paid);
            const baseDate =
              member.nextDueDate && new Date(member.nextDueDate) > payDate
                ? new Date(member.nextDueDate)
                : payDate;
            const newDueDate = addMonthsToDate(baseDate, months);

            newPayment = {
              _id: `pay_${Date.now()}`,
              memberId: {
                _id: member._id,
                name: member.name,
                phone: member.phone,
              },
              totalFee: fee,
              amountPaid: paid,
              balanceRemaining: cycleBalance,
              paymentMode,
              paymentDate: payDate.toISOString(),
              periodStart: baseDate.toISOString(),
              periodEnd: newDueDate.toISOString(),
              notes: notes.trim(),
            };

            updatedMember = {
              ...member,
              planMonths: months,
              nextDueDate: newDueDate.toISOString(),
              balanceDue: (member.balanceDue || 0) + cycleBalance,
              status: "active",
            };
          } else {
            const previousBalance = member.balanceDue || 0;
            const updatedBalance = Math.max(0, previousBalance - paid);

            newPayment = {
              _id: `pay_${Date.now()}`,
              memberId: {
                _id: member._id,
                name: member.name,
                phone: member.phone,
              },
              totalFee: previousBalance,
              amountPaid: paid,
              balanceRemaining: updatedBalance,
              paymentMode,
              paymentDate: payDate.toISOString(),
              notes: notes.trim() || "Pending balance payment",
            };

            updatedMember = {
              ...member,
              balanceDue: updatedBalance,
            };
          }

          const updatedMembers = get().members.map((m) =>
            m._id === memberId ? updatedMember : m
          );
          const updatedPayments = enrichPaymentsWithMembers(
            [newPayment, ...get().payments],
            updatedMembers
          );

          const selectedMemberPayments =
            get().selectedMemberId === memberId
              ? updatedPayments.filter((p) => {
                  const pid =
                    typeof p.memberId === "object"
                      ? p.memberId?._id
                      : p.memberId;
                  return pid === memberId;
                })
              : get().selectedMemberPayments;

          set({
            members: updatedMembers,
            payments: updatedPayments,
            dashboard: computeMockDashboard(updatedMembers, updatedPayments),
            selectedMemberDetail:
              get().selectedMemberId === memberId
                ? updatedMember
                : get().selectedMemberDetail,
            selectedMemberPayments,
            paymentModal: {
              isOpen: false,
              memberId: null,
              defaultMode: "renewal",
            },
          });

          get().showToast(`Payment recorded for ${member.name}`);
          return { payment: newPayment, member: updatedMember };
        }

        const result = await apiClient.recordPayment(payload);
        set({
          paymentModal: {
            isOpen: false,
            memberId: null,
            defaultMode: "renewal",
          },
        });
        await get().loadAllData();
        if (get().selectedMemberId === payload.memberId) {
          await get().openMemberDetail(payload.memberId);
        }
        get().showToast("Payment recorded successfully");
        return result;
      } catch (err) {
        get().showToast(err.message || "Failed to record payment", "error");
        throw err;
      } finally {
        set({ isSubmitting: false });
      }
    },
  };
});
