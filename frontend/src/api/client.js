/**
 * Isolated API client for Vihaan Fitness backend.
 *
 * Phase 1: USE_MOCK_DATA = true (runs completely offline on Zustand mock data).
 * Phase 2: Switch USE_MOCK_DATA = false to connect directly to Node + Express + MongoDB.
 */
export const USE_MOCK_DATA = false;

const API_BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");
const PIN_STORAGE_KEY = "vf_pin";
const COLD_START_THRESHOLD_MS = 3000;

let coldStartListener = null;
let unauthorizedListener = null;
let activeSlowRequests = 0;

export function setColdStartListener(listener) {
  coldStartListener = listener;
}

export function setUnauthorizedListener(listener) {
  unauthorizedListener = listener;
}

function getSavedPin() {
  try {
    return localStorage.getItem(PIN_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

async function request(path, options = {}) {
  const {
    method = "GET",
    body,
    pinOverride,
    skipAuthHeader = false,
    skipColdStartBanner = false,
  } = options;

  const headers = {
    ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
    ...(!skipAuthHeader
      ? { "x-app-pin": pinOverride ?? getSavedPin() }
      : {}),
    ...(options.headers || {}),
  };

  let triggeredSlow = false;
  const timerId = !skipColdStartBanner
    ? setTimeout(() => {
        triggeredSlow = true;
        activeSlowRequests += 1;
        coldStartListener?.(true);
      }, COLD_START_THRESHOLD_MS)
    : null;

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const contentType = response.headers.get("content-type") || "";
    const payload = contentType.includes("application/json")
      ? await response.json()
      : null;

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        unauthorizedListener?.(payload?.message || "Invalid or expired PIN");
      }
      const message =
        payload?.message || `Request failed with status ${response.status}`;
      const error = new Error(message);
      error.status = response.status;
      error.payload = payload;
      throw error;
    }

    return payload;
  } catch (err) {
    if (err.name === "TypeError") {
      if (import.meta.env.DEV) console.error("API fetch failed:", err);
      throw new Error(
        "Unable to reach Vihaan Fitness server. Check your connection.",
        { cause: err }
      );
    }
    throw err;
  } finally {
    if (timerId) clearTimeout(timerId);
    if (triggeredSlow) {
      activeSlowRequests = Math.max(0, activeSlowRequests - 1);
      if (activeSlowRequests === 0) {
        coldStartListener?.(false);
      }
    }
  }
}

export const apiClient = {
  // Health & Auth
  async checkHealth() {
    return request("/api/v1/health", {
      method: "GET",
      skipAuthHeader: true,
    });
  },

  async verifyPin(pin) {
    const res = await request("/api/auth/verify", {
      method: "POST",
      pinOverride: pin,
    });
    return res;
  },

  // Dashboard
  async getDashboard() {
    const res = await request("/api/v1/dashboard", { method: "GET" });
    return res.data;
  },

  // Members
  async getMembers({ search = "", status = "" } = {}) {
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (status && status !== "all") params.set("status", status);
    const qs = params.toString();
    const res = await request(
      `/api/v1/members/getMembers${qs ? `?${qs}` : ""}`,
      { method: "GET" }
    );
    return res.data;
  },

  async createMember(memberPayload) {
    const res = await request("/api/v1/members/createMember", {
      method: "POST",
      body: memberPayload,
    });
    return res.data;
  },

  async getMemberById(id) {
    const res = await request(`/api/v1/members/getMemberById/${id}`, {
      method: "GET",
    });
    return res.data;
  },

  async updateMember(id, updates) {
    const res = await request(`/api/v1/members/updateMember/${id}`, {
      method: "PUT",
      body: updates,
    });
    return res.data;
  },

  async deleteMember(id) {
    const res = await request(`/api/v1/members/deleteMember/${id}`, {
      method: "DELETE",
    });
    return res.data;
  },

  // Payments
  async getPayments() {
    const res = await request("/api/v1/payments/getPayments", {
      method: "GET",
    });
    return res.data;
  },

  async recordPayment(paymentPayload) {
    const res = await request("/api/v1/payments/recordPayment", {
      method: "POST",
      body: paymentPayload,
    });
    return res.data;
  },
};
